/**
 * Picture-in-Picture Feature Slice
 * Manages isPip state, pipAvailability, requestPip/exitPip actions.
 */

import { FeatureSlice, PlayerStore } from '../core/Store';
import { Availability } from './VolumeFeature';

export interface PipState {
  isPip: boolean;
  pipAvailability: Availability;
}

export interface PipActions {
  requestPip: () => Promise<void>;
  exitPip: () => Promise<void>;
  togglePip: () => Promise<void>;
}

export const pipFeature: FeatureSlice<PipState, PipActions> = {
  name: 'pip',
  initialState: {
    isPip: false,
    pipAvailability: document.pictureInPictureEnabled ? 'available' : 'unsupported',
  },
  createActions: (store: PlayerStore) => {
    const bindMediaEvents = (media: HTMLMediaElement) => {
      if ((media as any).__pip_bound) return;
      (media as any).__pip_bound = true;

      media.addEventListener('enterpictureinpicture', () => {
        store.setSliceState<PipState>('pip', { isPip: true });
      });

      media.addEventListener('leavepictureinpicture', () => {
        store.setSliceState<PipState>('pip', { isPip: false });
      });
    };

    store.subscribe(() => {
      const media = store.getMediaElement();
      if (media) bindMediaEvents(media);
    });

    return {
      requestPip: async () => {
        const media = store.getMediaElement() as HTMLVideoElement | null;
        if (media && media.requestPictureInPicture) {
          await media.requestPictureInPicture();
        }
      },
      exitPip: async () => {
        if (document.pictureInPictureElement && document.exitPictureInPicture) {
          await document.exitPictureInPicture();
        }
      },
      togglePip: async () => {
        const media = store.getMediaElement() as HTMLVideoElement | null;
        if (!media) return;
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else if (media.requestPictureInPicture) {
          await media.requestPictureInPicture();
        }
      },
    };
  },
};

export function selectPip(store: PlayerStore): PipState & PipActions {
  return {
    ...store.getFeatureState<PipState>('pip'),
    ...store.getFeatureActions<PipActions>('pip'),
  };
}
