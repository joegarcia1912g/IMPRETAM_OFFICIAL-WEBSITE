import { quoteOnly } from './shop/pages.js'

export function track(type, target) {
  if (
    quoteOnly ||
    !target ||
    typeof target !== 'string' ||
    target.length > 60 ||
    /[.@/\\]/.test(target) ||
    navigator.doNotTrack === '1'
  )
    return
  fetch('/api/activity', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Impretam': '1' },
    body: JSON.stringify({ type, target }),
    keepalive: true,
  }).catch(() => {})
}

export function activityHooks() {
  if (quoteOnly) return
  document.addEventListener('change', (e) => {
    if (
      e.target.matches(
        '#query, .itSearch input, .scSearch input, input[type="search"][data-search]',
      )
    )
      track('search', e.target.value.trim())
  })
  document.addEventListener('click', (e) => {
    const button = e.target.closest('button,a')
    if (!button) return
    if (button.matches('[data-product],[data-add-supply]')) {
      const card = button.closest('.scCard')
      const name = card?.querySelector('strong')?.textContent
      if (name) track('product', name)
    }
    if (
      button.matches('[data-format],[data-save-file],[data-download-item]') &&
      location.hash.startsWith('#crear/')
    ) {
      track('download', location.hash.split('/')[1] + ' ' + (button.dataset.format || 'modelo'))
    }
  })
}
