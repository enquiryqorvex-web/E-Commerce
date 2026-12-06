import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Boxes, Check, RotateCcw } from 'lucide-react'
import { adminApi } from '../../api/adminApi'
import { toApiError } from '../../api/client'
import { sizedImage } from '../../api/normalize'
import useApi from '../../hooks/useApi'
import useDebounced from '../../hooks/useDebounced'
import { useStore } from '../../context/store-context'
import { useCatalog } from '../../context/catalog-context'
import { AdminButton, Card, EmptyState, FilterPills, PageTitle, Pagination, SearchInput, StockBadge, TableSkeleton } from '../../components/admin/ui'

/** One product row with editable per-size quantities. */
function StockRow({ product, threshold, onSaved }) {
  const { notify } = useStore()
  const original = Object.fromEntries(product.stock.map((s) => [s.size, s.quantity]))
  const [draft, setDraft] = useState(() => Object.fromEntries(product.stock.map((s) => [s.size, String(s.quantity)])))
  const [saving, setSaving] = useState(false)

  const dirty = product.stock.some((s) => String(original[s.size]) !== draft[s.size])
  const invalid = Object.values(draft).some((v) => !/^\d+$/.test(v))

  const save = async () => {
    if (invalid) return notify('Quantities must be whole numbers (0 or more)', 'error')
    setSaving(true)
    try {
      const changed = product.stock.filter((s) => String(original[s.size]) !== draft[s.size]).map((s) => ({ size: s.size, quantity: Number(draft[s.size]) }))
      const { data } = await adminApi.updateStock(product.id, changed)
      notify(`Stock updated for ${product.name} (${data.totalStock} units)`)
      onSaved()
    } catch (err) {
      notify(toApiError(err).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <tr className={dirty ? 'bg-[#fbf0dc] shadow-[inset_3px_0_0_#d4a35c]' : 'transition-colors hover:bg-[#fbf4e8]'}>
      <td className="px-6 py-3.5">
        <div className="flex items-center gap-3">
          <img src={sizedImage(product.image, 80, 100)} alt="" className="h-12 w-10 shrink-0 rounded-lg object-cover ring-1 ring-gold/25" />
          <div className="min-w-0">
            <Link to={`/admin/products/${product.id}`} className="font-medium transition-colors hover:text-gold-deep">{product.name}</Link>
            <div className="mt-1"><StockBadge status={product.stockStatus} quantity={product.totalStock} /></div>
          </div>
        </div>
      </td>
      <td className="px-6 py-3.5">
        <div className="flex flex-wrap gap-2">
          {product.stock.map((s) => {
            const value = draft[s.size]
            const n = Number(value)
            const state = !/^\d+$/.test(value) ? 'invalid' : n === 0 ? 'out' : n <= threshold ? 'low' : 'ok'
            return (
              <label key={s.size} className="flex flex-col items-center gap-1">
                <span className="text-[10px] tracking-[0.1em] text-stone uppercase">{s.size}</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={value}
                  onChange={(e) => setDraft((d) => ({ ...d, [s.size]: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && dirty && save()}
                  aria-label={`${product.name} size ${s.size} stock`}
                  aria-invalid={state === 'invalid'}
                  className={`w-16 rounded-lg border px-2 py-1.5 text-center text-[13px] tabular-nums focus:outline-none ${
                    state === 'invalid' ? 'border-sale' : state === 'out' ? 'border-sale/40 bg-sale/[0.04] text-sale' : state === 'low' ? 'border-bronze/50 bg-[#f4e3c7]/40' : 'border-[#eadfcd] focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)]'
                  }`}
                />
              </label>
            )
          })}
        </div>
      </td>
      <td className="px-6 py-3.5 text-right">
        <div className="flex justify-end gap-1">
          {dirty && (
            <AdminButton variant="ghost" onClick={() => setDraft(Object.fromEntries(product.stock.map((s) => [s.size, String(s.quantity)])))} aria-label={`Reset ${product.name}`}>
              <RotateCcw size={14} />
            </AdminButton>
          )}
          <AdminButton onClick={save} disabled={!dirty || saving || invalid} aria-busy={saving}>
            <Check size={14} /> {saving ? 'Saving' : 'Save'}
          </AdminButton>
        </div>
      </td>
    </tr>
  )
}

/** /admin/inventory — stock per size with low / out-of-stock filters. */
export default function Inventory() {
  const catalog = useCatalog()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const q = useDebounced(search)
  const stock = params.get('stock') ?? ''
  const page = Number(params.get('page') ?? 1)

  const list = useApi(() => adminApi.products({ q: q || undefined, stock: stock || undefined, sort: 'stock-asc', page, limit: 20 }), [q, stock, page])
  const threshold = list.meta?.lowStockThreshold ?? 3

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  return (
    <>
      <PageTitle icon={Boxes} title="Inventory" description={`Edit quantities per size and press Save. Sizes with ${threshold} or fewer units are flagged as low stock.`} />
      <Card padded={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-[#f1e8da] p-5">
          <SearchInput value={search} onChange={setSearch} placeholder="Search products…" className="min-w-56 flex-1" />
          <FilterPills label="Stock filter" value={stock} onChange={(v) => setParam('stock', v)} options={[['', 'All'], ['low', 'Low stock'], ['out', 'Out of stock'], ['in', 'Healthy']]} />
        </div>
        {list.loading ? (
          <TableSkeleton />
        ) : list.error ? (
          <p role="alert" className="p-6 text-sale">{list.error}</p>
        ) : list.data.length === 0 ? (
          <EmptyState icon={Boxes} title={stock === 'out' ? 'Nothing is out of stock' : stock === 'low' ? 'No low-stock products' : 'No products found'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead className="text-[12px] text-stone">
                <tr className="border-b border-[#f1e8da]"><th className="px-6 py-3.5 font-normal">Product</th><th className="px-6 py-3.5 font-normal">Stock by size</th><th className="px-6 py-3.5"><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody className="divide-y divide-[#f1e8da]">
                {list.data.map((p) => (
                  <StockRow
                    key={`${p.id}-${p.stock.map((s) => s.quantity).join('-')}`}
                    product={p}
                    threshold={threshold}
                    onSaved={() => {
                      list.reload()
                      catalog.refresh()
                    }}
                  />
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
