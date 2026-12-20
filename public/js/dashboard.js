import {
  $,
  awaitingReceipt,
  button,
  content,
  date,
  day,
  esc,
  get,
  inside,
  money,
  options,
  pending,
  show,
  state,
  table,
  text,
} from './common.js'
import { stockRows } from './inventory.js'
import { carrierName, endpoints } from './transfer.js'
import { labels } from './config.js'

let charts = []
function clearCharts() {
  charts.forEach((chart) => chart.destroy())
  charts = []
}
function warehouseShare(rows) {
  const totals = new Map(
    state.data.warehouses.filter((w) => w.active).map((w) => [w._id, 0]),
  )
  for (const row of rows) {
    if (totals.has(row.warehouse))
      totals.set(
        row.warehouse,
        totals.get(row.warehouse) + row.onHand * row.p.cost,
      )
  }
  const sorted = [...totals].sort((a, b) => b[1] - a[1])
  const total = sorted.reduce((sum, [, value]) => sum + value, 0)
  const colors = [
    '#533afd',
    '#18a696',
    '#ffae52',
    '#4384d8',
    '#df5b88',
    '#7457a3',
  ]
  const slices = sorted.map(([id, value], i) => ({
    id,
    value,
    name: text('warehouses', id),
    color: colors[i] || 'hsl(' + ((i * 137.508) % 360) + ',60%,50%)',
    percent: money(total ? (value * 100) / total : 0) + '%',
  }))
  const container = $('#warehouseShare')
  if (!total) {
    container.innerHTML = '<p class="muted py-4">ยังไม่มีมูลค่าสต็อกในคลังที่เข้าถึงได้</p>'
    return
  }
  container.innerHTML =
    '<div class="pie-wrap"><canvas id="shareChart" role="img" aria-label="สัดส่วนมูลค่าสินค้ารายคลัง"></canvas></div>' +
    '<ul class="share-key">' +
    slices
      .map(
        (w) =>
          '<li' +
          (state.scope === w.id ? ' class="is-current"' : '') +
          '><i style="background:' +
          w.color +
          '"></i>' +
          '<span>' +
          esc(w.name) +
          '<small>฿' +
          money(w.value) +
          '</small></span><b>' +
          w.percent +
          '</b></li>',
      )
      .join('') +
    '</ul>'
  charts.push(
    new Chart($('#shareChart'), {
      type: 'pie',
      data: {
        labels: slices.map((w) => w.name),
        datasets: [
          {
            data: slices.map((w) => w.value),
            backgroundColor: slices.map((w) => w.color),
            borderWidth: 2,
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) =>
                ' ฿' + money(ctx.raw) + ' · ' + slices[ctx.dataIndex].percent,
            },
          },
        },
      },
    }),
  )
}
function dashboard() {
  const selected = get('warehouses', state.scope)
  const allRows = stockRows()
  const rows = allRows.filter(inside)
  const unique = [
    ...new Map(rows.map((r) => [r.product + r.warehouse, r])).values(),
  ]
  const attention = unique
    .filter((r) => r.state !== 'ปกติ')
    .sort((a, b) => Number(b.state === 'หมด') - Number(a.state === 'หมด'))
  const waiting = state.data.orders.filter(awaitingReceipt)
  const total = rows.reduce((sum, r) => sum + r.onHand * r.p.cost, 0)
  const tx = state.data.transactions.filter(inside)
  const period = Number(state.filters.period) || 7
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
  const work = waiting
    .slice(0, 4)
    .map(
      (o) =>
        '<button type="button" class="receipt" data-action="order:' +
        esc(o._id) +
        '">' +
        '<span><b>' +
        endpoints(o).map(esc).join(' → ') +
        '</b><small>' +
        [o.number, carrierName(o) || labels[o.method], o.tracking]
          .filter(Boolean)
          .map(esc)
          .join(' · ') +
        '</small></span><i class="bi bi-chevron-right"></i></button>',
    )
    .join('')
  const alerts = attention
    .slice(0, 4)
    .map(
      (r) =>
        '<li><span>' +
        esc(r.p.name) +
        (state.scope
          ? ''
          : '<small>' + show('warehouses', r.warehouse) + '</small>') +
        '</span><strong class="' +
        (r.state === 'หมด' ? 'out' : 'low') +
        '">' +
        r.state +
        '</strong></li>',
    )
    .join('')
  const recent = tx.slice(0, 7).map((r) => {
    const o = get('orders', r.order)
    const change = r.change > 0 ? '+' + r.change : String(r.change)
    const place =
      o && ['issue', 'transfer', 'receive'].includes(o.type)
        ? endpoints(o).map(esc).join(' → ')
        : show('warehouses', r.warehouse)
    return [
      o
        ? '<button class="open-order" data-action="order:' +
          esc(o._id) +
          '">' +
          esc(o.number) +
          '</button>'
        : '—',
      show('products', r.product),
      esc(labels[r.type] || r.type),
      place,
      '<b class="' +
        (r.change > 0 ? 'gain' : '') +
        '">' +
        change +
        '</b> ' +
        show('units', get('products', r.product)?.unit),
      esc(r.name),
      date(r.createdAt),
    ]
  })
  $('#view').innerHTML =
    '<div class="desk-actions">' +
    button('stock:receive', '+ รับเข้า', true) +
    button('stock:issue', 'เบิกออก') +
    button('stock:transfer', 'โอนย้าย') +
    '</div>' +
    '<dl class="summary-line">' +
    [
      ['มูลค่าตามราคาทุนปัจจุบัน', '฿' + money(total)],
      ['สินค้าในคลัง (SKU)', new Set(rows.map((r) => r.product)).size],
      [
        'ใกล้หมด / หมด',
        attention.filter((r) => r.state === 'ใกล้หมด').length +
          ' / ' +
          attention.filter((r) => r.state === 'หมด').length,
      ],
      [
        'กำลังขนส่ง',
        state.data.orders.filter((o) => inside(o) && pending(o)).length,
      ],
    ]
      .map(
        ([name, value]) =>
          '<div><dt>' + name + '</dt><dd>' + value + '</dd></div>',
      )
      .join('') +
    '</dl><div class="desk-layout"><section><div class="desk-title"><h2>รับเข้าและเบิกออก</h2>' +
    '<select class="form-select form-select-sm" data-filter="period" aria-label="ช่วงเวลาของกราฟ">' +
    options(
      [
        [7, '7 วันล่าสุด'],
        [30, '30 วันล่าสุด'],
        [90, '90 วันล่าสุด'],
      ],
      period,
    ) +
    '</select></div>' +
    '<small>จำนวนรายการต่อวัน รวมการโอนย้าย</small><div class="chart"><canvas id="flow"></canvas></div></section>' +
    '<section class="share-section"><h2>สัดส่วนมูลค่าสต็อก</h2><small>ทุกคลังที่เข้าถึงได้ · ราคาทุนปัจจุบัน</small>' +
    '<div id="warehouseShare"></div></section></div>' +
    '<div class="desk-layout desk-lists"><section><div class="desk-title"><h2>รอยืนยันรับ (' +
    waiting.length +
    ')</h2><a href="#inventory/awaiting">ดูทั้งหมด</a></div>' +
    (work || '<p class="muted py-3">ไม่มีใบโอนรอรับ</p>') +
    '</section><section><div class="desk-title"><h2>ต้องเติมสต็อก</h2><a href="#reports/low">ดูทั้งหมด</a></div>' +
    (alerts
      ? '<ul>' + alerts + '</ul>'
      : '<p class="muted py-3">ไม่มีสินค้าใกล้หมดหรือหมด</p>') +
    '</section></div><section class="recent"><div class="desk-title"><h2>ความเคลื่อนไหวล่าสุด</h2>' +
    '<a href="#reports/transactions">ดูประวัติทั้งหมด</a></div>' +
    table(
      'เลขอ้างอิง|สินค้า|ประเภท|ต้นทาง → ปลายทาง|เปลี่ยนแปลง|ผู้ดำเนินการ|วันเวลา',
      recent,
    ) +
    '</section>'
  warehouseShare(allRows)
  if (
    ![...series.values()].some(([incoming, outgoing]) => incoming || outgoing)
  ) {
    $('#flow').parentElement.innerHTML =
      '<p class="muted text-center py-5">ไม่มีรายการรับเข้าหรือเบิกออกในช่วงนี้</p>'
    return
  }
  charts.push(
    new Chart($('#flow'), {
      type: 'bar',
      data: {
        labels: [...series.keys()].map((d) =>
          d.slice(5).split('-').reverse().join('/'),
        ),
        datasets: ['รับเข้า', 'เบิกออก'].map((label, index) => ({
          label,
          data: [...series.values()].map((pair) => pair[index]),
          backgroundColor: index ? '#18a696' : '#533afd',
          borderRadius: 4,
          maxBarThickness: 25,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 10, font: { family: 'Noto Sans Thai' } },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { maxRotation: 0, maxTicksLimit: 8 },
          },
          y: {
            beginAtZero: true,
            suggestedMax: 3,
            ticks: { precision: 0 },
            border: { display: false },
            grid: { color: '#edf0f6' },
          },
        },
      },
    }),
  )
}

export { clearCharts, dashboard }
