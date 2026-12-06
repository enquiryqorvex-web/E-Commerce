import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { adminApi } from '../../api/adminApi'
import useApi from '../../hooks/useApi'
import useDebounced from '../../hooks/useDebounced'
import { formatDateTime, formatPrice } from '../../utils/format'
import { Card, EmptyState, FilterPills, PageTitle, Pagination, SearchInput, Select, StatusPill, TableSkeleton } from '../../components/admin/ui'

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']
const PAYMENT = { unpaid: 'Unpaid', paid: 'Paid', failed: 'Failed', refunded: 'Refunded' }

/** /admin/orders — every order with search, filters and date range. */
export default function Orders() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') ?? '')
  const q = useDebounced(search)
  const get = (k) => params.get(k) ?? ''
  const page = Number(get('page') || 1)

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  const filters = { status: get('status'), paymentStatus: get('paymentStatus'), paymentMethod: get('paymentMethod'), from: get('from'), to: get('to'), sort: get('sort') }
  const list = useApi(
    () => adminApi.orders({ q: q || undefined, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), page, limit: 20 }),
    [q, filters.status, filters.paymentStatus, filters.paymentMethod, filters.from, filters.to, filters.sort, page],
  )
  const hasFilters = q || Object.values(filters).some(Boolean)

  return (
    <>
      <PageTitle icon={ShoppingBag} title="Orders" description={list.meta ? `${list.meta.total} order${list.meta.total === 1 ? '' : 's'}${hasFilters ? ' match your filters' : ''}` : 'Manage and fulfil orders'} />

      <div className="mb-5">
        <FilterPills label="Filter by status" value={filters.status} onChange={(s) => setParam('status', s)} options={['', ...STATUSES].map((s) => [s, s || 'All'])} />
      </div>

      <Card padded={false}>
        <div className="flex flex-wrap items-end gap-3 border-b border-[#f1e8da] p-5">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setParam('q', v) }} placeholder="Order number, customer name or email…" className="min-w-64 flex-1" />
          <Select label="Payment status" value={filters.paymentStatus} onChange={(v) => setParam('paymentStatus', v)} options={[{ value: '', label: 'Any payment' }, ...Object.entries(PAYMENT).map(([value, label]) => ({ value, label }))]} />
          <Select label="Payment method" value={filters.paymentMethod} onChange={(v) => setParam('paymentMethod', v)} options={[{ value: '', label: 'Any method' }, { value: 'cod', label: 'Cash on delivery' }, { value: 'razorpay', label: 'Razorpay' }]} />
          <label className="flex flex-col text-[12px] font-medium text-stone">
            From
            <input type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => setParam('from', e.target.value)} className="mt-1 rounded-xl border border-[#eadfcd] bg-white/90 px-3 py-2 text-[13px] text-ink focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none" />
          </label>
          <label className="flex flex-col text-[12px] font-medium text-stone">
            To
            <input type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => setParam('to', e.target.value)} className="mt-1 rounded-xl border border-[#eadfcd] bg-white/90 px-3 py-2 text-[13px] text-ink focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none" />
          </label>
          <Select label="Sort" value={filters.sort} onChange={(v) => setParam('sort', v)} options={[{ value: '', label: 'Newest first' }, { value: 'oldest', label: 'Oldest first' }, { value: 'total-desc', label: 'Highest total' }, { value: 'total-asc', label: 'Lowest total' }]} />
          {hasFilters && (
            <button type="button" onClick={() => { setSearch(''); setParams({}, { replace: true }) }} className="py-2.5 text-[12px] underline underline-offset-4 hover:text-sale">
              Clear filters
            </button>
          )}
        </div>

        {list.loading ? (
          <TableSkeleton />
        ) : list.error ? (
          <p role="alert" className="p-6 text-sale">{list.error}</p>
        ) : list.data.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="No orders found">{hasFilters ? 'Try removing a filter.' : 'Orders will appear here as customers check out.'}</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[13px]">
              <thead className="text-[12px] text-stone">
                <tr className="border-b border-[#f1e8da]"><th className="px-6 py-3.5 font-normal">Order</th><th className="px-6 py-3.5 font-normal">Customer</th><th className="px-6 py-3.5 font-normal">Placed</th><th className="px-6 py-3.5 font-normal">Items</th><th className="px-6 py-3.5 font-normal">Payment</th><th className="px-6 py-3.5 font-normal">Status</th><th className="px-6 py-3.5 text-right font-normal">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-[#f1e8da]">
                {list.data.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-[#fbf4e8]">
                    <td className="px-6 py-3.5"><Link to={`/admin/orders/${o.id}`} className="font-medium transition-colors hover:text-gold-deep">{o.orderNumber}</Link></td>
                    <td className="px-6 py-3.5">{o.user?.name ?? o.shippingAddress.fullName}<span className="block text-[11px] text-stone">{o.user?.email ?? o.email}</span></td>
                    <td className="px-6 py-3.5 text-stone">{formatDateTime(o.createdAt)}</td>
                    <td className="px-6 py-3.5 tabular-nums">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                    <td className="px-6 py-3.5">
                      <span className={o.paymentStatus === 'paid' ? 'text-success' : o.paymentStatus === 'failed' ? 'text-sale' : 'text-stone'}>{PAYMENT[o.paymentStatus]}</span>
                      <span className="block text-[11px] text-stone">{o.paymentMethod === 'razorpay' ? 'Razorpay' : 'Cash on delivery'}</span>
                    </td>
                    <td className="px-6 py-3.5"><StatusPill status={o.status} /></td>
                    <td className="px-6 py-3.5 text-right tabular-nums">{formatPrice(o.totalPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={list.meta} onPage={(p) => setParam('page', String(p))} />
      </Card>
    </>
  )
}
