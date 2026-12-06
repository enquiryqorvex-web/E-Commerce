import { Star } from 'lucide-react'

/**
 * Read-only star rating with fractional fill (e.g. 4.6 → 4 full + 60% star).
 */
export default function StarRating({ rating, size = 13, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 ${className}`}
      role="img"
      aria-label={`Rated ${rating.toFixed(1)} out of 5`}
    >
      {Array.from({ length: 5 }).map((_, i) => {
        const fill = Math.max(0, Math.min(1, rating - i))
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} strokeWidth={1.25} className="absolute inset-0 fill-[#f1e8da] text-[#e2cfae]" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star size={size} strokeWidth={1.25} className="fill-[#d4a35c] text-[#b8863f]" />
            </span>
          </span>
        )
      })}
    </span>
  )
}
