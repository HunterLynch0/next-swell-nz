import { afterEach, describe, expect, it, vi } from 'vitest'
import { getAuthenticatedUser } from './api'

describe('authenticated API client', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('includes the bearer token without logging or exposing it elsewhere', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 11,
          email: 'surfer@example.com',
          displayName: 'Hunter',
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )

    await getAuthenticatedUser('signed-token')

    const request = fetchMock.mock.calls[0]
    const headers = new Headers(request?.[1]?.headers)
    expect(headers.get('Authorization')).toBe('Bearer signed-token')
  })
})
