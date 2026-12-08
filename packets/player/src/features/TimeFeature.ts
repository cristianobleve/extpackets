/**
 * Time Feature Slice
 * Manages currentTime, duration, remainingTime, formatted strings, and seeking actions.
 */

import { FeatureSlice, PlayerStore } from '../core/Store';

export interface TimeState {
  currentTime: number;
  duration: number;
  remainingTime: number;
  formattedCurrentTime: string;
  formattedDuration: string;
  formattedRemainingTime: string;
}

export interface TimeActions {
  seek: (seconds: number) => void;
  seekRelative: (deltaSeconds: number) => void;
}

export function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const pad = (n: number) => n.toString().padStart(2, '0');

  if (hrs > 0) {
    return `${hrs}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export const timeFeature: FeatureSlice<TimeState, TimeActions> = {
  name: 'time',
  initialState: {
    currentTime: 0,
    duration: 0,
    remainingTime: 0,
    formattedCurrentTime: '00:00',
    formattedDuration: '00:00',
    formattedRemainingTime: '00:00',
  },
  createActions: (store: PlayerStore) => {
    const bindMediaEvents = (media: HTMLMediaElement) => {
      if ((media as any).__time_bound) return;
      (media as any).__time_bound = true;

      const updateTime = () => {
        const cur = media.currentTime || 0;
        const dur = media.duration && !isNaN(media.duration) ? media.duration : 0;
        const rem = Math.max(0, dur - cur);

        store.setSliceState<TimeState>('time', {
          currentTime: cur,
          duration: dur,
          remainingTime: rem,
          formattedCurrentTime: formatTime(cur),
          formattedDuration: formatTime(dur),
          formattedRemainingTime: formatTime(rem),
        });
      };

      media.addEventListener('timeupdate', updateTime);
      media.addEventListener('durationchange', updateTime);
      media.addEventListener('loadedmetadata', updateTime);
      updateTime();
    };

    store.subscribe(() => {
      const media = store.getMediaElement();
      if (media) bindMediaEvents(media);
    });

    return {
      seek: (seconds: number) => {
        const media = store.getMediaElement();
        if (media) {
          const target = Math.max(0, Math.min(media.duration || 0, seconds));
          media.currentTime = target;
          store.setSliceState<TimeState>('time', {
            currentTime: target,
            formattedCurrentTime: formatTime(target),
          });
        }
      },
      seekRelative: (deltaSeconds: number) => {
        const media = store.getMediaElement();
        if (media) {
          const target = Math.max(0, Math.min(media.duration || 0, media.currentTime + deltaSeconds));
          media.currentTime = target;
          store.setSliceState<TimeState>('time', {
            currentTime: target,
            formattedCurrentTime: formatTime(target),
          });
        }
      },
    };
  },
};

export function selectTime(store: PlayerStore): TimeState & TimeActions {
  return {
    ...store.getFeatureState<TimeState>('time'),
    ...store.getFeatureActions<TimeActions>('time'),
  };
}
