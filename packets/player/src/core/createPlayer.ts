/**
 * createPlayer Factory
 * Creates customized Player Provider, PlayerController, and context binding.
 */

import { ProviderMixin, ContainerMixin, playerContext } from './Mixins';
import { PlayerController } from './PlayerController';
import { FeatureSlice } from './Store';

export interface CreatePlayerOptions {
  features?: FeatureSlice[];
}

export function createPlayer(options: CreatePlayerOptions = {}) {
  const features = options.features || [];

  class CustomPlayerElement extends ProviderMixin(HTMLElement, features) {
    static readonly tagName = 'video-player';
  }

  return {
    CustomPlayerElement,
    ProviderMixin: (Base: any) => ProviderMixin(Base, features),
    ContainerMixin,
    PlayerController,
    context: playerContext,
  };
}
