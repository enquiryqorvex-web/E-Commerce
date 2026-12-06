import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Search } from 'lucide-react'
import ProductListing from '../components/shop/ProductListing'
import ProductSection from '../components/product/ProductSection'
import ListingSkeleton from '../components/shop/ListingSkeleton'
import Reveal from '../components/ui/Reveal'
import { Monogram } from '../components/ui/Logo'
import { useCatalog } from '../context/catalog-context'

const suggestions = ['Dress', 'Leather jacket', 'Knit', 'Black', 'Shirt', 'Sneakers', 'Coat', 'Tee']

/** Large search field at the top of the results page. */
function SearchHero({ query }) {
  const navigate = useNavigate()
  const [text, setText] = useState(query)
  const [prev, setPrev] = useState(query)
  if (prev !== query) {
    setPrev(query)
    setText(query)
  }

  const submit = (e) => {
    e.preventDefault()
    const q = text.trim()
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search')
  }

  return (
    <form onSubmit={submit} role="search" className="group/search relative flex items-center gap-3 rounded-full border border-white/15 bg-white/10 py-2 pr-2 pl-5 transition-[border-color,box-shadow] focus-within:border-gold-light/60 focus-within:shadow-[0_0_0_4px_rgb(212_163_92/0.18)] sm:gap-4 sm:pl-7">
      <Search size={22} strokeWidth={1.25} className="shrink-0 text-gold-light" />
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Search AVENZA"
        aria-label="Search products"
        className="w-full min-w-0 bg-transparent py-1 font-display text-2xl text-ivory placeholder:text-ivory/40 focus:outline-none sm:text-4xl [&::-webkit-search-cancel-button]:hidden"
      />
      <button type="submit" aria-label="Submit search" className="lux-pill-gold h-11 w-11 shrink-0 !p-0 sm:h-14 sm:w-14">
        <ArrowRight size={20} strokeWidth={1.5} />
      </button>
    </form>
  )
}

/**
 * /search?q=… — results use the full listing (filters, sort, pagination).
 * The query itself is the `q` URL param shared with the listing.
 */
export default function SearchResults() {
  const [params] = useSearchParams()
  const { products, search, trendingProducts, isReady } = useCatalog()
  const query = params.get('q')?.trim() ?? ''
  const count = query ? search(query).length : 0

  return (
    <>
      <header className="container-luxe pt-5 lg:pt-7">
        <div className="relative overflow-hidden rounded-[28px] bg-[#1c1510] px-6 py-9 text-ivory shadow-[0_34px_70px_-36px_rgb(30_24_20/0.85)] sm:px-10 lg:px-14 lg:py-12">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_130%_at_80%_30%,rgb(150_105_55/0.5),transparent_70%)]" />
        <div aria-hidden="true" className="grain absolute inset-0" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -bottom-24 text-gold/[0.09]">
          <Monogram size={340} framed={false} />
        </div>
        <div className="relative">
          <Reveal>
            <p className="eyebrow mb-6 flex items-center gap-3 text-gold-light"><span aria-hidden="true" className="h-px w-10 bg-gradient-to-r from-[#d4a35c] to-transparent" />Search</p>
            <SearchHero query={query} />
            <p className="mt-5 text-[14px] text-ivory/70" aria-live="polite">
              {query
                ? count
                  ? `${count} ${count === 1 ? 'result' : 'results'} for “${query}”`
                  : `No results for “${query}”`
                : 'What are you looking for?'}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <Link
                  key={s}
                  to={`/search?q=${encodeURIComponent(s)}`}
                  className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[12px] tracking-wide text-ivory transition-colors hover:border-transparent hover:bg-gradient-to-r hover:from-[#f0d6a4] hover:to-[#d4a35c] hover:text-espresso"
                >
                  {s}
                </Link>
              ))}
            </div>
          </Reveal>
        </div>
        </div>
      </header>

      {!isReady ? (
        <ListingSkeleton />
      ) : query && count > 0 ? (
        <ProductListing base={products} searchPlaceholder="Refine your search…" />
      ) : (
        <ProductSection
          eyebrow={query ? 'You might like' : 'Popular right now'}
          title="Trending Now"
          products={trendingProducts}
          linkTo="/shop/trending"
          variant="carousel"
          limit={10}
        />
      )}
    </>
  )
}
