import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { CompilerField } from '../types';

export interface SampleContractResult {
  bytes: Uint8Array;
  fields: CompilerField[];
}

/**
 * Generates a clean, realistic Service Agreement PDF with pre-mapped
 * normalized field coordinates ready for live compiling and signing.
 */
export async function generateSampleContractPdf(): Promise<SampleContractResult> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const ink = rgb(0.08, 0.08, 0.1);
  const muted = rgb(0.38, 0.38, 0.42);
  const rule = rgb(0.84, 0.84, 0.87);

  // Header
  page.drawText('PROFESSIONAL SERVICES AGREEMENT', {
    x: 56,
    y: height - 72,
    size: 18,
    font: fontBold,
    color: ink
  });

  page.drawText('Reference: MSA-2026-0412  |  Effective upon electronic execution', {
    x: 56,
    y: height - 94,
    size: 10,
    font: fontRegular,
    color: muted
  });

  page.drawLine({
    start: { x: 56, y: height - 110 },
    end: { x: width - 56, y: height - 110 },
    thickness: 0.75,
    color: rule
  });

  // Body paragraphs
  const paragraphs = [
    {
      title: '1. Parties and Scope',
      body: 'This Professional Services Agreement ("Agreement") is entered into between the Client identified below and Studio Meridian Ltd. ("Provider"). Provider agrees to deliver the software architecture, UI engineering, and deployment services described in the Statement of Work.'
    },
    {
      title: '2. Confidentiality and Data Integrity',
      body: 'Both parties agree to keep all non-public technical documentation, source code, and commercial terms strictly confidential. All executed copies of this document carry a SHA-256 cryptographic digest and an append-only audit trail recording signer identity, timestamp, and IP metadata.'
    },
    {
      title: '3. Electronic Execution',
      body: 'By applying an electronic signature below, the Signer affirms intent to be legally bound by this Agreement in accordance with applicable e-signature regulations including eIDAS (EU 910/2014), the US ESIGN Act, and UETA.'
    }
  ];

  let cursorY = height - 144;
  for (const section of paragraphs) {
    page.drawText(section.title, {
      x: 56,
      y: cursorY,
      size: 11.5,
      font: fontBold,
      color: ink
    });
    cursorY -= 18;

    const lines = wrapText(section.body, 82);
    for (const line of lines) {
      page.drawText(line, {
        x: 56,
        y: cursorY,
        size: 10,
        font: fontRegular,
        color: muted
      });
      cursorY -= 15;
    }
    cursorY -= 14;
  }

  // Form section header
  page.drawLine({
    start: { x: 56, y: height - 410 },
    end: { x: width - 56, y: height - 410 },
    thickness: 0.75,
    color: rule
  });

  page.drawText('SIGNER DETAILS AND EXECUTION', {
    x: 56,
    y: height - 436,
    size: 11,
    font: fontBold,
    color: ink
  });

  const drawLabelAndBox = (label: string, x: number, yTop: number, w: number, h: number) => {
    page.drawText(label, {
      x,
      y: height - yTop + 6,
      size: 8.5,
      font: fontBold,
      color: muted
    });
    page.drawRectangle({
      x,
      y: height - yTop - h,
      width: w,
      height: h,
      borderColor: rule,
      borderWidth: 0.9,
      color: rgb(0.975, 0.975, 0.98)
    });
  };

  drawLabelAndBox('FULL LEGAL NAME', 56, 466, 232, 34);
  drawLabelAndBox('EMAIL ADDRESS', 308, 466, 231, 34);
  drawLabelAndBox('COMPANY / ROLE', 56, 536, 232, 34);
  drawLabelAndBox('EXECUTION DATE', 308, 536, 231, 34);

  // Acceptance checkbox line
  page.drawRectangle({
    x: 56,
    y: height - 614,
    width: 16,
    height: 16,
    borderColor: rule,
    borderWidth: 0.9,
    color: rgb(0.975, 0.975, 0.98)
  });
  page.drawText('I acknowledge that I have read and accept the terms of this Agreement.', {
    x: 82,
    y: height - 610,
    size: 9.5,
    font: fontRegular,
    color: ink
  });

  // Signature box
  drawLabelAndBox('AUTHORIZED SIGNATURE', 56, 650, 326, 78);
  drawLabelAndBox('INITIALS', 402, 650, 137, 78);

  // Footer
  page.drawText('Generated locally with @cristianobleve/pdfcompiler. A Certificate of Completion is appended upon compilation.', {
    x: 56,
    y: 44,
    size: 8,
    font: fontRegular,
    color: muted
  });

  doc.setTitle('Professional Services Agreement (MSA-2026-0412)');
  doc.setAuthor('ExtPDF Compiler');
  doc.setSubject('Electronic Contract Execution Template');
  doc.setProducer('@cristianobleve/pdfcompiler');

  const bytes = await doc.save();

  const fields: CompilerField[] = [
    {
      id: 'signer_name',
      type: 'text',
      label: 'Full legal name',
      page: 1,
      x: 56 / width,
      y: 466 / height,
      width: 232 / width,
      height: 34 / height,
      required: true,
      placeholder: 'Jordan Ellis'
    },
    {
      id: 'signer_email',
      type: 'email',
      label: 'Email address',
      page: 1,
      x: 308 / width,
      y: 466 / height,
      width: 231 / width,
      height: 34 / height,
      required: true,
      placeholder: 'jordan@company.com'
    },
    {
      id: 'signer_role',
      type: 'text',
      label: 'Company / role',
      page: 1,
      x: 56 / width,
      y: 536 / height,
      width: 232 / width,
      height: 34 / height,
      required: false,
      placeholder: 'Operations Director'
    },
    {
      id: 'exec_date',
      type: 'date',
      label: 'Execution date',
      page: 1,
      x: 308 / width,
      y: 536 / height,
      width: 231 / width,
      height: 34 / height,
      required: true,
      value: new Date().toISOString().slice(0, 10)
    },
    {
      id: 'accept_terms',
      type: 'checkbox',
      label: 'Accept terms',
      page: 1,
      x: 56 / width,
      y: 598 / height,
      width: 16 / width,
      height: 16 / height,
      required: true,
      value: false
    },
    {
      id: 'signature_main',
      type: 'signature',
      label: 'Authorized signature',
      page: 1,
      x: 56 / width,
      y: 650 / height,
      width: 326 / width,
      height: 78 / height,
      required: true
    },
    {
      id: 'initials_main',
      type: 'initials',
      label: 'Initials',
      page: 1,
      x: 402 / width,
      y: 650 / height,
      width: 137 / width,
      height: 78 / height,
      required: false
    }
  ];

  return { bytes, fields };
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars) {
      lines.push(current.trim());
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current.trim()) lines.push(current.trim());
  return lines;
}
