import { generateAutoPoster, getProviderAutoPoster } from '../utils/poster';
import { EventEmitter } from './EventEmitter';
import { PluginManager } from './PluginManager';
import { ExtPlayerInstance, ExtPlayerOptions, ExtPlayerPlugin, FullscreenMode, PlaybackEngineHandler, PlaybackEngineKind, PlayerEventMap, QualityLevel } from './types';
import { getElement } from '../utils/dom';
import { UIPlugin } from '../plugins/ui/UIPlugin';
import { HLSPlugin } from '../plugins/hls/HLSPlugin';
import { ShakaPlugin } from '../plugins/shaka/ShakaPlugin';
import { DRMPlugin } from '../plugins/drm/DRMPlugin';
import { YouTubePlugin } from '../plugins/youtube/YouTubePlugin';
import { VimeoPlugin } from '../plugins/vimeo/VimeoPlugin';
import { VideoProviderPlugin } from '../plugins/provider/VideoProviderPlugin';
import { ShortcutsPlugin } from '../plugins/shortcuts/ShortcutsPlugin';
import { ThumbnailsPlugin } from '../plugins/thumbnails/ThumbnailsPlugin';
import { SmartMediaEngine } from './SmartMediaEngine';

export class PlayerCore implements ExtPlayerInstance {
  public readonly videoElement: HTMLVideoElement;
  public readonly containerElement: HTMLElement;
  public readonly options: Required<ExtPlayerOptions>;
  
  private eventEmitter: EventEmitter = new EventEmitter();
  private pluginManager: PluginManager;
  private currentQuality?: QualityLevel;
  private engines = new Map<PlaybackEngineKind, PlaybackEngineHandler>();
  private activeEngine: PlaybackEngineKind = 'native';
  private destroyed: boolean = false;
  private abortController: AbortController = new AbortController();

  constructor(targetOrOptions: string | HTMLElement | ExtPlayerOptions, userOptions?: Omit<ExtPlayerOptions, 'target'> | Partial<ExtPlayerOptions>) {
    let opts: ExtPlayerOptions;
    if (typeof targetOrOptions === 'string' || targetOrOptions instanceof HTMLElement) {
      opts = { target: targetOrOptions, ...(userOptions || {}) };
    } else {
      opts = targetOrOptions;
    }

    // 1. Resolve Target Container
    this.containerElement = getElement(opts.target);
    this.containerElement.classList.add('ext-player-root');

    // 2. Set Default Options
    this.options = {
      target: opts.target,
      src: opts.src || '',
      thumbsVttUrl: opts.thumbsVttUrl || '',
      poster: opts.poster || '',
      autoPoster: Boolean(opts.drm && Object.keys(opts.drm).length > 0) ? false : (opts.autoPoster ?? true),
      posterTime: opts.posterTime ?? 1.5,
      title: opts.title || '',
      showTitle: opts.showTitle ?? true,
      autoplay: opts.autoplay ?? false,
      loop: opts.loop ?? false,
      muted: opts.muted ?? false,
      volume: opts.volume ?? 1.0,
      theme: opts.theme || 'monochrome',
      themeColor: opts.themeColor || '',
      fontFamily: opts.fontFamily || "'Manrope', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      fontUrl: opts.fontUrl || "",
      showControls: opts.showControls ?? true,
      showTime: opts.showTime ?? true,
      ambientGlow: opts.ambientGlow ?? false,
      showLoopBtn: opts.showLoopBtn ?? true,
      showUnmuteBanner: opts.showUnmuteBanner ?? true,
      drm: opts.drm || {},
      preload: opts.preload || 'metadata',
      crossOrigin: (opts.crossOrigin as any) || '',
      qualities: opts.qualities || [],
      defaultQuality: opts.defaultQuality || 'auto',
      useDefaultUI: opts.useDefaultUI ?? true,
      useShortcuts: opts.useShortcuts ?? true,
      preset: opts.preset || 'video',
      features: opts.features || [],
      controls: opts.controls ?? true,
      components: opts.components || [],
      aspectRatio: opts.aspectRatio || '',
      protectSource: opts.protectSource ?? true,
      allowPause: opts.allowPause ?? true,
      allowSeek: opts.allowSeek ?? true,
      allowForward: opts.allowForward ?? true,
      allowRewind: opts.allowRewind ?? true,
      skipSeconds: opts.skipSeconds ?? 10,
      startTime: Math.max(0, opts.startTime ?? 0),
      endTime: Math.max(0, opts.endTime ?? 0),
      maxDuration: Math.max(0, opts.maxDuration ?? 0),
      playbackRate: opts.playbackRate ?? 1.0,
      allowPlaybackRateChange: opts.allowPlaybackRateChange ?? true,
      fullscreenMode: opts.fullscreenMode ?? 'all',
    };

    if (this.options.preset === 'background') {
      this.containerElement.classList.add('preset-background');
      this.options.showControls = false;
      this.options.autoplay = true;
      this.options.muted = true;
      this.options.loop = true;
      this.options.showUnmuteBanner = false;
      this.options.showTitle = false;
    } else if (this.options.preset === 'audio' || this.isAudioOnlySource(this.options.src)) {
      this.options.preset = 'audio';
      this.containerElement.classList.add('preset-audio');
      this.options.autoPoster = false;
    }

    if (this.options.aspectRatio) {
      this.containerElement.style.aspectRatio = this.options.aspectRatio;
    }

    if (!this.options.poster && this.options.autoPoster && !this.options.autoplay) {
      const providerPoster = getProviderAutoPoster(this.options.src);
      if (providerPoster) {
        this.options.poster = providerPoster;
      }
    }

    if (this.options.preset !== 'background' && !this.containerElement.hasAttribute('tabindex')) {
      this.containerElement.setAttribute('tabindex', '0');
    }

    // Apply Theme & CSS Custom Variables
    if (this.options.fontUrl) {
      this.loadExternalFont(this.options.fontUrl);
    }
    this.setTheme(this.options.theme);
    if (this.options.themeColor) {
      this.containerElement.style.setProperty('--ext-theme-color', this.options.themeColor);
    }
    this.containerElement.style.setProperty('--ext-font-family', this.options.fontFamily);

    if (this.options.ambientGlow) {
      this.containerElement.classList.add('ambient-glow');
    }

    // 3. Create or reuse HTMLVideoElement
    let existingVideo = this.containerElement.querySelector('video');
    if (existingVideo) {
      this.videoElement = existingVideo;
    } else {
      this.videoElement = document.createElement('video');
      this.containerElement.appendChild(this.videoElement);
    }

    this.setupVideoAttributes();
    if (this.options.playbackRate !== 1.0) {
      this.videoElement.playbackRate = this.options.playbackRate;
    }

    // 4. Initialize Plugin Manager & Default Plugins
    this.pluginManager = new PluginManager(this);
    this.registerPlugin(new HLSPlugin());
    this.registerPlugin(new ShakaPlugin());
    this.registerPlugin(new DRMPlugin());
    this.registerPlugin(new VideoProviderPlugin());
    this.registerPlugin(new YouTubePlugin());
    this.registerPlugin(new VimeoPlugin());
    this.registerPlugin(new ThumbnailsPlugin());
    if (this.options.useDefaultUI) {
      this.registerPlugin(new UIPlugin());
    }
    if (this.options.useShortcuts) {
      this.registerPlugin(new ShortcutsPlugin());
    }

    // 5. Bind Native Video Events
    this.bindNativeEvents();

    // 6. Set source if provided
    if (this.options.src) {
      this.loadSource(this.options.src);
    }
  }


