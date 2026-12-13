# @cristianobleve/transcoder

<p align="center">
  <img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-transcoder.png" alt="ExtPackets Transcoder (@cristianobleve/transcoder): Feed one MP4. Deliver every bitrate." width="100%" /><br />
  <a href="https://extpackets.cristianobleve.com"><img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-credits-footer.png" alt="Part of ExtPackets by Cristiano Bleve" width="100%" /></a>
</p>

Lightweight MP4 to HLS multi-bitrate transcoder CLI and Node.js wrapper built for adaptive streaming with `@cristianobleve/player`.

Part of the [extpackets](https://github.com/cristianobleve/extpackets) suite.

## Prerequisites

Requires `ffmpeg` available on `PATH`.

## Installation

```bash
npm install @cristianobleve/transcoder
```

## CLI Usage

```bash
# Multi-bitrate HLS (1080p, 720p, 480p)
npx extpackets-transcode ./videos/master.mp4 --out ./dist/hls --preset ultrafast

# Instant slice mode (< 1s, zero re-encoding)
npx extpackets-transcode ./videos/master.mp4 --instant --out ./dist/hls
```

### CLI Options

| Flag | Alias | Default | Description |
|---|---|---|---|
| `--out <dir>` | `-o` | `./hls_output` | Output directory for `master.m3u8` and `.ts` segments |
| `--instant` | `-i` | `false` | Instant copy mode without re-encoding |
| `--preset <name>` | | `ultrafast` | FFmpeg preset: `ultrafast`, `superfast`, or `fast` |

## Node.js API

```typescript
import { transcodeToHLS } from '@cristianobleve/transcoder';

const result = await transcodeToHLS({
  inputPath: './videos/master.mp4',
  outputDir: './dist/hls',
  instantCopy: false,
  preset: 'ultrafast',
  onProgress: ({ percentage, fps, time }) => {
    console.log(`${percentage}% | ${fps} fps | ${time}`);
  }
});

console.log('Master playlist:', result.masterPlaylist);
```

## License

MIT © [Cristiano Bleve](https://cristianobleve.com)
