import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, ChevronDown, Headphones, Heart, Menu, Search, ShoppingBag, User } from 'lucide-react'
import Logo, { Monogram } from '../ui/Logo'
import MobileMenu from './MobileMenu'
import SearchOverlay from './SearchOverlay'
import { mainNav } from '../../data/site'
import { unsplash } from '../../data/images'
import { useStore } from '../../context/store-context'
import { useAuth } from '../../context/auth-context'
import { useBrandNavigate } from '../../context/transition-context'

const iconProps = { size: 20, strokeWidth: 1.25 }

export default function Navbar() {
  const { pathname } = useLocation()
  const { bagCount, wishlist } = useStore()
  const { user, isAuthenticated } = useAuth()
  const brandNavigate = useBrandNavigate()
  const isHome = pathname === '/'

  const [scrolled, setScrolled] = useState(false)
  const [activeMega, setActiveMega] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close any open panel when the route changes.
  // (Adjusting state during render is React's recommended pattern for this.)
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setActiveMega(null)
    setMobileOpen(false)
    setSearchOpen(false)
  }

  // Transparent over the homepage hero until the user scrolls or opens a menu.
  const solid = !isHome || scrolled || activeMega !== null
  const megaItem = mainNav.find((item) => item.label === activeMega)

  const tone = solid ? 'text-ink' : 'text-ivory'
  const hoverBg = `transition-colors ${solid ? 'hover:bg-[#1c1510]/[0.06]' : 'hover:bg-ivory/15'}`
  // Sentence-case links; the active page gets a short gold underline.
  const linkClass =
    'relative inline-flex items-center gap-1 py-2 text-[14px] font-medium whitespace-nowrap transition-opacity hover:opacity-100 ' +
    'after:absolute after:-bottom-0.5 after:left-1/2 after:h-[2px] after:w-0 after:-translate-x-1/2 after:rounded-full after:bg-gradient-to-r after:from-[#f0d6a4] after:to-[#d4a35c] after:transition-all after:duration-500 ' +
    'hover:after:w-5 aria-[current=page]:after:w-6'
  const badgeClass =
    'absolute top-0.5 right-0 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-sale px-1 text-[9px] font-semibold text-ivory tabular-nums shadow-[0_4px_10px_-3px_rgb(120_30_20/0.6)] ring-2 ring-white/70'

  return (
    <>
      <header
        className={`sticky top-0 z-50 transition-colors duration-500 ${
          solid ? 'border-b border-[#eadfcd] bg-[#f7f1e7]/85 shadow-[0_14px_34px_-26px_rgb(80_55_25/0.55)] backdrop-blur-xl' : 'border-b border-transparent bg-transparent'
        }`}
        onMouseLeave={() => setActiveMega(null)}
      >
        <nav
          aria-label="Main"
          className={`container-luxe flex h-16 items-center gap-3 lg:h-20 xl:gap-8 ${tone} transition-colors duration-500`}
        >
          {/* Left: hamburger (mobile) + logo */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              className={`-ml-2 rounded-full p-2 ${hoverBg} xl:hidden`}
            >
              <Menu {...iconProps} />
            </button>
            <Logo light={!solid} variant="full" markClassName="hidden sm:block" className="transition-colors duration-500" />
          </div>

          {/* Primary links (desktop) */}
          <ul className="hidden items-center gap-6 xl:flex 2xl:gap-8">
            <li onMouseEnter={() => setActiveMega(null)}>
              <NavLink to="/" end onFocus={() => setActiveMega(null)} className={linkClass}>
                Home
              </NavLink>
            </li>
            {mainNav.map((item) => (
              <li
                key={item.label}
                className={item.wideOnly ? 'hidden min-[1680px]:block' : undefined}
                onMouseEnter={() => setActiveMega(item.mega ? item.label : null)}
              >
                <NavLink
                  to={item.to}
                  end
                  onFocus={() => setActiveMega(item.mega ? item.label : null)}
                  className={`${linkClass} ${item.accent && solid ? 'text-sale' : ''}`}
                >
                  {item.label}
                  {item.mega && (
                    <ChevronDown
                      size={13}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className={`transition-transform duration-300 ${activeMega === item.label ? 'rotate-180' : ''}`}
                    />
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Search pill — opens the search overlay */}
          <div className="flex min-w-0 flex-1 justify-end xl:justify-center">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className={`hidden h-11 w-full max-w-[400px] items-center gap-3 rounded-full border px-5 text-left text-[13px] backdrop-blur-md transition-colors duration-500 md:flex xl:hidden min-[1440px]:flex ${
                solid
                  ? 'border-[#eadfcd] bg-white/80 text-stone shadow-[0_10px_26px_-20px_rgb(80_55_25/0.6)] hover:border-gold/50'
                  : 'border-ivory/25 bg-ivory/15 text-ivory/80 hover:bg-ivory/25'
              }`}
            >
              <Search size={17} strokeWidth={1.5} className="shrink-0" />
              <span className="truncate">Search for products…</span>
            </button>
          </div>

          {/* Right: utility icons */}
          <div className="flex shrink-0 items-center justify-end gap-0.5 sm:gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className={`rounded-full p-2 ${hoverBg} md:hidden xl:block min-[1440px]:hidden`}
            >
              <Search {...iconProps} />
            </button>
            <Link to="/pages/contact" aria-label="Customer support" title="Customer support" className={`hidden rounded-full p-2 ${hoverBg} sm:block`}>
              <Headphones {...iconProps} />
            </Link>
            <Link to="/wishlist" aria-label={`Wishlist (${wishlist.length} items)`} className={`relative rounded-full p-2 ${hoverBg}`}>
              <Heart {...iconProps} />
              {wishlist.length > 0 && (
                <span className={badgeClass}>{wishlist.length}</span>
              )}
            </Link>
            <Link to="/bag" aria-label={`Shopping bag (${bagCount} items)`} className={`relative rounded-full p-2 ${hoverBg}`}>
              <ShoppingBag {...iconProps} />
              <AnimatePresence>
                {bagCount > 0 && (
                  <motion.span
                    key={bagCount}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    className={badgeClass}
                  >
                    {bagCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
            {isAuthenticated ? (
              <Link
                to={user.role === 'admin' ? '/admin/dashboard' : '/account'}
                aria-label={`My account (signed in as ${user.name})`}
                title={user.name}
                className={`relative -mr-1 ml-1 hidden items-center gap-1 rounded-full p-1 ${hoverBg} sm:flex`}
              >
                <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#f0d6a4] to-[#d4a35c] font-display text-[15px] font-semibold text-espresso shadow-[0_6px_16px_-6px_rgb(212_163_92/0.9)] ring-2 ring-white/70">
                  {user.name.trim().charAt(0).toUpperCase()}
                  <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full bg-emerald-600 ring-2 ring-ivory" />
                </span>
                <ChevronDown size={14} strokeWidth={1.5} aria-hidden="true" className="hidden opacity-70 lg:block" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => brandNavigate('/login')}
                aria-label="Sign in"
                title="Sign in"
                className={`relative -mr-1 ml-1 hidden rounded-full p-1 ${hoverBg} sm:block`}
              >
                <span className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors duration-500 ${solid ? 'border-[#eadfcd] bg-white/80' : 'border-ivory/30 bg-ivory/15'}`}>
                  <User size={17} strokeWidth={1.4} />
                </span>
              </button>
            )}
          </div>
        </nav>

        {/* Desktop mega menu — staggered columns, numbered links, editorial feature */}
        <AnimatePresence>
          {megaItem?.mega && (
            <motion.div
              key={megaItem.label}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 top-full hidden px-4 pt-2 pb-4 sm:px-6 lg:px-10 xl:block"
            >
              <div className="relative mx-auto max-w-[1560px] overflow-hidden rounded-[26px] border border-white/80 bg-[#fbf7f0]/95 shadow-[0_40px_70px_-40px_rgb(80_55_25/0.6)] backdrop-blur-xl">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_70%_at_100%_0%,rgb(232_205_160/0.35),transparent_70%)]" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 text-[#9c6c2c]/[0.06]">
                <Monogram size={360} framed={false} />
              </div>
              <div className="container-luxe relative grid grid-cols-12 gap-10 py-12">
                <motion.div
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="col-span-2 flex flex-col justify-between border-r border-[#f1e8da] pr-6"
                >
                  <div>
                    <p className="eyebrow text-gold-deep">AVENZA</p>
                    <p className="mt-3 font-display text-4xl text-ink italic">{megaItem.label}</p>
                  </div>
                  <Link to={megaItem.to} onClick={() => setActiveMega(null)} className="lux-pill-gold group self-start px-4 py-2 text-[11px] tracking-[0.16em] uppercase">
                    <span>Shop all</span>
                    <ArrowRight size={13} strokeWidth={1.5} className="transition-transform duration-500 group-hover:translate-x-1" />
                  </Link>
                </motion.div>
                {megaItem.mega.columns.map((col, ci) => (
                  <div key={col.title} className="col-span-3">
                    <p className="eyebrow mb-6 text-gold-deep">{col.title}</p>
                    <ul className="space-y-3">
                      {col.links.map((link, li) => (
                        <motion.li
                          key={link.label}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.12 + ci * 0.08 + li * 0.04, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <Link to={link.to} onClick={() => setActiveMega(null)} className="group flex items-baseline gap-3 text-ink">
                            <span className="w-5 text-[10px] tracking-[0.1em] text-gold-deep tabular-nums">{String(li + 1).padStart(2, '0')}</span>
                            <span className="font-display text-xl transition-transform duration-500 ease-[var(--ease-luxe)] group-hover:translate-x-1.5 group-hover:italic group-hover:text-gold-deep">{link.label}</span>
                          </Link>
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                ))}
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.15, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="col-span-4"
                >
                  <Link to={megaItem.to} onClick={() => setActiveMega(null)} className="group relative block aspect-[4/3] overflow-hidden rounded-[22px] bg-sand shadow-[0_24px_50px_-30px_rgb(30_24_20/0.7)]">
                    <img
                      src={unsplash(megaItem.mega.image, 800, 600)}
                      alt={megaItem.mega.imageLabel}
                      className="h-full w-full object-cover transition-transform duration-[1.4s] ease-[var(--ease-luxe)] group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1c1510]/75 via-[#1c1510]/10 to-transparent" />
                    <span className="absolute top-4 left-4 rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] px-3 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-espresso uppercase shadow-[0_6px_14px_-6px_rgb(212_163_92/0.9)]">Featured</span>
                    <div className="absolute inset-x-6 bottom-6 flex items-end justify-between text-ivory">
                      <div>
                        <p className="font-display text-3xl">{megaItem.mega.imageLabel}</p>
                        <p className="eyebrow mt-2 opacity-90">Discover now</p>
                      </div>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-ivory/60 transition-all duration-500 group-hover:rotate-45 group-hover:border-gold group-hover:bg-gold group-hover:text-ink">
                        <ArrowUpRight size={16} strokeWidth={1.25} />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}
