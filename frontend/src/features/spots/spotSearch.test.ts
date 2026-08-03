import { describe, expect, it } from 'vitest'
import type { SurfSpot } from './types'
import {
  createRegionOptions,
  filterKnownSpots,
  indexKnownSpots,
  normalizeSpotText,
} from './spotSearch'

function spot(
  id: number,
  name: string,
  region: string,
  subregion: string | null = null,
): SurfSpot {
  return {
    id,
    slug: name.toLocaleLowerCase().replace(/\s+/gu, '-'),
    name,
    region,
    subregion,
    breakType: 'BEACH',
    latitude: -38 - id * 0.001,
    longitude: 178 + id * 0.001,
    spotType: 'KNOWN',
    visibility: 'PUBLIC',
  }
}

const KNOWN_SPOTS = [
  spot(1, 'Wainui Beach', 'Tairāwhiti', 'Gisborne'),
  spot(2, 'Makorori Point', 'gisborne', 'Makorori'),
  spot(3, 'Whangamatā Bar', '  Coromandel  ', 'Whangamatā'),
  spot(4, 'West   End', 'Bay of Plenty'),
]

describe('known-spot search', () => {
  const index = indexKnownSpots(KNOWN_SPOTS)

  it('normalises case, diacritics, edges, and repeated whitespace', () => {
    expect(normalizeSpotText('  WHANGAMATĀ   Bar  ')).toBe('whangamata bar')
  })

  it.each([
    ['wainui', [1]],
    ['WAIN', [1]],
    ['gisborne', [1, 2]],
    ['makorori', [2]],
    ['  whangamata  ', [3]],
    ['west end', [4]],
  ])('matches %s across names, regions, and subregions', (search, ids) => {
    expect(filterKnownSpots(index, search, '').map(({ id }) => id)).toEqual(ids)
  })

  it('combines search and case-insensitive region filtering', () => {
    expect(
      filterKnownSpots(index, 'point', 'GISBORNE').map(({ id }) => id),
    ).toEqual([2])
    expect(filterKnownSpots(index, 'wainui', 'Coromandel')).toEqual([])
  })

  it('derives clean, case-insensitively unique, sorted region options', () => {
    const options = createRegionOptions(
      indexKnownSpots([
        ...KNOWN_SPOTS,
        spot(5, 'Blank one', '  '),
        spot(6, 'Blank two', ''),
        spot(7, 'Duplicate', 'TAIRĀWHITI'),
      ]),
    )

    expect(options).toEqual([
      { label: 'Bay of Plenty', value: 'bay of plenty' },
      { label: 'Coromandel', value: 'coromandel' },
      { label: 'gisborne', value: 'gisborne' },
      { label: 'Tairāwhiti', value: 'tairawhiti' },
    ])
  })

  it('filters 500 indexed public spots without mutating query data', () => {
    const spots = Array.from({ length: 500 }, (_, indexValue) =>
      spot(
        indexValue + 1,
        `Known Spot ${indexValue + 1}`,
        indexValue % 2 === 0 ? 'Northland' : 'Otago',
        indexValue === 419 ? 'Makorori' : null,
      ),
    )
    const snapshot = structuredClone(spots)
    const matches = filterKnownSpots(
      indexKnownSpots(spots),
      'makorori',
      'otago',
    )

    expect(matches).toHaveLength(1)
    expect(matches[0].id).toBe(420)
    expect(spots).toEqual(snapshot)
  })
})
