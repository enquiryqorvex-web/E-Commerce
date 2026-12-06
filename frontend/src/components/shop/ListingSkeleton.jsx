import { ProductGridSkeleton } from '../product/ProductCardSkeleton'

/** Listing placeholder (toolbar + grid) shown while the catalogue loads. */
export default function ListingSkeleton() {
  return (
    <>
      <div className="container-luxe pt-5 lg:pt-6">
        <div className="flex h-[60px] items-center gap-5 rounded-full border border-white/80 bg-white/80 px-3.5 shadow-[0_18px_44px_-30px_rgb(80_55_25/0.5)]">
          <div className="store-skeleton h-9 w-32 rounded-full" />
          <div className="store-skeleton hidden h-9 w-56 rounded-full sm:block" />
          <div className="store-skeleton ml-auto h-9 w-28 rounded-full" />
        </div>
      </div>
      <div className="container-luxe py-8 lg:py-12">
        <ProductGridSkeleton count={8} />
      </div>
    </>
  )
}
