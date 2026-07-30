import { describe, expect, it } from 'vitest'
import type { DisplaySpot } from '../spots/types'
import { buildSpotFeatureCollection } from './spotLayers'

const knownSpot: DisplaySpot = {
  id: 1,
  slug: 'piha',
  name: 'Piha',
  region: 'Auckland',
  latitude: -36.955,
  longitude: 174.469,
  spotType: 'KNOWN',
  visibility: 'PUBLIC',
  rating: 8,
  swellHeight: '1.5 m',
  swellDirection: 'SW',
  swellPeriod: '12 s',
  wind: 'Light',
  tide: 'Mid',
  forecastSummary: 'Test',
  hasPrototypeConditions: true,
}

const privateSpot: DisplaySpot = {
  id: 31,
  slug: 'secret-reef-a1b2c3d4',
  name: 'Secret Reef',
  region: 'West Coast',
  latitude: -41.2,
  longitude: 172.5,
  spotType: 'USER_CREATED',
  visibility: 'PRIVATE',
  createdAt: '2026-07-30T00:00:00Z',
  updatedAt: '2026-07-30T00:00:00Z',
}

describe('spot GeoJSON', () => {
  it('builds known and private features using longitude then latitude', () => {
    const data = buildSpotFeatureCollection(
      [knownSpot, privateSpot],
      privateSpot.id,
    )

    expect(data.features).toHaveLength(2)
    expect(data.features[0]).toMatchObject({
      id: knownSpot.id,
      geometry: {
        type: 'Point',
        coordinates: [knownSpot.longitude, knownSpot.latitude],
      },
      properties: {
        id: knownSpot.id,
        slug: knownSpot.slug,
        spotType: 'KNOWN',
        visibility: 'PUBLIC',
        selected: false,
        rating: 8,
      },
    })
    expect(data.features[1]).toMatchObject({
      id: privateSpot.id,
      geometry: {
        type: 'Point',
        coordinates: [privateSpot.longitude, privateSpot.latitude],
      },
      properties: {
        id: privateSpot.id,
        slug: privateSpot.slug,
        spotType: 'USER_CREATED',
        visibility: 'PRIVATE',
        selected: true,
        rating: null,
      },
    })
  })
})
