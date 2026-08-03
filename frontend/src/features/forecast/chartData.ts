import type { ForecastHour } from './types'

export interface ForecastChartPoint {
  time: string
  value: number | null
}

export interface ForecastChartSeries {
  id: string
  label: string
  points: ForecastChartPoint[]
}

function finiteOrNull(value: number | null): number | null {
  return value !== null && Number.isFinite(value) ? value : null
}

function series(
  id: string,
  label: string,
  hourly: readonly ForecastHour[],
  value: (hour: ForecastHour) => number | null,
): ForecastChartSeries {
  return {
    id,
    label,
    points: hourly.map((hour) => ({
      time: hour.time,
      value: finiteOrNull(value(hour)),
    })),
  }
}

function hasData(candidate: ForecastChartSeries): boolean {
  return candidate.points.some((point) => point.value !== null)
}

export function waveChartSeries(
  hourly: readonly ForecastHour[],
): ForecastChartSeries[] {
  const total = series(
    'total-wave',
    'Total wave',
    hourly,
    (hour) => hour.waveHeightMetres,
  )
  const primary = series(
    'primary-swell',
    'Primary swell',
    hourly,
    (hour) => hour.swellHeightMetres,
  )
  const secondary = series(
    'secondary-swell',
    'Secondary swell',
    hourly,
    (hour) => hour.secondarySwellHeightMetres,
  )

  return [total, primary, secondary].filter((candidate) =>
    candidate.id === 'secondary-swell'
      ? candidate.points.some(
          (point) => point.value !== null && point.value > 0,
        )
      : hasData(candidate),
  )
}

export function windChartSeries(
  hourly: readonly ForecastHour[],
): ForecastChartSeries[] {
  return [
    series(
      'sustained-wind',
      'Sustained wind',
      hourly,
      (hour) => hour.windSpeedKnots,
    ),
    series(
      'wind-gusts',
      'Wind gusts',
      hourly,
      (hour) => hour.windGustKnots,
    ),
  ].filter(hasData)
}
