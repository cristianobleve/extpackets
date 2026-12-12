import {
  AuditTrail,
  compileSignedPdf,
  generateSampleContractPdf,
  sha256Hex,
  verifyEvidenceBundle,
  type CompiledPdfResult
} from '@cristianobleve/pdfcompiler';
import { applySiteTheme, getSiteTheme } from './shared';

type ProviderId = 'aruba' | 'infocert' | 'namirial' | 'custom';

interface NodeConfig {
  id: 'ingest' | 'identity' | 'provider' | 'tsa' | 'output';
  kind: string;
  title: string;
  enabled: boolean;
  subtitle: () => string;
}

const PROVIDER_META: Record<ProviderId, { label: string; endpoint: string; profile: string }> = {
  aruba: {
    label: 'Aruba Sign',
    endpoint: 'https://arss.demo.firma-automatica.it/ArubaSignService',
    profile: 'QES Remote (OTP / SPID)'
  },
  infocert: {
    label: 'InfoCert GoSign',
    endpoint: 'https://api.gosign.infocert.it/v2/signatures',
    profile: 'PAdES-B-LT (InfoCert QTSP)'
  },
  namirial: {
    label: 'Namirial',
    endpoint: 'https://api.namirial.com/esign/v1/sign',
    profile: 'QES Qualified TSP'
  },
  custom: {
    label: 'Custom X.509 (.p12/.pfx)',
    endpoint: 'Local / Server PKCS#12',
    profile: 'AdES PAdES-B-T'
  }
};

const state = {
  pdfBytes: null as Uint8Array | null,
  pdfName: '',
  originalHash: '',
  activeProvider: 'aruba' as ProviderId,
  selectedNode: 'provider' as NodeConfig['id'],
  enabled: {
    ingest: true,
    identity: true,
    provider: true,
    tsa: true,
    output: true
  },
  signerName: 'Jordan Ellis',
  signerEmail: 'jordan@company.com',
  endpoint: PROVIDER_META.aruba.endpoint,
  clientId: '',
  otpMode: 'sms',
  certFileName: '',
  certFileSize: 0,
  certPassphrase: '',
  tsaUrl: 'https://freetsa.org/tsr',
  embedCertPage: true,
  lastResult: null as CompiledPdfResult | null
};

