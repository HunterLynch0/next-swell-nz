import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DisplaySpot } from './features/spots/types'
import { AuthProvider } from './features/auth/AuthContext'
import { BRAND } from './config/brand'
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

const PRIVATE_SPOT = {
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

function forecastResponse(spotId: number, spotName: string, hourCount = 25) {
  return {
    spotId,
    spotName,
    requestedLocation: {
      latitude: -37.825,
      longitude: 174.798,
    },
    marineGridLocation: {
      latitude: -37.8,
      longitude: 174.8,
    },
    weatherGridLocation: {
      latitude: -37.81,
      longitude: 174.79,
    },
    timezone: 'Pacific/Auckland',
    retrievedAt: '2098-12-31T22:30:00+13:00',
    hourly: Array.from({ length: hourCount }, (_, index) => ({
      time: new Date(Date.UTC(2099, 0, 1, index)).toISOString(),
      waveHeightMetres: 1.4,
      waveDirectionDegrees: 105,
      wavePeriodSeconds: 11,
      swellHeightMetres: 1.2,
      swellDirectionDegrees: 100,
      swellPeriodSeconds: 12,
      swellPeakPeriodSeconds: 13,
      secondarySwellHeightMetres: index === 0 ? 0.4 : null,
      secondarySwellDirectionDegrees: index === 0 ? 170 : null,
      secondarySwellPeriodSeconds: index === 0 ? 8 : null,
      windSpeedKnots: 7,
      windDirectionDegrees: 275,
      windGustKnots: 11,
      weatherCode: 2,
      seaSurfaceTemperatureCelsius: 15.4,
    })),
  }
}

vi.mock('./features/map/SurfMap', () => ({
  SurfMap: ({
    knownSpots,
    userSpots,
    selectedSpot,
    placementMode,
    pendingLocation,
    onPlacementSelect,
    showResultsRequest,
    backendStatus,
  }: {
    knownSpots: readonly DisplaySpot[]
    userSpots: readonly DisplaySpot[]
    selectedSpot: DisplaySpot | null
    placementMode: boolean
    pendingLocation: { latitude: number; longitude: number } | null
    onPlacementSelect: (location: {
      latitude: number
      longitude: number
    }) => void
    showResultsRequest: number
    backendStatus: 'checking' | 'connected' | 'unavailable'
  }) => {
    const spots = [...knownSpots, ...userSpots]
    const backendLabel = {
      checking: 'Checking backend…',
      connected: 'Backend connected',
      unavailable: 'Backend unavailable',
    }[backendStatus]

    return (
    <div aria-label="Interactive New Zealand surf map">
      <div data-testid="map-toolbar">
        <div role="status">{backendLabel}</div>
      </div>
      Map test surface with {spots.length} markers
      <span data-testid="map-marker-count">{spots.length}</span>
      <span data-testid="show-results-request">{showResultsRequest}</span>
      {spots.map((spot) => (
        <span data-testid="map-marker" key={spot.id}>
          {spot.name}
        </span>
      ))}
      {selectedSpot === null ? '' : ` centred on ${selectedSpot.name}`}
      {placementMode && (
        <button
          onClick={() =>
            onPlacementSelect({ latitude: -42.1, longitude: 171.3 })
          }
          type="button"
        >
          Choose test map location
        </button>
      )}
      {pendingLocation === null ? '' : ' pending private marker'}
    </div>
    )
  },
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
    application: 'Next Swell NZ',
  })
}

function mockSuccessfulApi(spots: unknown = API_SPOTS): void {
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = String(input)
    const publicForecastMatch = url.match(/\/api\/spots\/(\d+)\/forecast$/)

    if (publicForecastMatch !== null) {
      const spotId = Number(publicForecastMatch[1])
      const spot = API_SPOTS.find((candidate) => Number(candidate.id) === spotId)
      return Promise.resolve(
        jsonResponse(forecastResponse(
          spotId,
          String(spot?.name ?? 'Surf spot'),
        )),
      )
    }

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

type TestUser = ReturnType<typeof userEvent.setup>
type SidebarTabName = 'Known Spots' | 'Starred' | 'My Spots'

async function openSidebarTab(user: TestUser, name: SidebarTabName) {
  await user.click(await screen.findByRole('tab', { name }))
  return screen.getByRole('tabpanel', { name })
}

describe('App', () => {
  beforeEach(() => {
    mockSuccessfulApi()
  })

  afterEach(() => {
    cleanup()
    localStorage.clear()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('renders the accessible Next Swell identity without the previous public brand', async () => {
    const user = userEvent.setup()
    renderApp()

    expect(
      await screen.findByRole('heading', { name: BRAND.fullName }),
    ).toBeInTheDocument()
    expect(screen.getByText(BRAND.wordmark)).toBeInTheDocument()
    expect(screen.getByText(BRAND.countryMark)).toBeInTheDocument()
    expect(screen.getByText(BRAND.descriptor)).toBeInTheDocument()
    expect(screen.queryByText(/Breakline/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }))

    expect(
      screen.getByRole('img', { name: BRAND.fullName }),
    ).toBeInTheDocument()
  })

  it('shows the Next Swell wordmark when the mobile sidebar opens', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({ matches: true }),
    )
    renderApp()

    await user.click(
      screen.getByRole('button', { name: 'Open surf spots sidebar' }),
    )

    expect(
      screen.getByRole('heading', { name: BRAND.fullName }),
    ).toBeInTheDocument()
    expect(screen.getByText(BRAND.wordmark)).toBeInTheDocument()
  })

  it('renders API spots in the sidebar and supplies all marker inputs', async () => {
    renderApp()

    expect(await screen.findByText('Map test surface with 10 markers')).toBeInTheDocument()
    const knownSpots = screen.getByRole('tabpanel', { name: 'Known Spots' })
    expect(within(knownSpots).getByRole('button', { name: /^Manu Bay/ })).toBeInTheDocument()
    expect(within(knownSpots).getByRole('button', { name: /^New Brighton/ })).toBeInTheDocument()
    expect(within(knownSpots).getAllByRole('listitem')).toHaveLength(10)
    expect(screen.getAllByTestId('map-marker')).toHaveLength(10)
    expect(
      within(screen.getByTestId('map-toolbar')).getByText('Backend connected'),
    ).toBeInTheDocument()
  })

  it('defaults to Known Spots and mounts only the active tab panel', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText('Map test surface with 10 markers')

    const tabList = screen.getByRole('tablist', { name: 'Surf spot lists' })
    const knownTab = within(tabList).getByRole('tab', { name: 'Known Spots' })
    const starredTab = within(tabList).getByRole('tab', { name: 'Starred' })
    const mySpotsTab = within(tabList).getByRole('tab', { name: 'My Spots' })

    expect(knownTab).toHaveAttribute('aria-selected', 'true')
    expect(starredTab).toHaveAttribute('aria-selected', 'false')
    expect(mySpotsTab).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('tabpanel', { name: 'Known Spots' })).toBeInTheDocument()
    expect(screen.queryByRole('tabpanel', { name: 'Starred' })).not.toBeInTheDocument()
    expect(screen.queryByRole('tabpanel', { name: 'My Spots' })).not.toBeInTheDocument()

    await user.click(starredTab)

    expect(starredTab).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel', { name: 'Starred' })).toBeInTheDocument()
    expect(screen.queryByRole('tabpanel', { name: 'Known Spots' })).not.toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()

    await openSidebarTab(user, 'My Spots')
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('supports arrow, Home, and End keyboard navigation between tabs', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText('Map test surface with 10 markers')

    const knownTab = screen.getByRole('tab', { name: 'Known Spots' })
    knownTab.focus()
    await user.keyboard('{ArrowRight}')

    const starredTab = screen.getByRole('tab', { name: 'Starred' })
    await vi.waitFor(() => expect(starredTab).toHaveFocus())
    expect(starredTab).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel', { name: 'Starred' })).toBeInTheDocument()

    await user.keyboard('{End}')
    const mySpotsTab = screen.getByRole('tab', { name: 'My Spots' })
    await vi.waitFor(() => expect(mySpotsTab).toHaveFocus())
    expect(mySpotsTab).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{Home}')
    await vi.waitFor(() => expect(knownTab).toHaveFocus())
    expect(knownTab).toHaveAttribute('aria-selected', 'true')
  })

  it('preserves Known Spots filters while switching tabs', async () => {
    const user = userEvent.setup()
    renderApp()
    const searchInput = await screen.findByRole('searchbox', {
      name: 'Search known surf spots',
    })
    const regionSelect = screen.getByRole('combobox', {
      name: 'Filter known spots by region',
    })

    await user.type(searchInput, 'Piha')
    await user.selectOptions(regionSelect, 'auckland')
    expect(screen.getByText('1 matching')).toBeInTheDocument()

    await openSidebarTab(user, 'Starred')
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()

    await openSidebarTab(user, 'Known Spots')
    expect(screen.getByRole('searchbox', {
      name: 'Search known surf spots',
    })).toHaveValue('Piha')
    expect(screen.getByRole('combobox', {
      name: 'Filter known spots by region',
    })).toHaveValue('auckland')
    expect(screen.getByText('1 matching')).toBeInTheDocument()
  })

  it('bounds the sidebar and gives only each active list vertical scroll ownership', async () => {
    const user = userEvent.setup()
    const manySpots = Array.from({ length: 105 }, (_, index) => ({
      id: index + 1,
      slug: `known-spot-${index + 1}`,
      name: `Known Spot ${index + 1}`,
      region: 'Test Region',
      latitude: -41.2,
      longitude: 172.5,
      spotType: 'KNOWN',
      visibility: 'PUBLIC',
    }))
    mockSuccessfulApi(manySpots)
    renderApp()
    await screen.findByText('Map test surface with 105 markers')

    const sidebar = screen.getByRole('complementary')
    const header = sidebar.querySelector('header')
    if (header === null) {
      throw new Error('Expected the sidebar header to render')
    }
    const tabList = screen.getByRole('tablist', { name: 'Surf spot lists' })
    const toolbar = screen.getByTestId('known-spots-toolbar')
    const knownScroll = screen.getByTestId('known-spots-scroll')

    expect(sidebar).toHaveClass(
      'h-dvh',
      'min-h-0',
      'overflow-hidden',
      'z-[60]',
    )
    expect(tabList).toHaveClass('shrink-0', 'grid-cols-3')
    expect(knownScroll).toHaveClass(
      'min-h-0',
      'flex-1',
      'overflow-x-hidden',
      'overflow-y-auto',
      'overscroll-contain',
    )
    expect(knownScroll).not.toHaveClass('max-h-72')
    expect(knownScroll).not.toContainElement(header)
    expect(knownScroll).not.toContainElement(tabList)
    expect(knownScroll).not.toContainElement(toolbar)
    expect(
      within(knownScroll).getByRole('button', { name: /^Known Spot 105/ }),
    ).toBeInTheDocument()

    await openSidebarTab(user, 'Starred')
    expect(screen.getByTestId('starred-spots-scroll')).toHaveClass(
      'min-h-0',
      'flex-1',
      'overflow-x-hidden',
      'overflow-y-auto',
    )
    expect(screen.queryByTestId('known-spots-scroll')).not.toBeInTheDocument()

    const mySpots = await openSidebarTab(user, 'My Spots')
    const mySpotsScroll = screen.getByTestId('my-spots-scroll')
    const createButton = within(mySpots).getByRole('button', {
      name: 'Create private spot',
    })
    const createFooter = createButton.closest('footer')

    expect(mySpotsScroll).toHaveClass(
      'min-h-0',
      'flex-1',
      'overflow-x-hidden',
      'overflow-y-auto',
    )
    expect(mySpotsScroll).not.toContainElement(createButton)
    expect(createFooter).not.toBeNull()
    expect(createFooter?.className).toContain('safe-area-inset-bottom')

    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }))
    expect(
      screen.getByRole('button', { name: 'Open surf spots sidebar' }),
    ).toHaveClass('z-[60]')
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
      name: 'Search known surf spots',
    })

    await user.type(searchInput, 'Otago')

    const knownSpots = screen.getByRole('tabpanel', { name: 'Known Spots' })
    expect(within(knownSpots).getByRole('button', { name: /^St Clair/ })).toBeInTheDocument()
    expect(within(knownSpots).queryByRole('button', { name: /^Piha/ })).not.toBeInTheDocument()
  })

  it('combines dynamic region and text filters, reports counts, and clears them', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.mocked(globalThis.fetch)
    renderApp()
    const searchInput = await screen.findByRole('searchbox', {
      name: 'Search known surf spots',
    })
    const regionSelect = screen.getByRole('combobox', {
      name: 'Filter known spots by region',
    })

    await screen.findByText('10 matching')

    expect(
      within(regionSelect).getAllByRole('option').map((option) => option.textContent),
    ).toEqual([
      'All regions',
      'Auckland',
      'Bay of Plenty',
      'Canterbury',
      'Coromandel',
      'Otago',
      'Tairāwhiti',
      'Waikato',
      'Wellington',
    ])

    await user.selectOptions(regionSelect, 'auckland')
    expect(screen.getByText('2 matching')).toBeInTheDocument()
    expect(screen.getByText('Map test surface with 2 markers')).toBeInTheDocument()

    await user.type(searchInput, '  PI  ')
    expect(screen.getByText('1 matching')).toBeInTheDocument()
    const knownSpots = screen.getByRole('tabpanel', { name: 'Known Spots' })
    expect(within(knownSpots).getByRole('button', { name: /^Piha/ })).toBeInTheDocument()
    expect(within(knownSpots).queryByRole('button', { name: /^Muriwai/ })).not.toBeInTheDocument()

    expect(
      fetchMock.mock.calls.filter(([input]) =>
        String(input).endsWith('/api/spots'),
      ),
    ).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Clear all spot filters' }))
    expect(searchInput).toHaveValue('')
    expect(regionSelect).toHaveValue('')
    expect(screen.getByText('10 matching')).toBeInTheDocument()
    expect(screen.getByText('Map test surface with 10 markers')).toBeInTheDocument()
  })

  it('shows a filter empty state and supports Escape and keyboard selection', async () => {
    const user = userEvent.setup()
    renderApp()
    const searchInput = await screen.findByRole('searchbox', {
      name: 'Search known surf spots',
    })

    await user.type(searchInput, 'no such surf spot')
    expect(screen.getByText('0 matching')).toBeInTheDocument()
    expect(screen.getByText('No known spots match these filters.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show results on map' })).toBeDisabled()

    await user.type(searchInput, '{Escape}')
    expect(searchInput).toHaveValue('')
    await user.type(searchInput, 'Whangamatā{Enter}')

    expect(
      screen.getByRole('complementary', {
        name: 'Whangamatā surf spot details',
      }),
    ).toBeInTheDocument()
  })

  it('clears a selected known spot when filters hide it', async () => {
    const user = userEvent.setup()
    renderApp()
    const knownSpots = await screen.findByRole('tabpanel', { name: 'Known Spots' })

    await user.click(
      await within(knownSpots).findByRole('button', { name: /^Manu Bay/ }),
    )
    expect(
      screen.getByRole('complementary', { name: 'Manu Bay surf spot details' }),
    ).toBeInTheDocument()

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Filter known spots by region' }),
      'auckland',
    )

    expect(
      screen.queryByRole('complementary', { name: 'Manu Bay surf spot details' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/centred on Manu Bay/)).not.toBeInTheDocument()
  })

  it('requests map reframing only when Show results is activated', async () => {
    const user = userEvent.setup()
    renderApp()
    const searchInput = await screen.findByRole('searchbox', {
      name: 'Search known surf spots',
    })

    await user.type(searchInput, 'Wainui')
    expect(screen.getByTestId('show-results-request')).toHaveTextContent('0')

    await user.click(screen.getByRole('button', { name: 'Show results on map' }))
    expect(screen.getByTestId('show-results-request')).toHaveTextContent('1')
  })

  it('selects an API spot and preserves details and map movement contracts', async () => {
    const user = userEvent.setup()
    renderApp()
    const knownSpots = await screen.findByRole('tabpanel', { name: 'Known Spots' })

    await user.click(
      await within(knownSpots).findByRole('button', { name: /^Manu Bay/ }),
    )

    expect(screen.getByText(/centred on Manu Bay/)).toBeInTheDocument()
    expect(
      screen.getByRole('complementary', {
        name: 'Manu Bay surf spot details',
      }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Surf forecast')).toBeInTheDocument()
    expect(screen.getAllByText('1.4 m').length).toBeGreaterThan(0)
    expect(screen.queryByText('Surf rating coming next')).not.toBeInTheDocument()
    expect(screen.queryByText('8.4')).not.toBeInTheDocument()

    const forecastRequestCount = () => vi.mocked(globalThis.fetch).mock.calls
      .filter(([input]) => /\/api\/spots\/\d+\/forecast$/.test(String(input)))
      .length
    const requestCountBeforeDayChange = forecastRequestCount()
    const dayTabs = within(
      await screen.findByRole('tablist', { name: 'Forecast days' }),
    ).getAllByRole('tab')

    expect(dayTabs.length).toBeGreaterThan(1)
    await user.click(dayTabs[1]!)
    expect(forecastRequestCount()).toBe(requestCountBeforeDayChange)
  })

  it('selects an imported known spot and displays its metadata', async () => {
    const user = userEvent.setup()
    const importedSpot = {
      id: 101,
      slug: 'anaura-bay',
      name: 'Anaura Bay',
      region: 'Gisborne',
      subregion: 'East Coast',
      breakType: 'BEACH',
      latitude: -38.243,
      longitude: 178.317,
      spotType: 'KNOWN',
      visibility: 'PUBLIC',
    }
    mockSuccessfulApi([importedSpot])
    renderApp()
    const knownSpots = await screen.findByRole('tabpanel', {
      name: 'Known Spots',
    })

    await user.click(
      await within(knownSpots).findByRole('button', { name: /^Anaura Bay/ }),
    )

    const details = screen.getByRole('complementary', {
      name: 'Anaura Bay surf spot details',
    })
    expect(screen.getByText(/centred on Anaura Bay/)).toBeInTheDocument()
    expect(within(details).getAllByText('Gisborne').length).toBeGreaterThan(0)
    expect(within(details).getByText('East Coast')).toBeInTheDocument()
    expect(within(details).getByText('Beach')).toBeInTheDocument()
  })

  it('stars and restores spots using API IDs', async () => {
    const user = userEvent.setup()
    renderApp()
    const knownSpots = await screen.findByRole('tabpanel', { name: 'Known Spots' })

    await user.click(
      await within(knownSpots).findByRole('button', { name: 'Star Piha' }),
    )

    expect(localStorage.getItem('breakline-nz:starred-spots')).toBe('[3]')
    const starred = await openSidebarTab(user, 'Starred')
    expect(within(starred).getByRole('button', { name: /^Piha/ })).toBeInTheDocument()

    cleanup()
    renderApp()

    const restored = await openSidebarTab(user, 'Starred')
    expect(
      await within(restored).findByRole('button', { name: /^Piha/ }),
    ).toBeInTheDocument()
  })

  it('does not show prototype forecasts for a newly returned API spot', async () => {
    const user = userEvent.setup()
    const unconfiguredSpot = {
      ...API_SPOTS[0],
      id: 42,
      slug: 'new-api-spot',
      name: 'New API Spot',
    }
    mockSuccessfulApi([unconfiguredSpot])
    renderApp()
    const knownSpots = await screen.findByRole('tabpanel', { name: 'Known Spots' })

    await user.click(
      await within(knownSpots).findByRole('button', { name: /^New API Spot/ }),
    )

    expect(await screen.findByText('Surf forecast')).toBeInTheDocument()
    expect(screen.queryByText('AI summary coming later')).not.toBeInTheDocument()
    expect(screen.queryByText(/Prototype forecast/)).not.toBeInTheDocument()
  })

  it('preserves unavailable health status behaviour', async () => {
    vi.mocked(globalThis.fetch).mockImplementation((input) =>
      String(input).endsWith('/api/spots')
        ? Promise.resolve(jsonResponse(API_SPOTS))
        : Promise.reject(new Error('Network unavailable')),
    )

    renderApp()

    expect(
      await within(screen.getByTestId('map-toolbar')).findByText(
        'Backend unavailable',
      ),
    ).toBeInTheDocument()
  })

  it('uses authenticated server favourites in the Starred section', async () => {
    const user = userEvent.setup()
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
    const starred = await openSidebarTab(user, 'Starred')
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
    const knownSpots = await screen.findByRole('tabpanel', { name: 'Known Spots' })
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

  it('opens authentication when an anonymous user tries to add a spot', async () => {
    const user = userEvent.setup()
    renderApp()

    expect(
      screen.queryByRole('tabpanel', { name: 'My Spots' }),
    ).not.toBeInTheDocument()
    const mySpots = await openSidebarTab(user, 'My Spots')
    expect(within(mySpots).getByText(/Sign in to create/)).toBeInTheDocument()
    await user.click(
      within(mySpots).getByRole('button', { name: 'Create private spot' }),
    )

    expect(
      screen.getByRole('dialog', { name: 'Account' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Choose test map location' }),
    ).not.toBeInTheDocument()
  })

  it('loads private spots only for the authenticated user without favourite controls', async () => {
    const user = userEvent.setup()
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
      if (url.endsWith('/api/users/me/spots')) {
        return Promise.resolve(jsonResponse([PRIVATE_SPOT]))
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

    const mySpots = await openSidebarTab(user, 'My Spots')
    expect(
      await within(mySpots).findByRole('button', { name: /Secret Reef/ }),
    ).toBeInTheDocument()
    expect(screen.getByText('Map test surface with 11 markers')).toBeInTheDocument()
    expect(
      within(mySpots).queryByRole('button', { name: 'Star Secret Reef' }),
    ).not.toBeInTheDocument()
    expect(localStorage.getItem('breakline-nz:private-spots')).toBeNull()
  })

  it('keeps the final owned private spot inside the list above its fixed footer', async () => {
    const user = userEvent.setup()
    const privateSpots = Array.from({ length: 30 }, (_, index) => ({
      ...PRIVATE_SPOT,
      id: 100 + index,
      slug: `private-spot-${index + 1}`,
      name: `Private Spot ${index + 1}`,
    }))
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
      if (url.endsWith('/api/users/me/spots')) {
        return Promise.resolve(jsonResponse(privateSpots))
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
    const mySpots = await openSidebarTab(user, 'My Spots')
    const mySpotsScroll = screen.getByTestId('my-spots-scroll')
    const createButton = within(mySpots).getByRole('button', {
      name: 'Create private spot',
    })

    expect(
      await within(mySpotsScroll).findByRole('button', {
        name: /Private Spot 30/,
      }),
    ).toBeInTheDocument()
    expect(within(mySpotsScroll).getAllByRole('listitem')).toHaveLength(30)
    expect(mySpotsScroll).not.toContainElement(createButton)
    expect(createButton.closest('footer')).not.toBeNull()
  })

  it('keeps private markers and selection when public region filters change', async () => {
    const user = userEvent.setup()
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
      if (url.endsWith('/api/users/me/spots')) {
        return Promise.resolve(jsonResponse([PRIVATE_SPOT]))
      }
      if (url.endsWith('/api/users/me/favourites')) {
        return Promise.resolve(jsonResponse([]))
      }
      if (url.endsWith('/api/users/me/spots/31/forecast')) {
        return Promise.resolve(jsonResponse(forecastResponse(31, 'Secret Reef')))
      }
      if (url.endsWith('/api/spots')) {
        return Promise.resolve(jsonResponse(API_SPOTS))
      }
      return Promise.resolve(healthResponse())
    })

    renderApp()
    const mySpots = await openSidebarTab(user, 'My Spots')
    await user.click(
      await within(mySpots).findByRole('button', { name: /Secret Reef/ }),
    )
    await openSidebarTab(user, 'Known Spots')
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Filter known spots by region' }),
      'auckland',
    )

    expect(
      screen.getByRole('complementary', {
        name: 'Secret Reef surf spot details',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/centred on Secret Reef/)).toBeInTheDocument()
    expect(screen.getByTestId('map-marker-count')).toHaveTextContent('3')
    const reopenedMySpots = await openSidebarTab(user, 'My Spots')
    expect(
      within(reopenedMySpots).getByRole('button', { name: /Secret Reef/ }),
    ).toHaveAttribute('aria-current', 'true')
  })

  it('validates the create form before sending a private spot request', async () => {
    const user = userEvent.setup()
    localStorage.setItem('breakline-nz:access-token', 'signed-token')
    const fetchMock = vi.mocked(globalThis.fetch)
    fetchMock.mockImplementation((input) => {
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
        url.endsWith('/api/users/me/spots') ||
        url.endsWith('/api/users/me/favourites')
      ) {
        return Promise.resolve(jsonResponse([]))
      }
      if (url.endsWith('/api/spots')) {
        return Promise.resolve(jsonResponse(API_SPOTS))
      }
      return Promise.resolve(healthResponse())
    })
    renderApp()
    await screen.findByText('Hunter')

    await openSidebarTab(user, 'My Spots')
    await user.click(screen.getByRole('button', { name: 'Create private spot' }))
    await user.click(
      screen.getByRole('button', { name: 'Choose test map location' }),
    )
    await user.type(screen.getByLabelText('Name'), 'A')
    await user.click(
      screen.getByRole('button', { name: 'Save private spot' }),
    )

    expect(
      screen.getByText('Name must be between 2 and 150 characters.'),
    ).toBeInTheDocument()
    expect(
      fetchMock.mock.calls.filter(
        ([input, init]) =>
          String(input).endsWith('/api/users/me/spots') &&
          init?.method === 'POST',
      ),
    ).toHaveLength(0)
  })

  it('creates a private spot from a map click and selects the saved response', async () => {
    const user = userEvent.setup()
    localStorage.setItem('breakline-nz:access-token', 'signed-token')
    const fetchMock = vi.mocked(globalThis.fetch)
    let privateSpots: typeof PRIVATE_SPOT[] = []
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
      if (url.endsWith('/api/users/me/spots') && init?.method === 'POST') {
        privateSpots = [PRIVATE_SPOT]
        return Promise.resolve(jsonResponse(PRIVATE_SPOT, 201))
      }
      if (url.endsWith('/api/users/me/spots')) {
        return Promise.resolve(jsonResponse(privateSpots))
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

    await openSidebarTab(user, 'My Spots')
    await user.click(screen.getByRole('button', { name: 'Create private spot' }))
    await user.click(
      screen.getByRole('button', { name: 'Choose test map location' }),
    )
    expect(screen.getByText(/pending private marker/)).toBeInTheDocument()
    await user.type(screen.getByLabelText('Name'), 'Secret Reef')
    await user.type(screen.getByLabelText(/Region/), 'West Coast')
    await user.click(
      screen.getByRole('button', { name: 'Save private spot' }),
    )

    expect(
      await screen.findByRole('complementary', {
        name: 'Secret Reef surf spot details',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/centred on Secret Reef/)).toBeInTheDocument()
    const createCall = fetchMock.mock.calls.find(
      ([input, init]) =>
        String(input).endsWith('/api/users/me/spots') &&
        init?.method === 'POST',
    )
    expect(createCall).toBeDefined()
    expect(new Headers(createCall?.[1]?.headers).get('Authorization')).toBe(
      'Bearer signed-token',
    )
    expect(JSON.parse(String(createCall?.[1]?.body))).toEqual({
      name: 'Secret Reef',
      region: 'West Coast',
      latitude: -42.1,
      longitude: 171.3,
    })
  })

  it('preserves a failed create form and Escape cancels the workflow', async () => {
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
      if (url.endsWith('/api/users/me/spots') && init?.method === 'POST') {
        return Promise.resolve(jsonResponse({ message: 'Unavailable' }, 503))
      }
      if (
        url.endsWith('/api/users/me/spots') ||
        url.endsWith('/api/users/me/favourites')
      ) {
        return Promise.resolve(jsonResponse([]))
      }
      if (url.endsWith('/api/spots')) {
        return Promise.resolve(jsonResponse(API_SPOTS))
      }
      return Promise.resolve(healthResponse())
    })
    renderApp()
    await screen.findByText('Hunter')

    await openSidebarTab(user, 'My Spots')
    await user.click(screen.getByRole('button', { name: 'Create private spot' }))
    await user.click(
      screen.getByRole('button', { name: 'Choose test map location' }),
    )
    await user.type(screen.getByLabelText('Name'), 'Keep This Name')
    await user.click(
      screen.getByRole('button', { name: 'Save private spot' }),
    )

    expect(
      await screen.findByText('Unavailable'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Keep This Name')

    await user.keyboard('{Escape}')
    expect(
      screen.queryByRole('complementary', { name: 'Name your new spot' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('pending private marker')).not.toBeInTheDocument()
  })

  it('edits and explicitly deletes an owned private spot', async () => {
    const user = userEvent.setup()
    localStorage.setItem('breakline-nz:access-token', 'signed-token')
    let privateSpots = [PRIVATE_SPOT]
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
      if (url.endsWith('/api/users/me/spots/31') && init?.method === 'PATCH') {
        privateSpots = [{ ...PRIVATE_SPOT, name: 'Renamed Reef' }]
        return Promise.resolve(jsonResponse(privateSpots[0]))
      }
      if (url.endsWith('/api/users/me/spots/31') && init?.method === 'DELETE') {
        privateSpots = []
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      if (url.endsWith('/api/users/me/spots')) {
        return Promise.resolve(jsonResponse(privateSpots))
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
    const mySpots = await openSidebarTab(user, 'My Spots')

    await user.click(
      await within(mySpots).findByRole('button', { name: /Secret Reef/ }),
    )
    await user.click(screen.getByRole('button', { name: 'Edit spot' }))
    const nameInput = screen.getByLabelText('Name')
    await user.clear(nameInput)
    await user.type(nameInput, 'Renamed Reef')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByRole('complementary', {
        name: 'Renamed Reef surf spot details',
      }),
    ).toBeInTheDocument()
    const patchCall = fetchMock.mock.calls.find(
      ([input, init]) =>
        String(input).endsWith('/api/users/me/spots/31') &&
        init?.method === 'PATCH',
    )
    expect(patchCall).toBeDefined()
    expect(JSON.parse(String(patchCall?.[1]?.body))).toEqual({
      name: 'Renamed Reef',
    })
    expect(
      await within(mySpots).findByRole('button', { name: /Renamed Reef/ }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByTestId('map-marker').some(
        (marker) => marker.textContent === 'Renamed Reef',
      ),
    ).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Delete spot' }))
    expect(screen.getByText(/Delete Renamed Reef/)).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Delete permanently' }),
    )

    await vi.waitFor(() => {
      expect(
        screen.queryByRole('complementary', {
          name: 'Renamed Reef surf spot details',
        }),
      ).not.toBeInTheDocument()
    })
    expect(screen.getByText('Map test surface with 10 markers')).toBeInTheDocument()
  })

  it('keeps edited values visible when the rename request fails', async () => {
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
      if (url.endsWith('/api/users/me/spots/31') && init?.method === 'PATCH') {
        return Promise.resolve(
          jsonResponse(
            {
              code: 'VALIDATION_FAILED',
              message: 'Request validation failed',
              fields: { name: 'Name could not be saved.' },
            },
            400,
          ),
        )
      }
      if (url.endsWith('/api/users/me/spots')) {
        return Promise.resolve(jsonResponse([PRIVATE_SPOT]))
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
    const mySpots = await openSidebarTab(user, 'My Spots')
    await user.click(
      await within(mySpots).findByRole('button', { name: /Secret Reef/ }),
    )
    await user.click(screen.getByRole('button', { name: 'Edit spot' }))
    const nameInput = screen.getByLabelText('Name')
    await user.clear(nameInput)
    await user.type(nameInput, 'Still Editing')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByText('Name could not be saved.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Still Editing')
    expect(
      screen.getByRole('complementary', { name: 'Edit Secret Reef' }),
    ).toBeInTheDocument()
  })

  it('clears private markers and placement state immediately on logout', async () => {
    const user = userEvent.setup()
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
      if (url.endsWith('/api/users/me/spots')) {
        return Promise.resolve(jsonResponse([PRIVATE_SPOT]))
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
    await screen.findByText('Map test surface with 11 markers')

    await openSidebarTab(user, 'My Spots')
    await user.click(screen.getByRole('button', { name: 'Create private spot' }))
    expect(
      screen.getByRole('button', { name: 'Choose test map location' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Log out' }))

    expect(screen.getByText('Map test surface with 10 markers')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Choose test map location' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('tabpanel', { name: 'My Spots' }),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', {
      name: 'Open surf spots sidebar',
    }))
    const loggedOutMySpots = await openSidebarTab(user, 'My Spots')
    expect(loggedOutMySpots).toHaveTextContent(
      'Sign in to create and manage your private surf spots.',
    )
  })
})
