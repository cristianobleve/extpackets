export interface Env {
  JWT_SECRET?: string;
  ADMIN_SECRET?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  AXINOM_TENANT_ID?: string;
  AXINOM_MANAGEMENT_KEY?: string;
  ALLOWED_ORIGIN?: string;
}

interface SandboxInvite {
  id: string;
  company_name: string;
  contact_email: string;
  use_case: string;
  invite_code: string;
  status: 'pending' | 'approved' | 'revoked';
  max_daily_licenses: number;
  expires_at: string;
}

interface DrmAsset {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  drm_mode: 'clearkey' | 'widevine' | 'multi-drm' | 'none';
  manifest_url: string;
  poster_url: string;
  key_id_hex: string | null;
  content_key_hex: string | null;
  upstream_license_url: string | null;
  hdcp_required: boolean;
  security_level: string;
  is_active: boolean;
}

// Local dev fallback store used only when SUPABASE_URL is not configured
const DEV_INVITES: SandboxInvite[] = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    company_name: 'Internal QA Sandbox',
    contact_email: 'dev@cristianobleve.com',
    use_case: 'End-to-end EME and ClearKey/Widevine validation',
    invite_code: 'EXT-DEMO-2026',
    status: 'approved',
    max_daily_licenses: 1000,
    expires_at: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
  },
];

const DEV_ASSETS: DrmAsset[] = [
  {
    id: 'asset-clearkey',
    slug: 'angel-one-clearkey-self',
    title: 'Angel One (Self-Hosted ClearKey Server)',
    subtitle: 'CENC encrypted DASH stream authorized by our Worker ClearKey JWK endpoint',
    drm_mode: 'clearkey',
    manifest_url: 'https://storage.googleapis.com/shaka-demo-assets/angel-one-clearkey/dash.mpd',
    poster_url: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg',
    key_id_hex: 'feedf00deedeadbeeff0baadf00dd00d',
    content_key_hex: '00112233445566778899aabbccddeeff',
    upstream_license_url: null,
    hdcp_required: false,
    security_level: 'NONE',
    is_active: true,
  },
  {
    id: 'asset-widevine',
    slug: 'angel-one-widevine-proxy',
    title: 'Angel One (Widevine JWT Proxy)',
    subtitle: 'Encrypted DASH stream with short-lived JWT enforcement and Widevine proxy',
    drm_mode: 'widevine',
    manifest_url: 'https://storage.googleapis.com/shaka-demo-assets/angel-one-widevine/dash.mpd',
    poster_url: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg',
    key_id_hex: null,
    content_key_hex: null,
    upstream_license_url: 'https://cwip-shaka-proxy.appspot.com/no_auth',
    hdcp_required: true,
    security_level: 'SW_SECURE_CRYPTO',
    is_active: true,
  },
  {
    id: 'asset-clear',
    slug: 'bbb-4k-clear-dash',
    title: 'Big Buck Bunny 4K (Reference DASH)',
    subtitle: 'Unencrypted 2160p adaptive MPEG-DASH reference stream',
    drm_mode: 'none',
    manifest_url: 'https://dash.akamaized.net/akamai/bbb_30fps/bbb_30fps.mpd',
    poster_url: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg',
    key_id_hex: null,
    content_key_hex: null,
    upstream_license_url: null,
    hdcp_required: false,
    security_level: 'NONE',
    is_active: true,
  },
];

const DEV_LOGS: Array<{ invite_id: string; asset_slug: string; drm_system: string; status: string; created_at: string }> = [];

function corsHeaders(env: Env): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Platform',
    'Access-Control-Max-Age': '86400',
  };
}

function jsonResponse(env: Env, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(env),
    },
  });
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function hexToBase64Url(hex: string): string {
  const clean = hex.replace(/-/g, '').toLowerCase();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytesToBase64Url(bytes);
}

