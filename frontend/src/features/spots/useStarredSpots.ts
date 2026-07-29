import { useCallback, useEffect, useState } from 'react'
import {
  persistAnonymousFavouriteIds,
  readAnonymousFavouriteIds,
} from '../favourites/anonymousFavouriteStorage'

export function useStarredSpots(validSpotIds: ReadonlySet<number>) {
  const [starredSpotIds, setStarredSpotIds] = useState<ReadonlySet<number>>(() =>
    readAnonymousFavouriteIds(validSpotIds),
  )

  useEffect(() => {
    setStarredSpotIds(readAnonymousFavouriteIds(validSpotIds))
  }, [validSpotIds])

  const toggleStarredSpot = useCallback((spotId: number) => {
    setStarredSpotIds((currentIds) => {
      const nextIds = new Set(currentIds)

      if (nextIds.has(spotId)) {
        nextIds.delete(spotId)
      } else {
        nextIds.add(spotId)
      }

      persistAnonymousFavouriteIds(nextIds)
      return nextIds
    })
  }, [])

  return {
    starredSpotIds,
    toggleStarredSpot,
  }
}
