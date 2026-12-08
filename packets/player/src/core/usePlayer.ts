/**
 * Video.js v10 style usePlayer helper
 * Access feature states and actions directly from store or player instance.
 */

import { PlayerStore } from './Store';
import { PlayerCore } from './PlayerCore';

export type SelectorFn<T> = (store: PlayerStore) => T;

export function usePlayer<T>(target: PlayerStore | PlayerCore | any, selector?: SelectorFn<T>): T {
  let store: PlayerStore | undefined;

  if (target instanceof PlayerCore) {
    store = (target as any).store;
  } else if (target && typeof target.getFeatureState === 'function') {
    store = target as PlayerStore;
  } else if (target && target.player && target.player.store) {
    store = target.player.store;
  }

  if (!store) {
    throw new Error('usePlayer requires a valid PlayerStore or PlayerCore instance.');
  }

  if (typeof selector === 'function') {
    return selector(store);
  }

  return store.getState() as unknown as T;
}
