import ChevronLeft from 'reicon/icons/ChevronLeft';
import ChevronRight from 'reicon/icons/ChevronRight';
import Fullscreen from 'reicon/icons/Fullscreen';
import Download from 'reicon/icons/Download';
import Refresh from 'reicon/icons/Refresh';
import Restart from 'reicon/icons/Restart';
import ShieldCheck from 'reicon/icons/ShieldCheck';
import X from 'reicon/icons/X';

const LB_ICONS = {
  prev: ChevronLeft.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  next: ChevronRight.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  fullscreen: Fullscreen.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  download: Download.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  rotate: Refresh.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  reset: Restart.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  shield: ShieldCheck.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  close: X.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' })
};

export interface LightboxItem {
  src: string;
  caption?: string;
  alt?: string;
  tag?: string;
  type?: 'image' | 'video';
  poster?: string;
}

export interface LightboxUIOptions {
  showCounter?: boolean;
  showDrmBadge?: boolean;
  showZoomControls?: boolean;
  showRotate?: boolean;
  showReset?: boolean;
  showFullscreen?: boolean;
  showDownload?: boolean;
  showThumbnails?: boolean;
  showCaption?: boolean;
  showHints?: boolean;
  showArrows?: boolean;
}

export type LightboxVideoRenderer =
  | 'native'
  | 'ext-player'
  | ((item: LightboxItem, container: HTMLElement) => (() => void) | void);

export interface ExtLightboxOptions {
  items: LightboxItem[];
  startIndex?: number;
  drm?: boolean;
  allowZoom?: boolean;
  allowRotate?: boolean;
  allowDownload?: boolean;
  showThumbnails?: boolean;
  videoRenderer?: LightboxVideoRenderer;
  videoPlayerClass?: unknown;
  videoPlayerOptions?: Record<string, unknown>;
  ui?: LightboxUIOptions;
}

