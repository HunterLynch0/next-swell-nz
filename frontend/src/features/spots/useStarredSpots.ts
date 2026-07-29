import { useCallback, useState } from 'react'

const STARRED_SPOTS_STORAGE_KEY = 'breakline-nz:starred-spots'

function readStarredSpotIds(validSpotIds: ReadonlySet<string>): Set<string> {
  try {
    const storedValue = localStorage.getItem(STARRED_SPOTS_STORAGE_KEY)

    if (storedValue === null) {
      return new Set()
    }

    const parsedValue: unknown = JSON.parse(storedValue)

    if (!Array.isArray(parsedValue)) {
      return new Set()
    }

    return new Set(
      parsedValue.filter(
        (value): value is string =>
          typeof value === 'string' && validSpotIds.has(value),
      ),
    )
  } catch {
    return new Set()
  }
}

function persistStarredSpotIds(starredSpotIds: ReadonlySet<string>): void {
  try {
    localStorage.setItem(
      STARRED_SPOTS_STORAGE_KEY,
      JSON.stringify([...starredSpotIds]),
    )
  } catch {
    // Favourites remain available for this session if storage is unavailable.
  }
}

export function useStarredSpots(validSpotIds: ReadonlySet<string>) {
  const [starredSpotIds, setStarredSpotIds] = useState<ReadonlySet<string>>(() =>
    readStarredSpotIds(validSpotIds),
  )

  const toggleStarredSpot = useCallback((spotId: string) => {
    setStarredSpotIds((currentIds) => {
      const nextIds = new Set(currentIds)

      if (nextIds.has(spotId)) {
        nextIds.delete(spotId)
      } else {
        nextIds.add(spotId)
      }

      persistStarredSpotIds(nextIds)
      return nextIds
    })
  }, [])

  return {
    starredSpotIds,
    toggleStarredSpot,
  }
}
