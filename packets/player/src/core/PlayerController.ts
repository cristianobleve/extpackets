/**
 * Video.js v10 PlayerController
 * Reactive Controller for HTML Custom Elements to subscribe to store state,
 * update data attributes, and dispatch store actions.
 */

import { Context, requestContext } from './Context';
import { PlayerStore } from './Store';

export class PlayerController<T = any> {
  private host: HTMLElement;
  private context: Context<PlayerStore>;
  private selector?: (store: PlayerStore) => T;
  private store: PlayerStore | null = null;
  private unsubscribeStore?: () => void;
  public value: T | null = null;
  private onUpdate?: (value: T | null) => void;

  constructor(
    host: HTMLElement,
    context: Context<PlayerStore>,
    selector?: (store: PlayerStore) => T,
    onUpdate?: (value: T | null) => void
  ) {
    this.host = host;
    this.context = context;
    this.selector = selector;
    this.onUpdate = onUpdate;
  }

  connect(): void {
    requestContext(
      this.host,
      this.context,
      (store) => {
        this.store = store;
        this.unsubscribeStore = store.subscribe(() => this.handleStateChange());
        this.handleStateChange();
      },
      true
    );
  }

  disconnect(): void {
    if (this.unsubscribeStore) {
      this.unsubscribeStore();
      this.unsubscribeStore = undefined;
    }
  }

  getStore(): PlayerStore | null {
    return this.store;
  }

  private handleStateChange(): void {
    if (!this.store) return;
    const newValue = this.selector ? this.selector(this.store) : (this.store as any);
    this.value = newValue;

    if (this.onUpdate) {
      this.onUpdate(newValue);
    }

    if (typeof (this.host as any).requestUpdate === 'function') {
      (this.host as any).requestUpdate();
    }
  }
}
