import {
  ExtPDFConfig,
  ExtPDFOptions,
  DocumentIntelligence,
  DocumentMetadata,
  ExtPDFTheme
} from './types';
import { DEFAULT_CONFIG, deepMerge, loadConfigFromUrl } from './config/config-loader';
import { UILayout } from './ui/layout';
import { ToastManager } from './ui/toast';
import { ICONS } from './ui/icons';
import { PDFRenderer } from './viewer/renderer';
import { ThumbnailManager } from './viewer/thumbnails';
import { EntityExtractor } from './analyzer/extractor';
import { DocumentSummary } from './analyzer/summary';
import { IntelligenceExporter } from './analyzer/exporter';
import { generateSamplePdfBytes } from './demo-doc';
import './ui/styles.css';

export class PdfVisualizer {
  private targetEl: HTMLElement;
  private options: ExtPDFOptions;
  private config: ExtPDFConfig = DEFAULT_CONFIG;
  private layout!: UILayout;
  private toast!: ToastManager;
  private renderer!: PDFRenderer;
  private thumbnailManager?: ThumbnailManager;
  private extractor!: EntityExtractor;
  private currentSource?: string | File | Blob | ArrayBuffer | Uint8Array;
  private intelligence: DocumentIntelligence | null = null;
  private searchMatches: Array<{ page: number; text: string }> = [];
  private currentSearchMatchIndex: number = -1;
  private idleTimer: number | null = null;
  private pageObserver: IntersectionObserver | null = null;

  constructor(target: string | HTMLElement, options: Partial<ExtPDFOptions> = {}) {
    const el = typeof target === 'string' ? document.querySelector(target) as HTMLElement : target;
    if (!el) {
      throw new Error(`[ExtPDF] Target container not found: ${target}`);
    }
    this.targetEl = el;
    this.options = { target: el, ...options };

    this.init();
  }

  private async init(): Promise<void> {
    // 1. Check data-config on DOM or options.configUrl
    const dataConfigUrl = this.targetEl.getAttribute('data-config') || this.options.configUrl;
    let remoteConfig: ExtPDFConfig = {};

    if (dataConfigUrl) {
      remoteConfig = await loadConfigFromUrl(dataConfigUrl);
    }

    // Deep merge configuration: DEFAULT_CONFIG <- remoteConfig <- inline options
    this.config = deepMerge(DEFAULT_CONFIG, remoteConfig, this.options);

    // 2. Build DOM Layout
    this.layout = new UILayout(this.targetEl, this.config);
    this.toast = new ToastManager(this.targetEl);
    this.extractor = new EntityExtractor(this.config);

    // 3. Setup PDF Renderer
    this.renderer = new PDFRenderer(this.layout.viewportEl, this.config);

    // 4. Attach UI event listeners
    this.bindEvents();

    // 5. Load document if src is provided (via option or data-src)
    const src = this.options.src || this.targetEl.getAttribute('data-src');
    if (src) {
      this.load(src);
    }
  }

