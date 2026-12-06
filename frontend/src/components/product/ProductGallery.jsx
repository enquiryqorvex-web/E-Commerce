import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react'
import useLockBodyScroll from '../../utils/useLockBodyScroll'

const ease = [0.22, 1, 0.36, 1]

function Lightbox({ images, index, alt, onClose, onChange }) {
  useLockBodyScroll(true)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onChange(1)
      if (e.key === 'ArrowLeft') onChange(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, onChange])

  return (
    <motion.div
      className="surface-espresso fixed inset-0 z-[90] flex items-center justify-center text-ivory"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={`${alt} — image ${index + 1} of ${images.length}`}
    >
      <button type="button" onClick={onClose} aria-label="Close" className="absolute top-4 right-4 z-10 rounded-full bg-white/10 p-3 transition-colors hover:bg-gradient-to-r hover:from-[#f0d6a4] hover:to-[#d4a35c] hover:text-espresso">
        <X size={26} strokeWidth={1.25} />
      </button>
      <p className="absolute top-6 left-6 flex items-center gap-3 text-[11px] tracking-[0.2em] text-gold-light tabular-nums uppercase">
        <span aria-hidden="true" className="gold-rule" />
        {index + 1} / {images.length}
      </p>

      <AnimatePresence mode="wait" initial={false}>
        <motion.img
          key={images[index].key}
          src={images[index].src(1400, 1750)}
          alt={`${alt} — ${images[index].label}`}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease }}
          className="max-h-[88vh] max-w-[92vw] rounded-[22px] object-contain shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8)]"
        />
      </AnimatePresence>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => onChange(-1)}
            aria-label="Previous image"
            className="absolute left-3 flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/10 text-gold-light backdrop-blur transition-colors hover:border-transparent hover:bg-gradient-to-r hover:from-[#f0d6a4] hover:to-[#d4a35c] hover:text-espresso sm:left-8"
          >
            <ChevronLeft size={22} strokeWidth={1.25} />
          </button>
          <button
            type="button"
            onClick={() => onChange(1)}
            aria-label="Next image"
            className="absolute right-3 flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/10 text-gold-light backdrop-blur transition-colors hover:border-transparent hover:bg-gradient-to-r hover:from-[#f0d6a4] hover:to-[#d4a35c] hover:text-espresso sm:right-8"
          >
            <ChevronRight size={22} strokeWidth={1.25} />
          </button>
        </>
      )}
    </motion.div>
  )
}

/**
 * Product gallery: vertical thumbnails (desktop) / dots + swipe (mobile),
 * hover-to-zoom on the main image and a full-screen lightbox.
 */
export default function ProductGallery({ images, alt }) {
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [zoom, setZoom] = useState(null)
  const [lightbox, setLightbox] = useState(false)
  const dragged = useRef(false)

  const go = (step) => {
    setDirection(step)
    setIndex((i) => (i + step + images.length) % images.length)
  }

  const select = (i) => {
    setDirection(i > index ? 1 : -1)
    setIndex(i)
  }

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setZoom({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    })
  }

  const current = images[index]

  return (
    <div className="flex flex-col-reverse gap-3 lg:flex-row lg:gap-4">
      {/* Thumbnails */}
      <ul className="no-scrollbar flex gap-2.5 overflow-x-auto p-1 lg:w-20 lg:shrink-0 lg:flex-col lg:overflow-visible lg:p-0 xl:w-24" aria-label="Product images">
        {images.map((img, i) => (
          <li key={img.key} className="w-16 shrink-0 sm:w-20 lg:w-full">
            <button
              type="button"
              onClick={() => select(i)}
              aria-label={`Show image ${i + 1}: ${img.label}`}
              aria-current={i === index}
              className={`block aspect-[4/5] w-full overflow-hidden rounded-[14px] bg-sand transition-[opacity,box-shadow] ${
                i === index
                  ? 'opacity-100 ring-2 ring-[#d4a35c] ring-offset-2 ring-offset-[#f7f1e7] shadow-[0_10px_22px_-12px_rgb(128_98_48/0.7)]'
                  : 'opacity-60 hover:opacity-100 hover:ring-1 hover:ring-gold/40'
              }`}
            >
              <img src={img.src(160, 200)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>

      {/* Main image */}
      <div className="group relative aspect-[4/5] flex-1 overflow-hidden rounded-[22px] bg-sand shadow-[0_24px_50px_-30px_rgb(80_55_25/0.6)] [transform:translateZ(0)]">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={current.key}
            custom={direction}
            variants={{
              enter: (d) => ({ x: `${d * 100}%`, opacity: 0.4 }),
              center: { x: 0, opacity: 1 },
              exit: (d) => ({ x: `${d * -100}%`, opacity: 0.4 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.6, ease }}
            drag={images.length > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragStart={() => {
              dragged.current = true
              setZoom(null)
            }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60 || info.velocity.x < -400) go(1)
              else if (info.offset.x > 60 || info.velocity.x > 400) go(-1)
            }}
            className="absolute inset-0 cursor-zoom-in touch-pan-y"
            onMouseMove={onMove}
            onMouseLeave={() => setZoom(null)}
            onClick={() => {
              // A swipe ends with a click event — ignore it
              if (dragged.current) {
                dragged.current = false
                return
              }
              setLightbox(true)
            }}
          >
            <img
              src={current.src(1100, 1375)}
              srcSet={`${current.src(700, 875)} 700w, ${current.src(1100, 1375)} 1100w, ${current.src(1500, 1875)} 1500w`}
              sizes="(min-width: 1024px) 55vw, 100vw"
              alt={`${alt} — ${current.label}`}
              draggable="false"
              className="h-full w-full object-cover transition-transform duration-300 ease-out lg:group-hover:scale-[1.8]"
              style={zoom ? { transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
            />
          </motion.div>
        </AnimatePresence>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous image"
              className="absolute top-1/2 left-3 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 opacity-100 shadow-[0_6px_16px_-8px_rgb(30_24_20/0.5)] backdrop-blur transition-all hover:bg-[#1c1510] hover:text-gold-light lg:opacity-0 lg:group-hover:opacity-100"
            >
              <ChevronLeft size={18} strokeWidth={1.25} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next image"
              className="absolute top-1/2 right-3 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 opacity-100 shadow-[0_6px_16px_-8px_rgb(30_24_20/0.5)] backdrop-blur transition-all hover:bg-[#1c1510] hover:text-gold-light lg:opacity-0 lg:group-hover:opacity-100"
            >
              <ChevronRight size={18} strokeWidth={1.25} />
            </button>
          </>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex items-center justify-center gap-1.5 lg:hidden">
          {images.map((img, i) => (
            <span key={img.key} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-6 bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c]' : 'w-1.5 bg-white/80'}`} />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setLightbox(true)}
          aria-label="View full screen"
          className="absolute right-3 bottom-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 shadow-[0_6px_16px_-8px_rgb(30_24_20/0.5)] backdrop-blur transition-colors hover:bg-[#1c1510] hover:text-gold-light"
        >
          <Expand size={16} strokeWidth={1.25} />
        </button>
      </div>

      <AnimatePresence>
        {lightbox && (
          <Lightbox images={images} index={index} alt={alt} onClose={() => setLightbox(false)} onChange={go} />
        )}
      </AnimatePresence>
    </div>
  )
}
