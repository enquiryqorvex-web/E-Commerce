import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, FileText, ImagePlus, Images, IndianRupee, Link2, PackageOpen, PackagePlus, Palette, Plus, Ruler, Sparkles, Star, Tags, Trash2, UploadCloud, X } from 'lucide-react'
import { adminApi } from '../../api/adminApi'
import { toApiError } from '../../api/client'
import { sizedImage } from '../../api/normalize'
import { useStore } from '../../context/store-context'
import { useCatalog } from '../../context/catalog-context'
import { formatPrice } from '../../utils/format'
import { AdminButton, Card, ConfirmDialog, Field, PageTitle } from '../../components/admin/ui'

const SIZE_PRESETS = {
  Clothing: ['XS', 'S', 'M', 'L', 'XL'],
  Shoes: ['36', '37', '38', '39', '40', '41', '42', '43', '44'],
  Suits: ['44', '46', '48', '50', '52', '54'],
  'One size': ['One Size'],
}

const EMPTY = {
  name: '',
  sku: '',
  description: '',
  details: '',
  price: '',
  discountPrice: '',
  category: '',
  subcategory: '',
  images: [],
  sizes: [],
  colors: [{ name: 'Black', hex: '#111111' }],
  stock: {},
  isFeatured: false,
  isNewArrival: true,
  isTrending: false,
  isBestseller: false,
  badge: '',
}

const fromApi = (p) => ({
  name: p.name,
  sku: p.sku ?? '',
  description: p.description,
  details: (p.details ?? []).join('\n'),
  price: String(p.price),
  discountPrice: p.discountPrice != null ? String(p.discountPrice) : '',
  category: p.category?.slug ?? '',
  subcategory: p.subcategory ?? '',
  images: p.images.map((i) => ({ url: i.url, alt: i.alt ?? '' })),
  sizes: p.sizes,
  colors: p.colors,
  stock: Object.fromEntries(p.stock.map((s) => [s.size, String(s.quantity)])),
  isFeatured: p.isFeatured,
  isNewArrival: p.isNewArrival,
  isTrending: p.isTrending,
  isBestseller: p.isBestseller,
  badge: p.badge ?? '',
})

/** Client checks mirroring the API (which re-validates everything). */
const validate = (v) => {
  const e = {}
  if (v.name.trim().length < 2) e.name = 'Name must be at least 2 characters'
  if (v.description.trim().length < 10) e.description = 'Description must be at least 10 characters'
  const price = Number(v.price)
  if (!v.price || Number.isNaN(price) || price < 0) e.price = 'Enter a valid price'
  if (v.discountPrice !== '') {
    const d = Number(v.discountPrice)
    if (Number.isNaN(d) || d < 0) e.discountPrice = 'Enter a valid sale price'
    else if (d >= price) e.discountPrice = 'Sale price must be lower than the price'
  }
  if (!v.category) e.category = 'Choose a category'
  if (!v.images.length) e.images = 'Add at least one image'
  if (!v.sizes.length) e.sizes = 'Add at least one size'
  if (!v.colors.length || v.colors.some((c) => !c.name.trim())) e.colors = 'Every colour needs a name'
  if (v.sizes.some((s) => v.stock[s] !== undefined && v.stock[s] !== '' && (!/^\d+$/.test(String(v.stock[s]))))) e.stock = 'Stock must be whole numbers'
  return e
}

