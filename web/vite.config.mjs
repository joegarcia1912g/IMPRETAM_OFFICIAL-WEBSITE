import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  worker: { format: 'es' },
  build: { target: 'es2020', chunkSizeWarningLimit: 5000, assetsInlineLimit: 20_000_000 },
  server: { host: '127.0.0.1' },
})
