const express = require('express')
const crypto = require('node:crypto')
const { frontendOrigin } = require('../config/environment')
const db = require('../models')
const { check, log } = require('./common')
const router = express.Router()

function sessionCall(req, method) {
  return new Promise((resolve, reject) =>
    req.session[method]((err) => (err ? reject(err) : resolve())),
  )
}
let loginWindow = Date.now()
let loginAttempts = 0
const tokenLifetime = 8 * 3600000
const digest = (token) => crypto.createHash('sha256').update(token).digest('hex')

function bearerId(req) {
  const match = /^Bearer ([a-f0-9]{64})$/.exec(req.get('Authorization') || '')
  return match ? digest(match[1]) : null
}

async function activeSessionUser(req) {
  if (req.get('Authorization')) {
    const id = bearerId(req)
    if (!id) return null
    const session = await db.apiSessions.findOne({
      _id: id,
      expiresAt: { $gt: new Date() },
    })
    if (!session) return null
    return db.users.findOne({ _id: session.user, active: true })
  }
  if (!req.session.user) return null
  return db.users.findOne({ _id: req.session.user, active: true })
}
router.get('/auth/status', async (req, res) =>
  res.json({ signedIn: Boolean(await activeSessionUser(req)) }),
)
router.post('/auth/login', async (req, res) => {
  if (Date.now() - loginWindow >= 60000) {
    loginWindow = Date.now()
    loginAttempts = 0
  }
  check(++loginAttempts <= 30, 'ลองเข้าสู่ระบบอีกครั้งในหนึ่งนาที', 429)
  const { student } = req.body
  check(
    typeof student === 'string' && /^\d{10}$/.test(student),
    'กรอกรหัสนักศึกษา 10 หลัก',
  )
  const user = await db.users.findOne({ student, active: true })
  check(user, 'ไม่พบบัญชีที่เปิดใช้งาน', 401)
  if (frontendOrigin && req.get('Origin') === frontendOrigin &&
      frontendOrigin !== req.protocol + '://' + req.get('host')) {
    const token = crypto.randomBytes(32).toString('hex')
    const oldToken = bearerId(req)
    if (oldToken) await db.apiSessions.deleteOne({ _id: oldToken, user: user.id })
    await db.apiSessions.create({
      _id: digest(token), user: user.id, expiresAt: new Date(Date.now() + tokenLifetime),
    })
    await log(user, 'login', 'users', user)
    return res.json({ ...user.toObject(), accessToken: token })
  }
  await sessionCall(req, 'regenerate')
  req.session.user = user.id
  await log(user, 'login', 'users', user)
  res.json(user)
})
router.use(async (req, res, next) => {
  req.user = await activeSessionUser(req)
  check(req.user, 'กรุณาเข้าสู่ระบบ', 401)
  next()
})
router.get('/auth/me', (req, res) => res.json(req.user))
router.post('/auth/logout', async (req, res) => {
  await log(req.user, 'logout', 'users', req.user)
  const token = bearerId(req)
  if (token) await db.apiSessions.deleteOne({ _id: token, user: req.user.id })
  else {
    await sessionCall(req, 'destroy')
    res.clearCookie('warehouse.sid')
  }
  res.json({ ok: true })
})
module.exports = router
