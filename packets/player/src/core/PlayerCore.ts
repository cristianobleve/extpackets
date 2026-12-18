import { generateAutoPoster, getProviderAutoPoster } from '../utils/poster';
import { EventEmitter } from './EventEmitter';
import { PluginManager } from './PluginManager';
import {
  ExtPlayerInstance,
  ExtPlayerOptions,
  ExtPlayerPlugin,
  FullscreenMode,
  PlaybackEngineHandler,
  PlaybackEngineKind,
  PlayerEventMap,
  PlayerSkinDefinition,
  QualityLevel,
  TitleOptions,
} from './types';
import {
  getRegisteredPlayerSkins,
  registerPlayerSkin,
  resolvePlayerSkin,
  syncCustomSkinStylesheet,
  unregisterPlayerSkin,
} from './skinsRegistry';
import { getElement } from '../utils/dom';
import { preloadHls } from '../utils/loadHls';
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
import { detectDisabledProvider, DisabledProviderError, MEDIA_PROVIDER_FLAGS } from './featureFlags';

interface ExtendedVideoElement extends HTMLVideoElement {
  webkitDisplayingFullscreen?: boolean;
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
  webkitPresentationMode?: string;
  webkitSetPresentationMode?: (mode: string) => void;
  webkitShowPlaybackTargetPicker?: () => void;
  webkitCurrentPlaybackTargetIsWireless?: boolean;
}

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void>;
}

interface WebkitContainerElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void>;
}

interface PresentationConnectionLike {
  addEventListener: (type: 'terminate' | 'close', listener: () => void) => void;
}

interface PresentationRequestLike {
  start: () => Promise<PresentationConnectionLike>;
}

type PresentationRequestCtor = new (urls: string[]) => PresentationRequestLike;

