import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import AuthLayout, { AuthField, FormError, PasswordField, SubmitButton } from '../../components/auth/AuthLayout'
import { authApi } from '../../api/endpoints'
import { toApiError } from '../../api/client'
import { useStore } from '../../context/store-context'
import { editorial } from '../../data/images'

/** /forgot-password — request a one-time reset link. */
export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Please enter a valid email')
    setBusy(true)
    try {
      const { data } = await authApi.forgotPassword(email.trim())
      setSent(data.message)
    } catch (err) {
      setError(toApiError(err).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout image={editorial.coatRail} imagePosition="object-[50%_35%]" eyebrow="Account help" title="Forgot your password?" subtitle="Enter the email on your account and we’ll send you a link to choose a new one." backTo="/login" backLabel="Back to sign in">
      {sent ? (
        <div className="store-panel flex items-start gap-4 p-6" role="status">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-gold/10 text-gold-deep">
            <MailCheck size={20} strokeWidth={1.25} />
          </span>
          <div>
            <p className="font-display text-xl">Check your inbox</p>
            <p className="mt-2 text-[14px] text-stone">{sent} The link expires in 30 minutes.</p>
            <Link to="/login" className="link-underline mt-4 inline-block text-[12px] tracking-[0.18em] text-gold-deep uppercase">Back to sign in</Link>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-6">
          <AuthField id="forgot-email" label="Email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} error={error} autoFocus />
          <SubmitButton busy={busy} busyLabel="Sending…">Send reset link</SubmitButton>
        </form>
      )}
    </AuthLayout>
  )
}

/** /reset-password/:token — choose a new password with a one-time link. */
export function ResetPassword() {
  const { token } = useParams()
  const navigate = useNavigate()
  const { notify } = useStore()
  const [values, setValues] = useState({ password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    const local = {}
    if (values.password.length < 8 || !/\d/.test(values.password) || !/[A-Za-z]/.test(values.password)) local.password = 'Use at least 8 characters with a letter and a number'
    if (values.confirm !== values.password) local.confirm = 'Passwords don’t match'
    setErrors(local)
    if (Object.keys(local).length) return

    setBusy(true)
    try {
      const { data } = await authApi.resetPassword(token, values.password)
      notify(data.message)
      navigate('/login', { replace: true })
    } catch (err) {
      const apiError = toApiError(err)
      setErrors(apiError.fields)
      setFormError(apiError.message === 'Validation failed' ? 'Please check the highlighted fields.' : apiError.message)
      setBusy(false)
    }
  }

  return (
    <AuthLayout image={editorial.coatRail} imagePosition="object-[50%_35%]" eyebrow="Account help" title="Choose a new password" subtitle="For your security, this signs you out on all other devices." backTo="/login" backLabel="Back to sign in">
      <form onSubmit={submit} noValidate className="space-y-6">
        <PasswordField id="reset-password" label="New password" autoComplete="new-password" value={values.password} onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))} error={errors.password} autoFocus />
        <PasswordField id="reset-confirm" label="Confirm new password" autoComplete="new-password" value={values.confirm} onChange={(e) => setValues((v) => ({ ...v, confirm: e.target.value }))} error={errors.confirm} />
        <FormError>
          {formError}
          {formError && /expired|invalid/i.test(formError) && (
            <> <Link to="/forgot-password" className="font-medium underline underline-offset-2">Request a new link</Link></>
          )}
        </FormError>
        <SubmitButton busy={busy} busyLabel="Saving…">Reset password</SubmitButton>
      </form>
    </AuthLayout>
  )
}
