import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronRight, Heart, LayoutDashboard, LogOut, MapPin, Package, Settings, ShoppingBag } from 'lucide-react'
import Button from '../components/ui/Button'
import { Monogram } from '../components/ui/Logo'
import { editorial, unsplash } from '../data/images'
import BrandLoader from '../components/brand/BrandLoader'
import OrderStatusBadge from '../components/order/OrderStatusBadge'
import { useAuth } from '../context/auth-context'
import { useStore } from '../context/store-context'
import { ordersApi } from '../api/endpoints'
import { toApiError } from '../api/client'
import { formatDate, formatPrice } from '../utils/format'

const ease = [0.22, 1, 0.36, 1]

/** /account — the customer dashboard. Guests are sent to /login. */
export default function Account() {
  const { user, status, logout } = useAuth()
  const { bagCount, wishlist } = useStore()
  const navigate = useNavigate()
  const [orders, setOrders] = useState({ status: 'loading', items: [], error: '' })

  useEffect(() => {
    if (status !== 'authenticated') return
    let cancelled = false
    ordersApi
      .list({ limit: 3 })
      .then(({ data }) => !cancelled && setOrders({ status: 'ready', items: data, error: '' }))
      .catch((err) => !cancelled && setOrders({ status: 'error', items: [], error: toApiError(err).message }))
    return () => {
      cancelled = true
    }
  }, [status])

  if (status === 'checking') return <BrandLoader label="Loading your account" />
  if (status !== 'authenticated') return <Navigate to="/login?redirect=/account" replace />

  const firstName = user.name.split(' ')[0]
  const tiles = [
    { to: '/account/orders', icon: Package, label: 'My orders', value: 'Track, view and cancel orders' },
    { to: '/wishlist', icon: Heart, label: 'Wishlist', value: `${wishlist.length} saved piece${wishlist.length === 1 ? '' : 's'}` },
    { to: '/bag', icon: ShoppingBag, label: 'Shopping bag', value: `${bagCount} item${bagCount === 1 ? '' : 's'}` },
    { to: '/account/addresses', icon: MapPin, label: 'Addresses', value: user.address ? `${user.address.city}, ${user.address.country}` : 'Add a delivery address' },
    { to: '/account/profile', icon: Settings, label: 'Account settings', value: 'Profile, username & password' },
    ...(user.role === 'admin' ? [{ to: '/admin/dashboard', icon: LayoutDashboard, label: 'Admin dashboard', value: 'Manage the store' }] : []),
  ]

  return (
    <>
      {/* Welcome banner — the dashboard hero: espresso, gold glow, flowing gold lines */}
      <section className="container-luxe pt-5 lg:pt-7">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
          className="relative overflow-hidden rounded-[28px] bg-[#1c1510] text-ivory shadow-[0_34px_70px_-36px_rgb(30_24_20/0.85)]"
        >
          <motion.img
            src={unsplash(editorial.store, 1600)}
            alt=""
            initial={{ scale: 1.15, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.18 }}
            transition={{ duration: 2, ease }}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#1c1510] via-[#1c1510]/85 to-[#1c1510]/40" />
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_130%_at_80%_30%,rgb(150_105_55/0.5),transparent_70%)]" />
          <svg aria-hidden="true" viewBox="0 0 600 200" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-40">
            <motion.path d="M0 150 C 140 100, 260 210, 600 70" fill="none" stroke="#d4a35c" strokeWidth="0.8" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2, ease }} />
            <motion.path d="M0 176 C 160 120, 300 220, 600 104" fill="none" stroke="#d4a35c" strokeWidth="0.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.4, delay: 0.2, ease }} />
          </svg>
          <div className="grain absolute inset-0" aria-hidden="true" />
          <Monogram size={380} framed={false} className="pointer-events-none absolute -right-10 -bottom-24 text-gold/[0.09]" />
          <div className="relative flex flex-col gap-8 px-6 py-10 sm:flex-row sm:items-center sm:px-10 lg:px-14 lg:py-14">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, ease }}
              aria-hidden="true"
              className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f0d6a4] to-[#d4a35c] font-display text-4xl text-espresso shadow-[0_0_0_6px_rgb(212_163_92/0.15),0_18px_40px_-12px_rgb(212_163_92/0.7)]"
            >
              {firstName.charAt(0).toUpperCase()}
            </motion.div>
            <div>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-4">
                <span className="h-px w-10 bg-gradient-to-r from-[#d4a35c] to-transparent" />
                <p className="eyebrow text-gold-light">My account</p>
              </motion.div>
              <h1 className="mt-4 overflow-hidden pb-[0.08em] font-display text-5xl sm:text-6xl">
                <motion.span className="block" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ duration: 1, ease }}>
                  Welcome, <span className="lux-gold-text pr-[0.06em] italic">{firstName}</span>
                </motion.span>
              </h1>
              <p className="mt-4 text-[14px] text-ivory/70">
                {user.username ? <span className="text-gold-light">@{user.username}</span> : null}
                {user.username ? ' · ' : ''}
                {user.email} · Member since {formatDate(user.createdAt)}
              </p>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="container-luxe grid gap-8 py-10 lg:grid-cols-12 lg:gap-10 lg:py-14">
        <aside className="space-y-3 lg:col-span-4">
          {/* Dark highlight tile */}
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6, ease }} className="lux-card-dark p-6">
            <p className="eyebrow text-gold-light">At a glance</p>
            <dl className="relative mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5">
                <dt className="text-[11px] tracking-[0.16em] text-ivory/60 uppercase">In your bag</dt>
                <dd className="lux-gold-text mt-1 font-display text-3xl tabular-nums">{bagCount}</dd>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5">
                <dt className="text-[11px] tracking-[0.16em] text-ivory/60 uppercase">Saved pieces</dt>
                <dd className="lux-gold-text mt-1 font-display text-3xl tabular-nums">{wishlist.length}</dd>
              </div>
            </dl>
          </motion.div>

          {tiles.map(({ to, icon: Icon, label, value }, i) => (
            <motion.div key={to} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.06, duration: 0.6, ease }}>
              <Link
                to={to}
                className="lux-card group flex items-center gap-4 p-4 transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-0.5 hover:border-[#ecd3a6] hover:shadow-[0_24px_50px_-28px_rgb(80_55_25/0.6)] sm:p-5"
              >
                <span className="lux-icon h-11 w-11 transition-transform duration-500 group-hover:scale-105">
                  <Icon size={18} strokeWidth={1.4} />
                </span>
                <span className="flex-1">
                  <span className="block text-[13px] font-medium transition-colors group-hover:text-gold-deep">{label}</span>
                  <span className="text-[13px] text-stone">{value}</span>
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f5efe5] text-gold-deep transition-colors group-hover:bg-gradient-to-r group-hover:from-[#f0d6a4] group-hover:to-[#d4a35c] group-hover:text-espresso">
                  <ChevronRight size={15} strokeWidth={1.5} className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </motion.div>
          ))}
          <button
            type="button"
            onClick={() => {
              logout()
              navigate('/login', { replace: true })
            }}
            className="flex w-full items-center gap-4 rounded-[22px] border border-[#eadfcd] bg-white/50 p-4 text-left transition-colors hover:border-sale/40 hover:bg-sale/5 hover:text-sale sm:p-5"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f5efe5]">
              <LogOut size={18} strokeWidth={1.4} />
            </span>
            <span className="text-[13px] font-medium">Logout</span>
          </button>
        </aside>

        <div className="lux-card self-start p-6 sm:p-8 lg:col-span-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span aria-hidden="true" className="gold-rule mb-3 block" />
              <h2 className="font-display text-3xl">Recent orders</h2>
            </div>
            <Link to="/account/orders" className="lux-chip">View all</Link>
          </div>
          {orders.status === 'loading' && (
            <div className="mt-8 space-y-3" role="status" aria-label="Loading orders">
              {[0, 1, 2].map((i) => <div key={i} className="store-skeleton h-16 rounded-2xl" />)}
            </div>
          )}
          {orders.status === 'error' && <p className="mt-8 rounded-xl bg-sale/5 px-4 py-3 text-sale" role="alert">{orders.error}</p>}
          {orders.status === 'ready' && orders.items.length === 0 && (
            <div className="mt-8 flex flex-col items-start gap-6 rounded-2xl border border-dashed border-[#e2c48f] bg-[#fbf6ee] p-8 sm:p-10">
              <span className="lux-icon h-16 w-16">
                <Package size={26} strokeWidth={1.1} />
              </span>
              <p className="text-stone">You haven’t placed any orders yet.</p>
              <Button to="/shop/new" variant="gold">Discover new arrivals</Button>
            </div>
          )}
          {orders.items.length > 0 && (
            <ul className="mt-6 divide-y divide-[#f1e8da]">
              {orders.items.map((o) => (
                <li key={o.id}>
                  <Link to={`/account/orders/${o.id}`} className="group -mx-3 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl px-3 py-4 transition-colors hover:bg-[#fbf6ee]">
                    <span className="lux-icon h-10 w-10" aria-hidden="true">
                      <Package size={16} strokeWidth={1.4} />
                    </span>
                    <span className="min-w-36 font-medium">{o.orderNumber}</span>
                    <span className="text-[13px] text-stone">{formatDate(o.createdAt)}</span>
                    <span className="text-[13px] text-stone">{o.items.reduce((s, i) => s + i.quantity, 0)} item(s)</span>
                    <OrderStatusBadge status={o.status} />
                    <span className="ml-auto font-display text-lg tabular-nums">{formatPrice(o.totalPrice)}</span>
                    <ChevronRight size={16} strokeWidth={1.25} className="text-gold-deep transition-transform group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  )
}
