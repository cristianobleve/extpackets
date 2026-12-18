/**
 * ExtPlayer Core Types & Interfaces
 */

export type DRMRobustness =
  | 'SW_SECURE_CRYPTO'
  | 'SW_SECURE_DECODE'
  | 'HW_SECURE_CRYPTO'
  | 'HW_SECURE_DECODE'
  | 'HW_SECURE_ALL';

export interface DRMKeySystemConfig {
  licenseUrl: string;
  certificateUrl?: string;
  headers?: Record<string, string>;
  withCredentials?: boolean;
  robustness?: DRMRobustness;
  audioRobustness?: DRMRobustness;
}

export interface DRMOptions {
  widevine?: DRMKeySystemConfig;
  fairplay?: DRMKeySystemConfig;
  playready?: DRMKeySystemConfig;
  /** Remote W3C ClearKey license server endpoint (supports JWT headers & onLicenseRequest) */
  clearKeyServer?: DRMKeySystemConfig;
  /** ClearKey map of keyIdHex -> keyHex (32-char hex strings) for local/testing EME */
  clearKey?: Record<string, string>;
  /** Optional bearer/JWT token automatically injected into license requests */
  token?: string;
  /** Header name used when injecting token (default: 'Authorization' with 'Bearer ' prefix) */
  tokenHeader?: string;
  /** Async hook invoked before each DRM license request to attach dynamic headers */
  onLicenseRequest?: (
    system: 'widevine' | 'fairplay' | 'playready' | 'clearkey',
    info: { uri: string; method: string }
  ) => Promise<Record<string, string> | void> | Record<string, string> | void;
}

export interface QualityLevel {
  id: string | number;
  label: string;
  height?: number;
  bitrate?: number; // Bitrate in bps (e.g., 4500000 for 4.5 Mbps)
  src?: string;     // Direct video source URL for multi-bitrate MP4s
}

export type FullscreenMode = 'all' | 'button' | 'dblclick' | 'none';

export type TitleVariant = 'island' | 'plain' | 'scrim' | 'minimal' | 'editorial' | 'tag';
export type TitleAnimation = 'blur-slide' | 'slide' | 'fade' | 'scale' | 'none';
export type TitlePosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';
export type TitleVisibility = 'auto' | 'always' | 'paused' | 'hover';

export type BuiltInPlayerSkin =
  | 'v10-pill'
  | 'edge-dock'
  | 'split-hud'
  | 'cinema-editorial'
  | 'social-reel'
  | 'swiss-frame'
  | 'broadcast-hud'
  | 'dynamic-island'
  | 'ghost-minimal'
  | 'spotlight-corner'
  | 'liquid-glass'
  | 'compact-deck';

export type PlayerControlsLayout =
  | 'pill'
  | 'edge-dock'
  | 'split'
  | 'editorial'
  | 'reel'
  | 'frame'
  | 'broadcast'
  | 'island'
  | 'ghost'
  | 'spotlight'
  | 'deck';

export type PlayerTitleAnchor = TitlePosition;
export type PlayerVolumeLayout = 'popover' | 'inline';

export interface PlayerSkinDefinition {
  /** Unique skin identifier */
  id: string;
  /** Human readable skin name */
  label: string;
  /** Short description for tooling and docs */
  description?: string;
  /** Grouping category */
  category?: 'modern' | 'editorial' | 'minimal' | 'broadcast' | 'social' | 'custom';
  /** Controls bar geometry layout mode */
  controlsLayout?: PlayerControlsLayout;
  /** Default title anchor position */
  titleAnchor?: PlayerTitleAnchor;
  /** Volume control presentation ('popover' capsule or 'inline' horizontal slider) */
  volumeLayout?: PlayerVolumeLayout;
  /** Default title configuration overrides for this skin */
  titleConfig?: Partial<TitleOptions>;
  /** CSS custom property token overrides (--ext-* in relative units) */
  tokens?: Record<string, string>;
  /** Optional scoped custom CSS snippet injected once for this skin ID */
  css?: string;
}

