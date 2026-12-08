/**
 * W3C Community Group Web Components Context API implementation for Video.js v10 architecture.
 * Allows Provider elements (<video-player>) to pass reactive store state to descendant custom elements
 * (<media-play-button>, <media-container>, etc.) via DOM event bubbling without prop drilling.
 */

export interface Context<T> {
  name: string;
  defaultValue?: T;
}

export type ContextCallback<T> = (value: T, unsubscribe?: () => void) => void;

export class ContextRequestEvent<T> extends Event {
  readonly context: Context<T>;
  readonly callback: ContextCallback<T>;
  readonly subscribe?: boolean;

  constructor(context: Context<T>, callback: ContextCallback<T>, subscribe?: boolean) {
    super('context-request', { bubbles: true, composed: true });
    this.context = context;
    this.callback = callback;
    this.subscribe = subscribe;
  }
}

export function createContext<T>(name: string, defaultValue?: T): Context<T> {
  return { name, defaultValue };
}

export function requestContext<T>(
  element: HTMLElement,
  context: Context<T>,
  callback: ContextCallback<T>,
  subscribe = true
): void {
  const event = new ContextRequestEvent<T>(context, callback, subscribe);
  element.dispatchEvent(event);
}

export function provideContext<T>(
  element: HTMLElement,
  context: Context<T>,
  getValue: () => T,
  subscribeHandler?: (callback: ContextCallback<T>) => () => void
): void {
  element.addEventListener('context-request', (e: Event) => {
    const event = e as ContextRequestEvent<T>;
    if (event.context.name === context.name) {
      event.stopPropagation();
      const val = getValue();
      if (event.subscribe && subscribeHandler) {
        const unsubscribe = subscribeHandler(event.callback);
        event.callback(val, unsubscribe);
      } else {
        event.callback(val);
      }
    }
  });
}
