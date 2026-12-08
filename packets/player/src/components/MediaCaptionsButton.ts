/**
 * <media-captions-button> Custom Element
 * Accessible captions toggle button with availability detection.
 */

import { playerContext } from '../core/Mixins';
import { PlayerController } from '../core/PlayerController';
import { selectTextTracks, TextTracksState, TextTracksActions } from '../features/TextTracksFeature';
import { PLAYER_ICONS } from '../utils/icons';

export class MediaCaptionsButton extends HTMLElement {
  static readonly tagName = 'media-captions-button';
  private controller: PlayerController<TextTracksState & TextTracksActions>;

  constructor() {
    super();
    this.controller = new PlayerController(
      this,
      playerContext,
      selectTextTracks,
      (state) => this.render(state)
    );
  }

  connectedCallback(): void {
    this.controller.connect();
    this.setAttribute('role', 'button');
    this.setAttribute('tabindex', '0');

    this.addEventListener('click', () => {
      if (this.controller.value) {
        this.controller.value.toggleCaptions();
      }
    });

    this.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (this.controller.value) {
          this.controller.value.toggleCaptions();
        }
      }
    });
  }

  disconnectedCallback(): void {
    this.controller.disconnect();
  }

  private render(state: (TextTracksState & TextTracksActions) | null): void {
    if (!state) return;

    if (state.captionsEnabled) {
      this.setAttribute('data-captions-active', '');
      this.setAttribute('aria-label', 'Disable Captions');
    } else {
      this.removeAttribute('data-captions-active');
      this.setAttribute('aria-label', 'Enable Captions');
    }

    if (!this.children.length || this.hasAttribute('data-reicon-managed')) {
      this.setAttribute('data-reicon-managed', '');
      this.innerHTML = PLAYER_ICONS.subtitles;
    }
  }
}

if (!customElements.get(MediaCaptionsButton.tagName)) {
  customElements.define(MediaCaptionsButton.tagName, MediaCaptionsButton);
}
