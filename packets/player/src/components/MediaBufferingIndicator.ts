/**
 * <media-buffering-indicator> Custom Element
 * Loading indicator displaying when video is buffering or waiting for data.
 */

import { playerContext } from '../core/Mixins';
import { PlayerController } from '../core/PlayerController';

export class MediaBufferingIndicator extends HTMLElement {
  static readonly tagName = 'media-buffering-indicator';
  private controller: PlayerController;

  constructor() {
    super();
    this.controller = new PlayerController(this, playerContext, (store) => {
      const media = store.getMediaElement();
      return media ? (media as any).__buffering || false : false;
    }, (buffering) => this.render(buffering));
  }

  connectedCallback(): void {
    this.controller.connect();
    const store = this.controller.getStore();
    if (store) {
      const media = store.getMediaElement();
      if (media) {
        media.addEventListener('waiting', () => this.render(true));
        media.addEventListener('playing', () => this.render(false));
        media.addEventListener('canplay', () => this.render(false));
      }
    }
  }

  disconnectedCallback(): void {
    this.controller.disconnect();
  }

  private render(buffering: boolean | null): void {
    if (buffering) {
      this.setAttribute('data-buffering', '');
      if (!this.children.length) {
        this.innerHTML = `<div class="v10-spinner"></div>`;
      }
    } else {
      this.removeAttribute('data-buffering');
    }
  }
}

if (!customElements.get(MediaBufferingIndicator.tagName)) {
  customElements.define(MediaBufferingIndicator.tagName, MediaBufferingIndicator);
}
