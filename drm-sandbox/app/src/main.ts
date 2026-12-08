import { PlayerCore } from '@cristianobleve/player';
import type { DRMOptions } from '@cristianobleve/player';

interface AssetSummary {
  slug: string;
  title: string;
  subtitle: string;
  drm_mode: 'clearkey' | 'widevine' | 'multi-drm' | 'none';
  manifest_url: string;
  poster_url: string;
}

interface CompanySession {
  id: string;
  name: string;
  email: string;
  maxDailyLicenses: number;
  usedToday: number;
  expiresAt: string;
}

const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');
const SESSION_KEY = 'extplayer_sandbox_session';

let sessionToken: string | null = sessionStorage.getItem(SESSION_KEY);
let currentAssets: AssetSummary[] = [];
let activeAssetSlug: string | null = null;
let playerInstance: PlayerCore | null = null;

const gateView = document.getElementById('gate-view') as HTMLElement;
const workspaceView = document.getElementById('workspace-view') as HTMLElement;
const sessionBar = document.getElementById('session-bar') as HTMLElement;
const sessionCompany = document.getElementById('session-company') as HTMLElement;
const sessionQuota = document.getElementById('session-quota') as HTMLElement;
const signoutBtn = document.getElementById('signout-btn') as HTMLButtonElement;

const inviteForm = document.getElementById('invite-form') as HTMLFormElement;
const inviteInput = document.getElementById('invite-code') as HTMLInputElement;
const inviteError = document.getElementById('invite-error') as HTMLElement;
const verifyBtn = document.getElementById('verify-btn') as HTMLButtonElement;

const requestForm = document.getElementById('request-form') as HTMLFormElement;
const requestSubmit = document.getElementById('request-submit') as HTMLButtonElement;
const requestFeedback = document.getElementById('request-feedback') as HTMLElement;

const assetTitle = document.getElementById('asset-title') as HTMLElement;
const assetSubtitle = document.getElementById('asset-subtitle') as HTMLElement;
const statusPill = document.getElementById('drm-status-pill') as HTMLElement;
const tamperBtn = document.getElementById('tamper-btn') as HTMLButtonElement;
const clearLogBtn = document.getElementById('clear-log-btn') as HTMLButtonElement;
const telemetryLog = document.getElementById('telemetry-log') as HTMLElement;
const assetListEl = document.getElementById('asset-list') as HTMLElement;

const metaAsset = document.getElementById('meta-asset') as HTMLElement;
const metaDrm = document.getElementById('meta-drm') as HTMLElement;
const metaEndpoint = document.getElementById('meta-endpoint') as HTMLElement;

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

function logTelemetry(message: string, level: 'info' | 'ok' | 'error' = 'info'): void {
  const row = document.createElement('div');
  row.className = `log-row ${level === 'ok' ? 'is-ok' : level === 'error' ? 'is-error' : ''}`;
  const ts = new Date().toLocaleTimeString('en-GB', { hour12: false });
  row.textContent = `[${ts}] ${message}`;
  telemetryLog.appendChild(row);
  telemetryLog.scrollTop = telemetryLog.scrollHeight;
}

function setStatusPill(text: string, variant: 'neutral' | 'ok' | 'error' = 'neutral'): void {
  statusPill.textContent = text;
  statusPill.className = `status-pill ${variant === 'ok' ? 'is-ok' : variant === 'error' ? 'is-error' : ''}`;
}

function showGate(): void {
  if (playerInstance) {
    playerInstance.destroy();
    playerInstance = null;
  }
  sessionToken = null;
  sessionStorage.removeItem(SESSION_KEY);
  sessionBar.classList.add('hidden');
  workspaceView.classList.add('hidden');
  workspaceView.setAttribute('aria-hidden', 'true');
  gateView.classList.remove('hidden');
}

