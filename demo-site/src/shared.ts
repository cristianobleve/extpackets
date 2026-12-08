import Play from 'reicon/icons/Play';

const VIDEO_URL = import.meta.env.DEV
  ? '/local-media/try/mp4/View_From_A_Blue_Moon_Trailer-1080p.mp4'
  : 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-1080p.mp4';

const AUDIO_BASE = import.meta.env.DEV
  ? '/local-media/try/mp4'
  : 'https://cdn.cristianobleve.com/video/try/mp4';

export const LOCAL_MEDIA = {
  trailer: VIDEO_URL,
  trailerPoster: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg',
  ambient: VIDEO_URL,
  audioOdyssey: `${AUDIO_BASE}/The Odyssey (Trailer Music).mp3`,
  audioSample: `${AUDIO_BASE}/sample.mp3`,
  hlsMux: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  youtubeDemo: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
  vimeoDemo: 'https://vimeo.com/76979871',
};

export type SitePageId = 'index' | 'casi-duso' | 'audio-ambient' | 'integrazione' | 'builder';

const ROUTES: { id: SitePageId; path: string }[] = [
  { id: 'index', path: '/' },
  { id: 'casi-duso', path: '/use-cases' },
  { id: 'audio-ambient', path: '/audio-ambient' },
  { id: 'integrazione', path: '/integration' },
  { id: 'builder', path: '/builder' },
];

const pageHtmlCache = new Map<string, { title: string; mainHtml: string; flushTop: boolean; pageId: SitePageId }>();

function getPageIdFromPath(pathname: string): SitePageId {
  const clean = pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
  if (clean === '/use-cases' || clean.includes('casi-duso')) return 'casi-duso';
  if (clean === '/audio-ambient') return 'audio-ambient';
  if (clean === '/integration' || clean.includes('integrazione')) return 'integrazione';
  if (clean === '/builder') return 'builder';
  return 'index';
}

let activeCleanup: (() => void) | null = null;

export function registerPageCleanup(fn: () => void): void {
  activeCleanup = fn;
}

async function initPageScript(pageId: SitePageId): Promise<void> {
  if (activeCleanup) {
    try {
      activeCleanup();
    } catch (_) {}
    activeCleanup = null;
  }

  document.body.dataset.spaNavigating = '1';
  if (pageId === 'index') {
    const mod = await import('./main-index');
    mod.mountPage?.();
  } else if (pageId === 'casi-duso') {
    const mod = await import('./main-casi');
    mod.mountPage?.();
  } else if (pageId === 'audio-ambient') {
    const mod = await import('./main-audio');
    mod.mountPage?.();
  } else if (pageId === 'integrazione') {
    const mod = await import('./main-integrazione');
    mod.mountPage?.();
  } else if (pageId === 'builder') {
    const mod = await import('./main-builder');
    mod.mountPage?.();
  }
  delete document.body.dataset.spaNavigating;
}

async function prefetchAllPages(): Promise<void> {
  for (const route of ROUTES) {
    const url = new URL(route.path, window.location.origin).href;
    if (pageHtmlCache.has(url)) continue;
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const mainEl = doc.querySelector('main');
      if (mainEl) {
        pageHtmlCache.set(url, {
          title: doc.title,
          mainHtml: mainEl.innerHTML,
          flushTop: mainEl.classList.contains('is-flush-top'),
          pageId: getPageIdFromPath(route.path),
        });
      }
    } catch (_) {}
  }
}

let routerBound = false;

