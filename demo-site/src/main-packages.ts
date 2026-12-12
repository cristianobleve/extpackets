import './site.css';
import { SUITE_PACKAGES_META } from './packages-meta';
import { renderSiteChrome } from './shared';

export function mountPage(): void {
  renderSiteChrome('packages');

  const grid = document.getElementById('all-packages-grid');
  if (!grid) return;

  grid.innerHTML = SUITE_PACKAGES_META.map((pkg) => `
    <article class="pkg-dir-item">
      <div class="pkg-dir-top">
        <span class="pkg-dir-icon" style="color: ${pkg.accent};">${pkg.logoSvg}</span>
        <span class="pkg-dir-npm">${pkg.pkg}</span>
      </div>
      <h2 class="pkg-dir-title">${pkg.title}</h2>
      <p class="pkg-dir-desc">${pkg.summary}</p>
      <div class="pkg-dir-actions">
        <a href="${pkg.href}" class="btn btn-sm btn-primary">Open Demo</a>
        <a href="/docs?pkg=${pkg.id}" class="btn btn-sm">Docs</a>
      </div>
    </article>
  `).join('');
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
