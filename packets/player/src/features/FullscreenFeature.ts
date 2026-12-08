/**
 * Fullscreen Feature Slice
 * Manages isFullscreen state, fullscreenAvailability, requestFullscreen/exitFullscreen actions.
 */

import { FeatureSlice, PlayerStore } from '../core/Store';
import { Availability } from './VolumeFeature';

export interface FullscreenState {
  isFullscreen: boolean;
  fullscreenAvailability: Availability;
}

export interface FullscreenActions {
  requestFullscreen: (targetElement?: HTMLElement) => Promise<void>;
  exitFullscreen: () => Promise<void>;
  toggleFullscreen: (targetElement?: HTMLElement) => Promise<void>;
}

export const fullscreenFeature: FeatureSlice<FullscreenState, FullscreenActions> = {
  name: 'fullscreen',
  initialState: {
    isFullscreen: false,
    fullscreenAvailability: document.fullscreenEnabled ? 'available' : 'unsupported',
  },
  createActions: (store: PlayerStore) => {
    const getFullscreenElement = () => {
      const doc = document as any;
      return document.fullscreenElement || doc.webkitFullscreenElement || null;
    };

    const handleFullscreenChange = () => {
      const media = store.getMediaElement() as any;
      const isFs = Boolean(getFullscreenElement()) || Boolean(media?.webkitDisplayingFullscreen);
      store.setSliceState<FullscreenState>('fullscreen', { isFullscreen: isFs });
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

    const requestFs = async (targetElement?: HTMLElement) => {
      const elem = (targetElement || store.getMediaElement()?.parentElement || document.documentElement) as any;
      const media = store.getMediaElement() as any;
      if (elem.requestFullscreen) {
        await elem.requestFullscreen();
      } else if (elem.webkitRequestFullscreen) {
        await elem.webkitRequestFullscreen();
      } else if (media?.webkitEnterFullscreen) {
        media.webkitEnterFullscreen();
      }
    };

    const exitFs = async () => {
      const doc = document as any;
      const media = store.getMediaElement() as any;
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      } else if (media?.webkitDisplayingFullscreen && media.webkitExitFullscreen) {
        media.webkitExitFullscreen();
      }
    };

    return {
      requestFullscreen: requestFs,
      exitFullscreen: exitFs,
      toggleFullscreen: async (targetElement?: HTMLElement) => {
        const media = store.getMediaElement() as any;
        if (getFullscreenElement() || media?.webkitDisplayingFullscreen) {
          await exitFs();
        } else {
          await requestFs(targetElement);
        }
      },
    };
  },
};

export function selectFullscreen(store: PlayerStore): FullscreenState & FullscreenActions {
  return {
    ...store.getFeatureState<FullscreenState>('fullscreen'),
    ...store.getFeatureActions<FullscreenActions>('fullscreen'),
  };
}
