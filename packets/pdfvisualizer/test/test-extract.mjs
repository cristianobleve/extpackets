import { EntityExtractor, DEFAULT_CONFIG } from '../dist/pdf-visualizer.js';

const extractor = new EntityExtractor(DEFAULT_CONFIG);

const sampleText = `
CONTRATTO DI SERVIZI DIGITALI & ACCORDO DI RISERVATEZZA
Documento riservato emesso da Acme Security Solutions S.r.l.
Sede Legale: Via Montenapoleone 12, CAP 20121 Milano
Partita IVA: IT09876543210  -  Codice Fiscale: RSSMRC85M15F205Z
Referente Ufficiale: Dott. Marco Rossi
Email Primaria: info@acme-security.it  |  marco.rossi@acme-security.it
Recapito Ufficio: +39 02 9876543  -  Mobile Personale: +39 348 1122334
Portale di riferimento: https://extpackets.dev  e  https://cristianobleve.com
DATI FINANZIARI & CORRISPETTIVO
Il corrispettivo pattuito per l'esecuzione della sicurezza ammonta a EUR 14.500,00.
Data stipula: 15 Ottobre 2024  -  Milano
Firma autorizzata: Dott. Marco Rossi
`;

console.log('--- Running ExtPDF Entity Extraction Unit Tests ---');

const emails = extractor.extractEmails(sampleText, 1);
const phones = extractor.extractPhones(sampleText, 1);
const links = extractor.extractLinksFromText(sampleText, 1);
const entities = extractor.extractEntities(sampleText, 1);
const financials = extractor.extractFinancials(sampleText, 1);
const dates = extractor.extractDates(sampleText, 1);

// Validations
if (emails.length < 2) throw new Error('Failed to extract both emails');
if (phones.length < 2) throw new Error('Failed to extract both phones');
if (links.length < 2) throw new Error('Failed to extract both links');
if (financials.length < 1 || financials[0].amount !== 14500) throw new Error('Failed to extract financial amount');
if (!entities.some(e => e.name === 'RSSMRC85M15F205Z')) throw new Error('Failed to extract Codice Fiscale');
if (!entities.some(e => e.name.includes('IT09876543210'))) throw new Error('Failed to extract P.IVA');
if (!entities.some(e => e.name.includes('Dott. Marco Rossi'))) throw new Error('Failed to extract person title');

console.log('✅ ALL TESTS PASSED: Extracted 2 emails, 2 phones, 2 links, tax IDs, and financial amounts.');
