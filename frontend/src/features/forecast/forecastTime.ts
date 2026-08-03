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

export interface ForecastDay {
  dateKey: string
  hourly: ForecastHour[]
}

function normalizedDegrees(degrees: number): number {
  return ((degrees % 360) + 360) % 360
}

export function compassDirection(degrees: number | null): string {
  if (degrees === null || !Number.isFinite(degrees)) {
    return '—'
  }

  const normalized = normalizedDegrees(degrees)
  const index = Math.round(normalized / 22.5) % COMPASS_POINTS.length
  return COMPASS_POINTS[index]
}

export function formatDirection(degrees: number | null): string {
  const compass = compassDirection(degrees)

  if (compass === '—' || degrees === null) {
    return '—'
  }

  return `${compass} ${Math.round(normalizedDegrees(degrees))}°`
}

export function forecastDateKey(time: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})T/.exec(time)
  return match?.[1] ?? null
}

export function localDateKey(
  date: Date,
  timezone: string,
): string | null {
  try {
    const parts = new Intl.DateTimeFormat('en-NZ', {
      day: '2-digit',
      month: '2-digit',
      timeZone: timezone,
      year: 'numeric',
    }).formatToParts(date)
    const year = parts.find((part) => part.type === 'year')?.value
    const month = parts.find((part) => part.type === 'month')?.value
    const day = parts.find((part) => part.type === 'day')?.value

    return year === undefined || month === undefined || day === undefined
      ? null
      : `${year}-${month}-${day}`
  } catch {
    return null
  }
}

export function groupForecastHoursByLocalDate(
  hourly: readonly ForecastHour[],
): ForecastDay[] {
  const sorted = [...hourly].sort(
    (left, right) => Date.parse(left.time) - Date.parse(right.time),
  )
  const days = new Map<string, ForecastHour[]>()

  sorted.forEach((hour) => {
    // The API guarantees an offset-aware ISO timestamp. Taking its calendar
    // prefix preserves the provider's explicit local date instead of grouping
    // the same instant by UTC or by the browser's timezone.
    const dateKey = forecastDateKey(hour.time)

    if (dateKey === null) {
      return
    }

    const entries = days.get(dateKey)

    if (entries === undefined) {
      days.set(dateKey, [hour])
    } else {
      entries.push(hour)
    }
  })

  return [...days].map(([dateKey, entries]) => ({
    dateKey,
    hourly: entries,
  }))
}

export function defaultForecastDayKey(
  days: readonly ForecastDay[],
  timezone: string,
  now: Date = new Date(),
): string | null {
  if (days.length === 0) {
    return null
  }

  const today = localDateKey(now, timezone)
  return days.find((day) => day.dateKey === today)?.dateKey ?? days[0].dateKey
}

export function formatForecastDayLabel(
  dateKey: string,
  timezone: string,
  now: Date = new Date(),
): string {
  if (dateKey === localDateKey(now, timezone)) {
    return 'Today'
  }

  const date = new Date(`${dateKey}T12:00:00Z`)

  return new Intl.DateTimeFormat('en-NZ', {
    day: 'numeric',
    timeZone: 'UTC',
    weekday: 'short',
  }).format(date)
}

export function formatForecastTime(time: string, timezone: string): string {
  const date = new Date(time)

  try {
    return new Intl.DateTimeFormat('en-NZ', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone,
    }).format(date)
  } catch {
    return date.toLocaleTimeString('en-NZ', {
      hour: 'numeric',
      minute: '2-digit',
    })
  }
}

export function formatForecastDateTime(
  time: string,
  timezone: string,
): string {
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

export function currentForecastHour(
  hourly: readonly ForecastHour[],
  now: Date = new Date(),
): ForecastHour | null {
  if (hourly.length === 0) {
    return null
  }

  const sorted = [...hourly].sort(
    (left, right) => Date.parse(left.time) - Date.parse(right.time),
  )
  const upcoming = sorted.find(
    (hour) => Date.parse(hour.time) >= now.getTime(),
  )
  return upcoming ?? sorted[sorted.length - 1]
}

export function forecastHourStatus(
  hour: ForecastHour,
  now: Date = new Date(),
): 'Current forecast' | 'Nearest forecast hour' | 'Latest available forecast' {
  const differenceMinutes = (Date.parse(hour.time) - now.getTime()) / 60_000

  if (Math.abs(differenceMinutes) <= 30) {
    return 'Current forecast'
  }

  return differenceMinutes > 0
    ? 'Nearest forecast hour'
    : 'Latest available forecast'
}

export function next24ForecastHours(
  hourly: readonly ForecastHour[],
  now: Date = new Date(),
): ForecastHour[] {
  if (hourly.length === 0) {
    return []
  }

  const sorted = [...hourly].sort(
    (left, right) => Date.parse(left.time) - Date.parse(right.time),
  )
  const startIndex = sorted.findIndex(
    (hour) => Date.parse(hour.time) >= now.getTime(),
  )
  const effectiveStart = startIndex === -1 ? sorted.length - 1 : startIndex
  return sorted.slice(effectiveStart, effectiveStart + 24)
}
