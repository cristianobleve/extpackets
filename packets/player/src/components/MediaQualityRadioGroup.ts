/**
 * <media-quality-radio-group> Custom Element
 * Menu radio group for selecting video quality renditions.
 */

import { playerContext } from '../core/Mixins';
import { PlayerController } from '../core/PlayerController';
import { selectQuality, QualityState, QualityActions } from '../features/QualityFeature';

export class MediaQualityRadioGroup extends HTMLElement {
  static readonly tagName = 'media-quality-radio-group';
  private controller: PlayerController<QualityState & QualityActions>;

  constructor() {
    super();
    this.controller = new PlayerController(
      this,
      playerContext,
      selectQuality,
      (state) => this.render(state)
    );
  }

  connectedCallback(): void {
    this.controller.connect();
    this.setAttribute('role', 'radiogroup');
    this.setAttribute('aria-label', 'Video Quality');
  }

  disconnectedCallback(): void {
    this.controller.disconnect();
  }

  private render(state: (QualityState & QualityActions) | null): void {
    if (!state || !state.qualities.length) {
      this.innerHTML = '';
      return;
    }

    let html = `<div class="v10-menu-item ${state.autoQuality ? 'active' : ''}" data-quality-id="auto" role="radio" aria-checked="${state.autoQuality}">Auto</div>`;

    for (const q of state.qualities) {
      const isSelected = !state.autoQuality && state.currentQuality?.id === q.id;
      html += `<div class="v10-menu-item ${isSelected ? 'active' : ''}" data-quality-id="${q.id}" role="radio" aria-checked="${isSelected}">${q.label || `${q.height}p`}</div>`;
    }

    this.innerHTML = html;

    const items = this.querySelectorAll('.v10-menu-item');
    items.forEach((item) => {
      item.addEventListener('click', (e) => {
        const id = (e.currentTarget as HTMLElement).getAttribute('data-quality-id');
        if (id && state) {
          state.setQuality(id === 'auto' ? 'auto' : id);
        }
      });
    });
  }
}

if (!customElements.get(MediaQualityRadioGroup.tagName)) {
  customElements.define(MediaQualityRadioGroup.tagName, MediaQualityRadioGroup);
}
