/**
 * One-time move of browser storage from the pre-rebrand keys ("vogue:*") to
 * "avenza:*", so returning visitors keep their bag, wishlist and session.
 */
export default function migrateStorage() {
  try {
    for (const suffix of ['token', 'bag', 'wishlist', 'reviews']) {
      const oldKey = `vogue:${suffix}`
      const value = localStorage.getItem(oldKey)
      if (value !== null) {
        if (localStorage.getItem(`avenza:${suffix}`) === null) localStorage.setItem(`avenza:${suffix}`, value)
        localStorage.removeItem(oldKey)
      }
    }
  } catch {
    /* storage unavailable — nothing to migrate */
  }
}
