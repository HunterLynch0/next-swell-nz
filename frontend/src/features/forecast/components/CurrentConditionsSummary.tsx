import {
  forecastHourStatus,
  formatDirection,
  formatForecastDateTime,
} from '../forecastTime'
import { formatMeasurement, hasMeaningfulSecondarySwell } from '../forecastFormat'
import type { ForecastHour } from '../types'

interface ForecastMetricProps {
  detail: string
  label: string
  value: string
  priority?: 'primary' | 'standard'
}

function ForecastMetric({
  detail,
  label,
  value,
  priority = 'standard',
}: ForecastMetricProps) {
  return (
    <section
      className={`min-w-0 rounded-xl border p-3 ${
        priority === 'primary'
          ? 'border-cyan-200/20 bg-cyan-300/[0.07]'
          : 'border-white/10 bg-white/[0.03]'
      }`}
    >
      <h5
        className={`text-[0.66rem] font-semibold uppercase tracking-[0.13em] ${
          priority === 'primary' ? 'text-cyan-300' : 'text-slate-400'
        }`}
      >
        {label}
      </h5>
      <p className="mt-2 text-base font-semibold text-white">{value}</p>
      <p className="mt-1 text-[0.7rem] leading-4 text-slate-400">{detail}</p>
    </section>
  )
}

function fromDirection(degrees: number | null): string {
  const direction = formatDirection(degrees)
  return direction === '—' ? '—' : `from ${direction}`
}

export function CurrentConditionsSummary({
  hour,
  timezone,
}: {
  hour: ForecastHour
  timezone: string
}) {
  const showSecondary = hasMeaningfulSecondarySwell(hour)

  return (
    <section aria-labelledby="current-conditions-heading" className="mt-4">
      <div>
        <h4
          className="text-xs font-semibold uppercase tracking-[0.13em] text-slate-300"
          id="current-conditions-heading"
        >
          Current conditions
        </h4>
        <p className="mt-1 text-xs text-slate-400">
          {forecastHourStatus(hour)} ·{' '}
          {formatForecastDateTime(hour.time, timezone)}
        </p>
      </div>

      <div className="mt-3 grid min-w-0 grid-cols-2 gap-2.5">
        <ForecastMetric
          detail={`${formatMeasurement(hour.swellPeriodSeconds, 's')} · ${fromDirection(hour.swellDirectionDegrees)}`}
          label="Primary swell"
          priority="primary"
          value={formatMeasurement(hour.swellHeightMetres, 'm')}
        />
        <ForecastMetric
          detail={`${fromDirection(hour.windDirectionDegrees)}${
            hour.windGustKnots === null
              ? ''
              : ` · gusting ${formatMeasurement(hour.windGustKnots, 'kn')}`
          }`}
          label="Wind"
          priority="primary"
          value={formatMeasurement(hour.windSpeedKnots, 'kn')}
        />
        <ForecastMetric
          detail={`${formatMeasurement(hour.wavePeriodSeconds, 's')} · ${fromDirection(hour.waveDirectionDegrees)}`}
          label="Total wave"
          value={formatMeasurement(hour.waveHeightMetres, 'm')}
        />
        {showSecondary && (
          <ForecastMetric
            detail={`${formatMeasurement(hour.secondarySwellPeriodSeconds, 's')} · ${fromDirection(hour.secondarySwellDirectionDegrees)}`}
            label="Secondary swell"
            value={formatMeasurement(hour.secondarySwellHeightMetres, 'm')}
          />
        )}
        {hour.seaSurfaceTemperatureCelsius !== null && (
          <ForecastMetric
            detail="Sea-surface temperature"
            label="Sea temperature"
            value={formatMeasurement(
              hour.seaSurfaceTemperatureCelsius,
              '°C',
            )}
          />
        )}
      </div>
    </section>
  )
}
