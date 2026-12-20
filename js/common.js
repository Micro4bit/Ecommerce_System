import { imagePath, labels, names } from './config.js'

const $ = (selector) => document.querySelector(selector)
const content = $('#content')
const dialog = new bootstrap.Modal('#dialog')
const editor = $('#editor')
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
const state = {
  data: null,
  me: null,
  page: '',
  tab: '',
  scope: '',
  filters: {},
}
let saving = false
let onSaved
function configureModal(callback) {
  onSaved = callback
}
const admin = () => state.me.role === 'Admin'
const manager = () => state.me.role !== 'Staff'
const allowed = (id) => admin() || state.me.warehouses.includes(id)
const get = (key, id) => state.data[key]?.find((row) => row._id === id)
const text = (key, id) => {
  const item =
    get(key, id) || (key === 'destinations' ? get('warehouses', id) : null)
  return item?.name || item?.code || '—'
}
const show = (key, id) => esc(text(key, id))
const list = (key, includeInactive = false) =>
  state.data[key]
    .filter((row) => includeInactive || row.active !== false)
    .map((row) => [
      row._id,
      (row.sku || row.code || '') + (row.name ? ' ' + row.name : ''),
    ])
const matches = (...values) =>
  values
    .join(' ')
    .toLowerCase()
    .includes((state.filters.search || '').toLowerCase())
const inside = (row) =>
  !state.scope ||
  row.warehouse === state.scope ||
  row.destination === state.scope
const pending = (o) => ['IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(o.status)
const awaitingReceipt = (order) =>
  pending(order) &&
  allowed(order.destination) &&
  (!state.scope || order.destination === state.scope)
const inDate = (row) =>
  (!state.filters.from || day(row.createdAt) >= state.filters.from) &&
  (!state.filters.to || day(row.createdAt) <= state.filters.to)
const productMatch = (id) =>
  (!state.filters.product || state.filters.product === id) &&
  (!state.filters.category ||
    get('products', id)?.category === state.filters.category)
const filterSelect = (key, items, title) =>
  '<select data-filter="' +
  key +
  '" class="form-select" aria-label="' +
  title +
  '">' +
  options(items, state.filters[key], title) +
  '</select>'
const search = () =>
  '<input class="form-control" type="search" data-filter="search" placeholder="ค้นหา…" aria-label="ค้นหา" value="' +
  esc(state.filters.search) +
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
        esc(state.filters[key]) +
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
  '<img alt="" src="' + esc(imagePath(p?.image)) + '">'
document.addEventListener(
  'error',
  (event) => {
    if (
      event.target instanceof HTMLImageElement &&
      !event.target.src.endsWith('placeholder.png')
    )
      event.target.src = imagePath()
  },
  true,
)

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
      await onSaved()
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
  if (event.target.name === 'phone')
    event.target.value = formatPhone(event.target.value)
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
      (type === 'tel'
        ? 'inputmode="tel" autocomplete="tel" pattern="[0-9]{3}-[0-9]{3}-[0-9]{4}" placeholder="XXX-XXX-XXXX" title="กรอกเบอร์โทร 10 หลัก" '
        : '') +
      (type === 'number'
        ? 'min="0" step="' + (key === 'cost' ? 'any' : '1') + '"'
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

export {
  $,
  actionSelect,
  admin,
  allowed,
  awaitingReceipt,
  button,
  choices,
  configureModal,
  content,
  date,
  dates,
  day,
  dialog,
  editor,
  esc,
  field,
  filterSelect,
  get,
  grid,
  inDate,
  inside,
  list,
  manager,
  matches,
  modal,
  money,
  options,
  panel,
  pending,
  productMatch,
  productThumb,
  search,
  show,
  state,
  table,
  tag,
  text,
  toolbar,
}
