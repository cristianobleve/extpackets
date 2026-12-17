import CloudUpload from 'reicon/icons/CloudUpload';
import DocumentIcon from 'reicon/icons/Document';
import Check from 'reicon/icons/Check';
import Restart from 'reicon/icons/Restart';
import X from 'reicon/icons/X';

export interface UploaderUIOptions {
  showSubtitle?: boolean;
  showQueue?: boolean;
  showPreview?: boolean;
  showProgress?: boolean;
  allowCancel?: boolean;
  allowRetry?: boolean;
  allowRemove?: boolean;
}

export type UploaderTheme = 'dark' | 'light' | 'auto' | string;

export interface ExtUploaderOptions {
  target: string | HTMLElement;
  endpoint: string;
  theme?: UploaderTheme;
  customTheme?: Record<string, string>;
  maxFileSizeMB?: number;
  allowedTypes?: string[];
  multiple?: boolean;
  chunkSizeMB?: number;
  headers?: Record<string, string>;
  demoFallback?: boolean;
  ui?: UploaderUIOptions;
  onSuccess?: (response: unknown, file?: File) => void;
  onError?: (err: Error, file?: File) => void;
  onProgress?: (percent: number, file: File) => void;
}

interface UploadItem {
  id: string;
  file: File;
  status: 'uploading' | 'done' | 'error' | 'canceled';
  progress: number;
  errorMsg?: string;
  previewUrl?: string;
  xhr?: XMLHttpRequest;
  aborted?: boolean;
}

const UPLOADER_ICONS = {
  upload: CloudUpload.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  file: DocumentIcon.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  check: Check.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  retry: Restart.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  close: X.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' })
};

