import { useMemo, useState } from 'react'
import type {
  DisplaySpot,
  SurfSpotWithConditions,
  UserSpot,
} from '../features/spots/types'
import { StarButton } from './StarButton'

interface SidebarProps {
  spots: readonly SurfSpotWithConditions[]
  userSpots: readonly UserSpot[]
  isAuthenticated: boolean
  userSpotsState: 'loading' | 'error' | 'success'
  selectedSpotId: number | null
  starredSpotIds: ReadonlySet<number>
  knownSpotsEmptyMessage: string
  isOpen: boolean
  onSelectSpot: (spot: DisplaySpot) => void
  onToggleStarred: (spotId: number) => void
  onToggleOpen: () => void
  onAddSpot: () => void
  onRetryUserSpots: () => void
}

interface SpotListProps {
  spots: readonly SurfSpotWithConditions[]
  selectedSpotId: number | null
  starredSpotIds: ReadonlySet<number>
  emptyMessage?: string
  onSelectSpot: (spot: SurfSpotWithConditions) => void
  onToggleStarred: (spotId: number) => void
}

function SpotList({
  spots,
  selectedSpotId,
  starredSpotIds,
  emptyMessage,
  onSelectSpot,
  onToggleStarred,
}: SpotListProps) {
  if (spots.length === 0) {
    return emptyMessage === undefined ? null : (
      <p className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-xs text-slate-500">
        {emptyMessage}
      </p>
    )
  }

  return (
    <ul className="space-y-1.5">
      {spots.map((spot) => {
        const isSelected = selectedSpotId === spot.id
        const isStarred = starredSpotIds.has(spot.id)

        return (
          <li key={spot.id}>
            <div
              className={`group flex items-center gap-2 rounded-xl border p-1.5 transition ${
                isSelected
                  ? 'border-cyan-300/35 bg-cyan-300/10'
                  : 'border-transparent hover:border-white/10 hover:bg-white/5'
              }`}
            >
              <button
                aria-current={isSelected ? 'true' : undefined}
                className="min-w-0 flex-1 rounded-lg px-2 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                onClick={() => onSelectSpot(spot)}
                type="button"
              >
                <span className="block truncate text-sm font-medium text-slate-100">
                  {spot.name}
                </span>
                <span className="mt-0.5 block text-xs text-slate-400">
                  {spot.region} · {spot.rating.toFixed(1)}/10
                </span>
              </button>
              <StarButton
                compact
                isStarred={isStarred}
                onToggle={() => onToggleStarred(spot.id)}
                spotName={spot.name}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

interface UserSpotListProps {
  spots: readonly UserSpot[]
  selectedSpotId: number | null
  emptyMessage: string
  onSelectSpot: (spot: UserSpot) => void
}

function UserSpotList({
  spots,
  selectedSpotId,
  emptyMessage,
  onSelectSpot,
}: UserSpotListProps) {
  if (spots.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-xs text-slate-500">
        {emptyMessage}
      </p>
    )
  }

  return (
    <ul className="space-y-1.5">
      {spots.map((spot) => {
        const isSelected = selectedSpotId === spot.id

        return (
          <li key={spot.id}>
            <button
              aria-current={isSelected ? 'true' : undefined}
              className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                isSelected
                  ? 'border-violet-300/40 bg-violet-300/10'
                  : 'border-transparent hover:border-white/10 hover:bg-white/5'
              }`}
              onClick={() => onSelectSpot(spot)}
              type="button"
            >
              <span className="block truncate text-sm font-medium text-slate-100">
                {spot.name}
              </span>
              <span className="mt-0.5 flex items-center justify-between gap-2 text-xs text-slate-400">
                <span className="truncate">{spot.region || 'No region'}</span>
                <span className="shrink-0 text-violet-300">Private</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function Sidebar({
  spots,
  userSpots,
  isAuthenticated,
  userSpotsState,
  selectedSpotId,
  starredSpotIds,
  knownSpotsEmptyMessage,
  isOpen,
  onSelectSpot,
  onToggleStarred,
  onToggleOpen,
  onAddSpot,
  onRetryUserSpots,
}: SidebarProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const normalizedSearch = searchTerm.trim().toLocaleLowerCase()

  const filteredSpots = useMemo(
    () =>
      spots.filter((spot) =>
        `${spot.name} ${spot.region}`.toLocaleLowerCase().includes(normalizedSearch),
      ),
    [normalizedSearch, spots],
  )

  const starredSpots = useMemo(
    () => spots.filter((spot) => starredSpotIds.has(spot.id)),
    [spots, starredSpotIds],
  )
  const filteredUserSpots = useMemo(
    () =>
      userSpots.filter((spot) =>
        `${spot.name} ${spot.region}`.toLocaleLowerCase().includes(normalizedSearch),
      ),
    [normalizedSearch, userSpots],
  )

  return (
    <>
      {!isOpen && (
        <button
          aria-label="Open surf spots sidebar"
          className="absolute top-4 left-4 z-30 grid size-11 place-items-center rounded-xl border border-white/15 bg-slate-950/90 text-slate-100 shadow-xl backdrop-blur md:hidden"
          onClick={onToggleOpen}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="size-5"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path
              d="M4 7h16M4 12h16M4 17h16"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.8"
            />
          </svg>
        </button>
      )}

      {isOpen && (
        <button
          aria-label="Close surf spots sidebar"
          className="absolute inset-0 z-30 bg-slate-950/55 backdrop-blur-[2px] md:hidden"
          onClick={onToggleOpen}
          type="button"
        />
      )}

      <aside
        className={`z-40 flex shrink-0 flex-col border-r border-white/10 bg-slate-950/96 shadow-2xl transition-[width,transform] duration-200 max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:w-[min(21rem,88vw)] md:relative md:shadow-none ${
          isOpen
            ? 'w-80 translate-x-0'
            : 'max-md:-translate-x-full md:w-[4.5rem]'
        }`}
      >
        <div className="flex min-h-18 items-center justify-between gap-3 border-b border-white/10 px-4">
          <div className={`min-w-0 ${isOpen ? 'block' : 'hidden md:block'}`}>
            <p
              className={`text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-cyan-300 ${
                isOpen ? '' : 'md:hidden'
              }`}
            >
              Aotearoa surf
            </p>
            <h1
              className={`truncate font-semibold tracking-tight text-slate-50 ${
                isOpen ? 'text-lg' : 'text-sm'
              }`}
            >
              {isOpen ? 'Breakline NZ' : 'BNZ'}
            </h1>
          </div>
          <button
            aria-label={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-white/20 hover:bg-white/5 hover:text-white"
            onClick={onToggleOpen}
            type="button"
          >
            <svg
              aria-hidden="true"
              className={`size-4 transition-transform ${isOpen ? '' : 'rotate-180'}`}
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                d="m14 6-6 6 6 6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </svg>
          </button>
        </div>

        {isOpen && (
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <label className="relative block">
              <span className="sr-only">Search surf spots</span>
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.7" />
                <path d="m16 16 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
              </svg>
              <input
                className="w-full rounded-xl border border-white/10 bg-slate-900 py-2.5 pr-3 pl-9 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10"
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search spots or regions"
                type="search"
                value={searchTerm}
              />
            </label>

            <section aria-labelledby="starred-heading" className="mt-6">
              <div className="mb-2.5 flex items-center justify-between">
                <h2
                  className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400"
                  id="starred-heading"
                >
                  Starred
                </h2>
                <span className="text-xs text-slate-600">{starredSpots.length}</span>
              </div>
              <SpotList
                emptyMessage="Star a spot to keep it close."
                onSelectSpot={onSelectSpot}
                onToggleStarred={onToggleStarred}
                selectedSpotId={selectedSpotId}
                spots={starredSpots}
                starredSpotIds={starredSpotIds}
              />
            </section>

            {isAuthenticated && (
              <section aria-labelledby="my-spots-heading" className="mt-7">
                <div className="mb-2.5 flex items-center justify-between">
                  <h2
                    className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400"
                    id="my-spots-heading"
                  >
                    My Spots
                  </h2>
                  <span className="text-xs text-slate-600">
                    {filteredUserSpots.length}
                  </span>
                </div>
                {userSpotsState === 'error' ? (
                  <div className="rounded-xl border border-rose-300/15 p-3 text-center">
                    <p className="text-xs text-rose-200">
                      Your private spots are unavailable.
                    </p>
                    <button
                      className="mt-2 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                      onClick={onRetryUserSpots}
                      type="button"
                    >
                      Retry
                    </button>
                  </div>
                ) : (
                  <UserSpotList
                    emptyMessage={
                      userSpotsState === 'loading'
                        ? 'Loading your private spots…'
                        : normalizedSearch === ''
                          ? 'No private spots yet.'
                          : 'No private spots match that search.'
                    }
                    onSelectSpot={onSelectSpot}
                    selectedSpotId={selectedSpotId}
                    spots={filteredUserSpots}
                  />
                )}
              </section>
            )}

            <section aria-labelledby="known-spots-heading" className="mt-7">
              <div className="mb-2.5 flex items-center justify-between">
                <h2
                  className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400"
                  id="known-spots-heading"
                >
                  Known Spots
                </h2>
                <span className="text-xs text-slate-600">{filteredSpots.length}</span>
              </div>
              <SpotList
                emptyMessage={
                  normalizedSearch === ''
                    ? knownSpotsEmptyMessage
                    : 'No spots match that search.'
                }
                onSelectSpot={onSelectSpot}
                onToggleStarred={onToggleStarred}
                selectedSpotId={selectedSpotId}
                spots={filteredSpots}
                starredSpotIds={starredSpotIds}
              />
            </section>

            <button
              className="mt-7 w-full rounded-xl border border-cyan-200/25 bg-cyan-300/10 px-4 py-3 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/15"
              onClick={onAddSpot}
              type="button"
            >
              Add private spot
            </button>
          </div>
        )}
      </aside>
    </>
  )
}
