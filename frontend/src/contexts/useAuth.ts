import { useContext } from 'react'
import { AuthContext } from './AuthContext'

export function useAuth(): import('./auth-context').AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth doit être utilisé dans AuthProvider.')
  }

  return context
}