async function importHmacKey(secret: string, usage: 'sign' | 'verify'): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage]
  );
}

async function signJwt(
  payload: Record<string, unknown>,
  secret: string,
  expiresInSeconds: number
): Promise<{ token: string; claims: Record<string, unknown> }> {
  const now = Math.floor(Date.now() / 1000);
  const claims: Record<string, unknown> = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
    jti: crypto.randomUUID(),
  };
  const headerB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const bodyB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(claims)));
  const key = await importHmacKey(secret, 'sign');
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${headerB64}.${bodyB64}`));
  const sigB64 = bytesToBase64Url(new Uint8Array(sigBuf));
  return { token: `${headerB64}.${bodyB64}.${sigB64}`, claims };
}

async function verifyJwt(token: string, secret: string): Promise<Record<string, unknown>> {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Malformed token');
  const [headerB64, bodyB64, sigB64] = parts;
  const key = await importHmacKey(secret, 'verify');
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    base64UrlToBytes(sigB64),
    new TextEncoder().encode(`${headerB64}.${bodyB64}`)
  );
  if (!valid) throw new Error('Invalid token signature');
  const claims = JSON.parse(new TextDecoder().decode(base64UrlToBytes(bodyB64)));
  const now = Math.floor(Date.now() / 1000);
  if (typeof claims.exp !== 'number' || claims.exp < now) {
    throw new Error('Token expired');
  }
  return claims;
}

function getBearerToken(req: Request): string {
  const auth = req.headers.get('Authorization') || '';
  return auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
}

async function supabaseFetch(env: Env, restPath: string, init: RequestInit = {}): Promise<Response> {
  const base = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = env.SUPABASE_SERVICE_ROLE_KEY || '';
  const headers: Record<string, string> = {
    apikey: key,
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) || {}),
  };
  // Legacy service_role keys are 3-part JWTs; modern sb_secret_* keys must only use the apikey header
  if (key.split('.').length === 3) {
    headers.Authorization = `Bearer ${key}`;
  }
  return fetch(`${base}/rest/v1/${restPath}`, {
    ...init,
    headers,
  });
}

async function findInviteByCode(env: Env, code: string): Promise<SandboxInvite | null> {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return DEV_INVITES.find((i) => i.invite_code === code) || null;
  }
  const res = await supabaseFetch(env, `sandbox_invites?invite_code=eq.${encodeURIComponent(code)}&limit=1`);
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase error (${res.status}): ${errText.slice(0, 160)}`);
  }
  const rows = (await res.json()) as SandboxInvite[];
  return rows[0] || null;
}

async function countTodayLicenses(env: Env, inviteId: string): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return DEV_LOGS.filter(
      (l) => l.invite_id === inviteId && l.status === 'granted' && l.created_at >= startOfDay.toISOString()
    ).length;
  }
  const res = await supabaseFetch(
    env,
    `drm_license_logs?invite_id=eq.${encodeURIComponent(inviteId)}&status=eq.granted&created_at=gte.${encodeURIComponent(startOfDay.toISOString())}&select=id`,
    { headers: { Prefer: 'count=exact' } }
  );
  const range = res.headers.get('content-range') || '0-0/0';
  const total = Number(range.split('/')[1] || 0);
  return Number.isFinite(total) ? total : 0;
}

async function listActiveAssets(env: Env): Promise<DrmAsset[]> {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return DEV_ASSETS.filter((a) => a.is_active);
  }
  const res = await supabaseFetch(env, 'drm_assets?is_active=eq.true&order=created_at.asc');
  if (!res.ok) return [];
  return (await res.json()) as DrmAsset[];
}

async function findAssetBySlug(env: Env, slug: string): Promise<DrmAsset | null> {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return DEV_ASSETS.find((a) => a.slug === slug && a.is_active) || null;
  }
  const res = await supabaseFetch(env, `drm_assets?slug=eq.${encodeURIComponent(slug)}&is_active=eq.true&limit=1`);
  if (!res.ok) return null;
  const rows = (await res.json()) as DrmAsset[];
  return rows[0] || null;
}

