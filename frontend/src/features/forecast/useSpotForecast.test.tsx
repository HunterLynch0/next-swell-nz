import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DisplaySpot } from '../spots/types'
import type { SurfForecast } from './types'
import {
  clearPrivateForecastQueries,
  forecastQueryKey,
  useSpotForecast,
} from './useSpotForecast'

const PUBLIC_SPOT: DisplaySpot = {
  id: 1,
  slug: 'manu-bay',
  name: 'Manu Bay',
  region: 'Waikato',
  latitude: -37.825,
  longitude: 174.798,
  spotType: 'KNOWN',
  visibility: 'PUBLIC',
}

const PRIVATE_SPOT: DisplaySpot = {
  id: 31,
  slug: 'secret-reef-a1b2c3d4',
  name: 'Secret Reef',
  region: 'West Coast',
  latitude: -41.2,
  longitude: 172.5,
  spotType: 'USER_CREATED',
  visibility: 'PRIVATE',
  createdAt: '2026-07-30T00:00:00Z',
  updatedAt: '2026-07-30T00:00:00Z',
}

function forecast(spotId: number, spotName: string): SurfForecast {
  return {
    spotId,
    spotName,
    requestedLocation: { latitude: -37.825, longitude: 174.798 },
    marineGridLocation: { latitude: -37.8, longitude: 174.8 },
    weatherGridLocation: { latitude: -37.81, longitude: 174.79 },
    timezone: 'Pacific/Auckland',
    retrievedAt: '2098-12-31T22:30:00+13:00',
    hourly: [],
  }
}

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function testQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })
}

function wrapper(queryClient: QueryClient) {
  return function QueryWrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    )
  }
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('useSpotForecast', () => {
  it('does not issue a request without a selected spot', () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
    const queryClient = testQueryClient()

    const { result } = renderHook(
      () => useSpotForecast(null, null),
      { wrapper: wrapper(queryClient) },
    )

    expect(result.current.fetchStatus).toBe('idle')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('uses the public forecast endpoint for a known spot', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(forecast(1, 'Manu Bay')),
    )
    const queryClient = testQueryClient()
    const { result } = renderHook(
      () => useSpotForecast(PUBLIC_SPOT, null),
      { wrapper: wrapper(queryClient) },
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(String(fetchMock.mock.calls[0][0]))
      .toMatch(/\/api\/spots\/1\/forecast$/)
    expect(result.current.data?.spotName).toBe('Manu Bay')
  })

  it('uses the authenticated private endpoint for an owned spot', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(forecast(31, 'Secret Reef')),
    )
    const queryClient = testQueryClient()
    const { result } = renderHook(
      () => useSpotForecast(PRIVATE_SPOT, 'signed-token'),
      { wrapper: wrapper(queryClient) },
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const [input, init] = fetchMock.mock.calls[0]
    expect(String(input))
      .toMatch(/\/api\/users\/me\/spots\/31\/forecast$/)
    expect(new Headers(init?.headers).get('Authorization'))
      .toBe('Bearer signed-token')
  })

  it('does not retain the previous spot forecast while a new key loads', async () => {
    let resolveSecond: ((response: Response) => void) | undefined
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      if (String(input).endsWith('/api/spots/1/forecast')) {
        return Promise.resolve(jsonResponse(forecast(1, 'Manu Bay')))
      }

      return new Promise<Response>((resolve) => {
        resolveSecond = resolve
      })
    })
    const queryClient = testQueryClient()
    const secondSpot = { ...PUBLIC_SPOT, id: 2, name: 'Ngarunui Beach' }
    const { result, rerender } = renderHook(
      ({ spot }) => useSpotForecast(spot, null),
      {
        initialProps: { spot: PUBLIC_SPOT },
        wrapper: wrapper(queryClient),
      },
    )
    await waitFor(() => expect(result.current.data?.spotId).toBe(1))

    rerender({ spot: secondSpot })

    expect(result.current.isPending).toBe(true)
    expect(result.current.data).toBeUndefined()
    resolveSecond?.(jsonResponse(forecast(2, 'Ngarunui Beach')))
    await waitFor(() => expect(result.current.data?.spotId).toBe(2))
  })

  it('keeps public and private query keys distinct', () => {
    expect(forecastQueryKey('public', 31))
      .not.toEqual(forecastQueryKey('private', 31))
    expect(forecastQueryKey('public', 31))
      .toEqual(['forecast', 'public', 31])
  })

  it('clears private forecast cache entries on logout and keeps public data', () => {
    const queryClient = testQueryClient()
    queryClient.setQueryData(
      forecastQueryKey('public', 1),
      forecast(1, 'Manu Bay'),
    )
    queryClient.setQueryData(
      forecastQueryKey('private', 31),
      forecast(31, 'Secret Reef'),
    )

    clearPrivateForecastQueries(queryClient)

    expect(queryClient.getQueryData(forecastQueryKey('private', 31)))
      .toBeUndefined()
    expect(queryClient.getQueryData(forecastQueryKey('public', 1)))
      .toBeDefined()
  })
})
