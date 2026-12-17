import { MEDIA_PROVIDER_FLAGS, DisabledProviderError } from '../../core/featureFlags';
import { ExtPlayerInstance, ExtPlayerPlugin } from '../../core/types';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
    __ytIframeApiCallbacks?: Array<() => void>;
  }
}

export class YouTubePlugin implements ExtPlayerPlugin {
  public name = 'ExtPlayerYouTube';
  public version = '1.1.1';

  private player!: ExtPlayerInstance;
  private ytPlayer: any = null;
  private ytContainer: HTMLElement | null = null;
  private pollTimer: any = null;
  private isYouTubeActive = false;
  private isYTReady = false;
  private pendingVideoId: string | null = null;

  // Track original player methods so we can delegate to them
  // whenever the active source is NOT a YouTube video.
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

    if (!MEDIA_PROVIDER_FLAGS.youtube) {
      const error = new DisabledProviderError('youtube');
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
      const videoId = this.extractYouTubeId(src);
      if (videoId) {
        this.loadYouTubeVideo(videoId);
      } else {
        this.cleanupYouTube();
        this.original.loadSource(src, options);
      }
    };

    // IMPORTANT: these overrides are what make play/pause/seek/volume
    // actually reach the YouTube iframe instead of the (hidden) native
    // <video> element. Without them the controls call the original
    // methods, which act on an element that is display:none and has
    // no src -> UI/state gets out of sync with what's on screen.
    player.play = () => (this.isYouTubeActive ? this.play() : this.original.play());
    player.pause = () => (this.isYouTubeActive ? this.pause() : this.original.pause());
    player.togglePlay = () => (this.isYouTubeActive ? this.togglePlay() : this.original.togglePlay());
    player.seek = (t: number) => (this.isYouTubeActive ? this.seek(t) : this.original.seek(t));
    player.setVolume = (v: number) => (this.isYouTubeActive ? this.setVolume(v) : this.original.setVolume(v));
    player.setMuted = (m: boolean) => (this.isYouTubeActive ? this.setMuted(m) : this.original.setMuted(m));
    player.setPlaybackRate = (r: number) =>
      this.isYouTubeActive ? this.setPlaybackRate(r) : this.original.setPlaybackRate(r);

