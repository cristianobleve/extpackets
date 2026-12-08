-- StreamVault / @cristianobleve/player Enterprise DRM Sandbox Schema
-- Run this in Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)

create extension if not exists pgcrypto;

-- 1. Company Sandbox Invites (Manual approval by owner)
create table if not exists public.sandbox_invites (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  contact_email text not null,
  use_case text not null default '',
  invite_code text unique not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'revoked')),
  max_daily_licenses integer not null default 500,
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sandbox_invites_code on public.sandbox_invites (invite_code);
create index if not exists idx_sandbox_invites_status on public.sandbox_invites (status);

-- 2. Encrypted & Clear Reference Assets
create table if not exists public.drm_assets (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  subtitle text not null default '',
  drm_mode text not null check (drm_mode in ('clearkey', 'widevine', 'multi-drm', 'none')),
  manifest_url text not null,
  poster_url text not null default '',
  key_id_hex text,
  content_key_hex text,
  upstream_license_url text,
  hdcp_required boolean not null default true,
  security_level text not null default 'SW_SECURE_CRYPTO',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. License Issuance & Entitlement Audit Logs
create table if not exists public.drm_license_logs (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid references public.sandbox_invites(id) on delete set null,
  asset_slug text not null,
  drm_system text not null,
  status text not null check (status in ('granted', 'denied', 'error')),
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists idx_license_logs_invite_day
  on public.drm_license_logs (invite_id, created_at desc);

-- Enable RLS (Cloudflare Worker accesses via service_role key; public clients have zero direct table access)
alter table public.sandbox_invites enable row level security;
alter table public.drm_assets enable row level security;
alter table public.drm_license_logs enable row level security;

grant usage on schema public to service_role;
grant all privileges on table public.sandbox_invites, public.drm_assets, public.drm_license_logs to service_role;

-- Seed initial test assets & a starter approved invite for verification
insert into public.drm_assets (slug, title, subtitle, drm_mode, manifest_url, poster_url, key_id_hex, content_key_hex, upstream_license_url, hdcp_required, security_level)
values
  (
    'angel-one-clearkey-self',
    'Angel One (Self-Hosted ClearKey JWK)',
    'CENC encrypted DASH stream served by our in-house ClearKey License Server',
    'clearkey',
    'https://storage.googleapis.com/shaka-demo-assets/angel-one-clearkey/dash.mpd',
    'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg',
    'feedf00deedeadbeeff0baadf00dd00d',
    '00112233445566778899aabbccddeeff',
    null,
    false,
    'NONE'
  ),
  (
    'angel-one-widevine-proxy',
    'Angel One (Widevine JWT Proxy)',
    'Encrypted DASH stream with short-lived JWT enforcement and Widevine proxy',
    'widevine',
    'https://storage.googleapis.com/shaka-demo-assets/angel-one-widevine/dash.mpd',
    'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg',
    null,
    null,
    'https://cwip-shaka-proxy.appspot.com/no_auth',
    true,
    'SW_SECURE_CRYPTO'
  ),
  (
    'bbb-4k-clear-dash',
    'Big Buck Bunny 4K (Reference DASH)',
    'Unencrypted 2160p adaptive MPEG-DASH reference stream',
    'none',
    'https://dash.akamaized.net/akamai/bbb_30fps/bbb_30fps.mpd',
    'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg',
    null,
    null,
    null,
    false,
    'NONE'
  )
on conflict (slug) do nothing;

insert into public.sandbox_invites (company_name, contact_email, use_case, invite_code, status, max_daily_licenses)
values
  ('Internal QA Sandbox', 'dev@cristianobleve.com', 'End-to-end EME and ClearKey/Widevine validation', 'EXT-DEMO-2026', 'approved', 1000)
on conflict (invite_code) do nothing;
