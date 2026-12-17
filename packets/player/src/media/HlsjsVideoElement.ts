/**
 * <hlsjs-video> Custom Media Element
 * HLS video custom element powered by hls.js for adaptive bitrate streaming,
 * automatically registering itself with the <video-player> provider via MediaAttachMixin.
 */

import type Hls from 'hls.js';
import { MediaAttachMixin } from '../core/Mixins';
import type { QualityLevel } from '../core/types';
import {
  attachHlsErrorRecovery,
  createHlsConfig,
  loadHls,
  mapHlsLevelsToQualityLevels,
  preloadHls,
} from '../utils/loadHls';

interface QualityChangeDetail {
  qualityId?: string | number;
  quality?: QualityLevel | null;
}

export class HlsjsVideoElement extends MediaAttachMixin(HTMLElement) {
  static readonly tagName = 'hlsjs-video';
  public videoElement: HTMLVideoElement;
  private hls: Hls | null = null;
  private cleanupRecovery?: () => void;
  private loadRequestId: number = 0;
  private activeSrc: string = '';
  private pendingLevel: number | null = null;
  private onQualityChangeBound: (event: Event) => void;

  constructor() {
    super();
    this.videoElement = document.createElement('video');
    this.videoElement.setAttribute('playsinline', '');
    this.onQualityChangeBound = (event: Event) => {
      const detail = (event as CustomEvent<QualityChangeDetail>).detail;
      if (!detail) return;
      const rawId = detail.quality?.id ?? detail.qualityId;
      if (rawId === undefined) return;
      const level = rawId === 'auto' || rawId === -1 ? -1 : parseInt(String(rawId), 10);
      if (Number.isNaN(level) || level < -1) return;
      if (this.hls && this.hls.levels.length > 0) {
        this.hls.nextLevel = level;
      } else {
        this.pendingLevel = level;
      }
    };
  }

  connectedCallback(): void {
    if (!this.contains(this.videoElement)) {
      this.appendChild(this.videoElement);
    }
    this.videoElement.addEventListener('qualitychange', this.onQualityChangeBound);
    super.connectedCallback();

    const src = this.getAttribute('src');
    if (src && (src !== this.activeSrc || !this.hls)) {
      this.loadSource(src);
    }
  }

  disconnectedCallback(): void {
    this.videoElement.removeEventListener('qualitychange', this.onQualityChangeBound);
    this.teardownHls();
    this.activeSrc = '';
  }

  private teardownHls(): void {
    this.loadRequestId += 1;
    if (this.cleanupRecovery) {
      this.cleanupRecovery();
      this.cleanupRecovery = undefined;
    }
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
  }

  loadSource(src: string): void {
    if (!src) return;
    this.activeSrc = src;
    this.pendingLevel = null;
    this.teardownHls();
    preloadHls();

    const requestId = this.loadRequestId;

    void loadHls().then((HlsLib) => {
      if (requestId !== this.loadRequestId) return;
      if (HlsLib && HlsLib.isSupported()) {
        const hls = new HlsLib(createHlsConfig('vod'));
        this.hls = hls;

        this.cleanupRecovery = attachHlsErrorRecovery(HlsLib, hls, {
          onFatalError: (error) => {
            if (requestId !== this.loadRequestId) return;
            this.teardownHls();
            this.dispatchEvent(new CustomEvent('error', { bubbles: true, detail: { error } }));
          },
        });

        hls.on(HlsLib.Events.MANIFEST_PARSED, (_, data) => {
          if (requestId !== this.loadRequestId) return;
          if (this.pendingLevel !== null) {
            hls.nextLevel = this.pendingLevel;
            this.pendingLevel = null;
          }
          const levels = mapHlsLevelsToQualityLevels(data.levels, false);
          this.dispatchEvent(new CustomEvent('levelsloaded', { bubbles: true, detail: { levels } }));
        });

        hls.loadSource(src);
        hls.attachMedia(this.videoElement);
      } else if (this.videoElement.canPlayType('application/vnd.apple.mpegurl')) {
        this.videoElement.src = src;
        this.videoElement.load();
      } else {
        const error = new Error('HLS playback is not supported in this browser environment.');
        this.dispatchEvent(new CustomEvent('error', { bubbles: true, detail: { error } }));
      }
    });
  }

  static get observedAttributes(): string[] {
    return ['src'];
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (name === 'src' && oldValue !== newValue && newValue && this.isConnected) {
      this.loadSource(newValue);
    }
  }
}

if (!customElements.get(HlsjsVideoElement.tagName)) {
  customElements.define(HlsjsVideoElement.tagName, HlsjsVideoElement);
}
