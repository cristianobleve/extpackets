/**
 * Video.js v10 Reactive State Store
 * Manages player feature state slices and notifies subscribers on state mutations.
 */

export type FeatureSlice<S = any, A = any> = {
  name: string;
  initialState: S;
  createActions: (store: PlayerStore) => A;
};

export type Listener<T> = (state: T) => void;

export class PlayerStore {
  private state: Record<string, any> = {};
  private actions: Record<string, any> = {};
  private listeners = new Set<Listener<Record<string, any>>>();
  private mediaElement: HTMLMediaElement | null = null;

  constructor(features: FeatureSlice[]) {
    for (const feature of features) {
      this.state[feature.name] = { ...feature.initialState };
    }
    for (const feature of features) {
      this.actions[feature.name] = feature.createActions(this);
    }
  }

  getState(): Record<string, any> {
    return this.state;
  }

  getFeatureState<T>(featureName: string): T {
    return this.state[featureName];
  }

  getFeatureActions<T>(featureName: string): T {
    return this.actions[featureName];
  }

  setSliceState<T>(featureName: string, partialState: Partial<T>): void {
    const current = this.state[featureName] || {};
    const updated = { ...current, ...partialState };
    
    // Check if state actually changed
    let changed = false;
    for (const key of Object.keys(partialState)) {
      if (current[key] !== (partialState as any)[key]) {
        changed = true;
        break;
      }
    }

    if (changed) {
      this.state[featureName] = updated;
      this.notify();
    }
  }

  subscribe(listener: Listener<Record<string, any>>): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const currentState = this.getState();
    for (const listener of this.listeners) {
      listener(currentState);
    }
  }

  setMediaElement(media: HTMLMediaElement | null): void {
    this.mediaElement = media;
    this.notify();
  }

  getMediaElement(): HTMLMediaElement | null {
    return this.mediaElement;
  }
}
