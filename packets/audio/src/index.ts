import Play from 'reicon/icons/Play';
import Pause from 'reicon/icons/Pause';
import SkipPrev from 'reicon/icons/SkipPrev';
import SkipNext from 'reicon/icons/SkipNext';
import Rewind15s from 'reicon/icons/Rewind15s';
import Forward15s from 'reicon/icons/Forward15s';
import VolumeHigh from 'reicon/icons/VolumeHigh';
import VolumeLow2 from 'reicon/icons/VolumeLow2';
import VolumeSlash from 'reicon/icons/VolumeSlash';
import Shuffle from 'reicon/icons/Shuffle';
import Repeat from 'reicon/icons/Repeat';
import RepeatOne from 'reicon/icons/RepeatOne';
import Playlist from 'reicon/icons/Playlist';
import MusicNotes from 'reicon/icons/MusicNotes';

export interface AudioTrack {
  id: string | number;
  title: string;
  artist: string;
  album?: string;
  coverUrl?: string;
  duration?: number;
  pubDate?: string;
  description?: string;
  src: string;
}

export type AudioTheme = 'monochrome' | 'obsidian' | 'cinema' | 'nordic' | 'shadcn' | string;
export type AudioVariant = 'compact' | 'standard' | 'large' | 'podcast' | 'vertical' | 'banner' | 'square';
export type RepeatMode = 'off' | 'all' | 'one';

export interface AudioUIOptions {
  showCover?: boolean;
  showArtist?: boolean;
  showSpeed?: boolean;
  showPlaylistToggle?: boolean;
  showProgress?: boolean;
  showTime?: boolean;
  showSkip?: boolean;
  showShuffle?: boolean;
  showRepeat?: boolean;
  showPrevNext?: boolean;
  showVolume?: boolean;
  showNotes?: boolean;
  showPlaylist?: boolean;
}

export interface ExtAudioOptions {
  target: string | HTMLElement;
  playlist?: AudioTrack[];
  rssUrl?: string;
  rssXml?: string;
  autoplay?: boolean;
  theme?: AudioTheme;
  variant?: AudioVariant;
  ambient?: boolean;
  volume?: number;
  showPlaylist?: boolean;
  cors?: boolean;
  ui?: AudioUIOptions;
}

const AUDIO_ICONS = {
  play: Play.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  pause: Pause.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  prev: SkipPrev.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  next: SkipNext.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  skipBack15: Rewind15s.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  skipFwd15: Forward15s.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  volumeHigh: VolumeHigh.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  volumeLow: VolumeLow2.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  volumeMute: VolumeSlash.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  shuffle: Shuffle.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  repeat: Repeat.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  repeatOne: RepeatOne.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  list: Playlist.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  music: MusicNotes.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' })
};