const UPLOADER_STYLES = `
.ext-uploader-root {
  --ext-up-bg: #000000;
  --ext-up-surface: #000000;
  --ext-up-elevated: rgba(255, 255, 255, 0.08);
  --ext-up-border: rgba(255, 255, 255, 0.08);
  --ext-up-border-dashed: rgba(255, 255, 255, 0.16);
  --ext-up-text: #ffffff;
  --ext-up-text-muted: rgba(255, 255, 255, 0.7);
  --ext-up-track: rgba(255, 255, 255, 0.1);
  --ext-up-fill: #ffffff;
  --ext-up-scrollbar: rgba(255, 255, 255, 0.24);
  --ext-up-success: #34d399;
  --ext-up-error: #f87171;
  --ext-up-ease: cubic-bezier(0.16, 1, 0.3, 1);
  --ext-up-font: 'Instrument Sans Variable', 'Instrument Sans', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;

  font-family: var(--ext-up-font);
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  container-type: inline-size;
  color: var(--ext-up-text);
  display: flex;
  flex-direction: column;
  gap: 12px;
  outline: none;
}

.ext-uploader-root[data-theme="light"] {
  --ext-up-bg: #ffffff;
  --ext-up-surface: #ffffff;
  --ext-up-elevated: #f1f2f5;
  --ext-up-border: rgba(17, 18, 21, 0.12);
  --ext-up-border-dashed: rgba(17, 18, 21, 0.24);
  --ext-up-text: #111215;
  --ext-up-text-muted: #555861;
  --ext-up-track: rgba(17, 18, 21, 0.1);
  --ext-up-fill: #111215;
  --ext-up-scrollbar: rgba(17, 18, 21, 0.22);
  --ext-up-success: #047857;
  --ext-up-error: #dc2626;
}

.ext-uploader-root *,
.ext-uploader-root *::before,
.ext-uploader-root *::after {
  box-sizing: border-box;
}

.ext-uploader-dropzone {
  border: 1.5px dashed var(--ext-up-border-dashed);
  border-radius: 16px;
  corner-shape: squircle;
  padding: 28px 20px;
  text-align: center;
  background: var(--ext-up-surface);
  color: var(--ext-up-text);
  cursor: pointer;
  transition: border-color 0.18s var(--ext-up-ease), background-color 0.18s var(--ext-up-ease);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  outline: none;
}

.ext-uploader-dropzone:hover,
.ext-uploader-dropzone.hover,
.ext-uploader-dropzone:focus-visible {
  border-color: var(--ext-up-text);
  background: var(--ext-up-elevated);
}

.ext-uploader-icon-wrap {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  corner-shape: squircle;
  background: var(--ext-up-bg);
  border: 1px solid var(--ext-up-border);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ext-up-text);
}

.ext-uploader-icon-wrap svg {
  width: 20px;
  height: 20px;
}

.ext-uploader-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ext-uploader-title {
  font-size: 0.9375rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--ext-up-text);
}

.ext-uploader-subtitle {
  font-size: 0.8125rem;
  color: var(--ext-up-text-muted);
  font-variant-numeric: tabular-nums;
}

.ext-uploader-alert {
  display: none;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(248, 113, 113, 0.1);
  border: 1px solid rgba(248, 113, 113, 0.28);
  color: var(--ext-up-error);
  font-size: 0.8125rem;
  line-height: 1.4;
}

.ext-uploader-alert.visible {
  display: block;
}

.ext-uploader-queue {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 260px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--ext-up-scrollbar) transparent;
}

.ext-uploader-queue::-webkit-scrollbar {
  width: 4px;
}

.ext-uploader-queue::-webkit-scrollbar-track {
  background: transparent;
}

.ext-uploader-queue::-webkit-scrollbar-thumb {
  background: var(--ext-up-scrollbar);
  border-radius: 9999px;
}

.ext-uploader-queue::-webkit-scrollbar-button {
  display: none;
}

.ext-uploader-queue:empty {
  display: none;
}

.ext-uploader-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 14px;
  corner-shape: squircle;
  background: var(--ext-up-surface);
  border: 1px solid var(--ext-up-border);
}

.ext-uploader-thumb {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  corner-shape: squircle;
  background: var(--ext-up-bg);
  border: 1px solid var(--ext-up-border);
  flex-shrink: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ext-up-text-muted);
}

.ext-uploader-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.ext-uploader-thumb svg {
  width: 18px;
  height: 18px;
}

.ext-uploader-item-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.ext-uploader-item-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.ext-uploader-item-name {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--ext-up-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ext-uploader-item-meta {
  font-size: 0.75rem;
  color: var(--ext-up-text-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  flex-shrink: 0;
}

.ext-uploader-item-meta.done {
  color: var(--ext-up-success);
}

.ext-uploader-item-meta.error {
  color: var(--ext-up-error);
}

.ext-uploader-bar-bg {
  width: 100%;
  height: 4px;
  background: var(--ext-up-track);
  border-radius: 999px;
  overflow: hidden;
}

.ext-uploader-bar-fill {
  height: 100%;
  width: 0%;
  background: var(--ext-up-fill);
  border-radius: 999px;
  transition: width 0.14s linear, background-color 0.2s ease;
}

.ext-uploader-bar-fill.done {
  background: var(--ext-up-success);
}

.ext-uploader-bar-fill.error {
  background: var(--ext-up-error);
}

.ext-uploader-item-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.ext-uploader-action-btn {
  width: 30px;
  height: 30px;
  border-radius: 6px;
  background: transparent;
  border: 1px solid transparent;
  color: var(--ext-up-text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  transition: background-color 0.15s var(--ext-up-ease), color 0.15s var(--ext-up-ease);
}

.ext-uploader-action-btn:hover {
  background: var(--ext-up-elevated);
  color: var(--ext-up-text);
}

.ext-uploader-action-btn:focus-visible {
  outline: 2px solid var(--ext-up-text);
  outline-offset: 2px;
}

.ext-uploader-action-btn svg {
  width: 14px;
  height: 14px;
}

@container (max-width: 340px) {
  .ext-uploader-dropzone {
    padding: 20px 14px;
  }
  .ext-uploader-thumb {
    width: 34px;
    height: 34px;
  }
  .ext-uploader-item-top {
    flex-direction: column;
    gap: 2px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ext-uploader-dropzone,
  .ext-uploader-bar-fill,
  .ext-uploader-action-btn {
    transition: none;
  }
}
`;

export class ExtUploader {
  private container: HTMLElement;
  private options: ExtUploaderOptions;
  private dropZone!: HTMLElement;
  private fileInput!: HTMLInputElement;
  private alertEl!: HTMLElement;
  private queueEl!: HTMLElement;
  private items: Map<string, UploadItem> = new Map();

  private handlePaste = (e: ClipboardEvent) => {
    const files = e.clipboardData?.files;
    if (files && files.length > 0) {
      e.preventDefault();
      this.handleFiles(files);
    }
  };

  constructor(options: ExtUploaderOptions) {
    this.options = {
      multiple: true,
      maxFileSizeMB: 100,
      ...options
    };
    const el = typeof options.target === 'string' ? document.querySelector<HTMLElement>(options.target) : options.target;
    if (!el) {
      throw new Error(`ExtUploader target not found: ${String(options.target)}`);
    }
    this.container = el;
    this.injectStyles();
    this.render();
  }

