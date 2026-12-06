import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertTriangle, Check, ChevronLeft, CreditCard, Lock, Truck, Wallet, Zap } from 'lucide-react'
import Button from '../components/ui/Button'
import PageHeader from '../components/ui/PageHeader'
import OrderSummary from '../components/checkout/OrderSummary'
import { useAuth } from '../context/auth-context'
import { useStore } from '../context/store-context'
import { useCatalog } from '../context/catalog-context'
import { cartApi, ordersApi, paymentsApi } from '../api/endpoints'
import { toApiError } from '../api/client'
import { sizedImage } from '../api/normalize'
import { payWithRazorpay } from '../utils/razorpay'
import { formatPrice } from '../utils/format'

const labelClass = 'text-[11px] font-medium tracking-[0.2em] text-stone uppercase'
const PHONE = /^\+?[0-9 ()-]{7,20}$/

const ADDRESS_FIELDS = [
  { name: 'line1', label: 'Address', autoComplete: 'address-line1', span: 2 },
  { name: 'line2', label: 'Apartment, suite (optional)', autoComplete: 'address-line2', span: 2, optional: true },
  { name: 'city', label: 'City', autoComplete: 'address-level2' },
  { name: 'state', label: 'State / Region (optional)', autoComplete: 'address-level1', optional: true },
  { name: 'postalCode', label: 'Postal code', autoComplete: 'postal-code' },
  { name: 'country', label: 'Country', autoComplete: 'country-name' },
]

/** Mirrors the API's validators for instant feedback (the server re-validates everything). */
const validate = (v) => {
  const e = {}
  if (v.fullName.trim().length < 2) e.fullName = 'Please enter your full name'
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = 'Please enter a valid email'
  if (!PHONE.test(v.phone.trim())) e.phone = 'Please enter a valid phone number'
  if (v.line1.trim().length < 3) e.line1 = 'Please enter your address'
  if (v.city.trim().length < 2) e.city = 'Please enter your city'
  if (!/^[A-Za-z0-9 -]{3,12}$/.test(v.postalCode.trim())) e.postalCode = 'Please enter a valid postal code'
  if (v.country.trim().length < 2) e.country = 'Please enter your country'
  return e
}

function Field({ id, label, error, className = '', ...props }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className="lux-input mt-2"
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[12px] text-sale">
          {error}
        </p>
      )}
    </div>
  )
}

function Step({ number, title, children }) {
  return (
    <section className="lux-card p-6 sm:p-8">
      <h2 className="flex items-center gap-4 font-display text-2xl sm:text-3xl">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f0d6a4] to-[#d4a35c] font-sans text-[13px] font-semibold text-espresso shadow-[0_8px_18px_-8px_rgb(212_163_92/0.9)]">{number}</span>
        {title}
      </h2>
      <div className="mt-7">{children}</div>
    </section>
  )
}

