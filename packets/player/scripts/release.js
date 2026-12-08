import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const packageDir = path.resolve(__dirname, '..');
const packageJsonPath = path.join(packageDir, 'package.json');
const cdnDir = path.resolve('E:/Progetti/GitHub/cdn/packets/player/latest');
const demoHtmlPath = path.resolve('E:/Progetti/demo.html');
const testHtmlPath = path.resolve('E:/Progetti/test.html');

// 1. Read package.json & bump patch version
const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
const oldVersion = pkg.version;
const versionParts = oldVersion.split('.').map(Number);
versionParts[2] += 1;
const newVersion = versionParts.join('.');
pkg.version = newVersion;
fs.writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n', 'utf-8');
console.log(`\n🚀 Auto-Incremented version: ${oldVersion} ➔ ${newVersion}`);

// 2. Run npm run build
console.log('📦 Running npm run build...');
execSync('npm run build', { cwd: packageDir, stdio: 'inherit' });

// 3. Copy dist to CDN
console.log(`📂 Syncing dist to CDN: ${cdnDir}`);
if (!fs.existsSync(cdnDir)) {
  fs.mkdirSync(cdnDir, { recursive: true });
}
const distDir = path.join(packageDir, 'dist');
fs.cpSync(distDir, cdnDir, { recursive: true, force: true });
console.log('✅ CDN dist sync complete.');

// 4. Bump query string in demo.html and test.html
const bumpVersionQuery = (filePath) => {
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf-8');
    content = content.replace(/\?v=\d+\.\d+\.\d+/g, `?v=${newVersion}`);
    fs.writeFileSync(filePath, content, 'utf-8');
    console.log(`📝 Updated cache-busting version parameter to ?v=${newVersion} in ${path.basename(filePath)}`);
  }
};

bumpVersionQuery(demoHtmlPath);
bumpVersionQuery(testHtmlPath);

// 5. Git Commit & Push CDN Repository
const cdnRepoDir = path.resolve('E:/Progetti/GitHub/cdn');
if (fs.existsSync(cdnRepoDir)) {
  console.log('\n🌐 Committing and pushing CDN updates to GitHub...');
  try {
    execSync('git add .', { cwd: cdnRepoDir, stdio: 'ignore' });
    execSync(`git commit -m "feat(player): release ${newVersion} CDN sync"`, { cwd: cdnRepoDir, stdio: 'ignore' });
    execSync('git push', { cwd: cdnRepoDir, stdio: 'inherit' });
    console.log('🚀 CDN GitHub repository successfully pushed to origin/main!');
  } catch (err) {
    console.warn('⚠️ CDN Git sync note: No changes to commit or git push skipped.');
  }
}

const shouldPublish = process.argv.includes('--publish');
if (shouldPublish) {
  console.log('\n📡 Publishing to npm registry (public access)...');
  try {
    execSync('npm publish --access public', { cwd: packageDir, stdio: 'inherit' });
    console.log('🎉 Successfully published to npm!');
  } catch (err) {
    console.error('⚠️ npm publish note: Please make sure you are logged in using `npm login`.');
  }
}

console.log(`\n✨ Release ${newVersion} built, synced & completed!\n`);
