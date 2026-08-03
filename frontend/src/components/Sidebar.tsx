import { useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type {
  DisplaySpot,
  SurfSpot,
  UserSpot,
} from '../features/spots/types'
import { formatBreakType } from '../features/spots/breakType'
import type { RegionOption } from '../features/spots/spotSearch'
import { BRAND } from '../config/brand'
import { StarButton } from './StarButton'

interface SidebarProps {
  spots: readonly SurfSpot[]
  filteredKnownSpots: readonly SurfSpot[]
  userSpots: readonly UserSpot[]
  isAuthenticated: boolean
  userSpotsState: 'loading' | 'error' | 'success'
  selectedSpotId: number | null
  starredSpotIds: ReadonlySet<number>
  knownSpotsEmptyMessage: string
  spotsState: 'loading' | 'error' | 'success'
  searchText: string
  selectedRegion: string
  regionOptions: readonly RegionOption[]
  isOpen: boolean
  onSelectSpot: (spot: DisplaySpot) => void
  onToggleStarred: (spotId: number) => void
  onToggleOpen: () => void
  onAddSpot: () => void
  onClearFilters: () => void
  onRetryKnownSpots: () => void
  onRetryUserSpots: () => void
  onSearchTextChange: (value: string) => void
  onSelectedRegionChange: (value: string) => void
  onShowResults: () => void
}

interface SpotListProps {
  spots: readonly SurfSpot[]
  selectedSpotId: number | null
  starredSpotIds: ReadonlySet<number>
  emptyMessage?: string
  onSelectSpot: (spot: SurfSpot) => void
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
              className={`group flex min-h-14 items-center gap-1.5 rounded-lg border p-1 transition ${
                isSelected
                  ? 'border-cyan-300/35 bg-cyan-300/10'
                  : 'border-transparent hover:border-white/10 hover:bg-white/5'
              }`}
            >
              <button
                aria-current={isSelected ? 'true' : undefined}
                className="min-w-0 flex-1 rounded-md px-2 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                onClick={() => onSelectSpot(spot)}
                type="button"
              >
                <span className="block truncate text-sm font-medium text-slate-100">
                  {spot.name}
                  {isSelected && <span className="sr-only">, selected</span>}
                </span>
                <span className="mt-0.5 block truncate text-xs text-slate-400">
                  {[spot.region, spot.subregion, spot.breakType === null || spot.breakType === undefined
                    ? null
                    : formatBreakType(spot.breakType)]
                    .filter((value): value is string => Boolean(value))
                    .join(' · ')}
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
              className={`min-h-14 w-full rounded-lg border px-3 py-2 text-left transition ${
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

type SidebarTab = 'known' | 'starred' | 'mine'

const SIDEBAR_TABS: readonly SidebarTab[] = ['known', 'starred', 'mine']

const TAB_LABELS: Record<SidebarTab, string> = {
  known: 'Known Spots',
  starred: 'Starred',
  mine: 'My Spots',
}

export function Sidebar({
  spots,
  filteredKnownSpots,
  userSpots,
  isAuthenticated,
  userSpotsState,
  selectedSpotId,
  starredSpotIds,
  knownSpotsEmptyMessage,
  spotsState,
  searchText,
  selectedRegion,
  regionOptions,
  isOpen,
  onSelectSpot,
  onToggleStarred,
  onToggleOpen,
  onAddSpot,
  onClearFilters,
  onRetryKnownSpots,
  onRetryUserSpots,
  onSearchTextChange,
  onSelectedRegionChange,
  onShowResults,
}: SidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('known')
  const searchInputRef = useRef<HTMLInputElement>(null)
  const tabRefs = useRef<Record<SidebarTab, HTMLButtonElement | null>>({
    known: null,
    starred: null,
    mine: null,
  })
  const starredSpots = useMemo(
    () => spots.filter((spot) => starredSpotIds.has(spot.id)),
    [spots, starredSpotIds],
  )
  const filtersActive = searchText.trim() !== '' || selectedRegion !== ''
  const clearFiltersAndFocusSearch = () => {
    onClearFilters()
    window.requestAnimationFrame(() => searchInputRef.current?.focus())
  }
  const tabCounts: Record<SidebarTab, number> = {
    known: spots.length,
    starred: starredSpots.length,
    mine: userSpots.length,
  }
  const activateTab = (tab: SidebarTab, moveFocus = false) => {
    setActiveTab(tab)

    if (moveFocus) {
      window.requestAnimationFrame(() => tabRefs.current[tab]?.focus())
    }
  }
  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    tab: SidebarTab,
  ) => {
    const currentIndex = SIDEBAR_TABS.indexOf(tab)
    let nextTab: SidebarTab | null = null

    if (event.key === 'ArrowRight') {
      nextTab = SIDEBAR_TABS[(currentIndex + 1) % SIDEBAR_TABS.length]
    } else if (event.key === 'ArrowLeft') {
      nextTab =
        SIDEBAR_TABS[
          (currentIndex - 1 + SIDEBAR_TABS.length) % SIDEBAR_TABS.length
        ]
    } else if (event.key === 'Home') {
      nextTab = SIDEBAR_TABS[0]
    } else if (event.key === 'End') {
      nextTab = SIDEBAR_TABS[SIDEBAR_TABS.length - 1]
    }

    if (nextTab !== null) {
      event.preventDefault()
      activateTab(nextTab, true)
    }
  }

  return (
    <>
      {!isOpen && (
        <button
          aria-label="Open surf spots sidebar"
          className="absolute top-4 left-4 z-[60] grid size-11 place-items-center rounded-xl border border-white/15 bg-slate-950/90 text-slate-100 shadow-xl backdrop-blur md:hidden"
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
          className="absolute inset-0 z-[55] bg-slate-950/55 backdrop-blur-[2px] md:hidden"
          onClick={onToggleOpen}
          type="button"
        />
      )}

      <aside
        className={`z-[60] flex h-dvh max-h-full min-h-0 shrink-0 flex-col overflow-hidden border-r border-white/10 bg-slate-950/96 shadow-2xl transition-[width,transform] duration-200 max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:w-[min(21rem,88vw)] md:relative md:shadow-none ${
          isOpen
            ? 'w-80 translate-x-0'
            : 'max-md:-translate-x-full md:w-[4.5rem]'
        }`}
      >
        <header
          className={`flex min-h-16 shrink-0 items-center justify-between border-b border-white/10 ${
            isOpen ? 'gap-3 px-3.5' : 'gap-1.5 px-2'
          }`}
        >
          {isOpen ? (
            <div className="flex min-w-0 items-center gap-2.5">
              <svg
                aria-hidden="true"
                className="size-8 shrink-0"
                fill="none"
                viewBox="0 0 48 48"
              >
                <rect fill="#083344" height="46" rx="13" width="46" x="1" y="1" />
                <path
                  d="M8 30h32"
                  stroke="#67e8f9"
                  strokeLinecap="round"
                  strokeWidth="2"
                />
                <path
                  d="M8 29c5-9 13-12 21-8 4 2 6 6 11 6"
                  stroke="#f8fafc"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.4"
                />
                <circle cx="31" cy="16" fill="#67e8f9" r="2.5" />
              </svg>
              <div className="min-w-0">
                <h1
                  aria-label={BRAND.fullName}
                  className="flex min-w-0 items-center gap-2 font-semibold tracking-[0.06em] text-slate-50"
                >
                  <span aria-hidden="true" className="truncate text-base">
                    {BRAND.wordmark}
                  </span>
                  <span
                    aria-hidden="true"
                    className="rounded border border-cyan-300/35 bg-cyan-300/10 px-1.5 py-0.5 text-[0.58rem] font-bold tracking-[0.14em] text-cyan-200"
                  >
                    {BRAND.countryMark}
                  </span>
                </h1>
                <p className="truncate text-[0.65rem] font-medium tracking-[0.04em] text-slate-400">
                  {BRAND.descriptor}
                </p>
              </div>
            </div>
          ) : (
            <div
              aria-label={BRAND.fullName}
              className="hidden shrink-0 md:block"
              role="img"
            >
              <svg
                aria-hidden="true"
                className="size-5"
                fill="none"
                viewBox="0 0 48 48"
              >
                <rect fill="#083344" height="46" rx="13" width="46" x="1" y="1" />
                <path
                  d="M8 30h32"
                  stroke="#67e8f9"
                  strokeLinecap="round"
                  strokeWidth="2"
                />
                <path
                  d="M8 29c5-9 13-12 21-8 4 2 6 6 11 6"
                  stroke="#f8fafc"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.4"
                />
                <circle cx="31" cy="16" fill="#67e8f9" r="2.5" />
              </svg>
              <span className="sr-only">{BRAND.fullName}</span>
            </div>
          )}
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
        </header>

        {isOpen && (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div
              aria-label="Surf spot lists"
              className="grid shrink-0 grid-cols-3 border-b border-white/10 bg-slate-950 px-2 py-1.5"
              role="tablist"
            >
              {SIDEBAR_TABS.map((tab) => {
                const isActive = activeTab === tab

                return (
                  <button
                    aria-label={TAB_LABELS[tab]}
                    aria-controls={`sidebar-panel-${tab}`}
                    aria-selected={isActive}
                    className={`min-w-0 rounded-md px-1.5 py-2 text-xs font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                      isActive
                        ? 'bg-white/10 text-white shadow-sm'
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                    }`}
                    id={`sidebar-tab-${tab}`}
                    key={tab}
                    onClick={() => activateTab(tab)}
                    onKeyDown={(event) => handleTabKeyDown(event, tab)}
                    ref={(element) => {
                      tabRefs.current[tab] = element
                    }}
                    role="tab"
                    tabIndex={isActive ? 0 : -1}
                    type="button"
                  >
                    <span className="block truncate">{TAB_LABELS[tab]}</span>
                    <span className="mt-0.5 block text-[0.65rem] text-slate-500">
                      {tabCounts[tab]}
                    </span>
                  </button>
                )
              })}
            </div>

            {activeTab === 'known' && (
              <section
                aria-labelledby="sidebar-tab-known"
                className="flex min-h-0 flex-1 flex-col overflow-hidden"
                id="sidebar-panel-known"
                role="tabpanel"
              >
                <div
                  className="z-10 shrink-0 space-y-2 border-b border-white/10 bg-slate-950/98 p-3"
                  data-testid="known-spots-toolbar"
                >
                  <span className="relative block">
                    <span className="sr-only">Search known spots</span>
                    <input
                      aria-label="Search known surf spots"
                      className="h-10 w-full rounded-lg border border-white/10 bg-slate-900 pr-10 pl-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10"
                      onChange={(event) => onSearchTextChange(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape' && searchText !== '') {
                          event.preventDefault()
                          onSearchTextChange('')
                        } else if (
                          event.key === 'Enter' &&
                          filteredKnownSpots.length === 1
                        ) {
                          event.preventDefault()
                          onSelectSpot(filteredKnownSpots[0])
                        }
                      }}
                      placeholder="Search known surf spots…"
                      ref={searchInputRef}
                      type="search"
                      value={searchText}
                    />
                    {searchText !== '' && (
                      <button
                        aria-label="Clear spot search"
                        className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-lg text-lg text-slate-400 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
                        onClick={() => onSearchTextChange('')}
                        type="button"
                      >
                        <span aria-hidden="true">×</span>
                      </button>
                    )}
                  </span>

                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <label className="min-w-0">
                      <span className="sr-only">Region</span>
                      <select
                        aria-label="Filter known spots by region"
                        className="h-10 w-full min-w-0 rounded-lg border border-white/10 bg-slate-900 px-2.5 text-sm text-slate-100 outline-none focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10"
                        onChange={(event) =>
                          onSelectedRegionChange(event.target.value)
                        }
                        value={selectedRegion}
                      >
                        <option value="">All regions</option>
                        {regionOptions.map((region) => (
                          <option key={region.value} value={region.value}>
                            {region.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      aria-label="Show results on map"
                      className="h-10 rounded-lg border border-cyan-200/25 bg-cyan-300/10 px-3 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-300/15 disabled:cursor-not-allowed disabled:opacity-45"
                      disabled={
                        spotsState !== 'success' ||
                        filteredKnownSpots.length === 0
                      }
                      onClick={onShowResults}
                      type="button"
                    >
                      Fit {filteredKnownSpots.length} spots
                    </button>
                  </div>

                  <div className="flex min-h-5 items-center justify-between gap-2">
                    <span
                      aria-live="polite"
                      className="text-xs text-slate-500"
                      role="status"
                    >
                      {spotsState === 'loading'
                        ? 'Loading…'
                        : spotsState === 'error'
                          ? 'Unavailable'
                          : `${filteredKnownSpots.length} matching`}
                    </span>
                    {filtersActive && (
                      <button
                        aria-label="Clear all spot filters"
                        className="rounded px-1.5 py-0.5 text-xs font-medium text-cyan-300 hover:bg-white/5 hover:text-cyan-200"
                        onClick={clearFiltersAndFocusSearch}
                        type="button"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                </div>

                <div
                  className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-2 py-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
                  data-testid="known-spots-scroll"
                >
                  {spotsState === 'error' ? (
                    <div className="rounded-xl border border-rose-300/15 p-3 text-center">
                      <p className="text-xs text-rose-200">
                        {knownSpotsEmptyMessage}
                      </p>
                      <button
                        className="mt-2 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                        onClick={onRetryKnownSpots}
                        type="button"
                      >
                        Retry
                      </button>
                    </div>
                  ) : (
                    <SpotList
                      emptyMessage={
                        spotsState === 'loading'
                          ? knownSpotsEmptyMessage
                          : filtersActive
                            ? 'No known spots match these filters.'
                            : knownSpotsEmptyMessage
                      }
                      onSelectSpot={onSelectSpot}
                      onToggleStarred={onToggleStarred}
                      selectedSpotId={selectedSpotId}
                      spots={filteredKnownSpots}
                      starredSpotIds={starredSpotIds}
                    />
                  )}
                </div>
              </section>
            )}

            {activeTab === 'starred' && (
              <section
                aria-labelledby="sidebar-tab-starred"
                className="flex min-h-0 flex-1 flex-col overflow-hidden"
                id="sidebar-panel-starred"
                role="tabpanel"
              >
                <div
                  className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-2 py-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
                  data-testid="starred-spots-scroll"
                >
                  <SpotList
                    emptyMessage="Star a known spot to keep it close."
                    onSelectSpot={(spot) => {
                      if (
                        !filteredKnownSpots.some(({ id }) => id === spot.id)
                      ) {
                        onClearFilters()
                      }
                      onSelectSpot(spot)
                    }}
                    onToggleStarred={onToggleStarred}
                    selectedSpotId={selectedSpotId}
                    spots={starredSpots}
                    starredSpotIds={starredSpotIds}
                  />
                </div>
              </section>
            )}

            {activeTab === 'mine' && (
              <section
                aria-labelledby="sidebar-tab-mine"
                className="flex min-h-0 flex-1 flex-col overflow-hidden"
                id="sidebar-panel-mine"
                role="tabpanel"
              >
                <div
                  className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-2 py-2 pb-3"
                  data-testid="my-spots-scroll"
                >
                  {!isAuthenticated ? (
                    <p className="rounded-lg border border-dashed border-white/10 px-3 py-5 text-center text-xs leading-5 text-slate-400">
                      Sign in to create and manage your private surf spots.
                    </p>
                  ) : userSpotsState === 'error' ? (
                    <div className="rounded-lg border border-rose-300/15 p-3 text-center">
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
                          : 'No private spots yet.'
                      }
                      onSelectSpot={onSelectSpot}
                      selectedSpotId={selectedSpotId}
                      spots={userSpots}
                    />
                  )}
                </div>

                <footer className="shrink-0 border-t border-white/10 bg-slate-950/98 px-3 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                  <button
                    className="h-10 w-full rounded-lg border border-cyan-200/25 bg-cyan-300/10 px-3 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                    onClick={onAddSpot}
                    type="button"
                  >
                    Create private spot
                  </button>
                </footer>
              </section>
            )}
          </div>
        )}
      </aside>
    </>
  )
}
