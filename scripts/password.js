const fs = require('node:fs')
const mongoose = require('mongoose')
const db = require('../models')
const connect = require('../config/database')
const { hashPassword } = require('../config/password')

async function setPassword() {
  const student = process.argv[2]
  if (!/^\d{10}$/.test(student || '') || process.stdin.isTTY) {
    throw new Error('ใช้ npm run password -- <รหัสนักศึกษา> และส่งรหัสผ่านทาง stdin')
  }
  const password = fs.readFileSync(0, 'utf8').replace(/\r?\n$/, '')
  const digest = await hashPassword(password)
  await connect()
  const user = await db.users.findOne({ student, active: true })
  if (!user) throw new Error('ไม่พบบัญชีที่เปิดใช้งาน')
  await db.credentials.findOneAndUpdate(
    { user: user._id },
    { $set: { digest, version: require('node:crypto').randomUUID() } },
    { upsert: true },
  )
  console.log('ตั้งรหัสผ่านแล้ว')
}

setPassword()
  .catch((error) => { console.error(error.message); process.exitCode = 1 })
  .finally(() => mongoose.disconnect())
