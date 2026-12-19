const express = require('express')
const session = require('express-session')
const MongoStore = require('connect-mongo')
const crypto = require('crypto')
const path = require('path')
const mongoose = require('mongoose')
const db = require('./models')
const connect = require('./config/database')
const { check, can, permit, log, write, find } = require('./routes/common')
const { catalog, change } = require('./routes/catalog')
const stock = require('./routes/stock')
const { verifyPassword } = require('./config/password')
const app = express()
const api = express.Router()
const port = process.env.WMS_TEST === '1' ? 3018 : 3000
app.disable('x-powered-by')
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff')
  res.set(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  )
  next()
})
app.use(express.json())
app.use(express.urlencoded({ extended: false }))
for (const [name, folder] of Object.entries({
  bootstrap: 'bootstrap/dist',
  icons: 'bootstrap-icons/font',
  fonts: '@fontsource/noto-sans-thai',
  chart: 'chart.js/dist',
}))
  app.use(
    '/' + name,
    express.static(path.join(__dirname, 'node_modules', folder)),
  )
app.use(express.static(path.join(__dirname, 'public')))
function sessionCall(req, method) {
  return new Promise((resolve, reject) =>
    req.session[method]((err) => (err ? reject(err) : resolve())),
  )
}
api.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (req.method !== 'GET') {
    permit(
      req.get('X-Warehouse') === '1' &&
        (!req.get('origin') ||
          req.get('origin') === 'http://127.0.0.1:' + port),
    )
    check(req.body && typeof req.body === 'object')
  }
  next()
})
let loginWindow = Date.now()
let loginAttempts = 0
api.get('/auth/status', (req, res) =>
  res.json({ signedIn: Boolean(req.session.user && req.session.credentialVersion) }),
)
api.post('/auth/login', async (req, res) => {
  if (Date.now() - loginWindow >= 60000) {
    loginWindow = Date.now()
    loginAttempts = 0
  }
  check(++loginAttempts <= 30, 'ลองเข้าสู่ระบบอีกครั้งในหนึ่งนาที', 429)
  const { student, password } = req.body
  check(
    typeof student === 'string' && /^\d{10}$/.test(student),
    'กรอกรหัสนักศึกษา 10 หลัก',
  )
  const user = await db.users.findOne({ student, active: true })
  const credential = user && await db.credentials.findOne({ user: user._id })
  check(await verifyPassword(password, credential?.digest), 'รหัสนักศึกษาหรือรหัสผ่านไม่ถูกต้อง', 401)
  await sessionCall(req, 'regenerate')
  req.session.user = user.id
  req.session.credentialVersion = credential.version
  await log(user, 'login', 'users', user)
  res.json(user)
})
api.use(async (req, res, next) => {
  req.user =
    req.session.user &&
    (await db.users.findOne({ _id: req.session.user, active: true }))
  const currentCredential = req.user && req.session.credentialVersion &&
    await db.credentials.exists({ user: req.user._id, version: req.session.credentialVersion })
  check(currentCredential, 'กรุณาเข้าสู่ระบบ', 401)
  next()
})
api.get('/auth/me', (req, res) => res.json(req.user))
api.post('/auth/logout', async (req, res) => {
  await log(req.user, 'logout', 'users', req.user)
  await sessionCall(req, 'destroy')
  res.clearCookie('warehouse.sid')
  res.json({ ok: true })
})
async function read(table, user, warehouse, id) {
  const admin = user.role === 'Admin'
  if (warehouse) {
    check(mongoose.isObjectIdOrHexString(warehouse))
    permit(can(user, warehouse))
  }
  const scope = warehouse ? [warehouse] : admin ? null : user.warehouses
  const query = {}
  if (table === 'partners') query.type = { $in: ['Supplier', 'Carrier'] }
  if (table === 'users') permit(admin)
  if (scope) {
    if (table === 'warehouses') query._id = { $in: scope }
    if (['locations', 'inventory', 'transactions', 'minimums'].includes(table))
      query.warehouse = { $in: scope }
    if (['orders', 'activitylogs'].includes(table))
      query.$or = [
        { warehouse: { $in: scope } },
        { destination: { $in: scope } },
      ]
  }
  if (id) {
    check(mongoose.isObjectIdOrHexString(id))
    if (table === 'warehouses') permit(can(user, id))
    const row = await db[table].findOne({ $and: [query, { _id: id }] })
    check(row, 'ไม่พบข้อมูล', 404)
    return row
  }
  return db[table].find(query).sort({ createdAt: -1, _id: -1 }).lean()
}
const tables = [
  ...catalog,
  'inventory',
  'orders',
  'transactions',
  'minimums',
  'activitylogs',
]
api.get(['/dashboard', '/reports'], async (req, res) => {
  const result = { me: req.user }
  for (const table of tables) {
    if (table === 'users' && req.user.role !== 'Admin') continue
    result[table] = await read(table, req.user, req.query.warehouse)
  }
  // Keep names on historical outbound records without listing old customers.
  const legacyIds = result.orders.filter(o => o.type === 'issue' && o.partner && !o.recipient).map(o => o.partner)
  if (legacyIds.length) {
    const customers = await db.partners.find({ _id: { $in: legacyIds } }, 'name').lean()
    const legacy = new Map(customers.map(p => [String(p._id), p.name]))
    for (const o of result.orders)
      if (o.type === 'issue' && !o.recipient) o.recipient = legacy.get(String(o.partner))
  }
  result.destinations = await db.warehouses.find({ active: true }, 'code name')
  result.bins = await db.locations.find({ active: true }, 'code warehouse')
  result.managers = await db.users.find(
    { active: true, role: { $in: ['Manager', 'Admin'] } },
    'name',
  )
  res.json(result)
})
for (const table of tables) {
  api.get(['/' + table, '/' + table + '/:id'], async (req, res) =>
    res.json(await read(table, req.user, req.query.warehouse, req.params.id)),
  )
  if (!catalog.includes(table)) continue
  for (const method of ['post', 'put', 'delete']) {
    api[method](
      '/' + table + (method === 'post' ? '' : '/:id'),
      async (req, res) => {
        const result = await write(async () => {
          const current = await db.users.findOne({
            _id: req.user._id,
            active: true,
          })
          permit(current)
          return change(
            table,
            req.params.id,
            req.body,
            current,
            method === 'delete',
          )
        })
        res.status(method === 'post' ? 201 : 200).json(result)
      },
    )
  }
}
api.put('/minimums', async (req, res) => {
  const { warehouse, product, minimum } = req.body
  permit(req.user.role !== 'Staff' && can(req.user, warehouse))
  check(Number.isSafeInteger(minimum) && minimum >= 0)
  res.json(
    await write(async () => {
      const current = await db.users.findOne({
        _id: req.user._id,
        active: true,
      })
      permit(current && current.role !== 'Staff' && can(current, warehouse))
      await find('products', product)
      await find('warehouses', warehouse)
      const row = await db.minimums.findOneAndUpdate(
        { product, warehouse },
        { $set: { minimum } },
        { upsert: true, returnDocument: 'after' },
      )
      await log(req.user, 'update', 'minimums', row, minimum)
      return row
    }),
  )
})
api.post(['/inventory/:action', '/orders/:id/:action'], async (req, res) => {
  const key = req.get('Idempotency-Key')
  check(key && key.length <= 100, 'ต้องมีรหัสคำขอ')
  const { id, action } = req.params
  const result = await write(async (number) => {
    const user = await db.users.findOne({ _id: req.user._id, active: true })
    permit(user)
    return id
      ? stock.transition(id, action, req.body, user, key)
      : stock.create(action, req.body, user, number, key)
  })
  res.status(id ? 200 : 201).json(result)
})
async function start() {
  await connect()
  app.use(
    '/api',
    session({
      name: 'warehouse.sid',
      secret: crypto.randomBytes(32).toString('hex'),
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({
        client: mongoose.connection.getClient(),
        dbName: mongoose.connection.name,
      }),
      cookie: { httpOnly: true, sameSite: 'strict', maxAge: 8 * 3600000 },
    }),
    api,
  )
  app.use((req, res) => res.status(404).json({ message: 'ไม่พบข้อมูล' }))
  app.use((error, req, res, next) => {
    if (error.code === 11000)
      return res.status(409).json({ message: 'รหัสหรือรายการนี้มีอยู่แล้ว' })
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(error.name))
      return res.status(400).json({ message: 'กรุณาตรวจสอบข้อมูล' })
    if (error.status && error.status < 500)
      return res.status(error.status).json({ message: error.message })
    console.error(error.name, error.code)
    res.status(500).json({ message: 'บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง' })
  })
  app.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
}
start().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
