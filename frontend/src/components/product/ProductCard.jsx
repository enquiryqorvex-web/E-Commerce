import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart, Plus } from 'lucide-react'
import Price from '../ui/Price'
import StarRating from '../ui/StarRating'
import { productImage, productImageSrcSet } from '../../utils/productImage'
import { useStore } from '../../context/store-context'

const badgeStyles = {
  New: 'bg-ivory text-ink ring-1 ring-gold/60',
  Sale: 'bg-sale text-ivory',
  Bestseller: 'bg-espresso text-gold-light',
  Limited: 'bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] text-espresso',
  Exclusive: 'bg-gold-light text-ink',
}

/** Up to two badges: "New" and/or the sale percentage, then any editorial badge. */
const getBadges = (product) => {
  const list = []
  if (product.isNew) list.push({ key: 'New', label: 'New' })
  if (product.compareAtPrice) list.push({ key: 'Sale', label: `Sale −${product.discount}%` })
  if (product.badge && !['New', 'Sale'].includes(product.badge)) {
    list.push({ key: product.badge, label: product.badge })
  }
  return list.slice(0, 2)
}

/**
 * Premium product tile: image zoom, badges, wishlist toggle, rating and a
 * hover "quick add" size picker on desktop (sold-out sizes are disabled).
 * The image and name link to the product page.
 */
export default function ProductCard({ product, priority = false }) {
  const { addToBag, toggleWishlist, isWishlisted } = useStore()
  const [loaded, setLoaded] = useState(false)
  const saved = isWishlisted(product.id)
  const href = `/product/${product.slug}`
  const badges = getBadges(product)
  const lowStock = product.totalStock > 0 && product.totalStock <= 8

  return (
    <article className="group relative rounded-[22px] border border-white/80 bg-white/75 p-2.5 shadow-[0_18px_44px_-32px_rgb(80_55_25/0.55)] backdrop-blur-sm transition-[transform,box-shadow] duration-500 ease-[var(--ease-luxe)] hover:-translate-y-1 hover:shadow-[0_28px_50px_-28px_rgb(128_98_48/0.55)]">
      <div className="relative aspect-[3/4] overflow-hidden rounded-[16px] bg-sand">
        {/* gold hairline that draws in along the bottom of the image on hover */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[2px] origin-left scale-x-0 bg-gold transition-transform duration-700 ease-[var(--ease-luxe)] group-hover:scale-x-100" />
        <Link to={href} aria-label={product.name} className="block h-full w-full">
          <img
            src={productImage(product, 700)}
            srcSet={productImageSrcSet(product, [400, 600, 900])}
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            alt={product.name}
            loading={priority ? 'eager' : 'lazy'}
            onLoad={() => setLoaded(true)}
            className={`h-full w-full object-cover transition-[transform,opacity] duration-[1.2s] ease-[var(--ease-luxe)] group-hover:scale-[1.06] ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </Link>

        {badges.length > 0 && (
          <div className="pointer-events-none absolute top-3 left-3 flex max-w-[calc(100%-3.5rem)] flex-col items-start gap-1.5">
            {badges.map((b) => (
              <span
                key={b.key}
                className={`rounded-full px-2.5 py-1 text-[9px] font-semibold tracking-[0.14em] whitespace-nowrap uppercase shadow-sm sm:px-3 sm:text-[10px] ${badgeStyles[b.key] ?? badgeStyles.New}`}
              >
                {b.label}
              </span>
            ))}
          </div>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          onClick={() => toggleWishlist(product)}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={saved}
          className="absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 shadow-[0_6px_16px_-8px_rgb(30_24_20/0.5)] backdrop-blur transition-colors hover:bg-white hover:text-gold-deep"
        >
          <Heart size={16} strokeWidth={1.25} className={saved ? 'fill-gold text-gold-deep' : ''} />
        </motion.button>

        {/* Quick add — desktop hover / keyboard focus only */}
        <div className="absolute inset-x-3 bottom-3 hidden translate-y-4 opacity-0 transition-all duration-500 ease-[var(--ease-luxe)] group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 md:block">
          <div className="rounded-2xl bg-white/95 px-3 py-3 shadow-[0_12px_30px_-14px_rgb(30_24_20/0.5)] backdrop-blur">
            <p className="mb-2 flex items-center justify-center gap-1.5 text-[10px] font-medium tracking-[0.2em] uppercase">
              <Plus size={12} strokeWidth={1.5} /> Quick add
            </p>
            <div className="flex flex-wrap justify-center gap-1">
              {product.sizes.map((size) => {
                const soldOut = product.stock[size] === 0
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={soldOut}
                    onClick={() => addToBag(product, { size, color: product.colors[0].name })}
                    aria-label={`Add ${product.name}, size ${size}, to bag${soldOut ? ' (sold out)' : ''}`}
                    title={soldOut ? 'Sold out' : undefined}
                    className="min-w-9 rounded-full px-2 py-1.5 text-[11px] transition-colors hover:bg-gradient-to-r hover:from-[#f0d6a4] hover:to-[#d4a35c] hover:text-espresso disabled:cursor-not-allowed disabled:text-taupe disabled:line-through disabled:hover:bg-transparent"
                  >
                    {size}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="px-1.5 pt-3.5 pb-1.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] tracking-[0.2em] text-gold-deep uppercase">{product.subcategory}</p>
          {lowStock && <p className="rounded-full bg-[#f6dcdc] px-2 py-0.5 text-[10px] font-medium text-sale">Low stock</p>}
        </div>
        <h3 className="mt-1 line-clamp-2 text-[13px] leading-snug sm:text-[14px]">
          <Link to={href} className="link-underline">
            {product.name}
          </Link>
        </h3>
        <Price product={product} className="mt-1.5" />
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-stone">
          <StarRating rating={product.rating} size={11} />
          <span>
            {product.rating.toFixed(1)} <span className="text-taupe">({product.reviews})</span>
          </span>
        </div>
        {product.colors.length > 1 && (
          <ul className="mt-2.5 flex items-center gap-1.5" aria-label="Available colours">
            {product.colors.map((c) => (
              <li
                key={c.name}
                title={c.name}
                className="h-2.5 w-2.5 rounded-full ring-1 ring-ink/15"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}
