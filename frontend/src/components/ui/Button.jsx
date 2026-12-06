import { Link } from 'react-router-dom'

const base =
  'group relative isolate inline-flex items-center justify-center gap-3 overflow-hidden whitespace-nowrap rounded-full ' +
  'px-8 py-3.5 text-[12px] font-semibold tracking-[0.16em] uppercase transition-[color,border-color,box-shadow,transform] duration-500 ' +
  'ease-[var(--ease-luxe)] hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-40'

const variants = {
  // Espresso pill with champagne text — fills with gold on hover
  primary: 'bg-[#1c1510] text-gold-light border border-[#1c1510] hover:text-espresso shadow-[0_12px_26px_-14px_rgb(30_24_20/0.9)]',
  // Ivory pill — for use over imagery; turns gold on hover
  light: 'bg-ivory text-ink border border-ivory hover:border-gold-light shadow-[0_12px_26px_-14px_rgb(0_0_0/0.5)]',
  // Signature gold gradient — the hero call to action
  gold: 'bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] text-espresso border border-transparent hover:text-gold-light shadow-[0_14px_30px_-12px_rgb(212_163_92/0.9)]',
  // Outline pill
  outline: 'border border-[#d9c7a8] bg-white/60 text-ink backdrop-blur hover:text-gold-light hover:border-[#1c1510]',
  // Outline ivory — for use over imagery
  'outline-light': 'border border-ivory/80 text-ivory backdrop-blur-sm hover:text-ink hover:border-gold-light',
}

const fills = {
  primary: 'bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c]',
  light: 'bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c]',
  gold: 'bg-[#1c1510]',
  outline: 'bg-[#1c1510]',
  'outline-light': 'bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c]',
}

/**
 * Premium pill button with a sliding fill on hover.
 * Renders a <Link> when `to` is provided, otherwise a <button>.
 */
export default function Button({ to, variant = 'primary', className = '', children, ...props }) {
  const classes = `${base} ${variants[variant]} ${className}`
  const content = (
    <>
      <span
        aria-hidden="true"
        className={`absolute inset-0 -z-10 translate-y-full rounded-full transition-transform duration-500 ease-[var(--ease-luxe)] group-hover:translate-y-0 ${fills[variant]}`}
      />
      <span className="relative inline-flex items-center gap-3">{children}</span>
    </>
  )

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    )
  }

  return (
    <button type="button" className={classes} {...props}>
      {content}
    </button>
  )
}
