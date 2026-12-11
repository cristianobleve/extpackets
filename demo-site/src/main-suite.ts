import './site.css';
import { PlayerCore } from '@cristianobleve/player';
import { SUITE_PACKAGES_META } from './packages-meta';
import { LOCAL_MEDIA, renderSiteChrome, registerPageCleanup } from './shared';

const ARROW_RIGHT_SVG = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/></svg>`;

export function mountPage(): void {
  renderSiteChrome('index');

  let bgPlayer: PlayerCore | null = null;
  if (document.getElementById('suite-hero-bg-player')) {
    bgPlayer = new PlayerCore('#suite-hero-bg-player', {
      src: LOCAL_MEDIA.coding,
      preset: 'background',
      autoplay: true,
      loop: true,
      muted: true,
    });
  }

  const stackEl = document.getElementById('editorial-stack');
  if (stackEl) {
    stackEl.innerHTML = SUITE_PACKAGES_META.map((pkg, idx) => {
      const reversedClass = idx % 2 === 1 ? ' is-reversed' : '';
      const highlights = pkg.highlights.map((h) => `<li>${h}</li>`).join('');
      return `
        <article class="editorial-row${reversedClass}">
          <div class="editorial-copy">
            <div class="editorial-pkg-mark" style="color: ${pkg.accent};">
              ${pkg.logoSvg}
              <span>${pkg.pkg}</span>
            </div>
            <h2 class="editorial-title">${pkg.headline}</h2>
            <p class="editorial-desc">${pkg.summary}</p>
            <ul class="editorial-highlights">${highlights}</ul>
            <a href="${pkg.href}" class="btn" style="border-color: ${pkg.accent};">Explore ${pkg.title}</a>
          </div>
          <div class="editorial-visual">
            <div class="code-well" style="border-color: ${pkg.accent};">${pkg.snippet}</div>
          </div>
        </article>
      `;
    }).join('');
  }

  const rectGrid = document.getElementById('pkg-rect-grid');
  if (rectGrid) {
    rectGrid.innerHTML = SUITE_PACKAGES_META.map((pkg) => `
      <a href="${pkg.href}" class="pkg-rect-card" style="--pkg-accent: ${pkg.accent};">
        <span class="pkg-rect-left">
          <span class="pkg-rect-logo" aria-hidden="true">${pkg.logoSvg}</span>
          <span class="pkg-rect-name">${pkg.title}</span>
        </span>
        <span class="pkg-rect-arrow" aria-hidden="true">${ARROW_RIGHT_SVG}</span>
      </a>
    `).join('');
  }

  registerPageCleanup(() => {
    bgPlayer?.destroy();
  });
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
