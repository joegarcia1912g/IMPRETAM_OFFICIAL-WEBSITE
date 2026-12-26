import { catalogDefaults } from './catalog-defaults.js'

import { storePhoto } from './store-photos.js'

const images = import.meta.glob('../assets/creations/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

// Resolve originals from the same trusted SKU list as the server. Exported JSON
// never supplies arbitrary URLs or depends on a particular generation of Vite hashes.
export async function restoreOriginalPhotos(items) {
  const originals = new Map((await catalogDefaults()).map((p) => [p.sku, p.basePhoto]))
  for (const item of items) {
    if (!item.builtin || item.photos.length) continue
    const source = originals.get(item.sku)
    if (!source) continue
    const src = storePhoto(item.sku) || images['../assets/creations/' + source]
    if (src) {
      item.photos = [src]
      item.originalPhoto = true
    }
  }
}
