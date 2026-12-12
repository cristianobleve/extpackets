import './site.css';
import { PlayerCore, ExtPlayerOptions, FullscreenMode } from '@cristianobleve/player';
import { LOCAL_MEDIA, renderSiteChrome, registerPageCleanup } from './shared';

let currentPlayer: PlayerCore | null = null;

export function mountPage(): void {
  renderSiteChrome('builder');

  const SOURCE_PRESETS: Record<string, string> = {
    trailer: LOCAL_MEDIA.trailer,
    hls: LOCAL_MEDIA.hlsMux,
    audio: LOCAL_MEDIA.audioOdyssey,
    youtube: LOCAL_MEDIA.youtubeDemo,
    vimeo: LOCAL_MEDIA.vimeoDemo,
  };

  const hostEl = document.getElementById('builder-player-host');
  const viewportEl = document.getElementById('preview-viewport');
  const codeNode = document.getElementById('generated-code');
  const copyNode = document.getElementById('copy-code-btn');
  if (!hostEl || !viewportEl || !codeNode || !copyNode) return;
  const host: HTMLElement = hostEl;
  const previewViewport: HTMLElement = viewportEl;
  const codeEl: HTMLElement = codeNode;
  const copyBtn: HTMLElement = copyNode;

  const srcEl = document.getElementById('opt-src') as HTMLInputElement;
  const titleEl = document.getElementById('opt-title') as HTMLInputElement;
  const themeColorInput = document.getElementById('opt-theme-color') as HTMLInputElement;

  const allowPauseEl = document.getElementById('opt-allow-pause') as HTMLInputElement;
  const allowSeekEl = document.getElementById('opt-allow-seek') as HTMLInputElement;
  const allowForwardEl = document.getElementById('opt-allow-forward') as HTMLInputElement;
  const allowRewindEl = document.getElementById('opt-allow-rewind') as HTMLInputElement;
  const allowRateEl = document.getElementById('opt-allow-rate') as HTMLInputElement;
  const protectSourceEl = document.getElementById('opt-protect-source') as HTMLInputElement;

  const startTimeEl = document.getElementById('opt-start-time') as HTMLInputElement;
  const endTimeEl = document.getElementById('opt-end-time') as HTMLInputElement;
  const maxDurationEl = document.getElementById('opt-max-duration') as HTMLInputElement;
  const skipSecondsEl = document.getElementById('opt-skip-seconds') as HTMLInputElement;
  const playbackRateEl = document.getElementById('opt-playback-rate') as HTMLInputElement;

  const autoplayEl = document.getElementById('opt-autoplay') as HTMLInputElement;
  const mutedEl = document.getElementById('opt-muted') as HTMLInputElement;
  const loopEl = document.getElementById('opt-loop') as HTMLInputElement;
  const showControlsEl = document.getElementById('opt-show-controls') as HTMLInputElement;
  const showTitleEl = document.getElementById('opt-show-title') as HTMLInputElement;
  const showTimeEl = document.getElementById('opt-show-time') as HTMLInputElement;
  const showLoopBtnEl = document.getElementById('opt-show-loop-btn') as HTMLInputElement;
  const unmuteBannerEl = document.getElementById('opt-unmute-banner') as HTMLInputElement;
  const ambientGlowEl = document.getElementById('opt-ambient-glow') as HTMLInputElement;
  const autoPosterEl = document.getElementById('opt-auto-poster') as HTMLInputElement;
  const shortcutsEl = document.getElementById('opt-shortcuts') as HTMLInputElement;

  let activePreset = 'video';
  let activeAspect = '';
  let activeThemeColor = '#ffffff';
  let activeFullscreenMode: FullscreenMode = 'all';
  let activeCodeTab: 'ts' | 'html' = 'ts';

  srcEl.value = SOURCE_PRESETS.trailer;

  function getSelectedControls(): string[] {
    return Array.from(document.querySelectorAll<HTMLButtonElement>('[data-ctrl].is-active'))
      .map((b) => b.dataset.ctrl || '')
      .filter(Boolean);
  }

  function numVal(input: HTMLInputElement, fallback = 0): number {
    const parsed = parseFloat(input.value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  }

  function readOptions(): Omit<ExtPlayerOptions, 'target'> {
    const resolvedSrc = srcEl.value.trim() || LOCAL_MEDIA.trailer;
    const opts: Omit<ExtPlayerOptions, 'target'> = {
      src: resolvedSrc,
      title: titleEl.value,
      preset: activePreset,
      themeColor: activeThemeColor,
      autoplay: autoplayEl.checked,
      muted: mutedEl.checked,
      loop: loopEl.checked,
      allowPause: allowPauseEl.checked,
      allowSeek: allowSeekEl.checked,
      allowForward: allowForwardEl.checked,
      allowRewind: allowRewindEl.checked,
      allowPlaybackRateChange: allowRateEl.checked,
      protectSource: protectSourceEl.checked,
      fullscreenMode: activeFullscreenMode,
      skipSeconds: numVal(skipSecondsEl, 10) || 10,
      startTime: numVal(startTimeEl, 0),
      endTime: numVal(endTimeEl, 0),
      maxDuration: numVal(maxDurationEl, 0),
      playbackRate: numVal(playbackRateEl, 1) || 1,
      showControls: showControlsEl.checked,
      showTitle: showTitleEl.checked,
      showTime: showTimeEl.checked,
      showLoopBtn: showLoopBtnEl.checked,
      showUnmuteBanner: unmuteBannerEl.checked,
      ambientGlow: ambientGlowEl.checked,
      autoPoster: autoPosterEl.checked,
      useShortcuts: shortcutsEl.checked,
      controls: getSelectedControls(),
    };
    if (resolvedSrc === LOCAL_MEDIA.trailer && autoPosterEl.checked) {
      opts.poster = LOCAL_MEDIA.trailerPoster;
    }
    if (activeAspect) {
      opts.aspectRatio = activeAspect;
    }
    return opts;
  }

  function generateCode(opts: Omit<ExtPlayerOptions, 'target'>): string {
    const formatted = JSON.stringify(opts, null, 2);
    if (activeCodeTab === 'ts') {
      return `import { PlayerCore } from '@cristianobleve/player';\nimport '@cristianobleve/player/css';\n\nconst player = new PlayerCore('#player', ${formatted});`;
    }
    return `<div id="player"></div>\n<link rel="stylesheet" href="https://unpkg.com/@cristianobleve/player/dist/ext-player.css" />\n<script src="https://unpkg.com/@cristianobleve/player/dist/ext-player.min.js"><\/script>\n<script>\n  new ExtPlayer('#player', ${formatted});\n<\/script>`;
  }

  function setActiveInGroup(selector: string, matchEl: HTMLElement): void {
    document.querySelectorAll(selector).forEach((el) => el.classList.remove('is-active'));
    matchEl.classList.add('is-active');
  }

  function rebuildPlayer(): void {
    if (currentPlayer) {
      currentPlayer.destroy();
      currentPlayer = null;
    }
    host.innerHTML = '';
    host.removeAttribute('style');
    host.className = '';

    const opts = readOptions();
    currentPlayer = new PlayerCore(host, opts);
    codeEl.textContent = generateCode(opts);
  }

  document.querySelectorAll<HTMLButtonElement>('[data-src-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveInGroup('[data-src-preset]', btn);
      const key = btn.dataset.srcPreset || 'trailer';
      if (SOURCE_PRESETS[key]) srcEl.value = SOURCE_PRESETS[key];

      const targetPreset = key === 'audio' ? 'audio' : 'video';
      const presetBtn = document.querySelector<HTMLButtonElement>(`[data-preset="${targetPreset}"]`);
      if (presetBtn && (key === 'audio' || activePreset === 'audio')) {
        activePreset = targetPreset;
        setActiveInGroup('[data-preset]', presetBtn);
      }
      rebuildPlayer();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveInGroup('[data-preset]', btn);
      activePreset = btn.dataset.preset || 'video';
      rebuildPlayer();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-aspect]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveInGroup('[data-aspect]', btn);
      activeAspect = btn.dataset.aspect || '';
      rebuildPlayer();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-fs-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveInGroup('[data-fs-mode]', btn);
      activeFullscreenMode = (btn.dataset.fsMode as FullscreenMode) || 'all';
      rebuildPlayer();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('.swatch-btn[data-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveInGroup('.swatch-btn', btn);
      activeThemeColor = btn.dataset.color || '#ffffff';
      themeColorInput.value = activeThemeColor;
      rebuildPlayer();
    });
  });

  themeColorInput.addEventListener('input', () => {
    setActiveInGroup('.swatch-btn', themeColorInput);
    activeThemeColor = themeColorInput.value;
    rebuildPlayer();
  });

  [
    srcEl,
    titleEl,
    allowPauseEl,
    allowSeekEl,
    allowForwardEl,
    allowRewindEl,
    allowRateEl,
    protectSourceEl,
    startTimeEl,
    endTimeEl,
    maxDurationEl,
    skipSecondsEl,
    playbackRateEl,
    autoplayEl,
    mutedEl,
    loopEl,
    showControlsEl,
    showTitleEl,
    showTimeEl,
    showLoopBtnEl,
    unmuteBannerEl,
    ambientGlowEl,
    autoPosterEl,
    shortcutsEl,
  ].forEach((el) => {
    el.addEventListener('change', rebuildPlayer);
    if (el === srcEl || el === titleEl) {
      el.addEventListener('input', () => {
        codeEl.textContent = generateCode(readOptions());
      });
    }
  });

  document.querySelectorAll<HTMLButtonElement>('[data-ctrl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('is-active');
      rebuildPlayer();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-viewport]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveInGroup('[data-viewport]', btn);
      previewViewport.style.width = btn.dataset.viewport || '100%';
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-code-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveInGroup('[data-code-tab]', btn);
      activeCodeTab = (btn.dataset.codeTab as 'ts' | 'html') || 'ts';
      codeEl.textContent = generateCode(readOptions());
    });
  });

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(codeEl.textContent || '');
      copyBtn.textContent = 'Copied';
      window.setTimeout(() => {
        copyBtn.textContent = 'Copy code';
      }, 1500);
    } catch (_) {}
  });

  rebuildPlayer();
  registerPageCleanup(() => {
    if (currentPlayer) {
      currentPlayer.destroy();
      currentPlayer = null;
    }
  });
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
