import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 4500);
const JWT_SECRET = process.env.MOCK_DRM_SECRET || 'extplayer-enterprise-dev-secret-2026';

const PUBLIC_DIR = path.join(__dirname, 'public');
const PLAYER_DIST_DIR = path.resolve(__dirname, '../packets/player/dist');

const CATALOG = [
  {
    id: 'angel-one-clearkey',
    title: 'Angel One (ClearKey EME)',
    subtitle: 'W3C ClearKey EME Encrypted Stream (Works in All Browsers)',
    year: 2024,
    duration: '01:00',
    rating: 'PG',
    badges: ['HD', 'DASH', 'CLEARKEY EME'],
    description:
      'CENC-encrypted MPEG-DASH stream using W3C ClearKey EME with AAC/H.264 tracks. Works on every browser including localhost and headless Chromium, verifying full JWT entitlement and EME decryption.',
    poster: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg',
    manifestUrl: 'https://storage.googleapis.com/shaka-demo-assets/angel-one-clearkey/dash.mpd',
    drmType: 'clearkey',
    clearKey: {
      feedf00deedeadbeeff0baadf00dd00d: '00112233445566778899aabbccddeeff',
    },
  },
  {
    id: 'angel-one-widevine',
    title: 'Angel One',
    subtitle: 'Widevine Hardware/EME Protected Stream (Chrome / Edge / Firefox)',
    year: 2024,
    duration: '01:00',
    rating: '13+',
    badges: ['HD', 'DASH', 'WIDEVINE DRM'],
    description:
      'Encrypted DASH stream protected by Google Widevine EME. Clicking Watch requests a short-lived signed JWT from the entitlement API, then exchanges the DRM license through the server proxy.',
    poster: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg',
    manifestUrl: 'https://storage.googleapis.com/shaka-demo-assets/angel-one-widevine/dash.mpd',
    upstreamLicenseUrl: 'https://cwip-shaka-proxy.appspot.com/no_auth',
    drmType: 'widevine',
  },
  {
    id: 'bbb-4k-dash',
    title: 'Big Buck Bunny 4K',
    subtitle: 'Adaptive 2160p MPEG-DASH Clear Stream',
    year: 2023,
    duration: '10:34',
    rating: 'G',
    badges: ['4K UHD', '30 FPS', 'MPEG-DASH'],
    description:
      'Ultra-HD adaptive DASH stream played through ShakaPlugin. Demonstrates automatic resolution switching up to 3840x2160 and real-time brightness contrast adaptation on bright sky scenes.',
    poster: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg',
    manifestUrl: 'https://dash.akamaized.net/akamai/bbb_30fps/bbb_30fps.mpd',
    drmType: 'none',
  },
  {
    id: 'mux-hls-stream',
    title: 'Tears & Motion',
    subtitle: 'Adaptive HLS (.m3u8) Streaming Pipeline',
    year: 2024,
    duration: '10:34',
    rating: 'PG',
    badges: ['1080P', 'HLS', 'ABR'],
    description:
      'Standard adaptive HLS stream routed via HLSPlugin with hls.js worker decoding, hover thumbnail scrubbing, and unified Picture-in-Picture / Cast controls.',
    poster: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg',
    manifestUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    drmType: 'none',
  },
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
};

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

function signJwt(payload, expiresInSeconds = 60) {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
    jti: crypto.randomUUID(),
  };
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest()
  );
  return { token: `${header}.${body}.${signature}`, claims: fullPayload };
}

function verifyJwt(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Malformed JWT');
  const [header, body, sig] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest()
  );
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    throw new Error('Invalid JWT signature');
  }
  const claims = JSON.parse(base64UrlDecode(body));
  const now = Math.floor(Date.now() / 1000);
  if (typeof claims.exp !== 'number' || claims.exp < now) {
    throw new Error('Entitlement token expired');
  }
  return claims;
}

