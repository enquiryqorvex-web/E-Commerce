import PageHeader from '../components/ui/PageHeader'
import CategorySection from '../components/home/CategorySection'
import PromoBanner from '../components/home/PromoBanner'
import { collections } from '../data/site'
import { editorial } from '../data/images'

export default function Collections() {
  return (
    <>
      <PageHeader
        title="Collections"
        eyebrow="Curated edits"
        image={editorial.store}
        intro="Explore the season through our curated edits — each one a complete wardrobe story."
        crumbs={[{ label: 'Collections' }]}
      />
      <CategorySection collections={collections} showHeading={false} />
      <PromoBanner
        image={editorial.menStreet}
        alt="Man in a black leather jacket crouching on a rooftop"
        eyebrow="The Leather Edit"
        title="Built to Last"
        text="Lambskin, nappa and suede — leather pieces designed to soften and age beautifully with you."
        cta="Shop men's outerwear"
        to="/shop/men?type=outerwear"
        imagePosition="object-[50%_30%]"
      />
      <div className="pb-20 lg:pb-28" />
    </>
  )
}
