import './site.css';
import { PdfCompiler } from '@cristianobleve/pdfcompiler';
import { getSiteTheme, renderSiteChrome, registerPageCleanup } from './shared';

export function mountPage(): void {
  renderSiteChrome('pdfcompiler');

  const stage = document.getElementById('ext-pdf-compiler-stage');
  if (stage) {
    const compiler = new PdfCompiler(stage, {
      loadSample: true,
      theme: getSiteTheme() === 'dark' ? 'studio-dark' : 'studio-light',
      requireConsent: true,
      embedCertificatePage: true
    });

    const onThemeChange = (e: Event) => {
      const next = (e as CustomEvent<'light' | 'dark'>).detail;
      compiler.setTheme(next === 'dark' ? 'studio-dark' : 'studio-light');
    };
    window.addEventListener('extpackets:themechange', onThemeChange);

    registerPageCleanup(() => {
      window.removeEventListener('extpackets:themechange', onThemeChange);
      stage.innerHTML = '';
    });
  }

  const copyBtn = document.getElementById('copy-compiler-code');
  const codeEl = document.getElementById('compiler-code-snippet');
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
