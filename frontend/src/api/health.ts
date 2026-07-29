export interface HealthResponse {
  status: string
  application: string
}

const HEALTH_URL = 'http://localhost:8080/api/health'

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
  const response = await fetch(HEALTH_URL)

  if (!response.ok) {
    throw new Error(`Health request failed with status ${response.status}`)
  }

  const body: unknown = await response.json()

  if (!isHealthResponse(body)) {
    throw new Error('Health response did not match the expected shape')
  }

  return body
}