function showWorkspace(company: CompanySession): void {
  sessionCompany.textContent = company.name;
  sessionQuota.textContent = `${company.usedToday} / ${company.maxDailyLicenses} licenses today`;
  sessionBar.classList.remove('hidden');
  gateView.classList.add('hidden');
  workspaceView.classList.remove('hidden');
  workspaceView.setAttribute('aria-hidden', 'false');
}

async function verifyInviteCode(code: string): Promise<void> {
  inviteError.textContent = '';
  verifyBtn.disabled = true;
  verifyBtn.textContent = 'Verifying...';

  try {
    const res = await fetch(apiUrl('/api/access/verify'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inviteCode: code }),
    });
    const data = (await res.json()) as { sessionToken?: string; company?: CompanySession; error?: string };
    if (!res.ok || !data.sessionToken || !data.company) {
      inviteError.textContent = data.error || 'Invite verification failed.';
      return;
    }

    sessionToken = data.sessionToken;
    sessionStorage.setItem(SESSION_KEY, data.sessionToken);
    showWorkspace(data.company);
    await loadAssets();
  } catch {
    inviteError.textContent = 'Cannot reach Sandbox API. Start the Worker or check API configuration.';
  } finally {
    verifyBtn.disabled = false;
    verifyBtn.textContent = 'Unlock Sandbox';
  }
}

async function loadAssets(): Promise<void> {
  if (!sessionToken) return;
  const res = await fetch(apiUrl('/api/assets'), {
    headers: { Authorization: `Bearer ${sessionToken}` },
  });
  if (res.status === 401) {
    showGate();
    return;
  }
  const data = (await res.json()) as { items?: AssetSummary[] };
  currentAssets = data.items || [];
  renderAssetList();
  if (currentAssets.length > 0) {
    await playAsset(currentAssets[0].slug, false);
  }
}

function renderAssetList(): void {
  assetListEl.innerHTML = '';
  for (const asset of currentAssets) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `asset-btn ${asset.slug === activeAssetSlug ? 'is-active' : ''}`;
    btn.innerHTML = `
      <div class="asset-btn-top">
        <span class="asset-btn-title">${asset.title}</span>
        <span class="asset-btn-mode">${asset.drm_mode}</span>
      </div>
      <div class="asset-btn-sub">${asset.subtitle}</div>
    `;
    btn.addEventListener('click', () => {
      void playAsset(asset.slug, false);
    });
    assetListEl.appendChild(btn);
  }
}

