const TOKEN_KEY = 'taara.token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error || `Request failed (${status})`)
    this.status = status
    this.body = body
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const token = getToken()
  const res = await fetch(`/api${path}`, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data)
  return data
}

/** One WebSocket per signed-in tab, reconnecting with backoff. */
export function connectRealtime(onEvent) {
  let ws
  let stopped = false
  let retry = 0
  let timer
  const open = () => {
    const token = getToken()
    if (!token || stopped) return
    const proto = location.protocol === 'https:' ? 'wss' : 'ws'
    ws = new WebSocket(`${proto}://${location.host}/ws?token=${encodeURIComponent(token)}`)
    ws.onopen = () => { retry = 0 }
    ws.onmessage = (e) => { try { onEvent(JSON.parse(e.data)) } catch { /* ignore */ } }
    ws.onclose = (e) => {
      if (stopped || e.code === 4401) return
      timer = setTimeout(open, Math.min(10000, 500 * 2 ** retry++))
    }
  }
  open()
  return {
    send: (data) => ws?.readyState === 1 && ws.send(JSON.stringify(data)),
    close: () => { stopped = true; clearTimeout(timer); ws?.close() },
  }
}

export const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`