const AUDIO_STYLES = `
.ext-audio-root {
  --ext-audio-bg: #000000;
  --ext-audio-surface: rgba(255, 255, 255, 0.05);
  --ext-audio-elevated: rgba(255, 255, 255, 0.15);
  --ext-audio-border: rgba(255, 255, 255, 0.08);
  --ext-audio-border-strong: rgba(255, 255, 255, 0.18);
  --ext-audio-text: #ffffff;
  --ext-audio-text-muted: rgba(255, 255, 255, 0.7);
  --ext-audio-accent: #ffffff;
  --ext-audio-accent-contrast: #000000;
  --ext-audio-ambient-rgb: 255, 255, 255;
  --ext-audio-ambient-strength: 0.12;
  --ext-audio-font: 'Instrument Sans Variable', 'Instrument Sans', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --ext-audio-ease: cubic-bezier(0.16, 1, 0.3, 1);

  background:
    radial-gradient(circle at 12% 24%, rgba(var(--ext-audio-ambient-rgb), var(--ext-audio-ambient-strength)), transparent 60%),
    var(--ext-audio-bg);
  border: 1px solid var(--ext-audio-border);
  border-radius: 14px;
  corner-shape: squircle;
  padding: 20px;
  color: var(--ext-audio-text);
  font-family: var(--ext-audio-font);
  max-width: min(100%, 660px);
  width: 100%;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.14), 0 0 0 1px rgba(255, 255, 255, 0.08);
  box-sizing: border-box;
  outline: none;
  position: relative;
  transition: background 0.5s var(--ext-audio-ease), border-color 0.25s ease;
}

.ext-audio-root[data-variant="compact"] {
  max-width: min(100%, 580px);
  padding: 16px 20px;
  gap: 12px;
}

.ext-audio-root[data-variant="large"],
.ext-audio-root[data-variant="podcast"] {
  max-width: min(100%, 720px);
  padding: 22px;
}

.ext-audio-root[data-variant="vertical"] {
  max-width: min(100%, 340px);
  padding: 18px;
  gap: 14px;
}

.ext-audio-root[data-variant="banner"] {
  max-width: 100%;
  padding: 12px 16px;
  gap: 0;
  border-radius: 12px;
}

.ext-audio-root[data-variant="square"] {
  max-width: min(100%, 300px);
  aspect-ratio: 1 / 1;
  padding: 0;
  overflow: hidden;
  justify-content: flex-end;
}

.ext-audio-root[data-ambient="false"] {
  --ext-audio-ambient-strength: 0;
}

.ext-audio-root[data-theme="nordic"] {
  --ext-audio-bg: #111318;
}

.ext-audio-root[data-theme="cinema"] {
  --ext-audio-bg: #050505;
}

.ext-audio-root:focus-visible {
  box-shadow: 0 0 0 2px var(--ext-audio-accent), 0 2px 12px rgba(0, 0, 0, 0.14);
}

.ext-audio-root *,
.ext-audio-root *::before,
.ext-audio-root *::after {
  box-sizing: border-box;
}

/* Main Grid Layouts */
.ext-audio-main {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr);
  gap: 18px;
  align-items: center;
}

.ext-audio-root[data-variant="compact"] .ext-audio-main {
  grid-template-columns: 96px minmax(0, 1fr);
  gap: 18px;
}

.ext-audio-root[data-variant="large"] .ext-audio-main,
.ext-audio-root[data-variant="podcast"] .ext-audio-main {
  grid-template-columns: 144px minmax(0, 1fr);
  gap: 20px;
}

/* Vertical Portrait Card */
.ext-audio-root[data-variant="vertical"] .ext-audio-main {
  grid-template-columns: 1fr;
  gap: 14px;
}

.ext-audio-root[data-variant="vertical"] .ext-audio-cover-wrap {
  max-width: 100%;
}

/* Banner Bar */
.ext-audio-root[data-variant="banner"] .ext-audio-main {
  grid-template-columns: 48px minmax(0, 1fr);
  gap: 14px;
}

.ext-audio-root[data-variant="banner"] .ext-audio-cover-wrap {
  border-radius: 10px;
}

.ext-audio-root[data-variant="banner"] .ext-audio-deck {
  display: grid;
  grid-template-columns: minmax(140px, 1.1fr) minmax(180px, 1.4fr) auto;
  align-items: center;
  gap: 16px;
}

.ext-audio-root[data-variant="banner"] .ext-audio-controls-bar {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ext-audio-root[data-variant="banner"] .ext-audio-controls-side {
  display: none;
}

/* Square Album Art Tile */
.ext-audio-root[data-variant="square"] .ext-audio-main {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  width: 100%;
  height: 100%;
}

.ext-audio-root[data-variant="square"] .ext-audio-cover-wrap {
  position: absolute;
  inset: 0;
  border: none;
  border-radius: 0;
  box-shadow: none;
  z-index: 0;
}

.ext-audio-root[data-variant="square"] .ext-audio-deck {
  position: relative;
  z-index: 2;
  padding: 36px 16px 16px;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.88) 100%);
  gap: 10px;
}

.ext-audio-root[data-variant="square"] .ext-audio-controls-side,
.ext-audio-root[data-variant="square"] .ext-audio-volume-slider {
  display: none;
}

.ext-audio-cover-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 16px;
  corner-shape: squircle;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.14);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ext-audio-text-muted);
  box-shadow: 0 14px 32px -10px rgba(var(--ext-audio-ambient-rgb), 0.32);
}

.ext-audio-cover-media {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ext-audio-cover-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.56);
  backdrop-filter: blur(4px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px;
  text-align: center;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.18s ease;
  z-index: 3;
}

.ext-audio-cover-overlay.active {
  opacity: 1;
}

.ext-audio-spinner {
  width: 24px;
  height: 24px;
  border: 2.5px solid rgba(255, 255, 255, 0.25);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: extAudioSpin 0.8s linear infinite;
}

.ext-audio-cover-overlay.error .ext-audio-spinner {
  display: none;
}

.ext-audio-cover-msg {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #ffffff;
  line-height: 1.25;
  display: none;
}

.ext-audio-cover-overlay.error .ext-audio-cover-msg {
  display: block;
  color: #fca5a5;
}

@keyframes extAudioSpin {
  to {
    transform: rotate(360deg);
  }
}

.ext-audio-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.ext-audio-cover-fallback svg {
  width: 26px;
  height: 26px;
}

.ext-audio-deck {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.ext-audio-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

.ext-audio-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.ext-audio-title {
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--ext-audio-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ext-audio-root[data-variant="large"] .ext-audio-title,
.ext-audio-root[data-variant="podcast"] .ext-audio-title {
  font-size: 1.1rem;
}

.ext-audio-artist {
  font-size: 0.8125rem;
  color: var(--ext-audio-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ext-audio-header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.ext-audio-speed-btn {
  height: 36px;
  min-width: 36px;
  padding: 0 10px;
  border-radius: 10px;
  corner-shape: squircle;
  background: var(--ext-audio-surface);
  border: 1px solid var(--ext-audio-border);
  color: var(--ext-audio-text-muted);
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.15s var(--ext-audio-ease), color 0.15s var(--ext-audio-ease), border-color 0.15s var(--ext-audio-ease);
}

.ext-audio-speed-btn:hover {
  color: var(--ext-audio-text);
  border-color: var(--ext-audio-border-strong);
  background: var(--ext-audio-elevated);
}

/* Inline Precision Progress Bar */
.ext-audio-progress-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
}

.ext-audio-time {
  font-size: 0.75rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.85);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  flex-shrink: 0;
}

.ext-audio-progress-wrap {
  position: relative;
  flex: 1;
  height: 20px;
  display: flex;
  align-items: center;
  cursor: pointer;
  touch-action: none;
  outline: none;
}

.ext-audio-progress-track {
  position: relative;
  width: 100%;
  height: 4px;
  background: rgba(255, 255, 255, 0.22);
  border-radius: 999px;
  overflow: visible;
  transition: height 0.14s var(--ext-audio-ease);
}

.ext-audio-progress-wrap:hover .ext-audio-progress-track,
.ext-audio-progress-wrap:focus-visible .ext-audio-progress-track {
  height: 6px;
}

.ext-audio-progress-fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 0%;
  background: #ffffff;
  border-radius: 999px;
  pointer-events: none;
}

.ext-audio-progress-thumb {
  position: absolute;
  top: 50%;
  left: 0%;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.55);
  transform: translate(-50%, -50%) scale(0);
  transition: transform 0.14s var(--ext-audio-ease);
  pointer-events: none;
}

.ext-audio-progress-wrap:hover .ext-audio-progress-thumb,
.ext-audio-progress-wrap.scrubbing .ext-audio-progress-thumb,
.ext-audio-progress-wrap:focus-visible .ext-audio-progress-thumb {
  transform: translate(-50%, -50%) scale(1);
}

/* Uniform, Centered Transport Bar */
.ext-audio-controls-bar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px;
}

.ext-audio-controls-side {
  display: flex;
  align-items: center;
  gap: 6px;
  justify-self: start;
}

.ext-audio-controls-center {
  display: flex;
  align-items: center;
  gap: 8px;
  justify-self: center;
}

.ext-audio-volume-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
  justify-self: end;
}

.ext-audio-btn {
  background: transparent;
  border: 1px solid transparent;
  color: #ffffff;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
  transition: background-color 0.15s ease, transform 0.15s ease, border-color 0.15s ease;
}

.ext-audio-header-actions .ext-audio-btn {
  background: var(--ext-audio-surface);
  border-color: var(--ext-audio-border);
  border-radius: 10px;
  corner-shape: squircle;
}

.ext-audio-btn:hover {
  background-color: rgba(255, 255, 255, 0.15);
  transform: scale(1.05);
}

.ext-audio-btn:active {
  transform: scale(0.95);
}

.ext-audio-btn:focus-visible,
.ext-audio-speed-btn:focus-visible,
.ext-audio-progress-wrap:focus-visible,
.ext-audio-notes-toggle:focus-visible {
  outline: 2px solid var(--ext-audio-accent);
  outline-offset: 2px;
}

.ext-audio-btn.is-active {
  color: var(--ext-audio-text);
  background: var(--ext-audio-elevated);
  border-color: var(--ext-audio-border);
}

.ext-audio-btn.play-main {
  background: var(--ext-audio-accent);
  color: var(--ext-audio-accent-contrast);
  width: 40px;
  height: 40px;
  border-radius: 12px;
  corner-shape: squircle;
}

.ext-audio-btn.play-main:hover {
  background: rgba(255, 255, 255, 0.88);
  color: var(--ext-audio-accent-contrast);
}

.ext-audio-btn svg {
  width: 16px;
  height: 16px;
  display: block;
}

.ext-audio-btn.play-main svg {
  width: 17px;
  height: 17px;
}

.ext-audio-volume-slider {
  position: relative;
  width: 64px;
  height: 20px;
  display: flex;
  align-items: center;
  cursor: pointer;
  touch-action: none;
  outline: none;
}

.ext-audio-volume-track {
  position: relative;
  width: 100%;
  height: 4px;
  background: rgba(255, 255, 255, 0.22);
  border-radius: 999px;
  overflow: visible;
  transition: height 0.14s var(--ext-audio-ease);
}

.ext-audio-volume-slider:hover .ext-audio-volume-track,
.ext-audio-volume-slider.scrubbing .ext-audio-volume-track,
.ext-audio-volume-slider:focus-visible .ext-audio-volume-track {
  height: 5px;
}

.ext-audio-volume-fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 85%;
  background: #ffffff;
  border-radius: 999px;
  pointer-events: none;
}

.ext-audio-volume-thumb {
  position: absolute;
  top: 50%;
  left: 85%;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
  transform: translate(-50%, -50%) scale(0);
  transition: transform 0.14s var(--ext-audio-ease);
  pointer-events: none;
}

.ext-audio-volume-slider:hover .ext-audio-volume-thumb,
.ext-audio-volume-slider.scrubbing .ext-audio-volume-thumb,
.ext-audio-volume-slider:focus-visible .ext-audio-volume-thumb {
  transform: translate(-50%, -50%) scale(1);
}

/* Clamped Podcast Episode Notes with Gradient Fade + "More" */
.ext-audio-notes {
  display: none;
  position: relative;
  padding: 12px 14px;
  border-radius: 12px;
  corner-shape: squircle;
  background: var(--ext-audio-surface);
  border: 1px solid var(--ext-audio-border);
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--ext-audio-text-muted);
}

.ext-audio-notes.visible {
  display: block;
}

.ext-audio-notes-date {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--ext-audio-text);
  margin-bottom: 4px;
}

.ext-audio-notes-body-wrap {
  position: relative;
}

.ext-audio-notes-body {
  max-height: 3em;
  overflow: hidden;
  transition: max-height 0.25s var(--ext-audio-ease);
}

.ext-audio-notes:not(.expanded).is-clamped .ext-audio-notes-body {
  -webkit-mask-image: linear-gradient(180deg, #000000 35%, transparent 100%);
  mask-image: linear-gradient(180deg, #000000 35%, transparent 100%);
}

.ext-audio-notes.expanded .ext-audio-notes-body {
  max-height: 220px;
  overflow-y: auto;
  padding-right: 6px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.24) transparent;
}

.ext-audio-notes.expanded .ext-audio-notes-body::-webkit-scrollbar,
.ext-audio-playlist::-webkit-scrollbar {
  width: 4px;
  height: 4px;
}

.ext-audio-notes.expanded .ext-audio-notes-body::-webkit-scrollbar-track,
.ext-audio-playlist::-webkit-scrollbar-track {
  background: transparent;
}

.ext-audio-notes.expanded .ext-audio-notes-body::-webkit-scrollbar-thumb,
.ext-audio-playlist::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.24);
  border-radius: 9999px;
}

.ext-audio-notes.expanded .ext-audio-notes-body::-webkit-scrollbar-button,
.ext-audio-playlist::-webkit-scrollbar-button {
  display: none;
}

.ext-audio-notes-footer {
  display: none;
  justify-content: flex-end;
  margin-top: 4px;
}

.ext-audio-notes.is-clamped .ext-audio-notes-footer {
  display: flex;
}

.ext-audio-notes-toggle {
  background: transparent;
  border: none;
  padding: 2px 6px;
  border-radius: 6px;
  color: var(--ext-audio-text);
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.14s ease;
}

.ext-audio-notes-toggle:hover {
  background: rgba(255, 255, 255, 0.1);
}

/* Playlist / Episodes Drawer */
.ext-audio-playlist {
  display: none;
  flex-direction: column;
  gap: 4px;
  border-top: 1px solid var(--ext-audio-border);
  padding-top: 12px;
  max-height: 220px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.24) transparent;
}

.ext-audio-playlist.open {
  display: flex;
}

.ext-audio-track-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 10px;
  corner-shape: squircle;
  background: transparent;
  border: 1px solid transparent;
  color: var(--ext-audio-text-muted);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  width: 100%;
  transition: background-color 0.12s ease, color 0.12s ease, border-color 0.12s ease;
}

.ext-audio-track-row:hover {
  background: var(--ext-audio-surface);
  color: var(--ext-audio-text);
}

.ext-audio-track-row.active {
  background: var(--ext-audio-elevated);
  border-color: var(--ext-audio-border);
  color: var(--ext-audio-text);
}

.ext-audio-track-thumb {
  width: 32px;
  height: 32px;
  border-radius: 7px;
  corner-shape: squircle;
  object-fit: cover;
  background: var(--ext-audio-surface);
  flex-shrink: 0;
}

.ext-audio-track-index {
  width: 18px;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.65;
  flex-shrink: 0;
}

.ext-audio-track-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.ext-audio-track-title {
  font-size: 0.8125rem;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ext-audio-track-artist {
  font-size: 0.75rem;
  opacity: 0.68;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ext-audio-track-dur {
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.65;
  flex-shrink: 0;
}

@container (max-width: 560px) {
  .ext-audio-root[data-variant="banner"] .ext-audio-deck {
    grid-template-columns: 1fr;
    gap: 8px;
  }
}

@container (max-width: 470px) {
  .ext-audio-main,
  .ext-audio-root[data-variant="compact"] .ext-audio-main,
  .ext-audio-root[data-variant="large"] .ext-audio-main,
  .ext-audio-root[data-variant="podcast"] .ext-audio-main {
    grid-template-columns: 1fr;
    gap: 14px;
  }
  .ext-audio-cover-wrap {
    max-width: 132px;
  }
  .ext-audio-root[data-variant="banner"] .ext-audio-cover-wrap {
    max-width: 48px;
  }
  .ext-audio-root[data-variant="square"] .ext-audio-cover-wrap {
    max-width: none;
  }
}

@container (max-width: 340px) {
  .ext-audio-volume-slider {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ext-audio-root,
  .ext-audio-btn,
  .ext-audio-speed-btn,
  .ext-audio-progress-track,
  .ext-audio-progress-thumb,
  .ext-audio-track-row,
  .ext-audio-notes-body {
    transition: none;
  }
}
`;

