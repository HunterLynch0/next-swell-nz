import { useState } from 'react'
import {
  currentForecastHour,
  formatDirection,
  next24ForecastHours,
} from '../features/forecast/forecastTime'
import type {
  ForecastHour,
  SurfForecast,
} from '../features/forecast/types'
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

function measurement(
  value: number | null,
  unit: string,
  digits = 1,
): string {
  return value === null || !Number.isFinite(value)
    ? '—'
    : `${value.toFixed(digits)} ${unit}`
}

function localTime(time: string, timezone: string): string {
  const date = new Date(time)

  try {
    return new Intl.DateTimeFormat('en-NZ', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: timezone,
    }).format(date)
  } catch {
    return date.toLocaleString('en-NZ')
  }
}

function hasSecondarySwell(hour: ForecastHour): boolean {
  return (
    hour.secondarySwellHeightMetres !== null ||
    hour.secondarySwellDirectionDegrees !== null ||
    hour.secondarySwellPeriodSeconds !== null
  )
}

function ForecastSnapshot({
  forecast,
  hour,
}: {
  forecast: SurfForecast
  hour: ForecastHour
}) {
  return (
    <>
      <p className="mt-1 text-xs text-slate-400">
        {localTime(hour.time, forecast.timezone)}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <section className="rounded-xl border border-cyan-200/10 bg-cyan-300/5 p-3">
          <h4 className="text-[0.68rem] font-semibold uppercase tracking-[0.13em] text-cyan-300">
            Total wave
          </h4>
          <dl className="mt-3 space-y-2.5">
            <DetailItem
              label="Height"
              value={measurement(hour.waveHeightMetres, 'm')}
            />
            <DetailItem
              label="Direction"
              value={formatDirection(hour.waveDirectionDegrees)}
            />
            <DetailItem
              label="Period"
              value={measurement(hour.wavePeriodSeconds, 's')}
            />
          </dl>
        </section>

        <section className="rounded-xl border border-cyan-200/10 bg-cyan-300/5 p-3">
          <h4 className="text-[0.68rem] font-semibold uppercase tracking-[0.13em] text-cyan-300">
            Primary swell
          </h4>
          <dl className="mt-3 space-y-2.5">
            <DetailItem
              label="Height"
              value={measurement(hour.swellHeightMetres, 'm')}
            />
            <DetailItem
              label="Direction"
              value={formatDirection(hour.swellDirectionDegrees)}
            />
            <DetailItem
              label="Period"
              value={measurement(hour.swellPeriodSeconds, 's')}
            />
            {hour.swellPeakPeriodSeconds !== null && (
              <DetailItem
                label="Peak period"
                value={measurement(hour.swellPeakPeriodSeconds, 's')}
              />
            )}
          </dl>
        </section>

        {hasSecondarySwell(hour) && (
          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <h4 className="text-[0.68rem] font-semibold uppercase tracking-[0.13em] text-slate-300">
              Secondary swell
            </h4>
            <dl className="mt-3 space-y-2.5">
              <DetailItem
                label="Height"
                value={measurement(hour.secondarySwellHeightMetres, 'm')}
              />
              <DetailItem
                label="Direction"
                value={formatDirection(
                  hour.secondarySwellDirectionDegrees,
                )}
              />
              <DetailItem
                label="Period"
                value={measurement(
                  hour.secondarySwellPeriodSeconds,
                  's',
                )}
              />
            </dl>
          </section>
        )}

        <section className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <h4 className="text-[0.68rem] font-semibold uppercase tracking-[0.13em] text-slate-300">
            Wind
          </h4>
          <dl className="mt-3 space-y-2.5">
            <DetailItem
              label="Speed"
              value={measurement(hour.windSpeedKnots, 'kn')}
            />
            <DetailItem
              label="Direction"
              value={formatDirection(hour.windDirectionDegrees)}
            />
            <DetailItem
              label="Gusts"
              value={measurement(hour.windGustKnots, 'kn')}
            />
          </dl>
        </section>
      </div>

      {hour.seaSurfaceTemperatureCelsius !== null && (
        <dl className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <DetailItem
            label="Sea-surface temperature"
            value={measurement(
              hour.seaSurfaceTemperatureCelsius,
              '°C',
            )}
          />
        </dl>
      )}
    </>
  )
}