const nodes: NodeConfig[] = [
  { id: 'ingest', kind: 'INPUT', title: 'Document Ingest', enabled: true, subtitle: () => state.pdfName || 'No PDF loaded' },
  { id: 'identity', kind: 'AUDIT', title: 'Identity & IP', enabled: true, subtitle: () => state.signerEmail || 'No signer' },
  { id: 'provider', kind: 'QTSP', title: 'Signing Node', enabled: true, subtitle: () => PROVIDER_META[state.activeProvider].label },
  { id: 'tsa', kind: 'TIME', title: 'RFC 3161 TSA', enabled: true, subtitle: () => state.tsaUrl.replace(/^https?:\/\//, '') },
  { id: 'output', kind: 'SEAL', title: 'Sealed Output', enabled: true, subtitle: () => (state.embedCertPage ? 'PDF + Certificate' : 'PDF Only') }
];

function byId<T extends Element = HTMLElement>(id: string): T {
  return document.getElementById(id) as unknown as T;
}

function logLine(text: string, tone: 'muted' | 'ok' | 'err' | 'normal' = 'normal'): void {
  const con = byId('ss-console');
  if (con.querySelector('.ss-log-muted')?.textContent === 'Waiting for workflow execution.') {
    con.innerHTML = '';
  }
  const ts = new Date().toISOString().slice(11, 23);
  const div = document.createElement('div');
  div.className = `ss-log-line ${tone === 'ok' ? 'ss-log-ok' : tone === 'err' ? 'ss-log-err' : tone === 'muted' ? 'ss-log-muted' : ''}`;
  div.textContent = `[${ts}] ${text}`;
  con.appendChild(div);
  con.scrollTop = con.scrollHeight;
}

async function setDocument(bytes: Uint8Array, name: string): Promise<void> {
  state.pdfBytes = bytes.slice();
  state.pdfName = name;
  state.originalHash = await sha256Hex(state.pdfBytes);
  state.lastResult = null;

  byId('ss-meta-name').textContent = name;
  byId('ss-meta-size').textContent = `${(bytes.byteLength / 1024).toFixed(1)} KB`;
  byId('ss-meta-hash').textContent = state.originalHash;
  byId<HTMLButtonElement>('ss-dl-pdf').disabled = true;
  byId<HTMLButtonElement>('ss-dl-json').disabled = true;

  renderNodes();
  logLine(`Loaded "${name}" (${bytes.byteLength} bytes, SHA-256 ${state.originalHash.slice(0, 16)}...)`, 'ok');
}

function renderNodes(): void {
  const container = byId('ss-graph-nodes');
  container.innerHTML = nodes.map((n, idx) => {
    const isEnabled = state.enabled[n.id];
    const isSelected = state.selectedNode === n.id;
    const title = n.id === 'provider' ? PROVIDER_META[state.activeProvider].label : n.title;
    return `
      <button type="button" class="ss-node ${isSelected ? 'selected' : ''} ${!isEnabled ? 'disabled' : ''}" data-node="${n.id}">
        ${idx > 0 ? '<span class="ss-node-port-in"></span>' : ''}
        ${idx < nodes.length - 1 ? '<span class="ss-node-port-out"></span>' : ''}
        <div class="ss-node-top">
          <span class="ss-node-kind">${n.kind}</span>
          <span class="ss-node-state">${isEnabled ? 'ON' : 'SKIP'}</span>
        </div>
        <div class="ss-node-title">${title}</div>
        <div class="ss-node-sub">${n.subtitle()}</div>
      </button>
    `;
  }).join('');

  container.querySelectorAll<HTMLButtonElement>('.ss-node').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedNode = btn.dataset.node as NodeConfig['id'];
      renderNodes();
      renderInspector();
    });
  });

  requestAnimationFrame(drawWires);
}

function drawWires(): void {
  const wrap = byId('ss-graph-wrap');
  const svg = byId<SVGSVGElement>('ss-graph-wires');
  const nodeEls = Array.from(wrap.querySelectorAll<HTMLElement>('.ss-node'));
  const wRect = wrap.getBoundingClientRect();

  svg.setAttribute('viewBox', `0 0 ${wrap.scrollWidth} ${wrap.clientHeight}`);
  svg.style.width = `${wrap.scrollWidth}px`;
  svg.style.height = `${wrap.clientHeight}px`;

  const lines: string[] = [];
  for (let i = 0; i < nodeEls.length - 1; i++) {
    const a = nodeEls[i].getBoundingClientRect();
    const b = nodeEls[i + 1].getBoundingClientRect();
    const x1 = a.right - wRect.left + wrap.scrollLeft;
    const y1 = a.top + a.height / 2 - wRect.top;
    const x2 = b.left - wRect.left + wrap.scrollLeft;
    const y2 = b.top + b.height / 2 - wRect.top;
    const active = state.enabled[nodes[i].id] && state.enabled[nodes[i + 1].id];
    const stroke = active ? 'currentColor' : 'var(--ss-line)';
    const dash = active ? '' : 'stroke-dasharray="4 4"';
    lines.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${active ? '1.75' : '1'}" ${dash} />`);
  }
  svg.innerHTML = lines.join('');
}

