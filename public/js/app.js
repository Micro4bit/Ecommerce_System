const $ = (selector) => document.querySelector(selector)
const content = $('#content')
const dialog = new bootstrap.Modal('#dialog')
const editor = $('#editor')
const pages = {
  dashboard: ['ภาพรวม', 'grid'],
  warehouses: ['คลังสินค้า', 'buildings'],
  inventory: ['สินค้าคงคลัง', 'boxes'],
  products: ['สินค้า', 'box-seam'],
  partners: ['พาร์ทเนอร์', 'people'],
  reports: ['รายงานและประวัติ', 'bar-chart'],
  settings: ['ตั้งค่า', 'gear'],
}
const labels = {
  ...Object.fromEntries(Object.entries(pages).map(([k, v]) => [k, v[0]])),
  orders: 'รายการสต็อก',
  Carrier: 'ขนส่ง',
  Supplier: 'ซัพพลายเออร์',
  balance: 'ยอดคงเหลือ',
  tasks: 'รอดำเนินการ',
  categories: 'หมวดหมู่',
  units: 'หน่วยนับ',
  users: 'ผู้ใช้งาน',
  receive: 'รับเข้า',
  issue: 'เบิกออก',
  transfer: 'โอนย้าย',
  adjust: 'ปรับยอด',
  count: 'ตรวจนับ',
  approve: 'อนุมัติ',
  dispatch: 'จัดส่ง',
  submit: 'ส่งอนุมัติ',
  cancel: 'ยกเลิก',
  arrival: 'รับปลายทาง',
  reserve: 'จอง',
  damage: 'แยกชำรุด',
  dispose: 'นำของชำรุดออก',
  lost: 'สูญหาย',
  expired: 'หมดอายุ',
  extra: 'พบเกิน',
  seed: 'ยอดตั้งต้น',
  create: 'สร้าง',
  update: 'แก้ไข',
  delete: 'ลบ',
  archive: 'ปิดใช้งาน',
  login: 'เข้าสู่ระบบ',
  logout: 'ออกจากระบบ',
  DRAFT: 'ฉบับร่าง',
  PENDING: 'รออนุมัติ',
  APPROVED: 'อนุมัติแล้ว',
  IN_TRANSIT: 'กำลังขนส่ง',
  PARTIALLY_RECEIVED: 'รับบางส่วน',
  RECEIVED: 'รับแล้ว',
  COMPLETED: 'เสร็จสิ้น',
  CANCELLED: 'ยกเลิกแล้ว',
  external: 'บริษัทขนส่งภายนอก',
  company: 'รถบริษัท',
  pickup: 'รับด้วยตนเอง',
  all: 'ทั้งหมด',
  awaiting: 'รอรับ',
  transactions: 'ความเคลื่อนไหว',
  low: 'ใกล้หมด',
  activitylogs: 'ประวัติการใช้งาน',
  profile: 'บัญชีของฉัน',
  roles: 'สิทธิ์การใช้งาน',
  organization: 'องค์กร',
  general: 'ทั่วไป',
  minimums: 'จำนวนขั้นต่ำ',
}
const names = {
  code: 'รหัส',
  name: 'ชื่อ',
  address: 'ที่อยู่',
  province: 'จังหวัด',
  postal: 'รหัสไปรษณีย์',
  phone: 'เบอร์โทร',
  manager: 'ผู้ดูแล',
  unit: 'หน่วยนับ',
  warehouse: 'คลัง',
  zone: 'โซน',
  rack: 'แถว',
  shelf: 'ชั้น',
  bin: 'ช่อง',
  sku: 'SKU',
  barcode: 'บาร์โค้ด',
  category: 'หมวดหมู่',
  cost: 'ต้นทุนต่อหน่วย',
  image: 'พาธรูปภาพ',
  description: 'รายละเอียด',
  contact: 'ผู้ติดต่อ',
  email: 'อีเมล',
  note: 'หมายเหตุ',
  active: 'สถานะ',
  nickname: 'ชื่อเล่น',
  student: 'รหัสนักศึกษา',
  role: 'บทบาท',
  warehouses: 'คลังที่รับผิดชอบ',
  type: 'ประเภท',
  product: 'สินค้า',
  destination: 'คลังปลายทาง',
  sourceName: 'ผู้ฝาก / แหล่งที่มา',
  recipient: 'ผู้รับ',
  reference: 'เอกสารอ้างอิง',
  reason: 'เหตุผล',
  carrierName: 'บริษัทขนส่ง',
  tracking: 'เลขพัสดุ',
  method: 'วิธีขนส่ง',
  eta: 'คาดว่าจะถึง',
  driver: 'คนขับ',
  vehicle: 'ทะเบียนรถ',
  adjustment: 'ประเภทการปรับ',
  minimum: 'ขั้นต่ำ',
}
const provinces = [
  'กรุงเทพมหานคร',
  'กระบี่',
  'กาญจนบุรี',
  'กาฬสินธุ์',
  'กำแพงเพชร',
  'ขอนแก่น',
  'จันทบุรี',
  'ฉะเชิงเทรา',
  'ชลบุรี',
  'ชัยนาท',
  'ชัยภูมิ',
  'ชุมพร',
  'เชียงราย',
  'เชียงใหม่',
  'ตรัง',
  'ตราด',
  'ตาก',
  'นครนายก',
  'นครปฐม',
  'นครพนม',
  'นครราชสีมา',
  'นครศรีธรรมราช',
  'นครสวรรค์',
  'นนทบุรี',
  'นราธิวาส',
  'น่าน',
  'บึงกาฬ',
  'บุรีรัมย์',
  'ปทุมธานี',
  'ประจวบคีรีขันธ์',
  'ปราจีนบุรี',
  'ปัตตานี',
  'พระนครศรีอยุธยา',
  'พะเยา',
  'พังงา',
  'พัทลุง',
  'พิจิตร',
  'พิษณุโลก',
  'เพชรบุรี',
  'เพชรบูรณ์',
  'แพร่',
  'ภูเก็ต',
  'มหาสารคาม',
  'มุกดาหาร',
  'แม่ฮ่องสอน',
  'ยโสธร',
  'ยะลา',
  'ร้อยเอ็ด',
  'ระนอง',
  'ระยอง',
  'ราชบุรี',
  'ลพบุรี',
  'ลำปาง',
  'ลำพูน',
  'เลย',
  'ศรีสะเกษ',
  'สกลนคร',
  'สงขลา',
  'สตูล',
  'สมุทรปราการ',
  'สมุทรสงคราม',
  'สมุทรสาคร',
  'สระแก้ว',
  'สระบุรี',
  'สิงห์บุรี',
  'สุโขทัย',
  'สุพรรณบุรี',
  'สุราษฎร์ธานี',
  'สุรินทร์',
  'หนองคาย',
  'หนองบัวลำภู',
  'อ่างทอง',
  'อำนาจเจริญ',
  'อุดรธานี',
  'อุตรดิตถ์',
  'อุทัยธานี',
  'อุบลราชธานี',
]
const configs = {
  warehouses:
    'code name address province postal phone manager active',
  products: 'sku name barcode category unit cost image description active',
  units: 'name active',
  categories: 'name active',
  partners: 'code name contact phone email address note active',
  users: 'student nickname name role warehouses active',
}
const tabs = {
  products: ['products', 'categories', 'units'],
  warehouses: ['warehouses'],
  partners: ['Carrier', 'Supplier'],
  inventory: ['balance', 'tasks', 'awaiting'],
  reports: ['transactions', 'inventory', 'transfer', 'low', 'activitylogs'],
  settings: ['profile', 'users', 'roles', 'organization', 'general'],
}
const actions = ['receive', 'issue', 'transfer', 'count', 'adjust']
const money = (n) =>
  Number(n).toLocaleString('th-TH', { maximumFractionDigits: 2 })
