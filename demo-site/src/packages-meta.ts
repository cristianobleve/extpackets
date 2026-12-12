export interface SuitePackageMeta {
  id: 'player' | 'audio' | 'lightbox' | 'uploader' | 'pdfvisualizer' | 'pdfcompiler' | 'transcoder';
  href: string;
  title: string;
  shortLabel: string;
  pkg: string;
  accent: string;
  accentHover: string;
  headline: string;
  summary: string;
  highlights: string[];
  snippet: string;
  logoSvg: string;
}

export const EXT_PACKETS_BRAND_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><path d="M13 17h8M17 13v8"/></svg>`;

export const SUITE_PACKAGES_META: SuitePackageMeta[] = [
  {
    id: 'player',
    href: '/player',
    title: 'ExtPlayer',
    shortLabel: 'Player',
    pkg: '@cristianobleve/player',
    accent: '#2563eb',
    accentHover: '#1d4ed8',
    headline: 'Adaptive video playback built for every viewport.',
    summary: 'SmartMediaEngine routes MP4, WebM, HLS, DASH, YouTube, Vimeo, and Widevine or FairPlay DRM streams through a single container-query interface.',
    highlights: ['Container-driven scaling', 'Shaka DASH & HLS', 'Widevine, FairPlay & PlayReady'],
    snippet: `import { PlayerCore } from '@cristianobleve/player';\n\nnew PlayerCore('#video', {\n  src: '/media/master.m3u8',\n  theme: 'monochrome'\n});`,
    logoSvg: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4" width="19" height="16" rx="4"/><polygon points="10,8.5 16.5,12 10,15.5" fill="currentColor" stroke="none"/></svg>`,
  },
  {
    id: 'audio',
    href: '/audio',
    title: 'ExtAudio',
    shortLabel: 'Audio',
    pkg: '@cristianobleve/audio',
    accent: '#047857',
    accentHover: '#065f46',
    headline: 'Real-time Web Audio waveforms and podcast queues.',
    summary: 'Seven responsive layout variants with live frequency analysis, RSS XML feed parsing, variable speed cycling, and ambient artwork tinting.',
    highlights: ['Web Audio spectrum visualizer', '7 adaptive layout variants', 'RSS & XML podcast parser'],
    snippet: `import { ExtAudio } from '@cristianobleve/audio';\n\nnew ExtAudio({\n  target: '#audio',\n  variant: 'standard',\n  playlist: [{ id: 1, title: 'Track', artist: 'Studio', src: '/audio.mp3' }]\n});`,
    logoSvg: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="10" x2="4" y2="14"/><line x1="8" y1="6" x2="8" y2="18"/><line x1="12" y1="3.5" x2="12" y2="20.5"/><line x1="16" y1="7" x2="16" y2="17"/><line x1="20" y1="10" x2="20" y2="14"/></svg>`,
  },
  {
    id: 'lightbox',
    href: '/lightbox',
    title: 'ExtLightbox',
    shortLabel: 'Lightbox',
    pkg: '@cristianobleve/lightbox',
    accent: '#b45309',
    accentHover: '#92400e',
    headline: 'Tactile image and video inspection with gesture zoom.',
    summary: 'Multi-touch pinch-zoom, bounded drag panning, 90-degree rotation, mixed video slides, and optional focus-loss DRM blackout protection.',
    highlights: ['Pinch-zoom & drag pan', 'Mixed image & video slides', 'Focus-loss DRM shield'],
    snippet: `import { ExtLightbox } from '@cristianobleve/lightbox';\n\nconst gallery = new ExtLightbox({\n  allowZoom: true,\n  items: [{ src: '/frame.jpg', caption: 'Studio Still' }]\n});\ngallery.open(0);`,
    logoSvg: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8"/><path d="M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8"/><path d="M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16"/><path d="M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><circle cx="12" cy="12" r="3.2"/></svg>`,
  },
  {
    id: 'uploader',
    href: '/uploader',
    title: 'ExtUploader',
    shortLabel: 'Uploader',
    pkg: '@cristianobleve/uploader',
    accent: '#7c3aed',
    accentHover: '#6d28d9',
    headline: 'Chunked file transfers with instant client validation.',
    summary: 'Drag-and-drop and clipboard paste with wildcard MIME checks, automatic chunk splitting, per-file abort controllers, and thumbnail previews.',
    highlights: ['Sequential file chunking', 'Clipboard paste support', 'Cancel, retry & preview queue'],
    snippet: `import { ExtUploader } from '@cristianobleve/uploader';\n\nnew ExtUploader({\n  target: '#dropzone',\n  endpoint: '/api/upload',\n  chunkSizeMB: 5\n});`,
    logoSvg: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4.5"/><path d="M7.5 9 12 4.5 16.5 9"/><path d="M4 15.5v2A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5v-2"/></svg>`,
  },
  {
    id: 'pdfvisualizer',
    href: '/pdfvisualizer',
    title: 'PdfVisualizer',
    shortLabel: 'PDF',
    pkg: '@cristianobleve/pdfvisualizer',
    accent: '#e11d48',
    accentHover: '#be123c',
    headline: 'PDF rendering paired with client-side entity extraction.',
    summary: 'Multi-page canvas rendering with synchronized thumbnail rail, text search, and automated extraction of contacts, IBANs, dates, and totals.',
    highlights: ['Client-side entity extraction', 'JSON, CSV & vCard export', 'Studio Light & Dark themes'],
    snippet: `import { PdfVisualizer } from '@cristianobleve/pdfvisualizer';\n\nnew PdfVisualizer('#pdf', {\n  src: '/docs/contract.pdf',\n  theme: 'studio-light'\n});`,
    logoSvg: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.5h7.5L19 8.5v12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20.5v-15A1.5 1.5 0 0 1 6.5 3.5Z"/><path d="M14 3.5V8.5h5"/><path d="M8.5 13h7M8.5 16.5h4.5"/></svg>`,
  },
  {
    id: 'pdfcompiler',
    href: '/pdfcompiler',
    title: 'PdfCompiler',
    shortLabel: 'Sign',
    pkg: '@cristianobleve/pdfcompiler',
    accent: '#111114',
    accentHover: '#27272a',
    headline: 'Compile, sign, and seal contracts with tamper-evident audit trails.',
    summary: 'Apple-glass contract compiler with live field overlays, draw/type/upload signatures, SHA-256 digest pair, IP capture, ECDSA P-256 sealing, and embedded Certificate of Completion.',
    highlights: ['SHA-256 hash-chained audit', 'IP & consent recording', 'Embedded Certificate PDF'],
    snippet: `import { PdfCompiler } from '@cristianobleve/pdfcompiler';\n\nnew PdfCompiler('#compiler', {\n  loadSample: true,\n  theme: 'studio-light'\n});`,
    logoSvg: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3.5H7.5A2.5 2.5 0 0 0 5 6v12a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18V8.5L14 3.5Z"/><polyline points="14 3.5 14 8.5 19 8.5"/><polyline points="9 14 11 16 15 12"/></svg>`,
  },
  {
    id: 'transcoder',
    href: '/transcoder',
    title: 'Transcoder',
    shortLabel: 'Transcoder',
    pkg: '@cristianobleve/transcoder',
    accent: '#0e7490',
    accentHover: '#155e75',
    headline: 'Multi-bitrate HLS ladders from one CLI command.',
    summary: 'Generates aligned-keyframe .ts segments and master.m3u8 playlists tuned for ExtPlayer adaptive streaming in Node.js or CLI pipelines.',
    highlights: ['Master & variant playlists', 'Aligned GOP keyframes', 'CLI & Node.js ESM API'],
    snippet: `import { transcodeToHLS } from '@cristianobleve/transcoder';\n\nawait transcodeToHLS({\n  inputPath: './master.mp4',\n  outputDir: './dist/hls',\n  preset: 'ultrafast'\n});`,
    logoSvg: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h6l3 5 7-5"/><path d="M4 17h6l3-5 7 5"/><circle cx="20" cy="7" r="1.5" fill="currentColor" stroke="none"/><circle cx="20" cy="17" r="1.5" fill="currentColor" stroke="none"/></svg>`,
  },
];

export function getPackageMeta(id: string): SuitePackageMeta | undefined {
  return SUITE_PACKAGES_META.find((p) => p.id === id);
}
