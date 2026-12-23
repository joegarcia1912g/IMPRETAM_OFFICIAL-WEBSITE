import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

// Reuse the development server only if it actually serves this shop.
export async function previewStore(port = 5173) {
  const url = 'http://127.0.0.1:' + port + '/'
  try {
    const res = await fetch(url + 'api/site', {
      headers: { 'X-Impretam': '1' },
      redirect: 'error',
      signal: AbortSignal.timeout(1500),
    })
    if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
      const body = await res.json()
      if (Array.isArray(body.promotions) && 'content' in body && 'packs' in body) return { url }
    }
  } catch {
    // Vite chooses another loopback port when 5173 is occupied.
  }
  const root = fileURLToPath(new URL('.', import.meta.url))
  const server = await createServer({
    root,
    clearScreen: false,
    server: { host: '127.0.0.1', port, open: false, strictPort: false },
  })
  await server.listen()
  return { url: server.resolvedUrls.local[0], close: () => server.close() }
}
