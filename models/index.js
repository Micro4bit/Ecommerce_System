const mongoose = require('mongoose')
const id = mongoose.Schema.Types.ObjectId
const required = { type: String, trim: true, required: true }
const code = { ...required, unique: true, uppercase: true }
const amount = {
  type: Number,
  min: 0,
  default: 0,
  validate: Number.isSafeInteger,
}
const price = { type: Number, min: 0, default: 0, validate: Number.isFinite }
const active = { type: Boolean, default: true }
const actor = { user: id, name: String, student: String }
const definitions = {
  users: {
    name: required,
    nickname: String,
    student: { ...required, match: /^\d{10}$/, unique: true },
    role: { ...required, enum: ['Admin', 'Manager', 'Staff'] },
    warehouses: [id],
    active,
  },
  apiSessions: {
    _id: String,
    user: { type: id, required: true },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  credentials: { user: { type: id, unique: true, required: true }, digest: required, version: required },
  warehouses: {
    code,
    name: required,
    address: String,
    province: String,
    postal: String,
    phone: String,
    manager: id,
    capacity: price,
    unit: String,
    active,
  },
  locations: {
    warehouse: { type: id, required: true },
    code: { ...required, uppercase: true },
    zone: String,
    rack: String,
    shelf: String,
    bin: String,
    active,
  },
  categories: { name: { ...required, unique: true }, active },
  units: { name: { ...required, unique: true }, active },
  products: {
    sku: code,
    barcode: String,
    name: required,
    category: { type: id, required: true },
    unit: { type: id, required: true },
    cost: price,
    image: String,
    description: String,
    active,
  },
  partners: {
    code,
    name: required,
    type: { ...required, enum: ['Supplier', 'Customer', 'Carrier'] },
    contact: String,
    phone: String,
    email: String,
    address: String,
    note: String,
    active,
  },
  inventory: {
    product: id,
    warehouse: id,
    location: id,
    onHand: amount,
    reserved: amount,
    damaged: amount,
  },
  minimums: { product: id, warehouse: id, minimum: amount },
  orders: {
    number: code,
    key: { type: String, unique: true },
    type: String,
    status: String,
    warehouse: id,
    location: id,
    destination: id,
    target: id,
    sourceName: { type: String, trim: true, maxlength: 160 },
    carrierName: { type: String, trim: true, maxlength: 160 },
    // References retained for orders created before free-text entry.
    partner: id,
    carrier: id,
    tracking: String,
    method: String,
    vehicle: String,
    driver: String,
    phone: String,
    eta: Date,
    note: String,
    reason: String,
    reference: String,
    adjustment: String,
    recipient: String,
    lines: [
      {
        product: id,
        qty: amount,
        cost: price,
        received: amount,
        expected: amount,
      },
    ],
    timeline: [
      { ...actor, action: String, time: Date, note: String, key: String },
    ],
  },
  transactions: {
    number: code,
    order: id,
    product: id,
    warehouse: id,
    location: id,
    type: String,
    before: Number,
    change: Number,
    after: Number,
    reservedChange: Number,
    damagedChange: Number,
    reason: String,
    ...actor,
  },
  activitylogs: {
    ...actor,
    action: String,
    resource: String,
    record: id,
    warehouse: id,
    destination: id,
    detail: String,
  },
  counters: { _id: String, value: Number },
}
for (const [name, fields] of Object.entries(definitions)) {
  const schema = new mongoose.Schema(fields, {
    timestamps: true,
    versionKey: false,
  })
  if (name === 'locations')
    schema.index({ warehouse: 1, code: 1 }, { unique: true })
  if (name === 'inventory')
    schema.index({ product: 1, warehouse: 1, location: 1 }, { unique: true })
  if (name === 'minimums')
    schema.index({ product: 1, warehouse: 1 }, { unique: true })
  exports[name] = mongoose.model(name, schema, name)
}
mongoose.set('transactionAsyncLocalStorage', true)
