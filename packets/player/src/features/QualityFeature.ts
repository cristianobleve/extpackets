/**
 * Quality Feature Slice
 * Manages video quality renditions and selection actions.
 */

import { FeatureSlice, PlayerStore } from '../core/Store';
import { QualityLevel } from '../core/types';

export interface QualityState {
  qualities: QualityLevel[];
  currentQuality: QualityLevel | null;
  autoQuality: boolean;
}

export interface QualityActions {
  setQuality: (qualityId: string | number) => void;
  setQualities: (qualities: QualityLevel[], current?: QualityLevel) => void;
}

export const qualityFeature: FeatureSlice<QualityState, QualityActions> = {
  name: 'quality',
  initialState: {
    qualities: [],
    currentQuality: null,
    autoQuality: true,
  },
  createActions: (store: PlayerStore) => {
    return {
      setQuality: (qualityId: string | number) => {
        const state = store.getFeatureState<QualityState>('quality');
        const isAuto = qualityId === 'auto' || qualityId === -1;
        const target = isAuto ? null : state.qualities.find((q) => q.id === qualityId) || null;

        store.setSliceState<QualityState>('quality', {
          currentQuality: target,
          autoQuality: isAuto,
        });

        // Trigger custom quality change event on media element if HLS engine attached
        const media = store.getMediaElement();
        if (media) {
          media.dispatchEvent(new CustomEvent('qualitychange', { detail: { qualityId, quality: target } }));
        }
      },
      setQualities: (qualities: QualityLevel[], current?: QualityLevel) => {
        store.setSliceState<QualityState>('quality', {
          qualities,
          currentQuality: current || null,
        });
      },
    };
  },
};

export function selectQuality(store: PlayerStore): QualityState & QualityActions {
  return {
    ...store.getFeatureState<QualityState>('quality'),
    ...store.getFeatureActions<QualityActions>('quality'),
  };
}
