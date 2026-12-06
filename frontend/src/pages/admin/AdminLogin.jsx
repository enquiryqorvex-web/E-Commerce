import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../context/auth-context'
import { toApiError } from '../../api/client'
import { Monogram, Wordmark } from '../../components/ui/Logo'
import { safeAdminRedirect } from '../../utils/redirects'

const field =
  'w-full border bg-white/[0.04] px-4 py-3.5 text-[15px] text-ivory placeholder:text-ivory/35 transition-colors focus:outline-none'

/**
 * /admin/login — the Admin Portal. Separate from shopper sign-in: it calls
 * POST /api/auth/admin/login, which only succeeds for administrator accounts.
 */
export default function AdminLogin() {
  const { adminLogin, logout, status, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [values, setValues] = useState({ identifier: '', password: '', remember: false })
  const [visible, setVisible] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const redirect = safeAdminRedirect(params.get('redirect'))

  if (status === 'authenticated' && isAdmin) return <Navigate to={redirect} replace />

  const set = (k, v) => {
    setValues((s) => ({ ...s, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    const local = {}
    if (values.identifier.trim().length < 3) local.identifier = 'Enter your username'
    if (!values.password) local.password = 'Enter your password'
    setErrors(local)
    if (Object.keys(local).length) return

    setBusy(true)
    try {
      // A shopper session in this browser must not leak into the portal
      if (status === 'authenticated' && !isAdmin) logout()
      await adminLogin(values.identifier.trim(), values.password, values.remember)
      navigate(redirect, { replace: true })
    } catch (err) {
      setFormError(toApiError(err).message)
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden surface-espresso px-5 py-12 text-ivory">
      <div aria-hidden="true" className="grain absolute inset-0" />
      {/* Subtle monogram watermark */}
      <Monogram size={720} framed={false} className="pointer-events-none absolute -right-48 -bottom-40 text-gold/[0.06]" />

      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="relative w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <Monogram size={52} className="text-gold-light" />
          <Wordmark className="mt-5 text-2xl text-gold-foil" />
          <span className="mt-8 inline-flex items-center gap-2 border border-gold/50 bg-gold/10 px-3 py-1 text-[10px] tracking-[0.25em] text-gold-light uppercase">
            <ShieldCheck size={12} strokeWidth={1.5} /> Restricted access
          </span>
          <h1 className="mt-5 font-display text-4xl">Admin Portal</h1>
          <p className="mt-2 text-[14px] text-ivory/60">Secure administrator access</p>
        </div>

        <form onSubmit={submit} noValidate className="mt-10 space-y-5 border border-gold/20 border-t-2 border-t-gold bg-espresso-soft/60 p-6 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.8)] backdrop-blur-sm sm:p-8">
          <div>
            <label htmlFor="admin-identifier" className="mb-2 block text-[11px] font-medium tracking-[0.2em] text-ivory/70 uppercase">Username</label>
            <input
              id="admin-identifier"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
              value={values.identifier}
              onChange={(e) => set('identifier', e.target.value)}
              placeholder="Username or email"
              aria-invalid={!!errors.identifier}
              aria-describedby={errors.identifier ? 'admin-identifier-error' : undefined}
              className={`${field} ${errors.identifier ? 'border-sale' : 'border-ivory/15 focus:border-gold-light focus:ring-1 focus:ring-gold/30'}`}
              autoFocus
            />
            {errors.identifier && <p id="admin-identifier-error" className="mt-2 text-[12px] text-[#e7a3a3]">{errors.identifier}</p>}
          </div>
          <div>
            <label htmlFor="admin-password" className="mb-2 block text-[11px] font-medium tracking-[0.2em] text-ivory/70 uppercase">Password</label>
            <div className="relative">
              <input
                id="admin-password"
                type={visible ? 'text' : 'password'}
                autoComplete="current-password"
                value={values.password}
                onChange={(e) => set('password', e.target.value)}
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'admin-password-error' : undefined}
                className={`${field} pr-12 ${errors.password ? 'border-sale' : 'border-ivory/15 focus:border-gold-light focus:ring-1 focus:ring-gold/30'}`}
              />
              <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} className="absolute top-1/2 right-2 -translate-y-1/2 p-2 text-ivory/60 transition-colors hover:text-gold-light">
                {visible ? <EyeOff size={17} strokeWidth={1.5} /> : <Eye size={17} strokeWidth={1.5} />}
              </button>
            </div>
            {errors.password && <p id="admin-password-error" className="mt-2 text-[12px] text-[#e7a3a3]">{errors.password}</p>}
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ivory/80">
            <input type="checkbox" checked={values.remember} onChange={(e) => set('remember', e.target.checked)} className="h-4 w-4 accent-gold-deep" />
            Remember me on this device
          </label>

          {formError && (
            <p role="alert" className="border-l-2 border-[#e7a3a3] bg-sale/20 px-4 py-3 text-[13px] text-[#f3c9c9]">
              {formError}
            </p>
          )}

          <button type="submit" disabled={busy} aria-busy={busy} className="flex w-full items-center justify-center gap-2 bg-gold py-4 text-[11px] font-medium tracking-[0.25em] text-ink uppercase shadow-[0_12px_30px_-12px_rgb(176_141_87/0.7)] transition-colors hover:bg-gold-light disabled:opacity-50">
            <ShieldCheck size={15} strokeWidth={1.5} /> {busy ? 'Verifying…' : 'Secure Login'}
          </button>
        </form>

        <Link to="/" className="mt-8 flex items-center justify-center gap-2 text-[11px] tracking-[0.2em] text-ivory/60 uppercase transition-colors hover:text-gold-light">
          <ArrowLeft size={14} strokeWidth={1.5} /> Back to website
        </Link>
      </motion.div>
    </div>
  )
}
