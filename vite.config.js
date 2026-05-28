import { defineConfig } from 'vite';

// base: './' makes the built dist/index.html portable — opens from file://.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    assetsInlineLimit: 100_000_000, // inline everything so dist is one HTML + one JS
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
  test: {
    environment: 'node',
    include: ['test/**/*.spec.js'],
  },
});