async function readBodyBuffer(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function serveStaticFile(res, filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = reqUrl.pathname;

  // 1. Catalog API
  if (req.method === 'GET' && pathname === '/api/catalog') {
    sendJson(res, 200, {
      user: { id: 'usr_cristiano_01', name: 'Cristiano', plan: 'Premium 4K' },
      items: CATALOG.map(({ upstreamLicenseUrl, clearKey, ...item }) => item),
    });
    return;
  }

  // 2. Entitlement & Short-Lived JWT Issuance
  if (req.method === 'POST' && pathname === '/api/auth/entitlement') {
    try {
      const raw = await readBodyBuffer(req);
      const { movieId } = JSON.parse(raw.toString('utf8') || '{}');
      const movie = CATALOG.find((m) => m.id === movieId);
      if (!movie) {
        sendJson(res, 404, { error: 'Title not found in catalog' });
        return;
      }

      const { token, claims } = signJwt(
        {
          sub: 'usr_cristiano_01',
          assetId: movie.id,
          drmType: movie.drmType,
          policy: {
            maxResolution: '2160p',
            hdcpRequired: movie.drmType !== 'none',
            securityLevel: movie.drmType === 'widevine' ? 'SW_SECURE_CRYPTO' : 'NONE',
          },
        },
        90
      );

      console.log(`[Entitlement] Issued JWT (${claims.jti}) for "${movie.title}" (${movie.drmType})`);

      const drmConfig =
        movie.drmType === 'widevine'
          ? {
              widevine: {
                licenseUrl: `http://localhost:${PORT}/api/drm/widevine-proxy?assetId=${encodeURIComponent(movie.id)}`,
                robustness: 'SW_SECURE_CRYPTO',
              },
              token,
            }
          : movie.drmType === 'clearkey'
          ? {
              clearKey: movie.clearKey,
              token,
            }
          : undefined;

      sendJson(res, 200, {
        movie: {
          id: movie.id,
          title: movie.title,
          subtitle: movie.subtitle,
          poster: movie.poster,
          manifestUrl: movie.manifestUrl,
          drmType: movie.drmType,
        },
        drm: drmConfig,
        token,
        claims,
      });
    } catch (err) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : 'Bad request' });
    }
    return;
  }

  // 3. Enterprise Widevine License Proxy (verifies JWT, then forwards binary challenge to KMS)
  if (req.method === 'POST' && pathname === '/api/drm/widevine-proxy') {
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const claims = verifyJwt(token);

      const assetId = reqUrl.searchParams.get('assetId') || claims.assetId;
      const movie = CATALOG.find((m) => m.id === assetId && m.upstreamLicenseUrl);
      if (!movie || claims.assetId !== movie.id) {
        sendJson(res, 403, { error: 'Asset entitlement mismatch' });
        return;
      }

      const challenge = await readBodyBuffer(req);
      console.log(
        `[LicenseProxy] Verified JWT (${claims.jti}) for ${claims.sub} -> forwarding ${challenge.length}B Widevine challenge`
      );

      const upstreamRes = await fetch(movie.upstreamLicenseUrl, {
        method: 'POST',
        body: challenge,
        headers: { 'Content-Type': 'application/octet-stream' },
      });

      const licenseBytes = Buffer.from(await upstreamRes.arrayBuffer());
      console.log(`[LicenseProxy] Upstream returned HTTP ${upstreamRes.status} (${licenseBytes.length}B license)`);

      res.writeHead(upstreamRes.status, {
        'Content-Type': 'application/octet-stream',
        'Content-Length': licenseBytes.length,
        'Cache-Control': 'no-store',
      });
      res.end(licenseBytes);
    } catch (err) {
      console.warn('[LicenseProxy] Rejected license request:', err instanceof Error ? err.message : err);
      sendJson(res, 401, { error: err instanceof Error ? err.message : 'Unauthorized' });
    }
    return;
  }

  // 4. Static serving: built @cristianobleve/player assets
  if (pathname.startsWith('/player-dist/')) {
    const rel = pathname.slice('/player-dist/'.length);
    const safePath = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
    serveStaticFile(res, path.join(PLAYER_DIST_DIR, safePath));
    return;
  }

  // 5. Static serving: Disney+-style frontend
  const cleanPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const safePublic = path.normalize(cleanPath).replace(/^(\.\.[/\\])+/, '');
  serveStaticFile(res, path.join(PUBLIC_DIR, safePublic));
});

server.listen(PORT, () => {
  console.log(`\nMock Streaming Platform running at http://localhost:${PORT}/`);
  console.log(`Player bundle served from ${PLAYER_DIST_DIR}\n`);
});
