/**
 * <media-volume-slider> Custom Element
 * Range slider for volume level control with scroll support and state reflection.
 */

import { playerContext } from '../core/Mixins';
import { PlayerController } from '../core/PlayerController';
import { selectVolume, VolumeState, VolumeActions } from '../features/VolumeFeature';

export class MediaVolumeSlider extends HTMLElement {
  static readonly tagName = 'media-volume-slider';
  private controller: PlayerController<VolumeState & VolumeActions>;
  private inputElem: HTMLInputElement;

  constructor() {
    super();
    this.inputElem = document.createElement('input');
    this.inputElem.type = 'range';
    this.inputElem.min = '0';
    this.inputElem.max = '1';
    this.inputElem.step = '0.01';
    this.inputElem.setAttribute('aria-label', 'Volume Slider');

    this.controller = new PlayerController(
      this,
      playerContext,
      selectVolume,
      (state) => this.render(state)
    );
  }

  connectedCallback(): void {
    if (!this.contains(this.inputElem)) {
      this.appendChild(this.inputElem);
    }
    this.controller.connect();

    this.inputElem.addEventListener('input', () => {
      const val = parseFloat(this.inputElem.value);
      if (this.controller.value) {
        this.controller.value.setVolume(val);
      }
    });

    // Support mouse wheel volume scrolling (Video.js v10-beta.14 feature)
    this.addEventListener('wheel', (e: WheelEvent) => {
      e.preventDefault();
      if (!this.controller.value) return;
      const delta = e.deltaY < 0 ? 0.05 : -0.05;
      const current = this.controller.value.volume;
      this.controller.value.setVolume(current + delta);
    }, { passive: false });
  }

  disconnectedCallback(): void {
    this.controller.disconnect();
  }

  private render(state: (VolumeState & VolumeActions) | null): void {
    if (!state) return;
    const currentVal = state.muted ? 0 : state.volume;
    this.inputElem.value = currentVal.toString();
    this.style.setProperty('--volume-percentage', `${currentVal * 100}%`);

    if (state.volumeAvailability === 'unsupported') {
      this.setAttribute('hidden', '');
      this.setAttribute('data-hidden', '');
    } else if (state.volumeAvailability === 'unavailable') {
      this.setAttribute('data-disabled', '');
      this.inputElem.disabled = true;
    } else {
      this.removeAttribute('hidden');
      this.removeAttribute('data-hidden');
      this.removeAttribute('data-disabled');
      this.inputElem.disabled = false;
    }
  }
}

if (!customElements.get(MediaVolumeSlider.tagName)) {
  customElements.define(MediaVolumeSlider.tagName, MediaVolumeSlider);
}
