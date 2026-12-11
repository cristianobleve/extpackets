# Advanced DRM Options & Backend Integration (@cristianobleve/player)

> ExtPlayer implements W3C Encrypted Media Extensions (EME) via Shaka Player on the client. Your backend or DRM provider handles media encryption, token validation, and license issuance. Clavis is invite-only and is not required to use DRM.

## Architecture & Responsibility Split

1. **Encrypt & Package Media**: Package streams into CENC DASH (`.mpd`) for Widevine/PlayReady/ClearKey or CBCS HLS (`.m3u8`) for FairPlay using Shaka Packager or FFmpeg.
2. **Expose License Proxy**: Expose a `POST` endpoint that validates the caller JWT, forwards the binary EME challenge to your KSM/provider, and returns license bytes with CORS headers.
3. **Attach Player Config**: Pass `licenseUrl`, FairPlay `certificateUrl`, `token`, or `onLicenseRequest` into `drm`.
4. **Listen to `drmstatus`**: Handle unsupported browsers or failed license exchanges gracefully.

## DRMOptions & DRMKeySystemConfig

| Attribute | Type | Default | Description |
|---|---|---|---|
| `drm.widevine` | `DRMKeySystemConfig` | `undefined` | `{ licenseUrl, headers, withCredentials, robustness, audioRobustness }` |
| `drm.fairplay` | `DRMKeySystemConfig` | `undefined` | `{ licenseUrl, certificateUrl, headers, withCredentials }` |
| `drm.playready` | `DRMKeySystemConfig` | `undefined` | `{ licenseUrl, headers, withCredentials }` |
| `drm.clearKeyServer` | `DRMKeySystemConfig` | `undefined` | Remote W3C ClearKey license server endpoint |
| `drm.clearKey` | `Record<string, string>` | `undefined` | Local 32-char hex keyId to key map for staging/offline tests |
| `drm.token` | `string` | `undefined` | JWT/bearer token injected into license requests |
| `drm.tokenHeader` | `string` | `'Authorization'` | Header name used for token injection |
| `drm.onLicenseRequest` | `Function` | `undefined` | Async hook `(system, { uri, method })` returning dynamic headers |
