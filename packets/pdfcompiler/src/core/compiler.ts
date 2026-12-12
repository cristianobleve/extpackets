import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  CompilerField,
  CompiledPdfResult,
  EvidenceBundle,
  ExtPDFCompilerConfig,
  SignaturePayload
} from '../types';
import { AuditTrail } from './audit';
import {
  generateEphemeralSigningKeyPair,
  sha256Hex,
  signPayloadWithEcdsa,
  verifyEvidenceBundle
} from './crypto';

const DEFAULT_CONSENT_STATEMENT =
  'I consent to conduct this transaction electronically and intend my electronic signature to carry the same legal effect as a handwritten signature.';

export interface CompileInput {
  originalBytes: Uint8Array;
  originalHash: string;
  fields: CompilerField[];
  signatures: Map<string, SignaturePayload>;
  audit: AuditTrail;
  config: ExtPDFCompilerConfig;
  title: string;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const parts = dataUrl.split(',');
  const base64 = parts[1] || '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function safePdfText(value: string): string {
  // Standard Helvetica in pdf-lib only encodes WinAnsi cleanly; strip unsupported glyphs gracefully.
  return value.replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

function clipToWidth(text: string, font: any, size: number, maxWidth: number): string {
  const clean = safePdfText(text);
  if (!clean || font.widthOfTextAtSize(clean, size) <= maxWidth) return clean;
  const ellipsis = '...';
  let out = clean;
  while (out.length > 0 && font.widthOfTextAtSize(out + ellipsis, size) > maxWidth) {
    out = out.slice(0, -1);
  }
  return out.length > 0 ? out + ellipsis : '';
}

function wrapPdfWords(text: string, maxChars: number): string[] {
  const words = safePdfText(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars && current) {
      lines.push(current.trim());
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current.trim()) lines.push(current.trim());
  return lines;
}

/**
 * Compiles filled form fields, embeds signatures as crisp PNGs, appends an optional
 * tamper-evident Certificate of Completion page, hashes the final PDF, and returns
 * a sealed EvidenceBundle with hash-chained audit trail and ECDSA client signature.
 */
export async function compileSignedPdf(input: CompileInput): Promise<CompiledPdfResult> {
  const { originalBytes, originalHash, fields, signatures, audit, config, title } = input;

  const pdfDoc = await PDFDocument.load(originalBytes, { ignoreEncryption: true });
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);
  const pages = pdfDoc.getPages();

  const ink = rgb(0.08, 0.08, 0.11);
  const muted = rgb(0.38, 0.38, 0.43);
  const rule = rgb(0.82, 0.82, 0.86);

  // Embed each field onto its target page
  for (const field of fields) {
    const pageIndex = Math.max(0, Math.min(pages.length - 1, field.page - 1));
    const page = pages[pageIndex];
    const { width: pW, height: pH } = page.getSize();

    const x = field.x * pW;
    const w = field.width * pW;
    const h = field.height * pH;
    const yBottom = pH - (field.y + field.height) * pH;

    if (field.type === 'checkbox') {
      if (field.value === true) {
        page.drawLine({
          start: { x: x + w * 0.22, y: yBottom + h * 0.5 },
          end: { x: x + w * 0.42, y: yBottom + h * 0.24 },
          thickness: Math.max(1.5, w * 0.12),
          color: ink
        });
        page.drawLine({
          start: { x: x + w * 0.42, y: yBottom + h * 0.24 },
          end: { x: x + w * 0.82, y: yBottom + h * 0.78 },
          thickness: Math.max(1.5, w * 0.12),
          color: ink
        });
      }
      continue;
    }

    if (field.type === 'signature' || field.type === 'initials') {
      const sig = signatures.get(field.id);
      if (sig?.dataUrl) {
        try {
          const imgBytes = dataUrlToBytes(sig.dataUrl);
          const embeddedImg = sig.dataUrl.startsWith('data:image/jpeg')
            ? await pdfDoc.embedJpg(imgBytes)
            : await pdfDoc.embedPng(imgBytes);
          const dims = embeddedImg.scaleToFit(w - 6, h - 6);
          page.drawImage(embeddedImg, {
            x: x + (w - dims.width) / 2,
            y: yBottom + (h - dims.height) / 2,
            width: dims.width,
            height: dims.height
          });
        } catch {
          // Fallback to typed text if image decoding fails
          if (sig.text) {
            page.drawText(safePdfText(sig.text), {
              x: x + 8,
              y: yBottom + h * 0.35,
              size: Math.min(20, h * 0.42),
              font: fontBold,
              color: ink
            });
          }
        }
      }
      continue;
    }

    const strVal = typeof field.value === 'string' ? safePdfText(field.value.trim()) : '';
    if (strVal) {
      const fontSize = Math.min(11.5, Math.max(8, h * 0.36));
      const boxMaxWidth = Math.max(20, w - 16);
      const clipped = clipToWidth(strVal, fontRegular, fontSize, boxMaxWidth);
      page.drawText(clipped, {
        x: x + 8,
        y: yBottom + (h - fontSize) / 2 + 1,
        size: fontSize,
        font: fontRegular,
        color: ink
      });
    }
  }

