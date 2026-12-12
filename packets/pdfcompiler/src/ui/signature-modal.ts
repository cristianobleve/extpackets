import { SignaturePayload } from '../types';
import { ICONS } from './icons';

export interface SignatureModalOptions {
  label: string;
  initialText?: string;
  consentStatement: string;
  requireConsent: boolean;
  onSave: (payload: SignaturePayload, consentAccepted: boolean) => void;
}

export class SignatureModal {
  private root: HTMLElement;
  private overlay: HTMLElement | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  public open(options: SignatureModalOptions): void {
    this.close();

    const overlay = document.createElement('div');
    overlay.className = 'ext-pc-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', options.label);

    overlay.innerHTML = `
      <div class="ext-pc-modal">
        <div class="ext-pc-modal-header">
          <div class="ext-pc-modal-title">${this.escape(options.label)}</div>
          <button type="button" class="ext-pc-dock-btn ext-pc-dock-btn-sm" data-action="close" aria-label="Close modal">
            ${ICONS.close}
          </button>
        </div>

        <div class="ext-pc-seg-tabs" role="tablist">
          <button type="button" class="ext-pc-seg-btn active" data-mode="draw" role="tab" aria-selected="true">${ICONS.pen} <span>Draw</span></button>
          <button type="button" class="ext-pc-seg-btn" data-mode="type" role="tab" aria-selected="false">${ICONS.type} <span>Type</span></button>
          <button type="button" class="ext-pc-seg-btn" data-mode="upload" role="tab" aria-selected="false">${ICONS.upload} <span>Upload</span></button>
        </div>

        <div class="ext-pc-modal-body">
          <div class="ext-pc-sig-pane active" data-pane="draw">
            <div class="ext-pc-canvas-wrap">
              <canvas class="ext-pc-sig-canvas" id="ext-pc-sig-canvas"></canvas>
              <span class="ext-pc-canvas-hint">Sign inside this area</span>
              <button type="button" class="ext-pc-clear-btn" data-action="clear">${ICONS.trash} Clear</button>
            </div>
          </div>

          <div class="ext-pc-sig-pane" data-pane="type">
            <label class="ext-pc-input-label" for="ext-pc-type-input">Full name or initials</label>
            <input type="text" class="ext-pc-text-input" id="ext-pc-type-input" placeholder="Jordan Ellis" value="${this.escape(options.initialText || '')}" />
            <div class="ext-pc-type-preview" id="ext-pc-type-preview">${this.escape(options.initialText || 'Signature preview')}</div>
          </div>

          <div class="ext-pc-sig-pane" data-pane="upload">
            <label class="ext-pc-upload-zone" for="ext-pc-upload-input">
              <span class="ext-pc-upload-icon">${ICONS.upload}</span>
              <span>Choose a PNG or JPEG signature image</span>
              <input type="file" id="ext-pc-upload-input" accept="image/png,image/jpeg" style="display:none;" />
            </label>
            <div class="ext-pc-upload-preview" id="ext-pc-upload-preview" hidden></div>
          </div>

          ${options.requireConsent ? `
          <label class="ext-pc-consent-row">
            <input type="checkbox" id="ext-pc-consent-check" />
            <span>${this.escape(options.consentStatement)}</span>
          </label>
          ` : ''}

          <div class="ext-pc-modal-error" id="ext-pc-modal-error" hidden></div>
        </div>

        <div class="ext-pc-modal-footer">
          <button type="button" class="ext-pc-btn" data-action="close">Cancel</button>
          <button type="button" class="ext-pc-btn ext-pc-btn-primary" data-action="apply">${ICONS.check} Apply signature</button>
        </div>
      </div>
    `;

    this.root.appendChild(overlay);
    this.overlay = overlay;

    let activeMode: 'draw' | 'type' | 'upload' = 'draw';
    let hasDrawn = false;
    let uploadedDataUrl = '';

    // Setup high-DPI canvas
    const canvas = overlay.querySelector<HTMLCanvasElement>('#ext-pc-sig-canvas')!;
    const hint = overlay.querySelector<HTMLElement>('.ext-pc-canvas-hint')!;
    const ctx = canvas.getContext('2d')!;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.max(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#111115';
    };

    requestAnimationFrame(() => {
      overlay.classList.add('open');
      resizeCanvas();
    });

    let drawing = false;
    let lastX = 0;
    let lastY = 0;

