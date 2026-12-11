import './site.css';
import { renderSiteChrome } from './shared';

export function mountPage(): void {
  renderSiteChrome('transcoder');

  const inputEl = document.getElementById('tc-input') as HTMLInputElement | null;
  const outputEl = document.getElementById('tc-output') as HTMLInputElement | null;
  const ladderEl = document.getElementById('tc-ladder') as HTMLSelectElement | null;
  const segEl = document.getElementById('tc-seg') as HTMLSelectElement | null;
  const outPre = document.getElementById('tc-cli-output');

  const updateCommand = () => {
    if (!outPre) return;
    const src = inputEl?.value.trim() || './videos/master.mp4';
    const out = outputEl?.value.trim() || './dist/hls';
    const preset = ladderEl?.value || 'ultrafast';
    const isInstant = segEl?.value === 'instant';
    outPre.textContent = isInstant
      ? `npx extpackets-transcode "${src}" --instant --out "${out}"`
      : `npx extpackets-transcode "${src}" --out "${out}" --preset ${preset}`;
  };

  [inputEl, outputEl, ladderEl, segEl].forEach((el) => {
    el?.addEventListener('input', updateCommand);
    el?.addEventListener('change', updateCommand);
  });
  updateCommand();

  const bindCopy = (btnId: string, targetId: string) => {
    const btn = document.getElementById(btnId);
    const target = document.getElementById(targetId);
    if (!btn || !target) return;
    btn.addEventListener('click', async () => {
      await navigator.clipboard?.writeText(target.textContent || '');
      btn.textContent = 'Copied';
      window.setTimeout(() => {
        btn.textContent = 'Copy';
      }, 1500);
    });
  };

  bindCopy('copy-tc-cli', 'tc-cli-output');
  bindCopy('copy-tc-api', 'tc-api-snippet');
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
