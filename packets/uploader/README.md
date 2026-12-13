# @cristianobleve/uploader

<p align="center">
  <img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-uploader.png" alt="ExtPackets Uploader (@cristianobleve/uploader): Drop big files. Track every byte." width="100%" /><br />
  <a href="https://extpackets.cristianobleve.com"><img src="https://cdn.cristianobleve.com/images/projects/extpackets/extpackets-credits-footer.png" alt="Part of ExtPackets by Cristiano Bleve" width="100%" /></a>
</p>

Modular drag-and-drop file uploader with sequential chunked transfers, MIME and size validation, clipboard paste, instant image previews, and light/dark/custom themes.

Part of the [extpackets](https://github.com/cristianobleve/extpackets) suite.

## Installation

```bash
npm install @cristianobleve/uploader
```

### CDN / Script Tag

```html
<div id="uploader-box"></div>
<script src="https://cdn.cristianobleve.com/packets/uploader/latest/ext-uploader.min.js"></script>
<script>
  new ExtUploader({
    target: '#uploader-box',
    endpoint: '/api/upload',
    theme: 'light',
    maxFileSizeMB: 50,
    chunkSizeMB: 5,
    allowedTypes: ['image/*', 'application/pdf', 'video/*'],
    onSuccess: (res, file) => console.log('Uploaded:', file?.name, res)
  });
</script>
```

### ES Modules / TypeScript

```typescript
import { ExtUploader } from '@cristianobleve/uploader';

const uploader = new ExtUploader({
  target: '#uploader-box',
  endpoint: '/api/upload',
  theme: 'auto',
  customTheme: {
    '--ext-up-surface': '#f8fafc',
    '--ext-up-border-dashed': '#94a3b8'
  },
  maxFileSizeMB: 100,
  chunkSizeMB: 5,
  multiple: true,
  onProgress: (percent, file) => console.log(file.name, percent),
  onError: (err, file) => console.error(file?.name, err.message)
});
```

## Options

| Option | Type | Default | Description |
|---|---|---|---|
| `target` | `string \| HTMLElement` | required | Selector or container element |
| `endpoint` | `string` | required | HTTP POST endpoint URL |
| `theme` | `'dark' \| 'light' \| 'auto' \| string` | `'dark'` | Built-in or custom theme |
| `customTheme` | `Record<string, string>` | `undefined` | CSS custom property overrides (e.g. `--ext-up-bg`) |
| `maxFileSizeMB` | `number` | `100` | Maximum file size in MB |
| `allowedTypes` | `string[]` | `[]` | Allowed MIME patterns or file extensions |
| `multiple` | `boolean` | `true` | Allow selecting multiple files |
| `chunkSizeMB` | `number` | `undefined` | Split files larger than this threshold into chunks |
| `headers` | `Record<string, string>` | `undefined` | Custom HTTP request headers |
| `demoFallback` | `boolean` | `false` | Simulate upload progress locally if endpoint is unreachable |
| `ui` | `UploaderUIOptions` | `{}` | Toggles for subtitle, queue, preview, progress, cancel, retry, remove |

## Methods

- `setTheme(theme: UploaderTheme, customTheme?: Record<string, string>): void`
- `uploadFile(file: File): void`
- `destroy(): void`

## License

MIT © [Cristiano Bleve](https://cristianobleve.com)
