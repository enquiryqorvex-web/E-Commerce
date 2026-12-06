import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AtSign, Check, LockKeyhole, Mail, UserRound } from 'lucide-react'
import AuthLayout, { AuthField, FormError, PasswordField, SubmitButton } from '../../components/auth/AuthLayout'
import { useAuth } from '../../context/auth-context'
import { toApiError } from '../../api/client'
import { editorial } from '../../data/images'

const USERNAME = /^[a-z0-9._]{3,30}$/

const rules = [
  { test: (p) => p.length >= 8, label: 'At least 8 characters' },
  { test: (p) => /[A-Za-z]/.test(p), label: 'A letter' },
  { test: (p) => /\d/.test(p), label: 'A number' },
]

/** /register — create a shopper account. */
export default function Register() {
  const { register, status } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ name: '', email: '', username: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  if (status === 'authenticated') return <Navigate to="/" replace />

  const set = (k, v) => {
    setValues((s) => ({ ...s, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    const v = { ...values, username: values.username.trim().toLowerCase() }
    const local = {}
    if (v.name.trim().length < 2) local.name = 'Please enter your full name'
    if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) local.email = 'Please enter a valid email'
    if (!USERNAME.test(v.username)) local.username = '3–30 characters: letters, numbers, dots or underscores'
    if (!rules.every((r) => r.test(v.password))) local.password = 'Use at least 8 characters with a letter and a number'
    if (v.confirm !== v.password) local.confirm = 'Passwords don’t match'
    setErrors(local)
    if (Object.keys(local).length) return

    setBusy(true)
    try {
      await register({ name: v.name.trim(), email: v.email.trim(), username: v.username, password: v.password })
      navigate('/', { replace: true })
    } catch (err) {
      const apiError = toApiError(err)
      const fields = { ...apiError.fields }
      if (apiError.status === 409 && !Object.keys(fields).length) fields.email = apiError.message
      setErrors(fields)
      setFormError(Object.keys(fields).length ? 'Please check the highlighted fields.' : apiError.message)
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      image={editorial.neutralKnits}
      imagePosition="object-[50%_40%]"
      eyebrow="Join AVENZA"
      backTo="/login"
      backLabel="Back to sign in"
      title="Create your account"
      subtitle="Save your bag and wishlist, check out faster and track every order."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-gold-deep underline decoration-gold/50 underline-offset-4 transition-colors hover:text-ink hover:decoration-gold">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-6">
        <AuthField id="reg-name" icon={UserRound} label="Full name" autoComplete="name" value={values.name} onChange={(e) => set('name', e.target.value)} error={errors.name} autoFocus />
        <AuthField id="reg-email" icon={Mail} label="Email" type="email" autoComplete="email" value={values.email} onChange={(e) => set('email', e.target.value)} error={errors.email} />
        <AuthField
          id="reg-username"
          icon={AtSign}
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck="false"
          value={values.username}
          onChange={(e) => set('username', e.target.value.toLowerCase())}
          error={errors.username}
          hint="You can sign in with your username or email"
        />
        <div>
          <PasswordField id="reg-password" icon={LockKeyhole} autoComplete="new-password" value={values.password} onChange={(e) => set('password', e.target.value)} error={errors.password} />
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px]" aria-label="Password requirements">
            {rules.map((r) => {
              const ok = r.test(values.password)
              return (
                <li key={r.label} className={`flex items-center gap-1.5 transition-colors ${ok ? 'text-success' : 'text-taupe'}`}>
                  <span className={`flex h-4 w-4 items-center justify-center rounded-full border transition-colors ${ok ? 'border-success bg-success text-ivory' : 'border-gold/50 text-gold-deep'}`}>
                    <Check size={10} strokeWidth={2.5} className={ok ? '' : 'opacity-30'} />
                  </span>
                  {r.label}
                </li>
              )
            })}
          </ul>
        </div>
        <PasswordField id="reg-confirm" icon={LockKeyhole} label="Confirm password" autoComplete="new-password" value={values.confirm} onChange={(e) => set('confirm', e.target.value)} error={errors.confirm} />

        <FormError>{formError}</FormError>
        <SubmitButton busy={busy} busyLabel="Creating your account…">
          Create account
        </SubmitButton>
        <p className="text-center text-[12px] text-taupe">
          By creating an account you agree to our <Link to="/pages/terms" className="underline decoration-gold/50 underline-offset-2 hover:text-gold-deep">Terms</Link> and{' '}
          <Link to="/pages/privacy" className="underline decoration-gold/50 underline-offset-2 hover:text-gold-deep">Privacy Policy</Link>.
        </p>
      </form>
    </AuthLayout>
  )
}
