/**
 * <video-player> Custom Element
 * State provider boundary element for Video.js v10 architecture.
 */

import { ProviderMixin } from '../core/Mixins';
import { playbackFeature } from '../features/PlaybackFeature';
import { volumeFeature } from '../features/VolumeFeature';
import { timeFeature } from '../features/TimeFeature';
import { fullscreenFeature } from '../features/FullscreenFeature';
import { pipFeature } from '../features/PipFeature';
import { qualityFeature } from '../features/QualityFeature';
import { textTracksFeature } from '../features/TextTracksFeature';
import { hotkeysFeature } from '../features/HotkeysFeature';

export const defaultFeatures = [
  playbackFeature,
  volumeFeature,
  timeFeature,
  fullscreenFeature,
  pipFeature,
  qualityFeature,
  textTracksFeature,
  hotkeysFeature,
];

export class VideoPlayerElement extends ProviderMixin(HTMLElement, defaultFeatures) {
  static readonly tagName = 'video-player';
}

if (!customElements.get(VideoPlayerElement.tagName)) {
  customElements.define(VideoPlayerElement.tagName, VideoPlayerElement);
}
