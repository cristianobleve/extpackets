export type CompilerTheme = 'studio-dark' | 'studio-light';

export type CompilerFieldType =
  | 'text'
  | 'email'
  | 'date'
  | 'checkbox'
  | 'signature'
  | 'initials';

export interface CompilerField {
  id: string;
  type: CompilerFieldType;
  label: string;
  /** 1-indexed PDF page number */
  page: number;
  /** Normalized X coordinate (0..1) from left edge of page */
  x: number;
  /** Normalized Y coordinate (0..1) from top edge of page */
  y: number;
  /** Normalized width (0..1) relative to page width */
  width: number;
  /** Normalized height (0..1) relative to page height */
  height: number;
  value?: string | boolean;
  required?: boolean;
  placeholder?: string;
}

export interface SignerIdentity {
  name?: string;
  email?: string;
  role?: string;
  ipAddress?: string;
  userAgent?: string;
  locale?: string;
  timezone?: string;
  consentAccepted?: boolean;
  consentAcceptedAt?: string;
  consentStatement?: string;
}

export interface SignaturePayload {
  mode: 'draw' | 'type' | 'upload';
  dataUrl: string;
  text?: string;
  fontFamily?: string;
  createdAt: string;
}

export type AuditEventType =
  | 'document_loaded'
  | 'field_updated'
  | 'consent_accepted'
  | 'signature_applied'
  | 'document_compiled'
  | 'document_downloaded'
  | 'certificate_exported';

export interface AuditEvent {
  id: string;
  type: AuditEventType;
  timestamp: string;
  actor: string;
  ipAddress: string;
  userAgent: string;
  documentHash: string;
  previousEventHash: string;
  eventHash: string;
  detail: string;
}

export interface EvidenceBundle {
  version: '1.0';
  envelopeId: string;
  title: string;
  createdAt: string;
  compiledAt: string;
  originalHashSha256: string;
  finalHashSha256: string;
  signer: Required<Pick<SignerIdentity, 'name' | 'email' | 'role' | 'ipAddress' | 'userAgent' | 'locale' | 'timezone' | 'consentAccepted' | 'consentStatement'>> & {
    consentAcceptedAt: string;
  };
  fieldSummary: Array<{
    id: string;
    label: string;
    type: CompilerFieldType;
    page: number;
    filled: boolean;
    valueHash: string;
  }>;
  auditTrail: AuditEvent[];
  integrity: {
    algorithm: 'SHA-256';
    chainValid: boolean;
    clientSignatureAlgorithm: 'ECDSA-P256-SHA256';
    clientSignatureBase64?: string;
    clientPublicKeyJwk?: JsonWebKey;
  };
  serverVerification?: {
    timestampToken?: string;
    verifiedAt?: string;
    authority?: string;
  };
  legalNotice: string;
}

export interface CompiledPdfResult {
  pdfBytes: Uint8Array;
  originalHash: string;
  finalHash: string;
  evidence: EvidenceBundle;
  filename: string;
}

export interface ExtPDFCompilerConfig {
  theme?: CompilerTheme;
  workerSrc?: string;
  title?: string;
  /** Optional HTTPS endpoint returning JSON `{ ip: "..." }` for client IP logging */
  ipEndpoint?: string | null;
  /** Disable automatic IP lookup if server passes authoritative IP via `signer.ipAddress` */
  autoFetchIp?: boolean;
  /** Append a tamper-evident Certificate of Completion page to the compiled PDF */
  embedCertificatePage?: boolean;
  /** Require explicit electronic signature consent before compiling */
  requireConsent?: boolean;
  consentStatement?: string;
  /** Pre-populated signer identity */
  signer?: SignerIdentity;
  /** Pre-configured interactive form and signature fields */
  fields?: CompilerField[];
  /** Optional hook to send the sealed EvidenceBundle to your backend for RFC 3161 TSA timestamping / KMS signing */
  onServerSeal?: (bundle: EvidenceBundle, pdfBytes: Uint8Array) => Promise<EvidenceBundle['serverVerification'] | void>;
  onCompiled?: (result: CompiledPdfResult) => void;
  onFieldChange?: (field: CompilerField) => void;
  onError?: (err: Error) => void;
}

export interface ExtPDFCompilerOptions extends ExtPDFCompilerConfig {
  target: string | HTMLElement;
  src?: string | File | Blob | ArrayBuffer | Uint8Array;
  /** When true and no src is provided, loads the built-in sample Service Agreement */
  loadSample?: boolean;
}
