const mongoose = require('mongoose')
const path = require('node:path')
const fs = require('node:fs')

const envFile = path.join(__dirname, '../.env')
if (fs.existsSync(envFile)) process.loadEnvFile(envFile)

module.exports = async function connect() {
  const uri =
    process.env.MONGODB_URI ||
    'mongodb://127.0.0.1:27018/warehouse_system?replicaSet=warehouse'
  const options = { serverSelectionTimeoutMS: 5000 }
  if (process.env.WMS_TEST === '1') options.dbName = 'warehouse_test'
  await mongoose.connect(uri, options)
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
}