    const getPoint = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    canvas.addEventListener('pointerdown', (e) => {
      drawing = true;
      canvas.setPointerCapture(e.pointerId);
      const pt = getPoint(e);
      lastX = pt.x;
      lastY = pt.y;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      hasDrawn = true;
      hint.style.opacity = '0';
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const pt = getPoint(e);
      const midX = (lastX + pt.x) / 2;
      const midY = (lastY + pt.y) / 2;
      ctx.quadraticCurveTo(lastX, lastY, midX, midY);
      ctx.stroke();
      lastX = pt.x;
      lastY = pt.y;
    });

    const stopDraw = () => {
      drawing = false;
    };
    canvas.addEventListener('pointerup', stopDraw);
    canvas.addEventListener('pointercancel', stopDraw);

    overlay.querySelector('[data-action="clear"]')?.addEventListener('click', () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hasDrawn = false;
      hint.style.opacity = '1';
    });

    // Type preview
    const typeInput = overlay.querySelector<HTMLInputElement>('#ext-pc-type-input')!;
    const typePreview = overlay.querySelector<HTMLElement>('#ext-pc-type-preview')!;
    typeInput.addEventListener('input', () => {
      typePreview.textContent = typeInput.value.trim() || 'Signature preview';
    });

    // Upload image
    const uploadInput = overlay.querySelector<HTMLInputElement>('#ext-pc-upload-input')!;
    const uploadPreview = overlay.querySelector<HTMLElement>('#ext-pc-upload-preview')!;
    uploadInput.addEventListener('change', () => {
      const file = uploadInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        uploadedDataUrl = String(reader.result || '');
        uploadPreview.innerHTML = `<img src="${uploadedDataUrl}" alt="Uploaded signature" />`;
        uploadPreview.hidden = false;
      };
      reader.readAsDataURL(file);
    });

    // Mode tabs
    overlay.querySelectorAll<HTMLButtonElement>('.ext-pc-seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeMode = (btn.dataset.mode || 'draw') as 'draw' | 'type' | 'upload';
        overlay.querySelectorAll('.ext-pc-seg-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        overlay.querySelectorAll('.ext-pc-sig-pane').forEach((p) => {
          p.classList.toggle('active', (p as HTMLElement).dataset.pane === activeMode);
        });
        if (activeMode === 'draw') resizeCanvas();
      });
    });

    const showError = (msg: string) => {
      const errEl = overlay.querySelector<HTMLElement>('#ext-pc-modal-error')!;
      errEl.textContent = msg;
      errEl.hidden = false;
    };

    const closeAll = () => this.close();
    overlay.querySelectorAll('[data-action="close"]').forEach((btn) => btn.addEventListener('click', closeAll));
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeAll();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAll();
        document.removeEventListener('keydown', onKeyDown);
      }
    };
    document.addEventListener('keydown', onKeyDown);

    // Apply signature
    overlay.querySelector('[data-action="apply"]')?.addEventListener('click', () => {
      const consentCheck = overlay.querySelector<HTMLInputElement>('#ext-pc-consent-check');
      if (options.requireConsent && (!consentCheck || !consentCheck.checked)) {
        showError('Accept the electronic signature consent statement to continue.');
        return;
      }

      let dataUrl = '';
      let text: string | undefined;

      if (activeMode === 'draw') {
        if (!hasDrawn) {
          showError('Draw your signature before applying.');
          return;
        }
        dataUrl = canvas.toDataURL('image/png');
      } else if (activeMode === 'type') {
        const val = typeInput.value.trim();
        if (!val) {
          showError('Enter your name or initials.');
          return;
        }
        text = val;
        dataUrl = this.renderTypedSignatureToPng(val);
      } else {
        if (!uploadedDataUrl) {
          showError('Upload a PNG or JPEG signature image.');
          return;
        }
        dataUrl = uploadedDataUrl;
      }

      options.onSave(
        {
          mode: activeMode,
          dataUrl,
          text,
          fontFamily: activeMode === 'type' ? 'Georgia, serif' : undefined,
          createdAt: new Date().toISOString()
        },
        consentCheck ? consentCheck.checked : true
      );
      document.removeEventListener('keydown', onKeyDown);
      this.close();
    });
  }

  private renderTypedSignatureToPng(text: string): string {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 180;
    const cx = c.getContext('2d')!;
    cx.clearRect(0, 0, c.width, c.height);
    cx.fillStyle = '#111115';
    cx.font = 'italic 58px Georgia, "Times New Roman", serif';
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.fillText(text, c.width / 2, c.height / 2);
    return c.toDataURL('image/png');
  }

  public close(): void {
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
  }

  private escape(str: string): string {
    return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
