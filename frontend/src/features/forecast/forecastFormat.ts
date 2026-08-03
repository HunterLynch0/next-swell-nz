import type { ForecastHour } from './types'

export function formatMeasurement(
  value: number | null,
  unit: string,
  digits = 1,
): string {
  return value === null || !Number.isFinite(value)
    ? '—'
    : `${value.toFixed(digits)} ${unit}`
}

export function hasMeaningfulSecondarySwell(hour: ForecastHour): boolean {
  return (
    (hour.secondarySwellHeightMetres !== null &&
      Number.isFinite(hour.secondarySwellHeightMetres) &&
      hour.secondarySwellHeightMetres > 0) ||
    (hour.secondarySwellPeriodSeconds !== null &&
      Number.isFinite(hour.secondarySwellPeriodSeconds) &&
      hour.secondarySwellPeriodSeconds > 0)
  )
}