const LIGHTBOX_STYLES = `
.ext-lightbox-overlay {
  --ext-lb-bg: rgba(0, 0, 0, 0.94);
  --ext-lb-surface: rgba(12, 12, 14, 0.88);
  --ext-lb-surface-hover: rgba(255, 255, 255, 0.15);
  --ext-lb-border: rgba(255, 255, 255, 0.08);
  --ext-lb-text: #ffffff;
  --ext-lb-text-muted: rgba(255, 255, 255, 0.7);
  --ext-lb-ease: cubic-bezier(0.16, 1, 0.3, 1);
  --ext-lb-font: 'Instrument Sans Variable', 'Instrument Sans', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;

  position: fixed;
  inset: 0;
  width: 100%;
  height: 100dvh;
  background: var(--ext-lb-bg);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  z-index: 9999999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: max(14px, env(safe-area-inset-top, 14px)) max(16px, env(safe-area-inset-right, 16px)) max(14px, env(safe-area-inset-bottom, 14px)) max(16px, env(safe-area-inset-left, 16px));
  color: var(--ext-lb-text);
  font-family: var(--ext-lb-font);
  box-sizing: border-box;
  user-select: none;
  -webkit-user-select: none;
  isolation: isolate;
  animation: extLbFadeIn 0.2s var(--ext-lb-ease);
}

.ext-lightbox-overlay *,
.ext-lightbox-overlay *::before,
.ext-lightbox-overlay *::after {
  box-sizing: border-box;
}

@keyframes extLbFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.ext-lightbox-header {
  width: 100%;
  max-width: 1280px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  z-index: 20;
  gap: 12px;
  flex-shrink: 0;
}

.ext-lightbox-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ext-lightbox-pill-badge {
  background: var(--ext-lb-surface);
  border: 1px solid var(--ext-lb-border);
  color: var(--ext-lb-text);
  font-size: 0.8125rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 6px 12px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.ext-lightbox-drm-badge {
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.3);
  color: #34d399;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.ext-lightbox-toolbar {
  display: flex;
  align-items: center;
  gap: 4px;
  background: var(--ext-lb-surface);
  border: 1px solid var(--ext-lb-border);
  border-radius: 9999px;
  padding: 4px;
}

.ext-lightbox-tool-btn {
  background: transparent;
  border: none;
  color: var(--ext-lb-text-muted);
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  transition: background-color 0.15s var(--ext-lb-ease), color 0.15s var(--ext-lb-ease), transform 0.12s var(--ext-lb-ease);
}

.ext-lightbox-tool-btn:hover {
  background: var(--ext-lb-surface-hover);
  color: var(--ext-lb-text);
  transform: scale(1.05);
}

.ext-lightbox-tool-btn:active {
  transform: scale(0.94);
}

.ext-lightbox-tool-btn:focus-visible,
.ext-lightbox-nav:focus-visible,
.ext-lightbox-thumb:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 2px;
}

.ext-lightbox-tool-btn svg {
  width: 16px;
  height: 16px;
  stroke: currentColor;
  stroke-width: 1.9;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  display: block;
  pointer-events: none;
}

.ext-lightbox-btn-close {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.08);
}

.ext-lightbox-btn-close:hover {
  background: rgba(239, 68, 68, 0.25);
  color: #fecaca;
}

.ext-lightbox-zoom-badge {
  padding: 0 8px;
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--ext-lb-text-muted);
  min-width: 44px;
  text-align: center;
}

.ext-lightbox-viewport {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  touch-action: none;
}

.ext-lightbox-stage {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  max-width: 90vw;
  max-height: 100%;
}

.ext-lightbox-img,
.ext-lightbox-video {
  max-width: min(92vw, 1280px);
  max-height: calc(100dvh - 160px);
  width: auto;
  height: auto;
  border-radius: 14px;
  corner-shape: squircle;
  border: 1px solid var(--ext-lb-border);
  box-shadow: 0 24px 60px -12px rgba(0, 0, 0, 0.85);
  transition: opacity 0.16s var(--ext-lb-ease), filter 0.2s ease;
  user-select: none;
  -webkit-user-select: none;
  object-fit: contain;
  background: #09090b;
  display: block;
}

.ext-lightbox-player-host {
  width: min(90vw, 1040px);
  max-height: calc(100dvh - 170px);
  aspect-ratio: 16 / 9;
  border-radius: 14px;
  corner-shape: squircle;
  overflow: hidden;
  border: 1px solid var(--ext-lb-border);
  box-shadow: 0 24px 60px -12px rgba(0, 0, 0, 0.85);
  background: #000000;
}

.ext-lightbox-spinner {
  position: absolute;
  width: 28px;
  height: 28px;
  border: 2px solid rgba(255, 255, 255, 0.16);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: extLbSpin 0.7s linear infinite;
  pointer-events: none;
  display: none;
}

.ext-lightbox-spinner.active {
  display: block;
}

@keyframes extLbSpin {
  to { transform: rotate(360deg); }
}

.ext-lightbox-error {
  display: none;
  padding: 20px 28px;
  border-radius: 10px;
  background: var(--ext-lb-surface);
  border: 1px solid var(--ext-lb-border);
  color: var(--ext-lb-text-muted);
  font-size: 0.875rem;
  text-align: center;
}

.ext-lightbox-error.active {
  display: block;
}

.ext-lightbox-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: var(--ext-lb-surface);
  border: 1px solid var(--ext-lb-border);
  color: var(--ext-lb-text);
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.15s var(--ext-lb-ease), border-color 0.15s var(--ext-lb-ease), transform 0.12s var(--ext-lb-ease);
  z-index: 25;
  padding: 0;
}

.ext-lightbox-nav:hover {
  background: var(--ext-lb-surface-hover);
  border-color: rgba(255, 255, 255, 0.28);
}

.ext-lightbox-nav:active {
  transform: translateY(-50%) scale(0.94);
}

.ext-lightbox-nav.prev { left: 16px; }
.ext-lightbox-nav.next { right: 16px; }

.ext-lightbox-nav svg {
  width: 20px;
  height: 20px;
  stroke: currentColor;
  stroke-width: 2;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ext-lightbox-bottom {
  width: 100%;
  max-width: 960px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  z-index: 20;
  flex-shrink: 0;
}

.ext-lightbox-thumbs {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  overflow-x: auto;
  padding: 4px;
  scrollbar-width: none;
}

.ext-lightbox-thumbs::-webkit-scrollbar {
  display: none;
}

.ext-lightbox-thumb {
  width: 48px;
  height: 36px;
  border-radius: 8px;
  corner-shape: squircle;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: #09090b;
  padding: 0;
  cursor: pointer;
  opacity: 0.5;
  flex-shrink: 0;
  transition: opacity 0.15s var(--ext-lb-ease), border-color 0.15s var(--ext-lb-ease);
}

.ext-lightbox-thumb:hover {
  opacity: 0.85;
}

.ext-lightbox-thumb.active {
  opacity: 1;
  border-color: #ffffff;
}

.ext-lightbox-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.ext-lightbox-footer {
  background: var(--ext-lb-surface);
  border: 1px solid var(--ext-lb-border);
  border-radius: 9999px;
  padding: 7px 18px;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--ext-lb-text);
  max-width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.ext-lightbox-footer-caption {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 420px;
}

.ext-lightbox-footer-hints {
  font-size: 0.75rem;
  color: var(--ext-lb-text-muted);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ext-lightbox-footer kbd {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 4px;
  padding: 1px 5px;
  font-size: 0.6875rem;
  font-family: inherit;
  color: #ffffff;
}

.ext-lightbox-drm-shield {
  position: fixed;
  inset: 0;
  background: #000000;
  z-index: 10000000;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.1s ease;
}

.ext-lightbox-drm-shield.active {
  opacity: 1;
  pointer-events: auto;
}

.ext-lightbox-shield-card {
  background: #09090b;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 18px;
  corner-shape: squircle;
  padding: 28px 32px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  max-width: 400px;
}

.ext-lightbox-shield-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.35);
  color: #34d399;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ext-lightbox-shield-icon svg {
  width: 22px;
  height: 22px;
  stroke: currentColor;
  stroke-width: 2;
  fill: none;
}

.ext-lightbox-shield-title {
  font-size: 1rem;
  font-weight: 600;
  color: #ffffff;
}

.ext-lightbox-shield-text {
  font-size: 0.8125rem;
  color: rgba(255, 255, 255, 0.6);
  line-height: 1.5;
}

@media (max-width: 640px) {
  .ext-lightbox-footer-hints,
  .ext-lightbox-drm-badge span {
    display: none;
  }
  .ext-lightbox-nav {
    width: 38px;
    height: 38px;
  }
  .ext-lightbox-nav.prev { left: 8px; }
  .ext-lightbox-nav.next { right: 8px; }
}

@media (prefers-reduced-motion: reduce) {
  .ext-lightbox-overlay,
  .ext-lightbox-tool-btn,
  .ext-lightbox-nav,
  .ext-lightbox-thumb,
  .ext-lightbox-img {
    animation: none;
    transition: none;
  }
}

@media print {
  .ext-lightbox-overlay,
  .ext-lightbox-img,
  .ext-lightbox-viewport {
    display: none !important;
    visibility: hidden !important;
  }
}
`;

