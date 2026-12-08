/**
 * <media-play-button> Custom Element
 * Accessible Play/Pause toggle button reflecting state via data-paused and data-ended.
 */

import { playerContext } from '../core/Mixins';
import { PlayerController } from '../core/PlayerController';
import { selectPlayback, PlaybackState, PlaybackActions } from '../features/PlaybackFeature';
import { PLAYER_ICONS } from '../utils/icons';

export class MediaPlayButton extends HTMLElement {
  static readonly tagName = 'media-play-button';
  private controller: PlayerController<PlaybackState & PlaybackActions>;

  constructor() {
    super();
    this.controller = new PlayerController(
      this,
      playerContext,
      selectPlayback,
      (state) => this.render(state)
    );
  }

  connectedCallback(): void {
    this.controller.connect();
    this.setAttribute('role', 'button');
    this.setAttribute('tabindex', '0');
    
    this.addEventListener('click', () => {
      if (this.controller.value) {
        this.controller.value.togglePlay();
      }
    });

    this.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (this.controller.value) {
          this.controller.value.togglePlay();
        }
      }
    });
  }

  disconnectedCallback(): void {
    this.controller.disconnect();
  }

  private render(state: (PlaybackState & PlaybackActions) | null): void {
    if (!state) return;
    if (state.paused) {
      this.setAttribute('data-paused', '');
      this.setAttribute('aria-label', 'Play');
    } else {
      this.removeAttribute('data-paused');
      this.setAttribute('aria-label', 'Pause');
    }

    if (state.ended) {
      this.setAttribute('data-ended', '');
    } else {
      this.removeAttribute('data-ended');
    }

    // Default SVG Icon rendering if no custom children were provided
    if (!this.children.length || this.hasAttribute('data-reicon-managed')) {
      this.setAttribute('data-reicon-managed', '');
      this.innerHTML = state.paused ? PLAYER_ICONS.play : PLAYER_ICONS.pause;
    }
  }
}

if (!customElements.get(MediaPlayButton.tagName)) {
  customElements.define(MediaPlayButton.tagName, MediaPlayButton);
}
