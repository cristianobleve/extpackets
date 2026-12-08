/**
 * <media-container> Custom Element
 * Interaction surface, layout host, user activity detector, and hotkey handler.
 */

import { ContainerMixin, playerContext } from '../core/Mixins';
import { PlayerController } from '../core/PlayerController';
import { HotkeysActions } from '../features/HotkeysFeature';

export class MediaContainerElement extends ContainerMixin(HTMLElement) {
  static readonly tagName = 'media-container';
  private controller: PlayerController;

  constructor() {
    super();
    this.controller = new PlayerController(this, playerContext);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.controller.connect();
    this.setAttribute('tabindex', '0');

    this.addEventListener('keydown', (e: KeyboardEvent) => {
      const store = this.controller.getStore();
      if (store) {
        const hotkeys = store.getFeatureActions<HotkeysActions>('hotkeys');
        if (hotkeys) {
          hotkeys.handleKeyDown(e, this);
        }
      }
    });
  }

  disconnectedCallback(): void {
    this.controller.disconnect();
  }
}

if (!customElements.get(MediaContainerElement.tagName)) {
  customElements.define(MediaContainerElement.tagName, MediaContainerElement);
}
