import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './auth-context'
import { authApi } from '../api/endpoints'
import { tokenStore } from '../api/client'

/**
 * JWT session for shoppers and administrators.
 * - Shoppers sign in at /login (POST /api/auth/login)
 * - Administrators sign in at /admin/login (POST /api/auth/admin/login)
 * The token is verified with GET /api/auth/me on start-up; the server
 * enforces roles on every request.
 */
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState(() => (tokenStore.get() ? 'checking' : 'guest'))

  // Restore the session on load
  useEffect(() => {
    if (!tokenStore.get()) return
    let cancelled = false
    authApi
      .me()
      .then(({ data }) => {
        if (cancelled) return
        setUser(data.user)
        setStatus('authenticated')
      })
      .catch((err) => {
        if (cancelled) return
        // Only discard the token if the server rejected it (not if it's offline)
        if (err.response?.status === 401) tokenStore.set(null)
        setUser(null)
        setStatus('guest')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const logout = useCallback(() => {
    tokenStore.set(null)
    setUser(null)
    setStatus('guest')
  }, [])

  // Any 401 from an authenticated request (expired / revoked token) signs the user out
  useEffect(() => {
    const onExpired = () => logout()
    window.addEventListener('avenza:session-expired', onExpired)
    return () => window.removeEventListener('avenza:session-expired', onExpired)
  }, [logout])

  const startSession = useCallback(({ user: u, token }, remember) => {
    tokenStore.set(token, { remember })
    setUser(u)
    setStatus('authenticated')
    return u
  }, [])

  /** Shopper sign-in with email or username. */
  const login = useCallback(
    async (identifier, password, remember = false) =>
      startSession((await authApi.login({ identifier, password, remember })).data, remember),
    [startSession],
  )

  /** Administrator sign-in (separate endpoint; shoppers are refused by the server). */
  const adminLogin = useCallback(
    async (identifier, password, remember = false) =>
      startSession((await authApi.adminLogin({ identifier, password, remember })).data, remember),
    [startSession],
  )

  const register = useCallback(
    async ({ name, email, username, password }) =>
      startSession((await authApi.register({ name, email, username, password })).data, false),
    [startSession],
  )

  /** PUT /api/auth/profile — resolves to the updated user. */
  const updateProfile = useCallback(async (changes) => {
    const { data } = await authApi.updateProfile(changes)
    setUser(data.user)
    return data.user
  }, [])

  /** Old tokens are revoked by the server, so store the fresh one it returns. */
  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const { data } = await authApi.changePassword({ currentPassword, newPassword })
    tokenStore.set(data.token, { remember: tokenStore.isRemembered() })
    setUser(data.user)
  }, [])

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated',
      isAdmin: user?.role === 'admin',
      login,
      adminLogin,
      register,
      logout,
      updateProfile,
      changePassword,
    }),
    [user, status, login, adminLogin, register, logout, updateProfile, changePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
