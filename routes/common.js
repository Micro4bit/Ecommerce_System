const mongoose = require('mongoose')
const db = require('../models')
function check(ok, message = 'ข้อมูลไม่ถูกต้อง', status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
function can(user, warehouse) {
  return (
    user.role === 'Admin' ||
    user.warehouses.some((w) => String(w) === String(warehouse))
  )
}
function permit(ok) {
  check(ok, 'ไม่มีสิทธิ์ดำเนินการ', 403)
}
function actor(user) {
  return { user: user._id, name: user.name, student: user.student }
}
async function log(user, action, resource, record, detail = '') {
  return db.activitylogs.create({
    ...actor(user),
    action,
    resource,
    record: record._id,
    warehouse: resource === 'warehouses' ? record._id : record.warehouse,
    destination: record.destination,
    detail: String(detail),
  })
}
// Serialize short writes for the local class project, including reference checks.
async function write(callback) {
  return mongoose.connection.transaction(async () => {
    const counter = await db.counters.findByIdAndUpdate(
      'writes',
      { $inc: { value: 1 } },
      { upsert: true, returnDocument: 'after' },
    )
    return callback(counter.value)
  })
}
async function find(collection, value) {
  check(typeof value === 'string' && mongoose.isObjectIdOrHexString(value))
  const record = await db[collection].findById(value)
  check(record, 'ไม่พบข้อมูล', 404)
  return record
}
function phoneNumber(value) {
  if (value === '') return ''
  check(typeof value === 'string' && /^[0-9 -]+$/.test(value), 'กรอกเบอร์โทร 10 หลัก')
  const parts = value.replace(/[ -]/g, '').match(/^([0-9]{3})([0-9]{3})([0-9]{4})$/)
  check(parts, 'กรอกเบอร์โทร 10 หลัก')
  return parts.slice(1).join('-')
}
module.exports = { phoneNumber, check, can, permit, actor, log, write, find }
