import {
  CompilerField,
  CompiledPdfResult,
  CompilerTheme,
  EvidenceBundle,
  ExtPDFCompilerConfig,
  ExtPDFCompilerOptions,
  SignaturePayload
} from './types';
import { AuditTrail } from './core/audit';
import { compileSignedPdf } from './core/compiler';
import { sha256Hex, verifyEvidenceBundle } from './core/crypto';
import { generateSampleContractPdf } from './core/sample-contract';
import { ICONS } from './ui/icons';
import { SignatureModal } from './ui/signature-modal';
import './ui/styles.css';

const DEFAULT_CONSENT =
  'I consent to conduct this transaction electronically and intend my electronic signature to carry the same legal effect as a handwritten signature.';

export class PdfCompiler {
  private targetEl: HTMLElement;
  private config: ExtPDFCompilerConfig;
  private options: ExtPDFCompilerOptions;

  private viewportEl!: HTMLElement;
  private titleEl!: HTMLElement;
  private statusEl!: HTMLElement;
  private pageLabelEl!: HTMLElement;
  private drawerEl!: HTMLElement;
  private drawerBodyEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private compileBtnEl!: HTMLButtonElement;
  private modal!: SignatureModal;

  private pdfDoc: any = null;
  private originalBytes: Uint8Array | null = null;
  private originalHash = '';
  private title = 'Contract.pdf';
  private fields: CompilerField[] = [];
  private signatures: Map<string, SignaturePayload> = new Map();
  private audit: AuditTrail;
  private currentScale = 1.0;
  private currentPage = 1;
  private lastResult: CompiledPdfResult | null = null;
  private toastTimer: number | null = null;

  constructor(target: string | HTMLElement, options: Partial<ExtPDFCompilerOptions> = {}) {
    const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
    if (!el) {
      throw new Error(`[ExtPDFCompiler] Target container not found: ${target}`);
    }
    this.targetEl = el;
    this.options = { target: el, ...options };
    this.config = {
      theme: 'studio-dark',
      workerSrc: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs',
      embedCertificatePage: true,
      requireConsent: true,
      autoFetchIp: true,
      consentStatement: DEFAULT_CONSENT,
      ...options
    };
    this.title = this.config.title || 'Contract.pdf';
    this.fields = (this.config.fields || []).map((f) => ({ ...f }));
    this.audit = new AuditTrail(this.config.signer?.ipAddress);

    this.buildLayout();
    this.modal = new SignatureModal(this.targetEl);
    this.bindEvents();

    if (this.options.src) {
      this.load(this.options.src, this.fields);
    } else if (this.options.loadSample) {
      this.loadSampleContract();
    }
  }

