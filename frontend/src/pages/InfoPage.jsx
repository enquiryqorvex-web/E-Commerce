import { useParams } from 'react-router-dom'
import PageHeader from '../components/ui/PageHeader'
import Reveal from '../components/ui/Reveal'
import NotFound from './NotFound'
import { infoPages } from '../data/site'
import { unsplash } from '../data/images'

/** Generic content page for /pages/:slug (About, Shipping, FAQ, …). */
export default function InfoPage() {
  const { slug } = useParams()
  const page = infoPages[slug]
  if (!page) return <NotFound />

  return (
    <>
      <PageHeader title={page.title} eyebrow={page.eyebrow} crumbs={[{ label: page.title }]} />

      <section className="container-luxe grid gap-8 py-10 lg:grid-cols-12 lg:gap-10 lg:py-14">
        <div className={`lux-card self-start p-6 sm:p-10 ${page.image ? 'lg:col-span-7' : 'lg:col-span-8'}`}>
          <div className="divide-y divide-[#f1e8da]">
            {page.sections.map((s, i) => (
              <Reveal key={i} delay={i * 0.05} className="py-7 first:pt-0 last:pb-0">
                {s.heading && (
                  <h2 className="mb-3 flex items-center gap-4 font-display text-2xl">
                    <span aria-hidden="true" className="lux-icon h-9 w-9 font-sans text-[11px] font-semibold tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                    {s.heading}
                  </h2>
                )}
                <p className="text-[16px] leading-relaxed text-stone">{s.body}</p>
              </Reveal>
            ))}
          </div>

          {page.table && (
            <Reveal className="mt-10 overflow-x-auto rounded-2xl border border-[#eadfcd]">
              <table className="w-full min-w-[480px] border-collapse text-left text-[14px]">
                <thead>
                  <tr className="bg-[#1c1510] text-gold-light">
                    {page.table.head.map((h) => (
                      <th key={h} className="px-4 py-3.5 text-[11px] font-medium tracking-[0.2em] uppercase">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {page.table.rows.map((row) => (
                    <tr key={row[0]} className="border-b border-[#f1e8da] transition-colors last:border-b-0 odd:bg-[#fbf6ee] hover:bg-[#f8ead2]/60">
                      {row.map((cell, i) => (
                        <td key={i} className={`px-4 py-3.5 ${i === 0 ? 'font-medium' : 'text-stone'}`}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Reveal>
          )}
        </div>

        {page.image && (
          <Reveal className="lg:col-span-5">
            <div className="relative lg:sticky lg:top-28">
              <div aria-hidden="true" className="absolute -right-3 -bottom-3 h-full w-full rounded-[26px] border border-[#e2c48f]" />
              <div className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-sand shadow-[0_30px_60px_-34px_rgb(80_55_25/0.6)]">
                <img src={unsplash(page.image, 900)} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-espresso/30 to-transparent" />
              </div>
            </div>
          </Reveal>
        )}
      </section>
    </>
  )
}
