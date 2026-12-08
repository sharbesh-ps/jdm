import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The decision engine runs in ../jdm-backend. Start it with `npm run dev` there;
// /api requests from the app are forwarded to it.
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3100'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    headers: {
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'Cross-Origin-Opener-Policy': 'same-origin',
    },
    proxy: { '/api': BACKEND_URL },
  },
  preview: {
    proxy: { '/api': BACKEND_URL },
  },
})
