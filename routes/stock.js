const db = require('../models')
const {
  check,
  permit,
  can,
  actor,
  log,
  find,
  phoneNumber,
  write,
} = require('./common')
const conflict = (ok, message = 'สถานะรายการเปลี่ยนแล้ว กรุณาโหลดใหม่') =>
  check(ok, message, 409)
const validQty = (n, min = 1) =>
  check(Number.isSafeInteger(n) && n >= min, 'จำนวนสินค้าไม่ถูกต้อง')
function entryName(value) {
  if (value == null) return ''
  check(
    typeof value === 'string' && value.trim().length <= 160,
    'ชื่อยาวเกิน 160 ตัวอักษร',
  )
  return value.trim()
}
async function partnerEntry(id, name, type) {
  if (!id) return { id: undefined, name: entryName(name) }
  const row = await find('partners', id)
  check(row.active && row.type === type, 'พาร์ทเนอร์ไม่ตรงประเภทหรือปิดใช้งาน')
  return { id: row._id, name: row.name }
}
async function activeWarehouse(id) {
  const warehouse = await find('warehouses', id)
  check(warehouse.active, 'คลังปิดใช้งาน')
  return warehouse
}

async function move(
  order,
  line,
  user,
  event,
  changes,
  reason,
  atDestination = false,
) {
  const filter = {
    warehouse: atDestination ? order.destination : order.warehouse,
    product: line.product,
  }
  const row = (await db.inventory.findOne(filter)) || new db.inventory(filter)
  const { onHand = 0, reserved = 0, damaged = 0 } = changes
  const before = row.onHand
  for (const [field, delta] of Object.entries({ onHand, reserved, damaged })) {
    conflict(
      Number.isSafeInteger(row[field] + delta) && row[field] + delta >= 0,
      'จำนวนคงเหลือไม่เพียงพอ',
    )
  }
  conflict(
    before + onHand >= row.reserved + reserved + row.damaged + damaged,
    'สินค้าพร้อมใช้ไม่เพียงพอ',
  )
  if (row.isNew) await row.save()
  const result = await db.inventory.updateOne(
    {
      _id: row._id,
      onHand: before,
      reserved: row.reserved,
      damaged: row.damaged,
    },
    { $inc: { onHand, reserved, damaged } },
  )
  conflict(result.matchedCount === 1)
  await db.transactions.create({
    ...filter,
    ...actor(user),
    order: order._id,
    number: 'TX-' + order.number + '-' + order.timeline.length + '-' + line._id,
    type: event,
    before,
    change: onHand,
    after: before + onHand,
    reservedChange: reserved,
    damagedChange: damaged,
    reason,
  })
}
async function finish(order, user, action, status, key, note) {
  order.status = status
  order.timeline.push({ ...actor(user), time: new Date(), action, key, note })
  await order.save()
  await log(user, action, 'orders', order, order.number + ' ' + (note || ''))
  return order
}
async function create(type, b, user, number, key) {
  check(['receive', 'issue', 'transfer', 'adjust', 'count'].includes(type))
  permit(can(user, b.warehouse))
  if (type === 'adjust') permit(user.role !== 'Staff')
  await activeWarehouse(b.warehouse)
  check(Array.isArray(b.lines) && b.lines.length > 0 && b.lines.length <= 100)
  const order = new db.orders({
    type,
    number: 'WH-' + String(number).padStart(6, '0'),
    key,
    warehouse: b.warehouse,
    reason: b.reason,
    note: b.note,
    reference: b.reference,
    recipient: b.recipient,
    tracking: b.tracking,
  })
  if (type === 'receive') {
    const supplier = await partnerEntry(b.partner, b.sourceName, 'Supplier')
    order.partner = supplier.id
    order.sourceName = supplier.name
    check(order.sourceName, 'ระบุชื่อผู้ฝากหรือแหล่งที่มา')
  }
  if (['receive', 'issue', 'transfer'].includes(type)) {
    const carrier = await partnerEntry(b.carrier, b.carrierName, 'Carrier')
    order.carrier = carrier.id
    order.carrierName = carrier.name
  }
  if (type === 'issue')
    check(order.recipient?.trim() && order.reason?.trim(), 'กรุณาระบุผู้รับและเหตุผล')
  if (type === 'transfer') {
    const destination = await activeWarehouse(b.destination)
    check(
      !order.warehouse.equals(destination._id),
      'กรุณาเลือกคลังปลายทางต่างจากคลังต้นทาง',
    )
    order.destination = destination._id
    order.method = b.method
    check(
      ['pickup', 'external', 'company'].includes(order.method),
      'กรุณาเลือกวิธีขนส่ง',
    )
    for (const field of ['vehicle', 'driver', 'eta'])
      if (b[field]) order[field] = b[field]
    if (b.phone !== undefined) order.phone = phoneNumber(b.phone)
  }
  if (type === 'adjust') {
    check(
      ['damage', 'dispose', 'lost', 'expired', 'extra'].includes(
        b.adjustment,
      ) && order.reason?.trim(),
      'กรุณาระบุประเภทและเหตุผล',
    )
    order.adjustment = b.adjustment
  }
  const seen = new Set()
  for (const entry of b.lines) {
    check(entry && typeof entry === 'object')
    const product = await find('products', entry.product)
    check(product.active && !seen.has(String(product._id)), 'สินค้าซ้ำหรือปิดใช้งาน')
    seen.add(String(product._id))
    validQty(entry.qty, type === 'count' ? 0 : 1)
    const current = await db.inventory.findOne({
      warehouse: order.warehouse,
      product: product._id,
    })
    const cost = entry.cost ?? product.cost
    check(Number.isFinite(cost) && cost >= 0, 'ต้นทุนไม่ถูกต้อง')
    order.lines.push({
      product: product._id,
      qty: entry.qty,
      cost,
      expected: current?.onHand || 0,
    })
  }
  if (['transfer', 'count', 'adjust'].includes(type))
    return finish(
      order,
      user,
      'create',
      type === 'transfer' && b.draft ? 'DRAFT' : 'PENDING',
      key,
      order.note,
    )
  for (const line of order.lines)
    await move(
      order,
      line,
      user,
      type,
      { onHand: type === 'receive' ? line.qty : -line.qty },
      order.reason || order.note,
    )
  return finish(
    order,
    user,
    type,
    type === 'receive' ? 'RECEIVED' : 'COMPLETED',
    key,
    order.note,
  )
}
async function transition(id, action, b, user, key) {
  const o = await find('orders', id)
  permit(can(user, action === 'receive' ? o.destination : o.warehouse))
  conflict(!o.timeline.some((event) => event.key === key), 'ส่งรายการนี้แล้ว')
  const transfer = o.type === 'transfer'
  let status
  if (action === 'submit') {
    conflict(o.status === 'DRAFT')
    status = 'PENDING'
  } else if (action === 'cancel') {
    permit(
      user.role !== 'Staff' || String(o.timeline[0].user) === String(user._id),
    )
    conflict(['DRAFT', 'PENDING', 'APPROVED'].includes(o.status))
    if (o.status === 'APPROVED')
      for (const line of o.lines)
        await move(o, line, user, 'cancel', { reserved: -line.qty }, b.note)
    status = 'CANCELLED'
  } else if (action === 'approve') {
    permit(user.role !== 'Staff')
    conflict(o.status === 'PENDING')
    for (const line of o.lines) {
      if (transfer)
        await move(o, line, user, 'reserve', { reserved: line.qty }, o.note)
      else {
        const qty = line.qty
        let changes
        if (o.type === 'count') {
          conflict(
            !o.location,
            'รายการตรวจนับเดิมอ้างอิงตำแหน่ง กรุณายกเลิกแล้วตรวจนับใหม่ทั้งคลัง',
          )
          const row = await db.inventory.findOne({
            warehouse: o.warehouse,
            product: line.product,
          })
          conflict(
            (row?.onHand || 0) === line.expected,
            'ยอดเปลี่ยนหลังตรวจนับ กรุณายกเลิกและตรวจใหม่',
          )
          changes = { onHand: qty - line.expected }
        } else {
          changes = {
            damage: { damaged: qty },
            dispose: { damaged: -qty, onHand: -qty },
            lost: { onHand: -qty },
            expired: { onHand: -qty },
            extra: { onHand: qty },
          }[o.adjustment]
        }
        await move(
          o,
          line,
          user,
          o.adjustment || 'count',
          changes,
          o.reason || o.note || 'ตรวจนับ',
        )
      }
    }
    status = transfer ? 'APPROVED' : 'COMPLETED'
  } else if (action === 'dispatch') {
    conflict(transfer && o.status === 'APPROVED')
    if (o.method === 'external') {
      if (b.carrierName !== undefined || b.carrier) {
        const carrier = await partnerEntry(b.carrier, b.carrierName, 'Carrier')
        o.carrierName = carrier.name
        o.carrier = carrier.id
      }
      o.tracking = b.tracking || o.tracking
      check(
        (o.carrierName || o.carrier) && o.tracking?.trim(),
        'ระบุบริษัทและเลขพัสดุ',
      )
    }
    if (o.method === 'company') {
      o.driver = b.driver || o.driver
      o.vehicle = b.vehicle || o.vehicle
      check(o.driver?.trim() && o.vehicle?.trim(), 'ระบุคนขับและทะเบียนรถ')
    }
    for (const line of o.lines)
      await move(
        o,
        line,
        user,
        'dispatch',
        { onHand: -line.qty, reserved: -line.qty },
        o.note,
      )
    status = 'IN_TRANSIT'
  } else if (action === 'receive') {
    conflict(
      transfer && ['IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(o.status),
    )
    check(
      Array.isArray(b.quantities) &&
        b.quantities.length === o.lines.length &&
        b.quantities.some((n) => n > 0),
    )
    for (const [i, line] of o.lines.entries()) {
      const qty = b.quantities[i]
      validQty(qty, 0)
      conflict(qty <= line.qty - line.received, 'จำนวนเกินยอดรอรับ')
      if (qty)
        await move(o, line, user, 'arrival', { onHand: qty }, b.note, true)
      line.received += qty
    }
    status = o.lines.every((l) => l.received === l.qty)
      ? 'RECEIVED'
      : 'PARTIALLY_RECEIVED'
    if (status === 'PARTIALLY_RECEIVED')
      check(b.note?.trim(), 'ระบุเหตุผลที่รับไม่ครบ')
  } else check(false)
  return finish(o, user, action, status, key, b.note)
}

// Move legacy bin balances into one balance per product and warehouse.
// The caller runs this in the same serialized transaction as stock writes.
async function consolidateInventory() {
  const rows = await db.inventory.find().sort({ _id: 1 })
  const groups = new Map()
  for (const row of rows) {
    const key = row.warehouse + ':' + row.product
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(row)
  }
  for (const group of groups.values()) {
    const legacy = group.filter((row) => row.location != null)
    if (!legacy.length) continue
    const current = group.find((row) => row.location == null) || legacy.shift()
    for (const field of ['onHand', 'reserved', 'damaged'])
      current[field] = group.reduce((sum, row) => sum + row[field], 0)
    current.location = undefined
    await current.save()
    if (legacy.length)
      await db.inventory.deleteMany({
        _id: { $in: legacy.map((row) => row._id) },
      })
  }
}
function registerStock(api) {
  api.put('/minimums', async (req, res) => {
    const { warehouse, product, minimum } = req.body
    permit(req.user.role !== 'Staff' && can(req.user, warehouse))
    check(Number.isSafeInteger(minimum) && minimum >= 0)
    res.json(
      await write(async () => {
        const current = await db.users.findOne({
          _id: req.user._id,
          active: true,
        })
        permit(current && current.role !== 'Staff' && can(current, warehouse))
        await find('products', product)
        await find('warehouses', warehouse)
        const row = await db.minimums.findOneAndUpdate(
          { product, warehouse },
          { $set: { minimum } },
          { upsert: true, returnDocument: 'after' },
        )
        await log(req.user, 'update', 'minimums', row, minimum)
        return row
      }),
    )
  })
  api.post(['/inventory/:action', '/orders/:id/:action'], async (req, res) => {
    const key = req.get('Idempotency-Key')
    check(key && key.length <= 100, 'ต้องมีรหัสคำขอ')
    const { id, action } = req.params
    const result = await write(async (number) => {
      const user = await db.users.findOne({ _id: req.user._id, active: true })
      permit(user)
      return id
        ? transition(id, action, req.body, user, key)
        : create(action, req.body, user, number, key)
    })
    res.status(id ? 200 : 201).json(result)
  })
}

module.exports = { registerStock, consolidateInventory }
