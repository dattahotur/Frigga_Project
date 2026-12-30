import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
const local = (path) => fileURLToPath(new URL(path, import.meta.url))
export default defineConfig({
  plugins: [tailwindcss()],
  server: {
    fs: { allow: ['./', '../../packages/shared', '../../node_modules'].map(local) },
    proxy: { '/api': process.env.GATEWAY_URL || 'http://127.0.0.1:4000' },
  },
})
