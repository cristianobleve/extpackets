import './site.css';
import { renderSiteChrome } from './shared';

interface IntegrationMethod {
  installTitle: string;
  installCode: string;
  usageTitle: string;
  usageCode: string;
}

const METHODS: Record<string, IntegrationMethod> = {
  npm: {
    installTitle: 'Install via npm',
    installCode: 'npm install @cristianobleve/player',
    usageTitle: 'Basic initialization',
    usageCode: `import { PlayerCore } from '@cristianobleve/player';\nimport '@cristianobleve/player/css';\n\nconst player = new PlayerCore('#player', {\n  src: 'https://cdn.example.com/video.mp4',\n  theme: 'monochrome',\n});`,
  },
  ts: {
    installTitle: 'TypeScript / ESM import',
    installCode: `import { PlayerCore, ExtPlayerOptions } from '@cristianobleve/player';\nimport '@cristianobleve/player/css';`,
    usageTitle: 'Typed configuration',
    usageCode: `const options: Omit<ExtPlayerOptions, 'target'> = {\n  src: 'https://cdn.example.com/stream.m3u8',\n  title: 'Main Stream',\n  theme: 'monochrome',\n  autoPoster: true,\n  useShortcuts: true,\n};\n\nconst player = new PlayerCore('#player', options);`,
  },
  html: {
    installTitle: 'Include script and stylesheet via CDN',
    installCode: `<link rel="stylesheet" href="https://unpkg.com/@cristianobleve/player/dist/ext-player.css" />\n<script src="https://unpkg.com/@cristianobleve/player/dist/ext-player.min.js"><\/script>`,
    usageTitle: 'Global page initialization',
    usageCode: `<div id="player"></div>\n<script>\n  new ExtPlayer('#player', {\n    src: 'https://vimeo.com/76979871',\n    theme: 'monochrome',\n  });\n<\/script>`,
  },
  webcomponent: {
    installTitle: 'Register custom elements',
    installCode: `import '@cristianobleve/player';\nimport '@cristianobleve/player/css';`,
    usageTitle: 'Declarative HTML markup',
    usageCode: `<video-player>\n  <video-skin poster="/poster.jpg">\n    <hlsjs-video src="https://cdn.example.com/stream.m3u8"></hlsjs-video>\n  </video-skin>\n</video-player>`,
  },
  audio: {
    installTitle: 'Import for audio-only playback',
    installCode: `import { PlayerCore } from '@cristianobleve/player';\nimport '@cristianobleve/player/css';`,
    usageTitle: 'Compact audio bar without video box',
    usageCode: `new PlayerCore('#audio-player', {\n  src: 'https://cdn.example.com/track.mp3',\n  preset: 'audio',\n  theme: 'monochrome',\n});`,
  },
  background: {
    installTitle: 'Import for ambient hero background',
    installCode: `import { PlayerCore } from '@cristianobleve/player';\nimport '@cristianobleve/player/css';`,
    usageTitle: 'Muted autoplay and continuous loop',
    usageCode: `new PlayerCore('#hero-bg', {\n  src: 'https://cdn.example.com/ambient.mp4',\n  preset: 'background',\n});`,
  },
};

export function mountPage(): void {
  renderSiteChrome('integrazione');

  const titleEl = document.getElementById('method-title');
  const codeEl = document.getElementById('method-code');
  const usageTitleEl = document.getElementById('method-usage-title');
  const usageCodeEl = document.getElementById('method-usage-code');
  const copyMethodBtn = document.getElementById('copy-method-btn');
  const copyUsageBtn = document.getElementById('copy-usage-btn');
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-method]');

  if (!titleEl || !codeEl || !usageTitleEl || !usageCodeEl) return;

  const selectMethod = (key: string) => {
    const data = METHODS[key] || METHODS.npm;
    titleEl.textContent = data.installTitle;
    codeEl.textContent = data.installCode;
    usageTitleEl.textContent = data.usageTitle;
    usageCodeEl.textContent = data.usageCode;

    document.querySelectorAll<HTMLElement>('.code-pre').forEach((pre) => {
      pre.classList.remove('is-swapping');
      void pre.offsetWidth;
      pre.classList.add('is-swapping');
    });

    buttons.forEach((b) => {
      const isMatch = b.dataset.method === key;
      b.classList.toggle('is-active', isMatch);
      b.setAttribute('aria-selected', String(isMatch));
    });
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectMethod(btn.dataset.method || 'npm');
    });
  });

  const bindCopy = (btn: HTMLElement | null, source: HTMLElement) => {
    btn?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(source.textContent || '');
        btn.textContent = 'Copied';
        window.setTimeout(() => {
          btn.textContent = 'Copy';
        }, 1500);
      } catch (_) {}
    });
  };

  bindCopy(copyMethodBtn, codeEl);
  bindCopy(copyUsageBtn, usageCodeEl);
  selectMethod('npm');
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
