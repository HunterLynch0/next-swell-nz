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
  isAuthPanelOpen: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  register: (details: RegistrationDetails) => Promise<void>
  logout: () => void
  openAuthPanel: () => void
  closeAuthPanel: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
