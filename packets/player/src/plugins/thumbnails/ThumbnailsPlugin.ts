import Hls from 'hls.js';
import { ExtPlayerInstance, ExtPlayerPlugin } from '../../core/types';

export class ThumbnailsPlugin implements ExtPlayerPlugin {
  public name = 'ExtPlayerThumbnails';
  public version = '1.0.0';

  private player!: ExtPlayerInstance;
  private previewCard!: HTMLElement;
  private previewCanvas!: HTMLCanvasElement;
  private previewTimeText!: HTMLElement;
  private seekVideo!: HTMLVideoElement;
  private seekHls?: Hls;
  private isSeekingFrame: boolean = false;
  private currentSeekSrc?: string;
  private frameCache = new Map<number, ImageData>();
  private pendingSeekTimeout?: number;
  private abortController: AbortController = new AbortController();

  public init(player: ExtPlayerInstance): void {
    this.player = player;

    this.createPreviewCard();
    this.createOffscreenSeekVideo();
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

  private createOffscreenSeekVideo(): void {
    this.seekVideo = document.createElement('video');
    this.seekVideo.crossOrigin = 'anonymous';
    this.seekVideo.muted = true;
    this.seekVideo.preload = 'auto';
    this.seekVideo.style.display = 'none';

    if (this.player.options.src) {
      this.attachSeekSource(this.player.options.src);
    }
  }

  private isYouTubeUrl(url: string): boolean {
    if (!url) return false;
    return /(?:youtube\.com|youtu\.be)/.test(url);
  }

  private attachSeekSource(src: string): void {
    if (this.currentSeekSrc === src) return;
    this.currentSeekSrc = src;
    this.frameCache.clear();

    const hasDrm = Boolean(this.player.options.drm && Object.keys(this.player.options.drm).length > 0);
    if (hasDrm || this.isYouTubeUrl(src) || src.toLowerCase().includes('.mpd')) {
      this.seekVideo.removeAttribute('src');
      return;
    }

    if (this.seekHls) {
      this.seekHls.destroy();
      this.seekHls = undefined;
    }

    if (src.includes('.m3u8') && Hls.isSupported()) {
      this.seekHls = new Hls({ enableWorker: true, lowLatencyMode: true });
      this.seekHls.loadSource(src);
      this.seekHls.attachMedia(this.seekVideo);
    } else {
      this.seekVideo.src = src;
      this.seekVideo.load();
    }
  }

  private bindHoverEvents(): void {
    const container = this.player.containerElement;

    const handleHover = (e: MouseEvent) => {
      const timeline = container.querySelector('.ext-player-timeline-container');
      if (!timeline) return;

      const rect = timeline.getBoundingClientRect();
      if (
        container.clientWidth < 460 ||
        container.classList.contains('preset-audio') ||
        container.classList.contains('preset-background') ||
        container.classList.contains('size-xs') ||
        container.classList.contains('size-sm') ||
        container.classList.contains('height-compact')
      ) {
        this.previewCard.style.display = 'none';
        return;
      }

      const isOverTimeline = (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top - 25 &&
        e.clientY <= rect.bottom + 25
      );

      if (isOverTimeline) {
        if (this.player.options.src) {
          this.attachSeekSource(this.player.options.src);
        }

        const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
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
    container.addEventListener('mouseleave', () => {
      this.previewCard.style.display = 'none';
      const defaultTooltip = container.querySelector('.ext-player-timeline-tooltip') as HTMLElement | null;
      if (defaultTooltip) defaultTooltip.style.opacity = '';
    }, { signal });
  }

  private updatePreviewPosition(clientX: number): void {
    const containerRect = this.player.containerElement.getBoundingClientRect();
    let relativeX = clientX - containerRect.left;

    const cardHalfWidth = (this.previewCard.offsetWidth || 140) / 2;
    const margin = Math.max(8, containerRect.width * 0.02);
    relativeX = Math.max(cardHalfWidth + margin, Math.min(containerRect.width - cardHalfWidth - margin, relativeX));

    this.previewCard.style.left = `${relativeX}px`;
  }

  private updatePreviewFrame(hoverTime: number): void {
    this.previewTimeText.textContent = this.formatTime(hoverTime);

    const ctx = this.previewCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Quantize timestamp to 2-second keyframe blocks
    const keyTime = Math.round(hoverTime / 2) * 2;

    // 1. Check RAM Cache (Instant 0ms lookup!)
    if (this.frameCache.has(keyTime)) {
      ctx.putImageData(this.frameCache.get(keyTime)!, 0, 0);
      return;
    }

    const mainVideo = this.player.videoElement;

    // 2. Draw main video if close to currentTime
    if (mainVideo && mainVideo.readyState >= 2 && Math.abs(mainVideo.currentTime - hoverTime) < 2) {
      try {
        ctx.drawImage(mainVideo, 0, 0, this.previewCanvas.width, this.previewCanvas.height);
        const imgData = ctx.getImageData(0, 0, this.previewCanvas.width, this.previewCanvas.height);
        this.frameCache.set(keyTime, imgData);
        return;
      } catch (err) {}
    }

    // 3. Debounced offscreen seek for network video frames (80ms throttle)
    if (this.pendingSeekTimeout) {
      window.clearTimeout(this.pendingSeekTimeout);
    }

    this.pendingSeekTimeout = window.setTimeout(() => {
      if (!this.isSeekingFrame && this.seekVideo && (this.seekVideo.readyState >= 1 || this.seekHls)) {
        this.isSeekingFrame = true;
        this.seekVideo.currentTime = keyTime;

        const onSeeked = () => {
          try {
            ctx.drawImage(this.seekVideo, 0, 0, this.previewCanvas.width, this.previewCanvas.height);
            const imgData = ctx.getImageData(0, 0, this.previewCanvas.width, this.previewCanvas.height);
            this.frameCache.set(keyTime, imgData);
          } catch (err) {}
          this.isSeekingFrame = false;
        };

        this.seekVideo.addEventListener('seeked', onSeeked, { once: true });
      }
    }, 80);
  }

  private formatTime(secs: number): string {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  public destroy(): void {
    this.abortController.abort();
    if (this.pendingSeekTimeout) {
      window.clearTimeout(this.pendingSeekTimeout);
    }
    this.frameCache.clear();
    if (this.previewCard && this.previewCard.parentNode) {
      this.previewCard.parentNode.removeChild(this.previewCard);
    }
    if (this.seekHls) {
      this.seekHls.destroy();
    }
    if (this.seekVideo) {
      this.seekVideo.remove();
    }
  }
}