const date = (value) =>
  value
    ? new Date(value).toLocaleString('th-TH', {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone: 'Asia/Bangkok',
      })
    : '—'
const day = (value) =>
  new Date(value).toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' })
const esc = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const tag = (value) =>
  '<span class="tag">' + esc(labels[value] || value) + '</span>'
const button = (action, label, primary = false) =>
  '<button type="button" data-action="' +
  esc(action) +
  '" class="btn ' +
  (primary ? 'btn-primary' : 'btn-light') +
  '">' +
  esc(label) +
  '</button>'
const actionSelect = (actions) =>
  '<select class="form-select row-actions" aria-label="จัดการรายการ">' +
  options(actions, '', 'จัดการ') +
  '</select>'
const options = (items, value = '', placeholder = '') =>
  (placeholder ? '<option value="">' + esc(placeholder) + '</option>' : '') +
  items
    .map(
      ([id, label]) =>
        '<option value="' +
        esc(id) +
        '" ' +
        ([value].flat().map(String).includes(String(id)) ? 'selected' : '') +
        '>' +
        esc(label) +
        '</option>',
    )
    .join('')
const choices = (keys) => keys.map((key) => [key, labels[key] || key])
const table = (head, rows) =>
  '<div class="table-responsive rounded border"><table class="table table-hover"><thead><tr>' +
  head
    .split('|')
    .map((h) => '<th>' + esc(h) + '</th>')
    .join('') +
  '</tr></thead><tbody>' +
  rows
    .map(
      (row) =>
        '<tr>' +
        row.map((cell) => '<td>' + (cell ?? '—') + '</td>').join('') +
        '</tr>',
    )
    .join('') +
  '</tbody></table></div>' +
  (rows.length ? '' : '<p class="text-center muted py-4">ไม่พบรายการ</p>')
let data,
  me,
  page,
  tab,
  scope = '',
  filters = {},
  charts = [],
  saving = false
const admin = () => me.role === 'Admin'
const manager = () => me.role !== 'Staff'
const allowed = (id) => admin() || me.warehouses.includes(id)
const get = (key, id) => data[key]?.find((row) => row._id === id)
const text = (key, id) => {
  const item =
    get(key, id) ||
    (key === 'destinations' ? get('warehouses', id) : null)
  return item?.name || item?.code || '—'
}
const show = (key, id) => esc(text(key, id))
const list = (key, includeInactive = false) =>
  data[key]
    .filter((row) => includeInactive || row.active !== false)
    .map((row) => [
      row._id,
      (row.sku || row.code || '') + (row.name ? ' ' + row.name : ''),
    ])
const matches = (...values) =>
  values
    .join(' ')
    .toLowerCase()
    .includes((filters.search || '').toLowerCase())
const inside = (row) =>
  !scope || row.warehouse === scope || row.destination === scope
const pending = (o) => ['IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(o.status)
const awaitingReceipt = (order) =>
  pending(order) && allowed(order.destination) && (!scope || order.destination === scope)
const inDate = (row) =>
  (!filters.from || day(row.createdAt) >= filters.from) &&
  (!filters.to || day(row.createdAt) <= filters.to)
const productMatch = (id) =>
  (!filters.product || filters.product === id) &&
  (!filters.category || get('products', id)?.category === filters.category)
const filterSelect = (key, items, title) =>
  '<select data-filter="' +
  key +
  '" class="form-select" aria-label="' +
  title +
  '">' +
  options(items, filters[key], title) +
  '</select>'
const search = () =>
  '<input class="form-control" type="search" data-filter="search" placeholder="ค้นหา…" aria-label="ค้นหา" value="' +
  esc(filters.search) +
  '">'
const dates = () =>
  ['from', 'to']
    .map(
      (key, i) =>
        '<label>' +
        (i ? 'ถึง' : 'ตั้งแต่') +
        ' <input type="date" class="form-control d-inline-block w-auto" data-filter="' +
        key +
        '" value="' +
        esc(filters[key]) +
        '"></label>',
    )
    .join('')
const toolbar = (html) => '<div class="toolbar">' + html + '</div>'
const panel = (title, body) =>
  '<section class="panel mb-3"><h2 class="mb-3">' +
  esc(title) +
  '</h2>' +
  body +
  '</section>'
const productThumb = (p) =>
  '<img alt="" src="' + esc(p?.image || '/images/placeholder.png') + '">'
document.addEventListener(
  'error',
  (event) => {
    if (
      event.target instanceof HTMLImageElement &&
      !event.target.src.endsWith('placeholder.png')
    )
      event.target.src = '/images/placeholder.png'
  },
  true,
)

async function api(path, method = 'GET', body, key) {
  const headers = { 'Content-Type': 'application/json', 'X-Warehouse': '1' }
  if (key) headers['Idempotency-Key'] = key
  const response = await fetch('/api/' + path, {
    method,
    headers,
    body: JSON.stringify(body),
  })
  const result = await response.json()
  if (response.status === 401) loginPage()
  if (!response.ok) throw Error(result.message)
  return result
}
function loginPage() {
  me = null
  data = null
  scope = ''
  dialog.hide()
  $('#shell').hidden = true
  $('#login').hidden = false
  $('#signin').reset()
  $('#student').focus()
}
$('#signin').onsubmit = async (event) => {
  event.preventDefault()
  try {
    await api('auth/login', 'POST', { student: $('#student').value.trim() })
    $('#loginError').textContent = ''
    history.replaceState(null, '', '#dashboard')
    await refresh()
  } catch (error) {
    $('#loginError').textContent = error.message
  }
}
$('#logout').onclick = async () => {
  await api('auth/logout', 'POST', {})
  loginPage()
}
$('#compact').onclick = () => $('#shell').classList.toggle('compact')
$('#bell').onclick = () => {
  location.hash = 'inventory/awaiting'
}
$('#scope').onchange = (event) => {
  scope = event.target.value
  filters = {}
  render()
}
async function refresh() {
  data = await api('dashboard')
  me = data.me
  $('#login').hidden = true
  $('#shell').hidden = false
  $('#account').innerHTML =
    '<b>' +
    esc((me.nickname || me.name)[0]) +
    '</b><span>' +
    esc(me.nickname || me.name) +
    ' · ' +
    me.role +
    '</span>'
  if (!get('warehouses', scope)) scope = ''
  $('#scope').innerHTML = options(list('warehouses', true), scope, 'ทุกคลังสินค้า')
  render()
}
function render() {
  charts.forEach((chart) => chart.destroy())
  charts = []
  content.classList.remove('overview')
  const [route, part] = location.hash.slice(1).split('/')
  page = Object.hasOwn(pages, route) ? route : 'dashboard'
  tab = tabs[page]?.includes(part) ? part : tabs[page]?.[0]
  if (tab === 'users' && !admin()) tab = 'profile'
  $('#nav').innerHTML = Object.entries(pages)
    .map(
      ([key, [name, icon]]) =>
        '<a class="side-link ' +
        (page === key ? 'active' : '') +
        '" title="' +
        name +
        '" href="#' +
        key +
        '"><i class="bi bi-' +
        icon +
        '"></i><span>' +
        name +
        '</span></a>',
    )
    .join('')
  $('#title').textContent = pages[page][0]
  document.title = pages[page][0] + ' · Warehouse'
  $('#bell').classList.toggle(
    'text-primary',
    data.orders.some(awaitingReceipt),
  )
  const nav = tabs[page]
    ? '<div class="tabs">' +
      tabs[page]
        .filter((t) => t !== 'users' || admin())
        .map(
          (t) =>
            '<button class="' +
            (t === tab ? 'active' : '') +
            '" data-action="tab:' +
            t +
            '">' +
            labels[t] +
            '</button>',
        )
        .join('') +
      '</div>'
    : ''
  content.innerHTML =
    '<h1 class="mb-4">' +
    pages[page][0] +
    '</h1>' +
    nav +
    '<div id="view"></div>'
  const views = { dashboard, inventory, partners: () => catalog('partners'), reports, settings }
  if (views[page]) views[page]()
  else catalog(tab)
}
window.onhashchange = () => {
  filters = {}
  dialog.hide()
  if (me) render()
}
$('#nav').onclick = () => bootstrap.Offcanvas.getInstance('#sidebar')?.hide()
content.addEventListener('input', (event) => {
  const key = event.target.dataset.filter
  if (!key) return
  filters[key] = event.target.value
  const cursor = event.target.selectionStart
  render()
  const field = content.querySelector('[data-filter="' + key + '"]')
  field?.focus()
  if (cursor != null) field.setSelectionRange(cursor, cursor)
})
function modal(title, html, submit, submitLabel = 'บันทึก') {
  $('#modalTitle').textContent = title
  $('#fields').oninput = null
  $('#fields').onchange = null
  $('#fields').innerHTML = html
  $('#save').hidden = !submit
  $('#save').textContent = submitLabel
  $('#error').textContent = ''
  const key = crypto.randomUUID()
  editor.onsubmit = async (event) => {
    event.preventDefault()
    if (!submit || saving) return
    saving = true
    $('#save').disabled = true
    try {
      await submit(Object.fromEntries(new FormData(editor)), key)
      dialog.hide()
      await refresh()
    } catch (error) {
      $('#error').textContent = error.message
    } finally {
      saving = false
      $('#save').disabled = false
    }
  }
  dialog.show()
}
function formatPhone(value) {
  const digits = value.replace(/[^0-9]/g, '')
  return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)]
    .filter(Boolean)
    .join('-')
}
editor.addEventListener('input', (event) => {
  if (event.target.name === 'phone') event.target.value = formatPhone(event.target.value)
})

