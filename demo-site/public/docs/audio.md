# ExtAudio (`@cristianobleve/audio`)

> Audio player with Web Audio waveform visualizer, playlist queue, RSS/podcast parsing, and speed control.

## Installation

```bash
npm install @cristianobleve/audio
```

## ES Modules / TypeScript

```typescript
import { ExtAudio } from '@cristianobleve/audio';

const audio = new ExtAudio({
  target: '#audio-container',
  theme: 'monochrome',
  variant: 'standard',
  ambient: true,
  showPlaylist: true,
  playlist: [
    { id: 1, title: 'The Odyssey', artist: 'ExtPackets', src: '/audio/odyssey.mp3' }
  ]
});
```

## CDN / HTML

```html
<div id="audio-container"></div>
<script src="https://cdn.cristianobleve.com/packets/audio/latest/ext-audio.min.js"></script>
<script>
  new ExtAudio({
    target: '#audio-container',
    variant: 'podcast',
    rssUrl: 'https://example.com/feed.xml'
  });
</script>
```

## Options & Attributes

| Name | Type | Default | Description |
|---|---|---|---|
| `target` | `string \| HTMLElement` | `required` | Selector or container element. |
| `playlist` | `AudioTrack[]` | `[]` | Array of { id, title, artist, album, coverUrl, duration, pubDate, description, src }. |
| `rssUrl` | `string` | `undefined` | Remote RSS podcast feed URL to parse automatically. |
| `rssXml` | `string` | `undefined` | Raw RSS XML string to parse. |
| `variant` | `'compact' \| 'standard' \| 'large' \| 'podcast' \| 'vertical' \| 'banner' \| 'square'` | `'standard'` | Responsive player layout variant. |
| `theme` | `'monochrome' \| 'obsidian' \| 'cinema' \| 'nordic' \| 'shadcn' \| string` | `'monochrome'` | Visual theme token preset. |
| `autoplay` | `boolean` | `false` | Autoplay first track when permitted. |
| `ambient` | `boolean` | `false` | Extract dominant color from coverUrl for ambient tint. |
| `volume` | `number` | `1` | Initial volume (0.0 to 1.0). |
| `showPlaylist` | `boolean` | `false` | Expand playlist panel on mount. |
| `cors` | `boolean` | `false` | Enable crossOrigin="anonymous" for Web Audio spectrum. |
| `ui` | `AudioUIOptions` | `{}` | Granular visibility toggles for controls and metadata. |

## AudioUIOptions (ui.*)

Toggle individual interface elements inside ExtAudio.

| Name | Type | Default | Description |
|---|---|---|---|
| `ui.showCover / showArtist / showNotes` | `boolean` | `true` | Show album artwork, artist name, and podcast episode notes. |
| `ui.showProgress / showTime / showSpeed` | `boolean` | `true` | Show waveform/progress bar, timestamps, and speed rate button. |
| `ui.showShuffle / showRepeat / showSkip` | `boolean` | `true` | Show shuffle, repeat (off/all/one), and 15s skip buttons. |
| `ui.showPrevNext / showVolume / showPlaylistToggle` | `boolean` | `true` | Show track navigation, volume slider, and playlist button. |

## Methods & API

| Name | Type | Default | Description |
|---|---|---|---|
| `play() / pause() / togglePlay()` | `void \| Promise` | `-` | Control audio playback. |
| `next() / prev()` | `void` | `-` | Skip to next or previous track in playlist. |
| `loadTrack(index, autoPlay?)` | `void` | `-` | Load a specific track by index. |
| `seekBy(seconds)` | `void` | `-` | Seek forward or backward by N seconds. |
| `loadRss(url) / loadRssXml(xml)` | `Promise<void> \| void` | `-` | Populate playlist dynamically from RSS podcast feed. |
