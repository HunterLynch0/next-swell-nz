import { useState } from 'react'
import { ForecastPanel } from '../features/forecast/components/ForecastPanel'
import type { SurfForecast } from '../features/forecast/types'
import { formatBreakType } from '../features/spots/breakType'
import type { DisplaySpot, UserSpot } from '../features/spots/types'
import { StarButton } from './StarButton'

interface SpotDetailsProps {
  spot: DisplaySpot
  forecast?: SurfForecast
  forecastState: 'loading' | 'error' | 'success'
  forecastError?: string | null
  isStarred: boolean
  isDeleting?: boolean
  deleteError?: string | null
  onClose: () => void
  onRetryForecast: () => void
  onToggleStarred: () => void
  onEdit?: (spot: UserSpot) => void
  onDelete?: (spot: UserSpot) => void
}

interface DetailItemProps {
  label: string
  value: string
}

function DetailItem({ label, value }: DetailItemProps) {
  return (
    <div>
      <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.13em] text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-slate-100">{value}</dd>
    </div>
  )
}

function isUserSpot(spot: DisplaySpot): spot is UserSpot {
  return (
    spot.spotType === 'USER_CREATED' &&
    spot.visibility === 'PRIVATE' &&
    'createdAt' in spot
  )
}

export function SpotDetails({
  spot,
  forecast,
  forecastState,
  forecastError = null,
  isStarred,
  isDeleting = false,
  deleteError = null,
  onClose,
  onRetryForecast,
  onToggleStarred,
  onEdit,
  onDelete,
}: SpotDetailsProps) {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const isPrivate = isUserSpot(spot)

  return (
    <aside
      aria-label={`${spot.name} surf spot details`}
      className="absolute right-3 bottom-3 left-3 z-20 max-h-[min(42rem,78vh)] min-h-0 min-w-0 overflow-x-hidden overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-slate-950/94 p-5 shadow-2xl backdrop-blur md:right-5 md:bottom-5 md:left-auto md:w-[26rem]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p
            className={`truncate text-xs font-medium uppercase tracking-[0.16em] ${
              isPrivate ? 'text-violet-300' : 'text-cyan-300'
            }`}
          >
            {isPrivate ? 'Private spot' : spot.region}
          </p>
          <h2 className="mt-1 truncate text-xl font-semibold tracking-tight text-white">
            {spot.name}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!isPrivate && (
            <StarButton
              isStarred={isStarred}
              onToggle={onToggleStarred}
              spotName={spot.name}
            />
          )}
          <button
            aria-label={`Close ${spot.name} details`}
            className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/5 text-slate-400 transition hover:border-white/20 hover:text-white"
            onClick={onClose}
            type="button"
          >
            <svg
              aria-hidden="true"
              className="size-4"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                d="m6 6 12 12M18 6l-12 12"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.8"
              />
            </svg>
          </button>
        </div>
      </div>

      {isPrivate && (
        <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 border-y border-white/10 py-4">
          <DetailItem label="Region" value={spot.region || 'Not provided'} />
          <DetailItem label="Visibility" value="Private" />
          <DetailItem label="Latitude" value={spot.latitude.toFixed(5)} />
          <DetailItem label="Longitude" value={spot.longitude.toFixed(5)} />
        </dl>
      )}

      {!isPrivate && (
        <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 border-y border-white/10 py-4">
          <DetailItem label="Region" value={spot.region} />
          {spot.subregion && (
            <DetailItem label="Subregion" value={spot.subregion} />
          )}
          {spot.breakType && (
            <DetailItem
              label="Break type"
              value={formatBreakType(spot.breakType)}
            />
          )}
        </dl>
      )}

      <ForecastPanel
        forecast={forecast}
        forecastError={forecastError}
        forecastState={forecastState}
        onRetry={onRetryForecast}
      />

      {isPrivate && (
        <>
          <p className="mt-4 text-xs leading-5 text-violet-200/80">
            This spot is visible only to your signed-in account and cannot be
            starred.
          </p>
          {deleteError !== null && (
            <p
              className="mt-4 rounded-xl border border-rose-300/20 bg-rose-400/10 p-3 text-xs text-rose-200"
              role="alert"
            >
              {deleteError}
            </p>
          )}
          {isConfirmingDelete ? (
            <div className="mt-5 rounded-xl border border-rose-300/20 bg-rose-400/5 p-4">
              <p className="text-sm text-slate-100">
                Delete {spot.name}? This cannot be undone.
              </p>
              <div className="mt-3 flex gap-3">
                <button
                  className="flex-1 rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200"
                  disabled={isDeleting}
                  onClick={() => setIsConfirmingDelete(false)}
                  type="button"
                >
                  Keep spot
                </button>
                <button
                  className="flex-1 rounded-lg bg-rose-400 px-3 py-2 text-xs font-semibold text-slate-950 disabled:opacity-60"
                  disabled={isDeleting}
                  onClick={() => onDelete?.(spot)}
                  type="button"
                >
                  {isDeleting ? 'Deleting…' : 'Delete permanently'}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex gap-3">
              <button
                className="flex-1 rounded-xl border border-violet-200/20 bg-violet-300/10 px-4 py-2.5 text-sm font-medium text-violet-100"
                onClick={() => onEdit?.(spot)}
                type="button"
              >
                Edit spot
              </button>
              <button
                className="flex-1 rounded-xl border border-rose-300/20 px-4 py-2.5 text-sm font-medium text-rose-200"
                onClick={() => setIsConfirmingDelete(true)}
                type="button"
              >
                Delete spot
              </button>
            </div>
          )}
        </>
      )}
    </aside>
  )
}
