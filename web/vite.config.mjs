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
    plugins: [
      localShop,
      standalone && {
        name: 'inline-standalone-worker',
        enforce: 'pre',
        transform(code, id) {
          if (
            id.endsWith('/flex/flex.js') ||
            id.endsWith('/editor/model-import.js') ||
            id.endsWith('/tools/stl-check.js')
          )
            return code.replace('worker.js?worker', 'worker.js?worker&inline')
        },
      },
      standalone && viteSingleFile(),
    ],
    worker: {
      format: 'es',
      plugins: () =>
        standalone
          ? [
              {
                name: 'inline-wasm',
                enforce: 'pre',
                transform(code, id) {
                  if (id.includes('/flex/worker.js'))
                    return code.replace('manifold.wasm?url', 'manifold.wasm?url&inline')
                },
              },
            ]
          : [],
    },
    build: {
      target: 'es2020',
      assetsDir: 'generated',
      chunkSizeWarningLimit: standalone ? 5000 : 1100,
      assetsInlineLimit: standalone ? 20_000_000 : 4096,
      rollupOptions: standalone
        ? {}
        : {
            output: {
              manualChunks(id) {
                if (id.includes('/node_modules/three/')) return 'three'
                if (id.includes('/typography/') && id.includes('.ttf')) return 'typefaces'
                if (/node_modules\/(opentype.js|clipper-lib|fflate|qrcode-generator)\//.test(id))
                  return 'model-vendor'
                if (id.includes('/node_modules/')) return 'vendor'
              },
            },
          },
    },
    server: { host: '127.0.0.1', fs: { allow: ['.'] } },
  }
})
