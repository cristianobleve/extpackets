/**
 * <media-time> Custom Element
 * Time display component showing current time, duration, or remaining time.
 */

import { playerContext } from '../core/Mixins';
import { PlayerController } from '../core/PlayerController';
import { selectTime, TimeState, TimeActions } from '../features/TimeFeature';

export class MediaTimeDisplay extends HTMLElement {
  static readonly tagName = 'media-time';
  private controller: PlayerController<TimeState & TimeActions>;

  constructor() {
    super();
    this.controller = new PlayerController(
      this,
      playerContext,
      selectTime,
      (state) => this.render(state)
    );
  }

  connectedCallback(): void {
    this.controller.connect();
  }

  disconnectedCallback(): void {
    this.controller.disconnect();
  }

  private render(state: (TimeState & TimeActions) | null): void {
    if (!state) return;
    const type = this.getAttribute('type') || 'current';

    if (type === 'duration') {
      this.textContent = state.formattedDuration;
    } else if (type === 'remaining') {
      this.textContent = `-${state.formattedRemainingTime}`;
    } else {
      this.textContent = state.formattedCurrentTime;
    }
  }
}

if (!customElements.get(MediaTimeDisplay.tagName)) {
  customElements.define(MediaTimeDisplay.tagName, MediaTimeDisplay);
}
