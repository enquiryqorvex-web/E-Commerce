import { useEffect, useRef, useState } from 'react'
import { formatPrice } from '../../utils/format'

/**
 * Dual-handle price slider built from two native range inputs (keyboard and
 * screen-reader accessible). Updates locally while dragging and commits the
 * range shortly after the user stops moving a handle.
 *
 * Resyncs from props when the range changes externally (e.g. "Clear all").
 */
export default function PriceRangeSlider({ min, max, value, onChange, step = 10 }) {
  const [range, setRange] = useState(value)
  const [prevValue, setPrevValue] = useState(value)
  const timer = useRef()

  // Adjust state during render when the controlled value changes from outside
  if (prevValue[0] !== value[0] || prevValue[1] !== value[1]) {
    setPrevValue(value)
    setRange(value)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  const update = (next) => {
    setRange(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => onChange(next), 250)
  }

  const span = Math.max(1, max - min)
  const left = ((range[0] - min) / span) * 100
  const right = ((range[1] - min) / span) * 100

  const thumb =
    'pointer-events-none absolute inset-x-0 top-1/2 h-0 w-full -translate-y-1/2 appearance-none bg-transparent ' +
    '[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 ' +
    '[&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full ' +
    '[&::-webkit-slider-thumb]:border-[5px] [&::-webkit-slider-thumb]:border-[#d4a35c] [&::-webkit-slider-thumb]:bg-white ' +
    '[&::-webkit-slider-thumb]:shadow-[0_0_0_4px_rgb(176_141_87/0.18)] [&::-webkit-slider-thumb]:transition-shadow [&::-webkit-slider-thumb]:hover:shadow-[0_0_0_6px_rgb(176_141_87/0.25)] ' +
    '[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 ' +
    '[&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[4px] ' +
    '[&::-moz-range-thumb]:border-[#d4a35c] [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-[0_0_0_4px_rgb(176_141_87/0.18)]'

  return (
    <div>
      <div className="relative h-6">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#f1e8da]" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c]"
          style={{ left: `${left}%`, right: `${100 - right}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={range[0]}
          aria-label="Minimum price"
          aria-valuetext={formatPrice(range[0])}
          onChange={(e) => update([Math.min(Number(e.target.value), range[1] - step), range[1]])}
          className={`${thumb} ${range[0] > max - step * 2 ? 'z-20' : 'z-10'}`}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={range[1]}
          aria-label="Maximum price"
          aria-valuetext={formatPrice(range[1])}
          onChange={(e) => update([range[0], Math.max(Number(e.target.value), range[0] + step)])}
          className={`${thumb} z-10`}
        />
      </div>
      <div className="mt-3 flex items-center justify-between text-[13px]">
        <span className="rounded-full border border-[#eadfcd] bg-white/80 px-3.5 py-1.5 tabular-nums">{formatPrice(range[0])}</span>
        <span className="h-px w-6 bg-[#e2d4bc]" aria-hidden="true" />
        <span className="rounded-full border border-[#eadfcd] bg-white/80 px-3.5 py-1.5 tabular-nums">{formatPrice(range[1])}</span>
      </div>
    </div>
  )
}
