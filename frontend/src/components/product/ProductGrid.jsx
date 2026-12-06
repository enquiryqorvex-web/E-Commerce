import { motion } from 'framer-motion'
import ProductCard from './ProductCard'

const gridCols = {
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
}

/** Responsive product grid with a staggered entrance animation. */
export default function ProductGrid({ products, columns = 4 }) {
  return (
    <ul className={`grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-5 sm:gap-y-6 md:grid-cols-3 md:gap-y-7 ${gridCols[columns]}`}>
      {products.map((product, i) => (
        <motion.li
          key={product.id}
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.8, delay: (i % columns) * 0.08, ease: [0.22, 1, 0.36, 1] }}
        >
          <ProductCard product={product} priority={i < columns} />
        </motion.li>
      ))}
    </ul>
  )
}
