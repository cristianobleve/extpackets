import './site.css';
import { SUITE_PACKAGES_META, getPackageMeta } from './packages-meta';
import { PACKAGE_DOCS, DocRow, formatPackageMarkdown } from './docs-data';
import { renderSiteChrome, registerPageCleanup } from './shared';

function highlightCode(raw: string): string {
  const escaped = raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return escaped.replace(
    /(\/\/[^\n]*|#[^\n]*)|('[^'\n]*'|"[^"\n]*")|(&lt;\/?[a-zA-Z0-9-]+)|(\b(?:import|from|const|let|await|new|true|false|null|undefined|npx|npm|install)\b)|(\b[a-zA-Z0-9_]+(?=:))/g,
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

export function mountPage(): void {
  const params = new URLSearchParams(window.location.search);
  let activePkgId = params.get('pkg') || 'player';
  if (!PACKAGE_DOCS[activePkgId]) activePkgId = 'player';

  const applyAccent = (pkgId: string) => {
    const meta = getPackageMeta(pkgId);
    if (meta) {
      document.documentElement.style.setProperty('--accent', meta.accent);
      document.documentElement.style.setProperty('--accent-hover', meta.accentHover);
    }
  };

  renderSiteChrome('docs');
  applyAccent(activePkgId);

  const sidebar = document.getElementById('docs-sidebar');
  const bodyEl = document.getElementById('docs-body');
  const searchEl = document.getElementById('docs-search-input') as HTMLInputElement | null;
  const minisiteBtn = document.getElementById('docs-open-minisite') as HTMLAnchorElement | null;
  const aiWrap = document.getElementById('ai-split-wrap');
  const aiCopyBtn = document.getElementById('ai-copy-page-btn');
  const aiToggleBtn = document.getElementById('ai-menu-toggle-btn');
  const aiMenu = document.getElementById('ai-dropdown-menu');
  const aiItemCopyMd = document.getElementById('ai-item-copy-md');
  const aiItemPkgMd = document.getElementById('ai-item-pkg-md') as HTMLAnchorElement | null;
  const aiItemCopySkill = document.getElementById('ai-item-copy-skill');

  const closeAiMenu = () => {
    aiWrap?.classList.remove('is-open');
    aiToggleBtn?.setAttribute('aria-expanded', 'false');
  };

  const copyActiveMarkdown = async (btnEl?: HTMLElement | null) => {
    const md = formatPackageMarkdown(activePkgId);
    await navigator.clipboard?.writeText(md);
    if (btnEl) {
      const span = btnEl.querySelector('span');
      if (span) {
        const orig = span.textContent;
        span.textContent = 'Copied';
        window.setTimeout(() => {
          span.textContent = orig;
        }, 1500);
      }
    }
  };

  aiToggleBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = aiWrap?.classList.toggle('is-open') || false;
    aiToggleBtn.setAttribute('aria-expanded', String(isOpen));
  });

  aiCopyBtn?.addEventListener('click', () => copyActiveMarkdown(aiCopyBtn));
  aiItemCopyMd?.addEventListener('click', async () => {
    await copyActiveMarkdown(aiCopyBtn);
    closeAiMenu();
  });

  aiItemCopySkill?.addEventListener('click', async () => {
    await navigator.clipboard?.writeText('npx skills add cristianobleve/extpackets');
    const titleEl = aiItemCopySkill.querySelector('.ai-dropdown-title');
    if (titleEl) {
      titleEl.textContent = 'Copied skill command';
      window.setTimeout(() => {
        titleEl.textContent = 'Copy Skill install command';
      }, 1600);
    }
    window.setTimeout(closeAiMenu, 450);
  });

  const onDocClick = (e: MouseEvent) => {
    if (aiWrap && !aiWrap.contains(e.target as Node)) {
      closeAiMenu();
    }
  };
  const onDocKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') closeAiMenu();
  };
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onDocKeydown);

  const renderTable = (rows: DocRow[], filter: string): string => {
    const filtered = filter
      ? rows.filter((r) =>
          `${r.name} ${r.type} ${r.desc}`.toLowerCase().includes(filter)
        )
      : rows;

    if (!filtered.length) {
      return '<p class="docs-section-sub" style="margin: 0;">No matching attributes in this section.</p>';
    }

    return `
      <div class="docs-table-wrap">
        <table class="docs-table">
          <thead>
            <tr>
              <th>Attribute / Name</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map(
                (r) => `
              <tr>
                <td><code class="docs-code-inline">${r.name}</code></td>
                <td class="docs-type-cell">${r.type}</td>
                <td><code class="docs-code-inline">${r.def}</code></td>
                <td>${r.desc}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  };

  const renderDocs = () => {
    const meta = getPackageMeta(activePkgId) || SUITE_PACKAGES_META[0];
    const doc = PACKAGE_DOCS[activePkgId] || PACKAGE_DOCS.player;
    const filter = (searchEl?.value || '').trim().toLowerCase();

    applyAccent(activePkgId);
    if (minisiteBtn) {
      minisiteBtn.href = meta.href;
      minisiteBtn.textContent = `Open ${meta.title} Minisite`;
    }
    if (aiItemPkgMd) {
      aiItemPkgMd.href = `/docs/${meta.id}.md`;
    }

    if (sidebar) {
      sidebar.innerHTML = SUITE_PACKAGES_META.map(
        (p) => `
        <button
          type="button"
          class="docs-nav-btn"
          data-doc-pkg="${p.id}"
          style="--pkg-accent: ${p.accent};"
          ${p.id === activePkgId ? 'aria-current="page"' : ''}
        >
          <span class="docs-nav-logo" style="color: ${p.accent};">${p.logoSvg}</span>
          <span>${p.title}</span>
        </button>
      `
      ).join('');

      sidebar.querySelectorAll<HTMLButtonElement>('[data-doc-pkg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activePkgId = btn.dataset.docPkg || 'player';
          const url = new URL(window.location.href);
          url.searchParams.set('pkg', activePkgId);
          window.history.replaceState({}, '', url.pathname + url.search);
          renderDocs();
        });
      });
    }

    if (!bodyEl) return;

    bodyEl.innerHTML = `
      <section class="docs-section-card" style="border-color: ${meta.accent};">
        <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;">
          <div>
            <div class="editorial-pkg-mark" style="color: ${meta.accent}; margin-bottom: 0.45rem;">
              ${meta.logoSvg}
              <span>${meta.pkg}</span>
            </div>
            <h2 class="docs-section-title" style="font-size: 1.55rem;">${meta.title} Reference</h2>
            <p class="docs-section-sub" style="margin-bottom: 0;">${meta.summary}</p>
          </div>
          <div class="btn-group">
            <button type="button" class="btn btn-primary" id="copy-doc-install">Copy install</button>
            <a href="https://github.com/cristianobleve/extpackets/tree/main/packets/${meta.id}" target="_blank" rel="noopener noreferrer" class="btn">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>
              <span>GitHub</span>
            </a>
            <a href="https://www.npmjs.com/package/${meta.pkg}" target="_blank" rel="noopener noreferrer" class="btn">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M1.763 0C.786 0 0 .786 0 1.763v20.474C0 23.214.786 24 1.763 24h20.474c.977 0 1.763-.786 1.763-1.763V1.763C24 .786 23.214 0 22.237 0zM5.13 5.323l13.837.019-.009 13.836h-3.464l.01-10.382h-3.456L12.04 19.17H5.113z"/></svg>
              <span>npm</span>
            </a>
          </div>
        </div>
        <pre class="code-well" style="margin-top: 1rem;" id="doc-install-code">${highlightCode(doc.install)}</pre>
      </section>

      <section class="docs-section-card">
        <h3 class="docs-section-title">Quick Start (ESM / TypeScript &amp; CDN)</h3>
        <p class="docs-section-sub">Use via npm bundler or standalone browser script.</p>
        <div class="docs-code-grid">
          <div>
            <div class="code-well-head"><span>ES Modules / TypeScript</span></div>
            <div class="code-box-wrap">
              <pre class="code-well" id="doc-esm-code">${highlightCode(doc.esm)}</pre>
              <button type="button" class="code-copy-fab" data-copy-id="doc-esm-code" aria-label="Copy ES Modules snippet">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <span>Copy</span>
              </button>
            </div>
          </div>
          <div>
            <div class="code-well-head"><span>${activePkgId === 'transcoder' ? 'CLI Usage' : 'CDN / HTML'}</span></div>
            <div class="code-box-wrap">
              <pre class="code-well" id="doc-cdn-code">${highlightCode(doc.cdn)}</pre>
              <button type="button" class="code-copy-fab" data-copy-id="doc-cdn-code" aria-label="Copy CDN or CLI snippet">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <span>Copy</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="docs-section-card">
        <h3 class="docs-section-title">Options &amp; Attributes</h3>
        <p class="docs-section-sub">Top-level configuration properties accepted by ${meta.title}.</p>
        ${renderTable(doc.options, filter)}
      </section>

      ${
        doc.nestedRows
          ? `
        <section class="docs-section-card">
          <h3 class="docs-section-title">${doc.nestedTitle}</h3>
          <p class="docs-section-sub">${doc.nestedDesc}</p>
          ${renderTable(doc.nestedRows, filter)}
        </section>`
          : doc.nestedLinks?.length || doc.nestedLink
            ? `
        <section class="docs-section-card">
          <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1.25rem;">
            <div style="max-width: 58ch;">
              <h3 class="docs-section-title">${doc.nestedTitle}</h3>
              <p class="docs-section-sub" style="margin-bottom: 0;">${doc.nestedDesc}</p>
            </div>
            <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem;">
              ${(doc.nestedLinks?.length ? doc.nestedLinks : doc.nestedLink ? [{ ...doc.nestedLink, primary: true }] : [])
                .map((link) => `<a href="${link.href}" class="btn${link.primary ? ' btn-primary' : ''}">${link.label}</a>`)
                .join('')}
            </div>
          </div>
        </section>`
            : ''
      }

      <section class="docs-section-card">
        <h3 class="docs-section-title">Methods &amp; API</h3>
        <p class="docs-section-sub">Public instance methods exposed by ${meta.title}.</p>
        ${renderTable(doc.methods, filter)}
      </section>
    `;

    const copyBtn = document.getElementById('copy-doc-install');
    const installEl = document.getElementById('doc-install-code');
    if (copyBtn && installEl) {
      copyBtn.addEventListener('click', async () => {
        await navigator.clipboard?.writeText(installEl.textContent || '');
        copyBtn.textContent = 'Copied';
        window.setTimeout(() => {
          copyBtn.textContent = 'Copy install';
        }, 1500);
      });
    }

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
  };

  searchEl?.addEventListener('input', renderDocs);
  renderDocs();

  void aiMenu;
  registerPageCleanup(() => {
    document.removeEventListener('click', onDocClick);
    document.removeEventListener('keydown', onDocKeydown);
    document.documentElement.style.removeProperty('--accent');
    document.documentElement.style.removeProperty('--accent-hover');
  });
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
