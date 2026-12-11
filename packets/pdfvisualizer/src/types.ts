export type ExtPDFTheme = 'studio-dark' | 'studio-light' | 'auto';
export type ExtPDFMode = 'reader' | 'intelligence';

export interface ExtPDFConfig {
  mode?: ExtPDFMode;
  theme?: ExtPDFTheme;
  accentColor?: string;
  workerSrc?: string;
  branding?: {
    title?: string;
    subtitle?: string;
    badge?: string;
    showLogo?: boolean;
    showPoweredBy?: boolean;
  };
  features?: {
    analyzer?: {
      enabled?: boolean;
      autoRun?: boolean;
      extractContacts?: boolean;
      extractLinks?: boolean;
      extractEntities?: boolean;
      extractFinancials?: boolean;
      extractDates?: boolean;
      detectCodiceFiscale?: boolean;
      detectVat?: boolean;
      highlightOnPage?: boolean;
      customPatterns?: Array<{
        name: string;
        regex: string;
        category: string;
      }>;
    };
    viewer?: {
      defaultZoom?: 'fit-width' | 'fit-page' | number;
      minZoom?: number;
      maxZoom?: number;
      showTitle?: boolean;
      showThumbnails?: boolean;
      enableSearch?: boolean;
      showPageNav?: boolean;
      showRotate?: boolean;
      showZoomControls?: boolean;
      showThemeToggle?: boolean;
      allowDownload?: boolean;
      allowPrint?: boolean;
      allowFullscreen?: boolean;
      renderTextLayer?: boolean;
    };
    export?: {
      allowJson?: boolean;
      allowCsv?: boolean;
      allowVCard?: boolean;
    };
  };
  sidebar?: {
    defaultOpen?: boolean;
    defaultTab?: 'intelligence' | 'contacts' | 'links' | 'entities' | 'thumbnails';
    position?: 'left' | 'right';
    width?: number;
  };
  security?: {
    allowCopy?: boolean;
    watermarkText?: string;
  };
  i18n?: {
    lang?: string;
    labels?: Record<string, string>;
  };
}

export interface ExtPDFOptions extends ExtPDFConfig {
  target: string | HTMLElement;
  src?: string | File | Blob | ArrayBuffer | Uint8Array;
  configUrl?: string;
  onLoaded?: (intelligence: DocumentIntelligence) => void;
  onPageChange?: (page: number) => void;
  onError?: (err: Error) => void;
}

export interface ExtractedEmail {
  email: string;
  page: number;
  domain: string;
  context?: string;
}

export interface ExtractedPhone {
  number: string;
  formatted: string;
  type: 'mobile' | 'landline' | 'international' | 'toll-free';
  page: number;
  context?: string;
}

export interface ExtractedAddress {
  raw: string;
  street?: string;
  city?: string;
  zip?: string;
  page: number;
}

export interface ExtractedLink {
  url: string;
  text?: string;
  domain: string;
  isSecure: boolean;
  isInternal: boolean;
  targetPage?: number;
  page: number;
}

export interface ExtractedEntity {
  name: string;
  category: 'person' | 'organization' | 'tax_id' | 'role' | 'signature' | 'custom';
  page: number;
  context?: string;
  confidence?: 'high' | 'medium';
}

export interface ExtractedFinancial {
  raw: string;
  amount: number;
  currency: string;
  page: number;
  context?: string;
}

export interface ExtractedDate {
  raw: string;
  iso?: string;
  page: number;
  context?: string;
}

export interface DocumentMetadata {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string;
  creator?: string;
  producer?: string;
  creationDate?: string;
  modDate?: string;
  pdfVersion?: string;
  isEncrypted?: boolean;
  filesize?: number;
}

export interface DocumentStats {
  pageCount: number;
  wordCount: number;
  charCount: number;
  readingTimeMinutes: number;
  language?: string;
}

export interface DocumentIntelligence {
  metadata: DocumentMetadata;
  stats: DocumentStats;
  emails: ExtractedEmail[];
  phones: ExtractedPhone[];
  addresses: ExtractedAddress[];
  links: ExtractedLink[];
  entities: ExtractedEntity[];
  financials: ExtractedFinancial[];
  dates: ExtractedDate[];
  allTextPerPage: Map<number, string>;
}