/** /admin/products/new and /admin/products/:id */
export default function ProductEditor() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const { notify } = useStore()
  const catalog = useCatalog()
  const fileRef = useRef(null)

  const [values, setValues] = useState(EMPTY)
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(!isNew)
  const [loadError, setLoadError] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [upload, setUpload] = useState({ busy: false, progress: 0 })
  const [newSize, setNewSize] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    let cancelled = false
    adminApi.categories().then(({ data }) => !cancelled && setCategories(data)).catch(() => {})
    if (!isNew) {
      adminApi
        .product(id)
        .then(({ data }) => !cancelled && (setValues(fromApi(data)), setLoading(false)))
        .catch((err) => !cancelled && (setLoadError(toApiError(err).message), setLoading(false)))
    }
    return () => {
      cancelled = true
    }
  }, [id, isNew])

  const set = (key, value) => {
    setValues((v) => ({ ...v, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  /* ─── Images ─── */
  const uploadFiles = async (fileList) => {
    const files = [...fileList].filter((f) => f.type.startsWith('image/'))
    if (!files.length) return notify('Choose JPEG, PNG, WebP or AVIF images', 'error')
    if (files.some((f) => f.size > 5 * 1024 * 1024)) return notify('Each image must be 5 MB or smaller', 'error')
    setUpload({ busy: true, progress: 0 })
    try {
      const { data } = await adminApi.uploadImages(files, (p) => setUpload({ busy: true, progress: p }))
      set('images', [...values.images, ...data.map((d) => ({ url: d.url, alt: values.name }))])
      notify(`${data.length} image${data.length > 1 ? 's' : ''} uploaded`)
    } catch (err) {
      notify(toApiError(err).message, 'error')
    } finally {
      setUpload({ busy: false, progress: 0 })
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const addImageUrl = () => {
    try {
      const u = new URL(imageUrl.trim())
      if (!/^https?:$/.test(u.protocol)) throw new Error()
      set('images', [...values.images, { url: u.toString(), alt: values.name }])
      setImageUrl('')
    } catch {
      notify('Enter a full image URL starting with https://', 'error')
    }
  }

  const moveImage = (index, dir) => {
    const next = [...values.images]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    set('images', next)
  }

  /* ─── Sizes, stock, colours ─── */
  const addSizes = (sizes) => {
    const merged = [...values.sizes]
    sizes.forEach((s) => {
      const clean = s.trim()
      if (clean && !merged.includes(clean)) merged.push(clean)
    })
    set('sizes', merged)
  }
  const removeSize = (size) => {
    set('sizes', values.sizes.filter((s) => s !== size))
    const { [size]: _removed, ...rest } = values.stock
    set('stock', rest)
  }

  /* ─── Save ─── */
  const submit = async (e) => {
    e.preventDefault()
    const local = validate(values)
    setErrors(local)
    if (Object.keys(local).length) {
      notify('Please fix the highlighted fields', 'error')
      return
    }

    const body = {
      name: values.name.trim(),
      description: values.description.trim(),
      details: values.details.split('\n').map((l) => l.trim()).filter(Boolean),
      price: Number(values.price),
      discountPrice: values.discountPrice === '' ? null : Number(values.discountPrice),
      category: values.category,
      subcategory: values.subcategory.trim().toLowerCase(),
      images: values.images.map((i) => ({ url: i.url, alt: i.alt || values.name })),
      sizes: values.sizes,
      colors: values.colors.map((c) => ({ name: c.name.trim(), hex: c.hex })),
      stock: values.sizes.map((s) => ({ size: s, quantity: Number(values.stock[s] || 0) })),
      isFeatured: values.isFeatured,
      isNewArrival: values.isNewArrival,
      isTrending: values.isTrending,
      isBestseller: values.isBestseller,
      badge: values.badge.trim(),
      ...(values.sku.trim() ? { sku: values.sku.trim() } : {}),
    }

    setSaving(true)
    try {
      const { data } = isNew ? await adminApi.createProduct(body) : await adminApi.updateProduct(id, body)
      notify(isNew ? `${data.name} created` : 'Changes saved')
      catalog.refresh()
      navigate(isNew ? `/admin/products/${data.id}` : '/admin/products', { replace: isNew })
    } catch (err) {
      const apiError = toApiError(err)
      const mapped = {}
      Object.entries(apiError.fields).forEach(([k, msg]) => {
        mapped[k.split('.')[0].replace(/\[\d+\]$/, '')] = msg
      })
      setErrors(mapped)
      notify(apiError.message === 'Validation failed' ? 'Please fix the highlighted fields' : apiError.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    try {
      await adminApi.deleteProduct(id)
      notify(`${values.name} deleted`)
      catalog.refresh()
      navigate('/admin/products', { replace: true })
    } catch (err) {
      notify(toApiError(err).message, 'error')
      setConfirmDelete(false)
    }
  }

  if (loading) return <p className="text-stone" role="status">Loading product…</p>
  if (loadError) return <p role="alert" className="text-sale">{loadError}</p>

  const price = Number(values.price) || 0
  const sale = values.discountPrice === '' ? null : Number(values.discountPrice)
  const discountPct = sale != null && price > 0 && sale < price ? Math.round(((price - sale) / price) * 100) : 0
  const totalStock = values.sizes.reduce((s, size) => s + (Number(values.stock[size]) || 0), 0)

  return (
    <form onSubmit={submit} noValidate>
      <PageTitle
        back={{ to: '/admin/products', label: 'Products' }}
        icon={isNew ? PackagePlus : PackageOpen}
        title={isNew ? 'New product' : values.name || 'Edit product'}
        description={isNew ? 'Add a new piece to the catalogue.' : `${totalStock} units in stock · ${values.images.length} image${values.images.length === 1 ? '' : 's'}`}
        actions={
          <>
            {!isNew && (
              <AdminButton variant="outline" className="hover:!border-sale hover:!text-sale" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={14} /> Delete
              </AdminButton>
            )}
            <AdminButton type="submit" disabled={saving || upload.busy} aria-busy={saving}>
              {saving ? 'Saving…' : isNew ? 'Create product' : 'Save changes'}
            </AdminButton>
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card title="Details" icon={FileText}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="p-name" label="Name" value={values.name} onChange={(e) => set('name', e.target.value)} error={errors.name} className="sm:col-span-2" />
              <Field id="p-description" label="Description" error={errors.description} className="sm:col-span-2">
                <textarea id="p-description" rows={4} value={values.description} onChange={(e) => set('description', e.target.value)} className={`w-full rounded-xl border bg-white/90 px-3.5 py-2.5 text-[14px] focus:outline-none ${errors.description ? 'border-sale' : 'border-[#eadfcd] focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)]'}`} />
              </Field>
              <Field id="p-details" label="Details (one per line)" hint="e.g. 100% organic cotton" className="sm:col-span-2">
                <textarea id="p-details" rows={3} value={values.details} onChange={(e) => set('details', e.target.value)} className="w-full rounded-xl border border-[#eadfcd] bg-white/90 px-3.5 py-2.5 text-[14px] transition-[border-color,box-shadow] placeholder:text-stone/70 focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none" />
              </Field>
              <Field id="p-sku" label="SKU (optional)" value={values.sku} onChange={(e) => set('sku', e.target.value)} error={errors.sku} />
              <Field id="p-badge" label="Badge (optional)" hint="e.g. Limited, Exclusive" value={values.badge} onChange={(e) => set('badge', e.target.value)} />
            </div>
          </Card>

          <Card title="Images" icon={Images} action={<span className="text-[11px] text-stone">First image is the main photo</span>}>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); uploadFiles(e.dataTransfer.files) }}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${dragOver ? 'border-gold bg-gold/[0.08]' : errors.images ? 'border-sale/50' : 'border-gold/30 bg-gradient-to-b from-gold/[0.03] to-transparent hover:border-gold/60'}`}
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#f8ead2] to-[#efd6ac] text-[#9c6c2c]"><UploadCloud size={24} strokeWidth={1.6} /></span>
              <p className="mt-3 text-[13px]">Drag images here, or</p>
              <AdminButton variant="outline" className="mt-3" onClick={() => fileRef.current?.click()} disabled={upload.busy}>
                <ImagePlus size={14} /> {upload.busy ? `Uploading… ${upload.progress}%` : 'Choose files'}
              </AdminButton>
              <p className="mt-2 text-[11px] text-taupe">JPEG, PNG, WebP or AVIF · up to 5 MB each</p>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => uploadFiles(e.target.files)} />
            </div>
            <div className="mt-4 flex gap-2">
              <label className="relative flex flex-1 items-center">
                <Link2 size={14} className="absolute left-3 text-stone" />
                <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addImageUrl())} placeholder="…or paste an image URL" aria-label="Image URL" className="w-full rounded-xl border border-[#eadfcd] bg-white/90 py-2.5 pr-3 pl-9 text-[13px] focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none" />
              </label>
              <AdminButton variant="outline" onClick={addImageUrl} disabled={!imageUrl.trim()}>Add</AdminButton>
            </div>
            {errors.images && <p className="mt-2 text-[12px] text-sale">{errors.images}</p>}
            {values.images.length > 0 && (
              <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {values.images.map((img, i) => (
                  <li key={`${img.url}-${i}`} className="group relative overflow-hidden rounded-xl border border-[#eadfcd] bg-sand transition-colors hover:border-gold/60">
                    <img src={sizedImage(img.url, 300, 375)} alt={img.alt || `Image ${i + 1}`} className="aspect-[4/5] w-full object-cover" />
                    {i === 0 && <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-[#1c1510] px-2 py-0.5 text-[10px] font-medium text-gold-light"><Star size={9} className="fill-gold-light" /> Main</span>}
                    <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ivory/90 p-1">
                      <button type="button" onClick={() => moveImage(i, -1)} disabled={i === 0} aria-label="Move image left" className="p-1.5 hover:bg-gold/10 hover:text-gold-deep disabled:opacity-25"><ArrowLeft size={13} /></button>
                      <button type="button" onClick={() => set('images', values.images.filter((_, j) => j !== i))} aria-label="Remove image" className="p-1.5 text-sale hover:bg-sale/10"><X size={13} /></button>
                      <button type="button" onClick={() => moveImage(i, 1)} disabled={i === values.images.length - 1} aria-label="Move image right" className="p-1.5 hover:bg-gold/10 hover:text-gold-deep disabled:opacity-25"><ArrowRight size={13} /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Sizes & stock" icon={Ruler} action={<span className="text-[11px] text-stone">{totalStock} units in total</span>}>
            <div className="flex flex-wrap gap-2">
              {Object.entries(SIZE_PRESETS).map(([label, sizes]) => (
                <button key={label} type="button" onClick={() => addSizes(sizes)} className="rounded-full border border-[#eadfcd] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#8a5a1c] transition-colors hover:border-gold/60 hover:bg-[#fbf0dc]">
                  + {label}
                </button>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <input value={newSize} onChange={(e) => setNewSize(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSizes([newSize]); setNewSize('') } }} placeholder="Custom size (e.g. 28)" aria-label="Custom size" maxLength={20} className="w-48 rounded-xl border border-[#eadfcd] bg-white/90 px-3 py-2 text-[13px] focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none" />
              <AdminButton variant="outline" onClick={() => { addSizes([newSize]); setNewSize('') }} disabled={!newSize.trim()}><Plus size={14} /> Add size</AdminButton>
            </div>
            {(errors.sizes || errors.stock) && <p className="mt-2 text-[12px] text-sale">{errors.sizes || errors.stock}</p>}
            {values.sizes.length > 0 && (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {values.sizes.map((size) => {
                  const qty = Number(values.stock[size] || 0)
                  return (
                    <div key={size} className={`rounded-2xl border p-3 ${qty === 0 ? 'border-sale/30 bg-sale/[0.03]' : 'border-[#eadfcd] bg-white/70 transition-colors focus-within:border-gold/60 hover:border-gold/40'}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-medium">{size}</span>
                        <button type="button" onClick={() => removeSize(size)} aria-label={`Remove size ${size}`} className="text-stone hover:text-sale"><X size={13} /></button>
                      </div>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        inputMode="numeric"
                        value={values.stock[size] ?? ''}
                        onChange={(e) => set('stock', { ...values.stock, [size]: e.target.value })}
                        placeholder="0"
                        aria-label={`Stock for size ${size}`}
                        className="mt-2 w-full rounded-xl border border-[#eadfcd] bg-white/90 px-2 py-1.5 text-[13px] tabular-nums focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none"
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          <Card title="Colours" icon={Palette}>
            <ul className="space-y-3">
              {values.colors.map((c, i) => (
                <li key={i} className="flex items-center gap-3">
                  <input type="color" value={c.hex} onChange={(e) => set('colors', values.colors.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))} aria-label={`Colour ${i + 1} swatch`} className="h-10 w-12 cursor-pointer rounded-xl border border-[#eadfcd] bg-white/90 p-1 transition-colors hover:border-gold" />
                  <input value={c.name} onChange={(e) => set('colors', values.colors.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Colour name" aria-label={`Colour ${i + 1} name`} maxLength={30} className="flex-1 rounded-xl border border-[#eadfcd] bg-white/90 px-3 py-2.5 text-[13px] focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none" />
                  <span className="w-20 text-[12px] text-stone tabular-nums">{c.hex}</span>
                  <button type="button" onClick={() => set('colors', values.colors.filter((_, j) => j !== i))} disabled={values.colors.length === 1} aria-label={`Remove colour ${c.name}`} className="rounded-full p-2 text-stone hover:text-sale disabled:opacity-25"><Trash2 size={15} /></button>
                </li>
              ))}
            </ul>
            {errors.colors && <p className="mt-2 text-[12px] text-sale">{errors.colors}</p>}
            <AdminButton variant="outline" className="mt-4" onClick={() => set('colors', [...values.colors, { name: '', hex: '#d9cbb6' }])}><Plus size={14} /> Add colour</AdminButton>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Pricing" icon={IndianRupee}>
            <div className="space-y-5">
              <Field id="p-price" label="Price" type="number" min="0" step="0.01" value={values.price} onChange={(e) => set('price', e.target.value)} error={errors.price} />
              <Field id="p-discount" label="Sale price (optional)" type="number" min="0" step="0.01" value={values.discountPrice} onChange={(e) => set('discountPrice', e.target.value)} error={errors.discountPrice} hint={discountPct ? `${discountPct}% off — customers pay ${formatPrice(sale)}` : 'Leave empty for no discount'} />
            </div>
          </Card>

          <Card title="Organisation" icon={Tags}>
            <div className="space-y-5">
              <Field id="p-category" label="Category" error={errors.category}>
                <select id="p-category" value={values.category} onChange={(e) => set('category', e.target.value)} className={`w-full rounded-xl border bg-white/90 px-3.5 py-2.5 text-[14px] focus:outline-none ${errors.category ? 'border-sale' : 'border-[#eadfcd] focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)]'}`}>
                  <option value="">Choose…</option>
                  {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}{c.isActive ? '' : ' (hidden)'}</option>)}
                </select>
              </Field>
              <Field id="p-subcategory" label="Type" hint="e.g. dresses, outerwear, shoes" value={values.subcategory} onChange={(e) => set('subcategory', e.target.value)} />
            </div>
          </Card>

          <Card title="Merchandising" icon={Sparkles}>
            <div className="space-y-3 text-[14px]">
              {[
                ['isNewArrival', 'New arrival'],
                ['isFeatured', 'Featured'],
                ['isTrending', 'Trending'],
                ['isBestseller', 'Best seller'],
              ].map(([key, label]) => (
                <label key={key} className="-mx-2 flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-[#fbf0dc] has-[:checked]:text-gold-deep">
                  {label}
                  <input type="checkbox" checked={values[key]} onChange={(e) => set(key, e.target.checked)} className="h-4 w-4 accent-gold-deep" />
                </label>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog open={confirmDelete} title={`Delete ${values.name}?`} confirmLabel="Delete product" onConfirm={remove} onCancel={() => setConfirmDelete(false)}>
        This permanently removes the product and its reviews. Past orders keep their copy. This can’t be undone.
      </ConfirmDialog>
    </form>
  )
}
