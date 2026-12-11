import { ExtPDFConfig, DocumentIntelligence } from '../types';
import { ICONS, getIcon } from './icons';
import { DocumentSummary } from '../analyzer/summary';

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
  public zoomValue: string = '1.0';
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

    this.isIntelligenceMode = this.config.mode === 'intelligence' || Boolean(this.config.features?.analyzer?.enabled && this.config.mode !== 'reader');

    this.root.setAttribute('data-mode', this.isIntelligenceMode ? 'intelligence' : 'reader');

    this.root.innerHTML = `
      ${this.isIntelligenceMode ? `
      <header class="ext-pdf-header">
        <div class="ext-pdf-brand">
          <div class="ext-pdf-brand-icon">${ICONS.vault}</div>
          <div class="ext-pdf-brand-info">
            <div class="ext-pdf-title-row">
              <span class="ext-pdf-doc-title" id="ext-pdf-title">${brand.title || 'Documento PDF'}</span>
              ${brand.badge ? `<span class="ext-pdf-vault-badge">${ICONS.shield} ${brand.badge}</span>` : ''}
            </div>
            ${brand.subtitle ? `<span class="ext-pdf-subtitle">${brand.subtitle}</span>` : ''}
          </div>
        </div>

        <div class="ext-pdf-header-actions">
          <button class="ext-pdf-btn ext-pdf-btn-icon" id="ext-pdf-btn-fullscreen" title="Schermo intero">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
          </button>
          <button class="ext-pdf-btn ext-pdf-btn-icon" id="ext-pdf-btn-theme" title="Inverti Tema Dark / Light">
            ${ICONS.sun}
          </button>
          <button class="ext-pdf-btn ext-pdf-btn-icon" id="ext-pdf-btn-print" title="Stampa Documento">
            ${ICONS.print}
          </button>
          <button class="ext-pdf-btn ext-pdf-btn-primary" id="ext-pdf-btn-download" title="Scarica PDF">
            ${ICONS.download} <span>Download</span>
          </button>
        </div>
      </header>
      ` : ''}

      <div class="ext-pdf-toolbar">
        <div class="ext-pdf-toolbar-group">
          ${showThumbs ? `
            <button class="ext-pdf-btn ext-pdf-btn-icon" id="ext-pdf-btn-toggle-thumbs" title="Miniature Pagine">
              ${ICONS.thumbnails}
            </button>
          ` : ''}
          ${!this.isIntelligenceMode && showTitle ? `<span class="ext-pdf-doc-title ext-pdf-reader-title" id="ext-pdf-title">${brand.title || 'Documento PDF'}</span>` : ''}
          ${showSearch ? `
            <div class="ext-pdf-search-box">
              ${ICONS.search}
              <input type="text" class="ext-pdf-search-input" id="ext-pdf-search-input" placeholder="${labels.searchPlaceholder || 'Cerca nel PDF...'}" />
              <span class="ext-pdf-search-matches" id="ext-pdf-search-matches"></span>
              <button class="ext-pdf-search-nav-btn" id="ext-pdf-btn-search-prev" title="Risultato precedente" type="button">
                ${ICONS.chevronLeft}
              </button>
              <button class="ext-pdf-search-nav-btn" id="ext-pdf-btn-search-next" title="Risultato successivo" type="button">
                ${ICONS.chevronRight}
              </button>
            </div>
          ` : ''}
        </div>

        ${(showPageNav || showRotate) ? `
        <div class="ext-pdf-toolbar-group">
          ${showPageNav ? `
            <button class="ext-pdf-btn ext-pdf-btn-icon" id="ext-pdf-btn-prev" title="Pagina precedente">
              ${ICONS.chevronLeft}
            </button>
            <div class="ext-pdf-page-nav">
              <input type="number" min="1" value="1" class="ext-pdf-page-input" id="ext-pdf-page-input" />
              <span>${labels.pageOf || 'di'}</span>
              <span id="ext-pdf-page-total">1</span>
            </div>
            <button class="ext-pdf-btn ext-pdf-btn-icon" id="ext-pdf-btn-next" title="Pagina successiva">
              ${ICONS.chevronRight}
            </button>
          ` : ''}

          ${(showPageNav && showRotate) ? '<div class="ext-pdf-divider"></div>' : ''}

          ${showRotate ? `
            <button class="ext-pdf-btn ext-pdf-btn-icon" id="ext-pdf-btn-rotate" title="Ruota 90 gradi">
              ${ICONS.rotate}
            </button>
          ` : ''}
        </div>
        ` : ''}

        <div class="ext-pdf-toolbar-group">
          ${showZoom ? `
            <button class="ext-pdf-btn ext-pdf-btn-icon" id="ext-pdf-btn-zoom-out" title="Rimpicciolisci">
              ${ICONS.zoomOut}
            </button>
            <div class="ext-pdf-custom-select" id="ext-pdf-zoom-dropdown">
              <button type="button" class="ext-pdf-custom-select-trigger" id="ext-pdf-zoom-trigger" aria-haspopup="listbox" aria-expanded="false">
                <span id="ext-pdf-zoom-label">100%</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              <div class="ext-pdf-custom-select-menu" id="ext-pdf-zoom-menu" role="listbox">
                <button type="button" class="ext-pdf-custom-option" data-value="fit-width">Adatta Larghezza</button>
                <button type="button" class="ext-pdf-custom-option" data-value="fit-page">Adatta Pagina</button>
                <button type="button" class="ext-pdf-custom-option" data-value="0.75">75%</button>
                <button type="button" class="ext-pdf-custom-option active" data-value="1.0">100%</button>
                <button type="button" class="ext-pdf-custom-option" data-value="1.25">125%</button>
                <button type="button" class="ext-pdf-custom-option" data-value="1.5">150%</button>
                <button type="button" class="ext-pdf-custom-option" data-value="2.0">200%</button>
              </div>
            </div>
            <button class="ext-pdf-btn ext-pdf-btn-icon" id="ext-pdf-btn-zoom-in" title="Ingrandisci">
              ${ICONS.zoomIn}
            </button>
          ` : ''}

          ${!this.isIntelligenceMode ? `
            ${(showZoom && (showFullscreen || showTheme || showPrint || showDownload)) ? '<div class="ext-pdf-divider"></div>' : ''}
            ${showFullscreen ? `
              <button class="ext-pdf-btn ext-pdf-btn-icon" id="ext-pdf-btn-fullscreen" title="Schermo intero">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
              </button>
            ` : ''}
            ${showTheme ? `
              <button class="ext-pdf-btn ext-pdf-btn-icon" id="ext-pdf-btn-theme" title="Inverti Tema Dark / Light">
                ${ICONS.sun}
              </button>
            ` : ''}
            ${showPrint ? `
              <button class="ext-pdf-btn ext-pdf-btn-icon" id="ext-pdf-btn-print" title="Stampa Documento">
                ${ICONS.print}
              </button>
            ` : ''}
            ${showDownload ? `
              <button class="ext-pdf-btn ext-pdf-btn-primary" id="ext-pdf-btn-download" title="Scarica PDF">
                ${ICONS.download} <span>Scarica</span>
              </button>
            ` : ''}
          ` : `
            <div class="ext-pdf-divider"></div>
            <button class="ext-pdf-btn active" id="ext-pdf-btn-toggle-inspector" title="Pannello Document Intelligence">
              ${ICONS.intelligence} <span>Intelligence</span>
            </button>
          `}
        </div>
      </div>

      <div class="ext-pdf-body">
        <aside class="ext-pdf-thumbnails-panel" id="ext-pdf-thumbnails-panel"></aside>

        <main class="ext-pdf-viewport" id="ext-pdf-viewport">
          <div class="ext-pdf-dropzone" id="ext-pdf-dropzone">
            <div class="ext-pdf-dropzone-icon">${ICONS.upload}</div>
            <div class="ext-pdf-dropzone-title">${labels.dropPrompt || 'Trascina qui un file PDF o clicca per sfogliare'}</div>
            <div class="ext-pdf-dropzone-sub">Lettura locale nel browser, nessun caricamento esterno</div>
            <input type="file" id="ext-pdf-file-input" accept="application/pdf" style="display: none;" />
          </div>
        </main>

        ${this.isIntelligenceMode ? `
        <aside class="ext-pdf-inspector" id="ext-pdf-inspector">
          <!-- Segmented Tab Navigation -->
          <div class="ext-pdf-tabs">
            <button class="ext-pdf-tab-btn active" data-tab="intelligence">
              ${ICONS.intelligence} <span>Vault</span>
            </button>
            <button class="ext-pdf-tab-btn" data-tab="contacts">
              ${ICONS.mail} <span>Contatti</span> <span class="ext-pdf-tab-badge" id="badge-contacts">0</span>
            </button>
            <button class="ext-pdf-tab-btn" data-tab="links">
              ${ICONS.externalLink} <span>Link</span> <span class="ext-pdf-tab-badge" id="badge-links">0</span>
            </button>
            <button class="ext-pdf-tab-btn" data-tab="entities">
              ${ICONS.user} <span>Entità</span> <span class="ext-pdf-tab-badge" id="badge-entities">0</span>
            </button>
          </div>

          <!-- Inspector Content -->
          <div class="ext-pdf-inspector-content" id="ext-pdf-inspector-content">
            <div class="ext-pdf-loader">
              <div class="ext-pdf-spinner"></div>
              <span>${labels.loading || 'Caricamento e analisi documento...'}</span>
            </div>
          </div>

          <!-- Inspector Export Footer -->
          <footer class="ext-pdf-inspector-footer">
            <div class="ext-pdf-footer-btn-row">
              <button class="ext-pdf-btn" id="ext-pdf-export-vcard" style="flex: 1;" title="Esporta Contatti in rubrica">
                ${ICONS.user} <span>vCard</span>
              </button>
              <button class="ext-pdf-btn" id="ext-pdf-export-csv" style="flex: 1;" title="Esporta Tabella CSV">
                ${ICONS.document} <span>CSV</span>
              </button>
              <button class="ext-pdf-btn ext-pdf-btn-primary" id="ext-pdf-export-json" style="flex: 1;" title="Esporta JSON completo">
                ${ICONS.download} <span>JSON</span>
              </button>
            </div>
          </footer>
        </aside>
        ` : ''}
      </div>
    `;

    // Query elements
    this.headerEl = this.root.querySelector('.ext-pdf-header');
    this.toolbarEl = this.root.querySelector('.ext-pdf-toolbar')!;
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
    // Update badge counts
    const totalContacts = intel.emails.length + intel.phones.length + intel.addresses.length;
    (this.root.querySelector('#badge-contacts') as HTMLElement).textContent = totalContacts.toString();
    (this.root.querySelector('#badge-links') as HTMLElement).textContent = intel.links.length.toString();
    (this.root.querySelector('#badge-entities') as HTMLElement).textContent = (intel.entities.length + intel.financials.length).toString();

    const contentEl = this.root.querySelector('#ext-pdf-inspector-content')!;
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

    // Attach jump-to-page click handlers
    contentEl.querySelectorAll('[data-jump-page]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const page = parseInt((el as HTMLElement).dataset.jumpPage || '1', 10);
        onJumpPage(page);
      });
    });

    // Attach copy click handlers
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
            <span>Stato Documento Protetto</span>
          </div>
          <span class="ext-pdf-vault-badge">Vault Verificato</span>
        </div>

        <div class="ext-pdf-meta-grid">
          <div class="ext-pdf-meta-item">
            <span class="ext-pdf-meta-label">Pagine</span>
            <span class="ext-pdf-meta-value">${stats.pageCount} ${stats.pageCount === 1 ? 'pagina' : 'pagine'}</span>
          </div>
          <div class="ext-pdf-meta-item">
            <span class="ext-pdf-meta-label">Parole Rilevate</span>
            <span class="ext-pdf-meta-value">${stats.wordCount.toLocaleString()}</span>
          </div>
          <div class="ext-pdf-meta-item">
            <span class="ext-pdf-meta-label">Tempo di Lettura</span>
            <span class="ext-pdf-meta-value">~${stats.readingTimeMinutes} min</span>
          </div>
          <div class="ext-pdf-meta-item">
            <span class="ext-pdf-meta-label">Lingua Primaria</span>
            <span class="ext-pdf-meta-value">${stats.language || 'Italiano'}</span>
          </div>
          <div class="ext-pdf-meta-item">
            <span class="ext-pdf-meta-label">Versione PDF</span>
            <span class="ext-pdf-meta-value">${meta.pdfVersion || 'PDF 1.7'}</span>
          </div>
          <div class="ext-pdf-meta-item">
            <span class="ext-pdf-meta-label">Autore / Creator</span>
            <span class="ext-pdf-meta-value">${meta.author || meta.creator || 'Documento Digitale'}</span>
          </div>
        </div>
      </div>

      <!-- Quick Summary Stats -->
      <div class="ext-pdf-section">
        <div class="ext-pdf-section-title">
          <span>Elementi Rilevati nel Documento</span>
        </div>

        <div class="ext-pdf-item-card">
          <div class="ext-pdf-item-left">
            <div class="ext-pdf-item-icon">${ICONS.mail}</div>
            <div class="ext-pdf-item-details">
              <span class="ext-pdf-item-title">Contatti & Canali</span>
              <span class="ext-pdf-item-sub">${intel.emails.length} email, ${intel.phones.length} numeri</span>
            </div>
          </div>
        </div>

        <div class="ext-pdf-item-card">
          <div class="ext-pdf-item-left">
            <div class="ext-pdf-item-icon">${ICONS.externalLink}</div>
            <div class="ext-pdf-item-details">
              <span class="ext-pdf-item-title">Collegamenti Ipertestuali</span>
              <span class="ext-pdf-item-sub">${intel.links.length} URL analizzati</span>
            </div>
          </div>
        </div>

        <div class="ext-pdf-item-card">
          <div class="ext-pdf-item-left">
            <div class="ext-pdf-item-icon">${ICONS.user}</div>
            <div class="ext-pdf-item-details">
              <span class="ext-pdf-item-title">Entità & Firmatari</span>
              <span class="ext-pdf-item-sub">${intel.entities.length} nominativi e codici</span>
            </div>
          </div>
        </div>

        ${intel.financials.length > 0 ? `
          <div class="ext-pdf-item-card">
            <div class="ext-pdf-item-left">
              <div class="ext-pdf-item-icon">${ICONS.currency}</div>
              <div class="ext-pdf-item-details">
                <span class="ext-pdf-item-title">Dati Economici</span>
                <span class="ext-pdf-item-sub">${intel.financials.length} importi rilevati</span>
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  private buildContactsTab(intel: DocumentIntelligence): string {
    let html = '';

    // Emails
    html += `
      <div class="ext-pdf-section">
        <div class="ext-pdf-section-title">
          <span>Indirizzi Email (${intel.emails.length})</span>
        </div>
        ${intel.emails.length === 0 ? '<div class="ext-pdf-item-sub" style="padding: 6px;">Nessun indirizzo email rilevato</div>' : ''}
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
              <span class="ext-pdf-pill-page" data-jump-page="${e.page}">Pag. ${e.page}</span>
              <button class="ext-pdf-btn ext-pdf-btn-icon" data-copy-text="${this.escape(e.email)}" title="Copia email">
                ${ICONS.copy}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    // Phones
    html += `
      <div class="ext-pdf-section">
        <div class="ext-pdf-section-title">
          <span>Recapiti Telefonici (${intel.phones.length})</span>
        </div>
        ${intel.phones.length === 0 ? '<div class="ext-pdf-item-sub" style="padding: 6px;">Nessun numero telefonico rilevato</div>' : ''}
        ${intel.phones.map(ph => `
          <div class="ext-pdf-item-card">
            <div class="ext-pdf-item-left">
              <div class="ext-pdf-item-icon">${ICONS.phone}</div>
              <div class="ext-pdf-item-details">
                <span class="ext-pdf-item-title">${this.escape(ph.number)}</span>
                <span class="ext-pdf-item-sub">Tipo: ${ph.type}</span>
              </div>
            </div>
            <div class="ext-pdf-item-actions">
              <span class="ext-pdf-pill-page" data-jump-page="${ph.page}">Pag. ${ph.page}</span>
              <button class="ext-pdf-btn ext-pdf-btn-icon" data-copy-text="${this.escape(ph.number)}" title="Copia recapito">
                ${ICONS.copy}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    // Addresses
    if (intel.addresses.length > 0) {
      html += `
        <div class="ext-pdf-section">
          <div class="ext-pdf-section-title">
            <span>Indirizzi & Sedi (${intel.addresses.length})</span>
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
                <span class="ext-pdf-pill-page" data-jump-page="${a.page}">Pag. ${a.page}</span>
                <button class="ext-pdf-btn ext-pdf-btn-icon" data-copy-text="${this.escape(a.raw)}" title="Copia indirizzo">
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
          <div class="ext-pdf-section-title"><span>Collegamenti Ipertestuali</span></div>
          <div class="ext-pdf-item-sub" style="padding: 10px;">Nessun collegamento o URL rilevato nel testo o nei metadati.</div>
        </div>
      `;
    }

    return `
      <div class="ext-pdf-section">
        <div class="ext-pdf-section-title">
          <span>Collegamenti Web & Risorse (${intel.links.length})</span>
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
              <span class="ext-pdf-pill-page" data-jump-page="${l.page}">Pag. ${l.page}</span>
              <a href="${this.escape(l.url)}" target="_blank" rel="noopener noreferrer" class="ext-pdf-btn ext-pdf-btn-icon" title="Apri collegamento">
                ${ICONS.externalLink}
              </a>
              <button class="ext-pdf-btn ext-pdf-btn-icon" data-copy-text="${this.escape(l.url)}" title="Copia URL">
                ${ICONS.copy}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  private buildEntitiesTab(intel: DocumentIntelligence): string {
    let html = '';

    // Entities & People
    html += `
      <div class="ext-pdf-section">
        <div class="ext-pdf-section-title">
          <span>Persone, Firmatari & Organizzazioni (${intel.entities.length})</span>
        </div>
        ${intel.entities.length === 0 ? '<div class="ext-pdf-item-sub" style="padding: 6px;">Nessuna entità identificata</div>' : ''}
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
              <span class="ext-pdf-pill-page" data-jump-page="${e.page}">Pag. ${e.page}</span>
              <button class="ext-pdf-btn ext-pdf-btn-icon" data-copy-text="${this.escape(e.name)}" title="Copia testo">
                ${ICONS.copy}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    // Financials
    if (intel.financials.length > 0) {
      html += `
        <div class="ext-pdf-section">
          <div class="ext-pdf-section-title">
            <span>Valori Economici & Importi (${intel.financials.length})</span>
          </div>
          ${intel.financials.map(f => `
            <div class="ext-pdf-item-card">
              <div class="ext-pdf-item-left">
                <div class="ext-pdf-item-icon">${ICONS.currency}</div>
                <div class="ext-pdf-item-details">
                  <span class="ext-pdf-item-title">${f.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ${f.currency}</span>
                  <span class="ext-pdf-item-sub">${this.escape(f.context || 'Importo rilevato')}</span>
                </div>
              </div>
              <div class="ext-pdf-item-actions">
                <span class="ext-pdf-pill-page" data-jump-page="${f.page}">Pag. ${f.page}</span>
                <button class="ext-pdf-btn ext-pdf-btn-icon" data-copy-text="${f.amount.toString()}" title="Copia valore">
                  ${ICONS.copy}
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    // Dates
    if (intel.dates.length > 0) {
      html += `
        <div class="ext-pdf-section">
          <div class="ext-pdf-section-title">
            <span>Date Rilevate (${intel.dates.length})</span>
          </div>
          ${intel.dates.map(d => `
            <div class="ext-pdf-item-card">
              <div class="ext-pdf-item-left">
                <div class="ext-pdf-item-icon">${ICONS.calendar}</div>
                <div class="ext-pdf-item-details">
                  <span class="ext-pdf-item-title">${this.escape(d.raw)}</span>
                  <span class="ext-pdf-item-sub">${this.escape(d.context || 'Data testo')}</span>
                </div>
              </div>
              <div class="ext-pdf-item-actions">
                <span class="ext-pdf-pill-page" data-jump-page="${d.page}">Pag. ${d.page}</span>
                <button class="ext-pdf-btn ext-pdf-btn-icon" data-copy-text="${this.escape(d.raw)}" title="Copia data">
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
