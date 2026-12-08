# Enterprise DRM Sandbox Deployment Guide

## 1. Supabase (Database & Audit Logs)
1. Create a new Supabase project.
2. Open **SQL Editor** and run [schema.sql](./supabase/schema.sql).
3. From **Project Settings -> API**, copy:
   - `Project URL` (`SUPABASE_URL`)
   - `service_role` secret key (`SUPABASE_SERVICE_ROLE_KEY`)

## 2. Cloudflare Worker (Entitlement, Invite Gate & License Server)
1. From `drm-sandbox/worker`, authenticate and deploy:
   ```powershell
   npm --prefix drm-sandbox/worker run deploy
   ```
2. Set production secrets in Cloudflare (via `npx wrangler secret put <NAME>` inside `drm-sandbox/worker`):
   - `JWT_SECRET`: random 32+ char string for signing Session & Playback JWTs
   - `ADMIN_SECRET`: random secret used to approve or revoke company invites
   - `SUPABASE_URL`: your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY`: your Supabase `service_role` key
   - *(Optional - Real Hardware Multi-DRM)* `AXINOM_TENANT_ID` and `AXINOM_MANAGEMENT_KEY`
3. Update `ALLOWED_ORIGIN` in `drm-sandbox/worker/wrangler.toml` to your Vercel Sandbox URL (e.g. `https://sandbox.cristianobleve.com`).

## 3. Vercel (Frontend Sandbox App)
1. Create a new Vercel project connected to `cristianobleve/extpackets`.
2. Set **Root Directory** to `drm-sandbox/app`.
3. Add Environment Variable:
   - `VITE_API_BASE` = your deployed Cloudflare Worker URL (e.g. `https://extplayer-drm-sandbox.<subdomain>.workers.dev`)
4. Deploy.

## 4. Approving & Revoking Company Invites
List pending requests:
```bash
curl -H "Authorization: Bearer YOUR_ADMIN_SECRET" https://YOUR_WORKER_URL/api/admin/invites
```

Approve or revoke an invite by ID:
```bash
curl -X PATCH \
  -H "Authorization: Bearer YOUR_ADMIN_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"status":"approved"}' \
  https://YOUR_WORKER_URL/api/admin/invites/INVITE_UUID
```

*(You can also view and edit `sandbox_invites`, `drm_assets`, and `drm_license_logs` directly from the Supabase Table Editor.)*

## 5. Self-Packaging Your Own CENC (CBCS) Assets
Use [package-cenc.mjs](./packager/package-cenc.mjs) with `packager` (Shaka Packager) installed:
```powershell
node drm-sandbox/packager/package-cenc.mjs --input ./movie.mp4 --out ./out/my-film --slug my-film --title "My Film" --cdn-base https://cdn.example.com/drm/my-film
```
Upload the generated segments + `.mpd`/`.m3u8` to Cloudflare R2/CDN and run the generated `asset-seed.sql` in Supabase.
