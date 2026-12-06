import Button from '../components/ui/Button'
import { Monogram } from '../components/ui/Logo'

export default function NotFound() {
  return (
    <section className="container-luxe flex min-h-[70vh] items-center justify-center py-12 lg:py-20">
      <div className="lux-card-dark w-full max-w-3xl px-6 py-14 text-center sm:px-12 sm:py-16">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_10%,rgb(150_105_55/0.35),transparent_70%)]" />
        <svg aria-hidden="true" viewBox="0 0 600 200" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-35">
          <path d="M0 150 C 140 100, 260 210, 600 70" fill="none" stroke="#d4a35c" strokeWidth="0.8" />
          <path d="M0 176 C 160 120, 300 220, 600 104" fill="none" stroke="#d4a35c" strokeWidth="0.5" />
        </svg>
        <div aria-hidden="true" className="grain absolute inset-0" />

        <div className="relative flex flex-col items-center">
          <Monogram size={56} className="text-gold-light" />
          <p className="lux-gold-text mt-6 font-display text-[28vw] leading-none sm:text-[11rem]">404</p>
          <h1 className="mt-2 font-display text-4xl text-ivory sm:text-5xl">This page has moved on.</h1>
          <p className="mt-4 max-w-md text-ivory/70">
            The page you&apos;re looking for doesn&apos;t exist — but the new AVENZA collection does.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Button to="/" variant="gold">Back to home</Button>
            <Button to="/shop/new" variant="outline-light">
              Shop new arrivals
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
