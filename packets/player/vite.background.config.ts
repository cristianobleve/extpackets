import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  esbuild: {
    drop: ['console', 'debugger']
  },
  build: {
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/background.ts'),
      name: 'ExtBackgroundPlayer',
      fileName: (format) => {
        if (format === 'umd' || format === 'iife') return 'ext-player-background.min.js';
        if (format === 'cjs') return 'ext-player-background.cjs';
        return 'ext-player-background.js';
      },
      formats: ['es', 'cjs', 'umd']
    },
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === 'style.css') return 'ext-player-background.css';
          return assetInfo.name || 'ext-player-background.[ext]';
        },
        exports: 'named'
      }
    },
    sourcemap: true,
    minify: 'esbuild'
  }
});