function bindFastRouter(): void {
  if (routerBound) return;
  routerBound = true;

  const navigate = async (href: string, push = true) => {
    const targetUrl = new URL(href, window.location.origin);
    const cacheKey = targetUrl.origin + (targetUrl.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/');
    let cached = pageHtmlCache.get(cacheKey);

    if (!cached) {
      try {
        const res = await fetch(targetUrl.href);
        if (!res.ok) {
          window.location.href = targetUrl.href;
          return;
        }
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const mainEl = doc.querySelector('main');
        if (!mainEl) {
          window.location.href = targetUrl.href;
          return;
        }
        cached = {
          title: doc.title,
          mainHtml: mainEl.innerHTML,
          flushTop: mainEl.classList.contains('is-flush-top'),
          pageId: getPageIdFromPath(targetUrl.pathname),
        };
        pageHtmlCache.set(cacheKey, cached);
      } catch (_) {
        window.location.href = targetUrl.href;
        return;
      }
    }

    const currentMain = document.querySelector('main');
    if (!currentMain) return;

    document.title = cached.title;
    currentMain.className = cached.flushTop ? 'is-flush-top' : '';
    if (cached.pageId === 'builder') currentMain.classList.add('site-shell');
    currentMain.innerHTML = cached.mainHtml;
    currentMain.classList.remove('is-page-entering');
    void currentMain.offsetWidth;
    currentMain.classList.add('is-page-entering');

    if (push) {
      window.history.pushState({ url: cacheKey }, '', cacheKey);
    }

    updateActiveNav(cached.pageId);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    await initPageScript(cached.pageId);
  };

  document.addEventListener('click', (e) => {
    const anchor = (e.target as HTMLElement).closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    if (anchor.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = anchor.getAttribute('href') || '';
    if (!href.startsWith('/')) return;
    e.preventDefault();
    navigate(anchor.href, true);
  });

  window.addEventListener('popstate', () => {
    navigate(window.location.href, false);
  });

  const curMain = document.querySelector('main');
  if (curMain) {
    const curKey = window.location.origin + (window.location.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/');
    pageHtmlCache.set(curKey, {
      title: document.title,
      mainHtml: curMain.innerHTML,
      flushTop: curMain.classList.contains('is-flush-top'),
      pageId: getPageIdFromPath(window.location.pathname),
    });
  }
  window.setTimeout(() => {
    prefetchAllPages();
  }, 400);
}

function updateActiveNav(activePage: SitePageId): void {
  document.querySelectorAll<HTMLAnchorElement>('.site-nav a').forEach((a) => {
    const page = getPageIdFromPath(a.getAttribute('href') || '');
    if (page === activePage) {
      a.setAttribute('aria-current', 'page');
    } else {
      a.removeAttribute('aria-current');
    }
  });
}

function setupScrollReveal(): void {
  if (typeof IntersectionObserver === 'undefined') return;
  const targets = document.querySelectorAll<HTMLElement>('.spec-cell, .split-layout, .matrix-col, .shortcut-row, .cta-band');
  if (!targets.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove('reveal-pending');
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
  );

  targets.forEach((el, idx) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      el.classList.add('is-revealed');
    } else {
      el.style.transitionDelay = `${Math.min(idx * 45, 180)}ms`;
      el.classList.add('reveal-pending');
      observer.observe(el);
    }
  });
}

export function renderSiteChrome(activePage: SitePageId): void {
  const header = document.getElementById('site-header');
  if (header && !header.hasChildNodes()) {
    header.className = 'site-header';
    const iconSvg = Play.toSvg({ weight: 'Filled', size: 15, color: 'currentColor' });
    header.innerHTML = `
      <div class="site-header-inner">
        <a href="/" class="site-brand">
          ${iconSvg}
          <span>@cristianobleve/player</span>
        </a>
        <button type="button" class="nav-toggle-btn" aria-label="Toggle navigation" aria-expanded="false">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>
        </button>
        <nav class="site-nav" aria-label="Primary navigation">
          <a href="/" ${activePage === 'index' ? 'aria-current="page"' : ''}>Overview</a>
          <a href="/use-cases" ${activePage === 'casi-duso' ? 'aria-current="page"' : ''}>Use Cases</a>
          <a href="/audio-ambient" ${activePage === 'audio-ambient' ? 'aria-current="page"' : ''}>Audio &amp; Ambient</a>
          <a href="/integration" ${activePage === 'integrazione' ? 'aria-current="page"' : ''}>Integration</a>
          <a href="/builder" ${activePage === 'builder' ? 'aria-current="page"' : ''}>Builder</a>
        </nav>
      </div>
    `;

    const toggleBtn = header.querySelector<HTMLButtonElement>('.nav-toggle-btn');
    const nav = header.querySelector<HTMLElement>('.site-nav');
    if (toggleBtn && nav) {
      toggleBtn.addEventListener('click', () => {
        const isOpen = header.classList.toggle('is-nav-open');
        toggleBtn.setAttribute('aria-expanded', String(isOpen));
      });
      nav.addEventListener('click', () => {
        header.classList.remove('is-nav-open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
    }
  } else {
    updateActiveNav(activePage);
  }

  const footer = document.getElementById('site-footer');
  if (footer && !footer.hasChildNodes()) {
    footer.className = 'site-footer';
    footer.innerHTML = `
      <div class="site-shell site-footer-inner">
        <a href="/integration" class="footer-brand-link">
          <span class="footer-scope">@cristianobleve/</span><span class="footer-pkg">player</span>
        </a>
        <div class="footer-links" aria-label="Package links">
          <a href="https://github.com/cristianobleve/extpackets/tree/main/packets/player" target="_blank" rel="noopener noreferrer" class="footer-icon-link" aria-label="GitHub Repository">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>
          </a>
          <a href="https://www.npmjs.com/package/@cristianobleve/player" target="_blank" rel="noopener noreferrer" class="footer-icon-link" aria-label="npm Package">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M1.763 0C.786 0 0 .786 0 1.763v20.474C0 23.214.786 24 1.763 24h20.474c.977 0 1.763-.786 1.763-1.763V1.763C24 .786 23.214 0 22.237 0zM5.13 5.323l13.837.019-.009 13.836h-3.464l.01-10.382h-3.456L12.04 19.17H5.113z"/></svg>
          </a>
        </div>
        <p class="footer-legal">
          &copy; 2026 <a href="https://cristianobleve.com" target="_blank" rel="noopener noreferrer" class="footer-author-link">Cristiano Bleve</a>. All rights reserved. Released as open-source software (MIT License).
        </p>
      </div>
    `;
  }

  bindFastRouter();
  setupScrollReveal();
}
