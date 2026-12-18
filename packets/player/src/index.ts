/**
 * Video.js v10 Architecture & Component Exports
 */

import { PlayerCore } from './core/PlayerCore';
import './plugins/ui/styles.css';
import { createPlayer } from './core/createPlayer';
import { ProviderMixin, ContainerMixin, MediaAttachMixin } from './core/Mixins';
import { VideoPlayerElement } from './components/VideoPlayerElement';
import { MediaContainerElement } from './components/MediaContainerElement';
import { MediaControlsElement } from './components/MediaControlsElement';
import { MediaPlayButton } from './components/MediaPlayButton';
import { MediaMuteButton } from './components/MediaMuteButton';
import { MediaVolumeSlider } from './components/MediaVolumeSlider';
import { MediaTimeSlider } from './components/MediaTimeSlider';
import { MediaTimeDisplay } from './components/MediaTimeDisplay';
import { MediaFullscreenButton } from './components/MediaFullscreenButton';
import { MediaPipButton } from './components/MediaPipButton';
import { MediaBufferingIndicator } from './components/MediaBufferingIndicator';
import { MediaPoster } from './components/MediaPoster';
import { MediaQualityRadioGroup } from './components/MediaQualityRadioGroup';
import { MediaCaptionsButton } from './components/MediaCaptionsButton';
import { MediaThumbnail } from './components/MediaThumbnail';
import { HlsjsVideoElement } from './media/HlsjsVideoElement';
import { NativeHlsVideoElement } from './media/NativeHlsVideoElement';
import { VideoSkinElement } from './skins/VideoSkinElement';

import {
  videoFeatures,
  audioFeatures,
  backgroundFeatures,
  liveVideoFeatures,
  liveAudioFeatures,
} from './features/bundles';
import {
  presets,
  videoPreset,
  audioPreset,
  backgroundPreset,
  liveVideoPreset,
  liveAudioPreset,
  getPreset,
} from './presets';
import { usePlayer } from './core/usePlayer';
import {
  registerPlayerSkin,
  unregisterPlayerSkin,
  resolvePlayerSkin,
  getRegisteredPlayerSkins,
} from './core/skinsRegistry';

// Core Infrastructure & Legacy ExtPlayer Constructor
export { PlayerCore, PlayerCore as ExtPlayer };
export default PlayerCore;

// Window Global Binding for UMD browser scripts
if (typeof window !== 'undefined') {
  (window as any).ExtPlayer = PlayerCore;
  Object.assign((window as any).ExtPlayer, {
    PlayerCore,
    ExtPlayer: PlayerCore,
    createPlayer,
    usePlayer,
    ProviderMixin,
    ContainerMixin,
    MediaAttachMixin,
    videoFeatures,
    audioFeatures,
    backgroundFeatures,
    liveVideoFeatures,
    liveAudioFeatures,
    presets,
    videoPreset,
    audioPreset,
    backgroundPreset,
    liveVideoPreset,
    liveAudioPreset,
    getPreset,
    VideoPlayerElement,
    MediaContainerElement,
    MediaControlsElement,
    MediaPlayButton,
    MediaMuteButton,
    MediaVolumeSlider,
    MediaTimeSlider,
    MediaTimeDisplay,
    MediaFullscreenButton,
    MediaPipButton,
    MediaBufferingIndicator,
    MediaPoster,
    MediaQualityRadioGroup,
    MediaCaptionsButton,
    MediaThumbnail,
    HlsjsVideoElement,
    NativeHlsVideoElement,
    VideoSkinElement,
    registerPlayerSkin,
    unregisterPlayerSkin,
    resolvePlayerSkin,
    getRegisteredPlayerSkins,
  });
}

export * from './core/types';
export * from './core/skinsRegistry';
export * from './core/featureFlags';
export * from './core/Context';
export * from './core/Store';
export * from './core/PlayerController';
export * from './core/Mixins';
export * from './core/createPlayer';
export * from './core/usePlayer';

// Features (Store Slices & Bundles)
export * from './features/PlaybackFeature';
export * from './features/VolumeFeature';
export * from './features/TimeFeature';
export * from './features/FullscreenFeature';
export * from './features/PipFeature';
export * from './features/QualityFeature';
export * from './features/TextTracksFeature';
export * from './features/HotkeysFeature';
export * from './features/bundles';

// Presets
export * from './presets';

// Custom Element UI Components
export * from './components/VideoPlayerElement';
export * from './components/MediaContainerElement';
export * from './components/MediaControlsElement';
export * from './components/MediaPlayButton';
export * from './components/MediaMuteButton';
export * from './components/MediaVolumeSlider';
export * from './components/MediaTimeSlider';
export * from './components/MediaTimeDisplay';
export * from './components/MediaFullscreenButton';
export * from './components/MediaPipButton';
export * from './components/MediaBufferingIndicator';
export * from './components/MediaPoster';
export * from './components/MediaQualityRadioGroup';
export * from './components/MediaCaptionsButton';
export * from './components/MediaThumbnail';

// Custom Media Elements
export * from './media/HlsjsVideoElement';
export * from './media/NativeHlsVideoElement';

// Skins
export * from './skins/VideoSkinElement';

// i18n
export * from './i18n/i18nRegistry';

// Plugins
export * from './plugins/youtube/YouTubePlugin';
export * from './plugins/vimeo/VimeoPlugin';
export * from './plugins/provider/VideoProviderPlugin';
export * from './plugins/drm/DRMPlugin';
export * from './plugins/shaka/ShakaPlugin';
export * from './core/SmartMediaEngine';
