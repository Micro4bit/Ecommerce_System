import { apiBase } from './config.js'

export async function request(path, method, body, key) {
  const headers = { 'Content-Type': 'application/json', 'X-Warehouse': '1' }
  if (key) headers['Idempotency-Key'] = key

  const response = await fetch(apiBase + path, {
    credentials: 'include',
    method,
    headers,
    body: JSON.stringify(body),
  })
  const result = await response.json()
  if (!response.ok) {
    const error = new Error(result.message)
    error.status = response.status
    throw error
  }
  return result
}
