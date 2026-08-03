import type { FeatureCollection, Point } from 'geojson'
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import type { DisplaySpot } from '../spots/types'

export const SPOT_SOURCE_ID = 'surf-spots'
export const SPOT_HALO_LAYER_ID = 'surf-spots-halo'
export const SPOT_LAYER_ID = 'surf-spots-points'
export const PRIVATE_SPOT_SOURCE_ID = 'private-surf-spots'
export const PRIVATE_SPOT_HALO_LAYER_ID = 'private-surf-spots-halo'
export const PRIVATE_SPOT_LAYER_ID = 'private-surf-spots-points'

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

function updateSource(
  map: MapLibreMap,
  sourceId: string,
  data: SpotFeatureCollection,
): void {
  const source = map.getSource(sourceId)

  if (source !== undefined) {
    void (source as GeoJSONSource).setData(data)
  }
}

export function updateSpotSource(
  map: MapLibreMap,
  data: SpotFeatureCollection,
): void {
  updateSource(map, SPOT_SOURCE_ID, data)
}

export function updatePrivateSpotSource(
  map: MapLibreMap,
  data: SpotFeatureCollection,
): void {
  updateSource(map, PRIVATE_SPOT_SOURCE_ID, data)
}

function ensureSpotCollection(
  map: MapLibreMap,
  data: SpotFeatureCollection,
  sourceId: string,
  haloLayerId: string,
  pointLayerId: string,
  pointColor: string,
): void {
  if (map.getSource(sourceId) === undefined) {
    map.addSource(sourceId, {
      type: 'geojson',
      data,
    })
  } else {
    updateSource(map, sourceId, data)
  }

  if (map.getLayer(haloLayerId) === undefined) {
    map.addLayer({
      id: haloLayerId,
      type: 'circle',
      source: sourceId,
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

  if (map.getLayer(pointLayerId) === undefined) {
    map.addLayer({
      id: pointLayerId,
      type: 'circle',
      source: sourceId,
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
        'circle-color': pointColor,
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 2,
      },
    })
  }
}

export function ensureSpotLayers(
  map: MapLibreMap,
  knownData: SpotFeatureCollection,
  privateData: SpotFeatureCollection,
): void {
  ensureSpotCollection(
    map,
    knownData,
    SPOT_SOURCE_ID,
    SPOT_HALO_LAYER_ID,
    SPOT_LAYER_ID,
    '#22d3ee',
  )
  ensureSpotCollection(
    map,
    privateData,
    PRIVATE_SPOT_SOURCE_ID,
    PRIVATE_SPOT_HALO_LAYER_ID,
    PRIVATE_SPOT_LAYER_ID,
    '#8b5cf6',
  )
}
