import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'PdfVisualizer',
      fileName: (format) => {
        if (format === 'umd' || format === 'iife') return 'pdf-visualizer.min.js';
        if (format === 'cjs') return 'pdf-visualizer.cjs';
        return 'pdf-visualizer.js';
      },
      formats: ['es', 'cjs', 'umd']
    },
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === 'style.css') return 'pdf-visualizer.css';
          return assetInfo.name || 'pdf-visualizer.[ext]';
        },
        exports: 'named',
        globals: {
          'pdfjs-dist': 'pdfjsLib'
        }
      }
    },
    sourcemap: true,
    minify: 'esbuild'
  },
  server: {
    port: 3004,
    open: true
  }
});
