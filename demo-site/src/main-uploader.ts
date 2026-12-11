import './site.css';
import { ExtUploader } from '@cristianobleve/uploader';
import { getSiteTheme, renderSiteChrome, registerPageCleanup } from './shared';

export function mountPage(): void {
  renderSiteChrome('uploader');

  const stage = document.getElementById('ext-uploader-stage');
  if (stage) {
    const uploader = new ExtUploader({
      target: stage,
      endpoint: '/api/demo-upload',
      theme: getSiteTheme(),
      maxFileSizeMB: 50,
      chunkSizeMB: 2,
      multiple: true,
      demoFallback: true,
      allowedTypes: ['image/*', 'application/pdf', 'video/*', 'audio/*'],
    });

    const onThemeChange = (e: Event) => {
      const next = (e as CustomEvent<'light' | 'dark'>).detail;
      uploader.setTheme(next);
    };
    window.addEventListener('extpackets:themechange', onThemeChange);

    registerPageCleanup(() => {
      window.removeEventListener('extpackets:themechange', onThemeChange);
      uploader.destroy();
    });
  }

  const copyBtn = document.getElementById('copy-uploader-code');
  const codeEl = document.getElementById('uploader-code-snippet');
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
