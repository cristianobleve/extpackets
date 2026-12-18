/**
 * Video.js v10 Architecture Mixins
 * Provides ProviderMixin (<video-player>), ContainerMixin (<media-container>),
 * and MediaAttachMixin (<hlsjs-video>, etc.).
 */

import { createContext, provideContext, requestContext } from './Context';
import { PlayerStore, FeatureSlice } from './Store';

export const playerContext = createContext<PlayerStore>('video-player');

export type Constructor<T = HTMLElement> = new (...args: any[]) => T;

/**
 * ProviderMixin - Creates state store and acts as context provider for all child components
 */
export function ProviderMixin<T extends Constructor>(Base: T, defaultFeatures: FeatureSlice[] = []) {
  return class extends Base {
    public store: PlayerStore;

    constructor(...args: any[]) {
      super(...args);
      this.store = new PlayerStore(defaultFeatures);
    }

    connectedCallback(): void {
      const parentCb = (Base.prototype as any).connectedCallback;
      if (typeof parentCb === 'function') {
        parentCb.call(this);
      }

      provideContext(
        this as unknown as HTMLElement,
        playerContext,
        () => this.store,
        (cb) => this.store.subscribe(() => cb(this.store))
      );

      // Auto discovery for standard native <video> or <audio> tags if present
      this.discoverNativeMedia();
    }

    discoverNativeMedia(): void {
      const media = (this as unknown as HTMLElement).querySelector('video, audio') as HTMLMediaElement | null;
      if (media && !this.store.getMediaElement()) {
        this.store.setMediaElement(media);
      }
    }
  };
}

/**
 * ContainerMixin - Manages interaction surface, user activity, fullscreen host, and media container layout
 */
export function ContainerMixin<T extends Constructor>(Base: T) {
  return class extends Base {
    idleTimer: number | null = null;
    idleTimeoutMs = 1600;

    connectedCallback(): void {
      const parentCb = (Base.prototype as any).connectedCallback;
      if (typeof parentCb === 'function') {
        parentCb.call(this);
      }

      const host = this as unknown as HTMLElement;
      let lastPointerX = -1;
      let lastPointerY = -1;
      let lastIdleAt = 0;

      const handleActivity = (e?: Event) => {
        if (e && 'clientX' in e && 'clientY' in e) {
          const pe = e as PointerEvent;
          const now = Date.now();
          const samePoint = pe.clientX === lastPointerX && pe.clientY === lastPointerY;
          if (samePoint && (host.hasAttribute('data-user-idle') || now - lastIdleAt < 300)) {
            return;
          }
          lastPointerX = pe.clientX;
          lastPointerY = pe.clientY;
        }

        host.setAttribute('data-user-active', '');
        host.removeAttribute('data-user-idle');

        if (this.idleTimer) {
          window.clearTimeout(this.idleTimer);
        }

        this.idleTimer = window.setTimeout(() => {
          lastIdleAt = Date.now();
          host.setAttribute('data-user-idle', '');
          host.removeAttribute('data-user-active');
        }, this.idleTimeoutMs);
      };

      host.addEventListener('pointermove', handleActivity);
      host.addEventListener('pointerdown', handleActivity);
      host.addEventListener('mouseleave', () => {
        lastPointerX = -1;
        lastPointerY = -1;
        lastIdleAt = Date.now();
        host.setAttribute('data-user-idle', '');
        host.removeAttribute('data-user-active');
      });

      handleActivity();
    }
  };
}

/**
 * MediaAttachMixin - Mixin for custom media elements to auto-register with nearest <video-player> provider
 */
export function MediaAttachMixin<T extends Constructor>(Base: T) {
  return class extends Base {
    connectedCallback(): void {
      const parentCb = (Base.prototype as any).connectedCallback;
      if (typeof parentCb === 'function') {
        parentCb.call(this);
      }

      const host = this as unknown as HTMLElement;
      requestContext(
        host,
        playerContext,
        (store) => {
          if (host instanceof HTMLMediaElement || (host as any).videoElement) {
            const media = host instanceof HTMLMediaElement ? host : (host as any).videoElement;
            store.setMediaElement(media);
          }
        },
        false
      );
    }
  };
}
