import { PlayerSkinDefinition } from './types';

const BUILT_IN_SKINS: PlayerSkinDefinition[] = [
  {
    id: 'v10-pill',
    label: 'Floating Pill',
    description: 'Centered frosted capsule bar with top-left title island and vertical volume popover.',
    category: 'modern',
    controlsLayout: 'pill',
    titleAnchor: 'top-left',
    volumeLayout: 'popover',
    titleConfig: { variant: 'island', animation: 'blur-slide' },
    tokens: {
      '--ext-controls-radius': '9999px',
      '--ext-controls-inset': 'clamp(0.45rem, 1.4cqi, 0.85rem)',
      '--media-surface-background-color': 'rgba(14, 15, 19, 0.62)',
      '--media-surface-backdrop-filter': 'blur(1.15em) saturate(1.45)',
    },
  },
  {
    id: 'edge-dock',
    label: 'Edge Dock',
    description: 'Full-width bottom dock with top seam progress bar and expandable inline volume slider.',
    category: 'modern',
    controlsLayout: 'edge-dock',
    titleAnchor: 'top-left',
    volumeLayout: 'inline',
    titleConfig: { variant: 'plain', animation: 'slide' },
    tokens: {
      '--ext-controls-radius': '0',
      '--ext-controls-inset': '0em',
      '--ext-controls-height': 'clamp(2.5rem, 5.2cqi, 3.1rem)',
      '--media-surface-background-color': 'rgba(10, 11, 14, 0.78)',
      '--media-surface-backdrop-filter': 'blur(1.1em) saturate(1.4)',
    },
  },
  {
    id: 'cinema-editorial',
    label: 'Cinema Editorial',
    description: 'Bottom-left editorial typography anchored above a minimal hairline transport bar.',
    category: 'editorial',
    controlsLayout: 'editorial',
    titleAnchor: 'bottom-left',
    volumeLayout: 'inline',
    titleConfig: { variant: 'editorial', animation: 'blur-slide', fontWeight: 500 },
    tokens: {
      '--ext-controls-radius': '0.85em',
      '--ext-controls-inset': 'clamp(0.6rem, 1.8cqi, 1.15rem)',
      '--media-surface-background-color': 'rgba(12, 12, 15, 0.52)',
      '--media-surface-backdrop-filter': 'blur(1em) saturate(1.3)',
    },
  },
  {
    id: 'dynamic-island',
    label: 'Dynamic Island',
    description: 'Centered pill title at top-center paired with a compact centered bottom control island.',
    category: 'modern',
    controlsLayout: 'island',
    titleAnchor: 'top-center',
    volumeLayout: 'popover',
    titleConfig: { variant: 'island', animation: 'scale', borderRadius: '9999px' },
    tokens: {
      '--ext-controls-radius': '9999px',
      '--ext-controls-inset': 'clamp(0.55rem, 1.6cqi, 1rem)',
      '--media-surface-background-color': 'rgba(11, 11, 14, 0.84)',
      '--media-surface-backdrop-filter': 'blur(1.25em) saturate(1.5)',
    },
  },
  {
    id: 'split-hud',
    label: 'Split Capsules',
    description: 'Detached left transport pill and right utility capsule below a floating full-width track.',
    category: 'modern',
    controlsLayout: 'split',
    titleAnchor: 'top-right',
    volumeLayout: 'inline',
    titleConfig: { variant: 'island', animation: 'slide' },
    tokens: {
      '--ext-controls-radius': '9999px',
      '--ext-controls-inset': 'clamp(0.5rem, 1.5cqi, 0.95rem)',
      '--media-surface-background-color': 'rgba(15, 16, 20, 0.72)',
      '--media-surface-backdrop-filter': 'blur(1.1em) saturate(1.45)',
    },
  },
  {
    id: 'social-reel',
    label: 'Social Reel',
    description: 'Short-form layout with right-edge vertical controls stack and bottom-left creator caption.',
    category: 'social',
    controlsLayout: 'reel',
    titleAnchor: 'bottom-left',
    volumeLayout: 'popover',
    titleConfig: { variant: 'plain', animation: 'slide' },
    tokens: {
      '--ext-controls-radius': '9999px',
      '--ext-controls-inset': 'clamp(0.55rem, 1.6cqi, 0.95rem)',
      '--media-surface-background-color': 'rgba(14, 15, 19, 0.62)',
      '--media-surface-backdrop-filter': 'blur(1em)',
    },
  },
  {
    id: 'swiss-frame',
    label: 'Swiss Frame',
    description: 'Architectural zero-radius geometry with hairline rules, flat fills, and tabular metrics.',
    category: 'editorial',
    controlsLayout: 'frame',
    titleAnchor: 'top-left',
    volumeLayout: 'inline',
    titleConfig: { variant: 'tag', animation: 'slide', borderRadius: '0', cornerShape: 'round' },
    tokens: {
      '--ext-controls-radius': '0',
      '--ext-controls-inset': 'clamp(0.5rem, 1.5cqi, 0.95rem)',
      '--ext-btn-radius': '0',
      '--media-surface-background-color': 'rgba(10, 10, 12, 0.92)',
      '--media-surface-backdrop-filter': 'none',
    },
  },
  {
    id: 'broadcast-hud',
    label: 'Broadcast Monitor',
    description: 'Studio monitor deck with technical tag header, telemetry border, and inline volume rail.',
    category: 'broadcast',
    controlsLayout: 'broadcast',
    titleAnchor: 'top-left',
    volumeLayout: 'inline',
    titleConfig: { variant: 'tag', animation: 'fade', letterSpacing: '0.02em' },
    tokens: {
      '--ext-controls-radius': '0.5em',
      '--ext-controls-inset': 'clamp(0.45rem, 1.3cqi, 0.85rem)',
      '--ext-btn-radius': '0.35em',
      '--media-surface-background-color': 'rgba(12, 13, 16, 0.88)',
      '--media-surface-backdrop-filter': 'blur(0.75em)',
    },
  },
  {
    id: 'ghost-minimal',
    label: 'Ghost Minimal',
    description: 'Zero-chrome showcase bar with bottom-left bare title and bottom edge hairline scrub.',
    category: 'minimal',
    controlsLayout: 'ghost',
    titleAnchor: 'bottom-left',
    volumeLayout: 'inline',
    titleConfig: { variant: 'minimal', animation: 'fade' },
    tokens: {
      '--ext-controls-radius': '9999px',
      '--ext-controls-inset': 'clamp(0.55rem, 1.6cqi, 1rem)',
      '--media-surface-background-color': 'rgba(14, 15, 19, 0.24)',
      '--media-surface-backdrop-filter': 'blur(0.65em)',
    },
  },
  {
    id: 'spotlight-corner',
    label: 'Spotlight Corner',
    description: 'Portfolio layout leaving the center open with bottom-left title and bottom-right compact bar.',
    category: 'editorial',
    controlsLayout: 'spotlight',
    titleAnchor: 'bottom-left',
    volumeLayout: 'popover',
    titleConfig: { variant: 'island', animation: 'blur-slide' },
    tokens: {
      '--ext-controls-radius': '0.85em',
      '--ext-controls-inset': 'clamp(0.6rem, 1.8cqi, 1.15rem)',
      '--media-surface-background-color': 'rgba(14, 15, 19, 0.72)',
      '--media-surface-backdrop-filter': 'blur(1.2em) saturate(1.4)',
    },
  },
  {
    id: 'liquid-glass',
    label: 'Liquid Glass',
    description: 'High-blur specular glass shell with top-center pill title and crisp inner rim highlight.',
    category: 'modern',
    controlsLayout: 'pill',
    titleAnchor: 'top-center',
    volumeLayout: 'popover',
    titleConfig: {
      variant: 'island',
      animation: 'blur-slide',
      backdropFilter: 'blur(1.5em) saturate(1.75)',
      background: 'rgba(255, 255, 255, 0.14)',
      borderColor: 'rgba(255, 255, 255, 0.34)',
    },
    tokens: {
      '--ext-controls-radius': '9999px',
      '--ext-controls-inset': 'clamp(0.55rem, 1.6cqi, 1rem)',
      '--media-surface-background-color': 'rgba(255, 255, 255, 0.14)',
      '--media-surface-inner-border-color': 'rgba(255, 255, 255, 0.36)',
      '--media-surface-backdrop-filter': 'blur(1.5em) saturate(1.75)',
    },
  },
  {
    id: 'compact-deck',
    label: 'Stacked Deck',
    description: 'Two-tier control deck placing full-width seek rail above transport buttons and inline volume.',
    category: 'modern',
    controlsLayout: 'deck',
    titleAnchor: 'top-left',
    volumeLayout: 'inline',
    titleConfig: { variant: 'scrim', animation: 'fade' },
    tokens: {
      '--ext-controls-radius': '0.9em',
      '--ext-controls-inset': 'clamp(0.45rem, 1.4cqi, 0.85rem)',
      '--ext-controls-height': 'clamp(3.15rem, 6.4cqi, 3.8rem)',
      '--media-surface-background-color': 'rgba(13, 14, 18, 0.78)',
      '--media-surface-backdrop-filter': 'blur(1.2em) saturate(1.4)',
    },
  },
];

