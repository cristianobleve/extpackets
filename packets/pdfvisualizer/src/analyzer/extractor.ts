import {
  ExtractedEmail,
  ExtractedPhone,
  ExtractedAddress,
  ExtractedLink,
  ExtractedEntity,
  ExtractedFinancial,
  ExtractedDate,
  ExtPDFConfig
} from '../types';

export class EntityExtractor {
  private config: ExtPDFConfig;

  constructor(config: ExtPDFConfig) {
    this.config = config;
  }

  /**
   * Extract all emails from page text
   */
  public extractEmails(text: string, pageNum: number): ExtractedEmail[] {
    const results: ExtractedEmail[] = [];
    const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;
    let match;

    while ((match = emailRegex.exec(text)) !== null) {
      let rawEmail = match[1].trim();
      // Remove trailing punctuation if mistakenly captured
      rawEmail = rawEmail.replace(/[.,;:!?]+$/, '');

      const domain = rawEmail.split('@')[1]?.toLowerCase() || '';
      const start = Math.max(0, match.index - 30);
      const end = Math.min(text.length, match.index + rawEmail.length + 30);
      const context = text.slice(start, end).replace(/\s+/g, ' ').trim();

      results.push({
        email: rawEmail,
        page: pageNum,
        domain,
        context
      });
    }

    return results;
  }

  /**
   * Extract phone numbers with international and Italian format heuristics
   */
  public extractPhones(text: string, pageNum: number): ExtractedPhone[] {
    const results: ExtractedPhone[] = [];
    
    // Matches:
    // +39 333 1234567, (+39) 06 123456, 338-1234567, 02 12345678, +1 (555) 123-4567
    const phoneRegex = /(?:(?:\+|00)\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}(?:[\s.-]?\d{2,4})?/g;
    let match;

    while ((match = phoneRegex.exec(text)) !== null) {
      const raw = match[0].trim();
      // Remove non-digit except leading +
      const digits = raw.replace(/[^\d+]/g, '');

      // Phone numbers must have at least 8 digits and at most 16 digits
      const pureDigits = digits.replace(/\+/g, '');
      if (pureDigits.length < 8 || pureDigits.length > 15) continue;

      // Filter out pure year/date or zip code misidentifications (e.g. 2024 2025 or consecutive zeroes)
      if (/^(19\d\d|20\d\d)/.test(raw) && raw.length <= 10 && !raw.includes('+')) continue;
      if (/^0{4,}/.test(pureDigits)) continue;

      // Classify type
      let type: 'mobile' | 'landline' | 'international' | 'toll-free' = 'landline';
      if (digits.startsWith('+') || digits.startsWith('00')) {
        type = 'international';
      } else if (pureDigits.startsWith('3') && (pureDigits.length === 9 || pureDigits.length === 10)) {
        type = 'mobile';
      } else if (pureDigits.startsWith('800') || pureDigits.startsWith('803')) {
        type = 'toll-free';
      }

      // Ignore numbers that are actually VAT / P.IVA numbers
      const preceding = text.slice(Math.max(0, match.index - 20), match.index).toLowerCase();
      if (preceding.includes('p.iva') || preceding.includes('partita iva') || preceding.includes('vat') || preceding.includes('fiscale')) {
        continue;
      }

      const start = Math.max(0, match.index - 25);
      const end = Math.min(text.length, match.index + raw.length + 25);
      const context = text.slice(start, end).replace(/\s+/g, ' ').trim();

      results.push({
        number: raw,
        formatted: digits,
        type,
        page: pageNum,
        context
      });
    }

    return results;
  }

