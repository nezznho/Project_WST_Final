import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Keep big libraries in their own cacheable files
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          data: ['@tanstack/react-query', '@tanstack/react-table', 'axios', 'zod', 'react-hook-form'],
          ui: ['radix-ui', 'lucide-react', 'sonner'],
        },
      },
    },
  },
  server: {
    // Must match SANCTUM_STATEFUL_DOMAINS / FRONTEND_URL in backend/.env
    host: 'localhost',
    port: 5173,
    strictPort: true,
  },
})
