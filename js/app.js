import {
  $,
  admin,
  awaitingReceipt,
  configureModal,
  content,
  dialog,
  esc,
  field,
  get,
  grid,
  list,
  modal,
  options,
  state,
} from './common.js'
import { api, bindAuth, initAuth } from './auth.js'
import { clearCharts, dashboard } from './dashboard.js'
import { labels, pages, tabs } from './config.js'
import { inventory, lineForm, stock, stockRows } from './inventory.js'
import { catalog, detail, edit } from './catalog.js'
import { csv, reports, showReportDetails } from './reports.js'
import { settings } from './settings.js'
import { order, transition } from './transfer.js'

$('#compact').onclick = () => $('#shell').classList.toggle('compact')
$('#bell').onclick = () => {
  location.hash = 'inventory/awaiting'
}
$('#scope').onchange = (event) => {
  state.scope = event.target.value
  state.filters = {}
  render()
}
async function refresh() {
  state.data = await api('dashboard')
  state.me = state.data.me
  $('#login').hidden = true
  $('#shell').hidden = false
  $('#account').innerHTML =
    '<b>' +
    esc((state.me.nickname || state.me.name)[0]) +
    '</b><span>' +
    esc(state.me.nickname || state.me.name) +
    ' · ' +
    state.me.role +
    '</span>'
  if (!get('warehouses', state.scope)) state.scope = ''
  $('#scope').innerHTML = options(
    list('warehouses', true),
    state.scope,
    'ทุกคลังสินค้า',
  )
  render()
}
function render() {
  clearCharts()
  content.classList.remove('overview')
  const [route, part] = location.hash.slice(1).split('/')
  state.page = Object.hasOwn(pages, route) ? route : 'dashboard'
  state.tab = tabs[state.page]?.includes(part) ? part : tabs[state.page]?.[0]
  if (state.tab === 'users' && !admin()) state.tab = 'profile'
  $('#nav').innerHTML = Object.entries(pages)
    .map(
      ([key, [name, icon]]) =>
        '<a class="side-link ' +
        (state.page === key ? 'active' : '') +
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
  $('#title').textContent = pages[state.page][0]
  document.title = pages[state.page][0] + ' · Warehouse'
  $('#bell').classList.toggle(
    'text-primary',
    state.data.orders.some(awaitingReceipt),
  )
  const nav = tabs[state.page]
    ? '<div class="tabs">' +
      tabs[state.page]
        .filter((t) => t !== 'users' || admin())
        .map(
          (t) =>
            '<button class="' +
            (t === state.tab ? 'active' : '') +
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
    pages[state.page][0] +
    '</h1>' +
    nav +
    '<div id="view"></div>'
  const views = {
    dashboard,
    inventory,
    partners: () => catalog('partners'),
    reports,
    settings,
  }
  if (views[state.page]) views[state.page]()
  else catalog(state.tab)
}
window.onhashchange = () => {
  state.filters = {}
  dialog.hide()
  if (state.me) render()
}
$('#nav').onclick = () => bootstrap.Offcanvas.getInstance('#sidebar')?.hide()
content.addEventListener('input', (event) => {
  const key = event.target.dataset.filter
  if (!key) return
  state.filters[key] = event.target.value
  const cursor = event.target.selectionStart
  render()
  const field = content.querySelector('[data-filter="' + key + '"]')
  field?.focus()
  if (cursor != null) field.setSelectionRange(cursor, cursor)
})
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
    if (action === 'tab') location.hash = state.page + '/' + a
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

configureModal(refresh)
bindAuth(refresh)
initAuth(refresh)
