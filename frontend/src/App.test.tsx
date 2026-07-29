import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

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
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows the application shell and a connected backend status', async () => {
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

    renderApp()

    expect(screen.getByRole('heading', { name: 'Breakline NZ' })).toBeInTheDocument()
    expect(screen.getByText('New Zealand surf map')).toBeInTheDocument()
    expect(screen.getByText('Checking backend…')).toBeInTheDocument()
    expect(await screen.findByText('Backend connected')).toBeInTheDocument()
  })

  it('shows an unavailable status when the backend request fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network unavailable'))

    renderApp()

    expect(await screen.findByText('Backend unavailable')).toBeInTheDocument()
  })
})