async function logLicenseEvent(
  env: Env,
  entry: { invite_id: string; asset_slug: string; drm_system: string; status: 'granted' | 'denied' | 'error'; detail?: string }
): Promise<void> {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    DEV_LOGS.push({ ...entry, created_at: new Date().toISOString() });
    return;
  }
  await supabaseFetch(env, 'drm_license_logs', {
    method: 'POST',
    body: JSON.stringify(entry),
  });
}

function getJwtSecret(env: Env): string {
  return env.JWT_SECRET || 'extplayer-dev-jwt-secret-change-in-prod';
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }

    const url = new URL(request.url);
    const pathname = url.pathname;
    const secret = getJwtSecret(env);

    // 1. Public Access Request Form
    if (request.method === 'POST' && pathname === '/api/access/request') {
      try {
        const body = (await request.json()) as { companyName?: string; email?: string; useCase?: string };
        const companyName = (body.companyName || '').trim();
        const email = (body.email || '').trim();
        const useCase = (body.useCase || '').trim();
        if (!companyName || !email.includes('@')) {
          return jsonResponse(env, 400, { error: 'Valid company name and work email are required.' });
        }

        const generatedCode = `EXT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
          DEV_INVITES.push({
            id: crypto.randomUUID(),
            company_name: companyName,
            contact_email: email,
            use_case: useCase,
            invite_code: generatedCode,
            status: 'pending',
            max_daily_licenses: 500,
            expires_at: new Date(Date.now() + 14 * 86400 * 1000).toISOString(),
          });
        } else {
          const ins = await supabaseFetch(env, 'sandbox_invites', {
            method: 'POST',
            body: JSON.stringify({
              company_name: companyName,
              contact_email: email,
              use_case: useCase,
              invite_code: generatedCode,
              status: 'pending',
            }),
          });
          if (!ins.ok) {
            return jsonResponse(env, 502, { error: 'Could not store access request.' });
          }
        }

        return jsonResponse(env, 201, {
          ok: true,
          message: 'Request submitted. Your company code will be enabled after manual review.',
        });
      } catch (err) {
        return jsonResponse(env, 500, { error: err instanceof Error ? err.message : 'Verification error.' });
      }
    }

    // 2. Verify Company Invite Code -> Session JWT
    if (request.method === 'POST' && pathname === '/api/access/verify') {
      try {
        const body = (await request.json()) as { inviteCode?: string };
        const code = (body.inviteCode || '').trim().toUpperCase();
        if (!code) {
          return jsonResponse(env, 400, { error: 'Invite code is required.' });
        }

        const invite = await findInviteByCode(env, code);
        if (!invite) {
          return jsonResponse(env, 401, { error: 'Invalid invite code.' });
        }
        if (invite.status !== 'approved') {
          return jsonResponse(env, 403, { error: `Invite status is "${invite.status}". Approval required.` });
        }
        if (new Date(invite.expires_at).getTime() < Date.now()) {
          return jsonResponse(env, 403, { error: 'Invite code has expired.' });
        }

        const usedToday = await countTodayLicenses(env, invite.id);
        const { token } = await signJwt(
          {
            typ: 'session',
            sub: invite.id,
            company: invite.company_name,
            email: invite.contact_email,
          },
          secret,
          12 * 3600
        );

        return jsonResponse(env, 200, {
          sessionToken: token,
          company: {
            id: invite.id,
            name: invite.company_name,
            email: invite.contact_email,
            maxDailyLicenses: invite.max_daily_licenses,
            usedToday,
            expiresAt: invite.expires_at,
          },
        });
      } catch (err) {
        return jsonResponse(env, 500, { error: err instanceof Error ? err.message : 'Verification error.' });
      }
    }

    // 3. List Authorized Assets
    if (request.method === 'GET' && pathname === '/api/assets') {
      try {
        const session = await verifyJwt(getBearerToken(request), secret);
        if (session.typ !== 'session') throw new Error('Invalid session token');
        const assets = await listActiveAssets(env);
        return jsonResponse(env, 200, {
          items: assets.map(({ key_id_hex, content_key_hex, upstream_license_url, ...pub }) => pub),
        });
      } catch (err) {
        return jsonResponse(env, 401, { error: err instanceof Error ? err.message : 'Unauthorized' });
      }
    }

    // 4. Issue Short-Lived Playback Entitlement JWT
    if (request.method === 'POST' && pathname === '/api/entitlement') {
      try {
        const session = await verifyJwt(getBearerToken(request), secret);
        if (session.typ !== 'session') throw new Error('Invalid session token');
        const inviteId = String(session.sub || '');

        const { assetSlug } = (await request.json()) as { assetSlug?: string };
        const asset = await findAssetBySlug(env, assetSlug || '');
        if (!asset) {
          return jsonResponse(env, 404, { error: 'Asset not found.' });
        }

        const origin = url.origin;
        const { token: playbackToken, claims } = await signJwt(
          {
            typ: 'playback',
            sub: inviteId,
            company: session.company,
            assetSlug: asset.slug,
            drmMode: asset.drm_mode,
            policy: {
              hdcpRequired: asset.hdcp_required,
              securityLevel: asset.security_level,
            },
          },
          secret,
          90
        );

        let drm: Record<string, unknown> | undefined;
        if (asset.drm_mode === 'clearkey') {
          drm = {
            clearKeyServer: {
              licenseUrl: `${origin}/api/drm/clearkey?asset=${encodeURIComponent(asset.slug)}`,
            },
            token: playbackToken,
          };
        } else if (asset.drm_mode === 'widevine') {
          drm = {
            widevine: {
              licenseUrl: `${origin}/api/drm/widevine-proxy?asset=${encodeURIComponent(asset.slug)}`,
              robustness: asset.security_level || 'SW_SECURE_CRYPTO',
            },
            token: playbackToken,
          };
        }

        return jsonResponse(env, 200, {
          asset: {
            slug: asset.slug,
            title: asset.title,
            subtitle: asset.subtitle,
            manifestUrl: asset.manifest_url,
            posterUrl: asset.poster_url,
            drmMode: asset.drm_mode,
          },
          drm,
          playbackToken,
          claims,
        });
      } catch (err) {
        return jsonResponse(env, 401, { error: err instanceof Error ? err.message : 'Unauthorized' });
      }
    }

    // 5. In-House ClearKey License Server (returns W3C JWK after Playback JWT check)
    if (request.method === 'POST' && pathname === '/api/drm/clearkey') {
      try {
        const claims = await verifyJwt(getBearerToken(request), secret);
        if (claims.typ !== 'playback') throw new Error('Invalid playback token');

        const assetSlug = url.searchParams.get('asset') || String(claims.assetSlug || '');
        const asset = await findAssetBySlug(env, assetSlug);
        if (!asset || asset.slug !== claims.assetSlug || !asset.key_id_hex || !asset.content_key_hex) {
          return jsonResponse(env, 403, { error: 'Asset key entitlement denied.' });
        }

        await logLicenseEvent(env, {
          invite_id: String(claims.sub || ''),
          asset_slug: asset.slug,
          drm_system: 'clearkey',
          status: 'granted',
        });

        return jsonResponse(env, 200, {
          keys: [
            {
              kty: 'oct',
              k: hexToBase64Url(asset.content_key_hex),
              kid: hexToBase64Url(asset.key_id_hex),
            },
          ],
          type: 'temporary',
        });
      } catch (err) {
        return jsonResponse(env, 401, { error: err instanceof Error ? err.message : 'License denied' });
      }
    }

    // 6. Widevine / Axinom License Proxy
    if (request.method === 'POST' && pathname === '/api/drm/widevine-proxy') {
      try {
        const claims = await verifyJwt(getBearerToken(request), secret);
        if (claims.typ !== 'playback') throw new Error('Invalid playback token');

        const assetSlug = url.searchParams.get('asset') || String(claims.assetSlug || '');
        const asset = await findAssetBySlug(env, assetSlug);
        if (!asset || asset.slug !== claims.assetSlug) {
          return jsonResponse(env, 403, { error: 'Asset entitlement mismatch.' });
        }

        const challenge = await request.arrayBuffer();
        const headers: Record<string, string> = { 'Content-Type': 'application/octet-stream' };
        let upstreamUrl = asset.upstream_license_url || 'https://cwip-shaka-proxy.appspot.com/no_auth';

        // If Axinom credentials are configured in Worker secrets, sign an X-AxDRM-Message JWT
        if (env.AXINOM_TENANT_ID && env.AXINOM_MANAGEMENT_KEY) {
          upstreamUrl = 'https://drm-widevine-licensing.axprod.net/AcquireLicense';
          const { token: axToken } = await signJwt(
            {
              version: 1,
              com_key_id: asset.key_id_hex || undefined,
              message: {
                type: 'entitlement_message',
                version: 2,
                content_keys_source: { inline: [] },
              },
            },
            env.AXINOM_MANAGEMENT_KEY,
            60
          );
          headers['X-AxDRM-Message'] = axToken;
        }

        const upstreamRes = await fetch(upstreamUrl, {
          method: 'POST',
          headers,
          body: challenge,
        });
        const licenseBuf = await upstreamRes.arrayBuffer();

        await logLicenseEvent(env, {
          invite_id: String(claims.sub || ''),
          asset_slug: asset.slug,
          drm_system: 'widevine',
          status: upstreamRes.ok ? 'granted' : 'error',
          detail: `HTTP ${upstreamRes.status}`,
        });

        return new Response(licenseBuf, {
          status: upstreamRes.status,
          headers: {
            'Content-Type': 'application/octet-stream',
            'Cache-Control': 'no-store',
            ...corsHeaders(env),
          },
        });
      } catch (err) {
        return jsonResponse(env, 401, { error: err instanceof Error ? err.message : 'License denied' });
      }
    }

    // 7. Admin Invite Management (list & approve/revoke)
    if (pathname.startsWith('/api/admin/invites')) {
      if (!env.ADMIN_SECRET || getBearerToken(request) !== env.ADMIN_SECRET) {
        return jsonResponse(env, 401, { error: 'Admin authorization required.' });
      }

      if (request.method === 'GET' && pathname === '/api/admin/invites') {
        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
          return jsonResponse(env, 200, { items: DEV_INVITES });
        }
        const res = await supabaseFetch(env, 'sandbox_invites?order=created_at.desc');
        return jsonResponse(env, res.status, { items: await res.json() });
      }

      if (request.method === 'PATCH' && pathname.startsWith('/api/admin/invites/')) {
        const id = pathname.slice('/api/admin/invites/'.length);
        const body = (await request.json()) as { status?: 'approved' | 'revoked' };
        if (body.status !== 'approved' && body.status !== 'revoked') {
          return jsonResponse(env, 400, { error: 'Status must be "approved" or "revoked".' });
        }
        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
          const item = DEV_INVITES.find((i) => i.id === id);
          if (!item) return jsonResponse(env, 404, { error: 'Not found' });
          item.status = body.status;
          return jsonResponse(env, 200, { item });
        }
        const res = await supabaseFetch(env, `sandbox_invites?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ status: body.status, updated_at: new Date().toISOString() }),
        });
        return jsonResponse(env, res.status, { item: await res.json() });
      }
    }

    return jsonResponse(env, 404, { error: 'Not Found' });
  },
};
