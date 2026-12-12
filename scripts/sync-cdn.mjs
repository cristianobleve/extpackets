import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const packetsDir = path.join(repoRoot, 'packets');

const CDN_BASE = 'https://cdn.cristianobleve.com/packets';
const REPO_URL = 'https://github.com/cristianobleve/extpackets';

const PACKAGE_CONFIG = {
  player: {
    type: 'browser',
    global: 'ExtPlayer',
    js: 'ext-player.min.js',
    css: 'ext-player.css',
    esm: 'ext-player.js',
    cjs: 'ext-player.cjs'
  },
  audio: {
    type: 'browser',
    global: 'ExtAudio',
    js: 'ext-audio.min.js',
    css: 'ext-audio.css',
    esm: 'ext-audio.js',
    cjs: 'ext-audio.cjs'
  },
  lightbox: {
    type: 'browser',
    global: 'ExtLightbox',
    js: 'ext-lightbox.min.js',
    css: 'ext-lightbox.css',
    esm: 'ext-lightbox.js',
    cjs: 'ext-lightbox.cjs'
  },
  uploader: {
    type: 'browser',
    global: 'ExtUploader',
    js: 'ext-uploader.min.js',
    css: 'ext-uploader.css',
    esm: 'ext-uploader.js',
    cjs: 'ext-uploader.cjs'
  },
  pdfvisualizer: {
    type: 'browser',
    global: 'PdfVisualizer',
    js: 'pdf-visualizer.min.js',
    css: 'pdf-visualizer.css',
    esm: 'pdf-visualizer.js',
    cjs: 'pdf-visualizer.cjs'
  },
  pdfcompiler: {
    type: 'browser',
    global: 'PdfCompiler',
    js: 'pdf-compiler.min.js',
    css: 'pdf-compiler.css',
    esm: 'pdf-compiler.js',
    cjs: 'pdf-compiler.cjs'
  },
  transcoder: {
    type: 'node',
    global: null,
    js: 'index.js',
    css: null,
    esm: 'index.js',
    cjs: null
  }
};

function parseArgs(argv) {
  const args = { cdnDir: null, dryRun: false, skipVersionDir: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--cdn-dir' && argv[i + 1]) {
      args.cdnDir = path.resolve(argv[++i]);
    } else if (arg === '--dry-run') {
      args.dryRun = true;
    } else if (arg === '--no-version-dir') {
      args.skipVersionDir = true;
    }
  }
  if (!args.cdnDir) {
    const envDir = process.env.CDN_DIR;
    const siblingDir = path.resolve(repoRoot, '..', 'cdn');
    if (envDir) {
      args.cdnDir = path.resolve(envDir);
    } else if (fs.existsSync(siblingDir)) {
      args.cdnDir = siblingDir;
    } else {
      throw new Error('Could not locate CDN repository directory. Pass --cdn-dir <path> or set CDN_DIR.');
    }
  }
  return args;
}

function getSourceCommit() {
  try {
    return execSync('git rev-parse --short HEAD', {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
  } catch {
    try {
      const headPath = path.join(repoRoot, '.git', 'HEAD');
      const head = fs.readFileSync(headPath, 'utf8').trim();
      if (head.startsWith('ref: ')) {
        const refPath = path.join(repoRoot, '.git', head.slice(5));
        if (fs.existsSync(refPath)) {
          return fs.readFileSync(refPath, 'utf8').trim().slice(0, 7);
        }
      } else if (/^[0-9a-f]{40}$/i.test(head)) {
        return head.slice(0, 7);
      }
    } catch {
      return null;
    }
    return null;
  }
}

function hashFile(filePath) {
  const buf = fs.readFileSync(filePath);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const base64 = crypto.createHash('sha256').update(buf).digest('base64');
  return {
    size: buf.length,
    sha256,
    integrity: `sha256-${base64}`
  };
}

function cleanAndCopyDir(srcDir, destDir) {
  if (fs.existsSync(destDir)) {
    fs.rmSync(destDir, { recursive: true, force: true });
  }
  fs.mkdirSync(destDir, { recursive: true });
  fs.cpSync(srcDir, destDir, { recursive: true, force: true });
}

function collectFiles(baseDir, currentDir = baseDir, result = {}) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(baseDir, fullPath, result);
    } else {
      const rel = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      if (rel.endsWith('.map')) continue;
      result[rel] = hashFile(fullPath);
    }
  }
  return result;
}

