import { ExtPlayerInstance, ExtPlayerPlugin, DRMOptions } from '../../core/types';

export class DRMPlugin implements ExtPlayerPlugin {
  public name = 'ExtPlayerDRM';
  public version = '1.1.0';

  private options?: DRMOptions;

  constructor(options?: DRMOptions) {
    this.options = options;
  }

  public init(player: ExtPlayerInstance): void {
    const config = this.options || player.options.drm;

    if (!config || Object.keys(config).length === 0) {
      return;
    }

    if (typeof navigator !== 'undefined' && !('requestMediaKeySystemAccess' in navigator)) {
      player.emit('drmstatus', {
        status: 'unsupported',
        message: 'Encrypted Media Extensions (EME) are not supported in this browser.',
      });
    }
  }

  public destroy(): void {
    // Lifecycle managed by active Shaka/EME engine
  }
}
