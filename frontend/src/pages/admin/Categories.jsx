import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FolderTree, Pencil, Plus, Trash2, X } from 'lucide-react'
import { adminApi } from '../../api/adminApi'
import { toApiError } from '../../api/client'
import useApi from '../../hooks/useApi'
import { useStore } from '../../context/store-context'
import { useCatalog } from '../../context/catalog-context'
import { AdminButton, Card, ConfirmDialog, EmptyState, Field, PageTitle, TableSkeleton } from '../../components/admin/ui'

const EMPTY = { name: '', description: '', image: '', sortOrder: '0', isActive: true }

function CategoryForm({ category, onClose, onSaved }) {
  const { notify } = useStore()
  const [values, setValues] = useState(category ? { name: category.name, description: category.description ?? '', image: category.image ?? '', sortOrder: String(category.sortOrder ?? 0), isActive: category.isActive } : EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k, v) => {
    setValues((s) => ({ ...s, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = async (e) => {
    e.preventDefault()
    if (values.name.trim().length < 2) return setErrors({ name: 'Name must be at least 2 characters' })
    if (!/^\d+$/.test(values.sortOrder)) return setErrors({ sortOrder: 'Use a whole number' })
    setSaving(true)
    const body = { name: values.name.trim(), description: values.description.trim(), image: values.image.trim(), sortOrder: Number(values.sortOrder), isActive: values.isActive }
    try {
      if (category) await adminApi.updateCategory(category.id, body)
      else await adminApi.createCategory(body)
      notify(category ? 'Category updated' : `${body.name} created`)
      onSaved()
    } catch (err) {
      const apiError = toApiError(err)
      setErrors(apiError.fields)
      if (!Object.keys(apiError.fields).length) setErrors({ name: apiError.message })
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="category-form-title">
      <motion.div className="absolute inset-0 bg-[#1c1510]/55 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.form onSubmit={submit} noValidate initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="relative w-full max-w-lg overflow-hidden rounded-[24px] bg-[#fffaf3] p-6 shadow-[0_40px_80px_-30px_rgb(30_24_20/0.6)] sm:p-8">
        <div className="flex items-start justify-between">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#f0d6a4] via-[#d4a35c] to-[#c38f4b]" />
          <h2 id="category-form-title" className="font-display text-3xl">{category ? 'Edit category' : 'New category'}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 transition-colors hover:bg-gold/10 hover:text-gold-deep"><X size={20} /></button>
        </div>
        <div className="mt-6 space-y-5">
          <Field id="c-name" label="Name" value={values.name} onChange={(e) => set('name', e.target.value)} error={errors.name} autoFocus />
          <Field id="c-description" label="Description" error={errors.description}>
            <textarea id="c-description" rows={3} value={values.description} onChange={(e) => set('description', e.target.value)} className="w-full rounded-xl border border-[#eadfcd] bg-white/90 px-3.5 py-2.5 text-[14px] transition-[border-color,box-shadow] placeholder:text-stone/70 focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none" />
          </Field>
          <Field id="c-image" label="Image URL (optional)" value={values.image} onChange={(e) => set('image', e.target.value)} error={errors.image} placeholder="https://…" />
          <div className="grid grid-cols-2 gap-5">
            <Field id="c-sort" label="Sort order" type="number" min="0" value={values.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} error={errors.sortOrder} />
            <label className="flex cursor-pointer items-end gap-3 pb-3 text-[14px]">
              <input type="checkbox" checked={values.isActive} onChange={(e) => set('isActive', e.target.checked)} className="h-4 w-4 accent-gold-deep" />
              Visible in store
            </label>
          </div>
        </div>
        <div className="mt-8 flex justify-end gap-3">
          <AdminButton variant="outline" onClick={onClose}>Cancel</AdminButton>
          <AdminButton type="submit" disabled={saving} aria-busy={saving}>{saving ? 'Saving…' : category ? 'Save changes' : 'Create category'}</AdminButton>
        </div>
      </motion.form>
    </div>
  )
}

/** /admin/categories */
export default function Categories() {
  const { notify } = useStore()
  const catalog = useCatalog()
  const list = useApi(() => adminApi.categories(), [])
  const [editing, setEditing] = useState(null) // null | 'new' | category
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await adminApi.deleteCategory(toDelete.id)
      notify(`${toDelete.name} deleted`)
      setToDelete(null)
      list.reload()
    } catch (err) {
      notify(toApiError(err).message, 'error')
      setToDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <PageTitle icon={FolderTree} title="Categories" description="Departments shown in the store navigation and filters." actions={<AdminButton onClick={() => setEditing('new')}><Plus size={15} /> New category</AdminButton>} />
      <Card padded={false}>
        {list.loading ? (
          <TableSkeleton rows={4} />
        ) : list.error ? (
          <p role="alert" className="p-6 text-sale">{list.error}</p>
        ) : list.data.length === 0 ? (
          <EmptyState icon={FolderTree} title="No categories yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead className="text-[12px] text-stone">
                <tr className="border-b border-[#f1e8da]"><th className="px-6 py-3.5 font-normal">Name</th><th className="px-6 py-3.5 font-normal">Slug</th><th className="px-6 py-3.5 text-right font-normal">Products</th><th className="px-6 py-3.5 font-normal">Visibility</th><th className="px-6 py-3.5 text-right font-normal">Order</th><th className="px-6 py-3.5"><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody className="divide-y divide-[#f1e8da]">
                {list.data.map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-[#fbf4e8]">
                    <td className="px-6 py-3.5"><span className="flex items-center gap-3 font-medium"><span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#f8ead2] to-[#efd6ac] text-[#9c6c2c]"><FolderTree size={14} strokeWidth={1.8} /></span>{c.name}</span>{c.description && <span className="block max-w-xs truncate text-[11px] text-stone">{c.description}</span>}</td>
                    <td className="px-6 py-3.5"><code className="rounded-md bg-[#f6ead6] px-2 py-0.5 text-[12px] text-[#8a5a1c]">/{c.slug}</code></td>
                    <td className="px-6 py-3.5 text-right tabular-nums">{c.productCount}</td>
                    <td className="px-6 py-3.5">{c.isActive ? <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcefe2] px-2.5 py-0.5 text-[12px] font-medium text-[#2f6b45]"><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />Visible</span> : <span className="inline-flex items-center gap-1.5 rounded-full bg-[#efe9df] px-2.5 py-0.5 text-[12px] font-medium text-stone"><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-stone/40" />Hidden</span>}</td>
                    <td className="px-6 py-3.5 text-right tabular-nums text-stone">{c.sortOrder}</td>
                    <td className="px-6 py-3.5">
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`} className="rounded-full p-2 text-stone transition-colors hover:bg-gold/10 hover:text-gold-deep"><Pencil size={15} /></button>
                        <button type="button" onClick={() => setToDelete(c)} aria-label={`Delete ${c.name}`} className="rounded-full p-2 text-stone hover:bg-sale/10 hover:text-sale"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <AnimatePresence>
        {editing && (
          <CategoryForm
            category={editing === 'new' ? null : editing}
            onClose={() => setEditing(null)}
            onSaved={() => {
              setEditing(null)
              list.reload()
              catalog.refresh()
            }}
          />
        )}
      </AnimatePresence>

      <ConfirmDialog open={!!toDelete} title={`Delete ${toDelete?.name}?`} confirmLabel="Delete category" busy={deleting} onConfirm={confirmDelete} onCancel={() => setToDelete(null)}>
        {toDelete?.productCount
          ? `This category still has ${toDelete.productCount} product${toDelete.productCount === 1 ? '' : 's'}. Move or delete them first — the server will refuse otherwise.`
          : 'This category has no products and will be removed permanently.'}
      </ConfirmDialog>
    </>
  )
}