export class ExtLightbox {
  private options: ExtLightboxOptions;
  private overlay?: HTMLElement;
  private currentIndex: number = 0;
  private scale: number = 1;
  private rotation: number = 0;
  private translateX: number = 0;
  private translateY: number = 0;
  private isDragging: boolean = false;
  private dragStartX: number = 0;
  private dragStartY: number = 0;
  private isDrmBlackout: boolean = false;
  private touchStartX: number = 0;
  private touchStartY: number = 0;
  private initialPinchDist: number = 0;
  private initialPinchScale: number = 1;
  private activeVideoCleanup?: () => void;

  private handleKeydown = (e: KeyboardEvent) => {
    if (
      this.options.drm !== false &&
      (e.key === 'Meta' ||
        e.key === 'OS' ||
        e.code?.includes('Meta') ||
        e.key === 'PrintScreen' ||
        (e.ctrlKey && e.key === 'p') ||
        (e.ctrlKey && e.shiftKey && (e.key === 's' || e.key === 'S' || e.key === 'I')))
    ) {
      this.triggerDrmShield();
    }

    if (e.key === 'Escape') {
      this.close();
    } else if (e.key === 'ArrowRight') {
      this.next();
    } else if (e.key === 'ArrowLeft') {
      this.prev();
    } else if (e.key === '+' || e.key === '=') {
      this.zoomIn();
    } else if (e.key === '-' || e.key === '_') {
      this.zoomOut();
    } else if (e.key === '0') {
      this.resetTransform();
    } else if (e.key === 'r' || e.key === 'R') {
      this.rotate();
    } else if (e.key === 'f' || e.key === 'F') {
      this.toggleFullscreen();
    }
  };

