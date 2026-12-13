import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const API = process.env.VITE_API_PROXY ?? 'http://localhost:8085'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: API, changeOrigin: true },
      '/uploads': { target: API, changeOrigin: true },
      '/share': { target: API, changeOrigin: true },
      '/sitemap.xml': { target: API, changeOrigin: true },
      '/robots.txt': { target: API, changeOrigin: true },
    },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) return 'react'
            if (id.includes('@tanstack')) return 'query'
            if (id.includes('lucide')) return 'icons'
            if (id.includes('zod') || id.includes('react-hook-form') || id.includes('@hookform')) return 'forms'
          }
        },
      },
    },
  },
})
