import { formatMeasurement, hasMeaningfulSecondarySwell } from '../forecastFormat'
import { formatDirection, formatForecastTime } from '../forecastTime'
import type { ForecastHour } from '../types'

function fromDirection(degrees: number | null): string {
  const direction = formatDirection(degrees)
  return direction === '—' ? '—' : `from ${direction}`
}

export function HourlyForecastList({
  currentHourTime,
  dayLabel,
  hourly,
  timezone,
}: {
  currentHourTime: string | null
  dayLabel: string
  hourly: readonly ForecastHour[]
  timezone: string
}) {
  return (
    <section aria-labelledby="hourly-conditions-heading" className="mt-4">
      <h4
        className="text-xs font-semibold uppercase tracking-[0.13em] text-slate-300"
        id="hourly-conditions-heading"
      >
        Hourly conditions
      </h4>
      <ul
        aria-label={`Hourly conditions for ${dayLabel}`}
        className="mt-2 space-y-2"
      >
        {hourly.map((hour) => {
          const isCurrent = hour.time === currentHourTime

          return (
            <li
              aria-current={isCurrent ? 'time' : undefined}
              className={`rounded-lg border px-3 py-2.5 text-xs ${
                isCurrent
                  ? 'border-cyan-200/35 bg-cyan-300/[0.07]'
                  : 'border-white/8 bg-white/[0.025]'
              }`}
              key={hour.time}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-slate-100">
                  {formatForecastTime(hour.time, timezone)}
                </p>
                {isCurrent && (
                  <span className="rounded-full border border-cyan-200/20 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-cyan-200">
                    Nearest
                  </span>
                )}
              </div>
              <div className="mt-2 grid grid-cols-1 gap-1.5 text-slate-400 sm:grid-cols-2">
                <p>
                  <span className="font-medium text-slate-300">Primary swell:</span>{' '}
                  {formatMeasurement(hour.swellHeightMetres, 'm')} ·{' '}
                  {formatMeasurement(hour.swellPeriodSeconds, 's')} ·{' '}
                  {fromDirection(hour.swellDirectionDegrees)}
                </p>
                <p>
                  <span className="font-medium text-slate-300">Wind:</span>{' '}
                  {formatMeasurement(hour.windSpeedKnots, 'kn')} ·{' '}
                  {fromDirection(hour.windDirectionDegrees)}
                  {hour.windGustKnots === null
                    ? ''
                    : ` · gust ${formatMeasurement(hour.windGustKnots, 'kn')}`}
                </p>
                <p>
                  <span className="font-medium text-slate-300">Total wave:</span>{' '}
                  {formatMeasurement(hour.waveHeightMetres, 'm')} ·{' '}
                  {formatMeasurement(hour.wavePeriodSeconds, 's')}
                </p>
                {hasMeaningfulSecondarySwell(hour) && (
                  <p>
                    <span className="font-medium text-slate-300">Secondary:</span>{' '}
                    {formatMeasurement(hour.secondarySwellHeightMetres, 'm')} ·{' '}
                    {formatMeasurement(hour.secondarySwellPeriodSeconds, 's')}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
