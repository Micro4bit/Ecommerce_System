import {
  $,
  button,
  choices,
  date,
  dates,
  esc,
  filterSelect,
  get,
  inDate,
  inside,
  list,
  modal,
  productMatch,
  show,
  state,
  table,
  tag,
  toolbar,
} from './common.js'
import { carrierName, endpoints, orderTable } from './transfer.js'
import { labels } from './config.js'
import { inventoryTable, stockRows } from './inventory.js'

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
  const action =
    kind === 'transfer' ? 'order:' + id : 'report-detail:' + kind + ':' + id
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
    ...new Set(
      [...state.data.transactions, ...state.data.activitylogs].map(
        (r) => r.name,
      ),
    ),
  ]
  let tools = button('csv', 'ส่งออก CSV') + button('print', 'พิมพ์')
  let body
  if (state.tab === 'inventory' || state.tab === 'low') {
    const rows = stockRows().filter(
      (r) =>
        inside(r) &&
        productMatch(r.product) &&
        (state.tab === 'inventory' || r.state !== 'ปกติ'),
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
      inside(r) &&
      inDate(r) &&
      (!state.filters.user || r.name === state.filters.user)
    if (state.tab === 'activitylogs') {
      const rows = state.data.activitylogs.filter(match)
      exportReport = () => activity(rows)
      body = table(
        'วันเวลา|กิจกรรม|ผู้ดำเนินการ|รายละเอียด',
        rows.map((r) => [
          date(r.createdAt),
          esc(labels[r.action] || r.action),
          esc(r.name),
          reportButton(state.tab, r._id),
        ]),
      )
    }
    if (state.tab === 'transfer') {
      const rows = state.data.orders.filter(
        (o) =>
          o.type === 'transfer' &&
          inside(o) &&
          inDate(o) &&
          o.lines.some((l) => productMatch(l.product)) &&
          (!state.filters.user ||
            o.timeline.some((t) => t.name === state.filters.user)),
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
    if (state.tab === 'transactions') {
      tools += filterSelect(
        'type',
        choices([...new Set(state.data.transactions.map((t) => t.type))]),
        'ทุกประเภท',
      )
      const rows = state.data.transactions.filter(
        (t) =>
          match(t) &&
          productMatch(t.product) &&
          (!state.filters.type || state.filters.type === t.type),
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
          reportButton(state.tab, r._id),
        ]),
      )
    }
  }
  if (state.tab !== 'activitylogs')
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
  link.download = state.tab + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export { activity, csv, movements, reports, showReportDetails }
