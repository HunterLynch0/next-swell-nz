import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import {
  getAuthenticatedUser,
  login as requestLogin,
  register as requestRegistration,
} from './api'
import {
  clearAccessToken,
  readAccessToken,
  storeAccessToken,
} from './tokenStorage'
import type {
  AuthenticatedUser,
  LoginCredentials,
  RegistrationDetails,
} from './types'
import { AuthContext } from './authContextValue'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [token, setToken] = useState<string | null>(() => readAccessToken())
  const [user, setUser] = useState<AuthenticatedUser | null>(null)
  const [isRestoring, setIsRestoring] = useState(token !== null)

  useEffect(() => {
    if (token === null || user !== null) {
      setIsRestoring(false)
      return
    }

    let cancelled = false

    void getAuthenticatedUser(token)
      .then((authenticatedUser) => {
        if (!cancelled) {
          setUser(authenticatedUser)
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearAccessToken()
          setToken(null)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsRestoring(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [token, user])

  const applyAuthentication = useCallback(
    (accessToken: string, authenticatedUser: AuthenticatedUser) => {
      storeAccessToken(accessToken)
      setToken(accessToken)
      setUser(authenticatedUser)
      setIsRestoring(false)
    },
    [],
  )

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      const response = await requestLogin(credentials)
      applyAuthentication(response.accessToken, response.user)
    },
    [applyAuthentication],
  )

  const register = useCallback(
    async (details: RegistrationDetails) => {
      const response = await requestRegistration(details)
      applyAuthentication(response.accessToken, response.user)
    },
    [applyAuthentication],
  )

  const logout = useCallback(() => {
    clearAccessToken()
    setToken(null)
    setUser(null)
    setIsRestoring(false)
  }, [])

  const value = useMemo(
    () => ({ user, token, isRestoring, login, register, logout }),
    [isRestoring, login, logout, register, token, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
