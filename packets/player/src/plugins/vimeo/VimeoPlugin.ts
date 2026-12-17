import { MEDIA_PROVIDER_FLAGS, DisabledProviderError } from '../../core/featureFlags';
import { ExtPlayerInstance, ExtPlayerPlugin } from '../../core/types';

declare global {
  interface Window {
    Vimeo?: {
      Player: new (element: HTMLElement | HTMLIFrameElement, options?: any) => any;
    };
    __vimeoApiCallbacks?: Array<() => void>;
    __vimeoApiLoading?: boolean;
  }
}

export class VimeoPlugin implements ExtPlayerPlugin {
  public name = 'ExtPlayerVimeo';
  public version = '1.0.0';

  private player!: ExtPlayerInstance;
  private vimeoPlayer: any = null;
  private vimeoContainer: HTMLElement | null = null;
  private isVimeoActive = false;
  private isVimeoReady = false;
  private pendingKey: string | null = null;

  private cachedPaused = true;
  private cachedMuted = false;
  private cachedVolume = 1;
  private cachedCurrentTime = 0;
  private cachedDuration = 0;

  private original: {
    loadSource: (src: string, options?: any) => void;
    play: () => Promise<void>;
    pause: () => void;
    togglePlay: () => void;
    seek: (t: number) => void;
    setVolume: (v: number) => void;
    setMuted: (m: boolean) => void;
    setPlaybackRate: (r: number) => void;
  } = {} as any;

  public init(player: ExtPlayerInstance): void {
    this.player = player;

    if (!MEDIA_PROVIDER_FLAGS.vimeo) {
      const error = new DisabledProviderError('vimeo');
      player.containerElement.classList.remove('is-buffering');
      player.containerElement.classList.add('is-error');
      player.emit('error', { error });
      throw error;
    }

    this.original = {
      loadSource: player.loadSource.bind(player),
      play: player.play.bind(player),
      pause: player.pause.bind(player),
      togglePlay: player.togglePlay.bind(player),
      seek: player.seek.bind(player),
      setVolume: player.setVolume.bind(player),
      setMuted: player.setMuted.bind(player),
      setPlaybackRate: player.setPlaybackRate.bind(player),
    };

    player.loadSource = (src: string, options?: any) => {
      const parsed = this.extractVimeoInfo(src);
      if (parsed) {
        this.loadVimeoVideo(parsed.id, parsed.hash);
      } else {
        this.cleanupVimeo();
        this.original.loadSource(src, options);
      }
    };

    player.play = () => (this.isVimeoActive ? this.play() : this.original.play());
    player.pause = () => (this.isVimeoActive ? this.pause() : this.original.pause());
    player.togglePlay = () => (this.isVimeoActive ? this.togglePlay() : this.original.togglePlay());
    player.seek = (t: number) => (this.isVimeoActive ? this.seek(t) : this.original.seek(t));
    player.setVolume = (v: number) => (this.isVimeoActive ? this.setVolume(v) : this.original.setVolume(v));
    player.setMuted = (m: boolean) => (this.isVimeoActive ? this.setMuted(m) : this.original.setMuted(m));
    player.setPlaybackRate = (r: number) =>
      this.isVimeoActive ? this.setPlaybackRate(r) : this.original.setPlaybackRate(r);

    if (player.options?.src) {
      const parsed = this.extractVimeoInfo(player.options.src);
      if (parsed) {
        this.loadVimeoVideo(parsed.id, parsed.hash);
      }
    }
  }

  public extractVimeoInfo(url: string): { id: string; hash?: string } | null {
    if (!url) return null;
    const regExp = /(?:vimeo\.com\/(?:channels\/[^\/]+\/|groups\/[^\/]+\/videos\/|album\/\d+\/video\/|video\/)?|player\.vimeo\.com\/video\/)(\d+)(?:\/([a-zA-Z0-9]+))?/;
    const match = url.match(regExp);
    if (match && match[1]) {
      return { id: match[1], hash: match[2] };
    }
    return null;
  }

