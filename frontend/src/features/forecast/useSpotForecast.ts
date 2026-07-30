import { useQuery } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { DisplaySpot } from '../spots/types'
import {
  getPrivateSpotForecast,
  getPublicSpotForecast,
} from './api'
import type { ForecastCategory } from './types'

export function forecastCategory(
  spot: DisplaySpot,
): ForecastCategory {
  return spot.spotType === 'USER_CREATED' ? 'private' : 'public'
}

export function forecastQueryKey(
  category: ForecastCategory,
  spotId: number,
) {
  return ['forecast', category, spotId] as const
}

export function clearPrivateForecastQueries(queryClient: QueryClient): void {
  queryClient.removeQueries({
    queryKey: ['forecast', 'private'],
  })
}

export function useSpotForecast(
  spot: DisplaySpot | null,
  token: string | null,
) {
  const category = spot === null ? null : forecastCategory(spot)

  return useQuery({
    queryKey:
      spot === null || category === null
        ? ['forecast', 'none']
        : forecastQueryKey(category, spot.id),
    enabled:
      spot !== null &&
      (category === 'public' || token !== null),
    queryFn: ({ signal }) => {
      if (spot === null || category === null) {
        throw new Error('A selected spot is required')
      }

      return category === 'private'
        ? getPrivateSpotForecast(token ?? '', spot.id, signal)
        : getPublicSpotForecast(spot.id, signal)
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}
