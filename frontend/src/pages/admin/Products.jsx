import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Package, Pencil, Plus, Trash2 } from 'lucide-react'
import { adminApi } from '../../api/adminApi'
import { toApiError } from '../../api/client'
import { sizedImage } from '../../api/normalize'
import useApi from '../../hooks/useApi'
import useDebounced from '../../hooks/useDebounced'
import { useStore } from '../../context/store-context'
import { useCatalog } from '../../context/catalog-context'
import { formatPrice } from '../../utils/format'
import { Card, ConfirmDialog, EmptyState, GoldLink, PageTitle, Pagination, SearchInput, Select, StockBadge, TableSkeleton } from '../../components/admin/ui'

/** /admin/products — catalogue table with search, filters, edit and delete. */
export default function Products() {
  const { notify } = useStore()
  const catalog = useCatalog()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') ?? '')
  const q = useDebounced(search)
  const category = params.get('category') ?? ''
  const stock = params.get('stock') ?? ''
  const sort = params.get('sort') ?? 'newest'
  const page = Number(params.get('page') ?? 1)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  const categories = useApi(() => adminApi.categories(), [])
  const list = useApi(
    () => adminApi.products({ q: q || undefined, category: category || undefined, stock: stock || undefined, sort, page, limit: 15 }),
    [q, category, stock, sort, page],
  )

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await adminApi.deleteProduct(toDelete.id)
      notify(`${toDelete.name} deleted`)
      setToDelete(null)
      list.reload()
      catalog.refresh()
    } catch (err) {
      notify(toApiError(err).message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <PageTitle
        icon={Package}
        title="Products"
        description={list.meta ? `${list.meta.total} products in the catalogue` : 'Manage the catalogue'}
        actions={
          <GoldLink to="/admin/products/new">
            <Plus size={15} strokeWidth={2} /> Add product
          </GoldLink>
        }
      />

      <Card padded={false}>
        <div className="flex flex-wrap gap-3 border-b border-[#f1e8da] p-5">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setParam('q', v) }} placeholder="Search name, SKU or type…" className="min-w-56 flex-1" />
          <Select label="Category" value={category} onChange={(v) => setParam('category', v)} options={[{ value: '', label: 'All categories' }, ...(categories.data ?? []).map((c) => ({ value: c.slug, label: c.name }))]} />
          <Select label="Stock" value={stock} onChange={(v) => setParam('stock', v)} options={[{ value: '', label: 'Any stock' }, { value: 'in', label: 'In stock' }, { value: 'low', label: 'Low stock' }, { value: 'out', label: 'Out of stock' }]} />
          <Select label="Sort" value={sort} onChange={(v) => setParam('sort', v === 'newest' ? '' : v)} options={[{ value: 'newest', label: 'Newest' }, { value: 'name', label: 'Name A–Z' }, { value: 'price-asc', label: 'Price ↑' }, { value: 'price-desc', label: 'Price ↓' }, { value: 'stock-asc', label: 'Stock ↑' }, { value: 'stock-desc', label: 'Stock ↓' }]} />
        </div>

        {list.loading ? (
          <TableSkeleton />
        ) : list.error ? (
          <p role="alert" className="p-6 text-sale">{list.error}</p>
        ) : list.data.length === 0 ? (
          <EmptyState icon={Package} title="No products found">Try a different search or filter.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[13px]">
              <thead className="text-[12px] text-stone">
                <tr className="border-b border-[#f1e8da]">
                  <th className="px-6 py-3.5 font-normal">Product</th>
                  <th className="px-6 py-3.5 font-normal">Category</th>
                  <th className="px-6 py-3.5 text-right font-normal">Price</th>
                  <th className="px-6 py-3.5 font-normal">Stock</th>
                  <th className="px-6 py-3.5 text-right font-normal">Rating</th>
                  <th className="px-6 py-3.5 text-right font-normal"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1e8da]">
                {list.data.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-[#fbf4e8]">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <img src={sizedImage(p.image, 80, 100)} alt="" className="h-12 w-10 shrink-0 rounded-lg object-cover ring-1 ring-gold/25" />
                        <div className="min-w-0">
                          <Link to={`/admin/products/${p.id}`} className="font-medium transition-colors hover:text-gold-deep">{p.name}</Link>
                          <p className="text-[11px] text-stone">{p.sku || p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5">{p.category?.name ?? '—'}<span className="block text-[11px] text-stone capitalize">{p.subcategory}</span></td>
                    <td className="px-6 py-3.5 text-right tabular-nums">
                      {formatPrice(p.finalPrice)}
                      {p.discountPrice != null && <span className="block text-[11px] text-taupe line-through">{formatPrice(p.price)}</span>}
                    </td>
                    <td className="px-6 py-3.5"><StockBadge status={p.stockStatus} quantity={p.totalStock} /></td>
                    <td className="px-6 py-3.5 text-right tabular-nums text-stone">{p.rating ? `${p.rating.toFixed(1)} (${p.numReviews})` : '—'}</td>
                    <td className="px-6 py-3.5">
                      <div className="flex justify-end gap-1">
                        <Link to={`/admin/products/${p.id}`} aria-label={`Edit ${p.name}`} className="rounded-full p-2 text-stone transition-colors hover:bg-gold/10 hover:text-gold-deep"><Pencil size={15} strokeWidth={1.5} /></Link>
                        <button type="button" onClick={() => setToDelete(p)} aria-label={`Delete ${p.name}`} className="rounded-full p-2 text-stone hover:bg-sale/10 hover:text-sale"><Trash2 size={15} strokeWidth={1.5} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={list.meta} onPage={(p) => setParam('page', String(p))} />
      </Card>

      <ConfirmDialog open={!!toDelete} title={`Delete ${toDelete?.name}?`} confirmLabel="Delete product" busy={deleting} onConfirm={confirmDelete} onCancel={() => setToDelete(null)}>
        This permanently removes the product, its reviews, and removes it from customers’ bags and wishlists. Past orders keep their copy. This can’t be undone.
      </ConfirmDialog>
    </>
  )
}
