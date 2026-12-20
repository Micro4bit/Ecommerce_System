const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto')
const { promisify } = require('node:util')
const derive = promisify(scrypt)

function validPassword(password) {
  return typeof password === 'string' && password.length >= 12 &&
    Buffer.byteLength(password) <= 256
}

async function hashPassword(password) {
  if (!validPassword(password)) throw new Error('รหัสผ่านต้องยาวอย่างน้อย 12 ตัวอักษร และไม่เกิน 256 ไบต์')
  const salt = randomBytes(16).toString('hex')
  const digest = await derive(password, salt, 64)
  return salt + ':' + digest.toString('hex')
}

async function verifyPassword(password, stored) {
  if (!validPassword(password)) return false
  const [salt, key] = (stored || '').split(':')
  const expected = key ? Buffer.from(key, 'hex') : Buffer.alloc(64)
  const actual = await derive(password, salt || 'invalid-account', 64)
  return Boolean(stored) && expected.length === actual.length && timingSafeEqual(actual, expected)
}

module.exports = { hashPassword, verifyPassword }
