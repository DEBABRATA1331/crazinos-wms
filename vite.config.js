import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

const GAS_TARGET = 'https://script.google.com';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    open: true,
    proxy: {
      // All /gas-api/* requests are proxied to GAS, stripping the prefix
      '/gas-api': {
        target: GAS_TARGET,
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/gas-api/, ''),
      },
    },
  },
})

