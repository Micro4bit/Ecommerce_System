const db = require('../models')
const connect = require('../config/database')
const { write } = require('../routes/common')
const fs = require('node:fs')
const path = require('node:path')

function initialMembers() {
  if (process.env.NODE_ENV === 'production' && process.env.WAREHOUSE_DEMO_MEMBERS) {
    const members = JSON.parse(process.env.WAREHOUSE_DEMO_MEMBERS)
    if (!Array.isArray(members) || !members.length || !members.every((member) =>
      Array.isArray(member) && member.length === 5 &&
      typeof member[0] === 'string' && typeof member[1] === 'string' &&
      /^\d{10}$/.test(member[2]) && ['Admin', 'Manager', 'Staff'].includes(member[3]) &&
      Number.isInteger(member[4]) && member[4] >= 0 && member[4] <= 2))
      throw new Error('Invalid demo member configuration')
    return members
  }
  const file = path.join(__dirname, '../.local/members.json')
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'))

  const student = process.env.WAREHOUSE_ADMIN_ID
  if (!/^\d{10}$/.test(student || '')) {
    throw new Error('กรอก WAREHOUSE_ADMIN_ID 10 หลักใน .env ก่อนสร้างบัญชีแรก')
  }
  return [['Admin', 'ผู้ดูแลคลัง', student, 'Admin', 0]]
}

async function add(table, filter, data = {}) {
  return db[table].findOneAndUpdate(
    filter,
    { $setOnInsert: { ...filter, ...data } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  )
}
async function seed() {
  await write(async () => {
    if (await db.counters.exists({ _id: 'initial-data' })) return
    if (process.env.NODE_ENV === 'production') {
      for (const table of ['users', 'warehouses', 'products', 'inventory', 'transactions', 'orders'])
        if (await db[table].exists({}))
          throw new Error('Online demo initialization requires an empty database')
    }
    const members = initialMembers()
    const warehouses = []
    for (const [i, name] of ['Bangkok', 'Chiang Mai', 'Phuket'].entries()) {
      const warehouse = await add(
        'warehouses',
        { code: 'WH-00' + (i + 1) },
        { name, province: name },
      )
      warehouses.push(warehouse)

    }
    for (const [nickname, name, student, role, index] of members) {
      const assigned = role === 'Admin' ? warehouses : [warehouses[index]]
      if (nickname === 'Max') assigned.push(warehouses[2])
      const user = await add(
        'users',
        { student },
        { nickname, name, role, warehouses: assigned.map((w) => w._id) },
      )
      if (role === 'Manager')
        for (const w of assigned)
          await db.warehouses.updateOne(
            { _id: w._id },
            { $set: { manager: user._id } },
          )
    }
    const unit = await add('units', { name: 'ชิ้น' })
    const categories = []
    for (const name of [
      'อุปกรณ์ป้อนข้อมูล',
      'จอภาพ',
      'เครื่องเสียง',
      'อุปกรณ์เสริม',
      'เครือข่าย',
    ])
      categories.push(await add('categories', { name }))
    const products = [
      ['Mechanical Keyboard', 0, 1500, 'keyboard.jpg'],
      ['Wireless Mouse', 0, 450, 'mouse.jpg'],
      ['Gaming Monitor', 1, 5400, 'monitor.jpg'],
      ['Wireless Headphone', 2, 1700, 'headphone.jpg'],
      ['USB-C Hub', 3, 450, 'hub.png'],
      ['Laptop Stand', 3, 390, 'stand.png'],
      ['สาย LAN 3 เมตร', 4, 60],
      ['Router AX1800', 4, 1290],
      ['สวิตช์ 8 พอร์ต', 4, 650],
      ['ลำโพง USB', 2, 300],
      ['ไมโครโฟน', 2, 780],
      ['จอ IPS 24 นิ้ว', 1, 3500],
      ['สาย HDMI', 3, 140],
      ['แป้นตัวเลข', 0, 290],
      ['เว็บแคม HD', 3, 640],
    ]
    for (const [i, [name, category, cost, image]] of products.entries()) {
      const product = await add(
        'products',
        { sku: 'IT-' + (1001 + i) },
        {
          name,
          category: categories[category]._id,
          unit: unit._id,
          cost,
          image: image ? '/images/' + image : '',
        },
      )
      for (const [j, w] of warehouses.entries()) {
        const row = {
          warehouse: w._id,
          product: product._id,
        }
        const qty = (i * 11 + j * 7) % 46
        await db.inventory.create({ ...row, onHand: qty })
        await db.minimums.create({
          warehouse: w._id,
          product: product._id,
          minimum: 6,
        })
        await db.transactions.create({
          ...row,
          number: 'SEED-' + i + '-' + j,
          name: 'SYSTEM',
          type: 'seed',
          before: 0,
          change: qty,
          after: qty,
          reason: 'ยอดตั้งต้น',
        })
      }
    }
    await db.counters.create({ _id: 'initial-data', value: 1 })
  })
  for (const table of ['users', 'warehouses', 'products', 'inventory'])
    console.log(table, await db[table].countDocuments())
}
module.exports = { seed }
if (require.main === module) connect().then(seed)
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => require('mongoose').disconnect())
