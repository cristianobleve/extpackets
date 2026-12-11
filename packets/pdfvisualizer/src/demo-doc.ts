/**
 * Generates a valid multi-page PDF byte array without external dependencies
 * Contains rich Italian entity, contact, link, financial and fiscal test data.
 */
export function generateSamplePdfBytes(): Uint8Array {
  const page1Content = `
BT
/F1 18 Tf
50 730 Td
(CONTRATTO DI SERVIZI DIGITALI & ACCORDO DI RISERVATEZZA) Tj
ET
BT
/F1 11 Tf
50 690 Td
(Documento riservato emesso da Acme Security Solutions S.r.l.) Tj
0 -20 Td
(Sede Legale: Via Montenapoleone 12, CAP 20121 Milano) Tj
0 -20 Td
(Partita IVA: IT09876543210  -  Codice Fiscale: RSSMRC85M15F205Z) Tj
0 -25 Td
(Referente Ufficiale: Dott. Marco Rossi) Tj
0 -20 Td
(Email Primaria: info@acme-security.it  |  marco.rossi@acme-security.it) Tj
0 -20 Td
(Recapito Ufficio: +39 02 9876543  -  Mobile Personale: +39 348 1122334) Tj
0 -20 Td
(Portale di riferimento: https://extpackets.dev  e  https://cristianobleve.com) Tj
0 -30 Td
(DATI FINANZIARI & CORRISPETTIVO) Tj
0 -20 Td
(Il corrispettivo pattuito per l'esecuzione della sicurezza ammonta a EUR 14.500,00.) Tj
0 -20 Td
(Data stipula: 15 Ottobre 2024  -  Milano) Tj
0 -40 Td
(Firma autorizzata: Dott. Marco Rossi) Tj
ET
`.trim();

  const page2Content = `
BT
/F1 18 Tf
50 730 Td
(ALLEGATO TECNICO - ARCHITETTURA CLOUD & AUDIT) Tj
ET
BT
/F1 11 Tf
50 690 Td
(Infrastruttura gestita in cooperazione con NextGen Enterprise S.p.A.) Tj
0 -20 Td
(Sede Operativa: Corso Vittorio Emanuele 84, CAP 00186 Roma) Tj
0 -25 Td
(Responsabile Tecnico di Progetto: Ing. Sofia Bianchi) Tj
0 -20 Td
(Email di contatto: sofia.bianchi@cloud-partner.com) Tj
0 -20 Td
(Linea Diretta NOC: +39 06 5544332) Tj
0 -20 Td
(Repository ufficiale: https://github.com/cristianobleve/extpackets) Tj
0 -30 Td
(SPECIFICHE DI RILASCIO & CANONE) Tj
0 -20 Td
(Canone manutenzione programmata annuale: 2.800,00 EUR) Tj
0 -20 Td
(Termine completamento collaudo: 2024-11-30) Tj
0 -40 Td
(Firmato da: Ing. Sofia Bianchi e Dott. Marco Rossi) Tj
ET
`.trim();

  const p1Len = new TextEncoder().encode(page1Content).length;
  const p2Len = new TextEncoder().encode(page2Content).length;

  const pdfString = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>
endobj
4 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 7 0 R >>
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
6 0 obj
<< /Length ${p1Len} >>
stream
${page1Content}
endstream
endobj
7 0 obj
<< /Length ${p2Len} >>
stream
${page2Content}
endstream
endobj
xref
0 8
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000227 00000 n 
0000000339 00000 n 
0000000406 00000 n 
0000000500 00000 n 
trailer
<< /Size 8 /Root 1 0 R /Info << /Title (Contratto di Servizi Digitali & NDA) /Author (Cristiano Bleve) /Creator (ExtPDF Intelligence Generator) >> >>
startxref
650
%%EOF`;

  return new TextEncoder().encode(pdfString);
}
