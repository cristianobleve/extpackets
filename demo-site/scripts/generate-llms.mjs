import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, '../public');
const docsOutDir = path.join(publicDir, 'docs');

fs.mkdirSync(docsOutDir, { recursive: true });

// Import TypeScript source via Vite/esbuild or parse directly using tsx/jiti?
// Keep zero external deps: strip simple TS types or use dynamic import if compiled;
// Here we read docs-data.ts and evaluate the exported constants via Node's TypeScript strip-types or esbuild (bundled with Vite!).
import { transform } from 'esbuild';

const srcPath = path.resolve(__dirname, '../src/docs-data.ts');
const tsCode = fs.readFileSync(srcPath, 'utf8');
const transformed = await transform(tsCode, { loader: 'ts', format: 'esm' });
const modUrl = `data:text/javascript;base64,${Buffer.from(transformed.code).toString('base64')}`;
const { PACKAGE_DOCS, formatPackageMarkdown } = await import(modUrl);

const BASE_URL = 'https://extpackets.cristianobleve.com';

const drmGuideMd = `# Advanced DRM Options & Backend Integration (@cristianobleve/player)

> ExtPlayer implements W3C Encrypted Media Extensions (EME) via Shaka Player on the client. Your backend or DRM provider handles media encryption, token validation, and license issuance. Clavis is invite-only and is not required to use DRM.

## Architecture & Responsibility Split

1. **Encrypt & Package Media**: Package streams into CENC DASH (\`.mpd\`) for Widevine/PlayReady/ClearKey or CBCS HLS (\`.m3u8\`) for FairPlay using Shaka Packager or FFmpeg.
2. **Expose License Proxy**: Expose a \`POST\` endpoint that validates the caller JWT, forwards the binary EME challenge to your KSM/provider, and returns license bytes with CORS headers.
3. **Attach Player Config**: Pass \`licenseUrl\`, FairPlay \`certificateUrl\`, \`token\`, or \`onLicenseRequest\` into \`drm\`.
4. **Listen to \`drmstatus\`**: Handle unsupported browsers or failed license exchanges gracefully.

## DRMOptions & DRMKeySystemConfig

| Attribute | Type | Default | Description |
|---|---|---|---|
| \`drm.widevine\` | \`DRMKeySystemConfig\` | \`undefined\` | \`{ licenseUrl, headers, withCredentials, robustness, audioRobustness }\` |
| \`drm.fairplay\` | \`DRMKeySystemConfig\` | \`undefined\` | \`{ licenseUrl, certificateUrl, headers, withCredentials }\` |
| \`drm.playready\` | \`DRMKeySystemConfig\` | \`undefined\` | \`{ licenseUrl, headers, withCredentials }\` |
| \`drm.clearKeyServer\` | \`DRMKeySystemConfig\` | \`undefined\` | Remote W3C ClearKey license server endpoint |
| \`drm.clearKey\` | \`Record<string, string>\` | \`undefined\` | Local 32-char hex keyId to key map for staging/offline tests |
| \`drm.token\` | \`string\` | \`undefined\` | JWT/bearer token injected into license requests |
| \`drm.tokenHeader\` | \`string\` | \`'Authorization'\` | Header name used for token injection |
| \`drm.onLicenseRequest\` | \`Function\` | \`undefined\` | Async hook \`(system, { uri, method })\` returning dynamic headers |
`;

const llmsTxt = `# ExtPackets Suite

> Six focused, modular TypeScript libraries for web video, audio waveforms, lightbox galleries, chunked uploads, PDF document intelligence, and MP4-to-HLS transcoding by Cristiano Bleve.

- Full Documentation: ${BASE_URL}/llms-full.txt
- Agent Skill: ${BASE_URL}/SKILL.md
- Interactive Docs UI: ${BASE_URL}/docs

## Package Documentation (Markdown)

${Object.values(PACKAGE_DOCS)
  .map((d) => `- [${d.title} (${d.pkg})](${BASE_URL}/docs/${d.id}.md): ${d.summary}`)
  .join('\n')}
- [Advanced DRM & Backend Integration](${BASE_URL}/docs/drm-guide.md): CENC/CBCS packaging, licenseUrl POST contract, Widevine/FairPlay/PlayReady, and ClearKey testing.

## Interactive Minisites

${Object.values(PACKAGE_DOCS)
  .map((d) => `- [${d.title}](${BASE_URL}/${d.id === 'player' ? 'player' : d.id})`)
  .join('\n')}
`;

const allSections = [
  '# ExtPackets Suite — Complete Documentation',
  '',
  `> Source: ${BASE_URL}/docs`,
  '',
  ...Object.keys(PACKAGE_DOCS).map((id) => formatPackageMarkdown(id)),
  drmGuideMd,
].join('\n\n---\n\n');

fs.writeFileSync(path.join(publicDir, 'llms.txt'), llmsTxt, 'utf8');
fs.writeFileSync(path.join(publicDir, 'llms-full.txt'), allSections, 'utf8');
fs.writeFileSync(path.join(docsOutDir, 'drm-guide.md'), drmGuideMd, 'utf8');

for (const id of Object.keys(PACKAGE_DOCS)) {
  fs.writeFileSync(path.join(docsOutDir, `${id}.md`), formatPackageMarkdown(id), 'utf8');
}

console.log(`Generated llms.txt, llms-full.txt, drm-guide.md, and ${Object.keys(PACKAGE_DOCS).length} package .md files.`);
