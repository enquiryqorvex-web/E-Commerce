import { useState } from 'react'
import { KeyRound, UserRound } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import { editorial } from '../data/images'
import Button from '../components/ui/Button'
import { AuthField, PasswordField } from '../components/auth/AuthLayout'
import { useAuth } from '../context/auth-context'
import { useStore } from '../context/store-context'
import { toApiError } from '../api/client'

const PHONE = /^\+?[0-9 ()-]{7,20}$/
const USERNAME = /^[a-z0-9._]{3,30}$/

/** Rounded lux inputs for the shared auth fields (password fields leave room for the eye toggle). */
const FIELD = 'lux-input mt-2'
const PASSWORD_FIELD = 'lux-input mt-2 pr-11'

function Card({ title, description, icon: Icon, children }) {
  return (
    <section className="lux-card h-full p-6 sm:p-8 lg:p-10">
      <div className="flex items-start gap-4">
        {Icon && (
          <span className="lux-icon h-12 w-12">
            <Icon size={20} strokeWidth={1.4} />
          </span>
        )}
        <div>
          <h2 className="font-display text-3xl">{title}</h2>
          {description && <p className="mt-1.5 text-[14px] text-stone">{description}</p>}
        </div>
      </div>
      <div className="mt-7 border-t border-[#f1e8da] pt-7">{children}</div>
    </section>
  )
}

function DetailsForm() {
  const { user, updateProfile } = useAuth()
  const { notify } = useStore()
  const [values, setValues] = useState({ name: user.name, email: user.email, username: user.username ?? '', phone: user.phone ?? '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k, v) => {
    setValues((s) => ({ ...s, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const local = {}
    if (values.name.trim().length < 2) local.name = 'Please enter your name'
    if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) local.email = 'Please enter a valid email'
    if (!USERNAME.test(values.username.trim())) local.username = '3–30 characters: letters, numbers, dots or underscores'
    if (values.phone.trim() && !PHONE.test(values.phone.trim())) local.phone = 'Please enter a valid phone number'
    setErrors(local)
    if (Object.keys(local).length) return

    setSaving(true)
    try {
      await updateProfile({ name: values.name.trim(), email: values.email.trim(), username: values.username.trim(), phone: values.phone.trim() })
      notify('Your details have been saved')
    } catch (err) {
      const apiError = toApiError(err)
      const fields = { ...apiError.fields }
      if (apiError.status === 409) fields[/username/i.test(apiError.message) ? 'username' : 'email'] = apiError.message
      setErrors(fields)
      notify(apiError.message === 'Validation failed' ? 'Please check the highlighted fields' : apiError.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card title="Profile" description="Your name and how we contact you." icon={UserRound}>
      <form onSubmit={submit} noValidate className="grid gap-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <AuthField id="pf-name" label="Full name" value={values.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" error={errors.name} className={FIELD} />
        </div>
        <AuthField id="pf-username" label="Username" value={values.username} onChange={(e) => set('username', e.target.value.toLowerCase())} autoComplete="username" error={errors.username} hint="Sign in with this or your email" className={FIELD} />
        <AuthField id="pf-email" label="Email" type="email" value={values.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" error={errors.email} className={FIELD} />
        <div className="sm:col-span-2">
          <AuthField id="pf-phone" label="Phone (optional)" type="tel" value={values.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" error={errors.phone} className={FIELD} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" variant="gold" disabled={saving} aria-busy={saving}>{saving ? 'Saving…' : 'Save details'}</Button>
        </div>
      </form>
    </Card>
  )
}

export function PasswordForm() {
  const { changePassword } = useAuth()
  const { notify } = useStore()
  const [values, setValues] = useState({ current: '', next: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k, v) => {
    setValues((s) => ({ ...s, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const local = {}
    if (!values.current) local.current = 'Enter your current password'
    if (values.next.length < 8 || !/\d/.test(values.next) || !/[A-Za-z]/.test(values.next)) local.next = 'Use at least 8 characters with a letter and a number'
    if (values.confirm !== values.next) local.confirm = 'Passwords don’t match'
    setErrors(local)
    if (Object.keys(local).length) return

    setSaving(true)
    try {
      await changePassword(values.current, values.next)
      setValues({ current: '', next: '', confirm: '' })
      notify('Password updated — other devices have been signed out')
    } catch (err) {
      const apiError = toApiError(err)
      setErrors({ current: apiError.fields.currentPassword, next: apiError.fields.newPassword })
      if (!apiError.fields.currentPassword && !apiError.fields.newPassword) notify(apiError.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card title="Password" description="Changing your password signs you out on all other devices." icon={KeyRound}>
      <form onSubmit={submit} noValidate className="grid gap-6">
        <PasswordField id="pw-current" label="Current password" autoComplete="current-password" value={values.current} onChange={(e) => set('current', e.target.value)} error={errors.current} className={PASSWORD_FIELD} />
        <PasswordField id="pw-next" label="New password" autoComplete="new-password" value={values.next} onChange={(e) => set('next', e.target.value)} error={errors.next} className={PASSWORD_FIELD} />
        <PasswordField id="pw-confirm" label="Confirm new password" autoComplete="new-password" value={values.confirm} onChange={(e) => set('confirm', e.target.value)} error={errors.confirm} className={PASSWORD_FIELD} />
        <div>
          <Button type="submit" disabled={saving} aria-busy={saving}>{saving ? 'Updating…' : 'Update password'}</Button>
        </div>
      </form>
    </Card>
  )
}

/** /account/profile — account settings (signed-in customers only). */
export default function Profile() {
  return (
    <>
      <PageHeader title="Account settings" eyebrow="My Account" image={editorial.neutralKnits} crumbs={[{ label: 'Account', to: '/account' }, { label: 'Settings' }]} />
      <div className="container-luxe grid gap-6 py-10 lg:grid-cols-12 lg:gap-8 lg:py-14">
        <div className="lg:col-span-7"><DetailsForm /></div>
        <div className="lg:col-span-5"><PasswordForm /></div>
      </div>
    </>
  )
}
