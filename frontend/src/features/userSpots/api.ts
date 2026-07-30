import { apiFetch } from '../../api/client'
import { isSurfSpot } from '../../api/spots'
import type { UserSpot } from '../spots/types'

export interface UserSpotInput {
  name: string
  region: string
  latitude: number
  longitude: number
}

export type UserSpotUpdate = Partial<UserSpotInput>

export function isUserSpot(value: unknown): value is UserSpot {
  if (
    !isSurfSpot(value) ||
    value.spotType !== 'USER_CREATED' ||
    value.visibility !== 'PRIVATE'
  ) {
    return false
  }

  return (
    'createdAt' in value &&
    typeof value.createdAt === 'string' &&
    'updatedAt' in value &&
    typeof value.updatedAt === 'string'
  )
}

export async function getUserSpots(token: string): Promise<UserSpot[]> {
  const response = await apiFetch('/api/users/me/spots', { token })
  const payload: unknown = await response.json()

  if (!Array.isArray(payload) || !payload.every(isUserSpot)) {
    throw new Error('Private spot response did not match the expected shape')
  }

  return payload
}

export async function createUserSpot(
  token: string,
  input: UserSpotInput,
): Promise<UserSpot> {
  const response = await apiFetch('/api/users/me/spots', {
    method: 'POST',
    token,
    body: JSON.stringify(input),
  })
  const payload: unknown = await response.json()

  if (!isUserSpot(payload)) {
    throw new Error('Private spot response did not match the expected shape')
  }

  return payload
}

export async function updateUserSpot(
  token: string,
  spotId: number,
  input: UserSpotUpdate,
): Promise<UserSpot> {
  const response = await apiFetch(`/api/users/me/spots/${spotId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(input),
  })
  const payload: unknown = await response.json()

  if (!isUserSpot(payload)) {
    throw new Error('Private spot response did not match the expected shape')
  }

  return payload
}

export async function deleteUserSpot(
  token: string,
  spotId: number,
): Promise<void> {
  await apiFetch(`/api/users/me/spots/${spotId}`, {
    method: 'DELETE',
    token,
  })
}
