/**
 * <media-time-slider> Custom Element
 * Range slider component for seeking media playback time.
 */

import { playerContext } from '../core/Mixins';
import { PlayerController } from '../core/PlayerController';
import { selectTime, TimeState, TimeActions } from '../features/TimeFeature';

export class MediaTimeSlider extends HTMLElement {
  static readonly tagName = 'media-time-slider';
  private controller: PlayerController<TimeState & TimeActions>;
  private inputElem: HTMLInputElement;
  private isUserInteracting = false;

  constructor() {
    super();
    this.inputElem = document.createElement('input');
    this.inputElem.type = 'range';
    this.inputElem.min = '0';
    this.inputElem.max = '100';
    this.inputElem.step = '0.1';
    this.inputElem.value = '0';
    this.inputElem.setAttribute('aria-label', 'Seek');

    this.controller = new PlayerController(
      this,
      playerContext,
      selectTime,
      (state) => this.render(state)
    );
  }

  connectedCallback(): void {
    if (!this.contains(this.inputElem)) {
      this.appendChild(this.inputElem);
    }
    this.controller.connect();

    this.inputElem.addEventListener('pointerdown', () => {
      this.isUserInteracting = true;
    });

    const handlePointerUp = () => {
      if (this.isUserInteracting) {
        this.isUserInteracting = false;
        const state = this.controller.value;
        if (state && state.duration > 0) {
          const targetTime = (parseFloat(this.inputElem.value) / 100) * state.duration;
          state.seek(targetTime);
        }
      }
    };

    this.inputElem.addEventListener('pointerup', handlePointerUp);
    this.inputElem.addEventListener('change', handlePointerUp);

    this.inputElem.addEventListener('input', () => {
      const state = this.controller.value;
      if (state && state.duration > 0) {
        const percent = parseFloat(this.inputElem.value);
        this.style.setProperty('--media-time-percentage', `${percent}%`);
      }
    });

    // Hover detection for timeline scrubbing preview
    this.addEventListener('pointermove', (e: PointerEvent) => {
      const rect = this.getBoundingClientRect();
      const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const state = this.controller.value;
      const hoverTime = state ? pos * state.duration : 0;
      
      this.dispatchEvent(new CustomEvent('timepreview', {
        bubbles: true,
        composed: true,
        detail: { position: pos, hoverTime }
      }));
    });
  }

  disconnectedCallback(): void {
    this.controller.disconnect();
  }

  private render(state: (TimeState & TimeActions) | null): void {
    if (!state || this.isUserInteracting) return;
    const duration = state.duration > 0 ? state.duration : 1;
    const percent = Math.min(100, Math.max(0, (state.currentTime / duration) * 100));

    this.inputElem.value = percent.toString();
    this.style.setProperty('--media-time-percentage', `${percent}%`);
  }
}

if (!customElements.get(MediaTimeSlider.tagName)) {
  customElements.define(MediaTimeSlider.tagName, MediaTimeSlider);
}