  /**
   * Load and analyze a PDF document
   */
  public async load(src: string | File | Blob | ArrayBuffer | Uint8Array): Promise<DocumentIntelligence> {
    // Clone binary sources immediately because PDF.js transfers and detaches the original ArrayBuffer.
    if (src instanceof Uint8Array) {
      this.currentSource = src.slice();
    } else if (src instanceof ArrayBuffer) {
      this.currentSource = src.slice(0);
    } else {
      this.currentSource = src;
    }

    const rendererInput =
      src instanceof Uint8Array ? src.slice() :
      src instanceof ArrayBuffer ? src.slice(0) :
      src;

    // Show loading spinner if inspector is active
    const contentEl = this.layout.inspectorEl?.querySelector('#ext-pdf-inspector-content');
    if (contentEl) {
      contentEl.innerHTML = `
        <div class="ext-pdf-loader">
          <div class="ext-pdf-spinner"></div>
          <span>${this.config.i18n?.labels?.loading || 'Loading and analyzing document...'}</span>
        </div>
      `;
    }

    // Remove dropzone from viewport
    const dropzone = this.layout.viewportEl.querySelector('#ext-pdf-dropzone');
    if (dropzone) dropzone.remove();

    try {
      // 1. Load document via PDF.js
      const pdfDoc = await this.renderer.loadDocument(rendererInput);
      const numPages = pdfDoc.numPages;

      // Update UI title and page counter
      let title = 'PDF Document';
      if (typeof src === 'string') {
        const parts = src.split('/');
        title = decodeURIComponent(parts[parts.length - 1].split('?')[0]);
      } else if (src instanceof File) {
        title = src.name;
      }
      if (this.layout.docTitleEl) this.layout.docTitleEl.textContent = title;
      if (this.layout.pageTotalEl) this.layout.pageTotalEl.textContent = numPages.toString();
      if (this.layout.pageInputEl) {
        this.layout.pageInputEl.max = numPages.toString();
        this.layout.pageInputEl.value = '1';
      }

      // 2. Render all pages canvas & text layer
      await this.renderer.renderAllPages();
      this.setupScrollPageObserver();

      // 3. Render thumbnails
      if (this.config.features?.viewer?.showThumbnails !== false) {
        this.thumbnailManager = new ThumbnailManager(
          this.layout.thumbnailsPanelEl,
          pdfDoc,
          (pageNum) => this.goToPage(pageNum)
        );
        this.thumbnailManager.renderThumbnails();
      }

      // 4. Run Document Intelligence only when enabled, otherwise extract plain text for search
      let intelligence: DocumentIntelligence;
      if (this.layout.isIntelligenceMode) {
        intelligence = await this.analyzeDocument(pdfDoc);
        this.intelligence = intelligence;
        this.layout.renderInspector(
          intelligence,
          (page) => this.goToPage(page),
          (text) => this.copyToClipboard(text)
        );
      } else {
        const allTextPerPage = new Map<number, string>();
        for (let p = 1; p <= numPages; p++) {
          const page = await pdfDoc.getPage(p);
          const content = await page.getTextContent();
          allTextPerPage.set(p, content.items.map((it: any) => it.str || '').join(' '));
        }
        intelligence = {
          metadata: { title, isEncrypted: false },
          stats: {
            pageCount: numPages,
            wordCount: 0,
            charCount: 0,
            readingTimeMinutes: 1
          },
          emails: [],
          phones: [],
          addresses: [],
          links: [],
          entities: [],
          financials: [],
          dates: [],
          allTextPerPage
        };
        this.intelligence = intelligence;
      }

      if (this.options.onLoaded) {
        this.options.onLoaded(intelligence);
      }

      return intelligence;
    } catch (err: any) {
      console.error('[ExtPDF] Error loading PDF document:', err);
      this.toast.show(`Loading error: ${err.message}`, 'error');
      if (this.options.onError) this.options.onError(err);
      throw err;
    }
  }

