import type Hls from 'hls.js';
import { detectDisabledProvider } from '../../core/featureFlags';
import { ExtPlayerInstance, ExtPlayerPlugin } from '../../core/types';
import { createHlsConfig, loadHls } from '../../utils/loadHls';

export class ThumbnailsPlugin implements ExtPlayerPlugin {
  public name = 'ExtPlayerThumbnails';
  public version = '1.1.0';

  private player!: ExtPlayerInstance;
  private previewCard!: HTMLElement;
  private previewCanvas!: HTMLCanvasElement;
  private previewTimeText!: HTMLElement;
  private seekVideo?: HTMLVideoElement;
  private seekHls?: Hls;
  private isSeekingFrame: boolean = false;
  private currentSeekSrc?: string;
  private frameCache = new Map<number, ImageData>();
  private pendingSeekTimeout?: number;
  private abortController: AbortController = new AbortController();
  private onSourceChangeBound!: () => void;

  public init(player: ExtPlayerInstance): void {
    this.player = player;

    this.createPreviewCard();
    this.onSourceChangeBound = () => {
      this.resetSeekMedia();
    };
    this.player.on('sourcechange', this.onSourceChangeBound);
    this.bindHoverEvents();
  }

  private createPreviewCard(): void {
    this.previewCard = document.createElement('div');
    this.previewCard.className = 'ext-player-thumb-preview';

    this.previewCanvas = document.createElement('canvas');
    this.previewCanvas.width = 160;
    this.previewCanvas.height = 90;

    this.previewTimeText = document.createElement('div');
    this.previewTimeText.className = 'ext-player-thumb-time';

    this.previewCard.appendChild(this.previewCanvas);
    this.previewCard.appendChild(this.previewTimeText);
    this.player.containerElement.appendChild(this.previewCard);
  }

  private ensureSeekVideo(): HTMLVideoElement {
    if (!this.seekVideo) {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.style.display = 'none';
      video.addEventListener(
        'error',
        () => {
          this.isSeekingFrame = false;
        },
        { signal: this.abortController.signal }
      );
      this.seekVideo = video;
    }
    return this.seekVideo;
  }

  private resetSeekMedia(): void {
    if (this.pendingSeekTimeout) {
      window.clearTimeout(this.pendingSeekTimeout);
      this.pendingSeekTimeout = undefined;
    }
    this.isSeekingFrame = false;
    this.currentSeekSrc = undefined;
    this.frameCache.clear();
    if (this.seekHls) {
      this.seekHls.destroy();
      this.seekHls = undefined;
    }
    if (this.seekVideo) {
      this.seekVideo.removeAttribute('src');
      this.seekVideo.load();
    }
  }

  private attachSeekSource(src: string): void {
    if (!src || this.currentSeekSrc === src) return;
    this.resetSeekMedia();
    this.currentSeekSrc = src;

    const hasDrm = Boolean(this.player.options.drm && Object.keys(this.player.options.drm).length > 0);
    if (hasDrm || detectDisabledProvider(src) !== null || src.toLowerCase().includes('.mpd')) {
      return;
    }

    const seekVideo = this.ensureSeekVideo();

    if (src.toLowerCase().includes('.m3u8')) {
      void loadHls().then((HlsLib) => {
        if (this.currentSeekSrc !== src) return;
        if (HlsLib && HlsLib.isSupported()) {
          const previewHls = new HlsLib(createHlsConfig('thumbnail'));
          this.seekHls = previewHls;
          previewHls.loadSource(src);
          previewHls.attachMedia(seekVideo);
        } else if (seekVideo.canPlayType('application/vnd.apple.mpegurl')) {
          seekVideo.src = src;
          seekVideo.load();
        }
      });
    } else {
      seekVideo.src = src;
      seekVideo.load();
    }
  }

