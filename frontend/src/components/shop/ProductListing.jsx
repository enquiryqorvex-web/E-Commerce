import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'
import ProductGrid from '../product/ProductGrid'
import Button from '../ui/Button'
import FilterPanel from './FilterPanel'
import FilterDrawer from './FilterDrawer'
import ActiveFilters from './ActiveFilters'
import useProductFilters from '../../hooks/useProductFilters'
import { SORT_OPTIONS } from '../../utils/productFilters'

const PAGE_SIZE = 12

/** Debounced "search within these results" field, synced with ?q= */
function ListingSearch({ value, onCommit, placeholder }) {
  const [text, setText] = useState(value)
  const [prev, setPrev] = useState(value)
  const timer = useRef()

  if (prev !== value) {
    setPrev(value)
    setText(value)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  const change = (next) => {
    setText(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => onCommit(next.trim()), 300)
  }

  return (
    <div className="relative order-last flex min-w-0 basis-full items-center rounded-full border border-[#eadfcd] bg-white/80 transition-[border-color,box-shadow] focus-within:border-gold/60 focus-within:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] sm:order-none sm:flex-1 sm:basis-auto sm:max-w-xs">
      <Search size={15} strokeWidth={1.5} className="pointer-events-none absolute left-3.5 text-gold-deep" />
      <input
        type="search"
        value={text}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            clearTimeout(timer.current)
            onCommit(text.trim())
          }
        }}
        placeholder={placeholder}
        aria-label="Search products by name"
        className="w-full bg-transparent py-2 pr-9 pl-10 text-[13px] placeholder:text-taupe focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <button
          type="button"
          onClick={() => {
            clearTimeout(timer.current)
            setText('')
            onCommit('')
          }}
          aria-label="Clear search"
          className="absolute right-2 rounded-full p-1 text-stone transition-colors hover:bg-[#f1e8da] hover:text-ink"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      )}
    </div>
  )
}

/** Paginated grid; remounted (via key) whenever the filters change. */
function Results({ products, columns }) {
  const [visible, setVisible] = useState(PAGE_SIZE)
  const shown = products.slice(0, visible)

  return (
    <>
      <ProductGrid products={shown} columns={columns} />
      {products.length > PAGE_SIZE && (
        <div className="mt-16 flex flex-col items-center gap-5">
          <p className="text-[12px] tracking-[0.15em] text-taupe uppercase">
            Showing {shown.length} of {products.length}
          </p>
          <div className="h-1.5 w-48 overflow-hidden rounded-full bg-[#f1e8da]">
            <div className="h-full rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] transition-all duration-500" style={{ width: `${(shown.length / products.length) * 100}%` }} />
          </div>
          {visible < products.length && (
            <Button variant="outline" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              Load more
            </Button>
          )}
        </div>
      )}
    </>
  )
}

/**
 * Complete product listing: search-within, filters (sidebar on desktop,
 * drawer on mobile), active filter chips, sorting and pagination.
 */
