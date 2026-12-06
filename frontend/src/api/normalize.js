/**
 * Maps API resources onto the shapes the UI components already use, so the
 * storefront works identically with API data or the built-in sample catalogue.
 */

const VIEW_LABELS = ['Front', 'Detail', 'Close-up', 'Texture']

/**
 * Returns a sized image URL. Unsplash URLs are resized/cropped on their CDN
 * (keeping any focal-point crop params); other hosts are used as-is.
 */
export const sizedImage = (url, width, height) => {
  try {
    const u = new URL(url)
    if (u.hostname !== 'images.unsplash.com') return url
    u.searchParams.set('auto', 'format')
    u.searchParams.set('fit', 'crop')
    u.searchParams.set('q', '80')
    u.searchParams.set('w', String(width))
    if (height) u.searchParams.set('h', String(height))
    else u.searchParams.delete('h')
    return u.toString()
  } catch {
    return url
  }
}

/** API product → storefront product. */
export const normalizeProduct = (p) => {
  const onSale = p.discountPrice !== null && p.discountPrice !== undefined
  const stock = Object.fromEntries((p.stock ?? []).map((s) => [s.size, s.quantity]))

  return {
    id: p.id,
    sku: p.sku,
    slug: p.slug,
    name: p.name,
    description: p.description,
    details: p.details ?? [],
    category: p.category?.slug ?? '',
    subcategory: p.subcategory ?? '',
    price: p.finalPrice ?? p.price,
    compareAtPrice: onSale ? p.price : undefined,
    discount: p.discountPercent ?? 0,
    colors: p.colors ?? [],
    sizes: p.sizes ?? [],
    stock,
    totalStock: p.totalStock ?? Object.values(stock).reduce((a, b) => a + b, 0),
    rating: p.rating ?? 0,
    reviews: p.numReviews ?? 0,
    isNew: Boolean(p.isNewArrival),
    trending: Boolean(p.isTrending),
    bestseller: Boolean(p.isBestseller),
    featured: Boolean(p.isFeatured),
    badge: p.badge || undefined,
    addedAt: (p.createdAt ?? '').slice(0, 10),
    images: (p.images ?? []).map((img, i) => ({
      key: `${p.id}-${i}`,
      label: VIEW_LABELS[i] ?? `View ${i + 1}`,
      alt: img.alt,
      src: (width, height) => sizedImage(img.url, width, height),
    })),
  }
}

/** API review → ReviewsSection review. */
export const normalizeReview = (r) => ({
  id: r.id,
  author: r.name,
  location: r.location || null,
  rating: r.rating,
  title: r.title,
  body: r.comment,
  size: r.size || null,
  fit: r.fit || null,
  verified: Boolean(r.verifiedPurchase),
  date: (r.createdAt ?? '').slice(0, 10),
  helpful: r.helpful ?? 0,
  isUser: Boolean(r.isMine),
})
