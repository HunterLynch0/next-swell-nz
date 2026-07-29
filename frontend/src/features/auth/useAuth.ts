import { useContext } from 'react'
import { AuthContext } from './authContextValue'
import type { AuthContextValue } from './authContextValue'

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (context === null) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