function field(
  key,
  value = '',
  items = null,
  required = false,
  type = 'text',
  title = names[key],
) {
  if (key === 'phone') {
    type = 'tel'
    value = formatPhone(String(value ?? ''))
  }
  const attributes =
    ' class="' +
    (items ? 'form-select' : 'form-control') +
    '" name="' +
    key +
    '" ' +
    (required ? 'required' : '')
  const control = items
    ? '<select' +
      attributes +
      (key === 'warehouses' ? ' multiple' : '') +
      '>' +
      options(items, value, key === 'warehouses' ? '' : 'เลือก' + title) +
      '</select>'
    : '<input' +
      attributes +
      ' type="' +
      type +
      '" value="' +
      esc(value) +
      '" ' +
      (type === 'tel' ? 'inputmode="tel" autocomplete="tel" pattern="[0-9]{3}-[0-9]{3}-[0-9]{4}" placeholder="XXX-XXX-XXXX" title="กรอกเบอร์โทร 10 หลัก" ' : '') +
      (type === 'number'
        ? 'min="0" step="' +
          (key === 'cost' ? 'any' : '1') +
          '"'
        : '') +
      '>'
  return (
    '<label class="col-12 col-md-6">' +
    title +
    (required ? ' *' : '') +
    control +
    '</label>'
  )
}
const grid = (html) => '<div class="row g-3">' + html + '</div>'
function edit(tableName, id) {
  const row = get(tableName, id) || {
    warehouse: scope,
    type: tab,
    active: true,
  }
  const selects = {
    warehouse: list('warehouses'),
    manager: list('managers'),
    category: list('categories'),
    warehouses: list('warehouses'),
    role: choices(['Admin', 'Manager', 'Staff']),
    active: [
      ['true', 'ใช้งาน'],
      ['false', 'ปิดใช้งาน'],
    ],
  }
  if (tableName === 'products') selects.unit = list('units')
  if (tableName === 'warehouses') {
    selects.province = provinces.map((province) => [province, province])
    if (row.province && !provinces.includes(row.province))
      selects.province.unshift([row.province, row.province + ' (ค่าเดิม)'])
  }
  const html = configs[tableName]
    .split(' ')
    .filter(
      (k) =>
        !(k === 'warehouse' && id) &&
        !(k === 'active' && tableName === 'warehouses' && !admin()),
    )
    .map((k) =>
      field(
        k,
        row[k],
        selects[k],
        [
          'sku',
          'code',
          'name',
          'warehouse',
          'role',
          'category',
          'student',
          'type',
          'active',
        ].includes(k) ||
          (tableName === 'products' && k === 'unit'),
        k === 'cost'
          ? 'number'
          : k === 'email'
            ? 'email'
            : 'text',
      ),
    )
    .join('')
  modal((id ? 'แก้ไข' : 'เพิ่ม') + labels[tableName === 'partners' ? tab : tableName], grid(html), async (body) => {
    if (tableName === 'partners') body.type = tab
    if (tableName === 'products') body.cost = Number(body.cost)
    if (tableName === 'users')
      body.warehouses = new FormData(editor).getAll('warehouses')
    await api(tableName + (id ? '/' + id : ''), id ? 'PUT' : 'POST', body)
  })
}
function catalog(key) {
  const rows = data[key].filter(
    (r) =>
      (key !== 'partners' || r.type === tab) &&
      (!filters.active || String(r.active) === filters.active) &&
      matches(r.code, r.name, r.sku, r.barcode, r.student, r.province, r.contact, r.phone),
  )
  const create = manager() && (key !== 'warehouses' || admin())
  let html = toolbar(
    search() +
      filterSelect(
        'active',
        [
          ['true', 'ใช้งาน'],
          ['false', 'ปิดใช้งาน'],
        ],
        'ทุกสถานะ',
      ) +
      (create ? button('edit:' + key, '+ เพิ่ม' + labels[key === 'partners' ? tab : key], true) : ''),
  )
  const columns = {
    warehouses: ['code', 'name', 'province', 'manager'],
    products: ['sku', 'name', 'category', 'unit', 'cost'],
    users: ['student', 'name', 'role'],
    partners: ['code', 'name', 'contact', 'phone', 'email'],
  }[key] || ['name']
  const refs = {
    warehouse: 'warehouses',
    manager: 'managers',
    unit: 'units',
    category: 'categories',
  }
  html += table(
    columns.map((k) => names[k]).join('|') + '|สถานะ|จัดการ',
    rows.map((r) => [
      ...columns.map((k) => (refs[k] ? show(refs[k], r[k]) : esc(r[k]))),
      tag(r.active ? 'ใช้งาน' : 'ปิดใช้งาน'),
      actionSelect([
        ['detail:' + key + ':' + r._id, 'ดู'],
        ...(manager() ? [['edit:' + key + ':' + r._id, 'แก้ไข']] : []),
        ...(create ? [['delete:' + key + ':' + r._id, 'ลบ']] : []),
      ]),
    ]),
  )
  $('#view').innerHTML = '<div class="panel">' + html + '</div>'
}
function detail(key, id, section = 'info') {
  const row = get(key, id)
  const refs = {
    warehouse: 'warehouses',
    manager: 'managers',
    category: 'categories',
    unit: 'units',
  }
  const sections = {
    info: 'ข้อมูลทั่วไป',
    stock: 'สินค้าคงคลัง',
    history: 'ประวัติ',
    config: 'ตั้งค่า',
  }
  let html =
    key === 'warehouses'
      ? toolbar(
          Object.entries(sections)
            .map(([k, v]) =>
              button('detail:' + key + ':' + id + ':' + k, v, k === section),
            )
            .join(''),
        )
      : ''
  if (section === 'info')
    html +=
      '<dl class="row">' +
      configs[key]
        .split(' ')
        .map(
          (k) =>
            '<dt class="col-5">' +
            names[k] +
            '</dt><dd class="col-7">' +
            (k === 'active'
              ? row.active
                ? 'ใช้งาน'
                : 'ปิดใช้งาน'
              : k === 'warehouses'
                ? esc(
                    row.warehouses.map((w) => text('warehouses', w)).join(', '),
                  )
                : refs[k] && !(k === 'unit' && key === 'warehouses')
                  ? show(refs[k], row[k])
                  : esc(labels[row[k]] || row[k])) +
            '</dd>',
        )
        .join('') +
      '</dl>'
  if (section === 'stock' || key === 'products')
    html += inventoryTable(
      stockRows().filter((r) =>
        key === 'products' ? r.product === id : r.warehouse === id,
      ),
      false,
    )
  if (section === 'config')
    html += manager()
      ? button('edit:warehouses:' + id, 'แก้ไขคลังสินค้า')
      : 'สิทธิ์ดูข้อมูล'
  if (section === 'history')
    html += activity(
      data.activitylogs.filter((r) =>
        [r.warehouse, r.destination].includes(id),
      ),
    )
  if (key === 'products') {
    html += orderTable(data.orders.filter((o) => o.lines.some((l) => l.product === id)))
    html += movements(data.transactions.filter((t) => t.product === id))
  }
  modal(row.name || row.code, html)
}
function stockRows() {
  const products = new Map(data.products.map(p => [p._id, p]))
  const key = (row) => row.warehouse + ':' + row.product
  const minimums = new Map(data.minimums.map(r => [key(r), r.minimum]))
  const available = (r) => r.onHand - r.reserved - r.damaged
  const totals = new Map()
  for (const row of data.inventory)
    totals.set(key(row), (totals.get(key(row)) || 0) + available(row))
  return data.inventory.map((row) => {
    const minimum = minimums.get(key(row)) || 0
    const total = totals.get(key(row))
    return {
      ...row,
      p: products.get(row.product),
      minimum,
      available: available(row),
      state: total === 0 ? 'หมด' : total <= minimum ? 'ใกล้หมด' : 'ปกติ',
    }
  })
}
function inventoryTable(rows, controls = true) {
  return table(
    'รูป|SKU|สินค้า|คลัง|มีอยู่|จอง|ชำรุด|พร้อมใช้|ขั้นต่ำต่อคลัง|สถานะ' +
      (controls ? '|จัดการ' : ''),
    rows.map((r) => [
      productThumb(r.p),
      esc(r.p.sku),
      esc(r.p.name),
      show('warehouses', r.warehouse),
      r.onHand,
      r.reserved,
      r.damaged,
      r.available + ' ' + show('units', r.p.unit),
      r.minimum,
      tag(r.state),
      ...(controls
        ? [
            actionSelect([
              ['stock:issue:' + r._id, 'เบิกออก'],
              ...(manager() ? [['minimum:' + r._id, 'ขั้นต่ำ']] : []),
            ]),
          ]
        : []),
    ]),
  )
}
const quick = () =>
  actions
    .filter((k) => manager() || k !== 'adjust')
    .map((k) => button('stock:' + k, labels[k], k === 'receive'))
    .join('')
