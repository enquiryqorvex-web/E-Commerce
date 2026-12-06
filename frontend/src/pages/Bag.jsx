import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Heart, ShoppingBag, X } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import Button from '../components/ui/Button'
import QuantitySelector from '../components/ui/QuantitySelector'
import OrderSummary from '../components/checkout/OrderSummary'
import { useCatalog } from '../context/catalog-context'
import { useAuth } from '../context/auth-context'
import { productImage } from '../utils/productImage'
import { formatPrice } from '../utils/format'
import { useStore } from '../context/store-context'

export default function Bag() {
  const { bag, updateQuantity, removeFromBag, syncing, cartSummary, toggleWishlist, isWishlisted } = useStore()
  const { getProductById, isOnline, isReady } = useCatalog()
  const { isAuthenticated, status: authStatus } = useAuth()

  const lines = bag.map((item) => ({ ...item, product: getProductById(item.productId) })).filter((l) => l.product)
  const issueFor = (key) => cartSummary?.issues?.find((i) => String(i.itemId) === String(key))

  if (!isReady || syncing || authStatus === 'checking' || (lines.length > 0 && !cartSummary)) {
    return (
      <>
        <PageHeader title="Shopping Bag" crumbs={[{ label: 'Bag' }]} />
        <section className="container-luxe grid gap-12 py-10 lg:grid-cols-12" role="status" aria-label="Loading your bag">
          <div className="space-y-4 lg:col-span-8">
            {[0, 1].map((i) => (
              <div key={i} className="lux-card flex gap-6 p-4">
                <div className="store-skeleton h-40 w-32 rounded-[16px]" />
                <div className="flex-1 space-y-3 pt-2">
                  <div className="store-skeleton h-5 w-1/2 rounded-full" />
                  <div className="store-skeleton h-4 w-1/4 rounded-full" />
                </div>
              </div>
            ))}
          </div>
          <div className="store-skeleton h-80 rounded-[22px] lg:col-span-4" />
        </section>
      </>
    )
  }

  return (
    <>
      <PageHeader title="Shopping Bag" eyebrow="Your selection" crumbs={[{ label: 'Bag' }]} />

      {lines.length === 0 ? (
        <section className="container-luxe py-10 lg:py-14">
          <div className="lux-card flex flex-col items-center px-6 py-16 text-center lg:py-24">
            <span className="lux-icon h-20 w-20">
              <ShoppingBag size={32} strokeWidth={1.1} />
            </span>
            <p className="mt-8 font-display text-3xl">Your bag is empty.</p>
            <span aria-hidden="true" className="gold-rule mt-4" />
            <p className="mt-3 max-w-sm text-stone">Discover the new season — pieces designed to be worn and loved.</p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Button to="/shop/new" variant="gold">Shop new arrivals</Button>
              <Button to="/wishlist" variant="outline">
                View wishlist
              </Button>
            </div>
          </div>
        </section>
      ) : (
        <section className="container-luxe grid gap-12 py-10 lg:grid-cols-12 lg:py-14">
          <div className="lg:col-span-8">
            {cartSummary?.issues?.length > 0 && (
              <div role="alert" className="mb-5 flex items-center gap-3 rounded-[18px] border border-sale/20 bg-[#fbeeee] p-4 text-[14px]">
                <AlertTriangle size={18} strokeWidth={1.5} className="shrink-0 text-sale" />
                <p>Some items have limited stock. Please update them before checking out.</p>
              </div>
            )}
            <ul className="space-y-4">
              <AnimatePresence initial={false}>
                {lines.map((line) => {
                  const issue = issueFor(line.key)
                  const onSale = Boolean(line.product.compareAtPrice)
                  return (
                    <motion.li
                      key={line.key}
                      layout
                      exit={{ opacity: 0, height: 0 }}
                      className="group/line lux-card flex gap-4 overflow-hidden p-3 sm:gap-6 sm:p-4"
                    >
                      <Link to={`/product/${line.product.slug}`} className="w-24 shrink-0 sm:w-32">
                        <div className="aspect-[3/4] overflow-hidden rounded-[16px] bg-sand ring-1 ring-transparent transition-shadow duration-500 group-hover/line:ring-gold/50">
                          <img src={productImage(line.product, 300)} alt={line.product.name} className="h-full w-full object-cover transition-transform duration-700 group-hover/line:scale-105" />
                        </div>
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col py-1 pr-1">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <Link to={`/product/${line.product.slug}`} className="font-display text-xl leading-tight transition-colors hover:text-gold-deep">
                              {line.product.name}
                            </Link>
                            <p className="mt-2 flex flex-wrap gap-1.5 text-[12px] text-stone">
                              <span className="rounded-full bg-[#f7f1e7] px-2.5 py-0.5">{line.color}</span>
                              <span className="rounded-full bg-[#f7f1e7] px-2.5 py-0.5">Size {line.size}</span>
                            </p>
                            <p className="mt-1.5 text-[13px]">
                              <span className={onSale ? 'text-sale' : ''}>{formatPrice(line.product.price)}</span>
                              {onSale && <span className="ml-2 text-taupe line-through">{formatPrice(line.product.compareAtPrice)}</span>}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromBag(line.key)}
                            aria-label={`Remove ${line.product.name}`}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f1e8da] text-stone transition-colors hover:bg-[#1c1510] hover:text-gold-light"
                          >
                            <X size={16} strokeWidth={1.25} />
                          </button>
                        </div>
                        {issue && <p className="mt-2 self-start rounded-full bg-[#fbeeee] px-3 py-1 text-[12px] text-sale" role="status">{issue.message}</p>}
                        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-[#f1e8da] pt-3">
                          <div className="flex items-center gap-4">
                            <QuantitySelector
                              size="sm"
                              value={line.quantity}
                              max={Math.max(1, Math.min(10, line.product.stock[line.size] ?? 1))}
                              onChange={(q) => updateQuantity(line.key, q)}
                              label={`Quantity of ${line.product.name}`}
                            />
                            {!isWishlisted(line.product.id) && (
                              <button
                                type="button"
                                onClick={() => toggleWishlist(line.product)}
                                className="flex items-center gap-1.5 rounded-full px-2 py-1 text-[12px] text-stone transition-colors hover:bg-[#f8ead2] hover:text-gold-deep"
                              >
                                <Heart size={14} strokeWidth={1.25} /> Save for later
                              </button>
                            )}
                          </div>
                          <p className="font-display text-xl tabular-nums">{formatPrice(line.product.price * line.quantity)}</p>
                        </div>
                      </div>
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>
          </div>

          <aside className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <OrderSummary summary={cartSummary} allowCoupon={isAuthenticated && isOnline}>
                {!isOnline ? (
                  <>
                    <Button className="mt-8 w-full" disabled>Checkout</Button>
                    <p className="mt-3 text-center text-[12px] text-taupe">Checkout is temporarily unavailable — we can’t reach our servers.</p>
                  </>
                ) : !isAuthenticated ? (
                  <>
                    <Button to="/login?redirect=/checkout" className="mt-8 w-full">Sign in to checkout</Button>
                    <p className="mt-3 text-center text-[12px] text-taupe">Your bag will be saved to your account. Have a discount code? Apply it at checkout.</p>
                  </>
                ) : (
                  <Button to="/checkout" variant="gold" className={`mt-8 w-full ${cartSummary?.canCheckout ? '' : 'pointer-events-none opacity-40'}`} aria-disabled={!cartSummary?.canCheckout}>
                    Proceed to checkout
                  </Button>
                )}
              </OrderSummary>
            </div>
          </aside>
        </section>
      )}
    </>
  )
}
