<p align="center">
  <a href="https://extpackets.cristianobleve.com" target="_blank">
    <img alt="ExtPackets: Every media tool, one suite. Modular from day one." src="https://cdn.cristianobleve.com/images/projects/extpackets/seo.png" width="100%">
  </a>
</p>

# extpackets

Modular TypeScript media and document libraries by Cristiano Bleve.

[Live Showcase & Docs](https://extpackets.cristianobleve.com/docs) | [llms.txt](https://extpackets.cristianobleve.com/llms.txt) | [llms-full.txt](https://extpackets.cristianobleve.com/llms-full.txt)

## Suite Packages

| Package | Description | Version | NPM |
|---|---|---|---|
| [`@cristianobleve/player`](./packets/player) | HTML5, HLS, DASH, YouTube, Vimeo, and Widevine/FairPlay DRM video player | `1.0.20` | [![npm](https://img.shields.io/npm/v/@cristianobleve/player.svg?style=flat-square)](https://www.npmjs.com/package/@cristianobleve/player) |
| [`@cristianobleve/audio`](./packets/audio) | Web Audio waveform player with playlists, repeat/shuffle, and theme presets | `1.0.2` | [![npm](https://img.shields.io/npm/v/@cristianobleve/audio.svg?style=flat-square)](https://www.npmjs.com/package/@cristianobleve/audio) |
| [`@cristianobleve/lightbox`](./packets/lightbox) | Image and video gallery viewer with pinch-zoom, pan, rotation, and DRM guard | `1.0.2` | [![npm](https://img.shields.io/npm/v/@cristianobleve/lightbox.svg?style=flat-square)](https://www.npmjs.com/package/@cristianobleve/lightbox) |
| [`@cristianobleve/uploader`](./packets/uploader) | Drag-and-drop file uploader with chunking, instant preview, and progress bar | `1.0.2` | [![npm](https://img.shields.io/npm/v/@cristianobleve/uploader.svg?style=flat-square)](https://www.npmjs.com/package/@cristianobleve/uploader) |
| [`@cristianobleve/pdfvisualizer`](./packets/pdfvisualizer) | PDF viewer and document intelligence analyzer with thumbnails and export | `1.0.3` | [![npm](https://img.shields.io/npm/v/@cristianobleve/pdfvisualizer.svg?style=flat-square)](https://www.npmjs.com/package/@cristianobleve/pdfvisualizer) |
| [`@cristianobleve/pdfcompiler`](./packets/pdfcompiler) | PDF form compiler and contract signing library with SHA-256 hashing and audit trails | `1.0.3` | [![npm](https://img.shields.io/npm/v/@cristianobleve/pdfcompiler.svg?style=flat-square)](https://www.npmjs.com/package/@cristianobleve/pdfcompiler) |
| [`@cristianobleve/transcoder`](./packets/transcoder) | MP4 to multi-bitrate HLS transcoder CLI and Node.js wrapper | `1.0.2` | [![npm](https://img.shields.io/npm/v/@cristianobleve/transcoder.svg?style=flat-square)](https://www.npmjs.com/package/@cristianobleve/transcoder) |

## AI Agent Integration

Install the official Agent Skill for coding assistants:

```bash
npx skills add cristianobleve/extpackets
```

Machine-readable documentation endpoints:
- Index: `https://extpackets.cristianobleve.com/llms.txt`
- Full reference: `https://extpackets.cristianobleve.com/llms-full.txt`
- Skill file: `https://extpackets.cristianobleve.com/SKILL.md`

## Usage Examples

### 1. ExtPlayer (`@cristianobleve/player`)

#### NPM / ES Modules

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

#### CDN / HTML

```html
<link rel="stylesheet" href="https://cdn.cristianobleve.com/packets/player/latest/ext-player.css" />
<script src="https://cdn.cristianobleve.com/packets/player/latest/ext-player.min.js"></script>

<div id="my-video"></div>

<script>
  new ExtPlayer('#my-video', {
    src: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
    title: 'Sintel Trailer',
    theme: 'monochrome',
    autoplay: false
  });
</script>
```

### 2. ExtAudio (`@cristianobleve/audio`)

```html
<script src="https://cdn.cristianobleve.com/packets/audio/latest/ext-audio.min.js"></script>
<div id="audio-container"></div>

<script>
  new ExtAudio({
    target: '#audio-container',
    theme: 'monochrome',
    playlist: [
      {
        id: 1,
        title: 'Midnight Drive',
        artist: 'ExtPackets',
        coverUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=400',
        src: 'https://vjs.zencdn.net/v/oceans.mp4'
      }
    ]
  });
</script>
```

### 3. ExtLightbox (`@cristianobleve/lightbox`)

```html
<script src="https://cdn.cristianobleve.com/packets/lightbox/latest/ext-lightbox.min.js"></script>
<button id="open-gallery">Open Gallery</button>

<script>
  const gallery = new ExtLightbox({
    items: [
      { src: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1200', caption: 'Frame 1' },
      { src: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1200', caption: 'Frame 2' }
    ]
  });

  document.getElementById('open-gallery').addEventListener('click', () => {
    gallery.open(0);
  });
</script>
```

### 4. ExtUploader (`@cristianobleve/uploader`)

```html
<script src="https://cdn.cristianobleve.com/packets/uploader/latest/ext-uploader.min.js"></script>
<div id="uploader-box"></div>

<script>
  new ExtUploader({
    target: '#uploader-box',
    endpoint: '/api/upload',
    theme: 'light',
    maxFileSizeMB: 50,
    chunkSizeMB: 5,
    onSuccess: (res, file) => console.log('Uploaded:', file?.name, res)
  });
</script>
```

### 5. PdfVisualizer (`@cristianobleve/pdfvisualizer`)

```html
<link rel="stylesheet" href="https://cdn.cristianobleve.com/packets/pdfvisualizer/latest/pdf-visualizer.css" />
<script src="https://cdn.cristianobleve.com/packets/pdfvisualizer/latest/pdf-visualizer.min.js"></script>

<div id="pdf-viewer" style="width: 100%; height: 750px;"></div>

<script>
  new PdfVisualizer('#pdf-viewer', {
    configUrl: './pdfvisualizer.config.json',
    src: 'https://example.com/contract.pdf',
    theme: 'studio-dark',
    onLoaded: (intel) => {
      console.log('Document Intelligence:', intel);
    }
  });
</script>
```

### 6. Transcoder (`@cristianobleve/transcoder`)

```bash
# Multi-bitrate HLS (1080p, 720p, 480p)
npx extpackets-transcode ./videos/master.mp4 --out ./dist/hls --preset ultrafast

# Instant slice mode (zero re-encoding)
npx extpackets-transcode ./videos/master.mp4 --instant --out ./dist/hls
```

```typescript
import { transcodeToHLS } from '@cristianobleve/transcoder';

await transcodeToHLS({
  inputPath: './videos/master.mp4',
  outputDir: './dist/hls',
  preset: 'ultrafast'
});
```

## License

MIT - [Cristiano Bleve](https://github.com/cristianobleve)
