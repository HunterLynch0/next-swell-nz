import type { SurfSpot } from './types'

export interface IndexedKnownSpot {
  spot: SurfSpot
  normalizedSearchText: string
  normalizedRegion: string
}

export interface RegionOption {
  label: string
  value: string
}

export function cleanSpotText(value: string): string {
  return value.trim().replace(/\s+/gu, ' ')
}

export function normalizeSpotText(value: string): string {
  return cleanSpotText(value)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase()
}

export function indexKnownSpots(
  spots: readonly SurfSpot[],
): IndexedKnownSpot[] {
  return spots.map((spot) => {
    const normalizedRegion = normalizeSpotText(spot.region)
    const searchableValues = [
      spot.name,
      spot.region,
      spot.subregion ?? '',
      spot.slug,
    ]

    return {
      spot,
      normalizedRegion,
      normalizedSearchText: searchableValues
        .map(normalizeSpotText)
        .filter((value) => value !== '')
        .join(' '),
    }
  })
}

export function createRegionOptions(
  indexedSpots: readonly IndexedKnownSpot[],
): RegionOption[] {
  const regions = new Map<string, string>()

  for (const { spot, normalizedRegion } of indexedSpots) {
    if (normalizedRegion === '' || regions.has(normalizedRegion)) {
      continue
    }

    regions.set(normalizedRegion, cleanSpotText(spot.region))
  }

  return [...regions.entries()]
    .map(([value, label]) => ({ label, value }))
    .sort((left, right) => left.label.localeCompare(right.label))
}

export function filterKnownSpots(
  indexedSpots: readonly IndexedKnownSpot[],
  searchText: string,
  selectedRegion: string,
): SurfSpot[] {
  const normalizedSearch = normalizeSpotText(searchText)
  const normalizedRegion = normalizeSpotText(selectedRegion)

  return indexedSpots
    .filter(
      (entry) =>
        (normalizedSearch === '' ||
          entry.normalizedSearchText.includes(normalizedSearch)) &&
        (normalizedRegion === '' || entry.normalizedRegion === normalizedRegion),
    )
    .map(({ spot }) => spot)
}
