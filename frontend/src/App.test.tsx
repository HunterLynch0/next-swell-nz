import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SurfSpot } from './features/spots/types'
import App from './App'

vi.mock('./features/map/SurfMap', () => ({
  SurfMap: ({ selectedSpot }: { selectedSpot: SurfSpot | null }) => (
    <div aria-label="Interactive New Zealand surf map">
      Map test surface
      {selectedSpot === null ? '' : ` centred on ${selectedSpot.name}`}
    </div>
  ),
}))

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
      <App />
    </QueryClientProvider>,
  )
}

describe('App', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'UP',
          application: 'Breakline NZ',
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )
  })

  afterEach(() => {
    cleanup()
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('renders all known spots and preserves backend status behaviour', async () => {
    renderApp()

    expect(screen.getByRole('heading', { name: 'Breakline NZ' })).toBeInTheDocument()
    const knownSpots = screen.getByRole('region', { name: 'Known Spots' })
    expect(within(knownSpots).getByRole('button', { name: /^Manu Bay/ })).toBeInTheDocument()
    expect(within(knownSpots).getByRole('button', { name: /^New Brighton/ })).toBeInTheDocument()
    expect(within(knownSpots).getAllByRole('listitem')).toHaveLength(10)
    expect(screen.getByText('Checking backend…')).toBeInTheDocument()
    expect(await screen.findByText('Backend connected')).toBeInTheDocument()
  })

  it('filters known spots by spot name or region', async () => {
    const user = userEvent.setup()
    renderApp()

    const searchInput = screen.getByRole('searchbox', { name: 'Search surf spots' })
    await user.type(searchInput, 'Otago')

    const knownSpots = screen.getByRole('region', { name: 'Known Spots' })
    expect(within(knownSpots).getByRole('button', { name: /^St Clair/ })).toBeInTheDocument()
    expect(within(knownSpots).queryByRole('button', { name: /^Piha/ })).not.toBeInTheDocument()

    await user.clear(searchInput)
    await user.type(searchInput, 'whangamatā')

    expect(
      within(knownSpots).getByRole('button', { name: /^Whangamatā/ }),
    ).toBeInTheDocument()
  })

  it('selects a sidebar spot, moves the map contract, and displays details', async () => {
    const user = userEvent.setup()
    renderApp()

    const knownSpots = screen.getByRole('region', { name: 'Known Spots' })
    await user.click(within(knownSpots).getByRole('button', { name: /^Manu Bay/ }))

    expect(screen.getByText('Map test surface centred on Manu Bay')).toBeInTheDocument()
    expect(
      screen.getByRole('complementary', {
        name: 'Manu Bay prototype forecast details',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('8.4')).toBeInTheDocument()
    expect(screen.getByText('Clean, lined-up lefts with a steady long-period pulse.')).toBeInTheDocument()
  })

  it('stars and unstars a spot and updates localStorage immediately', async () => {
    const user = userEvent.setup()
    renderApp()

    const knownSpots = screen.getByRole('region', { name: 'Known Spots' })
    await user.click(within(knownSpots).getByRole('button', { name: 'Star Piha' }))

    const starred = screen.getByRole('region', { name: 'Starred' })
    expect(within(starred).getByRole('button', { name: /^Piha/ })).toBeInTheDocument()
    expect(localStorage.getItem('breakline-nz:starred-spots')).toBe('["piha"]')

    await user.click(within(starred).getByRole('button', { name: 'Unstar Piha' }))

    expect(within(starred).getByText('Star a spot to keep it close.')).toBeInTheDocument()
    expect(localStorage.getItem('breakline-nz:starred-spots')).toBe('[]')
  })

  it('restores valid starred spots from localStorage', () => {
    localStorage.setItem(
      'breakline-nz:starred-spots',
      JSON.stringify(['st-clair', 'new-brighton']),
    )

    renderApp()

    const starred = screen.getByRole('region', { name: 'Starred' })
    expect(within(starred).getByRole('button', { name: /^St Clair/ })).toBeInTheDocument()
    expect(within(starred).getByRole('button', { name: /^New Brighton/ })).toBeInTheDocument()
  })

  it('handles malformed localStorage data safely', () => {
    localStorage.setItem('breakline-nz:starred-spots', '{not-json')

    expect(() => renderApp()).not.toThrow()
    expect(screen.getByText('Star a spot to keep it close.')).toBeInTheDocument()
  })

  it('shows an unavailable status when the backend request fails', async () => {
    vi.mocked(globalThis.fetch).mockRejectedValue(new Error('Network unavailable'))

    renderApp()

    expect(await screen.findByText('Backend unavailable')).toBeInTheDocument()
  })
})
