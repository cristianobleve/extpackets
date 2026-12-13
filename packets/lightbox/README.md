# @cristianobleve/lightbox

<p align="center">
  <img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-lightbox.png" alt="ExtPackets Lightbox (@cristianobleve/lightbox): Frame the shot. Zoom without limits." width="100%" /><br />
  <a href="https://extpackets.cristianobleve.com"><img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-credits-footer.png" alt="Part of ExtPackets by Cristiano Bleve" width="100%" /></a>
</p>

High-performance image and video gallery viewer with pinch-zoom, drag panning, 90-degree rotation, mixed video slides, and optional focus-loss DRM shield.

Part of the [extpackets](https://github.com/cristianobleve/extpackets) suite.

## Installation

```bash
npm install @cristianobleve/lightbox
```

### CDN / Script Tag

```html
<button id="open-gallery">Open Gallery</button>
<script src="https://cdn.cristianobleve.com/packets/lightbox/latest/ext-lightbox.min.js"></script>
<script>
  const gallery = new ExtLightbox({
    allowZoom: true,
    allowRotate: true,
    showThumbnails: true,
    items: [
      { src: 'https://example.com/photo-1.jpg', caption: 'Frame 1' },
      { src: 'https://example.com/clip.mp4', type: 'video', caption: 'Motion Clip' }
    ]
  });

  document.getElementById('open-gallery').addEventListener('click', () => {
    gallery.open(0);
  });
</script>
```

### ES Modules / TypeScript

```typescript
import { ExtLightbox } from '@cristianobleve/lightbox';

const gallery = new ExtLightbox({
  items: [
    { src: '/img/frame-1.jpg', caption: 'Frame 1', tag: 'RAW' },
    { src: '/img/frame-2.jpg', caption: 'Frame 2' }
  ],
  drm: false,
  allowDownload: true
});

gallery.open(0);
```

## Options

| Option | Type | Default | Description |
|---|---|---|---|
| `items` | `LightboxItem[]` | required | Slides (`src`, `caption`, `alt`, `tag`, `type: 'image' \| 'video'`, `poster`) |
| `startIndex` | `number` | `0` | Initial slide index |
| `drm` | `boolean` | `true` | Enable focus-loss / visibility blackout shield |
| `allowZoom` | `boolean` | `true` | Enable wheel and pinch-zoom controls |
| `allowRotate` | `boolean` | `true` | Enable 90-degree rotation |
| `allowDownload` | `boolean` | `true` | Allow download button when `drm` is `false` |
| `showThumbnails` | `boolean` | `true` | Show bottom thumbnail strip when multiple items exist |
| `videoRenderer` | `'native' \| 'ext-player' \| Function` | `'native'` | Custom or ExtPlayer video slide renderer |
| `ui` | `LightboxUIOptions` | `{}` | Granular toggles for counter, badge, zoom, rotate, reset, fullscreen, arrows |

## Methods

- `open(index?: number): void`
- `close(): void`
- `next(): void` / `prev(): void`
- `zoomIn(): void` / `zoomOut(): void`
- `rotate(): void`
- `resetTransform(): void`
- `toggleFullscreen(): void`

## License

MIT © [Cristiano Bleve](https://cristianobleve.com)
