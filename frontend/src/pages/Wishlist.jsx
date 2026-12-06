import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart, ShoppingBag, X } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import { editorial } from '../data/images'
import Price from '../components/ui/Price'
import Button from '../components/ui/Button'
import { ProductGridSkeleton } from '../components/product/ProductCardSkeleton'
import { useCatalog } from '../context/catalog-context'
import { useStore } from '../context/store-context'
import { productImage } from '../utils/productImage'

/** One saved piece with size/colour pickers and "Move to bag". */
function WishlistCard({ product }) {
  const { moveToBag, toggleWishlist } = useStore()
  const inStockSizes = product.sizes.filter((s) => product.stock[s] > 0)
  const [size, setSize] = useState(product.sizes.length === 1 && inStockSizes.length ? product.sizes[0] : null)
  const [color, setColor] = useState(product.colors[0].name)
  const [error, setError] = useState('')
  const [moving, setMoving] = useState(false)
  const soldOut = inStockSizes.length === 0

  const move = async () => {
    if (!size) return setError('Please choose a size')
    setMoving(true)
    const ok = await moveToBag(product, { size, color })
    if (!ok) setMoving(false)
  }

  return (
    <motion.li layout exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.3 }} className="lux-card flex flex-col p-2.5">
      <div className="relative">
        <Link to={`/product/${product.slug}`} className="block aspect-[3/4] overflow-hidden rounded-[16px] bg-sand ring-1 ring-transparent transition-shadow duration-500 hover:ring-gold/50">
          <img src={productImage(product, 500)} alt={product.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 hover:scale-105" />
        </Link>
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={`Remove ${product.name} from wishlist`}
          className="absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 shadow-[0_6px_16px_-8px_rgb(30_24_20/0.5)] backdrop-blur transition-colors hover:bg-[#1c1510] hover:text-gold-light"
        >
          <X size={16} strokeWidth={1.25} />
        </button>
        {soldOut && (
          <span className="absolute bottom-3 left-3 rounded-full bg-[#1c1510] px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-gold-light uppercase">Sold out</span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1.5 pt-3.5 pb-1.5">
        <Link to={`/product/${product.slug}`} className="text-[14px] leading-snug transition-colors hover:text-gold-deep">
          {product.name}
        </Link>
        <Price product={product} className="mt-1.5" />

        {!soldOut && product.colors.length > 1 && (
          <div className="mt-4 flex gap-2" role="radiogroup" aria-label={`Colour for ${product.name}`}>
            {product.colors.map((c) => (
              <button
                key={c.name}
                type="button"
                role="radio"
                aria-checked={color === c.name}
                aria-label={c.name}
                title={c.name}
                onClick={() => setColor(c.name)}
                className={`h-6 w-6 rounded-full ring-offset-2 ring-offset-white ${color === c.name ? 'ring-2 ring-[#d4a35c]' : 'ring-1 ring-ink/15 hover:ring-gold/50'}`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        )}
        {!soldOut && product.sizes.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label={`Size for ${product.name}`}>
            {product.sizes.map((s) => {
              const out = product.stock[s] === 0
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={size === s}
                  disabled={out}
                  onClick={() => {
                    setSize(s)
                    setError('')
                  }}
                  className={`h-8 min-w-9 rounded-full border px-2.5 text-[12px] transition-colors ${
                    size === s
                      ? 'border-[#1c1510] bg-[#1c1510] text-gold-light'
                      : out
                        ? 'border-[#f1e8da] bg-[#f7f1e7] text-taupe line-through'
                        : 'border-[#eadfcd] bg-white hover:border-gold/60 hover:text-gold-deep'
                  }`}
                >
                  {s}
                </button>
              )
            })}
          </div>
        )}
        {error && <p role="alert" className="mt-2 text-[12px] text-sale">{error}</p>}

        <div className="mt-auto pt-4">
          <Button variant="outline" className="w-full !px-4 !py-3" onClick={move} disabled={soldOut || moving} aria-busy={moving}>
            <ShoppingBag size={14} strokeWidth={1.25} /> {soldOut ? 'Sold out' : moving ? 'Moving…' : 'Move to bag'}
          </Button>
        </div>
      </div>
    </motion.li>
  )
}

export default function Wishlist() {
  const { wishlist, syncing } = useStore()
  const { products, isReady } = useCatalog()
  const saved = products.filter((p) => wishlist.includes(p.id))

  return (
    <>
      <PageHeader
        title="Wishlist"
        eyebrow="Saved for later"
        image={editorial.accessories}
        intro={saved.length ? `${saved.length} saved ${saved.length === 1 ? 'piece' : 'pieces'}` : undefined}
        crumbs={[{ label: 'Wishlist' }]}
      />
      <section className="container-luxe py-10 lg:py-14">
        {!isReady || syncing ? (
          <ProductGridSkeleton count={4} />
        ) : saved.length ? (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-5 sm:gap-y-6 md:grid-cols-3 lg:grid-cols-4">
            <AnimatePresence initial={false}>
              {saved.map((p) => (
                <WishlistCard key={p.id} product={p} />
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <div className="lux-card flex flex-col items-center px-6 py-16 text-center lg:py-20">
            <span className="lux-icon h-20 w-20">
              <Heart size={32} strokeWidth={1.1} />
            </span>
            <p className="mt-8 font-display text-3xl">Nothing saved yet.</p>
            <span aria-hidden="true" className="gold-rule mt-4" />
            <p className="mt-3 max-w-sm text-stone">Tap the heart on any piece to keep it here for later.</p>
            <Button to="/shop/new" variant="gold" className="mt-10">
              Discover new arrivals
            </Button>
          </div>
        )}
      </section>
    </>
  )
}
