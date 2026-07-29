import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getHealth } from './api/health'
import { getSpots } from './api/spots'
import { Sidebar } from './components/Sidebar'
import { SpotDetails } from './components/SpotDetails'
import { SurfMap } from './features/map/SurfMap'
import { AuthPanel } from './features/auth/AuthPanel'
import { useAuth } from './features/auth/useAuth'
import { useFavourites } from './features/favourites/useFavourites'
import { withPrototypeConditions } from './features/spots/prototypeConditions'
import type { SurfSpotWithConditions } from './features/spots/types'

function App() {
  const [selectedSpotId, setSelectedSpotId] = useState<number | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(
    () =>
      typeof window.matchMedia !== 'function' ||
      !window.matchMedia('(max-width: 767px)').matches,
  )
  const { user, token } = useAuth()
  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    retry: false,
  })
  const spotsQuery = useQuery({
    queryKey: ['spots'],
    queryFn: getSpots,
    retry: false,
  })
  const spots = useMemo(
    () => (spotsQuery.data ?? []).map(withPrototypeConditions),
    [spotsQuery.data],
  )
  const { starredSpotIds, toggleStarredSpot, error: favouriteError } =
    useFavourites({ spots, user, token })
  const selectedSpot =
    spots.find((spot) => spot.id === selectedSpotId) ?? null

  const handleSelectSpot = useCallback((spot: SurfSpotWithConditions) => {
    setSelectedSpotId(spot.id)

    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 767px)').matches
    ) {
      setSidebarOpen(false)
    }
  }, [])

  return (
    <div className="relative flex h-screen min-h-0 min-w-0 overflow-hidden bg-slate-950 text-slate-100">
      <Sidebar
        isOpen={sidebarOpen}
        knownSpotsEmptyMessage={
          spotsQuery.isPending
            ? 'Loading known surf spots…'
            : spotsQuery.isError
              ? 'Known surf spots are unavailable.'
              : 'No known surf spots are available.'
        }
        onSelectSpot={handleSelectSpot}
        onToggleOpen={() => setSidebarOpen((isOpen) => !isOpen)}
        onToggleStarred={toggleStarredSpot}
        selectedSpotId={selectedSpotId}
        spots={spots}
        starredSpotIds={starredSpotIds}
      />

      <main className="relative flex min-h-0 min-w-0 flex-1">
        <AuthPanel />

        <SurfMap
          onSelectSpot={handleSelectSpot}
          selectedSpot={selectedSpot}
          sidebarOpen={sidebarOpen}
          spots={spots}
        />

        {spotsQuery.isPending && (
          <div
            className="pointer-events-none absolute inset-x-4 top-20 z-20 mx-auto max-w-sm rounded-xl border border-cyan-200/15 bg-slate-950/90 px-4 py-3 text-center text-sm text-slate-200 shadow-xl"
            role="status"
          >
            Loading known surf spots…
          </div>
        )}

        {spotsQuery.isError && (
          <div
            className="absolute inset-x-4 top-20 z-20 mx-auto max-w-sm rounded-xl border border-rose-300/20 bg-slate-950/94 p-4 text-center shadow-xl"
            role="alert"
          >
            <p className="text-sm font-medium text-slate-100">
              Known surf spots could not be loaded.
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Check the backend connection and try again.
            </p>
            <button
              className="mt-3 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-white/10"
              onClick={() => void spotsQuery.refetch()}
              type="button"
            >
              Retry loading spots
            </button>
          </div>
        )}

        {spotsQuery.isSuccess && spots.length === 0 && (
          <div
            className="pointer-events-none absolute inset-x-4 top-20 z-20 mx-auto max-w-sm rounded-xl border border-white/15 bg-slate-950/90 px-4 py-3 text-center text-sm text-slate-300 shadow-xl"
            role="status"
          >
            No public known surf spots are available.
          </div>
        )}

        {favouriteError !== null && (
          <div
            className="absolute inset-x-4 top-20 z-30 mx-auto max-w-sm rounded-xl border border-rose-300/20 bg-slate-950/94 p-3 text-center text-xs text-rose-200 shadow-xl"
            role="alert"
          >
            {favouriteError}
          </div>
        )}

        <div
          aria-live="polite"
          className="absolute top-4 right-14 z-20 flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/88 px-3 py-2 text-xs text-slate-200 shadow-lg backdrop-blur md:right-16"
          role="status"
        >
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${
              healthQuery.isPending
                ? 'animate-pulse bg-amber-300'
                : healthQuery.isError
                  ? 'bg-rose-400'
                  : 'bg-emerald-400'
            }`}
          />
          {healthQuery.isPending
            ? 'Checking backend…'
            : healthQuery.isError
              ? 'Backend unavailable'
              : 'Backend connected'}
        </div>

        {selectedSpot !== null && (
          <SpotDetails
            isStarred={starredSpotIds.has(selectedSpot.id)}
            onClose={() => setSelectedSpotId(null)}
            onToggleStarred={() => toggleStarredSpot(selectedSpot.id)}
            spot={selectedSpot}
          />
        )}
      </main>
    </div>
  )
}

export default App
