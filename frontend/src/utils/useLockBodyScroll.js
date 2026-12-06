import { useEffect } from 'react'

/** Prevents the page behind an overlay (menu, search) from scrolling. */
export default function useLockBodyScroll(locked) {
  useEffect(() => {
    if (!locked) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [locked])
}