function renderInspector(): void {
  const el = byId('ss-inspector');
  const id = state.selectedNode;

  if (id === 'ingest') {
    el.innerHTML = `
      <div class="ss-ins-head"><span class="ss-ins-title">Document Ingest</span><span class="ss-node-kind">LOCKED</span></div>
      <p class="ss-hint" style="margin:0;">Reads raw PDF bytes in memory and generates the immutable original SHA-256 hash before signing.</p>
      <div class="ss-kv"><span class="ss-kv-k">File</span><span class="ss-kv-v">${state.pdfName || 'None'}</span></div>
      <div class="ss-kv"><span class="ss-kv-k">Algorithm</span><span class="ss-kv-v ss-mono">SHA-256</span></div>
    `;
    return;
  }

  if (id === 'identity') {
    el.innerHTML = `
      <div class="ss-ins-head"><span class="ss-ins-title">Identity &amp; IP Audit</span><span class="ss-node-kind">AUDIT</span></div>
      <label class="ss-toggle-row">
        <span>Enable node</span>
        <input type="checkbox" id="ins-enabled" ${state.enabled.identity ? 'checked' : ''} />
      </label>
      <div class="ss-field">
        <label for="ins-name">Signer full name</label>
        <input class="ss-input" id="ins-name" value="${state.signerName}" />
      </div>
      <div class="ss-field">
        <label for="ins-email">Signer email</label>
        <input class="ss-input" id="ins-email" type="email" value="${state.signerEmail}" />
      </div>
    `;
    el.querySelector('#ins-enabled')?.addEventListener('change', (e) => {
      state.enabled.identity = (e.target as HTMLInputElement).checked;
      renderNodes();
    });
    el.querySelector('#ins-name')?.addEventListener('input', (e) => {
      state.signerName = (e.target as HTMLInputElement).value;
    });
    el.querySelector('#ins-email')?.addEventListener('input', (e) => {
      state.signerEmail = (e.target as HTMLInputElement).value;
      renderNodes();
    });
    return;
  }

  if (id === 'provider') {
    const meta = PROVIDER_META[state.activeProvider];
    const isCustom = state.activeProvider === 'custom';
    el.innerHTML = `
      <div class="ss-ins-head"><span class="ss-ins-title">${meta.label}</span><span class="ss-node-kind">${isCustom ? 'X.509' : 'QTSP'}</span></div>
      <div class="ss-kv"><span class="ss-kv-k">Profile</span><span class="ss-kv-v">${meta.profile}</span></div>
      ${isCustom ? `
        <div class="ss-cert-box">
          <div class="ss-cell-label" style="margin:0;">Bind PKCS#12 Certificate (.p12 / .pfx)</div>
          <label class="ss-btn ss-btn-sm" for="ins-cert-file">${state.certFileName ? 'Replace Certificate' : 'Select .p12 / .pfx'}</label>
          <input type="file" id="ins-cert-file" accept=".p12,.pfx,application/x-pkcs12" hidden />
          <div class="ss-hint" style="margin:0;">${state.certFileName ? `${state.certFileName} (${(state.certFileSize / 1024).toFixed(1)} KB)` : 'No certificate bound yet.'}</div>
        </div>
        <div class="ss-field">
          <label for="ins-pass">Passphrase (never sent externally)</label>
          <input class="ss-input" id="ins-pass" type="password" placeholder="Optional in dry-run" value="${state.certPassphrase}" />
        </div>
      ` : `
        <div class="ss-field">
          <label for="ins-endpoint">API Endpoint</label>
          <input class="ss-input ss-mono" id="ins-endpoint" value="${state.endpoint}" />
        </div>
        <div class="ss-field">
          <label for="ins-client">Client ID / Tenant</label>
          <input class="ss-input" id="ins-client" placeholder="your-client-id" value="${state.clientId}" />
        </div>
        <div class="ss-field">
          <label for="ins-otp">2FA Method</label>
          <select class="ss-select" id="ins-otp">
            <option value="sms" ${state.otpMode === 'sms' ? 'selected' : ''}>SMS OTP</option>
            <option value="app" ${state.otpMode === 'app' ? 'selected' : ''}>Authenticator App</option>
            <option value="spid" ${state.otpMode === 'spid' ? 'selected' : ''}>SPID / CIE</option>
          </select>
        </div>
      `}
      <p class="ss-hint" style="margin:0;">External QTSP credentials are validated in dry-run mode on the client. Connect your backend via onServerSeal for production signing.</p>
    `;
    el.querySelector('#ins-endpoint')?.addEventListener('input', (e) => {
      state.endpoint = (e.target as HTMLInputElement).value;
    });
    el.querySelector('#ins-client')?.addEventListener('input', (e) => {
      state.clientId = (e.target as HTMLInputElement).value;
    });
    el.querySelector('#ins-otp')?.addEventListener('change', (e) => {
      state.otpMode = (e.target as HTMLSelectElement).value;
    });
    el.querySelector('#ins-pass')?.addEventListener('input', (e) => {
      state.certPassphrase = (e.target as HTMLInputElement).value;
    });
    el.querySelector('#ins-cert-file')?.addEventListener('change', (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      state.certFileName = f.name;
      state.certFileSize = f.size;
      logLine(`Bound local certificate "${f.name}" (${f.size} bytes)`, 'ok');
      renderInspector();
    });
    return;
  }

  if (id === 'tsa') {
    el.innerHTML = `
      <div class="ss-ins-head"><span class="ss-ins-title">RFC 3161 Timestamp</span><span class="ss-node-kind">TSA</span></div>
      <label class="ss-toggle-row">
        <span>Enable timestamping</span>
        <input type="checkbox" id="ins-tsa-enabled" ${state.enabled.tsa ? 'checked' : ''} />
      </label>
      <div class="ss-field">
        <label for="ins-tsa-url">TSA Server URL</label>
        <input class="ss-input ss-mono" id="ins-tsa-url" value="${state.tsaUrl}" />
      </div>
      <p class="ss-hint" style="margin:0;">In production, your backend submits the PDF hash to this TSA URL and embeds the returned ASN.1 timestamp token.</p>
    `;
    el.querySelector('#ins-tsa-enabled')?.addEventListener('change', (e) => {
      state.enabled.tsa = (e.target as HTMLInputElement).checked;
      renderNodes();
    });
    el.querySelector('#ins-tsa-url')?.addEventListener('input', (e) => {
      state.tsaUrl = (e.target as HTMLInputElement).value;
      renderNodes();
    });
    return;
  }

  el.innerHTML = `
    <div class="ss-ins-head"><span class="ss-ins-title">Sealed Output</span><span class="ss-node-kind">SEAL</span></div>
    <label class="ss-toggle-row">
      <span>Append Certificate of Completion page</span>
      <input type="checkbox" id="ins-embed-cert" ${state.embedCertPage ? 'checked' : ''} />
    </label>
    <p class="ss-hint" style="margin:0;">Exports both the compiled PDF bytes and the hash-chained EvidenceBundle JSON.</p>
  `;
  el.querySelector('#ins-embed-cert')?.addEventListener('change', (e) => {
    state.embedCertPage = (e.target as HTMLInputElement).checked;
    renderNodes();
  });
}

