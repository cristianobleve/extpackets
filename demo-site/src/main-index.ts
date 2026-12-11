import './site.css';
import { PlayerCore } from '@cristianobleve/player';
import { LOCAL_MEDIA, renderSiteChrome, registerPageCleanup } from './shared';

export function mountPage(): void {
  renderSiteChrome('player');

  const target = document.getElementById('hero-player');
  if (!target) return;

  const p = new PlayerCore(target, {
    src: LOCAL_MEDIA.trailer,
    theme: 'monochrome',
    aspectRatio: '21/9',
    autoplay: true,
    muted: true,
    loop: true,
    showControls: false,
    showTitle: false,
    showUnmuteBanner: false,
  });

  registerPageCleanup(() => p.destroy());
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
