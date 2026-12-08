import { DRMOptions, ExtPlayerInstance, ExtPlayerPlugin, QualityLevel } from '../../core/types';

const SHAKA_CDN_URL = 'https://cdn.jsdelivr.net/npm/shaka-player@4.11.12/dist/shaka-player.compiled.min.js';

let shakaLoadPromise: Promise<any> | null = null;

async function loadShaka(): Promise<any> {
  if (typeof window !== 'undefined' && (window as any).shaka) {
    return (window as any).shaka;
  }
  if (shakaLoadPromise) {
    return shakaLoadPromise;
  }

  shakaLoadPromise = (async () => {
    try {
      const pkgName = 'shaka-player';
      const mod = await import(/* @vite-ignore */ pkgName);
      const resolved = mod?.default || mod;
      if (resolved?.Player) {
        return resolved;
      }
    } catch {
      // Optional peer dependency not installed locally; fall back to jsDelivr CDN
    }

    if (typeof document === 'undefined') {
      throw new Error('Shaka Player cannot be loaded outside a browser environment.');
    }

    await new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(`script[data-extplayer-shaka="1"]`);
      if (existing) {
        if ((window as any).shaka) {
          resolve();
          return;
        }
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Failed to load Shaka Player from CDN')), { once: true });
        return;
      }

      const script = document.createElement('script');
      script.src = SHAKA_CDN_URL;
      script.async = true;
      script.dataset.extplayerShaka = '1';
      script.addEventListener('load', () => resolve(), { once: true });
      script.addEventListener('error', () => reject(new Error('Failed to load Shaka Player from CDN')), { once: true });
      document.head.appendChild(script);
    });

    if (!(window as any).shaka) {
      throw new Error('Shaka Player failed to initialize.');
    }
    return (window as any).shaka;
  })();

  return shakaLoadPromise;
}

export class ShakaPlugin implements ExtPlayerPlugin {
  public name = 'ExtPlayerShaka';
  public version = '1.0.0';

  private player!: ExtPlayerInstance;
  private shakaInstance: any = null;
  private loadSeq = 0;
  private drmAuthorizedEmitted = false;
  private onQualityChangeBound!: (payload: { quality: QualityLevel }) => void;

  public init(player: ExtPlayerInstance): void {
    this.player = player;

    this.onQualityChangeBound = ({ quality }) => {
      if (!this.shakaInstance) return;
      const idStr = String(quality.id);
      if (idStr === 'auto') {
        this.shakaInstance.configure({ abr: { enabled: true } });
        return;
      }
      const tracks: any[] = this.shakaInstance.getVariantTracks?.() || [];
      const match = tracks.find(
        (t) => String(t.id) === idStr || (quality.height && t.height === quality.height)
      );
      if (match) {
        this.shakaInstance.configure({ abr: { enabled: false } });
        this.shakaInstance.selectVariantTrack(match, true);
      }
    };
    this.player.on('qualitychange', this.onQualityChangeBound);

    this.player.registerEngine('shaka', {
      load: (src: string) => {
        void this.loadStream(src);
      },
      destroy: () => {
        void this.unload();
      },
    });
  }

