/** Placeholder shown while products load. */
export default function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" className="rounded-[22px] border border-white/80 bg-white/75 p-2.5 shadow-[0_18px_44px_-32px_rgb(80_55_25/0.55)]">
      <div className="store-skeleton aspect-[3/4] rounded-[16px]" />
      <div className="px-1.5 pt-3.5 pb-1.5">
        <div className="store-skeleton h-2.5 w-1/4 rounded-full" />
        <div className="store-skeleton mt-2.5 h-3.5 w-3/4 rounded-full" />
        <div className="store-skeleton mt-2.5 h-3.5 w-1/3 rounded-full" />
      </div>
    </div>
  )
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div
      role="status"
      aria-label="Loading products"
      className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-5 sm:gap-y-6 md:grid-cols-3 md:gap-y-7 lg:grid-cols-4"
    >
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  )
}