  private injectStyles(): void {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('ext-uploader-styles')) {
      const style = document.createElement('style');
      style.id = 'ext-uploader-styles';
      style.textContent = UPLOADER_STYLES;
      document.head.appendChild(style);
    }
  }

  public setTheme(theme: UploaderTheme, customTheme?: Record<string, string>): void {
    this.options.theme = theme;
    const resolved = theme === 'auto' && typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches
      ? 'light'
      : theme === 'auto'
        ? 'dark'
        : theme;
    this.container.setAttribute('data-theme', resolved);
    const overrides = customTheme || this.options.customTheme;
    if (overrides) {
      for (const [key, val] of Object.entries(overrides)) {
        const varName = key.startsWith('--') ? key : `--ext-up-${key}`;
        this.container.style.setProperty(varName, val);
      }
    }
  }

  private render(): void {
    this.container.classList.add('ext-uploader-root');
    this.container.setAttribute('tabindex', '0');
    this.setTheme(this.options.theme || 'dark', this.options.customTheme);

    const maxMB = this.options.maxFileSizeMB || 100;
    const acceptAttr = this.options.allowedTypes?.length ? `accept="${this.options.allowedTypes.join(',')}"` : '';
    const multipleAttr = this.options.multiple !== false ? 'multiple' : '';
    const showSubtitle = this.options.ui?.showSubtitle !== false;
    const showQueue = this.options.ui?.showQueue !== false;

    this.container.innerHTML = `
      <div class="ext-uploader-dropzone" id="dropzone" role="button" tabindex="0" aria-label="File upload dropzone">
        <div class="ext-uploader-icon-wrap">${UPLOADER_ICONS.upload}</div>
        <div class="ext-uploader-copy">
          <div class="ext-uploader-title">Drag files here or click to browse</div>
          ${showSubtitle ? `<div class="ext-uploader-subtitle">Max size ${maxMB} MB${this.options.allowedTypes?.length ? ` - ${this.options.allowedTypes.join(', ')}` : ''}</div>` : ''}
        </div>
        <input type="file" id="fileInput" style="display: none;" ${acceptAttr} ${multipleAttr} />
      </div>
      <div class="ext-uploader-alert" id="alertBox" role="alert"></div>
      <div class="ext-uploader-queue" id="queue" ${showQueue ? '' : 'style="display:none;"'}></div>
    `;

    this.dropZone = this.container.querySelector('#dropzone')!;
    this.fileInput = this.container.querySelector('#fileInput') as HTMLInputElement;
    this.alertEl = this.container.querySelector('#alertBox')!;
    this.queueEl = this.container.querySelector('#queue')!;

    this.bindEvents();
  }

  private bindEvents(): void {
    this.dropZone.addEventListener('click', () => this.fileInput.click());
    this.dropZone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.fileInput.click();
      }
    });

    this.dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.dropZone.classList.add('hover');
    });

    this.dropZone.addEventListener('dragleave', () => {
      this.dropZone.classList.remove('hover');
    });

    this.dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      this.dropZone.classList.remove('hover');
      if (e.dataTransfer?.files.length) {
        this.handleFiles(e.dataTransfer.files);
      }
    });

    this.fileInput.addEventListener('change', () => {
      if (this.fileInput.files?.length) {
        this.handleFiles(this.fileInput.files);
        this.fileInput.value = '';
      }
    });

    this.container.addEventListener('paste', this.handlePaste);

    this.queueEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if (!id || !action) return;

      const item = this.items.get(id);
      if (!item) return;

      if (action === 'cancel') {
        item.aborted = true;
        item.xhr?.abort();
        item.status = 'canceled';
        item.errorMsg = 'Canceled';
        this.renderQueueItem(item);
      } else if (action === 'retry') {
        item.aborted = false;
        item.status = 'uploading';
        item.progress = 0;
        item.errorMsg = undefined;
        this.renderQueueItem(item);
        this.startUpload(item);
      } else if (action === 'remove') {
        item.aborted = true;
        item.xhr?.abort();
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        this.items.delete(id);
        this.queueEl.querySelector(`[data-item-id="${id}"]`)?.remove();
      }
    });
  }

  private handleFiles(fileList: FileList): void {
    this.clearAlert();
    const files = this.options.multiple === false ? [fileList[0]] : Array.from(fileList);
    for (const file of files) {
      this.uploadFile(file);
    }
  }

  private validateFile(file: File): string | null {
    const maxBytes = (this.options.maxFileSizeMB || 100) * 1024 * 1024;
    if (file.size > maxBytes) {
      return `File "${file.name}" exceeds the ${this.options.maxFileSizeMB || 100} MB limit.`;
    }
    if (this.options.allowedTypes?.length) {
      const fileNameLower = file.name.toLowerCase();
      const matched = this.options.allowedTypes.some((rule) => {
        const clean = rule.trim().toLowerCase();
        if (!clean) return false;
        if (clean.startsWith('.')) return fileNameLower.endsWith(clean);
        if (clean.endsWith('/*')) return file.type.startsWith(clean.slice(0, -1));
        return file.type.toLowerCase() === clean;
      });
      if (!matched) {
        return `Unsupported format for "${file.name}". Allowed types: ${this.options.allowedTypes.join(', ')}.`;
      }
    }
    return null;
  }

  public uploadFile(file: File): void {
    const validationError = this.validateFile(file);
    if (validationError) {
      this.showAlert(validationError);
      this.options.onError?.(new Error(validationError), file);
      return;
    }

    const id = `up_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
    const item: UploadItem = {
      id,
      file,
      status: 'uploading',
      progress: 0,
      previewUrl
    };

    this.items.set(id, item);
    this.renderQueueItem(item);
    this.startUpload(item);
  }

  private startUpload(item: UploadItem): void {
    if (this.options.chunkSizeMB && item.file.size > this.options.chunkSizeMB * 1024 * 1024) {
      this.uploadChunked(item);
      return;
    }

    const formData = new FormData();
    formData.append('file', item.file);

    const xhr = new XMLHttpRequest();
    item.xhr = xhr;
    xhr.open('POST', this.options.endpoint, true);

    if (this.options.headers) {
      for (const [k, v] of Object.entries(this.options.headers)) {
        xhr.setRequestHeader(k, v);
      }
    }

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && !item.aborted) {
        item.progress = Math.round((e.loaded / e.total) * 100);
        this.options.onProgress?.(item.progress, item.file);
        this.renderQueueItem(item);
      }
    };

    xhr.onload = () => {
      if (item.aborted) return;
      if (xhr.status >= 200 && xhr.status < 300) {
        item.status = 'done';
        item.progress = 100;
        this.renderQueueItem(item);
        this.options.onSuccess?.(xhr.responseText, item.file);
      } else if (this.shouldUseDemoFallback()) {
        this.simulateDemoUpload(item);
      } else {
        item.status = 'error';
        item.errorMsg = `HTTP Error ${xhr.status}`;
        this.renderQueueItem(item);
        this.options.onError?.(new Error(item.errorMsg), item.file);
      }
    };

    xhr.onerror = () => {
      if (item.aborted) return;
      if (this.shouldUseDemoFallback()) {
        this.simulateDemoUpload(item);
      } else {
        item.status = 'error';
        item.errorMsg = 'Network error during upload';
        this.renderQueueItem(item);
        this.options.onError?.(new Error(item.errorMsg), item.file);
      }
    };

    try {
      xhr.send(formData);
    } catch (err) {
      if (this.shouldUseDemoFallback()) {
        this.simulateDemoUpload(item);
      } else {
        item.status = 'error';
        item.errorMsg = err instanceof Error ? err.message : 'Upload error';
        this.renderQueueItem(item);
        this.options.onError?.(err instanceof Error ? err : new Error('Upload error'), item.file);
      }
    }
  }

  private async uploadChunked(item: UploadItem): Promise<void> {
    const chunkBytes = (this.options.chunkSizeMB || 5) * 1024 * 1024;
    const totalChunks = Math.ceil(item.file.size / chunkBytes);

    for (let idx = 0; idx < totalChunks; idx++) {
      if (item.aborted) return;
      const start = idx * chunkBytes;
      const end = Math.min(item.file.size, start + chunkBytes);
      const blob = item.file.slice(start, end);

      const formData = new FormData();
      formData.append('file', blob, item.file.name);
      formData.append('chunkIndex', String(idx));
      formData.append('totalChunks', String(totalChunks));

      try {
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          item.xhr = xhr;
          xhr.open('POST', this.options.endpoint, true);
          if (this.options.headers) {
            for (const [k, v] of Object.entries(this.options.headers)) {
              xhr.setRequestHeader(k, v);
            }
          }
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable && !item.aborted) {
              const overall = ((start + e.loaded) / item.file.size) * 100;
              item.progress = Math.min(99, Math.round(overall));
              this.options.onProgress?.(item.progress, item.file);
              this.renderQueueItem(item);
            }
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) resolve();
            else reject(new Error(`HTTP Error ${xhr.status}`));
          };
          xhr.onerror = () => reject(new Error('Network error'));
          xhr.send(formData);
        });
      } catch (err) {
        if (this.shouldUseDemoFallback()) {
          this.simulateDemoUpload(item);
          return;
        }
        item.status = 'error';
        item.errorMsg = err instanceof Error ? err.message : 'Chunk upload error';
        this.renderQueueItem(item);
        this.options.onError?.(err instanceof Error ? err : new Error('Chunk upload error'), item.file);
        return;
      }
    }

    if (!item.aborted) {
      item.status = 'done';
      item.progress = 100;
      this.renderQueueItem(item);
      this.options.onSuccess?.({ status: 'success', fileName: item.file.name, chunked: true }, item.file);
    }
  }

  private shouldUseDemoFallback(): boolean {
    if (typeof this.options.demoFallback === 'boolean') return this.options.demoFallback;
    return this.options.endpoint === '/api/upload';
  }

  private simulateDemoUpload(item: UploadItem): void {
    let progress = item.progress;
    const interval = setInterval(() => {
      if (item.aborted) {
        clearInterval(interval);
        return;
      }
      progress = Math.min(100, progress + 20);
      item.progress = progress;
      this.options.onProgress?.(progress, item.file);
      if (progress >= 100) {
        clearInterval(interval);
        item.status = 'done';
        this.renderQueueItem(item);
        this.options.onSuccess?.({ status: 'success', fileName: item.file.name }, item.file);
      } else {
        this.renderQueueItem(item);
      }
    }, 140);
  }

  private renderQueueItem(item: UploadItem): void {
    let row = this.queueEl.querySelector<HTMLElement>(`[data-item-id="${item.id}"]`);
    if (!row) {
      row = document.createElement('div');
      row.className = 'ext-uploader-item';
      row.dataset.itemId = item.id;
      this.queueEl.prepend(row);
    }

    const sizeLabel = this.formatBytes(item.file.size);
    let metaText = `${sizeLabel} - ${item.progress}%`;
    let metaClass = '';
    let barClass = '';

    if (item.status === 'done') {
      metaText = `${sizeLabel} - Completed`;
      metaClass = 'done';
      barClass = 'done';
    } else if (item.status === 'error' || item.status === 'canceled') {
      metaText = item.errorMsg || 'Error';
      metaClass = 'error';
      barClass = 'error';
    }

    const ui = this.options.ui || {};
    const showPreview = ui.showPreview !== false;
    const showProgress = ui.showProgress !== false;
    const allowCancel = ui.allowCancel !== false;
    const allowRetry = ui.allowRetry !== false;
    const allowRemove = ui.allowRemove !== false;

    row.innerHTML = `
      ${showPreview ? `
        <div class="ext-uploader-thumb">
          ${item.previewUrl ? `<img src="${item.previewUrl}" alt="" />` : UPLOADER_ICONS.file}
        </div>
      ` : ''}
      <div class="ext-uploader-item-body">
        <div class="ext-uploader-item-top">
          <span class="ext-uploader-item-name" title="${this.escapeHtml(item.file.name)}">${this.escapeHtml(item.file.name)}</span>
          <span class="ext-uploader-item-meta ${metaClass}">${this.escapeHtml(metaText)}</span>
        </div>
        ${showProgress ? `
          <div class="ext-uploader-bar-bg">
            <div class="ext-uploader-bar-fill ${barClass}" style="width: ${item.progress}%;"></div>
          </div>
        ` : ''}
      </div>
      <div class="ext-uploader-item-actions">
        ${item.status === 'uploading' && allowCancel ? `
          <button type="button" class="ext-uploader-action-btn" data-action="cancel" data-id="${item.id}" title="Cancel">
            ${UPLOADER_ICONS.close}
          </button>
        ` : ''}
        ${(item.status === 'error' || item.status === 'canceled') && allowRetry ? `
          <button type="button" class="ext-uploader-action-btn" data-action="retry" data-id="${item.id}" title="Retry">
            ${UPLOADER_ICONS.retry}
          </button>
        ` : ''}
        ${item.status !== 'uploading' && allowRemove ? `
          <button type="button" class="ext-uploader-action-btn" data-action="remove" data-id="${item.id}" title="Remove">
            ${UPLOADER_ICONS.close}
          </button>
        ` : ''}
      </div>
    `;
  }

  private showAlert(msg: string): void {
    this.alertEl.textContent = msg;
    this.alertEl.classList.add('visible');
  }

  private clearAlert(): void {
    this.alertEl.textContent = '';
    this.alertEl.classList.remove('visible');
  }

  private formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  public destroy(): void {
    this.container.removeEventListener('paste', this.handlePaste);
    for (const item of this.items.values()) {
      item.xhr?.abort();
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    }
    this.items.clear();
    this.container.innerHTML = '';
  }
}

if (typeof window !== 'undefined') {
  (window as unknown as { ExtUploader: typeof ExtUploader }).ExtUploader = ExtUploader;
}
