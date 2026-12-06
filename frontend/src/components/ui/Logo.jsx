import { Link } from 'react-router-dom'

/**
 * AVENZA "A" monogram — an architectural A: two hairline strokes meeting at a
 * fine apex, a crossbar that extends past the right stroke, inside a thin frame.
 * Uses currentColor so it adapts to light and dark surfaces.
 */
export function Monogram({ size = 32, className = '', framed = true, title }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : 'true'}
      aria-label={title}
      fill="none"
    >
      {framed && <rect x="1" y="1" width="46" height="46" stroke="currentColor" strokeWidth="1" />}
      {/* left leg (heavier) and right leg (hairline) — Didone contrast */}
      <path d="M11 38 L24 9 L25.6 9 L13.8 38 Z" fill="currentColor" />
      <path d="M24.8 9 L37.4 38" stroke="currentColor" strokeWidth="1.2" />
      {/* serif feet */}
      <path d="M8.5 38 H17" stroke="currentColor" strokeWidth="1.2" />
      <path d="M33 38 H41" stroke="currentColor" strokeWidth="1.2" />
      {/* crossbar extending beyond the right stroke — the signature detail */}
      {/* gold on the logo; unframed marks are faded watermarks, so they follow currentColor */}
      <path d="M16.2 27.5 H42" stroke={framed ? 'var(--color-gold)' : 'currentColor'} strokeWidth="1.6" />
    </svg>
  )
}

/** The AVENZA wordmark (letter-spaced Didone caps). */
export function Wordmark({ className = '' }) {
  return (
    <span className={`font-display leading-none font-medium tracking-[0.34em] ${className}`}>
      {/* trailing letter-spacing is offset so the word stays optically centred */}
      <span className="mr-[-0.34em]">AVENZA</span>
    </span>
  )
}

/**
 * Full logo: monogram + wordmark, linking home.
 * `variant`: "full" (mark + word), "word" (wordmark only), "mark" (monogram only).
 */
export default function Logo({ className = '', light = false, variant = 'word', onClick, to = '/', size = 'md', markClassName = '' }) {
  const text = { sm: 'text-xl', md: 'text-[24px] sm:text-[28px]', lg: 'text-4xl sm:text-5xl' }[size]
  const mark = { sm: 24, md: 30, lg: 44 }[size]
  const content = (
    <span className={`inline-flex items-center gap-3 ${light ? 'text-ivory' : 'text-ink'}`}>
      {variant !== 'word' && <Monogram size={mark} className={markClassName} />}
      {variant !== 'mark' && <Wordmark className={text} />}
    </span>
  )

  if (to === null) return <span className={className}>{content}</span>
  return (
    <Link to={to} onClick={onClick} aria-label="AVENZA — home" className={`inline-flex ${className}`}>
      {content}
    </Link>
  )
}
