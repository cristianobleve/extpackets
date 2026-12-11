---
name: extpackets
description: Use when installing, configuring, or integrating any @cristianobleve package from the ExtPackets suite (ExtPlayer video/HLS/DASH/DRM, ExtAudio waveform player, ExtLightbox gallery, ExtUploader chunked dropzone, PdfVisualizer document intelligence, or Transcoder MP4-to-HLS CLI).
---

# ExtPackets Suite Skill

Reference guide for AI coding agents integrating `@cristianobleve/*` modular libraries.

- Documentation Index: `https://extpackets.cristianobleve.com/llms.txt`
- Full Markdown Docs: `https://extpackets.cristianobleve.com/llms-full.txt`
- Interactive Docs UI: `https://extpackets.cristianobleve.com/docs`

## Packages

1. **@cristianobleve/player** (`ExtPlayer` / `PlayerCore`)
   - Video engine for MP4, WebM, HLS (`.m3u8`), DASH (`.mpd`), YouTube, Vimeo, audio-only, and ambient background loops.
   - Supports Widevine, FairPlay, PlayReady, and ClearKey EME via `ShakaPlugin`.
   - Import CSS: `import '@cristianobleve/player/css';`
   - Docs: `https://extpackets.cristianobleve.com/docs/player.md`
   - DRM Guide: `https://extpackets.cristianobleve.com/docs/drm-guide.md`

2. **@cristianobleve/audio** (`ExtAudio`)
   - HTML5 audio player with Web Audio spectrum visualizer, 7 layout variants (`compact`, `standard`, `large`, `podcast`, `vertical`, `banner`, `square`), and RSS/XML podcast parsing.
   - Docs: `https://extpackets.cristianobleve.com/docs/audio.md`

3. **@cristianobleve/lightbox** (`ExtLightbox`)
   - Image and video gallery overlay with wheel/pinch-zoom, drag pan, 90-degree rotation, and focus-loss DRM shield.
   - Docs: `https://extpackets.cristianobleve.com/docs/lightbox.md`

4. **@cristianobleve/uploader** (`ExtUploader`)
   - Drag-and-drop + clipboard paste uploader with sequential chunking (`chunkSizeMB`), MIME/size validation, `theme: 'dark' | 'light' | 'auto'`, and `customTheme` CSS variable overrides.
   - Docs: `https://extpackets.cristianobleve.com/docs/uploader.md`

5. **@cristianobleve/pdfvisualizer** (`PdfVisualizer`)
   - Multi-page PDF viewer (`pdfjs-dist`) with thumbnail rail, search, `studio-dark` / `studio-light` themes, and client-side entity extraction (`DocumentIntelligence`).
   - Import CSS: `import '@cristianobleve/pdfvisualizer/css';`
   - Docs: `https://extpackets.cristianobleve.com/docs/pdfvisualizer.md`

6. **@cristianobleve/transcoder** (`transcodeToHLS` / `extpackets-transcode`)
   - Multi-bitrate MP4 to HLS CLI (`npx extpackets-transcode <input.mp4> --out <dir> [--instant] [--preset ultrafast]`) and Node.js wrapper. Requires `ffmpeg` on `PATH`.
   - Docs: `https://extpackets.cristianobleve.com/docs/transcoder.md`

## Implementation Rules for Agents

- Always import package CSS when required (`@cristianobleve/player/css`, `@cristianobleve/pdfvisualizer/css`).
- Call `destroy()` (or `close()` on `ExtLightbox`) on framework unmount (React `useEffect` cleanup, Vue `onUnmounted`).
- For `ExtUploader` and `PdfVisualizer`, pass explicit `theme` (`'light'` / `'dark'` or `'studio-light'` / `'studio-dark'`) to match the host application's color scheme.
- For DRM playback in `ExtPlayer`, never invent license endpoints; use `drm.clearKey` for local staging tests or wire the user's `licenseUrl` + `token` / `onLicenseRequest`.
