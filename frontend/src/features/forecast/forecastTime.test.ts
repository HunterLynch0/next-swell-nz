import { describe, expect, it } from 'vitest'
import {
  compassDirection,
  currentForecastHour,
  defaultForecastDayKey,
  forecastDateKey,
  forecastHourStatus,
  formatDirection,
  formatForecastDayLabel,
  groupForecastHoursByLocalDate,
  next24ForecastHours,
} from './forecastTime'
import type { ForecastHour } from './types'

function hour(time: string): ForecastHour {
  return {
    time,
    waveHeightMetres: null,
    waveDirectionDegrees: null,
    wavePeriodSeconds: null,
    swellHeightMetres: null,
    swellDirectionDegrees: null,
    swellPeriodSeconds: null,
    swellPeakPeriodSeconds: null,
    secondarySwellHeightMetres: null,
    secondarySwellDirectionDegrees: null,
    secondarySwellPeriodSeconds: null,
    windSpeedKnots: null,
    windDirectionDegrees: null,
    windGustKnots: null,
    weatherCode: null,
    seaSurfaceTemperatureCelsius: null,
  }
}

describe('forecast time and direction helpers', () => {
  it.each([
    [0, 'N'],
    [22.5, 'NNE'],
    [45, 'NE'],
    [67.5, 'ENE'],
    [90, 'E'],
    [112.5, 'ESE'],
    [135, 'SE'],
    [157.5, 'SSE'],
    [180, 'S'],
    [202.5, 'SSW'],
    [225, 'SW'],
    [247.5, 'WSW'],
    [270, 'W'],
    [292.5, 'WNW'],
    [315, 'NW'],
    [337.5, 'NNW'],
  ])('converts %s degrees to %s', (degrees, expected) => {
    expect(compassDirection(degrees)).toBe(expected)
  })

  it('normalizes negative and greater-than-360 directions', () => {
    expect(compassDirection(-90)).toBe('W')
    expect(compassDirection(450)).toBe('E')
    expect(formatDirection(360)).toBe('N 0°')
  })

  it('uses a placeholder for null and non-finite directions', () => {
    expect(compassDirection(null)).toBe('—')
    expect(compassDirection(Number.NaN)).toBe('—')
    expect(compassDirection(Number.POSITIVE_INFINITY)).toBe('—')
  })

  it('chooses the first real forecast instant at or after now, not the first array entry', () => {
    const hourly = [
      hour('2026-07-30T18:00:00+12:00'),
      hour('2026-07-30T16:00:00+12:00'),
      hour('2026-07-30T17:00:00+12:00'),
    ]

    expect(currentForecastHour(
      hourly,
      new Date('2026-07-30T04:30:00Z'),
    )?.time).toBe('2026-07-30T17:00:00+12:00')
  })

  it('uses the latest hour when the entire forecast is in the past', () => {
    const hourly = [
      hour('2026-07-30T17:00:00+12:00'),
      hour('2026-07-30T16:00:00+12:00'),
    ]

    expect(currentForecastHour(
      hourly,
      new Date('2026-07-31T00:00:00Z'),
    )?.time).toBe('2026-07-30T17:00:00+12:00')
  })

  it('describes current, upcoming and expired display hours accurately', () => {
    const now = new Date('2026-07-30T05:00:00Z')

    expect(forecastHourStatus(
      hour('2026-07-30T17:15:00+12:00'),
      now,
    )).toBe('Current forecast')
    expect(forecastHourStatus(
      hour('2026-07-30T18:00:00+12:00'),
      now,
    )).toBe('Nearest forecast hour')
    expect(forecastHourStatus(
      hour('2026-07-30T15:00:00+12:00'),
      now,
    )).toBe('Latest available forecast')
  })

  it('groups chronologically by the explicit local date in offset timestamps', () => {
    const days = groupForecastHoursByLocalDate([
      hour('2026-08-04T01:00:00+13:00'),
      hour('2026-08-03T23:00:00+12:00'),
      hour('2026-08-04T00:00:00+13:00'),
    ])

    expect(days.map((day) => day.dateKey)).toEqual([
      '2026-08-03',
      '2026-08-04',
    ])
    expect(days[1]?.hourly.map((entry) => entry.time)).toEqual([
      '2026-08-04T00:00:00+13:00',
      '2026-08-04T01:00:00+13:00',
    ])
    expect(forecastDateKey('2026-08-04T00:00:00+13:00'))
      .toBe('2026-08-04')
  })

  it('selects today when available and otherwise the first available day', () => {
    const days = groupForecastHoursByLocalDate([
      hour('2026-08-03T09:00:00+12:00'),
      hour('2026-08-04T09:00:00+12:00'),
    ])

    expect(defaultForecastDayKey(
      days,
      'Pacific/Auckland',
      new Date('2026-08-02T22:30:00Z'),
    )).toBe('2026-08-03')
    expect(defaultForecastDayKey(
      days,
      'Pacific/Auckland',
      new Date('2026-08-01T22:30:00Z'),
    )).toBe('2026-08-03')
    expect(formatForecastDayLabel(
      '2026-08-03',
      'Pacific/Auckland',
      new Date('2026-08-02T22:30:00Z'),
    )).toBe('Today')
  })

  it('handles fewer than seven forecast days and an empty response', () => {
    const days = groupForecastHoursByLocalDate([
      hour('2026-08-03T09:00:00+12:00'),
      hour('2026-08-04T09:00:00+12:00'),
    ])

    expect(days).toHaveLength(2)
    expect(defaultForecastDayKey([], 'Pacific/Auckland')).toBeNull()
  })

  it('returns the next 24 chronological entries from the current time', () => {
    const hourly = Array.from({ length: 30 }, (_, index) =>
      hour(new Date(Date.UTC(2099, 0, 1, index)).toISOString()),
    ).reverse()

    const result = next24ForecastHours(
      hourly,
      new Date('2099-01-01T02:30:00Z'),
    )

    expect(result).toHaveLength(24)
    expect(result[0]?.time).toBe('2099-01-01T03:00:00.000Z')
    expect(result[23]?.time).toBe('2099-01-02T02:00:00.000Z')
  })
})
