# @cristianobleve/pdfcompiler

<p align="center">
  <img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-pdfcompiler.png" alt="ExtPackets PDF Compiler (@cristianobleve/pdfcompiler): Fill every field. Seal with proof." width="100%" /><br />
  <a href="https://extpackets.cristianobleve.com"><img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-credits-footer.png" alt="Part of ExtPackets by Cristiano Bleve" width="100%" /></a>
</p>

Apple-glass online PDF compiler and contract signing library with SHA-256 integrity hashing, IP address logging, hash-chained audit trails, ECDSA P-256 client sealing, and an embedded Certificate of Completion page.

## Install

```bash
npm install @cristianobleve/pdfcompiler
```

## Quick Start

```ts
import { PdfCompiler } from '@cristianobleve/pdfcompiler';
import '@cristianobleve/pdfcompiler/css';

const compiler = new PdfCompiler('#pdf-compiler', {
  loadSample: true,
  theme: 'studio-light',
  requireConsent: true,
  embedCertificatePage: true,
  onServerSeal: async (bundle, pdfBytes) => {
    // Send bundle + pdfBytes to your backend for authoritative IP verification,
    // X.509 PAdES signing, and RFC 3161 trusted timestamping.
    const res = await fetch('/api/contracts/seal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ envelopeId: bundle.envelopeId, finalHash: bundle.finalHashSha256 })
    });
    return res.json();
  },
  onCompiled: (result) => {
    console.log('Original SHA-256:', result.originalHash);
    console.log('Final SHA-256:', result.finalHash);
    console.log('Audit valid:', result.evidence.integrity.chainValid);
  }
});
```

## Legal Compliance Notes

This library provides the complete client-side signing experience and tamper-evident evidence structure:

- SHA-256 digest of the original and compiled PDF bytes
- Hash-chained audit trail (`previousEventHash` -> `eventHash`)
- Explicit electronic signature consent capture
- IP address, timezone, locale, and User-Agent logging
- Ephemeral ECDSA P-256 signature over the evidence payload
- Embedded Certificate of Completion final page

For **Simple Electronic Signatures (SES)** under eIDAS and **ESIGN / UETA** contracts, pair client-side execution with server-side IP capture (`x-forwarded-for` / `cf-connecting-ip`) and permanent immutable storage. For **Advanced / Qualified Electronic Signatures (AdES / QES)** and **PAdES-B-LTA**, integrate a server-side HSM/X.509 signing certificate and RFC 3161 Time Stamping Authority (TSA) via the `onServerSeal` hook.
