import { defineConfig } from 'vite'

export default defineConfig({
  // Build configuration
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'esbuild', // Use esbuild instead of terser
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['phaser'],
          socket: ['socket.io-client'],
          utils: ['uuid']
        }
      }
    }
  },
  
  // Development server configuration
  server: {
    port: 5173,
    host: true
  },
  
  // Preview server configuration
  preview: {
    port: 4173,
    host: true
  }
})