/** Decorative progress across the four checkout steps (each section keeps its own heading). */
function StepProgress({ steps }) {
  const firstOpen = steps.findIndex((s) => !s.done)
  const reached = firstOpen === -1 ? steps.length : firstOpen
  return (
    <div aria-hidden="true" className="lux-card px-6 py-5 sm:px-8">
      <div className="relative">
        <div className="absolute top-[15px] right-4 left-4 h-1.5 overflow-hidden rounded-full bg-[#efe4d2]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] transition-[width] duration-700 ease-[var(--ease-luxe)]"
            style={{ width: `${(Math.max(0, reached - 1) / (steps.length - 1)) * 100}%` }}
          />
        </div>
        <ol className="relative flex justify-between">
          {steps.map((s, i) => (
            <li key={s.label} className="flex flex-col items-center gap-2">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full text-[12px] font-semibold transition-colors duration-500 ${
                  s.done ? 'bg-gradient-to-br from-[#f0d6a4] to-[#d4a35c] text-espresso shadow-[0_8px_18px_-8px_rgb(212_163_92/0.9)]' : 'border border-[#eadfcd] bg-white text-stone'
                }`}
              >
                {s.done ? <Check size={15} strokeWidth={2} /> : i + 1}
              </span>
              <span className={`text-[10px] tracking-[0.16em] uppercase sm:text-[11px] ${s.done ? 'text-gold-deep' : 'text-stone'}`}>{s.label}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

function Choice({ name, value, checked, onChange, disabled, icon: Icon, title, detail, aside }) {
  return (
    <label
      className={`relative flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition-[border-color,box-shadow,background-color] duration-300 sm:p-5 ${
        checked
          ? 'border-[#e2c48f] bg-gradient-to-r from-[#fbf0dc] to-white shadow-[0_14px_30px_-20px_rgb(212_163_92/0.9)] ring-2 ring-[#d4a35c]/40'
          : 'border-[#eadfcd] bg-white/70 hover:border-gold/50'
      } ${disabled ? 'cursor-not-allowed opacity-45 hover:border-[#eadfcd]' : ''}`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} disabled={disabled} className="peer sr-only" />
      {Icon && (
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${checked ? 'bg-gradient-to-br from-[#f8ead2] to-[#efd6ac] text-[#9c6c2c]' : 'bg-[#f5efe5] text-stone'}`}>
          <Icon size={19} strokeWidth={1.4} />
        </span>
      )}
      <span className="flex-1">
        <span className="block text-[14px] font-medium">{title}</span>
        <span className="mt-0.5 block text-[13px] text-stone">{detail}</span>
      </span>
      {aside && <span className="text-[14px] font-medium tabular-nums">{aside}</span>}
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-gold-deep peer-focus-visible:ring-offset-2 ${
          checked ? 'bg-gradient-to-br from-[#f0d6a4] to-[#d4a35c] text-espresso shadow-[0_6px_14px_-6px_rgb(212_163_92/0.9)]' : 'border border-[#d9c7a8] bg-white'
        }`}
      >
        {checked && <Check size={13} strokeWidth={2.5} />}
      </span>
    </label>
  )
}

/** /checkout — signed-in customers only (behind the members-only RequireAuth gate). */
export default function Checkout() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { user } = useAuth()
  const { cartSummary, refreshBag, syncing, notify } = useStore()
  const catalog = useCatalog()

  const saved = user?.address
  const [values, setValues] = useState({
    fullName: saved?.fullName ?? user?.name ?? '',
    email: user?.email ?? '',
    phone: saved?.phone ?? user?.phone ?? '',
    line1: saved?.line1 ?? '',
    line2: saved?.line2 ?? '',
    city: saved?.city ?? '',
    state: saved?.state ?? '',
    postalCode: saved?.postalCode ?? '',
    country: saved?.country ?? 'India',
    notes: '',
  })
  const [saveAddress, setSaveAddress] = useState(!saved)
  const [shippingMethod, setShippingMethod] = useState('standard')
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [razorpay, setRazorpay] = useState({ enabled: false, checked: false })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [stage, setStage] = useState('idle') // idle | placing | paying

  // "Buy Now" mode (/checkout?buyNow=<productId>&size=&color=&qty=) buys just that item
  const buyNowId = params.get('buyNow')
  const buyNowSize = params.get('size') ?? ''
  const buyNowColor = params.get('color') ?? ''
  const buyNowQty = Math.max(1, Math.min(10, Number(params.get('qty')) || 1))
  const buyNow = buyNowId ? { productId: buyNowId, size: buyNowSize, color: buyNowColor, quantity: buyNowQty } : null
  const [buyNowSummary, setBuyNowSummary] = useState(null)
  const [buyNowError, setBuyNowError] = useState('')

  const loadBuyNowQuote = useCallback(async () => {
    try {
      const { data } = await cartApi.buyNow({ productId: buyNowId, size: buyNowSize, color: buyNowColor, quantity: buyNowQty })
      setBuyNowSummary(data)
      setBuyNowError('')
    } catch (err) {
      setBuyNowError(toApiError(err).message)
    }
  }, [buyNowId, buyNowSize, buyNowColor, buyNowQty])

  // Fresh prices & stock from the server on arrival
  useEffect(() => {
    if (buyNowId) loadBuyNowQuote()
    else refreshBag()
  }, [buyNowId, loadBuyNowQuote, refreshBag])

  const summary = buyNow ? buyNowSummary : cartSummary

  // Which payment methods the store offers right now
  useEffect(() => {
    let cancelled = false
    paymentsApi
      .config()
      .then(({ data }) => !cancelled && setRazorpay({ enabled: data.methods.razorpay.enabled, checked: true }))
      .catch(() => !cancelled && setRazorpay({ enabled: false, checked: true }))
    return () => {
      cancelled = true
    }
  }, [])

  if (!catalog.isOnline) return <Navigate to="/bag" replace />
  if (buyNow && buyNowError && !buyNowSummary) {
    return (
      <div className="container-luxe py-20 lg:py-28" role="alert">
        <div className="lux-card mx-auto flex max-w-xl flex-col items-center px-6 py-12 text-center sm:px-10">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sale/10 text-sale">
            <AlertTriangle size={26} strokeWidth={1.25} />
          </span>
          <p className="mt-5 font-display text-3xl">We couldn’t start your purchase</p>
          <p className="mt-2 max-w-md text-stone">{buyNowError}</p>
          <Button onClick={() => navigate(-1)} variant="outline" className="mt-8">
            Go back
          </Button>
        </div>
      </div>
    )
  }
  if ((!buyNow && syncing) || !summary) {
    return <p className="container-luxe py-32 text-center text-stone" role="status">Preparing checkout…</p>
  }
  if (!buyNow && !summary.items?.length && stage === 'idle') return <Navigate to="/bag" replace />

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }))
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }))
  }

  const total = Math.round(
    (summary.itemsPrice - summary.couponDiscount + (summary.shippingOptions?.find((o) => o.id === shippingMethod)?.price ?? 0)) * 100,
  ) / 100

  const placeOrder = async (e) => {
    e.preventDefault()
    setFormError('')
    const local = validate(values)
    setErrors(local)
    if (Object.keys(local).length) {
      document.getElementById(`co-${Object.keys(local)[0]}`)?.focus()
      return
    }

    setStage('placing')
    let order
    try {
      const { fullName, phone, line1, line2, city, state, postalCode, country, email, notes } = values
      ;({ data: order } = await ordersApi.create({
        shippingAddress: { fullName, phone, line1, line2, city, state, postalCode, country },
        email,
        notes,
        shippingMethod,
        paymentMethod,
        saveAddress,
        ...(buyNow && { buyNow }),
      }))
    } catch (err) {
      const apiError = toApiError(err)
      setErrors(Object.fromEntries(Object.entries(apiError.fields).map(([k, v]) => [k.replace('shippingAddress.', ''), v])))
      setFormError(apiError.message === 'Validation failed' ? 'Please check the highlighted fields.' : apiError.message)
      setStage('idle')
      if (apiError.status === 409) await Promise.all([buyNow ? loadBuyNowQuote() : refreshBag(), catalog.refresh()])
      return
    }

    await Promise.all([buyNow ? null : refreshBag(), catalog.refresh()])

    if (paymentMethod === 'razorpay') {
      setStage('paying')
      try {
        await payWithRazorpay(order)
        notify('Payment received — thank you!')
      } catch (err) {
        // The order exists and holds the stock; the customer can pay from the order page
        notify(err.dismissed ? 'Payment not completed — you can pay from your order page' : toApiError(err).message, 'error')
      }
    } else {
      notify(`Order ${order.orderNumber} confirmed`)
    }
    navigate(`/account/orders/${order.id}?placed=1`, { replace: true })
  }

  const busy = stage !== 'idle'
  const blocked = !summary.canCheckout

  // Purely visual progress: derived from the same checks used on submit
  const pending = validate(values)
  const contactDone = !pending.fullName && !pending.email && !pending.phone
  const addressDone = !pending.line1 && !pending.city && !pending.postalCode && !pending.country
  const progressSteps = [
    { label: 'Contact', done: contactDone },
    { label: 'Address', done: addressDone },
    { label: 'Delivery', done: contactDone && addressDone },
    { label: 'Payment', done: contactDone && addressDone && !blocked },
  ]

  return (
    <>
    <PageHeader
      title="Checkout"
      eyebrow={buyNow ? 'Buy now · just this item' : 'Final step'}
      crumbs={buyNow ? [{ label: 'Buy now' }] : [{ label: 'Bag', to: '/bag' }, { label: 'Checkout' }]}
    >
      <div className="mt-7 flex flex-wrap items-center gap-3">
        {buyNow ? (
          <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[11px] tracking-[0.2em] text-ivory/85 uppercase backdrop-blur-sm transition-colors hover:border-gold-light/50 hover:text-gold-light">
            <ChevronLeft size={14} strokeWidth={1.5} /> Back to product
          </button>
        ) : (
          <Link to="/bag" className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[11px] tracking-[0.2em] text-ivory/85 uppercase backdrop-blur-sm transition-colors hover:border-gold-light/50 hover:text-gold-light">
            <ChevronLeft size={14} strokeWidth={1.5} /> Back to bag
          </Link>
        )}
        <p className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[12px] tracking-wide text-ivory/75 backdrop-blur-sm">
          <Lock size={14} strokeWidth={1.5} className="text-gold-light" /> Secure checkout · prices confirmed by our servers
        </p>
      </div>
    </PageHeader>
    <div className="container-luxe py-10 lg:py-14">

      <form onSubmit={placeOrder} noValidate className="grid gap-8 lg:grid-cols-12 lg:gap-10 xl:gap-14">
        <div className="space-y-6 lg:col-span-7">
          <StepProgress steps={progressSteps} />

          {blocked && (
            <div role="alert" className="flex gap-3 rounded-2xl border border-sale/25 bg-sale/5 p-5 text-[14px]">
              <AlertTriangle size={18} strokeWidth={1.5} className="shrink-0 text-sale" />
              <div>
                <p className="font-medium text-sale">{buyNow ? 'This item can’t be bought right now' : 'Some items need your attention'}</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-stone">
                  {summary.issues.map((i) => (
                    <li key={i.itemId}>{i.message}</li>
                  ))}
                </ul>
                {buyNow ? (
                  <button type="button" onClick={() => navigate(-1)} className="mt-3 inline-block text-ink underline underline-offset-4">Choose another size</button>
                ) : (
                  <Link to="/bag" className="mt-3 inline-block text-ink underline underline-offset-4">Update your bag</Link>
                )}
              </div>
            </div>
          )}

          <Step number="1" title="Contact details">
            <div className="grid gap-6 sm:grid-cols-2">
              <Field id="co-fullName" label="Full name" value={values.fullName} onChange={(e) => set('fullName', e.target.value)} autoComplete="name" error={errors.fullName} className="sm:col-span-2" />
              <Field id="co-email" label="Email" type="email" value={values.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" error={errors.email} />
              <Field id="co-phone" label="Contact number" type="tel" value={values.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" placeholder="+91 98765 43210" error={errors.phone} />
            </div>
            <p className="mt-4 text-[12px] text-taupe">We’ll send your confirmation to this email and call this number only about your delivery.</p>
          </Step>

          <Step number="2" title="Shipping address">
            {saved && (
              <p className="mb-6 flex items-center gap-2.5 rounded-xl border border-[#eadfcd] bg-[#fbf6ee] px-4 py-3 text-[13px] text-stone">
                <Check size={15} strokeWidth={2} className="shrink-0 text-gold-deep" />
                Using your saved address — edit anything below.
              </p>
            )}
            <div className="grid gap-6 sm:grid-cols-2">
              {ADDRESS_FIELDS.map((f) => (
                <Field
                  key={f.name}
                  id={`co-${f.name}`}
                  label={f.label}
                  value={values[f.name]}
                  onChange={(e) => set(f.name, e.target.value)}
                  autoComplete={f.autoComplete}
                  error={errors[f.name]}
                  className={f.span === 2 ? 'sm:col-span-2' : ''}
                />
              ))}
            </div>
            <label className="mt-6 inline-flex cursor-pointer items-center gap-3 rounded-full border border-[#eadfcd] bg-white/70 px-4 py-2 text-[13px] transition-colors hover:border-gold/50">
              <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="h-4 w-4 accent-gold-deep" />
              Save as my default address
            </label>
          </Step>

          <Step number="3" title="Delivery">
            <div className="space-y-3" role="radiogroup" aria-label="Delivery method">
              {summary.shippingOptions.map((o) => (
                <Choice
                  key={o.id}
                  name="shipping"
                  value={o.id}
                  checked={shippingMethod === o.id}
                  onChange={() => setShippingMethod(o.id)}
                  icon={Truck}
                  title={o.label}
                  detail={o.eta}
                  aside={o.price === 0 ? 'Free' : formatPrice(o.price)}
                />
              ))}
            </div>
          </Step>

          <Step number="4" title="Payment">
            <div className="space-y-3" role="radiogroup" aria-label="Payment method">
              <Choice
                name="payment"
                value="cod"
                checked={paymentMethod === 'cod'}
                onChange={() => setPaymentMethod('cod')}
                icon={Wallet}
                title="Cash on delivery"
                detail="Pay when your order arrives. Your order is confirmed immediately."
              />
              <Choice
                name="payment"
                value="razorpay"
                checked={paymentMethod === 'razorpay'}
                onChange={() => setPaymentMethod('razorpay')}
                disabled={!razorpay.enabled}
                icon={CreditCard}
                title="Card, UPI & wallets"
                detail={
                  razorpay.enabled
                    ? 'Pay securely with Razorpay. Your order is confirmed once payment is verified.'
                    : razorpay.checked
                      ? 'Online payment is coming soon.'
                      : 'Checking availability…'
                }
              />
            </div>
            <div className="mt-8">
              <label htmlFor="co-notes" className={labelClass}>
                Delivery notes (optional)
              </label>
              <textarea
                id="co-notes"
                rows={2}
                maxLength={500}
                value={values.notes}
                onChange={(e) => set('notes', e.target.value)}
                placeholder="e.g. Leave with the concierge"
                className="lux-input mt-2 resize-none"
              />
            </div>
          </Step>
        </div>

        <aside className="lg:col-span-5">
          <div className="space-y-6 lg:sticky lg:top-28">
            {buyNow && (
              <p className="flex items-center gap-3 rounded-2xl border border-[#ecd3a6] bg-gradient-to-r from-[#fbf0dc] to-[#f8ead2] px-4 py-3 text-[13px] text-stone">
                <span className="lux-icon h-8 w-8">
                  <Zap size={15} strokeWidth={1.5} />
                </span>
                Buying just this item — everything in your bag stays there for later.
              </p>
            )}
            <OrderSummary summary={summary} shippingMethod={shippingMethod} allowCoupon={!buyNow}>
              <ul className="mt-6 max-h-72 space-y-3 overflow-y-auto border-t border-[#f1e8da] pt-6 pr-1">
                {summary.items.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 rounded-2xl border border-[#f1e8da] bg-white/60 p-2.5">
                    <div className="relative shrink-0">
                      <div className="h-20 w-16 overflow-hidden rounded-xl bg-ivory">
                        <img src={sizedImage(i.product.image, 128, 160)} alt="" className="h-full w-full object-cover" />
                      </div>
                      <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#f0d6a4] to-[#d4a35c] px-1 text-[10px] font-semibold text-espresso shadow-[0_4px_10px_-4px_rgb(212_163_92/0.9)]">{i.quantity}</span>
                    </div>
                    <div className="flex-1 text-[13px]">
                      <p className="leading-snug">{i.product.name}</p>
                      <p className="mt-1 text-stone">{i.color} · {i.size}</p>
                    </div>
                    <p className="pr-1 text-[13px] font-medium tabular-nums">{formatPrice(i.lineTotal)}</p>
                  </li>
                ))}
              </ul>

              {formError && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="alert" className="mt-6 rounded-xl border border-sale/25 bg-sale/5 px-4 py-3 text-[13px] text-sale">
                  {formError}
                </motion.p>
              )}

              <Button type="submit" variant="gold" className="mt-6 w-full" disabled={busy || blocked} aria-busy={busy}>
                {stage === 'placing'
                  ? 'Placing your order…'
                  : stage === 'paying'
                    ? 'Waiting for payment…'
                    : paymentMethod === 'razorpay'
                      ? `Pay ${formatPrice(total)}`
                      : `Place order — ${formatPrice(total)}`}
              </Button>
              <p className="mt-3 text-center text-[11px] leading-relaxed text-taupe">
                By placing your order you agree to our <Link to="/pages/terms" className="underline underline-offset-2 hover:text-gold-deep">Terms</Link> and{' '}
                <Link to="/pages/privacy" className="underline underline-offset-2 hover:text-gold-deep">Privacy Policy</Link>.
              </p>
            </OrderSummary>
          </div>
        </aside>
      </form>
    </div>
    </>
  )
}
