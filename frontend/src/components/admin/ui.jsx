import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, ArrowLeft, ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import { CARD, INPUT, INPUT_ERROR, STATUS_PILL } from './styles'

/* Shared building blocks for the admin portal — same look as the dashboard. */

export function Card({ title, icon: Icon, action, children, className = '', padded = true }) {
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className={`${CARD} ${className}`}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-4 px-6 pt-5 pb-4">
          {title && (
            <h2 className="flex items-center gap-2.5 text-[17px] font-semibold tracking-tight">
              {Icon ? <Icon size={18} strokeWidth={1.8} className="text-[#a7783a]" /> : <span aria-hidden="true" className="h-4 w-1 rounded-full bg-gradient-to-b from-[#f0d6a4] to-[#c38f4b]" />}
              {title}
            </h2>
          )}
          {action}
        </header>
      )}
      <div className={padded ? 'px-6 pb-6' : 'pb-2'}>{children}</div>
    </motion.section>
  )
}

/**
 * Dark espresso page banner (the dashboard hero, compact).
 * `back` = { to, label } adds a link above the title; `aside` sits beside the title.
 */
export function PageTitle({ title, description, actions, icon: Icon, back, eyebrow, aside }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="relative mb-6 overflow-hidden rounded-[26px] bg-[#1c1510] text-ivory shadow-[0_30px_60px_-34px_rgb(30_24_20/0.8)]"
    >
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_140%_at_85%_30%,rgb(150_105_55/0.5),transparent_70%)]" />
      <svg aria-hidden="true" viewBox="0 0 600 140" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-40">
        <path d="M0 110 C 160 60, 300 150, 600 40" fill="none" stroke="#d4a35c" strokeWidth="0.8" />
        <path d="M0 128 C 180 80, 320 160, 600 70" fill="none" stroke="#d4a35c" strokeWidth="0.5" />
      </svg>
      <div aria-hidden="true" className="grain absolute inset-0" />

      <div className="relative flex flex-wrap items-center justify-between gap-5 px-6 py-7 sm:px-10">
        <div className="flex min-w-0 items-center gap-5">
          {Icon && (
            <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f0d6a4] to-[#c38f4b] text-espresso shadow-[0_12px_26px_-12px_rgb(212_163_92/0.9)] sm:flex">
              <Icon size={24} strokeWidth={1.7} />
            </span>
          )}
          <div className="min-w-0">
            {back && (
              <Link to={back.to} className="mb-2 inline-flex items-center gap-1.5 text-[12px] text-ivory/60 transition-colors hover:text-gold-light">
                <ArrowLeft size={13} /> {back.label}
              </Link>
            )}
            {eyebrow && <p className="mb-1 text-[12px] tracking-[0.2em] text-gold-light/80 uppercase">{eyebrow}</p>}
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="truncate font-display text-[36px] leading-tight sm:text-[42px]">
                <span className="bg-gradient-to-r from-[#fff6e6] via-[#f0d6a4] to-[#d4a35c] bg-clip-text pr-1 text-transparent">{title}</span>
              </h1>
              {aside}
            </div>
            {description && <p className="mt-1.5 text-[14px] text-ivory/70">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </motion.div>
  )
}

