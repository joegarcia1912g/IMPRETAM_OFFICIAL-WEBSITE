import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const localShop = {
  name: 'impretam-sqlite',
  apply: 'serve',
  async configureServer(server) {
    const { createApi } = await import('../server/http.mjs')
    const { slicerHandler } = await import('../scripts/laminadores.mjs')
    const api = createApi()
    server.middlewares.use(slicerHandler())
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
          // Covers both static and dynamic worker imports in the editor and CAD tools.
          if (id.includes('/src/') && !id.includes('/node_modules/') && code.includes('.js?worker'))
            return code.replaceAll(/\.js\?worker(?=['"])/g, '.js?worker&inline')
        },
      },
      standalone && viteSingleFile(),
    ],
    worker: {
      format: 'es',
      rollupOptions: standalone ? { output: { inlineDynamicImports: true } } : {},
      plugins: () =>
        standalone
          ? [
              {
                name: 'inline-wasm',
                enforce: 'pre',
                transform(code, id) {
                  if (
                    id.includes('/flex/worker.js') ||
                    id.includes('/parametric/cube-worker.js') ||
                    id.includes('/kit/worker.js') ||
                    id.includes('/tools/model-archive-union.js')
                  )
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
    server: { host: '127.0.0.1', fs: { allow: ['.', '../third-party'] } },
  }
})
