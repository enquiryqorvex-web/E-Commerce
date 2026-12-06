/**
 * Pure catalogue selectors. `createCatalog(list)` works with products from
 * the API (normalised) or the built-in sample data — same shape either way.
 */

export const DEPARTMENTS = [
  { value: 'women', label: 'Women' },
  { value: 'men', label: 'Men' },
  { value: 'unisex', label: 'Unisex' },
  { value: 'accessories', label: 'Accessories' },
]

const normalise = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/**
 * Multi-word search. Every word must match the product's name, department,
 * type or colours. Name matches rank first.
 */
export const searchProducts = (query, list) => {
  const terms = normalise(query.trim()).split(/\s+/).filter(Boolean)
  if (!terms.length) return []

  return list
    .map((p) => {
      const name = normalise(p.name)
      const haystack = normalise([p.name, p.category, p.subcategory, ...p.colors.map((c) => c.name)].join(' '))
      // Allow simple plurals: "dresses" → "dress", "jackets" → "jacket"
      const matches = terms.every((t) => {
        const singular = t.replace(/(es|s)$/, '')
        return haystack.includes(t) || (singular.length > 2 && haystack.includes(singular))
      })
      if (!matches) return null
      const score = terms.reduce((s, t) => s + (name.includes(t) ? 2 : 0) + (name.startsWith(t) ? 1 : 0), 0)
      return { p, score }
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .map(({ p }) => p)
}

export function createCatalog(products) {
  const bySlug = new Map(products.map((p) => [p.slug, p]))
  const byId = new Map(products.map((p) => [p.id, p]))
  const newArrivals = products.filter((p) => p.isNew).sort((a, b) => b.addedAt.localeCompare(a.addedAt))
  const trendingProducts = products.filter((p) => p.trending)
  const bestSellers = products.filter((p) => p.bestseller)
  const saleProducts = products.filter((p) => p.compareAtPrice)
  const byDepartment = Object.fromEntries(
    DEPARTMENTS.map((d) => [d.value, products.filter((p) => p.category === d.value)]),
  )

  return {
    products,
    newArrivals,
    trendingProducts,
    bestSellers,
    saleProducts,
    getProductBySlug: (slug) => bySlug.get(slug),
    getProductById: (id) => byId.get(id),
    search: (query, list = products) => searchProducts(query, list),

    /** Same department & type first, then the rest of the department, then trending. */
    getRelatedProducts(product, limit = 8) {
      const others = products.filter((p) => p.id !== product.id)
      const sameType = others.filter((p) => p.category === product.category && p.subcategory === product.subcategory)
      const sameDept = others.filter((p) => p.category === product.category && p.subcategory !== product.subcategory)
      const fallback = others.filter((p) => p.category !== product.category && p.trending)
      return [...sameType, ...sameDept, ...fallback].slice(0, limit)
    },

    /** Resolves a /shop/:category route into a product list (null = unknown route). */
    getProductsForCategory(category) {
      switch (category) {
        case 'new':
          return newArrivals
        case 'sale':
          return saleProducts
        case 'trending':
          return trendingProducts
        case 'bestsellers':
          return bestSellers
        case 'all':
          return products
        default:
          return byDepartment[category] ?? null
      }
    },
  }
}
