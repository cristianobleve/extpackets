import { ExtPlayerInstance, ExtPlayerPlugin, TitleOptions } from '../../core/types';
import { formatTime } from '../../utils/time';
import { createElement } from '../../utils/dom';
import { PLAYER_ICONS } from '../../utils/icons';
import './styles.css';

const TITLE_STYLE_VAR_MAP: Array<[keyof TitleOptions, string]> = [
  ['fontFamily', '--ext-title-font-family'],
  ['fontSize', '--ext-title-font-size'],
  ['letterSpacing', '--ext-title-letter-spacing'],
  ['textTransform', '--ext-title-text-transform'],
  ['color', '--ext-title-color'],
  ['subtitleColor', '--ext-title-subtitle-color'],
  ['badgeColor', '--ext-title-badge-color'],
  ['badgeBackground', '--ext-title-badge-bg'],
  ['background', '--ext-title-bg'],
  ['border', '--ext-title-border'],
  ['borderColor', '--ext-title-border-color'],
  ['backdropFilter', '--ext-title-backdrop'],
  ['borderRadius', '--ext-title-radius'],
  ['cornerShape', '--ext-title-corner-shape'],
  ['padding', '--ext-title-padding'],
  ['boxShadow', '--ext-title-shadow'],
  ['textShadow', '--ext-title-text-shadow'],
  ['maxWidth', '--ext-title-max-width'],
  ['inset', '--ext-title-inset'],
];

export class UIPlugin implements ExtPlayerPlugin {
  public name = 'ExtPlayerUI';
  public version = '1.2.0';
  
  private player!: ExtPlayerInstance;
  private root!: HTMLElement;
  
  // UI Elements
  private posterEl!: HTMLElement;
  private posterImg!: HTMLImageElement;
  private overlayGradient!: HTMLElement;
  private headerTitleBar!: HTMLElement;
  private titleIslandEl!: HTMLElement;
  private titleBadgeEl!: HTMLElement;
  private titleTextEl!: HTMLElement;
  private titleSubtitleEl!: HTMLElement;
  private feedbackPill!: HTMLElement;
  private unmuteBanner?: HTMLElement;
  private bigPlayBtn!: HTMLElement;
  private controlsBar!: HTMLElement;
  private playPauseBtn!: HTMLElement;
  private volumeGroup!: HTMLElement;
  private volumeBtn!: HTMLElement;
  private volumePopover!: HTMLElement;
  private volumeSlider!: HTMLElement;
  private volumeReadout!: HTMLElement;
  private currentTimeEl!: HTMLElement;
  private durationEl!: HTMLElement;
  private liveBtn!: HTMLButtonElement;
  private timelineContainer!: HTMLElement;
  private timelineProgress!: HTMLElement;
  private timelineBuffered!: HTMLElement;
  private timelineTooltip!: HTMLElement;
  private timelineHoverDot!: HTMLElement;
  private settingsBtn!: HTMLElement;
  private settingsMenu!: HTMLElement;
  private bufferingSpinner!: HTMLElement;
  private errorOverlay!: HTMLElement;
  private drmBadge!: HTMLElement;
  private castBtn!: HTMLElement;
  private pipBtn!: HTMLElement;
  private fullscreenBtn!: HTMLElement;
  private actionTooltip!: HTMLElement;

  private activeSpeed: number = 1.0;
  private activeQuality: string = 'Auto';
  private currentMenuView: 'main' | 'speed' | 'quality' = 'main';
  private hideControlsTimeout?: number;
  private bufferingDelayTimer?: number;
  private feedbackTimer?: number;
  private feedbackAccumulatedSeek: number = 0;
  private feedbackLastSeekDirection: -1 | 0 | 1 = 0;
  private timeRafId?: number;
  private isHoveringControls: boolean = false;
  private isScrubbingActive: boolean = false;
  private controlsLockCount: number = 0;
  private lastTouchAt: number = 0;
  private lastCaptureReleaseAt: number = 0;
  private lastPointerX: number = -1;
  private lastPointerY: number = -1;
  private lastIdleTransitionAt: number = 0;
  private hideActionTooltip?: () => void;
  private customTitleClasses: string[] = [];
  private customTitleInlineKeys: string[] = [];
  private isPipSupported: boolean = false;
  private isCastSupported: boolean = false;

  private resizeObserver?: ResizeObserver;
  private contrastTimer?: number;
  private contrastCanvas?: HTMLCanvasElement;
  private contrastCtx?: CanvasRenderingContext2D | null;
  private contrastDisabled: boolean = false;
  private isBrightBg: boolean = false;
  private isBuffering: boolean = false;
  private abortController: AbortController = new AbortController();

  public init(player: ExtPlayerInstance): void {
    this.player = player;
    this.root = player.containerElement;
    this.isBuffering = this.root.classList.contains('is-buffering');

    this.renderUI();
    this.bindEvents();
    this.setupResizeObserver();
    
    const defaultQ = this.player.options.defaultQuality;
    this.activeQuality = defaultQ !== undefined ? String(defaultQ) : 'auto';
    this.updatePlayState();
    this.updateVolumeState(this.player.getVolume(), this.player.isMuted());
  }

