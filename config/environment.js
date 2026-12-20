const fs = require('node:fs')
const path = require('node:path')

const envFile = path.join(__dirname, '../.env')
if (fs.existsSync(envFile)) process.loadEnvFile(envFile)

const production = process.env.NODE_ENV === 'production'
const test = process.env.WMS_TEST === '1'
const port = Number(process.env.PORT || (production ? 10000 : test ? 3018 : 3000))
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw new Error('PORT must be an integer between 1 and 65535')

const host = process.env.HOST || (production ? '0.0.0.0' : '127.0.0.1')
if (!production && host !== '127.0.0.1' && host !== '::1')
  throw new Error('The local sign-in server must bind to a loopback address')

const frontendOrigin = process.env.FRONTEND_ORIGIN || (production ? 'https://micro4bit.github.io' : '')
if (frontendOrigin) {
  const url = new URL(frontendOrigin)
  const allowedProtocols = production ? ['https:'] : ['http:', 'https:']
  if (url.origin !== frontendOrigin || !allowedProtocols.includes(url.protocol))
    throw new Error('FRONTEND_ORIGIN must be a valid origin without a path')
}

module.exports = {
  production,
  test,
  host,
  port,
  frontendOrigin,
  sessionSecret: process.env.SESSION_SECRET,
  mongoUri: process.env.MONGODB_URI,
}