  /**
   * Automated entity and document intelligence extraction
   */
  private async analyzeDocument(pdfDoc: any): Promise<DocumentIntelligence> {
    const numPages = pdfDoc.numPages;
    const pagesText: Map<number, string> = new Map();

    const emails: any[] = [];
    const phones: any[] = [];
    const addresses: any[] = [];
    const links: any[] = [];
    const entities: any[] = [];
    const financials: any[] = [];
    const dates: any[] = [];

    // Extract PDF Metadata
    let metaObj: any = {};
    try {
      const meta = await pdfDoc.getMetadata();
      if (meta && meta.info) {
        metaObj = {
          title: meta.info.Title,
          author: meta.info.Author,
          subject: meta.info.Subject,
          keywords: meta.info.Keywords,
          creator: meta.info.Creator,
          producer: meta.info.Producer,
          creationDate: meta.info.CreationDate,
          modDate: meta.info.ModDate,
          pdfVersion: meta.info.PDFFormatVersion || '1.7',
          isEncrypted: meta.info.IsEncrypted || false
        };

        if (metaObj.title) {
          this.layout.docTitleEl.textContent = metaObj.title;
        }
      }
    } catch {
      // Metadata fallback
    }

    // Iterate through pages
    for (let p = 1; p <= numPages; p++) {
      const page = await pdfDoc.getPage(p);

      // Extract text
      const textContent = await page.getTextContent();
      const pageStrings: string[] = [];
      for (const item of textContent.items) {
        if (item.str) pageStrings.push(item.str);
      }
      const pageText = pageStrings.join(' ');
      pagesText.set(p, pageText);

      // Extract annotations (PDF hyperlinks)
      try {
        const annotations = await page.getAnnotations();
        for (const annot of annotations) {
          if (annot.url) {
            try {
              const parsed = new URL(annot.url);
              links.push({
                url: annot.url,
                domain: parsed.hostname,
                isSecure: parsed.protocol === 'https:',
                isInternal: false,
                page: p
              });
            } catch {
              // Ignore invalid url
            }
          }
        }
      } catch {
        // Annotation fallback
      }

      // Extract Entities, Contacts, Links from text
      if (this.config.features?.analyzer?.extractContacts !== false) {
        emails.push(...this.extractor.extractEmails(pageText, p));
        phones.push(...this.extractor.extractPhones(pageText, p));
        addresses.push(...this.extractor.extractAddresses(pageText, p));
      }

      if (this.config.features?.analyzer?.extractLinks !== false) {
        links.push(...this.extractor.extractLinksFromText(pageText, p));
      }

      if (this.config.features?.analyzer?.extractEntities !== false) {
        entities.push(...this.extractor.extractEntities(pageText, p));
      }

      if (this.config.features?.analyzer?.extractFinancials !== false) {
        financials.push(...this.extractor.extractFinancials(pageText, p));
      }

      if (this.config.features?.analyzer?.extractDates !== false) {
        dates.push(...this.extractor.extractDates(pageText, p));
      }
    }

    // Deduplicate emails
    const uniqueEmails = this.deduplicateBy(emails, 'email');
    // Deduplicate phones
    const uniquePhones = this.deduplicateBy(phones, 'formatted');
    // Deduplicate links
    const uniqueLinks = this.deduplicateBy(links, 'url');
    // Deduplicate entities
    const uniqueEntities = this.deduplicateBy(entities, 'name');

    // Add metadata Author to entities if present
    if (metaObj.author && !uniqueEntities.some(e => e.name.toLowerCase() === metaObj.author.toLowerCase())) {
      uniqueEntities.unshift({
        name: metaObj.author,
        category: 'person',
        page: 1,
        context: 'Author from PDF metadata',
        confidence: 'high'
      });
    }

    const stats = DocumentSummary.computeStats(pagesText);

    return {
      metadata: metaObj,
      stats,
      emails: uniqueEmails,
      phones: uniquePhones,
      addresses,
      links: uniqueLinks,
      entities: uniqueEntities,
      financials,
      dates,
      allTextPerPage: pagesText
    };
  }

  private deduplicateBy<T>(arr: T[], key: keyof T): T[] {
    const seen = new Set();
    return arr.filter(item => {
      const val = item[key];
      if (seen.has(val)) return false;
      seen.add(val);
      return true;
    });
  }

  /**
   * Bind all UI interactions
   */
  private bindEvents(): void {
    // 1. Theme toggle
    const btnTheme = this.targetEl.querySelector('#ext-pdf-btn-theme');
    if (btnTheme) {
      btnTheme.addEventListener('click', () => this.toggleTheme());
    }

    // 2. Thumbnails panel toggle
    const btnThumbs = this.targetEl.querySelector('#ext-pdf-btn-toggle-thumbs');
    if (btnThumbs) {
      btnThumbs.addEventListener('click', () => {
        const isCollapsed = this.layout.thumbnailsPanelEl.classList.toggle('collapsed');
        const isOpen = !isCollapsed;
        btnThumbs.classList.toggle('active', isOpen);
        btnThumbs.setAttribute('aria-pressed', String(isOpen));
        this.markUserActive();
      });
    }

    // 3. Inspector panel toggle
    const btnInspector = this.targetEl.querySelector('#ext-pdf-btn-toggle-inspector');
    if (btnInspector && this.layout.inspectorEl) {
      btnInspector.addEventListener('click', () => {
        const isCollapsed = this.layout.inspectorEl!.classList.toggle('collapsed');
        const isOpen = !isCollapsed;
        btnInspector.classList.toggle('active', isOpen);
        btnInspector.setAttribute('aria-pressed', String(isOpen));
        this.markUserActive();
      });
    }

    // 4. Floating Zoom & More Popovers
    const zoomDropdown = this.targetEl.querySelector('#ext-pdf-zoom-dropdown');
    const zoomTrigger = this.targetEl.querySelector('#ext-pdf-zoom-trigger');
    const zoomLabel = this.targetEl.querySelector('#ext-pdf-zoom-label');
    const zoomMenu = this.targetEl.querySelector('#ext-pdf-zoom-menu');

    const moreDropdown = this.targetEl.querySelector('#ext-pdf-more-dropdown');
    const moreTrigger = this.targetEl.querySelector('#ext-pdf-btn-more');
    const moreMenu = this.targetEl.querySelector('#ext-pdf-more-menu');

    const closePopovers = () => {
      if (zoomDropdown && zoomTrigger) {
        zoomDropdown.classList.remove('open');
        zoomTrigger.setAttribute('aria-expanded', 'false');
      }
      if (moreDropdown && moreTrigger) {
        moreDropdown.classList.remove('open');
        moreTrigger.setAttribute('aria-expanded', 'false');
      }
    };

    const updateZoomLabel = (labelText: string) => {
      if (zoomLabel) zoomLabel.textContent = labelText;
    };

    if (zoomDropdown && zoomTrigger && zoomMenu && zoomLabel) {
      zoomTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !zoomDropdown.classList.contains('open');
        closePopovers();
        if (willOpen) {
          zoomDropdown.classList.add('open');
          zoomTrigger.setAttribute('aria-expanded', 'true');
        }
        this.markUserActive();
      });

