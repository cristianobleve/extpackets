/**
 * <media-controls> Custom Element
 * Container component for composing player controls that automatically hide when user is idle.
 */

export class MediaControlsElement extends HTMLElement {
  static readonly tagName = 'media-controls';
}

if (!customElements.get(MediaControlsElement.tagName)) {
  customElements.define(MediaControlsElement.tagName, MediaControlsElement);
}