export function AdminButton({ variant = 'primary', className = '', children, ...props }) {
  const styles = {
    primary: 'bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] font-semibold text-espresso shadow-[0_10px_22px_-10px_rgb(212_163_92/0.9)] hover:-translate-y-0.5 disabled:hover:translate-y-0',
    dark: 'bg-[#1c1510] font-semibold text-gold-light shadow-[0_10px_22px_-10px_rgb(30_24_20/0.8)] hover:-translate-y-0.5',
    outline: 'border border-[#eadfcd] bg-white font-medium text-ink hover:border-gold/60 hover:text-gold-deep',
    danger: 'bg-sale font-semibold text-ivory hover:bg-sale/90',
    ghost: 'font-medium text-stone hover:bg-gold/10 hover:text-gold-deep',
  }
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-full px-4.5 py-2.5 text-[13px] transition-all disabled:cursor-not-allowed disabled:opacity-45 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

/** Back-compat link styled as the primary gold pill. */
export function GoldLink({ to, children, className = '' }) {
  return (
    <Link to={to} className={`inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] px-5 py-2.5 text-[13px] font-semibold text-espresso shadow-[0_10px_24px_-10px_rgb(212_163_92/0.9)] transition-transform hover:-translate-y-0.5 ${className}`}>
      {children}
    </Link>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className = '' }) {
  return (
    <label className={`relative flex items-center ${className}`}>
      <Search size={16} strokeWidth={1.6} className="pointer-events-none absolute left-4 text-stone" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-full border border-[#eadfcd] bg-white/90 py-2.5 pr-9 pl-10 text-[13px] transition-[border-color,box-shadow] placeholder:text-stone/70 focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Clear search" className="absolute right-2.5 rounded-full p-1 text-stone hover:bg-gold/10 hover:text-gold-deep">
          <X size={14} strokeWidth={1.6} />
        </button>
      )}
    </label>
  )
}

export function Select({ value, onChange, options, label, className = '' }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className={`cursor-pointer rounded-full border border-[#eadfcd] bg-white/90 py-2.5 pr-9 pl-4 text-[13px] transition-[border-color,box-shadow] focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none ${className}`}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

/** Row of rounded filter pills; the active one is gold. options: [[value, label, count?]] */
export function FilterPills({ value, onChange, options, label }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map(([v, text]) => {
        const active = value === v
        return (
          <button
            key={v || 'all'}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(v)}
            className={`relative shrink-0 rounded-full border px-4 py-1.5 text-[12px] font-medium capitalize transition-colors ${active ? 'border-transparent text-espresso' : 'border-[#eadfcd] bg-white/70 text-stone hover:border-gold/50 hover:text-gold-deep'}`}
          >
            {active && <motion.span layoutId={`pill-${label}`} className="absolute inset-0 rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d9a861] shadow-[0_6px_14px_-6px_rgb(212_163_92/0.9)]" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
            <span className="relative">{text}</span>
          </button>
        )
      })}
    </div>
  )
}

export function Field({ id, label, hint, error, className = '', children, ...props }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-stone">
        {label}
      </label>
      {children ?? <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} className={error ? INPUT_ERROR : INPUT} {...props} />}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[12px] text-sale">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[12px] text-taupe">{hint}</p>
      ) : null}
    </div>
  )
}

export function Pagination({ meta, onPage }) {
  if (!meta || meta.pages <= 1) return null
  const btn = 'flex h-9 w-9 items-center justify-center rounded-full border border-[#eadfcd] bg-white transition-colors hover:border-gold/60 hover:text-gold-deep disabled:opacity-30'
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4 border-t border-[#f1e8da] px-6 py-3.5 text-[12px] text-stone">
      <span>
        Page <span className="font-semibold text-ink">{meta.page}</span> of {meta.pages} · {meta.total} results
      </span>
      <div className="flex gap-1.5">
        <button type="button" onClick={() => onPage(meta.page - 1)} disabled={meta.page <= 1} aria-label="Previous page" className={btn}>
          <ChevronLeft size={15} strokeWidth={1.8} />
        </button>
        <button type="button" onClick={() => onPage(meta.page + 1)} disabled={meta.page >= meta.pages} aria-label="Next page" className={btn}>
          <ChevronRight size={15} strokeWidth={1.8} />
        </button>
      </div>
    </nav>
  )
}

export function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      {Icon && (
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#f8ead2] to-[#efd6ac] text-[#9c6c2c]">
          <Icon size={26} strokeWidth={1.5} />
        </span>
      )}
      <p className="mt-4 font-display text-2xl">{title}</p>
      {children && <div className="mt-2 text-[14px] text-stone">{children}</div>}
    </div>
  )
}

export function TableSkeleton({ rows = 6 }) {
  return (
    <div className="divide-y divide-[#f1e8da]" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-4 px-6 py-4">
          <div className="h-10 w-10 rounded-xl bg-[#f3e6d0]" />
          <div className="h-3 flex-1 rounded-full bg-[#f1e8da]" />
          <div className="h-3 w-24 rounded-full bg-[#f1e8da]" />
        </div>
      ))}
    </div>
  )
}

