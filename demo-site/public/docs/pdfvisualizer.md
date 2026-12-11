# PdfVisualizer (`@cristianobleve/pdfvisualizer`)

> Modular PDF viewer with thumbnail rail, text search, and Document Intelligence entity extraction.

## Installation

```bash
npm install @cristianobleve/pdfvisualizer
```

## ES Modules / TypeScript

```typescript
import { PdfVisualizer } from '@cristianobleve/pdfvisualizer';
import '@cristianobleve/pdfvisualizer/css';

const viewer = new PdfVisualizer('#pdf-viewer', {
  configUrl: './pdfvisualizer.config.json',
  src: '/docs/contract.pdf',
  theme: 'studio-light',
  mode: 'intelligence',
  onLoaded: (intel) => console.log(intel)
});
```

## CDN / HTML

```html
<link rel="stylesheet" href="https://cdn.cristianobleve.com/packets/pdfvisualizer/latest/pdf-visualizer.css" />
<script src="https://cdn.cristianobleve.com/packets/pdfvisualizer/latest/pdf-visualizer.min.js"></script>
<div id="pdf-viewer" style="height: 720px;"></div>
<script>
  new PdfVisualizer('#pdf-viewer', { src: '/doc.pdf', theme: 'studio-dark' });
</script>
```

## Options & Attributes

| Name | Type | Default | Description |
|---|---|---|---|
| `src` | `string \| File \| Blob \| ArrayBuffer \| Uint8Array` | `undefined` | PDF source URL or binary buffer. |
| `configUrl` | `string` | `undefined` | Remote JSON config URL merged with inline options. |
| `theme` | `'studio-dark' \| 'studio-light' \| 'auto'` | `'studio-dark'` | Studio dark, light, or system-matched theme. |
| `mode` | `'reader' \| 'intelligence'` | `'reader'` | Standard reader or Document Intelligence analyzer mode. |
| `accentColor` | `string` | `'#ffffff'` | Primary accent color override. |
| `workerSrc` | `string` | `pdf.js CDN` | Custom pdf.js Web Worker script URL. |
| `branding` | `Object` | `{}` | { title, subtitle, badge, showLogo, showPoweredBy }. |
| `sidebar` | `Object` | `{}` | { defaultOpen, defaultTab, position: "left" | "right", width }. |
| `security` | `Object` | `{}` | { allowCopy, watermarkText }. |
| `features` | `Object` | `{}` | Nested analyzer, viewer, and export feature toggles. |

## features.analyzer, features.viewer & features.export

Fine-grained control over Document Intelligence extraction and viewer toolbar.

| Name | Type | Default | Description |
|---|---|---|---|
| `features.analyzer.enabled / autoRun` | `boolean` | `false` | Enable client-side extraction and run automatically on load. |
| `features.analyzer.extractContacts / Links / Entities / Financials / Dates` | `boolean` | `true` | Toggle extraction categories (emails, phones, URLs, IBANs, totals, dates). |
| `features.analyzer.detectCodiceFiscale / detectVat` | `boolean` | `true` | Detect Italian tax IDs and VAT numbers. |
| `features.viewer.defaultZoom / showThumbnails / enableSearch` | `mixed` | `'fit-width'` | Configure initial zoom, thumbnail rail, and in-document search. |
| `features.viewer.allowDownload / allowPrint / allowFullscreen / showThemeToggle` | `boolean` | `true` | Toggle viewer toolbar actions. |
| `features.export.allowJson / allowCsv / allowVCard` | `boolean` | `true` | Enable JSON, CSV, and vCard (.vcf) intelligence export. |

## Methods & API

| Name | Type | Default | Description |
|---|---|---|---|
| `load(src)` | `Promise<void>` | `-` | Load a new PDF source and run analysis. |
| `setTheme(theme) / toggleTheme()` | `void` | `-` | Switch between studio-dark and studio-light. |
| `setZoom(scale) / goToPage(num)` | `void` | `-` | Adjust zoom or scroll to a specific page. |
| `getIntelligence()` | `DocumentIntelligence \| null` | `-` | Return extracted contacts, links, entities, financials, and dates. |
| `exportJson() / exportVCard() / exportCsv()` | `void` | `-` | Download extracted document intelligence. |
