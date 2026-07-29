export interface AuthenticatedUser {
  id: number
  email: string
  displayName: string
}

export interface AuthenticationResponse {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
  user: AuthenticatedUser
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegistrationDetails extends LoginCredentials {
  displayName: string
}
