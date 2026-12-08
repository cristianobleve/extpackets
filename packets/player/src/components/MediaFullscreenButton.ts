/**
 * <media-fullscreen-button> Custom Element
 * Fullscreen toggle button with capability detection (data-fullscreen, data-disabled).
 */

import { playerContext } from '../core/Mixins';
import { PlayerController } from '../core/PlayerController';
import { selectFullscreen, FullscreenState, FullscreenActions } from '../features/FullscreenFeature';
import { PLAYER_ICONS } from '../utils/icons';

export class MediaFullscreenButton extends HTMLElement {
  static readonly tagName = 'media-fullscreen-button';
  private controller: PlayerController<FullscreenState & FullscreenActions>;

  constructor() {
    super();
    this.controller = new PlayerController(
      this,
      playerContext,
      selectFullscreen,
      (state) => this.render(state)
    );
  }

  connectedCallback(): void {
    this.controller.connect();
    this.setAttribute('role', 'button');
    this.setAttribute('tabindex', '0');

    this.addEventListener('click', () => {
      if (this.controller.value && this.controller.value.fullscreenAvailability === 'available') {
        const container = this.closest('media-container') as HTMLElement | null;
        this.controller.value.toggleFullscreen(container || undefined);
      }
    });

    this.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (this.controller.value && this.controller.value.fullscreenAvailability === 'available') {
          const container = this.closest('media-container') as HTMLElement | null;
          this.controller.value.toggleFullscreen(container || undefined);
        }
      }
    });
  }

  disconnectedCallback(): void {
    this.controller.disconnect();
  }

  private render(state: (FullscreenState & FullscreenActions) | null): void {
    if (!state) return;

    if (state.isFullscreen) {
      this.setAttribute('data-fullscreen', '');
      this.setAttribute('aria-label', 'Exit Fullscreen');
    } else {
      this.removeAttribute('data-fullscreen');
      this.setAttribute('aria-label', 'Fullscreen');
    }

    if (state.fullscreenAvailability === 'unsupported') {
      this.setAttribute('hidden', '');
      this.setAttribute('data-hidden', '');
    } else {
      this.removeAttribute('hidden');
      this.removeAttribute('data-hidden');
    }

    // Default SVG icons
    if (!this.children.length || this.hasAttribute('data-reicon-managed')) {
      this.setAttribute('data-reicon-managed', '');
      this.innerHTML = state.isFullscreen ? PLAYER_ICONS.exitFullscreen : PLAYER_ICONS.fullscreen;
    }
  }
}

if (!customElements.get(MediaFullscreenButton.tagName)) {
  customElements.define(MediaFullscreenButton.tagName, MediaFullscreenButton);
}