  public async loadStream(src: string): Promise<void> {
    const seq = ++this.loadSeq;
    await this.unload();
    if (seq !== this.loadSeq) return;

    try {
      const shaka = await loadShaka();
      if (seq !== this.loadSeq) return;

      if (shaka.polyfill?.installAll) {
        shaka.polyfill.installAll();
      }

      if (!shaka.Player?.isBrowserSupported?.()) {
        throw new Error('Browser not supported by Shaka Player.');
      }

      const instance = new shaka.Player();
      await instance.attach(this.player.videoElement);
      if (seq !== this.loadSeq) {
        await instance.destroy();
        return;
      }

      this.shakaInstance = instance;

      const drmConfig = this.player.options.drm;
      let activeSystem: string | undefined;
      try {
        activeSystem = await this.configureDrm(instance, shaka, drmConfig);

        this.drmAuthorizedEmitted = false;
        instance.addEventListener('drmsessionupdate', () => {
          if (activeSystem && !this.drmAuthorizedEmitted) {
            this.drmAuthorizedEmitted = true;
            this.player.emit('drmstatus', { status: 'authorized', system: activeSystem });
          }
        });

        instance.addEventListener('error', (event: any) => {
          const detail = event?.detail;
          const code = detail?.code ? String(detail.code) : 'unknown';
          const msg = detail?.message || `Shaka error (${code})`;
          const isDrmError = detail?.category === 6 || (shaka.util?.Error?.Category?.DRM && detail?.category === shaka.util.Error.Category.DRM);
          if (isDrmError) {
            this.player.emit('drmstatus', {
              status: 'failed',
              system: activeSystem,
              code,
              message: msg,
              error: new Error(msg),
            });
          }
          this.player.containerElement.classList.add('is-error');
          this.player.emit('error', { error: new Error(msg) });
        });

        await instance.load(src);
        if (seq !== this.loadSeq) return;
      } catch (loadErr: any) {
        if (seq !== this.loadSeq) return;
        const code = loadErr?.code ? String(loadErr.code) : 'unknown';
        const msg = loadErr?.message || `Shaka error (${code})`;
        const isDrmError = loadErr?.category === 6 || (shaka.util?.Error?.Category?.DRM && loadErr?.category === shaka.util.Error.Category.DRM);
        if (isDrmError || activeSystem) {
          this.player.emit('drmstatus', {
            status: isDrmError && code === '6001' ? 'unsupported' : 'failed',
            system: activeSystem,
            code,
            message: msg,
            error: loadErr instanceof Error ? loadErr : new Error(msg),
          });
        }
        throw loadErr;
      }

      const tracks: any[] = instance.getVariantTracks?.() || [];
      const byHeight = new Map<number, any>();
      for (const track of tracks) {
        if (!track.height) continue;
        const prev = byHeight.get(track.height);
        if (!prev || (track.bandwidth || 0) > (prev.bandwidth || 0)) {
          byHeight.set(track.height, track);
        }
      }

      const sorted = Array.from(byHeight.values()).sort((a, b) => (b.height || 0) - (a.height || 0));
      const qualities: QualityLevel[] = [
        { id: 'auto', label: 'Auto (ABR)', bitrate: 0 },
        ...sorted.map((t) => ({
          id: t.id,
          label: `${t.height}p`,
          height: t.height,
          bitrate: t.bandwidth,
        })),
      ];

      this.player.setQualities(qualities);
      this.player.emit('ready');
      if (this.player.options.autoplay) {
        await this.player.handleAutoplay();
      }
    } catch (err: any) {
      if (seq !== this.loadSeq) return;
      this.player.containerElement.classList.add('is-error');
      this.player.emit('error', { error: err instanceof Error ? err : new Error(String(err)) });
    }
  }

