import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' => rutas relativas. Esto permite alojar el build (carpeta dist/)
// en cualquier subcarpeta de SharePoint (biblioteca de documentos / Site Assets)
// sin tener que reconfigurar el dominio.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    // Un solo archivo JS y CSS facilita subirlo a SharePoint.
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
});
