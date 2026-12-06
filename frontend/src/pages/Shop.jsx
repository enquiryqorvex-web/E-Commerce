import { Link, useParams } from 'react-router-dom'
import PageHeader from '../components/ui/PageHeader'
import ProductListing from '../components/shop/ProductListing'
import Button from '../components/ui/Button'
import NotFound from './NotFound'
import { useCatalog } from '../context/catalog-context'
import ListingSkeleton from '../components/shop/ListingSkeleton'
import { categoryMeta } from '../data/site'

/** Department links shown under the page title. */
const shopLinks = [
  { label: 'Shop All', to: '/shop/all' },
  { label: 'Women', to: '/shop/women' },
  { label: 'Men', to: '/shop/men' },
  { label: 'Unisex', to: '/shop/unisex' },
  { label: 'New Arrivals', to: '/shop/new' },
  { label: 'Trending', to: '/shop/trending' },
  { label: 'Sale', to: '/shop/sale' },
]

/**
 * Listing page for /shop/:category — Shop All, Women, Men, Unisex,
 * New Arrivals, Trending, Sale, Best Sellers and Accessories.
 */
export default function Shop() {
  const { category } = useParams()
  const { getProductsForCategory, isReady } = useCatalog()
  const base = getProductsForCategory(category)
  const meta = categoryMeta[category]
  if (!meta) return <NotFound />

  return (
    <>
      <PageHeader title={meta.title} intro={meta.intro} eyebrow={meta.eyebrow} image={meta.image} imagePosition="object-[50%_30%]" crumbs={[{ label: meta.title }]}>
        <nav aria-label="Shop departments" className="no-scrollbar -mx-4 mt-8 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex gap-2">
            {shopLinks.map((l) => {
              const active = l.to === `/shop/${category}`
              return (
                <li key={l.to} className="shrink-0">
                  <Link
                    to={l.to}
                    aria-current={active ? 'page' : undefined}
                    className={`block rounded-full border px-4 py-2 text-[11px] font-medium tracking-[0.18em] uppercase transition-colors ${
                      active
                        ? 'border-transparent bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] text-espresso shadow-[0_6px_14px_-6px_rgb(212_163_92/0.9)]'
                        : 'border-white/15 bg-white/10 text-ivory hover:border-gold-light/60 hover:text-gold-light'
                    }`}
                  >
                    {l.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </PageHeader>

      {/* key: reset local UI state (search box, pagination) when switching category */}
      {!isReady ? (
        <ListingSkeleton />
      ) : (
        <ProductListing
          key={category}
          base={base}
          searchPlaceholder={`Search ${meta.title.toLowerCase()}…`}
          emptyAction={
            category !== 'all' && (
              <Button to="/shop/all" variant="primary">
                Shop all
              </Button>
            )
          }
        />
      )}
    </>
  )
}