  private loadVimeoVideo(videoId: string, hash?: string): void {
    if (!MEDIA_PROVIDER_FLAGS.vimeo) {
      const error = new DisabledProviderError('vimeo');
      this.cleanupVimeo();
      this.player.containerElement.classList.remove('is-buffering');
      this.player.containerElement.classList.add('is-error');
      this.player.emit('error', { error });
      throw error;
    }

    this.isVimeoActive = true;
    const key = hash ? `${videoId}:${hash}` : videoId;
    this.pendingKey = key;
    this.cachedPaused = true;
    this.cachedCurrentTime = 0;
    this.cachedDuration = 0;

    this.player.containerElement.classList.remove('is-error', 'is-buffering');

    const v = this.player.videoElement;
    if (v) {
      v.removeAttribute('src');
      v.style.display = 'none';
      try {
        v.pause();
      } catch (_) {}
    }

    if (!this.vimeoContainer) {
      this.vimeoContainer = document.createElement('div');
      this.vimeoContainer.className = 'ext-player-yt-wrapper ext-player-vimeo-wrapper';
      this.player.containerElement.insertBefore(this.vimeoContainer, v);
    } else {
      this.vimeoContainer.style.display = 'block';
    }

    this.ensureVimeoApiLoaded(() => {
      if (!this.isVimeoActive || this.pendingKey !== key) return;
      this.initVimeoPlayer(videoId, hash);
    });
  }