  private bindHoverEvents(): void {
    const container = this.player.containerElement;

    const handleHover = (e: MouseEvent) => {
      const timeline = container.querySelector('.ext-player-timeline-container');
      if (!timeline) return;

      const targetEl = e.target as HTMLElement | null;
      if (
        container.clientWidth < 460 ||
        container.classList.contains('preset-audio') ||
        container.classList.contains('preset-background') ||
        container.classList.contains('size-xs') ||
        container.classList.contains('size-sm') ||
        container.classList.contains('height-compact') ||
        container.classList.contains('is-volume-open') ||
        container.classList.contains('menu-open') ||
        Boolean(
          targetEl?.closest(
            '.ext-player-volume-group, .ext-player-volume-popover, .ext-player-settings-menu, .ext-player-btn, .ext-player-controls-right'
          )
        )
      ) {
        this.previewCard.style.display = 'none';
        const defaultTooltip = container.querySelector('.ext-player-timeline-tooltip') as HTMLElement | null;
        if (defaultTooltip) defaultTooltip.style.opacity = '';
        return;
      }

      const rect = timeline.getBoundingClientRect();
      const overTimelineEl = Boolean(targetEl?.closest('.ext-player-timeline-container'));
      const isOverTimeline =
        overTimelineEl ||
        (e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top - 8 &&
          e.clientY <= rect.bottom + 6);

      if (isOverTimeline) {
        if (this.player.options.src) {
          this.attachSeekSource(this.player.options.src);
        }

        const pos = rect.width > 0 ? Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) : 0;
        const duration = this.player.videoElement?.duration || 0;
        if (!duration) return;

        const hoverTime = pos * duration;
        this.updatePreviewPosition(e.clientX);
        this.updatePreviewFrame(hoverTime);
        this.previewCard.style.display = 'block';

        const defaultTooltip = container.querySelector('.ext-player-timeline-tooltip') as HTMLElement | null;
        if (defaultTooltip) defaultTooltip.style.opacity = '0';
      } else {
        this.previewCard.style.display = 'none';
        const defaultTooltip = container.querySelector('.ext-player-timeline-tooltip') as HTMLElement | null;
        if (defaultTooltip) defaultTooltip.style.opacity = '';
      }
    };

    const signal = this.abortController.signal;
    container.addEventListener('mousemove', handleHover, { signal });
    container.addEventListener(
      'mouseleave',
      () => {
        this.previewCard.style.display = 'none';
        const defaultTooltip = container.querySelector('.ext-player-timeline-tooltip') as HTMLElement | null;
        if (defaultTooltip) defaultTooltip.style.opacity = '';
      },
      { signal }
    );
  }

  private updatePreviewPosition(clientX: number): void {
    const containerRect = this.player.containerElement.getBoundingClientRect();
    let relativeX = clientX - containerRect.left;

    const cardHalfWidth = (this.previewCard.offsetWidth || 140) / 2;
    const margin = Math.max(8, containerRect.width * 0.02);
    relativeX = Math.max(
      cardHalfWidth + margin,
      Math.min(containerRect.width - cardHalfWidth - margin, relativeX)
    );

    this.previewCard.style.left = `${relativeX}px`;
  }

  private updatePreviewFrame(hoverTime: number): void {
    this.previewTimeText.textContent = this.formatTime(hoverTime);

    const ctx = this.previewCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const keyTime = Math.round(hoverTime / 2) * 2;

    if (this.frameCache.has(keyTime)) {
      ctx.putImageData(this.frameCache.get(keyTime)!, 0, 0);
      return;
    }

    const mainVideo = this.player.videoElement;

    if (mainVideo && mainVideo.readyState >= 2 && Math.abs(mainVideo.currentTime - hoverTime) < 2) {
      try {
        ctx.drawImage(mainVideo, 0, 0, this.previewCanvas.width, this.previewCanvas.height);
        const imgData = ctx.getImageData(0, 0, this.previewCanvas.width, this.previewCanvas.height);
        this.frameCache.set(keyTime, imgData);
        return;
      } catch {
        // Ignore cross-origin draw failures on main video
      }
    }

    if (this.pendingSeekTimeout) {
      window.clearTimeout(this.pendingSeekTimeout);
    }

    this.pendingSeekTimeout = window.setTimeout(() => {
      const seekVideo = this.seekVideo;
      if (!this.isSeekingFrame && seekVideo && (seekVideo.readyState >= 1 || this.seekHls)) {
        this.isSeekingFrame = true;
        seekVideo.currentTime = keyTime;

        const onSeeked = () => {
          try {
            ctx.drawImage(seekVideo, 0, 0, this.previewCanvas.width, this.previewCanvas.height);
            const imgData = ctx.getImageData(0, 0, this.previewCanvas.width, this.previewCanvas.height);
            this.frameCache.set(keyTime, imgData);
          } catch {
            // Ignore cross-origin canvas errors
          }
          this.isSeekingFrame = false;
        };

        seekVideo.addEventListener('seeked', onSeeked, { once: true, signal: this.abortController.signal });
      }
    }, 80);
  }

  private formatTime(secs: number): string {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  public destroy(): void {
    if (this.onSourceChangeBound) {
      this.player.off('sourcechange', this.onSourceChangeBound);
    }
    this.abortController.abort();
    this.resetSeekMedia();
    if (this.previewCard && this.previewCard.parentNode) {
      this.previewCard.parentNode.removeChild(this.previewCard);
    }
    if (this.seekVideo) {
      this.seekVideo.remove();
      this.seekVideo = undefined;
    }
  }
}
