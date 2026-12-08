/**
 * Video.js v10 i18n Registry & Translation Helper
 * Supports BCP 47 locale tags (e.g. en-US, it-IT) and phrase lookup.
 */

export type TranslationMap = Record<string, string>;

const registry: Record<string, TranslationMap> = {
  'en': {
    'Play': 'Play',
    'Pause': 'Pause',
    'Mute': 'Mute',
    'Unmute': 'Unmute',
    'Fullscreen': 'Fullscreen',
    'Exit Fullscreen': 'Exit Fullscreen',
    'Picture-in-Picture': 'Picture-in-Picture',
    'Quality': 'Quality',
    'Captions': 'Captions',
  },
  'it': {
    'Play': 'Riproduci',
    'Pause': 'Pausa',
    'Mute': 'Disattiva audio',
    'Unmute': 'Attiva audio',
    'Fullscreen': 'Schermo intero',
    'Exit Fullscreen': 'Esci da schermo intero',
    'Picture-in-Picture': 'Picture-in-Picture',
    'Quality': 'Qualità',
    'Captions': 'Sottotitoli',
  },
};

export function registerI18n(locale: string, translations: TranslationMap): void {
  const code = locale.toLowerCase().split('-')[0];
  registry[code] = { ...(registry[code] || {}), ...translations };
}

export function getI18nTranslations(locale: string): TranslationMap {
  const code = locale.toLowerCase().split('-')[0];
  return registry[code] || registry['en'] || {};
}

export function translate(key: string, locale = 'en'): string {
  const map = getI18nTranslations(locale);
  return map[key] || key;
}
