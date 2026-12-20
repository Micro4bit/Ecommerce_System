const mongoose = require('mongoose')
const db = require('../models')
const { check, can, permit } = require('./common')
const { catalog } = require('./catalog')

async function read(table, user, warehouse, id) {
  const admin = user.role === 'Admin'
  if (warehouse) {
    check(mongoose.isObjectIdOrHexString(warehouse))
    permit(can(user, warehouse))
  }
  const scope = warehouse ? [warehouse] : admin ? null : user.warehouses
  const query = {}
  if (table === 'partners') query.type = { $in: ['Supplier', 'Carrier'] }
  if (table === 'users') permit(admin)
  if (scope) {
    if (table === 'warehouses') query._id = { $in: scope }
    if (['inventory', 'transactions', 'minimums'].includes(table))
      query.warehouse = { $in: scope }
    if (['orders', 'activitylogs'].includes(table))
      query.$or = [
        { warehouse: { $in: scope } },
        { destination: { $in: scope } },
      ]
  }
  if (id) {
    check(mongoose.isObjectIdOrHexString(id))
    if (table === 'warehouses') permit(can(user, id))
    const row = await db[table].findOne({ $and: [query, { _id: id }] })
    check(row, 'ไม่พบข้อมูล', 404)
    return row
  }
  return db[table].find(query).sort({ createdAt: -1, _id: -1 }).lean()
}
const reportTables = [
  'inventory',
  'orders',
  'transactions',
  'minimums',
  'activitylogs',
]

function registerReports(api) {
  api.get(['/dashboard', '/reports'], async (req, res) => {
    const result = { me: req.user }
    for (const table of [...catalog, ...reportTables]) {
      if (table === 'users' && req.user.role !== 'Admin') continue
      result[table] = await read(table, req.user, req.query.warehouse)
    }
    // Keep names on historical outbound records without listing old customers.
    const legacyIds = result.orders
      .filter((o) => o.type === 'issue' && o.partner && !o.recipient)
      .map((o) => o.partner)
    if (legacyIds.length) {
      const customers = await db.partners
        .find({ _id: { $in: legacyIds } }, 'name')
        .lean()
      const legacy = new Map(customers.map((p) => [String(p._id), p.name]))
      for (const o of result.orders)
        if (o.type === 'issue' && !o.recipient)
          o.recipient = legacy.get(String(o.partner))
    }
    result.destinations = await db.warehouses.find(
      { active: true },
      'code name',
    )
    result.managers = await db.users.find(
      { active: true, role: { $in: ['Manager', 'Admin'] } },
      'name',
    )
    res.json(result)
  })
  for (const table of reportTables) {
    api.get(['/' + table, '/' + table + '/:id'], async (req, res) =>
      res.json(await read(table, req.user, req.query.warehouse, req.params.id)),
    )
  }
}
module.exports = { read, registerReports }