  private handleKeyup = (e: KeyboardEvent) => {
    if (e.key === 'Meta' || e.key === 'OS' || e.code?.includes('Meta')) {
      if (document.hasFocus()) {
        setTimeout(() => this.hideDrmShield(), 300);
      }
    }
  };

  private handleWindowBlur = () => {
    if (this.options.drm !== false) this.triggerDrmShield();
  };

  private handleWindowFocus = () => {
    if (this.options.drm !== false && this.isDrmBlackout) {
      setTimeout(() => this.hideDrmShield(), 250);
    }
  };

  private handleVisibilityChange = () => {
    if (this.options.drm !== false) {
      if (document.visibilityState === 'hidden') {
        this.triggerDrmShield();
      } else {
        setTimeout(() => this.hideDrmShield(), 250);
      }
    }
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (!this.isDragging) return;
    this.translateX = e.clientX - this.dragStartX;
    this.translateY = e.clientY - this.dragStartY;
    this.updateTransform();
  };

  private handleMouseUp = () => {
    if (!this.isDragging) return;
    this.isDragging = false;
    const img = this.overlay?.querySelector<HTMLElement>('#img');
    if (img) img.style.cursor = this.scale > 1.05 ? 'grab' : 'default';
  };

  constructor(options: ExtLightboxOptions) {
    this.options = {
      drm: true,
      allowZoom: true,
      allowRotate: true,
      allowDownload: false,
      showThumbnails: true,
      ...options
    };
    this.currentIndex = options.startIndex || 0;
  }

