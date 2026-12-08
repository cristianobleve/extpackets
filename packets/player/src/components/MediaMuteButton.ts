/**
 * <media-mute-button> Custom Element
 * Accessible Mute/Unmute toggle button reflecting volume state and availability.
 */

import { playerContext } from '../core/Mixins';
import { PlayerController } from '../core/PlayerController';
import { selectVolume, VolumeState, VolumeActions } from '../features/VolumeFeature';
import { PLAYER_ICONS } from '../utils/icons';

export class MediaMuteButton extends HTMLElement {
  static readonly tagName = 'media-mute-button';
  private controller: PlayerController<VolumeState & VolumeActions>;

  constructor() {
    super();
    this.controller = new PlayerController(
      this,
      playerContext,
      selectVolume,
      (state) => this.render(state)
    );
  }

  connectedCallback(): void {
    this.controller.connect();
    this.setAttribute('role', 'button');
    this.setAttribute('tabindex', '0');

    this.addEventListener('click', () => {
      if (this.controller.value && this.controller.value.volumeAvailability === 'available') {
        this.controller.value.toggleMute();
      }
    });

    this.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (this.controller.value && this.controller.value.volumeAvailability === 'available') {
          this.controller.value.toggleMute();
        }
      }
    });
  }

  disconnectedCallback(): void {
    this.controller.disconnect();
  }

  private render(state: (VolumeState & VolumeActions) | null): void {
    if (!state) return;

    this.setAttribute('data-volume-level', state.volumeLevel);

    if (state.muted) {
      this.setAttribute('data-muted', '');
      this.setAttribute('aria-label', 'Unmute');
    } else {
      this.removeAttribute('data-muted');
      this.setAttribute('aria-label', 'Mute');
    }

    if (state.volumeAvailability === 'unsupported') {
      this.setAttribute('hidden', '');
      this.setAttribute('data-hidden', '');
    } else if (state.volumeAvailability === 'unavailable') {
      this.setAttribute('data-disabled', '');
      this.setAttribute('aria-disabled', 'true');
    } else {
      this.removeAttribute('hidden');
      this.removeAttribute('data-hidden');
      this.removeAttribute('data-disabled');
      this.removeAttribute('aria-disabled');
    }

    // Default SVG Icon rendering if no custom children were provided
    if (!this.children.length || this.hasAttribute('data-reicon-managed')) {
      this.setAttribute('data-reicon-managed', '');
      if (state.muted || state.volumeLevel === 'off') {
        this.innerHTML = PLAYER_ICONS.volumeMute;
      } else if (state.volumeLevel === 'high') {
        this.innerHTML = PLAYER_ICONS.volumeHigh;
      } else {
        this.innerHTML = PLAYER_ICONS.volumeLow;
      }
    }
  }
}

if (!customElements.get(MediaMuteButton.tagName)) {
  customElements.define(MediaMuteButton.tagName, MediaMuteButton);
}