  private buildLayout(): void {
    this.targetEl.classList.add('ext-pc-root');
    this.targetEl.setAttribute('data-theme', this.config.theme || 'studio-dark');
    this.targetEl.setAttribute('tabindex', '0');

    const isLight = (this.config.theme || 'studio-dark') === 'studio-light';

    this.targetEl.innerHTML = `
      <main class="ext-pc-viewport" id="ext-pc-viewport">
        <div class="ext-pc-empty">
          ${ICONS.fileCheck}
          <div style="font-weight:600;font-size:14px;">No contract loaded</div>
          <div style="color:var(--ext-pc-text-muted);font-size:12px;">Pass a PDF source or click below to load a sample agreement.</div>
          <button type="button" class="ext-pc-btn ext-pc-btn-primary" id="ext-pc-load-sample">Load sample contract</button>
        </div>
      </main>

      <header class="ext-pc-topbar">
        <span class="ext-pc-doc-title" id="ext-pc-title">${this.escape(this.title)}</span>
        <span class="ext-pc-topbar-sep" aria-hidden="true"></span>
        <span class="ext-pc-status-text" id="ext-pc-status-text">Ready</span>
      </header>

      <aside class="ext-pc-drawer collapsed" id="ext-pc-drawer" aria-label="Audit trail and integrity">
        <div class="ext-pc-drawer-header">
          <span style="display:inline-flex;align-items:center;gap:6px;">${ICONS.shieldCheck} Verification &amp; Audit</span>
          <button type="button" class="ext-pc-dock-btn ext-pc-dock-btn-sm" id="ext-pc-drawer-close" aria-label="Close audit panel">
            ${ICONS.close}
          </button>
        </div>
        <div class="ext-pc-drawer-body" id="ext-pc-drawer-body"></div>
        <div class="ext-pc-drawer-footer">
          <button type="button" class="ext-pc-btn" id="ext-pc-export-evidence" style="flex:1;">${ICONS.download} Evidence JSON</button>
        </div>
      </aside>

      <div class="ext-pc-dock" role="toolbar" aria-label="PDF compiler controls">
        <div class="ext-pc-dock-group">
          <button type="button" class="ext-pc-dock-btn" id="ext-pc-prev" title="Previous page" aria-label="Previous page">
            ${ICONS.chevronLeft}
          </button>
          <span class="ext-pc-page-nav" id="ext-pc-page-label">1 / 1</span>
          <button type="button" class="ext-pc-dock-btn" id="ext-pc-next" title="Next page" aria-label="Next page">
            ${ICONS.chevronRight}
          </button>
        </div>

        <div class="ext-pc-divider"></div>

        <div class="ext-pc-dock-group ext-pc-zoom-group">
          <button type="button" class="ext-pc-dock-btn" id="ext-pc-zoom-out" title="Zoom out" aria-label="Zoom out">
            ${ICONS.minus}
          </button>
          <button type="button" class="ext-pc-dock-btn" id="ext-pc-zoom-in" title="Zoom in" aria-label="Zoom in">
            ${ICONS.plus}
          </button>
        </div>

        <div class="ext-pc-divider"></div>

        <div class="ext-pc-dock-group">
          <button type="button" class="ext-pc-dock-btn" id="ext-pc-drawer-toggle" title="Audit trail and integrity" aria-label="Audit trail and integrity">
            ${ICONS.history}
          </button>
          <button type="button" class="ext-pc-dock-btn" id="ext-pc-fullscreen" title="Enter fullscreen" aria-label="Enter fullscreen">
            ${ICONS.fullscreen}
          </button>
          <div class="ext-pc-menu-wrap" id="ext-pc-more-wrap">
            <button type="button" class="ext-pc-dock-btn" id="ext-pc-more-btn" title="More options" aria-label="More options">
              ${ICONS.ellipsis}
            </button>
            <div class="ext-pc-menu" role="menu">
              <button type="button" class="ext-pc-menu-item" id="ext-pc-menu-print" role="menuitem">
                ${ICONS.print} <span>Print PDF</span>
              </button>
              <button type="button" class="ext-pc-menu-item" id="ext-pc-menu-export-pdf" role="menuitem">
                ${ICONS.download} <span>Export PDF</span>
              </button>
              <button type="button" class="ext-pc-menu-item" id="ext-pc-menu-evidence" role="menuitem">
                ${ICONS.shieldCheck} <span>Export Evidence JSON</span>
              </button>
              <div class="ext-pc-menu-sep"></div>
              <button type="button" class="ext-pc-menu-item" id="ext-pc-theme-btn" role="menuitem">
                <span id="ext-pc-theme-icon">${isLight ? ICONS.moon : ICONS.sun}</span>
                <span id="ext-pc-theme-label">${isLight ? 'Dark appearance' : 'Light appearance'}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="ext-pc-divider"></div>

        <button type="button" class="ext-pc-dock-primary" id="ext-pc-compile">
          ${ICONS.shieldCheck}
          <span>Compile &amp; Sign</span>
        </button>
      </div>

      <div class="ext-pc-toast" id="ext-pc-toast" role="status" aria-live="polite">
        <span class="ext-pc-toast-icon">${ICONS.check}</span>
        <span id="ext-pc-toast-msg"></span>
      </div>
    `;

    this.viewportEl = this.targetEl.querySelector('#ext-pc-viewport')!;
    this.titleEl = this.targetEl.querySelector('#ext-pc-title')!;
    this.statusEl = this.targetEl.querySelector('#ext-pc-status-text')!;
    this.pageLabelEl = this.targetEl.querySelector('#ext-pc-page-label')!;
    this.drawerEl = this.targetEl.querySelector('#ext-pc-drawer')!;
    this.drawerBodyEl = this.targetEl.querySelector('#ext-pc-drawer-body')!;
    this.toastEl = this.targetEl.querySelector('#ext-pc-toast')!;
    this.compileBtnEl = this.targetEl.querySelector('#ext-pc-compile')!;
  }