function Next24Hours({
  forecast,
}: {
  forecast: SurfForecast
}) {
  const hourly = next24ForecastHours(forecast.hourly)

  if (hourly.length === 0) {
    return null
  }

  return (
    <section className="mt-5">
      <h4 className="text-xs font-semibold uppercase tracking-[0.13em] text-slate-300">
        Next 24 hours
      </h4>
      <ul
        aria-label="Next 24 forecast hours"
        className="mt-2 max-h-52 space-y-2 overflow-y-auto pr-1"
      >
        {hourly.map((hour) => (
          <li
            className="grid grid-cols-[1.35fr_1fr_1fr] gap-2 rounded-lg border border-white/8 bg-white/[0.025] px-3 py-2 text-xs"
            key={hour.time}
          >
            <div>
              <p className="font-medium text-slate-200">
                {localTime(hour.time, forecast.timezone)}
              </p>
              <p className="mt-1 text-slate-500">
                Wave {measurement(hour.waveHeightMetres, 'm')}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Swell</p>
              <p className="mt-1 text-slate-200">
                {measurement(hour.swellHeightMetres, 'm')}
              </p>
              <p className="text-slate-400">
                {formatDirection(hour.swellDirectionDegrees)} ·{' '}
                {measurement(hour.swellPeriodSeconds, 's')}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Wind</p>
              <p className="mt-1 text-slate-200">
                {measurement(hour.windSpeedKnots, 'kn')}
              </p>
              <p className="text-slate-400">
                {formatDirection(hour.windDirectionDegrees)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function LiveForecast({
  forecast,
  forecastState,
  forecastError,
  onRetry,
}: {
  forecast?: SurfForecast
  forecastState: 'loading' | 'error' | 'success'
  forecastError?: string | null
  onRetry: () => void
}) {
  const current =
    forecast === undefined ? null : currentForecastHour(forecast.hourly)

  return (
    <section className="mt-5 border-t border-white/10 pt-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-white">
          Live forecast data
        </h3>
        <span className="rounded-full border border-emerald-300/15 bg-emerald-300/8 px-2 py-1 text-[0.65rem] font-medium uppercase tracking-wide text-emerald-200">
          7 day hourly
        </span>
      </div>

      {forecastState === 'loading' && (
        <p
          className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300"
          role="status"
        >
          Loading live marine and wind forecast…
        </p>
      )}

      {forecastState === 'error' && (
        <div
          className="mt-4 rounded-xl border border-rose-300/20 bg-rose-400/8 p-4"
          role="alert"
        >
          <p className="text-sm text-rose-100">
            {forecastError ?? 'Live forecast data is unavailable.'}
          </p>
          <button
            className="mt-3 rounded-lg border border-rose-200/20 px-3 py-2 text-xs font-medium text-rose-100"
            onClick={onRetry}
            type="button"
          >
            Retry forecast
          </button>
        </div>
      )}

      {forecastState === 'success' && current === null && (
        <p
          className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-400"
          role="status"
        >
          No live forecast hours are available for this spot.
        </p>
      )}

      {forecastState === 'success' &&
        forecast !== undefined &&
        current !== null && (
          <>
            <ForecastSnapshot forecast={forecast} hour={current} />
            <Next24Hours forecast={forecast} />
            <p className="mt-4 text-[0.68rem] leading-5 text-slate-500">
              Retrieved {localTime(forecast.retrievedAt, forecast.timezone)}.
              Marine grid {forecast.marineGridLocation.latitude.toFixed(3)},{' '}
              {forecast.marineGridLocation.longitude.toFixed(3)}; weather grid{' '}
              {forecast.weatherGridLocation.latitude.toFixed(3)},{' '}
              {forecast.weatherGridLocation.longitude.toFixed(3)}.
            </p>
          </>
        )}

      <p className="mt-4 text-[0.68rem] leading-5 text-slate-500">
        Forecast data:{' '}
        <a
          className="text-cyan-300 underline decoration-cyan-300/30 underline-offset-2"
          href="https://open-meteo.com/"
          rel="noreferrer"
          target="_blank"
        >
          Open-Meteo
        </a>
        . Model grid points can differ from the selected spot. Do not use this
        forecast as the sole basis for marine safety decisions.
      </p>
    </section>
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
      className="absolute right-3 bottom-3 left-3 z-20 max-h-[min(42rem,78vh)] overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/94 p-5 shadow-2xl backdrop-blur md:right-5 md:bottom-5 md:left-auto md:w-[26rem]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p
            className={`text-xs font-medium uppercase tracking-[0.16em] ${
              isPrivate ? 'text-violet-300' : 'text-cyan-300'
            }`}
          >
            {isPrivate ? 'Private spot' : spot.region}
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-white">
            {spot.name}
          </h2>
        </div>
        <div className="flex items-center gap-2">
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

      <LiveForecast
        forecast={forecast}
        forecastError={forecastError}
        forecastState={forecastState}
        onRetry={onRetryForecast}
      />

      <div className="mt-5 grid grid-cols-3 gap-2 text-center text-[0.68rem] text-slate-500">
        <p className="rounded-lg border border-white/8 px-2 py-2">
          Surf rating coming next
        </p>
        <p className="rounded-lg border border-white/8 px-2 py-2">
          Tide data coming next
        </p>
        <p className="rounded-lg border border-white/8 px-2 py-2">
          AI summary coming later
        </p>
      </div>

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