const skinRegistry = new Map<string, PlayerSkinDefinition>();

for (const def of BUILT_IN_SKINS) {
  skinRegistry.set(def.id, def);
}

const CUSTOM_SKIN_STYLE_ATTR = 'data-ext-custom-skin';

export function registerPlayerSkin(skin: PlayerSkinDefinition): PlayerSkinDefinition {
  if (!skin || !skin.id || !skin.id.trim()) {
    throw new Error('[ExtPlayer] Skin definition requires a non-empty id.');
  }
  const normalized: PlayerSkinDefinition = {
    category: 'custom',
    controlsLayout: 'pill',
    titleAnchor: 'top-left',
    volumeLayout: 'popover',
    ...skin,
    id: skin.id.trim(),
  };
  skinRegistry.set(normalized.id, normalized);
  syncCustomSkinStylesheet(normalized);
  return normalized;
}

export function unregisterPlayerSkin(id: string): boolean {
  const cleanId = id.trim();
  const isBuiltIn = BUILT_IN_SKINS.some((s) => s.id === cleanId);
  if (isBuiltIn) {
    return false;
  }
  if (typeof document !== 'undefined') {
    const styleEl = document.head.querySelector(`style[${CUSTOM_SKIN_STYLE_ATTR}="${cleanId}"]`);
    styleEl?.parentNode?.removeChild(styleEl);
  }
  return skinRegistry.delete(cleanId);
}

export function resolvePlayerSkin(skin?: string | PlayerSkinDefinition): PlayerSkinDefinition {
  if (!skin) {
    return skinRegistry.get('v10-pill') as PlayerSkinDefinition;
  }
  if (typeof skin === 'string') {
    return skinRegistry.get(skin.trim()) || (skinRegistry.get('v10-pill') as PlayerSkinDefinition);
  }
  const registered = registerPlayerSkin(skin);
  return registered;
}

export function getRegisteredPlayerSkins(): PlayerSkinDefinition[] {
  return Array.from(skinRegistry.values());
}

export function syncCustomSkinStylesheet(skin: PlayerSkinDefinition): void {
  if (typeof document === 'undefined') return;
  const existing = document.head.querySelector(`style[${CUSTOM_SKIN_STYLE_ATTR}="${skin.id}"]`);
  if (!skin.css || !skin.css.trim()) {
    existing?.parentNode?.removeChild(existing);
    return;
  }
  if (existing) {
    existing.textContent = skin.css;
    return;
  }
  const styleEl = document.createElement('style');
  styleEl.setAttribute(CUSTOM_SKIN_STYLE_ATTR, skin.id);
  styleEl.textContent = skin.css;
  document.head.appendChild(styleEl);
}
