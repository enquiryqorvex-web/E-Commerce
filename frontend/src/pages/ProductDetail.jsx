import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronRight, Heart, Minus, Plus, RotateCcw, ShieldCheck, ShoppingBag, Truck, Zap } from 'lucide-react'
import Button from '../components/ui/Button'
import Price from '../components/ui/Price'
import StarRating from '../components/ui/StarRating'
import QuantitySelector from '../components/ui/QuantitySelector'
import ProductGallery from '../components/product/ProductGallery'
import ReviewsSection from '../components/product/ReviewsSection'
import ProductSection from '../components/product/ProductSection'
import NotFound from './NotFound'
import { useCatalog } from '../context/catalog-context'
import { formatPrice } from '../utils/format'
import { useStore } from '../context/store-context'

const MAX_PER_ORDER = 10

/** Placeholder while the catalogue loads. */
function ProductSkeleton() {
  return (
    <div className="container-luxe grid animate-pulse gap-10 py-14 lg:grid-cols-12 lg:gap-14" role="status" aria-label="Loading product">
      <div className="aspect-[4/5] rounded-[22px] bg-sand lg:col-span-7" />
      <div className="space-y-5 lg:col-span-5">
        <div className="h-4 w-24 rounded-full bg-sand" />
        <div className="h-10 w-3/4 rounded-full bg-sand" />
        <div className="h-6 w-1/3 rounded-full bg-sand" />
        <div className="h-40 w-full rounded-[22px] bg-sand" />
        <div className="h-12 w-full rounded-full bg-sand" />
      </div>
    </div>
  )
}
const DEPARTMENT_LABELS = { women: 'Women', men: 'Men', unisex: 'Unisex', accessories: 'Accessories' }

function Accordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="rounded-[18px] border border-white/80 bg-white/75 px-5 shadow-[0_14px_34px_-28px_rgb(80_55_25/0.5)] backdrop-blur-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between py-4 text-[11px] font-semibold tracking-[0.22em] uppercase"
      >
        {title}
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f1e8da] text-gold-deep">
          {open ? <Minus size={13} strokeWidth={1.75} /> : <Plus size={13} strokeWidth={1.75} />}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-[#f1e8da] pt-4 pb-5 text-[14px] leading-relaxed text-stone">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Availability line for the selected size (or the product overall). */
function StockStatus({ product, size, remaining }) {
  let tone = 'text-ink'
  let text

  if (!size) {
    const soldOutSizes = product.sizes.filter((s) => product.stock[s] === 0).length
    text = soldOutSizes ? `In stock — ${soldOutSizes} size${soldOutSizes > 1 ? 's' : ''} sold out` : 'In stock in all sizes'
  } else if (product.stock[size] === 0) {
    tone = 'text-sale'
    text = `Size ${size} is sold out`
  } else if (remaining <= 0) {
    tone = 'text-sale'
    text = `All remaining stock of size ${size} is in your bag`
  } else if (product.stock[size] <= 3) {
    tone = 'text-sale'
    text = `Only ${product.stock[size]} left in size ${size}`
  } else {
    text = `In stock — ready to ship`
  }

  const dot = tone === 'text-sale' ? 'bg-sale shadow-[0_0_0_4px_rgb(155_44_44/0.12)]' : 'bg-success shadow-[0_0_0_4px_rgb(47_107_69/0.14)]'

  return (
    <p className={`flex items-center gap-2.5 text-[13px] ${tone}`} aria-live="polite">
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      {text}
    </p>
  )
}

export default function ProductDetail() {
  const { slug } = useParams()
  const { getProductBySlug, isReady } = useCatalog()
  if (!isReady) return <ProductSkeleton />
  const product = getProductBySlug(slug)
  // Keyed by slug so selections reset when navigating between products
  return product ? <ProductView key={slug} product={product} /> : <NotFound />
}

function ProductView({ product }) {
  const { addToBag, toggleWishlist, isWishlisted, quantityInBag } = useStore()
  const { getRelatedProducts } = useCatalog()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const [color, setColor] = useState(product.colors[0].name)
  const [size, setSize] = useState(() => {
    // Single-size items (bags, eyewear) are pre-selected
    if (product.sizes.length === 1) return product.sizes[0]
    return null
  })
  const [quantity, setQuantity] = useState(1)
  const [sizeError, setSizeError] = useState(false)
  const [justAdded, setJustAdded] = useState(false)

  const saved = isWishlisted(product.id)
  const related = getRelatedProducts(product, 8)
  const remaining = size ? product.stock[size] - quantityInBag(product.id, size) : MAX_PER_ORDER
  const maxQty = Math.max(1, Math.min(MAX_PER_ORDER, remaining))
  const canAdd = !size || remaining > 0
  // Buy Now skips the bag, so only the product's own stock matters
  const canBuyNow = !size || (product.stock[size] ?? 0) > 0

  const selectSize = (s) => {
    setSize(s)
    setSizeError(false)
    const left = product.stock[s] - quantityInBag(product.id, s)
    setQuantity((q) => Math.max(1, Math.min(q, left)))
  }

  const requireSize = () => {
    if (size) return true
    setSizeError(true)
    document.getElementById('size-picker')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return false
  }

  /** Amazon-style "Buy Now": straight to checkout with just this item — the bag is left as it is. */
  const handleBuyNow = () => {
    if (!requireSize()) return
    const qty = Math.max(1, Math.min(quantity, product.stock[size] ?? 1, MAX_PER_ORDER))
    navigate(`/checkout?${new URLSearchParams({ buyNow: product.id, size, color, qty: String(qty) })}`)
  }

  const handleAdd = async () => {
    if (!requireSize()) return
    setAdding(true)
    const added = await addToBag(product, { size, color, quantity })
    setAdding(false)
    if (added > 0) {
      setQuantity(1)
      setJustAdded(true)
      setTimeout(() => setJustAdded(false), 2200)
    }
  }

  return (
    <>
      <div className="container-luxe pt-6 lg:pt-10">
        <nav aria-label="Breadcrumb">
          <ol className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-white/80 bg-white/70 px-4 py-2 text-[11px] tracking-[0.15em] text-taupe uppercase shadow-[0_10px_26px_-22px_rgb(80_55_25/0.6)] backdrop-blur-sm">
            <li>
              <Link to="/" className="hover:text-ink">Home</Link>
            </li>
            <li className="flex items-center gap-1.5">
              <ChevronRight size={12} strokeWidth={1.5} />
              <Link to={`/shop/${product.category}`} className="hover:text-ink">
                {DEPARTMENT_LABELS[product.category]}
              </Link>
            </li>
            <li className="flex items-center gap-1.5">
              <ChevronRight size={12} strokeWidth={1.5} />
              <Link to={`/shop/${product.category}?type=${product.subcategory}`} className="hover:text-ink">
                {product.subcategory}
              </Link>
            </li>
            <li className="hidden items-center gap-1.5 sm:flex">
              <ChevronRight size={12} strokeWidth={1.5} />
              <span className="text-ink" aria-current="page">{product.name}</span>
            </li>
          </ol>
        </nav>
      </div>

      <section className="container-luxe grid gap-10 py-8 lg:grid-cols-12 lg:gap-14 lg:py-12 xl:gap-20">
        <div className="lg:col-span-7">
          <ProductGallery images={product.images} alt={product.name} />
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <div className="flex flex-wrap gap-2">
              {product.isNew && <span className="rounded-full bg-[#1c1510] px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-gold-light uppercase">New arrival</span>}
              {product.compareAtPrice && (
                <span className="rounded-full bg-sale px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-ivory uppercase">Sale −{product.discount}%</span>
              )}
              {product.badge && !['New', 'Sale'].includes(product.badge) && (
                <span className="rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-espresso uppercase">{product.badge}</span>
              )}
            </div>

            <h1 className="mt-5 font-display text-4xl leading-tight sm:text-5xl">{product.name}</h1>

            <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-[13px] text-stone hover:text-ink">
              <StarRating rating={product.rating} size={14} />
              <span className="underline-offset-4 hover:underline">
                {product.rating.toFixed(1)} · {product.reviews} reviews
              </span>
            </a>

            <Price product={product} size="lg" className="mt-5" />
            {product.compareAtPrice && (
              <p className="mt-1 text-[13px] text-sale">
                You save {formatPrice(product.compareAtPrice - product.price)}
              </p>
            )}

            <p className="mt-6 text-[15px] leading-relaxed text-stone">{product.description}</p>

            <div className="lux-card mt-8 p-5 sm:p-6">
            {/* Colour */}
            <fieldset>
              <legend className="mb-3 text-[11px] tracking-[0.2em] uppercase">
                Colour: <span className="text-stone normal-case tracking-normal">{color}</span>
              </legend>
              <div className="flex flex-wrap gap-3">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setColor(c.name)}
                    aria-label={c.name}
                    aria-pressed={color === c.name}
                    title={c.name}
                    className={`relative h-9 w-9 rounded-full ring-offset-2 ring-offset-white transition-shadow ${
                      color === c.name ? 'ring-2 ring-[#d4a35c]' : 'ring-1 ring-ink/15 hover:ring-gold/60'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  >
                    {color === c.name && (
                      <Check
                        size={14}
                        strokeWidth={2}
                        className={`absolute inset-0 m-auto ${['White', 'Ivory', 'Sand', 'Natural', 'Gold', 'Marigold', 'Blush'].includes(c.name) ? 'text-ink' : 'text-ivory'}`}
                      />
                    )}
                  </button>
                ))}
              </div>
            </fieldset>

            {/* Size */}
            <fieldset className="mt-6 scroll-mt-40 border-t border-[#f1e8da] pt-6" id="size-picker">
              <div className="mb-3 flex items-center justify-between">
                <legend className="text-[11px] tracking-[0.2em] uppercase">
                  Size{size && <span className="text-stone normal-case tracking-normal">: {size}</span>}
                </legend>
                <Link to="/pages/size-guide" className="text-[12px] text-stone underline underline-offset-4 hover:text-ink">
                  Size guide
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => {
                  const soldOut = product.stock[s] === 0
                  const low = !soldOut && product.stock[s] <= 3
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => selectSize(s)}
                      disabled={soldOut}
                      aria-pressed={size === s}
                      aria-label={`Size ${s}${soldOut ? ', sold out' : low ? `, only ${product.stock[s]} left` : ''}`}
                      className={`relative h-11 min-w-14 rounded-full border px-4 text-[13px] font-medium transition-colors ${
                        size === s
                          ? 'border-[#1c1510] bg-[#1c1510] text-gold-light shadow-[0_10px_22px_-12px_rgb(30_24_20/0.9)]'
                          : soldOut
                            ? 'cursor-not-allowed border-[#f1e8da] bg-[#f7f1e7] text-taupe line-through'
                            : sizeError
                              ? 'border-sale/60 bg-white hover:border-ink'
                              : 'border-[#eadfcd] bg-white hover:border-gold/60 hover:text-gold-deep'
                      }`}
                    >
                      {s}
                      {low && <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-sale" aria-hidden="true" />}
                    </button>
                  )
                })}
              </div>
              {sizeError && (
                <p role="alert" className="mt-3 text-[13px] text-sale">
                  Please select a size.
                </p>
              )}
            </fieldset>

            <div className="mt-6 rounded-2xl bg-[#f7f1e7] px-4 py-3">
              <StockStatus product={product} size={size} remaining={remaining} />
            </div>

            {/* Quantity + actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <QuantitySelector value={quantity} onChange={setQuantity} max={maxQty} />
              {size && remaining > 0 && remaining < MAX_PER_ORDER && (
                <span className="text-[12px] text-taupe">Max {remaining}</span>
              )}
            </div>

            <div className="mt-4 flex gap-3">
              <Button onClick={handleAdd} disabled={!canAdd || adding} aria-busy={adding} className="flex-1">
                {justAdded ? (
                  <>
                    <Check size={15} strokeWidth={1.5} /> Added to bag
                  </>
                ) : (
                  <>
                    <ShoppingBag size={15} strokeWidth={1.25} /> Add to Bag
                  </>
                )}
              </Button>
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-pressed={saved}
                className="flex w-[52px] shrink-0 items-center justify-center rounded-full border border-[#d9c7a8] bg-white/70 transition-colors hover:border-transparent hover:bg-gradient-to-r hover:from-[#f0d6a4] hover:to-[#d4a35c] hover:text-espresso"
              >
                <Heart size={18} strokeWidth={1.25} className={saved ? 'fill-gold text-gold-deep' : ''} />
              </button>
            </div>
            <Button variant="gold" onClick={handleBuyNow} disabled={!canBuyNow} className="mt-3 w-full">
              <Zap size={15} strokeWidth={1.5} /> Buy Now
            </Button>
            <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] tracking-wide text-taupe">
              <ShieldCheck size={13} strokeWidth={1.5} className="text-gold-deep" /> Secure checkout · Cash on delivery, cards &amp; UPI
            </p>
            <AnimatePresence>
              {justAdded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <Link to="/bag" className="mt-3 block text-center text-[12px] tracking-[0.15em] uppercase underline underline-offset-4">
                    View bag
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
            </div>

            <ul className="mt-4 grid gap-3 text-[13px] text-stone sm:grid-cols-2">
              <li className="lux-card flex items-center gap-3 !rounded-[18px] p-3.5">
                <span className="lux-icon h-10 w-10">
                  <Truck size={17} strokeWidth={1.5} />
                </span>
                Complimentary shipping on orders over ₹10,000
              </li>
              <li className="lux-card flex items-center gap-3 !rounded-[18px] p-3.5">
                <span className="lux-icon h-10 w-10">
                  <RotateCcw size={17} strokeWidth={1.5} />
                </span>
                Free returns within 30 days
              </li>
            </ul>

            <div className="mt-4 space-y-3">
              <Accordion title="Details & Composition" defaultOpen>
                <ul className="list-disc space-y-1.5 pl-5">
                  {product.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </Accordion>
              <Accordion title="Size & Fit">
                {product.sizes.length > 1
                  ? 'Model wears a size S/M. If you are between sizes we recommend sizing up for a relaxed fit.'
                  : 'One size, designed to suit everyone.'}{' '}
                <Link to="/pages/size-guide" className="underline underline-offset-4">View the size guide</Link>.
              </Accordion>
              <Accordion title="Shipping & Returns">
                Standard delivery in 3–5 business days, express in 1–2. Returns are free within 30 days — items
                must be unworn with tags attached.{' '}
                <Link to="/pages/returns" className="underline underline-offset-4">Learn more</Link>.
              </Accordion>
            </div>
          </div>
        </div>
      </section>

      <ReviewsSection product={product} />

      {related.length > 0 && (
        <ProductSection
          eyebrow="Complete the look"
          title="You May Also Like"
          products={related}
          linkTo={`/shop/${product.category}`}
          variant="carousel"
          tone="sand"
        />
      )}
    </>
  )
}
