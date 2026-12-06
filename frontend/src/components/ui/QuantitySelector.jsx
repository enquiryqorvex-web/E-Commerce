import { Minus, Plus } from 'lucide-react'

/** − [n] + stepper clamped between `min` and `max`. */
export default function QuantitySelector({ value, onChange, min = 1, max = 10, size = 'md', label = 'Quantity' }) {
  const h = size === 'sm' ? 'h-9' : 'h-12'
  return (
    <div className={`inline-flex items-center rounded-full border border-[#eadfcd] bg-white/80 p-1 transition-colors focus-within:border-gold/60 hover:border-gold/50 ${h}`} role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="Decrease quantity"
        className={`flex aspect-square h-full items-center justify-center rounded-full transition-colors hover:bg-[#1c1510] hover:text-gold-light disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-current`}
      >
        <Minus size={14} strokeWidth={1.5} />
      </button>
      <span className="w-9 text-center text-[14px] font-medium tabular-nums" aria-live="polite" aria-label={`${label}: ${value}`}>
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Increase quantity"
        className={`flex aspect-square h-full items-center justify-center rounded-full transition-colors hover:bg-[#1c1510] hover:text-gold-light disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-current`}
      >
        <Plus size={14} strokeWidth={1.5} />
      </button>
    </div>
  )
}
