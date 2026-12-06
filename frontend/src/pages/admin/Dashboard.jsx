import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Box,
  Check,
  ChartPie,
  ChartSpline,
  CreditCard,
  IndianRupee,
  Lightbulb,
  List,
  MoreHorizontal,
  Package,
  Plus,
  Receipt,
  ShoppingCart,
  Star,
  Truck,
  Users,
} from 'lucide-react'
import { adminApi } from '../../api/adminApi'
import useApi from '../../hooks/useApi'
import { formatPrice } from '../../utils/format'
import { Monogram } from '../../components/ui/Logo'
import { DONUT_COLORS, Donut, RevenueChart, Sparkline } from '../../components/admin/charts'

/* ── constants ───────────────────────────────────────────── */

const RANGES = [
  { value: 7, label: '7D', compare: 'last week' },
  { value: 30, label: '30D', compare: 'last month' },
  { value: 90, label: '3M', compare: 'last quarter' },
  { value: 180, label: '6M', compare: 'previous 6 months' },
  { value: 365, label: '1Y', compare: 'last year' },
]

const PIPELINE = [
  { key: 'pending', label: 'Awaiting Payment', icon: CreditCard },
  { key: 'confirmed', label: 'Confirmed', icon: Receipt },
  { key: 'processing', label: 'Processing', icon: Package },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: Check },
]

const STATUS_PILL = {
  pending: 'bg-[#efe9df] text-[#6b5d4d]',
  confirmed: 'bg-[#f3e4c9] text-[#7d5a26]',
  processing: 'bg-[#ece3d6] text-[#5f5140]',
  shipped: 'bg-[#f6dfb8] text-[#8a5a1c]',
  delivered: 'bg-[#dcefe2] text-[#2f6b45]',
  cancelled: 'bg-[#f6dcdc] text-[#9b2c2c]',
}

const CARD = 'rounded-[22px] border border-white/80 bg-white/80 shadow-[0_18px_44px_-30px_rgb(80_55_25/0.5)] backdrop-blur-sm'

const ease = [0.22, 1, 0.36, 1]
const rise = {
  hidden: { opacity: 0, y: 18 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.7, ease, delay: i * 0.06 } }),
}

/* ── helpers ─────────────────────────────────────────────── */

/** Animates a number toward `value` (instant with reduced motion). */
function useCountUp(value, duration = 1100) {
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    if (reduce) return
    const start = performance.now()
    const begin = from.current
    let raf
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      setShown(begin + (value - begin) * (1 - (1 - t) ** 3))
      if (t < 1) raf = requestAnimationFrame(tick)
      else from.current = value
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration, reduce])
  return reduce ? value : shown
}

