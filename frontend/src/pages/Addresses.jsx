import { useState } from 'react'
import { Check, MapPin, Pencil, Trash2 } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import { editorial } from '../data/images'
import Button from '../components/ui/Button'
import { AuthField } from '../components/auth/AuthLayout'
import { ConfirmDialog } from '../components/admin/ui'
import { useAuth } from '../context/auth-context'
import { useStore } from '../context/store-context'
import { toApiError } from '../api/client'

const PHONE = /^\+?[0-9 ()-]{7,20}$/
const FIELDS = [
  { name: 'fullName', label: 'Recipient name', autoComplete: 'name', span: 2 },
  { name: 'line1', label: 'Address', autoComplete: 'address-line1', span: 2 },
  { name: 'line2', label: 'Apartment, suite (optional)', autoComplete: 'address-line2', span: 2, optional: true },
  { name: 'city', label: 'City', autoComplete: 'address-level2' },
  { name: 'state', label: 'State / Region (optional)', autoComplete: 'address-level1', optional: true },
  { name: 'postalCode', label: 'Postal code', autoComplete: 'postal-code' },
  { name: 'country', label: 'Country', autoComplete: 'country-name' },
  { name: 'phone', label: 'Phone', autoComplete: 'tel', type: 'tel', span: 2 },
]

const empty = (user) => ({ fullName: user.name, line1: '', line2: '', city: '', state: '', postalCode: '', country: '', phone: user.phone ?? '' })

/** /account/addresses — the default delivery address used to pre-fill checkout. */
export default function Addresses() {
  const { user, updateProfile } = useAuth()
  const { notify } = useStore()
  const saved = user.address
  const [editing, setEditing] = useState(!saved)
  const [values, setValues] = useState(saved ? { ...empty(user), ...saved } : empty(user))
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)

  const set = (k, v) => {
    setValues((s) => ({ ...s, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const local = {}
    if (values.fullName.trim().length < 2) local.fullName = 'Recipient name is required'
    if (values.line1.trim().length < 3) local.line1 = 'Address is required'
    if (values.city.trim().length < 2) local.city = 'City is required'
    if (!/^[A-Za-z0-9 -]{3,12}$/.test(values.postalCode.trim())) local.postalCode = 'A valid postal code is required'
    if (values.country.trim().length < 2) local.country = 'Country is required'
    if (!PHONE.test(values.phone.trim())) local.phone = 'A phone number is required for deliveries'
    setErrors(local)
    if (Object.keys(local).length) return

    setBusy(true)
    try {
      const address = Object.fromEntries(FIELDS.map((f) => [f.name, values[f.name].trim()]))
      await updateProfile({ address })
      notify('Address saved — it will be used at checkout')
      setEditing(false)
    } catch (err) {
      const apiError = toApiError(err)
      setErrors(Object.fromEntries(Object.entries(apiError.fields).map(([k, v]) => [k.replace('address.', ''), v])))
      notify(apiError.message === 'Validation failed' ? 'Please check the highlighted fields' : apiError.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await updateProfile({ address: null })
      setValues(empty(user))
      setEditing(true)
      notify('Address removed')
    } catch (err) {
      notify(toApiError(err).message, 'error')
    } finally {
      setBusy(false)
      setConfirmRemove(false)
    }
  }

  return (
    <>
      <PageHeader title="Addresses" eyebrow="My Account" image={editorial.store} intro="Your default delivery address is filled in for you at checkout." crumbs={[{ label: 'Account', to: '/account' }, { label: 'Addresses' }]} />
      <section className="container-luxe py-10 lg:py-14">
        <div className="max-w-3xl">
          {saved && !editing ? (
            <div className="lux-card relative flex flex-col gap-6 p-6 ring-2 ring-[#d4a35c]/30 sm:flex-row sm:items-start sm:justify-between sm:p-8">
              <div className="flex gap-4">
                <span className="lux-icon h-12 w-12">
                  <MapPin size={19} strokeWidth={1.4} />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className="text-[11px] tracking-[0.2em] text-gold-deep uppercase">Default delivery address</p>
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-espresso uppercase shadow-[0_6px_14px_-8px_rgb(212_163_92/0.9)]">
                      <Check size={11} strokeWidth={2.5} aria-hidden="true" /> Default
                    </span>
                  </div>
                  <address className="mt-3 text-[15px] leading-relaxed not-italic">
                    {saved.fullName}<br />{saved.line1}<br />{saved.line2 && <>{saved.line2}<br /></>}
                    {saved.city}{saved.state ? `, ${saved.state}` : ''} {saved.postalCode}<br />{saved.country}<br />
                    <span className="text-stone">{saved.phone}</span>
                  </address>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button type="button" onClick={() => setEditing(true)} className="lux-chip !px-4 !py-2 tracking-[0.14em] uppercase">
                  <Pencil size={13} /> Edit
                </button>
                <button type="button" onClick={() => setConfirmRemove(true)} className="inline-flex items-center gap-1.5 rounded-full border border-[#eadfcd] bg-white/70 px-4 py-2 text-[12px] font-medium tracking-[0.14em] text-stone uppercase transition-colors hover:border-sale/50 hover:bg-sale/5 hover:text-sale">
                  <Trash2 size={13} /> Remove
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="lux-card p-6 sm:p-8 lg:p-10">
              <div className="flex items-center gap-4">
                <span className="lux-icon h-12 w-12">
                  <MapPin size={19} strokeWidth={1.4} />
                </span>
                <h2 className="font-display text-3xl">{saved ? 'Edit address' : 'Add a delivery address'}</h2>
              </div>
              <div className="mt-7 grid gap-6 border-t border-[#f1e8da] pt-7 sm:grid-cols-2">
                {FIELDS.map((f) => (
                  <div key={f.name} className={f.span === 2 ? 'sm:col-span-2' : ''}>
                    <AuthField id={`addr-${f.name}`} label={f.label} type={f.type ?? 'text'} autoComplete={f.autoComplete} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} error={errors[f.name]} className="lux-input mt-2" />
                  </div>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button type="submit" variant="gold" disabled={busy} aria-busy={busy}>{busy ? 'Saving…' : 'Save address'}</Button>
                {saved && <Button variant="outline" onClick={() => { setValues({ ...empty(user), ...saved }); setEditing(false) }}>Cancel</Button>}
              </div>
            </form>
          )}
        </div>
      </section>

      <ConfirmDialog open={confirmRemove} title="Remove this address?" confirmLabel="Remove" busy={busy} onConfirm={remove} onCancel={() => setConfirmRemove(false)}>
        You can add a new one at any time, or enter one at checkout.
      </ConfirmDialog>
    </>
  )
}
