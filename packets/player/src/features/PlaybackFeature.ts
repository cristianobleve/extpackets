/**
 * Playback Feature Slice
 * Manages paused, ended, seeking state and play/pause actions.
 */

import { FeatureSlice, PlayerStore } from '../core/Store';

export interface PlaybackState {
  paused: boolean;
  ended: boolean;
  seeking: boolean;
}

export interface PlaybackActions {
  play: () => Promise<void>;
  pause: () => void;
  togglePlay: () => void;
}

export const playbackFeature: FeatureSlice<PlaybackState, PlaybackActions> = {
  name: 'playback',
  initialState: {
    paused: true,
    ended: false,
    seeking: false,
  },
  createActions: (store: PlayerStore) => {
    const bindMediaEvents = (media: HTMLMediaElement) => {
      if ((media as any).__playback_bound) return;
      (media as any).__playback_bound = true;

      media.addEventListener('play', () => {
        store.setSliceState<PlaybackState>('playback', { paused: false, ended: false });
      });

      media.addEventListener('pause', () => {
        store.setSliceState<PlaybackState>('playback', { paused: true });
      });

      media.addEventListener('ended', () => {
        store.setSliceState<PlaybackState>('playback', { paused: true, ended: true });
      });

      media.addEventListener('seeking', () => {
        store.setSliceState<PlaybackState>('playback', { seeking: true });
      });

      media.addEventListener('seeked', () => {
        store.setSliceState<PlaybackState>('playback', { seeking: false });
      });
    };

    store.subscribe(() => {
      const media = store.getMediaElement();
      if (media) bindMediaEvents(media);
    });

    return {
      play: async () => {
        const media = store.getMediaElement();
        if (media) {
          await media.play();
          store.setSliceState<PlaybackState>('playback', { paused: false, ended: false });
        }
      },
      pause: () => {
        const media = store.getMediaElement();
        if (media) {
          media.pause();
          store.setSliceState<PlaybackState>('playback', { paused: true });
        }
      },
      togglePlay: () => {
        const media = store.getMediaElement();
        if (media) {
          if (media.paused) {
            media.play();
            store.setSliceState<PlaybackState>('playback', { paused: false, ended: false });
          } else {
            media.pause();
            store.setSliceState<PlaybackState>('playback', { paused: true });
          }
        }
      },
    };
  },
};

export function selectPlayback(store: PlayerStore): PlaybackState & PlaybackActions {
  return {
    ...store.getFeatureState<PlaybackState>('playback'),
    ...store.getFeatureActions<PlaybackActions>('playback'),
  };
}