export interface TitleOptions {
  /** Main title text (overrides top-level title if provided) */
  text?: string;
  /** Secondary subtitle line inside the title block */
  subtitle?: string;
  /** Short pill badge inside the title block */
  badge?: string;
  /** Toggle visibility of the title block */
  visible?: boolean;
  /** When the title shows: 'auto' (synced with controls), 'always', 'paused', or 'hover' */
  visibility?: TitleVisibility;
  /** Visual variant: 'island' (pill card), 'plain' (v10 scrim text), 'scrim' (top strip), 'minimal' */
  variant?: TitleVariant;
  /** Anchor position at the top of the player frame */
  position?: TitlePosition;
  /** Entrance and exit motion preset */
  animation?: TitleAnimation;
  /** Entrance transition duration in milliseconds (default: 260) */
  enterDurationMs?: number;
  /** Exit transition duration in milliseconds (default: 150) */
  exitDurationMs?: number;
  /** Optional entrance delay in milliseconds (default: 0) */
  enterDelayMs?: number;
  /** Custom font family CSS value for title text */
  fontFamily?: string;
  /** Font size CSS length or clamp value */
  fontSize?: string;
  /** Font weight */
  fontWeight?: number | string;
  /** Letter spacing CSS value */
  letterSpacing?: string;
  /** Text transform */
  textTransform?: 'none' | 'uppercase' | 'capitalize';
  /** Main title color */
  color?: string;
  /** Subtitle text color */
  subtitleColor?: string;
  /** Badge foreground color */
  badgeColor?: string;
  /** Badge background color */
  badgeBackground?: string;
  /** Island or container background color */
  background?: string;
  /** Full CSS border declaration */
  border?: string;
  /** Border color override */
  borderColor?: string;
  /** Backdrop filter CSS value */
  backdropFilter?: string;
  /** Border radius CSS length */
  borderRadius?: string;
  /** Corner shape CSS keyword ('squircle' | 'round' | 'bevel') */
  cornerShape?: string;
  /** Inner padding CSS shorthand */
  padding?: string;
  /** Box shadow CSS value */
  boxShadow?: string;
  /** Text shadow CSS value */
  textShadow?: string;
  /** Maximum width CSS value */
  maxWidth?: string;
  /** Edge inset distance CSS value */
  inset?: string;
  /** Extra CSS class name added to the title wrapper */
  className?: string;
  /** Explicit inline CSS properties applied to the title island/container */
  style?: Record<string, string>;
}

