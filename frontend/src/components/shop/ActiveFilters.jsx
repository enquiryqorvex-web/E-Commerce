import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { formatPrice } from '../../utils/format'

/** Removable chips for every active filter, plus "Clear all". */
export default function ActiveFilters({ filters, facets, toggleValue, setPriceRange, setValue, clearAll }) {
  const label = (key, value) => {
    if (key === 'dept') return facets.departments.find((d) => d.value === value)?.label ?? value
    if (key === 'type') return value.charAt(0).toUpperCase() + value.slice(1)
    if (key === 'size') return `Size ${value}`
    return value
  }

  const chips = ['dept', 'type', 'size', 'color'].flatMap((key) =>
    filters[key].map((value) => ({
      id: `${key}:${value}`,
      text: label(key, value),
      remove: () => toggleValue(key, value),
    })),
  )

  if (filters.min !== null || filters.max !== null) {
    chips.push({
      id: 'price',
      text: `${formatPrice(filters.min ?? facets.price.min)} – ${formatPrice(filters.max ?? facets.price.max)}`,
      remove: () => setPriceRange([facets.price.min, facets.price.max]),
    })
  }

  if (filters.q) {
    chips.unshift({ id: 'q', text: `“${filters.q}”`, remove: () => setValue('q', '') })
  }

  if (!chips.length) return null

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      <AnimatePresence initial={false}>
        {chips.map((chip) => (
          <motion.button
            key={chip.id}
            layout
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            type="button"
            onClick={chip.remove}
            aria-label={`Remove filter ${chip.text}`}
            className="group flex items-center gap-2 rounded-full border border-[#eadfcd] bg-white/80 py-1.5 pr-2 pl-3.5 text-[12px] shadow-[0_6px_14px_-10px_rgb(80_55_25/0.5)] transition-colors hover:border-gold/60 hover:text-gold-deep"
          >
            {chip.text}
            <span aria-hidden="true" className="flex h-4 w-4 items-center justify-center rounded-full bg-[#f1e8da] text-stone transition-colors group-hover:bg-[#1c1510] group-hover:text-gold-light">
              <X size={10} strokeWidth={2} />
            </span>
          </motion.button>
        ))}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => clearAll({ query: true })}
        className="ml-1 rounded-full px-2 py-1 text-[12px] tracking-wide underline underline-offset-4 transition-colors hover:text-sale"
      >
        Clear all
      </button>
    </div>
  )
}
