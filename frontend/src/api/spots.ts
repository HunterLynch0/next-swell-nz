import type {
  BreakType,
  SpotType,
  SpotVisibility,
  SurfSpot,
} from '../features/spots/types'
import { apiFetch } from './client'

function isSpotType(value: unknown): value is SpotType {
  return value === 'KNOWN' || value === 'USER_CREATED'
}

function isSpotVisibility(value: unknown): value is SpotVisibility {
  return value === 'PUBLIC' || value === 'PRIVATE'
}

function isBreakType(value: unknown): value is BreakType {
  return (
    value === 'BEACH' ||
    value === 'POINT' ||
    value === 'REEF' ||
    value === 'RIVER_MOUTH' ||
    value === 'OTHER'
  )
}

export function isSurfSpot(value: unknown): value is SurfSpot {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  return (
    'id' in value &&
    typeof value.id === 'number' &&
    Number.isSafeInteger(value.id) &&
    'slug' in value &&
    typeof value.slug === 'string' &&
    'name' in value &&
    typeof value.name === 'string' &&
    'region' in value &&
    typeof value.region === 'string' &&
    (!('subregion' in value) ||
      value.subregion === null ||
      typeof value.subregion === 'string') &&
    (!('breakType' in value) ||
      value.breakType === null ||
      isBreakType(value.breakType)) &&
    'latitude' in value &&
    typeof value.latitude === 'number' &&
    Number.isFinite(value.latitude) &&
    value.latitude >= -90 &&
    value.latitude <= 90 &&
    'longitude' in value &&
    typeof value.longitude === 'number' &&
    Number.isFinite(value.longitude) &&
    value.longitude >= -180 &&
    value.longitude <= 180 &&
    'spotType' in value &&
    isSpotType(value.spotType) &&
    'visibility' in value &&
    isSpotVisibility(value.visibility)
  )
}

export async function getSpots(): Promise<SurfSpot[]> {
  const response = await apiFetch('/api/spots')

  const body: unknown = await response.json()

  if (!Array.isArray(body) || !body.every(isSurfSpot)) {
    throw new Error('Spots response did not match the expected shape')
  }

  return body
}