export interface ExtPlayerOptions {
  /** Target element selector or HTMLElement */
  target: string | HTMLElement;
  /** Primary video source URL */
  src?: string;
  /** Sprite VTT URL for hover thumbnail scrubbing preview */
  thumbsVttUrl?: string;
  /** Video poster image URL */
  poster?: string;
  /** Enable automatic thumbnail poster extraction from video if poster is missing (default: true) */
  autoPoster?: boolean;
  /** Timestamp in seconds to capture auto-poster frame (default: 1.5) */
  posterTime?: number;
  /** Video title overlay in top bar */
  title?: string;
  /** Show or hide top header title bar */
  showTitle?: boolean;
  /** Granular configuration for title island, typography, colors, position, and entrance animation */
  titleConfig?: TitleOptions;
  /** Custom height for controls bar (e.g. '44px', '2.75rem') */
  controlsHeight?: string;
  /** Inactivity delay in milliseconds before auto-hiding controls and title (default: 1600) */
  idleDelay?: number;
  /** Alias for idleDelay in milliseconds before auto-hiding controls */
  controlsHideDelay?: number;
  /** Controls bar behavior before playback starts: 'visible' (default) or 'hidden' (center play only) */
  controlsBeforeStart?: 'visible' | 'hidden';
  /** Delay in milliseconds before showing video center buffering indicator (default: 350) */
  bufferingDelay?: number;
  /** Automatically cap adaptive HLS levels to container pixel dimensions with 720p floor (default: true) */
  capLevelToPlayerSize?: boolean;
  /** Show seek/volume/status indicator pills on keyboard or touch gesture interactions (default: true) */
  showIndicators?: boolean;
  /** Autoplay setting */
  autoplay?: boolean | 'muted' | 'play' | 'auto';
  /** Loop setting (repeat video) */
  loop?: boolean;
  /** Muted initially */
  muted?: boolean;
  /** Initial volume (0.0 to 1.0) */
  volume?: number;
  /** Preset theme name ('obsidian', 'cinema', 'nordic', 'monochrome', 'v10') or custom theme string */
  theme?: 'obsidian' | 'cinema' | 'nordic' | 'monochrome' | 'v10' | string;
  /** Open programmable skin ID or custom PlayerSkinDefinition object */
  skin?: BuiltInPlayerSkin | string | PlayerSkinDefinition;
  /** CSS custom property overrides applied over the active skin */
  skinTokens?: Record<string, string>;
  /** Volume control presentation override: 'popover' (vertical) or 'inline' (horizontal) */
  volumeLayout?: PlayerVolumeLayout;
  /** Primary accent color for controls (CSS color string, default: #3b82f6) */
  themeColor?: string;
  /** Custom font family string for UI elements */
  fontFamily?: string;
  /** Optional Google Font or CSS font stylesheet URL to load automatically */
  fontUrl?: string;
  /** Show or hide entire controls toolbar (useful for ambient background showcase) */
  showControls?: boolean;
  /** Show or hide time display (00:00 / 00:00) */
  showTime?: boolean;
  /** Show ambient glow backdrop around video container */
  ambientGlow?: boolean;
  /** Show loop toggle button in controls bar */
  showLoopBtn?: boolean;
  /** Show unmute banner when autoplaying muted */
  showUnmuteBanner?: boolean;
  /** DRM Configuration */
  drm?: DRMOptions;
  /** Preload mode */
  preload?: 'auto' | 'metadata' | 'none';
  /** Cross-origin attribute (optional, leave undefined for maximum cross-domain video compatibility) */
  crossOrigin?: 'anonymous' | 'use-credentials' | '';
  /** Available video quality / bitrate levels */
  qualities?: QualityLevel[];
  /** Default quality ID */
  defaultQuality?: string | number;
  /** Enable default UI Skin plugin */
  useDefaultUI?: boolean;
  /** Enable keyboard shortcuts plugin */
  useShortcuts?: boolean;
  /** Video.js v10 Preset selection ('video', 'audio', 'background', 'live-video', 'live-audio') */
  preset?: 'video' | 'audio' | 'background' | 'live-video' | 'live-audio' | string;
  /** Custom feature slices array or feature names */
  features?: any[];
  /** Enabled control buttons array (e.g. ['play', 'volume', 'time', 'captions', 'quality', 'settings', 'pip', 'fullscreen']) or boolean */
  controls?: boolean | string[];
  /** Custom UI component list */
  components?: string[];
  /** Explicit CSS aspect-ratio override (e.g. '16/9', '9/16', '4/3', '1/1', 'auto') */
  aspectRatio?: string;
  /** Optional explicit CSS border-radius override (e.g. '0', '12px', '1.5rem') */
  borderRadius?: string;
  /** Optional CSS corner-shape override ('squircle', 'round', 'bevel', 'scoop', 'notch') */
  cornerShape?: 'squircle' | 'round' | 'bevel' | 'scoop' | 'notch' | string;
  /** Video and poster fit mode inside host container ('cover', 'contain', 'fill', 'scale-down', 'none') */
  objectFit?: 'cover' | 'contain' | 'fill' | 'scale-down' | 'none';
  /** Video and poster focal alignment inside host container (e.g. 'center', 'top', '50% 20%') */
  objectPosition?: string;
  /** Disable right-click, drag, download controlsList and Ctrl+S on media surface (default: true) */
  protectSource?: boolean;
  /** Allow pausing playback (default: true). Set false to lock continuous playback. */
  allowPause?: boolean;
  /** Allow seeking along the timeline and via API/shortcuts (default: true) */
  allowSeek?: boolean;
  /** Allow seeking forward past current playback position (default: true) */
  allowForward?: boolean;
  /** Allow seeking backward before current playback position (default: true) */
  allowRewind?: boolean;
  /** Step in seconds used by skipForward()/skipBackward() and J/L shortcuts (default: 10) */
  skipSeconds?: number;
  /** Clip start time in seconds for virtual trimming/cutting (default: 0) */
  startTime?: number;
  /** Clip end time in seconds for virtual trimming/cutting (0 = full duration) */
  endTime?: number;
  /** Optional max playable duration in seconds starting from startTime (0 = unlimited) */
  maxDuration?: number;
  /** Initial playback speed (default: 1.0) */
  playbackRate?: number;
  /** Allow changing playback rate via API/shortcuts (default: true) */
  allowPlaybackRateChange?: boolean;
  /** Fullscreen trigger policy: 'all' (button + double-click + F), 'button', 'dblclick', or 'none' (default: 'all') */
  fullscreenMode?: FullscreenMode;
}

export interface ExtPlayerPlugin {
  name: string;
  version?: string;
  init(player: ExtPlayerInstance): void;
  destroy?(): void;
}

