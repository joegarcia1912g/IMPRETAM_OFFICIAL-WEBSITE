import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const localShop = {
  name: 'impretam-sqlite',
  apply: 'serve',
  async configureServer(server) {
    const { createApi } = await import('../server/http.mjs')
    const api = createApi()
    server.middlewares.use(api.handle)
    server.httpServer?.once('close', api.close)
  },
}

export default defineConfig(({ mode }) => {
  const standalone = mode === 'server'
  return {
    base: './',
    plugins: [localShop, standalone && viteSingleFile()],
    worker: { format: 'es' },
    build: {
      target: 'es2020',
      assetsDir: 'generated',
      chunkSizeWarningLimit: standalone ? 5000 : 1100,
      assetsInlineLimit: standalone ? 20_000_000 : 4096,
      rollupOptions: standalone ? {} : {
        output: {
          manualChunks(id) {
            if (id.includes('/node_modules/three/')) return 'three'
            if (id.includes('/typography/')) return 'typefaces'
            if (id.includes('/node_modules/')) return 'vendor'
          },
        },
      },
    },
    server: { host: '127.0.0.1', fs: { allow: ['.'] } },
  }
})
