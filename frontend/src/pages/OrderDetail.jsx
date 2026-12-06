import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, Clock, CreditCard, MapPin, Package, Wallet } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import Button from '../components/ui/Button'
import OrderStatusBadge from '../components/order/OrderStatusBadge'
import OrderTracker from '../components/order/OrderTracker'
import { ordersApi } from '../api/endpoints'
import { toApiError } from '../api/client'
import { sizedImage } from '../api/normalize'
import { useStore } from '../context/store-context'
import { useCatalog } from '../context/catalog-context'
import { payWithRazorpay } from '../utils/razorpay'
import { formatDate, formatDateTime, formatPrice } from '../utils/format'

const PAYMENT_LABELS = { cod: 'Cash on delivery', razorpay: 'Card / UPI (Razorpay)' }
const PAYMENT_STATUS = { unpaid: 'Unpaid', paid: 'Paid', failed: 'Payment failed', refunded: 'Refunded' }

/** /account/orders/:id — confirmation, tracking & details (owner only; enforced by the API). */
export default function OrderDetail() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { notify } = useStore()
  const catalog = useCatalog()
  const [state, setState] = useState({ status: 'loading', order: null, error: '' })
  const [busy, setBusy] = useState('')
  const [confirmCancel, setConfirmCancel] = useState(false)
  const justPlaced = params.get('placed') === '1'

  const load = useCallback(
    () =>
      ordersApi
        .get(id)
        .then(({ data }) => setState({ status: 'ready', order: data, error: '' }))
        .catch((err) => setState({ status: 'error', order: null, error: toApiError(err).message })),
    [id],
  )

  useEffect(() => {
    let cancelled = false
    ordersApi
      .get(id)
      .then(({ data }) => !cancelled && setState({ status: 'ready', order: data, error: '' }))
      .catch((err) => !cancelled && setState({ status: 'error', order: null, error: toApiError(err).message }))
    return () => {
      cancelled = true
    }
  }, [id])

  if (state.status === 'loading') {
    return (
      <p className="container-luxe flex flex-col items-center gap-5 py-32 text-center text-stone" role="status">
        <span aria-hidden="true" className="h-10 w-10 animate-spin rounded-full border border-gold/25 border-t-gold" />
        Loading order…
      </p>
    )
  }
  if (state.status === 'error') {
    return (
      <section className="container-luxe py-20 lg:py-28">
        <div className="lux-card mx-auto flex max-w-xl flex-col items-center px-6 py-14 text-center">
          <span className="lux-icon h-16 w-16">
            <Package size={26} strokeWidth={1.1} />
          </span>
          <p className="mt-6 font-display text-3xl">We couldn’t find that order.</p>
          <p className="mt-3 text-stone">{state.error}</p>
          <Button to="/account/orders" variant="outline" className="mt-8">My orders</Button>
        </div>
      </section>
    )
  }

  const { order } = state
  const a = order.shippingAddress
  const awaitingPayment = order.paymentMethod === 'razorpay' && order.paymentStatus !== 'paid' && order.status === 'pending'
  const canCancel = ['pending', 'confirmed'].includes(order.status)
  const subtotal = order.subtotal ?? order.itemsPrice

  const cancel = async () => {
    setBusy('cancel')
    try {
      const { data } = await ordersApi.cancel(order.id, 'Cancelled by customer')
      setState({ status: 'ready', order: data, error: '' })
      notify('Your order has been cancelled')
      catalog.refresh()
    } catch (err) {
      notify(toApiError(err).message, 'error')
    } finally {
      setBusy('')
      setConfirmCancel(false)
    }
  }

  const payNow = async () => {
    setBusy('pay')
    try {
      const paid = await payWithRazorpay(order)
      setState({ status: 'ready', order: paid, error: '' })
      notify('Payment received — thank you!')
    } catch (err) {
      if (!err.dismissed) notify(err.response ? toApiError(err).message : err.message, 'error')
      load()
    } finally {
      setBusy('')
    }
  }

  return (
    <>
      <PageHeader
        title={order.orderNumber}
        eyebrow={`Order · Placed ${formatDate(order.createdAt)}`}
        crumbs={[{ label: 'Account', to: '/account' }, { label: 'Orders', to: '/account/orders' }, { label: order.orderNumber }]}
      />

      <section className="container-luxe py-10 lg:py-14">
        {justPlaced && order.status !== 'cancelled' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 flex items-start gap-4 rounded-[22px] border border-[#ecd3a6] bg-gradient-to-r from-[#fbf0dc] via-[#fbf6ee] to-white/80 p-6 shadow-[0_18px_44px_-30px_rgb(80_55_25/0.5)] sm:p-8"
            role="status"
          >
            <span className="lux-icon h-12 w-12">
              {awaitingPayment ? <Clock size={22} strokeWidth={1.3} /> : <CheckCircle2 size={22} strokeWidth={1.3} />}
            </span>
            <div>
              <p className="font-display text-2xl">
                {awaitingPayment ? 'Your order is reserved — payment pending.' : 'Thank you — your order is confirmed.'}
              </p>
              <p className="mt-2 text-[14px] text-stone">
                Order number <span className="font-medium text-ink">{order.orderNumber}</span>. A confirmation will be sent to {order.email || 'your email'}.
                {order.paymentMethod === 'cod' && ' Please have the exact amount ready on delivery.'}
              </p>
            </div>
          </motion.div>
        )}

        {awaitingPayment && (
          <div className="lux-card mb-8 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="lux-icon h-10 w-10">
                <CreditCard size={17} strokeWidth={1.4} />
              </span>
              <p className="text-[14px] text-stone">
                Complete your payment to confirm this order.
                {order.expiresAt && ` Your items are held until ${formatDateTime(order.expiresAt)}.`}
              </p>
            </div>
            <Button variant="gold" onClick={payNow} disabled={busy === 'pay'} aria-busy={busy === 'pay'}>
              {busy === 'pay' ? 'Opening payment…' : `Pay ${formatPrice(order.totalPrice)}`}
            </Button>
          </div>
        )}

        <div className="lux-card mb-8 p-6 sm:p-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-4 font-display text-2xl">
              <span aria-hidden="true" className="gold-rule" />
              Order status
            </h2>
            <OrderStatusBadge status={order.status} />
          </div>
          <OrderTracker order={order} />
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lux-card self-start p-6 sm:p-8 lg:col-span-8">
            <h2 className="flex items-center gap-4 border-b border-[#f1e8da] pb-4 font-display text-2xl">
              <span aria-hidden="true" className="gold-rule" />
              Items
            </h2>
            <ul className="divide-y divide-[#f1e8da]">
              {order.items.map((item, i) => (
                <li key={`${item.product}-${item.size}-${item.color}-${i}`} className="group/item flex gap-4 py-5 sm:gap-6">
                  <Link to={`/product/${item.slug}`} className="w-20 shrink-0 sm:w-24">
                    <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-sand ring-1 ring-transparent transition-shadow duration-500 group-hover/item:ring-gold/50">
                      <img src={sizedImage(item.image, 200, 267)} alt={item.name} className="h-full w-full object-cover transition-transform duration-700 group-hover/item:scale-105" />
                    </div>
                  </Link>
                  <div className="flex flex-1 flex-col justify-between sm:flex-row sm:items-start">
                    <div>
                      <Link to={`/product/${item.slug}`} className="font-display text-xl transition-colors hover:text-gold-deep">{item.name}</Link>
                      <p className="mt-1.5 text-[13px] text-stone">
                        {item.color} · Size {item.size} · Qty {item.quantity}
                      </p>
                      <p className="mt-1 text-[13px] text-stone">
                        {formatPrice(item.price)} each
                        {item.listPrice > item.price && <span className="ml-2 text-taupe line-through">{formatPrice(item.listPrice)}</span>}
                      </p>
                    </div>
                    <p className="mt-2 font-display text-xl tabular-nums sm:mt-0">{formatPrice(item.price * item.quantity)}</p>
                  </div>
                </li>
              ))}
            </ul>

            {canCancel && (
              <div className="mt-6 border-t border-[#f1e8da] pt-6">
                {confirmCancel ? (
                  <div className="flex flex-col gap-4 rounded-2xl border border-sale/20 bg-sale/5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <p className="text-[14px]">Cancel this order? Your items will be released{order.paymentStatus === 'paid' ? ' and a refund issued' : ''}.</p>
                    <div className="flex gap-3">
                      <Button variant="outline" onClick={() => setConfirmCancel(false)} disabled={busy === 'cancel'}>Keep order</Button>
                      <Button onClick={cancel} disabled={busy === 'cancel'} aria-busy={busy === 'cancel'}>
                        {busy === 'cancel' ? 'Cancelling…' : 'Cancel order'}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmCancel(true)} className="rounded-full border border-[#eadfcd] bg-white/70 px-4 py-2 text-[11px] font-medium tracking-[0.15em] text-stone uppercase transition-colors hover:border-sale/50 hover:bg-sale/5 hover:text-sale">
                    Cancel order
                  </button>
                )}
              </div>
            )}
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <div className="lux-card-dark p-6 sm:p-8">
              <div className="grain absolute inset-0" aria-hidden="true" />
              <p className="eyebrow relative flex items-center gap-3 text-gold-light"><span aria-hidden="true" className="gold-rule" />Order</p>
              <h2 className="relative mt-3 font-display text-2xl">Summary</h2>
              <dl className="relative mt-6 space-y-3 text-[14px]">
                <div className="flex justify-between"><dt className="text-ivory/60">Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
                {order.saleDiscount > 0 && <div className="flex justify-between text-gold-light"><dt>Sale savings</dt><dd>−{formatPrice(order.saleDiscount)}</dd></div>}
                {order.couponDiscount > 0 && <div className="flex justify-between text-gold-light"><dt>Code {order.couponCode}</dt><dd>−{formatPrice(order.couponDiscount)}</dd></div>}
                <div className="flex justify-between">
                  <dt className="text-ivory/60">Shipping{order.shippingMethod === 'express' ? ' (express)' : ''}</dt>
                  <dd>{order.shippingPrice === 0 ? 'Complimentary' : formatPrice(order.shippingPrice)}</dd>
                </div>
                <div className="!mt-5 flex items-baseline justify-between rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-4">
                  <dt className="text-[12px] tracking-[0.2em] text-ivory/70 uppercase">Total</dt>
                  <dd className="lux-gold-text font-display text-3xl tabular-nums">{formatPrice(order.totalPrice)}</dd>
                </div>
              </dl>
            </div>

            <div className="lux-card p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="lux-icon h-10 w-10">
                  <Wallet size={17} strokeWidth={1.4} />
                </span>
                <h2 className="text-[11px] tracking-[0.2em] text-gold-deep uppercase">Payment</h2>
              </div>
              <p className="mt-4 text-[14px]">{PAYMENT_LABELS[order.paymentMethod] ?? 'Pay on delivery'}</p>
              <p className={`mt-2 inline-flex rounded-full px-3 py-1 text-[12px] font-medium ${order.paymentStatus === 'paid' ? 'bg-[#dcefe2] text-success' : order.paymentStatus === 'failed' ? 'bg-[#f6dcdc] text-sale' : 'bg-[#efe9df] text-stone'}`}>
                {PAYMENT_STATUS[order.paymentStatus]}
                {order.payment?.paidAt && ` · ${formatDateTime(order.payment.paidAt)}`}
              </p>
            </div>

            <div className="lux-card p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="lux-icon h-10 w-10">
                  <MapPin size={17} strokeWidth={1.4} />
                </span>
                <h2 className="text-[11px] tracking-[0.2em] text-gold-deep uppercase">Shipping to</h2>
              </div>
              <address className="mt-4 text-[14px] leading-relaxed text-stone not-italic">
                <span className="text-ink">{a.fullName}</span><br />
                {a.line1}<br />
                {a.line2 && <>{a.line2}<br /></>}
                {a.city}{a.state ? `, ${a.state}` : ''} {a.postalCode}<br />
                {a.country}<br />
                {a.phone}
                {order.email && <><br />{order.email}</>}
              </address>
              {order.notes && <p className="mt-4 border-t border-[#f1e8da] pt-4 text-[13px] text-stone italic">“{order.notes}”</p>}
            </div>
            <Button to="/account/orders" variant="outline" className="w-full">All orders</Button>
          </aside>
        </div>
      </section>
    </>
  )
}
