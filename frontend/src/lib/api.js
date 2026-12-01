const API_URL = (import.meta.env.VITE_API_URL || 'https://no-country-crm-api.onrender.com')
  .replace(/\/+$/, '')
const SESSION_KEY = 'no-country-crm-session'

export function readSession() {
  try {
    const saved = localStorage.getItem(SESSION_KEY)
    return saved ? JSON.parse(saved) : null
  } catch {
    localStorage.removeItem(SESSION_KEY)
    return null
  }
}

export function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}

async function responseError(response) {
  const text = await response.text()
  let detail = text

  if (text) {
    try {
      const body = JSON.parse(text)
      detail = body.detail || body.message || body.title || body.error || text
      if (Array.isArray(body.errors)) {
        detail = body.errors.map((item) => item.defaultMessage || item.message).filter(Boolean).join(', ') || detail
      }
    } catch {
      detail = text
    }
  }

  return new Error(detail || `La solicitud falló (${response.status}).`)
}

let refreshRequest

async function refreshSession() {
  if (refreshRequest) return refreshRequest

  refreshRequest = (async () => {
    const session = readSession()
    if (!session?.refreshToken) return null

    const response = await fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    })

    if (!response.ok) {
      clearSession()
      return null
    }

    const tokens = await response.json()
    const updatedSession = { ...session, ...tokens }
    saveSession(updatedSession)
    return updatedSession
  })().finally(() => {
    refreshRequest = null
  })

  return refreshRequest
}

export async function apiRequest(path, options = {}, canRefresh = true) {
  const session = readSession()
  const headers = new Headers(options.headers || {})

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (session?.accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `${session.tokenType || 'Bearer'} ${session.accessToken}`)
  }

  const response = await fetch(`${API_URL}${path}`, { ...options, headers })

  if (response.status === 401 && canRefresh && !path.startsWith('/api/v1/auth/')) {
    const updatedSession = await refreshSession()
    if (updatedSession?.accessToken) return apiRequest(path, options, false)
    clearSession()
    window.dispatchEvent(new Event('crm:session-expired'))
  }

  if (!response.ok) throw await responseError(response)
  if (response.status === 204) return null
  return response
}

export async function apiJson(path, options) {
  const response = await apiRequest(path, options)
  return response.json()
}

export async function authenticate(path, credentials) {
  const response = await apiJson(path, {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
  return response
}

export async function listLeads() {
  return apiJson('/api/v1/leads')
}

export async function getMetrics(from, to) {
  const query = new URLSearchParams({ from, to })
  return apiJson(`/api/v1/metrics/stats?${query}`)
}

export async function getLeadHistory(id) {
  return apiJson(`/api/v1/leads/${id}/history?page=0&size=20`)
}

export async function downloadLeads(from, to) {
  const query = new URLSearchParams({ from, to })
  const response = await apiRequest(`/api/v1/metrics/export?${query}`)
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `leads-${from}-${to}.csv`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
