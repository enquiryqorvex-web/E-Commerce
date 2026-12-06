/* Shared class strings for the admin portal, matching the dashboard look. */

/** Frosted white card on the warm canvas. */
export const CARD = 'rounded-[22px] border border-white/80 bg-white/80 shadow-[0_18px_44px_-30px_rgb(80_55_25/0.5)] backdrop-blur-sm'

/** Text inputs, selects and textareas. */
export const INPUT =
  'w-full rounded-xl border border-[#eadfcd] bg-white/90 px-3.5 py-2.5 text-[14px] transition-[border-color,box-shadow] placeholder:text-stone/70 focus:border-gold/60 focus:shadow-[0_0_0_4px_rgb(212_163_92/0.15)] focus:outline-none'
export const INPUT_ERROR = 'w-full rounded-xl border border-sale bg-white/90 px-3.5 py-2.5 text-[14px] focus:shadow-[0_0_0_4px_rgb(155_44_44/0.12)] focus:outline-none'

/** Table header row and body dividers. */
export const THEAD = 'text-[12px] text-stone'
export const TH_ROW = 'border-b border-[#f1e8da]'
export const TBODY = 'divide-y divide-[#f1e8da]'

/** Gold gradient pill (primary call to action). */
export const GOLD_PILL =
  'inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] px-5 py-2.5 text-[13px] font-semibold text-espresso shadow-[0_10px_24px_-10px_rgb(212_163_92/0.9)] transition-transform hover:-translate-y-0.5'

/** Order status → soft pill colours (same as the dashboard's recent orders). */
export const STATUS_PILL = {
  pending: 'bg-[#efe9df] text-[#6b5d4d]',
  confirmed: 'bg-[#f3e4c9] text-[#7d5a26]',
  processing: 'bg-[#ece3d6] text-[#5f5140]',
  shipped: 'bg-[#f6dfb8] text-[#8a5a1c]',
  delivered: 'bg-[#dcefe2] text-[#2f6b45]',
  cancelled: 'bg-[#f6dcdc] text-[#9b2c2c]',
}