  private bindEvents(): void {
    this.targetEl.querySelector('#ext-pc-load-sample')?.addEventListener('click', () => this.loadSampleContract());

    this.targetEl.querySelector('#ext-pc-prev')?.addEventListener('click', () => {
      if (this.currentPage > 1) this.goToPage(this.currentPage - 1);
    });
    this.targetEl.querySelector('#ext-pc-next')?.addEventListener('click', () => {
      if (this.pdfDoc && this.currentPage < this.pdfDoc.numPages) this.goToPage(this.currentPage + 1);
    });

    this.targetEl.querySelector('#ext-pc-zoom-in')?.addEventListener('click', () => {
      this.currentScale = Math.min(2.2, this.currentScale + 0.15);
      this.renderPages();
    });
    this.targetEl.querySelector('#ext-pc-zoom-out')?.addEventListener('click', () => {
      this.currentScale = Math.max(0.6, this.currentScale - 0.15);
      this.renderPages();
    });

    const toggleDrawer = (force?: boolean) => {
      const willOpen = force !== undefined ? force : this.drawerEl.classList.contains('collapsed');
      this.drawerEl.classList.toggle('collapsed', !willOpen);
      this.targetEl.querySelector('#ext-pc-drawer-toggle')?.classList.toggle('active', willOpen);
      if (willOpen) this.renderAuditDrawer();
    };
    this.targetEl.querySelector('#ext-pc-drawer-toggle')?.addEventListener('click', () => toggleDrawer());
    this.targetEl.querySelector('#ext-pc-drawer-close')?.addEventListener('click', () => toggleDrawer(false));

    const moreWrap = this.targetEl.querySelector('#ext-pc-more-wrap')!;
    this.targetEl.querySelector('#ext-pc-more-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      moreWrap.classList.toggle('open');
    });
    document.addEventListener('click', (e) => {
      if (!moreWrap.contains(e.target as Node)) moreWrap.classList.remove('open');
    });

    this.targetEl.querySelector('#ext-pc-theme-btn')?.addEventListener('click', () => {
      this.toggleTheme();
      moreWrap.classList.remove('open');
    });

    this.targetEl.querySelector('#ext-pc-export-evidence')?.addEventListener('click', () => this.exportEvidenceJson());
    this.targetEl.querySelector('#ext-pc-menu-print')?.addEventListener('click', () => {
      this.printDocument();
      moreWrap.classList.remove('open');
    });
    this.targetEl.querySelector('#ext-pc-menu-export-pdf')?.addEventListener('click', () => {
      this.exportPdf();
      moreWrap.classList.remove('open');
    });
    this.targetEl.querySelector('#ext-pc-menu-evidence')?.addEventListener('click', () => {
      this.exportEvidenceJson();
      moreWrap.classList.remove('open');
    });

    const fsBtn = this.targetEl.querySelector('#ext-pc-fullscreen')!;
    fsBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        this.targetEl.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
    document.addEventListener('fullscreenchange', () => {
      const isFs = document.fullscreenElement === this.targetEl;
      fsBtn.innerHTML = isFs ? ICONS.exitFullscreen : ICONS.fullscreen;
    });

