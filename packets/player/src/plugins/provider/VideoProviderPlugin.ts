import { ExtPlayerInstance, ExtPlayerPlugin } from '../../core/types';
import { resolveCloudMediaUrl } from '../../utils/cloud';

export interface ProviderMatch {
  type: 'dailymotion' | 'twitch' | 'loom' | 'streamable' | 'wistia' | 'cloud' | 'direct';
  embedUrl?: string;
  directUrl?: string;
}

export class VideoProviderPlugin implements ExtPlayerPlugin {
  public name = 'ExtPlayerVideoProvider';
  public version = '1.0.0';

  private player!: ExtPlayerInstance;
  private iframe?: HTMLIFrameElement;

  public init(player: ExtPlayerInstance): void {
    this.player = player;

    const originalLoadSource = player.loadSource.bind(player);

    player.loadSource = (src: string, options?: any) => {
      const match = this.resolveProvider(src);
      if (match.type === 'cloud' && match.directUrl) {
        this.clearIframe();
        originalLoadSource(match.directUrl, options);
      } else if (match.embedUrl) {
        this.loadEmbedIframe(match.embedUrl, match.type);
      } else {
        this.clearIframe();
        originalLoadSource(src, options);
      }
    };

    if (player.options.src) {
      const match = this.resolveProvider(player.options.src);
      if (match.type === 'cloud' && match.directUrl) {
        this.player.options.src = match.directUrl;
      } else if (match.embedUrl) {
        this.loadEmbedIframe(match.embedUrl, match.type);
      }
    }
  }

  public resolveProvider(url: string): ProviderMatch {
    if (!url) return { type: 'direct' };

    // 1. Dailymotion
    const dmReg = /(?:dailymotion\.com\/(?:video|embed\/video)\/|dai\.ly\/)([a-zA-Z0-9]+)/;
    const dmMatch = url.match(dmReg);
    if (dmMatch && dmMatch[1]) {
      return {
        type: 'dailymotion',
        embedUrl: `https://www.dailymotion.com/embed/video/${dmMatch[1]}?autoplay=0`,
      };
    }

    // 2. Twitch (VODs & Clips)
    const twitchReg = /(?:twitch\.tv\/videos\/)([0-9]+)/;
    const twitchMatch = url.match(twitchReg);
    if (twitchMatch && twitchMatch[1]) {
      const parentDomain = window.location.hostname || 'localhost';
      return {
        type: 'twitch',
        embedUrl: `https://player.twitch.tv/?video=${twitchMatch[1]}&parent=${parentDomain}&autoplay=false`,
      };
    }

    // 3. Loom
    const loomReg = /loom\.com\/(?:share|embed)\/([a-zA-Z0-9]+)/;
    const loomMatch = url.match(loomReg);
    if (loomMatch && loomMatch[1]) {
      return {
        type: 'loom',
        embedUrl: `https://www.loom.com/embed/${loomMatch[1]}`,
      };
    }

    // 4. Streamable
    const streamableReg = /streamable\.com\/(?:e\/)?([a-zA-Z0-9]+)/;
    const streamableMatch = url.match(streamableReg);
    if (streamableMatch && streamableMatch[1]) {
      return {
        type: 'streamable',
        embedUrl: `https://streamable.com/e/${streamableMatch[1]}`,
      };
    }

    // 5. Wistia
    const wistiaReg = /(?:wistia\.com\/medias|fast\.wistia\.net\/embed\/iframe)\/([a-zA-Z0-9]+)/;
    const wistiaMatch = url.match(wistiaReg);
    if (wistiaMatch && wistiaMatch[1]) {
      return {
        type: 'wistia',
        embedUrl: `https://fast.wistia.net/embed/iframe/${wistiaMatch[1]}`,
      };
    }

    // 6. Google Drive / Dropbox / Cloud Storage Direct Streams
    const resolvedCloud = resolveCloudMediaUrl(url);
    if (resolvedCloud !== url) {
      return {
        type: 'cloud',
        directUrl: resolvedCloud,
      };
    }

    return { type: 'direct' };
  }

  public loadEmbedIframe(embedUrl: string, type: string): void {
    this.player.videoElement.style.display = 'none';

    let iframe = this.player.containerElement.querySelector<HTMLIFrameElement>('iframe.ext-player-provider');
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.className = 'ext-player-provider';
      iframe.style.position = 'absolute';
      iframe.style.inset = '0';
      iframe.style.width = '100%';
      iframe.style.height = '100%';
      iframe.style.border = 'none';
      iframe.style.zIndex = '1';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      this.player.containerElement.insertBefore(iframe, this.player.containerElement.firstChild);
    }
    iframe.src = embedUrl;
    this.iframe = iframe;
    console.log(`[ExtPlayerVideoProvider] Embedded ${type} video: ${embedUrl}`);
  }

  private clearIframe(): void {
    if (this.iframe && this.iframe.parentNode) {
      this.iframe.parentNode.removeChild(this.iframe);
      this.iframe = undefined;
    }
    this.player.videoElement.style.display = 'block';
  }

  public destroy(): void {
    this.clearIframe();
  }
}
