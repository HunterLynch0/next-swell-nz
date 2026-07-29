import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AuthenticatedUser } from '../auth/types'
import type { SurfSpot, SurfSpotWithConditions } from '../spots/types'
import { useStarredSpots } from '../spots/useStarredSpots'
import {
  addServerFavourite,
  getServerFavourites,
  removeServerFavourite,
} from './api'
import {
  readAnonymousFavouriteIds,
  removeMigratedAnonymousFavouriteIds,
} from './anonymousFavouriteStorage'

interface UseFavouritesOptions {
  spots: readonly SurfSpotWithConditions[]
  user: AuthenticatedUser | null
  token: string | null
}

interface FavouriteMutation {
  spotId: number
  shouldStar: boolean
}

export function useFavourites({ spots, user, token }: UseFavouritesOptions) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const migratedTokenRef = useRef<string | null>(null)
  const validSpotIds = useMemo(
    () => new Set(spots.map((spot) => spot.id)),
    [spots],
  )
  const anonymous = useStarredSpots(validSpotIds)
  const isAuthenticated = user !== null && token !== null
  const queryKey = useMemo(
    () => ['favourites', user?.id] as const,
    [user?.id],
  )
  const serverQuery = useQuery({
    queryKey,
    queryFn: () => getServerFavourites(token ?? ''),
    enabled: isAuthenticated,
    retry: false,
  })

  const mutation = useMutation({
    mutationFn: ({ spotId, shouldStar }: FavouriteMutation) =>
      shouldStar
        ? addServerFavourite(token ?? '', spotId)
        : removeServerFavourite(token ?? '', spotId).then(() => undefined),
    onMutate: async ({ spotId, shouldStar }) => {
      setError(null)
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<SurfSpot[]>(queryKey) ?? []
      const spot = spots.find((candidate) => candidate.id === spotId)
      const next = shouldStar
        ? spot === undefined || previous.some((item) => item.id === spotId)
          ? previous
          : [...previous, spot]
        : previous.filter((item) => item.id !== spotId)
      queryClient.setQueryData(queryKey, next)
      return { previous }
    },
    onError: (_mutationError, _variables, context) => {
      queryClient.setQueryData(queryKey, context?.previous ?? [])
      setError('Favourite changes could not be saved. Please try again.')
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  useEffect(() => {
    if (!isAuthenticated) {
      migratedTokenRef.current = null
      return
    }

    if (
      token === null ||
      spots.length === 0 ||
      migratedTokenRef.current === token
    ) {
      return
    }

    migratedTokenRef.current = token
    const anonymousIds = readAnonymousFavouriteIds(validSpotIds)

    if (anonymousIds.size === 0) {
      return
    }

    let cancelled = false

    void Promise.all(
      [...anonymousIds].map(async (spotId) => {
        try {
          await addServerFavourite(token, spotId)
          return spotId
        } catch {
          return null
        }
      }),
    ).then((results) => {
      if (cancelled) {
        return
      }

      const migratedIds = new Set(
        results.filter((spotId): spotId is number => spotId !== null),
      )
      removeMigratedAnonymousFavouriteIds(migratedIds)
      void queryClient.invalidateQueries({ queryKey })
    })

    return () => {
      cancelled = true
    }
  }, [
    isAuthenticated,
    queryClient,
    queryKey,
    spots.length,
    token,
    validSpotIds,
  ])

  const serverFavouriteIds = useMemo(
    () => new Set((serverQuery.data ?? []).map((spot) => spot.id)),
    [serverQuery.data],
  )
  const starredSpotIds = isAuthenticated
    ? serverFavouriteIds
    : anonymous.starredSpotIds

  const toggleStarredSpot = (spotId: number) => {
    if (!isAuthenticated) {
      anonymous.toggleStarredSpot(spotId)
      return
    }

    mutation.mutate({
      spotId,
      shouldStar: !starredSpotIds.has(spotId),
    })
  }

  return {
    starredSpotIds,
    toggleStarredSpot,
    error:
      error ??
      (serverQuery.isError
        ? 'Server favourites could not be loaded. Please try again.'
        : null),
  }
}
