/**
 * <native-hls-video> Custom Media Element
 * HLS video element using native browser HLS playback (iOS Safari, Mac Safari).
 */

import { MediaAttachMixin } from '../core/Mixins';

export class NativeHlsVideoElement extends MediaAttachMixin(HTMLElement) {
  static readonly tagName = 'native-hls-video';
  public videoElement: HTMLVideoElement;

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
      this.videoElement.src = src;
    }
  }

  static get observedAttributes() {
    return ['src'];
  }

  attributeChangedCallback(name: string, oldValue: string, newValue: string) {
    if (name === 'src' && oldValue !== newValue && newValue) {
      this.videoElement.src = newValue;
    }
  }
}

if (!customElements.get(NativeHlsVideoElement.tagName)) {
  customElements.define(NativeHlsVideoElement.tagName, NativeHlsVideoElement);
}
