import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ForecastHour, SurfForecast } from '../features/forecast/types'
import type { DisplaySpot } from '../features/spots/types'
import { SpotDetails } from './SpotDetails'

const SPOT: DisplaySpot = {
  id: 1,
  slug: 'manu-bay',
  name: 'Manu Bay',
  region: 'Waikato',
  subregion: 'Raglan',
  breakType: 'POINT',
  latitude: -37.825,
  longitude: 174.798,
  spotType: 'KNOWN',
  visibility: 'PUBLIC',
}

function forecastHour(
  time: string,
  index: number,
  overrides: Partial<ForecastHour> = {},
): ForecastHour {
  return {
    time,
    waveHeightMetres: 1.6 + index / 10,
    waveDirectionDegrees: 105,
    wavePeriodSeconds: 11,
    swellHeightMetres: 1.3 + index / 10,
    swellDirectionDegrees: 112.5,
    swellPeriodSeconds: 12,
    swellPeakPeriodSeconds: 13,
    secondarySwellHeightMetres: index === 0 ? 0.4 : null,
    secondarySwellDirectionDegrees: index === 0 ? 170 : null,
    secondarySwellPeriodSeconds: index === 0 ? 8 : null,
    windSpeedKnots: 7 + index,
    windDirectionDegrees: 315,
    windGustKnots: 11 + index,
    weatherCode: 2,
    seaSurfaceTemperatureCelsius: 15.4,
    ...overrides,
  }
}

function forecast(
  options: {
    spotId?: number
    spotName?: string
    dates?: readonly string[]
    hourly?: ForecastHour[]
  } = {},
): SurfForecast {
  const dates = options.dates ?? [
    '2026-08-03',
    '2026-08-04',
    '2026-08-05',
  ]
  const hourly = options.hourly ?? dates.flatMap((date, dayIndex) =>
    [6, 12, 18].map((hourValue, hourIndex) => {
      const index = dayIndex * 3 + hourIndex
      return forecastHour(
        `${date}T${String(hourValue).padStart(2, '0')}:00:00+12:00`,
        index,
      )
    }),
  )

  return {
    spotId: options.spotId ?? 1,
    spotName: options.spotName ?? 'Manu Bay',
    requestedLocation: { latitude: -37.825, longitude: 174.798 },
    marineGridLocation: { latitude: -37.8, longitude: 174.8 },
    weatherGridLocation: { latitude: -37.81, longitude: 174.79 },
    timezone: 'Pacific/Auckland',
    retrievedAt: '2026-08-03T05:30:00+12:00',
    hourly,
  }
}

