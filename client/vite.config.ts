import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import glsl from 'vite-plugin-glsl'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), glsl()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@assets": path.resolve(__dirname, "./attached_assets")
    },
  },
  build: {
    // Optimize for production deployment
    target: 'esnext',
    minify: 'esbuild',
    cssMinify: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          three: ['three', '@react-three/fiber', '@react-three/drei'],
          ui: ['framer-motion', 'zustand']
        }
      }
    },
    // Optimize chunk size for faster loading
    chunkSizeWarningLimit: 1000,
    // Enable asset inlining for better performance
    assetsInlineLimit: 4096
  },
  server: {
    // Development server configuration
    host: '0.0.0.0',
    port: 5173,
    strictPort: true
  },
  preview: {
    // Preview server for production builds
    host: '0.0.0.0',
    port: 4173,
    strictPort: true
  },
  // Base URL for deployment (adjust for your hosting)
  base: './',
  // Optimize dependencies
  optimizeDeps: {
    include: ['react', 'react-dom', 'three', 'zustand', 'framer-motion'],
    exclude: []
  }
})