import { apiBase } from './config.js'

const crossOrigin = new URL(apiBase).origin !== window.location.origin
const tokenKey = 'warehouse.accessToken'

export async function request(path, method, body, key) {
  const headers = { 'Content-Type': 'application/json', 'X-Warehouse': '1' }
  if (key) headers['Idempotency-Key'] = key
  const token = crossOrigin ? sessionStorage.getItem(tokenKey) : null
  if (token) headers.Authorization = 'Bearer ' + token

  const response = await fetch(apiBase + path, {
    credentials: crossOrigin ? 'omit' : 'include',
    method,
    headers,
    body: JSON.stringify(body),
  })
  const result = await response.json()
  if (crossOrigin) {
    if (response.ok && path === 'auth/login') {
      if (typeof result.accessToken !== 'string')
        throw new Error('เซิร์ฟเวอร์ยังไม่รองรับการเข้าสู่ระบบข้ามโดเมน')
      sessionStorage.setItem(tokenKey, result.accessToken)
    }
    if (response.status === 401 || (response.ok &&
        (path === 'auth/logout' || (path === 'auth/status' && !result.signedIn))))
      sessionStorage.removeItem(tokenKey)
  }
  if (!response.ok) {
    const error = new Error(result.message)
    error.status = response.status
    throw error
  }
  return result
}
