import { ExtPDFConfig } from '../types';

export class PDFRenderer {
  private config: ExtPDFConfig;
  private pdfDoc: any = null;
  private currentPage: number = 1;
  private currentScale: number = 1.0;
  private rotation: number = 0;
  private zoomMode: 'fit-width' | 'fit-page' | 'custom' = 'fit-width';
  private container: HTMLElement;
  private renderQueue: Map<number, Promise<any>> = new Map();
  private isRendering = false;

  constructor(container: HTMLElement, config: ExtPDFConfig) {
    this.container = container;
    this.config = config;
  }

  /**
   * Ensure PDF.js is loaded in the browser environment
   */
  public async ensurePdfJs(): Promise<any> {
    const w = window as any;
    if (w.pdfjsLib) {
      if (!w.pdfjsLib.GlobalWorkerOptions.workerSrc) {
        w.pdfjsLib.GlobalWorkerOptions.workerSrc = this.config.workerSrc || 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';
      }
      return w.pdfjsLib;
    }

    try {
      // Try ESM dynamic import first
      const pdfjs: any = await import('pdfjs-dist');
      if (pdfjs && typeof pdfjs.getDocument === 'function') {
        if (!pdfjs.GlobalWorkerOptions.workerSrc) {
          pdfjs.GlobalWorkerOptions.workerSrc = this.config.workerSrc || 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';
        }
        w.pdfjsLib = pdfjs;
        return pdfjs;
      }
    } catch {
      // Fallback: load via script tag from CDN
    }

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs';
      script.onload = () => {
        if (w.pdfjsLib) {
          w.pdfjsLib.GlobalWorkerOptions.workerSrc = this.config.workerSrc || 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';
          resolve(w.pdfjsLib);
        } else {
          // If loaded as module, import it dynamically
          import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs' as any)
            .then((mod) => {
              w.pdfjsLib = mod;
              mod.GlobalWorkerOptions.workerSrc = this.config.workerSrc || 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';
              resolve(mod);
            })
            .catch(reject);
        }
      };
      script.onerror = () => reject(new Error('Failed to load PDF.js engine from CDN'));
      document.head.appendChild(script);
    });
  }

  /**
   * Load PDF Document from URL, Blob, File, or ArrayBuffer
   */
  public async loadDocument(src: string | File | Blob | ArrayBuffer | Uint8Array): Promise<any> {
    const pdfjs = await this.ensurePdfJs();

    let loadingTask;
    if (typeof src === 'string') {
      loadingTask = pdfjs.getDocument({
        url: src,
        cMapUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/cmaps/',
        cMapPacked: true
      });
    } else if (src instanceof Blob) {
      const buffer = await src.arrayBuffer();
      loadingTask = pdfjs.getDocument({ data: buffer });
    } else {
      loadingTask = pdfjs.getDocument({ data: src });
    }

    this.pdfDoc = await loadingTask.promise;
    return this.pdfDoc;
  }

  public getDocument(): any {
    return this.pdfDoc;
  }

  public getPageCount(): number {
    return this.pdfDoc ? this.pdfDoc.numPages : 0;
  }

  public getCurrentPage(): number {
    return this.currentPage;
  }

  public setCurrentPage(pageNum: number): void {
    if (this.pdfDoc && pageNum >= 1 && pageNum <= this.pdfDoc.numPages) {
      this.currentPage = pageNum;
    }
  }

  public getScale(): number {
    return this.currentScale;
  }

  public setRotation(deg: number): void {
    this.rotation = (deg % 360);
    this.renderAllPages();
  }

  public rotateClockwise(): void {
    this.rotation = (this.rotation + 90) % 360;
    this.renderAllPages();
  }

  public setZoom(zoom: 'fit-width' | 'fit-page' | number): void {
    if (typeof zoom === 'string') {
      this.zoomMode = zoom;
    } else {
      this.zoomMode = 'custom';
      this.currentScale = Math.min(Math.max(zoom, this.config.features?.viewer?.minZoom || 0.5), this.config.features?.viewer?.maxZoom || 3.0);
    }
    this.renderAllPages();
  }

  /**
   * Renders all document pages into the scrollable viewport container
   */
  public async renderAllPages(): Promise<void> {
    if (!this.pdfDoc) return;
    this.container.innerHTML = '';

    // Calculate fit-width scale using page 1 as reference if in fit-width mode
    const firstPage = await this.pdfDoc.getPage(1);
    const viewportRef = firstPage.getViewport({ scale: 1.0, rotation: this.rotation });
    const availableWidth = this.container.clientWidth - 48; // padding

    if (this.zoomMode === 'fit-width') {
      this.currentScale = Math.max(0.6, availableWidth / viewportRef.width);
    } else if (this.zoomMode === 'fit-page') {
      const availableHeight = this.container.clientHeight - 48;
      this.currentScale = Math.min(availableWidth / viewportRef.width, availableHeight / viewportRef.height);
    }

    const numPages = this.pdfDoc.numPages;
    for (let p = 1; p <= numPages; p++) {
      const pageWrapper = document.createElement('div');
      pageWrapper.className = 'ext-pdf-page-container';
      pageWrapper.dataset.pageNumber = p.toString();
      pageWrapper.id = `ext-pdf-page-${p}`;

      const canvas = document.createElement('canvas');
      pageWrapper.appendChild(canvas);

      // Watermark if configured
      if (this.config.security?.watermarkText) {
        const wm = document.createElement('div');
        wm.className = 'ext-pdf-watermark';
        wm.textContent = this.config.security.watermarkText;
        pageWrapper.appendChild(wm);
      }

      this.container.appendChild(pageWrapper);
      this.renderPage(p, canvas, pageWrapper);
    }
  }

  /**
   * Render single page canvas and text selection layer
   */
  public async renderPage(pageNum: number, canvas: HTMLCanvasElement, pageWrapper: HTMLElement): Promise<void> {
    const page = await this.pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: this.currentScale, rotation: this.rotation });

    const outputScale = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
    canvas.width = Math.floor(viewport.width * outputScale);
    canvas.height = Math.floor(viewport.height * outputScale);
    canvas.style.width = `${viewport.width}px`;
    canvas.style.height = `${viewport.height}px`;

    pageWrapper.style.width = `${viewport.width}px`;
    pageWrapper.style.height = `${viewport.height}px`;

    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined;
    const renderContext = {
      canvasContext: ctx,
      viewport: viewport,
      transform
    };

    await page.render(renderContext).promise;

    // Render Text Layer for copy/paste and text selection
    if (this.config.features?.viewer?.renderTextLayer !== false) {
      await this.renderTextLayer(page, viewport, pageWrapper);
    }

    // Render Interactive Link Layer (PDF Link annotations + plain-text URLs)
    await this.renderLinkLayer(page, viewport, pageWrapper);
  }

  /**
   * Build text layer overlay
   */
  private async renderTextLayer(page: any, viewport: any, pageWrapper: HTMLElement): Promise<void> {
    let textLayerDiv = pageWrapper.querySelector('.ext-pdf-text-layer') as HTMLElement;
    if (textLayerDiv) {
      textLayerDiv.innerHTML = '';
    } else {
      textLayerDiv = document.createElement('div');
      textLayerDiv.className = 'ext-pdf-text-layer';
      pageWrapper.appendChild(textLayerDiv);
    }

    try {
      const textContent = await page.getTextContent();
      const measureCanvas = document.createElement('canvas');
      const measureCtx = measureCanvas.getContext('2d');
      for (const item of textContent.items) {
        if (!item.str) continue;
        const tx = (window as any).pdfjsLib?.Util?.transform(viewport.transform, item.transform);
        if (!tx) continue;

        const fontSize = Math.max(1, item.height * this.currentScale);
        const span = document.createElement('span');
        span.textContent = item.str;
        span.style.left = `${tx[4]}px`;
        span.style.top = `${tx[5] - fontSize * 0.85}px`;
        span.style.fontSize = `${fontSize}px`;
        span.style.fontFamily = 'Helvetica, Arial, sans-serif';
        if (measureCtx && item.width > 0) {
          measureCtx.font = `${fontSize}px Helvetica, Arial, sans-serif`;
          const measuredWidth = measureCtx.measureText(item.str).width;
          const targetWidth = item.width * this.currentScale;
          if (measuredWidth > 0 && targetWidth > 0) {
            span.style.transform = `scaleX(${targetWidth / measuredWidth})`;
          }
        }
        textLayerDiv.appendChild(span);
      }
    } catch {
      // Text layer extraction optional fallback
    }
  }

  /**
   * Build interactive Link Layer over PDF annotations and plain-text URLs
   */
  private async renderLinkLayer(page: any, viewport: any, pageWrapper: HTMLElement): Promise<void> {
    let linkLayer = pageWrapper.querySelector('.ext-pdf-link-layer') as HTMLElement;
    if (linkLayer) {
      linkLayer.innerHTML = '';
    } else {
      linkLayer = document.createElement('div');
      linkLayer.className = 'ext-pdf-link-layer';
      pageWrapper.appendChild(linkLayer);
    }

    const addHotspot = (left: number, top: number, width: number, height: number, url: string | null, dest: any) => {
      if (width < 4 || height < 4) return;
      const a = document.createElement('a');
      a.className = 'ext-pdf-link-hotspot';
      a.style.left = `${left}px`;
      a.style.top = `${top}px`;
      a.style.width = `${width}px`;
      a.style.height = `${height}px`;

      const tooltip = document.createElement('span');
      tooltip.className = 'ext-pdf-link-tooltip';

      if (url) {
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        const shortUrl = url.length > 48 ? url.slice(0, 45) + '...' : url;
        tooltip.textContent = `Open link: ${shortUrl}`;
      } else if (dest) {
        a.href = '#';
        tooltip.textContent = 'Go to section';
        a.addEventListener('click', async (e) => {
          e.preventDefault();
          try {
            const resolved = typeof dest === 'string' ? await this.pdfDoc.getDestination(dest) : dest;
            if (Array.isArray(resolved) && resolved[0]) {
              const pageIdx = await this.pdfDoc.getPageIndex(resolved[0]);
              this.scrollToPage(pageIdx + 1);
            }
          } catch {
            // ignore unresolvable internal destination
          }
        });
      } else {
        return;
      }

      a.appendChild(tooltip);
      linkLayer.appendChild(a);
    };

    try {
      const annotations = await page.getAnnotations();
      for (const ann of annotations) {
        if (ann.subtype !== 'Link' || !ann.rect) continue;
        const rect = viewport.convertToViewportRectangle(ann.rect);
        const left = Math.min(rect[0], rect[2]);
        const top = Math.min(rect[1], rect[3]);
        const width = Math.abs(rect[2] - rect[0]);
        const height = Math.abs(rect[3] - rect[1]);
        const href = ann.url || ann.unsafeUrl || null;
        addHotspot(left, top, width, height, href, ann.dest);
      }
    } catch {
      // Annotations optional
    }

    // Also detect plain-text URLs if no annotation covered them
    try {
      const textContent = await page.getTextContent();
      const urlRegex = /https?:\/\/[^\s<>"')\]]+/gi;
      for (const item of textContent.items) {
        if (!item.str) continue;
        const match = item.str.match(urlRegex);
        if (!match) continue;
        const tx = (window as any).pdfjsLib?.Util?.transform(viewport.transform, item.transform);
        if (!tx) continue;
        const fontPx = Math.max(10, item.height * this.currentScale);
        const estWidth = Math.max(40, (item.width || item.str.length * 5) * this.currentScale);
        addHotspot(Math.floor(tx[4]), Math.floor(tx[5] - fontPx), Math.ceil(estWidth), Math.ceil(fontPx * 1.25), match[0], null);
      }
    } catch {
      // Plain-text URL detection optional
    }
  }

  /**
   * Scroll directly to page
   */
  public scrollToPage(pageNum: number): void {
    const pageEl = this.container.querySelector(`#ext-pdf-page-${pageNum}`) as HTMLElement;
    if (pageEl) {
      this.currentPage = pageNum;
      pageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}