  private async configureDrm(
    instance: any,
    shaka: any,
    drm?: DRMOptions
  ): Promise<string | undefined> {
    if (!drm || Object.keys(drm).length === 0) return undefined;

    const servers: Record<string, string> = {};
    const advanced: Record<string, any> = {};
    let activeSystem: string | undefined;

    if (drm.widevine?.licenseUrl) {
      servers['com.widevine.alpha'] = drm.widevine.licenseUrl;
      activeSystem = 'widevine';
      if (drm.widevine.robustness || drm.widevine.audioRobustness) {
        advanced['com.widevine.alpha'] = {
          ...(drm.widevine.robustness ? { videoRobustness: drm.widevine.robustness } : {}),
          ...(drm.widevine.audioRobustness ? { audioRobustness: drm.widevine.audioRobustness } : {}),
        };
      }
    }

    if (drm.playready?.licenseUrl) {
      servers['com.microsoft.playready'] = drm.playready.licenseUrl;
      servers['com.microsoft.playready.recommendation'] = drm.playready.licenseUrl;
      if (!activeSystem) activeSystem = 'playready';
    }

    if (drm.fairplay?.licenseUrl) {
      servers['com.apple.fps.1_0'] = drm.fairplay.licenseUrl;
      servers['com.apple.fps'] = drm.fairplay.licenseUrl;
      if (!activeSystem) activeSystem = 'fairplay';
      if (drm.fairplay.certificateUrl) {
        try {
          const res = await fetch(drm.fairplay.certificateUrl);
          if (res.ok) {
            const cert = new Uint8Array(await res.arrayBuffer());
            advanced['com.apple.fps.1_0'] = { serverCertificate: cert };
            advanced['com.apple.fps'] = { serverCertificate: cert };
          }
        } catch {
          // FairPlay certificate fetch failure is surfaced by Shaka on load
        }
      }
    }

    let clearKeys: Record<string, string> | undefined;
    if (drm.clearKeyServer?.licenseUrl) {
      servers['org.w3.clearkey'] = drm.clearKeyServer.licenseUrl;
      if (!activeSystem) activeSystem = 'clearkey';
    } else if (drm.clearKey && Object.keys(drm.clearKey).length > 0) {
      clearKeys = {};
      for (const [kid, key] of Object.entries(drm.clearKey)) {
        clearKeys[kid.replace(/-/g, '').toLowerCase()] = key.replace(/-/g, '').toLowerCase();
      }
      if (!activeSystem) activeSystem = 'clearkey';
    }

    if (!activeSystem) return undefined;

    instance.configure({
      drm: {
        servers,
        ...(clearKeys ? { clearKeys } : {}),
        ...(Object.keys(advanced).length > 0 ? { advanced } : {}),
      },
    });

    const netEngine = instance.getNetworkingEngine?.();
    if (netEngine && shaka.net?.NetworkingEngine?.RequestType) {
      const licenseReqType = shaka.net.NetworkingEngine.RequestType.LICENSE;
      netEngine.registerRequestFilter(async (type: number, request: any) => {
        if (type !== licenseReqType) return;

        const matchedSystem: 'widevine' | 'fairplay' | 'playready' | 'clearkey' =
          drm.fairplay?.licenseUrl && request.uris?.some((u: string) => u === drm.fairplay?.licenseUrl)
            ? 'fairplay'
            : drm.playready?.licenseUrl && request.uris?.some((u: string) => u === drm.playready?.licenseUrl)
            ? 'playready'
            : drm.widevine?.licenseUrl
            ? 'widevine'
            : 'clearkey';

        this.drmAuthorizedEmitted = false;
        this.player.emit('drmstatus', { status: 'requesting', system: matchedSystem });

        const sysCfg =
          matchedSystem === 'widevine'
            ? drm.widevine
            : matchedSystem === 'playready'
            ? drm.playready
            : matchedSystem === 'fairplay'
            ? drm.fairplay
            : drm.clearKeyServer;

        if (sysCfg?.withCredentials) {
          request.allowCrossSiteCredentials = true;
        }
        if (sysCfg?.headers) {
          Object.assign(request.headers, sysCfg.headers);
        }
        if (drm.token) {
          const headerName = drm.tokenHeader || 'Authorization';
          request.headers[headerName] = drm.tokenHeader ? drm.token : `Bearer ${drm.token}`;
        }
        if (typeof drm.onLicenseRequest === 'function') {
          const dynamicHeaders = await drm.onLicenseRequest(matchedSystem, {
            uri: request.uris?.[0] || '',
            method: request.method || 'POST',
          });
          if (dynamicHeaders) {
            Object.assign(request.headers, dynamicHeaders);
          }
        }
      });
    }

    return activeSystem;
  }

  public async unload(): Promise<void> {
    if (this.shakaInstance) {
      const inst = this.shakaInstance;
      this.shakaInstance = null;
      try {
        await inst.destroy();
      } catch {
        // Ignore cleanup errors on already-detached media element
      }
    }
  }

  public destroy(): void {
    this.loadSeq++;
    if (this.onQualityChangeBound) {
      this.player.off('qualitychange', this.onQualityChangeBound);
    }
    void this.unload();
  }
}
