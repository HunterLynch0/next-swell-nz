import { createContext } from 'react'
import type {
  AuthenticatedUser,
  LoginCredentials,
  RegistrationDetails,
} from './types'

export interface AuthContextValue {
  user: AuthenticatedUser | null
  token: string | null
  isRestoring: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  register: (details: RegistrationDetails) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
