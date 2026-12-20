const express = require('express')
const session = require('express-session')
const MongoStore = require('connect-mongo')
const crypto = require('crypto')
const path = require('path')
const mongoose = require('mongoose')
const db = require('./models')
const connect = require('./config/database')
const { check, permit, write } = require('./routes/common')
const { registerCatalog } = require('./routes/catalog')
const { registerStock, consolidateInventory } = require('./routes/stock')
const { read, registerReports } = require('./routes/reports')
const {
  production,
  host,
  port,
  frontendOrigin,
  sessionSecret,
} = require('./config/environment')
const app = express()
const api = express.Router()
const allowedOrigins = new Set([frontendOrigin, process.env.RENDER_EXTERNAL_URL].filter(Boolean))
if (!production) {
  allowedOrigins.add('http://127.0.0.1:' + port)
  allowedOrigins.add('http://localhost:' + port)
  allowedOrigins.add('http://[::1]:' + port)
}
if (production) app.set('trust proxy', 1)
app.use('/api', (req, res, next) => {
  const origin = req.get('Origin')
  res.vary('Origin')
  if (origin && !allowedOrigins.has(origin))
    return res.status(403).json({ message: 'ไม่อนุญาตต้นทางนี้' })
  if (origin) {
    res.set('Access-Control-Allow-Origin', origin)
    res.set('Access-Control-Allow-Credentials', 'true')
  }
  if (req.method === 'OPTIONS') {
    res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    res.set(
      'Access-Control-Allow-Headers',
      'X-Warehouse, Idempotency-Key, Content-Type, Authorization',
    )
    return res.sendStatus(204)
  }
  next()
})
app.get('/api/health', async (req, res) => {
  res.set('Cache-Control', 'no-store')
  try {
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 2000 })
    return res.json({ status: 'ok', database: 'connected' })
  } catch {
    return res
      .status(503)
      .json({ status: 'unavailable', database: 'unavailable' })
  }
})
// Online student-ID access is reserved for the explicitly enabled classroom demo.
const onlineDemo = production && process.env.WAREHOUSE_ONLINE_DEMO === '1'
if (production && !onlineDemo)
  app.use('/api', (req, res) =>
    res.status(503).json({ message: 'ยังไม่ได้เปิดใช้งานบัญชีสำหรับระบบออนไลน์' }),
  )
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
api.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (req.method !== 'GET') {
    permit(req.get('X-Warehouse') === '1')
    check(req.body && typeof req.body === 'object')
  }
  next()
})
api.use(require('./routes/auth'))
registerCatalog(api, read)
registerStock(api)
registerReports(api)

async function start() {
  if (production && (!sessionSecret || sessionSecret.length < 32))
    throw new Error(
      'SESSION_SECRET of at least 32 characters is required in production',
    )
  await connect()
  if (onlineDemo) await require('./scripts/seed').seed()
  if (!production && (await db.inventory.exists({ location: { $ne: null } })))
    await write(consolidateInventory)
  app.use(
    '/api',
    session({
      name: 'warehouse.sid',
      secret: sessionSecret || crypto.randomBytes(32).toString('hex'),
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({
        client: mongoose.connection.getClient(),
        dbName: mongoose.connection.name,
      }),
      cookie: {
        httpOnly: true,
        secure: production,
        sameSite: 'strict',
        maxAge: 8 * 3600000,
      },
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
  app.listen(port, host, () =>
    console.log('Warehouse listening on port ' + port),
  )
}
start().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
