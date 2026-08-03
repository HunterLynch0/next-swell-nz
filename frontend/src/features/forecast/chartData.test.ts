import { describe, expect, it } from 'vitest'
import { waveChartSeries, windChartSeries } from './chartData'
import type { ForecastHour } from './types'

function hour(overrides: Partial<ForecastHour> = {}): ForecastHour {
  return {
    time: '2026-08-03T12:00:00+12:00',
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
    ...overrides,
  }
}

describe('forecast chart data', () => {
  it('builds distinct wave series and preserves missing values as gaps', () => {
    const series = waveChartSeries([
      hour({ waveHeightMetres: 1.6, swellHeightMetres: 1.3 }),
      hour({
        time: '2026-08-03T13:00:00+12:00',
        waveHeightMetres: null,
        swellHeightMetres: 1.2,
        secondarySwellHeightMetres: 0.4,
      }),
    ])

    expect(series.map((candidate) => candidate.id)).toEqual([
      'total-wave',
      'primary-swell',
      'secondary-swell',
    ])
    expect(series[0]?.points.map((point) => point.value)).toEqual([1.6, null])
  })

  it('keeps genuine zero wave values and hides absent secondary swell', () => {
    const series = waveChartSeries([
      hour({ waveHeightMetres: 0, secondarySwellHeightMetres: 0 }),
    ])

    expect(series).toHaveLength(1)
    expect(series[0]?.points[0]?.value).toBe(0)
    expect(series.some((candidate) => candidate.id === 'secondary-swell'))
      .toBe(false)
  })

  it('returns an empty wave state when every height is missing', () => {
    expect(waveChartSeries([hour()])).toEqual([])
  })

  it('builds sustained and gust wind series without inventing missing gusts', () => {
    const series = windChartSeries([
      hour({ windSpeedKnots: 7, windGustKnots: null }),
      hour({
        time: '2026-08-03T13:00:00+12:00',
        windSpeedKnots: 8,
        windGustKnots: 11,
      }),
    ])

    expect(series.map((candidate) => candidate.id)).toEqual([
      'sustained-wind',
      'wind-gusts',
    ])
    expect(series[1]?.points.map((point) => point.value)).toEqual([null, 11])
  })

  it('returns an empty wind state when every value is missing', () => {
    expect(windChartSeries([hour()])).toEqual([])
  })
})
