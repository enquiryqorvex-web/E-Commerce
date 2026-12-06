import { Check, X } from 'lucide-react'
import { formatDateTime } from '../../utils/format'

const STEPS = [
  { status: 'pending', label: 'Order placed' },
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'processing', label: 'Processing' },
  { status: 'shipped', label: 'Shipped' },
  { status: 'delivered', label: 'Delivered' },
]

/** Visual status timeline built from the order's statusHistory. */
export default function OrderTracker({ order }) {
  const history = order.statusHistory?.length
    ? order.statusHistory
    : [{ status: order.status, at: order.createdAt, note: '' }] // orders created before tracking existed
  const reached = new Map(history.map((h) => [h.status, h]))
  // Every order was placed at createdAt, even if it predates status tracking
  if (!reached.has('pending')) reached.set('pending', { status: 'pending', at: order.createdAt, note: '' })
  const cancelled = order.status === 'cancelled'
  const currentIndex = STEPS.findIndex((s) => s.status === order.status)
  const lastReached = Math.max(...STEPS.map((s, i) => (reached.has(s.status) ? i : -1)), currentIndex)
  const isDone = (step, i) => i <= lastReached && !(cancelled && !reached.has(step.status))
  // How far the gold progress bar runs (the last step that's done)
  const fillIndex = Math.max(0, ...STEPS.map((s, i) => (isDone(s, i) ? i : 0)))

  return (
    <div>
      <div className="relative">
        {/* Rounded gold progress track (desktop) — runs between the first and last step dots */}
        <div aria-hidden="true" className="absolute top-[16px] right-[10%] left-[10%] hidden h-1.5 overflow-hidden rounded-full bg-[#efe4d2] sm:block">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] transition-[width] duration-700 ease-[var(--ease-luxe)]"
            style={{ width: `${(fillIndex / (STEPS.length - 1)) * 100}%` }}
          />
        </div>

        <ol className="relative grid gap-6 sm:grid-cols-5 sm:gap-0" aria-label="Order progress">
          {STEPS.map((step, i) => {
            const done = isDone(step, i)
            const current = order.status === step.status
            const event = reached.get(step.status)
            return (
              <li key={step.status} className="relative flex gap-4 sm:flex-col sm:items-center sm:gap-3 sm:text-center" aria-current={current ? 'step' : undefined}>
                {i > 0 && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 left-[16px] -mt-6 h-6 w-1 rounded-full sm:hidden ${done ? 'bg-gradient-to-b from-[#f0d6a4] to-[#d4a35c]' : 'bg-[#efe4d2]'}`}
                  />
                )}
                <span
                  className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold transition-colors ${
                    done
                      ? 'bg-gradient-to-br from-[#f0d6a4] to-[#d4a35c] text-espresso shadow-[0_8px_18px_-8px_rgb(212_163_92/0.9)]'
                      : 'border border-[#eadfcd] bg-white text-stone'
                  } ${current && !cancelled ? 'ring-4 ring-[#d4a35c]/20' : ''}`}
                >
                  {done ? <Check size={15} strokeWidth={2.25} /> : i + 1}
                </span>
                <span className="pt-1.5 sm:pt-0">
                  <span className={`block text-[12px] font-medium tracking-[0.1em] uppercase ${done ? 'text-ink' : 'text-stone'}`}>{step.label}</span>
                  {event && <span className="mt-1 block text-[11px] text-stone">{formatDateTime(event.at)}</span>}
                </span>
              </li>
            )
          })}
        </ol>
      </div>

      {cancelled && (
        <div className="mt-8 flex items-start gap-3 rounded-2xl border border-sale/20 bg-[#f6dcdc]/50 px-4 py-3 text-[13px]">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f6dcdc] text-sale">
            <X size={14} strokeWidth={2} />
          </span>
          <div>
            <p className="font-medium text-sale">Cancelled {order.cancelledAt ? `· ${formatDateTime(order.cancelledAt)}` : ''}</p>
            <p className="mt-0.5 text-stone">{reached.get('cancelled')?.note}</p>
          </div>
        </div>
      )}
    </div>
  )
}
