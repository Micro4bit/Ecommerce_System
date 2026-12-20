const db = require('../models')
const {
  find,
  permit,
  check,
  can,
  log,
  phoneNumber,
  write,
} = require('./common')
const catalog = [
  'warehouses',
  'products',
  'categories',
  'units',
  'partners',
  'users',
]
const pending = {
  status: {
    $in: ['DRAFT', 'PENDING', 'APPROVED', 'IN_TRANSIT', 'PARTIALLY_RECEIVED'],
  },
}
async function removeOrArchive(table, row, remove) {
  const id = row._id
  const filters = {
    products: { 'lines.product': id },
    warehouses: { $or: [{ warehouse: id }, { destination: id }] },
    partners: { $or: [{ partner: id }, { carrier: id }] },
    users: { 'timeline.user': id },
  }
  const refs = {
    products: { product: id },
    warehouses: { warehouse: id },
    users: { user: id },
  }
  const productField = { units: 'unit', categories: 'category' }[table]
  if (productField)
    check(
      !(await db.products.exists({ [productField]: id })),
      'มีสินค้าอ้างอิงอยู่',
      409,
    )
  const filter = filters[table]
  if (filter)
    check(
      !(await db.orders.exists({ ...filter, ...pending })),
      'มีเอกสารค้างอยู่',
      409,
    )
  if (['warehouses', 'products'].includes(table))
    check(
      !(await db.inventory.exists({ ...refs[table], onHand: { $gt: 0 } })),
      'ยังมีสินค้าอยู่',
      409,
    )
  if (table === 'users')
    check(
      !(await db.warehouses.exists({ manager: id })),
      'เปลี่ยนผู้ดูแลคลังก่อน',
      409,
    )
  if (!remove) return
  const used =
    (filter && (await db.orders.exists(filter))) ||
    (refs[table] && (await db.transactions.exists(refs[table]))) ||
    (table === 'users' && (await db.activitylogs.exists({ user: id }))) ||
    (table === 'warehouses' && (await db.locations.exists({ warehouse: id })))
  if (used) {
    row.active = false
    return
  }
  if (table === 'warehouses')
    await db.users.updateMany({ warehouses: id }, { $pull: { warehouses: id } })
  if (['products', 'warehouses'].includes(table))
    await db.minimums.deleteMany(refs[table])
  if (table === 'users') await db.credentials.deleteOne({ user: id })
  await row.deleteOne()
  return true
}
async function change(table, id, body, user, remove) {
  check(catalog.includes(table))
  permit(
    user.role === 'Admin' ||
      (user.role === 'Manager' &&
        table !== 'users' &&
        (table !== 'warehouses' || (id && !remove && can(user, id)))),
  )
  const model = db[table]
  const row = id ? await find(table, id) : new model()
  const previous = row.toObject()
  if (table === 'partners' && id)
    check(['Carrier', 'Supplier'].includes(row.type))
  if (!remove) {
    for (const field of Object.keys(model.schema.paths)) {
      if (
        ['_id', 'createdAt', 'updatedAt'].includes(field) ||
        (table === 'warehouses' && ['capacity', 'unit'].includes(field)) ||
        !Object.hasOwn(body, field)
      )
        continue
      check(
        typeof body[field] !== 'object' ||
          (field === 'warehouses' &&
            Array.isArray(body[field]) &&
            body[field].every((v) => typeof v === 'string')),
      )
      row.set(
        field,
        field === 'phone'
          ? phoneNumber(body[field])
          : body[field] === '' &&
              model.schema.paths[field].instance === 'ObjectId'
            ? null
            : body[field],
      )
    }
    await row.validate()
    if (table === 'users') {
      for (const w of row.warehouses) await find('warehouses', String(w))
      if (id && row.role !== 'Admin') {
        const assigned = await db.warehouses.find({ manager: id })
        check(
          assigned.every((w) => row.role === 'Manager' && can(row, w._id)),
          'เปลี่ยนผู้ดูแลคลังก่อน',
          409,
        )
      }
    }

    if (table === 'warehouses' && row.manager) {
      const manager = await find('users', String(row.manager))
      check(
        manager.active &&
          ['Admin', 'Manager'].includes(manager.role) &&
          can(manager, row._id),
        'โปรดกำหนดสิทธิ์ให้ผู้ดูแลคลังก่อน',
      )
    }
    if (table === 'products') {
      for (const key of ['category', 'unit'])
        check(
          (
            await find(
              key === 'category' ? 'categories' : 'units',
              String(row[key]),
            )
          ).active,
        )
      check(
        !row.image ||
          /^\/images\/[\w.-]+\.(jpg|png|jpeg|webp)$/i.test(row.image),
        'ใช้รูปใน /images/ เท่านั้น',
      )
      if (id && String(previous.unit) !== String(row.unit))
        check(
          !(await db.transactions.exists({ product: id })),
          'มีประวัติในหน่วยเดิมแล้ว',
          409,
        )
    }
    if (table === 'partners') {
      check(['Carrier', 'Supplier'].includes(row.type), 'ประเภทพาร์ทเนอร์ไม่ถูกต้อง')
      check(!id || previous.type === row.type, 'เปลี่ยนประเภทพาร์ทเนอร์ไม่ได้')
      check(row.name.length <= 160, 'ชื่อยาวเกิน 160 ตัวอักษร')
    }
  }
  if (
    table === 'users' &&
    previous.role === 'Admin' &&
    previous.active &&
    (remove || !row.active || row.role !== 'Admin')
  )
    check(
      (await model.countDocuments({ role: 'Admin', active: true })) > 1,
      'ต้องมีผู้ดูแลระบบอย่างน้อยหนึ่งคน',
      409,
    )
  if (table === 'warehouses' && user.role !== 'Admin')
    permit(row.active === previous.active)
  const deleted =
    id && (remove || !row.active) && (await removeOrArchive(table, row, remove))
  if (!deleted) await row.save()
  await log(
    user,
    deleted ? 'delete' : !row.active ? 'archive' : id ? 'update' : 'create',
    table,
    row,
    row.name || row.code,
  )
  return row
}
function registerCatalog(api, read) {
  for (const table of catalog) {
    api.get(['/' + table, '/' + table + '/:id'], async (req, res) =>
      res.json(await read(table, req.user, req.query.warehouse, req.params.id)),
    )
    for (const method of ['post', 'put', 'delete']) {
      api[method](
        '/' + table + (method === 'post' ? '' : '/:id'),
        async (req, res) => {
          const result = await write(async () => {
            const current = await db.users.findOne({
              _id: req.user._id,
              active: true,
            })
            permit(current)
            return change(
              table,
              req.params.id,
              req.body,
              current,
              method === 'delete',
            )
          })
          res.status(method === 'post' ? 201 : 200).json(result)
        },
      )
    }
  }
}

module.exports = { catalog, registerCatalog }