    this.compileBtnEl.addEventListener('click', () => this.compileAndDownload());
  }

  public async loadSampleContract(): Promise<void> {
    const sample = await generateSampleContractPdf();
    this.title = 'Service Agreement (MSA-2026-0412).pdf';
    await this.load(sample.bytes, sample.fields);
  }

  public async load(
    src: string | File | Blob | ArrayBuffer | Uint8Array,
    fields?: CompilerField[]
  ): Promise<void> {
    try {
      this.statusEl.textContent = 'Loading...';
      if (fields) {
        this.fields = fields.map((f) => ({ ...f }));
      }
      this.signatures.clear();
      this.lastResult = null;

      let bytes: Uint8Array;
      if (typeof src === 'string') {
        const res = await fetch(src);
        if (!res.ok) throw new Error(`Failed to fetch PDF (${res.status})`);
        bytes = new Uint8Array(await res.arrayBuffer());
        const parts = src.split('/');
        this.title = decodeURIComponent(parts[parts.length - 1].split('?')[0]) || this.title;
      } else if (src instanceof Blob) {
        bytes = new Uint8Array(await src.arrayBuffer());
        if (src instanceof File && src.name) this.title = src.name;
      } else if (src instanceof ArrayBuffer) {
        bytes = new Uint8Array(src);
      } else {
        bytes = src;
      }

      this.originalBytes = bytes.slice();
      this.originalHash = await sha256Hex(this.originalBytes);
      this.titleEl.textContent = this.title;

      // Initialize audit trail and resolve IP in parallel
      this.audit = new AuditTrail(this.config.signer?.ipAddress);
      if (this.config.autoFetchIp !== false && !this.config.signer?.ipAddress) {
        await this.audit.resolveClientIp(this.config.ipEndpoint);
      }

      const pdfjs = await this.ensurePdfJs();
      this.pdfDoc = await pdfjs.getDocument({ data: this.originalBytes.slice() }).promise;

      await this.audit.record(
        'document_loaded',
        this.getActorLabel(),
        this.originalHash,
        `Loaded ${this.title} (${this.pdfDoc.numPages} page${this.pdfDoc.numPages === 1 ? '' : 's'})`
      );

      // Compute comfortable fit-width scale
      const firstPage = await this.pdfDoc.getPage(1);
      const vp = firstPage.getViewport({ scale: 1.0 });
      const available = Math.max(320, this.viewportEl.clientWidth - 48);
      this.currentScale = Math.min(1.35, Math.max(0.65, available / vp.width));

      this.currentPage = 1;
      await this.renderPages();
      this.updatePageLabel();
      this.updateProgressStatus();
      this.renderAuditDrawer();
    } catch (err: any) {
      this.statusEl.textContent = 'Error';
      this.showToast(`Failed to load PDF: ${err?.message || err}`, true);
      this.config.onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  }

  private async ensurePdfJs(): Promise<any> {
    const w = window as any;
    if (w.pdfjsLib) {
      if (!w.pdfjsLib.GlobalWorkerOptions.workerSrc) {
        w.pdfjsLib.GlobalWorkerOptions.workerSrc = this.config.workerSrc;
      }
      return w.pdfjsLib;
    }

    const pdfjs: any = await import('pdfjs-dist');
    if (pdfjs && typeof pdfjs.getDocument === 'function') {
      if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = this.config.workerSrc;
      }
      w.pdfjsLib = pdfjs;
      return pdfjs;
    }
    throw new Error('Could not initialize PDF.js');
  }

  private async renderPages(): Promise<void> {
    if (!this.pdfDoc) return;
    this.viewportEl.innerHTML = '';

    for (let p = 1; p <= this.pdfDoc.numPages; p++) {
      const page = await this.pdfDoc.getPage(p);
      const viewport = page.getViewport({ scale: this.currentScale });

      const wrap = document.createElement('div');
      wrap.className = 'ext-pc-page-wrap';
      wrap.id = `ext-pc-page-${p}`;
      wrap.style.width = `${viewport.width}px`;
      wrap.style.height = `${viewport.height}px`;

      const canvas = document.createElement('canvas');
      const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;

      wrap.appendChild(canvas);
      this.viewportEl.appendChild(wrap);

      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      await page.render({
        canvasContext: ctx,
        viewport,
        transform: [dpr, 0, 0, dpr, 0, 0]
      }).promise;

      this.renderFieldLayer(p, wrap, viewport.width, viewport.height);
    }
  }

  private renderFieldLayer(pageNum: number, wrap: HTMLElement, pageW: number, pageH: number): void {
    const pageFields = this.fields.filter((f) => f.page === pageNum);
    if (!pageFields.length) return;

    const layer = document.createElement('div');
    layer.className = 'ext-pc-field-layer';

    for (const field of pageFields) {
      const box = document.createElement('div');
      box.className = 'ext-pc-field';
      box.dataset.fieldId = field.id;
      box.style.left = `${field.x * pageW}px`;
      box.style.top = `${field.y * pageH}px`;
      box.style.width = `${field.width * pageW}px`;
      box.style.height = `${field.height * pageH}px`;

      const markFilled = () => {
        const filled = this.isFieldFilled(field);
        box.classList.toggle('is-filled', filled);
        if (filled) box.classList.remove('is-missing');
      };

      if (field.type === 'checkbox') {
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'ext-pc-field-checkbox';
        cb.checked = field.value === true;
        cb.setAttribute('aria-label', field.label);
        cb.addEventListener('change', async () => {
          field.value = cb.checked;
          markFilled();
          this.updateProgressStatus();
          await this.audit.record('field_updated', this.getActorLabel(), this.originalHash, `${field.label}: ${cb.checked ? 'checked' : 'unchecked'}`);
          this.config.onFieldChange?.({ ...field });
          this.renderAuditDrawer();
        });
        box.appendChild(cb);
      } else if (field.type === 'signature' || field.type === 'initials') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ext-pc-field-sig-btn';
        const existing = this.signatures.get(field.id);
        if (existing?.dataUrl) {
          btn.innerHTML = `<img src="${existing.dataUrl}" alt="${this.escape(field.label)}" />`;
        } else {
          btn.innerHTML = `${ICONS.pen} <span>${field.type === 'initials' ? 'Initials' : 'Click to sign'}</span>`;
        }
        btn.addEventListener('click', () => {
          this.modal.open({
            label: field.label,
            initialText: this.getActorLabel() !== 'Signer' ? this.getActorLabel() : '',
            consentStatement: this.config.consentStatement || DEFAULT_CONSENT,
            requireConsent: this.config.requireConsent !== false,
            onSave: async (payload, consentAccepted) => {
              this.signatures.set(field.id, payload);
              field.value = `signed:${payload.mode}:${payload.createdAt}`;
              btn.innerHTML = `<img src="${payload.dataUrl}" alt="${this.escape(field.label)}" />`;
              if (consentAccepted && !this.config.signer?.consentAccepted) {
                this.config.signer = {
                  ...this.config.signer,
                  consentAccepted: true,
                  consentAcceptedAt: payload.createdAt
                };
                await this.audit.record('consent_accepted', this.getActorLabel(), this.originalHash, 'Electronic signature consent accepted');
              }
              await this.audit.record('signature_applied', this.getActorLabel(), this.originalHash, `${field.label} applied (${payload.mode})`);
              markFilled();
              this.updateProgressStatus();
              this.renderAuditDrawer();
              this.showToast(`${field.label} applied`);
            }
          });
        });
        box.appendChild(btn);
      } else {
        const input = document.createElement('input');
        input.type = field.type === 'email' ? 'email' : (field.type === 'date' ? 'date' : 'text');
        input.className = 'ext-pc-field-input';
        input.placeholder = field.placeholder || field.label;
        input.value = typeof field.value === 'string' ? field.value : '';
        input.setAttribute('aria-label', field.label);
        input.addEventListener('blur', async () => {
          field.value = input.value.trim();
          markFilled();
          this.updateProgressStatus();
          if (field.value) {
            await this.audit.record('field_updated', this.getActorLabel(), this.originalHash, `${field.label} updated`);
            this.renderAuditDrawer();
          }
          this.config.onFieldChange?.({ ...field });
        });
        input.addEventListener('input', () => {
          field.value = input.value;
          markFilled();
          this.updateProgressStatus();
        });
        box.appendChild(input);
      }

      markFilled();
      layer.appendChild(box);
    }

    wrap.appendChild(layer);
  }

  private isFieldFilled(field: CompilerField): boolean {
    if (field.type === 'checkbox') return field.value === true;
    if (field.type === 'signature' || field.type === 'initials') return this.signatures.has(field.id);
    return typeof field.value === 'string' && field.value.trim().length > 0;
  }

  private updateProgressStatus(): void {
    const required = this.fields.filter((f) => f.required);
    if (!required.length) {
      this.statusEl.textContent = 'Ready';
      return;
    }
    const done = required.filter((f) => this.isFieldFilled(f)).length;
    this.statusEl.textContent = done === required.length ? 'Ready to compile' : `${done} / ${required.length} required`;
  }

  private updatePageLabel(): void {
    const total = this.pdfDoc?.numPages || 1;
    this.pageLabelEl.textContent = `${this.currentPage} / ${total}`;
  }

  public goToPage(pageNum: number): void {
    const el = this.viewportEl.querySelector<HTMLElement>(`#ext-pc-page-${pageNum}`);
    if (el) {
      this.currentPage = pageNum;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      this.updatePageLabel();
    }
  }

  public async compile(): Promise<CompiledPdfResult | null> {
    if (!this.originalBytes) {
      this.showToast('Load a PDF contract first.', true);
      return null;
    }

    // Validate required fields
    const missing = this.fields.filter((f) => f.required && !this.isFieldFilled(f));
    if (missing.length > 0) {
      missing.forEach((m) => {
        const el = this.viewportEl.querySelector<HTMLElement>(`[data-field-id="${m.id}"]`);
        el?.classList.add('is-missing');
      });
      this.goToPage(missing[0].page);
      this.showToast(`Complete required field: ${missing[0].label}`, true);
      return null;
    }

    this.compileBtnEl.disabled = true;
    this.statusEl.textContent = 'Sealing...';

    try {
      const result = await compileSignedPdf({
        originalBytes: this.originalBytes,
        originalHash: this.originalHash,
        fields: this.fields,
        signatures: this.signatures,
        audit: this.audit,
        config: this.config,
        title: this.title
      });

      this.lastResult = result;
      this.statusEl.textContent = 'Sealed';
      this.renderAuditDrawer();
      this.showToast('Contract compiled and sealed with SHA-256');
      this.config.onCompiled?.(result);
      return result;
    } catch (err: any) {
      this.statusEl.textContent = 'Error';
      this.showToast(`Compile error: ${err?.message || err}`, true);
      this.config.onError?.(err instanceof Error ? err : new Error(String(err)));
      return null;
    } finally {
      this.compileBtnEl.disabled = false;
    }
  }

  public async compileAndDownload(): Promise<void> {
    const result = await this.compile();
    if (!result) return;
    await this.audit.record('document_downloaded', this.getActorLabel(), result.finalHash, `Downloaded ${result.filename}`);
    this.triggerDownload(new Blob([result.pdfBytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' }), result.filename);
    this.renderAuditDrawer();
  }

  public async exportPdf(): Promise<void> {
    if (this.lastResult) {
      await this.audit.record('document_downloaded', this.getActorLabel(), this.lastResult.finalHash, `Exported ${this.lastResult.filename}`);
      this.triggerDownload(
        new Blob([this.lastResult.pdfBytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' }),
        this.lastResult.filename
      );
      this.showToast(`Exported ${this.lastResult.filename}`);
      this.renderAuditDrawer();
      return;
    }

    if (!this.originalBytes) {
      this.showToast('Load a PDF contract first.', true);
      return;
    }

    // Export current draft PDF if not yet compiled/signed
    const draftName = this.title.toLowerCase().endsWith('.pdf') ? this.title : `${this.title}.pdf`;
    this.triggerDownload(
      new Blob([this.originalBytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' }),
      draftName
    );
    this.showToast(`Exported draft ${draftName}`);
  }

  public printDocument(): void {
    const bytes = this.lastResult?.pdfBytes || this.originalBytes;
    if (!bytes) {
      this.showToast('Load a PDF contract first.', true);
      return;
    }

    const blob = new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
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

    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
      setTimeout(() => {
        iframe.remove();
        URL.revokeObjectURL(url);
      }, 60_000);
    };

    document.body.appendChild(iframe);
  }

  public async exportEvidenceJson(): Promise<void> {
    let evidence: EvidenceBundle | null = this.lastResult?.evidence || null;
    if (!evidence) {
      this.showToast('Compile the document first to generate the sealed evidence JSON.', true);
      return;
    }
    await this.audit.record('certificate_exported', this.getActorLabel(), evidence.finalHashSha256, 'Evidence JSON exported');
    const name = `${evidence.envelopeId.toLowerCase()}-evidence.json`;
    this.triggerDownload(new Blob([JSON.stringify(evidence, null, 2)], { type: 'application/json' }), name);
    this.showToast('Evidence bundle exported');
    this.renderAuditDrawer();
  }

  private renderAuditDrawer(): void {
    const events = this.audit.getEvents();
    const shortOrig = this.originalHash ? `${this.originalHash.slice(0, 14)}...` : 'pending';
    const shortFinal = this.lastResult ? `${this.lastResult.finalHash.slice(0, 14)}...` : 'not compiled yet';

    this.drawerBodyEl.innerHTML = `
      <div class="ext-pc-meta-block">
        <div class="ext-pc-meta-row"><span class="ext-pc-meta-key">Envelope</span><span class="ext-pc-meta-val ext-pc-meta-mono">${this.escape(this.audit.envelopeId)}</span></div>
        <div class="ext-pc-meta-row"><span class="ext-pc-meta-key">IP address</span><span class="ext-pc-meta-val ext-pc-meta-mono">${this.escape(this.audit.getIpAddress())}</span></div>
        <div class="ext-pc-meta-row"><span class="ext-pc-meta-key">Original hash</span><span class="ext-pc-meta-val ext-pc-meta-mono" title="${this.originalHash}">${shortOrig}</span></div>
        <div class="ext-pc-meta-row"><span class="ext-pc-meta-key">Final hash</span><span class="ext-pc-meta-val ext-pc-meta-mono" title="${this.lastResult?.finalHash || ''}">${shortFinal}</span></div>
        <div class="ext-pc-meta-row"><span class="ext-pc-meta-key">Hash chain</span><span class="ext-pc-meta-val">${this.lastResult?.evidence.integrity.chainValid ? 'Verified' : 'Active'}</span></div>
      </div>

      <div style="font-size:11px;font-weight:600;color:var(--ext-pc-text-muted);padding-top:2px;">Audit Events (${events.length})</div>

      ${events.length === 0 ? '<div style="font-size:12px;color:var(--ext-pc-text-muted);">No events recorded yet.</div>' : ''}
      ${events.slice().reverse().map((ev) => `
        <div class="ext-pc-event-item">
          <div class="ext-pc-event-title">
            <span>${this.escape(ev.type.replace(/_/g, ' '))}</span>
            <span style="color:var(--ext-pc-text-muted);font-weight:400;">${ev.timestamp.slice(11, 19)}Z</span>
          </div>
          <div class="ext-pc-event-sub">${this.escape(ev.detail)}</div>
          <div class="ext-pc-event-sub ext-pc-meta-mono">${ev.eventHash.slice(0, 20)}...</div>
        </div>
      `).join('')}
    `;
  }

  public toggleTheme(): void {
    const cur = this.targetEl.getAttribute('data-theme') || 'studio-dark';
    this.setTheme(cur === 'studio-dark' ? 'studio-light' : 'studio-dark');
  }

  public setTheme(theme: CompilerTheme): void {
    this.config.theme = theme;
    this.targetEl.setAttribute('data-theme', theme);
    const isLight = theme === 'studio-light';
    const iconEl = this.targetEl.querySelector('#ext-pc-theme-icon');
    const labelEl = this.targetEl.querySelector('#ext-pc-theme-label');
    if (iconEl) iconEl.innerHTML = isLight ? ICONS.moon : ICONS.sun;
    if (labelEl) labelEl.textContent = isLight ? 'Dark appearance' : 'Light appearance';
  }

  public getLastResult(): CompiledPdfResult | null {
    return this.lastResult;
  }

  private getActorLabel(): string {
    const nameField = this.fields.find((f) => f.id === 'signer_name' || f.label.toLowerCase().includes('name'));
    return this.config.signer?.name || (typeof nameField?.value === 'string' && nameField.value.trim()) || 'Signer';
  }

  private triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private showToast(msg: string, isError = false): void {
    const msgEl = this.targetEl.querySelector('#ext-pc-toast-msg');
    if (msgEl) msgEl.textContent = msg;
    this.toastEl.classList.toggle('error', isError);
    this.toastEl.classList.add('open');
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('open');
    }, 2800);
  }

  private escape(str: string): string {
    return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  public static autoInit(): PdfCompiler[] {
    const instances: PdfCompiler[] = [];
    document.querySelectorAll('[data-pdfcompiler], [data-ext-pdf-compiler]').forEach((el) => {
      instances.push(new PdfCompiler(el as HTMLElement, { loadSample: true }));
    });
    return instances;
  }
}

if (typeof window !== 'undefined') {
  (window as any).PdfCompiler = PdfCompiler;
  (window as any).ExtPdfCompiler = PdfCompiler;
}

export const ExtPdfCompiler = PdfCompiler;
export { verifyEvidenceBundle, sha256Hex } from './core/crypto';
export { generateSampleContractPdf } from './core/sample-contract';
export { compileSignedPdf } from './core/compiler';
export { AuditTrail } from './core/audit';
export * from './types';
export default PdfCompiler;