export class ExtAudio {
  private container: HTMLElement;
  private options: ExtAudioOptions;
  private playlist: AudioTrack[] = [];
  private audio: HTMLAudioElement;
  private currentIndex: number = 0;
  private isPlaying: boolean = false;
  private isShuffle: boolean = false;
  private repeatMode: RepeatMode = 'off';
  private playbackRates: number[] = [0.75, 1, 1.25, 1.5, 2];
  private rateIndex: number = 1;
  private isScrubbing: boolean = false;
  private ambientRgb: string = '255, 255, 255';

  private handleKeydown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return;
    if (e.code === 'Space') {
      e.preventDefault();
      this.togglePlay();
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      this.seekBy(-5);
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      this.seekBy(5);
    } else if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      this.toggleMute();
    }
  };

  constructor(options: ExtAudioOptions) {
    this.options = {
      variant: 'standard',
      ambient: true,
      ...options
    };
    this.playlist = options.playlist ? [...options.playlist] : [];
    const el = typeof options.target === 'string' ? document.querySelector<HTMLElement>(options.target) : options.target;
    if (!el) {
      throw new Error(`ExtAudio target not found: ${String(options.target)}`);
    }
    this.container = el;
    this.audio = new Audio();
    this.audio.preload = 'metadata';
    if (options.cors) {
      this.audio.crossOrigin = 'anonymous';
    }
    this.audio.volume = typeof options.volume === 'number' ? Math.max(0, Math.min(1, options.volume)) : 0.85;

    this.injectStyles();
    this.render();

    if (options.rssXml) {
      this.loadRssXml(options.rssXml);
    } else if (options.rssUrl) {
      this.loadRss(options.rssUrl);
    } else if (this.playlist.length > 0) {
      this.loadTrack(0, Boolean(this.options.autoplay));
    }
  }

  private injectStyles(): void {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('ext-audio-styles')) {
      const style = document.createElement('style');
      style.id = 'ext-audio-styles';
      style.textContent = AUDIO_STYLES;
      document.head.appendChild(style);
    }
  }

  public async loadRss(url: string): Promise<void> {
    this.setStatus('Loading');
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      this.loadRssXml(xml);
    } catch {
      this.setStatus('RSS unavailable', true);
      if (this.playlist.length > 0) {
        this.loadTrack(0, false);
      }
    }
  }

  public loadRssXml(xmlText: string): void {
    if (typeof DOMParser === 'undefined') return;
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    const channelTitle = doc.querySelector('channel > title')?.textContent?.trim() || 'Podcast';
    const channelCover =
      doc.querySelector('channel > image > url')?.textContent?.trim() ||
      doc.querySelector('channel > itunes\\:image, channel > *[href]')?.getAttribute('href') ||
      undefined;

    const items = Array.from(doc.querySelectorAll('channel > item'));
    const episodes: AudioTrack[] = [];

    items.forEach((item, idx) => {
      const enclosure = item.querySelector('enclosure');
      const src = enclosure?.getAttribute('url') || '';
      if (!src) return;
      const title = item.querySelector('title')?.textContent?.trim() || `Episode ${idx + 1}`;
      const pubDateRaw = item.querySelector('pubDate')?.textContent?.trim();
      const pubDate = pubDateRaw ? new Date(pubDateRaw).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : undefined;
      const rawDesc = item.querySelector('description')?.textContent || '';
      const decodedDesc = this.decodeHtmlEntities(rawDesc);
      const cleanDesc = decodedDesc.replace(/<[^>]+>/g, ' ').replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
      const epCover = item.querySelector('itunes\\:image')?.getAttribute('href') || channelCover;
      const durText = item.querySelector('itunes\\:duration')?.textContent?.trim();

      episodes.push({
        id: idx + 1,
        title,
        artist: channelTitle,
        coverUrl: epCover,
        pubDate,
        description: cleanDesc,
        duration: this.parseDuration(durText),
        src
      });
    });

    if (episodes.length > 0) {
      this.playlist = episodes;
      this.render();
      this.loadTrack(0, Boolean(this.options.autoplay));
      this.setStatus('');
    } else {
      this.setStatus('No episodes found', true);
    }
  }

  private parseDuration(val?: string): number | undefined {
    if (!val) return undefined;
    if (/^\d+$/.test(val)) return Number(val);
    const parts = val.split(':').map(Number);
    if (parts.some(Number.isNaN)) return undefined;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return undefined;
  }

  public render(): void {
    const variant = this.options.variant || 'standard';
    const isCompact = variant === 'compact';
    const isPodcast = variant === 'podcast';
    const isBanner = variant === 'banner';
    const isSquare = variant === 'square';
    const isLarge = variant === 'large' || isPodcast;
    const customUi = this.options.ui || {};

    const ui = {
      showCover: customUi.showCover !== false,
      showArtist: customUi.showArtist !== undefined ? customUi.showArtist : !isCompact,
      showSpeed: customUi.showSpeed !== undefined ? customUi.showSpeed : isLarge,
      showPlaylistToggle: customUi.showPlaylistToggle !== undefined ? customUi.showPlaylistToggle : (isLarge || (!isCompact && !isSquare && Boolean(this.options.showPlaylist))) && this.playlist.length > 1,
      showProgress: customUi.showProgress !== false,
      showTime: customUi.showTime !== undefined ? customUi.showTime : !isSquare,
      showSkip: customUi.showSkip !== undefined ? customUi.showSkip : isPodcast,
      showShuffle: customUi.showShuffle !== undefined ? customUi.showShuffle : (isLarge && !isPodcast),
      showRepeat: customUi.showRepeat !== undefined ? customUi.showRepeat : (isLarge && !isPodcast),
      showPrevNext: customUi.showPrevNext !== false,
      showVolume: customUi.showVolume !== false,
      showNotes: customUi.showNotes !== undefined ? customUi.showNotes : isPodcast,
      showPlaylist: customUi.showPlaylist !== undefined ? customUi.showPlaylist : (!isCompact && !isSquare && !isBanner)
    };

    const playlistOpen = ui.showPlaylist && (isLarge || (!isCompact && Boolean(this.options.showPlaylist) && this.playlist.length > 1));

    this.container.classList.add('ext-audio-root');
    this.container.setAttribute('tabindex', '0');
    this.container.setAttribute('role', 'region');
    this.container.setAttribute('aria-label', 'Audio Player');
    this.container.setAttribute('data-variant', variant);
    this.container.setAttribute('data-ambient', String(this.options.ambient !== false));
    if (this.options.theme) {
      this.container.setAttribute('data-theme', this.options.theme);
    }

    this.container.innerHTML = `
      <div class="ext-audio-main" style="${!ui.showCover ? 'grid-template-columns: 1fr;' : ''}">
        ${ui.showCover ? `
          <div class="ext-audio-cover-wrap" id="cover-wrap">
            <div class="ext-audio-cover-media" id="cover-media">
              <span class="ext-audio-cover-fallback">${AUDIO_ICONS.music}</span>
            </div>
            <div class="ext-audio-cover-overlay" id="cover-overlay" aria-live="polite">
              <div class="ext-audio-spinner"></div>
              <span class="ext-audio-cover-msg" id="cover-msg"></span>
            </div>
          </div>
        ` : ''}

        <div class="ext-audio-deck">
          <div class="ext-audio-header">
            <div class="ext-audio-meta">
              <div class="ext-audio-title" id="title">No track selected</div>
              ${ui.showArtist ? '<div class="ext-audio-artist" id="artist">-</div>' : ''}
            </div>
            ${(ui.showSpeed || ui.showPlaylistToggle) ? `
              <div class="ext-audio-header-actions">
                ${ui.showSpeed ? '<button type="button" class="ext-audio-speed-btn" id="speed-btn" title="Playback speed">1x</button>' : ''}
                ${ui.showPlaylistToggle ? `
                  <button type="button" class="ext-audio-btn ${playlistOpen ? 'is-active' : ''}" id="playlist-btn" title="Playlist / Episodes" aria-expanded="${playlistOpen}">
                    ${AUDIO_ICONS.list}
                  </button>
                ` : ''}
              </div>
            ` : ''}
          </div>

          ${ui.showProgress ? `
            <div class="ext-audio-progress-row">
              ${ui.showTime ? '<span class="ext-audio-time" id="time-curr">0:00</span>' : ''}
              <div class="ext-audio-progress-wrap" id="progress-wrap" role="slider" aria-label="Track progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
                <div class="ext-audio-progress-track">
                  <div class="ext-audio-progress-fill" id="progress-fill"></div>
                  <div class="ext-audio-progress-thumb" id="progress-thumb"></div>
                </div>
              </div>
              ${ui.showTime ? '<span class="ext-audio-time" id="time-dur">0:00</span>' : ''}
            </div>
          ` : ''}

          <div class="ext-audio-controls-bar">
            <div class="ext-audio-controls-side">
              ${ui.showSkip ? `
                <button type="button" class="ext-audio-btn" id="skip-back" title="Back 15s">
                  ${AUDIO_ICONS.skipBack15}
                </button>
                <button type="button" class="ext-audio-btn" id="skip-fwd" title="Forward 15s">
                  ${AUDIO_ICONS.skipFwd15}
                </button>
              ` : ''}
              ${ui.showShuffle ? `
                <button type="button" class="ext-audio-btn" id="shuffle-btn" title="Shuffle" aria-pressed="false">
                  ${AUDIO_ICONS.shuffle}
                </button>
              ` : ''}
              ${ui.showRepeat ? `
                <button type="button" class="ext-audio-btn" id="repeat-btn" title="Repeat" aria-pressed="false">
                  ${AUDIO_ICONS.repeat}
                </button>
              ` : ''}
            </div>

            <div class="ext-audio-controls-center">
              ${ui.showPrevNext ? `
                <button type="button" class="ext-audio-btn" id="prev" title="Previous">
                  ${AUDIO_ICONS.prev}
                </button>
              ` : ''}
              <button type="button" class="ext-audio-btn play-main" id="play" title="Play / Pause" aria-label="Play">
                ${AUDIO_ICONS.play}
              </button>
              ${ui.showPrevNext ? `
                <button type="button" class="ext-audio-btn" id="next" title="Next">
                  ${AUDIO_ICONS.next}
                </button>
              ` : ''}
            </div>

            <div class="ext-audio-volume-wrap">
              ${ui.showVolume ? `
                <button type="button" class="ext-audio-btn" id="mute-btn" title="Mute (M)" aria-label="Mute">
                  ${AUDIO_ICONS.volumeHigh}
                </button>
                <div class="ext-audio-volume-slider" id="volume-slider" role="slider" aria-label="Volume" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(this.audio.volume * 100)}" tabindex="0">
                  <div class="ext-audio-volume-track">
                    <div class="ext-audio-volume-fill" id="volume-fill" style="width: ${Math.round(this.audio.volume * 100)}%;"></div>
                    <div class="ext-audio-volume-thumb" id="volume-thumb" style="left: ${Math.round(this.audio.volume * 100)}%;"></div>
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      </div>

      ${ui.showNotes ? '<div class="ext-audio-notes" id="episode-notes"></div>' : ''}

      ${ui.showPlaylist ? `
        <div class="ext-audio-playlist ${playlistOpen ? 'open' : ''}" id="playlist-drawer">
          ${this.playlist.map((t, i) => `
            <button type="button" class="ext-audio-track-row ${i === this.currentIndex ? 'active' : ''}" data-index="${i}">
              ${t.coverUrl ? `<img class="ext-audio-track-thumb" src="${this.escapeHtml(t.coverUrl)}" alt="" loading="lazy" />` : `<span class="ext-audio-track-index">${i + 1}</span>`}
              <span class="ext-audio-track-info">
                <span class="ext-audio-track-title">${this.escapeHtml(t.title)}</span>
                <span class="ext-audio-track-artist">${this.escapeHtml(t.pubDate ? `${t.artist} - ${t.pubDate}` : t.artist)}</span>
              </span>
              ${t.duration ? `<span class="ext-audio-track-dur">${this.formatTime(t.duration)}</span>` : ''}
            </button>
          `).join('')}
        </div>
      ` : ''}
    `;

    this.bindEvents();
    this.updateProgressUI();
  }

  private bindEvents(): void {
    const playBtn = this.container.querySelector('#play');
    const prevBtn = this.container.querySelector('#prev');
    const nextBtn = this.container.querySelector('#next');
    const skipBack = this.container.querySelector('#skip-back');
    const skipFwd = this.container.querySelector('#skip-fwd');
    const shuffleBtn = this.container.querySelector<HTMLElement>('#shuffle-btn');
    const repeatBtn = this.container.querySelector<HTMLElement>('#repeat-btn');
    const speedBtn = this.container.querySelector('#speed-btn');
    const muteBtn = this.container.querySelector('#mute-btn');
    const volumeSlider = this.container.querySelector<HTMLElement>('#volume-slider');
    const playlistBtn = this.container.querySelector('#playlist-btn');
    const playlistDrawer = this.container.querySelector('#playlist-drawer');
    const progressWrap = this.container.querySelector<HTMLElement>('#progress-wrap');

    playBtn?.addEventListener('click', () => this.togglePlay());
    prevBtn?.addEventListener('click', () => this.prev());
    nextBtn?.addEventListener('click', () => this.next());
    skipBack?.addEventListener('click', () => this.seekBy(-15));
    skipFwd?.addEventListener('click', () => this.seekBy(15));
    speedBtn?.addEventListener('click', () => this.cyclePlaybackRate());
    muteBtn?.addEventListener('click', () => this.toggleMute());

    shuffleBtn?.addEventListener('click', () => {
      this.isShuffle = !this.isShuffle;
      shuffleBtn.classList.toggle('is-active', this.isShuffle);
      shuffleBtn.setAttribute('aria-pressed', String(this.isShuffle));
    });

    repeatBtn?.addEventListener('click', () => {
      const order: RepeatMode[] = ['off', 'all', 'one'];
      this.repeatMode = order[(order.indexOf(this.repeatMode) + 1) % order.length];
      repeatBtn.classList.toggle('is-active', this.repeatMode !== 'off');
      repeatBtn.setAttribute('aria-pressed', String(this.repeatMode !== 'off'));
      repeatBtn.innerHTML = this.repeatMode === 'one' ? AUDIO_ICONS.repeatOne : AUDIO_ICONS.repeat;
      repeatBtn.title = this.repeatMode === 'one' ? 'Repeat track' : this.repeatMode === 'all' ? 'Repeat playlist' : 'Repeat off';
    });

    if (volumeSlider) {
      let volScrub = false;
      const setVolumeFromPointer = (clientX: number) => {
        const rect = volumeSlider.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        this.audio.volume = ratio;
        if (ratio > 0 && this.audio.muted) {
          this.audio.muted = false;
        }
        this.updateVolumeIcon();
      };

      volumeSlider.addEventListener('pointerdown', (e) => {
        volScrub = true;
        volumeSlider.classList.add('scrubbing');
        volumeSlider.setPointerCapture(e.pointerId);
        setVolumeFromPointer(e.clientX);
      });
      volumeSlider.addEventListener('pointermove', (e) => {
        if (volScrub) setVolumeFromPointer(e.clientX);
      });
      volumeSlider.addEventListener('pointerup', (e) => {
        if (volScrub) {
          volScrub = false;
          volumeSlider.classList.remove('scrubbing');
          volumeSlider.releasePointerCapture(e.pointerId);
        }
      });
    }

    if (playlistBtn && playlistDrawer) {
      playlistBtn.addEventListener('click', () => {
        const isOpen = playlistDrawer.classList.toggle('open');
        playlistBtn.classList.toggle('is-active', isOpen);
        playlistBtn.setAttribute('aria-expanded', String(isOpen));
      });
    }

    playlistDrawer?.addEventListener('click', (e) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>('.ext-audio-track-row');
      if (!row) return;
      const idx = Number(row.dataset.index);
      if (!Number.isNaN(idx)) {
        this.loadTrack(idx, true);
      }
    });

    const seekFromPointer = (clientX: number) => {
      if (!progressWrap) return;
      const rect = progressWrap.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      if (this.audio.duration && Number.isFinite(this.audio.duration)) {
        this.audio.currentTime = ratio * this.audio.duration;
        this.updateProgressUI();
      }
    };

    if (progressWrap) {
      progressWrap.addEventListener('pointerdown', (e) => {
        this.isScrubbing = true;
        progressWrap.classList.add('scrubbing');
        progressWrap.setPointerCapture(e.pointerId);
        seekFromPointer(e.clientX);
      });

      progressWrap.addEventListener('pointermove', (e) => {
        if (this.isScrubbing) {
          seekFromPointer(e.clientX);
        }
      });

      progressWrap.addEventListener('pointerup', (e) => {
        if (this.isScrubbing) {
          this.isScrubbing = false;
          progressWrap.classList.remove('scrubbing');
          progressWrap.releasePointerCapture(e.pointerId);
        }
      });
    }

    this.container.removeEventListener('keydown', this.handleKeydown);
    this.container.addEventListener('keydown', this.handleKeydown);

    this.audio.onloadedmetadata = () => {
      const dur = this.container.querySelector('#time-dur');
      if (dur && this.audio.duration && Number.isFinite(this.audio.duration)) {
        dur.textContent = this.formatTime(this.audio.duration);
      }
    };

    this.audio.onloadstart = () => this.setStatus('Loading');
    this.audio.oncanplay = () => this.setStatus('');
    this.audio.ontimeupdate = () => this.updateProgressUI();

    this.audio.onended = () => {
      if (this.repeatMode === 'one') {
        this.audio.currentTime = 0;
        this.play();
      } else if (this.repeatMode === 'all' || this.currentIndex < this.playlist.length - 1 || this.isShuffle) {
        this.next();
      } else {
        this.pause();
      }
    };

    this.audio.onerror = () => {
      this.setStatus('Playback error', true);
      this.pause();
    };
  }

  private updateProgressUI(): void {
    const curr = this.container.querySelector('#time-curr');
    const dur = this.container.querySelector('#time-dur');
    const fill = this.container.querySelector<HTMLElement>('#progress-fill');
    const thumb = this.container.querySelector<HTMLElement>('#progress-thumb');
    const wrap = this.container.querySelector('#progress-wrap');

    if (curr) curr.textContent = this.formatTime(this.audio.currentTime);
    if (dur && this.audio.duration && Number.isFinite(this.audio.duration)) {
      dur.textContent = this.formatTime(this.audio.duration);
    }

    const pct = this.audio.duration && Number.isFinite(this.audio.duration)
      ? Math.max(0, Math.min(100, (this.audio.currentTime / this.audio.duration) * 100))
      : 0;

    if (fill) fill.style.width = `${pct}%`;
    if (thumb) thumb.style.left = `${pct}%`;
    wrap?.setAttribute('aria-valuenow', String(Math.round(pct)));
  }

  private extractAmbientColor(coverUrl?: string, seedText: string = ''): void {
    if (this.options.ambient === false) return;

    const applyRgb = (r: number, g: number, b: number) => {
      this.ambientRgb = `${r}, ${g}, ${b}`;
      this.container.style.setProperty('--ext-audio-ambient-rgb', this.ambientRgb);
    };

    const fallbackFromSeed = () => {
      let hash = 0;
      const src = coverUrl || seedText;
      for (let i = 0; i < src.length; i++) {
        hash = (hash * 31 + src.charCodeAt(i)) | 0;
      }
      const palette = [
        [96, 165, 250],
        [52, 211, 153],
        [192, 132, 252],
        [251, 146, 60],
        [244, 114, 182]
      ];
      const pick = palette[Math.abs(hash) % palette.length];
      applyRgb(pick[0], pick[1], pick[2]);
    };

    if (!coverUrl) {
      fallbackFromSeed();
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 16;
        c.height = 16;
        const ctx = c.getContext('2d');
        if (!ctx) return fallbackFromSeed();
        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        let r = 0, g = 0, b = 0, count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const lum = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
          if (lum > 24 && lum < 235) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count++;
          }
        }
        if (count === 0) return fallbackFromSeed();
        applyRgb(
          Math.min(255, Math.round((r / count) * 1.15)),
          Math.min(255, Math.round((g / count) * 1.15)),
          Math.min(255, Math.round((b / count) * 1.15))
        );
      } catch {
        fallbackFromSeed();
      }
    };
    img.onerror = fallbackFromSeed;
    img.src = coverUrl;
  }

  public loadTrack(index: number, autoPlay: boolean = this.isPlaying): void {
    if (index < 0 || index >= this.playlist.length) return;
    this.currentIndex = index;
    const track = this.playlist[index];

    this.audio.src = track.src;
    this.audio.playbackRate = this.playbackRates[this.rateIndex];

    const titleEl = this.container.querySelector('#title');
    const artistEl = this.container.querySelector('#artist');
    const coverMedia = this.container.querySelector('#cover-media');
    const currEl = this.container.querySelector('#time-curr');
    const durEl = this.container.querySelector('#time-dur');
    const notesEl = this.container.querySelector<HTMLElement>('#episode-notes');

    if (titleEl) titleEl.textContent = track.title;
    if (artistEl) {
      const parts = [track.artist];
      if (track.album) parts.push(track.album);
      if (track.pubDate) parts.push(track.pubDate);
      artistEl.textContent = parts.join(' - ');
    }
    if (currEl) currEl.textContent = '0:00';
    if (durEl) durEl.textContent = track.duration ? this.formatTime(track.duration) : '0:00';

    if (coverMedia) {
      if (track.coverUrl) {
        coverMedia.innerHTML = `<img class="ext-audio-cover" src="${this.escapeHtml(track.coverUrl)}" alt="${this.escapeHtml(track.title)}" />`;
      } else {
        coverMedia.innerHTML = `<span class="ext-audio-cover-fallback">${AUDIO_ICONS.music}</span>`;
      }
    }

    if (notesEl) {
      notesEl.classList.remove('expanded', 'is-clamped');
      if (this.options.variant === 'podcast' && track.description) {
        notesEl.innerHTML = `
          ${track.pubDate ? `<div class="ext-audio-notes-date">${this.escapeHtml(track.pubDate)}</div>` : ''}
          <div class="ext-audio-notes-body-wrap">
            <div class="ext-audio-notes-body" id="notes-body">${this.escapeHtml(track.description)}</div>
          </div>
          <div class="ext-audio-notes-footer">
            <button type="button" class="ext-audio-notes-toggle" id="notes-toggle">More</button>
          </div>
        `;
        notesEl.classList.add('visible');

        const bodyEl = notesEl.querySelector<HTMLElement>('#notes-body');
        const toggleBtn = notesEl.querySelector<HTMLElement>('#notes-toggle');
        if (bodyEl && toggleBtn) {
          requestAnimationFrame(() => {
            if (bodyEl.scrollHeight > bodyEl.clientHeight + 2) {
              notesEl.classList.add('is-clamped');
            }
          });
          toggleBtn.addEventListener('click', () => {
            const expanded = notesEl.classList.toggle('expanded');
            toggleBtn.textContent = expanded ? 'Less' : 'More';
          });
        }
      } else {
        notesEl.classList.remove('visible');
      }
    }

    this.container.querySelectorAll('.ext-audio-track-row').forEach((row, i) => {
      row.classList.toggle('active', i === index);
    });

    this.extractAmbientColor(track.coverUrl, track.title);
    this.updateProgressUI();
    if (autoPlay) {
      this.play();
    }
  }

  public async play(): Promise<void> {
    try {
      await this.audio.play();
      this.isPlaying = true;
      const playBtn = this.container.querySelector('#play');
      if (playBtn) {
        playBtn.innerHTML = AUDIO_ICONS.pause;
        playBtn.setAttribute('aria-label', 'Pause');
      }
    } catch {
      this.setStatus('Playback blocked', true);
    }
  }

  public pause(): void {
    this.audio.pause();
    this.isPlaying = false;
    const playBtn = this.container.querySelector('#play');
    if (playBtn) {
      playBtn.innerHTML = AUDIO_ICONS.play;
      playBtn.setAttribute('aria-label', 'Play');
    }
  }

  public togglePlay(): void {
    if (this.audio.paused) {
      this.play();
    } else {
      this.pause();
    }
  }

  public seekBy(seconds: number): void {
    if (!this.audio.duration || !Number.isFinite(this.audio.duration)) return;
    this.audio.currentTime = Math.max(0, Math.min(this.audio.duration, this.audio.currentTime + seconds));
    this.updateProgressUI();
  }

  public toggleMute(): void {
    this.audio.muted = !this.audio.muted;
    this.updateVolumeIcon();
  }

  private updateVolumeIcon(): void {
    const muteBtn = this.container.querySelector('#mute-btn');
    const slider = this.container.querySelector<HTMLElement>('#volume-slider');
    const fill = this.container.querySelector<HTMLElement>('#volume-fill');
    const thumb = this.container.querySelector<HTMLElement>('#volume-thumb');
    const muted = this.audio.muted || this.audio.volume === 0;
    const pct = muted ? 0 : Math.round(this.audio.volume * 100);
    if (muteBtn) {
      muteBtn.innerHTML = muted
        ? AUDIO_ICONS.volumeMute
        : this.audio.volume < 0.45
          ? AUDIO_ICONS.volumeLow
          : AUDIO_ICONS.volumeHigh;
    }
    if (fill) fill.style.width = `${pct}%`;
    if (thumb) thumb.style.left = `${pct}%`;
    slider?.setAttribute('aria-valuenow', String(pct));
  }

  private cyclePlaybackRate(): void {
    this.rateIndex = (this.rateIndex + 1) % this.playbackRates.length;
    const rate = this.playbackRates[this.rateIndex];
    this.audio.playbackRate = rate;
    const speedBtn = this.container.querySelector('#speed-btn');
    if (speedBtn) {
      speedBtn.textContent = `${rate}x`;
    }
  }

  public next(): void {
    const total = this.playlist.length;
    if (total === 0) return;
    if (this.isShuffle && total > 1) {
      let nextIdx = this.currentIndex;
      while (nextIdx === this.currentIndex) {
        nextIdx = Math.floor(Math.random() * total);
      }
      this.loadTrack(nextIdx, true);
      return;
    }
    this.loadTrack((this.currentIndex + 1) % total, true);
  }

  public prev(): void {
    if (this.audio.currentTime > 3) {
      this.audio.currentTime = 0;
      return;
    }
    const total = this.playlist.length;
    if (total === 0) return;
    this.loadTrack((this.currentIndex - 1 + total) % total, true);
  }

  private setStatus(msg: string, isError: boolean = false): void {
    const overlay = this.container.querySelector('#cover-overlay');
    const msgEl = this.container.querySelector('#cover-msg');
    if (!overlay) return;
    if (!msg) {
      overlay.classList.remove('active', 'error');
      if (msgEl) msgEl.textContent = '';
      return;
    }
    overlay.classList.add('active');
    overlay.classList.toggle('error', isError);
    if (msgEl) msgEl.textContent = msg;
  }

  private formatTime(secs: number): string {
    if (!Number.isFinite(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  private decodeHtmlEntities(str: string): string {
    if (typeof document === 'undefined') return str;
    const txt = document.createElement('textarea');
    txt.innerHTML = str;
    return txt.value;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  public destroy(): void {
    this.pause();
    this.container.removeEventListener('keydown', this.handleKeydown);
    this.audio.src = '';
    this.container.innerHTML = '';
  }
}

if (typeof window !== 'undefined') {
  (window as unknown as { ExtAudio: typeof ExtAudio }).ExtAudio = ExtAudio;
}
