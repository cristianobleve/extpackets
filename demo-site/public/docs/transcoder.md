# Transcoder (`@cristianobleve/transcoder`)

> CLI and Node.js wrapper for multi-bitrate MP4 to HLS transcoding with FFmpeg presets.

## Installation

```bash
npm install @cristianobleve/transcoder
```

## ES Modules / TypeScript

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
```

## CLI Usage

```bash
# Multi-bitrate HLS (1080p, 720p, 480p)
npx extpackets-transcode ./videos/master.mp4 --out ./dist/hls --preset ultrafast

# Instant slice mode (< 1s, zero re-encoding)
npx extpackets-transcode ./videos/master.mp4 --instant --out ./dist/hls
```

## Options & Attributes

| Name | Type | Default | Description |
|---|---|---|---|
| `inputPath` | `string` | `required` | Path to source MP4 video file. |
| `outputDir` | `string` | `required` | Destination directory for master.m3u8 and .ts segments. |
| `instantCopy` | `boolean` | `false` | Slice MP4 into HLS without re-encoding (< 1s). |
| `preset` | `'ultrafast' \| 'superfast' \| 'fast'` | `'ultrafast'` | FFmpeg encoding speed preset. |
| `qualities` | `Array<{ name, resolution, bitrate }>` | `1080p/720p/480p` | Custom ABR ladder resolutions and bitrates. |
| `onProgress` | `(progress) => void` | `undefined` | Progress callback with { percentage, fps, time }. |

## CLI Flags (npx extpackets-transcode)

Available flags when running from the terminal or CI pipelines (requires ffmpeg on PATH).

| Name | Type | Default | Description |
|---|---|---|---|
| `<input.mp4>` | `positional` | `required` | First positional argument pointing to source MP4. |
| `--out, -o <dir>` | `string` | `'./hls_output'` | Output directory for HLS files. |
| `--instant, -i` | `boolean` | `false` | Enable instant copy slicing without re-encoding. |
| `--preset <preset>` | `'ultrafast' \| 'superfast' \| 'fast'` | `'ultrafast'` | FFmpeg encoding preset. |

## Methods & API

| Name | Type | Default | Description |
|---|---|---|---|
| `transcodeToHLS(options)` | `Promise<{ masterPlaylist: string }>` | `-` | Runs FFmpeg pipeline and returns the generated master.m3u8 path. |
