import { API_BASE_URL } from './config'

interface ApiErrorBody {
  code?: string
  message?: string
  fields?: Record<string, string>
}

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly fields?: Record<string, string>

  constructor(status: number, body: ApiErrorBody) {
    super(body.message ?? `API request failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.code = body.code
    this.fields = body.fields
  }
}

interface ApiFetchOptions extends RequestInit {
  token?: string | null
}

export async function apiFetch(
  path: string,
  { token, headers, ...init }: ApiFetchOptions = {},
): Promise<Response> {
  const requestHeaders = new Headers(headers)

  if (init.body !== undefined && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json')
  }

  if (token !== undefined && token !== null) {
    requestHeaders.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: requestHeaders,
  })

  if (!response.ok) {
    let body: unknown

    try {
      body = await response.json()
    } catch {
      body = {}
    }

    const errorBody =
      typeof body === 'object' && body !== null ? body : {}
    throw new ApiError(response.status, errorBody)
  }

  return response
}
