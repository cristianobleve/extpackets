import './site.css';
import { ExtAudio } from '@cristianobleve/audio';
import { LOCAL_MEDIA, renderSiteChrome, registerPageCleanup } from './shared';

export function mountPage(): void {
  renderSiteChrome('audio');

  const stage = document.getElementById('ext-audio-stage');
  if (stage) {
    const instance = new ExtAudio({
      target: stage,
      theme: 'monochrome',
      variant: 'standard',
      ambient: true,
      showPlaylist: true,
      playlist: [
        {
          id: 'odyssey',
          title: 'The Odyssey (Trailer Score)',
          artist: 'ExtPackets Audio Engine',
          album: 'Studio Demo',
          coverUrl: LOCAL_MEDIA.trailerPoster,
          src: LOCAL_MEDIA.audioOdyssey,
        },
        {
          id: 'sample',
          title: 'Studio Reference Track',
          artist: 'ExtPackets Suite',
          album: 'Reference',
          coverUrl: LOCAL_MEDIA.trailerPoster,
          src: LOCAL_MEDIA.audioSample,
        },
      ],
    });

    registerPageCleanup(() => {
      if (typeof (instance as { destroy?: () => void }).destroy === 'function') {
        (instance as { destroy: () => void }).destroy();
      } else {
        stage.innerHTML = '';
      }
    });
  }

  const copyBtn = document.getElementById('copy-audio-code');
  const codeEl = document.getElementById('audio-code-snippet');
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
