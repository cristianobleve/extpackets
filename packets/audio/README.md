# @cristianobleve/audio

<p align="center">
  <img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-audio.png" alt="ExtPackets Audio (@cristianobleve/audio): Hear clearly. Shape the sound." width="100%" /><br />
  <a href="https://extpackets.cristianobleve.com"><img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-credits-footer.png" alt="Part of ExtPackets by Cristiano Bleve" width="100%" /></a>
</p>

Modular HTML5 audio player with real-time Web Audio waveform visualization, playlist queue, RSS/podcast XML parsing, playback speed control, and adaptive ambient color extraction.

Part of the [extpackets](https://github.com/cristianobleve/extpackets) suite.

## Installation

```bash
npm install @cristianobleve/audio
```

### CDN / Script Tag

```html
<div id="audio-container"></div>
<script src="https://cdn.cristianobleve.com/packets/audio/latest/ext-audio.min.js"></script>
<script>
  new ExtAudio({
    target: '#audio-container',
    theme: 'monochrome',
    variant: 'standard',
    ambient: true,
    showPlaylist: true,
    playlist: [
      {
        id: 1,
        title: 'Morning Signal',
        artist: 'ExtPackets Studio',
        coverUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=900&q=80',
        src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      }
    ]
  });
</script>
```

### ES Modules / TypeScript

```typescript
import { ExtAudio } from '@cristianobleve/audio';

const player = new ExtAudio({
  target: '#audio-container',
  theme: 'monochrome',
  variant: 'podcast',
  playlist: [
    {
      id: 'ep-01',
      title: 'Episode 1',
      artist: 'Studio Podcast',
      src: '/audio/episode-01.mp3'
    }
  ]
});
```

## Options

| Option | Type | Default | Description |
|---|---|---|---|
| `target` | `string \| HTMLElement` | required | Selector or container element |
| `playlist` | `AudioTrack[]` | `[]` | Initial list of audio tracks |
| `rssUrl` | `string` | `undefined` | Remote RSS podcast feed URL |
| `rssXml` | `string` | `undefined` | Raw RSS XML string |
| `autoplay` | `boolean` | `false` | Start playback automatically when permitted |
| `theme` | `'monochrome' \| 'obsidian' \| 'cinema' \| 'nordic' \| 'shadcn' \| string` | `'monochrome'` | Built-in or custom theme identifier |
| `variant` | `'compact' \| 'standard' \| 'large' \| 'podcast' \| 'vertical' \| 'banner' \| 'square'` | `'standard'` | Layout variant |
| `ambient` | `boolean` | `false` | Extract ambient tint from cover artwork |
| `volume` | `number` | `1` | Initial volume (`0` to `1`) |
| `showPlaylist` | `boolean` | `false` | Show playlist drawer by default |
| `ui` | `AudioUIOptions` | `{}` | Granular toggles for cover, artist, speed, shuffle, repeat, skip, volume, notes |

## Methods

- `play(): Promise<void>`
- `pause(): void`
- `togglePlay(): void`
- `next(): void` / `prev(): void`
- `loadTrack(index: number, autoPlay?: boolean): void`
- `seekBy(seconds: number): void`
- `toggleMute(): void`
- `loadRss(url: string): Promise<void>`
- `loadRssXml(xmlText: string): void`

## License

MIT © [Cristiano Bleve](https://cristianobleve.com)
