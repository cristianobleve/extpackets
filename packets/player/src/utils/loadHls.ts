import type HlsType from 'hls.js';
import type { ErrorData, HlsConfig, Level } from 'hls.js';
import type { QualityLevel } from '../core/types';

export type HlsConstructor = typeof HlsType;
export type HlsProfile = 'vod' | 'live' | 'background' | 'thumbnail';

let hlsPromise: Promise<HlsConstructor | null> | null = null;

export function loadHls(): Promise<HlsConstructor | null> {
  if (!hlsPromise) {
    hlsPromise = import('hls.js')
      .then((mod) => mod.default)
      .catch((err) => {
        hlsPromise = null;
        console.warn('[ExtPlayer] Failed to load hls.js chunk:', err);
        return null;
      });
  }
  return hlsPromise;
}

export function preloadHls(): void {
  if (typeof window === 'undefined') return;
  void loadHls();
}

export function resolveHlsProfile(preset?: string): HlsProfile {
  if (preset === 'live-video' || preset === 'live-audio') return 'live';
  if (preset === 'background') return 'background';
  return 'vod';
}

export function computeRetryBackoffMs(attempt: number, baseMs = 600, maxMs = 10000): number {
  const exp = Math.min(maxMs, baseMs * Math.pow(2, Math.max(0, attempt - 1)));
  const jitter = Math.round(exp * 0.2 * Math.random());
  return Math.min(maxMs, exp + jitter);
}

export function createHlsConfig(profile: HlsProfile, startLevel?: number): Partial<HlsConfig> {
  const isLive = profile === 'live';
  const isBackground = profile === 'background';
  const isThumbnail = profile === 'thumbnail';

  return {
    enableWorker: true,
    lowLatencyMode: isLive,
    autoStartLoad: true,
    startFragPrefetch: !isThumbnail,
    testBandwidth: false,
    startLevel: startLevel !== undefined ? startLevel : isBackground || isThumbnail ? 0 : -1,
    abrEwmaDefaultEstimate: 2_000_000,
    abrEwmaDefaultEstimateMax: 10_000_000,
    abrBandWidthFactor: 0.9,
    abrBandWidthUpFactor: 0.7,
    abrMaxWithRealBitrate: true,
    maxBufferLength: isThumbnail ? 6 : isLive || isBackground ? 15 : 30,
    maxMaxBufferLength: isThumbnail ? 10 : isLive || isBackground ? 30 : 90,
    backBufferLength: isThumbnail ? 4 : isBackground ? 10 : isLive ? 15 : 30,
    frontBufferFlushThreshold: isThumbnail ? 12 : isLive || isBackground ? 30 : 90,
    maxBufferSize: isThumbnail ? 15 * 1000 * 1000 : 60 * 1000 * 1000,
    maxBufferHole: 0.5,
    nudgeOffset: 0.15,
    nudgeMaxRetry: 5,
    highBufferWatchdogPeriod: 2,
    appendErrorMaxRetry: 4,
    ...(isLive
      ? {
          liveSyncDurationCount: 3,
          liveMaxLatencyDurationCount: 8,
        }
      : {}),
    fragLoadPolicy: {
      default: {
        maxTimeToFirstByteMs: 10000,
        maxLoadTimeMs: 45000,
        timeoutRetry: {
          maxNumRetry: 4,
          retryDelayMs: 600,
          maxRetryDelayMs: 8000,
          backoff: 'exponential',
        },
        errorRetry: {
          maxNumRetry: 5,
          retryDelayMs: 600,
          maxRetryDelayMs: 8000,
          backoff: 'exponential',
        },
      },
    },
    playlistLoadPolicy: {
      default: {
        maxTimeToFirstByteMs: 10000,
        maxLoadTimeMs: 20000,
        timeoutRetry: {
          maxNumRetry: 3,
          retryDelayMs: 500,
          maxRetryDelayMs: 6000,
          backoff: 'exponential',
        },
        errorRetry: {
          maxNumRetry: 4,
          retryDelayMs: 500,
          maxRetryDelayMs: 6000,
          backoff: 'exponential',
        },
      },
    },
    manifestLoadPolicy: {
      default: {
        maxTimeToFirstByteMs: 12000,
        maxLoadTimeMs: 20000,
        timeoutRetry: {
          maxNumRetry: 2,
          retryDelayMs: 500,
          maxRetryDelayMs: 4000,
          backoff: 'exponential',
        },
        errorRetry: {
          maxNumRetry: 3,
          retryDelayMs: 600,
          maxRetryDelayMs: 6000,
          backoff: 'exponential',
        },
      },
    },
    keyLoadPolicy: {
      default: {
        maxTimeToFirstByteMs: 8000,
        maxLoadTimeMs: 20000,
        timeoutRetry: {
          maxNumRetry: 2,
          retryDelayMs: 600,
          maxRetryDelayMs: 6000,
          backoff: 'exponential',
        },
        errorRetry: {
          maxNumRetry: 5,
          retryDelayMs: 600,
          maxRetryDelayMs: 8000,
          backoff: 'exponential',
        },
      },
    },
  };
}

