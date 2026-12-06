/** Soft status pills — the same palette as the admin dashboard's STATUS_PILL. */
const STATUS_STYLES = {
  pending: 'bg-[#efe9df] text-[#6b5d4d]',
  confirmed: 'bg-[#f3e4c9] text-[#7d5a26]',
  processing: 'bg-[#ece3d6] text-[#5f5140]',
  shipped: 'bg-[#f6dfb8] text-[#8a5a1c]',
  delivered: 'bg-[#dcefe2] text-[#2f6b45]',
  cancelled: 'bg-[#f6dcdc] text-[#9b2c2c]',
}

export default function OrderStatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium capitalize ${STATUS_STYLES[status] ?? STATUS_STYLES.pending}`}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {status}
    </span>
  )
}
