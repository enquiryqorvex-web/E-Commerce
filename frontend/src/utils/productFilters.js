import { DEPARTMENTS, searchProducts } from '../data/catalog'

/**
 * Pure filtering / sorting / faceting logic for product listings.
 * Filter state lives in the URL so every filtered view is shareable and
 * survives refresh and back/forward navigation.
 *
 * URL keys:  q · dept · type · size · color · min · max · sort
 * List keys are comma-separated, e.g. ?size=S,M&color=Black
 */

export const LIST_KEYS = ['dept', 'type', 'size', 'color']

export const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
]

const SORTERS = {
  featured: null, // keep curated order (or search relevance)
  newest: (a, b) => b.addedAt.localeCompare(a.addedAt),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
}

const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL']

export const compareSizes = (a, b) => {
  const rank = (s) => {
    if (s === 'One Size') return [3, 0]
    const i = SIZE_ORDER.indexOf(s)
    if (i !== -1) return [0, i]
    if (!Number.isNaN(Number(s))) return [1, Number(s)]
    return [2, 0]
  }
  const [ga, va] = rank(a)
  const [gb, vb] = rank(b)
  return ga - gb || va - vb || String(a).localeCompare(String(b))
}

const toNumber = (v) => {
  if (v === null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** URLSearchParams → filter object. Supports the legacy `?sub=` key from Phase 1. */
export const parseFilters = (params) => {
  const list = (key) => (params.get(key) ? params.get(key).split(',').filter(Boolean) : [])
  const type = list('type')
  if (!type.length && params.get('sub')) type.push(params.get('sub'))
  const sort = params.get('sort')

  return {
    q: params.get('q')?.trim() ?? '',
    dept: list('dept'),
    type,
    size: list('size'),
    color: list('color'),
    min: toNumber(params.get('min')),
    max: toNumber(params.get('max')),
    sort: sort in SORTERS ? sort : 'featured',
  }
}

/** Does `product` pass every active filter (optionally ignoring one facet)? */
const passes = (product, f, ignore) => {
  if (ignore !== 'dept' && f.dept.length && !f.dept.includes(product.category)) return false
  if (ignore !== 'type' && f.type.length && !f.type.includes(product.subcategory)) return false
  // Size filter = available (in stock) in at least one chosen size
  if (ignore !== 'size' && f.size.length && !f.size.some((s) => product.stock[s] > 0)) return false
  if (ignore !== 'color' && f.color.length && !product.colors.some((c) => f.color.includes(c.name))) return false
  if (ignore !== 'price') {
    if (f.min !== null && product.price < f.min) return false
    if (f.max !== null && product.price > f.max) return false
  }
  return true
}

/** Applies search, facets and sorting. */
export const applyFilters = (base, f) => {
  const searched = f.q ? searchProducts(f.q, base) : base
  const filtered = searched.filter((p) => passes(p, f))
  const sorter = SORTERS[f.sort]
  return sorter ? [...filtered].sort(sorter) : filtered
}

/**
 * Facet options with live counts. Each facet's counts respect every *other*
 * active filter, so users never pick an option that leads to zero results
 * without seeing it coming.
 */
export const getFacets = (base, f) => {
  const pool = f.q ? searchProducts(f.q, base) : base
  const countWhere = (ignore, predicate) => pool.filter((p) => passes(p, f, ignore) && predicate(p)).length

  const deptValues = [...new Set(base.map((p) => p.category))]
  const typeValues = [...new Set(base.map((p) => p.subcategory))].sort()
  const sizeValues = [...new Set(base.flatMap((p) => p.sizes))].sort(compareSizes)
  const colorMap = new Map()
  base.forEach((p) => p.colors.forEach((c) => colorMap.set(c.name, c.hex)))

  const prices = base.map((p) => p.price)
  const priceMin = prices.length ? Math.floor(Math.min(...prices) / 10) * 10 : 0
  const priceMax = prices.length ? Math.ceil(Math.max(...prices) / 10) * 10 : 0

  return {
    departments: DEPARTMENTS.filter((d) => deptValues.includes(d.value)).map((d) => ({
      ...d,
      count: countWhere('dept', (p) => p.category === d.value),
    })),
    types: typeValues.map((t) => ({
      value: t,
      label: t.charAt(0).toUpperCase() + t.slice(1),
      count: countWhere('type', (p) => p.subcategory === t),
    })),
    sizes: sizeValues.map((s) => ({
      value: s,
      label: s,
      count: countWhere('size', (p) => p.stock[s] > 0),
    })),
    colors: [...colorMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, hex]) => ({
        value: name,
        label: name,
        hex,
        count: countWhere('color', (p) => p.colors.some((c) => c.name === name)),
      })),
    price: { min: priceMin, max: priceMax },
  }
}

/** Number of active filters (search and sort excluded). */
export const countActiveFilters = (f) =>
  LIST_KEYS.reduce((n, k) => n + f[k].length, 0) + (f.min !== null || f.max !== null ? 1 : 0)
