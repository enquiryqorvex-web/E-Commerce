import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

/** { user, status: 'checking' | 'authenticated' | 'guest', isAuthenticated, isAdmin, login, register, logout } */
export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
