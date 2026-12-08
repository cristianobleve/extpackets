/**
 * <media-pip-button> Custom Element
 * Picture-in-Picture toggle button with capability detection.
 */

import { playerContext } from '../core/Mixins';
import { PlayerController } from '../core/PlayerController';
import { selectPip, PipState, PipActions } from '../features/PipFeature';
import { PLAYER_ICONS } from '../utils/icons';

export class MediaPipButton extends HTMLElement {
  static readonly tagName = 'media-pip-button';
  private controller: PlayerController<PipState & PipActions>;

  constructor() {
    super();
    this.controller = new PlayerController(
      this,
      playerContext,
      selectPip,
      (state) => this.render(state)
    );
  }

  connectedCallback(): void {
    this.controller.connect();
    this.setAttribute('role', 'button');
    this.setAttribute('tabindex', '0');

    this.addEventListener('click', () => {
      if (this.controller.value && this.controller.value.pipAvailability === 'available') {
        this.controller.value.togglePip();
      }
    });

    this.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (this.controller.value && this.controller.value.pipAvailability === 'available') {
          this.controller.value.togglePip();
        }
      }
    });
  }

  disconnectedCallback(): void {
    this.controller.disconnect();
  }

  private render(state: (PipState & PipActions) | null): void {
    if (!state) return;

    if (state.isPip) {
      this.setAttribute('data-pip', '');
      this.setAttribute('aria-label', 'Exit Picture-in-Picture');
    } else {
      this.removeAttribute('data-pip');
      this.setAttribute('aria-label', 'Picture-in-Picture');
    }

    if (state.pipAvailability === 'unsupported') {
      this.setAttribute('hidden', '');
      this.setAttribute('data-hidden', '');
    } else {
      this.removeAttribute('hidden');
      this.removeAttribute('data-hidden');
    }

    if (!this.children.length || this.hasAttribute('data-reicon-managed')) {
      this.setAttribute('data-reicon-managed', '');
      this.innerHTML = state.isPip ? PLAYER_ICONS.exitPip : PLAYER_ICONS.pip;
    }
  }
}

if (!customElements.get(MediaPipButton.tagName)) {
  customElements.define(MediaPipButton.tagName, MediaPipButton);
}
