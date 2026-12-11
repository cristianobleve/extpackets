import './site.css';
import { ExtLightbox } from '@cristianobleve/lightbox';
import { LOCAL_MEDIA, renderSiteChrome, registerPageCleanup } from './shared';

const GALLERY_ITEMS = [
  {
    src: LOCAL_MEDIA.trailerPoster,
    caption: 'Ocean Swell Reference Frame',
    tag: '4K Still',
    type: 'image' as const,
  },
  {
    src: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1400',
    caption: 'Architectural Contrast Study',
    tag: 'Editorial',
    type: 'image' as const,
  },
  {
    src: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1400',
    caption: 'Cinema Stage Lighting',
    tag: 'Studio',
    type: 'image' as const,
  },
  {
    src: LOCAL_MEDIA.trailer,
    poster: LOCAL_MEDIA.trailerPoster,
    caption: 'Trailer Motion Sample (Video Slide)',
    tag: 'MP4 Video',
    type: 'video' as const,
  },
];

export function mountPage(): void {
  renderSiteChrome('lightbox');

  const grid = document.getElementById('lightbox-gallery-grid');
  if (!grid) return;

  const gallery = new ExtLightbox({
    items: GALLERY_ITEMS,
    allowZoom: true,
    allowRotate: true,
    allowDownload: true,
    showThumbnails: true,
  });

  grid.innerHTML = GALLERY_ITEMS.map((item, idx) => {
    const thumb = item.type === 'video' ? (item.poster || LOCAL_MEDIA.trailerPoster) : item.src;
    return `
      <button type="button" class="lightbox-thumb-btn" data-lb-index="${idx}" aria-label="Open ${item.caption}">
        <img src="${thumb}" alt="${item.caption}" loading="lazy" />
        <span class="lightbox-thumb-caption">${item.caption}</span>
      </button>
    `;
  }).join('');

  grid.querySelectorAll<HTMLButtonElement>('[data-lb-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.lbIndex || 0);
      gallery.open(idx);
    });
  });

  const copyBtn = document.getElementById('copy-lightbox-code');
  const codeEl = document.getElementById('lightbox-code-snippet');
  if (copyBtn && codeEl) {
    copyBtn.addEventListener('click', async () => {
      await navigator.clipboard?.writeText(codeEl.textContent || '');
      copyBtn.textContent = 'Copied';
      window.setTimeout(() => {
        copyBtn.textContent = 'Copy';
      }, 1500);
    });
  }

  registerPageCleanup(() => {
    gallery.close();
  });
}

if (document.body.dataset.spaNavigating !== '1') {
  mountPage();
}
