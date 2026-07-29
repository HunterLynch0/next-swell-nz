import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getHealth } from './api/health'
import { Sidebar } from './components/Sidebar'
import { SpotDetails } from './components/SpotDetails'
import { SurfMap } from './features/map/SurfMap'
import { SURF_SPOTS } from './features/spots/data'
import type { SurfSpot } from './features/spots/types'
import { useStarredSpots } from './features/spots/useStarredSpots'

function App() {
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(
    () =>
      typeof window.matchMedia !== 'function' ||
      !window.matchMedia('(max-width: 767px)').matches,
  )
  const validSpotIds = useMemo(
    () => new Set(SURF_SPOTS.map((spot) => spot.id)),
    [],
  )
  const { starredSpotIds, toggleStarredSpot } = useStarredSpots(validSpotIds)
  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    retry: false,
  })
  const selectedSpot =
    SURF_SPOTS.find((spot) => spot.id === selectedSpotId) ?? null

  const handleSelectSpot = useCallback((spot: SurfSpot) => {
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
        onSelectSpot={handleSelectSpot}
        onToggleOpen={() => setSidebarOpen((isOpen) => !isOpen)}
        onToggleStarred={toggleStarredSpot}
        selectedSpotId={selectedSpotId}
        spots={SURF_SPOTS}
        starredSpotIds={starredSpotIds}
      />

      <main className="relative flex min-h-0 min-w-0 flex-1">
        <SurfMap
          onSelectSpot={handleSelectSpot}
          selectedSpot={selectedSpot}
          sidebarOpen={sidebarOpen}
          spots={SURF_SPOTS}
        />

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
