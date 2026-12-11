import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('====================================================');
console.log('🧪 RUNNING NPM TEST SUITE: ExtPackets / @cristianobleve');
console.log('====================================================\n');

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passCount++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failCount++;
  }
}

// 1. Check vercel-brand.css assets
console.log('[1/4] Verifying Vercel Brand Guidelines CSS & Tokens:');
const cssPath1 = path.join(__dirname, 'assets', 'vercel-brand.css');
assert(fs.existsSync(cssPath1), 'assets/vercel-brand.css exists');
const cssContent = fs.readFileSync(cssPath1, 'utf8');
assert(cssContent.includes('--vbg-font-sans'), 'Includes Geist font token --vbg-font-sans');
assert(cssContent.includes('.vbg-report'), 'Includes root .vbg-report primitive');
assert(cssContent.includes('.vbg-calculator'), 'Includes .vbg-calculator component');
assert(cssContent.includes('.vbg-stat-strip'), 'Includes .vbg-stat-strip component');
assert(cssContent.includes('.vbg-table-wrap'), 'Includes .vbg-table-wrap component');
assert(cssContent.includes('.vbg-band[data-tone="contrast"]'), 'Includes contrast band token styling');

// 2. Test Player Build
console.log('\n[2/4] Testing @cristianobleve/player compilation & build:');
const playerDir = path.join(__dirname, 'packets', 'player');
try {
  const buildOutput = execSync('npm run build', { cwd: playerDir, encoding: 'utf8' });
  console.log('  Build stdout summary:', buildOutput.split('\n').filter(l => l.includes('dist/')).join(' | '));
  assert(true, 'npm run build completed with exit code 0');
} catch (err) {
  console.error('  Build error:', err.message);
  assert(false, 'npm run build failed');
}

// 3. Verify Dist Artifacts
console.log('\n[3/4] Verifying NPM package dist artifacts:');
const distDir = path.join(playerDir, 'dist');
const requiredFiles = [
  'ext-player.js',
  'ext-player.cjs',
  'ext-player.min.js',
  'ext-player.css',
  'index.d.ts'
];

requiredFiles.forEach(file => {
  const filePath = path.join(distDir, file);
  const exists = fs.existsSync(filePath);
  const size = exists ? fs.statSync(filePath).size : 0;
  assert(exists && size > 0, `Artifact dist/${file} exists (${(size / 1024).toFixed(1)} KB)`);
});

// 4. Verify package.json exports conformance
console.log('\n[4/4] Validating NPM package.json fields and exports map:');
const pkg = JSON.parse(fs.readFileSync(path.join(playerDir, 'package.json'), 'utf8'));
assert(pkg.name === '@cristianobleve/player', `Package name is ${pkg.name}`);
assert(pkg.main === './dist/ext-player.cjs', `Main entry is ${pkg.main}`);
assert(pkg.module === './dist/ext-player.js', `Module entry is ${pkg.module}`);
assert(pkg.types === './dist/index.d.ts', `Types entry is ${pkg.types}`);
assert(pkg.exports && pkg.exports['.'], 'Exports field "." is properly configured');
assert(pkg.exports && pkg.exports['./css'], 'Exports field "./css" is properly configured');

// 5. Verify @cristianobleve/pdfvisualizer
console.log('\n[5/5] Testing @cristianobleve/pdfvisualizer artifacts & unit tests:');
const pdfDir = path.join(__dirname, 'packets', 'pdfvisualizer');
const pdfDist = path.join(pdfDir, 'dist');
const pdfFiles = [
  'pdf-visualizer.js',
  'pdf-visualizer.cjs',
  'pdf-visualizer.min.js',
  'pdf-visualizer.css',
  'index.d.ts'
];

pdfFiles.forEach(file => {
  const filePath = path.join(pdfDist, file);
  const exists = fs.existsSync(filePath);
  const size = exists ? fs.statSync(filePath).size : 0;
  assert(exists && size > 0, `PdfVisualizer dist/${file} exists (${(size / 1024).toFixed(1)} KB)`);
});

const pdfPkg = JSON.parse(fs.readFileSync(path.join(pdfDir, 'package.json'), 'utf8'));
assert(pdfPkg.name === '@cristianobleve/pdfvisualizer', `Package name is ${pdfPkg.name}`);
assert(fs.existsSync(path.join(pdfDir, 'pdfvisualizer.config.json')), 'pdfvisualizer.config.json exists');

try {
  const testOutput = execSync('npm test', { cwd: pdfDir, encoding: 'utf8' });
  assert(testOutput.includes('ALL TESTS PASSED'), 'Unit extraction tests passed');
} catch (err) {
  assert(false, 'PdfVisualizer unit tests failed: ' + err.message);
}

// 6. Verify @cristianobleve/audio, lightbox, uploader, transcoder
const bundlePackages = [
  { dir: 'audio', name: '@cristianobleve/audio', base: 'ext-audio' },
  { dir: 'lightbox', name: '@cristianobleve/lightbox', base: 'ext-lightbox' },
  { dir: 'uploader', name: '@cristianobleve/uploader', base: 'ext-uploader' },
];

bundlePackages.forEach((entry, index) => {
  console.log(`\n[${index + 6}/9] Verifying ${entry.name} dist artifacts & package.json:`);
  const pkgDir = path.join(__dirname, 'packets', entry.dir);
  const pkgDist = path.join(pkgDir, 'dist');
  [`${entry.base}.js`, `${entry.base}.cjs`, `${entry.base}.min.js`, 'index.d.ts'].forEach((file) => {
    const filePath = path.join(pkgDist, file);
    const exists = fs.existsSync(filePath);
    const size = exists ? fs.statSync(filePath).size : 0;
    assert(exists && size > 0, `${entry.name} dist/${file} exists (${(size / 1024).toFixed(1)} KB)`);
  });
  const subPkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
  assert(subPkg.name === entry.name, `Package name is ${subPkg.name}`);
  assert(subPkg.exports && subPkg.exports['.'], `${entry.name} exports "." is configured`);
});

console.log('\n[9/9] Verifying @cristianobleve/transcoder artifacts & package.json:');
const transcoderDir = path.join(__dirname, 'packets', 'transcoder');
const transcoderDist = path.join(transcoderDir, 'dist');
['index.js', 'cli.js', 'transcoder.js', 'index.d.ts'].forEach((file) => {
  const filePath = path.join(transcoderDist, file);
  const exists = fs.existsSync(filePath);
  const size = exists ? fs.statSync(filePath).size : 0;
  assert(exists && size > 0, `@cristianobleve/transcoder dist/${file} exists (${(size / 1024).toFixed(1)} KB)`);
});
const transcoderPkg = JSON.parse(fs.readFileSync(path.join(transcoderDir, 'package.json'), 'utf8'));
assert(transcoderPkg.name === '@cristianobleve/transcoder', `Package name is ${transcoderPkg.name}`);
assert(Boolean(transcoderPkg.bin && transcoderPkg.bin['extpackets-transcode']), 'Transcoder CLI bin is configured');

console.log('\n====================================================');
console.log(`🎉 TEST SUMMARY: ${passCount} PASSED, ${failCount} FAILED`);
console.log('====================================================\n');

if (failCount > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
