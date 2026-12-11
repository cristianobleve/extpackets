import { DocumentMetadata, DocumentStats } from '../types';

export class DocumentSummary {
  public static computeStats(pagesText: Map<number, string>): DocumentStats {
    let totalWords = 0;
    let totalChars = 0;

    const fullTextArray: string[] = [];
    for (const text of pagesText.values()) {
      fullTextArray.push(text);
      totalChars += text.length;

      // Count words
      const words = text.trim().split(/\s+/).filter(w => w.length > 0);
      totalWords += words.length;
    }

    const fullText = fullTextArray.join(' ').toLowerCase();

    // Estimate language based on common stop words
    let language = 'Italiano';
    const italianMarkers = [' il ', ' la ', ' che ', ' di ', ' del ', ' della ', ' per ', ' un ', ' con ', ' sono ', ' ed '];
    const englishMarkers = [' the ', ' and ', ' of ', ' to ', ' in ', ' is ', ' that ', ' for ', ' with ', ' as '];

    let itScore = 0;
    let enScore = 0;
    for (const m of italianMarkers) if (fullText.includes(m)) itScore++;
    for (const m of englishMarkers) if (fullText.includes(m)) enScore++;

    if (enScore > itScore) {
      language = 'English';
    }

    // Average reading speed: 200 words per minute
    const readingTimeMinutes = Math.max(1, Math.round(totalWords / 200));

    return {
      pageCount: pagesText.size,
      wordCount: totalWords,
      charCount: totalChars,
      readingTimeMinutes,
      language
    };
  }

  public static formatFilesize(bytes?: number): string {
    if (!bytes || bytes <= 0) return 'N/A';
    const units = ['B', 'KB', 'MB', 'GB'];
    let val = bytes;
    let unitIdx = 0;
    while (val >= 1024 && unitIdx < units.length - 1) {
      val /= 1024;
      unitIdx++;
    }
    return `${val.toFixed(1)} ${units[unitIdx]}`;
  }
}
