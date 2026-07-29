import type { SurfSpotWithConditions } from '../features/spots/types'
import { StarButton } from './StarButton'

interface SpotDetailsProps {
  spot: SurfSpotWithConditions
  isStarred: boolean
  onClose: () => void
  onToggleStarred: () => void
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

export function SpotDetails({
  spot,
  isStarred,
  onClose,
  onToggleStarred,
}: SpotDetailsProps) {
  return (
    <aside
      aria-label={`${spot.name} prototype forecast details`}
      className="absolute right-3 bottom-3 left-3 z-20 max-h-[min(32rem,72vh)] overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/94 p-5 shadow-2xl backdrop-blur md:right-5 md:bottom-5 md:left-auto md:w-[23rem]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-cyan-300">
            {spot.region}
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-white">
            {spot.name}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <StarButton
            isStarred={isStarred}
            onToggle={onToggleStarred}
            spotName={spot.name}
          />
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
                d="m6 6 12 12M18 6 6 18"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.8"
              />
            </svg>
          </button>
        </div>
      </div>

      <div className="mt-5 flex items-end gap-2 border-y border-white/10 py-4">
        <span className="text-3xl font-semibold text-white">{spot.rating.toFixed(1)}</span>
        <span className="pb-1 text-sm text-slate-500">/ 10 temporary rating</span>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4">
        <DetailItem label="Swell" value={spot.swellHeight} />
        <DetailItem label="Direction" value={spot.swellDirection} />
        <DetailItem label="Period" value={spot.swellPeriod} />
        <DetailItem label="Wind" value={spot.wind} />
        <DetailItem label="Tide" value={spot.tide} />
      </dl>

      <div className="mt-5 rounded-xl border border-cyan-200/10 bg-cyan-300/5 p-4">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.13em] text-cyan-300">
          Prototype forecast
        </p>
        <p className="mt-2 text-sm leading-6 text-slate-200">{spot.forecastSummary}</p>
        {!spot.hasPrototypeConditions && (
          <p className="mt-2 text-xs leading-5 text-amber-200/80">
            No prototype conditions are configured for this spot.
          </p>
        )}
        <p className="mt-2 text-xs leading-5 text-slate-500">
          Demonstration data only — not for surf or safety decisions.
        </p>
      </div>
    </aside>
  )
}