    // Check initial src on initialization
    if (player.options?.src) {
      const initialId = this.extractYouTubeId(player.options.src);
      if (initialId) {
        this.loadYouTubeVideo(initialId);
      }
    }
  }

  public extractYouTubeId(url: string): string | null {
    if (!url) return null;
    // Handles watch?v=, embed/, v/, shorts/, live/, music.youtube.com, and youtu.be/
    const regExp = /(?:(?:music\.)?youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regExp);
    if (match && match[1]) {
      return match[1];
    }
    if (url.length === 11 && !url.includes('.') && !url.includes('/')) {
      return url;
    }
    return null;
  }

  private loadYouTubeVideo(videoId: string): void {
    if (!MEDIA_PROVIDER_FLAGS.youtube) {
      const error = new DisabledProviderError('youtube');
      this.cleanupYouTube();
      this.player.containerElement.classList.remove('is-buffering');
      this.player.containerElement.classList.add('is-error');
      this.player.emit('error', { error });
      throw error;
    }

    this.isYouTubeActive = true;
    this.pendingVideoId = videoId;

    // 1. Clear previous error/buffering states & set fallback YouTube poster
    this.player.containerElement.classList.remove('is-error', 'is-buffering');
    if (!this.player.options.poster) {
      const ytPoster = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
      this.player.options.poster = ytPoster;
      if (this.player.videoElement) {
        this.player.videoElement.poster = ytPoster;
      }
      this.player.emit('postergenerated', { posterUrl: ytPoster });
    }

    // 2. Hide native video element & stop playback
    const v = this.player.videoElement;
    if (v) {
      v.removeAttribute('src');
      v.style.display = 'none';
      try {
        v.pause();
      } catch (e) { }
    }

    // 3. Create / show container wrapper (keep pointer-events: none so UIPlugin receives clicks)
    if (!this.ytContainer) {
      this.ytContainer = document.createElement('div');
      this.ytContainer.className = 'ext-player-yt-wrapper';

      const innerTarget = document.createElement('div');
      innerTarget.id = `ext-player-yt-${Math.random().toString(36).substring(2, 9)}`;
      innerTarget.style.cssText = 'width: 100%; height: 100%;';
      this.ytContainer.appendChild(innerTarget);

      this.player.containerElement.insertBefore(this.ytContainer, v);
    } else {
      this.ytContainer.style.display = 'block';
    }

    // 4. Ensure API script is loaded and initialize player
    this.ensureYouTubeApiLoaded(() => {
      // Guard against a race: the API script may finish loading after
      // the user has already switched to a different (or non-YouTube)
      // source. In that case this callback must be a no-op.
      if (!this.isYouTubeActive || this.pendingVideoId !== videoId) {
        return;
      }
      this.initYTPlayer(videoId);
    });
  }

  private ensureYouTubeApiLoaded(callback: () => void): void {
    if (window.YT && window.YT.Player) {
      callback();
      return;
    }

    if (!window.__ytIframeApiCallbacks) {
      window.__ytIframeApiCallbacks = [];
      const prevOnReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevOnReady) prevOnReady();
        window.__ytIframeApiCallbacks?.forEach((cb) => cb());
        window.__ytIframeApiCallbacks = [];
      };
    }

    window.__ytIframeApiCallbacks.push(callback);

    const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  }

  private initYTPlayer(videoId: string): void {
    const targetElement = this.ytContainer?.firstElementChild as HTMLElement;
    if (!targetElement) return;

    if (this.ytPlayer) {
      const isBg = this.player.options.preset === 'background';
      const auto = !!(this.player.options.autoplay || isBg);
      if (auto && typeof this.ytPlayer.loadVideoById === 'function') {
        this.ytPlayer.loadVideoById(videoId);
        return;
      }
      if (!auto && typeof this.ytPlayer.cueVideoById === 'function') {
        this.ytPlayer.cueVideoById(videoId);
        this.player.emit('pause');
        return;
      }
    }

    const isBg = this.player.options.preset === 'background';
    const auto = !!(this.player.options.autoplay || isBg);
    const muted = !!(this.player.options.muted || isBg);

    this.ytPlayer = new window.YT.Player(targetElement.id, {
      videoId: videoId,
      playerVars: {
        autoplay: auto ? 1 : 0,
        controls: 0,
        disablekb: 1,
        enablejsapi: 1,
        fs: 0,
        iv_load_policy: 3,
        modestbranding: 1,
        rel: 0,
        showinfo: 0,
        playsinline: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: (event: any) => {
          // Another guard: if the user switched away before onReady
          // fired, don't resurrect playback on a stale container.
          if (!this.isYouTubeActive || this.pendingVideoId !== videoId) {
            return;
          }

          this.isYTReady = true;
          this.ytPlayer = event.target;
          this.player.containerElement.classList.remove('is-error', 'is-buffering');

          if (muted && typeof this.ytPlayer.mute === 'function') this.ytPlayer.mute();
          if ((auto || this.autoPlayOnReady) && typeof this.ytPlayer.playVideo === 'function') {
            this.ytPlayer.playVideo();
            this.autoPlayOnReady = false;
          }

          this.syncYTQualities();
          this.player.emit('ready');
          this.startPolling();
        },
        onStateChange: (event: any) => {
          this.handleStateChange(event.data);
        },
        onError: (event: any) => {
          this.player.containerElement.classList.remove('is-buffering');
          this.player.containerElement.classList.add('is-error');
          this.player.emit('error', { error: new Error(`YouTube Player Error Code: ${event.data}`) });
        },
      },
    });
  }

  private autoPlayOnReady = false;

  public isYouTube(): boolean {
    return this.isYouTubeActive;
  }

  public isPaused(): boolean {
    if (!this.ytPlayer || typeof this.ytPlayer.getPlayerState !== 'function') return true;
    const state = this.ytPlayer.getPlayerState();
    return state !== window.YT?.PlayerState?.PLAYING && state !== window.YT?.PlayerState?.BUFFERING;
  }

  public isMuted(): boolean {
    if (this.isYouTubeActive && this.ytPlayer && typeof this.ytPlayer.isMuted === 'function') {
      return this.ytPlayer.isMuted();
    }
    return false;
  }

  public getCurrentTime(): number {
    if (this.isYouTubeActive && this.ytPlayer && typeof this.ytPlayer.getCurrentTime === 'function') {
      return this.ytPlayer.getCurrentTime() || 0;
    }
    return 0;
  }

  public getDuration(): number {
    if (this.isYouTubeActive && this.ytPlayer && typeof this.ytPlayer.getDuration === 'function') {
      return this.ytPlayer.getDuration() || 0;
    }
    return 0;
  }

  public getVolume(): number {
    if (this.isYouTubeActive && this.ytPlayer && typeof this.ytPlayer.getVolume === 'function') {
      return (this.ytPlayer.getVolume() || 0) / 100;
    }
    return 1;
  }

  public play(): Promise<void> {
    if (!this.isYouTubeActive) return Promise.resolve();
    if (this.isYTReady && this.ytPlayer && typeof this.ytPlayer.playVideo === 'function') {
      this.ytPlayer.playVideo();
    } else {
      this.autoPlayOnReady = true;
    }
    return Promise.resolve();
  }

  public pause(): void {
    if (this.isYouTubeActive && this.isYTReady && this.ytPlayer && typeof this.ytPlayer.pauseVideo === 'function') {
      this.ytPlayer.pauseVideo();
    }
  }

  public togglePlay(): void {
    if (this.isPaused()) {
      this.play();
    } else {
      this.pause();
    }
  }

  public seek(time: number): void {
    if (this.isYouTubeActive && this.ytPlayer && typeof this.ytPlayer.seekTo === 'function') {
      this.ytPlayer.seekTo(time, true);
      const duration = typeof this.ytPlayer.getDuration === 'function' ? this.ytPlayer.getDuration() : 0;
      this.player.emit('timeupdate', {
        currentTime: time,
        duration: duration,
        progressPercentage: duration > 0 ? (time / duration) * 100 : 0,
      });
    }
  }

  public setVolume(volume: number): void {
    if (this.isYouTubeActive && this.ytPlayer && typeof this.ytPlayer.setVolume === 'function') {
      this.ytPlayer.setVolume(Math.round(volume * 100));
      if (volume > 0 && typeof this.ytPlayer.unmute === 'function') {
        this.ytPlayer.unmute();
      }
      this.player.emit('volumechange', { volume, muted: volume === 0 });
    }
  }

  public setMuted(muted: boolean): void {
    if (this.isYouTubeActive && this.ytPlayer) {
      if (muted && typeof this.ytPlayer.mute === 'function') {
        this.ytPlayer.mute();
      } else if (!muted && typeof this.ytPlayer.unmute === 'function') {
        this.ytPlayer.unmute();
      }
      const currentVol = typeof this.ytPlayer.getVolume === 'function' ? this.ytPlayer.getVolume() / 100 : 1;
      this.player.emit('volumechange', { volume: currentVol, muted });
    }
  }

  public setPlaybackRate(rate: number): void {
    if (this.isYouTubeActive && this.ytPlayer && typeof this.ytPlayer.setPlaybackRate === 'function') {
      this.ytPlayer.setPlaybackRate(rate);
    }
  }

  private handleStateChange(state: number): void {
    const p = this.player;
    if (!window.YT) return;

    switch (state) {
      case window.YT.PlayerState.PLAYING:
        p.containerElement.classList.remove('is-buffering', 'is-error');
        p.emit('buffering', { isBuffering: false });
        this.syncYTQualities();
        p.emit('play');
        this.startPolling();
        break;
      case window.YT.PlayerState.PAUSED:
        p.containerElement.classList.remove('is-buffering');
        p.emit('buffering', { isBuffering: false });
        p.emit('pause');
        this.stopPolling();
        break;
      case window.YT.PlayerState.BUFFERING:
        p.containerElement.classList.add('is-buffering');
        p.emit('buffering', { isBuffering: true });
        p.emit('waiting');
        break;
      case window.YT.PlayerState.ENDED:
        p.containerElement.classList.remove('is-buffering');
        p.emit('buffering', { isBuffering: false });
        p.emit('ended');
        this.stopPolling();
        if (p.options?.loop) {
          this.ytPlayer.seekTo(0, true);
          this.ytPlayer.playVideo();
        }
        break;
      case window.YT.PlayerState.CUED:
        p.containerElement.classList.remove('is-buffering');
        this.syncYTQualities();
        break;
    }
  }

  private syncYTQualities(): void {
    if (!this.ytPlayer || typeof this.ytPlayer.getAvailableQualityLevels !== 'function') return;
    const levels: string[] = this.ytPlayer.getAvailableQualityLevels() || [];
    if (!levels.length) return;
    const labelMap: Record<string, string> = {
      highres: '4K+',
      hd2160: '2160p',
      hd1440: '1440p',
      hd1080: '1080p',
      hd720: '720p',
      large: '480p',
      medium: '360p',
      small: '240p',
      tiny: '144p',
      auto: 'Auto',
    };
    const mapped = levels
      .filter((l) => l !== 'auto')
      .map((l) => ({ id: l, label: labelMap[l] || l }));
    if (mapped.length > 0) {
      this.player.setQualities(mapped);
    }
  }

  private startPolling(): void {
    this.stopPolling();
    this.pollTimer = setInterval(() => {
      if (!this.ytPlayer || typeof this.ytPlayer.getCurrentTime !== 'function') return;
      const currentTime = this.ytPlayer.getCurrentTime() || 0;
      const duration = this.ytPlayer.getDuration() || 0;
      const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

      this.player.emit('timeupdate', { currentTime, duration, progressPercentage });
    }, 250);
  }

  private stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private cleanupYouTube(): void {
    this.isYouTubeActive = false;
    this.isYTReady = false;
    this.pendingVideoId = null;
    this.stopPolling();

    if (this.ytContainer) {
      this.ytContainer.style.display = 'none';
    }
    if (this.player.videoElement && this.player.options.preset !== 'audio') {
      this.player.videoElement.style.display = 'block';
    }
  }

  public destroy(): void {
    this.cleanupYouTube();
    if (this.ytPlayer && typeof this.ytPlayer.destroy === 'function') {
      this.ytPlayer.destroy();
      this.ytPlayer = null;
    }
    if (this.ytContainer && this.ytContainer.parentNode) {
      this.ytContainer.parentNode.removeChild(this.ytContainer);
      this.ytContainer = null;
    }
  }
}