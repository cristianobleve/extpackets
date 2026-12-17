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
