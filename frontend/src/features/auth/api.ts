import { apiFetch } from '../../api/client'
import type {
  AuthenticatedUser,
  AuthenticationResponse,
  LoginCredentials,
  RegistrationDetails,
} from './types'

function isAuthenticatedUser(value: unknown): value is AuthenticatedUser {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'number' &&
    'email' in value &&
    typeof value.email === 'string' &&
    'displayName' in value &&
    typeof value.displayName === 'string'
  )
}

function isAuthenticationResponse(
  value: unknown,
): value is AuthenticationResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'accessToken' in value &&
    typeof value.accessToken === 'string' &&
    'tokenType' in value &&
    value.tokenType === 'Bearer' &&
    'expiresIn' in value &&
    typeof value.expiresIn === 'number' &&
    'user' in value &&
    isAuthenticatedUser(value.user)
  )
}

async function authenticate(
  path: '/api/auth/login' | '/api/auth/register',
  body: LoginCredentials | RegistrationDetails,
): Promise<AuthenticationResponse> {
  const response = await apiFetch(path, {
    method: 'POST',
    body: JSON.stringify(body),
  })
  const payload: unknown = await response.json()

  if (!isAuthenticationResponse(payload)) {
    throw new Error('Authentication response did not match the expected shape')
  }

  return payload
}

export function login(
  credentials: LoginCredentials,
): Promise<AuthenticationResponse> {
  return authenticate('/api/auth/login', credentials)
}

export function register(
  details: RegistrationDetails,
): Promise<AuthenticationResponse> {
  return authenticate('/api/auth/register', details)
}

export async function getAuthenticatedUser(
  token: string,
): Promise<AuthenticatedUser> {
  const response = await apiFetch('/api/auth/me', { token })
  const payload: unknown = await response.json()

  if (!isAuthenticatedUser(payload)) {
    throw new Error('Authenticated user response did not match the expected shape')
  }

  return payload
}
