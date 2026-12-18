import type Hls from 'hls.js';
import { ExtPlayerInstance, ExtPlayerPlugin, QualityLevel } from '../../core/types';
import {
  attachHlsErrorRecovery,
  computeMaxAutoLevelForBox,
  createHlsConfig,
  loadHls,
  mapHlsLevelsToQualityLevels,
  preloadHls,
  resolveHlsProfile,
} from '../../utils/loadHls';

export class HLSPlugin implements ExtPlayerPlugin {
  public name = 'ExtPlayerHLS';
  public version = '1.2.0';

  private player!: ExtPlayerInstance;
  private hlsInstance?: Hls;
  private cleanupRecovery?: () => void;
  private resizeObserver?: ResizeObserver;
  private loadRequestId: number = 0;
  private isAutoQuality: boolean = true;
  private pendingQualitySelection?: string | number;
  private onQualityChangeBound!: (payload: { quality: QualityLevel }) => void;

  public init(player: ExtPlayerInstance): void {
    this.player = player;

    if (player.options.src && player.options.src.toLowerCase().includes('.m3u8')) {
      preloadHls();
    }

    this.onQualityChangeBound = ({ quality }) => {
      this.applyQualitySelection(quality.id);
    };
    this.player.on('qualitychange', this.onQualityChangeBound);

    this.player.registerEngine('hls', {
      load: (src: string) => {
        this.loadHLSStream(src);
      },
      destroy: () => {
        this.teardownHls();
      },
    });
  }

  private updateAutoLevelCap(): void {
    const hls = this.hlsInstance;
    if (!hls || hls.levels.length === 0) return;

    if (!this.isAutoQuality || this.player.options.capLevelToPlayerSize === false) {
      hls.autoLevelCapping = -1;
      return;
    }

    const box = this.player.containerElement;
    const width = box.clientWidth || this.player.videoElement.clientWidth || 0;
    const height = box.clientHeight || this.player.videoElement.clientHeight || 0;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const capIdx = computeMaxAutoLevelForBox(hls.levels, width, height, dpr, 720);
    hls.autoLevelCapping = capIdx;
  }

  private applyQualitySelection(qualityId: string | number): void {
    const idStr = String(qualityId);
    const targetLevel = idStr === 'auto' || idStr === '-1' ? -1 : parseInt(idStr, 10);
    if (Number.isNaN(targetLevel) || targetLevel < -1) return;

    this.isAutoQuality = targetLevel === -1;

    if (!this.hlsInstance || this.hlsInstance.levels.length === 0) {
      this.pendingQualitySelection = qualityId;
      return;
    }

    // Use nextLevel instead of currentLevel so hls.js switches cleanly without flushing active buffer.
    this.pendingQualitySelection = undefined;
    this.hlsInstance.autoLevelCapping = -1;
    this.hlsInstance.nextLevel = targetLevel;
    if (this.isAutoQuality) {
      this.updateAutoLevelCap();
    }
  }

  private teardownHls(): void {
    this.loadRequestId += 1;
    this.pendingQualitySelection = undefined;
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = undefined;
    }
    if (this.cleanupRecovery) {
      this.cleanupRecovery();
      this.cleanupRecovery = undefined;
    }
    if (this.hlsInstance) {
      this.hlsInstance.destroy();
      this.hlsInstance = undefined;
    }
  }

  public loadHLSStream(src: string): void {
    const video = this.player.videoElement;
    this.teardownHls();

    const requestId = this.loadRequestId;
    const defaultQ = this.player.options.defaultQuality;
    const parsedDefault =
      defaultQ !== undefined && defaultQ !== 'auto' && !Number.isNaN(Number(defaultQ))
        ? Number(defaultQ)
        : undefined;

    void loadHls().then((HlsLib) => {
      if (requestId !== this.loadRequestId) return;

      if (HlsLib && HlsLib.isSupported()) {
        const profile = resolveHlsProfile(this.player.options.preset);
        const hls = new HlsLib(createHlsConfig(profile, parsedDefault));

        this.hlsInstance = hls;
        this.cleanupRecovery = attachHlsErrorRecovery(HlsLib, hls, {
          onFatalError: (error) => {
            if (requestId !== this.loadRequestId) return;
            this.player.containerElement.classList.remove('is-buffering');
            this.player.containerElement.classList.add('is-error');
            this.player.emit('error', { error });
            this.teardownHls();
          },
        });

        hls.on(HlsLib.Events.MANIFEST_PARSED, (_, data) => {
          if (requestId !== this.loadRequestId) return;

          const qualities = mapHlsLevelsToQualityLevels(data.levels, true);
          this.player.setQualities(qualities);

          const desired = this.pendingQualitySelection ?? this.player.options.defaultQuality;
          this.pendingQualitySelection = undefined;
          this.isAutoQuality = !desired || String(desired).toLowerCase() === 'auto';
          if (desired !== undefined && String(desired).toLowerCase() !== 'auto') {
            const matched = qualities.find(
              (q) => String(q.id) === String(desired) || q.label === String(desired)
            );
            if (matched && matched.id !== 'auto') {
              const levelIdx = Number(matched.id);
              if (!Number.isNaN(levelIdx) && levelIdx >= 0) {
                this.isAutoQuality = false;
                hls.autoLevelCapping = -1;
                hls.nextLevel = levelIdx;
              }
            }
          }
          if (this.isAutoQuality) {
            this.updateAutoLevelCap();
          }
        });

        if (typeof ResizeObserver !== 'undefined' && this.player.options.capLevelToPlayerSize !== false) {
          this.resizeObserver = new ResizeObserver(() => this.updateAutoLevelCap());
          this.resizeObserver.observe(this.player.containerElement);
        }

        hls.loadSource(src);
        hls.attachMedia(video);
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src;
        video.load();
      } else {
        const error = new Error('HLS playback is not supported in this browser environment.');
        console.warn('[ExtPlayerHLS]', error.message);
        this.player.containerElement.classList.add('is-error');
        this.player.emit('error', { error });
      }
    });
  }

  public destroy(): void {
    if (this.onQualityChangeBound) {
      this.player.off('qualitychange', this.onQualityChangeBound);
    }
    this.teardownHls();
  }
}
