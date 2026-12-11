import { ExtPDFConfig } from '../types';

export const DEFAULT_CONFIG: ExtPDFConfig = {
  mode: 'reader',
  theme: 'studio-dark',
  accentColor: '#ffffff',
  workerSrc: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs',
  branding: {
    title: 'PDF Document',
    subtitle: '',
    badge: '',
    showLogo: false,
    showPoweredBy: false
  },
  features: {
    analyzer: {
      enabled: false,
      autoRun: false,
      extractContacts: true,
      extractLinks: true,
      extractEntities: true,
      extractFinancials: true,
      extractDates: true,
      detectCodiceFiscale: true,
      detectVat: true,
      highlightOnPage: true,
      customPatterns: []
    },
    viewer: {
      defaultZoom: 'fit-width',
      minZoom: 0.5,
      maxZoom: 3.0,
      showThumbnails: true,
      enableSearch: true,
      allowDownload: true,
      allowPrint: true,
      allowFullscreen: true,
      renderTextLayer: true
    },
    export: {
      allowJson: true,
      allowCsv: true,
      allowVCard: true
    }
  },
  sidebar: {
    defaultOpen: false,
    defaultTab: 'intelligence',
    position: 'right',
    width: 360
  },
  security: {
    allowCopy: true,
    watermarkText: ''
  },
  i18n: {
    lang: 'en',
    labels: {
      loading: 'Loading and analyzing document...',
      dropPrompt: 'Drag a PDF file here or click to browse',
      pageOf: 'of',
      exportJson: 'Export JSON',
      exportVCard: 'Export Contacts (vCard)',
      exportCsv: 'Export CSV',
      copied: 'Copied to clipboard!',
      jumpToPage: 'Go to page',
      contacts: 'Contacts',
      links: 'Web Links',
      entities: 'Entities & Signers',
      financials: 'Financials & Dates',
      securityOverview: 'Certificate & Security',
      pages: 'Pages',
      searchPlaceholder: 'Search in document...',
      noMatches: 'No results',
      matchOf: 'of'
    }
  }
};

/**
 * Deep merge two or more objects
 */
export function deepMerge<T extends Record<string, any>>(...objects: Array<Partial<T> | undefined>): T {
  const result: any = {};

  for (const obj of objects) {
    if (!obj) continue;
    for (const key of Object.keys(obj)) {
      const val = (obj as any)[key];
      if (val === undefined) continue;

      if (val && typeof val === 'object' && !Array.isArray(val) && !(val instanceof HTMLElement) && !(val instanceof Blob)) {
        result[key] = deepMerge(result[key] || {}, val);
      } else {
        result[key] = val;
      }
    }
  }

  return result as T;
}

/**
 * Loads a configuration from a JSON URL or falls back gracefully
 */
export async function loadConfigFromUrl(url: string): Promise<ExtPDFConfig> {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`[ExtPDF] Failed to load config from ${url}, HTTP ${res.status}. Falling back to default.`);
      return {};
    }
    return await res.json();
  } catch (err) {
    console.warn(`[ExtPDF] Error loading config from ${url}:`, err);
    return {};
  }
}
