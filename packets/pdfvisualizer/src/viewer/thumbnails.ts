export class ThumbnailManager {
  private container: HTMLElement;
  private pdfDoc: any;
  private onSelectPage: (pageNum: number) => void;
  private activePage: number = 1;

  constructor(container: HTMLElement, pdfDoc: any, onSelectPage: (pageNum: number) => void) {
    this.container = container;
    this.pdfDoc = pdfDoc;
    this.onSelectPage = onSelectPage;
  }

  public async renderThumbnails(): Promise<void> {
    if (!this.pdfDoc) return;
    this.container.innerHTML = '';
    const numPages = this.pdfDoc.numPages;

    for (let p = 1; p <= numPages; p++) {
      const card = document.createElement('div');
      card.className = `ext-pdf-thumb-card ${p === this.activePage ? 'active' : ''}`;
      card.dataset.page = p.toString();

      const wrap = document.createElement('div');
      wrap.className = 'ext-pdf-thumb-wrap';

      const canvas = document.createElement('canvas');
      wrap.appendChild(canvas);

      const numLabel = document.createElement('span');
      numLabel.className = 'ext-pdf-thumb-num';
      numLabel.textContent = `Pagina ${p}`;

      card.appendChild(wrap);
      card.appendChild(numLabel);

      card.addEventListener('click', () => {
        this.setActivePage(p);
        this.onSelectPage(p);
      });

      this.container.appendChild(card);
      this.renderThumbnailCanvas(p, canvas);
    }
  }

  private async renderThumbnailCanvas(pageNum: number, canvas: HTMLCanvasElement): Promise<void> {
    try {
      const page = await this.pdfDoc.getPage(pageNum);
      const viewportRef = page.getViewport({ scale: 1.0 });
      const thumbScale = 130 / viewportRef.width;
      const viewport = page.getViewport({ scale: thumbScale });

      const outputScale = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;

      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined;
      await page.render({ canvasContext: ctx, viewport, transform }).promise;
    } catch {
      // Thumbnail render fallback
    }
  }

  public setActivePage(pageNum: number): void {
    this.activePage = pageNum;
    const cards = this.container.querySelectorAll('.ext-pdf-thumb-card');
    cards.forEach(c => {
      if ((c as HTMLElement).dataset.page === pageNum.toString()) {
        c.classList.add('active');
      } else {
        c.classList.remove('active');
      }
    });
  }
}
