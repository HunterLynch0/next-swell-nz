import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SurfSpotWithConditions } from './features/spots/types'
import { AuthProvider } from './features/auth/AuthContext'
import App from './App'

const API_SPOTS = [
  ['manu-bay', 'Manu Bay', 'Waikato', -37.825, 174.798],
  ['ngarunui-beach', 'Ngarunui Beach', 'Waikato', -37.807, 174.856],
  ['piha', 'Piha', 'Auckland', -36.955, 174.469],
  ['muriwai', 'Muriwai', 'Auckland', -36.817, 174.427],
  ['whangamata', 'Whangamatā', 'Coromandel', -37.214, 175.875],
  ['mount-maunganui', 'Mount Maunganui', 'Bay of Plenty', -37.632, 176.181],
  ['wainui-beach', 'Wainui Beach', 'Tairāwhiti', -38.685, 178.056],
  ['lyall-bay', 'Lyall Bay', 'Wellington', -41.329, 174.796],
  ['st-clair', 'St Clair', 'Otago', -45.912, 170.489],
  ['new-brighton', 'New Brighton', 'Canterbury', -43.507, 172.731],
].map(([slug, name, region, latitude, longitude], index) => ({
  id: index + 1,
  slug,
  name,
  region,
  latitude,
  longitude,
  spotType: 'KNOWN',
  visibility: 'PUBLIC',
}))

vi.mock('./features/map/SurfMap', () => ({
  SurfMap: ({
    spots,
    selectedSpot,
  }: {
    spots: readonly SurfSpotWithConditions[]
    selectedSpot: SurfSpotWithConditions | null
  }) => (
    <div aria-label="Interactive New Zealand surf map">
      Map test surface with {spots.length} markers
      {spots.map((spot) => (
        <span data-testid="map-marker" key={spot.id}>
          {spot.name}
        </span>
      ))}
      {selectedSpot === null ? '' : ` centred on ${selectedSpot.name}`}
    </div>
  ),
}))

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function healthResponse(): Response {
  return jsonResponse({
    status: 'UP',
    application: 'Breakline NZ',
  })
}

function mockSuccessfulApi(spots: unknown = API_SPOTS): void {
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = String(input)
    return Promise.resolve(
      url.endsWith('/api/spots') ? jsonResponse(spots) : healthResponse(),
    )
  })
}

