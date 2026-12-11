import { DocumentIntelligence } from '../types';

export class IntelligenceExporter {
  /**
   * Export all document intelligence as a structured JSON file download
   */
  public static exportJson(intel: DocumentIntelligence, filename = 'document-intelligence.json'): void {
    const data = {
      extractedAt: new Date().toISOString(),
      metadata: intel.metadata,
      stats: intel.stats,
      contacts: {
        emails: intel.emails,
        phones: intel.phones,
        addresses: intel.addresses
      },
      links: intel.links,
      entities: intel.entities,
      financials: intel.financials,
      dates: intel.dates
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    this.triggerDownload(blob, filename);
  }

  /**
   * Export contacts as a standard vCard (.vcf) file
   */
  public static exportVCard(intel: DocumentIntelligence, filename = 'contacts.vcf'): void {
    const vcfLines: string[] = [];

    // Map extracted persons with matching emails/phones if on the same page
    const persons = intel.entities.filter(e => e.category === 'person' || e.category === 'signature');

    if (persons.length > 0) {
      for (const p of persons) {
        vcfLines.push('BEGIN:VCARD');
        vcfLines.push('VERSION:3.0');
        vcfLines.push(`FN:${p.name}`);

        // Find email on same page or first email
        const email = intel.emails.find(e => e.page === p.page) || intel.emails[0];
        if (email) {
          vcfLines.push(`EMAIL;TYPE=INTERNET:${email.email}`);
        }

        // Find phone on same page or first phone
        const phone = intel.phones.find(ph => ph.page === p.page) || intel.phones[0];
        if (phone) {
          vcfLines.push(`TEL;TYPE=CELL:${phone.formatted || phone.number}`);
        }

        vcfLines.push('NOTE:Extracted via @cristianobleve/pdf ExtPDF Vault');
        vcfLines.push('END:VCARD');
      }
    } else {
      // Fallback: create vCards for all distinct emails
      const uniqueEmails = Array.from(new Set(intel.emails.map(e => e.email)));
      for (const emailStr of uniqueEmails) {
        const username = emailStr.split('@')[0].replace(/[._]/g, ' ');
        const capName = username.replace(/\b\w/g, l => l.toUpperCase());

        vcfLines.push('BEGIN:VCARD');
        vcfLines.push('VERSION:3.0');
        vcfLines.push(`FN:${capName}`);
        vcfLines.push(`EMAIL;TYPE=INTERNET:${emailStr}`);
        vcfLines.push('NOTE:Extracted via @cristianobleve/pdf ExtPDF Vault');
        vcfLines.push('END:VCARD');
      }
    }

    const blob = new Blob([vcfLines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
    this.triggerDownload(blob, filename);
  }

  /**
   * Export summary table as CSV
   */
  public static exportCsv(intel: DocumentIntelligence, filename = 'extracted-entities.csv'): void {
    const rows: string[][] = [
      ['Category', 'Value', 'Details / Context', 'Page']
    ];

    for (const e of intel.emails) {
      rows.push(['Email', e.email, e.domain, e.page.toString()]);
    }
    for (const ph of intel.phones) {
      rows.push(['Phone', ph.number, ph.type, ph.page.toString()]);
    }
    for (const l of intel.links) {
      rows.push(['Link', l.url, l.domain, l.page.toString()]);
    }
    for (const ent of intel.entities) {
      rows.push([`Entity (${ent.category})`, ent.name, ent.context || '', ent.page.toString()]);
    }
    for (const fin of intel.financials) {
      rows.push(['Financial', `${fin.amount} ${fin.currency}`, fin.context || '', fin.page.toString()]);
    }

    const csvContent = rows
      .map(row => row.map(cell => `"${(cell || '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    this.triggerDownload(blob, filename);
  }

  private static triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
