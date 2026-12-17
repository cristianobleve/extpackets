export const MEDIA_PROVIDER_FLAGS = {
  youtube: false,
  vimeo: false,
} as const;

export type DisabledProviderName = 'youtube' | 'vimeo';

export class DisabledProviderError extends Error {
  public readonly provider: DisabledProviderName;
  public readonly code = 'PROVIDER_TEMPORARILY_DISABLED';

  constructor(provider: DisabledProviderName) {
    const label = provider === 'youtube' ? 'YouTube' : 'Vimeo';
    super(`${label} integration is temporarily disabled pending revision.`);
    this.name = 'DisabledProviderError';
    this.provider = provider;
  }
}

export function detectDisabledProvider(url: string): DisabledProviderName | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!MEDIA_PROVIDER_FLAGS.youtube) {
    const ytRegex =
      /(?:(?:music\.)?youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/;
    const isBareId = trimmed.length === 11 && !trimmed.includes('.') && !trimmed.includes('/');
    if (ytRegex.test(trimmed) || isBareId) {
      return 'youtube';
    }
  }
  if (!MEDIA_PROVIDER_FLAGS.vimeo) {
    const vimeoRegex =
      /(?:vimeo\.com\/(?:channels\/[^/]+\/|groups\/[^/]+\/videos\/|album\/\d+\/video\/|video\/)?|player\.vimeo\.com\/video\/)(\d+)(?:\/([a-zA-Z0-9]+))?/;
    if (vimeoRegex.test(trimmed)) {
      return 'vimeo';
    }
  }
  return null;
}