function renderApp() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('App', () => {
  beforeEach(() => {
    mockSuccessfulApi()
  })

  afterEach(() => {
    cleanup()
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('renders API spots in the sidebar and supplies all marker inputs', async () => {
    renderApp()

    expect(await screen.findByText('Map test surface with 10 markers')).toBeInTheDocument()
    const knownSpots = screen.getByRole('region', { name: 'Known Spots' })
    expect(within(knownSpots).getByRole('button', { name: /^Manu Bay/ })).toBeInTheDocument()
    expect(within(knownSpots).getByRole('button', { name: /^New Brighton/ })).toBeInTheDocument()
    expect(within(knownSpots).getAllByRole('listitem')).toHaveLength(10)
    expect(screen.getAllByTestId('map-marker')).toHaveLength(10)
    expect(await screen.findByText('Backend connected')).toBeInTheDocument()
  })

  it('shows a loading state while spots are pending', () => {
    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      if (String(input).endsWith('/api/spots')) {
        return new Promise<Response>(() => undefined)
      }

      return Promise.resolve(healthResponse())
    })

    renderApp()

    expect(screen.getAllByText('Loading known surf spots…')).not.toHaveLength(0)
    expect(screen.getByText('Map test surface with 0 markers')).toBeInTheDocument()
  })

  it('shows a retryable error and recovers when retry succeeds', async () => {
    const user = userEvent.setup()
    let spotRequestCount = 0
    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      if (String(input).endsWith('/api/spots')) {
        spotRequestCount += 1
        return Promise.resolve(
          spotRequestCount === 1
            ? jsonResponse({ message: 'Unavailable' }, 503)
            : jsonResponse(API_SPOTS),
        )
      }

      return Promise.resolve(healthResponse())
    })

    renderApp()

    expect(
      await screen.findByText('Known surf spots could not be loaded.'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry loading spots' }))

    expect(await screen.findByText('Map test surface with 10 markers')).toBeInTheDocument()
    expect(
      screen.queryByText('Known surf spots could not be loaded.'),
    ).not.toBeInTheDocument()
  })

  it('handles an empty API response explicitly', async () => {
    mockSuccessfulApi([])

    renderApp()

    expect(
      await screen.findByText('No public known surf spots are available.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Map test surface with 0 markers')).toBeInTheDocument()
  })

  it('filters API spots by spot name or region', async () => {
    const user = userEvent.setup()
    renderApp()
    const searchInput = await screen.findByRole('searchbox', {
      name: 'Search surf spots',
    })

    await user.type(searchInput, 'Otago')

    const knownSpots = screen.getByRole('region', { name: 'Known Spots' })
    expect(within(knownSpots).getByRole('button', { name: /^St Clair/ })).toBeInTheDocument()
    expect(within(knownSpots).queryByRole('button', { name: /^Piha/ })).not.toBeInTheDocument()
  })

  it('selects an API spot and preserves details and map movement contracts', async () => {
    const user = userEvent.setup()
    renderApp()
    const knownSpots = await screen.findByRole('region', { name: 'Known Spots' })

    await user.click(
      await within(knownSpots).findByRole('button', { name: /^Manu Bay/ }),
    )

    expect(screen.getByText(/centred on Manu Bay/)).toBeInTheDocument()
    expect(
      screen.getByRole('complementary', {
        name: 'Manu Bay prototype forecast details',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('8.4')).toBeInTheDocument()
  })

  it('stars and restores spots using API IDs', async () => {
    const user = userEvent.setup()
    renderApp()
    const knownSpots = await screen.findByRole('region', { name: 'Known Spots' })

    await user.click(
      await within(knownSpots).findByRole('button', { name: 'Star Piha' }),
    )

    expect(localStorage.getItem('breakline-nz:starred-spots')).toBe('[3]')
    const starred = screen.getByRole('region', { name: 'Starred' })
    expect(within(starred).getByRole('button', { name: /^Piha/ })).toBeInTheDocument()

    cleanup()
    renderApp()

    const restored = await screen.findByRole('region', { name: 'Starred' })
    expect(
      await within(restored).findByRole('button', { name: /^Piha/ }),
    ).toBeInTheDocument()
  })

  it('uses safe prototype-condition fallbacks for an unknown slug', async () => {
    const user = userEvent.setup()
    const unconfiguredSpot = {
      ...API_SPOTS[0],
      id: 42,
      slug: 'new-api-spot',
      name: 'New API Spot',
    }
    mockSuccessfulApi([unconfiguredSpot])
    renderApp()
    const knownSpots = await screen.findByRole('region', { name: 'Known Spots' })

    await user.click(
      await within(knownSpots).findByRole('button', { name: /^New API Spot/ }),
    )

    expect(
      screen.getByText('Prototype forecast conditions are not available for this spot yet.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('No prototype conditions are configured for this spot.'),
    ).toBeInTheDocument()
  })

  it('preserves unavailable health status behaviour', async () => {
    vi.mocked(globalThis.fetch).mockImplementation((input) =>
      String(input).endsWith('/api/spots')
        ? Promise.resolve(jsonResponse(API_SPOTS))
        : Promise.reject(new Error('Network unavailable')),
    )

    renderApp()

    expect(await screen.findByText('Backend unavailable')).toBeInTheDocument()
  })

  it('uses authenticated server favourites in the Starred section', async () => {
    localStorage.setItem('breakline-nz:access-token', 'signed-token')
    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = String(input)

      if (url.endsWith('/api/auth/me')) {
        return Promise.resolve(
          jsonResponse({
            id: 11,
            email: 'surfer@example.com',
            displayName: 'Hunter',
          }),
        )
      }
      if (url.endsWith('/api/users/me/favourites')) {
        return Promise.resolve(jsonResponse([API_SPOTS[2]]))
      }
      if (url.endsWith('/api/spots')) {
        return Promise.resolve(jsonResponse(API_SPOTS))
      }
      return Promise.resolve(healthResponse())
    })

    renderApp()

    expect(await screen.findByText('Hunter')).toBeInTheDocument()
    const starred = screen.getByRole('region', { name: 'Starred' })
    expect(
      await within(starred).findByRole('button', { name: /^Piha/ }),
    ).toBeInTheDocument()
  })

  it('migrates successful anonymous favourites after authentication', async () => {
    localStorage.setItem('breakline-nz:access-token', 'signed-token')
    localStorage.setItem('breakline-nz:starred-spots', '[3]')
    const fetchMock = vi.mocked(globalThis.fetch)
    fetchMock.mockImplementation((input, init) => {
      const url = String(input)

      if (url.endsWith('/api/auth/me')) {
        return Promise.resolve(
          jsonResponse({
            id: 11,
            email: 'surfer@example.com',
            displayName: 'Hunter',
          }),
        )
      }
      if (url.endsWith('/api/users/me/favourites/3') && init?.method === 'POST') {
        return Promise.resolve(jsonResponse(API_SPOTS[2]))
      }
      if (url.endsWith('/api/users/me/favourites')) {
        return Promise.resolve(jsonResponse([]))
      }
      if (url.endsWith('/api/spots')) {
        return Promise.resolve(jsonResponse(API_SPOTS))
      }
      return Promise.resolve(healthResponse())
    })

    renderApp()

    await screen.findByText('Hunter')
    await vi.waitFor(() => {
      expect(localStorage.getItem('breakline-nz:starred-spots')).toBe('[]')
    })
    const migrationCall = fetchMock.mock.calls.find(
      ([input, init]) =>
        String(input).endsWith('/api/users/me/favourites/3') &&
        init?.method === 'POST',
    )
    expect(migrationCall).toBeDefined()
    expect(new Headers(migrationCall?.[1]?.headers).get('Authorization')).toBe(
      'Bearer signed-token',
    )
  })

  it('reports authenticated favourite API errors and rolls back', async () => {
    const user = userEvent.setup()
    localStorage.setItem('breakline-nz:access-token', 'signed-token')
    vi.mocked(globalThis.fetch).mockImplementation((input, init) => {
      const url = String(input)

      if (url.endsWith('/api/auth/me')) {
        return Promise.resolve(
          jsonResponse({
            id: 11,
            email: 'surfer@example.com',
            displayName: 'Hunter',
          }),
        )
      }
      if (
        url.endsWith('/api/users/me/favourites/3') &&
        init?.method === 'POST'
      ) {
        return Promise.resolve(
          jsonResponse({ code: 'FAILED', message: 'Unavailable' }, 503),
        )
      }
      if (url.endsWith('/api/users/me/favourites')) {
        return Promise.resolve(jsonResponse([]))
      }
      if (url.endsWith('/api/spots')) {
        return Promise.resolve(jsonResponse(API_SPOTS))
      }
      return Promise.resolve(healthResponse())
    })

    renderApp()
    const knownSpots = await screen.findByRole('region', { name: 'Known Spots' })
    await screen.findByText('Hunter')
    await user.click(
      await within(knownSpots).findByRole('button', { name: 'Star Piha' }),
    )

    expect(
      await screen.findByText(
        'Favourite changes could not be saved. Please try again.',
      ),
    ).toBeInTheDocument()
  })
})
