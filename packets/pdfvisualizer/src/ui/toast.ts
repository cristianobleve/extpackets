import { ICONS } from './icons';

export class ToastManager {
  private container: HTMLElement;

  constructor(parent: HTMLElement) {
    let existing = parent.querySelector('.ext-pdf-toast-container') as HTMLElement;
    if (!existing) {
      existing = document.createElement('div');
      existing.className = 'ext-pdf-toast-container';
      parent.appendChild(existing);
    }
    this.container = existing;
  }

  public show(message: string, type: 'success' | 'info' | 'error' = 'success', duration = 2200): void {
    const toast = document.createElement('div');
    toast.className = `ext-pdf-toast ext-pdf-toast-${type}`;

    const iconHtml = type === 'success' ? ICONS.check : (type === 'error' ? ICONS.close : ICONS.shield);
    toast.innerHTML = `
      <span class="ext-pdf-toast-icon">${iconHtml}</span>
      <span class="ext-pdf-toast-msg">${this.escapeHtml(message)}</span>
    `;

    this.container.appendChild(toast);

    // Trigger animation frame
    requestAnimationFrame(() => {
      toast.classList.add('ext-pdf-toast-visible');
    });

    setTimeout(() => {
      toast.classList.remove('ext-pdf-toast-visible');
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, duration);
  }

  private escapeHtml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