function Counter({ value, money = false }) {
  const n = useCountUp(value ?? 0)
  return <>{money ? formatPrice(Math.round(n)) : Math.round(n).toLocaleString('en-IN')}</>
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

const orderDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/** Long ranges are summed per week so the curve stays readable. */
const weekly = (series) => {
  const out = []
  for (let i = 0; i < series.length; i += 7) {
    const chunk = series.slice(i, i + 7)
    out.push({ date: chunk[0].date, revenue: chunk.reduce((s, d) => s + d.revenue, 0), orders: chunk.reduce((s, d) => s + d.orders, 0) })
  }
  return out
}

function Change({ value, compare, className = '' }) {
  if (value === null || value === undefined) return <p className={`text-[12px] text-stone ${className}`}>New this period</p>
  const up = value >= 0
  return (
    <p className={`flex items-center gap-1 text-[12px] text-stone ${className}`}>
      <span className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${up ? 'text-[#2f8a4f]' : 'text-sale'}`}>
        {up ? <ArrowUpRight size={13} strokeWidth={2.4} /> : <ArrowDownRight size={13} strokeWidth={2.4} />}
        {Math.abs(value)}%
      </span>
      {compare && <span className="truncate">vs {compare}</span>}
    </p>
  )
}

function PanelHead({ icon: Icon, title, action }) {
  return (
    <header className="flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 text-[18px] font-semibold tracking-tight">
        {Icon && <Icon size={19} strokeWidth={1.8} className="text-espresso" />}
        {title}
      </h2>
      {action}
    </header>
  )
}

function ViewAll({ to, children = 'View All' }) {
  return (
    <Link to={to} className="group inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-stone transition-colors hover:text-gold-deep">
      {children}
      <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}

/* ── hero ────────────────────────────────────────────────── */

/** Still life drawn in SVG: dried branches in a ceramic vase beside an AVENZA shopping bag. */
function StillLife() {
  return (
    <svg viewBox="0 0 420 240" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="sl-light" cx="62%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#c99a5b" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#1c1510" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sl-table" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#5a4330" />
          <stop offset="100%" stopColor="#21180f" />
        </linearGradient>
        <linearGradient id="sl-vase" x1="0" x2="1">
          <stop offset="0%" stopColor="#bcae9a" />
          <stop offset="45%" stopColor="#f2e9da" />
          <stop offset="100%" stopColor="#8f816d" />
        </linearGradient>
        <linearGradient id="sl-bag" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#e9cf9d" />
          <stop offset="55%" stopColor="#cfa76a" />
          <stop offset="100%" stopColor="#a87b42" />
        </linearGradient>
        <linearGradient id="sl-bag-side" x1="0" x2="1">
          <stop offset="0%" stopColor="#8d6534" />
          <stop offset="100%" stopColor="#6e4d26" />
        </linearGradient>
        <radialGradient id="sl-orb" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#f6dfae" />
          <stop offset="60%" stopColor="#b8863f" />
          <stop offset="100%" stopColor="#5e421f" />
        </radialGradient>
      </defs>

      <rect width="420" height="240" fill="url(#sl-light)" />
      {/* table */}
      <path d="M0 196 H420 V240 H0 Z" fill="url(#sl-table)" />
      <path d="M0 196 H420" stroke="#e2bf86" strokeOpacity="0.35" />

      {/* branches */}
      <g stroke="#a27a45" strokeWidth="1.3" fill="none" strokeLinecap="round">
        <path d="M128 128 C 120 90, 100 70, 82 40" />
        <path d="M132 126 C 138 88, 150 60, 172 30" />
        <path d="M130 127 C 128 92, 126 66, 130 22" />
        <path d="M126 130 C 108 110, 88 100, 62 92" />
        <path d="M134 128 C 152 108, 170 100, 196 96" />
      </g>
      <g fill="#d6ac68">
        {[
          [84, 44], [92, 58], [104, 72], [168, 36], [160, 50], [150, 66], [130, 28], [129, 44], [128, 62], [68, 94], [82, 98], [98, 106], [190, 97], [176, 100], [160, 106],
        ].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx="4.2" ry="2" transform={`rotate(${(i % 2 ? 35 : -35) + (i % 3) * 12} ${x} ${y})`} opacity={0.75 + (i % 3) * 0.08} />
        ))}
      </g>

      {/* vase */}
      <path d="M118 128 C 118 136, 104 146, 104 168 C 104 188, 116 198, 131 198 C 146 198, 158 188, 158 168 C 158 146, 144 136, 144 128 Z" fill="url(#sl-vase)" />
      <ellipse cx="131" cy="128" rx="13" ry="3" fill="#7a6b58" />

      {/* small gold orb */}
      <circle cx="74" cy="186" r="10" fill="url(#sl-orb)" />

      {/* bag: side, front, handles */}
      <path d="M318 98 L 340 88 L 340 192 L 318 200 Z" fill="url(#sl-bag-side)" />
      <rect x="226" y="98" width="92" height="102" fill="url(#sl-bag)" />
      <path d="M226 98 L 248 88 L 340 88 L 318 98 Z" fill="#b98c51" />
      <path d="M252 98 C 252 58, 292 58, 292 98" fill="none" stroke="#2a1d12" strokeWidth="2.2" />
      <path d="M262 98 C 262 66, 304 64, 304 92" fill="none" stroke="#3a2a1b" strokeWidth="1.6" opacity="0.8" />
      <g transform="translate(258 120)" style={{ color: '#4a3420' }}>
        <Monogram size={28} framed={false} />
      </g>
      <text x="272" y="168" textAnchor="middle" className="font-display" fill="#4a3420" fontSize="11" letterSpacing="3.5">
        AVENZA
      </text>
      {/* reflections */}
      <ellipse cx="282" cy="203" rx="62" ry="4" fill="#000" opacity="0.35" />
      <ellipse cx="131" cy="200" rx="34" ry="3.5" fill="#000" opacity="0.35" />
    </svg>
  )
}

function Hero() {
  const [hello] = useState(greeting)
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease }}
      className="relative overflow-hidden rounded-[26px] bg-[#1c1510] text-ivory shadow-[0_30px_60px_-30px_rgb(30_24_20/0.75)]"
    >
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(70%_120%_at_75%_40%,rgb(150_105_55/0.55),transparent_70%)]" />
      <svg aria-hidden="true" viewBox="0 0 600 220" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-40">
        <path d="M0 160 C 140 110, 260 220, 600 90" fill="none" stroke="#d4a35c" strokeWidth="0.8" />
        <path d="M0 185 C 160 130, 300 230, 600 120" fill="none" stroke="#d4a35c" strokeWidth="0.5" />
      </svg>
      <div aria-hidden="true" className="grain absolute inset-0" />

      <div className="relative grid min-h-[220px] items-center gap-4 md:grid-cols-[1.05fr_1fr]">
        <div className="px-7 py-8 sm:px-12">
          <p className="font-display text-[26px] leading-tight text-ivory/95 sm:text-[30px]">{hello},</p>
          <h1 className="relative inline-block font-display text-[54px] leading-[1.05] italic sm:text-[64px]">
            <span className="bg-gradient-to-r from-[#fff6e6] via-[#f0d6a4] to-[#d4a35c] bg-clip-text pr-2 text-transparent">Admin!</span>
            <svg aria-hidden="true" viewBox="0 0 220 14" className="absolute -bottom-1 left-0 h-3 w-[110%]">
              <path d="M2 10 C 60 2, 140 2, 218 8" fill="none" stroke="#d4a35c" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </h1>
          <p className="mt-4 text-[15px] text-ivory/80">Here’s how your business is performing today.</p>
          <Link
            to="/admin/orders"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] px-5 py-2.5 text-[13px] font-semibold text-espresso shadow-[0_10px_24px_-10px_rgb(212_163_92/0.9)] transition-transform hover:-translate-y-0.5"
          >
            View Details <ArrowRight size={14} strokeWidth={2.2} />
          </Link>
        </div>
        <div className="hidden h-full self-stretch md:block">
          <StillLife />
        </div>
      </div>
    </motion.section>
  )
}

function RevenueCard({ data, range }) {
  return (
    <motion.section variants={rise} custom={1} initial="hidden" animate="show" className={`${CARD} flex flex-col p-6`}>
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[15px] font-semibold">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f6e7cf] text-gold-deep"><Monogram size={15} framed={false} /></span>
          Total Revenue
        </p>
        <Change value={data.period.revenueChange} />
      </div>
      <p className="mt-4 font-display text-[44px] leading-none tabular-nums">
        <Counter value={data.period.revenue} money />
      </p>
      <p className="mt-3 text-[13px] text-stone">
        vs {range.compare}: <span className="tabular-nums">{formatPrice(data.period.previousRevenue ?? 0)}</span>
      </p>
      <Sparkline values={data.salesSeries.map((d) => d.revenue)} color="#d4a35c" height={64} smooth endDot className="mt-auto pt-5" />
    </motion.section>
  )
}

function KpiCard({ icon: Icon, label, value, money, change, compare, trend, to, index }) {
  return (
    <motion.div variants={rise} custom={index} initial="hidden" animate="show" whileHover={{ y: -3 }}>
      <Link to={to} className={`${CARD} group flex h-full items-center gap-4 p-5 transition-shadow hover:shadow-[0_24px_44px_-26px_rgb(128_98_48/0.55)]`}>
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f8ead2] to-[#efd6ac] text-[#9c6c2c] shadow-[inset_0_1px_0_rgb(255_255_255/0.8)]">
          <Icon size={22} strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-stone">{label}</p>
          <p className="mt-1 font-display text-[30px] leading-none tabular-nums">
            <Counter value={value} money={money} />
          </p>
          <Change value={change} compare={compare} className="mt-2" />
        </div>
        <Sparkline values={trend} color="#d9a15a" height={52} smooth className="hidden w-24 shrink-0 self-end xl:block" />
      </Link>
    </motion.div>
  )
}

/* ── panels ──────────────────────────────────────────────── */

function RangeTabs({ value, onChange }) {
  return (
    <div role="tablist" aria-label="Date range" className="flex flex-wrap gap-1.5">
      {RANGES.map((r) => {
        const active = r.value === value
        return (
          <button
            key={r.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(r.value)}
            className={`relative rounded-full border px-3.5 py-1 text-[12px] font-medium transition-colors ${active ? 'border-transparent text-espresso' : 'border-[#eadfcd] text-stone hover:border-gold/50 hover:text-gold-deep'}`}
          >
            {active && <motion.span layoutId="range-pill" className="absolute inset-0 -z-0 rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d9a861] shadow-[0_6px_14px_-6px_rgb(212_163_92/0.9)]" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
            <span className="relative">{r.label}</span>
          </button>
        )
      })}
    </div>
  )
}

function RevenueOverview({ data, days, setDays, range, stale }) {
  const series = days > 90 ? weekly(data.salesSeries) : data.salesSeries
  return (
    <motion.section variants={rise} custom={2} initial="hidden" animate="show" className={`${CARD} p-6 xl:col-span-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PanelHead icon={BarChart3} title="Revenue Overview" />
        <RangeTabs value={days} onChange={setDays} />
      </div>
      <div className={`transition-opacity duration-300 ${stale ? 'opacity-50' : ''}`}>
        <div className="mt-4 flex flex-wrap items-baseline gap-3">
          <p className="font-display text-[40px] leading-none tabular-nums">
            <Counter value={data.period.revenue} money />
          </p>
          <Change value={data.period.revenueChange} compare={`previous ${range.label === '1Y' ? 'year' : `${days} days`}`} />
        </div>
        <div className="mt-4">
          <RevenueChart data={series} height={250} />
        </div>
      </div>
    </motion.section>
  )
}

function OrderPipeline({ counts }) {
  const max = Math.max(...PIPELINE.map((p) => counts[p.key] ?? 0), 1)
  return (
    <motion.section variants={rise} custom={3} initial="hidden" animate="show" className={`${CARD} p-6 xl:col-span-3`}>
      <PanelHead title="Order Pipeline" action={<ViewAll to="/admin/orders" />} />
      <ul className="mt-5 space-y-2">
        {PIPELINE.map(({ key, label, icon: Icon }, i) => {
          const n = counts[key] ?? 0
          const done = key === 'delivered'
          return (
            <li key={key}>
              <Link to={`/admin/orders?status=${key}`} className="group -mx-2 flex items-center gap-3.5 rounded-xl px-2 py-2 transition-colors hover:bg-gold/[0.07]" aria-label={`${label}: ${n} orders`}>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${done ? 'bg-[#dcefe2] text-[#2f8a4f]' : 'bg-[#f6ead6] text-[#a7783a]'}`}>
                  <Icon size={17} strokeWidth={1.9} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="truncate">{label}</span>
                    <span className="font-semibold tabular-nums">{n}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#f1e8da]">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-[#e3b874] to-[#c98f45]"
                      initial={{ width: 0 }}
                      animate={{ width: `${n ? Math.max((n / max) * 100, 4) : 0}%` }}
                      transition={{ duration: 1, ease, delay: 0.25 + i * 0.06 }}
                    />
                  </div>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
      {counts.cancelled > 0 && (
        <Link to="/admin/orders?status=cancelled" className="mt-3 block text-[12px] text-stone transition-colors hover:text-sale">
          {counts.cancelled} cancelled order{counts.cancelled === 1 ? '' : 's'}
        </Link>
      )}
    </motion.section>
  )
}

function KeyInsights({ data, range }) {
  const categories = data.revenueByCategory
  const catTotal = categories.reduce((s, c) => s + c.revenue, 0)
  const top = categories[0]
  const change = data.period.revenueChange
  const insights = [
    {
      icon: ChartSpline,
      title: change === null ? 'Your first sales period' : `Sales ${change >= 0 ? 'increased' : 'decreased'} by ${Math.abs(change)}% vs ${range.compare}`,
      sub: change === null ? 'Comparisons start next period' : change >= 0 ? 'Great job!' : 'A promotion could help',
      to: '/admin/orders',
    },
    {
      icon: ShoppingCart,
      title: top ? `Top category ${top.category}` : 'No category sales yet',
      sub: top && catTotal ? `(${Math.round((top.revenue / catTotal) * 100)}% of total sales)` : 'Sales will appear here',
      to: '/admin/categories',
    },
    {
      icon: Star,
      title: `New customers +${data.period.newCustomers}`,
      sub: data.period.customersChange === null ? `In the ${range.label} window` : `${data.period.customersChange >= 0 ? '+' : ''}${data.period.customersChange}% vs ${range.compare}`,
      to: '/admin/customers',
    },
  ]
  return (
    <motion.section variants={rise} custom={4} initial="hidden" animate="show" className="relative overflow-hidden rounded-[22px] bg-[#1c1510] p-6 text-ivory shadow-[0_24px_50px_-28px_rgb(30_24_20/0.8)] xl:col-span-3">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(80%_60%_at_100%_0%,rgb(176_141_87/0.35),transparent_70%)]" />
      <svg aria-hidden="true" viewBox="0 0 200 120" className="pointer-events-none absolute -top-2 right-0 h-28 w-48 opacity-50">
        <path d="M10 0 C 60 60, 120 20, 200 90" fill="none" stroke="#d4a35c" strokeWidth="0.8" />
        <path d="M40 0 C 90 50, 140 30, 200 70" fill="none" stroke="#d4a35c" strokeWidth="0.5" />
      </svg>
      <h2 className="relative flex items-center gap-2.5 text-[18px] font-semibold">
        <Lightbulb size={19} strokeWidth={1.8} className="text-gold-light" /> Key Insights
      </h2>
      <ul className="relative mt-4 divide-y divide-ivory/10">
        {insights.map(({ icon: Icon, title, sub, to }) => (
          <li key={title}>
            <Link to={to} className="group flex items-center gap-4 py-4">
              <Icon size={30} strokeWidth={1.4} className="shrink-0 text-gold-light" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] leading-snug text-ivory/90">{title}</p>
                <p className="mt-0.5 text-[12px] text-ivory/55">{sub}</p>
              </div>
              <ArrowRight size={15} className="shrink-0 text-ivory/50 transition-all group-hover:translate-x-0.5 group-hover:text-gold-light" />
            </Link>
          </li>
        ))}
      </ul>
    </motion.section>
  )
}

function RecentOrders({ orders }) {
  return (
    <motion.section variants={rise} custom={5} initial="hidden" animate="show" className={`${CARD} p-6 xl:col-span-5`}>
      <PanelHead icon={List} title="Recent Orders" action={<ViewAll to="/admin/orders" />} />
      {orders.length === 0 ? (
        <p className="py-10 text-center text-[13px] text-stone">No orders yet.</p>
      ) : (
        <div className="-mx-2 mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead className="text-[12px] text-stone">
              <tr>
                <th className="px-2 py-2 font-normal">Order #</th>
                <th className="px-2 py-2 font-normal">Customer</th>
                <th className="px-2 py-2 font-normal">Amount</th>
                <th className="px-2 py-2 font-normal">Status</th>
                <th className="px-2 py-2 font-normal">Date</th>
                <th className="px-2 py-2"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1e8da]">
              {orders.slice(0, 5).map((o) => (
                <tr key={o.id} className="group transition-colors hover:bg-gold/[0.05]">
                  <td className="px-2 py-3 font-medium">
                    <Link to={`/admin/orders/${o.id}`} className="transition-colors group-hover:text-gold-deep">#{o.orderNumber}</Link>
                  </td>
                  <td className="max-w-36 truncate px-2 py-3">{o.customer.name}</td>
                  <td className="px-2 py-3 tabular-nums">{formatPrice(o.total)}</td>
                  <td className="px-2 py-3">
                    <span className={`inline-block rounded-full px-3 py-0.5 text-[12px] font-medium capitalize ${STATUS_PILL[o.status] ?? STATUS_PILL.pending}`}>{o.status}</span>
                  </td>
                  <td className="px-2 py-3 whitespace-nowrap text-stone">{orderDate(o.createdAt)}</td>
                  <td className="px-2 py-3 text-right">
                    <Link to={`/admin/orders/${o.id}`} aria-label={`Open order ${o.orderNumber}`} className="inline-flex rounded-full p-1 text-stone transition-colors hover:bg-gold/10 hover:text-gold-deep">
                      <MoreHorizontal size={16} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.section>
  )
}

function SalesByCategory({ categories }) {
  const [active, setActive] = useState(null)
  const total = categories.reduce((s, c) => s + c.revenue, 0)
  // Five largest categories, the rest grouped as "Others"
  const top = categories.slice(0, 5).map((c) => ({ key: c.category, label: c.category, value: c.revenue }))
  const rest = categories.slice(5).reduce((s, c) => s + c.revenue, 0)
  const items = rest > 0 ? [...top, { key: '__others', label: 'Others', value: rest }] : top
  return (
    <motion.section variants={rise} custom={6} initial="hidden" animate="show" className={`${CARD} p-6 xl:col-span-4`}>
      <PanelHead icon={ChartPie} title="Sales by Category" />
      {items.length === 0 ? (
        <p className="py-10 text-center text-[13px] text-stone">No sales yet.</p>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
          <Donut items={items} size={150} thickness={24} active={active} onActive={setActive} />
          <ul className="w-full flex-1 space-y-2.5 text-[13px]">
            {items.map((item, i) => (
              <li key={item.key} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} className={`flex cursor-default items-center gap-3 transition-opacity ${active !== null && active !== i ? 'opacity-50' : ''}`}>
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
                <span className="flex-1 truncate">{item.label}</span>
                <span className="font-medium tabular-nums">{total ? Math.round((item.value / total) * 100) : 0}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </motion.section>
  )
}

function GrowCard() {
  return (
    <motion.section
      variants={rise}
      custom={7}
      initial="hidden"
      animate="show"
      className="relative flex min-h-[230px] flex-col justify-end overflow-hidden rounded-[22px] bg-gradient-to-br from-[#fbf3e6] via-[#f1dfc1] to-[#ddb984] p-6 shadow-[0_18px_44px_-30px_rgb(80_55_25/0.5)] xl:col-span-3"
    >
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_50%_at_80%_20%,rgb(255_255_255/0.7),transparent_70%)]" />
      {/* Mini AVENZA bag */}
      <svg aria-hidden="true" viewBox="0 0 90 100" className="absolute top-4 right-5 h-24 w-24 drop-shadow-[0_12px_14px_rgb(120_80_30/0.35)]">
        <path d="M70 28 L 82 22 L 82 92 L 70 98 Z" fill="#9c7036" />
        <rect x="18" y="28" width="52" height="70" fill="#d8b27a" />
        <path d="M18 28 L 30 22 L 82 22 L 70 28 Z" fill="#bf9256" />
        <path d="M32 28 C 32 6, 56 6, 56 28" fill="none" stroke="#3a2a1b" strokeWidth="1.8" />
        <g transform="translate(34 46)" style={{ color: '#4a3420' }}>
          <Monogram size={20} framed={false} />
        </g>
      </svg>
      <div className="relative">
        <p className="text-[17px] font-semibold">Grow Your Catalogue</p>
        <p className="mt-1 max-w-[16rem] text-[13px] leading-snug text-stone">Add new pieces and keep your collections fresh.</p>
        <Link
          to="/admin/products/new"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#1c1510] px-5 py-2.5 text-[12px] font-semibold text-gold-light shadow-[0_10px_22px_-10px_rgb(30_24_20/0.8)] transition-transform hover:-translate-y-0.5"
        >
          <Plus size={14} strokeWidth={2.2} /> Add Product <ArrowRight size={13} strokeWidth={2.2} />
        </Link>
      </div>
    </motion.section>
  )
}

function DashboardSkeleton() {
  return (
    <div className="mt-5 animate-pulse space-y-5" role="status" aria-label="Loading dashboard">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-28 rounded-[22px] bg-white/70" />)}
      </div>
      <div className="grid gap-5 xl:grid-cols-12">
        <div className="h-96 rounded-[22px] bg-white/70 xl:col-span-6" />
        <div className="h-96 rounded-[22px] bg-white/70 xl:col-span-3" />
        <div className="h-96 rounded-[22px] bg-[#1c1510]/80 xl:col-span-3" />
      </div>
    </div>
  )
}

/* ── page ────────────────────────────────────────────────── */

/** /admin/dashboard — store overview. */
export default function Dashboard() {
  const [days, setDays] = useState(30)
  const { data, error } = useApi(() => adminApi.stats(days), [days])
  const range = RANGES.find((r) => r.value === days) ?? RANGES[1]

  if (error && !data) return <p role="alert" className="text-sale">{error}</p>

  const stale = data && data.rangeDays !== days
  const series = data?.salesSeries ?? []

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="grid gap-5 xl:grid-cols-12">
        <div className="xl:col-span-9">
          <Hero />
        </div>
        <div className="xl:col-span-3">
          {data ? <RevenueCard data={data} range={range} /> : <div className="h-full min-h-[220px] animate-pulse rounded-[22px] bg-white/70" />}
        </div>
      </div>

      {!data ? (
        <DashboardSkeleton />
      ) : (
        <>
          <div className={`mt-5 grid gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-4 ${stale ? 'opacity-60' : ''}`}>
            <KpiCard index={0} icon={ShoppingCart} label="Total Orders" value={data.period.orders} change={data.period.ordersChange} compare={range.compare} trend={series.map((d) => d.orders)} to="/admin/orders" />
            <KpiCard index={1} icon={Users} label="Total Customers" value={data.totals.customers} change={data.period.customersChange} compare={range.compare} trend={series.map((d) => d.customers ?? 0)} to="/admin/customers" />
            <KpiCard index={2} icon={Box} label="Products Sold" value={data.period.units ?? 0} change={data.period.unitsChange} compare={range.compare} trend={series.map((d) => d.units ?? 0)} to="/admin/products" />
            <KpiCard index={3} icon={IndianRupee} label="Avg. Order Value" value={data.period.averageOrderValue ?? data.totals.averageOrderValue} money change={data.period.averageOrderValueChange} compare={range.compare} trend={series.map((d) => (d.orders ? d.revenue / d.orders : 0))} to="/admin/orders" />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-12">
            <RevenueOverview data={data} days={days} setDays={setDays} range={range} stale={stale} />
            <OrderPipeline counts={data.ordersByStatus} />
            <KeyInsights data={data} range={range} />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2 xl:grid-cols-12">
            <RecentOrders orders={data.recentOrders} />
            <SalesByCategory categories={data.revenueByCategory} />
            <GrowCard />
          </div>
        </>
      )}
    </div>
  )
}
