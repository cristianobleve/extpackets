# @cristianobleve/player

<p align="center">
  <img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-player.png" alt="ExtPackets Player (@cristianobleve/player): Play anything. Scale everywhere." width="100%" /><br />
  <a href="https://extpackets.cristianobleve.com"><img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-credits-footer.png" alt="Part of ExtPackets by Cristiano Bleve" width="100%" /></a>
</p>

HTML5, HLS, DASH, and EME/DRM media player engine with adaptive streaming, multi-provider resolution, custom themes, and auto-poster frame extraction.

[![npm version](https://img.shields.io/npm/v/@cristianobleve/player.svg?style=flat-square)](https://www.npmjs.com/package/@cristianobleve/player)
[![license](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)](./LICENSE)

Documentation: [extpackets.cristianobleve.com/docs](https://extpackets.cristianobleve.com/docs) | Markdown Reference: [player.md](https://extpackets.cristianobleve.com/docs/player.md)

## Features

- **SmartMediaEngine**: Routes MP4, WebM, HLS (`.m3u8`), DASH (`.mpd`), YouTube, Vimeo, Dailymotion, Twitch, Google Drive, Dropbox, and direct cloud URLs through one unified API.
- **Presets & Themes**: Supports `video`, `audio`, `background`, `live-video`, and `live-audio` presets, plus `monochrome`, `obsidian`, `cinema`, `nordic`, and `v10` skins with custom `themeColor` and `fontFamily` overrides.
- **Adaptive HLS & DASH**: Built-in `HLS.js` and optional `shaka-player` integration with manual and automatic quality level switching.
- **Auto-Poster Frame Extraction**: Captures a preview frame automatically when no `poster` image is provided.
- **Smart Autoplay Handler**: Falls back to muted playback with an interactive unmute banner when browser autoplay policies block unmuted playback.
- **DRM & Content Protection**: Widevine, FairPlay, and PlayReady EME hooks, plus `protectSource` surface guards (disables right-click, drag, download controls, and save shortcuts).
- **Container Query Layout**: Controls scale smoothly across any container width from 320px mobile viewports to 4K displays.

## Installation

### ES Modules / TypeScript

```bash
npm install @cristianobleve/player
```

```typescript
import { PlayerCore } from '@cristianobleve/player';
import '@cristianobleve/player/css';

const player = new PlayerCore('#video-container', {
  src: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  title: 'Adaptive HLS Stream',
  theme: 'monochrome',
  preset: 'video',
  autoPoster: true,
  protectSource: true
});
```

### CDN / HTML

```html
<link rel="stylesheet" href="https://cdn.cristianobleve.com/packets/player/latest/ext-player.css" />
<script src="https://cdn.cristianobleve.com/packets/player/latest/ext-player.min.js"></script>

<div id="player-target"></div>

<script>
  new ExtPlayer('#player-target', {
    src: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
    title: 'Sintel Trailer',
    theme: 'monochrome'
  });
</script>
```

## Examples

### Direct MP4 with Auto-Poster

```typescript
import { PlayerCore } from '@cristianobleve/player';
import '@cristianobleve/player/css';

const player = new PlayerCore('#video', {
  src: 'https://vjs.zencdn.net/v/oceans.mp4',
  title: 'Oceans Wildlife',
  autoPoster: true,
  posterTime: 2.0,
  theme: 'monochrome'
});
```

### Background Ambient Loop

```typescript
const heroVideo = new PlayerCore('#hero-bg', {
  src: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
  preset: 'background',
  showControls: false,
  autoplay: 'muted',
  loop: true,
  muted: true
});
```

### YouTube / Vimeo Embed

```typescript
const embed = new PlayerCore('#embed-container', {
  src: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
  title: 'Big Buck Bunny'
});
```

## Methods & Events

```typescript
// Playback controls
player.play();
player.pause();
player.togglePlay();
player.seek(30);
player.setVolume(0.8);
player.setMuted(true);
player.toggleMute();
player.setLoop(true);
player.setPlaybackRate(1.25);

// Runtime switching
player.setTheme('cinema');
player.setQuality(720);
player.loadSource('https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8');

// Cleanup
player.destroy();

// Events
player.on('play', () => console.log('Playback started'));
player.on('pause', () => console.log('Playback paused'));
player.on('ended', () => console.log('Playback completed'));
player.on('timeupdate', ({ currentTime, duration }) => {
  console.log(`${currentTime} / ${duration}`);
});
```

## Options Reference

| Option | Type | Default | Description |
|---|---|---|---|
| `target` | `string \| HTMLElement` | *(required)* | Selector or DOM container element. |
| `src` | `string` | `undefined` | Video or audio source URL (MP4, WebM, HLS `.m3u8`, DASH `.mpd`, YouTube, Vimeo, Cloud links). |
| `preset` | `'video' \| 'audio' \| 'background' \| 'live-video' \| 'live-audio'` | `'video'` | Layout and behavior preset. |
| `theme` | `'monochrome' \| 'obsidian' \| 'cinema' \| 'nordic' \| 'v10' \| string` | `'monochrome'` | Built-in skin or custom theme name. |
| `themeColor` | `string` | `'#3b82f6'` | Primary accent color for player controls. |
| `aspectRatio` | `string` | `'16/9'` | Explicit CSS `aspect-ratio` (e.g. `16/9`, `9/16`, `4/3`, `auto`). |
| `poster` | `string` | `undefined` | Custom poster image URL. |
| `autoPoster` | `boolean` | `true` | Automatically extract a poster frame from the video if `poster` is omitted. |
| `posterTime` | `number` | `1.5` | Timestamp in seconds used for `autoPoster` capture. |
| `thumbsVttUrl` | `string` | `undefined` | WebVTT sprite URL for timeline hover thumbnails. |
| `title` | `string` | `undefined` | Title overlay displayed in the top bar. |
| `showTitle` | `boolean` | `true` | Show or hide the top header title bar. |
| `showControls` | `boolean` | `true` | Show or hide the control toolbar. |
| `showTime` | `boolean` | `true` | Show or hide the time display. |
| `ambientGlow` | `boolean` | `false` | Render an ambient glow backdrop behind the player. |
| `autoplay` | `boolean \| 'muted' \| 'play' \| 'auto'` | `false` | Autoplay behavior with muted fallback. |
| `loop` | `boolean` | `false` | Loop playback continuously. |
| `muted` | `boolean` | `false` | Start playback muted. |
| `volume` | `number` | `1.0` | Initial volume level (`0.0` to `1.0`). |
| `qualities` | `QualityLevel[]` | `undefined` | Manual multi-bitrate quality options. |
| `drm` | `DRMOptions` | `undefined` | Widevine, FairPlay, or PlayReady EME configuration (see [DRM Guide](https://extpackets.cristianobleve.com/docs/drm-guide.md)). |
| `protectSource` | `boolean` | `true` | Disable right-click, drag, download controls, and `Ctrl+S` on the media surface. |

## License

MIT - [Cristiano Bleve](https://github.com/cristianobleve)
