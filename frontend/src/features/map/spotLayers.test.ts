import { describe, expect, it } from 'vitest'
import type { DisplaySpot } from '../spots/types'
import { buildSpotFeatureCollection } from './spotLayers'

const knownSpot: DisplaySpot = {
  id: 1,
  slug: 'piha',
  name: 'Piha',
  region: 'Auckland',
  subregion: 'West Auckland',
  breakType: 'BEACH',
  latitude: -36.955,
  longitude: 174.469,
  spotType: 'KNOWN',
  visibility: 'PUBLIC',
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
        subregion: 'West Auckland',
        breakType: 'BEACH',
        spotType: 'KNOWN',
        visibility: 'PUBLIC',
        selected: false,
        rating: null,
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

  it('converts at least 100 known spots into one GeoJSON collection', () => {
    const knownSpots = Array.from({ length: 100 }, (_, index) => ({
      ...knownSpot,
      id: index + 1,
      slug: `known-spot-${index + 1}`,
      name: `Known Spot ${index + 1}`,
      latitude: -34 - index * 0.1,
      longitude: 166 + index * 0.1,
    }))

    const data = buildSpotFeatureCollection(knownSpots, 73)

    expect(data.features).toHaveLength(100)
    expect(data.features[72]).toMatchObject({
      id: 73,
      geometry: {
        coordinates: [173.2, -41.2],
      },
      properties: {
        spotType: 'KNOWN',
        visibility: 'PUBLIC',
        selected: true,
      },
    })
  })
})