interface EmbedBridgePlugin extends ExtPlayerPlugin {
  isYouTube?: () => boolean;
  isVimeo?: () => boolean;
  isPaused?: () => boolean;
  isMuted?: () => boolean;
  getCurrentTime?: () => number;
  getDuration?: () => number;
  getVolume?: () => number;
  play?: () => Promise<void>;
  pause?: () => void;
  togglePlay?: () => void;
  seek?: (time: number) => void;
  setVolume?: (volume: number) => void;
  setMuted?: (muted: boolean) => void;
}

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
  private isBufferingState: boolean = false;
  private autoplayInFlight: boolean = false;
  private autoplayHandledForLoad: boolean = false;
  private sourceLoadEpoch: number = 0;
  private starvedAt: number | null = null;
  private hasPlaybackStarted: boolean = false;
  private lastIsLiveState: boolean = false;
  private lastAtLiveEdgeState: boolean = false;
  private readonly preserveHostAspectRatio: boolean = false;
  private activeSkinDefinition: PlayerSkinDefinition = resolvePlayerSkin('v10-pill');
  private appliedSkinTokenKeys: string[] = [];
  private isSimulatedFullscreen: boolean = false;

  public static registerSkin(skin: PlayerSkinDefinition): PlayerSkinDefinition {
    return registerPlayerSkin(skin);
  }

  public static unregisterSkin(id: string): boolean {
    return unregisterPlayerSkin(id);
  }

  public static getSkins(): PlayerSkinDefinition[] {
    return getRegisteredPlayerSkins();
  }

  constructor(
    targetOrOptions: string | HTMLElement | ExtPlayerOptions,
    userOptions?: Omit<ExtPlayerOptions, 'target'> | Partial<ExtPlayerOptions>
  ) {
    let opts: ExtPlayerOptions;
    if (typeof targetOrOptions === 'string' || targetOrOptions instanceof HTMLElement) {
      opts = { target: targetOrOptions, ...(userOptions || {}) };
    } else {
      opts = targetOrOptions;
    }

    // 1. Resolve Target Container
    this.containerElement = getElement(opts.target);
    const preComputedStyle =
      typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
        ? window.getComputedStyle(this.containerElement)
        : null;
    const hostHasExplicitHeight = Boolean(
      this.containerElement.style.height ||
      (preComputedStyle && preComputedStyle.height !== 'auto' && preComputedStyle.height !== '0px')
    );
    const hostHasCssAspectRatio = Boolean(
      this.containerElement.style.aspectRatio ||
      (preComputedStyle && preComputedStyle.aspectRatio && preComputedStyle.aspectRatio !== 'auto')
    );
    this.preserveHostAspectRatio = hostHasExplicitHeight || hostHasCssAspectRatio;
    this.containerElement.classList.add('ext-player-root');

    // 2. Set Default Options
    const resolvedIdleDelay = this.normalizeIdleDelay(opts.controlsHideDelay ?? opts.idleDelay);
    const mergedTitleConfig: TitleOptions = {
      ...(opts.titleConfig || {}),
      text: opts.titleConfig?.text ?? opts.title ?? '',
      visible: opts.titleConfig?.visible ?? opts.showTitle ?? true,
    };

    this.options = {
      target: opts.target,
      src: opts.src || '',
      thumbsVttUrl: opts.thumbsVttUrl || '',
      poster: opts.poster || '',
      autoPoster: Boolean(opts.drm && Object.keys(opts.drm).length > 0) ? false : (opts.autoPoster ?? true),
      posterTime: opts.posterTime ?? 1.5,
      title: mergedTitleConfig.text || '',
      showTitle: mergedTitleConfig.visible !== false,
      titleConfig: mergedTitleConfig,
      controlsHeight: opts.controlsHeight || '',
      idleDelay: resolvedIdleDelay,
      controlsHideDelay: resolvedIdleDelay,
      controlsBeforeStart: opts.controlsBeforeStart || 'visible',
      bufferingDelay: Math.max(0, opts.bufferingDelay ?? 350),
      capLevelToPlayerSize: opts.capLevelToPlayerSize ?? true,
      showIndicators: opts.showIndicators ?? true,
      autoplay: opts.autoplay ?? false,
      loop: opts.loop ?? false,
      muted: opts.muted ?? false,
      volume: opts.volume ?? 1.0,
      theme: opts.theme || 'monochrome',
      skin: opts.skin || 'v10-pill',
      skinTokens: opts.skinTokens || {},
      volumeLayout: opts.volumeLayout || resolvePlayerSkin(opts.skin).volumeLayout || 'popover',
      themeColor: opts.themeColor || '',
      fontFamily:
        opts.fontFamily ||
        "'Manrope', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      fontUrl: opts.fontUrl || '',
      showControls: opts.showControls ?? true,
      showTime: opts.showTime ?? true,
      ambientGlow: opts.ambientGlow ?? false,
      showLoopBtn: opts.showLoopBtn ?? true,
      showUnmuteBanner: opts.showUnmuteBanner ?? true,
      drm: opts.drm || {},
      preload: opts.preload || 'metadata',
      crossOrigin: opts.crossOrigin || '',
      qualities: opts.qualities || [],
      defaultQuality: opts.defaultQuality || 'auto',
      useDefaultUI: opts.useDefaultUI ?? true,
      useShortcuts: opts.useShortcuts ?? true,
      preset: opts.preset || 'video',
      features: opts.features || [],
      controls: opts.controls ?? true,
      components: opts.components || [],
      aspectRatio: opts.aspectRatio || (hostHasExplicitHeight ? 'auto' : ''),
      borderRadius: opts.borderRadius || '',
      cornerShape: opts.cornerShape || '',
      objectFit: opts.objectFit || 'cover',
      objectPosition: opts.objectPosition || '',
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
      this.options.titleConfig = { ...this.options.titleConfig, visible: false };
      if (!opts.preload) {
        this.options.preload = 'auto';
      }
    } else if (this.options.preset === 'audio' || this.isAudioOnlySource(this.options.src)) {
      this.options.preset = 'audio';
      this.containerElement.classList.add('preset-audio');
      this.options.autoPoster = false;
    }

    if (this.options.controlsHeight) {
      this.setControlsHeight(this.options.controlsHeight);
    }
    this.applyControlsBeforeStart();

    if (this.options.aspectRatio) {
      this.containerElement.style.aspectRatio = this.options.aspectRatio;
    }
    if (this.options.borderRadius) {
      this.containerElement.style.borderRadius = this.options.borderRadius;
      this.containerElement.style.setProperty('--media-border-radius', this.options.borderRadius);
      if ((this.options.borderRadius === '0' || this.options.borderRadius === '0px') && !this.options.cornerShape) {
        (this.containerElement.style as CSSStyleDeclaration & { cornerShape?: string }).cornerShape = 'round';
        this.containerElement.style.setProperty('--media-corner-shape', 'round');
      }
    }
    if (this.options.cornerShape) {
      this.containerElement.style.setProperty('--media-corner-shape', this.options.cornerShape);
      (this.containerElement.style as CSSStyleDeclaration & { cornerShape?: string }).cornerShape =
        this.options.cornerShape;
    }
    if (this.options.objectFit) {
      this.containerElement.style.setProperty('--media-object-fit', this.options.objectFit);
    }
    if (this.options.objectPosition) {
      this.containerElement.style.setProperty('--media-object-position', this.options.objectPosition);
    }

    if (!this.options.poster && this.options.autoPoster) {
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
    this.setSkin(opts.skin || 'v10-pill', opts.skinTokens, {
      preserveUserTitle: Boolean(opts.titleConfig),
      preserveControlsHeight: Boolean(opts.controlsHeight),
      preserveVolumeLayout: Boolean(opts.volumeLayout),
    });
    if (this.options.themeColor) {
      this.containerElement.style.setProperty('--ext-theme-color', this.options.themeColor);
    }
    this.containerElement.style.setProperty('--ext-font-family', this.options.fontFamily);
    if (opts.fontFamily) {
      this.containerElement.style.setProperty('--ext-font-condensed', opts.fontFamily);
    }

    if (this.options.ambientGlow) {
      this.containerElement.classList.add('ambient-glow');
    }

    // 3. Create or reuse HTMLVideoElement
    const existingVideo = this.containerElement.querySelector('video');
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
    if (MEDIA_PROVIDER_FLAGS.youtube) {
      this.registerPlugin(new YouTubePlugin());
    }
    if (MEDIA_PROVIDER_FLAGS.vimeo) {
      this.registerPlugin(new VimeoPlugin());
    }
    this.registerPlugin(new ThumbnailsPlugin());
    if (this.options.useDefaultUI) {
      this.registerPlugin(new UIPlugin());
    }
    if (this.options.useShortcuts) {
      this.registerPlugin(new ShortcutsPlugin());
    }

    // 5. Bind Native Video Events
    this.bindNativeEvents();
    this.syncRootDataAttrs();

    // 6. Set source if provided
    if (this.options.src) {
      this.loadSource(this.options.src);
    }
  }

  private getActiveEmbedPlugin(): EmbedBridgePlugin | undefined {
    const ytPlugin = this.getPlugin<EmbedBridgePlugin>('ExtPlayerYouTube');
    if (ytPlugin?.isYouTube?.()) return ytPlugin;
    const vimeoPlugin = this.getPlugin<EmbedBridgePlugin>('ExtPlayerVimeo');
    if (vimeoPlugin?.isVimeo?.()) return vimeoPlugin;
    return undefined;
  }

  private normalizeIdleDelay(value?: number): number {
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      return Math.max(250, Math.min(2147483647, Math.round(value)));
    }
    return 1600;
  }

  private applyControlsBeforeStart(): void {
    const mode = this.options.controlsBeforeStart === 'hidden' ? 'hidden' : 'visible';
    this.containerElement.setAttribute('data-controls-before-start', mode);
    this.containerElement.style.setProperty('--media-controls-before-start', mode);
  }

  private setDataAttr(name: string, value: string | null): void {
    if (value === null) {
      if (this.containerElement.hasAttribute(name)) {
        this.containerElement.removeAttribute(name);
      }
      return;
    }
    if (this.containerElement.getAttribute(name) !== value) {
      this.containerElement.setAttribute(name, value);
    }
  }

  private syncRootDataAttrs(): void {
    const v = this.videoElement;
    const paused = this.isPaused();
    const muted = this.isMuted();
    const volume = this.getVolume();
    const volumeLevel = muted || volume === 0 ? 'off' : volume < 0.35 ? 'low' : volume < 0.7 ? 'medium' : 'high';
    const isLive = this.isLive();
    const atLiveEdge = isLive && this.isAtLiveEdge();

    this.setDataAttr('data-paused', paused ? 'true' : null);
    this.setDataAttr('data-ended', v && v.ended ? 'true' : null);
    this.setDataAttr('data-started', this.hasPlaybackStarted ? 'true' : null);
    this.setDataAttr('data-buffering', this.isBufferingState ? 'true' : null);
    this.setDataAttr('data-seeking', v && v.seeking ? 'true' : null);
    this.setDataAttr('data-muted', muted ? 'true' : null);
    this.setDataAttr('data-volume-level', volumeLevel);
    this.setDataAttr('data-rate', String(v ? v.playbackRate || 1 : 1));
    this.setDataAttr('data-live', isLive ? 'true' : null);
    this.setDataAttr('data-live-edge', atLiveEdge ? 'true' : null);

    if (isLive !== this.lastIsLiveState || atLiveEdge !== this.lastAtLiveEdgeState) {
      this.lastIsLiveState = isLive;
      this.lastAtLiveEdgeState = atLiveEdge;
      this.eventEmitter.emit('livechange', { isLive, atLiveEdge });
    }
  }

  private tryRecoverEndOfStreamStall(): boolean {
    const v = this.videoElement;
    if (
      !v ||
      v.paused ||
      v.seeking ||
      v.ended ||
      !Number.isFinite(v.duration) ||
      v.duration <= 0 ||
      v.buffered.length === 0
    ) {
      return false;
    }
    const bufferedEnd = v.buffered.end(v.buffered.length - 1);
    if (v.duration - bufferedEnd <= 0.25 && v.duration - v.currentTime <= 0.25 && v.currentTime < v.duration) {
      v.currentTime = v.duration;
      return true;
    }
    return false;
  }

  private setBufferingState(isBuffering: boolean): void {
    if (this.isBufferingState === isBuffering) return;
    this.isBufferingState = isBuffering;
    this.containerElement.classList.toggle('is-buffering', isBuffering);
    this.syncRootDataAttrs();
    if (isBuffering) {
      this.eventEmitter.emit('waiting');
    } else {
      this.containerElement.classList.remove('is-error');
    }
    this.eventEmitter.emit('buffering', { isBuffering });
  }

  private loadExternalFont(url: string): void {
    if (!url) return;
    const existing = document.querySelector(`link[href="${url}"]`);
    if (!existing) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      document.head.appendChild(link);
    }
  }

  private isAudioOnlySource(src?: string): boolean {
    if (!src) return false;
    const clean = src.toLowerCase().split('?')[0].split('#')[0];
    return /\.(mp3|wav|ogg|aac|flac|m4a|opus|oga)$/.test(clean);
  }

  private setupVideoAttributes(): void {
    const v = this.videoElement as ExtendedVideoElement;
    v.classList.add('ext-player-video');
    v.playsInline = true;
    v.preload = this.options.preload;
    if (this.options.protectSource) {
      v.setAttribute('controlsList', 'nodownload');
      v.disablePictureInPicture = false;
      v.disableRemotePlayback = false;
      this.containerElement.classList.add('is-source-protected');
    }
    if (this.options.preset === 'audio') {
      v.style.display = 'none';
      v.setAttribute('aria-hidden', 'true');
      v.disablePictureInPicture = true;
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
    const v = this.videoElement as ExtendedVideoElement;
    const signal = this.abortController.signal;

    v.addEventListener(
      'loadedmetadata',
      () => {
        if (!this.options.aspectRatio && !this.preserveHostAspectRatio && this.options.preset !== 'background' && this.options.preset !== 'audio') {
          if (v.videoHeight > v.videoWidth) {
            this.containerElement.classList.add('is-portrait');
          } else {
            this.containerElement.classList.remove('is-portrait');
          }
        }
        const start = this.getRangeStart();
        if (start > 0 && v.currentTime < start) {
          v.currentTime = start;
        }
        this.eventEmitter.emit('ready');
        if (this.options.autoplay && !this.autoplayHandledForLoad) {
          this.autoplayHandledForLoad = true;
          void this.handleAutoplay();
        }
      },
      { signal }
    );

    v.addEventListener(
      'loadeddata',
      async () => {
        if (!v.seeking && v.readyState >= 2) {
          this.setBufferingState(false);
        }
        if (
          !this.options.poster &&
          this.options.autoPoster &&
          !v.poster &&
          this.options.preset !== 'background' &&
          !this.options.autoplay
        ) {
          const loadEpoch = this.sourceLoadEpoch;
          const providerPoster = getProviderAutoPoster(this.options.src);
          const autoPosterUrl = providerPoster || (await generateAutoPoster(v, 0.85, this.options.posterTime));
          if (autoPosterUrl && !this.destroyed && loadEpoch === this.sourceLoadEpoch) {
            v.poster = autoPosterUrl;
            this.options.poster = autoPosterUrl;
            this.eventEmitter.emit('postergenerated', { posterUrl: autoPosterUrl });
          }
        }
      },
      { signal }
    );

    v.addEventListener(
      'waiting',
      () => {
        if (this.tryRecoverEndOfStreamStall()) {
          this.starvedAt = null;
          this.setBufferingState(false);
          return;
        }
        this.starvedAt = v.currentTime;
        this.setBufferingState(true);
      },
      { signal }
    );

    v.addEventListener(
      'stalled',
      () => {
        if (this.tryRecoverEndOfStreamStall()) {
          this.starvedAt = null;
          this.setBufferingState(false);
          return;
        }
        if (!v.paused && !v.ended && v.readyState < 3) {
          this.starvedAt = v.currentTime;
          this.setBufferingState(true);
        }
      },
      { signal }
    );

    v.addEventListener(
      'seeking',
      () => {
        if (v.readyState < 3) {
          this.starvedAt = v.currentTime;
          this.setBufferingState(true);
        } else {
          this.syncRootDataAttrs();
        }
      },
      { signal }
    );

    const handleClearBuffering = () => {
      this.starvedAt = null;
      this.setBufferingState(false);
    };

    v.addEventListener('playing', () => {
      this.hasPlaybackStarted = true;
      handleClearBuffering();
    }, { signal });
    v.addEventListener('canplay', handleClearBuffering, { signal });
    v.addEventListener('canplaythrough', handleClearBuffering, { signal });
    v.addEventListener(
      'seeked',
      () => {
        if (!v.seeking && v.readyState >= 2) {
          this.starvedAt = null;
          this.setBufferingState(false);
        } else {
          this.syncRootDataAttrs();
        }
      },
      { signal }
    );
    v.addEventListener(
      'emptied',
      () => {
        this.starvedAt = null;
        this.hasPlaybackStarted = !v.paused;
        this.setBufferingState(false);
      },
      { signal }
    );

    v.addEventListener(
      'play',
      () => {
        this.hasPlaybackStarted = true;
        this.syncRootDataAttrs();
        this.eventEmitter.emit('play');
      },
      { signal }
    );

    v.addEventListener(
      'pause',
      () => {
        if (!this.options.allowPause && !v.ended && !this.destroyed && !this.isAtRangeEnd(v.currentTime)) {
          v.play().catch(() => {});
          return;
        }
        this.starvedAt = null;
        this.setBufferingState(false);
        this.syncRootDataAttrs();
        this.eventEmitter.emit('pause');
      },
      { signal }
    );

    v.addEventListener(
      'ended',
      () => {
        this.starvedAt = null;
        this.setBufferingState(false);
        this.syncRootDataAttrs();
        this.eventEmitter.emit('ended');
      },
      { signal }
    );

    v.addEventListener(
      'timeupdate',
      () => {
        if (this.starvedAt !== null && v.currentTime !== this.starvedAt && !v.seeking) {
          this.starvedAt = null;
          this.setBufferingState(false);
        }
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

        const isLive = this.isLive();
        const rangeDuration = isLive ? this.getLiveEdgeTarget() : end > start ? end - start : v.duration || 0;
        const currentTime = Math.max(0, isLive ? rawTime : Math.min(rawTime - start, rangeDuration || rawTime));
        const progressPercentage = rangeDuration > 0 ? Math.min(100, (currentTime / rangeDuration) * 100) : 0;
        this.syncRootDataAttrs();
        this.eventEmitter.emit('timeupdate', { currentTime, duration: rangeDuration, progressPercentage });
      },
      { signal }
    );

    v.addEventListener(
      'progress',
      () => {
        let bufferedPercentage = 0;
        const dur = this.isLive() ? this.getLiveEdgeTarget() : v.duration;
        if (v.buffered.length > 0 && dur > 0 && Number.isFinite(dur)) {
          bufferedPercentage = Math.min(100, (v.buffered.end(v.buffered.length - 1) / dur) * 100);
        }
        this.syncRootDataAttrs();
        this.eventEmitter.emit('progress', { bufferedPercentage });
      },
      { signal }
    );

    v.addEventListener(
      'durationchange',
      () => {
        this.syncRootDataAttrs();
      },
      { signal }
    );

    v.addEventListener(
      'volumechange',
      () => {
        this.syncRootDataAttrs();
        this.eventEmitter.emit('volumechange', { volume: v.volume, muted: v.muted });
      },
      { signal }
    );

    v.addEventListener(
      'ratechange',
      () => {
        this.syncRootDataAttrs();
        this.eventEmitter.emit('ratechange', { rate: v.playbackRate });
      },
      { signal }
    );

    v.addEventListener(
      'error',
      (e: Event) => {
        if (e.target !== v) return;
        this.starvedAt = null;
        this.setBufferingState(false);
        this.containerElement.classList.add('is-error');
        if (v.error) {
          this.eventEmitter.emit('error', { error: v.error });
        }
      },
      { capture: true, signal }
    );

    const syncFullscreen = () => {
      const doc = document as WebkitDocument;
      const fsEl = document.fullscreenElement || doc.webkitFullscreenElement;
      const nativeFs = fsEl === this.containerElement || Boolean(v.webkitDisplayingFullscreen);
      if (nativeFs && this.isSimulatedFullscreen) {
        this.isSimulatedFullscreen = false;
      }
      const isFullscreen = nativeFs || this.isSimulatedFullscreen;
      this.containerElement.classList.toggle('is-fullscreen', isFullscreen);
      this.eventEmitter.emit('fullscreenchange', { isFullscreen });
    };

    document.addEventListener('fullscreenchange', syncFullscreen, { signal });
    document.addEventListener('webkitfullscreenchange', syncFullscreen, { signal });
    v.addEventListener('webkitbeginfullscreen', syncFullscreen, { signal });
    v.addEventListener('webkitendfullscreen', syncFullscreen, { signal });
    document.addEventListener(
      'keydown',
      (e: KeyboardEvent) => {
        if (e.key === 'Escape' && this.isSimulatedFullscreen) {
          this.setSimulatedFullscreen(false);
        }
      },
      { signal }
    );

    v.addEventListener(
      'enterpictureinpicture',
      () => {
        this.eventEmitter.emit('pipchange', { isPip: true });
      },
      { signal }
    );

    v.addEventListener(
      'leavepictureinpicture',
      () => {
        this.eventEmitter.emit('pipchange', { isPip: false });
      },
      { signal }
    );

    v.addEventListener(
      'webkitpresentationmodechanged',
      () => {
        const mode = v.webkitPresentationMode;
        this.eventEmitter.emit('pipchange', { isPip: mode === 'picture-in-picture' });
      },
      { signal }
    );

    const remote = v.remote;
    if (remote && typeof remote.addEventListener === 'function') {
      remote.addEventListener(
        'connecting',
        () => {
          this.containerElement.classList.add('is-casting');
        },
        { signal }
      );
      remote.addEventListener(
        'connect',
        () => {
          this.containerElement.classList.add('is-casting');
          this.eventEmitter.emit('castchange', { isCasting: true });
        },
        { signal }
      );
      remote.addEventListener(
        'disconnect',
        () => {
          this.containerElement.classList.remove('is-casting');
          this.eventEmitter.emit('castchange', { isCasting: false });
        },
        { signal }
      );
    }

    v.addEventListener(
      'webkitcurrentplaybacktargetiswirelesschanged',
      () => {
        const isCasting = Boolean(v.webkitCurrentPlaybackTargetIsWireless);
        this.containerElement.classList.toggle('is-casting', isCasting);
        this.eventEmitter.emit('castchange', { isCasting });
      },
      { signal }
    );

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
    if (!this.options.autoplay || this.autoplayInFlight || this.destroyed) return;
    this.autoplayInFlight = true;

    try {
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
    } finally {
      this.autoplayInFlight = false;
    }
  }

  public isPaused(): boolean {
    const embed = this.getActiveEmbedPlugin();
    if (embed?.isPaused) return embed.isPaused();
    return this.videoElement.paused;
  }

  public isMuted(): boolean {
    const embed = this.getActiveEmbedPlugin();
    if (embed?.isMuted) return embed.isMuted();
    return this.videoElement.muted;
  }

  public getCurrentTime(): number {
    const embed = this.getActiveEmbedPlugin();
    if (embed?.getCurrentTime) return embed.getCurrentTime();
    const raw = this.videoElement.currentTime || 0;
    const start = this.getRangeStart();
    return Math.max(0, raw - start);
  }

  public getDuration(): number {
    const embed = this.getActiveEmbedPlugin();
    if (embed?.getDuration) return embed.getDuration();
    if (this.isLive()) {
      return this.getLiveEdgeTarget();
    }
    const start = this.getRangeStart();
    const end = this.getEffectiveEnd();
    return end > start ? end - start : this.videoElement.duration || 0;
  }

  public isLive(): boolean {
    if (this.options.preset === 'live-video' || this.options.preset === 'live-audio') {
      return true;
    }
    return this.videoElement.duration === Infinity;
  }

  private getLiveEdgeTarget(): number {
    const v = this.videoElement;
    if (v.seekable && v.seekable.length > 0) {
      const end = v.seekable.end(v.seekable.length - 1);
      if (Number.isFinite(end)) return end;
    }
    if (v.buffered && v.buffered.length > 0) {
      const end = v.buffered.end(v.buffered.length - 1);
      if (Number.isFinite(end)) return end;
    }
    return v.currentTime || 0;
  }

  public isAtLiveEdge(): boolean {
    if (!this.isLive()) return false;
    const target = this.getLiveEdgeTarget();
    if (target <= 0) return true;
    return this.videoElement.currentTime >= target - 10;
  }

  public seekToLive(): void {
    if (!this.isLive()) return;
    const target = this.getLiveEdgeTarget();
    if (Number.isFinite(target) && target > 0) {
      this.videoElement.currentTime = target;
      if (this.videoElement.paused) {
        void this.play();
      }
    }
  }

  public getVolume(): number {
    const embed = this.getActiveEmbedPlugin();
    if (embed?.getVolume) return embed.getVolume();
    return this.videoElement.volume;
  }

  public async play(): Promise<void> {
    const ytPlugin = this.getPlugin<EmbedBridgePlugin>('ExtPlayerYouTube');
    if (ytPlugin?.isYouTube?.() && ytPlugin.play) {
      await ytPlugin.play();
      return;
    }
    const isAudio = this.options.preset === 'audio' || this.containerElement.classList.contains('preset-audio');
    if (isAudio && this.videoElement.readyState < 3) {
      this.setBufferingState(true);
    }
    try {
      await this.videoElement.play();
    } catch (err) {
      this.setBufferingState(false);
      console.warn('[ExtPlayer] Play prevented or failed:', err);
    }
  }

  public pause(): void {
    if (!this.options.allowPause) return;
    const ytPlugin = this.getPlugin<EmbedBridgePlugin>('ExtPlayerYouTube');
    if (ytPlugin?.isYouTube?.() && ytPlugin.pause) {
      ytPlugin.pause();
      return;
    }
    this.videoElement.pause();
  }

  public togglePlay(): void {
    const ytPlugin = this.getPlugin<EmbedBridgePlugin>('ExtPlayerYouTube');
    if (ytPlugin?.isYouTube?.() && ytPlugin.togglePlay) {
      if (!this.options.allowPause && !this.isPaused()) return;
      ytPlugin.togglePlay();
      return;
    }
    if (this.videoElement.paused) {
      void this.play();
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
    const ytPlugin = this.getPlugin<EmbedBridgePlugin>('ExtPlayerYouTube');
    if (ytPlugin?.isYouTube?.() && ytPlugin.seek) {
      ytPlugin.seek(timeInSeconds);
      return;
    }
    const start = this.getRangeStart();
    const end = this.getEffectiveEnd();
    const targetRaw = start + timeInSeconds;
    const currentRaw = this.videoElement.currentTime || 0;

    if (!this.options.allowForward && targetRaw > currentRaw) return;
    if (!this.options.allowRewind && targetRaw < currentRaw) return;

    const upperBound = end > start ? end : this.videoElement.duration || 0;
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
    const fsBtn = this.containerElement.querySelector('.fullscreen-btn') as HTMLElement | null;
    if (fsBtn) {
      const btnAllowed = mode === 'all' || mode === 'button';
      const ctrlList = Array.isArray(this.options.controls) ? this.options.controls : null;
      const inControls = !ctrlList || ctrlList.includes('fullscreen');
      fsBtn.style.display = btnAllowed && inControls && this.options.preset !== 'audio' ? '' : 'none';
    }
  }

  public setTitle(title: string, config?: Partial<TitleOptions>): void {
    const nextConfig: TitleOptions = {
      ...this.options.titleConfig,
      ...(config || {}),
      text: title,
    };
    if (config?.visible !== undefined) {
      this.options.showTitle = config.visible;
    }
    this.options.title = title;
    this.options.titleConfig = nextConfig;
    this.eventEmitter.emit('titlechange', { title, config: nextConfig });
  }

  public setTitleConfig(config: Partial<TitleOptions>): void {
    const nextConfig: TitleOptions = {
      ...this.options.titleConfig,
      ...config,
    };
    if (config.text !== undefined) {
      this.options.title = config.text;
    }
    if (config.visible !== undefined) {
      this.options.showTitle = config.visible;
    }
    this.options.titleConfig = nextConfig;
    this.eventEmitter.emit('titlechange', {
      title: nextConfig.text ?? this.options.title,
      config: nextConfig,
    });
  }

  public setIdleDelay(ms: number): void {
    const next = this.normalizeIdleDelay(ms);
    this.options.idleDelay = next;
    this.options.controlsHideDelay = next;
    this.eventEmitter.emit('uiconfigchange', {
      idleDelay: next,
      controlsHeight: this.options.controlsHeight,
      controlsBeforeStart: this.options.controlsBeforeStart,
    });
  }

  public setControlsHeight(height: string): void {
    this.options.controlsHeight = height;
    if (height) {
      this.containerElement.style.setProperty('--ext-controls-height', height);
    } else {
      this.containerElement.style.removeProperty('--ext-controls-height');
    }
    this.eventEmitter.emit('uiconfigchange', {
      idleDelay: this.options.idleDelay,
      controlsHeight: height,
      controlsBeforeStart: this.options.controlsBeforeStart,
    });
  }

  public setVolume(volume: number): void {
    const clampedVolume = Math.max(0, Math.min(1, volume));
    const ytPlugin = this.getPlugin<EmbedBridgePlugin>('ExtPlayerYouTube');
    if (ytPlugin?.isYouTube?.() && ytPlugin.setVolume) {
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
    const ytPlugin = this.getPlugin<EmbedBridgePlugin>('ExtPlayerYouTube');
    if (ytPlugin?.isYouTube?.() && ytPlugin.setMuted) {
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
  }

  public toggleLoop(): void {
    this.setLoop(!this.videoElement.loop);
  }

  public setTheme(themeName: string): void {
    this.containerElement.classList.remove('theme-obsidian', 'theme-cinema', 'theme-nordic', 'theme-monochrome');
    this.containerElement.classList.add(`theme-${themeName}`);
    this.options.theme = themeName;
  }

  public getSkin(): PlayerSkinDefinition {
    return this.activeSkinDefinition;
  }

  public setSkinTokens(tokens: Record<string, string>): void {
    this.options.skinTokens = { ...this.options.skinTokens, ...tokens };
    this.applySkinTokenMap({
      ...(this.activeSkinDefinition.tokens || {}),
      ...this.options.skinTokens,
    });
  }

  private applySkinTokenMap(tokenMap: Record<string, string>): void {
    for (const key of this.appliedSkinTokenKeys) {
      if (key === '--ext-controls-height' && this.options.controlsHeight) continue;
      this.containerElement.style.removeProperty(key);
    }
    this.appliedSkinTokenKeys = [];
    for (const [key, val] of Object.entries(tokenMap)) {
      if (!key.startsWith('--') || typeof val !== 'string' || !val.trim()) continue;
      if (key === '--ext-controls-height' && this.options.controlsHeight) continue;
      this.containerElement.style.setProperty(key, val);
      this.appliedSkinTokenKeys.push(key);
    }
  }

  public setSkin(
    skin: string | PlayerSkinDefinition,
    tokenOverrides?: Record<string, string>,
    internalFlags?: {
      preserveUserTitle?: boolean;
      preserveControlsHeight?: boolean;
      preserveVolumeLayout?: boolean;
    }
  ): void {
    const resolved = resolvePlayerSkin(skin);
    syncCustomSkinStylesheet(resolved);
    this.activeSkinDefinition = resolved;
    this.options.skin = resolved.id;
    if (tokenOverrides) {
      this.options.skinTokens = { ...tokenOverrides };
    }

    this.containerElement.setAttribute('data-skin', resolved.id);
    this.containerElement.setAttribute('data-controls-layout', resolved.controlsLayout || 'pill');
    const anchor = resolved.titleAnchor || resolved.titleConfig?.position || 'top-left';
    this.containerElement.setAttribute('data-title-anchor', anchor);
    const volLayout =
      internalFlags?.preserveVolumeLayout && this.options.volumeLayout
        ? this.options.volumeLayout
        : resolved.volumeLayout || 'popover';
    this.options.volumeLayout = volLayout;
    this.containerElement.setAttribute('data-volume-layout', volLayout);

    this.applySkinTokenMap({
      ...(resolved.tokens || {}),
      ...(tokenOverrides || (internalFlags ? this.options.skinTokens : {})),
    });

    if (!internalFlags?.preserveUserTitle) {
      const nextTitleCfg: TitleOptions = {
        text: this.options.title,
        visible: this.options.showTitle,
        position: anchor,
        ...(resolved.titleConfig || {}),
      };
      this.options.titleConfig = nextTitleCfg;
      this.eventEmitter.emit('titlechange', {
        title: nextTitleCfg.text ?? this.options.title,
        config: nextTitleCfg,
      });
    } else if (resolved.titleConfig || anchor) {
      const cur = this.options.titleConfig || {};
      const nextTitleCfg: TitleOptions = {
        ...(resolved.titleConfig || {}),
        ...cur,
        position: cur.position || anchor,
        variant: cur.variant || resolved.titleConfig?.variant,
        animation: cur.animation || resolved.titleConfig?.animation,
      };
      this.options.titleConfig = nextTitleCfg;
      this.eventEmitter.emit('titlechange', {
        title: nextTitleCfg.text ?? this.options.title,
        config: nextTitleCfg,
      });
    }

    this.eventEmitter.emit('skinchange', { skin: resolved.id, definition: resolved });
  }

  public setPlaybackRate(rate: number): void {
    this.videoElement.playbackRate = rate;
  }

  public setQualities(qualities: QualityLevel[]): void {
    this.options.qualities = qualities;
    if (qualities.length > 0) {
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
    this.eventEmitter.emit('qualitychange', { quality: targetQuality, bitrate: targetQuality.bitrate });

    const isManagedAdaptive =
      this.activeEngine === 'hls' ||
      this.activeEngine === 'shaka' ||
      this.videoElement.src.includes('.m3u8') ||
      (this.options.src || '').includes('.m3u8');

    if (!isManagedAdaptive && targetQuality.src) {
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

  private setSimulatedFullscreen(active: boolean): void {
    this.isSimulatedFullscreen = active;
    this.containerElement.classList.toggle('is-fullscreen', active);
    this.eventEmitter.emit('fullscreenchange', { isFullscreen: active });
  }

  public async toggleFullscreen(): Promise<void> {
    const doc = document as WebkitDocument;
    const container = this.containerElement as WebkitContainerElement;
    const video = this.videoElement as ExtendedVideoElement;
    const fsElement = document.fullscreenElement || doc.webkitFullscreenElement;

    if (!fsElement && !video.webkitDisplayingFullscreen && !this.isSimulatedFullscreen) {
      if (this.options.fullscreenMode === 'none') {
        return;
      }
      try {
        const awaitFullscreenAttempt = async (attempt: () => Promise<void> | void) => {
          let timerId: number | undefined;
          const timeoutPromise = new Promise<void>((resolve) => {
            timerId = window.setTimeout(resolve, 220);
          });
          await Promise.race([
            Promise.resolve(attempt()).catch(() => {}),
            timeoutPromise,
          ]);
          if (timerId !== undefined) window.clearTimeout(timerId);
        };

        if (container.requestFullscreen && doc.fullscreenEnabled !== false) {
          await awaitFullscreenAttempt(() => container.requestFullscreen());
          const currentFs = document.fullscreenElement || doc.webkitFullscreenElement;
          if (!currentFs) {
            this.setSimulatedFullscreen(true);
          }
          return;
        }
        if (container.webkitRequestFullscreen) {
          await awaitFullscreenAttempt(() => container.webkitRequestFullscreen?.());
          const currentFs = document.fullscreenElement || doc.webkitFullscreenElement;
          if (!currentFs) {
            this.setSimulatedFullscreen(true);
          }
          return;
        }
        if (video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
          return;
        }
      } catch (_) {}
      this.setSimulatedFullscreen(true);
    } else {
      if (this.isSimulatedFullscreen) {
        this.setSimulatedFullscreen(false);
        return;
      }
      try {
        if (document.exitFullscreen && document.fullscreenElement) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen && doc.webkitFullscreenElement) {
          await doc.webkitExitFullscreen();
        } else if (video.webkitExitFullscreen) {
          video.webkitExitFullscreen();
        }
      } catch (_) {}
    }
  }

  public async togglePictureInPicture(): Promise<void> {
    const v = this.videoElement as ExtendedVideoElement;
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
    const v = this.videoElement as ExtendedVideoElement;
    const win = window as unknown as { PresentationRequest?: PresentationRequestCtor };
    const hasPresentation = typeof window !== 'undefined' && typeof win.PresentationRequest === 'function';
    return Boolean(
      (v.remote && typeof v.remote.prompt === 'function') ||
        typeof v.webkitShowPlaybackTargetPicker === 'function' ||
        hasPresentation
    );
  }

  public async toggleCast(): Promise<{ ok: boolean; reason?: string }> {
    const v = this.videoElement as ExtendedVideoElement;
    if (v.disableRemotePlayback) {
      v.disableRemotePlayback = false;
    }

    if (typeof v.webkitShowPlaybackTargetPicker === 'function') {
      try {
        v.webkitShowPlaybackTargetPicker();
        return { ok: true };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'AirPlay unavailable';
        return { ok: false, reason: message };
      }
    }

    const isBlobStream = Boolean(v.currentSrc && String(v.currentSrc).startsWith('blob:'));
    if (!isBlobStream && v.remote && typeof v.remote.prompt === 'function') {
      try {
        await v.remote.prompt();
        return { ok: true };
      } catch (err) {
        const errObj = err as { name?: string };
        if (errObj?.name === 'AbortError') {
          return { ok: false, reason: 'cancelled' };
        }
      }
    }

    const win = typeof window !== 'undefined' ? (window as unknown as { PresentationRequest?: PresentationRequestCtor }) : undefined;
    const PresentationRequestClass = win?.PresentationRequest;
    if (typeof PresentationRequestClass === 'function') {
      try {
        const targetUrl =
          this.options.src && !this.options.src.startsWith('blob:')
            ? this.options.src
            : window.location.href;
        const request = new PresentationRequestClass([targetUrl]);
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
      } catch (err) {
        const errObj = err as { name?: string; message?: string };
        const name = errObj?.name || '';
        if (name === 'AbortError' || name === 'NotAllowedError') {
          return { ok: false, reason: 'cancelled' };
        }
        if (name === 'NotFoundError') {
          return { ok: false, reason: 'No Cast devices found' };
        }
        return { ok: false, reason: errObj?.message || 'Cast unavailable' };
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
      if (options.title !== undefined || options.showTitle !== undefined || options.titleConfig) {
        this.setTitleConfig({
          ...(options.titleConfig || {}),
          ...(options.title !== undefined ? { text: options.title } : {}),
          ...(options.showTitle !== undefined ? { visible: options.showTitle } : {}),
        });
      }
      if (options.idleDelay !== undefined || options.controlsHideDelay !== undefined) {
        this.setIdleDelay(options.controlsHideDelay ?? options.idleDelay ?? this.options.idleDelay);
      }
      if (options.controlsHeight !== undefined) {
        this.setControlsHeight(options.controlsHeight);
      }
      if (options.controlsBeforeStart !== undefined) {
        this.applyControlsBeforeStart();
      }
    }

    this.sourceLoadEpoch += 1;
    this.autoplayHandledForLoad = false;
    this.starvedAt = null;
    this.hasPlaybackStarted = false;
    this.setBufferingState(false);

    const disabledProvider = detectDisabledProvider(src);
    if (disabledProvider) {
      if (this.activeEngine !== 'native') {
        this.engines.get(this.activeEngine)?.destroy();
        this.activeEngine = 'native';
      }
      this.videoElement.pause();
      this.videoElement.removeAttribute('src');
      this.videoElement.load();
      this.options.src = src;
      this.eventEmitter.emit('sourcechange', { src });

      const error = new DisabledProviderError(disabledProvider);
      console.warn('[ExtPlayer]', error.message);
      this.containerElement.classList.add('is-error');
      this.eventEmitter.emit('error', { error });
      return;
    }

    const hasDrm = Boolean(this.options.drm && Object.keys(this.options.drm).length > 0);
    this.containerElement.classList.remove('is-error', 'is-buffering', 'is-portrait');
    const analyzed = SmartMediaEngine.analyzeSourceSync(src, hasDrm);
    const resolvedSrc = analyzed.resolvedUrl;
    this.options.src = resolvedSrc;

    if (this.activeEngine !== 'native') {
      this.engines.get(this.activeEngine)?.destroy();
      this.activeEngine = 'native';
    }

    const v = this.videoElement as ExtendedVideoElement;
    const isAudio = this.options.preset === 'audio' || analyzed.isAudio || this.isAudioOnlySource(resolvedSrc);
    this.containerElement.classList.toggle('preset-audio', isAudio);
    const hasEmbedOverlay = Boolean(this.getActiveEmbedPlugin());
    if (isAudio) {
      v.style.display = 'none';
      v.setAttribute('aria-hidden', 'true');
      v.disablePictureInPicture = true;
    } else if (!hasEmbedOverlay) {
      v.style.display = '';
      v.removeAttribute('aria-hidden');
      v.disablePictureInPicture = false;
    }

    const targetEngine = analyzed.engine;
    const engineHandler = targetEngine !== 'native' ? this.engines.get(targetEngine) : undefined;
    if (engineHandler) {
      if (targetEngine === 'hls') {
        preloadHls();
      }
      v.pause();
      v.removeAttribute('src');
      this.activeEngine = targetEngine;
      engineHandler.load(resolvedSrc, options);
    } else {
      this.activeEngine = 'native';
      v.src = resolvedSrc;
      v.load();
    }

    if (!this.options.poster && this.options.autoPoster) {
      const providerPoster = getProviderAutoPoster(resolvedSrc);
      if (providerPoster) {
        this.options.poster = providerPoster;
        v.poster = providerPoster;
        this.eventEmitter.emit('postergenerated', { posterUrl: providerPoster });
      }
    }

    this.eventEmitter.emit('sourcechange', { src: resolvedSrc });
    if (this.options.preset === 'background') {
      v.muted = true;
      v.setAttribute('muted', '');
      v.play().catch(() => {});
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
    this.isSimulatedFullscreen = false;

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

    for (const key of this.appliedSkinTokenKeys) {
      this.containerElement.style.removeProperty(key);
    }
    this.appliedSkinTokenKeys = [];
    this.containerElement.style.removeProperty('--media-corner-shape');
    this.containerElement.style.removeProperty('--media-object-fit');
    this.containerElement.style.removeProperty('--media-object-position');
    this.containerElement.style.removeProperty('--ext-controls-height');
    this.containerElement.style.removeProperty('--media-controls-before-start');
    [
      'data-skin',
      'data-controls-layout',
      'data-title-anchor',
      'data-volume-layout',
      'data-controls-before-start',
      'data-paused',
      'data-ended',
      'data-started',
      'data-buffering',
      'data-seeking',
      'data-muted',
      'data-volume-level',
      'data-rate',
      'data-live',
      'data-live-edge',
    ].forEach((attr) => this.containerElement.removeAttribute(attr));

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
