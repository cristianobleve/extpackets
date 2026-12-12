import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs';
import path from 'path';

const CLEAN_SLUG_REWRITES: Record<string, string> = {
  '/player': '/player.html',
  '/audio': '/audio.html',
  '/lightbox': '/lightbox.html',
  '/uploader': '/uploader.html',
  '/pdfvisualizer': '/pdfvisualizer.html',
  '/pdfcompiler': '/pdfcompiler.html',
  '/signer-studio': '/signer-studio.html',
  '/esign-guide': '/esign-guide.html',
  '/packages': '/packages.html',
  '/transcoder': '/transcoder.html',
  '/docs': '/docs.html',
  '/drm-guide': '/drm-guide.html',
  '/use-cases': '/use-cases.html',
  '/audio-ambient': '/audio-ambient.html',
  '/integration': '/integration.html',
  '/builder': '/builder.html',
};

function serveLocalCdnMediaAndSlugs() {
  const cdnVideoDir = resolve(__dirname, '../../cdn/video');
  return {
    name: 'serve-local-cdn-media-and-slugs',
    configureServer(server: any) {
      server.middlewares.use((req: any, _res: any, next: any) => {
        const rawUrl = req.url || '/';
        const [pathname, query] = rawUrl.split('?');
        const normalized = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
        if (CLEAN_SLUG_REWRITES[normalized]) {
          req.url = CLEAN_SLUG_REWRITES[normalized] + (query ? `?${query}` : '');
        }
        next();
      });

      server.middlewares.use('/local-media', (req: any, res: any, next: any) => {
        const reqPath = decodeURIComponent((req.url || '').split('?')[0]);
        const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
        const filePath = path.join(cdnVideoDir, safePath);
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          const stat = fs.statSync(filePath);
          const ext = path.extname(filePath).toLowerCase();
          const mime =
            ext === '.mp4' ? 'video/mp4' :
            ext === '.mp3' ? 'audio/mpeg' :
            ext === '.webm' ? 'video/webm' : 'application/octet-stream';
          const range = req.headers.range;
          if (range) {
            const parts = range.replace(/bytes=/, '').split('-');
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
            const chunksize = end - start + 1;
            res.writeHead(206, {
              'Content-Range': `bytes ${start}-${end}/${stat.size}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': chunksize,
              'Content-Type': mime,
              'Cache-Control': 'public, max-age=86400',
            });
            fs.createReadStream(filePath, { start, end }).pipe(res);
          } else {
            res.writeHead(200, {
              'Content-Length': stat.size,
              'Content-Type': mime,
              'Accept-Ranges': 'bytes',
              'Cache-Control': 'public, max-age=86400',
            });
            fs.createReadStream(filePath).pipe(res);
          }
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [serveLocalCdnMediaAndSlugs()],
  resolve: {
    alias: {
      '@cristianobleve/player': resolve(__dirname, '../packets/player/src/index.ts'),
      '@cristianobleve/audio': resolve(__dirname, '../packets/audio/src/index.ts'),
      '@cristianobleve/lightbox': resolve(__dirname, '../packets/lightbox/src/index.ts'),
      '@cristianobleve/uploader': resolve(__dirname, '../packets/uploader/src/index.ts'),
      '@cristianobleve/pdfvisualizer': resolve(__dirname, '../packets/pdfvisualizer/src/index.ts'),
      '@cristianobleve/pdfcompiler': resolve(__dirname, '../packets/pdfcompiler/src/index.ts'),
    },
  },
  server: {
    port: 4173,
    fs: {
      allow: ['..', '../..'],
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        player: resolve(__dirname, 'player.html'),
        audio: resolve(__dirname, 'audio.html'),
        lightbox: resolve(__dirname, 'lightbox.html'),
        uploader: resolve(__dirname, 'uploader.html'),
        pdfvisualizer: resolve(__dirname, 'pdfvisualizer.html'),
        pdfcompiler: resolve(__dirname, 'pdfcompiler.html'),
        signerStudio: resolve(__dirname, 'signer-studio.html'),
        esignGuide: resolve(__dirname, 'esign-guide.html'),
        packages: resolve(__dirname, 'packages.html'),
        transcoder: resolve(__dirname, 'transcoder.html'),
        docs: resolve(__dirname, 'docs.html'),
        drmGuide: resolve(__dirname, 'drm-guide.html'),
        useCases: resolve(__dirname, 'use-cases.html'),
        audioAmbient: resolve(__dirname, 'audio-ambient.html'),
        integration: resolve(__dirname, 'integration.html'),
        builder: resolve(__dirname, 'builder.html'),
      },
    },
  },
});
