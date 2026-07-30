import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SurfForecast } from '../features/forecast/types'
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

function forecast(hourCount = 25): SurfForecast {
  return {
    spotId: 1,
    spotName: 'Manu Bay',
    requestedLocation: { latitude: -37.825, longitude: 174.798 },
    marineGridLocation: { latitude: -37.8, longitude: 174.8 },
    weatherGridLocation: { latitude: -37.81, longitude: 174.79 },
    timezone: 'Pacific/Auckland',
    retrievedAt: '2098-12-31T22:30:00+13:00',
    hourly: Array.from({ length: hourCount }, (_, index) => ({
      time: new Date(Date.UTC(2099, 0, 1, index)).toISOString(),
      waveHeightMetres: 1.4,
      waveDirectionDegrees: 105,
      wavePeriodSeconds: 11,
      swellHeightMetres: 1.2,
      swellDirectionDegrees: 100,
      swellPeriodSeconds: 12,
      swellPeakPeriodSeconds: 13,
      secondarySwellHeightMetres: index === 0 ? 0.4 : null,
      secondarySwellDirectionDegrees: index === 0 ? 170 : null,
      secondarySwellPeriodSeconds: index === 0 ? 8 : null,
      windSpeedKnots: 7,
      windDirectionDegrees: 275,
      windGustKnots: 11,
      weatherCode: 2,
      seaSurfaceTemperatureCelsius: 15.4,
    })),
  }
}

function renderDetails(
  options: {
    data?: SurfForecast
    state?: 'loading' | 'error' | 'success'
    error?: string | null
    onRetry?: () => void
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
      spot={SPOT}
    />,
  )
}

afterEach(cleanup)

describe('SpotDetails live forecast', () => {
  it('shows known-spot region, subregion and a readable break type', () => {
    renderDetails()

    expect(screen.getAllByText('Waikato').length).toBeGreaterThan(0)
    expect(screen.getByText('Raglan')).toBeInTheDocument()
    expect(screen.getByText('Point')).toBeInTheDocument()
    expect(screen.queryByText('POINT')).not.toBeInTheDocument()
  })

  it('safely omits missing optional known-spot metadata', () => {
    render(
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

  it('renders distinct live wave, swell and wind values plus 24 hours', () => {
    renderDetails({ data: forecast() })

    expect(screen.getByText('Live forecast data')).toBeInTheDocument()
    expect(screen.getByText('Total wave')).toBeInTheDocument()
    expect(screen.getByText('Primary swell')).toBeInTheDocument()
    expect(screen.getByText('Secondary swell')).toBeInTheDocument()
    expect(screen.getAllByText('Wind').length).toBeGreaterThan(0)
    expect(screen.getAllByText('1.4 m').length).toBeGreaterThan(0)
    expect(screen.getAllByText('1.2 m').length).toBeGreaterThan(0)
    expect(screen.getByText('ESE 105°')).toBeInTheDocument()
    expect(screen.getByText('15.4 °C')).toBeInTheDocument()
    const list = screen.getByRole('list', {
      name: 'Next 24 forecast hours',
    })
    expect(within(list).getAllByRole('listitem')).toHaveLength(24)
    expect(screen.getByRole('link', { name: 'Open-Meteo' }))
      .toHaveAttribute('href', 'https://open-meteo.com/')
  })

  it('uses restrained placeholders and omits unavailable optional sections', () => {
    const missing = forecast(1)
    missing.hourly[0] = {
      ...missing.hourly[0],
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
    }

    renderDetails({ data: missing })

    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
    expect(screen.getAllByText('0.0 kn').length).toBeGreaterThan(0)
    expect(screen.queryByText('Secondary swell')).not.toBeInTheDocument()
    expect(screen.queryByText('Sea-surface temperature'))
      .not.toBeInTheDocument()
    expect(screen.queryByText('null')).not.toBeInTheDocument()
    expect(screen.queryByText('NaN')).not.toBeInTheDocument()
  })

  it('renders loading, empty and retryable error states', async () => {
    const onRetry = vi.fn()
    const user = userEvent.setup()
    const { rerender } = render(
      <SpotDetails
        forecastState="loading"
        isStarred={false}
        onClose={() => undefined}
        onRetryForecast={onRetry}
        onToggleStarred={() => undefined}
        spot={SPOT}
      />,
    )

    expect(screen.getByText('Loading live marine and wind forecast…'))
      .toBeInTheDocument()

    rerender(
      <SpotDetails
        forecastError="Providers unavailable"
        forecastState="error"
        isStarred={false}
        onClose={() => undefined}
        onRetryForecast={onRetry}
        onToggleStarred={() => undefined}
        spot={SPOT}
      />,
    )
    expect(screen.getByText('Providers unavailable')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry forecast' }))
    expect(onRetry).toHaveBeenCalledOnce()

    rerender(
      <SpotDetails
        forecast={forecast(0)}
        forecastState="success"
        isStarred={false}
        onClose={() => undefined}
        onRetryForecast={onRetry}
        onToggleStarred={() => undefined}
        spot={SPOT}
      />,
    )
    expect(screen.getByText('No live forecast hours are available for this spot.'))
      .toBeInTheDocument()
  })

  it('does not present prototype rating or AI copy as live data', () => {
    renderDetails({ data: forecast(1) })

    expect(screen.queryByText(/temporary rating/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/prototype forecast/i)).not.toBeInTheDocument()
    expect(screen.getByText('Surf rating coming next')).toBeInTheDocument()
    expect(screen.getByText('AI summary coming later')).toBeInTheDocument()
  })
})