async function runWorkflowTest(): Promise<void> {
  const statusEl = byId('ss-run-status');
  if (!state.pdfBytes) {
    statusEl.textContent = 'Missing PDF';
    statusEl.className = 'ss-run-status err';
    logLine('Load a PDF document in Phase 1 before running the workflow test.', 'err');
    return;
  }

  const start = performance.now();
  statusEl.textContent = 'Running...';
  statusEl.className = 'ss-run-status';

  try {
    logLine('--- Starting signing workflow test ---', 'muted');
    logLine(`[1/5] Document Ingest: ${state.pdfName} (SHA-256 ${state.originalHash.slice(0, 20)}...)`, 'ok');

    const audit = new AuditTrail();
    if (state.enabled.identity) {
      const ip = await audit.resolveClientIp(null);
      await audit.record('document_loaded', state.signerName, state.originalHash, `Loaded ${state.pdfName}`);
      await audit.record('consent_accepted', state.signerName, state.originalHash, `Consent logged for ${state.signerEmail}`);
      logLine(`[2/5] Identity & IP Audit: actor="${state.signerName}" ip=${ip}`, 'ok');
    } else {
      await audit.record('document_loaded', state.signerName, state.originalHash, `Loaded ${state.pdfName}`);
      logLine('[2/5] Identity & IP Audit: bypassed by node config', 'muted');
    }

    const meta = PROVIDER_META[state.activeProvider];
    const certInfo = state.activeProvider === 'custom'
      ? (state.certFileName ? `cert=${state.certFileName}` : 'no local cert bound (dry-run)')
      : `endpoint=${state.endpoint}`;
    await audit.record('signature_applied', state.signerName, state.originalHash, `Provider node ${meta.label} (${certInfo})`);
    logLine(`[3/5] Provider Node (${meta.label}): validated config (${certInfo})`, 'ok');

    if (state.enabled.tsa) {
      logLine(`[4/5] RFC 3161 Timestamp: dry-run target ${state.tsaUrl}`, 'ok');
    } else {
      logLine('[4/5] RFC 3161 Timestamp: bypassed', 'muted');
    }

    const result = await compileSignedPdf({
      originalBytes: state.pdfBytes.slice(),
      originalHash: state.originalHash,
      fields: [],
      signatures: new Map(),
      audit,
      config: {
        embedCertificatePage: state.embedCertPage,
        signer: {
          name: state.signerName,
          email: state.signerEmail,
          role: 'Authorized Signer',
          consentAccepted: true
        }
      },
      title: state.pdfName
    });

    const verify = await verifyEvidenceBundle(result.evidence);
    state.lastResult = result;

    byId('ss-out-envelope').textContent = result.evidence.envelopeId;
    byId('ss-out-provider').textContent = meta.label;
    byId('ss-out-final-hash').textContent = result.finalHash;
    byId('ss-out-chain').textContent = verify.valid ? 'Verified (intact)' : `Broken: ${verify.reason}`;
    byId('ss-json-pre').textContent = JSON.stringify(result.evidence, null, 2);
    byId<HTMLButtonElement>('ss-dl-pdf').disabled = false;
    byId<HTMLButtonElement>('ss-dl-json').disabled = false;

    const elapsed = Math.round(performance.now() - start);
    logLine(`[5/5] Sealed Output: final SHA-256 ${result.finalHash.slice(0, 20)}... chain=${verify.valid ? 'VALID' : 'INVALID'} (${elapsed}ms)`, verify.valid ? 'ok' : 'err');
    statusEl.textContent = verify.valid ? `Completed (${elapsed}ms)` : 'Chain Error';
    statusEl.className = `ss-run-status ${verify.valid ? 'ok' : 'err'}`;
  } catch (err: any) {
    statusEl.textContent = 'Failed';
    statusEl.className = 'ss-run-status err';
    logLine(`Execution error: ${err?.message || err}`, 'err');
  }
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Init
document.documentElement.setAttribute('data-theme', getSiteTheme());

byId('ss-theme-toggle').addEventListener('click', () => {
  applySiteTheme(getSiteTheme() === 'dark' ? 'light' : 'dark');
  drawWires();
});

byId('ss-load-sample').addEventListener('click', async () => {
  const sample = await generateSampleContractPdf();
  await setDocument(sample.bytes, 'Service-Agreement-MSA-2026.pdf');
});

byId('ss-pdf-file').addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const buf = await file.arrayBuffer();
  await setDocument(new Uint8Array(buf), file.name);
});

