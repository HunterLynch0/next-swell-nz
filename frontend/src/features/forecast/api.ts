import { apiFetch } from '../../api/client'
import type {
  ForecastHour,
  ForecastLocation,
  SurfForecast,
} from './types'

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || isFiniteNumber(value)
}

function isNullableInteger(value: unknown): value is number | null {
  return value === null || (
    typeof value === 'number' &&
    Number.isSafeInteger(value)
  )
}

function isOffsetDateTime(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
    Number.isFinite(Date.parse(value))
  )
}

function isForecastLocation(value: unknown): value is ForecastLocation {
  return (
    typeof value === 'object' &&
    value !== null &&
    'latitude' in value &&
    isFiniteNumber(value.latitude) &&
    'longitude' in value &&
    isFiniteNumber(value.longitude)
  )
}

function isForecastHour(value: unknown): value is ForecastHour {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  return (
    'time' in value &&
    isOffsetDateTime(value.time) &&
    'waveHeightMetres' in value &&
    isNullableNumber(value.waveHeightMetres) &&
    'waveDirectionDegrees' in value &&
    isNullableInteger(value.waveDirectionDegrees) &&
    'wavePeriodSeconds' in value &&
    isNullableNumber(value.wavePeriodSeconds) &&
    'swellHeightMetres' in value &&
    isNullableNumber(value.swellHeightMetres) &&
    'swellDirectionDegrees' in value &&
    isNullableInteger(value.swellDirectionDegrees) &&
    'swellPeriodSeconds' in value &&
    isNullableNumber(value.swellPeriodSeconds) &&
    'swellPeakPeriodSeconds' in value &&
    isNullableNumber(value.swellPeakPeriodSeconds) &&
    'secondarySwellHeightMetres' in value &&
    isNullableNumber(value.secondarySwellHeightMetres) &&
    'secondarySwellDirectionDegrees' in value &&
    isNullableInteger(value.secondarySwellDirectionDegrees) &&
    'secondarySwellPeriodSeconds' in value &&
    isNullableNumber(value.secondarySwellPeriodSeconds) &&
    'windSpeedKnots' in value &&
    isNullableNumber(value.windSpeedKnots) &&
    'windDirectionDegrees' in value &&
    isNullableInteger(value.windDirectionDegrees) &&
    'windGustKnots' in value &&
    isNullableNumber(value.windGustKnots) &&
    'weatherCode' in value &&
    isNullableInteger(value.weatherCode) &&
    'seaSurfaceTemperatureCelsius' in value &&
    isNullableNumber(value.seaSurfaceTemperatureCelsius)
  )
}

function isSurfForecast(value: unknown): value is SurfForecast {
  return (
    typeof value === 'object' &&
    value !== null &&
    'spotId' in value &&
    typeof value.spotId === 'number' &&
    Number.isSafeInteger(value.spotId) &&
    'spotName' in value &&
    typeof value.spotName === 'string' &&
    'requestedLocation' in value &&
    isForecastLocation(value.requestedLocation) &&
    'marineGridLocation' in value &&
    isForecastLocation(value.marineGridLocation) &&
    'weatherGridLocation' in value &&
    isForecastLocation(value.weatherGridLocation) &&
    'timezone' in value &&
    typeof value.timezone === 'string' &&
    'retrievedAt' in value &&
    isOffsetDateTime(value.retrievedAt) &&
    'hourly' in value &&
    Array.isArray(value.hourly) &&
    value.hourly.every(isForecastHour)
  )
}

async function readForecast(response: Response): Promise<SurfForecast> {
  const body: unknown = await response.json()

  if (!isSurfForecast(body)) {
    throw new Error('Forecast response did not match the expected shape')
  }

  return body
}

export async function getPublicSpotForecast(
  spotId: number,
  signal?: AbortSignal,
): Promise<SurfForecast> {
  const response = await apiFetch(`/api/spots/${spotId}/forecast`, { signal })
  return readForecast(response)
}

export async function getPrivateSpotForecast(
  token: string,
  spotId: number,
  signal?: AbortSignal,
): Promise<SurfForecast> {
  const response = await apiFetch(
    `/api/users/me/spots/${spotId}/forecast`,
    { signal, token },
  )
  return readForecast(response)
}