export default function ProductListing({ base, searchPlaceholder = 'Search by product name…', emptyAction }) {
  const listing = useProductFilters(base)
  const { filters, results, facets, activeCount, toggleValue, setValue, setPriceRange, clearAll } = listing
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const panel = (
    <FilterPanel filters={filters} facets={facets} toggleValue={toggleValue} setPriceRange={setPriceRange} />
  )
  const filterKey = JSON.stringify(filters)

  return (
    <>
      {/* Toolbar */}
      <div className="sticky top-16 z-30 pt-5 lg:top-20 lg:pt-6">
        <div className="container-luxe">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-[22px] border border-white/80 bg-white/85 px-3 py-2.5 shadow-[0_18px_44px_-30px_rgb(80_55_25/0.5)] backdrop-blur-md sm:flex-nowrap sm:gap-5 sm:rounded-full sm:px-3.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex shrink-0 items-center gap-2 rounded-full bg-[#1c1510] px-4 py-2 text-[11px] font-medium tracking-[0.2em] text-gold-light uppercase lg:hidden"
          >
            <SlidersHorizontal size={15} strokeWidth={1.5} />
            Filters
            {activeCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] px-1 text-[9px] text-espresso">
                {activeCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-expanded={sidebarOpen}
            className="hidden shrink-0 items-center gap-2 rounded-full bg-[#1c1510] px-4 py-2 text-[11px] font-medium tracking-[0.2em] text-gold-light uppercase transition-shadow hover:shadow-[0_8px_20px_-10px_rgb(30_24_20/0.8)] lg:flex"
          >
            <SlidersHorizontal size={15} strokeWidth={1.5} />
            {sidebarOpen ? 'Hide filters' : 'Show filters'}
            {activeCount > 0 && <span className="text-ivory/60">({activeCount})</span>}
          </button>

          <span className="hidden h-5 w-px bg-[#eadfcd] sm:block" />
          <ListingSearch value={filters.q} onCommit={(q) => setValue('q', q)} placeholder={searchPlaceholder} />

          <p className="ml-auto hidden shrink-0 text-[11px] tracking-[0.15em] text-taupe uppercase md:block" aria-live="polite">
            {results.length} {results.length === 1 ? 'piece' : 'pieces'}
          </p>

          <label className="relative ml-auto flex shrink-0 items-center gap-2 rounded-full border border-[#eadfcd] bg-white/70 pr-3 pl-4 text-[11px] tracking-[0.18em] uppercase transition-colors focus-within:border-gold/60 hover:border-gold/50 md:ml-0">
            <span className="hidden text-taupe sm:inline">Sort</span>
            <select
              value={filters.sort}
              onChange={(e) => setValue('sort', e.target.value)}
              aria-label="Sort products"
              className="max-w-[7.5rem] cursor-pointer appearance-none truncate bg-transparent py-2 pr-6 text-[11px] tracking-[0.15em] uppercase focus:outline-none sm:max-w-none"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} strokeWidth={1.5} className="pointer-events-none absolute right-3 text-gold-deep" />
          </label>
        </div>
        </div>
      </div>

      <div className="container-luxe py-8 lg:py-12">
        <div className="flex gap-10 xl:gap-14">
          {/* Desktop sidebar */}
          {sidebarOpen && (
            <aside className="hidden w-64 shrink-0 lg:block xl:w-72" aria-label="Product filters">
              <div className="no-scrollbar sticky top-44 max-h-[calc(100vh-12rem)] overflow-y-auto pb-8">
                {panel}
                {activeCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="mt-5 w-full rounded-full border border-[#d9c7a8] bg-white/60 py-3.5 text-[11px] font-medium tracking-[0.22em] uppercase transition-colors hover:border-[#1c1510] hover:bg-[#1c1510] hover:text-gold-light"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            </aside>
          )}

          <div className="min-w-0 flex-1">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <p className="text-[12px] tracking-[0.15em] text-taupe uppercase md:hidden">
                {results.length} {results.length === 1 ? 'piece' : 'pieces'}
              </p>
              <ActiveFilters
                filters={filters}
                facets={facets}
                toggleValue={toggleValue}
                setPriceRange={setPriceRange}
                setValue={setValue}
                clearAll={clearAll}
              />
            </div>

            {results.length ? (
              <Results key={filterKey} products={results} columns={sidebarOpen ? 3 : 4} />
            ) : (
              <div className="lux-card flex flex-col items-center px-6 py-20 text-center">
                <span className="lux-icon h-16 w-16">
                  <Search size={26} strokeWidth={1.25} />
                </span>
                <p className="mt-6 font-display text-3xl">No pieces match.</p>
                <p className="mt-3 max-w-sm text-stone">
                  {filters.q
                    ? `Nothing matches “${filters.q}” with these filters. Try a different word or remove a filter.`
                    : 'Try removing a filter or widening the price range.'}
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Button variant="outline" onClick={() => clearAll({ query: true })}>
                    Clear all filters
                  </Button>
                  {emptyAction}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <FilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onClear={clearAll}
        activeCount={activeCount}
        resultCount={results.length}
      >
        {panel}
      </FilterDrawer>
    </>
  )
}
