import {
  $,
  actionSelect,
  awaitingReceipt,
  button,
  choices,
  editor,
  esc,
  field,
  filterSelect,
  get,
  grid,
  inside,
  list,
  manager,
  matches,
  modal,
  productMatch,
  productThumb,
  search,
  show,
  state,
  table,
  tag,
  toolbar,
} from './common.js'
import { actions, labels } from './config.js'
import {
  carrierName,
  endpoints,
  linkPartners,
  partnerField,
} from './transfer.js'
import { api } from './auth.js'

function stockRows() {
  const products = new Map(state.data.products.map((p) => [p._id, p]))
  const key = (row) => row.warehouse + ':' + row.product
  const minimums = new Map(state.data.minimums.map((r) => [key(r), r.minimum]))
  const available = (r) => r.onHand - r.reserved - r.damaged
  const totals = new Map()
  for (const row of state.data.inventory)
    totals.set(key(row), (totals.get(key(row)) || 0) + available(row))
  return state.data.inventory.map((row) => {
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
  if (state.tab !== 'balance') return stockTasks()
  const rows = stockRows().filter(
    (r) =>
      inside(r) &&
      productMatch(r.product) &&
      matches(r.p.name, r.p.sku, r.p.barcode) &&
      (!state.filters.state || r.state === state.filters.state),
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
function stock(type, id) {
  const row = get('inventory', id)
  const wh = row?.warehouse || state.scope || list('warehouses')[0]?.[0]
  let html = field(
    'warehouse',
    wh,
    list('warehouses'),
    true,
    'text',
    type === 'receive' ? 'คลังที่รับเข้า' : type === 'transfer' ? 'คลังต้นทาง' : 'คลัง',
  )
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
    html =
      '<div class="col-12">รับของจากคลังในระบบ? <a href="#inventory/awaiting" data-action="awaiting">เปิดใบโอนรอรับ</a></div>' +
      partnerField('Supplier', '', true) +
      html
  }
  if (type === 'issue') html += field('recipient', '', null, true)
  if (['transfer', 'receive', 'issue'].includes(type))
    html += partnerField('Carrier') + field('tracking') + field('reference')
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
        r.product === product &&
        r.warehouse === editor.elements.warehouse.value,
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
function stockTasks() {
  const rows = state.data.orders.filter(
    (o) =>
      (state.tab === 'awaiting'
        ? awaitingReceipt(o)
        : inside(o) &&
          [
            'DRAFT',
            'PENDING',
            'APPROVED',
            'IN_TRANSIT',
            'PARTIALLY_RECEIVED',
          ].includes(o.status)) &&
      matches(o.number, o.tracking, carrierName(o), ...endpoints(o)),
  )
  $('#view').innerHTML =
    toolbar(search()) +
    table(
      'รายการ|ประเภท|ต้นทาง|ปลายทาง|ขนส่ง|เลขพัสดุ|สถานะ',
      rows.map((o) => [
        button('order:' + o._id, o.number),
        labels[o.type],
        ...endpoints(o).map(esc),
        esc(carrierName(o) || labels[o.method] || '—'),
        esc(o.tracking || '—'),
        tag(o.status),
      ]),
    )
}

export { inventory, inventoryTable, lineForm, stock, stockRows }
