const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api'
const TOKEN_STORAGE_KEY = 'electronic-attendance-token'

let authToken = localStorage.getItem(TOKEN_STORAGE_KEY)

export class ApiError extends Error {
  status: number
  details: unknown

  constructor(status: number, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

export function setAuthToken(token: string) {
  authToken = token
  localStorage.setItem(TOKEN_STORAGE_KEY, token)
}

export function clearAuthToken() {
  authToken = null
  localStorage.removeItem(TOKEN_STORAGE_KEY)
}

export function getAuthToken() {
  return authToken
}

export function getApiUrl(path: string) {
  return `${API_BASE}${path}`
}

export function toQuery(params: Record<string, string | number | boolean | undefined>) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') query.set(key, String(value))
  })
  const suffix = query.toString()
  return suffix ? `?${suffix}` : ''
}

async function parseResponseBody(response: Response) {
  const text = await response.text()
  if (!text) return undefined

  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

function getErrorMessage(status: number, body: unknown) {
  if (typeof body === 'string' && body.trim()) return body

  if (body && typeof body === 'object') {
    const maybeMessage = (body as { message?: unknown }).message

    if (Array.isArray(maybeMessage)) return maybeMessage.join('. ')
    if (typeof maybeMessage === 'string') return maybeMessage
  }

  return `Request failed: ${status}`
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData = init.body instanceof FormData
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(init.headers ?? {}),
    },
  })

  const body = await parseResponseBody(response)

  if (!response.ok) {
    throw new ApiError(response.status, getErrorMessage(response.status, body), body)
  }

  return body as T
}
