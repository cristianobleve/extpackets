/**
 * Text Tracks Feature Slice
 * Manages subtitles, captions, and storyboard tracks.
 */

import { FeatureSlice, PlayerStore } from '../core/Store';

export interface TextTrackInfo {
  id: string;
  label: string;
  language: string;
  kind: 'subtitles' | 'captions' | 'chapters' | 'metadata';
  active: boolean;
}

export interface TextTracksState {
  tracks: TextTrackInfo[];
  currentTrack: TextTrackInfo | null;
  captionsEnabled: boolean;
}

export interface TextTracksActions {
  setTextTrack: (trackId: string | null) => void;
  toggleCaptions: () => void;
  setTracks: (tracks: TextTrackInfo[]) => void;
}

export const textTracksFeature: FeatureSlice<TextTracksState, TextTracksActions> = {
  name: 'textTracks',
  initialState: {
    tracks: [],
    currentTrack: null,
    captionsEnabled: false,
  },
  createActions: (store: PlayerStore) => {
    return {
      setTextTrack: (trackId: string | null) => {
        const state = store.getFeatureState<TextTracksState>('textTracks');
        const media = store.getMediaElement();
        if (media && media.textTracks) {
          for (let i = 0; i < media.textTracks.length; i++) {
            const track = media.textTracks[i];
            track.mode = trackId && (track.id === trackId || track.label === trackId) ? 'showing' : 'disabled';
          }
        }

        const target = trackId ? state.tracks.find((t) => t.id === trackId || t.label === trackId) || null : null;
        store.setSliceState<TextTracksState>('textTracks', {
          currentTrack: target,
          captionsEnabled: Boolean(target),
        });
      },
      toggleCaptions: () => {
        const state = store.getFeatureState<TextTracksState>('textTracks');
        const actions = store.getFeatureActions<TextTracksActions>('textTracks');
        if (state.captionsEnabled) {
          actions.setTextTrack(null);
        } else if (state.tracks.length > 0) {
          actions.setTextTrack(state.tracks[0].id);
        }
      },
      setTracks: (tracks: TextTrackInfo[]) => {
        store.setSliceState<TextTracksState>('textTracks', { tracks });
      },
    };
  },
};

export function selectTextTracks(store: PlayerStore): TextTracksState & TextTracksActions {
  return {
    ...store.getFeatureState<TextTracksState>('textTracks'),
    ...store.getFeatureActions<TextTracksActions>('textTracks'),
  };
}
