let catalog = [];
let selectedId = null;
let activePlayer = null;

const browseView = document.getElementById('browse-view');
const theaterView = document.getElementById('theater-view');
const heroBackdrop = document.getElementById('hero-backdrop');
const heroBadges = document.getElementById('hero-badges');
const heroTitle = document.getElementById('hero-title');
const heroSubtitle = document.getElementById('hero-subtitle');
const heroDesc = document.getElementById('hero-desc');
const catalogGrid = document.getElementById('catalog-grid');
const watchBtn = document.getElementById('watch-btn');
const watchTamperedBtn = document.getElementById('watch-tampered-btn');
const backBtn = document.getElementById('back-btn');
const theaterTitle = document.getElementById('theater-title');
const drmPill = document.getElementById('drm-pill');
const telemetryStatus = document.getElementById('telemetry-status');
const telemetryLog = document.getElementById('telemetry-log');

function appendLog(message, type = 'info') {
  const line = document.createElement('div');
  line.className = `log-line ${type === 'error' ? 'is-error' : type === 'ok' ? 'is-ok' : ''}`;
  const ts = new Date().toLocaleTimeString('en-GB', { hour12: false });
  line.textContent = `[${ts}] ${message}`;
  telemetryLog.appendChild(line);
  telemetryLog.scrollTop = telemetryLog.scrollHeight;
}

function selectMovie(id) {
  selectedId = id;
  const item = catalog.find((m) => m.id === id);
  if (!item) return;

  heroBackdrop.style.backgroundImage = `url("${item.poster}")`;
  heroTitle.textContent = item.title;
  heroSubtitle.textContent = `${item.year} • ${item.duration} • Rated ${item.rating} • ${item.subtitle}`;
  heroDesc.textContent = item.description;

  heroBadges.innerHTML = '';
  for (const badge of item.badges) {
    const span = document.createElement('span');
    span.className = `badge-chip ${badge.includes('DRM') ? 'is-drm' : ''}`;
    span.textContent = badge;
    heroBadges.appendChild(span);
  }

  watchTamperedBtn.style.display = item.drmType === 'widevine' ? 'inline-flex' : 'none';

  document.querySelectorAll('.title-card').forEach((card) => {
    card.classList.toggle('is-selected', card.dataset.id === id);
  });
}

function renderCatalog() {
  catalogGrid.innerHTML = '';
  for (const item of catalog) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `title-card ${item.id === selectedId ? 'is-selected' : ''}`;
    btn.dataset.id = item.id;

    const badgesHtml = item.badges
      .map((b) => `<span class="badge-chip ${b.includes('DRM') ? 'is-drm' : ''}">${b}</span>`)
      .join('');

    btn.innerHTML = `
      <div class="card-badges">${badgesHtml}</div>
      <h3 class="card-title">${item.title}</h3>
      <p class="card-sub">${item.subtitle}</p>
    `;
    btn.addEventListener('click', () => selectMovie(item.id));
    catalogGrid.appendChild(btn);
  }
}

async function startPlayback(simulateTamperedJwt = false) {
  if (!selectedId) return;

  browseView.classList.add('hidden');
  theaterView.classList.remove('hidden');
  theaterView.setAttribute('aria-hidden', 'false');
  telemetryLog.innerHTML = '';
  telemetryStatus.textContent = 'Requesting Entitlement...';
  drmPill.className = 'drm-pill';
  drmPill.textContent = 'INITIALIZING';

  if (activePlayer) {
    activePlayer.destroy();
    activePlayer = null;
  }

  appendLog(`POST /api/auth/entitlement { movieId: "${selectedId}" }`);
  const res = await fetch('/api/auth/entitlement', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ movieId: selectedId }),
  });
  const data = await res.json();
  if (!res.ok) {
    appendLog(`Entitlement failed: ${data.error}`, 'error');
    telemetryStatus.textContent = 'Denied';
    return;
  }

  theaterTitle.textContent = data.movie.title;
  appendLog(
    `Entitlement granted: jti=${data.claims.jti} exp=${data.claims.exp} policy=${JSON.stringify(data.claims.policy)}`,
    'ok'
  );

  let drmOptions = data.drm;
  if (drmOptions) {
    const activeToken = simulateTamperedJwt ? `${data.token}tampered` : data.token;
    if (simulateTamperedJwt) {
      appendLog('Simulating tampered JWT on license request (expecting 401 from /api/drm/widevine-proxy)', 'error');
    }
    drmOptions = {
      ...drmOptions,
      token: activeToken,
      onLicenseRequest: async (system, info) => {
        appendLog(`EME License Request -> system=${system} uri=${info.uri}`);
        return { 'X-Client-Platform': 'streamvault-web' };
      },
    };
  } else {
    drmPill.textContent = 'CLEAR STREAM';
    telemetryStatus.textContent = 'Playing Clear Stream';
  }

  activePlayer = new window.ExtPlayer('#player-mount', {
    src: data.movie.manifestUrl,
    poster: data.movie.poster,
    title: data.movie.title,
    theme: 'cinema',
    autoplay: true,
    muted: true,
    drm: drmOptions,
  });

  activePlayer.on('drmstatus', (ev) => {
    appendLog(
      `event drmstatus -> status=${ev.status}${ev.system ? ` system=${ev.system}` : ''}${ev.code ? ` code=${ev.code}` : ''}${ev.message ? ` msg=${ev.message}` : ''}`,
      ev.status === 'authorized' ? 'ok' : ev.status === 'failed' || ev.status === 'unsupported' ? 'error' : 'info'
    );
    if (ev.status === 'authorized') {
      drmPill.className = 'drm-pill is-authorized';
      drmPill.textContent = `${(ev.system || 'DRM').toUpperCase()} AUTHORIZED`;
      telemetryStatus.textContent = 'License Authorized';
    } else if (ev.status === 'requesting') {
      drmPill.textContent = 'REQUESTING LICENSE';
      telemetryStatus.textContent = 'Exchanging License...';
    } else if (ev.status === 'failed' || ev.status === 'unsupported') {
      drmPill.className = 'drm-pill is-failed';
      drmPill.textContent = 'DRM FAILED';
      telemetryStatus.textContent = 'License Rejected';
    }
  });

  activePlayer.on('ready', () => {
    appendLog('Player ready: manifest parsed and media attached.', 'ok');
  });

  activePlayer.on('error', ({ error }) => {
    appendLog(`Player error: ${error?.message || String(error)}`, 'error');
  });
}

function exitTheater() {
  if (activePlayer) {
    activePlayer.destroy();
    activePlayer = null;
  }
  theaterView.classList.add('hidden');
  theaterView.setAttribute('aria-hidden', 'true');
  browseView.classList.remove('hidden');
}

watchBtn.addEventListener('click', () => startPlayback(false));
watchTamperedBtn.addEventListener('click', () => startPlayback(true));
backBtn.addEventListener('click', exitTheater);

async function bootstrap() {
  const res = await fetch('/api/catalog');
  const data = await res.json();
  document.getElementById('user-name').textContent = data.user.name;
  document.getElementById('user-plan').textContent = data.user.plan;
  catalog = data.items;
  renderCatalog();
  if (catalog.length > 0) {
    selectMovie(catalog[0].id);
  }
}

bootstrap();