function inventory() {
  if (tab !== 'balance') return stockTasks()
  const rows = stockRows().filter(
    (r) =>
      inside(r) &&
      productMatch(r.product) &&
      matches(r.p.name, r.p.sku, r.p.barcode) &&
      (!filters.state || r.state === filters.state),
  )
  $('#view').innerHTML =
    toolbar(quick()) +
    '<div class="panel">' +
    toolbar(
      search() +
        filterSelect('category', list('categories'), 'ทุกหมวดหมู่') +
        filterSelect('state', choices(['ปกติ', 'ใกล้หมด', 'หมด']), 'ทุกสถานะ'),
    ) +
    inventoryTable(rows) +
    '</div>'
}
function lineForm(type, product) {
  return (
    '<div class="line border-bottom py-2">' +
    grid(
      field('product', product, list('products'), true) +
        field(
          'qty',
          '',
          null,
          true,
          'number',
          type === 'count' ? 'จำนวนที่นับได้' : 'จำนวน',
        ) +
        (type === 'receive' ? field('cost', '', null, true, 'number') : '') +
        '<div class="col-md-6 d-flex align-items-end justify-content-between"><small class="balance"></small>' +
        button('removeLine', 'ลบ') +
        '</div>',
    ) +
    '</div>'
  )
}
const carrierName = (o) => o?.carrierName || (o?.carrier ? text('partners', o.carrier) : '')
function endpoints(o) {
  if (!o) return ['—', '—']
  const wh = text('destinations', o.warehouse)
  const legacy = o.partner ? text('partners', o.partner) : ''
  if (o.type === 'receive') return [o.sourceName || legacy || '—', wh]
  if (o.type === 'issue') return [wh, o.recipient || legacy || '—']
  return [wh, text('destinations', o.destination)]
}
function partnerField(type, value = '', required = false) {
  const key = type === 'Carrier' ? 'carrierName' : 'sourceName'
  const title = type === 'Carrier' ? 'บริษัทขนส่ง' : 'ซัพพลายเออร์ / ผู้ฝาก'
  const choices = data.partners.filter(p => p.active && p.type === type)
  return field(key, value, null, required, 'text', title)
    .replace('type="text"', 'type="text" maxlength="160" placeholder="เลือกหรือพิมพ์ชื่อ" list="' + key + '-list"') +
    '<datalist id="' + key + '-list">' + choices.map(p =>
      '<option value="' + esc(p.name) + '">' + esc(p.code) + '</option>').join('') + '</datalist>'
}
function linkPartners(body) {
  for (const [type, key, ref] of [['Carrier', 'carrierName', 'carrier'], ['Supplier', 'sourceName', 'partner']]) {
    if (!body[key]) continue
    const matches = data.partners.filter(p => p.type === type && p.active && p.name === body[key].trim())
    if (matches.length === 1) body[ref] = matches[0]._id
  }
}
function stock(type, id) {
  const row = get('inventory', id)
  const wh = row?.warehouse || scope || list('warehouses')[0]?.[0]
  let html =
    field('warehouse', wh, list('warehouses'), true, 'text',
      type === 'receive' ? 'คลังที่รับเข้า' : type === 'transfer' ? 'คลังต้นทาง' : 'คลัง')
  if (type === 'transfer')
    html +=
      field('destination', '', list('destinations'), true) +
      field(
        'method',
        'pickup',
        choices(['pickup', 'external', 'company']),
        true,
      ) +
      field('eta', '', null, false, 'date') +
      field('vehicle') +
      field('driver') +
      field('phone')
  if (type === 'receive') {
    html = '<div class="col-12">รับของจากคลังในระบบ? <a href="#inventory/awaiting" data-action="awaiting">เปิดใบโอนรอรับ</a></div>' +
      partnerField('Supplier', '', true) + html
  }
  if (type === 'issue') html += field('recipient', '', null, true)
  if (['transfer', 'receive', 'issue'].includes(type))
    html +=
      partnerField('Carrier') +
      field('tracking') +
      field('reference')
  if (type === 'adjust')
    html += field(
      'adjustment',
      '',
      choices(['damage', 'dispose', 'lost', 'expired', 'extra']),
      true,
    )
  if (['adjust', 'issue'].includes(type))
    html += field('reason', '', null, true)
  html += field('note')
  if (type === 'transfer')
    html +=
      '<label class="col-12"><input type="checkbox" name="draft"> เก็บเป็นฉบับร่าง</label>'
  modal(
    labels[type],
    grid(html) +
      '<div id="lines">' +
      lineForm(type, row?.product) +
      '</div><div class="mt-3">' +
      button('addLine:' + type, '+ เพิ่มรายการ') +
      '</div>',
    async (body, key) => {
      if (type === 'transfer' && body.warehouse === body.destination)
        throw new Error('กรุณาเลือกคลังปลายทางต่างจากคลังต้นทาง')
      body.lines = [...editor.querySelectorAll('.line')].map((line) => {
        const entry = {
          product: line.querySelector('[name=product]').value,
          qty: Number(line.querySelector('[name=qty]').value),
        }
        if (type === 'receive')
          entry.cost = Number(line.querySelector('[name=cost]').value)
        return entry
      })
      body.draft = body.draft === 'on'
      linkPartners(body)
      await api('inventory/' + type, 'POST', body, key)
    },
    ['adjust', 'count', 'transfer'].includes(type)
      ? 'สร้างรายการ'
      : 'ยืนยันรายการ',
  )
  $('#fields').oninput = () => updateBalance(type)
  $('#fields').onchange = (event) => {
    if (type === 'receive' && event.target.name === 'product') {
      const line = event.target.closest('.line')
      line.querySelector('[name=cost]').value =
        get('products', event.target.value)?.cost ?? ''
    }
    updateBalance(type)
  }
  updateBalance(type)
}
function updateBalance(type) {
  if (!$('#lines')) return
  for (const line of document.querySelectorAll('.line')) {
    const product = line.querySelector('[name=product]').value
    const qty = Number(line.querySelector('[name=qty]').value)
    const row = stockRows().find(
      (r) =>
        r.product === product && r.warehouse === editor.elements.warehouse.value,
    )
    const before = row?.onHand || 0
    const adjustment = editor.elements.adjustment?.value
    let summary = 'มีอยู่ ' + before + ' · พร้อมใช้ ' + (row?.available || 0)
    if (type === 'count') summary += ' · ส่วนต่าง ' + (qty - before)
    if (type === 'adjust')
      summary +=
        ' · หลังปรับ ' +
        (before +
          (adjustment === 'extra' ? qty : adjustment === 'damage' ? 0 : -qty))
    line.querySelector('.balance').textContent = product ? summary : ''
  }
}
function orderTable(rows) {
  return table(
    'เลขรายการ|ประเภท|ต้นทาง / ผู้ฝาก|ปลายทาง / ผู้รับ|สถานะ|รายการ|ขนส่ง|เลขพัสดุ|ผู้สร้าง|ผู้ส่ง|ผู้รับ|วันที่',
    rows.map((o) => {
      const people = (action) =>
        esc(
          o.timeline
            .filter((t) => t.action === action)
            .map((t) => t.name)
            .join(', '),
        )
      return [
        button('order:' + o._id, o.number),
        labels[o.type],
        ...endpoints(o).map(esc),
        tag(o.status),
        o.lines.length,
        esc(carrierName(o) || '—'),
        esc(o.tracking),
        esc(o.timeline[0].name),
        people('dispatch'),
        people('receive'),
        date(o.createdAt),
      ]
    }),
  )
}
function stockTasks() {
  const rows = data.orders.filter(o =>
    (tab === 'awaiting' ? awaitingReceipt(o) :
      inside(o) && ['DRAFT', 'PENDING', 'APPROVED', 'IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(o.status)) &&
    matches(o.number, o.tracking, carrierName(o), ...endpoints(o)))
  $('#view').innerHTML = toolbar(search()) + table(
    'รายการ|ประเภท|ต้นทาง|ปลายทาง|ขนส่ง|เลขพัสดุ|สถานะ',
    rows.map(o => [
      button('order:' + o._id, o.number), labels[o.type], ...endpoints(o).map(esc),
      esc(carrierName(o) || labels[o.method] || '—'), esc(o.tracking || '—'), tag(o.status),
    ]),
  )
}
function order(id) {
  const o = get('orders', id)
  const origin = allowed(o.warehouse)
  const controls = []
  if (origin && o.status === 'DRAFT') controls.push('submit')
  if (origin && manager() && o.status === 'PENDING') controls.push('approve')
  if (origin && o.status === 'APPROVED') controls.push('dispatch')
  if (allowed(o.destination) && pending(o)) controls.push('receive')
  if (
    origin &&
    ['DRAFT', 'PENDING', 'APPROVED'].includes(o.status) &&
    (manager() || me._id === o.timeline[0].user)
  )
    controls.push('cancel')
  const details = [
    [o.type === 'receive' ? 'คลังที่รับเข้า' : 'คลังต้นทาง', text('destinations', o.warehouse)],
    ['ปลายทาง', text('destinations', o.destination)],
    [o.type === 'receive' ? 'ผู้ฝาก / แหล่งที่มา' : 'ลูกค้า', o.sourceName || text('partners', o.partner)],
    ['วิธีขนส่ง', labels[o.method]],
    ['บริษัทขนส่ง', carrierName(o)],
    ['ปรับยอด', labels[o.adjustment]],
    ...[
      'tracking',
      'recipient',
      'reference',
      'vehicle',
      'driver',
      'phone',
      'eta',
      'reason',
      'note',
    ].map((k) => [names[k], o[k]]),
  ]
  const info = details
    .filter(([, v]) => v && v !== '—')
    .map(
      ([k, v]) =>
        '<div class="col-md-6"><small>' + k + '</small> ' + esc(v) + '</div>',
    )
    .join('')
  modal(
    o.number + ' · ' + labels[o.type],
    tag(o.status) +
      grid(info) +
      (o.type === 'count'
        ? table(
            'สินค้า|ในระบบ|นับจริง|ส่วนต่าง',
            o.lines.map((l) => [
              show('products', l.product),
              l.expected,
              l.qty,
              l.qty - l.expected,
            ]),
          )
        : table(
            'สินค้า|จำนวน|หน่วย|ต้นทุน' +
              (o.type === 'transfer' ? '|รับโอนแล้ว|ระหว่างทาง' : ''),
            o.lines.map((l) => [
              show('products', l.product),
              l.qty,
              show('units', get('products', l.product).unit),
              money(l.cost),
              ...(o.type === 'transfer'
                ? [l.received, pending(o) ? l.qty - l.received : 0]
                : []),
            ]),
          )) +
      '<h3 class="my-3">ประวัติรายการ</h3>' +
      table(
        'ขั้นตอน|เวลา|ผู้ดำเนินการ|รหัสนักศึกษา|หมายเหตุ',
        o.timeline.map((t) => [
          labels[t.action],
          date(t.time),
          esc(t.name),
          esc(t.student),
          esc(t.note),
        ]),
      ) +
      '<div class="mt-3">' +
      toolbar(
        controls
          .map((a) =>
            button(
              'transition:' + id + ':' + a,
              a === 'receive' ? 'ยืนยันรับ' : labels[a],
              a !== 'cancel',
            ),
          )
          .join('') + button('print', 'พิมพ์'),
      ) +
      '</div>',
  )
}
function transition(id, action) {
  const o = get('orders', id)
  let html = ''
  if (action === 'receive')
    html = o.lines
      .map((l, i) =>
        field(
          'qty' + i,
          l.qty - l.received,
          null,
          true,
          'number',
          esc(text('products', l.product)) + ' · รอรับ ' + (l.qty - l.received),
        ),
      )
      .join('')
  if (action === 'dispatch' && o.method === 'external')
    html =
      partnerField('Carrier', carrierName(o), true) +
      field('tracking', o.tracking, null, true)
  if (action === 'dispatch' && o.method === 'company')
    html =
      field('driver', o.driver, null, true) +
      field('vehicle', o.vehicle, null, true)
  modal(
    labels[action] + ' · ' + o.number,
    grid(
      html +
        field(
          'note',
          '',
          null,
          false,
          'text',
          action === 'receive' ? 'หมายเหตุ / เหตุผลที่รับไม่ครบ' : 'หมายเหตุ',
        ),
    ),
    async (body, key) => {
      if (action === 'receive')
        body.quantities = o.lines.map((l, i) => Number(body['qty' + i]))
      linkPartners(body)
      await api('orders/' + id + '/' + action, 'POST', body, key)
    },
    'ยืนยัน' + labels[action],
  )
}
function movementDetails(r) {
  const o = get('orders', r.order)
  const [origin, destination] = endpoints(o)
  return [
    ['เลขรายการ', esc(r.number)],
    ['เอกสาร', o ? button('order:' + o._id, o.number) : '—'],
    ['ประเภท', esc(labels[r.type] || r.type)],
    ['สินค้า', show('products', r.product)],
    ['คลัง', show('warehouses', r.warehouse)],
    ['ต้นทาง', esc(origin)],
    ['ปลายทาง', esc(destination)],
    ['ก่อน', r.before],
    ['เปลี่ยน', r.change],
    ['หลัง', r.after],
    ['จอง ±', r.reservedChange || 0],
    ['ชำรุด ±', r.damagedChange || 0],
    ['ขนส่ง', esc(carrierName(o))],
    ['พัสดุ', esc(o?.tracking)],
    ['ผู้ดำเนินการ', esc(r.name)],
    ['เวลา', date(r.createdAt)],
    ['เหตุผล', esc(r.reason)],
  ]
}
function movements(rows) {
  return table(
    'เลขรายการ|เอกสาร|ประเภท|สินค้า|คลัง|ต้นทาง|ปลายทาง|ก่อน|เปลี่ยน|หลัง|จอง ±|ชำรุด ±|ขนส่ง|พัสดุ|ผู้ดำเนินการ|เวลา|เหตุผล',
    rows.map((r) => movementDetails(r).map(([, value]) => value)),
  )
}
function reportDetails(title, fields) {
  modal(
    title,
    '<dl class="row g-3 mb-0">' +
      fields
        .map(
          ([label, value]) =>
            '<div class="col-12 col-sm-6"><dt class="muted small">' +
            label +
            '</dt><dd class="mb-0 text-break">' +
            (value === '' || value == null ? '—' : value) +
            '</dd></div>',
        )
        .join('') +
      '</dl>',
  )
}
function showReportDetails(kind, id) {
  if (kind === 'transactions') {
    const row = get(kind, id)
    reportDetails('รายละเอียดรายการ · ' + row.number, movementDetails(row))
  }
  if (kind === 'activitylogs') {
    const row = get(kind, id)
    reportDetails('รายละเอียดกิจกรรม', [
      ['วันเวลา', date(row.createdAt)],
      ['ผู้ดำเนินการ', esc(row.name)],
      ['รหัสนักศึกษา', esc(row.student)],
      ['กิจกรรม', esc(labels[row.action] || row.action)],
      ['ข้อมูล', esc(labels[row.resource] || row.resource)],
      ['รายละเอียด', esc(row.detail)],
    ])
  }
  if (kind === 'inventory') {
    const row = stockRows().find((item) => item._id === id)
    reportDetails('รายละเอียดสต็อก · ' + row.p.name, [
      ['SKU', esc(row.p.sku)],
      ['คลัง', show('warehouses', row.warehouse)],
      ['มีอยู่', row.onHand],
      ['จอง', row.reserved],
      ['ชำรุด', row.damaged],
      ['พร้อมใช้', row.available + ' ' + show('units', row.p.unit)],
      ['ขั้นต่ำต่อคลัง', row.minimum],
      ['สถานะ', tag(row.state)],
    ])
  }
}
const reportButton = (kind, id) => {
  const action = kind === 'transfer' ? 'order:' + id : 'report-detail:' + kind + ':' + id
  return `<button type="button" class="btn report-detail-button" data-action="${esc(action)}"
    ><i class="bi bi-file-earmark-text" aria-hidden="true"></i> ดูรายละเอียด</button>`
}
let exportReport

function activity(rows) {
  return table(
    'วันเวลา|ผู้ดำเนินการ|รหัสนักศึกษา|กิจกรรม|ข้อมูล|รายละเอียด',
    rows.map((r) => [
      date(r.createdAt),
      esc(r.name),
      esc(r.student),
      labels[r.action],
      labels[r.resource],
      esc(r.detail),
    ]),
  )
}
function reports() {
  const people = [
    ...new Set([...data.transactions, ...data.activitylogs].map((r) => r.name)),
  ]
  let tools = button('csv', 'ส่งออก CSV') + button('print', 'พิมพ์')
  let body
  if (tab === 'inventory' || tab === 'low') {
    const rows = stockRows().filter(
      (r) =>
        inside(r) &&
        productMatch(r.product) &&
        (tab === 'inventory' || r.state !== 'ปกติ'),
    )
    exportReport = () => inventoryTable(rows, false)
    body = table(
      'สินค้า|คลัง|พร้อมใช้|สถานะ|รายละเอียด',
      rows.map((r) => [
        esc(r.p.name),
        show('warehouses', r.warehouse),
        r.available + ' ' + show('units', r.p.unit),
        tag(r.state),
        reportButton('inventory', r._id),
      ]),
    )
  } else {
    tools +=
      dates() +
      filterSelect(
        'user',
        people.map((p) => [p, p]),
        'ทุกคน',
      )
    const match = (r) =>
      inside(r) && inDate(r) && (!filters.user || r.name === filters.user)
    if (tab === 'activitylogs') {
      const rows = data.activitylogs.filter(match)
      exportReport = () => activity(rows)
      body = table(
        'วันเวลา|กิจกรรม|ผู้ดำเนินการ|รายละเอียด',
        rows.map((r) => [
          date(r.createdAt),
          esc(labels[r.action] || r.action),
          esc(r.name),
          reportButton(tab, r._id),
        ]),
      )
    }
    if (tab === 'transfer') {
      const rows = data.orders.filter(
        (o) =>
          o.type === 'transfer' &&
          inside(o) &&
          inDate(o) &&
          o.lines.some((l) => productMatch(l.product)) &&
          (!filters.user || o.timeline.some((t) => t.name === filters.user)),
      )
      exportReport = () => orderTable(rows)
      body = table(
        'เลขรายการ|เส้นทาง|สถานะ|วันเวลา|รายละเอียด',
        rows.map((o) => [
          esc(o.number),
          endpoints(o).map(esc).join(' → '),
          tag(o.status),
          date(o.createdAt),
          reportButton('transfer', o._id),
        ]),
      )
    }
    if (tab === 'transactions') {
      tools += filterSelect(
        'type',
        choices([...new Set(data.transactions.map((t) => t.type))]),
        'ทุกประเภท',
      )
      const rows = data.transactions.filter(
        (t) =>
          match(t) &&
          productMatch(t.product) &&
          (!filters.type || filters.type === t.type),
      )
      exportReport = () => movements(rows)
      body = table(
        'สินค้า|คลัง|ประเภท|เปลี่ยนแปลง|วันเวลา|รายละเอียด',
        rows.map((r) => [
          show('products', r.product),
          show('warehouses', r.warehouse),
          esc(labels[r.type] || r.type),
          r.change > 0 ? '+' + r.change : r.change,
          date(r.createdAt),
          reportButton(tab, r._id),
        ]),
      )
    }
  }
  if (tab !== 'activitylogs')
    tools +=
      filterSelect('product', list('products', true), 'ทุกสินค้า') +
      filterSelect('category', list('categories', true), 'ทุกหมวดหมู่')
  $('#view').innerHTML = toolbar(tools) + body
}
function csv() {
  const fullTable = document.createElement('div')
  fullTable.innerHTML = exportReport()
  const lines = [...fullTable.querySelectorAll('tr')].map((row) =>
    [...row.cells]
      .map((cell) => {
        let value = cell.textContent.trim()
        if (/^[=+@-]/.test(value)) value = "'" + value
        return '"' + value.replaceAll('"', '""') + '"'
      })
      .join(','),
  )
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  )
  link.download = tab + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
function warehouseShare(rows) {
  const totals = new Map(data.warehouses.filter(w => w.active).map(w => [w._id, 0]))
  for (const row of rows) {
    if (totals.has(row.warehouse))
      totals.set(row.warehouse, totals.get(row.warehouse) + row.onHand * row.p.cost)
  }
  const sorted = [...totals].sort((a,b) => b[1] - a[1])
  const total = sorted.reduce((sum, [, value]) => sum + value, 0)
  const colors = ['#533afd', '#18a696', '#ffae52', '#4384d8', '#df5b88', '#7457a3']
  const slices = sorted.map(([id, value], i) => ({
    id, value, name: text('warehouses', id),
    color: colors[i] || 'hsl(' + (i * 137.508 % 360) + ',60%,50%)',
    percent: money(total ? value * 100 / total : 0) + '%',
  }))
  const container = $('#warehouseShare')
  if (!total) {
    container.innerHTML = '<p class="muted py-4">ยังไม่มีมูลค่าสต็อกในคลังที่เข้าถึงได้</p>'
    return
  }
  container.innerHTML = '<div class="pie-wrap"><canvas id="shareChart" role="img" aria-label="สัดส่วนมูลค่าสินค้ารายคลัง"></canvas></div>' +
    '<ul class="share-key">' + slices.map(w =>
      '<li' + (scope === w.id ? ' class="is-current"' : '') + '><i style="background:' + w.color + '"></i>' +
      '<span>' + esc(w.name) + '<small>฿' + money(w.value) + '</small></span><b>' + w.percent + '</b></li>'
    ).join('') + '</ul>'
  charts.push(new Chart($('#shareChart'), {
    type: 'pie',
    data: {
      labels: slices.map(w => w.name),
      datasets: [{ data: slices.map(w => w.value), backgroundColor: slices.map(w => w.color), borderWidth: 2 }],
    },
    options: {
      maintainAspectRatio: false, animation: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => ' ฿' + money(ctx.raw) + ' · ' + slices[ctx.dataIndex].percent } },
      },
    },
  }))
}
function dashboard() {
  const selected = get('warehouses', scope)
  const allRows = stockRows()
  const rows = allRows.filter(inside)
  const unique = [...new Map(rows.map((r) => [r.product + r.warehouse, r])).values()]
  const attention = unique.filter((r) => r.state !== 'ปกติ')
    .sort((a, b) => Number(b.state === 'หมด') - Number(a.state === 'หมด'))
  const waiting = data.orders.filter(awaitingReceipt)
  const total = rows.reduce((sum, r) => sum + r.onHand * r.p.cost, 0)
  const tx = data.transactions.filter(inside)
  const period = Number(filters.period) || 7
  const series = new Map()
  const now = Date.now()
  for (let i = period - 1; i >= 0; i--)
    series.set(day(now - i * 86400000), [0, 0])
  for (const t of tx) {
    const counts = series.get(day(t.createdAt))
    if (!counts) continue
    if (['receive', 'arrival'].includes(t.type)) counts[0]++
    if (['issue', 'dispatch'].includes(t.type)) counts[1]++
  }
  const title = content.querySelector('h1')
  title.textContent = selected ? selected.name : 'ภาพรวมคลังสินค้า'
  title.parentNode.classList.add('overview')
  const work = waiting.slice(0, 4).map((o) =>
    '<button type="button" class="receipt" data-action="order:' + esc(o._id) + '">' +
    '<span><b>' + endpoints(o).map(esc).join(' → ') + '</b><small>' +
    [o.number, carrierName(o) || labels[o.method], o.tracking].filter(Boolean).map(esc).join(' · ') +
    '</small></span><i class="bi bi-chevron-right"></i></button>').join('')
  const alerts = attention.slice(0, 4).map((r) =>
    '<li><span>' + esc(r.p.name) + (scope ? '' : '<small>' + show('warehouses', r.warehouse) + '</small>') +
    '</span><strong class="' + (r.state === 'หมด' ? 'out' : 'low') + '">' + r.state + '</strong></li>').join('')
  const recent = tx.slice(0, 7).map((r) => {
    const o = get('orders', r.order)
    const change = r.change > 0 ? '+' + r.change : String(r.change)
    const place = o && ['issue', 'transfer', 'receive'].includes(o.type)
      ? endpoints(o).map(esc).join(' → ') : show('warehouses', r.warehouse)
    return [
      o ? '<button class="open-order" data-action="order:' + esc(o._id) + '">' + esc(o.number) + '</button>' : '—',
      show('products', r.product), esc(labels[r.type] || r.type), place,
      '<b class="' + (r.change > 0 ? 'gain' : '') + '">' + change + '</b> ' + show('units', get('products', r.product)?.unit),
      esc(r.name), date(r.createdAt),
    ]
  })
  $('#view').innerHTML =
    '<div class="desk-actions">' + button('stock:receive', '+ รับเข้า', true) +
    button('stock:issue', 'เบิกออก') + button('stock:transfer', 'โอนย้าย') + '</div>' +
    '<dl class="summary-line">' + [
      ['มูลค่าตามราคาทุนปัจจุบัน', '฿' + money(total)],
      ['สินค้าในคลัง (SKU)', new Set(rows.map((r) => r.product)).size],
      ['ใกล้หมด / หมด', attention.filter(r => r.state === 'ใกล้หมด').length + ' / ' + attention.filter(r => r.state === 'หมด').length],
      ['กำลังขนส่ง', data.orders.filter((o) => inside(o) && pending(o)).length],
    ].map(([name, value]) => '<div><dt>' + name + '</dt><dd>' + value + '</dd></div>').join('') +
    '</dl><div class="desk-layout"><section><div class="desk-title"><h2>รับเข้าและเบิกออก</h2>' +
    '<select class="form-select form-select-sm" data-filter="period" aria-label="ช่วงเวลาของกราฟ">' +
    options([[7, '7 วันล่าสุด'], [30, '30 วันล่าสุด'], [90, '90 วันล่าสุด']], period) + '</select></div>' +
    '<small>จำนวนรายการต่อวัน รวมการโอนย้าย</small><div class="chart"><canvas id="flow"></canvas></div></section>' +
    '<section class="share-section"><h2>สัดส่วนมูลค่าสต็อก</h2><small>ทุกคลังที่เข้าถึงได้ · ราคาทุนปัจจุบัน</small>' +
    '<div id="warehouseShare"></div></section></div>' +
    '<div class="desk-layout desk-lists"><section><div class="desk-title"><h2>รอยืนยันรับ (' + waiting.length + ')</h2><a href="#inventory/awaiting">ดูทั้งหมด</a></div>' +
    (work || '<p class="muted py-3">ไม่มีใบโอนรอรับ</p>') +
    '</section><section><div class="desk-title"><h2>ต้องเติมสต็อก</h2><a href="#reports/low">ดูทั้งหมด</a></div>' +
    (alerts ? '<ul>' + alerts + '</ul>' : '<p class="muted py-3">ไม่มีสินค้าใกล้หมดหรือหมด</p>') +
    '</section></div><section class="recent"><div class="desk-title"><h2>ความเคลื่อนไหวล่าสุด</h2>' +
    '<a href="#reports/transactions">ดูประวัติทั้งหมด</a></div>' +
    table('เลขอ้างอิง|สินค้า|ประเภท|ต้นทาง → ปลายทาง|เปลี่ยนแปลง|ผู้ดำเนินการ|วันเวลา', recent) + '</section>'
  warehouseShare(allRows)
  if (![...series.values()].some(([incoming, outgoing]) => incoming || outgoing)) {
    $('#flow').parentElement.innerHTML = '<p class="muted text-center py-5">ไม่มีรายการรับเข้าหรือเบิกออกในช่วงนี้</p>'
    return
  }
  charts.push(new Chart($('#flow'), {
    type: 'bar',
    data: {
      labels: [...series.keys()].map(d => d.slice(5).split('-').reverse().join('/')),
      datasets: ['รับเข้า', 'เบิกออก'].map((label, index) => ({
        label, data: [...series.values()].map(pair => pair[index]),
        backgroundColor: index ? '#18a696' : '#533afd', borderRadius: 4, maxBarThickness: 25,
      })),
    },
    options: {
      responsive: true, maintainAspectRatio: false, animation: false,
      plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { family: 'Noto Sans Thai' } } } },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, maxTicksLimit: 8 } },
        y: { beginAtZero: true, suggestedMax: 3, ticks: { precision: 0 }, border: { display: false }, grid: { color: '#edf0f6' } },
      },
    },
  }))
}
function profilePanel() {
  const warehouses = data.warehouses
    .map(
      (warehouse) => `
        <li class="d-flex align-items-center gap-2">
          <i class="bi bi-buildings muted" aria-hidden="true"></i>
          <span>${esc(warehouse.name)}</span>
        </li>`,
    )
    .join('')

  return panel(
    'บัญชีของฉัน',
    `<div class="profile d-flex flex-wrap align-items-center gap-3">
      <span class="profile-avatar" aria-hidden="true">${esc((me.nickname || me.name)[0])}</span>
      <div class="flex-grow-1">
        <div class="d-flex flex-wrap align-items-center gap-2">
          <h3>${esc(me.name)}</h3>
          <span class="tag">${esc(me.role)}</span>
        </div>
        <p class="muted mt-1">รหัสนักศึกษา ${esc(me.student)}</p>
      </div>
      <button type="button" class="btn btn-light" data-action="logout">
        <i class="bi bi-box-arrow-right me-1" aria-hidden="true"></i> ออกจากระบบ
      </button>
    </div>
    <div class="profile-warehouses mt-4 pt-3">
      <h3 class="mb-3">คลังที่เข้าถึงได้</h3>
      ${warehouses
        ? `<ul class="list-unstyled d-flex flex-wrap gap-3 column-gap-4 mb-0">${warehouses}</ul>`
        : '<p class="muted">ยังไม่ได้รับมอบหมายคลังสินค้า</p>'}
    </div>`,
  )
}

