export const keychainNames = ['Luma', 'Nave', 'Pixel']

export function catalogSku(product, option) {
  if (typeof option === 'string') return ('LLAVERO-' + product.name + '-' + option).toUpperCase()
  if (product.dynamic) return option?.sku || product.sku
  if (product.category === 'filamentos') return product.file.slice(0, -4).toUpperCase()
  return option?.sku || product.sku
}
