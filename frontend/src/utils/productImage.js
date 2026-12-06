/** Main product photo at a given size (3:4 portrait by default). Works for API and sample data. */
export const productImage = (product, width, height = Math.round((width * 4) / 3)) =>
  product.images?.[0]?.src(width, height) ?? ''

/** Responsive srcSet for the main product photo. */
export const productImageSrcSet = (product, widths) =>
  widths.map((w) => `${productImage(product, w)} ${w}w`).join(', ')
