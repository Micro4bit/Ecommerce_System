const mongoose = require('mongoose')
const { mongoUri, production, test } = require('./environment')

module.exports = async function connect() {
  if (production && !mongoUri) throw new Error('MONGODB_URI is required in production')
  const options = { serverSelectionTimeoutMS: 5000 }
  if (test && !production) options.dbName = 'warehouse_test'
  const uri = mongoUri || 'mongodb://127.0.0.1:27018/warehouse_system?replicaSet=warehouse'
  try {
    await mongoose.connect(uri, options)
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
  } catch (error) {
    if (production) throw new Error('MongoDB initialization failed')
    throw error
  }
}
