import { useQuery } from '@tanstack/react-query'
import type { AuthenticatedUser } from '../auth/types'
import { getUserSpots } from './api'

interface UseUserSpotsOptions {
  user: AuthenticatedUser | null
  token: string | null
}

export function useUserSpots({ user, token }: UseUserSpotsOptions) {
  return useQuery({
    queryKey: ['user-spots', user?.id],
    queryFn: () => getUserSpots(token ?? ''),
    enabled: user !== null && token !== null,
    retry: false,
  })
}
