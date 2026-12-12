import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'PdfCompiler',
      fileName: (format) => {
        if (format === 'umd' || format === 'iife') return 'pdf-compiler.min.js';
        if (format === 'cjs') return 'pdf-compiler.cjs';
        return 'pdf-compiler.js';
      },
      formats: ['es', 'cjs', 'umd']
    },
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === 'style.css') return 'pdf-compiler.css';
          return assetInfo.name || 'pdf-compiler.[ext]';
        },
        exports: 'named',
        globals: {
          'pdfjs-dist': 'pdfjsLib',
          'pdf-lib': 'PDFLib'
        }
      }
    },
    sourcemap: true,
    minify: 'esbuild'
  },
  server: {
    port: 3005,
    open: true
  }
});
