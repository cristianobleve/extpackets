# ExtPlayer (`@cristianobleve/player`)

> HTML5 video engine for MP4, WebM, HLS, DASH, YouTube, Vimeo, and Widevine/FairPlay DRM.

## Installation

```bash
npm install @cristianobleve/player
```

## ES Modules / TypeScript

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

## CDN / HTML

```html
<link rel="stylesheet" href="https://cdn.cristianobleve.com/packets/player/latest/ext-player.css" />
<script src="https://cdn.cristianobleve.com/packets/player/latest/ext-player.min.js"></script>
<div id="video-container"></div>
<script>
  new ExtPlayer('#video-container', {
    src: '/media/video.mp4',
    theme: 'monochrome'
  });
</script>
```

## Options & Attributes

| Name | Type | Default | Description |
|---|---|---|---|
| `target` | `string \| HTMLElement` | `required` | Target selector or DOM element. |
| `src` | `string` | `undefined` | MP4, WebM, HLS (.m3u8), DASH (.mpd), YouTube, Vimeo, or audio URL. |
| `preset` | `'video' \| 'audio' \| 'background' \| 'live-video' \| 'live-audio'` | `'video'` | Layout and behavior preset. |
| `themeColor` | `string` | `'#ffffff'` | Primary accent color for player controls. |
| `aspectRatio` | `string` | `'16/9'` | Explicit CSS aspect-ratio (e.g. 16/9, 9/16, 21/9, auto). |
| `allowPause` | `boolean` | `true` | Lock playback so users cannot pause via click, button, or keyboard when false. |
| `allowSeek` | `boolean` | `true` | Allow or block seeking along the timeline, API, and shortcuts. |
| `allowForward` | `boolean` | `true` | Allow seeking forward past the current playback position. |
| `allowRewind` | `boolean` | `true` | Allow seeking backward before the current playback position. |
| `skipSeconds` | `number` | `10` | Step in seconds used by skipForward(), skipBackward(), and J/L keys. |
| `startTime` | `number` | `0` | Virtual clip start time in seconds. |
| `endTime` | `number` | `0` | Virtual clip end time in seconds (0 = full duration). |
| `maxDuration` | `number` | `0` | Optional cap on playable duration from startTime (0 = unlimited). |
| `playbackRate` | `number` | `1` | Initial playback speed. |
| `allowPlaybackRateChange` | `boolean` | `true` | Allow changing playback speed via shortcuts. |
| `fullscreenMode` | `'all' \| 'button' \| 'dblclick' \| 'none'` | `'all'` | Control how fullscreen can be triggered. Set none to block button, double-click, F shortcut, and API entry. |
| `poster` | `string` | `undefined` | Custom poster image URL. |
| `autoPoster` | `boolean` | `true` | Automatically extract a poster frame from the video. |
| `posterTime` | `number` | `1.5` | Timestamp in seconds for autoPoster capture. |
| `thumbsVttUrl` | `string` | `undefined` | WebVTT sprite URL for timeline hover thumbnails. |
| `autoplay` | `boolean \| 'muted' \| 'play' \| 'auto'` | `false` | Autoplay behavior. |
| `loop` | `boolean` | `false` | Repeat playback continuously. |
| `muted` | `boolean` | `false` | Start muted. |
| `volume` | `number` | `1` | Initial volume (0.0 to 1.0). |
| `showControls` | `boolean` | `true` | Show or hide the control bar. |
| `showTitle` | `boolean` | `true` | Show or hide the top title bar. |
| `showTime` | `boolean` | `true` | Show or hide time display. |
| `showLoopBtn` | `boolean` | `false` | Show loop toggle button in controls. |
| `showUnmuteBanner` | `boolean` | `true` | Show unmute prompt on muted autoplay. |
| `ambientGlow` | `boolean` | `false` | Enable ambient glow backdrop around container. |
| `controls` | `boolean \| string[]` | `true` | Subset of control buttons or boolean toggle. |
| `qualities` | `QualityLevel[]` | `[]` | Manual quality levels ({ id, label, height, bitrate, src }). |
| `preload` | `'auto' \| 'metadata' \| 'none'` | `'metadata'` | HTML5 video preload hint. |
| `protectSource` | `boolean` | `true` | Disable context menu, drag, download, and Ctrl+S. |
| `drm` | `DRMOptions` | `undefined` | Widevine, FairPlay, PlayReady, and ClearKey EME configuration. |

## Methods & API

| Name | Type | Default | Description |
|---|---|---|---|
| `play() / pause() / togglePlay()` | `void \| Promise` | `-` | Control playback state (respects allowPause). |
| `skip(seconds) / skipForward() / skipBackward()` | `void` | `-` | Relative jump clamped to range and allowSeek/allowForward/allowRewind. |
| `setRange(startTime?, endTime?)` | `void` | `-` | Update virtual clip start and end without reloading the source. |
| `setAllowPause(allowed) / setAllowSeek(allowed)` | `void` | `-` | Lock or unlock pause and seek dynamically at runtime. |
| `setFullscreenMode(mode)` | `void` | `-` | Switch fullscreen trigger policy at runtime (all, button, dblclick, none). |
| `loadSource(src)` | `void` | `-` | Switch active video/stream source at runtime. |
| `destroy()` | `void` | `-` | Tear down DOM, listeners, and active media engines. |
