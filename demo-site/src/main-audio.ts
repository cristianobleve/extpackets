import './site.css';
import { PlayerCore } from '@cristianobleve/player';
import { LOCAL_MEDIA, renderSiteChrome, registerPageCleanup } from './shared';

export function mountPage(): void {
  renderSiteChrome('audio-ambient');
  const instances: PlayerCore[] = [];

  if (document.getElementById('ambient-player')) {
    instances.push(new PlayerCore('#ambient-player', {
      src: LOCAL_MEDIA.trailer,
      preset: 'background',
      autoplay: true,
      loop: true,
      muted: true,
    }));
  }

  const audioTarget = document.getElementById('audio-player');
  if (!audioTarget) {
    registerPageCleanup(() => instances.forEach((p) => p.destroy()));
    return;
  }

  const audioPlayer = new PlayerCore(audioTarget, {
    src: LOCAL_MEDIA.audioOdyssey,
    preset: 'audio',
    title: 'The Odyssey (Trailer Music)',
    theme: 'monochrome',
  });
  instances.push(audioPlayer);

  registerPageCleanup(() => {
    instances.forEach((p) => p.destroy());
  });

  const trackRows = document.querySelectorAll<HTMLButtonElement>('[data-track]');
  trackRows.forEach((row) => {
    row.addEventListener('click', () => {
      trackRows.forEach((r) => r.classList.remove('is-active'));
      row.classList.add('is-active');

      const track = row.dataset.track;
      if (track === 'odyssey') {
        audioPlayer.loadSource(LOCAL_MEDIA.audioOdyssey);
        audioPlayer.play();
      } else if (track === 'sample') {
        audioPlayer.loadSource(LOCAL_MEDIA.audioSample);
        audioPlayer.play();
      }
    });
  });
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
