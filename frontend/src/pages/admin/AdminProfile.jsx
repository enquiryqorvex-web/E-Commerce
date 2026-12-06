import { useState } from 'react'
import { motion } from 'framer-motion'
import { AtSign, CalendarDays, KeyRound, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react'
import { useAuth } from '../../context/auth-context'
import { useStore } from '../../context/store-context'
import { toApiError } from '../../api/client'
import { formatDate } from '../../utils/format'
import { Monogram } from '../../components/ui/Logo'
import { AdminButton, Card, Field, StatCard } from '../../components/admin/ui'

const USERNAME = /^[a-z0-9._]{3,30}$/

function DetailsCard() {
  const { user, updateProfile } = useAuth()
  const { notify } = useStore()
  const [values, setValues] = useState({ name: user.name, username: user.username ?? '', email: user.email })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k, v) => {
    setValues((s) => ({ ...s, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const local = {}
    if (values.name.trim().length < 2) local.name = 'Name must be at least 2 characters'
    if (!USERNAME.test(values.username.trim().toLowerCase())) local.username = '3–30 characters: letters, numbers, dots or underscores'
    if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) local.email = 'Enter a valid email'
    setErrors(local)
    if (Object.keys(local).length) return
    setSaving(true)
    try {
      await updateProfile({ name: values.name.trim(), username: values.username.trim().toLowerCase(), email: values.email.trim() })
      notify('Profile updated')
    } catch (err) {
      const apiError = toApiError(err)
      setErrors(apiError.fields)
      notify(apiError.message === 'Validation failed' ? 'Please check the highlighted fields' : apiError.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card title="Account details" icon={UserRound}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="ap-name" label="Full name" value={values.name} onChange={(e) => set('name', e.target.value)} error={errors.name} autoComplete="name" />
        <Field id="ap-username" label="Username" value={values.username} onChange={(e) => set('username', e.target.value.toLowerCase())} error={errors.username} autoComplete="username" hint="Used to sign in to the Admin Portal" />
        <Field id="ap-email" label="Email" type="email" value={values.email} onChange={(e) => set('email', e.target.value)} error={errors.email} autoComplete="email" />
        <AdminButton type="submit" disabled={saving} aria-busy={saving}>{saving ? 'Saving…' : 'Save details'}</AdminButton>
      </form>
    </Card>
  )
}

function PasswordCard() {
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
    if (values.next.length < 12 || !/\d/.test(values.next) || !/[A-Za-z]/.test(values.next)) local.next = 'Administrators need at least 12 characters with letters and numbers'
    if (values.confirm !== values.next) local.confirm = 'Passwords don’t match'
    setErrors(local)
    if (Object.keys(local).length) return
    setSaving(true)
    try {
      await changePassword(values.current, values.next)
      setValues({ current: '', next: '', confirm: '' })
      notify('Password changed — other sessions have been signed out')
    } catch (err) {
      const apiError = toApiError(err)
      setErrors({ current: apiError.fields.currentPassword, next: apiError.fields.newPassword })
      if (!apiError.fields.currentPassword && !apiError.fields.newPassword) notify(apiError.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  // Simple strength meter: length, digits, letters, symbols
  const score = [values.next.length >= 12, /\d/.test(values.next), /[A-Za-z]/.test(values.next), /[^A-Za-z0-9]/.test(values.next)].filter(Boolean).length
  const strength = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][score]

  return (
    <Card title="Change password" icon={LockKeyhole}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="ap-current" label="Current password" type="password" autoComplete="current-password" value={values.current} onChange={(e) => set('current', e.target.value)} error={errors.current} />
        <div>
          <Field id="ap-next" label="New password" type="password" autoComplete="new-password" value={values.next} onChange={(e) => set('next', e.target.value)} error={errors.next} />
          {values.next && (
            <div className="mt-2 flex items-center gap-3">
              <div className="flex flex-1 gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < score ? (score >= 3 ? 'bg-gradient-to-r from-[#e3b874] to-[#c98f45]' : 'bg-[#e0a07a]') : 'bg-[#f1e8da]'}`} />
                ))}
              </div>
              <span className="w-16 text-right text-[12px] text-stone">{strength}</span>
            </div>
          )}
        </div>
        <Field id="ap-confirm" label="Confirm new password" type="password" autoComplete="new-password" value={values.confirm} onChange={(e) => set('confirm', e.target.value)} error={errors.confirm} />
        <AdminButton type="submit" variant="dark" disabled={saving} aria-busy={saving}>
          <KeyRound size={14} /> {saving ? 'Updating…' : 'Update password'}
        </AdminButton>
      </form>
    </Card>
  )
}

/** /admin/profile */
export default function AdminProfile() {
  const { user } = useAuth()
  return (
    <>
      {/* Profile banner — the dashboard hero, with a large monogram avatar */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="relative mb-5 overflow-hidden rounded-[26px] bg-[#1c1510] text-ivory shadow-[0_30px_60px_-30px_rgb(30_24_20/0.75)]"
      >
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_140%_at_85%_30%,rgb(150_105_55/0.55),transparent_70%)]" />
        <svg aria-hidden="true" viewBox="0 0 600 200" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-40">
          <path d="M0 150 C 140 100, 260 210, 600 80" fill="none" stroke="#d4a35c" strokeWidth="0.8" />
          <path d="M0 175 C 160 120, 300 220, 600 110" fill="none" stroke="#d4a35c" strokeWidth="0.5" />
        </svg>
        <Monogram size={260} framed={false} className="pointer-events-none absolute -right-6 -bottom-16 text-gold/10" />
        <div aria-hidden="true" className="grain absolute inset-0" />

        <div className="relative flex flex-wrap items-center gap-6 px-6 py-9 sm:px-12">
          <span className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f0d6a4] via-[#d4a35c] to-[#9c7036] text-espresso shadow-[0_16px_34px_-12px_rgb(212_163_92/0.8)] ring-4 ring-[#1c1510] outline outline-1 outline-gold/50">
            <Monogram size={44} framed={false} />
            <span className="absolute right-1 bottom-1 h-4 w-4 rounded-full bg-[#3fae6a] ring-[3px] ring-[#1c1510]" title="Signed in" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[22px] text-ivory/85">Welcome back,</p>
            <h1 className="relative inline-block font-display text-[52px] leading-[1.05] italic">
              <span className="bg-gradient-to-r from-[#fff6e6] via-[#f0d6a4] to-[#d4a35c] bg-clip-text pr-2 text-transparent">Admin</span>
              <svg aria-hidden="true" viewBox="0 0 220 14" className="absolute -bottom-1 left-0 h-3 w-[110%]">
                <path d="M2 10 C 60 2, 140 2, 218 8" fill="none" stroke="#d4a35c" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </h1>
            <p className="mt-3 text-[14px] text-ivory/70">
              {user.name} · @{user.username ?? '—'}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold/10 px-4 py-2 text-[12px] font-medium text-gold-light">
            <ShieldCheck size={15} /> Administrator
          </span>
        </div>
      </motion.section>

      <div className="mb-5 grid gap-5 sm:grid-cols-3">
        <StatCard icon={Mail} label="Email" value={<span className="font-sans text-[16px] font-medium">{user.email}</span>} />
        <StatCard icon={AtSign} label="Username" value={<span className="font-sans text-[16px] font-medium">@{user.username ?? '—'}</span>} />
        <StatCard icon={CalendarDays} label="Administrator since" value={<span className="font-sans text-[16px] font-medium">{formatDate(user.createdAt)}</span>} dark />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <DetailsCard />
        <PasswordCard />
      </div>
    </>
  )
}
