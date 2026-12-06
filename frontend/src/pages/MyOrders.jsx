import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRight, Package } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import { editorial } from '../data/images'
import Button from '../components/ui/Button'
import OrderStatusBadge from '../components/order/OrderStatusBadge'
import { ordersApi } from '../api/endpoints'
import { toApiError } from '../api/client'
import { sizedImage } from '../api/normalize'
import { formatDate, formatPrice } from '../utils/format'

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
]

/** /account/orders — the signed-in customer's orders. */
export default function MyOrders() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const [state, setState] = useState({ status: 'loading', orders: [], error: '' })

  useEffect(() => {
    let cancelled = false
    ordersApi
      .list({ limit: 50, ...(status ? { status } : {}) })
      .then(({ data }) => !cancelled && setState({ status: 'ready', orders: data, error: '' }))
      .catch((err) => !cancelled && setState({ status: 'error', orders: [], error: toApiError(err).message }))
    return () => {
      cancelled = true
    }
  }, [status])

  return (
    <>
      <PageHeader title="My Orders" eyebrow="My Account" image={editorial.essentials} crumbs={[{ label: 'Account', to: '/account' }, { label: 'Orders' }]}>
        <nav aria-label="Filter orders by status" className="no-scrollbar -mx-4 mt-8 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex gap-2">
            {FILTERS.map((f) => (
              <li key={f.label} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={status === f.value}
                  onClick={() => {
                    setState((s) => ({ ...s, status: 'loading' }))
                    setParams(f.value ? { status: f.value } : {}, { replace: true })
                  }}
                  className={`rounded-full border px-4 py-2 text-[11px] font-medium tracking-[0.16em] uppercase transition-colors ${
                    status === f.value
                      ? 'border-transparent bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] text-espresso shadow-[0_8px_18px_-8px_rgb(212_163_92/0.9)]'
                      : 'border-white/15 bg-white/10 text-ivory/80 backdrop-blur-sm hover:border-gold-light/50 hover:text-gold-light'
                  }`}
                >
                  {f.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </PageHeader>

      <section className="container-luxe py-10 lg:py-14">
        {state.status === 'loading' && (
          <div className="space-y-4" role="status" aria-label="Loading orders">
            {[0, 1, 2].map((i) => (
              <div key={i} className="store-skeleton h-28 rounded-[22px]" />
            ))}
          </div>
        )}
        {state.status === 'error' && <p role="alert" className="rounded-2xl border border-sale/25 bg-sale/5 px-5 py-4 text-sale">{state.error}</p>}
        {state.status === 'ready' && state.orders.length === 0 && (
          <div className="lux-card mx-auto flex max-w-2xl flex-col items-center px-6 py-16 text-center">
            <span className="lux-icon h-20 w-20">
              <Package size={32} strokeWidth={1.1} />
            </span>
            <p className="mt-7 font-display text-3xl">{status ? `No ${status} orders.` : 'No orders yet.'}</p>
            <p className="mt-3 text-stone">When you place an order, you can track it here.</p>
            <Button to="/shop/new" variant="gold" className="mt-9">Discover new arrivals</Button>
          </div>
        )}
        {state.status === 'ready' && state.orders.length > 0 && (
          <ul className="space-y-4">
            {state.orders.map((o) => (
              <li key={o.id}>
                <Link
                  to={`/account/orders/${o.id}`}
                  className="lux-card group flex flex-col gap-5 p-4 transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-0.5 hover:border-[#ecd3a6] hover:shadow-[0_24px_50px_-28px_rgb(80_55_25/0.6)] sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="flex -space-x-4">
                    {o.items.slice(0, 3).map((item, i) => (
                      <div key={i} className="h-20 w-16 overflow-hidden rounded-2xl border-2 border-white bg-sand shadow-[0_8px_18px_-12px_rgb(80_55_25/0.6)]">
                        <img src={sizedImage(item.image, 128, 160)} alt="" className="h-full w-full object-cover" />
                      </div>
                    ))}
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-medium">{o.orderNumber}</span>
                      <OrderStatusBadge status={o.status} />
                      {o.paymentMethod === 'razorpay' && o.paymentStatus !== 'paid' && o.status === 'pending' && (
                        <span className="rounded-full bg-sale/10 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-sale">Payment pending</span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[13px] text-stone">
                      Placed {formatDate(o.createdAt)} · {o.items.reduce((s, i) => s + i.quantity, 0)} item(s)
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-[#f1e8da] pt-4 sm:justify-end sm:border-t-0 sm:pt-0">
                    <span className="font-display text-xl tabular-nums">{formatPrice(o.totalPrice)}</span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5efe5] text-gold-deep transition-colors group-hover:bg-gradient-to-r group-hover:from-[#f0d6a4] group-hover:to-[#d4a35c] group-hover:text-espresso">
                      <ChevronRight size={17} strokeWidth={1.5} className="transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
