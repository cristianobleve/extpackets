/**
 * <hlsjs-video> Custom Media Element
 * HLS video custom element powered by hls.js for adaptive bitrate streaming,
 * automatically registering itself with the <video-player> provider via MediaAttachMixin.
 */

import Hls from 'hls.js';
import { MediaAttachMixin } from '../core/Mixins';

export class HlsjsVideoElement extends MediaAttachMixin(HTMLElement) {
  static readonly tagName = 'hlsjs-video';
  public videoElement: HTMLVideoElement;
  private hls: Hls | null = null;

  constructor() {
    super();
    this.videoElement = document.createElement('video');
    this.videoElement.setAttribute('playsinline', '');
  }

  connectedCallback(): void {
    if (!this.contains(this.videoElement)) {
      this.appendChild(this.videoElement);
    }
    super.connectedCallback();

    const src = this.getAttribute('src');
    if (src) {
      this.loadSource(src);
    }
  }

  disconnectedCallback(): void {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
  }

  loadSource(src: string): void {
    if (Hls.isSupported()) {
      if (this.hls) {
        this.hls.destroy();
      }
      this.hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });

      this.hls.loadSource(src);
      this.hls.attachMedia(this.videoElement);

      this.hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        const levels = data.levels.map((level, idx) => ({
          id: idx,
          label: `${level.height}p`,
          height: level.height,
          bitrate: level.bitrate,
        }));
        this.dispatchEvent(new CustomEvent('levelsloaded', { bubbles: true, detail: { levels } }));
      });
    } else if (this.videoElement.canPlayType('application/vnd.apple.mpegurl')) {
      this.videoElement.src = src;
    }
  }

  static get observedAttributes() {
    return ['src'];
  }

  attributeChangedCallback(name: string, oldValue: string, newValue: string) {
    if (name === 'src' && oldValue !== newValue && newValue) {
      this.loadSource(newValue);
    }
  }
}

if (!customElements.get(HlsjsVideoElement.tagName)) {
  customElements.define(HlsjsVideoElement.tagName, HlsjsVideoElement);
}
