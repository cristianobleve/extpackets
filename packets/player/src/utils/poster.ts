/**
 * Auto Poster Frame Extractor & Provider Thumbnail Utility
 * Extracts a snapshot frame from HTMLVideoElement (seeking safely via an offscreen CORS probe
 * when posterTime > 0) or resolves official thumbnails for supported providers like YouTube.
 */

import { MEDIA_PROVIDER_FLAGS } from '../core/featureFlags';

export function getProviderAutoPoster(url: string): string | null {
  if (!url || !MEDIA_PROVIDER_FLAGS.youtube) return null;
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    return `https://i.ytimg.com/vi/${ytMatch[1]}/hqdefault.jpg`;
  }
  return null;
}

function captureVideoFrame(video: HTMLVideoElement, quality: number): string | null {
  try {
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    if (width <= 0 || height <= 0) return null;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(video, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', quality);
  } catch {
    return null;
  }
}

async function captureOffscreenFrame(
  src: string,
  posterTime: number,
  quality: number
): Promise<string | null> {
  if (!src || src.startsWith('blob:')) return null;
  return new Promise((resolve) => {
    const probe = document.createElement('video');
    probe.crossOrigin = 'anonymous';
    probe.muted = true;
    probe.playsInline = true;
    probe.preload = 'metadata';

    let settled = false;
    const finish = (result: string | null) => {
      if (settled) return;
      settled = true;
      probe.removeAttribute('src');
      probe.load();
      resolve(result);
    };

    const timer = window.setTimeout(() => finish(null), 3500);

    probe.addEventListener('error', () => {
      window.clearTimeout(timer);
      finish(null);
    }, { once: true });

    probe.addEventListener('loadedmetadata', () => {
      const duration = Number.isFinite(probe.duration) ? probe.duration : 0;
      const targetTime = duration > 0
        ? Math.min(posterTime, Math.max(0.1, duration * 0.25))
        : 0;
      if (targetTime > 0 && duration > 0) {
        probe.currentTime = targetTime;
      } else {
        probe.addEventListener('loadeddata', () => {
          window.clearTimeout(timer);
          finish(captureVideoFrame(probe, quality));
        }, { once: true });
      }
    }, { once: true });

    probe.addEventListener('seeked', () => {
      window.clearTimeout(timer);
      finish(captureVideoFrame(probe, quality));
    }, { once: true });

    probe.src = src;
  });
}

export async function generateAutoPoster(
  video: HTMLVideoElement,
  quality = 0.85,
  posterTime = 1.5
): Promise<string | null> {
  const src = video.currentSrc || video.src;
  if (posterTime > 0 && src && !src.startsWith('blob:')) {
    const offscreen = await captureOffscreenFrame(src, posterTime, quality);
    if (offscreen) return offscreen;
  }

  if (video.readyState >= 2 && video.videoWidth > 0) {
    return captureVideoFrame(video, quality);
  }

  return new Promise((resolve) => {
    const onData = () => {
      video.removeEventListener('loadeddata', onData);
      resolve(captureVideoFrame(video, quality));
    };
    video.addEventListener('loadeddata', onData);
    window.setTimeout(() => {
      video.removeEventListener('loadeddata', onData);
      resolve(video.videoWidth > 0 ? captureVideoFrame(video, quality) : null);
    }, 3000);
  });
}