  const signerName =
    config.signer?.name ||
    String(fields.find((f) => f.id === 'signer_name' || f.label.toLowerCase().includes('name'))?.value || 'Signer');
  const signerEmail =
    config.signer?.email ||
    String(fields.find((f) => f.type === 'email')?.value || 'not-provided');
  const signerRole =
    config.signer?.role ||
    String(fields.find((f) => f.id === 'signer_role' || f.label.toLowerCase().includes('role'))?.value || 'Authorized Signer');
  const consentStatement = config.consentStatement || DEFAULT_CONSENT_STATEMENT;
  const compiledAt = new Date().toISOString();

  await audit.record(
    'document_compiled',
    signerName,
    originalHash,
    `Compiled ${fields.length} field(s) and ${signatures.size} signature(s)`
  );

  // Embed Certificate of Completion page if enabled
  if (config.embedCertificatePage !== false) {
    const certPage = pdfDoc.addPage([595.28, 841.89]);
    const { width: cW, height: cH } = certPage.getSize();

    certPage.drawText('CERTIFICATE OF COMPLETION', {
      x: 52,
      y: cH - 64,
      size: 16,
      font: fontBold,
      color: ink
    });

    certPage.drawText(`Envelope ID: ${audit.envelopeId}`, {
      x: 52,
      y: cH - 86,
      size: 9.5,
      font: fontMono,
      color: muted
    });

    certPage.drawText(`Completed At (UTC): ${compiledAt}`, {
      x: 52,
      y: cH - 102,
      size: 9.5,
      font: fontMono,
      color: muted
    });

    certPage.drawLine({
      start: { x: 52, y: cH - 116 },
      end: { x: cW - 52, y: cH - 116 },
      thickness: 0.75,
      color: rule
    });

    let y = cH - 142;

    const writeKV = (k: string, v: string, mono = false) => {
      const activeFont = mono ? fontMono : fontRegular;
      const activeSize = mono ? 8.2 : 9.2;
      const maxValWidth = cW - 242;
      certPage.drawText(safePdfText(k), { x: 52, y, size: 8.5, font: fontBold, color: muted });
      certPage.drawText(clipToWidth(v, activeFont, activeSize, maxValWidth), {
        x: 190,
        y,
        size: activeSize,
        font: activeFont,
        color: ink
      });
      y -= 17;
    };

    certPage.drawText('DOCUMENT INTEGRITY', { x: 52, y, size: 10, font: fontBold, color: ink });
    y -= 20;
    writeKV('TITLE', title);
    writeKV('ORIGINAL SHA-256', originalHash, true);
    writeKV('STATUS', 'Compiled & Client-Sealed (ECDSA P-256)');

    y -= 8;
    certPage.drawText('SIGNER IDENTITY', { x: 52, y, size: 10, font: fontBold, color: ink });
    y -= 20;
    writeKV('FULL NAME', signerName);
    writeKV('EMAIL', signerEmail);
    writeKV('ROLE', signerRole);
    writeKV('IP ADDRESS', audit.getIpAddress(), true);
    writeKV('TIMEZONE', Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
    const uaLines = wrapPdfWords(audit.getUserAgent(), 68).slice(0, 2);
    certPage.drawText('USER AGENT', { x: 52, y, size: 8.5, font: fontBold, color: muted });
    for (const uaLine of uaLines) {
      certPage.drawText(uaLine, { x: 190, y, size: 8.4, font: fontRegular, color: ink });
      y -= 12;
    }
    y -= 6;

    y -= 6;
    certPage.drawText('ELECTRONIC CONSENT', { x: 52, y, size: 10, font: fontBold, color: ink });
    y -= 18;
    for (const cLine of wrapPdfWords(consentStatement, 96)) {
      certPage.drawText(cLine, { x: 52, y, size: 8.5, font: fontRegular, color: muted });
      y -= 13;
    }
    y -= 12;

    certPage.drawLine({
      start: { x: 52, y: y + 6 },
      end: { x: cW - 52, y: y + 6 },
      thickness: 0.75,
      color: rule
    });

    y -= 14;
    certPage.drawText('TAMPER-EVIDENT AUDIT TRAIL', { x: 52, y, size: 10, font: fontBold, color: ink });
    y -= 18;

    const recentEvents = audit.getEvents().slice(-14);
    for (const evt of recentEvents) {
      if (y < 96) break;
      const line = `${evt.timestamp.slice(0, 19)}Z  ${evt.type.toUpperCase()}  [${evt.ipAddress}]`;
      certPage.drawText(safePdfText(line), { x: 52, y, size: 7.8, font: fontBold, color: ink });
      y -= 11;
      certPage.drawText(safePdfText(`${evt.detail.slice(0, 62)}  |  hash: ${evt.eventHash.slice(0, 24)}...`), {
        x: 52,
        y,
        size: 7.4,
        font: fontMono,
        color: muted
      });
      y -= 15;
    }

    // Legal notice footer
    certPage.drawLine({
      start: { x: 52, y: 66 },
      end: { x: cW - 52, y: 66 },
      thickness: 0.6,
      color: rule
    });
    certPage.drawText(
      'Notice: This client-side evidence record documents document hash, signer consent, IP, and event chain. For Qualified Electronic',
      { x: 52, y: 52, size: 7.2, font: fontRegular, color: muted }
    );
    certPage.drawText(
      'Signatures (QES) under eIDAS, attach a server-side X.509 certificate and RFC 3161 timestamp via the onServerSeal hook.',
      { x: 52, y: 41, size: 7.2, font: fontRegular, color: muted }
    );
  }

  pdfDoc.setTitle(title);
  pdfDoc.setSubject('Electronically Executed PDF Document');
  pdfDoc.setProducer('@cristianobleve/pdfcompiler');
  pdfDoc.setModificationDate(new Date(compiledAt));

  const pdfBytes = await pdfDoc.save();
  const finalHash = await sha256Hex(pdfBytes);

  // Build hashed field summary (never exposing raw secret inputs unnecessarily)
  const fieldSummary = await Promise.all(
    fields.map(async (f) => {
      const sig = signatures.get(f.id);
      const rawValue = f.type === 'signature' || f.type === 'initials'
        ? (sig?.dataUrl || '')
        : String(f.value ?? '');
      const filled = f.type === 'checkbox'
        ? f.value === true
        : rawValue.trim().length > 0;
      return {
        id: f.id,
        label: f.label,
        type: f.type,
        page: f.page,
        filled,
        valueHash: await sha256Hex(`${f.id}:${rawValue}`)
      };
    })
  );

  const events = audit.getEvents();
  const partialBundle: EvidenceBundle = {
    version: '1.0',
    envelopeId: audit.envelopeId,
    title,
    createdAt: audit.createdAt,
    compiledAt,
    originalHashSha256: originalHash,
    finalHashSha256: finalHash,
    signer: {
      name: signerName,
      email: signerEmail,
      role: signerRole,
      ipAddress: audit.getIpAddress(),
      userAgent: audit.getUserAgent(),
      locale: typeof navigator !== 'undefined' ? navigator.language : 'en-US',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      consentAccepted: Boolean(config.signer?.consentAccepted ?? true),
      consentAcceptedAt: config.signer?.consentAcceptedAt || compiledAt,
      consentStatement
    },
    fieldSummary,
    auditTrail: events,
    integrity: {
      algorithm: 'SHA-256',
      chainValid: false,
      clientSignatureAlgorithm: 'ECDSA-P256-SHA256'
    },
    legalNotice:
      'Electronic signature evidence generated with SHA-256 hashing, IP logging, and a hash-chained audit trail. For full eIDAS QES / PAdES-B-LTA compliance, seal this bundle on your backend with an X.509 signing certificate and RFC 3161 trusted timestamp authority via onServerSeal.'
  };

  const verification = await verifyEvidenceBundle(partialBundle);
  partialBundle.integrity.chainValid = verification.valid;

  const keyPair = await generateEphemeralSigningKeyPair();
  if (keyPair) {
    const signable = JSON.stringify({
      envelopeId: partialBundle.envelopeId,
      originalHashSha256: partialBundle.originalHashSha256,
      finalHashSha256: partialBundle.finalHashSha256,
      compiledAt: partialBundle.compiledAt,
      lastEventHash: events[events.length - 1]?.eventHash || ''
    });
    const signed = await signPayloadWithEcdsa(keyPair, signable);
    partialBundle.integrity.clientSignatureBase64 = signed.signatureBase64;
    partialBundle.integrity.clientPublicKeyJwk = signed.publicKeyJwk;
  }

  if (config.onServerSeal) {
    const serverRes = await config.onServerSeal(partialBundle, pdfBytes);
    if (serverRes) {
      partialBundle.serverVerification = serverRes;
    }
  }

  const baseName = title.replace(/\.pdf$/i, '').replace(/[^\w.-]+/g, '-').replace(/-+/g, '-');
  const filename = `${baseName || 'document'}-signed.pdf`;

  return {
    pdfBytes,
    originalHash,
    finalHash,
    evidence: partialBundle,
    filename
  };
}
