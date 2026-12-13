<p align="center">
  <img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-pdfvisualizer.png" alt="ExtPackets PDF Visualizer (@cristianobleve/pdfvisualizer): Read deeper. Index every detail." width="100%" /><br />
  <a href="https://extpackets.cristianobleve.com"><img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-credits-footer.png" alt="Part of ExtPackets by Cristiano Bleve" width="100%" /></a>
</p>

# @cristianobleve/pdfvisualizer (PdfVisualizer) 📑⚡

> Modular, high-performance PDF Visualizer & Automated Document Intelligence Analyzer with a studio aesthetic.

Part of the **[extpackets](https://github.com/cristianobleve/extpackets)** suite.

![PdfVisualizer Badge](https://img.shields.io/badge/extpackets-PdfVisualizer-0572EC?style=for-the-badge&logo=pdf)
[![npm](https://img.shields.io/npm/v/@cristianobleve/pdfvisualizer.svg?style=flat-square)](https://www.npmjs.com/package/@cristianobleve/pdfvisualizer)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](https://opensource.org/licenses/MIT)

---

## ✨ Features

- **Studio Aesthetic**: Monochrome obsidian dark mode, clean light mode, crisp typography, and refined status pills.
- 🔍 **Realtime Document Intelligence & Analyzer**:
  - 📧 **Contacts**: Automated regex RFC 5322 email extraction, local/international phone numbers (+39, +1, landlines, mobile), addresses, and social handles.
  - 🔗 **Links**: Embedded PDF link annotations + raw text URLs with automated HTTPS security validation.
  - 👤 **Entities & People**: Professional honorifics (Dott., Ing., Avv., Prof., Dr.), signature detection ("Firmato da:", "Prepared by:"), corporate entities (S.r.l., S.p.A., LLC, Inc.).
  - 💳 **Tax IDs & Fiscal Data**: Italian Codice Fiscale, Partita IVA, VAT numbers.
  - 💶 **Financial & Timeline**: Currency totals (€, $, £, CHF) and chronological dates.
- 🎯 **Interactive Source Navigation**: Click any extracted contact, link, or entity to jump straight to that page in the PDF!
- ⚙️ **Full-Modular `.config.json`**: Configure visible modules, default zoom, sidebar position, auto-extraction toggles, custom regex rules, and export options in a single JSON file without altering embed code.
- 🚀 **Zero-Backend & Client-Side Secure**: Runs 100% in the browser with Web Workers. No file is ever transmitted to an external server.
- 📦 **Export Engine**: 1-click export to structured JSON, contacts to vCard (`.vcf`), and CSV tables.

---

## 📦 Installation

### NPM / ES Modules

```bash
npm install @cristianobleve/pdfvisualizer
```

```javascript
import PdfVisualizer from '@cristianobleve/pdfvisualizer';
import '@cristianobleve/pdfvisualizer/css';

const viewer = new PdfVisualizer('#pdf-container', {
  configUrl: './pdfvisualizer.config.json', // centralized modular config
  src: 'https://example.com/sample.pdf',
  onLoaded: (intelligence) => {
    console.log('Document Intelligence Ready:', intelligence);
  }
});
```

### CDN / HTML Script Tag

```html
<!-- Stylesheet -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@cristianobleve/pdfvisualizer/dist/pdf-visualizer.css">

<!-- Container -->
<div id="pdf-container" style="width: 100%; height: 750px;"></div>

<!-- Bundle -->
<script src="https://cdn.jsdelivr.net/npm/@cristianobleve/pdfvisualizer/dist/pdf-visualizer.min.js"></script>
<script>
  const viewer = new PdfVisualizer('#pdf-container', {
    configUrl: './pdfvisualizer.config.json',
    src: './contratto.pdf',
    theme: 'studio-dark'
  });
</script>
```

---

## ⚙️ Modular Configuration (`ext-pdf.config.json`)

You can control all features, themes, and extraction settings externally via `ext-pdf.config.json`:

```json
{
  "theme": "studio-dark",
  "accentColor": "#0572EC",
  "branding": {
    "title": "PdfVisualizer Vault & Intelligence",
    "subtitle": "Secured Document Inspection",
    "badge": "Enterprise Secured"
  },
  "features": {
    "analyzer": {
      "enabled": true,
      "autoRun": true,
      "extractContacts": true,
      "extractLinks": true,
      "extractEntities": true,
      "extractFinancials": true,
      "extractDates": true,
      "detectCodiceFiscale": true,
      "detectVat": true
    },
    "viewer": {
      "defaultZoom": "fit-width",
      "showThumbnails": true,
      "enableSearch": true,
      "allowDownload": true,
      "allowPrint": true
    },
    "export": {
      "allowJson": true,
      "allowCsv": true,
      "allowVCard": true
    }
  },
  "sidebar": {
    "defaultOpen": true,
    "defaultTab": "intelligence",
    "position": "right"
  }
}
```

---

## 🛠️ API Methods

| Method | Description |
|---|---|
| `load(src)` | Loads a PDF from URL, File, Blob, or ArrayBuffer and triggers analysis |
| `setTheme('studio-dark' \| 'studio-light')` | Switch between Dark Studio and Light Studio themes |
| `toggleTheme()` | Toggles theme dynamically |
| `setZoom('fit-width' \| 'fit-page' \| number)` | Adjusts zoom scale |
| `rotateClockwise()` | Rotates document 90° clockwise |
| `goToPage(pageNum)` | Smoothly scrolls to a given page |
| `getIntelligence()` | Returns the complete `DocumentIntelligence` object |
| `exportJson()` | Downloads intelligence as structured JSON |
| `exportVCard()` | Downloads contacts as standard `.vcf` file |
| `exportCsv()` | Downloads extracted data as CSV |
| `copyToClipboard(text)` | Copies text with a toast alert |

---

## 📄 License

MIT © [Cristiano Bleve](https://cristianobleve.com)
