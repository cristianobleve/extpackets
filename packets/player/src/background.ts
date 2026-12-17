import './background.css';

export interface ExtBackgroundPlayerOptions {
  target: string | HTMLElement;
  src: string;
  poster?: string;
  preload?: 'auto' | 'metadata' | 'none';
  crossOrigin?: 'anonymous' | 'use-credentials';
  loop?: boolean;
  fadeDurationMs?: number;
  startTime?: number;
  endTime?: number;
  protectSource?: boolean;
  aspectRatio?: string;
  borderRadius?: string;
  cornerShape?: 'squircle' | 'round' | 'bevel' | 'scoop' | 'notch' | string;
  objectFit?: 'cover' | 'contain' | 'fill' | 'scale-down' | 'none';
  objectPosition?: string;
  onReady?: () => void;
  onError?: (error: MediaError | null) => void;
}

type FrameVideoElement = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: () => void) => number;
  cancelVideoFrameCallback?: (id: number) => void;
};

function resolveTarget(target: string | HTMLElement): HTMLElement {
  if (typeof target === 'string') {
    const el = document.querySelector<HTMLElement>(target);
    if (!el) {
      throw new Error(`[ExtBackgroundPlayer] Target not found: ${target}`);
    }
    return el;
  }
  return target;
}

export class ExtBackgroundPlayer {
  public readonly containerElement: HTMLElement;
  public readonly videoElement: HTMLVideoElement;
  private posterEl: HTMLElement | null = null;
  private posterImg: HTMLImageElement | null = null;
  private abortController = new AbortController();
  private frameCallbackId?: number;
  private destroyed = false;

  constructor(
    targetOrOptions: string | HTMLElement | ExtBackgroundPlayerOptions,
    userOptions?: Omit<ExtBackgroundPlayerOptions, 'target'>
  ) {
    const opts: ExtBackgroundPlayerOptions =
      typeof targetOrOptions === 'string' || targetOrOptions instanceof HTMLElement
        ? { target: targetOrOptions, ...(userOptions || { src: '' }) }
        : targetOrOptions;

    this.containerElement = resolveTarget(opts.target);
    this.containerElement.classList.add('ext-bg-root');

    if (typeof opts.fadeDurationMs === 'number' && opts.fadeDurationMs >= 0) {
      this.containerElement.style.setProperty('--ext-bg-fade-duration', `${opts.fadeDurationMs}ms`);
    }
    if (opts.aspectRatio) {
      this.containerElement.style.aspectRatio = opts.aspectRatio;
    }
    if (opts.borderRadius) {
      this.containerElement.style.borderRadius = opts.borderRadius;
      if ((opts.borderRadius === '0' || opts.borderRadius === '0px') && !opts.cornerShape) {
        (this.containerElement.style as CSSStyleDeclaration & { cornerShape?: string }).cornerShape = 'round';
      }
    }
    if (opts.cornerShape) {
      (this.containerElement.style as CSSStyleDeclaration & { cornerShape?: string }).cornerShape =
        opts.cornerShape;
    }
    if (opts.objectFit) {
      this.containerElement.style.setProperty('--ext-bg-object-fit', opts.objectFit);
    }
    if (opts.objectPosition) {
      this.containerElement.style.setProperty('--ext-bg-object-position', opts.objectPosition);
    }

    const existingVideo = this.containerElement.querySelector('video');
    this.videoElement = existingVideo || document.createElement('video');
    this.videoElement.classList.add('ext-bg-video');
    this.videoElement.playsInline = true;
    this.videoElement.muted = true;
    this.videoElement.setAttribute('muted', '');
    this.videoElement.autoplay = true;
    this.videoElement.setAttribute('autoplay', '');
    this.videoElement.loop = opts.loop ?? true;
    this.videoElement.preload = opts.preload ?? 'auto';
    if (opts.crossOrigin) {
      this.videoElement.crossOrigin = opts.crossOrigin;
    }
    if (opts.protectSource ?? true) {
      this.videoElement.setAttribute('controlsList', 'nodownload');
      this.videoElement.addEventListener('contextmenu', (e) => e.preventDefault(), {
        signal: this.abortController.signal,
      });
      this.videoElement.addEventListener('dragstart', (e) => e.preventDefault(), {
        signal: this.abortController.signal,
      });
    }

    if (!existingVideo) {
      this.containerElement.appendChild(this.videoElement);
    }

    if (opts.poster) {
      this.mountPoster(opts.poster);
    }

    const startTime = Math.max(0, opts.startTime ?? 0);
    const endTime = Math.max(0, opts.endTime ?? 0);
    const signal = this.abortController.signal;

    this.videoElement.addEventListener(
      'loadedmetadata',
      () => {
        if (startTime > 0 && this.videoElement.currentTime < startTime) {
          this.videoElement.currentTime = startTime;
        }
        opts.onReady?.();
      },
      { signal }
    );

    if (endTime > startTime) {
      this.videoElement.addEventListener(
        'timeupdate',
        () => {
          if (this.videoElement.currentTime >= endTime) {
            if (opts.loop ?? true) {
              this.videoElement.currentTime = startTime;
              this.videoElement.play().catch(() => {});
            } else {
              this.videoElement.pause();
            }
          }
        },
        { signal }
      );
    }

    this.videoElement.addEventListener('playing', () => this.revealOnFirstFrame(), { signal });
    this.videoElement.addEventListener(
      'error',
      () => {
        this.containerElement.classList.add('is-error');
        opts.onError?.(this.videoElement.error);
      },
      { signal }
    );

    if (opts.src) {
      this.loadSource(opts.src, opts.poster);
    }
  }

