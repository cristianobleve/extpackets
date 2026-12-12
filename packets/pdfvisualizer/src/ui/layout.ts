import { ExtPDFConfig, DocumentIntelligence } from '../types';
import { ICONS } from './icons';

export class UILayout {
  private root: HTMLElement;
  private config: ExtPDFConfig;

  public headerEl!: HTMLElement | null;
  public toolbarEl!: HTMLElement;
  public thumbnailsPanelEl!: HTMLElement;
  public viewportEl!: HTMLElement;
  public inspectorEl!: HTMLElement | null;
  public docTitleEl!: HTMLElement;
  public pageInputEl!: HTMLInputElement;
  public pageTotalEl!: HTMLElement;
  public zoomValue: string = 'fit-width';
  public searchInputEl!: HTMLInputElement;
  public searchMatchesEl!: HTMLElement;
  public activeTab: string = 'intelligence';
  public isIntelligenceMode: boolean = false;

  constructor(root: HTMLElement, config: ExtPDFConfig) {
    this.root = root;
    this.config = config;
    this.build();
  }

  private build(): void {
    this.root.classList.add('ext-pdf-root');
    this.root.setAttribute('data-theme', this.config.theme || 'studio-dark');
    this.root.setAttribute('data-user-active', 'true');

    const brand = this.config.branding || {};
    const labels = this.config.i18n?.labels || {};
    const viewer = this.config.features?.viewer || {};
    const showThumbs = viewer.showThumbnails !== false;
    const showTitle = viewer.showTitle !== false;
    const showSearch = viewer.enableSearch !== false;
    const showPageNav = viewer.showPageNav !== false;
    const showRotate = viewer.showRotate !== false;
    const showZoom = viewer.showZoomControls !== false;
    const showFullscreen = viewer.allowFullscreen !== false;
    const showTheme = viewer.showThemeToggle !== false;
    const showPrint = viewer.allowPrint !== false;
    const showDownload = viewer.allowDownload !== false;
    const hasMoreMenu = showRotate || showPrint || showTheme;

    this.isIntelligenceMode =
      this.config.mode === 'intelligence' ||
      Boolean(this.config.features?.analyzer?.enabled && this.config.mode !== 'reader');

    this.root.setAttribute('data-mode', this.isIntelligenceMode ? 'intelligence' : 'reader');

    const initialThumbsCollapsed = !this.config.sidebar?.defaultOpen;
    const isLight = (this.config.theme || 'studio-dark') === 'studio-light';

    this.root.innerHTML = `
      <div class="ext-pdf-body">
        <main class="ext-pdf-viewport" id="ext-pdf-viewport">
          <div class="ext-pdf-dropzone" id="ext-pdf-dropzone">
            <div class="ext-pdf-dropzone-icon">${ICONS.upload}</div>
            <div class="ext-pdf-dropzone-title">${labels.dropPrompt || 'Drop a PDF here or click to open'}</div>
            <div class="ext-pdf-dropzone-sub">Local rendering in your browser</div>
            <input type="file" id="ext-pdf-file-input" accept="application/pdf" style="display: none;" />
          </div>
        </main>

        ${showThumbs ? `
        <aside class="ext-pdf-thumbnails-panel ${initialThumbsCollapsed ? 'collapsed' : ''}" id="ext-pdf-thumbnails-panel" aria-label="Page thumbnails"></aside>
        ` : `<aside class="ext-pdf-thumbnails-panel collapsed" id="ext-pdf-thumbnails-panel" hidden></aside>`}

        ${this.isIntelligenceMode ? `
        <aside class="ext-pdf-inspector" id="ext-pdf-inspector" aria-label="Document analysis panel">
          <div class="ext-pdf-tabs">
            <button type="button" class="ext-pdf-tab-btn active" data-tab="intelligence">
              ${ICONS.intelligence} <span>Vault</span>
            </button>
            <button type="button" class="ext-pdf-tab-btn" data-tab="contacts">
              ${ICONS.mail} <span>Contacts</span> <span class="ext-pdf-tab-badge" id="badge-contacts">0</span>
            </button>
            <button type="button" class="ext-pdf-tab-btn" data-tab="links">
              ${ICONS.externalLink} <span>Links</span> <span class="ext-pdf-tab-badge" id="badge-links">0</span>
            </button>
            <button type="button" class="ext-pdf-tab-btn" data-tab="entities">
              ${ICONS.user} <span>Entities</span> <span class="ext-pdf-tab-badge" id="badge-entities">0</span>
            </button>
          </div>

          <div class="ext-pdf-inspector-content" id="ext-pdf-inspector-content">
            <div class="ext-pdf-loader">
              <div class="ext-pdf-spinner"></div>
              <span>${labels.loading || 'Loading document...'}</span>
            </div>
          </div>

          <footer class="ext-pdf-inspector-footer">
            <div class="ext-pdf-footer-btn-row">
              <button type="button" class="ext-pdf-panel-btn" id="ext-pdf-export-vcard" title="Export contacts as vCard">
                ${ICONS.user} <span>vCard</span>
              </button>
              <button type="button" class="ext-pdf-panel-btn" id="ext-pdf-export-csv" title="Export CSV">
                ${ICONS.document} <span>CSV</span>
              </button>
              <button type="button" class="ext-pdf-panel-btn ext-pdf-panel-btn-primary" id="ext-pdf-export-json" title="Export JSON">
                ${ICONS.download} <span>JSON</span>
              </button>
            </div>
          </footer>
        </aside>
        ` : ''}

        ${showTitle ? `
        <div class="ext-pdf-title-pill" id="ext-pdf-header">
          <span class="ext-pdf-doc-title" id="ext-pdf-title">${brand.title || 'PDF Document'}</span>
        </div>
        ` : ''}

        ${showSearch ? `
        <div class="ext-pdf-search-popover" id="ext-pdf-search-popover" aria-hidden="true">
          <span class="ext-pdf-search-icon">${ICONS.search}</span>
          <input type="text" class="ext-pdf-search-input" id="ext-pdf-search-input" placeholder="${labels.searchPlaceholder || 'Search document...'}" autocomplete="off" />
          <span class="ext-pdf-search-matches" id="ext-pdf-search-matches"></span>
          <button type="button" class="ext-pdf-dock-btn ext-pdf-dock-btn-sm" id="ext-pdf-btn-search-prev" title="Previous match" aria-label="Previous match">
            ${ICONS.chevronLeft}
          </button>
          <button type="button" class="ext-pdf-dock-btn ext-pdf-dock-btn-sm" id="ext-pdf-btn-search-next" title="Next match" aria-label="Next match">
            ${ICONS.chevronRight}
          </button>
          <button type="button" class="ext-pdf-dock-btn ext-pdf-dock-btn-sm" id="ext-pdf-btn-search-close" title="Close search" aria-label="Close search">
            ${ICONS.close}
          </button>
        </div>
        ` : ''}

        <div class="ext-pdf-toolbar ext-pdf-dock" role="toolbar" aria-label="PDF controls">
          ${showThumbs ? `
            <div class="ext-pdf-dock-group">
              <button type="button" class="ext-pdf-dock-btn ${!initialThumbsCollapsed ? 'active' : ''}" id="ext-pdf-btn-toggle-thumbs" title="Page thumbnails" aria-label="Page thumbnails" aria-pressed="${!initialThumbsCollapsed}">
                ${ICONS.sidebar}
              </button>
            </div>
          ` : ''}

          ${showPageNav ? `
            ${showThumbs ? '<div class="ext-pdf-divider"></div>' : ''}
            <div class="ext-pdf-dock-group ext-pdf-dock-page-group">
              <button type="button" class="ext-pdf-dock-btn" id="ext-pdf-btn-prev" title="Previous page" aria-label="Previous page">
                ${ICONS.chevronLeft}
              </button>
              <label class="ext-pdf-page-nav" aria-label="Page number">
                <input type="number" min="1" value="1" class="ext-pdf-page-input" id="ext-pdf-page-input" inputmode="numeric" />
                <span class="ext-pdf-page-sep">/</span>
                <span class="ext-pdf-page-total" id="ext-pdf-page-total">1</span>
              </label>
              <button type="button" class="ext-pdf-dock-btn" id="ext-pdf-btn-next" title="Next page" aria-label="Next page">
                ${ICONS.chevronRight}
              </button>
            </div>
          ` : ''}

          ${showZoom ? `
            ${(showThumbs || showPageNav) ? '<div class="ext-pdf-divider"></div>' : ''}
            <div class="ext-pdf-dock-group ext-pdf-dock-zoom-group">
              <button type="button" class="ext-pdf-dock-btn" id="ext-pdf-btn-zoom-out" title="Zoom out" aria-label="Zoom out">
                ${ICONS.minus}
              </button>
              <div class="ext-pdf-custom-select" id="ext-pdf-zoom-dropdown">
                <button type="button" class="ext-pdf-custom-select-trigger" id="ext-pdf-zoom-trigger" aria-haspopup="listbox" aria-expanded="false" title="Zoom level">
                  <span id="ext-pdf-zoom-label">Fit</span>
                </button>
                <div class="ext-pdf-custom-select-menu" id="ext-pdf-zoom-menu" role="listbox">
                  <button type="button" class="ext-pdf-custom-option active" data-value="fit-width" data-label="Fit">Fit Width</button>
                  <button type="button" class="ext-pdf-custom-option" data-value="fit-page" data-label="Page">Fit Page</button>
                  <div class="ext-pdf-menu-sep"></div>
                  <button type="button" class="ext-pdf-custom-option" data-value="0.75" data-label="75%">75%</button>
                  <button type="button" class="ext-pdf-custom-option" data-value="1.0" data-label="100%">100%</button>
                  <button type="button" class="ext-pdf-custom-option" data-value="1.25" data-label="125%">125%</button>
                  <button type="button" class="ext-pdf-custom-option" data-value="1.5" data-label="150%">150%</button>
                  <button type="button" class="ext-pdf-custom-option" data-value="2.0" data-label="200%">200%</button>
                </div>
              </div>
              <button type="button" class="ext-pdf-dock-btn" id="ext-pdf-btn-zoom-in" title="Zoom in" aria-label="Zoom in">
                ${ICONS.plus}
              </button>
            </div>
          ` : ''}

          ${(showSearch || showDownload || showFullscreen || hasMoreMenu || this.isIntelligenceMode) ? `
            <div class="ext-pdf-divider"></div>
            <div class="ext-pdf-dock-group">
              ${showSearch ? `
                <button type="button" class="ext-pdf-dock-btn" id="ext-pdf-btn-search-toggle" title="Search document" aria-label="Search document" aria-expanded="false">
                  ${ICONS.search}
                </button>
              ` : ''}
              ${showDownload ? `
                <button type="button" class="ext-pdf-dock-btn" id="ext-pdf-btn-download" title="Download PDF" aria-label="Download PDF">
                  ${ICONS.download}
                </button>
              ` : ''}
              ${showFullscreen ? `
                <button type="button" class="ext-pdf-dock-btn" id="ext-pdf-btn-fullscreen" title="Enter fullscreen" aria-label="Enter fullscreen">
                  ${ICONS.fullscreen}
                </button>
              ` : ''}
              ${this.isIntelligenceMode ? `
                <button type="button" class="ext-pdf-dock-btn active" id="ext-pdf-btn-toggle-inspector" title="Analysis panel" aria-label="Analysis panel" aria-pressed="true">
                  ${ICONS.intelligence}
                </button>
              ` : ''}
              ${hasMoreMenu ? `
                <div class="ext-pdf-custom-select" id="ext-pdf-more-dropdown">
                  <button type="button" class="ext-pdf-dock-btn" id="ext-pdf-btn-more" title="More options" aria-label="More options" aria-haspopup="menu" aria-expanded="false">
                    ${ICONS.ellipsis}
                  </button>
                  <div class="ext-pdf-custom-select-menu ext-pdf-more-menu" id="ext-pdf-more-menu" role="menu">
                    ${showRotate ? `
                      <button type="button" class="ext-pdf-menu-action" id="ext-pdf-btn-rotate" role="menuitem">
                        <span class="ext-pdf-menu-action-icon">${ICONS.rotate}</span>
                        <span>Rotate page</span>
                      </button>
                    ` : ''}
                    ${showPrint ? `
                      <button type="button" class="ext-pdf-menu-action" id="ext-pdf-btn-print" role="menuitem">
                        <span class="ext-pdf-menu-action-icon">${ICONS.print}</span>
                        <span>Print</span>
                      </button>
                    ` : ''}
                    ${(showRotate || showPrint) && showTheme ? '<div class="ext-pdf-menu-sep"></div>' : ''}
                    ${showTheme ? `
                      <button type="button" class="ext-pdf-menu-action" id="ext-pdf-btn-theme" role="menuitem">
                        <span class="ext-pdf-menu-action-icon" id="ext-pdf-theme-icon">${isLight ? ICONS.moon : ICONS.sun}</span>
                        <span id="ext-pdf-theme-label">${isLight ? 'Dark appearance' : 'Light appearance'}</span>
                      </button>
                    ` : ''}
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;

    this.headerEl = this.root.querySelector('#ext-pdf-header');
    this.toolbarEl = this.root.querySelector('.ext-pdf-dock')!;
    this.thumbnailsPanelEl = this.root.querySelector('#ext-pdf-thumbnails-panel')!;
    this.viewportEl = this.root.querySelector('#ext-pdf-viewport')!;
    this.inspectorEl = this.root.querySelector('#ext-pdf-inspector');
    this.docTitleEl = this.root.querySelector('#ext-pdf-title')!;
    this.pageInputEl = this.root.querySelector('#ext-pdf-page-input')!;
    this.pageTotalEl = this.root.querySelector('#ext-pdf-page-total')!;
    this.searchInputEl = this.root.querySelector('#ext-pdf-search-input')!;
    this.searchMatchesEl = this.root.querySelector('#ext-pdf-search-matches')!;
  }

  /**
   * Render Inspector panels based on active tab
   */
  public renderInspector(intel: DocumentIntelligence, onJumpPage: (page: number) => void, onCopy: (text: string) => void): void {
    const badgeContacts = this.root.querySelector('#badge-contacts');
    const badgeLinks = this.root.querySelector('#badge-links');
    const badgeEntities = this.root.querySelector('#badge-entities');
    if (badgeContacts) badgeContacts.textContent = (intel.emails.length + intel.phones.length + intel.addresses.length).toString();
    if (badgeLinks) badgeLinks.textContent = intel.links.length.toString();
    if (badgeEntities) badgeEntities.textContent = (intel.entities.length + intel.financials.length).toString();

    const contentEl = this.root.querySelector('#ext-pdf-inspector-content');
    if (!contentEl) return;
    contentEl.innerHTML = '';

    if (this.activeTab === 'intelligence') {
      contentEl.innerHTML = this.buildOverviewTab(intel);
    } else if (this.activeTab === 'contacts') {
      contentEl.innerHTML = this.buildContactsTab(intel);
    } else if (this.activeTab === 'links') {
      contentEl.innerHTML = this.buildLinksTab(intel);
    } else if (this.activeTab === 'entities') {
      contentEl.innerHTML = this.buildEntitiesTab(intel);
    }

    contentEl.querySelectorAll('[data-jump-page]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const page = parseInt((el as HTMLElement).dataset.jumpPage || '1', 10);
        onJumpPage(page);
      });
    });

    contentEl.querySelectorAll('[data-copy-text]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const text = (el as HTMLElement).dataset.copyText || '';
        onCopy(text);
      });
    });
  }

  private buildOverviewTab(intel: DocumentIntelligence): string {
    const meta = intel.metadata;
    const stats = intel.stats;

    return `
      <div class="ext-pdf-vault-card">
        <div class="ext-pdf-vault-card-header">
          <div class="ext-pdf-vault-status">
            <div class="ext-pdf-vault-status-icon">${ICONS.shield}</div>
            <span>Document Summary</span>
          </div>
        </div>

        <div class="ext-pdf-meta-grid">
          <div class="ext-pdf-meta-item">
            <span class="ext-pdf-meta-label">Pages</span>
            <span class="ext-pdf-meta-value">${stats.pageCount} ${stats.pageCount === 1 ? 'page' : 'pages'}</span>
          </div>
          <div class="ext-pdf-meta-item">
            <span class="ext-pdf-meta-label">Words</span>
            <span class="ext-pdf-meta-value">${stats.wordCount.toLocaleString()}</span>
          </div>
          <div class="ext-pdf-meta-item">
            <span class="ext-pdf-meta-label">Reading time</span>
            <span class="ext-pdf-meta-value">~${stats.readingTimeMinutes} min</span>
          </div>
          <div class="ext-pdf-meta-item">
            <span class="ext-pdf-meta-label">Language</span>
            <span class="ext-pdf-meta-value">${stats.language || 'English'}</span>
          </div>
          <div class="ext-pdf-meta-item">
            <span class="ext-pdf-meta-label">Version</span>
            <span class="ext-pdf-meta-value">${meta.pdfVersion || 'PDF 1.7'}</span>
          </div>
          <div class="ext-pdf-meta-item">
            <span class="ext-pdf-meta-label">Author</span>
            <span class="ext-pdf-meta-value">${meta.author || meta.creator || 'Digital document'}</span>
          </div>
        </div>
      </div>

      <div class="ext-pdf-section">
        <div class="ext-pdf-section-title">
          <span>Detected elements</span>
        </div>

        <div class="ext-pdf-item-card">
          <div class="ext-pdf-item-left">
            <div class="ext-pdf-item-icon">${ICONS.mail}</div>
            <div class="ext-pdf-item-details">
              <span class="ext-pdf-item-title">Contacts</span>
              <span class="ext-pdf-item-sub">${intel.emails.length} emails, ${intel.phones.length} phone numbers</span>
            </div>
          </div>
        </div>

        <div class="ext-pdf-item-card">
          <div class="ext-pdf-item-left">
            <div class="ext-pdf-item-icon">${ICONS.externalLink}</div>
            <div class="ext-pdf-item-details">
              <span class="ext-pdf-item-title">Links</span>
              <span class="ext-pdf-item-sub">${intel.links.length} URLs detected</span>
            </div>
          </div>
        </div>

        <div class="ext-pdf-item-card">
          <div class="ext-pdf-item-left">
            <div class="ext-pdf-item-icon">${ICONS.user}</div>
            <div class="ext-pdf-item-details">
              <span class="ext-pdf-item-title">Entities</span>
              <span class="ext-pdf-item-sub">${intel.entities.length} names and identifiers</span>
            </div>
          </div>
        </div>

        ${intel.financials.length > 0 ? `
          <div class="ext-pdf-item-card">
            <div class="ext-pdf-item-left">
              <div class="ext-pdf-item-icon">${ICONS.currency}</div>
              <div class="ext-pdf-item-details">
                <span class="ext-pdf-item-title">Amounts</span>
                <span class="ext-pdf-item-sub">${intel.financials.length} values detected</span>
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  private buildContactsTab(intel: DocumentIntelligence): string {
    let html = `
      <div class="ext-pdf-section">
        <div class="ext-pdf-section-title">
          <span>Email addresses (${intel.emails.length})</span>
        </div>
        ${intel.emails.length === 0 ? '<div class="ext-pdf-item-sub" style="padding: 6px;">No email addresses detected</div>' : ''}
        ${intel.emails.map(e => `
          <div class="ext-pdf-item-card">
            <div class="ext-pdf-item-left">
              <div class="ext-pdf-item-icon">${ICONS.mail}</div>
              <div class="ext-pdf-item-details">
                <span class="ext-pdf-item-title">${this.escape(e.email)}</span>
                <span class="ext-pdf-item-sub">${this.escape(e.domain)}</span>
              </div>
            </div>
            <div class="ext-pdf-item-actions">
              <span class="ext-pdf-pill-page" data-jump-page="${e.page}">P. ${e.page}</span>
              <button type="button" class="ext-pdf-panel-btn ext-pdf-panel-btn-icon" data-copy-text="${this.escape(e.email)}" title="Copy email">
                ${ICONS.copy}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="ext-pdf-section">
        <div class="ext-pdf-section-title">
          <span>Phone numbers (${intel.phones.length})</span>
        </div>
        ${intel.phones.length === 0 ? '<div class="ext-pdf-item-sub" style="padding: 6px;">No phone numbers detected</div>' : ''}
        ${intel.phones.map(ph => `
          <div class="ext-pdf-item-card">
            <div class="ext-pdf-item-left">
              <div class="ext-pdf-item-icon">${ICONS.phone}</div>
              <div class="ext-pdf-item-details">
                <span class="ext-pdf-item-title">${this.escape(ph.number)}</span>
                <span class="ext-pdf-item-sub">Type: ${ph.type}</span>
              </div>
            </div>
            <div class="ext-pdf-item-actions">
              <span class="ext-pdf-pill-page" data-jump-page="${ph.page}">P. ${ph.page}</span>
              <button type="button" class="ext-pdf-panel-btn ext-pdf-panel-btn-icon" data-copy-text="${this.escape(ph.number)}" title="Copy phone">
                ${ICONS.copy}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    if (intel.addresses.length > 0) {
      html += `
        <div class="ext-pdf-section">
          <div class="ext-pdf-section-title">
            <span>Addresses (${intel.addresses.length})</span>
          </div>
          ${intel.addresses.map(a => `
            <div class="ext-pdf-item-card">
              <div class="ext-pdf-item-left">
                <div class="ext-pdf-item-icon">${ICONS.building}</div>
                <div class="ext-pdf-item-details">
                  <span class="ext-pdf-item-title">${this.escape(a.raw)}</span>
                </div>
              </div>
              <div class="ext-pdf-item-actions">
                <span class="ext-pdf-pill-page" data-jump-page="${a.page}">P. ${a.page}</span>
                <button type="button" class="ext-pdf-panel-btn ext-pdf-panel-btn-icon" data-copy-text="${this.escape(a.raw)}" title="Copy address">
                  ${ICONS.copy}
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    return html;
  }

  private buildLinksTab(intel: DocumentIntelligence): string {
    if (intel.links.length === 0) {
      return `
        <div class="ext-pdf-section">
          <div class="ext-pdf-section-title"><span>Links</span></div>
          <div class="ext-pdf-item-sub" style="padding: 10px;">No links detected in this document.</div>
        </div>
      `;
    }

    return `
      <div class="ext-pdf-section">
        <div class="ext-pdf-section-title">
          <span>Web links (${intel.links.length})</span>
        </div>
        ${intel.links.map(l => `
          <div class="ext-pdf-item-card">
            <div class="ext-pdf-item-left">
              <div class="ext-pdf-item-icon">${ICONS.externalLink}</div>
              <div class="ext-pdf-item-details">
                <span class="ext-pdf-item-title">${this.escape(l.domain || l.url)}</span>
                <span class="ext-pdf-item-sub">${this.escape(l.url)}</span>
              </div>
            </div>
            <div class="ext-pdf-item-actions">
              <span class="ext-pdf-pill-page" data-jump-page="${l.page}">P. ${l.page}</span>
              <a href="${this.escape(l.url)}" target="_blank" rel="noopener noreferrer" class="ext-pdf-panel-btn ext-pdf-panel-btn-icon" title="Open link">
                ${ICONS.externalLink}
              </a>
              <button type="button" class="ext-pdf-panel-btn ext-pdf-panel-btn-icon" data-copy-text="${this.escape(l.url)}" title="Copy URL">
                ${ICONS.copy}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  private buildEntitiesTab(intel: DocumentIntelligence): string {
    let html = `
      <div class="ext-pdf-section">
        <div class="ext-pdf-section-title">
          <span>People and organizations (${intel.entities.length})</span>
        </div>
        ${intel.entities.length === 0 ? '<div class="ext-pdf-item-sub" style="padding: 6px;">No entities identified</div>' : ''}
        ${intel.entities.map(e => `
          <div class="ext-pdf-item-card">
            <div class="ext-pdf-item-left">
              <div class="ext-pdf-item-icon">
                ${e.category === 'organization' ? ICONS.building : (e.category === 'tax_id' ? ICONS.idCard : ICONS.user)}
              </div>
              <div class="ext-pdf-item-details">
                <span class="ext-pdf-item-title">${this.escape(e.name)}</span>
                <span class="ext-pdf-item-sub">${this.escape(e.context || e.category)}</span>
              </div>
            </div>
            <div class="ext-pdf-item-actions">
              <span class="ext-pdf-pill-page" data-jump-page="${e.page}">P. ${e.page}</span>
              <button type="button" class="ext-pdf-panel-btn ext-pdf-panel-btn-icon" data-copy-text="${this.escape(e.name)}" title="Copy text">
                ${ICONS.copy}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    if (intel.financials.length > 0) {
      html += `
        <div class="ext-pdf-section">
          <div class="ext-pdf-section-title">
            <span>Financial values (${intel.financials.length})</span>
          </div>
          ${intel.financials.map(f => `
            <div class="ext-pdf-item-card">
              <div class="ext-pdf-item-left">
                <div class="ext-pdf-item-icon">${ICONS.currency}</div>
                <div class="ext-pdf-item-details">
                  <span class="ext-pdf-item-title">${f.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ${f.currency}</span>
                  <span class="ext-pdf-item-sub">${this.escape(f.context || 'Detected amount')}</span>
                </div>
              </div>
              <div class="ext-pdf-item-actions">
                <span class="ext-pdf-pill-page" data-jump-page="${f.page}">P. ${f.page}</span>
                <button type="button" class="ext-pdf-panel-btn ext-pdf-panel-btn-icon" data-copy-text="${f.amount.toString()}" title="Copy value">
                  ${ICONS.copy}
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (intel.dates.length > 0) {
      html += `
        <div class="ext-pdf-section">
          <div class="ext-pdf-section-title">
            <span>Detected dates (${intel.dates.length})</span>
          </div>
          ${intel.dates.map(d => `
            <div class="ext-pdf-item-card">
              <div class="ext-pdf-item-left">
                <div class="ext-pdf-item-icon">${ICONS.calendar}</div>
                <div class="ext-pdf-item-details">
                  <span class="ext-pdf-item-title">${this.escape(d.raw)}</span>
                  <span class="ext-pdf-item-sub">${this.escape(d.context || 'Text date')}</span>
                </div>
              </div>
              <div class="ext-pdf-item-actions">
                <span class="ext-pdf-pill-page" data-jump-page="${d.page}">P. ${d.page}</span>
                <button type="button" class="ext-pdf-panel-btn ext-pdf-panel-btn-icon" data-copy-text="${this.escape(d.raw)}" title="Copy date">
                  ${ICONS.copy}
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    return html;
  }

  private escape(str: string): string {
    return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