  /**
   * Extract hyperlinks from text (HTTP, HTTPS, WWW)
   */
  public extractLinksFromText(text: string, pageNum: number): ExtractedLink[] {
    const results: ExtractedLink[] = [];
    const urlRegex = /(https?:\/\/[^\s<>"'{}|\\^`]+|www\.[^\s<>"'{}|\\^`]+)/gi;
    let match;

    while ((match = urlRegex.exec(text)) !== null) {
      let rawUrl = match[1].trim();
      rawUrl = rawUrl.replace(/[.,;:!?]+$/, '');

      let fullUrl = rawUrl;
      if (rawUrl.startsWith('www.')) {
        fullUrl = 'https://' + rawUrl;
      }

      try {
        const parsed = new URL(fullUrl);
        results.push({
          url: fullUrl,
          text: rawUrl,
          domain: parsed.hostname,
          isSecure: parsed.protocol === 'https:',
          isInternal: false,
          page: pageNum
        });
      } catch {
        // Skip invalid URL
      }
    }

    return results;
  }

  /**
   * Extract entities: Names, Signers, Companies, Codice Fiscale, VAT
   */
  public extractEntities(text: string, pageNum: number): ExtractedEntity[] {
    const results: ExtractedEntity[] = [];

    // 1. Italian Codice Fiscale
    if (this.config.features?.analyzer?.detectCodiceFiscale) {
      const cfRegex = /\b[A-Z]{6}[0-9LMNPQRSTUV]{2}[A-EHLMPR-T][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]\b/g;
      let cfMatch;
      while ((cfMatch = cfRegex.exec(text)) !== null) {
        results.push({
          name: cfMatch[0],
          category: 'tax_id',
          page: pageNum,
          context: 'Codice Fiscale',
          confidence: 'high'
        });
      }
    }

    // 2. Partita IVA / VAT
    if (this.config.features?.analyzer?.detectVat) {
      const vatRegex = /(?:P\.?\s*IVA|Partita\s+IVA|VAT|Codice\s+IVA)[:\s]+((?:IT\s*)?[0-9]{11})\b/gi;
      let vatMatch;
      while ((vatMatch = vatRegex.exec(text)) !== null) {
        results.push({
          name: `P.IVA ${vatMatch[1].replace(/\s+/g, '')}`,
          category: 'tax_id',
          page: pageNum,
          context: vatMatch[0],
          confidence: 'high'
        });
      }
    }

    // 3. Honorifics and Titles (Dott., Ing., Avv., Prof., Dr., Mr.) restricted to single line
    const honorificRegex = /\b(Dott\.|Dott\.ssa|Ing\.|Avv\.|Prof\.|Arch\.|Geom\.|Dr\.|Mr\.|Mrs\.|Ms\.)[^\S\r\n]+([A-ZÀ-Ú][a-zà-ú]+(?:[^\S\r\n]+[A-ZÀ-Ú][a-zà-ú]+){1,2})\b/g;
    let hMatch;
    while ((hMatch = honorificRegex.exec(text)) !== null) {
      results.push({
        name: `${hMatch[1]} ${hMatch[2]}`,
        category: 'person',
        page: pageNum,
        context: 'Titolo professionale',
        confidence: 'high'
      });
    }

    // 4. Signatures & Introductions restricted to single line
    const sigRegex = /(?:Firma|Firmato\s+da|A\s+cura\s+di|Prepared\s+by|Signed\s+by|Attn:|Autore:)[:\s]+([A-ZÀ-Ú][a-zà-ú]+(?:[^\S\r\n]+[A-ZÀ-Ú][a-zà-ú]+){1,2})/gi;
    let sigMatch;
    while ((sigMatch = sigRegex.exec(text)) !== null) {
      results.push({
        name: sigMatch[1].trim(),
        category: 'signature',
        page: pageNum,
        context: sigMatch[0],
        confidence: 'high'
      });
    }

    // 5. Corporate Entities (S.r.l., S.p.A., LLC, Inc, Ltd)
    const corpRegex = /\b([A-Z0-9À-Ú][a-zA-Z0-9À-Ú\s&.-]{2,30}\s+(?:S\.r\.l\.|S\.p\.A\.|S\.a\.s\.|S\.n\.c\.|Inc\.|LLC|Ltd\.|Corp\.|GmbH))\b/gi;
    let corpMatch;
    while ((corpMatch = corpRegex.exec(text)) !== null) {
      const name = corpMatch[1].replace(/\s+/g, ' ').trim();
      results.push({
        name,
        category: 'organization',
        page: pageNum,
        context: 'Società / Ente',
        confidence: 'high'
      });
    }

    // 6. Custom Patterns configured in .config.json
    const customPatterns = this.config.features?.analyzer?.customPatterns;
    if (customPatterns && Array.isArray(customPatterns)) {
      for (const pattern of customPatterns) {
        try {
          const reg = new RegExp(pattern.regex, 'g');
          let cMatch;
          while ((cMatch = reg.exec(text)) !== null) {
            results.push({
              name: cMatch[1] || cMatch[0],
              category: 'custom',
              page: pageNum,
              context: pattern.name,
              confidence: 'medium'
            });
          }
        } catch (e) {
          console.warn(`[ExtPDF] Invalid custom regex pattern: ${pattern.regex}`, e);
        }
      }
    }

    return results;
  }

  /**
   * Extract financial currency amounts (€, $, £, CHF, etc.)
   */
  public extractFinancials(text: string, pageNum: number): ExtractedFinancial[] {
    const results: ExtractedFinancial[] = [];
    // Matches € 1.500,00 or 1500.00 EUR or $ 4,500.00
    const moneyRegex = /(?:(€|EUR|\$|USD|£|GBP|CHF)\s*([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{2})?)|([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{2})?)\s*(€|EUR|\$|USD|£|GBP|CHF))/gi;
    let match;

    while ((match = moneyRegex.exec(text)) !== null) {
      const raw = match[0].trim();
      const curr = (match[1] || match[4] || '€').toUpperCase();
      let numStr = (match[2] || match[3] || '').trim();

      // Normalize Italian/European vs US number formatting
      // E.g. "1.250,50" -> 1250.50, or "1,250.50" -> 1250.50
      if (numStr.includes(',') && numStr.includes('.')) {
        if (numStr.lastIndexOf(',') > numStr.lastIndexOf('.')) {
          numStr = numStr.replace(/\./g, '').replace(',', '.');
        } else {
          numStr = numStr.replace(/,/g, '');
        }
      } else if (numStr.includes(',')) {
        numStr = numStr.replace(',', '.');
      }

      const val = parseFloat(numStr);
      if (!isNaN(val) && val > 0) {
        const start = Math.max(0, match.index - 20);
        const end = Math.min(text.length, match.index + raw.length + 20);
        const context = text.slice(start, end).replace(/\s+/g, ' ').trim();

        results.push({
          raw,
          amount: val,
          currency: curr,
          page: pageNum,
          context
        });
      }
    }

    return results;
  }

  /**
   * Extract dates (DD/MM/YYYY, ISO, named Italian/English months)
   */
  public extractDates(text: string, pageNum: number): ExtractedDate[] {
    const results: ExtractedDate[] = [];

    // Date regex:
    // 1) 25/12/2024 or 25-12-2024 or 2024-12-25
    // 2) 15 Ottobre 2024, 15 Oct 2024
    const dateRegex = /\b(?:(\d{4}[-/.]\d{1,2}[-/.]\d{1,2})|(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})|(\d{1,2}\s+(?:Gennaio|Febbraio|Marzo|Aprile|Maggio|Giugno|Luglio|Agosto|Settembre|Ottobre|Novembre|Dicembre|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\s+\d{2,4}))\b/gi;
    let match;

    while ((match = dateRegex.exec(text)) !== null) {
      const raw = match[0].trim();
      const start = Math.max(0, match.index - 20);
      const end = Math.min(text.length, match.index + raw.length + 20);
      const context = text.slice(start, end).replace(/\s+/g, ' ').trim();

      results.push({
        raw,
        page: pageNum,
        context
      });
    }

    return results;
  }

  /**
   * Extract addresses (Street / Via / Piazza / CAP)
   */
  public extractAddresses(text: string, pageNum: number): ExtractedAddress[] {
    const results: ExtractedAddress[] = [];
    const addrRegex = /\b(?:Via|Piazza|Corso|Viale|Largo|Strada|Vico|Contrada|Street|St\.|Avenue|Ave\.|Road|Rd\.)\s+([A-ZÀ-Ú][a-zA-ZÀ-Ú\s.,0-9/-]{3,40})(?:,\s*(?:CAP\s*)?(\d{5})\s+([A-ZÀ-Ú][a-zA-ZÀ-Ú\s]+))?/gi;
    let match;

    while ((match = addrRegex.exec(text)) !== null) {
      const raw = match[0].trim();
      results.push({
        raw,
        street: match[1]?.trim(),
        zip: match[2]?.trim(),
        city: match[3]?.trim(),
        page: pageNum
      });
    }

    return results;
  }
}
