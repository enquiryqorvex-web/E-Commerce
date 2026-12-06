import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/auth-context'
import BrandLoader from '../brand/BrandLoader'

/**
 * Members-only gate for the whole storefront: every guest lands on the
 * sign-in page first and must sign in (or create an account) to enter.
 * After signing in, everyone enters the application at the homepage.
 * (The API protects its own data independently — this is the UX layer.)
 */
export default function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'checking') return <BrandLoader fullScreen label="Opening AVENZA" />
  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}
