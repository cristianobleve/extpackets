import './site.css';
import { getPackageMeta } from './packages-meta';
import { renderSiteChrome } from './shared';

function highlightCode(raw: string): string {
  const escaped = raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return escaped.replace(
    /(\/\/[^\n]*|#[^\n]*)|('[^'\n]*'|"[^"\n]*")|(&lt;\/?[a-zA-Z0-9-]+)|(\b(?:import|from|const|let|await|async|new|return|true|false|null|undefined|npx|packager|export)\b)|(\b[a-zA-Z0-9_]+(?=:))/g,
    (match, comment, str, tag, kw, prop) => {
      if (comment) return `<span class="tok-comment">${comment}</span>`;
      if (str) return `<span class="tok-str">${str}</span>`;
      if (tag) return `<span class="tok-tag">${tag}</span>`;
      if (kw) return `<span class="tok-kw">${kw}</span>`;
      if (prop) return `<span class="tok-prop">${prop}</span>`;
      return match;
    }
  );
}

const PACKAGING_CMD = `# Example with Shaka Packager (CENC / DASH + Widevine / ClearKey)
packager \\
  in=master.mp4,stream=audio,output=audio.mp4 \\
  in=master.mp4,stream=video,output=video.mp4 \\
  --enable_raw_key_encryption \\
  --keys label=:key_id=f3c5e0361e6654b28f8049c778b23946:key=a4631a153a443df9eed0593043db7519 \\
  --mpd_output stream.mpd`;

const CLIENT_DRM_SNIPPET = `import { PlayerCore } from '@cristianobleve/player';

const player = new PlayerCore('#video-container', {
  src: 'https://cdn.example.com/protected/stream.mpd',
  protectSource: true,
  drm: {
    token: sessionJwt,
    tokenHeader: 'Authorization',
    widevine: {
      licenseUrl: 'https://drm.example.com/api/license/widevine',
      robustness: 'SW_SECURE_CRYPTO',
      withCredentials: false
    },
    fairplay: {
      licenseUrl: 'https://drm.example.com/api/license/fairplay',
      certificateUrl: 'https://drm.example.com/certs/fairplay.der'
    },
    playready: {
      licenseUrl: 'https://drm.example.com/api/license/playready'
    },
    onLicenseRequest: async (system, info) => {
      // Optional per-request dynamic signature or session header
      return { 'X-Playback-Session': await getSessionId(system, info.uri) };
    }
  }
});`;

const CLEARKEY_TEST_SNIPPET = `// Local encrypted playback without an external License Server
new PlayerCore('#video-container', {
  src: '/media/cenc-encrypted/stream.mpd',
  drm: {
    clearKey: {
      'f3c5e0361e6654b28f8049c778b23946': 'a4631a153a443df9eed0593043db7519'
    }
  }
});`;

const BACKEND_CONTRACT_SNIPPET = `// Expected Backend License Proxy Contract (Node / Cloudflare Worker / Edge)
export async function POST(request) {
  // 1. Validate caller session / JWT from Authorization header
  const auth = request.headers.get('Authorization');
  if (!verifyJwt(auth)) {
    return new Response('Unauthorized', { status: 401 });
  }

  // 2. Forward raw EME binary challenge to your KSM / DRM provider
  const challenge = await request.arrayBuffer();
  const licenseRes = await fetch(PROVIDER_LICENSE_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: challenge
  });

  // 3. Return raw license bytes with CORS headers for the browser
  return new Response(licenseRes.body, {
    status: licenseRes.status,
    headers: {
      'Content-Type': 'application/octet-stream',
      'Access-Control-Allow-Origin': 'https://your-app.com',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Playback-Session'
    }
  });
}`;

const COPY_ICON = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

function renderCodeBlock(id: string, title: string, code: string): string {
  return `
    <div>
      <div class="code-well-head"><span>${title}</span></div>
      <div class="code-box-wrap">
        <pre class="code-well" id="${id}">${highlightCode(code)}</pre>
        <button type="button" class="code-copy-fab" data-copy-id="${id}" aria-label="Copy ${title}">
          ${COPY_ICON}
          <span>Copy</span>
        </button>
      </div>
    </div>
  `;
}

export function mountPage(): void {
  renderSiteChrome('drm-guide');
  const meta = getPackageMeta('player');
  const accent = meta?.accent || '#2563eb';

  const bodyEl = document.getElementById('drm-guide-body');
  if (!bodyEl) return;

  bodyEl.innerHTML = `
    <section class="docs-section-card" style="border-color: ${accent};">
      <h2 class="docs-section-title" style="font-size: 1.45rem;">Architecture &amp; Responsibility Split</h2>
      <p class="docs-section-sub">
        ExtPlayer implements W3C Encrypted Media Extensions (EME) via Shaka Player on the client. Your backend or DRM provider handles media encryption, token validation, and license issuance. Clavis is currently invite-only and is not required to use DRM in ExtPlayer.
      </p>
      <div class="spec-grid" style="margin-top: 1.25rem;">
        <article class="spec-cell">
          <h3>1. Encrypt &amp; Package Media</h3>
          <p>Package streams into CENC DASH (.mpd) for Widevine/PlayReady/ClearKey or CBCS HLS (.m3u8) for FairPlay using Shaka Packager or FFmpeg.</p>
        </article>
        <article class="spec-cell">
          <h3>2. Expose License Proxy</h3>
          <p>Expose a POST endpoint that verifies the user JWT, forwards the binary EME challenge to your KSM/provider, and returns the license bytes with CORS headers.</p>
        </article>
        <article class="spec-cell">
          <h3>3. Attach Player Config</h3>
          <p>Pass licenseUrl, FairPlay certificateUrl, token, or onLicenseRequest into ExtPlayer's drm option.</p>
        </article>
        <article class="spec-cell">
          <h3>4. Listen to drmstatus</h3>
          <p>Subscribe to player.on('drmstatus', ...) to handle unsupported browsers or failed license exchanges gracefully.</p>
        </article>
      </div>
    </section>

    <section class="docs-section-card">
      <h3 class="docs-section-title">DRMOptions &amp; DRMKeySystemConfig Reference</h3>
      <p class="docs-section-sub">Complete attribute map accepted by the drm configuration object.</p>
      <div class="docs-table-wrap">
        <table class="docs-table">
          <thead>
            <tr>
              <th>Attribute</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code class="docs-code-inline">drm.widevine</code></td><td class="docs-type-cell">DRMKeySystemConfig</td><td><code class="docs-code-inline">undefined</code></td><td>{ licenseUrl, headers, withCredentials, robustness, audioRobustness }.</td></tr>
            <tr><td><code class="docs-code-inline">drm.fairplay</code></td><td class="docs-type-cell">DRMKeySystemConfig</td><td><code class="docs-code-inline">undefined</code></td><td>{ licenseUrl, certificateUrl, headers, withCredentials }.</td></tr>
            <tr><td><code class="docs-code-inline">drm.playready</code></td><td class="docs-type-cell">DRMKeySystemConfig</td><td><code class="docs-code-inline">undefined</code></td><td>{ licenseUrl, headers, withCredentials }.</td></tr>
            <tr><td><code class="docs-code-inline">drm.clearKeyServer</code></td><td class="docs-type-cell">DRMKeySystemConfig</td><td><code class="docs-code-inline">undefined</code></td><td>Remote W3C ClearKey license server endpoint.</td></tr>
            <tr><td><code class="docs-code-inline">drm.clearKey</code></td><td class="docs-type-cell">Record&lt;string, string&gt;</td><td><code class="docs-code-inline">undefined</code></td><td>Local 32-char hex keyId to key map for offline/staging tests.</td></tr>
            <tr><td><code class="docs-code-inline">drm.token</code></td><td class="docs-type-cell">string</td><td><code class="docs-code-inline">undefined</code></td><td>JWT/bearer token injected automatically into license requests.</td></tr>
            <tr><td><code class="docs-code-inline">drm.tokenHeader</code></td><td class="docs-type-cell">string</td><td><code class="docs-code-inline">'Authorization'</code></td><td>Header name for token injection (prefixed with Bearer when Authorization).</td></tr>
            <tr><td><code class="docs-code-inline">drm.onLicenseRequest</code></td><td class="docs-type-cell">Function</td><td><code class="docs-code-inline">undefined</code></td><td>Async hook (system, { uri, method }) returning dynamic headers per request.</td></tr>
            <tr><td><code class="docs-code-inline">robustness</code></td><td class="docs-type-cell">DRMRobustness</td><td><code class="docs-code-inline">undefined</code></td><td>SW_SECURE_CRYPTO, SW_SECURE_DECODE, HW_SECURE_CRYPTO, HW_SECURE_DECODE, or HW_SECURE_ALL.</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="docs-section-card">
      <h3 class="docs-section-title">Implementation &amp; HTTP Requests</h3>
      <p class="docs-section-sub">Copyable examples for media packaging, client initialization, local ClearKey testing, and backend license proxy.</p>
      <div class="docs-code-grid">
        ${renderCodeBlock('drm-pkg-code', '1. Media Packaging (Shaka Packager)', PACKAGING_CMD)}
        ${renderCodeBlock('drm-client-code', '2. ExtPlayer Client Configuration', CLIENT_DRM_SNIPPET)}
        ${renderCodeBlock('drm-clearkey-code', '3. Local ClearKey Testing (No Backend Required)', CLEARKEY_TEST_SNIPPET)}
        ${renderCodeBlock('drm-backend-code', '4. Backend License Proxy Contract (POST + CORS)', BACKEND_CONTRACT_SNIPPET)}
      </div>
    </section>
  `;

  bodyEl.querySelectorAll<HTMLButtonElement>('.code-copy-fab').forEach((fab) => {
    fab.addEventListener('click', async () => {
      const targetId = fab.dataset.copyId;
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (!targetEl) return;
      await navigator.clipboard?.writeText(targetEl.textContent || '');
      const label = fab.querySelector('span');
      if (label) {
        label.textContent = 'Copied';
        window.setTimeout(() => {
          label.textContent = 'Copy';
        }, 1500);
      }
    });
  });
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