async function playAsset(slug: string, simulateTamper: boolean): Promise<void> {
  if (!sessionToken) return;
  activeAssetSlug = slug;
  renderAssetList();

  if (playerInstance) {
    playerInstance.destroy();
    playerInstance = null;
  }

  setStatusPill('REQUESTING');
  logTelemetry(`POST /api/entitlement { assetSlug: "${slug}" }`);

  const res = await fetch(apiUrl('/api/entitlement'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    },
    body: JSON.stringify({ assetSlug: slug }),
  });

  if (res.status === 401) {
    showGate();
    return;
  }

  const data = (await res.json()) as {
    asset?: { slug: string; title: string; subtitle: string; manifestUrl: string; posterUrl: string; drmMode: string };
    drm?: DRMOptions;
    playbackToken?: string;
    claims?: { jti?: string; exp?: number };
    error?: string;
  };

  if (!res.ok || !data.asset) {
    setStatusPill('DENIED', 'error');
    logTelemetry(`Entitlement denied: ${data.error || res.statusText}`, 'error');
    return;
  }

  assetTitle.textContent = data.asset.title;
  assetSubtitle.textContent = data.asset.subtitle;
  metaAsset.textContent = data.asset.slug;
  metaDrm.textContent = data.asset.drmMode.toUpperCase();

  let drmOptions = data.drm;
  if (drmOptions) {
    const endpoint = drmOptions.clearKeyServer?.licenseUrl || drmOptions.widevine?.licenseUrl || '-';
    metaEndpoint.textContent = endpoint;
    tamperBtn.disabled = false;

    const activeToken = simulateTamper ? `${data.playbackToken}tampered` : data.playbackToken;
    if (simulateTamper) {
      logTelemetry('Simulating invalid JWT on license request (expecting HTTP 401)', 'error');
    }

    drmOptions = {
      ...drmOptions,
      token: activeToken,
      onLicenseRequest: async (system, info) => {
        logTelemetry(`EME License Request -> system=${system} uri=${info.uri}`);
        return { 'X-Client-Platform': 'extplayer-sandbox-web' };
      },
    };
  } else {
    metaEndpoint.textContent = 'None (Clear DASH)';
    tamperBtn.disabled = true;
    setStatusPill('CLEAR STREAM', 'ok');
  }

  logTelemetry(`Entitlement granted: jti=${data.claims?.jti || 'n/a'}`, 'ok');

  playerInstance = new PlayerCore('#sandbox-player', {
    src: data.asset.manifestUrl,
    poster: data.asset.posterUrl,
    title: data.asset.title,
    theme: 'monochrome',
    autoplay: true,
    muted: true,
    drm: drmOptions,
  });

  playerInstance.on('drmstatus', (ev) => {
    const level = ev.status === 'authorized' ? 'ok' : ev.status === 'failed' || ev.status === 'unsupported' ? 'error' : 'info';
    logTelemetry(
      `drmstatus -> ${ev.status}${ev.system ? ` (${ev.system})` : ''}${ev.code ? ` code=${ev.code}` : ''}`,
      level
    );
    if (ev.status === 'authorized') {
      setStatusPill(`${(ev.system || 'DRM').toUpperCase()} AUTHORIZED`, 'ok');
    } else if (ev.status === 'requesting') {
      setStatusPill('EXCHANGING LICENSE');
    } else if (ev.status === 'failed' || ev.status === 'unsupported') {
      setStatusPill('LICENSE DENIED', 'error');
    }
  });

  playerInstance.on('error', ({ error }) => {
    logTelemetry(`Player error: ${error?.message || String(error)}`, 'error');
  });
}

inviteForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const code = inviteInput.value.trim();
  if (!code) {
    inviteError.textContent = 'Enter a company invite code.';
    return;
  }
  void verifyInviteCode(code);
});

requestForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  requestFeedback.textContent = '';
  requestFeedback.className = 'field-feedback';

  const companyName = (document.getElementById('req-company') as HTMLInputElement).value.trim();
  const email = (document.getElementById('req-email') as HTMLInputElement).value.trim();
  const useCase = (document.getElementById('req-usecase') as HTMLTextAreaElement).value.trim();

  if (!companyName || !email.includes('@')) {
    requestFeedback.textContent = 'Provide a valid company name and work email.';
    requestFeedback.classList.add('is-error');
    return;
  }

  requestSubmit.disabled = true;
  requestSubmit.textContent = 'Submitting...';

  try {
    const res = await fetch(apiUrl('/api/access/request'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ companyName, email, useCase }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    if (!res.ok) {
      requestFeedback.textContent = data.error || 'Could not submit request.';
      requestFeedback.classList.add('is-error');
      return;
    }
    requestFeedback.textContent = data.message || 'Request submitted.';
    requestFeedback.classList.add('is-ok');
    requestForm.reset();
  } catch {
    requestFeedback.textContent = 'Cannot reach Sandbox API.';
    requestFeedback.classList.add('is-error');
  } finally {
    requestSubmit.disabled = false;
    requestSubmit.textContent = 'Submit Access Request';
  }
});

signoutBtn.addEventListener('click', showGate);
tamperBtn.addEventListener('click', () => {
  if (activeAssetSlug) {
    void playAsset(activeAssetSlug, true);
  }
});
clearLogBtn.addEventListener('click', () => {
  telemetryLog.innerHTML = '';
});

if (sessionToken) {
  showWorkspace({
    id: 'restored',
    name: 'Active Sandbox Session',
    email: '',
    maxDailyLicenses: 1000,
    usedToday: 0,
    expiresAt: '',
  });
  void loadAssets();
}