  private mountPoster(url: string): void {
    if (!this.posterEl || !this.posterImg) {
      this.posterEl = document.createElement('div');
      this.posterEl.className = 'ext-bg-poster';
      this.posterImg = document.createElement('img');
      this.posterImg.className = 'ext-bg-poster-img';
      this.posterImg.alt = '';
      this.posterImg.decoding = 'async';
      this.posterImg.setAttribute('fetchpriority', 'high');
      this.posterImg.addEventListener(
        'load',
        () => {
          if (this.posterImg?.getAttribute('src')) {
            this.containerElement.classList.add('has-poster');
          }
        },
        { signal: this.abortController.signal }
      );
      this.posterImg.addEventListener(
        'error',
        () => {
          this.containerElement.classList.remove('has-poster');
        },
        { signal: this.abortController.signal }
      );
      this.posterEl.appendChild(this.posterImg);
      this.containerElement.appendChild(this.posterEl);
    }

    this.posterImg.src = url;
    if (this.posterImg.complete && this.posterImg.naturalWidth > 0) {
      this.containerElement.classList.add('has-poster');
    }
  }

  private cancelRevealFrame(): void {
    const v = this.videoElement as FrameVideoElement;
    if (this.frameCallbackId !== undefined && v.cancelVideoFrameCallback) {
      v.cancelVideoFrameCallback(this.frameCallbackId);
    }
    this.frameCallbackId = undefined;
  }

  private revealOnFirstFrame(): void {
    if (this.destroyed || this.containerElement.classList.contains('has-started')) return;
    const v = this.videoElement as FrameVideoElement;
    if (typeof v.requestVideoFrameCallback === 'function') {
      if (this.frameCallbackId !== undefined) return;
      this.frameCallbackId = v.requestVideoFrameCallback(() => {
        this.frameCallbackId = undefined;
        if (!this.destroyed) {
          this.containerElement.classList.add('has-started');
        }
      });
      return;
    }
    if (v.readyState >= 2 && !v.paused) {
      this.containerElement.classList.add('has-started');
    }
  }

  public loadSource(src: string, poster?: string): void {
    this.cancelRevealFrame();
    this.containerElement.classList.remove('has-started', 'is-error');
    if (poster) {
      this.videoElement.poster = poster;
      this.mountPoster(poster);
    }
    this.videoElement.src = src;
    this.videoElement.load();
    this.videoElement.play().catch(() => {});
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.cancelRevealFrame();
    this.abortController.abort();
    this.videoElement.pause();
    this.videoElement.removeAttribute('src');
    this.videoElement.load();
    if (this.posterEl?.parentNode) {
      this.posterEl.parentNode.removeChild(this.posterEl);
    }
    this.containerElement.style.removeProperty('--ext-bg-object-fit');
    this.containerElement.style.removeProperty('--ext-bg-object-position');
    this.containerElement.classList.remove('ext-bg-root', 'has-poster', 'has-started', 'is-error');
  }
}

export default ExtBackgroundPlayer;

if (typeof window !== 'undefined') {
  (window as unknown as { ExtBackgroundPlayer?: typeof ExtBackgroundPlayer }).ExtBackgroundPlayer =
    ExtBackgroundPlayer;
}
