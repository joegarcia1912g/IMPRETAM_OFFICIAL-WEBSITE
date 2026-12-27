// The file name is the catalog SKU. Vite deduplicates identical images and
// produces relative URLs for both Pages and the server build.
const files = import.meta.glob('../assets/tienda/*.{jpg,png,webp}', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})
// Card previews are separate from originals used by the zoom and shared links.
const thumbnails = import.meta.glob('../assets/thumbnails/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
const bySku = new Map()
for (const [path, url] of Object.entries(files)) {
  const sku = path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'))
  bySku.set(sku, url)
}
export const storePhoto = (sku) => bySku.get(sku)
export const storeThumbnail = (key, original = storePhoto(key)) =>
  thumbnails['../assets/thumbnails/' + key + '.webp'] || original
