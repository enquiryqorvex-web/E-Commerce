import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ClipboardList, MapPin, Package, Receipt, Route, Truck, UserRound } from 'lucide-react'
import { adminApi } from '../../api/adminApi'
import { toApiError } from '../../api/client'
import { sizedImage } from '../../api/normalize'
import useApi from '../../hooks/useApi'
import { useStore } from '../../context/store-context'
import { useCatalog } from '../../context/catalog-context'
import { formatDateTime, formatPrice } from '../../utils/format'
import OrderTracker from '../../components/order/OrderTracker'
import { AdminButton, Card, ConfirmDialog, PageTitle, StatusPill } from '../../components/admin/ui'

/** Mirrors the server workflow (the API enforces it). */
const NEXT = { pending: ['confirmed'], confirmed: ['processing'], processing: ['shipped'], shipped: ['delivered'], delivered: [], cancelled: [] }
const LABELS = { confirmed: 'Confirm order', processing: 'Start processing', shipped: 'Mark as shipped', delivered: 'Mark as delivered' }
const CANCELLABLE = ['pending', 'confirmed', 'processing']

/** /admin/orders/:id — details, timeline and fulfilment actions. */
export default function AdminOrderDetail() {
  const { id } = useParams()
  const { notify } = useStore()
  const catalog = useCatalog()
  const { data: order, loading, error, setData } = useApi(() => adminApi.order(id), [id])
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState('')
  const [confirm, setConfirm] = useState(null) // { status } | { cancel: true }

  if (loading) return <p className="text-stone" role="status">Loading order…</p>
  if (error) return <p role="alert" className="text-sale">{error}</p>

  const awaitingOnlinePayment = order.paymentMethod === 'razorpay' && order.paymentStatus !== 'paid'
  const next = NEXT[order.status]

  const run = async () => {
    const action = confirm
    setBusy(action.cancel ? 'cancel' : action.status)
    try {
      const { data } = action.cancel
        ? await adminApi.cancelOrder(order.id, note.trim() || 'Cancelled by AVENZA')
        : await adminApi.updateOrderStatus(order.id, action.status, note.trim() || undefined)
      setData({ ...data, user: order.user })
      setNote('')
      notify(action.cancel ? `Order ${order.orderNumber} cancelled — stock returned` : `Order marked ${action.status}`)
      if (action.cancel) catalog.refresh()
    } catch (err) {
      notify(toApiError(err).message, 'error')
    } finally {
      setBusy('')
      setConfirm(null)
    }
  }

  const a = order.shippingAddress

  return (
    <>
      <PageTitle back={{ to: '/admin/orders', label: 'Orders' }} icon={ClipboardList} title={`#${order.orderNumber}`} description={`Placed ${formatDateTime(order.createdAt)}`} aside={<StatusPill status={order.status} />} />

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card title="Progress" icon={Route}><OrderTracker order={order} /></Card>

          <Card title="Fulfilment" icon={Truck}>
            {order.status === 'delivered' || order.status === 'cancelled' ? (
              <p className="text-[14px] text-stone">This order is {order.status}. No further actions are available.</p>
            ) : (
              <>
                {awaitingOnlinePayment && (
                  <p className="mb-4 rounded-xl border border-[#f0d9b0] bg-[#fbf0dc] px-4 py-3 text-[13px]">Awaiting online payment — the order can’t progress until the payment is verified.</p>
                )}
                <label htmlFor="status-note" className="mb-1.5 block text-[13px] font-medium text-stone">Note for the timeline (optional)</label>
                <input id="status-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. Shipped via DHL, tracking 123…" className="w-full rounded-xl border border-[#eadfcd] bg-white/90 px-3.5 py-2.5 text-[14px] transition-[border-color,box-shadow] placeholder:text-stone/70 focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none" />
                <div className="mt-4 flex flex-wrap gap-3">
                  {next.map((status) => (
                    <AdminButton key={status} onClick={() => setConfirm({ status })} disabled={!!busy || awaitingOnlinePayment}>
                      {LABELS[status]}
                    </AdminButton>
                  ))}
                  {CANCELLABLE.includes(order.status) && (
                    <AdminButton variant="outline" className="hover:!border-sale hover:text-sale" onClick={() => setConfirm({ cancel: true })} disabled={!!busy}>
                      Cancel order
                    </AdminButton>
                  )}
                </div>
                {order.paymentMethod === 'cod' && next.includes('delivered') && (
                  <p className="mt-3 text-[12px] text-stone">Marking a cash-on-delivery order as delivered records the payment as collected.</p>
                )}
              </>
            )}
          </Card>

          <Card title={`Items (${order.items.reduce((s, i) => s + i.quantity, 0)})`} icon={Package} padded={false}>
            <ul className="divide-y divide-[#f1e8da]">
              {order.items.map((item, i) => (
                <li key={i} className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-[#fbf4e8]">
                  <img src={sizedImage(item.image, 100, 125)} alt="" className="h-16 w-12 shrink-0 rounded-lg object-cover ring-1 ring-gold/25" />
                  <div className="min-w-0 flex-1 text-[13px]">
                    <p className="font-medium">{item.name}</p>
                    <p className="text-stone">{item.color} · Size {item.size} · {formatPrice(item.price)} × {item.quantity}</p>
                  </div>
                  <p className="text-[14px] tabular-nums">{formatPrice(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Summary" icon={Receipt}>
            <dl className="space-y-2.5 text-[13px]">
              <div className="flex justify-between"><dt className="text-stone">Subtotal</dt><dd>{formatPrice(order.subtotal ?? order.itemsPrice)}</dd></div>
              {order.saleDiscount > 0 && <div className="flex justify-between text-sale"><dt>Sale savings</dt><dd>−{formatPrice(order.saleDiscount)}</dd></div>}
              {order.couponDiscount > 0 && <div className="flex justify-between text-sale"><dt>Code {order.couponCode}</dt><dd>−{formatPrice(order.couponDiscount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-stone">Shipping ({order.shippingMethod})</dt><dd>{order.shippingPrice ? formatPrice(order.shippingPrice) : 'Free'}</dd></div>
              <div className="mt-4 flex items-baseline justify-between rounded-2xl bg-[#1c1510] px-5 py-4 text-ivory shadow-[0_16px_30px_-20px_rgb(30_24_20/0.8)]"><dt className="text-[13px] text-ivory/70">Total</dt><dd className="font-display text-2xl text-gold-light tabular-nums">{formatPrice(order.totalPrice)}</dd></div>
            </dl>
            <p className="mt-4 text-[12px] text-stone">
              {order.paymentMethod === 'razorpay' ? 'Razorpay' : 'Cash on delivery'} ·{' '}
              <span className={order.paymentStatus === 'paid' ? 'text-success' : ''}>{order.paymentStatus}</span>
              {order.payment?.providerPaymentId && <span className="block">Payment ID {order.payment.providerPaymentId}</span>}
            </p>
          </Card>

          <Card title="Customer" icon={UserRound}>
            {order.user ? (
              <Link to={`/admin/customers/${order.user.id ?? order.user._id}`} className="text-[14px] font-medium transition-colors hover:text-gold-deep hover:underline">{order.user.name}</Link>
            ) : (
              <p className="text-[14px]">Deleted account</p>
            )}
            <p className="text-[13px] text-stone">{order.email || order.user?.email}</p>
          </Card>

          <Card title="Ship to" icon={MapPin}>
            <address className="text-[13px] leading-relaxed text-stone not-italic">
              <span className="text-ink">{a.fullName}</span><br />{a.line1}<br />{a.line2 && <>{a.line2}<br /></>}{a.city}{a.state ? `, ${a.state}` : ''} {a.postalCode}<br />{a.country}<br />{a.phone}
            </address>
            {order.notes && <p className="mt-3 rounded-xl bg-[#fbf0dc] px-3.5 py-2.5 text-[13px] italic">“{order.notes}”</p>}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.cancel ? `Cancel ${order.orderNumber}?` : `${LABELS[confirm?.status] ?? ''}?`}
        tone={confirm?.cancel ? 'danger' : 'neutral'}
        confirmLabel={confirm?.cancel ? 'Cancel order' : 'Confirm'}
        busy={!!busy}
        onConfirm={run}
        onCancel={() => setConfirm(null)}
      >
        {confirm?.cancel
          ? `The items go back into stock and any discount code is released.${order.paymentStatus === 'paid' ? ' The customer has paid — a refund must be issued.' : ''}`
          : `The order moves to “${confirm?.status}” and the customer will see the update in their order tracking.`}
      </ConfirmDialog>
    </>
  )
}
