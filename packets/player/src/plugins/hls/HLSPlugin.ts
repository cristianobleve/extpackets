import Hls from 'hls.js';
import { ExtPlayerInstance, ExtPlayerPlugin, QualityLevel } from '../../core/types';

export class HLSPlugin implements ExtPlayerPlugin {
  public name = 'ExtPlayerHLS';
  public version = '1.0.0';

  private player!: ExtPlayerInstance;
  private hlsInstance?: Hls;
  private onQualityChangeBound!: (payload: { quality: QualityLevel }) => void;

  public init(player: ExtPlayerInstance): void {
    this.player = player;

    this.onQualityChangeBound = ({ quality }) => {
      if (this.hlsInstance) {
        const idStr = String(quality.id);
        if (idStr === 'auto') {
          this.hlsInstance.currentLevel = -1;
        } else {
          const levelIndex = parseInt(idStr, 10);
          if (!isNaN(levelIndex) && levelIndex >= 0) {
            this.hlsInstance.currentLevel = levelIndex;
          }
        }
      }
    };
    this.player.on('qualitychange', this.onQualityChangeBound);

    this.player.registerEngine('hls', {
      load: (src: string) => {
        this.loadHLSStream(src);
      },
      destroy: () => {
        if (this.hlsInstance) {
          this.hlsInstance.destroy();
          this.hlsInstance = undefined;
        }
      },
    });
  }

  public loadHLSStream(src: string): void {
    const video = this.player.videoElement;

    if (this.hlsInstance) {
      this.hlsInstance.destroy();
      this.hlsInstance = undefined;
    }

    // 1. HLS.js Engine Support (Preferred for Chrome, Edge, Firefox, Mac Safari)
    if (Hls.isSupported()) {
      console.log('[ExtPlayerHLS] Initializing Hls.js engine for:', src);
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true
      });

      this.hlsInstance = hls;
      hls.loadSource(src);
      hls.attachMedia(video);

      let networkRetries = 0;
      let mediaRetries = 0;

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        networkRetries = 0;
        mediaRetries = 0;

        const qualities: QualityLevel[] = [
          { id: 'auto', label: 'Auto (ABR)', bitrate: 0 }
        ];

        const videoLevels = data.levels
          .map((level, index) => ({ level, index }))
          .filter(({ level }) => Boolean(level.height && level.height > 0));

        if (videoLevels.length > 0) {
          // Deduplicate by height, keeping the highest-bitrate variant for each resolution
          const bestByHeight = new Map<number, { level: typeof data.levels[number]; index: number }>();
          for (const entry of videoLevels) {
            const h = entry.level.height;
            const prev = bestByHeight.get(h);
            if (!prev || (entry.level.bitrate || 0) > (prev.level.bitrate || 0)) {
              bestByHeight.set(h, entry);
            }
          }

          const sorted = Array.from(bestByHeight.values()).sort(
            (a, b) => (b.level.height || 0) - (a.level.height || 0)
          );

          for (const { level, index } of sorted) {
            const h = level.height;
            const label = h >= 2160 ? `${h}p (4K)` : `${h}p`;
            qualities.push({
              id: index,
              label,
              height: h,
              bitrate: level.bitrate
            });
          }
        } else {
          data.levels.forEach((level, index) => {
            const label = level.bitrate
              ? `${Math.round(level.bitrate / 1000)} kbps`
              : `Level ${index + 1}`;
            qualities.push({
              id: index,
              label,
              height: level.height,
              bitrate: level.bitrate
            });
          });
        }

        this.player.setQualities(qualities);
        this.player.emit('ready');
        if (this.player.options.autoplay) {
          this.player.handleAutoplay();
        }
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              if (networkRetries < 3) {
                networkRetries += 1;
                hls.startLoad();
              } else {
                this.player.containerElement.classList.add('is-error');
                this.player.emit('error', { error: new Error(`HLS network error: ${data.details}`) });
                hls.destroy();
              }
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              if (mediaRetries < 2) {
                mediaRetries += 1;
                hls.recoverMediaError();
              } else {
                this.player.containerElement.classList.add('is-error');
                this.player.emit('error', { error: new Error(`HLS media error: ${data.details}`) });
                hls.destroy();
              }
              break;
            default:
              this.player.containerElement.classList.add('is-error');
              this.player.emit('error', { error: new Error(`HLS fatal error: ${data.details}`) });
              hls.destroy();
              break;
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      console.log('[ExtPlayerHLS] Using native Safari HLS fallback for:', src);
      video.src = src;
      video.load();
    } else {
      console.warn('[ExtPlayerHLS] HLS is not supported in this browser environment.');
    }
  }

  public destroy(): void {
    if (this.onQualityChangeBound) {
      this.player.off('qualitychange', this.onQualityChangeBound);
    }
    if (this.hlsInstance) {
      this.hlsInstance.destroy();
      this.hlsInstance = undefined;
    }
  }
}
