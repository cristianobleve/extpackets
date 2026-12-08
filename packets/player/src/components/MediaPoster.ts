/**
 * <media-poster> Custom Element
 * Poster thumbnail image component displaying until video playback starts.
 */

import { playerContext } from '../core/Mixins';
import { PlayerController } from '../core/PlayerController';
import { selectPlayback, PlaybackState, PlaybackActions } from '../features/PlaybackFeature';

export class MediaPoster extends HTMLElement {
  static readonly tagName = 'media-poster';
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
  }

  disconnectedCallback(): void {
    this.controller.disconnect();
  }

  private render(state: (PlaybackState & PlaybackActions) | null): void {
    if (!state) return;
    const src = this.getAttribute('src');

    if (!state.paused) {
      this.setAttribute('hidden', '');
      this.setAttribute('data-hidden', '');
    } else if (src) {
      this.removeAttribute('hidden');
      this.removeAttribute('data-hidden');
      this.style.backgroundImage = `url("${src}")`;
    }
  }
}

if (!customElements.get(MediaPoster.tagName)) {
  customElements.define(MediaPoster.tagName, MediaPoster);
}
