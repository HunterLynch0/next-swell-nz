import type { FeatureCollection, Point } from 'geojson'
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import type { DisplaySpot } from '../spots/types'

export const SPOT_SOURCE_ID = 'surf-spots'
export const SPOT_HALO_LAYER_ID = 'surf-spots-halo'
export const SPOT_LAYER_ID = 'surf-spots-points'

export interface SpotFeatureProperties {
  id: number
  slug: string
  name: string
  region: string
  subregion: string | null
  breakType: DisplaySpot['breakType'] | null
  spotType: DisplaySpot['spotType']
  visibility: DisplaySpot['visibility']
  selected: boolean
  rating: number | null
}

export type SpotFeatureCollection = FeatureCollection<
  Point,
  SpotFeatureProperties
>

export function buildSpotFeatureCollection(
  spots: readonly DisplaySpot[],
  selectedSpotId: number | null,
): SpotFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: spots.map((spot) => ({
      type: 'Feature',
      id: spot.id,
      geometry: {
        type: 'Point',
        coordinates: [spot.longitude, spot.latitude],
      },
      properties: {
        id: spot.id,
        slug: spot.slug,
        name: spot.name,
        region: spot.region,
        subregion: spot.subregion ?? null,
        breakType: spot.breakType ?? null,
        spotType: spot.spotType,
        visibility: spot.visibility,
        selected: spot.id === selectedSpotId,
        rating: null,
      },
    })),
  }
}

export function updateSpotSource(
  map: MapLibreMap,
  data: SpotFeatureCollection,
): void {
  const source = map.getSource(SPOT_SOURCE_ID)

  if (source !== undefined) {
    void (source as GeoJSONSource).setData(data)
  }
}

export function ensureSpotLayers(
  map: MapLibreMap,
  data: SpotFeatureCollection,
): void {
  if (map.getSource(SPOT_SOURCE_ID) === undefined) {
    map.addSource(SPOT_SOURCE_ID, {
      type: 'geojson',
      data,
    })
  } else {
    updateSpotSource(map, data)
  }

  if (map.getLayer(SPOT_HALO_LAYER_ID) === undefined) {
    map.addLayer({
      id: SPOT_HALO_LAYER_ID,
      type: 'circle',
      source: SPOT_SOURCE_ID,
      layout: {
        'circle-sort-key': [
          'case',
          ['boolean', ['get', 'selected'], false],
          1,
          0,
        ],
      },
      paint: {
        'circle-radius': [
          'case',
          ['boolean', ['get', 'selected'], false],
          13,
          10,
        ],
        'circle-color': [
          'case',
          ['boolean', ['get', 'selected'], false],
          '#f59e0b',
          '#020617',
        ],
        'circle-opacity': 0.88,
        'circle-blur': 0.08,
      },
    })
  }

  if (map.getLayer(SPOT_LAYER_ID) === undefined) {
    map.addLayer({
      id: SPOT_LAYER_ID,
      type: 'circle',
      source: SPOT_SOURCE_ID,
      layout: {
        'circle-sort-key': [
          'case',
          ['boolean', ['get', 'selected'], false],
          1,
          0,
        ],
      },
      paint: {
        'circle-radius': [
          'case',
          ['boolean', ['get', 'selected'], false],
          9,
          7,
        ],
        'circle-color': [
          'match',
          ['get', 'spotType'],
          'USER_CREATED',
          '#8b5cf6',
          '#22d3ee',
        ],
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 2,
      },
    })
  }
}