function renderDetails(
  options: {
    data?: SurfForecast
    state?: 'loading' | 'error' | 'success'
    error?: string | null
    onRetry?: () => void
    spot?: DisplaySpot
  } = {},
) {
  return render(
    <SpotDetails
      forecast={options.data}
      forecastError={options.error}
      forecastState={options.state ?? 'success'}
      isStarred={false}
      onClose={() => undefined}
      onRetryForecast={options.onRetry ?? (() => undefined)}
      onToggleStarred={() => undefined}
      spot={options.spot ?? SPOT}
    />,
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-08-02T17:30:00Z'))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('SpotDetails forecast display', () => {
  it('shows known-spot metadata without unsafe optional values', () => {
    const { rerender } = renderDetails()

    expect(screen.getAllByText('Waikato').length).toBeGreaterThan(0)
    expect(screen.getByText('Raglan')).toBeInTheDocument()
    expect(screen.getByText('Point')).toBeInTheDocument()

    rerender(
      <SpotDetails
        forecastState="success"
        isStarred={false}
        onClose={() => undefined}
        onRetryForecast={() => undefined}
        onToggleStarred={() => undefined}
        spot={{ ...SPOT, subregion: null, breakType: null }}
      />,
    )

    expect(screen.queryByText('Subregion')).not.toBeInTheDocument()
    expect(screen.queryByText('Break type')).not.toBeInTheDocument()
    expect(screen.queryByText('undefined')).not.toBeInTheDocument()
  })

  it('renders a distinct current primary swell, wind, total wave and secondary swell summary', () => {
    renderDetails({ data: forecast() })

    const summary = screen.getByRole('heading', {
      name: 'Current conditions',
    }).closest('section')

    expect(summary).not.toBeNull()
    expect(within(summary!).getByRole('heading', { name: 'Primary swell' }))
      .toBeInTheDocument()
    expect(within(summary!).getByRole('heading', { name: 'Wind' }))
      .toBeInTheDocument()
    expect(within(summary!).getByRole('heading', { name: 'Total wave' }))
      .toBeInTheDocument()
    expect(within(summary!).getByRole('heading', { name: 'Secondary swell' }))
      .toBeInTheDocument()
    expect(within(summary!).getByText('1.3 m')).toBeInTheDocument()
    expect(within(summary!).getByText('1.6 m')).toBeInTheDocument()
    expect(within(summary!).getByText(/from ESE 113°/)).toBeInTheDocument()
    expect(within(summary!).getByText(/gusting 11.0 kn/)).toBeInTheDocument()
    expect(within(summary!).getByText('15.4 °C')).toBeInTheDocument()
  })

  it('generates day tabs dynamically, defaults to today and renders only the selected day', () => {
    const onRetry = vi.fn()
    renderDetails({ data: forecast(), onRetry })

    const tabs = screen.getByRole('tablist', { name: 'Forecast days' })
    const today = within(tabs).getByRole('tab', { name: /Today/ })
    const tuesday = within(tabs).getByRole('tab', { name: /Tue 4/ })

    expect(within(tabs).getAllByRole('tab')).toHaveLength(3)
    expect(today).toHaveAttribute('aria-selected', 'true')

    fireEvent.click(tuesday)

    expect(tuesday).toHaveAttribute('aria-selected', 'true')
    expect(onRetry).not.toHaveBeenCalled()
    const hourlyList = screen.getByRole('list', {
      name: 'Hourly conditions for Tue 4',
    })
    expect(within(hourlyList).getAllByRole('listitem')).toHaveLength(3)
    expect(within(hourlyList).getByText('6:00 am')).toBeInTheDocument()
    expect(within(hourlyList).queryByText('Nearest')).not.toBeInTheDocument()
  })

  it('supports keyboard day navigation and uses selected state beyond colour', () => {
    renderDetails({ data: forecast() })

    const today = screen.getByRole('tab', { name: /Today/ })
    const tuesday = screen.getByRole('tab', { name: /Tue 4/ })
    fireEvent.keyDown(today, { key: 'ArrowRight' })

    expect(tuesday).toHaveAttribute('aria-selected', 'true')
    expect(tuesday).toHaveAttribute('tabindex', '0')
  })

  it('orders hourly rows chronologically and highlights the nearest hour', () => {
    const hourly = [
      forecastHour('2026-08-03T18:00:00+12:00', 2),
      forecastHour('2026-08-03T06:00:00+12:00', 0),
      forecastHour('2026-08-03T12:00:00+12:00', 1),
    ]

    renderDetails({ data: forecast({ hourly }) })

    const rows = within(screen.getByRole('list', {
      name: 'Hourly conditions for Today',
    })).getAllByRole('listitem')

    expect(rows.map((row) => row.querySelector('p')?.textContent)).toEqual([
      '6:00 am',
      '12:00 pm',
      '6:00 pm',
    ])
    expect(rows[0]).toHaveAttribute('aria-current', 'time')
    expect(within(rows[0]!).getByText('Nearest')).toBeInTheDocument()
  })

  it('retains a selected day for the same spot and resets for another spot', () => {
    const firstForecast = forecast()
    const { rerender } = renderDetails({ data: firstForecast })
    fireEvent.click(screen.getByRole('tab', { name: /Wed 5/ }))

    rerender(
      <SpotDetails
        forecast={{ ...firstForecast, retrievedAt: '2026-08-03T06:00:00+12:00' }}
        forecastState="success"
        isStarred={false}
        onClose={() => undefined}
        onRetryForecast={() => undefined}
        onToggleStarred={() => undefined}
        spot={SPOT}
      />,
    )
    expect(screen.getByRole('tab', { name: /Wed 5/ }))
      .toHaveAttribute('aria-selected', 'true')

    const nextSpot = { ...SPOT, id: 2, name: 'Makorori Point' }
    rerender(
      <SpotDetails
        forecast={forecast({
          spotId: 2,
          spotName: 'Makorori Point',
          dates: ['2026-08-06', '2026-08-07'],
        })}
        forecastState="success"
        isStarred={false}
        onClose={() => undefined}
        onRetryForecast={() => undefined}
        onToggleStarred={() => undefined}
        spot={nextSpot}
      />,
    )

    expect(screen.getByRole('tab', { name: /Thu 6/ }))
      .toHaveAttribute('aria-selected', 'true')
    expect(screen.getAllByRole('tab')).toHaveLength(2)
  })

  it('renders responsive accessible wave and wind charts with styled series', () => {
    renderDetails({ data: forecast() })

    expect(screen.getByRole('img', {
      name: 'Wave and swell, vertical axis in metres, horizontal axis in local forecast time',
    })).toHaveClass('w-full', 'min-w-0')
    expect(screen.getByRole('img', {
      name: 'Wind and gusts, vertical axis in knots, horizontal axis in local forecast time',
    })).toBeInTheDocument()
    expect(screen.getByLabelText('Total wave series')).toBeInTheDocument()
    expect(screen.getByLabelText('Primary swell series')).toBeInTheDocument()
    expect(screen.getByLabelText('Wind gusts series')).toBeInTheDocument()
  })

  it('keeps missing values as placeholders, preserves zero and shows chart empty states', () => {
    const missingHour = forecastHour('2026-08-03T06:00:00+12:00', 0, {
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
      windSpeedKnots: 0,
      windDirectionDegrees: null,
      windGustKnots: null,
      seaSurfaceTemperatureCelsius: null,
    })

    renderDetails({ data: forecast({ hourly: [missingHour] }) })

    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
    expect(screen.getAllByText('0.0 kn').length).toBeGreaterThan(0)
    expect(screen.queryByRole('heading', { name: 'Secondary swell' }))
      .not.toBeInTheDocument()
    expect(screen.getByText('No wave or swell heights are available for this day.'))
      .toBeInTheDocument()
    expect(screen.queryByText('No wind or gust speeds are available for this day.'))
      .not.toBeInTheDocument()
    expect(screen.queryByText('null')).not.toBeInTheDocument()
    expect(screen.queryByText('NaN')).not.toBeInTheDocument()
  })

  it('does not show stale forecast content while loading a new selection', () => {
    renderDetails({ data: forecast(), state: 'loading' })

    expect(screen.getByText('Loading marine and wind forecast…'))
      .toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Current conditions' }))
      .not.toBeInTheDocument()
    expect(screen.queryByRole('tablist', { name: 'Forecast days' }))
      .not.toBeInTheDocument()
  })

  it('renders a retryable error and a distinct empty success state', () => {
    const onRetry = vi.fn()
    const { rerender } = renderDetails({
      data: forecast(),
      error: 'Forecast temporarily unavailable',
      onRetry,
      state: 'error',
    })

    expect(screen.getByText('Forecast temporarily unavailable')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Current conditions' }))
      .not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry forecast' }))
    expect(onRetry).toHaveBeenCalledOnce()

    rerender(
      <SpotDetails
        forecast={forecast({ hourly: [] })}
        forecastState="success"
        isStarred={false}
        onClose={() => undefined}
        onRetryForecast={onRetry}
        onToggleStarred={() => undefined}
        spot={SPOT}
      />,
    )
    expect(screen.getByText('No forecast hours are available for this spot.'))
      .toBeInTheDocument()
  })

  it('keeps Open-Meteo attribution and removes unfinished feature placeholders', () => {
    renderDetails({ data: forecast() })

    expect(screen.getByRole('link', { name: 'Open-Meteo' }))
      .toHaveAttribute('href', 'https://open-meteo.com/')
    expect(screen.queryByText(/Surf rating coming/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Tide data coming/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/AI summary coming/i)).not.toBeInTheDocument()
  })
})
