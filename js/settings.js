import { $, esc, panel, state, table } from './common.js'
import { catalog } from './catalog.js'

function profilePanel() {
  const warehouses = state.data.warehouses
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
      <span class="profile-avatar" aria-hidden="true">${esc((state.me.nickname || state.me.name)[0])}</span>
      <div class="flex-grow-1">
        <div class="d-flex flex-wrap align-items-center gap-2">
          <h3>${esc(state.me.name)}</h3>
          <span class="tag">${esc(state.me.role)}</span>
        </div>
        <p class="muted mt-1">รหัสนักศึกษา ${esc(state.me.student)}</p>
      </div>
      <button type="button" class="btn btn-light" data-action="logout">
        <i class="bi bi-box-arrow-right me-1" aria-hidden="true"></i> ออกจากระบบ
      </button>
    </div>
    <div class="profile-warehouses mt-4 pt-3">
      <h3 class="mb-3">คลังที่เข้าถึงได้</h3>
      ${
        warehouses
          ? `<ul class="list-unstyled d-flex flex-wrap gap-3 column-gap-4 mb-0">${warehouses}</ul>`
          : '<p class="muted">ยังไม่ได้รับมอบหมายคลังสินค้า</p>'
      }
    </div>`,
  )
}

function settings() {
  if (state.tab === 'users') return catalog('users')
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
        state.data.warehouses.map((w) => [w.code, w.name, w.province].map(esc)),
      ),
    ),
    general: panel('การแสดงผล', 'ภาษาไทย · บาท (THB) · เวลาเอเชีย/กรุงเทพฯ'),
  }
  $('#view').innerHTML = blocks[state.tab]
}

export { settings }
