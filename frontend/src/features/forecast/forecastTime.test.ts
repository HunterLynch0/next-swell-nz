import { describe, expect, it } from 'vitest'
import {
  compassDirection,
  currentForecastHour,
  formatDirection,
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

  it('chooses the first real forecast instant at or after now', () => {
    const hourly = [
      hour('2026-07-30T16:00:00+12:00'),
      hour('2026-07-30T17:00:00+12:00'),
      hour('2026-07-30T18:00:00+12:00'),
    ]

    expect(currentForecastHour(
      hourly,
      new Date('2026-07-30T04:30:00Z'),
    )?.time).toBe('2026-07-30T17:00:00+12:00')
  })

  it('uses the latest hour when the entire forecast is in the past', () => {
    const hourly = [
      hour('2026-07-30T16:00:00+12:00'),
      hour('2026-07-30T17:00:00+12:00'),
    ]

    expect(currentForecastHour(
      hourly,
      new Date('2026-07-31T00:00:00Z'),
    )?.time).toBe('2026-07-30T17:00:00+12:00')
  })

  it('returns the next 24 available entries from the current time', () => {
    const hourly = Array.from({ length: 30 }, (_, index) =>
      hour(new Date(Date.UTC(2099, 0, 1, index)).toISOString()),
    )

    const result = next24ForecastHours(
      hourly,
      new Date('2099-01-01T02:30:00Z'),
    )

    expect(result).toHaveLength(24)
    expect(result[0].time).toBe('2099-01-01T03:00:00.000Z')
    expect(result[23].time).toBe('2099-01-02T02:00:00.000Z')
  })
})