  private ensureVimeoApiLoaded(callback: () => void): void {
    if (window.Vimeo && window.Vimeo.Player) {
      callback();
      return;
    }

    if (!window.__vimeoApiCallbacks) {
      window.__vimeoApiCallbacks = [];
    }
    window.__vimeoApiCallbacks.push(callback);

    if (!window.__vimeoApiLoading) {
      window.__vimeoApiLoading = true;
      const existingScript = document.querySelector('script[src="https://player.vimeo.com/api/player.js"]');
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.src = 'https://player.vimeo.com/api/player.js';
        tag.async = true;
        tag.onload = () => {
          window.__vimeoApiLoading = false;
          const cbs = window.__vimeoApiCallbacks || [];
          window.__vimeoApiCallbacks = [];
          cbs.forEach((cb) => cb());
        };
        document.head.appendChild(tag);
      }
    }
  }

  private initVimeoPlayer(videoId: string, hash?: string): void {
    if (!this.vimeoContainer || !window.Vimeo?.Player) return;

    const isBg = this.player.options.preset === 'background';
    const auto = !!(this.player.options.autoplay || isBg);
    const muted = !!(this.player.options.muted || isBg);
    const loop = !!(this.player.options.loop || isBg);

    if (this.vimeoPlayer && typeof this.vimeoPlayer.destroy === 'function') {
      try {
        this.vimeoPlayer.destroy();
      } catch (_) {}
      this.vimeoPlayer = null;
    }

    this.vimeoContainer.innerHTML = '';
    const iframe = document.createElement('iframe');
    const params = new URLSearchParams({
      controls: '0',
      autoplay: auto ? '1' : '0',
      muted: muted ? '1' : '0',
      loop: loop ? '1' : '0',
      dnt: '1',
      playsinline: '1',
      title: '0',
      byline: '0',
      portrait: '0',
    });
    if (hash) params.set('h', hash);
    iframe.src = `https://player.vimeo.com/video/${videoId}?${params.toString()}`;
    iframe.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    iframe.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none;';
    this.vimeoContainer.appendChild(iframe);

    const vp = new window.Vimeo.Player(iframe);
    this.vimeoPlayer = vp;
    this.isVimeoReady = false;

    vp.ready().then(async () => {
      if (!this.isVimeoActive) return;
      this.isVimeoReady = true;
      try {
        this.cachedDuration = await vp.getDuration();
        this.cachedMuted = await vp.getMuted();
        this.cachedVolume = await vp.getVolume();
      } catch (_) {}
      this.player.emit('ready');
    }).catch(() => {});

    vp.on('play', () => {
      this.cachedPaused = false;
      this.player.containerElement.classList.remove('is-buffering', 'is-error');
      this.player.emit('buffering', { isBuffering: false });
      this.player.emit('play');
    });

    vp.on('pause', () => {
      this.cachedPaused = true;
      this.player.containerElement.classList.remove('is-buffering');
      this.player.emit('buffering', { isBuffering: false });
      this.player.emit('pause');
    });

    vp.on('ended', () => {
      this.cachedPaused = true;
      this.player.containerElement.classList.remove('is-buffering');
      this.player.emit('ended');
    });

    vp.on('bufferstart', () => {
      this.player.containerElement.classList.add('is-buffering');
      this.player.emit('buffering', { isBuffering: true });
      this.player.emit('waiting');
    });

    vp.on('bufferend', () => {
      this.player.containerElement.classList.remove('is-buffering');
      this.player.emit('buffering', { isBuffering: false });
    });

    vp.on('timeupdate', (data: { seconds: number; duration: number; percent: number }) => {
      this.cachedCurrentTime = data.seconds || 0;
      this.cachedDuration = data.duration || this.cachedDuration;
      this.player.emit('timeupdate', {
        currentTime: this.cachedCurrentTime,
        duration: this.cachedDuration,
        progressPercentage: (data.percent || 0) * 100,
      });
    });

    vp.on('volumechange', (data: { volume: number }) => {
      this.cachedVolume = data.volume ?? 1;
      this.cachedMuted = this.cachedVolume === 0;
      this.player.emit('volumechange', { volume: this.cachedVolume, muted: this.cachedMuted });
    });

    vp.on('error', (err: any) => {
      this.player.containerElement.classList.remove('is-buffering');
      this.player.containerElement.classList.add('is-error');
      this.player.emit('error', { error: new Error(err?.message || 'Vimeo playback error') });
    });
  }

  public isVimeo(): boolean {
    return this.isVimeoActive;
  }

  public isPaused(): boolean {
    return this.cachedPaused;
  }

  public isMuted(): boolean {
    return this.cachedMuted;
  }

  public getCurrentTime(): number {
    return this.cachedCurrentTime;
  }

  public getDuration(): number {
    return this.cachedDuration;
  }

  public getVolume(): number {
    return this.cachedVolume;
  }

  public async play(): Promise<void> {
    if (this.isVimeoActive && this.vimeoPlayer) {
      await this.vimeoPlayer.play().catch(() => {});
    }
  }

  public pause(): void {
    if (this.isVimeoActive && this.vimeoPlayer && this.isVimeoReady) {
      this.vimeoPlayer.pause().catch(() => {});
    }
  }

  public togglePlay(): void {
    if (this.cachedPaused) {
      this.play();
    } else {
      this.pause();
    }
  }

  public seek(time: number): void {
    if (this.isVimeoActive && this.vimeoPlayer && this.isVimeoReady) {
      this.cachedCurrentTime = time;
      this.vimeoPlayer.setCurrentTime(time).catch(() => {});
    }
  }

  public setVolume(volume: number): void {
    if (this.isVimeoActive && this.vimeoPlayer && this.isVimeoReady) {
      this.cachedVolume = volume;
      this.cachedMuted = volume === 0;
      this.vimeoPlayer.setVolume(volume).catch(() => {});
      this.player.emit('volumechange', { volume, muted: this.cachedMuted });
    }
  }

  public setMuted(muted: boolean): void {
    if (this.isVimeoActive && this.vimeoPlayer && this.isVimeoReady) {
      this.cachedMuted = muted;
      this.vimeoPlayer.setMuted(muted).catch(() => {});
      this.player.emit('volumechange', { volume: this.cachedVolume, muted });
    }
  }

  public setPlaybackRate(rate: number): void {
    if (this.isVimeoActive && this.vimeoPlayer && this.isVimeoReady) {
      this.vimeoPlayer.setPlaybackRate(rate).catch(() => {});
      this.player.emit('ratechange', { rate });
    }
  }

  private cleanupVimeo(): void {
    this.isVimeoActive = false;
    this.isVimeoReady = false;
    this.pendingKey = null;

    if (this.vimeoPlayer && typeof this.vimeoPlayer.destroy === 'function') {
      try {
        this.vimeoPlayer.destroy();
      } catch (_) {}
      this.vimeoPlayer = null;
    }

    if (this.vimeoContainer) {
      this.vimeoContainer.style.display = 'none';
      this.vimeoContainer.innerHTML = '';
    }

    if (this.player.videoElement && this.player.options.preset !== 'audio') {
      this.player.videoElement.style.display = 'block';
    }
  }

  public destroy(): void {
    this.cleanupVimeo();
    if (this.vimeoContainer && this.vimeoContainer.parentNode) {
      this.vimeoContainer.parentNode.removeChild(this.vimeoContainer);
      this.vimeoContainer = null;
    }
  }
}
