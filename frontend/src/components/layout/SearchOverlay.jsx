import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Search, X } from 'lucide-react'
import { useCatalog } from '../../context/catalog-context'
import { productImage } from '../../utils/productImage'
import { formatPrice } from '../../utils/format'
import useLockBodyScroll from '../../utils/useLockBodyScroll'

const popular = ['Dresses', 'Leather', 'Coat', 'Knit', 'Shirt', 'Sneaker']

export default function SearchOverlay({ open, onClose }) {
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)
  const navigate = useNavigate()
  const { search } = useCatalog()
  const allResults = useMemo(() => search(query), [search, query])
  const results = allResults.slice(0, 8)
  useLockBodyScroll(open)

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => inputRef.current?.focus(), 150)
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const close = () => {
    setQuery('')
    onClose()
  }

  /** Enter → full results page with filters and sorting. */
  const submit = (e) => {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    close()
    navigate(`/search?q=${encodeURIComponent(q)}`)
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Search">
          <motion.div
            className="absolute inset-0 bg-[#1c1510]/55 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.div
            className="relative max-h-[90vh] overflow-y-auto rounded-b-[32px] border-b border-white/80 bg-[#f7f1e7] bg-[radial-gradient(60%_60%_at_80%_0%,rgb(255_255_255/0.9),transparent_70%),radial-gradient(50%_60%_at_100%_10%,rgb(232_205_160/0.4),transparent_70%)] shadow-[0_40px_70px_-36px_rgb(30_24_20/0.6)]"
            initial={{ y: '-100%' }}
            animate={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="container-luxe py-8 lg:py-12">
              <form onSubmit={submit} role="search" className="relative flex items-center gap-3 rounded-full border border-[#eadfcd] bg-white/90 py-2 pr-2 pl-5 shadow-[0_18px_44px_-30px_rgb(80_55_25/0.5)] transition-[border-color,box-shadow] focus-within:border-gold/60 focus-within:shadow-[0_0_0_5px_rgb(212_163_92/0.15),0_18px_44px_-30px_rgb(80_55_25/0.5)] sm:gap-4 sm:py-3 sm:pl-7">
                <Search size={22} strokeWidth={1.25} className="shrink-0 text-gold-deep" />
                <input
                  ref={inputRef}
                  type="search"
                  enterKeyHint="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search for dresses, coats, leather…"
                  aria-label="Search products"
                  className="w-full min-w-0 bg-transparent font-display text-2xl placeholder:text-taupe focus:outline-none sm:text-3xl [&::-webkit-search-cancel-button]:hidden"
                />
                <button type="button" onClick={close} aria-label="Close search" className="shrink-0 rounded-full bg-[#1c1510] p-2.5 text-gold-light transition-[background-color,color] hover:bg-gradient-to-r hover:from-[#f0d6a4] hover:to-[#d4a35c] hover:text-espresso">
                  <X size={22} strokeWidth={1.25} />
                </button>
              </form>

              {!query && (
                <div className="mt-8">
                  <p className="eyebrow mb-4 flex items-center gap-3 text-gold-deep"><span aria-hidden="true" className="gold-rule" />Popular searches</p>
                  <div className="flex flex-wrap gap-2">
                    {popular.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="lux-chip"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {query && (
                <div className="mt-8">
                  <div className="mb-6 flex items-center justify-between gap-4">
                    <p className="eyebrow text-gold-deep">
                      {allResults.length
                        ? `${allResults.length} result${allResults.length > 1 ? 's' : ''}`
                        : 'No results'}
                    </p>
                    {allResults.length > 0 && (
                      <Link
                        to={`/search?q=${encodeURIComponent(query.trim())}`}
                        onClick={close}
                        className="lux-pill-gold group px-4 py-2 text-[11px] tracking-[0.16em] uppercase"
                      >
                        <span>View all results</span>
                        <ArrowRight size={14} strokeWidth={1.5} className="transition-transform group-hover:translate-x-1" />
                      </Link>
                    )}
                  </div>
                  {results.length > 0 ? (
                    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                      {results.map((p) => (
                        <li key={p.id}>
                          <Link to={`/product/${p.slug}`} onClick={close} className="group block rounded-[18px] border border-white/80 bg-white/70 p-2 shadow-[0_14px_34px_-26px_rgb(80_55_25/0.55)] transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_24px_44px_-28px_rgb(80_55_25/0.7)]">
                            <div className="aspect-[3/4] overflow-hidden rounded-[14px] bg-sand ring-1 ring-transparent transition-shadow duration-500 group-hover:ring-gold/50">
                              <img
                                src={productImage(p, 300)}
                                alt={p.name}
                                loading="lazy"
                                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                              />
                            </div>
                            <p className="mt-3 px-1 text-[13px] leading-snug transition-colors group-hover:text-gold-deep">{p.name}</p>
                            <p className="mt-1 px-1 pb-1 text-[12px] text-stone tabular-nums">{formatPrice(p.price)}</p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-stone">
                      We couldn&apos;t find anything for &ldquo;{query}&rdquo;.{' '}
                      <Link to="/shop/all" onClick={close} className="inline-flex items-center gap-2 text-gold-deep underline-offset-4 hover:underline">
                        Browse everything <ArrowRight size={14} />
                      </Link>
                    </p>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