function listVersions(cdnPkgDir) {
  if (!fs.existsSync(cdnPkgDir)) return [];
  return fs
    .readdirSync(cdnPkgDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== 'latest')
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

function buildHtmlSnippet(latestUrl, entry) {
  const lines = [];
  if (entry.css) {
    lines.push(`<link rel="stylesheet" href="${latestUrl}/${entry.css}" />`);
  }
  if (entry.js) {
    lines.push(`<script src="${latestUrl}/${entry.js}" defer></script>`);
  }
  return lines.join('\n');
}

function buildIntegrityHtmlSnippet(versionUrl, entry, files) {
  const lines = [];
  if (entry.css && files[entry.css]) {
    lines.push(
      `<link rel="stylesheet" href="${versionUrl}/${entry.css}" integrity="${files[entry.css].integrity}" crossorigin="anonymous" />`
    );
  }
  if (entry.js && files[entry.js]) {
    lines.push(
      `<script src="${versionUrl}/${entry.js}" integrity="${files[entry.js].integrity}" crossorigin="anonymous" defer></script>`
    );
  }
  return lines.join('\n');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const cdnPacketsDir = path.join(args.cdnDir, 'packets');
  if (!args.dryRun && !fs.existsSync(cdnPacketsDir)) {
    fs.mkdirSync(cdnPacketsDir, { recursive: true });
  }

  const manifest = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    sourceCommit: getSourceCommit(),
    repository: REPO_URL,
    cdnBase: CDN_BASE,
    packages: {}
  };

  for (const [pkgKey, cfg] of Object.entries(PACKAGE_CONFIG)) {
    const pkgDir = path.join(packetsDir, pkgKey);
    const pkgJsonPath = path.join(pkgDir, 'package.json');
    const distDir = path.join(pkgDir, 'dist');

    if (!fs.existsSync(pkgJsonPath)) {
      console.warn(`Skipping ${pkgKey}: missing package.json`);
      continue;
    }

    const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
    const version = pkgJson.version;

    if (!fs.existsSync(distDir)) {
      console.warn(`Skipping ${pkgKey}: missing dist/. Run npm run build first.`);
      continue;
    }

    const files = collectFiles(distDir);
    const entry = {
      js: cfg.js && files[cfg.js] ? cfg.js : null,
      css: cfg.css && files[cfg.css] ? cfg.css : null,
      esm: cfg.esm && files[cfg.esm] ? cfg.esm : null,
      cjs: cfg.cjs && files[cfg.cjs] ? cfg.cjs : null
    };

    const cdnPkgDir = path.join(cdnPacketsDir, pkgKey);
    const latestDir = path.join(cdnPkgDir, 'latest');
    const versionDir = path.join(cdnPkgDir, version);
    const latestUrl = `${CDN_BASE}/${pkgKey}/latest`;
    const versionUrl = `${CDN_BASE}/${pkgKey}/${version}`;

    if (cfg.type === 'browser') {
      if (!args.dryRun) {
        cleanAndCopyDir(distDir, latestDir);
        if (!args.skipVersionDir) {
          cleanAndCopyDir(distDir, versionDir);
        }
      }
      console.log(`Synced ${pkgKey}@${version} -> latest/${args.skipVersionDir ? '' : ` and ${version}/`}`);
    } else {
      console.log(`Indexed ${pkgKey}@${version} (node package, manifest only)`);
    }

    const availableVersions = cfg.type === 'browser' ? listVersions(cdnPkgDir) : [version];
    if (cfg.type === 'browser' && !args.skipVersionDir && !availableVersions.includes(version)) {
      availableVersions.push(version);
      availableVersions.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    }

    manifest.packages[pkgKey] = {
      name: pkgJson.name,
      version,
      description: pkgJson.description || '',
      type: cfg.type,
      global: cfg.global,
      latestUrl: cfg.type === 'browser' ? latestUrl : null,
      versionUrl: cfg.type === 'browser' ? versionUrl : null,
      entry,
      files,
      versions: availableVersions,
      html: cfg.type === 'browser' ? buildHtmlSnippet(latestUrl, entry) : null,
      htmlWithIntegrity: cfg.type === 'browser' ? buildIntegrityHtmlSnippet(versionUrl, entry, files) : null
    };
  }

  const manifestPath = path.join(cdnPacketsDir, 'manifest.json');
  const manifestContent = JSON.stringify(manifest, null, 2) + '\n';
  if (!args.dryRun) {
    fs.writeFileSync(manifestPath, manifestContent, 'utf8');
    console.log(`Wrote manifest: ${manifestPath}`);
  } else {
    console.log('[dry-run] Would write manifest with packages:', Object.keys(manifest.packages).join(', '));
  }
}

main();
