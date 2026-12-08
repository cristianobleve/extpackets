/**
 * Video.js v10 Presets & Preset Registry
 * Pre-packaged player configurations bundling features, skins, and media settings.
 */

import { FeatureSlice } from '../core/Store';
import {
  videoFeatures,
  audioFeatures,
  backgroundFeatures,
  liveVideoFeatures,
  liveAudioFeatures,
} from '../features/bundles';

export type PresetName = 'video' | 'audio' | 'background' | 'live-video' | 'live-audio';

export interface PlayerPreset {
  name: PresetName;
  features: FeatureSlice[];
  defaultSkin: string;
  defaultControls: string[];
  autoPlayMuted?: boolean;
  loop?: boolean;
}

export const videoPreset: PlayerPreset = {
  name: 'video',
  features: videoFeatures,
  defaultSkin: 'v10',
  defaultControls: ['play', 'volume', 'time', 'captions', 'quality', 'settings', 'pip', 'fullscreen'],
};

export const audioPreset: PlayerPreset = {
  name: 'audio',
  features: audioFeatures,
  defaultSkin: 'audio',
  defaultControls: ['play', 'volume', 'time', 'settings'],
};

export const backgroundPreset: PlayerPreset = {
  name: 'background',
  features: backgroundFeatures,
  defaultSkin: 'background',
  defaultControls: [],
  autoPlayMuted: true,
  loop: true,
};

export const liveVideoPreset: PlayerPreset = {
  name: 'live-video',
  features: liveVideoFeatures,
  defaultSkin: 'live-video',
  defaultControls: ['play', 'volume', 'live', 'captions', 'quality', 'settings', 'pip', 'fullscreen'],
};

export const liveAudioPreset: PlayerPreset = {
  name: 'live-audio',
  features: liveAudioFeatures,
  defaultSkin: 'live-audio',
  defaultControls: ['play', 'volume', 'live', 'settings'],
};

export const presets: Record<PresetName, PlayerPreset> = {
  'video': videoPreset,
  'audio': audioPreset,
  'background': backgroundPreset,
  'live-video': liveVideoPreset,
  'live-audio': liveAudioPreset,
};

export function getPreset(name: PresetName | string): PlayerPreset | undefined {
  return (presets as any)[name];
}
