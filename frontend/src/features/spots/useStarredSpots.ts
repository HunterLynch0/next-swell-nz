import { useCallback, useEffect, useState } from 'react'

const STARRED_SPOTS_STORAGE_KEY = 'breakline-nz:starred-spots'

function readStarredSpotIds(validSpotIds: ReadonlySet<number>): Set<number> {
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
        (value): value is number =>
          typeof value === 'number' &&
          Number.isSafeInteger(value) &&
          validSpotIds.has(value),
      ),
    )
  } catch {
    return new Set()
  }
}

function persistStarredSpotIds(starredSpotIds: ReadonlySet<number>): void {
  try {
    localStorage.setItem(
      STARRED_SPOTS_STORAGE_KEY,
      JSON.stringify([...starredSpotIds]),
    )
  } catch {
    // Favourites remain available for this session if storage is unavailable.
  }
}

export function useStarredSpots(validSpotIds: ReadonlySet<number>) {
  const [starredSpotIds, setStarredSpotIds] = useState<ReadonlySet<number>>(() =>
    readStarredSpotIds(validSpotIds),
  )

  useEffect(() => {
    setStarredSpotIds(readStarredSpotIds(validSpotIds))
  }, [validSpotIds])

  const toggleStarredSpot = useCallback((spotId: number) => {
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
