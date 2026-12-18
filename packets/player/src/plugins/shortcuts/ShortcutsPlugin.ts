import { ExtPlayerInstance, ExtPlayerPlugin } from '../../core/types';

export class ShortcutsPlugin implements ExtPlayerPlugin {
  public name = 'ExtPlayerShortcuts';
  public version = '1.0.0';

  private player!: ExtPlayerInstance;
  private abortController: AbortController = new AbortController();
  private static activePlayer: ExtPlayerInstance | null = null;

  public init(player: ExtPlayerInstance): void {
    this.player = player;
    const signal = this.abortController.signal;

    // Mark this player as active when user interacts with it
    const markActive = () => {
      ShortcutsPlugin.activePlayer = this.player;
    };
    this.player.containerElement.addEventListener('pointerdown', markActive, { signal });
    this.player.containerElement.addEventListener('focusin', markActive, { signal });

    document.addEventListener('pointerdown', (e) => {
      if (
        ShortcutsPlugin.activePlayer === this.player &&
        !this.player.containerElement.contains(e.target as Node)
      ) {
        ShortcutsPlugin.activePlayer = null;
      }
    }, { signal });

    window.addEventListener('keydown', (e) => this.handleKeyDown(e), { signal });
  }

  private handleKeyDown(e: KeyboardEvent): void {
    // Ignore keyboard shortcuts for background video preset
    if (this.player.options.preset === 'background') {
      return;
    }

    // Scope shortcuts to focused, fullscreen, or last-interacted player
    const container = this.player.containerElement;
    const doc = document as any;
    const fsElement = document.fullscreenElement || doc.webkitFullscreenElement;
    const isFocused = container === document.activeElement || container.contains(document.activeElement);
    const isFullscreen = fsElement === container;
    const isActivePlayer = ShortcutsPlugin.activePlayer === this.player;

    if (!isFocused && !isFullscreen && !isActivePlayer) {
      return;
    }

    // Ignore if focus is in an input/textarea
    const active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || (active as HTMLElement).isContentEditable)) {
      return;
    }

    const key = e.key.toLowerCase();
    const duration = this.player.getDuration();

    // Number keys 0-9 for seeking to percentage
    if (/^[0-9]$/.test(key) && duration > 0) {
      e.preventDefault();
      const pct = parseInt(key, 10) * 0.1;
      this.player.seek(duration * pct);
      return;
    }

    switch (key) {
      case ' ':
      case 'k':
        e.preventDefault();
        this.player.togglePlay();
        break;

      case 'arrowleft':
        e.preventDefault();
        this.player.skip(-5);
        break;

      case 'j':
        e.preventDefault();
        this.player.skipBackward();
        break;

      case 'arrowright':
        e.preventDefault();
        this.player.skip(5);
        break;

      case 'l':
        e.preventDefault();
        this.player.skipForward();
        break;

      case 'arrowup':
        e.preventDefault();
        this.player.setVolume(this.player.getVolume() + 0.05);
        break;

      case 'arrowdown':
        e.preventDefault();
        this.player.setVolume(this.player.getVolume() - 0.05);
        break;

      case 'f':
        if (this.player.options.preset === 'audio') return;
        if (this.player.options.fullscreenMode !== 'all') return;
        e.preventDefault();
        this.player.toggleFullscreen();
        break;

      case 'm':
        e.preventDefault();
        this.player.toggleMute();
        break;

      case 'i':
        if (this.player.options.preset === 'audio') return;
        e.preventDefault();
        this.player.togglePictureInPicture();
        break;

      case 'c':
        if (this.player.options.preset === 'audio') return;
        e.preventDefault();
        this.player.toggleCast();
        break;

      case 'home':
        e.preventDefault();
        this.player.seek(0);
        break;

      case 'end':
        if (duration > 0) {
          e.preventDefault();
          this.player.seek(duration);
        }
        break;

      case '>':
      case '.':
        if (this.player.options.allowPlaybackRateChange === false) return;
        e.preventDefault();
        this.player.setPlaybackRate(Math.min(2.0, (this.player.videoElement.playbackRate || 1.0) + 0.25));
        break;

      case '<':
      case ',':
        if (this.player.options.allowPlaybackRateChange === false) return;
        e.preventDefault();
        this.player.setPlaybackRate(Math.max(0.25, (this.player.videoElement.playbackRate || 1.0) - 0.25));
        break;
    }
  }

  public destroy(): void {
    this.abortController.abort();
    if (ShortcutsPlugin.activePlayer === this.player) {
      ShortcutsPlugin.activePlayer = null;
    }
  }
}