  private setupResizeObserver(): void {
    if (typeof ResizeObserver === 'undefined') return;

    const updateSizeClasses = (width: number, height: number) => {
      this.root.classList.remove('size-xl', 'size-lg', 'size-md', 'size-sm', 'size-xs');

      if (width >= 800) {
        this.root.classList.add('size-xl');
      } else if (width >= 600) {
        this.root.classList.add('size-lg');
      } else if (width >= 440) {
        this.root.classList.add('size-md');
      } else if (width >= 320) {
        this.root.classList.add('size-sm');
      } else {
        this.root.classList.add('size-xs');
      }

      if (height < 220) {
        this.root.classList.add('height-compact');
      } else {
        this.root.classList.remove('height-compact');
      }
    };

    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        updateSizeClasses(width, height);
      }
    });

    this.resizeObserver.observe(this.root);
    updateSizeClasses(this.root.clientWidth, this.root.clientHeight);
  }

  private renderUI(): void {
    const opts = this.player.options;

    // Floating Tooltip Pill for Action Buttons
    this.actionTooltip = createElement('div', 'ext-player-action-tooltip');
    this.root.appendChild(this.actionTooltip);

    // 0. Poster Overlay
    if (opts.autoplay || opts.preset === 'background') {
      this.root.classList.add('is-autoplay-fade');
    }
    this.posterEl = createElement('div', 'ext-player-poster');
    this.posterImg = document.createElement('img');
    this.posterImg.className = 'ext-player-poster-img';
    this.posterImg.alt = '';
    this.posterImg.decoding = 'async';
    this.posterImg.setAttribute('fetchpriority', 'high');
    this.posterImg.addEventListener('load', () => {
      if (this.posterImg.getAttribute('src')) {
        this.root.classList.add('has-poster');
        this.sampleContrast();
      }
    }, { signal: this.abortController.signal });
    this.posterImg.addEventListener('error', () => {
      this.root.classList.remove('has-poster');
    }, { signal: this.abortController.signal });
    this.posterEl.appendChild(this.posterImg);
    this.root.appendChild(this.posterEl);

    if (opts.poster) {
      this.setPoster(opts.poster);
    }

    // 1. Overlay Gradient
    this.overlayGradient = createElement('div', 'ext-player-overlay-gradient');
    this.root.appendChild(this.overlayGradient);

    // 2. Granular Header Title Overlay (Always mounted so setTitle works at runtime)
    this.headerTitleBar = createElement('div', 'ext-player-header-title');
    this.titleIslandEl = createElement('div', 'ext-player-title-island');
    this.titleBadgeEl = createElement('span', 'ext-player-title-badge');
    const titleStack = createElement('div', 'ext-player-title-stack');
    this.titleTextEl = createElement('span', 'ext-player-title-text');
    this.titleSubtitleEl = createElement('span', 'ext-player-title-subtitle');
    titleStack.appendChild(this.titleTextEl);
    titleStack.appendChild(this.titleSubtitleEl);
    this.titleIslandEl.appendChild(this.titleBadgeEl);
    this.titleIslandEl.appendChild(titleStack);
    this.headerTitleBar.appendChild(this.titleIslandEl);
    this.root.appendChild(this.headerTitleBar);
    this.applyTitleConfig();

    // 2b. Video.js v10 Floating Feedback Pill (Seek / Volume / Rate / Status)
    this.feedbackPill = createElement('div', 'ext-player-feedback-pill');
    this.feedbackPill.setAttribute('aria-live', 'polite');
    this.root.appendChild(this.feedbackPill);

    // 3. Unmute Banner Overlay
    if (opts.muted && opts.showUnmuteBanner) {
      this.unmuteBanner = createElement('div', 'ext-player-unmute-banner', `${PLAYER_ICONS.volumeMute} Unmute`);
      this.root.appendChild(this.unmuteBanner);
      this.unmuteBanner.addEventListener('click', () => {
        this.player.setMuted(false);
        this.player.setVolume(1.0);
        if (this.unmuteBanner) this.unmuteBanner.style.display = 'none';
      });
    }

    // 4. Buffering Spinner & Error Overlay
    this.bufferingSpinner = createElement('div', 'ext-player-buffering');
    this.root.appendChild(this.bufferingSpinner);

    this.errorOverlay = createElement(
      'div',
      'ext-player-error-overlay',
      `<div class="ext-player-error-message">Unable to play video.</div>
       <button type="button" class="ext-player-error-retry">Retry</button>`
    );
    this.root.appendChild(this.errorOverlay);

    // 5. Big Play Button
    this.bigPlayBtn = createElement('div', 'ext-player-big-play', PLAYER_ICONS.play);
    this.root.appendChild(this.bigPlayBtn);

    // 6. Settings Menu Popup (Video.js v10 Style)
    this.settingsMenu = createElement('div', 'ext-player-settings-menu');
    this.root.appendChild(this.settingsMenu);

    // 7. Controls Bar Container (Video.js v10 Floating Pill)
    this.controlsBar = createElement('div', `ext-player-controls ${!opts.showControls ? 'hidden' : ''}`);
    this.controlsBar.innerHTML = `
      <div class="ext-player-controls-row">
        <div class="ext-player-controls-left">
          <button class="ext-player-btn play-pause-btn" data-tooltip="Play (k)" aria-label="Play/Pause">${PLAYER_ICONS.play}</button>
          
          <div class="ext-player-volume-group">
            <button class="ext-player-btn volume-btn" data-tooltip="Mute (m)" aria-label="Mute/Unmute">${PLAYER_ICONS.volumeHigh}</button>
            
            <!-- Tactile Relative-Scaled Volume Control (Popover Capsule or Inline Rail) -->
            <div class="ext-player-volume-popover">
              <div
                class="ext-player-volume-slider"
                role="slider"
                tabindex="0"
                aria-label="Volume"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow="100"
                style="--ext-vol-fill: 100%;"
              >
                <div class="ext-player-volume-track">
                  <div class="ext-player-volume-fill"></div>
                  <div class="ext-player-volume-handle"></div>
                </div>
              </div>
              <span class="ext-player-volume-readout" aria-hidden="true">100</span>
            </div>
          </div>
          
          <span class="current-time ${!opts.showTime ? 'hidden' : ''}">0:00</span>
        </div>

        <div class="ext-player-timeline-container">
          <div class="ext-player-timeline-track">
            <div class="ext-player-timeline-buffered"></div>
            <div class="ext-player-timeline-progress">
              <div class="ext-player-timeline-handle"></div>
            </div>
            <div class="ext-player-timeline-hover-dot"></div>
          </div>
          <div class="ext-player-timeline-tooltip">0:00</div>
        </div>

        <span class="remaining-time ${!opts.showTime ? 'hidden' : ''}">-0:00</span>

        <button type="button" class="ext-player-live-btn" data-tooltip="Jump to live" aria-label="Live" style="display: none;">
          <span class="ext-player-live-dot" aria-hidden="true"></span>
          <span>LIVE</span>
        </button>

        <div class="ext-player-controls-right">
          <span class="ext-player-badge drm-badge" style="display: none;">DRM</span>
          <button class="ext-player-btn settings-btn" data-tooltip="Settings" aria-label="Settings">${PLAYER_ICONS.settings}</button>
          <button class="ext-player-btn cast-btn" data-tooltip="Cast (c)" aria-label="Cast">${PLAYER_ICONS.cast}</button>
          <button class="ext-player-btn pip-btn" data-tooltip="Picture-in-Picture (i)" aria-label="Picture-in-Picture">${PLAYER_ICONS.pip}</button>
          <button class="ext-player-btn fullscreen-btn" data-tooltip="Fullscreen (f)" aria-label="Fullscreen">${PLAYER_ICONS.fullscreen}</button>
        </div>
      </div>
    `;

    this.root.appendChild(this.controlsBar);

    // Cache element references
    this.playPauseBtn = this.controlsBar.querySelector('.play-pause-btn')!;
    this.volumeGroup = this.controlsBar.querySelector('.ext-player-volume-group')!;
    this.volumeBtn = this.controlsBar.querySelector('.volume-btn')!;
    this.volumePopover = this.controlsBar.querySelector('.ext-player-volume-popover')!;
    this.volumeSlider = this.controlsBar.querySelector('.ext-player-volume-slider')!;
    this.volumeReadout = this.controlsBar.querySelector('.ext-player-volume-readout')!;
    this.currentTimeEl = this.controlsBar.querySelector('.current-time')!;
    this.durationEl = this.controlsBar.querySelector('.remaining-time')!;
    this.liveBtn = this.controlsBar.querySelector('.ext-player-live-btn')!;
    this.timelineContainer = this.controlsBar.querySelector('.ext-player-timeline-container')!;
    this.timelineProgress = this.controlsBar.querySelector('.ext-player-timeline-progress')!;
    this.timelineBuffered = this.controlsBar.querySelector('.ext-player-timeline-buffered')!;
    this.timelineTooltip = this.controlsBar.querySelector('.ext-player-timeline-tooltip')!;
    this.timelineHoverDot = this.controlsBar.querySelector('.ext-player-timeline-hover-dot')!;
    this.settingsBtn = this.controlsBar.querySelector('.settings-btn')!;
    this.drmBadge = this.controlsBar.querySelector('.drm-badge')!;
    this.castBtn = this.controlsBar.querySelector('.cast-btn')!;
    this.pipBtn = this.controlsBar.querySelector('.pip-btn')!;
    this.fullscreenBtn = this.controlsBar.querySelector('.fullscreen-btn')!;

    if (opts.drm && Object.keys(opts.drm).length > 0) {
      this.drmBadge.style.display = 'inline-block';
    }

    // Control Array Filtering & Feature Availability Detection
    const hasPlayControl =
      opts.showControls &&
      opts.controls !== false &&
      opts.preset !== 'background' &&
      (!Array.isArray(opts.controls) || opts.controls.includes('play'));

    if (!hasPlayControl) {
      this.bigPlayBtn.style.display = 'none';
    }

    if (!opts.showControls || opts.controls === false || opts.preset === 'background') {
      this.controlsBar.classList.add('hidden');
      this.root.classList.add('no-controls');
    } else if (Array.isArray(opts.controls)) {
      const ctrlList = opts.controls as string[];
      if (!ctrlList.includes('cast')) this.castBtn.style.display = 'none';
      if (!ctrlList.includes('pip')) this.pipBtn.style.display = 'none';
      if (!ctrlList.includes('fullscreen')) this.fullscreenBtn.style.display = 'none';
      if (!ctrlList.includes('settings') && !ctrlList.includes('quality')) this.settingsBtn.style.display = 'none';
      if (!ctrlList.includes('volume')) {
        const volGroup = this.controlsBar.querySelector('.ext-player-volume-group') as HTMLElement;
        if (volGroup) volGroup.style.display = 'none';
      }
    }

    // Check Cast & Picture-in-Picture API availability
    const isAudioOnly = opts.preset === 'audio';
    this.isCastSupported = !isAudioOnly && this.player.isCastAvailable();
    if (!this.isCastSupported) {
      this.castBtn.setAttribute('data-availability', 'unsupported');
      this.castBtn.style.display = 'none';
    } else {
      this.castBtn.setAttribute('data-availability', 'available');
    }

    this.isPipSupported =
      !isAudioOnly &&
      typeof document !== 'undefined' &&
      (Boolean(document.pictureInPictureEnabled) ||
        Boolean((this.player.videoElement as HTMLVideoElement & { webkitSetPresentationMode?: (mode: string) => void }).webkitSetPresentationMode));
    if (!this.isPipSupported) {
      this.pipBtn.setAttribute('data-availability', 'unsupported');
      this.pipBtn.style.display = 'none';
    } else {
      this.pipBtn.setAttribute('data-availability', 'available');
    }

    if (isAudioOnly || opts.fullscreenMode === 'none' || opts.fullscreenMode === 'dblclick') {
      this.fullscreenBtn.style.display = 'none';
    }
  }

  private bindEvents(): void {
    const signal = this.abortController.signal;

    // Retry button on error overlay
    const retryBtn = this.errorOverlay.querySelector('.ext-player-error-retry');
    retryBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.player.options.src) {
        this.player.loadSource(this.player.options.src);
        this.player.play();
      }
    }, { signal });

    // Play/Pause & Fullscreen toggles (disabled for background preset)
    this.bigPlayBtn.addEventListener('click', () => this.player.togglePlay(), { signal });
    this.playPauseBtn.addEventListener('click', () => this.player.togglePlay(), { signal });
    if (this.player.options.preset !== 'background' && this.player.options.preset !== 'audio') {
      let lastTouchTapTime = 0;
      let lastTouchX = 0;

      const handleSurfacePointerUp = (e: PointerEvent) => {
        const target = e.target as HTMLElement;
        if (
          target.closest('.ext-player-controls') ||
          target.closest('.ext-player-settings-menu') ||
          target.closest('.ext-player-big-play') ||
          target.closest('.ext-player-unmute-banner') ||
          target.closest('.ext-player-header-title') ||
          target.closest('.ext-player-error-overlay')
        ) {
          return;
        }

        if (e.pointerType === 'touch') {
          const now = Date.now();
          const rect = this.root.getBoundingClientRect();
          const relX = (e.clientX - rect.left) / Math.max(1, rect.width);

          // Double-tap left/right edges to seek -10s / +10s
          if (now - lastTouchTapTime < 300 && Math.abs(e.clientX - lastTouchX) < 60) {
            lastTouchTapTime = 0;
            const step = Math.abs(this.player.options.skipSeconds || 10);
            if (relX < 0.35) {
              this.player.seek(this.player.getCurrentTime() - step);
              this.showSeekFeedback(-step);
              this.handleUserActivity();
              return;
            } else if (relX > 0.65) {
              this.player.seek(this.player.getCurrentTime() + step);
              this.showSeekFeedback(step);
              this.handleUserActivity();
              return;
            }
          }
          lastTouchTapTime = now;
          lastTouchX = e.clientX;
          this.lastTouchAt = now;

          // First tap on hidden controls reveals them instead of pausing immediately.
          // Second tap toggles controls cleanly or pauses if visible (v10 behavior).
          if (!this.root.classList.contains('user-active') && !this.player.isPaused()) {
            this.handleUserActivity();
            return;
          }
          if (this.canSurfaceTogglePlay()) {
            this.player.togglePlay();
          }
          return;
        }

        if (this.canSurfaceTogglePlay()) {
          this.player.togglePlay();
        }
      };

      const handleSurfaceDblClick = (e: MouseEvent) => {
        const mode = this.player.options.fullscreenMode;
        if (mode !== 'all' && mode !== 'dblclick') {
          return;
        }
        const target = e.target as HTMLElement;
        if (
          target.closest('.ext-player-controls') ||
          target.closest('.ext-player-settings-menu') ||
          target.closest('.ext-player-error-overlay')
        ) {
          return;
        }
        this.player.toggleFullscreen();
      };

      this.root.addEventListener('pointerup', handleSurfacePointerUp, { signal });
      this.root.addEventListener('dblclick', handleSurfaceDblClick, { signal });
    }

    // Volume Mute toggle + Custom Vertical/Inline Slider + Wheel & Keyboard
    let isDraggingVolume = false;
    let isHoveringVolume = false;
    const syncVolumeOpenState = () => {
      const isFocused = this.volumeGroup.matches(':focus-within');
      const open = isDraggingVolume || isHoveringVolume || isFocused;
      this.root.classList.toggle('is-volume-open', open);
      if (open) {
        this.hideActionTooltip?.();
      }
    };

    this.volumeGroup.addEventListener('mouseenter', () => {
      isHoveringVolume = true;
      syncVolumeOpenState();
    }, { signal });
    this.volumeGroup.addEventListener('mouseleave', () => {
      isHoveringVolume = false;
      syncVolumeOpenState();
    }, { signal });
    this.volumeGroup.addEventListener('focusin', () => syncVolumeOpenState(), { signal });
    this.volumeGroup.addEventListener('focusout', () => {
      window.setTimeout(() => syncVolumeOpenState(), 0);
    }, { signal });

    this.volumeBtn.addEventListener('click', () => this.player.toggleMute(), { signal });

    const getVolumeFraction = (clientX: number, clientY: number): number => {
      const rect = this.volumeSlider.getBoundingClientRect();
      if (rect.width <= 0 && rect.height <= 0) return this.player.getVolume();
      const isHorizontal = rect.width > rect.height;
      const ratio = isHorizontal
        ? (clientX - rect.left) / Math.max(1, rect.width)
        : (rect.bottom - clientY) / Math.max(1, rect.height);
      return Math.max(0, Math.min(1, ratio));
    };

    this.volumeSlider.addEventListener('click', (e) => {
      e.stopPropagation();
    }, { signal });

    this.volumeSlider.addEventListener('pointerdown', (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      isDraggingVolume = true;
      this.controlsLockCount += 1;
      this.volumeSlider.setAttribute('data-dragging', 'true');
      this.root.classList.add('user-active');
      syncVolumeOpenState();
      this.syncControlsStateAttrs();
      try {
        this.volumeSlider.setPointerCapture(e.pointerId);
      } catch (_) {}
      this.player.setVolume(getVolumeFraction(e.clientX, e.clientY));
    }, { signal });

    this.volumeSlider.addEventListener('pointermove', (e: PointerEvent) => {
      if (!isDraggingVolume) return;
      this.player.setVolume(getVolumeFraction(e.clientX, e.clientY));
    }, { signal });

    const endVolumeDrag = (e: PointerEvent) => {
      if (!isDraggingVolume) return;
      isDraggingVolume = false;
      this.controlsLockCount = Math.max(0, this.controlsLockCount - 1);
      this.lastCaptureReleaseAt = Date.now();
      this.volumeSlider.removeAttribute('data-dragging');
      syncVolumeOpenState();
      try {
        if (this.volumeSlider.hasPointerCapture(e.pointerId)) {
          this.volumeSlider.releasePointerCapture(e.pointerId);
        }
      } catch (_) {}
      this.handleUserActivity();
    };

    this.volumeSlider.addEventListener('pointerup', endVolumeDrag, { signal });
    this.volumeSlider.addEventListener('pointercancel', endVolumeDrag, { signal });
    this.volumeSlider.addEventListener('lostpointercapture', () => {
      this.lastCaptureReleaseAt = Date.now();
      if (isDraggingVolume) {
        isDraggingVolume = false;
        this.controlsLockCount = Math.max(0, this.controlsLockCount - 1);
        this.volumeSlider.removeAttribute('data-dragging');
        syncVolumeOpenState();
        this.syncControlsStateAttrs();
      }
    }, { signal });

    this.volumeSlider.addEventListener('wheel', (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const base = this.player.isMuted() ? 0 : this.player.getVolume();
      const step = e.deltaY < 0 ? 0.05 : -0.05;
      this.player.setVolume(Math.max(0, Math.min(1, base + step)));
      this.handleUserActivity();
    }, { signal, passive: false });

    this.volumeSlider.addEventListener('keydown', (e: KeyboardEvent) => {
      const cur = this.player.isMuted() ? 0 : this.player.getVolume();
      let next: number | null = null;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = Math.min(1, cur + 0.05);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = Math.max(0, cur - 0.05);
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = 1;
      if (next !== null) {
        e.preventDefault();
        e.stopPropagation();
        this.player.setVolume(next);
        this.handleUserActivity();
      }
    }, { signal });

    this.volumePopover.addEventListener('click', (e) => {
      e.stopPropagation();
    }, { signal });

    // Unified Pointer Events Timeline Scrubber (Mouse + Touch + Pen)
    let isScrubbing = false;
    let dragStartX = 0;
    let hasExceededThreshold = false;

    const getPointerProgress = (clientX: number) => {
      const rect = this.timelineContainer.getBoundingClientRect();
      return rect.width > 0 ? Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) : 0;
    };

    const updateTooltipOnHover = (clientX: number) => {
      const pos = getPointerProgress(clientX);
      const duration = this.player.getDuration();
      const time = pos * duration;

      this.timelineTooltip.textContent = formatTime(time);
      this.timelineTooltip.style.left = `${pos * 100}%`;
      if (this.timelineHoverDot) {
        this.timelineHoverDot.style.left = `${pos * 100}%`;
      }
    };

    const updateScrubberOnDrag = (clientX: number) => {
      const pos = getPointerProgress(clientX);
      const duration = this.player.getDuration();
      const time = pos * duration;

      this.timelineContainer.style.setProperty('--ext-slider-fill', `${pos * 100}%`);
      this.timelineProgress.style.width = `${pos * 100}%`;
      this.timelineTooltip.textContent = formatTime(time);
      this.timelineTooltip.style.left = `${pos * 100}%`;
      this.player.seek(time);
    };

    this.timelineContainer.addEventListener('pointerdown', (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      isScrubbing = true;
      this.isScrubbingActive = true;
      this.controlsLockCount += 1;
      dragStartX = e.clientX;
      hasExceededThreshold = false;
      this.timelineContainer.classList.add('is-scrubbing');
      this.timelineContainer.setAttribute('data-dragging', 'true');
      this.root.classList.add('user-active');
      this.syncControlsStateAttrs();
      try {
        this.timelineContainer.setPointerCapture(e.pointerId);
      } catch (_) {}
      updateScrubberOnDrag(e.clientX);
    }, { signal });

    this.timelineContainer.addEventListener('pointermove', (e: PointerEvent) => {
      if (isScrubbing) {
        if (!hasExceededThreshold && Math.abs(e.clientX - dragStartX) >= 3) {
          hasExceededThreshold = true;
        }
        updateScrubberOnDrag(e.clientX);
      } else if (e.pointerType !== 'touch') {
        updateTooltipOnHover(e.clientX);
      }
    }, { signal });

    const endScrubbing = (e: PointerEvent) => {
      if (isScrubbing) {
        isScrubbing = false;
        this.isScrubbingActive = false;
        this.controlsLockCount = Math.max(0, this.controlsLockCount - 1);
        this.lastCaptureReleaseAt = Date.now();
        this.timelineContainer.classList.remove('is-scrubbing');
        this.timelineContainer.removeAttribute('data-dragging');
        try {
          if (this.timelineContainer.hasPointerCapture(e.pointerId)) {
            this.timelineContainer.releasePointerCapture(e.pointerId);
          }
        } catch (_) {}
        this.handleUserActivity();
      }
    };

    this.timelineContainer.addEventListener('pointerup', endScrubbing, { signal });
    this.timelineContainer.addEventListener('pointercancel', endScrubbing, { signal });
    this.timelineContainer.addEventListener('lostpointercapture', () => {
      this.lastCaptureReleaseAt = Date.now();
      if (isScrubbing) {
        isScrubbing = false;
        this.isScrubbingActive = false;
        this.controlsLockCount = Math.max(0, this.controlsLockCount - 1);
        this.timelineContainer.classList.remove('is-scrubbing');
        this.timelineContainer.removeAttribute('data-dragging');
        this.syncControlsStateAttrs();
      }
    }, { signal });

    // Live edge button click handler
    this.liveBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.player.seekToLive();
      this.handleUserActivity();
    }, { signal });

    // Stop click propagation inside settings menu to prevent toggling play/pause or closing
    this.settingsMenu.addEventListener('click', (e) => {
      e.stopPropagation();
    }, { signal });

    // Track mouse hover on controls & settings menu to prevent auto-hiding
    this.controlsBar.addEventListener('mouseenter', () => {
      this.isHoveringControls = true;
      this.handleUserActivity();
    }, { signal });

    this.controlsBar.addEventListener('mouseleave', () => {
      this.isHoveringControls = false;
      this.handleUserActivity();
    }, { signal });

    this.settingsMenu.addEventListener('mouseenter', () => {
      this.isHoveringControls = true;
      this.handleUserActivity();
    }, { signal });

    this.settingsMenu.addEventListener('mouseleave', () => {
      this.isHoveringControls = false;
      this.handleUserActivity();
    }, { signal });

    // Settings Menu toggle
    this.settingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleSettingsMenu();
    }, { signal });

    document.addEventListener('click', (e) => {
      if (!this.settingsMenu.classList.contains('visible')) return;
      const targetNode = e.target as Node | null;
      if (
        targetNode &&
        !this.settingsMenu.contains(targetNode) &&
        !this.settingsBtn.contains(targetNode)
      ) {
        this.closeSettingsMenu(!this.root.contains(targetNode));
      }
    }, { signal });

    // Cast, PiP & Fullscreen
    this.castBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const result = await this.player.toggleCast();
      if (!result.ok && result.reason && result.reason !== 'cancelled' && this.actionTooltip) {
        const targetRect = this.castBtn.getBoundingClientRect();
        const rootRect = this.root.getBoundingClientRect();
        if (targetRect.width && rootRect.width) {
          this.actionTooltip.textContent = result.reason;
          const centerX = targetRect.left + targetRect.width / 2 - rootRect.left;
          const halfW = (this.actionTooltip.offsetWidth || 120) / 2;
          const clampedX = Math.max(halfW + 12, Math.min(rootRect.width - halfW - 12, centerX));
          this.actionTooltip.style.left = `${clampedX}px`;
          this.actionTooltip.classList.add('visible');
          window.setTimeout(() => this.actionTooltip.classList.remove('visible'), 2200);
        }
      }
    }, { signal });
    this.pipBtn.addEventListener('click', () => this.player.togglePictureInPicture(), { signal });
    this.fullscreenBtn.addEventListener('click', () => {
      const mode = this.player.options.fullscreenMode;
      if (mode !== 'all' && mode !== 'button') return;
      this.player.toggleFullscreen();
    }, { signal });

    // Activity tracker for hiding controls (matches Video.js v10 pointer/touch/capture rules)
    if (this.player.options.showControls && this.player.options.controls !== false && this.player.options.preset !== 'background') {
      this.root.addEventListener('pointermove', (e: PointerEvent) => {
        if (e.pointerType === 'touch') {
          if (this.root.classList.contains('user-active')) {
            this.handleUserActivity();
          }
          return;
        }
        const now = Date.now();
        const samePoint = e.clientX === this.lastPointerX && e.clientY === this.lastPointerY;
        const idleRecentlyToggled = now - this.lastIdleTransitionAt < 300;
        if (samePoint && (!this.root.classList.contains('user-active') || idleRecentlyToggled)) {
          return;
        }
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        const targetEl = e.target as HTMLElement | null;
        this.isHoveringControls = Boolean(
          targetEl?.closest('.ext-player-controls, .ext-player-settings-menu')
        );
        this.handleUserActivity();
      }, { signal });
      this.root.addEventListener('click', () => this.handleUserActivity(), { signal });
      this.root.addEventListener('touchstart', () => {
        this.lastTouchAt = Date.now();
        this.handleUserActivity();
      }, { signal, passive: true });
      this.root.addEventListener('focusin', () => {
        if (Date.now() - this.lastTouchAt < 500) return;
        this.handleUserActivity();
      }, { signal });
      this.root.addEventListener('keydown', () => this.handleUserActivity(), { signal });
      this.root.addEventListener('mouseleave', (e: MouseEvent) => {
        const now = Date.now();
        if (now - this.lastTouchAt < 500) return;
        if (now - this.lastCaptureReleaseAt < 100 && this.isPointInsideRoot(e.clientX, e.clientY)) return;
        this.lastPointerX = -1;
        this.lastPointerY = -1;
        this.isHoveringControls = false;
        if (
          !this.player.isPaused() &&
          !this.settingsMenu.classList.contains('visible') &&
          this.controlsLockCount === 0
        ) {
          this.setControlsInactive();
        }
      }, { signal });
      this.handleUserActivity();
    }

    // Player Events mapping to UI updates
    this.player.on('play', () => {
      this.scheduleRevealOnFirstFrame();
      this.updatePlayState();
      this.handleUserActivity();
      this.startTimeRaf();
      this.sampleContrast();
    });
    this.player.on('pause', () => {
      this.stopTimeRaf();
      this.updatePlayState();
      this.handleUserActivity();
      this.sampleContrast();
    });
    this.player.on('ended', () => {
      this.stopTimeRaf();
      this.updatePlayState();
      this.handleUserActivity();
    });
    this.player.on('titlechange', () => {
      this.applyTitleConfig();
    });
    this.player.on('skinchange', () => {
      this.applyTitleConfig();
      this.updateVolumeState(this.player.getVolume(), this.player.isMuted());
    });
    this.player.on('uiconfigchange', () => {
      this.handleUserActivity();
    });
    this.player.on('livechange', ({ isLive, atLiveEdge }) => {
      this.syncLiveButton(isLive, atLiveEdge);
    });
    this.player.on('drmstatus', ({ status }) => {
      if (!this.drmBadge) return;
      this.drmBadge.style.display = 'inline-block';
      this.drmBadge.classList.remove('drm-active', 'drm-requesting', 'drm-error');
      if (status === 'authorized') {
        this.drmBadge.classList.add('drm-active');
      } else if (status === 'requesting') {
        this.drmBadge.classList.add('drm-requesting');
      } else if (status === 'failed' || status === 'unsupported') {
        this.drmBadge.classList.add('drm-error');
      }
    });

    this.player.on('error', ({ error }) => {
      const msgEl = this.errorOverlay.querySelector('.ext-player-error-message');
      if (msgEl) {
        msgEl.textContent = error instanceof Error && error.message ? error.message : 'Unable to play video.';
      }
    });

    this.player.on('ready', () => this.sampleContrast());
    this.player.on('postergenerated', ({ posterUrl }) => {
      this.setPoster(posterUrl);
      this.sampleContrast();
    });
    this.player.on('sourcechange', () => {
      this.cancelRevealFrame();
      this.stopTimeRaf();
      this.contrastDisabled = false;
      this.isBuffering = this.root.classList.contains('is-buffering');
      this.syncBufferingVisibility(this.isBuffering);
      this.root.classList.remove('has-started');
      this.syncLiveButton(this.player.isLive(), false);
      const msgEl = this.errorOverlay.querySelector('.ext-player-error-message');
      if (msgEl) {
        msgEl.textContent = 'Unable to play video.';
      }
      if (this.player.options.autoplay || this.player.options.preset === 'background') {
        this.root.classList.add('is-autoplay-fade');
      } else {
        this.root.classList.remove('is-autoplay-fade');
      }
      this.updatePlayState();
      this.setPoster(this.player.options.poster || '');
      this.sampleContrast();
    });

    this.player.on('buffering', ({ isBuffering }) => {
      this.isBuffering = isBuffering;
      this.syncBufferingVisibility(isBuffering);
      this.updatePlayState();
    });

    const vEl = this.player.videoElement;
    if (vEl) {
      vEl.addEventListener('loadeddata', () => this.sampleContrast(), { signal });
      vEl.addEventListener('playing', () => {
        this.scheduleRevealOnFirstFrame();
        this.startTimeRaf();
      }, { signal });
      vEl.addEventListener('seeked', () => this.sampleContrast(), { signal });
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopTimeRaf();
        } else if (!this.player.isPaused()) {
          this.startTimeRaf();
        }
      }, { signal });
    }

    if (typeof window !== 'undefined' && this.player.options.preset !== 'audio' && this.player.options.preset !== 'background') {
      this.contrastTimer = window.setInterval(() => {
        if (!this.player.isPaused() && !this.contrastDisabled) {
          this.sampleContrast();
        }
      }, 800);
    }
    
    this.player.on('timeupdate', ({ currentTime, duration, progressPercentage }) => {
      this.syncTimelineProgress(currentTime, duration, progressPercentage);
    });

    this.player.on('progress', ({ bufferedPercentage }) => {
      this.timelineContainer.style.setProperty('--ext-slider-buffer', `${bufferedPercentage}%`);
      this.timelineBuffered.style.width = `${bufferedPercentage}%`;
    });

    this.player.on('fullscreenchange', ({ isFullscreen }) => {
      if (isFullscreen) {
        this.fullscreenBtn.innerHTML = PLAYER_ICONS.exitFullscreen;
        this.fullscreenBtn.setAttribute('data-tooltip', 'Exit fullscreen (f)');
      } else {
        this.fullscreenBtn.innerHTML = PLAYER_ICONS.fullscreen;
        this.fullscreenBtn.setAttribute('data-tooltip', 'Fullscreen (f)');
      }
      this.isHoveringControls = false;
      this.lastPointerX = -1;
      this.lastPointerY = -1;
      this.handleUserActivity();
    });

    this.player.on('pipchange', ({ isPip }) => {
      this.pipBtn.innerHTML = isPip ? PLAYER_ICONS.exitPip : PLAYER_ICONS.pip;
      this.pipBtn.setAttribute('data-tooltip', isPip ? 'Exit Picture-in-Picture (i)' : 'Picture-in-Picture (i)');
    });

    this.player.on('castchange', ({ isCasting }) => {
      this.castBtn.innerHTML = isCasting ? PLAYER_ICONS.castActive : PLAYER_ICONS.cast;
      this.castBtn.setAttribute('data-tooltip', isCasting ? 'Stop casting (c)' : 'Cast (c)');
    });

    this.player.on('volumechange', ({ volume, muted }) => {
      this.updateVolumeState(volume, muted);
    });

    this.player.on('ratechange', ({ rate }) => {
      this.activeSpeed = rate;
      if (this.settingsMenu.classList.contains('visible')) {
        this.renderSettingsContent();
      } else if (rate !== 1) {
        this.showFeedback(`${rate}x`);
      }
    });

    this.player.on('qualitychange', ({ quality }) => {
      this.activeQuality = String(quality.id);
      if (this.settingsMenu.classList.contains('visible')) {
        this.renderSettingsContent();
      }
    });

    this.player.on('qualitieschange', ({ qualities }) => {
      if (qualities && qualities.length > 0) {
        const defaultQ = this.player.options.defaultQuality;
        const match = qualities.find(
          (q) => String(q.id) === String(defaultQ) || q.label === String(defaultQ)
        );
        this.activeQuality = String((match ?? qualities[0]).id);
        this.renderSettingsContent();
      }
    });

    // Global Floating Tooltip Pill Manager
    let currentTooltipTarget: HTMLElement | null = null;
    let tooltipTimeout: number | undefined;

    const hideTooltip = () => {
      if (tooltipTimeout) window.clearTimeout(tooltipTimeout);
      currentTooltipTarget = null;
      if (this.actionTooltip) this.actionTooltip.classList.remove('visible');
    };
    this.hideActionTooltip = hideTooltip;

    const showTooltipFor = (target: HTMLElement) => {
      if (currentTooltipTarget === target) return;
      currentTooltipTarget = target;

      const text = target.getAttribute('data-tooltip');
      if (!text) {
        hideTooltip();
        return;
      }

      this.actionTooltip.textContent = text;

      const targetRect = target.getBoundingClientRect();
      const rootRect = this.root.getBoundingClientRect();
      if (!targetRect.width || !rootRect.width) return;

      const isReelRightStack =
        this.root.getAttribute('data-controls-layout') === 'reel' &&
        Boolean(target.closest('.ext-player-controls-right'));

      if (isReelRightStack) {
        const rightOffset = Math.max(12, rootRect.right - targetRect.left + 8);
        const bottomOffset = Math.max(12, rootRect.bottom - (targetRect.top + targetRect.height / 2));
        this.actionTooltip.style.left = 'auto';
        this.actionTooltip.style.right = `${rightOffset}px`;
        this.actionTooltip.style.bottom = `${bottomOffset}px`;
        this.actionTooltip.setAttribute('data-placement', 'left');
      } else {
        this.actionTooltip.style.right = '';
        this.actionTooltip.style.bottom = '';
        this.actionTooltip.removeAttribute('data-placement');
        const centerX = targetRect.left + targetRect.width / 2 - rootRect.left;
        const tooltipW = this.actionTooltip.offsetWidth || 80;
        const halfW = tooltipW / 2;
        const clampedX = Math.max(halfW + 12, Math.min(rootRect.width - halfW - 12, centerX));
        this.actionTooltip.style.left = `${clampedX}px`;
      }

      if (tooltipTimeout) window.clearTimeout(tooltipTimeout);
      tooltipTimeout = window.setTimeout(() => {
        if (currentTooltipTarget === target) {
          this.actionTooltip.classList.add('visible');
        }
      }, 60);
    };

    this.root.addEventListener('mousemove', (e: MouseEvent) => {
      if (!this.root.classList.contains('user-active') && !this.player.isPaused()) {
        hideTooltip();
        return;
      }
      const target = (e.target as HTMLElement).closest('[data-tooltip]') as HTMLElement | null;
      const hoveringVolumeUi = Boolean((e.target as HTMLElement).closest('.ext-player-volume-group'));
      if (target) {
        if (hoveringVolumeUi && this.player.options.volumeLayout !== 'inline') {
          hideTooltip();
          return;
        }
        if (target === this.volumeBtn && this.player.options.volumeLayout === 'inline') {
          hideTooltip();
          return;
        }
        if (target.hasAttribute('title')) {
          target.removeAttribute('title');
        }
        showTooltipFor(target);
      } else {
        hideTooltip();
      }
    }, { signal });

    this.root.addEventListener('mouseleave', () => hideTooltip(), { signal });
    this.root.addEventListener('click', () => hideTooltip(), { signal });
  }

  private canSurfaceTogglePlay(): boolean {
    const opts = this.player.options;
    if (!opts.showControls || opts.controls === false || opts.preset === 'background') {
      return false;
    }
    if (Array.isArray(opts.controls) && !opts.controls.includes('play')) {
      return false;
    }
    if (!this.player.isPaused() && opts.allowPause === false) {
      return false;
    }
    return true;
  }

  private getIdleDelayMs(): number {
    const raw = this.player.options.controlsHideDelay ?? this.player.options.idleDelay ?? 1600;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
      return Math.max(250, Math.min(2147483647, Math.round(raw)));
    }
    return 1600;
  }

  private isPointInsideRoot(clientX: number, clientY: number): boolean {
    const rect = this.root.getBoundingClientRect();
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
  }

  private syncControlsStateAttrs(): void {
    const isVisible =
      this.player.options.showControls !== false &&
      (this.root.classList.contains('user-active') ||
        this.player.isPaused() ||
        this.root.classList.contains('menu-open') ||
        this.controlsLockCount > 0);
    this.root.setAttribute('data-user-active', this.root.classList.contains('user-active') ? 'true' : 'false');
    this.root.setAttribute('data-controls-visible', isVisible ? 'true' : 'false');
  }

  private setControlsInactive(): void {
    this.lastIdleTransitionAt = Date.now();
    this.isHoveringControls = false;
    this.hideActionTooltip?.();
    this.root.classList.remove('user-active', 'is-volume-open');
    this.syncControlsStateAttrs();
  }

  private handleUserActivity(): void {
    if (!this.player.options.showControls) return;
    this.root.classList.add('user-active');
    this.syncControlsStateAttrs();
    if (this.hideControlsTimeout) {
      window.clearTimeout(this.hideControlsTimeout);
    }

    if (
      this.settingsMenu.classList.contains('visible') ||
      this.isHoveringControls ||
      this.controlsLockCount > 0
    ) {
      return;
    }

    const delay = this.getIdleDelayMs();
    this.hideControlsTimeout = window.setTimeout(() => {
      if (
        !this.player.isPaused() &&
        !this.settingsMenu.classList.contains('visible') &&
        !this.isHoveringControls &&
        this.controlsLockCount === 0
      ) {
        this.setControlsInactive();
      }
    }, delay);
  }

  private applyTitleConfig(): void {
    if (!this.headerTitleBar) return;
    const opts = this.player.options;
    const cfg = opts.titleConfig || {};
    const titleText = cfg.text !== undefined ? cfg.text : opts.title;
    const subtitleText = cfg.subtitle || '';
    const badgeText = cfg.badge || '';
    const isEnabled = (cfg.visible ?? opts.showTitle) !== false && opts.preset !== 'background';
    const hasContent = Boolean(titleText || subtitleText || badgeText);

    this.headerTitleBar.classList.toggle('hidden', !isEnabled || !hasContent);

    if (this.customTitleClasses.length > 0) {
      this.headerTitleBar.classList.remove(...this.customTitleClasses);
      this.customTitleClasses = [];
    }
    if (cfg.className) {
      const nextClasses = cfg.className.trim().split(/\s+/).filter(Boolean);
      if (nextClasses.length > 0) {
        this.headerTitleBar.classList.add(...nextClasses);
        this.customTitleClasses = nextClasses;
      }
    }

    this.titleTextEl.textContent = titleText || '';
    this.titleTextEl.style.display = titleText ? '' : 'none';
    this.titleSubtitleEl.textContent = subtitleText;
    this.titleSubtitleEl.style.display = subtitleText ? '' : 'none';
    this.titleBadgeEl.textContent = badgeText;
    this.titleBadgeEl.style.display = badgeText ? '' : 'none';

    this.headerTitleBar.setAttribute('data-title-variant', cfg.variant || 'island');
    this.headerTitleBar.setAttribute('data-title-position', cfg.position || 'top-left');
    this.headerTitleBar.setAttribute('data-title-animation', cfg.animation || 'blur-slide');
    this.headerTitleBar.setAttribute('data-title-visibility', cfg.visibility || 'auto');

    for (const [optKey, cssVar] of TITLE_STYLE_VAR_MAP) {
      const val = cfg[optKey];
      if (typeof val === 'string' && val.trim()) {
        this.headerTitleBar.style.setProperty(cssVar, val);
      } else {
        this.headerTitleBar.style.removeProperty(cssVar);
      }
    }

    if (cfg.fontWeight !== undefined && cfg.fontWeight !== '') {
      this.headerTitleBar.style.setProperty('--ext-title-font-weight', String(cfg.fontWeight));
    } else {
      this.headerTitleBar.style.removeProperty('--ext-title-font-weight');
    }

    if (typeof cfg.enterDurationMs === 'number' && Number.isFinite(cfg.enterDurationMs)) {
      this.headerTitleBar.style.setProperty('--ext-title-enter-dur', `${Math.max(0, cfg.enterDurationMs)}ms`);
    } else {
      this.headerTitleBar.style.removeProperty('--ext-title-enter-dur');
    }

    if (typeof cfg.exitDurationMs === 'number' && Number.isFinite(cfg.exitDurationMs)) {
      this.headerTitleBar.style.setProperty('--ext-title-exit-dur', `${Math.max(0, cfg.exitDurationMs)}ms`);
    } else {
      this.headerTitleBar.style.removeProperty('--ext-title-exit-dur');
    }

    if (typeof cfg.enterDelayMs === 'number' && Number.isFinite(cfg.enterDelayMs)) {
      this.headerTitleBar.style.setProperty('--ext-title-enter-delay', `${Math.max(0, cfg.enterDelayMs)}ms`);
    } else {
      this.headerTitleBar.style.removeProperty('--ext-title-enter-delay');
    }

    for (const prop of this.customTitleInlineKeys) {
      this.titleIslandEl.style.removeProperty(prop);
    }
    this.customTitleInlineKeys = [];
    if (cfg.style) {
      for (const [prop, value] of Object.entries(cfg.style)) {
        if (typeof value === 'string') {
          const cssProp = prop.includes('-') ? prop : prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
          this.titleIslandEl.style.setProperty(cssProp, value);
          this.customTitleInlineKeys.push(cssProp);
        }
      }
    }
  }

  private syncBufferingVisibility(isBuffering: boolean): void {
    if (this.bufferingDelayTimer) {
      window.clearTimeout(this.bufferingDelayTimer);
      this.bufferingDelayTimer = undefined;
    }
    if (!isBuffering) {
      this.root.classList.remove('is-buffering-visible');
      return;
    }
    const delay = this.isAudioPreset() ? 0 : Math.max(0, this.player.options.bufferingDelay ?? 350);
    if (delay === 0) {
      this.root.classList.add('is-buffering-visible');
      return;
    }
    this.bufferingDelayTimer = window.setTimeout(() => {
      if (this.isBuffering && !this.player.isPaused()) {
        this.root.classList.add('is-buffering-visible');
      }
    }, delay);
  }

  private syncLiveButton(isLive: boolean, atLiveEdge: boolean): void {
    if (!this.liveBtn) return;
    if (!isLive || this.isAudioPreset()) {
      this.liveBtn.style.display = 'none';
      this.liveBtn.removeAttribute('data-live-edge');
      if (!this.player.options.showTime) {
        this.durationEl.classList.add('hidden');
      } else {
        this.durationEl.classList.remove('hidden');
      }
      return;
    }
    this.liveBtn.style.display = 'inline-flex';
    if (atLiveEdge) {
      this.liveBtn.setAttribute('data-live-edge', 'true');
      this.liveBtn.setAttribute('data-tooltip', 'Live');
    } else {
      this.liveBtn.removeAttribute('data-live-edge');
      this.liveBtn.setAttribute('data-tooltip', 'Jump to live');
    }
  }

  private syncTimelineProgress(currentTime: number, duration: number, progressPercentage: number): void {
    if (this.player.isLive()) {
      const behindLive = Math.max(0, duration - currentTime);
      this.currentTimeEl.textContent = formatTime(currentTime);
      this.durationEl.textContent = behindLive > 2 ? `-${formatTime(behindLive)}` : 'LIVE';
    } else {
      this.currentTimeEl.textContent = formatTime(currentTime);
      const remaining = Math.max(0, duration - currentTime);
      this.durationEl.textContent = `-${formatTime(remaining)}`;
    }

    if (!this.isScrubbingActive) {
      const pct = Math.max(0, Math.min(100, progressPercentage));
      this.timelineContainer.style.setProperty('--ext-slider-fill', `${pct}%`);
      this.timelineProgress.style.width = `${pct}%`;
    }
  }

  private startTimeRaf(): void {
    if (this.timeRafId !== undefined || typeof window === 'undefined' || (typeof document !== 'undefined' && document.hidden)) {
      return;
    }
    const tick = () => {
      if (this.player.isPaused() || (typeof document !== 'undefined' && document.hidden)) {
        this.timeRafId = undefined;
        return;
      }
      const cur = this.player.getCurrentTime();
      const dur = this.player.getDuration();
      const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
      this.syncTimelineProgress(cur, dur, pct);
      this.timeRafId = window.requestAnimationFrame(tick);
    };
    this.timeRafId = window.requestAnimationFrame(tick);
  }

  private stopTimeRaf(): void {
    if (this.timeRafId !== undefined && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.timeRafId);
      this.timeRafId = undefined;
    }
  }

  private showSeekFeedback(deltaSeconds: number): void {
    if (this.player.options.showIndicators === false || this.isAudioPreset() || this.player.options.preset === 'background') {
      return;
    }
    const dir: -1 | 1 = deltaSeconds >= 0 ? 1 : -1;
    if (this.feedbackLastSeekDirection !== dir || this.feedbackTimer === undefined) {
      this.feedbackAccumulatedSeek = deltaSeconds;
    } else {
      this.feedbackAccumulatedSeek += deltaSeconds;
    }
    this.feedbackLastSeekDirection = dir;
    const absVal = Math.round(Math.abs(this.feedbackAccumulatedSeek));
    const label = `${dir > 0 ? '+' : '-'}${absVal}s`;
    this.showFeedback(label, dir > 0 ? 'right' : 'left');
  }

  private showFeedback(label: string, side: 'center' | 'left' | 'right' = 'center'): void {
    if (!this.feedbackPill || this.player.options.showIndicators === false || this.isAudioPreset() || this.player.options.preset === 'background') {
      return;
    }
    this.feedbackPill.textContent = label;
    this.feedbackPill.setAttribute('data-side', side);
    this.feedbackPill.classList.remove('visible');
    void this.feedbackPill.offsetWidth;
    this.feedbackPill.classList.add('visible');

    if (this.feedbackTimer) {
      window.clearTimeout(this.feedbackTimer);
    }
    this.feedbackTimer = window.setTimeout(() => {
      this.feedbackPill.classList.remove('visible');
      this.feedbackTimer = undefined;
      this.feedbackAccumulatedSeek = 0;
      this.feedbackLastSeekDirection = 0;
    }, 750);
  }

  private sampleContrast(): void {
    if (this.contrastDisabled) return;
    const preset = this.player.options.preset;
    if (preset === 'audio' || preset === 'background') return;

    const usePoster =
      this.root.classList.contains('has-poster') &&
      !this.root.classList.contains('has-started') &&
      this.posterImg.complete &&
      this.posterImg.naturalWidth > 0;
    const v = this.player.videoElement;
    const useVideo = !usePoster && v && v.readyState >= 2 && v.videoWidth > 0;
    if (!usePoster && !useVideo) return;

    try {
      if (!this.contrastCanvas) {
        this.contrastCanvas = document.createElement('canvas');
        this.contrastCanvas.width = 16;
        this.contrastCanvas.height = 9;
        this.contrastCtx = this.contrastCanvas.getContext('2d', { willReadFrequently: true });
      }
      const ctx = this.contrastCtx;
      if (!ctx) return;

      ctx.drawImage(usePoster ? this.posterImg : v, 0, 0, 16, 9);
      const data = ctx.getImageData(0, 0, 16, 9).data;

      // Average relative luminance in the bottom controls strip (rows 6..8) and center (rows 3..5, cols 5..10)
      let sum = 0;
      let count = 0;
      for (let y = 6; y < 9; y++) {
        for (let x = 0; x < 16; x++) {
          const i = (y * 16 + x) * 4;
          const lum = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
          sum += lum;
          count++;
        }
      }
      for (let y = 3; y <= 5; y++) {
        for (let x = 5; x <= 10; x++) {
          const i = (y * 16 + x) * 4;
          const lum = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
          sum += lum;
          count++;
        }
      }

      const avgLuminance = count > 0 ? sum / count : 0;
      const nextBright = this.isBrightBg ? avgLuminance > 0.48 : avgLuminance > 0.6;
      if (nextBright !== this.isBrightBg) {
        this.isBrightBg = nextBright;
        this.root.classList.toggle('is-bright-bg', nextBright);
      }
    } catch {
      // Cross-origin frame without CORS headers: stop polling and rely on baseline dark scrim
      this.contrastDisabled = true;
    }
  }

  private videoFrameCallbackId?: number;
  private revealFallbackTimer?: number;

  private cancelRevealFrame(): void {
    const v = this.player?.videoElement as HTMLVideoElement & {
      cancelVideoFrameCallback?: (id: number) => void;
    };
    if (this.videoFrameCallbackId !== undefined && v?.cancelVideoFrameCallback) {
      v.cancelVideoFrameCallback(this.videoFrameCallbackId);
    }
    this.videoFrameCallbackId = undefined;
    if (this.revealFallbackTimer !== undefined) {
      window.clearTimeout(this.revealFallbackTimer);
      this.revealFallbackTimer = undefined;
    }
  }

  private scheduleRevealOnFirstFrame(): void {
    if (this.root.classList.contains('has-started')) return;

    const ytPlugin = this.player.getPlugin<ExtPlayerPlugin & { isYouTube?: () => boolean }>('ExtPlayerYouTube');
    const vimeoPlugin = this.player.getPlugin<ExtPlayerPlugin & { isVimeo?: () => boolean }>('ExtPlayerVimeo');
    if (ytPlugin?.isYouTube?.() || vimeoPlugin?.isVimeo?.()) {
      this.root.classList.add('has-started');
      return;
    }

    const v = this.player.videoElement as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: () => void) => number;
    };
    if (!v) {
      this.root.classList.add('has-started');
      return;
    }

    const revealNow = () => {
      this.cancelRevealFrame();
      this.root.classList.add('has-started');
      this.sampleContrast();
    };

    if (typeof v.requestVideoFrameCallback === 'function') {
      if (this.videoFrameCallbackId !== undefined) return;
      this.videoFrameCallbackId = v.requestVideoFrameCallback(revealNow);
      if (v.readyState >= 2 && !v.paused && this.revealFallbackTimer === undefined) {
        this.revealFallbackTimer = window.setTimeout(revealNow, 120);
      }
      return;
    }

    if (v.readyState >= 2 && !v.paused) {
      revealNow();
    }
  }

  private setPoster(url: string): void {
    if (!url) {
      this.posterImg.removeAttribute('src');
      this.root.classList.remove('has-poster');
      return;
    }
    this.posterImg.src = url;
    if (this.posterImg.complete && this.posterImg.naturalWidth > 0) {
      this.root.classList.add('has-poster');
    }
  }

  private isAudioPreset(): boolean {
    return this.player.options.preset === 'audio' || this.root.classList.contains('preset-audio');
  }

  private updatePlayState(): void {
    const isPaused = this.player.isPaused();
    if (isPaused) {
      this.root.classList.add('paused');
    } else {
      this.root.classList.remove('paused');
    }
    this.syncControlsStateAttrs();

    if (this.isBuffering && this.isAudioPreset()) {
      this.playPauseBtn.classList.add('is-loading');
      this.playPauseBtn.setAttribute('aria-busy', 'true');
      this.playPauseBtn.setAttribute('data-tooltip', 'Loading...');
      this.playPauseBtn.innerHTML = PLAYER_ICONS.loader;
      return;
    }

    this.playPauseBtn.classList.remove('is-loading');
    this.playPauseBtn.removeAttribute('aria-busy');
    if (isPaused) {
      this.playPauseBtn.innerHTML = PLAYER_ICONS.play;
      this.playPauseBtn.setAttribute('data-tooltip', 'Play (k)');
    } else {
      this.playPauseBtn.innerHTML = PLAYER_ICONS.pause;
      this.playPauseBtn.setAttribute('data-tooltip', 'Pause (k)');
    }
  }

  private updateVolumeState(volume: number, muted: boolean): void {
    const effective = muted ? 0 : Math.max(0, Math.min(1, volume));
    const pct = Math.round(effective * 100);
    if (this.volumeSlider) {
      this.volumeSlider.style.setProperty('--ext-vol-fill', `${pct}%`);
      this.volumeSlider.setAttribute('aria-valuenow', String(pct));
    }
    if (this.volumeReadout) {
      this.volumeReadout.textContent = String(pct);
    }

    if (muted || volume === 0) {
      this.volumeBtn.innerHTML = PLAYER_ICONS.volumeMute;
      this.volumeBtn.setAttribute('data-tooltip', 'Unmute (m)');
    } else if (volume <= 0.2) {
      this.volumeBtn.innerHTML = PLAYER_ICONS.volumeZero;
      this.volumeBtn.setAttribute('data-tooltip', 'Mute (m)');
    } else if (volume < 0.65) {
      this.volumeBtn.innerHTML = PLAYER_ICONS.volumeLow;
      this.volumeBtn.setAttribute('data-tooltip', 'Mute (m)');
    } else {
      this.volumeBtn.innerHTML = PLAYER_ICONS.volumeHigh;
      this.volumeBtn.setAttribute('data-tooltip', 'Mute (m)');
    }
  }

  private closeSettingsMenu(triggeredFromOutside = false): void {
    const wasOpen =
      this.settingsMenu.classList.contains('visible') ||
      this.root.classList.contains('menu-open');
    if (!wasOpen) return;
    this.settingsMenu.classList.remove('visible', 'anim-forward', 'anim-back');
    this.root.classList.remove('menu-open');
    if (triggeredFromOutside) {
      if (!this.player.isPaused() && !this.isHoveringControls && this.controlsLockCount === 0) {
        this.setControlsInactive();
      } else {
        this.syncControlsStateAttrs();
      }
      return;
    }
    this.handleUserActivity();
  }

  private toggleSettingsMenu(): void {
    const isVisible = this.settingsMenu.classList.contains('visible');
    if (isVisible) {
      this.closeSettingsMenu();
    } else {
      this.currentMenuView = 'main';
      this.settingsMenu.classList.remove('anim-forward', 'anim-back');
      this.renderSettingsContent();
      this.settingsMenu.classList.add('visible');
      this.root.classList.add('menu-open');
      this.syncControlsStateAttrs();
    }
  }

  private renderSettingsContent(): void {
    if (this.currentMenuView === 'main') {
      this.renderMainMenu();
    } else if (this.currentMenuView === 'speed') {
      this.renderSpeedMenu();
    } else if (this.currentMenuView === 'quality') {
      this.renderQualityMenu();
    }
  }

  private renderMainMenu(): void {
    const qualities = this.player.getQualities();
    const hasQualities = qualities && qualities.length > 0;
    const activeQObj = hasQualities ? qualities.find(q => String(q.id) === this.activeQuality || q.label === this.activeQuality) : undefined;
    const activeQualityLabel = activeQObj ? activeQObj.label : (this.activeQuality.toLowerCase() === 'auto' ? 'Auto' : this.activeQuality);

    this.settingsMenu.innerHTML = `
      ${hasQualities ? `
      <div class="ext-player-v10-menu-item" data-navigate="quality">
        <div class="v10-menu-left">
          <span class="v10-menu-icon">${PLAYER_ICONS.quality}</span>
          <span class="v10-menu-label">Quality</span>
        </div>
        <div class="v10-menu-right">
          <span class="v10-menu-value">${activeQualityLabel}</span>
          ${PLAYER_ICONS.chevronRight}
        </div>
      </div>` : ''}

      <div class="ext-player-v10-menu-item" data-navigate="speed">
        <div class="v10-menu-left">
          <span class="v10-menu-icon">${PLAYER_ICONS.speed}</span>
          <span class="v10-menu-label">Speed</span>
        </div>
        <div class="v10-menu-right">
          <span class="v10-menu-value">${this.activeSpeed === 1.0 ? 'Standard' : `${this.activeSpeed} x`}</span>
          ${PLAYER_ICONS.chevronRight}
        </div>
      </div>

      ${this.isPipSupported ? `
      <div class="ext-player-v10-menu-item" data-action="pip">
        <div class="v10-menu-left">
          <span class="v10-menu-icon">${PLAYER_ICONS.pip}</span>
          <span class="v10-menu-label">Picture-in-Picture</span>
        </div>
      </div>` : ''}
    `;

    this.settingsMenu.querySelectorAll('[data-navigate]').forEach(item => {
      item.addEventListener('click', (e) => {
        const target = (e.currentTarget as HTMLElement).dataset.navigate as 'speed' | 'quality';
        this.currentMenuView = target;
        this.settingsMenu.classList.remove('anim-back', 'anim-forward');
        this.settingsMenu.classList.add('anim-forward');
        this.renderSettingsContent();
      });
    });

    const pipItem = this.settingsMenu.querySelector('[data-action="pip"]');
    if (pipItem) {
      pipItem.addEventListener('click', () => {
        this.player.togglePictureInPicture();
        this.toggleSettingsMenu();
      });
    }
  }

  private renderSpeedMenu(): void {
    const speeds = [0.2, 0.5, 0.7, 1.0, 1.2, 1.5, 2.0];

    this.settingsMenu.innerHTML = `
      <div class="v10-submenu-header" id="back-to-main">
        ${PLAYER_ICONS.chevronLeft}
        <span>Speed</span>
      </div>
      <div class="v10-submenu-list">
        ${speeds.map(speed => {
          const isActive = this.activeSpeed === speed;
          const label = `${speed} x`;
          return `
            <div class="v10-submenu-item ${isActive ? 'active' : ''}" data-speed="${speed}">
              <span>${label}</span>
              ${isActive ? PLAYER_ICONS.check : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;

    this.settingsMenu.querySelector('#back-to-main')!.addEventListener('click', () => {
      this.currentMenuView = 'main';
      this.settingsMenu.classList.remove('anim-back', 'anim-forward');
      this.settingsMenu.classList.add('anim-back');
      this.renderSettingsContent();
    });

    this.settingsMenu.querySelectorAll('[data-speed]').forEach(item => {
      item.addEventListener('click', (e) => {
        const speed = parseFloat((e.currentTarget as HTMLElement).dataset.speed || '1.0');
        this.activeSpeed = speed;
        this.player.setPlaybackRate(speed);
        this.closeSettingsMenu();
      });
    });
  }

  private renderQualityMenu(): void {
    const qualities = this.player.getQualities();
    const isAutoActive = this.activeQuality.toLowerCase() === 'auto';

    this.settingsMenu.innerHTML = `
      <div class="v10-submenu-header" id="back-to-main">
        ${PLAYER_ICONS.chevronLeft}
        <span>Quality</span>
      </div>
      <div class="v10-submenu-list">
        <div class="v10-submenu-item ${isAutoActive ? 'active' : ''}" data-quality-id="auto">
          <span>Auto</span>
          ${isAutoActive ? PLAYER_ICONS.check : ''}
        </div>
        ${qualities.filter(q => String(q.id).toLowerCase() !== 'auto').map(q => {
          const isActive = this.activeQuality === String(q.id) || this.activeQuality === q.label;
          return `
            <div class="v10-submenu-item ${isActive ? 'active' : ''}" data-quality-id="${q.id}">
              <span>${q.label}</span>
              ${isActive ? PLAYER_ICONS.check : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;

    this.settingsMenu.querySelector('#back-to-main')!.addEventListener('click', () => {
      this.currentMenuView = 'main';
      this.settingsMenu.classList.remove('anim-back', 'anim-forward');
      this.settingsMenu.classList.add('anim-back');
      this.renderSettingsContent();
    });

    this.settingsMenu.querySelectorAll('[data-quality-id]').forEach(item => {
      item.addEventListener('click', (e) => {
        const qId = (e.currentTarget as HTMLElement).dataset.qualityId || 'auto';
        this.activeQuality = String(qId);
        this.player.setQuality(qId);
        this.closeSettingsMenu();
      });
    });
  }

  public destroy(): void {
    this.cancelRevealFrame();
    this.stopTimeRaf();
    this.abortController.abort();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = undefined;
    }
    if (this.contrastTimer) {
      window.clearInterval(this.contrastTimer);
    }
    if (this.hideControlsTimeout) {
      window.clearTimeout(this.hideControlsTimeout);
    }
    if (this.bufferingDelayTimer) {
      window.clearTimeout(this.bufferingDelayTimer);
    }
    if (this.feedbackTimer) {
      window.clearTimeout(this.feedbackTimer);
    }

    this.root.classList.remove('no-controls', 'user-active', 'menu-open', 'is-volume-open', 'is-buffering-visible');
    this.root.removeAttribute('data-user-active');
    this.root.removeAttribute('data-controls-visible');

    const elementsToRemove = [
      this.actionTooltip,
      this.posterEl,
      this.overlayGradient,
      this.headerTitleBar,
      this.feedbackPill,
      this.unmuteBanner,
      this.bufferingSpinner,
      this.errorOverlay,
      this.bigPlayBtn,
      this.settingsMenu,
      this.controlsBar,
    ];
    for (const el of elementsToRemove) {
      if (el && el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }
  }
}
