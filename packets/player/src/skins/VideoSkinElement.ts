/**
 * <video-skin> Custom Element
 * Default packaged skin for Video.js v10 player.
 * Contains responsive controls layout and CSS custom properties design tokens.
 */

import './v10-skin.css';

export class VideoSkinElement extends HTMLElement {
  static readonly tagName = 'video-skin';

  connectedCallback(): void {
    if (!this.querySelector('media-container')) {
      const mediaElement = this.querySelector('video, hlsjs-video, native-hls-video');
      const container = document.createElement('media-container');

      if (mediaElement) {
        container.appendChild(mediaElement);
      }

      const controls = document.createElement('media-controls');
      controls.innerHTML = `
        <div class="v10-controls-bar">
          <div class="v10-controls-group">
            <media-play-button></media-play-button>
            <media-mute-button></media-mute-button>
            <media-volume-slider></media-volume-slider>
            <div class="v10-time-group">
              <media-time type="current"></media-time>
              <span>/</span>
              <media-time type="duration"></media-time>
            </div>
          </div>
          <div class="v10-timeline-group">
            <media-time-slider></media-time-slider>
          </div>
          <div class="v10-controls-group">
            <media-captions-button></media-captions-button>
            <media-pip-button></media-pip-button>
            <media-fullscreen-button></media-fullscreen-button>
          </div>
        </div>
      `;

      const buffering = document.createElement('media-buffering-indicator');
      const poster = document.createElement('media-poster');
      const posterSrc = this.getAttribute('poster');
      if (posterSrc) poster.setAttribute('src', posterSrc);

      container.appendChild(buffering);
      container.appendChild(poster);
      container.appendChild(controls);

      this.appendChild(container);
    }
  }
}

if (!customElements.get(VideoSkinElement.tagName)) {
  customElements.define(VideoSkinElement.tagName, VideoSkinElement);
}
