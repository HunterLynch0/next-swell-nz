import type { ForecastHour } from './types'

const COMPASS_POINTS = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
] as const

export function compassDirection(degrees: number | null): string {
  if (degrees === null || !Number.isFinite(degrees)) {
    return '—'
  }

  const normalized = ((degrees % 360) + 360) % 360
  const index = Math.round(normalized / 22.5) % COMPASS_POINTS.length
  return COMPASS_POINTS[index]
}

export function formatDirection(degrees: number | null): string {
  const compass = compassDirection(degrees)

  if (compass === '—' || degrees === null) {
    return '—'
  }

  const normalized = ((degrees % 360) + 360) % 360
  return `${compass} ${Math.round(normalized)}°`
}

export function currentForecastHour(
  hourly: readonly ForecastHour[],
  now: Date = new Date(),
): ForecastHour | null {
  if (hourly.length === 0) {
    return null
  }

  const upcoming = hourly.find(
    (hour) => Date.parse(hour.time) >= now.getTime(),
  )
  return upcoming ?? hourly[hourly.length - 1]
}

export function next24ForecastHours(
  hourly: readonly ForecastHour[],
  now: Date = new Date(),
): ForecastHour[] {
  if (hourly.length === 0) {
    return []
  }

  const startIndex = hourly.findIndex(
    (hour) => Date.parse(hour.time) >= now.getTime(),
  )
  const effectiveStart = startIndex === -1 ? hourly.length - 1 : startIndex
  return hourly.slice(effectiveStart, effectiveStart + 24)
}
