import { resolveCloudMediaUrl } from '../utils/cloud';

export type SupportedMediaType =
  | 'hls'
  | 'dash'
  | 'mp4'
  | 'webm'
  | 'ogg'
  | 'mov'
  | 'mkv'
  | 'audio'
  | 'blob'
  | 'unknown';

export interface ResolvedMediaSource {
  originalUrl: string;
  resolvedUrl: string;
  mediaType: SupportedMediaType;
  mimeType: string;
  isHLS: boolean;
  isAudio: boolean;
  canPlayNatively: boolean;
}

const MIME_BY_EXT: Record<string, { type: SupportedMediaType; mime: string; isAudio?: boolean }> = {
  '.m3u8': { type: 'hls', mime: 'application/vnd.apple.mpegurl' },
  '.mpd': { type: 'dash', mime: 'application/dash+xml' },
  '.mp4': { type: 'mp4', mime: 'video/mp4' },
  '.m4v': { type: 'mp4', mime: 'video/mp4' },
  '.3gp': { type: 'mp4', mime: 'video/3gpp' },
  '.webm': { type: 'webm', mime: 'video/webm' },
  '.ogv': { type: 'ogg', mime: 'video/ogg' },
  '.mov': { type: 'mov', mime: 'video/quicktime' },
  '.mkv': { type: 'mkv', mime: 'video/x-matroska' },
  '.avi': { type: 'unknown', mime: 'video/x-msvideo' },
  '.flv': { type: 'unknown', mime: 'video/x-flv' },
  '.ts': { type: 'unknown', mime: 'video/mp2t' },
  '.mp3': { type: 'audio', mime: 'audio/mpeg', isAudio: true },
  '.wav': { type: 'audio', mime: 'audio/wav', isAudio: true },
  '.ogg': { type: 'audio', mime: 'audio/ogg', isAudio: true },
  '.oga': { type: 'audio', mime: 'audio/ogg', isAudio: true },
  '.aac': { type: 'audio', mime: 'audio/aac', isAudio: true },
  '.flac': { type: 'audio', mime: 'audio/flac', isAudio: true },
  '.m4a': { type: 'audio', mime: 'audio/mp4', isAudio: true },
  '.opus': { type: 'audio', mime: 'audio/opus', isAudio: true },
};

export class SmartMediaEngine {
  /**
   * Inspects, normalizes and classifies any media URL
   * (.mp4, .webm, .ogv, .mov, .mkv, .m4v, .m3u8, .mp3, .wav, .ogg, .flac, cloud links, blob/data URIs).
   */
  public static analyzeSourceSync(url: string): ResolvedMediaSource {
    const cloudResolved = resolveCloudMediaUrl(url);
    const trimmed = cloudResolved.trim();
    const lower = trimmed.toLowerCase();

    if (lower.startsWith('blob:') || lower.startsWith('data:')) {
      const isAudioData = lower.startsWith('data:audio/');
      return {
        originalUrl: url,
        resolvedUrl: trimmed,
        mediaType: isAudioData ? 'audio' : 'blob',
        mimeType: isAudioData ? 'audio/*' : 'video/*',
        isHLS: false,
        isAudio: isAudioData,
        canPlayNatively: true,
      };
    }

    const pathOnly = lower.split('?')[0].split('#')[0];

    if (pathOnly.endsWith('.m3u8') || lower.includes('.m3u8')) {
      return {
        originalUrl: url,
        resolvedUrl: trimmed,
        mediaType: 'hls',
        mimeType: 'application/vnd.apple.mpegurl',
        isHLS: true,
        isAudio: false,
        canPlayNatively: this.checkCanPlay('application/vnd.apple.mpegurl'),
      };
    }

    for (const [ext, info] of Object.entries(MIME_BY_EXT)) {
      if (pathOnly.endsWith(ext)) {
        return {
          originalUrl: url,
          resolvedUrl: trimmed,
          mediaType: info.type,
          mimeType: info.mime,
          isHLS: info.type === 'hls',
          isAudio: Boolean(info.isAudio),
          canPlayNatively: this.checkCanPlay(info.mime),
        };
      }
    }

    return {
      originalUrl: url,
      resolvedUrl: trimmed,
      mediaType: 'mp4',
      mimeType: 'video/mp4',
      isHLS: false,
      isAudio: false,
      canPlayNatively: true,
    };
  }

  public static async analyzeSource(url: string): Promise<ResolvedMediaSource> {
    return this.analyzeSourceSync(url);
  }

  private static checkCanPlay(mime: string): boolean {
    if (typeof document === 'undefined') return true;
    const video = document.createElement('video');
    return video.canPlayType(mime) !== '';
  }
}
