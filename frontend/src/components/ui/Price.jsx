import { formatPrice } from '../../utils/format'

const sizes = {
  sm: { price: 'text-[14px]', compare: 'text-[12px]', badge: 'text-[11px]' },
  lg: { price: 'text-2xl', compare: 'text-base', badge: 'self-center rounded-full bg-[#f6dcdc] text-[12px] px-2.5 py-0.5' },
}

/** Current price, struck-through original price and discount percentage. */
export default function Price({ product, size = 'sm', className = '' }) {
  const s = sizes[size]
  const onSale = Boolean(product.compareAtPrice)

  return (
    <div className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 ${className}`}>
      <span className={`${s.price} ${onSale ? 'text-sale' : ''}`}>
        <span className="sr-only">{onSale ? 'Sale price ' : 'Price '}</span>
        {formatPrice(product.price)}
      </span>
      {onSale && (
        <>
          <span className={`${s.compare} text-taupe line-through`}>
            <span className="sr-only">Original price </span>
            {formatPrice(product.compareAtPrice)}
          </span>
          <span className={`${s.badge} font-medium text-sale`}>−{product.discount}%</span>
        </>
      )}
    </div>
  )
}