export type PlayerEventMap = {
  'ready': void;
  'play': void;
  'pause': void;
  'ended': void;
  'waiting': void;
  'buffering': { isBuffering: boolean };
  'sourcechange': { src: string };
  'timeupdate': { currentTime: number; duration: number; progressPercentage: number };
  'progress': { bufferedPercentage: number };
  'volumechange': { volume: number; muted: boolean };
  'ratechange': { rate: number };
  'loopchange': { loop: boolean };
  'fullscreenchange': { isFullscreen: boolean };
  'pipchange': { isPip: boolean };
  'castchange': { isCasting: boolean };
  'qualitychange': { quality: QualityLevel; bitrate?: number };
  'qualitieschange': { qualities: QualityLevel[] };
  'titlechange': { title: string; config: TitleOptions };
  'skinchange': { skin: string; definition: PlayerSkinDefinition };
  'livechange': { isLive: boolean; atLiveEdge: boolean };
  'uiconfigchange': { idleDelay: number; controlsHeight: string; controlsBeforeStart: 'visible' | 'hidden' };
  'autoplaypolicy': { status: 'success' | 'fallback_muted' | 'blocked'; muted: boolean };
  'postergenerated': { posterUrl: string };
  'drmstatus': {
    status: 'requesting' | 'authorized' | 'failed' | 'unsupported';
    system?: string;
    code?: string;
    message?: string;
    error?: Error;
  };
  'error': { error: Error | MediaError };
  'destroy': void;
};

export type PlaybackEngineKind = 'native' | 'hls' | 'shaka';

export interface PlaybackEngineHandler {
  load(src: string, options?: Partial<ExtPlayerOptions>): void;
  destroy(): void;
}

export interface ExtPlayerInstance {
  readonly videoElement: HTMLVideoElement;
  readonly containerElement: HTMLElement;
  readonly options: Required<ExtPlayerOptions>;

  play(): Promise<void>;
  pause(): void;
  togglePlay(): void;
  isPaused(): boolean;
  isMuted(): boolean;
  getCurrentTime(): number;
  getDuration(): number;
  getVolume(): number;
  seek(timeInSeconds: number): void;
  skip(seconds: number): void;
  skipForward(): void;
  skipBackward(): void;
  setRange(startTime?: number, endTime?: number): void;
  setAllowPause(allowed: boolean): void;
  setAllowSeek(allowed: boolean): void;
  setFullscreenMode(mode: FullscreenMode): void;
  setTitle(title: string, config?: Partial<TitleOptions>): void;
  setTitleConfig(config: Partial<TitleOptions>): void;
  setSkin(skin: string | PlayerSkinDefinition, tokenOverrides?: Record<string, string>): void;
  setSkinTokens(tokens: Record<string, string>): void;
  getSkin(): PlayerSkinDefinition;
  setIdleDelay(ms: number): void;
  setControlsHeight(height: string): void;
  isLive(): boolean;
  seekToLive(): void;
  setVolume(volume: number): void;
  setMuted(muted: boolean): void;
  toggleMute(): void;
  setLoop(loop: boolean): void;
  toggleLoop(): void;
  setPlaybackRate(rate: number): void;
  setQuality(qualityId: string | number): void;
  getQualities(): QualityLevel[];
  setQualities(qualities: QualityLevel[]): void;
  getCurrentQuality(): QualityLevel | undefined;
  getPlugin<T extends ExtPlayerPlugin = ExtPlayerPlugin>(name: string): T | undefined;
  toggleFullscreen(): void;
  togglePictureInPicture(): void;
  toggleCast(): Promise<{ ok: boolean; reason?: string }>;
  isCastAvailable(): boolean;
  loadSource(src: string, options?: Partial<ExtPlayerOptions>): void;
  handleAutoplay(): Promise<void>;
  registerEngine(kind: PlaybackEngineKind, handler: PlaybackEngineHandler): void;

  on<K extends keyof PlayerEventMap>(event: K, handler: (payload: PlayerEventMap[K]) => void): void;
  off<K extends keyof PlayerEventMap>(event: K, handler: (payload: PlayerEventMap[K]) => void): void;
  emit<K extends keyof PlayerEventMap>(event: K, payload?: PlayerEventMap[K]): void;

  registerPlugin(plugin: ExtPlayerPlugin): void;
  destroy(): void;
}
