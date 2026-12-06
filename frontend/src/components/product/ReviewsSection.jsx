import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BadgeCheck, ChevronDown, Star, ThumbsUp, X } from 'lucide-react'
import Button from '../ui/Button'
import StarRating from '../ui/StarRating'
import { getRatingBreakdown, getSampleReviews } from '../../data/reviews'
import { useStore } from '../../context/store-context'
import { useCatalog } from '../../context/catalog-context'
import { useAuth } from '../../context/auth-context'
import { reviewsApi } from '../../api/endpoints'
import { toApiError } from '../../api/client'
import useProductReviews from '../../hooks/useProductReviews'

const SORTS = {
  newest: { label: 'Newest', fn: (a, b) => b.date.localeCompare(a.date) },
  highest: { label: 'Highest rated', fn: (a, b) => b.rating - a.rating || b.date.localeCompare(a.date) },
  lowest: { label: 'Lowest rated', fn: (a, b) => a.rating - b.rating || b.date.localeCompare(a.date) },
  helpful: { label: 'Most helpful', fn: (a, b) => b.helpful - a.helpful },
}

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

const fieldClass = 'lux-input mt-2'

function StarInput({ value, onChange, error }) {
  const [hover, setHover] = useState(0)
  const labels = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent']
  return (
    <div>
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? 's' : ''} — ${labels[n - 1]}`}
            onMouseEnter={() => setHover(n)}
            onClick={() => onChange(n)}
            className="p-0.5"
          >
            <Star
              size={26}
              strokeWidth={1}
              className={`transition-colors ${(hover || value) >= n ? 'fill-[#d4a35c] text-[#b8863f]' : 'fill-[#f1e8da] text-[#e2cfae]'}`}
            />
          </button>
        ))}
        <span className="ml-3 text-[13px] text-stone">{labels[(hover || value) - 1] ?? 'Select a rating'}</span>
      </div>
      {error && <p className="mt-2 text-[12px] text-sale">{error}</p>}
    </div>
  )
}

function ReviewForm({ product, onDone, online, onSubmitted }) {
  const { addReview, notify } = useStore()
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({ rating: 0, title: '', body: '', author: '', size: '' })
  const [errors, setErrors] = useState({})

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    const next = {}
    if (!form.rating) next.rating = 'Please choose a star rating.'
    if (form.title.trim().length < 3) next.title = 'Please add a short title.'
    if (form.body.trim().length < 20) next.body = 'Reviews need at least 20 characters.'
    if (!online && form.author.trim().length < 2) next.author = 'Please enter your name.'
    setErrors(next)
    if (Object.keys(next).length) return

    if (online) {
      // Posted to the API as the signed-in customer
      setSubmitting(true)
      try {
        await reviewsApi.create(product.slug, {
          rating: form.rating,
          title: form.title.trim(),
          comment: form.body.trim(),
          size: form.size || undefined,
        })
        notify('Thank you — your review has been published')
        onSubmitted()
        onDone()
      } catch (err) {
        const apiError = toApiError(err)
        const { comment, ...rest } = apiError.fields
        setErrors({ ...rest, ...(comment ? { body: comment } : {}) })
        setFormError(apiError.message === 'Validation failed' ? 'Please check the highlighted fields.' : apiError.message)
        setSubmitting(false)
      }
      return
    }

    addReview(product.id, {
      rating: form.rating,
      title: form.title.trim(),
      body: form.body.trim(),
      author: form.author.trim(),
      location: null,
      size: form.size || null,
      fit: null,
    })
    onDone()
  }

  return (
    <motion.form
      onSubmit={submit}
      noValidate
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden"
    >
      <div className="lux-card mb-8 p-6 sm:p-9">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow flex items-center gap-3 text-gold-deep"><span aria-hidden="true" className="gold-rule" />Write a review</p>
            <p className="mt-2 font-display text-2xl">{product.name}</p>
          </div>
          <button type="button" onClick={onDone} aria-label="Cancel review" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f1e8da] transition-colors hover:bg-[#1c1510] hover:text-gold-light">
            <X size={18} strokeWidth={1.25} />
          </button>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <div className="md:col-span-2">
            <StarInput value={form.rating} onChange={(v) => set('rating', v)} error={errors.rating} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="rv-title" className="text-[11px] tracking-[0.2em] uppercase">Title</label>
            <input id="rv-title" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Sum it up in a few words" maxLength={80} className={fieldClass} aria-invalid={!!errors.title} />
            {errors.title && <p className="mt-2 text-[12px] text-sale">{errors.title}</p>}
          </div>
          <div className="md:col-span-2">
            <label htmlFor="rv-body" className="text-[11px] tracking-[0.2em] uppercase">Review</label>
            <textarea id="rv-body" value={form.body} onChange={(e) => set('body', e.target.value)} rows={4} maxLength={1000} placeholder="What did you like? How was the fit and quality?" className={`${fieldClass} resize-none`} aria-invalid={!!errors.body} />
            <div className="mt-2 flex justify-between text-[12px]">
              <span className="text-sale">{errors.body}</span>
              <span className="text-taupe">{form.body.length}/1000</span>
            </div>
          </div>
          {!online && (
          <div>
            <label htmlFor="rv-name" className="text-[11px] tracking-[0.2em] uppercase">Name</label>
            <input id="rv-name" value={form.author} onChange={(e) => set('author', e.target.value)} placeholder="e.g. Alex M." maxLength={40} autoComplete="name" className={fieldClass} aria-invalid={!!errors.author} />
            {errors.author && <p className="mt-2 text-[12px] text-sale">{errors.author}</p>}
          </div>
          )}
          {product.sizes.length > 1 && (
            <div>
              <label htmlFor="rv-size" className="text-[11px] tracking-[0.2em] uppercase">Size purchased (optional)</label>
              <select id="rv-size" value={form.size} onChange={(e) => set('size', e.target.value)} className={`${fieldClass} cursor-pointer`}>
                <option value="">Select size</option>
                {product.sizes.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {formError && (
          <p role="alert" className="mt-8 rounded-2xl border border-sale/20 bg-sale/5 px-4 py-3 text-[13px] text-sale">
            {formError}
          </p>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button type="submit" disabled={submitting} aria-busy={submitting}>
            {submitting ? 'Submitting…' : 'Submit review'}
          </Button>
          <Button variant="outline" onClick={onDone}>Cancel</Button>
        </div>
      </div>
    </motion.form>
  )
}

/** Ratings summary, distribution, filter/sort, review list and write-a-review form. */
export default function ReviewsSection({ product }) {
  const { getUserReviews } = useStore()
  const { isOnline, refresh: refreshCatalog } = useCatalog()
  const { isAuthenticated } = useAuth()
  const [writing, setWriting] = useState(false)
  const [starFilter, setStarFilter] = useState(null)
  const [sort, setSort] = useState('newest')
  const [visible, setVisible] = useState(4)
  const [helpful, setHelpful] = useState({})
  const remote = useProductReviews(product.slug, { enabled: isOnline, sort, rating: starFilter })

  const userReviews = getUserReviews(product.id)
  const sample = useMemo(() => getSampleReviews(product, 8), [product])
  const all = useMemo(() => [...userReviews, ...sample], [userReviews, sample])

  const localTotal = product.reviews + userReviews.length
  const localAverage = (product.rating * product.reviews + userReviews.reduce((s, r) => s + r.rating, 0)) / (localTotal || 1)
  const localBreakdown = useMemo(() => {
    const b = getRatingBreakdown(product.rating, product.reviews)
    userReviews.forEach((r) => {
      b[r.rating] += 1
    })
    return b
  }, [product, userReviews])

  // Online: summary & list come from the API (already filtered, sorted and paginated)
  const total = isOnline ? remote.summary.count : localTotal
  const average = isOnline ? remote.summary.average : localAverage
  const breakdown = isOnline ? remote.summary.breakdown : localBreakdown

  const fitVotes = (isOnline ? remote.reviews : sample).filter((r) => r.fit)
  const fitSummary = fitVotes.length
    ? Object.entries(
        fitVotes.reduce((acc, r) => ({ ...acc, [r.fit]: (acc[r.fit] ?? 0) + 1 }), {}),
      ).sort((a, b) => b[1] - a[1])[0][0]
    : null

  const withHelpful = (r) => ({ ...r, helpful: r.helpful + (helpful[r.id] ? 1 : 0) })
  const list = isOnline
    ? remote.reviews.map(withHelpful)
    : all.filter((r) => !starFilter || r.rating === starFilter).map(withHelpful).sort(SORTS[sort].fn)
  const shown = isOnline ? list : list.slice(0, visible)
  const filteredCount = isOnline ? remote.total : list.length
  const hasMore = isOnline ? remote.hasMore : visible < list.length

  return (
    <section id="reviews" className="scroll-mt-28 py-20 lg:py-28">
      <div className="container-luxe">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Summary */}
          <div className="lg:col-span-4">
            <p className="eyebrow mb-4 flex items-center gap-3 text-gold-deep"><span aria-hidden="true" className="gold-rule" />Customer reviews</p>
            <h2 className="font-display text-4xl sm:text-5xl">Reviews</h2>

            <div className="lux-card mt-8 p-5 sm:p-6">
            <div className="lux-card-dark flex items-end gap-4 !rounded-[18px] p-5">
              <p className="lux-gold-text relative font-display text-7xl leading-none">{average.toFixed(1)}</p>
              <div className="relative pb-2">
                <StarRating rating={average} size={16} />
                <p className="mt-1.5 text-[13px] text-ivory/70">Based on {total} reviews</p>
              </div>
            </div>

            <ul className="mt-6 space-y-1">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = breakdown[star] ?? 0
                const pct = total ? (count / total) * 100 : 0
                const active = starFilter === star
                return (
                  <li key={star}>
                    <button
                      type="button"
                      onClick={() => {
                        setStarFilter(active ? null : star)
                        setVisible(4)
                      }}
                      aria-pressed={active}
                      aria-label={`${star} stars: ${count} reviews. ${active ? 'Remove filter' : 'Filter reviews'}`}
                      className={`flex w-full items-center gap-3 rounded-full px-2 py-1.5 text-[13px] transition-[opacity,background-color] ${
                        active ? 'bg-[#f7f1e7]' : 'hover:bg-[#f7f1e7]/70'
                      } ${starFilter && !active ? 'opacity-40 hover:opacity-80' : ''}`}
                    >
                      <span className="flex w-8 items-center gap-1">
                        {star} <Star size={11} strokeWidth={1.25} className="fill-[#d4a35c] text-[#b8863f]" />
                      </span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#f1e8da]">
                        <span className={`block h-full rounded-full bg-gradient-to-r transition-all duration-700 ${active ? 'from-[#1c1510] to-gold-deep' : 'from-[#f0d6a4] to-[#d4a35c]'}`} style={{ width: `${pct}%` }} />
                      </span>
                      <span className="w-10 text-right text-taupe tabular-nums">{count}</span>
                    </button>
                  </li>
                )
              })}
            </ul>

            {fitSummary && (
              <p className="mt-5 border-t border-[#f1e8da] pt-5 text-[13px] text-stone">
                Fit: most customers say this piece is <span className="font-medium text-gold-deep">{fitSummary.toLowerCase()}</span>.
              </p>
            )}
            </div>

            {!writing && isOnline && !isAuthenticated && (
              <Button variant="outline" className="mt-8 w-full" to={`/login?redirect=/product/${product.slug}`}>
                Sign in to write a review
              </Button>
            )}
            {!writing && (!isOnline || isAuthenticated) && (
              <Button variant="outline" className="mt-8 w-full" onClick={() => setWriting(true)}>
                Write a review
              </Button>
            )}
          </div>

          {/* List */}
          <div className="lg:col-span-8">
            <AnimatePresence>
              {writing && (
                <ReviewForm
                  product={product}
                  online={isOnline}
                  onSubmitted={() => {
                    remote.reload()
                    refreshCatalog()
                  }}
                  onDone={() => {
                    setWriting(false)
                    setStarFilter(null)
                    setSort('newest')
                  }}
                />
              )}
            </AnimatePresence>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-white/80 bg-white/80 py-2.5 pr-2.5 pl-5 shadow-[0_18px_44px_-30px_rgb(80_55_25/0.5)] backdrop-blur-sm sm:rounded-full">
              <p className="text-[12px] tracking-[0.15em] text-taupe uppercase">
                {starFilter ? `${shown.length} of ${filteredCount} ${starFilter}-star reviews` : `Showing ${shown.length} of ${total} reviews`}
                {starFilter && (
                  <button type="button" onClick={() => setStarFilter(null)} className="ml-3 text-gold-deep underline decoration-gold/50 underline-offset-4 hover:text-ink">
                    Clear
                  </button>
                )}
              </p>
              <label className="relative flex items-center gap-2 rounded-full border border-[#eadfcd] bg-white/70 pr-3 pl-4 text-[11px] tracking-[0.18em] uppercase transition-colors focus-within:border-gold/60 hover:border-gold/50">
                <span className="text-taupe">Sort</span>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  aria-label="Sort reviews"
                  className="cursor-pointer appearance-none bg-transparent py-2 pr-6 text-[11px] tracking-[0.15em] uppercase focus:outline-none"
                >
                  {Object.entries(SORTS).map(([value, { label }]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <ChevronDown size={14} strokeWidth={1.5} className="pointer-events-none absolute right-3 text-gold-deep" />
              </label>
            </div>

            {shown.length === 0 ? (
              <p className="lux-card mt-4 py-16 text-center text-stone">No {starFilter}-star reviews yet.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                <AnimatePresence initial={false}>
                  {shown.map((r) => (
                    <motion.li
                      key={r.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.4 }}
                      className="group/review lux-card p-6 sm:p-7"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <StarRating rating={r.rating} size={13} />
                        <p className="text-[12px] text-taupe">{formatDate(r.date)}</p>
                      </div>
                      <h3 className="mt-3 font-display text-xl transition-colors group-hover/review:text-gold-deep">{r.title}</h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-stone">{r.body}</p>
                      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-stone">
                        <span className="font-medium text-ink">
                          {r.author}
                          {r.location && <span className="font-normal text-taupe"> · {r.location}</span>}
                        </span>
                        {r.verified && (
                          <span className="flex items-center gap-1 rounded-full bg-[#f8ead2] px-2.5 py-0.5 text-gold-deep">
                            <BadgeCheck size={14} strokeWidth={1.25} /> Verified buyer
                          </span>
                        )}
                        {r.isUser && <span className="rounded-full bg-[#1c1510] px-2.5 py-0.5 text-gold-light">Your review</span>}
                        {r.size && <span>Size bought: {r.size}</span>}
                        {r.fit && <span>Fit: {r.fit}</span>}
                      </div>
                      <button
                        type="button"
                        onClick={() => setHelpful((h) => ({ ...h, [r.id]: !h[r.id] }))}
                        aria-pressed={!!helpful[r.id]}
                        className={`mt-4 flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] transition-colors ${
                          helpful[r.id] ? 'border-gold/50 bg-[#f8ead2] text-gold-deep' : 'border-[#eadfcd] text-stone hover:border-gold/50 hover:text-gold-deep'
                        }`}
                      >
                        <ThumbsUp size={13} strokeWidth={1.25} className={helpful[r.id] ? 'fill-gold' : ''} />
                        Helpful ({r.helpful})
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}

            {hasMore && (
              <div className="mt-10 text-center">
                <Button variant="outline" onClick={() => (isOnline ? remote.loadMore() : setVisible((v) => v + 4))}>
                  Show more reviews
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
