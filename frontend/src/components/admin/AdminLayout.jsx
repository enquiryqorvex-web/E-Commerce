import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Bell,
  Boxes,
  ChevronDown,
  ExternalLink,
  FolderTree,
  House,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Store,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import { Monogram, Wordmark } from '../ui/Logo'
import Toast from '../ui/Toast'
import ScrollToTop from '../../utils/ScrollToTop'
import { useAuth } from '../../context/auth-context'
import { adminApi } from '../../api/adminApi'

const NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: House, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/profile', label: 'Settings', icon: Settings },
]

/** The portal always greets the signed-in operator as "Admin". */
const ADMIN_NAME = 'Admin'

function AdminAvatar({ size = 'h-10 w-10' }) {
  return (
    <span aria-hidden="true" className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f0d6a4] via-[#d4a35c] to-[#9c7036] text-espresso shadow-[0_6px_16px_-6px_rgb(156_112_54/0.8)] ring-2 ring-white/70`}>
      <Monogram size={18} framed={false} />
    </span>
  )
}

/** Small dropdown used by both profile triggers (sidebar footer and top bar). */
function ProfileMenu({ open, onClose, align = 'right', up = false }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: up ? 6 : -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: up ? 6 : -6 }}
          className={`absolute z-50 w-52 overflow-hidden rounded-xl border border-gold/25 bg-white py-1.5 text-[13px] text-ink shadow-[0_20px_40px_-16px_rgb(30_24_20/0.45)] ${align === 'right' ? 'right-0' : 'left-0'} ${up ? 'bottom-full mb-2' : 'top-full mt-2'}`}
        >
          <Link to="/admin/profile" onClick={onClose} className="flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-gold/[0.08] hover:text-gold-deep">
            <UserCog size={15} strokeWidth={1.5} /> My profile
          </Link>
          <Link to="/" onClick={onClose} className="flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-gold/[0.08] hover:text-gold-deep">
            <ExternalLink size={15} strokeWidth={1.5} /> View store
          </Link>
          <button
            type="button"
            onClick={() => {
              logout()
              navigate('/admin/login', { replace: true })
            }}
            className="flex w-full items-center gap-2.5 border-t border-ink/[0.06] px-4 py-2.5 text-left text-sale transition-colors hover:bg-sale/[0.06]"
          >
            <LogOut size={15} strokeWidth={1.5} /> Logout
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Sidebar({ onNavigate, alerts }) {
  const { user } = useAuth()
  const [menu, setMenu] = useState(false)
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#1c1510] text-ivory">
      {/* Warm sheen + flowing gold lines, as on the mockup */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_50%_at_0%_0%,rgb(176_141_87/0.16),transparent_60%),radial-gradient(90%_40%_at_100%_100%,rgb(212_163_92/0.22),transparent_70%)]" />
      <svg aria-hidden="true" viewBox="0 0 240 300" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-72 w-full">
        <path d="M-10 300 C 60 220, 140 260, 260 120" fill="none" stroke="url(#sb-line)" strokeWidth="1.2" />
        <path d="M-10 280 C 80 210, 150 240, 260 160" fill="none" stroke="url(#sb-line)" strokeWidth="0.8" opacity="0.6" />
        <defs>
          <linearGradient id="sb-line" x1="0" x2="1">
            <stop offset="0%" stopColor="#d4a35c" stopOpacity="0" />
            <stop offset="60%" stopColor="#d4a35c" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#f0d6a4" stopOpacity="0.1" />
          </linearGradient>
        </defs>
      </svg>

      <Link to="/admin/dashboard" onClick={onNavigate} aria-label="AVENZA admin — dashboard" className="relative flex h-24 items-center gap-3 px-8">
        <Monogram size={30} framed={false} className="text-gold-light" />
        <Wordmark className="text-xl tracking-[0.3em]" />
      </Link>

      <nav aria-label="Admin" className="relative flex-1 overflow-y-auto px-4 pb-4">
        <ul className="space-y-1.5">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3.5 rounded-xl px-4 py-3 text-[14px] transition-all duration-300 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#f0d6a4] via-[#ddb06c] to-[#c38f4b] font-medium text-espresso shadow-[0_10px_24px_-10px_rgb(212_163_92/0.9),inset_0_1px_0_rgb(255_255_255/0.45)]'
                      : 'text-ivory/70 hover:bg-ivory/[0.06] hover:text-ivory'
                  }`
                }
              >
                <Icon size={18} strokeWidth={1.6} />
                <span className="flex-1">{label}</span>
                {label === 'Orders' && alerts.pendingOrders > 0 && (
                  <span className="rounded-full bg-gold px-2 py-px text-[10px] font-semibold text-espresso">{alerts.pendingOrders}</span>
                )}
                {label === 'Inventory' && alerts.lowStockProducts > 0 && (
                  <span className="rounded-full border border-gold/50 px-2 py-px text-[10px] text-gold-light">{alerts.lowStockProducts}</span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Storefront card (stands in for the mockup's upgrade card) */}
      <div className="relative mx-4 mb-4 rounded-2xl border border-gold/20 bg-gradient-to-br from-[#2b2119] to-[#1f1812] p-4 shadow-[inset_0_1px_0_rgb(216_191_143/0.12)]">
        <p className="flex items-center gap-2 text-[14px] font-medium text-ivory">
          <Store size={17} strokeWidth={1.6} className="text-gold-light" /> Your storefront
        </p>
        <p className="mt-1.5 text-[12px] leading-snug text-ivory/55">See AVENZA exactly as your customers do.</p>
        <Link
          to="/"
          onClick={onNavigate}
          className="mt-3.5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] px-4 py-2 text-[12px] font-semibold text-espresso shadow-[0_8px_18px_-8px_rgb(212_163_92/0.9)] transition-transform hover:-translate-y-0.5"
        >
          View store <ArrowRight size={13} strokeWidth={2} />
        </Link>
      </div>

      <div className="relative border-t border-ivory/[0.08] px-4 py-4">
        <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} className="flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-ivory/[0.05]">
          <AdminAvatar />
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-medium">{ADMIN_NAME}</span>
            <span className="block truncate text-[11px] text-ivory/50">{user?.email}</span>
          </span>
          <ChevronDown size={16} className={`text-ivory/60 transition-transform ${menu ? 'rotate-180' : ''}`} />
        </button>
        <ProfileMenu open={menu} onClose={() => setMenu(false)} align="left" up />
      </div>
    </div>
  )
}

const SEARCH_TARGETS = [
  { label: 'Orders', to: '/admin/orders', icon: ShoppingBag },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Products', to: '/admin/products', icon: Package },
]

/** Pill search: pick where to look (orders, customers or products). ⌘K / Ctrl+K focuses it. */
function GlobalSearch() {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const [q, setQ] = useState('')
  const [focused, setFocused] = useState(false)
  const [isMac] = useState(() => /Mac|iPhone|iPad/.test(navigator.platform))

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (to) => {
    navigate(`${to}?q=${encodeURIComponent(q.trim())}`)
    setQ('')
    inputRef.current?.blur()
  }

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        if (q.trim()) go('/admin/orders')
      }}
      className="relative w-full max-w-md"
    >
      <Search size={17} strokeWidth={1.6} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-stone" />
      <input
        ref={inputRef}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        placeholder="Search orders, customers, products…"
        aria-label="Search orders, customers or products"
        className="w-full rounded-full border border-[#eadfcd] bg-white/80 py-3 pr-16 pl-11 text-[13px] shadow-[0_6px_20px_-14px_rgb(60_40_20/0.4)] backdrop-blur transition-[border-color,box-shadow] placeholder:text-stone/80 focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-3.5 hidden -translate-y-1/2 rounded-md border border-ink/10 bg-ivory px-1.5 py-0.5 font-sans text-[10px] text-stone sm:block">
        {isMac ? '⌘' : 'Ctrl'} K
      </kbd>
      <AnimatePresence>
        {focused && q.trim() && (
          <motion.ul
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-gold/25 bg-white py-1.5 text-[13px] shadow-[0_20px_40px_-16px_rgb(30_24_20/0.4)]"
          >
            {SEARCH_TARGETS.map(({ label, to, icon: Icon }) => (
              <li key={to}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(to)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-gold/[0.08]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold/15 text-gold-deep"><Icon size={14} strokeWidth={1.6} /></span>
                  <span className="flex-1 truncate">
                    Search <span className="font-medium">{label.toLowerCase()}</span> for “{q.trim()}”
                  </span>
                  <ArrowRight size={14} className="text-gold-deep" />
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </form>
  )
}

/** Admin shell: dark gold-accented sidebar (drawer on mobile), search + alerts top bar, page outlet. */
export default function AdminLayout() {
  const { pathname } = useLocation()
  const [drawer, setDrawer] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [alerts, setAlerts] = useState({ pendingOrders: 0, lowStockProducts: 0, outOfStockProducts: 0 })

  // Refresh the alert counts on every page change
  useEffect(() => {
    let cancelled = false
    adminApi
      .stats(7)
      .then(({ data }) => !cancelled && setAlerts(data.totals))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [pathname])

  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setDrawer(false)
    setBellOpen(false)
    setMenu(false)
  }

  const alertCount = alerts.pendingOrders + alerts.lowStockProducts

  return (
    <div className="relative min-h-screen bg-[#f7f1e7] text-ink">
      {/* Soft satin light across the canvas */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[radial-gradient(60%_40%_at_70%_0%,rgb(255_255_255/0.9),transparent_70%),radial-gradient(50%_40%_at_100%_10%,rgb(232_205_160/0.45),transparent_70%),radial-gradient(40%_50%_at_30%_100%,rgb(232_214_186/0.5),transparent_70%)]" />
      <ScrollToTop />
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 rounded-r-[28px] shadow-[12px_0_40px_-20px_rgb(30_24_20/0.6)] lg:block">
        <div className="h-full overflow-hidden rounded-r-[28px]">
          <Sidebar alerts={alerts} />
        </div>
      </aside>

      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
            <motion.div className="absolute inset-0 bg-espresso/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside className="absolute inset-y-0 left-0 w-72" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.3 }}>
              <Sidebar alerts={alerts} onNavigate={() => setDrawer(false)} />
              <button type="button" onClick={() => setDrawer(false)} aria-label="Close menu" className="absolute top-4 -right-12 p-2 text-ivory">
                <X size={22} />
              </button>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="relative lg:pl-60">
        <header className="sticky top-0 z-30 flex h-20 items-center gap-4 bg-[#f7f1e7]/80 px-4 backdrop-blur-md sm:px-8">
          <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu" className="-ml-2 p-2 lg:hidden">
            <Menu size={20} strokeWidth={1.4} />
          </button>
          <GlobalSearch />

          <div className="relative ml-auto">
            <button
              type="button"
              onClick={() => setBellOpen((o) => !o)}
              aria-expanded={bellOpen}
              aria-label={`Notifications (${alertCount})`}
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#eadfcd] bg-white/80 shadow-[0_6px_20px_-14px_rgb(60_40_20/0.4)] transition-colors hover:text-gold-deep"
            >
              <Bell size={19} strokeWidth={1.5} />
              {alertCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#d64545] px-1 text-[10px] font-semibold text-white ring-2 ring-[#f7f1e7]">
                  {alertCount}
                </span>
              )}
            </button>
            <AnimatePresence>
              {bellOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-gold/25 bg-white text-[13px] shadow-[0_20px_40px_-16px_rgb(30_24_20/0.45)]"
                >
                  <p className="bg-[#1c1510] px-4 py-3 text-[11px] font-medium tracking-[0.16em] text-gold-light uppercase">Needs attention</p>
                  <Link to="/admin/orders?status=confirmed" className="flex justify-between px-4 py-3 transition-colors hover:bg-gold/[0.07] hover:text-gold-deep">
                    <span>Orders awaiting fulfilment</span><span className="font-medium">{alerts.pendingOrders}</span>
                  </Link>
                  <Link to="/admin/inventory?stock=low" className="flex justify-between px-4 py-3 transition-colors hover:bg-gold/[0.07] hover:text-gold-deep">
                    <span>Products low on stock</span><span className="font-medium">{alerts.lowStockProducts}</span>
                  </Link>
                  <Link to="/admin/inventory?stock=out" className="flex justify-between px-4 py-3 transition-colors hover:bg-gold/[0.07] hover:text-gold-deep">
                    <span>Out of stock</span><span className="font-medium text-sale">{alerts.outOfStockProducts}</span>
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative">
            <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Account menu" className="flex items-center gap-3 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-white/70">
              <AdminAvatar size="h-11 w-11" />
              <span className="hidden text-[14px] font-medium sm:block">{ADMIN_NAME}</span>
              <ChevronDown size={16} className={`hidden text-stone transition-transform sm:block ${menu ? 'rotate-180' : ''}`} />
            </button>
            <ProfileMenu open={menu} onClose={() => setMenu(false)} />
          </div>
        </header>

        <main id="main" className="px-4 pt-2 pb-10 sm:px-8">
          <Outlet />
        </main>
      </div>
      <Toast />
    </div>
  )
}
