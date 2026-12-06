import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import SectionHeading from '../ui/SectionHeading'
import ProductGrid from './ProductGrid'
import ProductCard from './ProductCard'
import { ProductGridSkeleton } from './ProductCardSkeleton'

/**
 * A titled block of products. `variant="grid"` lays them out in a responsive grid;
 * `variant="carousel"` gives a swipeable, scroll-snapping row with arrow controls.
 */
export default function ProductSection({
  eyebrow,
  title,
  description,
  products,
  linkTo,
  linkLabel,
  variant = 'grid',
  limit = 8,
  tone = 'ivory',
  loading = false,
}) {
  const trackRef = useRef(null)
  const items = products.slice(0, limit)

  const scroll = (dir) => {
    const track = trackRef.current
    if (!track) return
    track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <section className={`py-20 lg:py-28 ${tone === 'sand' ? 'bg-[#efe6d6]/70' : ''}`}>
      <div className="container-luxe">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
          linkTo={linkTo}
          linkLabel={linkLabel}
        />

        {loading ? (
          <ProductGridSkeleton count={variant === 'grid' ? 8 : 4} />
        ) : variant === 'grid' ? (
          <ProductGrid products={items} />
        ) : (
          <div>
            <ul
              ref={trackRef}
              className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-2 pb-8 sm:-mx-6 sm:scroll-px-6 sm:gap-5 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
            >
              {items.map((product, i) => (
                <li
                  key={product.id}
                  className="w-[72%] shrink-0 snap-start sm:w-[44%] md:w-[31%] lg:w-[calc((100%-3.75rem)/4)]"
                >
                  <ProductCard product={product} priority={i < 4} />
                </li>
              ))}
            </ul>

            <div className="mt-2 flex items-center justify-end gap-2">
              {[
                { dir: -1, label: 'Scroll left', Icon: ChevronLeft },
                { dir: 1, label: 'Scroll right', Icon: ChevronRight },
              ].map(({ dir, label, Icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => scroll(dir)}
                  aria-label={label}
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-[#eadfcd] bg-white/80 shadow-[0_10px_24px_-16px_rgb(80_55_25/0.6)] backdrop-blur-sm transition-colors hover:border-[#1c1510] hover:bg-[#1c1510] hover:text-gold-light"
                >
                  <Icon size={18} strokeWidth={1.25} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
