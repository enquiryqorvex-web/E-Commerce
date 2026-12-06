import { useState } from 'react'
import { RotateCcw, ShieldCheck, Tag, Truck, X } from 'lucide-react'
import { formatPrice } from '../../utils/format'
import { useStore } from '../../context/store-context'

/**
 * Money breakdown shared by the bag and checkout. All figures come from the
 * server for signed-in customers (display-only estimates for guests).
 */
export default function OrderSummary({ summary, shippingMethod, allowCoupon = false, children, title = 'Order Summary' }) {
  const { applyCoupon, removeCoupon } = useStore()
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState('')
  const [applying, setApplying] = useState(false)

  if (!summary) return null

  const shipping =
    summary.shippingOptions?.find((o) => o.id === (shippingMethod ?? summary.shippingMethod)) ?? {
      price: summary.shippingPrice,
    }
  const merchandise = summary.itemsPrice - summary.couponDiscount
  const total = Math.round((merchandise + shipping.price) * 100) / 100
  const toFree = Math.max(0, summary.freeShippingThreshold - merchandise)

  // Not a <form>: this panel is rendered inside the checkout form, and nested forms are invalid HTML
  const submitCode = async () => {
    if (!code.trim()) return setCodeError('Enter a discount code')
    setApplying(true)
    const error = await applyCoupon(code.trim())
    setApplying(false)
    setCodeError(error ?? '')
    if (!error) setCode('')
  }

  return (
    <div className="lux-card relative p-6 sm:p-8">
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[22px]">
        <span className="absolute -top-16 -right-16 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgb(240_214_164/0.45),transparent_70%)]" />
      </span>
      <div className="relative flex items-center gap-3">
        <span aria-hidden="true" className="h-px w-8 bg-gradient-to-r from-[#d4a35c] to-transparent" />
        <h2 className="font-display text-2xl">{title}</h2>
      </div>

      {(!shippingMethod || shippingMethod === 'standard') && (
        <div className="relative mt-6 rounded-2xl border border-[#eadfcd] bg-[#fbf6ee] px-4 py-3.5">
          <p className="text-[13px] text-stone">
            {toFree > 0
              ? `You're ${formatPrice(toFree)} away from complimentary standard shipping.`
              : 'You qualify for complimentary standard shipping.'}
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#efe4d2]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] transition-all duration-700"
              style={{ width: `${Math.min(100, (merchandise / summary.freeShippingThreshold) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {allowCoupon && (
        <div className="relative mt-6 border-t border-[#f1e8da] pt-6">
          {summary.coupon ? (
            <div className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-[13px] ${summary.coupon.valid ? 'border-[#ecd3a6] bg-gradient-to-r from-[#fbf0dc] to-[#f8ead2]' : 'border-sale/40 bg-sale/5'}`}>
              <div className="flex items-start gap-2.5">
                <Tag size={15} strokeWidth={1.5} className="mt-0.5 shrink-0 text-gold-deep" />
                <div>
                  <p className="font-medium tracking-wide">{summary.coupon.code}</p>
                  <p className={summary.coupon.valid ? 'text-stone' : 'text-sale'}>
                    {summary.coupon.valid ? summary.coupon.description : summary.coupon.message}
                  </p>
                </div>
              </div>
              <button type="button" onClick={removeCoupon} aria-label={`Remove code ${summary.coupon.code}`} className="rounded-full p-1 text-stone transition-colors hover:bg-white hover:text-ink">
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
          ) : (
            <div role="group" aria-labelledby="discount-code-label">
              <label id="discount-code-label" htmlFor="discount-code" className="text-[11px] tracking-[0.2em] uppercase">
                Discount code
              </label>
              <div
                className={`mt-2 flex items-center gap-2 rounded-xl border bg-white/90 py-1 pr-1 pl-3.5 transition-[border-color,box-shadow] ${
                  codeError ? 'border-sale' : 'border-[#eadfcd] focus-within:border-gold/60 focus-within:shadow-[0_0_0_4px_rgb(212_163_92/0.15)]'
                }`}
              >
                <input
                  id="discount-code"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase())
                    setCodeError('')
                  }}
                  placeholder="e.g. WELCOME10"
                  autoComplete="off"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault() // never submit the surrounding checkout form
                      submitCode()
                    }
                  }}
                  aria-invalid={!!codeError}
                  aria-describedby={codeError ? 'discount-code-error' : undefined}
                  className="w-full bg-transparent py-1.5 text-[14px] tracking-wide placeholder:text-stone/70 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={submitCode}
                  disabled={applying}
                  className="shrink-0 rounded-lg bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] px-4 py-2 text-[11px] font-semibold tracking-[0.16em] text-espresso uppercase shadow-[0_6px_14px_-8px_rgb(212_163_92/0.9)] transition-transform hover:-translate-y-0.5 disabled:opacity-40"
                >
                  {applying ? 'Applying…' : 'Apply'}
                </button>
              </div>
              {codeError && (
                <p id="discount-code-error" role="alert" className="mt-2 text-[12px] text-sale">
                  {codeError}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <dl className="relative mt-6 space-y-3 text-[14px]">
        <div className="flex justify-between">
          <dt className="text-stone">Subtotal</dt>
          <dd>{formatPrice(summary.subtotal)}</dd>
        </div>
        {summary.saleDiscount > 0 && (
          <div className="flex justify-between text-sale">
            <dt>Sale savings</dt>
            <dd>−{formatPrice(summary.saleDiscount)}</dd>
          </div>
        )}
        {summary.couponDiscount > 0 && (
          <div className="flex justify-between text-sale">
            <dt>Code {summary.coupon?.code}</dt>
            <dd>−{formatPrice(summary.couponDiscount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-stone">Shipping</dt>
          <dd>{shipping.price === 0 ? 'Complimentary' : formatPrice(shipping.price)}</dd>
        </div>
        <div className="!mt-5 flex items-baseline justify-between rounded-2xl bg-[#1c1510] bg-[radial-gradient(80%_120%_at_100%_0%,rgb(176_141_87/0.35),transparent_70%)] px-5 py-4 text-ivory shadow-[0_18px_36px_-22px_rgb(30_24_20/0.8)]">
          <dt className="text-[12px] tracking-[0.2em] text-ivory/70 uppercase">Total</dt>
          <dd className="lux-gold-text font-display text-3xl tabular-nums">{formatPrice(total)}</dd>
        </div>
        {summary.saleDiscount + summary.couponDiscount > 0 && (
          <p className="text-right text-[12px] text-sale">
            You save {formatPrice(summary.saleDiscount + summary.couponDiscount)}
          </p>
        )}
      </dl>

      {children}

      {/* Trust promises — reassurance right next to the buy button */}
      <ul className="relative mt-8 grid grid-cols-3 gap-2 border-t border-[#f1e8da] pt-6 text-center">
        {[
          { icon: ShieldCheck, label: 'Secure payment' },
          { icon: RotateCcw, label: '30-day returns' },
          { icon: Truck, label: 'Tracked delivery' },
        ].map(({ icon: Icon, label }) => (
          <li key={label} className="flex flex-col items-center gap-2">
            <span className="lux-icon h-10 w-10">
              <Icon size={15} strokeWidth={1.4} aria-hidden="true" />
            </span>
            <span className="text-[10px] leading-tight tracking-[0.14em] text-stone uppercase">{label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
