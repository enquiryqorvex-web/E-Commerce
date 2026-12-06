import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CalendarClock, IndianRupee, Mail, Receipt, ShoppingBag, Users } from 'lucide-react'
import { adminApi } from '../../api/adminApi'
import useApi from '../../hooks/useApi'
import useDebounced from '../../hooks/useDebounced'
import { formatDate, formatPrice } from '../../utils/format'
import { Card, EmptyState, PageTitle, Pagination, SearchInput, Select, StatCard, StatusPill, TableSkeleton } from '../../components/admin/ui'

/** /admin/customers */
export default function Customers() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') ?? '')
  const q = useDebounced(search)
  const sort = params.get('sort') ?? 'newest'
  const page = Number(params.get('page') ?? 1)
  const list = useApi(() => adminApi.customers({ q: q || undefined, sort, page, limit: 20 }), [q, sort, page])

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  return (
    <>
      <PageTitle icon={Users} title="Customers" description={list.meta ? `${list.meta.total} customer account${list.meta.total === 1 ? '' : 's'}` : 'Customer accounts'} />
      <Card padded={false}>
        <div className="flex flex-wrap gap-3 border-b border-[#f1e8da] p-5">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setParam('q', v) }} placeholder="Search name or email…" className="min-w-56 flex-1" />
          <Select label="Sort" value={sort} onChange={(v) => setParam('sort', v === 'newest' ? '' : v)} options={[{ value: 'newest', label: 'Newest' }, { value: 'name', label: 'Name A–Z' }, { value: 'spent', label: 'Top spenders' }, { value: 'orders', label: 'Most orders' }]} />
        </div>
        {list.loading ? (
          <TableSkeleton />
        ) : list.error ? (
          <p role="alert" className="p-6 text-sale">{list.error}</p>
        ) : list.data.length === 0 ? (
          <EmptyState icon={Users} title="No customers found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <thead className="text-[12px] text-stone">
                <tr className="border-b border-[#f1e8da]"><th className="px-6 py-3.5 font-normal">Customer</th><th className="px-6 py-3.5 font-normal">Location</th><th className="px-6 py-3.5 font-normal">Joined</th><th className="px-6 py-3.5 text-right font-normal">Orders</th><th className="px-6 py-3.5 text-right font-normal">Spent</th><th className="px-6 py-3.5 font-normal">Last order</th></tr>
              </thead>
              <tbody className="divide-y divide-[#f1e8da]">
                {list.data.map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-[#fbf4e8]">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold-light/60 to-gold/40 font-display text-[13px] text-espresso ring-1 ring-gold/40" aria-hidden="true">{c.name[0]?.toUpperCase()}</span>
                        <div><Link to={`/admin/customers/${c.id}`} className="font-medium transition-colors hover:text-gold-deep">{c.name}</Link><span className="block text-[11px] text-stone">{c.email}</span></div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-stone">{[c.city, c.country].filter(Boolean).join(', ') || '—'}</td>
                    <td className="px-6 py-3.5 text-stone">{formatDate(c.createdAt)}</td>
                    <td className="px-6 py-3.5 text-right tabular-nums">{c.orderCount}</td>
                    <td className="px-6 py-3.5 text-right tabular-nums">{formatPrice(c.totalSpent)}</td>
                    <td className="px-6 py-3.5 text-stone">{c.lastOrderAt ? formatDate(c.lastOrderAt) : '—'}</td>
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

/** /admin/customers/:id — summary & order history (contact details are masked by the API). */
export function CustomerDetail() {
  const { id } = useParams()
  const { data, loading, error } = useApi(() => adminApi.customer(id), [id])

  if (loading) return <p className="text-stone" role="status">Loading customer…</p>
  if (error) return <p role="alert" className="text-sale">{error}</p>
  const { customer, stats, orders } = data

  return (
    <>
      <PageTitle back={{ to: '/admin/customers', label: 'Customers' }} icon={Users} title={customer.name} description={`Customer since ${formatDate(customer.memberSince)}`} />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ShoppingBag} label="Orders" value={stats.orderCount} />
        <StatCard icon={IndianRupee} label="Total spent" value={formatPrice(stats.totalSpent)} dark />
        <StatCard icon={Receipt} label="Average order" value={formatPrice(stats.averageOrderValue)} />
        <StatCard icon={CalendarClock} label="Last order" value={stats.lastOrderAt ? formatDate(stats.lastOrderAt) : '—'} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card title="Contact" icon={Mail}>
          <dl className="space-y-3 text-[13px]">
            <div><dt className="text-[12px] text-stone">Email</dt><dd className="mt-0.5 font-medium">{customer.email}</dd></div>
            <div><dt className="text-[12px] text-stone">Phone</dt><dd className="mt-0.5 font-medium">{customer.phone || '—'}</dd></div>
            <div><dt className="text-[12px] text-stone">Location</dt><dd className="mt-0.5 font-medium">{customer.location || '—'}</dd></div>
          </dl>
          <p className="mt-5 border-t border-gold/20 pt-4 text-[12px] text-taupe">Phone numbers are masked and street addresses hidden. Full delivery details are available on each order.</p>
        </Card>

        <Card title="Order history" className="xl:col-span-2" padded={false}>
          {orders.length === 0 ? (
            <p className="p-8 text-center text-[13px] text-stone">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[13px]">
                <thead className="text-[12px] text-stone">
                  <tr className="border-b border-[#f1e8da]"><th className="px-6 py-3.5 font-normal">Order</th><th className="px-6 py-3.5 font-normal">Placed</th><th className="px-6 py-3.5 font-normal">Items</th><th className="px-6 py-3.5 font-normal">Status</th><th className="px-6 py-3.5 text-right font-normal">Total</th></tr>
                </thead>
                <tbody className="divide-y divide-[#f1e8da]">
                  {orders.map((o) => (
                    <tr key={o.id} className="transition-colors hover:bg-[#fbf4e8]">
                      <td className="px-6 py-3.5"><Link to={`/admin/orders/${o.id}`} className="font-medium transition-colors hover:text-gold-deep">{o.orderNumber}</Link></td>
                      <td className="px-6 py-3.5 text-stone">{formatDate(o.createdAt)}</td>
                      <td className="px-6 py-3.5 tabular-nums">{o.itemCount}</td>
                      <td className="px-6 py-3.5"><StatusPill status={o.status} /></td>
                      <td className="px-6 py-3.5 text-right tabular-nums">{formatPrice(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  )
}