  private injectStyles(): void {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('ext-lightbox-styles')) {
      const style = document.createElement('style');
      style.id = 'ext-lightbox-styles';
      style.textContent = LIGHTBOX_STYLES;
      document.head.appendChild(style);
    }
  }

  private isVideoItem(item: LightboxItem): boolean {
    if (item.type === 'video') return true;
    if (item.type === 'image') return false;
    return /\.(mp4|webm|mov|m4v|m3u8)(\?.*)?$/i.test(item.src) || /youtube\.com|youtu\.be|vimeo\.com/i.test(item.src);
  }

  private cleanupActiveVideo(): void {
    if (this.activeVideoCleanup) {
      try {
        this.activeVideoCleanup();
      } catch {
        // ignore cleanup error
      }
      this.activeVideoCleanup = undefined;
    }
  }

  public open(index: number = 0): void {
    if (!this.options.items.length) return;
    this.currentIndex = Math.max(0, Math.min(index, this.options.items.length - 1));
    this.scale = 1;
    this.rotation = 0;
    this.translateX = 0;
    this.translateY = 0;

    this.injectStyles();
    this.cleanupListeners();
    document.addEventListener('keydown', this.handleKeydown);
    document.addEventListener('keyup', this.handleKeyup);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('focus', this.handleWindowFocus);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);

    this.render();
  }

  private triggerDrmShield(): void {
    this.isDrmBlackout = true;
    if (this.overlay) {
      const shield = this.overlay.querySelector('.ext-lightbox-drm-shield');
      const media = this.overlay.querySelector<HTMLElement>('#img');
      if (shield) shield.classList.add('active');
      if (media) media.style.filter = 'blur(40px) brightness(0)';
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText('').catch(() => {});
      }
    } catch {
      // ignore clipboard errors
    }
  }

  private hideDrmShield(): void {
    this.isDrmBlackout = false;
    if (this.overlay) {
      const shield = this.overlay.querySelector('.ext-lightbox-drm-shield');
      const media = this.overlay.querySelector<HTMLElement>('#img');
      if (shield) shield.classList.remove('active');
      if (media) media.style.filter = 'none';
    }
  }

  private updateTransform(): void {
    if (!this.overlay) return;
    const img = this.overlay.querySelector<HTMLElement>('#img');
    const zoomBadge = this.overlay.querySelector('.ext-lightbox-zoom-badge');
    if (img) {
      img.style.transform = `translate(${this.translateX}px, ${this.translateY}px) scale(${this.scale}) rotate(${this.rotation}deg)`;
      img.style.cursor = this.scale > 1.05 ? (this.isDragging ? 'grabbing' : 'grab') : 'default';
    }
    if (zoomBadge) {
      zoomBadge.textContent = `${Math.round(this.scale * 100)}%`;
    }
  }

  public zoomIn(): void {
    if (this.options.allowZoom === false) return;
    this.scale = Math.min(4, +(this.scale + 0.25).toFixed(2));
    this.updateTransform();
  }

  public zoomOut(): void {
    if (this.options.allowZoom === false) return;
    this.scale = Math.max(0.6, +(this.scale - 0.25).toFixed(2));
    if (this.scale <= 1) {
      this.translateX = 0;
      this.translateY = 0;
    }
    this.updateTransform();
  }

  public resetTransform(): void {
    this.scale = 1;
    this.rotation = 0;
    this.translateX = 0;
    this.translateY = 0;
    this.updateTransform();
  }

  public rotate(): void {
    if (this.options.allowRotate === false) return;
    this.rotation = (this.rotation + 90) % 360;
    this.updateTransform();
  }

  public toggleFullscreen(): void {
    if (!this.overlay) return;
    if (!document.fullscreenElement) {
      this.overlay.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  private updateSlide(): void {
    if (!this.overlay) return;

    const item = this.options.items[this.currentIndex] || { src: '', caption: '', alt: '' };
    const total = this.options.items.length;

    const counterBadge = this.overlay.querySelector('.ext-lightbox-counter-text');
    const footerCaption = this.overlay.querySelector('.ext-lightbox-footer-caption');
    const stage = this.overlay.querySelector('#stage') as HTMLElement;
    const downloadLink = this.overlay.querySelector<HTMLAnchorElement>('#btn-download');

    if (counterBadge) counterBadge.textContent = `${this.currentIndex + 1} / ${total}`;
    if (footerCaption) footerCaption.textContent = item.caption || item.alt || `Elemento ${this.currentIndex + 1}`;
    if (downloadLink) downloadLink.href = item.src;

    this.scale = 1;
    this.rotation = 0;
    this.translateX = 0;
    this.translateY = 0;

    if (stage) {
      this.renderStageMedia(stage, item);
    }

    this.overlay.querySelectorAll('.ext-lightbox-thumb').forEach((thumb, i) => {
      const isActive = i === this.currentIndex;
      thumb.classList.toggle('active', isActive);
      if (isActive) {
        (thumb as HTMLElement).scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    this.updateTransform();
  }

  private renderStageMedia(stage: HTMLElement, item: LightboxItem): void {
    this.cleanupActiveVideo();
    const spinner = stage.querySelector('#lb-spinner') as HTMLElement;
    const errorBox = stage.querySelector('#lb-error') as HTMLElement;
    const oldMedia = stage.querySelector('#img');
    if (oldMedia) oldMedia.remove();

    errorBox?.classList.remove('active');

    if (this.isVideoItem(item)) {
      spinner?.classList.remove('active');
      const renderer = this.options.videoRenderer || 'native';

      if (typeof renderer === 'function') {
        const host = document.createElement('div');
        host.id = 'img';
        host.className = 'ext-lightbox-player-host';
        stage.appendChild(host);
        const cleanup = renderer(item, host);
        if (typeof cleanup === 'function') {
          this.activeVideoCleanup = cleanup;
        }
        return;
      }

      if (renderer === 'ext-player') {
        const globalWin = window as unknown as { ExtPlayer?: { default?: unknown } | unknown };
        const rawCtor = this.options.videoPlayerClass || (globalWin.ExtPlayer as { default?: unknown })?.default || globalWin.ExtPlayer;
        if (typeof rawCtor === 'function') {
          const host = document.createElement('div');
          host.id = 'img';
          host.className = 'ext-lightbox-player-host';
          stage.appendChild(host);
          const PlayerCtor = rawCtor as new (target: HTMLElement, opts: Record<string, unknown>) => { destroy?: () => void };
          const instance = new PlayerCtor(host, {
            src: item.src,
            poster: item.poster,
            title: item.caption || '',
            theme: 'monochrome',
            ...this.options.videoPlayerOptions
          });
          this.activeVideoCleanup = () => instance.destroy?.();
          return;
        }
      }

      const video = document.createElement('video');
      video.id = 'img';
      video.className = 'ext-lightbox-video';
      video.src = item.src;
      if (item.poster) video.poster = item.poster;
      video.controls = true;
      video.playsInline = true;
      if (this.options.drm !== false) {
        video.setAttribute('controlsList', 'nodownload');
        video.oncontextmenu = () => false;
      }
      video.addEventListener('error', () => {
        errorBox?.classList.add('active');
        video.style.display = 'none';
      });
      stage.appendChild(video);
      this.activeVideoCleanup = () => {
        video.pause();
        video.src = '';
      };
      return;
    }

    spinner?.classList.add('active');
    const img = document.createElement('img');
    img.id = 'img';
    img.className = 'ext-lightbox-img';
    img.alt = item.alt || '';
    img.draggable = false;
    img.style.opacity = '0';
    if (this.options.drm !== false) {
      img.oncontextmenu = () => false;
    }

    img.addEventListener('load', () => {
      spinner?.classList.remove('active');
      img.style.opacity = '1';
    });

    img.addEventListener('error', () => {
      spinner?.classList.remove('active');
      errorBox?.classList.add('active');
      img.style.display = 'none';
    });

    this.bindMediaInteractions(img);
    img.src = item.src;
    stage.appendChild(img);
  }

  private render(): void {
    if (this.overlay) this.overlay.remove();

    const item = this.options.items[this.currentIndex] || { src: '', caption: '', alt: '' };
    const total = this.options.items.length;
    const ui: Required<LightboxUIOptions> = {
      showCounter: true,
      showDrmBadge: false,
      showZoomControls: false,
      showRotate: false,
      showReset: false,
      showFullscreen: true,
      showDownload: Boolean(this.options.allowDownload) && this.options.drm === false,
      showThumbnails: this.options.showThumbnails !== false && total > 1,
      showCaption: true,
      showHints: false,
      showArrows: total > 1,
      ...this.options.ui
    };

    const showThumbs = ui.showThumbnails && total > 1;
    const canDownload = ui.showDownload && this.options.drm === false;

    this.overlay = document.createElement('div');
    this.overlay.className = 'ext-lightbox-overlay';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');
    this.overlay.setAttribute('aria-label', 'Media gallery');

    this.overlay.innerHTML = `
      <div class="ext-lightbox-header">
        <div class="ext-lightbox-header-left">
          ${ui.showCounter ? `
            <div class="ext-lightbox-pill-badge">
              <span class="ext-lightbox-counter-text">${this.currentIndex + 1} / ${total}</span>
            </div>
          ` : ''}
          ${ui.showDrmBadge && this.options.drm !== false ? `
            <div class="ext-lightbox-drm-badge" title="Screen Capture Protection Active">
              ${LB_ICONS.shield}
              <span>Protected</span>
            </div>
          ` : ''}
        </div>

        <div class="ext-lightbox-toolbar">
          ${ui.showZoomControls && this.options.allowZoom !== false ? `
            <button type="button" class="ext-lightbox-tool-btn" id="btn-zoom-out" title="Zoom out (-)">
              <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
            </button>
            <span class="ext-lightbox-zoom-badge">100%</span>
            <button type="button" class="ext-lightbox-tool-btn" id="btn-zoom-in" title="Zoom in (+)">
              <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
            </button>
          ` : ''}
          ${ui.showRotate && this.options.allowRotate !== false ? `
            <button type="button" class="ext-lightbox-tool-btn" id="btn-rotate" title="Rotate 90 degrees (R)">
              ${LB_ICONS.rotate}
            </button>
          ` : ''}
          ${ui.showReset ? `
            <button type="button" class="ext-lightbox-tool-btn" id="btn-reset" title="Reset view (0)">
              ${LB_ICONS.reset}
            </button>
          ` : ''}
          ${ui.showFullscreen ? `
            <button type="button" class="ext-lightbox-tool-btn" id="btn-fullscreen" title="Fullscreen (F)">
              ${LB_ICONS.fullscreen}
            </button>
          ` : ''}
          ${canDownload ? `
            <a class="ext-lightbox-tool-btn" id="btn-download" href="${this.escapeHtml(item.src)}" download title="Download file">
              ${LB_ICONS.download}
            </a>
          ` : ''}
          <button type="button" class="ext-lightbox-tool-btn ext-lightbox-btn-close" id="close" title="Close (ESC)">
            ${LB_ICONS.close}
          </button>
        </div>
      </div>

      <div class="ext-lightbox-viewport" id="viewport">
        ${ui.showArrows && total > 1 ? `
          <button type="button" class="ext-lightbox-nav prev" id="prev" title="Previous">
            ${LB_ICONS.prev}
          </button>
        ` : ''}

        <div class="ext-lightbox-stage" id="stage">
          <div class="ext-lightbox-spinner" id="lb-spinner"></div>
          <div class="ext-lightbox-error" id="lb-error">Unable to load the requested media.</div>
        </div>

        ${ui.showArrows && total > 1 ? `
          <button type="button" class="ext-lightbox-nav next" id="next" title="Next">
            ${LB_ICONS.next}
          </button>
        ` : ''}
      </div>

      ${(showThumbs || ui.showCaption || ui.showHints) ? `
      <div class="ext-lightbox-bottom">
        ${showThumbs ? `
          <div class="ext-lightbox-thumbs" id="thumbs">
            ${this.options.items.map((it, idx) => `
              <button type="button" class="ext-lightbox-thumb ${idx === this.currentIndex ? 'active' : ''}" data-index="${idx}" title="${this.escapeHtml(it.caption || `Item ${idx + 1}`)}">
                <img src="${this.escapeHtml(it.poster || it.src)}" alt="" loading="lazy" />
              </button>
            `).join('')}
          </div>
        ` : ''}
        ${(ui.showCaption || ui.showHints) ? `
          <div class="ext-lightbox-footer">
            ${ui.showCaption ? `<span class="ext-lightbox-footer-caption">${this.escapeHtml(item.caption || item.alt || `Item ${this.currentIndex + 1}`)}</span>` : ''}
            ${ui.showHints ? `
              <span class="ext-lightbox-footer-hints">
                <kbd>←</kbd><kbd>→</kbd> Navigate
                <kbd>Wheel</kbd> Zoom
                <kbd>ESC</kbd> Close
              </span>
            ` : ''}
          </div>
        ` : ''}
      </div>
      ` : ''}

      <div class="ext-lightbox-drm-shield">
        <div class="ext-lightbox-shield-card">
          <div class="ext-lightbox-shield-icon">
            <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </div>
          <div class="ext-lightbox-shield-title">Content Protection Active</div>
          <div class="ext-lightbox-shield-text">
            Display is obscured when window focus is lost or screen capture is detected.
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.overlay);
    const stage = this.overlay.querySelector<HTMLElement>('#stage');
    if (stage) this.renderStageMedia(stage, item);

    this.bindEvents();
    this.updateTransform();
  }

  private bindMediaInteractions(img: HTMLImageElement): void {
    img.addEventListener('wheel', (e) => {
      if (this.options.allowZoom === false) return;
      e.preventDefault();
      const delta = e.deltaY * -0.002;
      this.scale = Math.min(Math.max(0.6, +(this.scale + delta).toFixed(2)), 4);
      if (this.scale <= 1) {
        this.translateX = 0;
        this.translateY = 0;
      }
      this.updateTransform();
    }, { passive: false });

    img.addEventListener('dblclick', (e) => {
      if (this.options.allowZoom === false) return;
      e.stopPropagation();
      if (this.scale > 1.2) {
        this.resetTransform();
      } else {
        this.scale = 2;
        this.updateTransform();
      }
    });

    img.addEventListener('mousedown', (e) => {
      if (this.scale > 1.05) {
        e.preventDefault();
        this.isDragging = true;
        this.dragStartX = e.clientX - this.translateX;
        this.dragStartY = e.clientY - this.translateY;
        img.style.cursor = 'grabbing';
      }
    });
  }

  private bindEvents(): void {
    if (!this.overlay) return;

    const closeBtn = this.overlay.querySelector('#close');
    const prevBtn = this.overlay.querySelector('#prev');
    const nextBtn = this.overlay.querySelector('#next');
    const btnZoomIn = this.overlay.querySelector('#btn-zoom-in');
    const btnZoomOut = this.overlay.querySelector('#btn-zoom-out');
    const btnRotate = this.overlay.querySelector('#btn-rotate');
    const btnReset = this.overlay.querySelector('#btn-reset');
    const btnFullscreen = this.overlay.querySelector('#btn-fullscreen');
    const thumbs = this.overlay.querySelector('#thumbs');
    const viewport = this.overlay.querySelector<HTMLElement>('#viewport');

    closeBtn?.addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
    prevBtn?.addEventListener('click', (e) => { e.stopPropagation(); this.prev(); });
    nextBtn?.addEventListener('click', (e) => { e.stopPropagation(); this.next(); });
    btnZoomIn?.addEventListener('click', (e) => { e.stopPropagation(); this.zoomIn(); });
    btnZoomOut?.addEventListener('click', (e) => { e.stopPropagation(); this.zoomOut(); });
    btnRotate?.addEventListener('click', (e) => { e.stopPropagation(); this.rotate(); });
    btnReset?.addEventListener('click', (e) => { e.stopPropagation(); this.resetTransform(); });
    btnFullscreen?.addEventListener('click', (e) => { e.stopPropagation(); this.toggleFullscreen(); });

    thumbs?.addEventListener('click', (e) => {
      e.stopPropagation();
      const btn = (e.target as HTMLElement).closest<HTMLElement>('.ext-lightbox-thumb');
      if (!btn) return;
      const idx = Number(btn.dataset.index);
      if (!Number.isNaN(idx) && idx !== this.currentIndex) {
        this.currentIndex = idx;
        this.updateSlide();
      }
    });

    viewport?.addEventListener('click', (e) => {
      if (e.target === viewport) this.close();
    });

    viewport?.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2 && this.options.allowZoom !== false) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        this.initialPinchDist = Math.hypot(dx, dy);
        this.initialPinchScale = this.scale;
      } else if (e.touches.length === 1) {
        this.touchStartX = e.touches[0].clientX;
        this.touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });

    viewport?.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && this.initialPinchDist > 0 && this.options.allowZoom !== false) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        this.scale = Math.min(4, Math.max(0.6, +(this.initialPinchScale * (dist / this.initialPinchDist)).toFixed(2)));
        this.updateTransform();
      }
    }, { passive: true });

    viewport?.addEventListener('touchend', (e) => {
      if (this.initialPinchDist > 0) {
        this.initialPinchDist = 0;
        return;
      }
      if (this.scale <= 1.05 && e.changedTouches.length === 1) {
        const dx = e.changedTouches[0].clientX - this.touchStartX;
        const dy = e.changedTouches[0].clientY - this.touchStartY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) this.next();
          else this.prev();
        }
      }
    }, { passive: true });
  }

  public next(): void {
    if (this.options.items.length <= 1) return;
    this.currentIndex = (this.currentIndex + 1) % this.options.items.length;
    this.updateSlide();
  }

  public prev(): void {
    if (this.options.items.length <= 1) return;
    this.currentIndex = (this.currentIndex - 1 + this.options.items.length) % this.options.items.length;
    this.updateSlide();
  }

  private cleanupListeners(): void {
    document.removeEventListener('keydown', this.handleKeydown);
    document.removeEventListener('keyup', this.handleKeyup);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('focus', this.handleWindowFocus);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  public close(): void {
    this.cleanupActiveVideo();
    this.cleanupListeners();
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = undefined;
    }
  }
}

if (typeof window !== 'undefined') {
  (window as unknown as { ExtLightbox: typeof ExtLightbox }).ExtLightbox = ExtLightbox;
}