/** Order status as a soft rounded pill. */
export function StatusPill({ status }) {
  return <span className={`inline-block rounded-full px-3 py-0.5 text-[12px] font-medium whitespace-nowrap capitalize ${STATUS_PILL[status] ?? STATUS_PILL.pending}`}>{status}</span>
}

export function StockBadge({ status, quantity }) {
  const map = {
    out: ['bg-[#f6dcdc] text-[#9b2c2c]', 'Out of stock'],
    low: ['bg-[#f6dfb8] text-[#7a4a14]', 'Low stock'],
    in: ['bg-[#dcefe2] text-[#2f6b45]', 'In stock'],
  }
  const [cls, label] = map[status] ?? map.in
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${cls}`}>
      {status !== 'in' && <AlertTriangle size={11} strokeWidth={2} aria-hidden="true" />}
      {label}
      {quantity !== undefined && <span className="font-normal opacity-80">· {quantity}</span>}
    </span>
  )
}

/** KPI tile in the dashboard style (icon in a gold circle, big number). */
export function StatCard({ icon: Icon, label, value, sub, dark = false }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className={dark ? 'relative overflow-hidden rounded-[22px] bg-[#1c1510] p-5 text-ivory shadow-[0_24px_50px_-28px_rgb(30_24_20/0.8)]' : `${CARD} p-5`}>
      {dark && <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(80%_70%_at_100%_0%,rgb(176_141_87/0.35),transparent_70%)]" />}
      <div className="relative flex items-center gap-4">
        {Icon && (
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${dark ? 'bg-gradient-to-br from-[#f0d6a4] to-[#c38f4b] text-espresso' : 'bg-gradient-to-br from-[#f8ead2] to-[#efd6ac] text-[#9c6c2c]'}`}>
            <Icon size={20} strokeWidth={1.8} />
          </span>
        )}
        <div className="min-w-0">
          <p className={`text-[13px] ${dark ? 'text-ivory/60' : 'text-stone'}`}>{label}</p>
          <p className={`mt-1 truncate font-display text-[28px] leading-none tabular-nums ${dark ? 'text-gold-light' : ''}`}>{value}</p>
          {sub && <p className={`mt-1.5 text-[12px] ${dark ? 'text-ivory/50' : 'text-stone'}`}>{sub}</p>}
        </div>
      </div>
    </motion.div>
  )
}

/**
 * Accessible confirmation modal (focus moves to the safe action; Esc cancels).
 */
export function ConfirmDialog({ open, title, children, confirmLabel = 'Confirm', tone = 'danger', busy = false, onConfirm, onCancel }) {
  const cancelRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => cancelRef.current?.focus(), 50)
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel()
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, busy, onCancel])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
          <motion.div className="absolute inset-0 bg-[#1c1510]/55 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !busy && onCancel()} />
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25 }}
            className="relative w-full max-w-md overflow-hidden rounded-[24px] bg-[#fffaf3] p-6 shadow-[0_40px_80px_-30px_rgb(30_24_20/0.6)] sm:p-8"
          >
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#f0d6a4] via-[#d4a35c] to-[#c38f4b]" />
            <div className="flex items-start gap-4">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone === 'danger' ? 'bg-[#f6dcdc] text-sale' : 'bg-gradient-to-br from-[#f8ead2] to-[#efd6ac] text-[#9c6c2c]'}`}>
                <AlertTriangle size={18} strokeWidth={1.7} />
              </span>
              <div>
                <h2 id="confirm-title" className="font-display text-2xl leading-tight">{title}</h2>
                <div className="mt-2 text-[14px] text-stone">{children}</div>
              </div>
            </div>
            <div className="mt-8 flex justify-end gap-3">
              <AdminButton ref={cancelRef} variant="outline" onClick={onCancel} disabled={busy}>
                Cancel
              </AdminButton>
              <AdminButton variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} disabled={busy} aria-busy={busy}>
                {busy ? 'Working…' : confirmLabel}
              </AdminButton>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
