/**
 * Every image is served from the Unsplash CDN with on-the-fly resizing.
 * All IDs below were checked to resolve before being added.
 */
export const unsplash = (id, width = 900, height) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}${
    height ? `&h=${height}` : ''
  }&q=80`

/**
 * A cropped "view" of a photo using the CDN's focal-point zoom.
 * `view` = { x, y, z } (0–1 focal point, zoom factor) or null for the full frame.
 */
export const unsplashGalleryView = (id, view, width, height) => {
  const base = unsplash(id, width, height)
  return view ? `${base}&crop=focalpoint&fp-x=${view.x}&fp-y=${view.y}&fp-z=${view.z}` : base
}

/** Responsive srcSet helper for product / editorial imagery. */
export const unsplashSrcSet = (id, widths = [400, 700, 1000, 1400]) =>
  widths.map((w) => `${unsplash(id, w)} ${w}w`).join(', ')

/** Editorial (non-product) photography used across the site. */
export const editorial = {
  heroWomen: '1608234808654-2a8875faa7fd', // grey check blazer
  heroMen: '1617114919297-3c8ddb01f599', // camel suede jacket
  winterRacks: '1445205170230-053b83016050', // coats on rails
  neutralKnits: '1558769132-cb1aea458c5e', // beige knitwear rail
  whiteRail: '1490481651871-ab68de25d43d', // white blouses on rail
  essentials: '1523381210434-271e8be1f52b', // folded tees on hangers
  eveningEdit: '1595777457583-95e059d581b8', // red flowing dress
  tailoring: '1507679799987-c73779587ccf', // navy suit, tie detail
  milanCoat: '1539109136881-3be0616acf4b', // powder blue coat in Milan
  accessories: '1584917865442-de89df76afd3', // red top-handle bag
  menStreet: '1520975954732-35dd22299614', // leather jacket on rooftop
  flatlay: '1516762689617-e1cffcef479d', // denim + knit flatlay
  store: '1441986300917-64674bd600d8', // boutique interior
  // Sign-in rotation: still lifes only (no models, no third-party logos)
  coatRail: '1551232864-3f0890e580d9', // coats and knit on a rail, sheepskin rug
  boutiqueRack: '1532453288672-3a27e9be9efd', // ivory, print and orange pieces on a rack
}
