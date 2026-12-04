import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { copyFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import type { Plugin } from 'vite';

/**
 * A Vercel responde endereços desconhecidos com o 404.html e status 404.
 * Ele é o próprio app: o React mostra a página "não encontrada".
 */
function spaNotFoundPage(): Plugin {
  let outDir = 'dist';
  return {
    name: 'kaizze:404-page',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    writeBundle() {
      copyFileSync(`${outDir}/index.html`, `${outDir}/404.html`);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), spaNotFoundPage()],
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
    // A mesa 3D (three.js) passa de 500 kB, mas só baixa quando o jogador liga a opção.
    chunkSizeWarningLimit: 650,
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
