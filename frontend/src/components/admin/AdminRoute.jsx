import { Link, Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../../context/auth-context'
import BrandLoader from '../brand/BrandLoader'

/**
 * Guards /admin/*: guests → admin sign-in; signed-in non-admins → "no access".
 * The API independently rejects non-admin requests (401/403) — this is UX, not security.
 */
export default function AdminRoute({ children }) {
  const { status, isAdmin, user } = useAuth()
  const location = useLocation()

  if (status === 'checking') {
    return <BrandLoader fullScreen label="Checking access" />
  }
  if (status !== 'authenticated') {
    return <Navigate to={`/admin/login?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  if (!isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 text-center">
        <ShieldAlert size={40} strokeWidth={0.9} />
        <h1 className="mt-6 font-display text-4xl">No admin access</h1>
        <p className="mt-3 max-w-sm text-stone">
          You’re signed in as {user?.email}, which doesn’t have permission to manage the store.
        </p>
        <div className="mt-8 flex gap-4 text-[12px] tracking-[0.18em] uppercase">
          <Link to="/" className="underline underline-offset-4">Back to the store</Link>
          <Link to="/admin/login" className="underline underline-offset-4">Use another account</Link>
        </div>
      </div>
    )
  }
  return children
}
