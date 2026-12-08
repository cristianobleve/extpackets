import './site.css';
import { PlayerCore } from '@cristianobleve/player';
import { LOCAL_MEDIA, renderSiteChrome, registerPageCleanup } from './shared';

export function mountPage(): void {
  renderSiteChrome('casi-duso');
  const instances: PlayerCore[] = [];

  if (document.getElementById('hls-player')) {
    instances.push(new PlayerCore('#hls-player', {
      src: LOCAL_MEDIA.hlsMux,
      title: 'Adaptive HLS Streaming',
      theme: 'monochrome',
    }));
  }

  if (document.getElementById('portrait-player')) {
    instances.push(new PlayerCore('#portrait-player', {
      src: LOCAL_MEDIA.trailer,
      poster: LOCAL_MEDIA.trailerPoster,
      title: 'Vertical 9:16 Format',
      aspectRatio: '9/16',
      loop: true,
      muted: true,
      theme: 'monochrome',
    }));
  }

  if (document.getElementById('mini-player')) {
    instances.push(new PlayerCore('#mini-player', {
      src: LOCAL_MEDIA.trailer,
      poster: LOCAL_MEDIA.trailerPoster,
      title: 'Mini Embed',
      theme: 'monochrome',
    }));
  }

  registerPageCleanup(() => {
    instances.forEach((p) => p.destroy());
  });
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