function settings() {
  if (tab === 'users') return catalog('users')
  const blocks = {
    profile: profilePanel(),
    roles: panel(
      'สิทธิ์การใช้งาน',
      table('บทบาท|ขอบเขต', [
        ['Admin', 'ทุกคลังและบัญชีผู้ใช้'],
        ['Manager', 'ดูแลคลังที่ได้รับมอบหมาย จัดการสินค้า พาร์ทเนอร์ และอนุมัติ'],
        ['Staff', 'รับเข้า เบิกออก โอนย้าย ยืนยันรับ และตรวจนับในคลังที่ดูแล'],
      ]),
    ),
    organization: panel(
      'คลังที่เข้าถึงได้',
      table(
        'รหัส|ชื่อ|จังหวัด',
        data.warehouses.map((w) => [w.code, w.name, w.province].map(esc)),
      ),
    ),
    general: panel('การแสดงผล', 'ภาษาไทย · บาท (THB) · เวลาเอเชีย/กรุงเทพฯ'),
  }
  $('#view').innerHTML = blocks[tab]
}
document.addEventListener('click', (event) => {
  const control = event.target.closest('[data-action]')
  if (control) runAction(control.dataset.action, control)
})
document.addEventListener('change', (event) => {
  const control = event.target
  if (!control.matches('.row-actions') || !control.value) return
  const action = control.value
  control.value = ''
  runAction(action, control)
})
async function runAction(value, control) {
  const [action, a, b, c] = value.split(':')
  try {
    if (action === 'awaiting') dialog.hide()
    if (action === 'tab') location.hash = page + '/' + a
    if (action === 'logout') $('#logout').click()
    if (action === 'edit') edit(a, b)
    if (action === 'detail') detail(a, b, c)
    if (
      action === 'delete' &&
      confirm('ยืนยันลบข้อมูลนี้? รายการที่มีประวัติจะถูกปิดใช้งานหรือปฏิเสธการลบ')
    ) {
      await api(a + '/' + b, 'DELETE', {})
      await refresh()
    }
    if (action === 'stock') stock(a, b)
    if (action === 'minimum') {
      const r = stockRows().find((r) => r._id === a)
      modal(
        'ขั้นต่ำ · ' + r.p.name,
        grid(field('minimum', r.minimum, null, true, 'number')),
        (body) =>
          api('minimums', 'PUT', {
            product: r.product,
            warehouse: r.warehouse,
            minimum: Number(body.minimum),
          }),
      )
    }
    if (action === 'addLine') {
      $('#lines').insertAdjacentHTML('beforeend', lineForm(a))
      $('#lines').lastElementChild.querySelector('select').focus()
    }
    if (action === 'removeLine') {
      const line = control.closest('.line')
      if (document.querySelectorAll('.line').length > 1) line.remove()
      else {
        for (const input of line.querySelectorAll('input,select'))
          input.value = ''
        line.querySelector('.balance').textContent = ''
      }
    }
    if (action === 'report-detail') showReportDetails(a, b)
    if (action === 'order') order(a)
    if (action === 'transition') transition(a, b)
    if (action === 'print') window.print()
    if (action === 'csv') csv()
  } catch (error) {
    alert(error.message)
  }
}
async function init() {
  try {
    const { signedIn } = await api('auth/status')
    if (signedIn) await refresh()
    else loginPage()
  } catch (error) {
    loginPage()
    $('#loginError').textContent = error.message
  }
}
init()
