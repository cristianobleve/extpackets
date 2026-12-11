# ExtLightbox (`@cristianobleve/lightbox`)

> Image and video gallery viewer with pinch-zoom, pan, rotation, keyboard navigation, and DRM shield.

## Installation

```bash
npm install @cristianobleve/lightbox
```

## ES Modules / TypeScript

```typescript
import { ExtLightbox } from '@cristianobleve/lightbox';

const gallery = new ExtLightbox({
  allowZoom: true,
  allowRotate: true,
  showThumbnails: true,
  drm: false,
  items: [
    { src: '/img/still-1.jpg', caption: 'Frame 1', tag: '4K' },
    { src: '/video/clip.mp4', type: 'video', poster: '/img/poster.jpg', caption: 'Clip' }
  ]
});

gallery.open(0);
```

## CDN / HTML

```html
<script src="https://cdn.cristianobleve.com/packets/lightbox/latest/ext-lightbox.min.js"></script>
<script>
  const lb = new ExtLightbox({
    items: [{ src: '/photo.jpg', caption: 'Photo' }]
  });
  lb.open(0);
</script>
```

## Options & Attributes

| Name | Type | Default | Description |
|---|---|---|---|
| `items` | `LightboxItem[]` | `required` | Slides: { src, caption, alt, tag, type: "image" | "video", poster }. |
| `startIndex` | `number` | `0` | Default opening slide index. |
| `drm` | `boolean` | `true` | Activate blackout shield on window blur or visibility loss. |
| `allowZoom` | `boolean` | `true` | Enable wheel, pinch-zoom, and drag panning. |
| `allowRotate` | `boolean` | `true` | Enable 90-degree rotation control. |
| `allowDownload` | `boolean` | `true` | Show download button when drm is false. |
| `showThumbnails` | `boolean` | `true` | Show bottom thumbnail strip for multi-item galleries. |
| `videoRenderer` | `'native' \| 'ext-player' \| Function` | `'native'` | Render video slides with native video or ExtPlayer. |
| `ui` | `LightboxUIOptions` | `{}` | Toggle toolbar buttons, counter, hints, and arrows. |

## LightboxUIOptions (ui.*)

Control every toolbar button and overlay element.

| Name | Type | Default | Description |
|---|---|---|---|
| `ui.showCounter / showDrmBadge / showCaption` | `boolean` | `true` | Show slide counter, protection badge, and caption. |
| `ui.showZoomControls / showRotate / showReset` | `boolean` | `true` | Show zoom in/out, rotate, and transform reset buttons. |
| `ui.showFullscreen / showDownload / showArrows` | `boolean` | `true` | Show fullscreen toggle, download link, and prev/next arrows. |
| `ui.showThumbnails / showHints` | `boolean` | `true` | Show thumbnail strip and keyboard hint bar. |

## Methods & API

| Name | Type | Default | Description |
|---|---|---|---|
| `open(index?) / close()` | `void` | `-` | Open gallery at slide index or close overlay. |
| `next() / prev()` | `void` | `-` | Navigate between slides. |
| `zoomIn() / zoomOut() / resetTransform()` | `void` | `-` | Adjust or reset zoom and pan transform. |
| `rotate() / toggleFullscreen()` | `void` | `-` | Rotate active image 90deg or toggle fullscreen. |
