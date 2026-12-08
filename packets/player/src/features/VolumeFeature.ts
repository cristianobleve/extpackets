/**
 * Volume Feature Slice
 * Manages volume, muted, volume level, and volumeAvailability ('available' | 'unavailable' | 'unsupported').
 */

import { FeatureSlice, PlayerStore } from '../core/Store';

export type Availability = 'available' | 'unavailable' | 'unsupported';

export interface VolumeState {
  volume: number; // 0.0 to 1.0
  muted: boolean;
  volumeLevel: 'high' | 'medium' | 'low' | 'off';
  volumeAvailability: Availability;
}

export interface VolumeActions {
  setVolume: (val: number) => void;
  setMuted: (muted: boolean) => void;
  toggleMute: () => void;
}

export const volumeFeature: FeatureSlice<VolumeState, VolumeActions> = {
  name: 'volume',
  initialState: {
    volume: 1.0,
    muted: false,
    volumeLevel: 'high',
    volumeAvailability: 'available',
  },
  createActions: (store: PlayerStore) => {
    const calcLevel = (vol: number, muted: boolean): 'high' | 'medium' | 'low' | 'off' => {
      if (muted || vol <= 0) return 'off';
      if (vol > 0.65) return 'high';
      if (vol > 0.25) return 'medium';
      return 'low';
    };

    const bindMediaEvents = (media: HTMLMediaElement) => {
      if ((media as any).__volume_bound) return;
      (media as any).__volume_bound = true;

      // Check iOS platform limitation (volume getter/setter works, but does not mutate hardware volume)
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
      const availability: Availability = isIOS ? 'unsupported' : 'available';

      const updateFromMedia = () => {
        store.setSliceState<VolumeState>('volume', {
          volume: media.volume,
          muted: media.muted,
          volumeLevel: calcLevel(media.volume, media.muted),
          volumeAvailability: availability,
        });
      };

      media.addEventListener('volumechange', updateFromMedia);
      updateFromMedia();
    };

    store.subscribe(() => {
      const media = store.getMediaElement();
      if (media) bindMediaEvents(media);
    });

    return {
      setVolume: (val: number) => {
        const clamped = Math.max(0, Math.min(1, val));
        const media = store.getMediaElement();
        if (media) {
          media.volume = clamped;
          if (clamped > 0 && media.muted) {
            media.muted = false;
          }
        }
        store.setSliceState<VolumeState>('volume', {
          volume: clamped,
          muted: clamped === 0 ? true : (media?.muted ?? false),
          volumeLevel: calcLevel(clamped, clamped === 0 ? true : (media?.muted ?? false)),
        });
      },
      setMuted: (muted: boolean) => {
        const media = store.getMediaElement();
        if (media) {
          media.muted = muted;
        }
        const currentVol = media ? media.volume : 1.0;
        store.setSliceState<VolumeState>('volume', {
          muted,
          volumeLevel: calcLevel(currentVol, muted),
        });
      },
      toggleMute: () => {
        const media = store.getMediaElement();
        if (media) {
          media.muted = !media.muted;
          store.setSliceState<VolumeState>('volume', {
            muted: media.muted,
            volumeLevel: calcLevel(media.volume, media.muted),
          });
        }
      },
    };
  },
};

export function selectVolume(store: PlayerStore): VolumeState & VolumeActions {
  return {
    ...store.getFeatureState<VolumeState>('volume'),
    ...store.getFeatureActions<VolumeActions>('volume'),
  };
}
