import './site.css';
import { PdfVisualizer, generateSamplePdfBytes } from '@cristianobleve/pdfvisualizer';
import { getSiteTheme, renderSiteChrome, registerPageCleanup } from './shared';

export function mountPage(): void {
  renderSiteChrome('pdfvisualizer');

  const stage = document.getElementById('ext-pdf-stage');
  if (stage) {
    const sampleBytes = generateSamplePdfBytes();
    const viewer = new PdfVisualizer(stage, {
      src: sampleBytes,
      theme: getSiteTheme() === 'dark' ? 'studio-dark' : 'studio-light',
    });

    const onThemeChange = (e: Event) => {
      const next = (e as CustomEvent<'light' | 'dark'>).detail;
      viewer.setTheme(next === 'dark' ? 'studio-dark' : 'studio-light');
    };
    window.addEventListener('extpackets:themechange', onThemeChange);

    registerPageCleanup(() => {
      window.removeEventListener('extpackets:themechange', onThemeChange);
      stage.innerHTML = '';
    });
  }

  const copyBtn = document.getElementById('copy-pdf-code');
  const codeEl = document.getElementById('pdf-code-snippet');
  if (copyBtn && codeEl) {
    copyBtn.addEventListener('click', async () => {
      await navigator.clipboard?.writeText(codeEl.textContent || '');
      copyBtn.textContent = 'Copied';
      window.setTimeout(() => {
        copyBtn.textContent = 'Copy';
      }, 1500);
    });
  }
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
