import {
  allowed,
  button,
  date,
  esc,
  field,
  get,
  grid,
  manager,
  modal,
  money,
  pending,
  show,
  state,
  table,
  tag,
  text,
  toolbar,
} from './common.js'
import { labels, names } from './config.js'
import { api } from './auth.js'

const carrierName = (o) =>
  o?.carrierName || (o?.carrier ? text('partners', o.carrier) : '')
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
  const choices = state.data.partners.filter((p) => p.active && p.type === type)
  return (
    field(key, value, null, required, 'text', title).replace(
      'type="text"',
      'type="text" maxlength="160" placeholder="เลือกหรือพิมพ์ชื่อ" list="' +
        key +
        '-list"',
    ) +
    '<datalist id="' +
    key +
    '-list">' +
    choices
      .map(
        (p) =>
          '<option value="' + esc(p.name) + '">' + esc(p.code) + '</option>',
      )
      .join('') +
    '</datalist>'
  )
}
function linkPartners(body) {
  for (const [type, key, ref] of [
    ['Carrier', 'carrierName', 'carrier'],
    ['Supplier', 'sourceName', 'partner'],
  ]) {
    if (!body[key]) continue
    const matches = state.data.partners.filter(
      (p) => p.type === type && p.active && p.name === body[key].trim(),
    )
    if (matches.length === 1) body[ref] = matches[0]._id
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
    (manager() || state.me._id === o.timeline[0].user)
  )
    controls.push('cancel')
  const details = [
    [
      o.type === 'receive' ? 'คลังที่รับเข้า' : 'คลังต้นทาง',
      text('destinations', o.warehouse),
    ],
    ['ปลายทาง', text('destinations', o.destination)],
    [
      o.type === 'receive' ? 'ผู้ฝาก / แหล่งที่มา' : 'ลูกค้า',
      o.sourceName || text('partners', o.partner),
    ],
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

export {
  carrierName,
  endpoints,
  linkPartners,
  order,
  orderTable,
  partnerField,
  transition,
}