export function mapHlsLevelsToQualityLevels(levels: Level[], includeAuto = true): QualityLevel[] {
  const qualities: QualityLevel[] = includeAuto ? [{ id: 'auto', label: 'Auto (ABR)', bitrate: 0 }] : [];

  const videoLevels = levels
    .map((level, index) => ({ level, index }))
    .filter(({ level }) => Boolean(level.height && level.height > 0));

  if (videoLevels.length > 0) {
    const bestByHeight = new Map<number, { level: Level; index: number }>();
    for (const entry of videoLevels) {
      const h = entry.level.height;
      const prev = bestByHeight.get(h);
      if (!prev || (entry.level.bitrate || 0) > (prev.level.bitrate || 0)) {
        bestByHeight.set(h, entry);
      }
    }

    const sorted = Array.from(bestByHeight.values()).sort(
      (a, b) => (b.level.height || 0) - (a.level.height || 0)
    );

    for (const { level, index } of sorted) {
      const h = level.height;
      const label = h >= 2160 ? `${h}p (4K)` : `${h}p`;
      qualities.push({
        id: index,
        label,
        height: h,
        bitrate: level.bitrate,
      });
    }
  } else {
    levels.forEach((level, index) => {
      const label = level.bitrate
        ? `${Math.round(level.bitrate / 1000)} kbps`
        : `Level ${index + 1}`;
      qualities.push({
        id: index,
        label,
        height: level.height,
        bitrate: level.bitrate,
      });
    });
  }

  return qualities;
}

export function computeMaxAutoLevelForBox(
  levels: Level[],
  width: number,
  height: number,
  dpr = 1,
  minFloorHeight = 720
): number {
  if (!levels || levels.length === 0 || width <= 0 || height <= 0) {
    return -1;
  }

  const effectiveDpr = Math.max(1, Math.min(2, dpr || 1));
  const pixelArea = width * effectiveDpr * (height * effectiveDpr);
  const floorArea = Math.ceil((minFloorHeight * 16) / 9) * minFloorHeight;
  const maxArea = Math.max(pixelArea, floorArea);

  let bestIndex = -1;
  let bestArea = -1;
  for (let i = 0; i < levels.length; i++) {
    const lvl = levels[i];
    const h = lvl.height || 0;
    const w = lvl.width || (h > 0 ? Math.ceil((h * 16) / 9) : 0);
    if (w <= 0 || h <= 0) continue;
    const area = w * h;
    if (area <= maxArea && area >= bestArea) {
      bestArea = area;
      bestIndex = i;
    }
  }

  return bestIndex;
}

export interface HlsRecoveryCallbacks {
  onFatalError: (error: Error) => void;
  maxNetworkRetries?: number;
  maxMediaRetries?: number;
}

export function attachHlsErrorRecovery(
  HlsLib: HlsConstructor,
  hls: HlsType,
  callbacks: HlsRecoveryCallbacks
): () => void {
  const maxNetworkRetries = callbacks.maxNetworkRetries ?? 4;
  const maxMediaRetries = callbacks.maxMediaRetries ?? 3;
  let networkRetries = 0;
  let mediaRetries = 0;
  let retryTimer: number | undefined;
  let disposed = false;

  const clearTimer = () => {
    if (retryTimer !== undefined) {
      window.clearTimeout(retryTimer);
      retryTimer = undefined;
    }
  };

  const resetCounters = () => {
    networkRetries = 0;
    mediaRetries = 0;
  };

  const onError = (_: string, data: ErrorData) => {
    if (disposed || !data.fatal) return;

    if (data.type === HlsLib.ErrorTypes.NETWORK_ERROR) {
      if (networkRetries < maxNetworkRetries) {
        networkRetries += 1;
        clearTimer();
        const delayMs = computeRetryBackoffMs(networkRetries, 600, 8000);
        retryTimer = window.setTimeout(() => {
          retryTimer = undefined;
          if (!disposed) {
            hls.startLoad();
          }
        }, delayMs);
        return;
      }
      clearTimer();
      callbacks.onFatalError(new Error(`HLS network error: ${data.details}`));
      return;
    }

    if (data.type === HlsLib.ErrorTypes.MEDIA_ERROR) {
      if (mediaRetries < maxMediaRetries) {
        mediaRetries += 1;
        clearTimer();
        const attempt = mediaRetries;
        const delayMs = attempt === 1 ? 0 : computeRetryBackoffMs(attempt - 1, 500, 4000);
        retryTimer = window.setTimeout(() => {
          retryTimer = undefined;
          if (disposed) return;
          if (attempt === 2) {
            hls.swapAudioCodec();
          }
          hls.recoverMediaError();
        }, delayMs);
        return;
      }
      clearTimer();
      callbacks.onFatalError(new Error(`HLS media error: ${data.details}`));
      return;
    }

    clearTimer();
    callbacks.onFatalError(new Error(`HLS fatal error: ${data.details}`));
  };

  hls.on(HlsLib.Events.MANIFEST_PARSED, resetCounters);
  hls.on(HlsLib.Events.FRAG_BUFFERED, resetCounters);
  hls.on(HlsLib.Events.ERROR, onError);

  return () => {
    disposed = true;
    clearTimer();
    hls.off(HlsLib.Events.MANIFEST_PARSED, resetCounters);
    hls.off(HlsLib.Events.FRAG_BUFFERED, resetCounters);
    hls.off(HlsLib.Events.ERROR, onError);
  };
}
