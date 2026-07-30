import type { StyleSpecification } from 'maplibre-gl'

export type BasemapMode = 'aerial' | 'topographic'

interface LinzEnvironment {
  VITE_LINZ_BASEMAPS_API_KEY?: string
}

const LINZ_BASEMAPS_URL = 'https://basemaps.linz.govt.nz/v1'
const LINZ_COPYRIGHT_URL = 'https://www.linz.govt.nz/linz-copyright'
const LINZ_ATTRIBUTION_URL =
  'https://www.linz.govt.nz/products-services/data/licensing-and-using-data/attributing-linz-basemaps-data'
const AERIAL_OCEAN_BACKGROUND = '#0b3345'

export const DEFAULT_BASEMAP_MODE: BasemapMode = 'aerial'
export const BASEMAP_MODE_STORAGE_KEY = 'breakline-nz:basemap-mode'
export const LINZ_AERIAL_MIN_ZOOM = 0
export const LINZ_AERIAL_MAX_ZOOM = 22

export const BASEMAP_MODE_LABELS: Record<BasemapMode, string> = {
  aerial: 'Aerial',
  topographic: 'Topographic',
}

const LINZ_AERIAL_ATTRIBUTION = [
  `<a href="${LINZ_COPYRIGHT_URL}" target="_blank" rel="noopener noreferrer">LINZ CC BY 4.0</a>`,
  `<a href="${LINZ_ATTRIBUTION_URL}" target="_blank" rel="noopener noreferrer">Imagery Basemap contributors</a>`,
].join(' · ')

export function readLinzApiKey(
  environment: LinzEnvironment = import.meta.env as LinzEnvironment,
): string {
  const apiKey = environment.VITE_LINZ_BASEMAPS_API_KEY?.trim()

  if (!apiKey) {
    throw new Error(
      'LINZ Basemaps is not configured. Set VITE_LINZ_BASEMAPS_API_KEY in frontend/.env.local and restart Vite.',
    )
  }

  return apiKey
}

export function buildLinzAerialStyle(apiKey: string): StyleSpecification {
  const encodedApiKey = encodeURIComponent(apiKey)

  return {
    version: 8,
    name: 'LINZ Aerial Imagery',
    sources: {
      'linz-aerial': {
        type: 'raster',
        tiles: [
          `${LINZ_BASEMAPS_URL}/tiles/aerial/WebMercatorQuad/{z}/{x}/{y}.webp?api=${encodedApiKey}`,
        ],
        tileSize: 256,
        minzoom: LINZ_AERIAL_MIN_ZOOM,
        maxzoom: LINZ_AERIAL_MAX_ZOOM,
        attribution: LINZ_AERIAL_ATTRIBUTION,
      },
    },
    layers: [
      {
        id: 'ocean-background',
        type: 'background',
        paint: {
          'background-color': AERIAL_OCEAN_BACKGROUND,
        },
      },
      {
        id: 'linz-aerial',
        type: 'raster',
        source: 'linz-aerial',
      },
    ],
  }
}

export function buildLinzTopographicStyleUrl(apiKey: string): string {
  return `${LINZ_BASEMAPS_URL}/styles/topographic-v2.json?api=${encodeURIComponent(apiKey)}`
}

export function getBasemapStyle(
  mode: BasemapMode,
): StyleSpecification | string {
  const apiKey = readLinzApiKey()

  return mode === 'aerial'
    ? buildLinzAerialStyle(apiKey)
    : buildLinzTopographicStyleUrl(apiKey)
}

function isBasemapMode(value: string | null): value is BasemapMode {
  return value === 'aerial' || value === 'topographic'
}

function getBrowserStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function readStoredBasemapMode(
  storage: Pick<Storage, 'getItem'> | null = getBrowserStorage(),
): BasemapMode {
  if (storage === null) {
    return DEFAULT_BASEMAP_MODE
  }

  try {
    const storedMode = storage.getItem(BASEMAP_MODE_STORAGE_KEY)
    return isBasemapMode(storedMode) ? storedMode : DEFAULT_BASEMAP_MODE
  } catch {
    return DEFAULT_BASEMAP_MODE
  }
}

export function storeBasemapMode(
  mode: BasemapMode,
  storage: Pick<Storage, 'setItem'> | null = getBrowserStorage(),
): void {
  try {
    storage?.setItem(BASEMAP_MODE_STORAGE_KEY, mode)
  } catch {
    // Map mode persistence is optional when browser storage is unavailable.
  }
}
