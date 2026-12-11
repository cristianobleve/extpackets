import './site.css';
import { SUITE_PACKAGES_META, getPackageMeta } from './packages-meta';
import { renderSiteChrome, registerPageCleanup } from './shared';

interface DocRow {
  name: string;
  type: string;
  def: string;
  desc: string;
}

interface PackageDocsData {
  install: string;
  esm: string;
  cdn: string;
  options: DocRow[];
  nestedTitle?: string;
  nestedDesc?: string;
  nestedRows?: DocRow[];
  methods: DocRow[];
}

const PACKAGE_DOCS: Record<string, PackageDocsData> = {
  player: {
    install: 'npm install @cristianobleve/player',
    esm: `import { PlayerCore } from '@cristianobleve/player';
import '@cristianobleve/player/css';

const player = new PlayerCore('#video-container', {
  src: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  title: 'Adaptive HLS Stream',
  theme: 'monochrome',
  preset: 'video',
  autoPoster: true,
  protectSource: true
});`,
    cdn: `<link rel="stylesheet" href="https://cdn.cristianobleve.com/packets/player/latest/ext-player.css" />
<script src="https://cdn.cristianobleve.com/packets/player/latest/ext-player.min.js"></script>
<div id="video-container"></div>
<script>
  new ExtPlayer('#video-container', {
    src: '/media/video.mp4',
    theme: 'monochrome'
  });
</script>`,
    options: [
      { name: 'target', type: 'string | HTMLElement', def: 'required', desc: 'Target selector or DOM element.' },
      { name: 'src', type: 'string', def: 'undefined', desc: 'MP4, WebM, HLS (.m3u8), DASH (.mpd), YouTube, Vimeo, or audio URL.' },
      { name: 'preset', type: "'video' | 'audio' | 'background' | 'live-video' | 'live-audio'", def: "'video'", desc: 'Layout and behavior preset.' },
      { name: 'theme', type: "'monochrome' | 'obsidian' | 'cinema' | 'nordic' | 'v10' | string", def: "'monochrome'", desc: 'Built-in skin or custom theme name.' },
      { name: 'themeColor', type: 'string', def: "'#3b82f6'", desc: 'Primary accent color for player controls.' },
      { name: 'aspectRatio', type: 'string', def: "'16/9'", desc: 'Explicit CSS aspect-ratio (e.g. 16/9, 9/16, 21/9, auto).' },
      { name: 'poster', type: 'string', def: 'undefined', desc: 'Custom poster image URL.' },
      { name: 'autoPoster', type: 'boolean', def: 'true', desc: 'Automatically extract a poster frame from the video.' },
      { name: 'posterTime', type: 'number', def: '1.5', desc: 'Timestamp in seconds for autoPoster capture.' },
      { name: 'thumbsVttUrl', type: 'string', def: 'undefined', desc: 'WebVTT sprite URL for timeline hover thumbnails.' },
      { name: 'autoplay', type: "boolean | 'muted' | 'play' | 'auto'", def: 'false', desc: 'Autoplay behavior.' },
      { name: 'loop', type: 'boolean', def: 'false', desc: 'Repeat playback continuously.' },
      { name: 'muted', type: 'boolean', def: 'false', desc: 'Start muted.' },
      { name: 'volume', type: 'number', def: '1', desc: 'Initial volume (0.0 to 1.0).' },
      { name: 'showControls', type: 'boolean', def: 'true', desc: 'Show or hide the control bar.' },
      { name: 'showTitle', type: 'boolean', def: 'true', desc: 'Show or hide the top title bar.' },
      { name: 'showTime', type: 'boolean', def: 'true', desc: 'Show or hide time display.' },
      { name: 'showLoopBtn', type: 'boolean', def: 'false', desc: 'Show loop toggle button in controls.' },
      { name: 'showUnmuteBanner', type: 'boolean', def: 'true', desc: 'Show unmute prompt on muted autoplay.' },
      { name: 'ambientGlow', type: 'boolean', def: 'false', desc: 'Enable ambient glow backdrop around container.' },
      { name: 'controls', type: 'boolean | string[]', def: 'true', desc: 'Subset of control buttons or boolean toggle.' },
      { name: 'qualities', type: 'QualityLevel[]', def: '[]', desc: 'Manual quality levels ({ id, label, height, bitrate, src }).' },
      { name: 'preload', type: "'auto' | 'metadata' | 'none'", def: "'metadata'", desc: 'HTML5 video preload hint.' },
      { name: 'protectSource', type: 'boolean', def: 'true', desc: 'Disable context menu, drag, download, and Ctrl+S.' },
      { name: 'drm', type: 'DRMOptions', def: 'undefined', desc: 'Widevine, FairPlay, PlayReady, and ClearKey EME configuration.' },
    ],
    nestedTitle: 'DRMOptions (drm.*)',
    nestedDesc: 'Configure EME key systems, bearer tokens, and dynamic license request headers.',
    nestedRows: [
      { name: 'drm.widevine / fairplay / playready', type: 'DRMKeySystemConfig', def: 'undefined', desc: '{ licenseUrl, certificateUrl, headers, withCredentials, robustness }.' },
      { name: 'drm.clearKeyServer', type: 'DRMKeySystemConfig', def: 'undefined', desc: 'Remote W3C ClearKey license server endpoint.' },
      { name: 'drm.clearKey', type: 'Record<string, string>', def: 'undefined', desc: 'Local keyIdHex to keyHex map (32-char hex).' },
      { name: 'drm.token', type: 'string', def: 'undefined', desc: 'JWT/bearer token injected into license requests.' },
      { name: 'drm.tokenHeader', type: 'string', def: "'Authorization'", desc: 'Header name used for token injection.' },
      { name: 'drm.onLicenseRequest', type: 'Function', def: 'undefined', desc: 'Async hook returning dynamic headers per license request.' },
    ],
    methods: [
      { name: 'play() / pause() / togglePlay()', type: 'void | Promise', def: '-', desc: 'Control playback state.' },
      { name: 'loadSource(src)', type: 'void', def: '-', desc: 'Switch active video/stream source at runtime.' },
      { name: 'setTheme(theme)', type: 'void', def: '-', desc: 'Update skin theme dynamically.' },
      { name: 'destroy()', type: 'void', def: '-', desc: 'Tear down DOM, listeners, and active media engines.' },
    ],
  },
  audio: {
    install: 'npm install @cristianobleve/audio',
    esm: `import { ExtAudio } from '@cristianobleve/audio';

const audio = new ExtAudio({
  target: '#audio-container',
  theme: 'monochrome',
  variant: 'standard',
  ambient: true,
  showPlaylist: true,
  playlist: [
    { id: 1, title: 'The Odyssey', artist: 'ExtPackets', src: '/audio/odyssey.mp3' }
  ]
});`,
    cdn: `<div id="audio-container"></div>
<script src="https://cdn.cristianobleve.com/packets/audio/latest/ext-audio.min.js"></script>
<script>
  new ExtAudio({
    target: '#audio-container',
    variant: 'podcast',
    rssUrl: 'https://example.com/feed.xml'
  });
</script>`,
    options: [
      { name: 'target', type: 'string | HTMLElement', def: 'required', desc: 'Selector or container element.' },
      { name: 'playlist', type: 'AudioTrack[]', def: '[]', desc: 'Array of { id, title, artist, album, coverUrl, duration, pubDate, description, src }.' },
      { name: 'rssUrl', type: 'string', def: 'undefined', desc: 'Remote RSS podcast feed URL to parse automatically.' },
      { name: 'rssXml', type: 'string', def: 'undefined', desc: 'Raw RSS XML string to parse.' },
      { name: 'variant', type: "'compact' | 'standard' | 'large' | 'podcast' | 'vertical' | 'banner' | 'square'", def: "'standard'", desc: 'Responsive player layout variant.' },
      { name: 'theme', type: "'monochrome' | 'obsidian' | 'cinema' | 'nordic' | 'shadcn' | string", def: "'monochrome'", desc: 'Visual theme token preset.' },
      { name: 'autoplay', type: 'boolean', def: 'false', desc: 'Autoplay first track when permitted.' },
      { name: 'ambient', type: 'boolean', def: 'false', desc: 'Extract dominant color from coverUrl for ambient tint.' },
      { name: 'volume', type: 'number', def: '1', desc: 'Initial volume (0.0 to 1.0).' },
      { name: 'showPlaylist', type: 'boolean', def: 'false', desc: 'Expand playlist panel on mount.' },
      { name: 'cors', type: 'boolean', def: 'false', desc: 'Enable crossOrigin="anonymous" for Web Audio spectrum.' },
      { name: 'ui', type: 'AudioUIOptions', def: '{}', desc: 'Granular visibility toggles for controls and metadata.' },
    ],
    nestedTitle: 'AudioUIOptions (ui.*)',
    nestedDesc: 'Toggle individual interface elements inside ExtAudio.',
    nestedRows: [
      { name: 'ui.showCover / showArtist / showNotes', type: 'boolean', def: 'true', desc: 'Show album artwork, artist name, and podcast episode notes.' },
      { name: 'ui.showProgress / showTime / showSpeed', type: 'boolean', def: 'true', desc: 'Show waveform/progress bar, timestamps, and speed rate button.' },
      { name: 'ui.showShuffle / showRepeat / showSkip', type: 'boolean', def: 'true', desc: 'Show shuffle, repeat (off/all/one), and 15s skip buttons.' },
      { name: 'ui.showPrevNext / showVolume / showPlaylistToggle', type: 'boolean', def: 'true', desc: 'Show track navigation, volume slider, and playlist button.' },
    ],
    methods: [
      { name: 'play() / pause() / togglePlay()', type: 'void | Promise', def: '-', desc: 'Control audio playback.' },
      { name: 'next() / prev()', type: 'void', def: '-', desc: 'Skip to next or previous track in playlist.' },
      { name: 'loadTrack(index, autoPlay?)', type: 'void', def: '-', desc: 'Load a specific track by index.' },
      { name: 'seekBy(seconds)', type: 'void', def: '-', desc: 'Seek forward or backward by N seconds.' },
      { name: 'loadRss(url) / loadRssXml(xml)', type: 'Promise<void> | void', def: '-', desc: 'Populate playlist dynamically from RSS podcast feed.' },
    ],
  },
  lightbox: {
    install: 'npm install @cristianobleve/lightbox',
    esm: `import { ExtLightbox } from '@cristianobleve/lightbox';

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

gallery.open(0);`,
    cdn: `<script src="https://cdn.cristianobleve.com/packets/lightbox/latest/ext-lightbox.min.js"></script>
<script>
  const lb = new ExtLightbox({
    items: [{ src: '/photo.jpg', caption: 'Photo' }]
  });
  lb.open(0);
</script>`,
    options: [
      { name: 'items', type: 'LightboxItem[]', def: 'required', desc: 'Slides: { src, caption, alt, tag, type: "image" | "video", poster }.' },
      { name: 'startIndex', type: 'number', def: '0', desc: 'Default opening slide index.' },
      { name: 'drm', type: 'boolean', def: 'true', desc: 'Activate blackout shield on window blur or visibility loss.' },
      { name: 'allowZoom', type: 'boolean', def: 'true', desc: 'Enable wheel, pinch-zoom, and drag panning.' },
      { name: 'allowRotate', type: 'boolean', def: 'true', desc: 'Enable 90-degree rotation control.' },
      { name: 'allowDownload', type: 'boolean', def: 'true', desc: 'Show download button when drm is false.' },
      { name: 'showThumbnails', type: 'boolean', def: 'true', desc: 'Show bottom thumbnail strip for multi-item galleries.' },
      { name: 'videoRenderer', type: "'native' | 'ext-player' | Function", def: "'native'", desc: 'Render video slides with native video or ExtPlayer.' },
      { name: 'ui', type: 'LightboxUIOptions', def: '{}', desc: 'Toggle toolbar buttons, counter, hints, and arrows.' },
    ],
    nestedTitle: 'LightboxUIOptions (ui.*)',
    nestedDesc: 'Control every toolbar button and overlay element.',
    nestedRows: [
      { name: 'ui.showCounter / showDrmBadge / showCaption', type: 'boolean', def: 'true', desc: 'Show slide counter, protection badge, and caption.' },
      { name: 'ui.showZoomControls / showRotate / showReset', type: 'boolean', def: 'true', desc: 'Show zoom in/out, rotate, and transform reset buttons.' },
      { name: 'ui.showFullscreen / showDownload / showArrows', type: 'boolean', def: 'true', desc: 'Show fullscreen toggle, download link, and prev/next arrows.' },
      { name: 'ui.showThumbnails / showHints', type: 'boolean', def: 'true', desc: 'Show thumbnail strip and keyboard hint bar.' },
    ],
    methods: [
      { name: 'open(index?) / close()', type: 'void', def: '-', desc: 'Open gallery at slide index or close overlay.' },
      { name: 'next() / prev()', type: 'void', def: '-', desc: 'Navigate between slides.' },
      { name: 'zoomIn() / zoomOut() / resetTransform()', type: 'void', def: '-', desc: 'Adjust or reset zoom and pan transform.' },
      { name: 'rotate() / toggleFullscreen()', type: 'void', def: '-', desc: 'Rotate active image 90deg or toggle fullscreen.' },
    ],
  },
  uploader: {
    install: 'npm install @cristianobleve/uploader',
    esm: `import { ExtUploader } from '@cristianobleve/uploader';

const uploader = new ExtUploader({
  target: '#uploader-box',
  endpoint: '/api/upload',
  theme: 'light',
  customTheme: { '--ext-up-surface': '#f8fafc' },
  maxFileSizeMB: 50,
  chunkSizeMB: 5,
  allowedTypes: ['image/*', 'application/pdf'],
  onProgress: (pct, file) => console.log(file.name, pct),
  onSuccess: (res, file) => console.log('Done:', file?.name, res)
});`,
    cdn: `<div id="uploader-box"></div>
<script src="https://cdn.cristianobleve.com/packets/uploader/latest/ext-uploader.min.js"></script>
<script>
  new ExtUploader({
    target: '#uploader-box',
    endpoint: '/api/upload',
    theme: 'light'
  });
</script>`,
    options: [
      { name: 'target', type: 'string | HTMLElement', def: 'required', desc: 'Target selector or DOM element.' },
      { name: 'endpoint', type: 'string', def: 'required', desc: 'HTTP POST endpoint URL.' },
      { name: 'theme', type: "'dark' | 'light' | 'auto' | string", def: "'dark'", desc: 'Built-in dark/light/auto or custom theme key.' },
      { name: 'customTheme', type: 'Record<string, string>', def: 'undefined', desc: 'Override CSS custom properties (--ext-up-bg, --ext-up-surface, --ext-up-text, etc.).' },
      { name: 'maxFileSizeMB', type: 'number', def: '100', desc: 'Maximum allowed file size in MB.' },
      { name: 'chunkSizeMB', type: 'number', def: 'undefined', desc: 'Split files larger than this threshold into sequential chunks.' },
      { name: 'allowedTypes', type: 'string[]', def: '[]', desc: 'Allowed MIME patterns (image/*) or extensions (.pdf).' },
      { name: 'multiple', type: 'boolean', def: 'true', desc: 'Allow selecting multiple files.' },
      { name: 'headers', type: 'Record<string, string>', def: 'undefined', desc: 'Custom HTTP headers attached to XHR requests.' },
      { name: 'demoFallback', type: 'boolean', def: 'false', desc: 'Simulate upload locally when endpoint is unavailable.' },
      { name: 'onProgress / onSuccess / onError', type: 'Callbacks', def: 'undefined', desc: 'Lifecycle callbacks for upload progress, completion, and errors.' },
      { name: 'ui', type: 'UploaderUIOptions', def: '{}', desc: 'Toggle subtitle, queue, preview, progress, cancel, retry, remove.' },
    ],
    nestedTitle: 'UploaderUIOptions (ui.*)',
    nestedDesc: 'Customize dropzone and queue item controls.',
    nestedRows: [
      { name: 'ui.showSubtitle / showQueue', type: 'boolean', def: 'true', desc: 'Show max-size/MIME hint and upload queue list.' },
      { name: 'ui.showPreview / showProgress', type: 'boolean', def: 'true', desc: 'Show image thumbnail previews and progress bars.' },
      { name: 'ui.allowCancel / allowRetry / allowRemove', type: 'boolean', def: 'true', desc: 'Enable per-item cancel, retry, and remove buttons.' },
    ],
    methods: [
      { name: 'setTheme(theme, customTheme?)', type: 'void', def: '-', desc: 'Switch between dark/light/auto and apply custom CSS tokens.' },
      { name: 'uploadFile(file)', type: 'void', def: '-', desc: 'Programmatically enqueue and upload a File instance.' },
      { name: 'destroy()', type: 'void', def: '-', desc: 'Remove event listeners and clean up DOM.' },
    ],
  },
  pdfvisualizer: {
    install: 'npm install @cristianobleve/pdfvisualizer',
    esm: `import { PdfVisualizer } from '@cristianobleve/pdfvisualizer';
import '@cristianobleve/pdfvisualizer/css';

const viewer = new PdfVisualizer('#pdf-viewer', {
  configUrl: './pdfvisualizer.config.json',
  src: '/docs/contract.pdf',
  theme: 'studio-light',
  mode: 'intelligence',
  onLoaded: (intel) => console.log(intel)
});`,
    cdn: `<link rel="stylesheet" href="https://cdn.cristianobleve.com/packets/pdfvisualizer/latest/pdf-visualizer.css" />
<script src="https://cdn.cristianobleve.com/packets/pdfvisualizer/latest/pdf-visualizer.min.js"></script>
<div id="pdf-viewer" style="height: 720px;"></div>
<script>
  new PdfVisualizer('#pdf-viewer', { src: '/doc.pdf', theme: 'studio-dark' });
</script>`,
    options: [
      { name: 'src', type: 'string | File | Blob | ArrayBuffer | Uint8Array', def: 'undefined', desc: 'PDF source URL or binary buffer.' },
      { name: 'configUrl', type: 'string', def: 'undefined', desc: 'Remote JSON config URL merged with inline options.' },
      { name: 'theme', type: "'studio-dark' | 'studio-light' | 'auto'", def: "'studio-dark'", desc: 'Studio dark, light, or system-matched theme.' },
      { name: 'mode', type: "'reader' | 'intelligence'", def: "'reader'", desc: 'Standard reader or Document Intelligence analyzer mode.' },
      { name: 'accentColor', type: 'string', def: "'#ffffff'", desc: 'Primary accent color override.' },
      { name: 'workerSrc', type: 'string', def: 'pdf.js CDN', desc: 'Custom pdf.js Web Worker script URL.' },
      { name: 'branding', type: 'Object', def: '{}', desc: '{ title, subtitle, badge, showLogo, showPoweredBy }.' },
      { name: 'sidebar', type: 'Object', def: '{}', desc: '{ defaultOpen, defaultTab, position: "left" | "right", width }.' },
      { name: 'security', type: 'Object', def: '{}', desc: '{ allowCopy, watermarkText }.' },
      { name: 'features', type: 'Object', def: '{}', desc: 'Nested analyzer, viewer, and export feature toggles.' },
    ],
    nestedTitle: 'features.analyzer, features.viewer & features.export',
    nestedDesc: 'Fine-grained control over Document Intelligence extraction and viewer toolbar.',
    nestedRows: [
      { name: 'features.analyzer.enabled / autoRun', type: 'boolean', def: 'false', desc: 'Enable client-side extraction and run automatically on load.' },
      { name: 'features.analyzer.extractContacts / Links / Entities / Financials / Dates', type: 'boolean', def: 'true', desc: 'Toggle extraction categories (emails, phones, URLs, IBANs, totals, dates).' },
      { name: 'features.analyzer.detectCodiceFiscale / detectVat', type: 'boolean', def: 'true', desc: 'Detect Italian tax IDs and VAT numbers.' },
      { name: 'features.viewer.defaultZoom / showThumbnails / enableSearch', type: 'mixed', def: "'fit-width'", desc: 'Configure initial zoom, thumbnail rail, and in-document search.' },
      { name: 'features.viewer.allowDownload / allowPrint / allowFullscreen / showThemeToggle', type: 'boolean', def: 'true', desc: 'Toggle viewer toolbar actions.' },
      { name: 'features.export.allowJson / allowCsv / allowVCard', type: 'boolean', def: 'true', desc: 'Enable JSON, CSV, and vCard (.vcf) intelligence export.' },
    ],
    methods: [
      { name: 'load(src)', type: 'Promise<void>', def: '-', desc: 'Load a new PDF source and run analysis.' },
      { name: 'setTheme(theme) / toggleTheme()', type: 'void', def: '-', desc: 'Switch between studio-dark and studio-light.' },
      { name: 'setZoom(scale) / goToPage(num)', type: 'void', def: '-', desc: 'Adjust zoom or scroll to a specific page.' },
      { name: 'getIntelligence()', type: 'DocumentIntelligence | null', def: '-', desc: 'Return extracted contacts, links, entities, financials, and dates.' },
      { name: 'exportJson() / exportVCard() / exportCsv()', type: 'void', def: '-', desc: 'Download extracted document intelligence.' },
    ],
  },
  transcoder: {
    install: 'npm install @cristianobleve/transcoder',
    esm: `import { transcodeToHLS } from '@cristianobleve/transcoder';

const result = await transcodeToHLS({
  inputPath: './videos/master.mp4',
  outputDir: './dist/hls',
  instantCopy: false,
  preset: 'ultrafast',
  onProgress: ({ percentage, fps, time }) => {
    console.log(\`\${percentage}% | \${fps} fps | \${time}\`);
  }
});`,
    cdn: `# Multi-bitrate HLS (1080p, 720p, 480p)
npx extpackets-transcode ./videos/master.mp4 --out ./dist/hls --preset ultrafast

# Instant slice mode (< 1s, zero re-encoding)
npx extpackets-transcode ./videos/master.mp4 --instant --out ./dist/hls`,
    options: [
      { name: 'inputPath', type: 'string', def: 'required', desc: 'Path to source MP4 video file.' },
      { name: 'outputDir', type: 'string', def: 'required', desc: 'Destination directory for master.m3u8 and .ts segments.' },
      { name: 'instantCopy', type: 'boolean', def: 'false', desc: 'Slice MP4 into HLS without re-encoding (< 1s).' },
      { name: 'preset', type: "'ultrafast' | 'superfast' | 'fast'", def: "'ultrafast'", desc: 'FFmpeg encoding speed preset.' },
      { name: 'qualities', type: 'Array<{ name, resolution, bitrate }>', def: '1080p/720p/480p', desc: 'Custom ABR ladder resolutions and bitrates.' },
      { name: 'onProgress', type: '(progress) => void', def: 'undefined', desc: 'Progress callback with { percentage, fps, time }.' },
    ],
    nestedTitle: 'CLI Flags (npx extpackets-transcode)',
    nestedDesc: 'Available flags when running from the terminal or CI pipelines (requires ffmpeg on PATH).',
    nestedRows: [
      { name: '<input.mp4>', type: 'positional', def: 'required', desc: 'First positional argument pointing to source MP4.' },
      { name: '--out, -o <dir>', type: 'string', def: "'./hls_output'", desc: 'Output directory for HLS files.' },
      { name: '--instant, -i', type: 'boolean', def: 'false', desc: 'Enable instant copy slicing without re-encoding.' },
      { name: '--preset <preset>', type: "'ultrafast' | 'superfast' | 'fast'", def: "'ultrafast'", desc: 'FFmpeg encoding preset.' },
    ],
    methods: [
      { name: 'transcodeToHLS(options)', type: 'Promise<{ masterPlaylist: string }>', def: '-', desc: 'Runs FFmpeg pipeline and returns the generated master.m3u8 path.' },
    ],
  },
};

