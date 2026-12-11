# ExtUploader (`@cristianobleve/uploader`)

> Drag-and-drop file uploader with chunked transfers, MIME/size validation, clipboard paste, and previews.

## Installation

```bash
npm install @cristianobleve/uploader
```

## ES Modules / TypeScript

```typescript
import { ExtUploader } from '@cristianobleve/uploader';

const uploader = new ExtUploader({
  target: '#uploader-box',
  endpoint: '/api/upload',
  theme: 'light',
  customTheme: { '--ext-up-surface': '#f8fafc' },
  maxFileSizeMB: 50,
  chunkSizeMB: 5,
  allowedTypes: ['image/*', 'application/pdf'],
  onProgress: (pct, file) => console.log(file.name, pct),
  onSuccess: (res, file) => console.log('Done:', file?.name, res)
});
```

## CDN / HTML

```html
<div id="uploader-box"></div>
<script src="https://cdn.cristianobleve.com/packets/uploader/latest/ext-uploader.min.js"></script>
<script>
  new ExtUploader({
    target: '#uploader-box',
    endpoint: '/api/upload',
    theme: 'light'
  });
</script>
```

## Options & Attributes

| Name | Type | Default | Description |
|---|---|---|---|
| `target` | `string \| HTMLElement` | `required` | Target selector or DOM element. |
| `endpoint` | `string` | `required` | HTTP POST endpoint URL. |
| `theme` | `'dark' \| 'light' \| 'auto' \| string` | `'dark'` | Built-in dark/light/auto or custom theme key. |
| `customTheme` | `Record<string, string>` | `undefined` | Override CSS custom properties (--ext-up-bg, --ext-up-surface, --ext-up-text, etc.). |
| `maxFileSizeMB` | `number` | `100` | Maximum allowed file size in MB. |
| `chunkSizeMB` | `number` | `undefined` | Split files larger than this threshold into sequential chunks. |
| `allowedTypes` | `string[]` | `[]` | Allowed MIME patterns (image/*) or extensions (.pdf). |
| `multiple` | `boolean` | `true` | Allow selecting multiple files. |
| `headers` | `Record<string, string>` | `undefined` | Custom HTTP headers attached to XHR requests. |
| `demoFallback` | `boolean` | `false` | Simulate upload locally when endpoint is unavailable. |
| `onProgress / onSuccess / onError` | `Callbacks` | `undefined` | Lifecycle callbacks for upload progress, completion, and errors. |
| `ui` | `UploaderUIOptions` | `{}` | Toggle subtitle, queue, preview, progress, cancel, retry, remove. |

## UploaderUIOptions (ui.*)

Customize dropzone and queue item controls.

| Name | Type | Default | Description |
|---|---|---|---|
| `ui.showSubtitle / showQueue` | `boolean` | `true` | Show max-size/MIME hint and upload queue list. |
| `ui.showPreview / showProgress` | `boolean` | `true` | Show image thumbnail previews and progress bars. |
| `ui.allowCancel / allowRetry / allowRemove` | `boolean` | `true` | Enable per-item cancel, retry, and remove buttons. |

## Methods & API

| Name | Type | Default | Description |
|---|---|---|---|
| `setTheme(theme, customTheme?)` | `void` | `-` | Switch between dark/light/auto and apply custom CSS tokens. |
| `uploadFile(file)` | `void` | `-` | Programmatically enqueue and upload a File instance. |
| `destroy()` | `void` | `-` | Remove event listeners and clean up DOM. |
