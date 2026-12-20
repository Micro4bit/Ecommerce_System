import { request } from './api.js'
import { $, dialog, state } from './common.js'

async function api(path, method = 'GET', body, key) {
  try {
    return await request(path, method, body, key)
  } catch (error) {
    if (error.status === 401) loginPage()
    throw error
  }
}
function loginPage() {
  state.me = null
  state.data = null
  state.scope = ''
  dialog.hide()
  $('#shell').hidden = true
  $('#login').hidden = false
  $('#signin').reset()
  $('#student').focus()
}
function bindAuth(refresh) {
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
}
async function initAuth(refresh) {
  try {
    const { signedIn } = await api('auth/status')
    if (signedIn) await refresh()
    else loginPage()
  } catch (error) {
    loginPage()
    $('#loginError').textContent = error.message
  }
}

export { api, bindAuth, initAuth }
