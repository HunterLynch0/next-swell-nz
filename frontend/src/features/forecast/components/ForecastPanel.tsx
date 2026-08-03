import { useMemo, useState } from 'react'
import {
  currentForecastHour,
  defaultForecastDayKey,
  formatForecastDateTime,
  formatForecastDayLabel,
  groupForecastHoursByLocalDate,
} from '../forecastTime'
import type { SurfForecast } from '../types'
import { CurrentConditionsSummary } from './CurrentConditionsSummary'
import { ForecastDayTabs } from './ForecastDayTabs'
import { WaveForecastChart, WindForecastChart } from './ForecastCharts'
import { HourlyForecastList } from './HourlyForecastList'

interface ForecastPanelProps {
  forecast?: SurfForecast
  forecastState: 'loading' | 'error' | 'success'
  forecastError?: string | null
  onRetry: () => void
}

function ForecastAttribution({ forecast }: { forecast?: SurfForecast }) {
  return (
    <div className="mt-4 border-t border-white/10 pt-4 text-[0.68rem] leading-5 text-slate-500">
      {forecast !== undefined && (
        <p>
          Retrieved {formatForecastDateTime(forecast.retrievedAt, forecast.timezone)}.
          {' '}Marine grid {forecast.marineGridLocation.latitude.toFixed(3)},{' '}
          {forecast.marineGridLocation.longitude.toFixed(3)}; weather grid{' '}
          {forecast.weatherGridLocation.latitude.toFixed(3)},{' '}
          {forecast.weatherGridLocation.longitude.toFixed(3)}.
        </p>
      )}
      <p className={forecast === undefined ? '' : 'mt-1'}>
        Forecast data:{' '}
        <a
          className="text-cyan-300 underline decoration-cyan-300/30 underline-offset-2"
          href="https://open-meteo.com/"
          rel="noreferrer"
          target="_blank"
        >
          Open-Meteo
        </a>
        . Model grid points are near the selected location, so actual conditions
        may differ. Do not use this forecast as the sole basis for marine safety
        decisions.
      </p>
    </div>
  )
}

function ForecastLoadingState() {
  return (
    <div
      aria-busy="true"
      className="mt-4 space-y-3"
      role="status"
    >
      <p className="text-sm text-slate-300">
        Loading marine and wind forecast…
      </p>
      <div className="grid grid-cols-2 gap-2.5" aria-hidden="true">
        <div className="h-24 rounded-xl border border-white/8 bg-white/[0.03]" />
        <div className="h-24 rounded-xl border border-white/8 bg-white/[0.03]" />
      </div>
      <div
        aria-hidden="true"
        className="h-40 rounded-xl border border-white/8 bg-white/[0.03]"
      />
    </div>
  )
}

export function ForecastPanel({
  forecast,
  forecastState,
  forecastError = null,
  onRetry,
}: ForecastPanelProps) {
  const [selection, setSelection] = useState<{
    spotId: number
    dateKey: string
  } | null>(null)
  const days = useMemo(
    () => groupForecastHoursByLocalDate(forecast?.hourly ?? []),
    [forecast?.hourly],
  )
  const current = useMemo(
    () => currentForecastHour(forecast?.hourly ?? []),
    [forecast?.hourly],
  )
  const defaultDayKey =
    forecast === undefined
      ? null
      : defaultForecastDayKey(days, forecast.timezone)
  const retainedDayKey =
    selection !== null &&
    forecast !== undefined &&
    selection.spotId === forecast.spotId &&
    days.some((day) => day.dateKey === selection.dateKey)
      ? selection.dateKey
      : null
  const selectedDayKey = retainedDayKey ?? defaultDayKey
  const selectedDay = days.find((day) => day.dateKey === selectedDayKey)

  return (
    <section className="mt-5 min-w-0 border-t border-white/10 pt-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-white">Surf forecast</h3>
        <span className="rounded-full border border-emerald-300/15 bg-emerald-300/8 px-2 py-1 text-[0.65rem] font-medium uppercase tracking-wide text-emerald-200">
          {forecastState === 'success' && days.length > 0
            ? `${days.length} ${days.length === 1 ? 'day' : 'days'} · hourly`
            : 'Hourly forecast'}
        </span>
      </div>

      {forecastState === 'loading' && <ForecastLoadingState />}

      {forecastState === 'error' && (
        <div
          className="mt-4 rounded-xl border border-rose-300/20 bg-rose-400/8 p-4"
          role="alert"
        >
          <p className="text-sm text-rose-100">
            {forecastError ?? 'Forecast data is temporarily unavailable.'}
          </p>
          <button
            className="mt-3 min-h-10 rounded-lg border border-rose-200/20 px-3 py-2 text-xs font-medium text-rose-100"
            onClick={onRetry}
            type="button"
          >
            Retry forecast
          </button>
        </div>
      )}

      {forecastState === 'success' && days.length === 0 && (
        <p
          className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-400"
          role="status"
        >
          No forecast hours are available for this spot.
        </p>
      )}

      {forecastState === 'success' &&
        forecast !== undefined &&
        current !== null &&
        selectedDayKey !== null &&
        selectedDay !== undefined && (
          <>
            <CurrentConditionsSummary
              hour={current}
              timezone={forecast.timezone}
            />
            <ForecastDayTabs
              days={days}
              onSelectDay={(dateKey) =>
                setSelection({ spotId: forecast.spotId, dateKey })
              }
              selectedDayKey={selectedDayKey}
              timezone={forecast.timezone}
            />
            <div
              aria-labelledby={`forecast-day-tab-${selectedDayKey}`}
              className="mt-4 min-w-0"
              id={`forecast-day-panel-${selectedDayKey}`}
              role="tabpanel"
            >
              <h4 className="sr-only">
                Conditions for{' '}
                {formatForecastDayLabel(selectedDayKey, forecast.timezone)}
              </h4>
              <div className="grid min-w-0 gap-3">
                <WaveForecastChart
                  hourly={selectedDay.hourly}
                  timezone={forecast.timezone}
                />
                <WindForecastChart
                  hourly={selectedDay.hourly}
                  timezone={forecast.timezone}
                />
              </div>
              <HourlyForecastList
                currentHourTime={current.time}
                dayLabel={formatForecastDayLabel(
                  selectedDayKey,
                  forecast.timezone,
                )}
                hourly={selectedDay.hourly}
                timezone={forecast.timezone}
              />
            </div>
          </>
        )}

      <ForecastAttribution
        forecast={forecastState === 'success' ? forecast : undefined}
      />
    </section>
  )
}