export function mountPage(): void {
  const params = new URLSearchParams(window.location.search);
  let activePkgId = params.get('pkg') || 'player';
  if (!PACKAGE_DOCS[activePkgId]) activePkgId = 'player';

  const applyAccent = (pkgId: string) => {
    const meta = getPackageMeta(pkgId);
    if (meta) {
      document.documentElement.style.setProperty('--accent', meta.accent);
      document.documentElement.style.setProperty('--accent-hover', meta.accentHover);
    }
  };

  renderSiteChrome('docs');
  applyAccent(activePkgId);

  const sidebar = document.getElementById('docs-sidebar');
  const bodyEl = document.getElementById('docs-body');
  const searchEl = document.getElementById('docs-search-input') as HTMLInputElement | null;
  const minisiteBtn = document.getElementById('docs-open-minisite') as HTMLAnchorElement | null;

  const highlightCode = (raw: string): string => {
    const escaped = raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    return escaped.replace(
      /(\/\/[^\n]*|#[^\n]*)|('[^'\n]*'|"[^"\n]*")|(&lt;\/?[a-zA-Z0-9-]+)|(\b(?:import|from|const|let|await|new|true|false|null|undefined|npx|npm|install)\b)|(\b[a-zA-Z0-9_]+(?=:))/g,
      (match, comment, str, tag, kw, prop) => {
        if (comment) return `<span class="tok-comment">${comment}</span>`;
        if (str) return `<span class="tok-str">${str}</span>`;
        if (tag) return `<span class="tok-tag">${tag}</span>`;
        if (kw) return `<span class="tok-kw">${kw}</span>`;
        if (prop) return `<span class="tok-prop">${prop}</span>`;
        return match;
      }
    );
  };

  const renderTable = (rows: DocRow[], filter: string): string => {
    const filtered = filter
      ? rows.filter((r) =>
          `${r.name} ${r.type} ${r.desc}`.toLowerCase().includes(filter)
        )
      : rows;

    if (!filtered.length) {
      return '<p class="docs-section-sub" style="margin: 0;">No matching attributes in this section.</p>';
    }

    return `
      <div class="docs-table-wrap">
        <table class="docs-table">
          <thead>
            <tr>
              <th>Attribute / Name</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map(
                (r) => `
              <tr>
                <td><code class="docs-code-inline">${r.name}</code></td>
                <td class="docs-type-cell">${r.type}</td>
                <td><code class="docs-code-inline">${r.def}</code></td>
                <td>${r.desc}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  };

  const renderDocs = () => {
    const meta = getPackageMeta(activePkgId) || SUITE_PACKAGES_META[0];
    const doc = PACKAGE_DOCS[activePkgId] || PACKAGE_DOCS.player;
    const filter = (searchEl?.value || '').trim().toLowerCase();

    applyAccent(activePkgId);
    if (minisiteBtn) {
      minisiteBtn.href = meta.href;
      minisiteBtn.textContent = `Open ${meta.title} Minisite`;
    }

    if (sidebar) {
      sidebar.innerHTML = SUITE_PACKAGES_META.map(
        (p) => `
        <button
          type="button"
          class="docs-nav-btn"
          data-doc-pkg="${p.id}"
          style="--pkg-accent: ${p.accent};"
          ${p.id === activePkgId ? 'aria-current="page"' : ''}
        >
          <span class="docs-nav-logo" style="color: ${p.accent};">${p.logoSvg}</span>
          <span>${p.title}</span>
        </button>
      `
      ).join('');

      sidebar.querySelectorAll<HTMLButtonElement>('[data-doc-pkg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activePkgId = btn.dataset.docPkg || 'player';
          const url = new URL(window.location.href);
          url.searchParams.set('pkg', activePkgId);
          window.history.replaceState({}, '', url.pathname + url.search);
          renderDocs();
        });
      });
    }

    if (!bodyEl) return;

    bodyEl.innerHTML = `
      <section class="docs-section-card" style="border-color: ${meta.accent};">
        <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;">
          <div>
            <div class="editorial-pkg-mark" style="color: ${meta.accent}; margin-bottom: 0.45rem;">
              ${meta.logoSvg}
              <span>${meta.pkg}</span>
            </div>
            <h2 class="docs-section-title" style="font-size: 1.55rem;">${meta.title} Reference</h2>
            <p class="docs-section-sub" style="margin-bottom: 0;">${meta.summary}</p>
          </div>
          <div class="btn-group">
            <button type="button" class="btn btn-primary" id="copy-doc-install">Copy install</button>
            <a href="https://github.com/cristianobleve/extpackets/tree/main/packets/${meta.id}" target="_blank" rel="noopener noreferrer" class="btn">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>
              <span>GitHub</span>
            </a>
            <a href="https://www.npmjs.com/package/${meta.pkg}" target="_blank" rel="noopener noreferrer" class="btn">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M1.763 0C.786 0 0 .786 0 1.763v20.474C0 23.214.786 24 1.763 24h20.474c.977 0 1.763-.786 1.763-1.763V1.763C24 .786 23.214 0 22.237 0zM5.13 5.323l13.837.019-.009 13.836h-3.464l.01-10.382h-3.456L12.04 19.17H5.113z"/></svg>
              <span>npm</span>
            </a>
          </div>
        </div>
        <pre class="code-well" style="margin-top: 1rem;" id="doc-install-code">${highlightCode(doc.install)}</pre>
      </section>

      <section class="docs-section-card">
        <h3 class="docs-section-title">Quick Start (ESM / TypeScript &amp; CDN)</h3>
        <p class="docs-section-sub">Use via npm bundler or standalone browser script.</p>
        <div class="docs-code-grid">
          <div>
            <div class="code-well-head"><span>ES Modules / TypeScript</span></div>
            <div class="code-box-wrap">
              <pre class="code-well" id="doc-esm-code">${highlightCode(doc.esm)}</pre>
              <button type="button" class="code-copy-fab" data-copy-id="doc-esm-code" aria-label="Copy ES Modules snippet">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <span>Copy</span>
              </button>
            </div>
          </div>
          <div>
            <div class="code-well-head"><span>${activePkgId === 'transcoder' ? 'CLI Usage' : 'CDN / HTML'}</span></div>
            <div class="code-box-wrap">
              <pre class="code-well" id="doc-cdn-code">${highlightCode(doc.cdn)}</pre>
              <button type="button" class="code-copy-fab" data-copy-id="doc-cdn-code" aria-label="Copy CDN or CLI snippet">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <span>Copy</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="docs-section-card">
        <h3 class="docs-section-title">Options &amp; Attributes</h3>
        <p class="docs-section-sub">Top-level configuration properties accepted by ${meta.title}.</p>
        ${renderTable(doc.options, filter)}
      </section>

      ${
        doc.nestedRows
          ? `
        <section class="docs-section-card">
          <h3 class="docs-section-title">${doc.nestedTitle}</h3>
          <p class="docs-section-sub">${doc.nestedDesc}</p>
          ${renderTable(doc.nestedRows, filter)}
        </section>`
          : ''
      }

      <section class="docs-section-card">
        <h3 class="docs-section-title">Methods &amp; API</h3>
        <p class="docs-section-sub">Public instance methods exposed by ${meta.title}.</p>
        ${renderTable(doc.methods, filter)}
      </section>
    `;

    const copyBtn = document.getElementById('copy-doc-install');
    const installEl = document.getElementById('doc-install-code');
    if (copyBtn && installEl) {
      copyBtn.addEventListener('click', async () => {
        await navigator.clipboard?.writeText(installEl.textContent || '');
        copyBtn.textContent = 'Copied';
        window.setTimeout(() => {
          copyBtn.textContent = 'Copy install';
        }, 1500);
      });
    }

    bodyEl.querySelectorAll<HTMLButtonElement>('.code-copy-fab').forEach((fab) => {
      fab.addEventListener('click', async () => {
        const targetId = fab.dataset.copyId;
        const targetEl = targetId ? document.getElementById(targetId) : null;
        if (!targetEl) return;
        await navigator.clipboard?.writeText(targetEl.textContent || '');
        const label = fab.querySelector('span');
        if (label) {
          label.textContent = 'Copied';
          window.setTimeout(() => {
            label.textContent = 'Copy';
          }, 1500);
        }
      });
    });
  };

  searchEl?.addEventListener('input', renderDocs);
  renderDocs();

  registerPageCleanup(() => {
    document.documentElement.style.removeProperty('--accent');
    document.documentElement.style.removeProperty('--accent-hover');
  });
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
