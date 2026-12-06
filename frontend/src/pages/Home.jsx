import HeroSection from '../components/home/HeroSection'
import CategorySection from '../components/home/CategorySection'
import ServiceStrip from '../components/home/ServiceStrip'
import BrandStory from '../components/home/BrandStory'
import Testimonials from '../components/home/Testimonials'
import Lookbook from '../components/home/Lookbook'
import PromoBanner from '../components/home/PromoBanner'
import PromoSplit from '../components/home/PromoSplit'
import Marquee from '../components/home/Marquee'
import Newsletter from '../components/home/Newsletter'
import ProductSection from '../components/product/ProductSection'
import { useCatalog } from '../context/catalog-context'
import { collections } from '../data/site'
import { editorial } from '../data/images'

const promoTiles = [
  {
    eyebrow: 'Evening',
    title: 'After Dark',
    text: 'Fluid gowns and sculpted silhouettes for the season’s most memorable nights.',
    cta: 'Shop eveningwear',
    to: '/shop/women?type=dresses',
    image: editorial.eveningEdit,
    alt: 'Woman in a flowing red maxi dress',
  },
  {
    eyebrow: 'Menswear',
    title: 'Modern Tailoring',
    text: 'Half-canvas suits and crisp shirting, cut slim with Italian stretch wool.',
    cta: 'Shop tailoring',
    to: '/shop/men?type=tailoring',
    image: editorial.tailoring,
    alt: 'Man fastening a navy tailored suit jacket',
  },
]

export default function Home() {
  const { newArrivals, trendingProducts, bestSellers, isReady } = useCatalog()

  return (
    <>
      <HeroSection />
      <ServiceStrip />

      <ProductSection
        eyebrow="Just landed"
        title="New Arrivals"
        description="The latest pieces from our Autumn / Winter collection, added weekly."
        products={newArrivals}
        loading={!isReady}
        linkTo="/shop/new"
        linkLabel="Shop new in"
      />

      <Marquee items={['Autumn / Winter 2026', 'Crafted to last', 'Designed in New York', 'Free returns']} />

      <CategorySection collections={collections} />

      <BrandStory />

      <PromoBanner
        image={editorial.winterRacks}
        alt="Wool coats and knitwear hanging in a boutique"
        eyebrow="Limited time · Up to 40% off"
        title="The Winter Sale"
        text="Exceptional prices on outerwear, knitwear and leather. Selected styles, while stocks last."
        cta="Shop the sale"
        to="/shop/sale"
      />

      <ProductSection
        eyebrow="Most wanted"
        title="Trending Now"
        products={trendingProducts}
        loading={!isReady}
        linkTo="/shop/trending"
        variant="carousel"
        limit={10}
        tone="sand"
      />

      <PromoSplit items={promoTiles} />

      <Lookbook />

      <ProductSection
        eyebrow="Loved by you"
        title="Best Sellers"
        description="Our most-loved pieces — the ones our clients come back for, season after season."
        products={bestSellers}
        loading={!isReady}
        linkTo="/shop/bestsellers"
      />

      <Testimonials />

      <Newsletter />
    </>
  )
}
