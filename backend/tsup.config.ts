import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  target: 'node20',
  platform: 'node',
  sourcemap: true,
  clean: true,
  // O pacote compartilhado é TypeScript puro: embutimos no bundle.
  noExternal: ['@kaizze/shared'],
});
