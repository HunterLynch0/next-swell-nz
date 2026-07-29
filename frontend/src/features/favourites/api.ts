import { apiFetch } from '../../api/client'
import { isSurfSpot } from '../../api/spots'
import type { SurfSpot } from '../spots/types'

export async function getServerFavourites(token: string): Promise<SurfSpot[]> {
  const response = await apiFetch('/api/users/me/favourites', { token })
  const payload: unknown = await response.json()

  if (!Array.isArray(payload) || !payload.every(isSurfSpot)) {
    throw new Error('Favourite response did not match the expected shape')
  }

  return payload
}

export async function addServerFavourite(
  token: string,
  spotId: number,
): Promise<SurfSpot> {
  const response = await apiFetch(`/api/users/me/favourites/${spotId}`, {
    method: 'POST',
    token,
  })
  const payload: unknown = await response.json()

  if (!isSurfSpot(payload)) {
    throw new Error('Favourite response did not match the expected shape')
  }

  return payload
}

export async function removeServerFavourite(
  token: string,
  spotId: number,
): Promise<void> {
  await apiFetch(`/api/users/me/favourites/${spotId}`, {
    method: 'DELETE',
    token,
  })
}