  private loadExternalFont(url: string): void {
    if (!url) return;
    const existing = document.querySelector(`link[href="${url}"]`);
    if (!existing) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      document.head.appendChild(link);
      console.log(`[ExtPlayer] Loaded custom font stylesheet: ${url}`);
    }
  }

  private isAudioOnlySource(src?: string): boolean {
    if (!src) return false;
    const clean = src.toLowerCase().split('?')[0].split('#')[0];
    return /\.(mp3|wav|ogg|aac|flac|m4a|opus|oga)$/.test(clean);
  }

  private setupVideoAttributes(): void {
    const v = this.videoElement;
    v.classList.add('ext-player-video');
    v.playsInline = true;
    v.preload = this.options.preload;
    if (this.options.protectSource) {
      v.setAttribute('controlsList', 'nodownload');
      (v as any).disablePictureInPicture = false;
      (v as any).disableRemotePlayback = false;
      this.containerElement.classList.add('is-source-protected');
    }
    if (this.options.preset === 'audio') {
      v.style.display = 'none';
      v.setAttribute('aria-hidden', 'true');
      (v as any).disablePictureInPicture = true;
    }
    if (this.options.crossOrigin) {
      v.crossOrigin = this.options.crossOrigin;
    } else {
      v.removeAttribute('crossorigin');
    }
    if (this.options.poster) v.poster = this.options.poster;
    if (this.options.autoplay) {
      v.autoplay = true;
      v.setAttribute('autoplay', '');
    }
    if (this.options.loop) {
      v.loop = true;
      v.setAttribute('loop', '');
    }
    if (this.options.muted) {
      v.muted = true;
      v.setAttribute('muted', '');
    }
    v.volume = this.options.volume;
  }

  private bindNativeEvents(): void {
    const v = this.videoElement;
    const signal = this.abortController.signal;

    v.addEventListener('loadedmetadata', () => {
      if (!this.options.aspectRatio && this.options.preset !== 'background' && this.options.preset !== 'audio') {
        if (v.videoHeight > v.videoWidth) {
          this.containerElement.classList.add('is-portrait');
        } else {
          this.containerElement.classList.remove('is-portrait');
        }
      }
      this.eventEmitter.emit('ready');
      if (this.options.autoplay) {
        this.handleAutoplay();
      }
    }, { signal });

    v.addEventListener('loadeddata', async () => {
      if (!this.options.poster && this.options.autoPoster && !v.poster) {
        const providerPoster = getProviderAutoPoster(this.options.src);
        const autoPosterUrl = providerPoster || await generateAutoPoster(v, 0.85, this.options.posterTime);
        if (autoPosterUrl && !this.destroyed) {
          v.poster = autoPosterUrl;
          (this.options as any).poster = autoPosterUrl;
          this.eventEmitter.emit('postergenerated', { posterUrl: autoPosterUrl });
        }
      }
    }, { signal });

    v.addEventListener('waiting', () => {
      this.containerElement.classList.add('is-buffering');
      this.eventEmitter.emit('waiting');
      this.eventEmitter.emit('buffering', { isBuffering: true });
    }, { signal });

    const clearBuffering = () => {
      this.containerElement.classList.remove('is-buffering');
      this.containerElement.classList.remove('is-error');
      this.eventEmitter.emit('buffering', { isBuffering: false });
    };

    v.addEventListener('playing', clearBuffering, { signal });
    v.addEventListener('canplay', clearBuffering, { signal });
    v.addEventListener('seeked', clearBuffering, { signal });

    v.addEventListener('play', () => {
      this.eventEmitter.emit('play');
    }, { signal });

    v.addEventListener('pause', () => {
      if (!this.options.allowPause && !v.ended && !this.destroyed && !this.isAtRangeEnd(v.currentTime)) {
        v.play().catch(() => {});
        return;
      }
      this.containerElement.classList.remove('is-buffering');
      this.eventEmitter.emit('pause');
    }, { signal });

    v.addEventListener('ended', () => {
      this.containerElement.classList.remove('is-buffering');
      this.eventEmitter.emit('ended');
    }, { signal });

    v.addEventListener('loadedmetadata', () => {
      const start = this.getRangeStart();
      if (start > 0 && v.currentTime < start) {
        v.currentTime = start;
      }
    }, { signal });

    v.addEventListener('timeupdate', () => {
      const start = this.getRangeStart();
      const end = this.getEffectiveEnd();
      const rawTime = v.currentTime;

      if (end > start && rawTime >= end) {
        if (this.options.loop) {
          v.currentTime = start;
          if (v.paused) v.play().catch(() => {});
        } else if (!v.paused) {
          v.currentTime = end;
          v.pause();
          this.eventEmitter.emit('ended');
        }
      } else if (start > 0 && rawTime < start) {
        v.currentTime = start;
      }

      const rangeDuration = end > start ? end - start : (v.duration || 0);
      const currentTime = Math.max(0, Math.min(rawTime - start, rangeDuration || rawTime));
      const progressPercentage = rangeDuration > 0 ? (currentTime / rangeDuration) * 100 : 0;
      this.eventEmitter.emit('timeupdate', { currentTime, duration: rangeDuration, progressPercentage });
    }, { signal });

    v.addEventListener('progress', () => {
      let bufferedPercentage = 0;
      if (v.buffered.length > 0 && v.duration > 0) {
        bufferedPercentage = (v.buffered.end(v.buffered.length - 1) / v.duration) * 100;
      }
      this.eventEmitter.emit('progress', { bufferedPercentage });
    }, { signal });

    v.addEventListener('volumechange', () => {
      this.eventEmitter.emit('volumechange', { volume: v.volume, muted: v.muted });
    }, { signal });

    v.addEventListener('ratechange', () => {
      this.eventEmitter.emit('ratechange', { rate: v.playbackRate });
    }, { signal });

    v.addEventListener('error', () => {
      this.containerElement.classList.remove('is-buffering');
      this.containerElement.classList.add('is-error');
      if (v.error) {
        this.eventEmitter.emit('error', { error: v.error });
      }
    }, { signal });

    const syncFullscreen = () => {
      const doc = document as any;
      const fsEl = document.fullscreenElement || doc.webkitFullscreenElement;
      const isFullscreen = fsEl === this.containerElement || Boolean((v as any).webkitDisplayingFullscreen);
      this.containerElement.classList.toggle('is-fullscreen', isFullscreen);
      this.eventEmitter.emit('fullscreenchange', { isFullscreen });
    };

    document.addEventListener('fullscreenchange', syncFullscreen, { signal });
    document.addEventListener('webkitfullscreenchange', syncFullscreen, { signal });
    v.addEventListener('webkitbeginfullscreen', syncFullscreen, { signal });
    v.addEventListener('webkitendfullscreen', syncFullscreen, { signal });

    v.addEventListener('enterpictureinpicture', () => {
      this.eventEmitter.emit('pipchange', { isPip: true });
    }, { signal });

    v.addEventListener('leavepictureinpicture', () => {
      this.eventEmitter.emit('pipchange', { isPip: false });
    }, { signal });

    v.addEventListener('webkitpresentationmodechanged', () => {
      const mode = (v as any).webkitPresentationMode;
      this.eventEmitter.emit('pipchange', { isPip: mode === 'picture-in-picture' });
    }, { signal });

    const remote = (v as any).remote;
    if (remote && typeof remote.addEventListener === 'function') {
      remote.addEventListener('connecting', () => {
        this.containerElement.classList.add('is-casting');
      }, { signal });
      remote.addEventListener('connect', () => {
        this.containerElement.classList.add('is-casting');
        this.eventEmitter.emit('castchange', { isCasting: true });
      }, { signal });
      remote.addEventListener('disconnect', () => {
        this.containerElement.classList.remove('is-casting');
        this.eventEmitter.emit('castchange', { isCasting: false });
      }, { signal });
    }

    v.addEventListener('webkitcurrentplaybacktargetiswirelesschanged', () => {
      const isCasting = Boolean((v as any).webkitCurrentPlaybackTargetIsWireless);
      this.containerElement.classList.toggle('is-casting', isCasting);
      this.eventEmitter.emit('castchange', { isCasting });
    }, { signal });

    if (this.options.protectSource) {
      const blockEvent = (e: Event) => {
        e.preventDefault();
        e.stopPropagation();
      };
      this.containerElement.addEventListener('contextmenu', blockEvent, { signal });
      v.addEventListener('contextmenu', blockEvent, { signal });
      v.addEventListener('dragstart', blockEvent, { signal });
      this.containerElement.addEventListener('dragstart', blockEvent, { signal });
      this.containerElement.addEventListener(
        'keydown',
        (e: KeyboardEvent) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
            e.preventDefault();
          }
        },
        { signal }
      );
    }
  }

  // --- Public API Methods ---

  
  /**
   * Smart Autoplay Policy Handler
   * Attempts unmuted playback first; if blocked by browser policy,
   * automatically falls back to muted autoplay and notifies listeners.
   */
  public async handleAutoplay(): Promise<void> {
    if (!this.options.autoplay) return;

    if (this.options.autoplay === 'muted') {
      this.setMuted(true);
      try {
        await this.videoElement.play();
        this.eventEmitter.emit('autoplaypolicy', { status: 'fallback_muted', muted: true });
      } catch (err) {
        console.warn('[ExtPlayer] Muted autoplay failed:', err);
        this.eventEmitter.emit('autoplaypolicy', { status: 'blocked', muted: true });
      }
      return;
    }

    try {
      await this.videoElement.play();
      this.eventEmitter.emit('autoplaypolicy', { status: 'success', muted: this.videoElement.muted });
    } catch (err) {
      console.warn('[ExtPlayer] Unmuted autoplay blocked by browser policy. Falling back to muted autoplay.', err);
      this.setMuted(true);
      try {
        await this.videoElement.play();
        this.eventEmitter.emit('autoplaypolicy', { status: 'fallback_muted', muted: true });
      } catch (fallbackErr) {
        console.warn('[ExtPlayer] Muted autoplay fallback failed:', fallbackErr);
        this.eventEmitter.emit('autoplaypolicy', { status: 'blocked', muted: true });
      }
    }
  }

  public isPaused(): boolean {
    const ytPlugin = this.getPlugin<any>('ExtPlayerYouTube');
    if (ytPlugin?.isYouTube?.()) return ytPlugin.isPaused();
    const vimeoPlugin = this.getPlugin<any>('ExtPlayerVimeo');
    if (vimeoPlugin?.isVimeo?.()) return vimeoPlugin.isPaused();
    return this.videoElement.paused;
  }

  public isMuted(): boolean {
    const ytPlugin = this.getPlugin<any>('ExtPlayerYouTube');
    if (ytPlugin?.isYouTube?.()) return ytPlugin.isMuted();
    const vimeoPlugin = this.getPlugin<any>('ExtPlayerVimeo');
    if (vimeoPlugin?.isVimeo?.()) return vimeoPlugin.isMuted();
    return this.videoElement.muted;
  }

  public getCurrentTime(): number {
    const ytPlugin = this.getPlugin<any>('ExtPlayerYouTube');
    if (ytPlugin?.isYouTube?.()) return ytPlugin.getCurrentTime();
    const vimeoPlugin = this.getPlugin<any>('ExtPlayerVimeo');
    if (vimeoPlugin?.isVimeo?.()) return vimeoPlugin.getCurrentTime();
    const raw = this.videoElement.currentTime || 0;
    const start = this.getRangeStart();
    return Math.max(0, raw - start);
  }

  public getDuration(): number {
    const ytPlugin = this.getPlugin<any>('ExtPlayerYouTube');
    if (ytPlugin?.isYouTube?.()) return ytPlugin.getDuration();
    const vimeoPlugin = this.getPlugin<any>('ExtPlayerVimeo');
    if (vimeoPlugin?.isVimeo?.()) return vimeoPlugin.getDuration();
    const start = this.getRangeStart();
    const end = this.getEffectiveEnd();
    return end > start ? end - start : (this.videoElement.duration || 0);
  }

  public getVolume(): number {
    const ytPlugin = this.getPlugin<any>('ExtPlayerYouTube');
    if (ytPlugin?.isYouTube?.()) return ytPlugin.getVolume();
    const vimeoPlugin = this.getPlugin<any>('ExtPlayerVimeo');
    if (vimeoPlugin?.isVimeo?.()) return vimeoPlugin.getVolume();
    return this.videoElement.volume;
  }

  public async play(): Promise<void> {
    const ytPlugin = this.getPlugin<any>('ExtPlayerYouTube');
    if (ytPlugin && typeof ytPlugin.isYouTube === 'function' && ytPlugin.isYouTube()) {
      ytPlugin.play();
      return;
    }
    try {
      await this.videoElement.play();
    } catch (err) {
      console.warn('[ExtPlayer] Play prevented or failed:', err);
    }
  }

  public pause(): void {
    if (!this.options.allowPause) return;
    const ytPlugin = this.getPlugin<any>('ExtPlayerYouTube');
    if (ytPlugin && typeof ytPlugin.isYouTube === 'function' && ytPlugin.isYouTube()) {
      ytPlugin.pause();
      return;
    }
    this.videoElement.pause();
  }

  public togglePlay(): void {
    const ytPlugin = this.getPlugin<any>('ExtPlayerYouTube');
    if (ytPlugin && typeof ytPlugin.isYouTube === 'function' && ytPlugin.isYouTube()) {
      if (!this.options.allowPause && !this.isPaused()) return;
      ytPlugin.togglePlay();
      return;
    }
    if (this.videoElement.paused) {
      this.play();
    } else if (this.options.allowPause) {
      this.pause();
    }
  }

  private getRangeStart(): number {
    return Math.max(0, this.options.startTime || 0);
  }

  private getEffectiveEnd(): number {
    const rawDuration = this.videoElement.duration || 0;
    const start = this.getRangeStart();
    const explicitEnd = this.options.endTime > 0 ? this.options.endTime : rawDuration;
    const cappedEnd = this.options.maxDuration > 0 ? start + this.options.maxDuration : explicitEnd;
    if (explicitEnd > 0 && cappedEnd > 0) return Math.min(explicitEnd, cappedEnd);
    return Math.max(explicitEnd, cappedEnd);
  }

  private isAtRangeEnd(rawTime: number): boolean {
    const end = this.getEffectiveEnd();
    return end > this.getRangeStart() && rawTime >= end - 0.05;
  }

  public seek(timeInSeconds: number): void {
    if (isNaN(timeInSeconds) || !this.options.allowSeek) return;
    const ytPlugin = this.getPlugin<any>('ExtPlayerYouTube');
    if (ytPlugin && typeof ytPlugin.isYouTube === 'function' && ytPlugin.isYouTube()) {
      ytPlugin.seek(timeInSeconds);
      return;
    }
    const start = this.getRangeStart();
    const end = this.getEffectiveEnd();
    const targetRaw = start + timeInSeconds;
    const currentRaw = this.videoElement.currentTime || 0;

    if (!this.options.allowForward && targetRaw > currentRaw) return;
    if (!this.options.allowRewind && targetRaw < currentRaw) return;

    const upperBound = end > start ? end : (this.videoElement.duration || 0);
    const clampedTime = Math.max(start, Math.min(targetRaw, upperBound));
    this.videoElement.currentTime = clampedTime;
  }

  public skip(seconds: number): void {
    if (!this.options.allowSeek || !Number.isFinite(seconds)) return;
    if (seconds > 0 && !this.options.allowForward) return;
    if (seconds < 0 && !this.options.allowRewind) return;
    this.seek(this.getCurrentTime() + seconds);
  }

  public skipForward(): void {
    this.skip(Math.abs(this.options.skipSeconds || 10));
  }

  public skipBackward(): void {
    this.skip(-Math.abs(this.options.skipSeconds || 10));
  }

  public setRange(startTime?: number, endTime?: number): void {
    if (typeof startTime === 'number' && startTime >= 0) {
      this.options.startTime = startTime;
    }
    if (typeof endTime === 'number' && endTime >= 0) {
      this.options.endTime = endTime;
    }
    const start = this.getRangeStart();
    const end = this.getEffectiveEnd();
    if (this.videoElement.currentTime < start) {
      this.videoElement.currentTime = start;
    } else if (end > start && this.videoElement.currentTime > end) {
      this.videoElement.currentTime = end;
    }
  }

  public setAllowPause(allowed: boolean): void {
    this.options.allowPause = Boolean(allowed);
  }

  public setAllowSeek(allowed: boolean): void {
    this.options.allowSeek = Boolean(allowed);
  }

  public setFullscreenMode(mode: FullscreenMode): void {
    this.options.fullscreenMode = mode;
    const fsBtn = this.containerElement.querySelector('.ext-player-fullscreen-btn') as HTMLElement | null;
    if (fsBtn) {
      const btnAllowed = mode === 'all' || mode === 'button';
      const ctrlList = Array.isArray(this.options.controls) ? this.options.controls : null;
      const inControls = !ctrlList || ctrlList.includes('fullscreen');
      fsBtn.style.display = btnAllowed && inControls && this.options.preset !== 'audio' ? '' : 'none';
    }
  }

  public setVolume(volume: number): void {
    const clampedVolume = Math.max(0, Math.min(1, volume));
    const ytPlugin = this.getPlugin<any>('ExtPlayerYouTube');
    if (ytPlugin && typeof ytPlugin.isYouTube === 'function' && ytPlugin.isYouTube()) {
      ytPlugin.setVolume(clampedVolume);
      return;
    }
    this.videoElement.volume = clampedVolume;
    if (clampedVolume > 0) {
      this.videoElement.muted = false;
      this.videoElement.removeAttribute('muted');
    } else {
      this.videoElement.muted = true;
      this.videoElement.setAttribute('muted', '');
    }
    this.eventEmitter.emit('volumechange', { volume: clampedVolume, muted: this.videoElement.muted });
  }

  public setMuted(muted: boolean): void {
    const ytPlugin = this.getPlugin<any>('ExtPlayerYouTube');
    if (ytPlugin && typeof ytPlugin.isYouTube === 'function' && ytPlugin.isYouTube()) {
      ytPlugin.setMuted(muted);
      return;
    }
    this.videoElement.muted = muted;
    if (muted) {
      this.videoElement.setAttribute('muted', '');
    } else {
      this.videoElement.removeAttribute('muted');
      if (this.videoElement.volume === 0) {
        this.videoElement.volume = 1.0;
      }
    }
    this.eventEmitter.emit('volumechange', { volume: this.videoElement.volume, muted });
  }

  public toggleMute(): void {
    this.setMuted(!this.isMuted());
  }

  public setLoop(loop: boolean): void {
    this.options.loop = loop;
    this.videoElement.loop = loop;
    this.eventEmitter.emit('loopchange', { loop });
    console.log(`[ExtPlayer] Loop mode ${loop ? 'enabled' : 'disabled'}`);
  }

  public toggleLoop(): void {
    this.setLoop(!this.videoElement.loop);
  }

  public setTheme(themeName: string): void {
    this.containerElement.classList.remove('theme-obsidian', 'theme-cinema', 'theme-nordic', 'theme-monochrome');
    this.containerElement.classList.add(`theme-${themeName}`);
    (this.options as any).theme = themeName;
    console.log(`[ExtPlayer] Theme changed to: ${themeName}`);
  }

  public setPlaybackRate(rate: number): void {
    this.videoElement.playbackRate = rate;
  }

  public setQualities(qualities: QualityLevel[]): void {
    this.options.qualities = qualities;
    if (qualities.length > 0) {
      // Respect defaultQuality option if it matches one of the provided levels
      const defaultQ = this.options.defaultQuality;
      const match = qualities.find(
        (q) => String(q.id) === String(defaultQ) || q.label === String(defaultQ)
      );
      this.currentQuality = match ?? qualities[0];
    } else {
      this.currentQuality = undefined;
    }
    this.eventEmitter.emit('qualitieschange', { qualities });
  }

  public getQualities(): QualityLevel[] {
    return this.options.qualities;
  }

  public setQuality(qualityId: string | number): void {
    if (qualityId === 'auto' || qualityId === -1) {
      const autoQuality: QualityLevel = { id: 'auto', label: 'Auto (ABR)' };
      this.currentQuality = autoQuality;
      this.eventEmitter.emit('qualitychange', { quality: autoQuality });
      return;
    }

    const targetQuality = this.options.qualities.find(
      (q) => String(q.id) === String(qualityId) || q.label === qualityId || q.id === qualityId
    );
    if (!targetQuality) {
      if (this.options.qualities.length > 0) {
        console.warn(`[ExtPlayer] Quality level "${qualityId}" not found in available qualities.`);
      }
      return;
    }

    this.currentQuality = targetQuality;

    // Always emit qualitychange so plugins (e.g. HLS) can react
    this.eventEmitter.emit('qualitychange', { quality: targetQuality, bitrate: targetQuality.bitrate });
    console.log(`[ExtPlayer] setQuality -> "${targetQuality.label}" (id: ${targetQuality.id})`);

    // Static multi-src MP4: each quality level has its own distinct URL
    const isHLS = this.videoElement.src.includes('.m3u8') || (this.options.src || '').includes('.m3u8');
    if (!isHLS && targetQuality.src) {
      const savedTime = this.videoElement.currentTime;
      const isPlaying = !this.videoElement.paused;

      this.options.src = targetQuality.src;
      this.videoElement.src = targetQuality.src;
      this.videoElement.addEventListener(
        'loadedmetadata',
        () => {
          if (savedTime > 0 && isFinite(savedTime)) {
            this.videoElement.currentTime = savedTime;
          }
          if (isPlaying) {
            this.videoElement.play().catch(() => {});
          }
        },
        { once: true, signal: this.abortController.signal }
      );
      this.videoElement.load();
    }
  }

  public getCurrentQuality(): QualityLevel | undefined {
    return this.currentQuality;
  }

  public getPlugin<T extends ExtPlayerPlugin = ExtPlayerPlugin>(name: string): T | undefined {
    return this.pluginManager.getPlugin<T>(name);
  }

  public async toggleFullscreen(): Promise<void> {
    const doc = document as any;
    const container = this.containerElement as any;
    const video = this.videoElement as any;
    const fsElement = document.fullscreenElement || doc.webkitFullscreenElement;

    if (!fsElement && !video.webkitDisplayingFullscreen) {
      if (this.options.fullscreenMode === 'none') {
        return;
      }
      if (container.requestFullscreen) {
        await container.requestFullscreen();
      } else if (container.webkitRequestFullscreen) {
        await container.webkitRequestFullscreen();
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      } else if (video.webkitExitFullscreen) {
        video.webkitExitFullscreen();
      }
    }
  }

  public async togglePictureInPicture(): Promise<void> {
    const v = this.videoElement as any;
    if ('pictureInPictureEnabled' in document && document.pictureInPictureEnabled) {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (this.videoElement.requestPictureInPicture) {
        await this.videoElement.requestPictureInPicture();
      }
      return;
    }
    if (typeof v.webkitSetPresentationMode === 'function') {
      const nextMode = v.webkitPresentationMode === 'picture-in-picture' ? 'inline' : 'picture-in-picture';
      v.webkitSetPresentationMode(nextMode);
    }
  }

  public isCastAvailable(): boolean {
    if (this.options.preset === 'audio' || this.options.preset === 'background') {
      return false;
    }
    const v = this.videoElement as any;
    const hasPresentation = typeof window !== 'undefined' && typeof (window as any).PresentationRequest === 'function';
    return Boolean(
      (v.remote && typeof v.remote.prompt === 'function') ||
      typeof v.webkitShowPlaybackTargetPicker === 'function' ||
      hasPresentation
    );
  }

  public async toggleCast(): Promise<{ ok: boolean; reason?: string }> {
    const v = this.videoElement as any;
    if (v.disableRemotePlayback) {
      v.disableRemotePlayback = false;
    }

    if (typeof v.webkitShowPlaybackTargetPicker === 'function') {
      try {
        v.webkitShowPlaybackTargetPicker();
        return { ok: true };
      } catch (err: any) {
        return { ok: false, reason: err?.message || 'AirPlay unavailable' };
      }
    }

    const isBlobStream = Boolean(v.currentSrc && String(v.currentSrc).startsWith('blob:'));
    if (!isBlobStream && v.remote && typeof v.remote.prompt === 'function') {
      try {
        await v.remote.prompt();
        return { ok: true };
      } catch (err: any) {
        const name = err?.name || '';
        if (name === 'AbortError') {
          return { ok: false, reason: 'cancelled' };
        }
        // Fall through to PresentationRequest when Remote Playback fails or finds no direct receivers
      }
    }

    const PresentationRequestCtor = typeof window !== 'undefined' ? (window as any).PresentationRequest : undefined;
    if (typeof PresentationRequestCtor === 'function') {
      try {
        const targetUrl = (this.options.src && !this.options.src.startsWith('blob:'))
          ? this.options.src
          : window.location.href;
        const request = new PresentationRequestCtor([targetUrl]);
        const connection = await request.start();
        this.containerElement.classList.add('is-casting');
        this.eventEmitter.emit('castchange', { isCasting: true });
        connection.addEventListener('terminate', () => {
          this.containerElement.classList.remove('is-casting');
          this.eventEmitter.emit('castchange', { isCasting: false });
        });
        connection.addEventListener('close', () => {
          this.containerElement.classList.remove('is-casting');
          this.eventEmitter.emit('castchange', { isCasting: false });
        });
        return { ok: true };
      } catch (err: any) {
        const name = err?.name || '';
        if (name === 'AbortError' || name === 'NotAllowedError') {
          return { ok: false, reason: 'cancelled' };
        }
        if (name === 'NotFoundError') {
          return { ok: false, reason: 'No Cast devices found' };
        }
        return { ok: false, reason: err?.message || 'Cast unavailable' };
      }
    }

    return { ok: false, reason: 'Cast not supported by browser' };
  }

  public loadSource(src: string, options?: Partial<ExtPlayerOptions>): void {
    if (options) {
      Object.assign(this.options, options);
      if (options.poster !== undefined) {
        this.videoElement.poster = options.poster;
      }
    }
    const hasDrm = Boolean(this.options.drm && Object.keys(this.options.drm).length > 0);
    this.containerElement.classList.remove('is-error', 'is-buffering', 'is-portrait');
    const analyzed = SmartMediaEngine.analyzeSourceSync(src, hasDrm);
    const resolvedSrc = analyzed.resolvedUrl;
    this.options.src = resolvedSrc;

    if (this.activeEngine !== 'native') {
      this.engines.get(this.activeEngine)?.destroy();
    }

    const isAudio = this.options.preset === 'audio' || analyzed.isAudio || this.isAudioOnlySource(resolvedSrc);
    this.containerElement.classList.toggle('preset-audio', isAudio);
    const hasEmbedOverlay =
      Boolean(this.getPlugin<any>('ExtPlayerYouTube')?.isYouTube?.()) ||
      Boolean(this.getPlugin<any>('ExtPlayerVimeo')?.isVimeo?.());
    if (isAudio) {
      this.videoElement.style.display = 'none';
      this.videoElement.setAttribute('aria-hidden', 'true');
      (this.videoElement as any).disablePictureInPicture = true;
    } else if (!hasEmbedOverlay) {
      this.videoElement.style.display = '';
      this.videoElement.removeAttribute('aria-hidden');
      (this.videoElement as any).disablePictureInPicture = false;
    }

    const targetEngine = analyzed.engine;
    const engineHandler = targetEngine !== 'native' ? this.engines.get(targetEngine) : undefined;
    if (engineHandler) {
      this.activeEngine = targetEngine;
      engineHandler.load(resolvedSrc, options);
    } else {
      this.activeEngine = 'native';
      this.videoElement.src = resolvedSrc;
      this.videoElement.load();
    }
    if (!this.options.poster && this.options.autoPoster) {
      const providerPoster = getProviderAutoPoster(resolvedSrc);
      if (providerPoster) {
        this.options.poster = providerPoster;
        this.videoElement.poster = providerPoster;
        this.eventEmitter.emit('postergenerated', { posterUrl: providerPoster });
      }
    }
    this.eventEmitter.emit('sourcechange', { src: resolvedSrc });
    if (this.options.preset === 'background') {
      this.videoElement.muted = true;
      this.videoElement.setAttribute('muted', '');
      this.videoElement.play().catch(() => {});
    }
  }

  // --- Events API ---

  public on<K extends keyof PlayerEventMap>(event: K, handler: (payload: PlayerEventMap[K]) => void): void {
    this.eventEmitter.on(event, handler);
  }

  public off<K extends keyof PlayerEventMap>(event: K, handler: (payload: PlayerEventMap[K]) => void): void {
    this.eventEmitter.off(event, handler);
  }

  public emit<K extends keyof PlayerEventMap>(event: K, payload?: PlayerEventMap[K]): void {
    this.eventEmitter.emit(event, payload);
  }

  public registerEngine(kind: PlaybackEngineKind, handler: PlaybackEngineHandler): void {
    this.engines.set(kind, handler);
  }

  // --- Plugin API ---

  public registerPlugin(plugin: ExtPlayerPlugin): void {
    this.pluginManager.register(plugin);
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;

    this.abortController.abort();
    this.eventEmitter.emit('destroy');
    this.engines.forEach((engine) => engine.destroy());
    this.engines.clear();
    this.pluginManager.destroyAll();
    this.eventEmitter.removeAllListeners();

    if (this.videoElement && this.videoElement.parentNode) {
      this.videoElement.pause();
      this.videoElement.removeAttribute('src');
      this.videoElement.load();
    }

    this.containerElement.classList.remove(
      'ext-player-root',
      'ambient-glow',
      'is-fullscreen',
      'is-buffering',
      'is-error',
      'is-portrait',
      'preset-background',
      'preset-audio'
    );
  }
}
