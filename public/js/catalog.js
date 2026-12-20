import {
  $,
  actionSelect,
  admin,
  button,
  choices,
  editor,
  esc,
  field,
  filterSelect,
  get,
  grid,
  list,
  manager,
  matches,
  modal,
  search,
  show,
  state,
  table,
  tag,
  text,
  toolbar,
} from './common.js'
import { labels, names } from './config.js'
import { api } from './auth.js'
import { inventoryTable, stockRows } from './inventory.js'
import { activity, movements } from './reports.js'
import { orderTable } from './transfer.js'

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
  warehouses: 'code name address province postal phone manager active',
  products: 'sku name barcode category unit cost image description active',
  units: 'name active',
  categories: 'name active',
  partners: 'code name contact phone email address note active',
  users: 'student nickname name role warehouses active',
}
function edit(tableName, id) {
  const row = get(tableName, id) || {
    warehouse: state.scope,
    type: state.tab,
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
        k === 'cost' ? 'number' : k === 'email' ? 'email' : 'text',
      ),
    )
    .join('')
  modal(
    (id ? 'แก้ไข' : 'เพิ่ม') +
      labels[tableName === 'partners' ? state.tab : tableName],
    grid(html),
    async (body) => {
      if (tableName === 'partners') body.type = state.tab
      if (tableName === 'products') body.cost = Number(body.cost)
      if (tableName === 'users')
        body.warehouses = new FormData(editor).getAll('warehouses')
      await api(tableName + (id ? '/' + id : ''), id ? 'PUT' : 'POST', body)
    },
  )
}
function catalog(key) {
  const rows = state.data[key].filter(
    (r) =>
      (key !== 'partners' || r.type === state.tab) &&
      (!state.filters.active || String(r.active) === state.filters.active) &&
      matches(
        r.code,
        r.name,
        r.sku,
        r.barcode,
        r.student,
        r.province,
        r.contact,
        r.phone,
      ),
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
      (create
        ? button(
            'edit:' + key,
            '+ เพิ่ม' + labels[key === 'partners' ? state.tab : key],
            true,
          )
        : ''),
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
      state.data.activitylogs.filter((r) =>
        [r.warehouse, r.destination].includes(id),
      ),
    )
  if (key === 'products') {
    html += orderTable(
      state.data.orders.filter((o) => o.lines.some((l) => l.product === id)),
    )
    html += movements(state.data.transactions.filter((t) => t.product === id))
  }
  modal(row.name || row.code, html)
}

export { catalog, detail, edit }
