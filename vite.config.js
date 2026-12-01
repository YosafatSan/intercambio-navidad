import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages sirve el sitio en /intercambio-navidad/
export default defineConfig({
  plugins: [react()],
  base: '/intercambio-navidad/',
});
