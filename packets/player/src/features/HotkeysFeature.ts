/**
 * Hotkeys Feature & System (Video.js v10 hotkey system)
 * Provides keyboard shortcut navigation and focus management.
 */

import { FeatureSlice, PlayerStore } from '../core/Store';
import { PlaybackActions } from './PlaybackFeature';
import { VolumeActions } from './VolumeFeature';
import { TimeActions } from './TimeFeature';
import { FullscreenActions } from './FullscreenFeature';
import { PipActions } from './PipFeature';

export interface HotkeysState {
  enabled: boolean;
}

export interface HotkeysActions {
  handleKeyDown: (e: KeyboardEvent, container?: HTMLElement) => void;
}

export const hotkeysFeature: FeatureSlice<HotkeysState, HotkeysActions> = {
  name: 'hotkeys',
  initialState: {
    enabled: true,
  },
  createActions: (store: PlayerStore) => {
    return {
      handleKeyDown: (e: KeyboardEvent, container?: HTMLElement) => {
        const state = store.getFeatureState<HotkeysState>('hotkeys');
        if (!state.enabled) return;

        // Ignore hotkeys when typing in input, textarea, or contentEditable
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
          return;
        }

        const playback = store.getFeatureActions<PlaybackActions>('playback');
        const volume = store.getFeatureActions<VolumeActions>('volume');
        const time = store.getFeatureActions<TimeActions>('time');
        const fullscreen = store.getFeatureActions<FullscreenActions>('fullscreen');
        const pip = store.getFeatureActions<PipActions>('pip');

        const key = e.key.toLowerCase();

        switch (key) {
          case ' ':
          case 'k':
            e.preventDefault();
            playback?.togglePlay();
            break;
          case 'm':
            e.preventDefault();
            volume?.toggleMute();
            break;
          case 'f':
            e.preventDefault();
            fullscreen?.toggleFullscreen(container);
            break;
          case 'p':
            e.preventDefault();
            pip?.togglePip();
            break;
          case 'arrowleft':
          case 'j':
            e.preventDefault();
            time?.seekRelative(-5);
            break;
          case 'arrowright':
          case 'l':
            e.preventDefault();
            time?.seekRelative(5);
            break;
          case 'arrowup':
            e.preventDefault();
            const currentVolUp = store.getMediaElement()?.volume ?? 1;
            volume?.setVolume(currentVolUp + 0.05);
            break;
          case 'arrowdown':
            e.preventDefault();
            const currentVolDown = store.getMediaElement()?.volume ?? 1;
            volume?.setVolume(currentVolDown - 0.05);
            break;
          default:
            if (/^[0-9]$/.test(key)) {
              e.preventDefault();
              const percent = parseInt(key, 10) * 10;
              const duration = store.getMediaElement()?.duration || 0;
              if (duration > 0) {
                time?.seek((duration * percent) / 100);
              }
            }
            break;
        }
      },
    };
  },
};
