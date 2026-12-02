import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Carregado sob demanda pelo card do resultado; pré-otimizado para o dev não recarregar a página.
  optimizeDeps: { include: ['react-dom/server'] },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  envDir: '..',
  server: { port: 5173, host: true },
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        // Bibliotecas estáveis em pedaços próprios (cache do navegador entre deploys).
        // react-dom/server fica de fora: só o card do resultado carrega, sob demanda.
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined;
          if (/react-dom[\\/].*server/.test(id)) return undefined;
          if (/node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'react';
          if (/node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/.test(id)) return 'motion';
          return undefined;
        },
      },
    },
  },
});
