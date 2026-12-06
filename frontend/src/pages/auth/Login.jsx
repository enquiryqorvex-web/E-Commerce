import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, LockKeyhole, ShieldCheck, Truck, UserRound, Wallet } from 'lucide-react'
import AuthLayout, { AuthField, FormError, PasswordField, SubmitButton } from '../../components/auth/AuthLayout'
import { useAuth } from '../../context/auth-context'
import { useCatalog } from '../../context/catalog-context'
import { toApiError } from '../../api/client'
import { editorial } from '../../data/images'

/** /login — shopper sign-in with email or username. */
export default function Login() {
  const { login, adminLogin, status, isAdmin } = useAuth()
  const { source } = useCatalog()
  const offline = source === 'sample' // API failed (not merely still loading)
  const navigate = useNavigate()
  const [values, setValues] = useState({ identifier: '', password: '', remember: true })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  if (status === 'authenticated') return <Navigate to={isAdmin ? '/admin/dashboard' : '/'} replace />

  const set = (k, v) => {
    setValues((s) => ({ ...s, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    const local = {}
    if (values.identifier.trim().length < 3) local.identifier = 'Enter your email or username'
    if (!values.password) local.password = 'Enter your password'
    setErrors(local)
    if (Object.keys(local).length) return

    setBusy(true)
    try {
      await login(values.identifier.trim(), values.password, values.remember)
      navigate('/', { replace: true })
    } catch (err) {
      const apiError = toApiError(err)
      // 403 = correct credentials, but this is an administrator account. The
      // storefront sign-in doesn't issue admin sessions, so hand the same
      // credentials to the Admin Portal endpoint (which re-verifies the role).
      if (apiError.status === 403) {
        try {
          await adminLogin(values.identifier.trim(), values.password, values.remember)
          navigate('/admin/dashboard', { replace: true })
          return
        } catch (adminErr) {
          setFormError(toApiError(adminErr).message)
          setBusy(false)
          return
        }
      }
      setErrors(apiError.fields)
      setFormError(apiError.message === 'Validation failed' ? 'Please check the highlighted fields.' : apiError.message)
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      image={editorial.winterRacks}
      imagePosition="object-center"
      eyebrow="My account"
      title="Welcome back"
      subtitle="Sign in to see your orders, wishlist and saved bag."
      footer={
        <>
          New to AVENZA?{' '}
          <Link to="/register" className="font-medium text-gold-deep underline decoration-gold/50 underline-offset-4 transition-colors hover:text-ink hover:decoration-gold">
            Create an account
          </Link>
        </>
      }
    >
      {/* Sign in / Create account switch */}
      <div role="tablist" aria-label="Account" className="mb-8 grid grid-cols-2 border border-gold/40 p-1 text-[11px] font-medium tracking-[0.2em] uppercase">
        <span role="tab" aria-selected="true" className="bg-espresso py-2.5 text-center text-gold-light shadow-[0_8px_20px_-10px_rgb(30_24_20/0.8)]">
          Sign in
        </span>
        <Link to="/register" role="tab" aria-selected="false" className="py-2.5 text-center text-stone transition-colors hover:bg-gold/10 hover:text-gold-deep">
          Create account
        </Link>
      </div>

      {offline && (
        <p role="status" className="mb-6 border-l-2 border-gold bg-gold/10 px-4 py-3 text-[13px] text-stone">
          We can’t reach our servers right now, so signing in is unavailable. Please try again shortly.
        </p>
      )}
      <form onSubmit={submit} noValidate className="space-y-6">
        <AuthField id="login-identifier" icon={UserRound} label="Email or username" placeholder="you@example.com or username" autoComplete="username" value={values.identifier} onChange={(e) => set('identifier', e.target.value)} error={errors.identifier} autoFocus />
        <PasswordField id="login-password" icon={LockKeyhole} placeholder="Your password" autoComplete="current-password" value={values.password} onChange={(e) => set('password', e.target.value)} error={errors.password} />

        <div className="flex items-center justify-between text-[13px]">
          <label className="flex cursor-pointer items-center gap-2.5">
            <input type="checkbox" checked={values.remember} onChange={(e) => set('remember', e.target.checked)} className="h-4 w-4 accent-gold-deep" />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-stone underline-offset-4 transition-colors hover:text-gold-deep hover:underline">
            Forgot password?
          </Link>
        </div>

        <FormError>{formError}</FormError>
        <SubmitButton busy={busy} busyLabel="Signing in…">
          Sign in <ArrowRight size={14} strokeWidth={1.5} className="transition-transform duration-500 group-hover:translate-x-1" />
        </SubmitButton>
      </form>

      <ul className="mt-8 grid grid-cols-3 gap-2 text-center text-[10px] leading-snug tracking-[0.12em] text-stone uppercase">
        {[
          [ShieldCheck, 'Secure login'],
          [Truck, 'Free delivery ₹10k+'],
          [Wallet, 'COD & UPI'],
        ].map(([Icon, label]) => (
          <li key={label} className="flex flex-col items-center gap-2 border border-gold/20 bg-white/50 px-2 py-3">
            <Icon size={16} strokeWidth={1.4} className="text-gold-deep" />
            {label}
          </li>
        ))}
      </ul>
    </AuthLayout>
  )
}
