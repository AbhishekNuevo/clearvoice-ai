import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Do not gzip-compress .tar.gz model assets — fetch() would receive decompressed
  // tar bytes and df_create would fail with "unreachable".
  server: {
    compress: false,
  },
  preview: {
    compress: false,
  },
  worker: {
    format: 'es',
  },
  optimizeDeps: {
    include: ['onnxruntime-web'],
  },
})
