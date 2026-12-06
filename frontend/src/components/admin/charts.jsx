import { useId, useMemo, useRef, useState } from 'react'
import { formatPrice } from '../../utils/format'

/*
 * Lightweight SVG charts for the admin dashboard (no chart library).
 * Single-series → corporate deep gold (--color-gold-deep, #806230, 5:1 on ivory)
 * for marks, antique gold for decorative fills only. No legend box,
 * the title names the series. Thin 2px line, recessive grid, crosshair + tooltip,
 * and a table view for screen readers / exact values.
 */

const ACCENT = 'var(--color-gold-deep)'
const GLOW = 'var(--color-gold)'

const niceMax = (v) => {
  if (v <= 0) return 10
  const exp = 10 ** Math.floor(Math.log10(v))
  const n = v / exp
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * exp
}

const shortDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const compact = (n) => (n >= 1000 ? `₹${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `₹${Math.round(n)}`)

/** Revenue (or any money series) over time — area + 2px line with crosshair tooltip. */
export function AreaChart({ data, valueKey = 'revenue', countKey = 'orders', height = 240, label = 'Revenue' }) {
  const gradientId = useId()
  const wrapRef = useRef(null)
  const [hover, setHover] = useState(null)
  const [showTable, setShowTable] = useState(false)

  const W = 720
  const H = height
  const pad = { top: 16, right: 12, bottom: 28, left: 48 }
  const innerW = W - pad.left - pad.right
  const innerH = H - pad.top - pad.bottom

  const { points, max, ticks } = useMemo(() => {
    const m = niceMax(Math.max(...data.map((d) => d[valueKey]), 0))
    const step = data.length > 1 ? innerW / (data.length - 1) : 0
    return {
      max: m,
      ticks: [0, 0.25, 0.5, 0.75, 1].map((f) => f * m),
      points: data.map((d, i) => ({ x: pad.left + i * step, y: pad.top + innerH - (d[valueKey] / m) * innerH, d })),
    }
  }, [data, valueKey, innerW, innerH, pad.left, pad.top])

  const line = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const area = points.length ? `${line} L${points.at(-1).x},${pad.top + innerH} L${points[0].x},${pad.top + innerH} Z` : ''
  const labelEvery = Math.ceil(data.length / 6)

  const onMove = (e) => {
    const rect = wrapRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * W
    let nearest = 0
    points.forEach((p, i) => {
      if (Math.abs(p.x - x) < Math.abs(points[nearest].x - x)) nearest = i
    })
    setHover(nearest)
  }

  const hp = hover !== null ? points[hover] : null
  const total = data.reduce((s, d) => s + d[valueKey], 0)

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <button type="button" onClick={() => setShowTable((v) => !v)} className="text-[11px] tracking-[0.15em] text-gold-deep uppercase underline-offset-4 transition-colors hover:text-ink hover:underline">
          {showTable ? 'View chart' : 'View as table'}
        </button>
      </div>

      {showTable ? (
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full text-left text-[13px]">
            <caption className="sr-only">{label} by day</caption>
            <thead className="sticky top-0 border-b border-gold/30 bg-white text-[11px] tracking-[0.12em] text-gold-deep uppercase">
              <tr><th className="py-2">Date</th><th className="py-2 text-right">{label}</th><th className="py-2 text-right">Orders</th></tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {[...data].reverse().map((d) => (
                <tr key={d.date} className="transition-colors hover:bg-gold/[0.05]"><td className="py-2">{shortDate(d.date)}</td><td className="py-2 text-right tabular-nums">{formatPrice(d[valueKey])}</td><td className="py-2 text-right tabular-nums">{d[countKey]}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={wrapRef} className="relative" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
          <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`${label} over the last ${data.length} days: ${formatPrice(total)} in total`}>
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={GLOW} stopOpacity="0.32" />
                <stop offset="100%" stopColor={GLOW} stopOpacity="0" />
              </linearGradient>
            </defs>
            {ticks.map((t) => {
              const y = pad.top + innerH - (t / max) * innerH
              return (
                <g key={t}>
                  <line x1={pad.left} x2={W - pad.right} y1={y} y2={y} stroke="currentColor" className="text-gold/20" strokeDasharray="2 4" />
                  <text x={pad.left - 8} y={y + 4} textAnchor="end" className="fill-stone text-[11px]">{compact(t)}</text>
                </g>
              )
            })}
            {points.map((p, i) =>
              i % labelEvery === 0 || i === points.length - 1 ? (
                <text key={p.d.date} x={p.x} y={H - 8} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} className="fill-stone text-[11px]">
                  {shortDate(p.d.date)}
                </text>
              ) : null,
            )}
            <path d={area} fill={`url(#${gradientId})`} />
            <path d={line} fill="none" stroke={ACCENT} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {hp && (
              <g>
                <line x1={hp.x} x2={hp.x} y1={pad.top} y2={pad.top + innerH} stroke="currentColor" className="text-gold" strokeDasharray="3 3" />
                <circle cx={hp.x} cy={hp.y} r="9" fill={GLOW} opacity="0.2" />
                <circle cx={hp.x} cy={hp.y} r="5" fill={ACCENT} stroke="#fff" strokeWidth="2" />
              </g>
            )}
          </svg>
          {hp && (
            <div
              className="pointer-events-none absolute top-2 z-10 min-w-36 -translate-x-1/2 border-t-2 border-gold surface-espresso px-3 py-2 text-[12px] text-ivory shadow-xl"
              style={{ left: `${Math.min(88, Math.max(12, (hp.x / W) * 100))}%` }}
              role="status"
            >
              <p className="text-ivory/60">{shortDate(hp.d.date)}</p>
              <p className="mt-0.5 font-display text-[16px] text-gold-light tabular-nums">{formatPrice(hp.d[valueKey])}</p>
              <p className="text-ivory/70 tabular-nums">{hp.d[countKey]} order{hp.d[countKey] === 1 ? '' : 's'}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Horizontal bars for ranked magnitudes (one hue; values in text ink).
 * items: [{ key, label, value, display? }]
 */
export function BarList({ items, format = (v) => v, emptyLabel = 'No data yet' }) {
  const [hover, setHover] = useState(null)
  if (!items.length) return <p className="py-8 text-center text-[13px] text-stone">{emptyLabel}</p>
  const max = Math.max(...items.map((i) => i.value), 1)

  return (
    <ul className="space-y-3.5">
      {items.map((item) => {
        const pct = (item.value / max) * 100
        return (
          <li
            key={item.key}
            className="group relative focus:outline-none focus-visible:outline-1 focus-visible:outline-gold-deep"
            onMouseEnter={() => setHover(item.key)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(item.key)}
            onBlur={() => setHover(null)}
            tabIndex={0}
            aria-label={`${item.label}: ${format(item.value)}`}
          >
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
              <span className="truncate transition-colors group-hover:text-gold-deep">{item.label}</span>
              <span className="shrink-0 tabular-nums text-stone">{item.display ?? format(item.value)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-gold/[0.12]">
              <div
                className={`h-full rounded-full transition-[width,opacity] duration-700 ${hover && hover !== item.key ? 'opacity-50' : ''}`}
                style={{ width: `${Math.max(pct, item.value > 0 ? 1.5 : 0)}%`, backgroundImage: `linear-gradient(90deg, ${GLOW}, ${ACCENT})` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Tiny trend line for KPI tiles (decorative — the tile's number carries the value).
 * Pass `color` to suit the surface (e.g. brand taupe on the dark hero).
 */
export function Sparkline({ values, color = ACCENT, height = 40, className = '', fill = true, smooth = false, endDot = false }) {
  const gradientId = useId()
  const W = 160
  const H = height
  if (!values?.length) return null
  const max = Math.max(...values, 1)
  const step = values.length > 1 ? W / (values.length - 1) : 0
  // Smooth curves read better with fewer points, so long ranges are bucketed first
  const series = smooth && values.length > 14 ? bucket(values, 14) : values
  const sStep = series.length > 1 ? W / (series.length - 1) : 0
  const sMax = smooth ? Math.max(...series, 1) : max
  const pts = smooth
    ? series.map((v, i) => ({ x: i * sStep, y: H - 4 - (v / sMax) * (H - 10) }))
    : values.map((v, i) => ({ x: i * step, y: H - 3 - (v / max) * (H - 6) }))
  const line = smooth ? smoothPath(pts) : pts.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const last = pts.at(-1)
  return (
    <div className={`relative ${className}`} style={{ height }} aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-full w-full overflow-visible">
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {fill && <path d={`${line} L${W},${H} L0,${H} Z`} fill={`url(#${gradientId})`} />}
        <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      {endDot && (
        // HTML dot so it stays round when the SVG stretches
        <span className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_4px_rgb(212_163_92/0.3)]" style={{ left: `${(last.x / W) * 100}%`, top: `${(last.y / H) * 100}%`, background: color }} />
      )}
    </div>
  )
}

/** Sums a long series into `n` even buckets (keeps the shape, drops the noise). */
function bucket(values, n) {
  const size = values.length / n
  return Array.from({ length: n }, (_, i) => values.slice(Math.floor(i * size), Math.floor((i + 1) * size)).reduce((s, v) => s + v, 0))
}

/* ── Dashboard v2 charts ─────────────────────────────────── */

/** Catmull-Rom → cubic Bézier, for a soft curve through every point. */
function smoothPath(pts) {
  if (pts.length < 2) return pts.length ? `M${pts[0].x},${pts[0].y}` : ''
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`
  }
  return d
}

const bubbleDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', timeZone: 'UTC' })

/**
 * Revenue over time: soft gold curve, warm area fill, marker dots and a white
 * tooltip bubble that rests on the best day until the pointer takes over.
 */
export function RevenueChart({ data, valueKey = 'revenue', countKey = 'orders', height = 260, label = 'Revenue' }) {
  const gradientId = useId()
  const lineId = useId()
  const wrapRef = useRef(null)
  const [hover, setHover] = useState(null)

  const W = 760
  const H = height
  const pad = { top: 22, right: 14, bottom: 30, left: 46 }
  const innerW = W - pad.left - pad.right
  const innerH = H - pad.top - pad.bottom

  const { points, max, ticks, peak } = useMemo(() => {
    const m = niceMax(Math.max(...data.map((d) => d[valueKey]), 0))
    const step = data.length > 1 ? innerW / (data.length - 1) : 0
    const pts = data.map((d, i) => ({ x: pad.left + i * step, y: pad.top + innerH - (d[valueKey] / m) * innerH, d }))
    const pk = data.reduce((best, d, i) => (d[valueKey] > data[best][valueKey] ? i : best), 0)
    return { max: m, ticks: [0, 0.25, 0.5, 0.75, 1].map((f) => f * m), points: pts, peak: pk }
  }, [data, valueKey, innerW, innerH, pad.left, pad.top])

  const line = smoothPath(points)
  const area = points.length ? `${line} L${points.at(-1).x},${pad.top + innerH} L${points[0].x},${pad.top + innerH} Z` : ''
  const labelEvery = Math.ceil(data.length / 5)
  const dotEvery = Math.max(1, Math.ceil(data.length / 16))

  const onMove = (e) => {
    const rect = wrapRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * W
    let nearest = 0
    points.forEach((p, i) => {
      if (Math.abs(p.x - x) < Math.abs(points[nearest].x - x)) nearest = i
    })
    setHover(nearest)
  }

  const active = hover ?? (data[peak]?.[valueKey] > 0 ? peak : null)
  const hp = active !== null ? points[active] : null
  const total = data.reduce((s, d) => s + d[valueKey], 0)

  return (
    <div ref={wrapRef} className="relative" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`${label} over the last ${data.length} days: ${formatPrice(total)} in total`}>
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#d9a961" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#f3dfbd" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id={lineId} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#d4a35c" />
            <stop offset="100%" stopColor="#c58a3c" />
          </linearGradient>
        </defs>
        {ticks.map((t) => {
          const y = pad.top + innerH - (t / max) * innerH
          return (
            <g key={t}>
              <line x1={pad.left} x2={W - pad.right} y1={y} y2={y} stroke="#e9dcc7" strokeWidth="1" />
              <text x={pad.left - 10} y={y + 4} textAnchor="end" className="fill-stone text-[11px]">{compact(t).replace('₹', '')}</text>
            </g>
          )
        })}
        {points.map((p, i) =>
          i % labelEvery === 0 || i === points.length - 1 ? (
            <g key={p.d.date}>
              <line x1={p.x} x2={p.x} y1={pad.top} y2={pad.top + innerH} stroke="#efe5d4" strokeWidth="1" />
              <text x={p.x} y={H - 8} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} className="fill-stone text-[11px]">
                {bubbleDate(p.d.date)}
              </text>
            </g>
          ) : null,
        )}
        <path d={area} fill={`url(#${gradientId})`} />
        <path d={line} fill="none" stroke={`url(#${lineId})`} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) =>
          i % dotEvery === 0 || i === points.length - 1 ? <circle key={`d-${p.d.date}`} cx={p.x} cy={p.y} r="4" fill="#d4a35c" stroke="#fffaf2" strokeWidth="1.5" /> : null,
        )}
        {hp && (
          <g>
            <line x1={hp.x} x2={hp.x} y1={hp.y} y2={pad.top + innerH} stroke="#b08d57" strokeDasharray="3 3" />
            <circle cx={hp.x} cy={hp.y} r="10" fill="#d4a35c" opacity="0.22" />
            <circle cx={hp.x} cy={hp.y} r="5.5" fill="#3a2a1e" stroke="#fffaf2" strokeWidth="2" />
          </g>
        )}
      </svg>
      {hp && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-xl border border-gold/25 bg-white px-3.5 py-2 text-center shadow-[0_12px_28px_-12px_rgb(60_40_20/0.35)]"
          style={{ left: `${Math.min(90, Math.max(10, (hp.x / W) * 100))}%`, top: `calc(${(hp.y / H) * 100}% - 14px)` }}
          role="status"
        >
          <p className="text-[15px] font-semibold text-ink tabular-nums">{formatPrice(hp.d[valueKey])}</p>
          <p className="text-[11px] whitespace-nowrap text-stone">
            {bubbleDate(hp.d.date)} · {hp.d[countKey]} order{hp.d[countKey] === 1 ? '' : 's'}
          </p>
          <span aria-hidden="true" className="absolute -bottom-[5px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r border-b border-gold/25 bg-white" />
        </div>
      )}
    </div>
  )
}

/** Brand-toned segment colours for the category donut. */
export const DONUT_COLORS = ['#d4a35c', '#a8835c', '#e7c992', '#4a3728', '#c9bba8', '#8c6a3f']

/** Donut with the total in the middle (legend is rendered by the caller). */
export function Donut({ items, size = 150, thickness = 22, centerLabel = 'Total', format = formatPrice, active = null, onActive = () => {} }) {
  const total = items.reduce((s, i) => s + i.value, 0)
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  const shown = active !== null ? items[active] : null
  const segments = items.reduce((acc, item, i) => {
    const start = acc.length ? acc.at(-1).end : 0
    return [...acc, { item, i, start, end: start + (total ? (item.value / total) * c : 0) }]
  }, [])
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90 overflow-visible" role="img" aria-label={`${centerLabel}: ${format(total)}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1e8da" strokeWidth={thickness} />
        {total > 0 &&
          segments.map(({ item, i, start, end }) => (
            <circle
              key={item.key}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
              strokeWidth={active === i ? thickness + 6 : thickness}
              strokeDasharray={`${Math.max(end - start - (items.length > 1 ? 2 : 0), 0)} ${c}`}
              strokeDashoffset={-start}
              className="cursor-pointer transition-[stroke-width] duration-300"
              onMouseEnter={() => onActive(i)}
              onMouseLeave={() => onActive(null)}
            />
          ))}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="font-display text-[22px] leading-none tabular-nums">{format(shown ? shown.value : total)}</p>
        <p className="mt-1 max-w-[70%] truncate text-[11px] text-stone">{shown ? shown.label : centerLabel}</p>
      </div>
    </div>
  )
}