byId('ss-provider-switch').addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.ss-seg');
  if (!btn) return;
  const next = btn.dataset.provider as ProviderId;
  state.activeProvider = next;
  state.endpoint = PROVIDER_META[next].endpoint;
  state.selectedNode = 'provider';
  document.querySelectorAll('.ss-seg').forEach((b) => b.classList.toggle('active', b === btn));
  renderNodes();
  renderInspector();
});

byId('ss-run-btn').addEventListener('click', runWorkflowTest);
byId('ss-clear-log').addEventListener('click', () => {
  byId('ss-console').innerHTML = '<div class="ss-log-line ss-log-muted">Log cleared.</div>';
});

byId('ss-dl-pdf').addEventListener('click', () => {
  if (!state.lastResult) return;
  downloadBlob(
    new Blob([state.lastResult.pdfBytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' }),
    state.lastResult.filename
  );
});

byId('ss-dl-json').addEventListener('click', () => {
  if (!state.lastResult) return;
  downloadBlob(
    new Blob([JSON.stringify(state.lastResult.evidence, null, 2)], { type: 'application/json' }),
    `${state.lastResult.evidence.envelopeId.toLowerCase()}-evidence.json`
  );
});

window.addEventListener('resize', drawWires);

// Initial render + preload sample contract so it's immediately testable
renderNodes();
renderInspector();
generateSampleContractPdf().then((s) => setDocument(s.bytes, 'Service-Agreement-MSA-2026.pdf'));
