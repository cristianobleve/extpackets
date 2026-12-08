/**
 * <media-thumbnail> Custom Element
 * Time-based thumbnail preview component for timeline scrubbing and hover previews.
 */

import { formatTime } from '../features/TimeFeature';

export class MediaThumbnail extends HTMLElement {
  static readonly tagName = 'media-thumbnail';
  private vttUrl?: string;

  connectedCallback(): void {
    const slider = this.closest('media-container')?.querySelector('media-time-slider');
    if (slider) {
      slider.addEventListener('timepreview', (e: Event) => {
        const detail = (e as CustomEvent).detail;
        this.updatePreview(detail.position, detail.hoverTime);
      });
    }
  }

  setVttUrl(url: string): void {
    this.vttUrl = url;
  }

  private updatePreview(position: number, hoverTime: number): void {
    this.style.left = `${position * 100}%`;
    if (this.vttUrl) {
      this.setAttribute('data-vtt', this.vttUrl);
    }
    const label = this.querySelector('.v10-thumb-time') || document.createElement('div');
    label.className = 'v10-thumb-time';
    label.textContent = formatTime(hoverTime);
    if (!this.contains(label)) {
      this.appendChild(label);
    }
  }
}

if (!customElements.get(MediaThumbnail.tagName)) {
  customElements.define(MediaThumbnail.tagName, MediaThumbnail);
}
