import { describe, expect, it } from 'vitest'
import type { RasterSourceSpecification } from 'maplibre-gl'
import {
  BASEMAP_MODE_STORAGE_KEY,
  DEFAULT_BASEMAP_MODE,
  LINZ_AERIAL_MAX_ZOOM,
  LINZ_AERIAL_MIN_ZOOM,
  buildLinzAerialStyle,
  buildLinzTopographicStyleUrl,
  readLinzApiKey,
  readStoredBasemapMode,
  storeBasemapMode,
} from './basemaps'

describe('LINZ basemap configuration', () => {
  it('uses aerial as the default and safely restores valid stored modes', () => {
    expect(readStoredBasemapMode({ getItem: () => null })).toBe(
      DEFAULT_BASEMAP_MODE,
    )
    expect(readStoredBasemapMode({ getItem: () => 'topographic' })).toBe(
      'topographic',
    )
  })

  it('falls back to aerial for malformed or unknown stored values', () => {
    expect(readStoredBasemapMode({ getItem: () => 'satellite' })).toBe('aerial')
    expect(
      readStoredBasemapMode({
        getItem: () => {
          throw new Error('Storage unavailable')
        },
      }),
    ).toBe('aerial')
  })

  it('persists only the selected map mode through the supplied storage', () => {
    const values = new Map<string, string>()
    storeBasemapMode('topographic', {
      setItem: (key, value) => values.set(key, value),
    })

    expect(values.get(BASEMAP_MODE_STORAGE_KEY)).toBe('topographic')
  })

  it('builds the LINZ aerial raster source from the supplied key', () => {
    const style = buildLinzAerialStyle('configured-test-key')
    const source = style.sources['linz-aerial'] as RasterSourceSpecification

    expect(source).toMatchObject({
      type: 'raster',
      tileSize: 256,
      minzoom: LINZ_AERIAL_MIN_ZOOM,
      maxzoom: LINZ_AERIAL_MAX_ZOOM,
    })
    expect(source).not.toHaveProperty('bounds')
    expect(source).not.toHaveProperty('coordinates')
    expect(source.tiles).toEqual([
      'https://basemaps.linz.govt.nz/v1/tiles/aerial/WebMercatorQuad/{z}/{x}/{y}.webp?api=configured-test-key',
    ])
    expect(style.layers).toEqual([
      expect.objectContaining({
        id: 'ocean-background',
        type: 'background',
      }),
      expect.objectContaining({
        id: 'linz-aerial',
        type: 'raster',
        source: 'linz-aerial',
      }),
    ])
    expect(source.attribution).toContain('LINZ CC BY 4.0')
    expect(source.attribution).toContain('Imagery Basemap contributors')
    expect(source.attribution).toContain(
      'https://www.linz.govt.nz/linz-copyright',
    )
    expect(source.attribution).toContain(
      'https://www.linz.govt.nz/products-services/data/licensing-and-using-data/attributing-linz-basemaps-data',
    )
  })

  it('injects rather than hardcodes the API key for both LINZ modes', () => {
    const keyWithReservedCharacter = 'local/key'
    const aerialStyle = JSON.stringify(buildLinzAerialStyle(keyWithReservedCharacter))
    const topographicStyle = buildLinzTopographicStyleUrl(keyWithReservedCharacter)

    expect(aerialStyle).toContain('api=local%2Fkey')
    expect(topographicStyle).toBe(
      'https://basemaps.linz.govt.nz/v1/styles/topographic-v2.json?api=local%2Fkey',
    )
    expect(aerialStyle).not.toContain('replace-with-a-local')
  })

  it('provides a useful key-free error when LINZ configuration is missing', () => {
    expect(() => readLinzApiKey({})).toThrow(
      'Set VITE_LINZ_BASEMAPS_API_KEY in frontend/.env.local and restart Vite.',
    )
  })
})
