/**
 * Video.js v10 Feature Bundles
 * Pre-defined groups of feature slices for standard player use cases.
 */

import { FeatureSlice } from '../core/Store';
import { playbackFeature } from './PlaybackFeature';
import { volumeFeature } from './VolumeFeature';
import { timeFeature } from './TimeFeature';
import { fullscreenFeature } from './FullscreenFeature';
import { pipFeature } from './PipFeature';
import { qualityFeature } from './QualityFeature';
import { textTracksFeature } from './TextTracksFeature';
import { hotkeysFeature } from './HotkeysFeature';

/**
 * Feature bundle for standard video players with full UI controls.
 */
export const videoFeatures: FeatureSlice[] = [
  playbackFeature,
  volumeFeature,
  timeFeature,
  fullscreenFeature,
  pipFeature,
  qualityFeature,
  textTracksFeature,
  hotkeysFeature,
];

/**
 * Feature bundle for audio-only players.
 */
export const audioFeatures: FeatureSlice[] = [
  playbackFeature,
  volumeFeature,
  timeFeature,
  hotkeysFeature,
];

/**
 * Feature bundle for ambient background videos (no user controls).
 */
export const backgroundFeatures: FeatureSlice[] = [
  playbackFeature,
];

/**
 * Feature bundle for live streaming video.
 */
export const liveVideoFeatures: FeatureSlice[] = [
  playbackFeature,
  volumeFeature,
  timeFeature,
  fullscreenFeature,
  pipFeature,
  qualityFeature,
  textTracksFeature,
  hotkeysFeature,
];

/**
 * Feature bundle for live streaming audio.
 */
export const liveAudioFeatures: FeatureSlice[] = [
  playbackFeature,
  volumeFeature,
  timeFeature,
  hotkeysFeature,
];
