#!/usr/bin/env node
/**
 * In-house CMAF (CBCS) CENC Packager CLI
 * Generates a cryptographic Key ID (KID) and Content Encryption Key (CEK),
 * invokes Shaka Packager to produce DASH (.mpd) + HLS (.m3u8) segments,
 * and outputs the SQL snippet to register the asset in Supabase.
 *
 * Usage:
 *   node package-cenc.mjs --input ./source.mp4 --out ./dist-media/my-film --slug my-film --title "My Film"
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith('--') && i + 1 < argv.length) {
      args[argv[i].slice(2)] = argv[i + 1];
      i++;
    }
  }
  return args;
}

const args = parseArgs(process.argv);
if (!args.input || !args.out || !args.slug) {
  console.error('Usage: node package-cenc.mjs --input <video.mp4> --out <dir> --slug <slug> [--title <title>] [--cdn-base <https://...>]');
  process.exit(1);
}

const inputPath = path.resolve(args.input);
const outDir = path.resolve(args.out);
const slug = args.slug;
const title = args.title || slug;
const cdnBase = (args['cdn-base'] || `https://cdn.example.com/drm/${slug}`).replace(/\/+$/, '');

if (!fs.existsSync(inputPath)) {
  console.error(`Input file not found: ${inputPath}`);
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });

const keyIdHex = crypto.randomBytes(16).toString('hex');
const contentKeyHex = crypto.randomBytes(16).toString('hex');

console.log(`Generated CENC CBCS keys for "${slug}":`);
console.log(`  KID: ${keyIdHex}`);
console.log(`  KEY: ${contentKeyHex}`);

const packagerArgs = [
  `in=${inputPath},stream=video,init_segment=${path.join(outDir, 'v_init.mp4')},segment_template=${path.join(outDir, 'v_$Number$.m4s')}`,
  `in=${inputPath},stream=audio,init_segment=${path.join(outDir, 'a_init.mp4')},segment_template=${path.join(outDir, 'a_$Number$.m4s')}`,
  '--enable_raw_key_encryption',
  '--protection_scheme',
  'cbcs',
  '--keys',
  `label=:key_id=${keyIdHex}:key=${contentKeyHex}`,
  '--clear_lead',
  '0',
  '--mpd_output',
  path.join(outDir, 'manifest.mpd'),
  '--hls_master_playlist_output',
  path.join(outDir, 'master.m3u8'),
];

try {
  execFileSync('packager', packagerArgs, { stdio: 'inherit' });
  console.log(`\nPackaged successfully into: ${outDir}`);
} catch (err) {
  console.warn('\nNote: "packager" (Shaka Packager binary) was not found in PATH or failed.');
  console.warn('Install Shaka Packager (https://github.com/shaka-project/shaka-packager/releases) and re-run.');
}

const sql = `
insert into public.drm_assets (slug, title, subtitle, drm_mode, manifest_url, key_id_hex, content_key_hex, hdcp_required, security_level)
values (
  '${slug}',
  '${title.replace(/'/g, "''")}',
  'Self-packaged CMAF CBCS encrypted stream',
  'clearkey',
  '${cdnBase}/manifest.mpd',
  '${keyIdHex}',
  '${contentKeyHex}',
  false,
  'NONE'
);
`.trim();

fs.writeFileSync(path.join(outDir, 'asset-seed.sql'), sql + '\n', 'utf8');
console.log(`\nSupabase seed SQL written to: ${path.join(outDir, 'asset-seed.sql')}`);
