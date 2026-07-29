export interface HealthResponse {
  status: string
  application: string
}

function isHealthResponse(value: unknown): value is HealthResponse {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  return (
    'status' in value &&
    typeof value.status === 'string' &&
    'application' in value &&
    typeof value.application === 'string'
  )
}

export async function getHealth(): Promise<HealthResponse> {
  const response = await apiFetch('/api/health')

  const body: unknown = await response.json()

  if (!isHealthResponse(body)) {
    throw new Error('Health response did not match the expected shape')
  }

  return body
}
import { apiFetch } from './client'