      zoomMenu.addEventListener('click', (e) => {
        const opt = (e.target as HTMLElement).closest<HTMLElement>('.ext-pdf-custom-option');
        if (!opt) return;
        const val = opt.dataset.value || '1.0';
        this.layout.zoomValue = val;
        updateZoomLabel(opt.dataset.label || opt.textContent || val);
        zoomMenu.querySelectorAll('.ext-pdf-custom-option').forEach((o) => o.classList.remove('active'));
        opt.classList.add('active');
        closePopovers();

        if (val === 'fit-width' || val === 'fit-page') {
          this.renderer.setZoom(val);
        } else {
          this.renderer.setZoom(parseFloat(val));
        }
        this.setupScrollPageObserver();
        this.markUserActive();
      });
    }

    if (moreDropdown && moreTrigger && moreMenu) {
      moreTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !moreDropdown.classList.contains('open');
        closePopovers();
        if (willOpen) {
          moreDropdown.classList.add('open');
          moreTrigger.setAttribute('aria-expanded', 'true');
        }
        this.markUserActive();
      });

      moreMenu.addEventListener('click', () => {
        closePopovers();
        this.markUserActive();
      });
    }

    document.addEventListener('click', (e) => {
      const target = e.target as Node;
      if (zoomDropdown && !zoomDropdown.contains(target) && (!moreDropdown || !moreDropdown.contains(target))) {
        closePopovers();
      } else if (!zoomDropdown && moreDropdown && !moreDropdown.contains(target)) {
        closePopovers();
      }
    });

    const stepZoom = (delta: number) => {
      const next = Math.min(3.0, Math.max(0.5, this.renderer.getScale() + delta));
      this.layout.zoomValue = next.toFixed(2);
      this.renderer.setZoom(next);
      updateZoomLabel(`${Math.round(next * 100)}%`);
      zoomMenu?.querySelectorAll('.ext-pdf-custom-option').forEach((o) => o.classList.remove('active'));
      this.setupScrollPageObserver();
      this.markUserActive();
    };

    const btnZoomIn = this.targetEl.querySelector('#ext-pdf-btn-zoom-in');
    if (btnZoomIn) {
      btnZoomIn.addEventListener('click', () => stepZoom(0.2));
    }

    const btnZoomOut = this.targetEl.querySelector('#ext-pdf-btn-zoom-out');
    if (btnZoomOut) {
      btnZoomOut.addEventListener('click', () => stepZoom(-0.2));
    }

    // 5. Rotation
    const btnRotate = this.targetEl.querySelector('#ext-pdf-btn-rotate');
    if (btnRotate) {
      btnRotate.addEventListener('click', () => {
        this.renderer.rotateClockwise();
        this.setupScrollPageObserver();
      });
    }

    // 6. Navigation: Prev / Next / Input
    const btnPrev = this.targetEl.querySelector('#ext-pdf-btn-prev');
    const btnNext = this.targetEl.querySelector('#ext-pdf-btn-next');
    const pageInput = this.layout.pageInputEl;

    if (btnPrev) {
      btnPrev.addEventListener('click', () => {
        const cur = this.renderer.getCurrentPage();
        if (cur > 1) this.goToPage(cur - 1);
      });
    }

    if (btnNext) {
      btnNext.addEventListener('click', () => {
        const cur = this.renderer.getCurrentPage();
        if (cur < this.renderer.getPageCount()) this.goToPage(cur + 1);
      });
    }

    if (pageInput) {
      pageInput.addEventListener('change', () => {
        const p = parseInt(pageInput.value, 10);
        if (p >= 1 && p <= this.renderer.getPageCount()) {
          this.goToPage(p);
        } else {
          pageInput.value = this.renderer.getCurrentPage().toString();
        }
      });
    }

    // 7. Floating Search Popover
    const searchPopover = this.targetEl.querySelector('#ext-pdf-search-popover');
    const btnSearchToggle = this.targetEl.querySelector('#ext-pdf-btn-search-toggle');
    const btnSearchClose = this.targetEl.querySelector('#ext-pdf-btn-search-close');
    const searchInput = this.layout.searchInputEl;

    const setSearchOpen = (open: boolean) => {
      if (!searchPopover || !btnSearchToggle) return;
      searchPopover.classList.toggle('open', open);
      searchPopover.setAttribute('aria-hidden', String(!open));
      btnSearchToggle.classList.toggle('active', open);
      btnSearchToggle.setAttribute('aria-expanded', String(open));
      if (open) {
        closePopovers();
        this.markUserActive();
        setTimeout(() => searchInput?.focus(), 40);
      }
    };

    btnSearchToggle?.addEventListener('click', () => {
      const isOpen = searchPopover?.classList.contains('open') || false;
      setSearchOpen(!isOpen);
    });

    btnSearchClose?.addEventListener('click', () => {
      setSearchOpen(false);
    });

    if (searchInput) {
      let debounceTimeout: any;
      searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimeout);
        debounceTimeout = setTimeout(() => {
          this.performSearch(searchInput.value.trim());
        }, 250);
      });
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          if (e.shiftKey) {
            this.prevSearchMatch();
          } else {
            this.nextSearchMatch();
          }
        } else if (e.key === 'Escape') {
          setSearchOpen(false);
          this.targetEl.focus();
        }
      });
    }

    const btnSearchPrev = this.targetEl.querySelector('#ext-pdf-btn-search-prev');
    const btnSearchNext = this.targetEl.querySelector('#ext-pdf-btn-search-next');
    btnSearchPrev?.addEventListener('click', () => this.prevSearchMatch());
    btnSearchNext?.addEventListener('click', () => this.nextSearchMatch());

    // Fullscreen toggle + icon sync
    const btnFullscreen = this.targetEl.querySelector('#ext-pdf-btn-fullscreen');
    const syncFullscreenIcon = () => {
      if (!btnFullscreen) return;
      const isFs = document.fullscreenElement === this.targetEl;
      btnFullscreen.innerHTML = isFs ? ICONS.exitFullscreen : ICONS.fullscreen;
      btnFullscreen.setAttribute('title', isFs ? 'Exit fullscreen' : 'Enter fullscreen');
      btnFullscreen.setAttribute('aria-label', isFs ? 'Exit fullscreen' : 'Enter fullscreen');
    };
    document.addEventListener('fullscreenchange', syncFullscreenIcon);
    btnFullscreen?.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        this.targetEl.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
      this.markUserActive();
    });

    // Keyboard shortcuts
    this.targetEl.setAttribute('tabindex', '0');
    this.targetEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closePopovers();
        setSearchOpen(false);
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      this.markUserActive();
      if (e.key === 'ArrowRight') {
        const cur = this.renderer.getCurrentPage();
        if (cur < this.renderer.getPageCount()) this.goToPage(cur + 1);
      } else if (e.key === 'ArrowLeft') {
        const cur = this.renderer.getCurrentPage();
        if (cur > 1) this.goToPage(cur - 1);
      } else if (e.key === '+' || e.key === '=') {
        stepZoom(0.2);
      } else if (e.key === '-') {
        stepZoom(-0.2);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setSearchOpen(true);
      }
    });

    // Idle auto-hide (video-player style)
    const onPointerActivity = () => this.markUserActive();
    this.targetEl.addEventListener('pointermove', onPointerActivity, { passive: true });
    this.targetEl.addEventListener('pointerdown', onPointerActivity, { passive: true });
    this.targetEl.addEventListener('pointerenter', onPointerActivity, { passive: true });
    this.layout.viewportEl.addEventListener('scroll', onPointerActivity, { passive: true });
    this.markUserActive();

    // 8. Inspector Tabs
    this.targetEl.querySelectorAll('.ext-pdf-tab-btn').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        this.targetEl.querySelectorAll('.ext-pdf-tab-btn').forEach(b => b.classList.remove('active'));
        tabBtn.classList.add('active');
        this.layout.activeTab = (tabBtn as HTMLElement).dataset.tab || 'intelligence';

        if (this.intelligence) {
          this.layout.renderInspector(
            this.intelligence,
            (p) => this.goToPage(p),
            (t) => this.copyToClipboard(t)
          );
        }
      });
    });

    // 9. Export Buttons
    const btnVCard = this.targetEl.querySelector('#ext-pdf-export-vcard');
    if (btnVCard) {
      btnVCard.addEventListener('click', () => this.exportVCard());
    }

    const btnCsv = this.targetEl.querySelector('#ext-pdf-export-csv');
    if (btnCsv) {
      btnCsv.addEventListener('click', () => this.exportCsv());
    }

    const btnJson = this.targetEl.querySelector('#ext-pdf-export-json');
    if (btnJson) {
      btnJson.addEventListener('click', () => this.exportJson());
    }

    // 10. Print & Download
    const btnPrint = this.targetEl.querySelector('#ext-pdf-btn-print');
    if (btnPrint) {
      btnPrint.addEventListener('click', () => this.printDocument());
    }

    const btnDownload = this.targetEl.querySelector('#ext-pdf-btn-download');
    if (btnDownload) {
      btnDownload.addEventListener('click', () => this.downloadDocument());
    }

    // 11. Dropzone & File Input
    const dropzone = this.targetEl.querySelector('#ext-pdf-dropzone');
    const fileInput = this.targetEl.querySelector('#ext-pdf-file-input') as HTMLInputElement;

    if (dropzone && fileInput) {
      dropzone.addEventListener('click', () => fileInput.click());

      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      });

      dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('dragover');
      });

      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        const files = (e as DragEvent).dataTransfer?.files;
        if (files && files.length > 0 && files[0].type === 'application/pdf') {
          this.load(files[0]);
        }
      });

      fileInput.addEventListener('change', () => {
        if (fileInput.files && fileInput.files.length > 0) {
          this.load(fileInput.files[0]);
        }
      });
    }

    // Container + Window resize handler for automatic fit-width / fit-page responsiveness
    const handleAutoZoom = () => {
      if (this.layout.zoomValue === 'fit-width' || this.layout.zoomValue === 'fit-page') {
        this.renderer.setZoom(this.layout.zoomValue);
      }
    };
    window.addEventListener('resize', handleAutoZoom);
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(handleAutoZoom);
      ro.observe(this.targetEl);
    }
  }

  /**
   * Search query inside document text
   */
  private performSearch(query: string): void {
    if (!this.intelligence || !query) {
      this.searchMatches = [];
      this.currentSearchMatchIndex = -1;
      if (this.layout.searchMatchesEl) this.layout.searchMatchesEl.textContent = '';
      return;
    }

    const q = query.toLowerCase();
    this.searchMatches = [];

    for (const [pageNum, text] of this.intelligence.allTextPerPage.entries()) {
      if (text.toLowerCase().includes(q)) {
        this.searchMatches.push({ page: pageNum, text });
      }
    }

    if (this.searchMatches.length > 0) {
      this.currentSearchMatchIndex = 0;
      if (this.layout.searchMatchesEl) this.layout.searchMatchesEl.textContent = `1 of ${this.searchMatches.length}`;
      this.goToPage(this.searchMatches[0].page);
    } else {
      if (this.layout.searchMatchesEl) this.layout.searchMatchesEl.textContent = this.config.i18n?.labels?.noMatches || '0 found';
    }
  }

  private nextSearchMatch(): void {
    if (this.searchMatches.length === 0) return;
    this.currentSearchMatchIndex = (this.currentSearchMatchIndex + 1) % this.searchMatches.length;
    if (this.layout.searchMatchesEl) this.layout.searchMatchesEl.textContent = `${this.currentSearchMatchIndex + 1} of ${this.searchMatches.length}`;
    this.goToPage(this.searchMatches[this.currentSearchMatchIndex].page);
  }

  private prevSearchMatch(): void {
    if (this.searchMatches.length === 0) return;
    this.currentSearchMatchIndex = (this.currentSearchMatchIndex - 1 + this.searchMatches.length) % this.searchMatches.length;
    if (this.layout.searchMatchesEl) this.layout.searchMatchesEl.textContent = `${this.currentSearchMatchIndex + 1} of ${this.searchMatches.length}`;
    this.goToPage(this.searchMatches[this.currentSearchMatchIndex].page);
  }

  /**
   * Navigate to specific page
   */
  public goToPage(pageNum: number): void {
    this.renderer.scrollToPage(pageNum);
    if (this.layout.pageInputEl) this.layout.pageInputEl.value = pageNum.toString();
    if (this.thumbnailManager) {
      this.thumbnailManager.setActivePage(pageNum);
    }
    if (this.options.onPageChange) {
      this.options.onPageChange(pageNum);
    }
  }

  /**
   * Toggle between studio-dark and studio-light
   */
  public toggleTheme(): void {
    const curTheme = this.targetEl.getAttribute('data-theme') || 'studio-dark';
    const nextTheme: ExtPDFTheme = curTheme === 'studio-dark' ? 'studio-light' : 'studio-dark';
    this.setTheme(nextTheme);
  }

  public setTheme(theme: ExtPDFTheme): void {
    this.config.theme = theme;
    this.targetEl.setAttribute('data-theme', theme);
    const isLight = theme === 'studio-light';
    const iconEl = this.targetEl.querySelector('#ext-pdf-theme-icon');
    const labelEl = this.targetEl.querySelector('#ext-pdf-theme-label');
    if (iconEl) iconEl.innerHTML = isLight ? ICONS.moon : ICONS.sun;
    if (labelEl) labelEl.textContent = isLight ? 'Dark appearance' : 'Light appearance';
  }

  private hasActiveOverlay(): boolean {
    if (this.targetEl.querySelector('.ext-pdf-custom-select.open')) return true;
    if (this.targetEl.querySelector('#ext-pdf-search-popover.open')) return true;
    if (this.layout.thumbnailsPanelEl && !this.layout.thumbnailsPanelEl.classList.contains('collapsed')) return true;
    const dock = this.layout.toolbarEl;
    if (dock && dock.matches(':hover')) return true;
    const activeEl = document.activeElement;
    if (activeEl && this.targetEl.contains(activeEl) && activeEl instanceof HTMLInputElement) return true;
    return false;
  }

  private markUserActive(): void {
    this.targetEl.setAttribute('data-user-active', 'true');
    this.targetEl.removeAttribute('data-user-idle');
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
    }
    this.idleTimer = window.setTimeout(() => {
      if (this.hasActiveOverlay()) {
        this.markUserActive();
        return;
      }
      this.targetEl.setAttribute('data-user-idle', 'true');
      this.targetEl.removeAttribute('data-user-active');
    }, 2800);
  }

  private setupScrollPageObserver(): void {
    if (this.pageObserver) {
      this.pageObserver.disconnect();
      this.pageObserver = null;
    }
    if (typeof IntersectionObserver === 'undefined') return;
    const pages = this.layout.viewportEl.querySelectorAll<HTMLElement>('.ext-pdf-page-container');
    if (!pages.length) return;

    this.pageObserver = new IntersectionObserver(
      (entries) => {
        let bestPage = -1;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
            bestRatio = entry.intersectionRatio;
            bestPage = parseInt((entry.target as HTMLElement).dataset.pageNumber || '1', 10);
          }
        }
        if (bestPage > 0) {
          this.renderer.setCurrentPage(bestPage);
          if (this.layout.pageInputEl && document.activeElement !== this.layout.pageInputEl) {
            this.layout.pageInputEl.value = bestPage.toString();
          }
          if (this.thumbnailManager) {
            this.thumbnailManager.setActivePage(bestPage);
          }
        }
      },
      { root: this.layout.viewportEl, threshold: [0.25, 0.5, 0.75] }
    );

    pages.forEach((p) => this.pageObserver!.observe(p));
  }

  /**
   * 1-Click Copy with toast notification
   */
  public copyToClipboard(text: string): void {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      this.toast.show(this.config.i18n?.labels?.copied || 'Copied to clipboard', 'success');
    }).catch(() => {
      this.toast.show(text, 'info');
    });
  }

  /**
   * Export methods
   */
  public exportJson(): void {
    if (!this.intelligence) return;
    IntelligenceExporter.exportJson(this.intelligence);
    this.toast.show('JSON Intelligence downloaded', 'success');
  }

  public exportVCard(): void {
    if (!this.intelligence) return;
    IntelligenceExporter.exportVCard(this.intelligence);
    this.toast.show('vCard contacts downloaded', 'success');
  }

  public exportCsv(): void {
    if (!this.intelligence) return;
    IntelligenceExporter.exportCsv(this.intelligence);
    this.toast.show('CSV table downloaded', 'success');
  }

  public async printDocument(): Promise<void> {
    if (!this.currentSource) {
      this.toast.show('Load a PDF before printing', 'info');
      return;
    }

    try {
      let blob: Blob;
      if (this.currentSource instanceof Blob) {
        blob = this.currentSource.type === 'application/pdf'
          ? this.currentSource
          : new Blob([await this.currentSource.arrayBuffer()], { type: 'application/pdf' });
      } else if (this.currentSource instanceof Uint8Array) {
        blob = new Blob([this.currentSource.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
      } else if (this.currentSource instanceof ArrayBuffer) {
        blob = new Blob([this.currentSource.slice(0)], { type: 'application/pdf' });
      } else {
        const res = await fetch(this.currentSource);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        blob = new Blob([await res.arrayBuffer()], { type: 'application/pdf' });
      }

      const url = URL.createObjectURL(blob);
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      iframe.src = url;

      const cleanup = () => {
        setTimeout(() => {
          iframe.remove();
          URL.revokeObjectURL(url);
        }, 60_000);
      };

      iframe.onload = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
        cleanup();
      };

      document.body.appendChild(iframe);
    } catch (err: any) {
      this.toast.show(`Print failed: ${err?.message || err}`, 'error');
    }
  }

  public downloadDocument(): void {
    if (!this.currentSource) return;

    const filename = this.layout.docTitleEl?.textContent || 'document.pdf';
    if (typeof this.currentSource === 'string') {
      const a = document.createElement('a');
      a.href = this.currentSource;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    let blob: Blob;
    if (this.currentSource instanceof Blob) {
      blob = this.currentSource;
    } else if (this.currentSource instanceof Uint8Array) {
      blob = new Blob([this.currentSource.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
    } else {
      blob = new Blob([this.currentSource.slice(0)], { type: 'application/pdf' });
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  public getIntelligence(): DocumentIntelligence | null {
    return this.intelligence;
  }

  /**
   * Auto-initialize elements with [data-pdfvisualizer] or [data-ext-pdf] attribute
   */
  public static autoInit(): PdfVisualizer[] {
    const instances: PdfVisualizer[] = [];
    document.querySelectorAll('[data-pdfvisualizer], [data-pdf-visualizer], [data-ext-pdf]').forEach((el) => {
      instances.push(new PdfVisualizer(el as HTMLElement));
    });
    return instances;
  }

  /**
   * Helper to generate a realistic sample contract PDF in memory
   */
  public static generateSampleDoc(): Uint8Array {
    return generateSamplePdfBytes();
  }
}

// Global register on window for CDN / script tag usage
if (typeof window !== 'undefined') {
  (window as any).PdfVisualizer = PdfVisualizer;
  (window as any).ExtPdfVisualizer = PdfVisualizer;
  (window as any).ExtPDF = PdfVisualizer;
}

export const ExtPDF = PdfVisualizer;
export const ExtPdfVisualizer = PdfVisualizer;

export { generateSamplePdfBytes } from './demo-doc';
export { EntityExtractor } from './analyzer/extractor';
export { DocumentSummary } from './analyzer/summary';
export { IntelligenceExporter } from './analyzer/exporter';
export { DEFAULT_CONFIG, loadConfigFromUrl } from './config/config-loader';
export * from './types';

export default PdfVisualizer;
