const express = require('express')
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
async function activeSessionUser(req) {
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
  await sessionCall(req, 'destroy')
  res.clearCookie('warehouse.sid')
  res.json({ ok: true })
})
module.exports = router
