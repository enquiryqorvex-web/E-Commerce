import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Minus, Plus } from 'lucide-react'
import PriceRangeSlider from './PriceRangeSlider'

function Section({ title, count = 0, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="mb-3 rounded-[22px] border border-white/80 bg-white/80 px-5 shadow-[0_18px_44px_-30px_rgb(80_55_25/0.5)] backdrop-blur-sm last:mb-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between py-4 text-[11px] font-semibold tracking-[0.22em] uppercase"
      >
        <span className="flex items-center gap-2">
          {title}
          {count > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] px-1.5 text-[10px] tracking-normal text-espresso">
              {count}
            </span>
          )}
        </span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f1e8da] text-gold-deep">
          {open ? <Minus size={13} strokeWidth={1.75} /> : <Plus size={13} strokeWidth={1.75} />}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-[#f1e8da] pt-4 pb-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function CheckboxList({ options, selected, onToggle, name }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {options.map((o) => {
        const checked = selected.includes(o.value)
        const disabled = !checked && o.count === 0
        return (
          <li key={o.value}>
            <label
              className={`group flex cursor-pointer items-center gap-2 rounded-full border py-1.5 pr-3 pl-1.5 text-[13px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold/60 has-[:focus-visible]:ring-offset-2 ${
                checked
                  ? 'border-transparent bg-gradient-to-r from-[#f0d6a4] to-[#d9a861] text-espresso shadow-[0_6px_14px_-6px_rgb(212_163_92/0.9)]'
                  : 'border-[#eadfcd] bg-white/70 hover:border-gold/50 hover:text-gold-deep'
              } ${disabled ? 'cursor-not-allowed opacity-35' : ''}`}
            >
              <input
                type="checkbox"
                name={name}
                checked={checked}
                disabled={disabled}
                onChange={() => onToggle(o.value)}
                className="peer sr-only"
              />
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                  checked ? 'border-[#1c1510] bg-[#1c1510] text-gold-light' : 'border-[#e2d4bc] bg-white group-hover:border-gold'
                }`}
              >
                {checked && <Check size={11} strokeWidth={2.25} />}
              </span>
              <span>{o.label}</span>
              <span className={`text-[11px] ${checked ? 'text-espresso/70' : 'text-taupe'}`}>{o.count}</span>
            </label>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * All listing filters: department, category, price, size and colour.
 * Shared by the desktop sidebar and the mobile drawer.
 */
export default function FilterPanel({ filters, facets, toggleValue, setPriceRange }) {
  const priceValue = [filters.min ?? facets.price.min, filters.max ?? facets.price.max]
  const priceActive = filters.min !== null || filters.max !== null

  return (
    <div>
      {facets.departments.length > 1 && (
        <Section title="Department" count={filters.dept.length}>
          <CheckboxList
            name="dept"
            options={facets.departments}
            selected={filters.dept}
            onToggle={(v) => toggleValue('dept', v)}
          />
        </Section>
      )}

      {facets.types.length > 1 && (
        <Section title="Category" count={filters.type.length}>
          <CheckboxList
            name="type"
            options={facets.types}
            selected={filters.type}
            onToggle={(v) => toggleValue('type', v)}
          />
        </Section>
      )}

      {facets.price.max > facets.price.min && (
        <Section title="Price" count={priceActive ? 1 : 0}>
          <PriceRangeSlider
            key={`${facets.price.min}-${facets.price.max}`}
            min={facets.price.min}
            max={facets.price.max}
            value={priceValue}
            onChange={setPriceRange}
          />
        </Section>
      )}

      {facets.sizes.length > 0 && (
        <Section title="Size" count={filters.size.length}>
          <div className="grid grid-cols-4 gap-2">
            {facets.sizes.map((s) => {
              const active = filters.size.includes(s.value)
              const disabled = !active && s.count === 0
              return (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => toggleValue('size', s.value)}
                  disabled={disabled}
                  aria-pressed={active}
                  title={`${s.count} in stock`}
                  className={`h-10 rounded-full border text-[12px] font-medium transition-colors ${
                    s.value === 'One Size' ? 'col-span-2' : ''
                  } ${
                    active
                      ? 'border-[#1c1510] bg-[#1c1510] text-gold-light shadow-[0_8px_18px_-10px_rgb(30_24_20/0.9)]'
                      : 'border-[#eadfcd] bg-white/70 hover:border-gold/60 hover:text-gold-deep disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-[#eadfcd]'
                  }`}
                >
                  {s.label}
                </button>
              )
            })}
          </div>
          <p className="mt-3 text-[12px] text-taupe">Shows pieces in stock in your size.</p>
        </Section>
      )}

      {facets.colors.length > 0 && (
        <Section title="Colour" count={filters.color.length}>
          <ul className="grid grid-cols-2 gap-2">
            {facets.colors.map((c) => {
              const active = filters.color.includes(c.value)
              const disabled = !active && c.count === 0
              return (
                <li key={c.value}>
                  <button
                    type="button"
                    onClick={() => toggleValue('color', c.value)}
                    disabled={disabled}
                    aria-pressed={active}
                    className={`flex w-full items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-left text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
                      active
                        ? 'border-[#1c1510] bg-[#1c1510] text-gold-light'
                        : 'border-[#eadfcd] bg-white/70 hover:border-gold/60'
                    }`}
                  >
                    <span
                      className={`h-6 w-6 shrink-0 rounded-full ring-1 transition-shadow ${
                        active ? 'ring-gold-light/70' : 'ring-ink/15'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className={`flex-1 truncate ${active ? 'font-medium' : ''}`}>{c.label}</span>
                    <span className={`text-[11px] ${active ? 'text-ivory/60' : 'text-taupe'}`}>{c.count}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </Section>
      )}
    </div>
  )
}
