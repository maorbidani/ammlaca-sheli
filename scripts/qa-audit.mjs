import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = process.cwd();

function assert(condition, message) {
  if (!condition) {
    throw new Error(`QA AUDIT FAILED: ${message}`);
  }
}

// 1. WCAG AA Contrast Ratio Calculator
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}
function luminance([r, g, b]) {
  const a = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}
function contrastRatio(hex1, hex2) {
  const l1 = luminance(hexToRgb(hex1));
  const l2 = luminance(hexToRgb(hex2));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

console.log('--- 1. UX/UI WCAG AA Contrast Audit ---');
const colorPairs = [
  { name: 'Primary text on Canvas', fg: '#111C16', bg: '#F4F7F2', min: 4.5 },
  { name: 'Secondary text on White', fg: '#3F4D44', bg: '#FFFFFF', min: 4.5 },
  { name: 'White text on Emerald Header/CTA', fg: '#FFFFFF', bg: '#0F764A', min: 4.5 },
  { name: 'Header Gold Report CTA', fg: '#064E3B', bg: '#FDE047', min: 4.5 },
  { name: 'Kindergarten (גן ילדים) surface', fg: '#065F46', bg: '#ECFDF5', min: 4.5 },
  { name: 'Daycare (מעון) surface', fg: '#1E40AF', bg: '#EFF6FF', min: 4.5 },
  { name: 'Family Daycare (משפחתון) surface', fg: '#92400E', bg: '#FFFBEB', min: 4.5 },
  { name: 'Class (חוג) surface', fg: '#5B21B6', bg: '#F5F3FF', min: 4.5 },
  { name: 'Birthday (יום הולדת) surface', fg: '#9F1239', bg: '#FFF1F2', min: 4.5 },
  { name: 'Camp (קייטנה) surface', fg: '#115E59', bg: '#F0FDFA', min: 4.5 },
  { name: 'Repeat Animal Warning', fg: '#78350F', bg: '#FEF3C7', min: 4.5 },
];

for (const pair of colorPairs) {
  const ratio = contrastRatio(pair.fg, pair.bg);
  console.log(`  ✓ ${pair.name}: ${ratio.toFixed(2)}:1 (required >= ${pair.min}:1)`);
  assert(ratio >= pair.min, `${pair.name} contrast ${ratio.toFixed(2)} < ${pair.min}`);
}

console.log('--- 2. RTL, Accessibility & Anti-Slop Static Code Audit ---');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert(indexHtml.includes('lang="he"'), 'index.html missing lang="he"');
assert(indexHtml.includes('dir="rtl"'), 'index.html missing dir="rtl"');
assert(indexHtml.includes('apple-touch-icon.png'), 'index.html missing apple-touch-icon');

const srcFiles = [];
function collectFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'test') collectFiles(full);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      srcFiles.push(full);
    }
  }
}
collectFiles(path.join(root, 'src'));

for (const file of srcFiles) {
  const content = fs.readFileSync(file, 'utf8');
  assert(!content.includes('animate-pulse'), `${file} contains banned animate-pulse`);
  assert(!content.includes('border-l-4'), `${file} contains banned border-l-4`);
  assert(!content.includes('window.alert'), `${file} contains window.alert`);
  assert(!content.includes('window.open('), `${file} contains window.open`);
  assert(!content.includes('unsplash.com'), `${file} contains external unsplash URL`);
  assert(!content.includes('dangerouslySetInnerHTML'), `${file} contains dangerouslySetInnerHTML`);
  assert(!content.includes('innerHTML'), `${file} contains innerHTML`);
  assert(!content.includes('document.write'), `${file} contains document.write`);
  assert(!/\beval\s*\(/.test(content), `${file} contains eval()`);
  assert(!content.includes('new Function'), `${file} contains new Function`);
  assert(!/javascript:/i.test(content), `${file} contains javascript: scheme`);
  assert(!/(AIza[0-9A-Za-z\-_]{35}|sk-[0-9A-Za-z]{20,}|ghp_[0-9A-Za-z]{20,})/.test(content), `${file} contains potential hardcoded secret`);
}
console.log(`  ✓ Audited ${srcFiles.length} TypeScript/React source files cleanly (UX/RTL/Security).`);

console.log('--- 3. PWA Manifest, Icons & Vercel Config Audit ---');
const vercelJson = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
assert(vercelJson.framework === 'vite', 'vercel.json framework must be vite');
assert(vercelJson.outputDirectory === 'dist', 'vercel.json outputDirectory must be dist');
assert(Array.isArray(vercelJson.rewrites) && vercelJson.rewrites.length > 0, 'vercel.json missing SPA rewrites');

const distDir = path.join(root, 'dist');
assert(fs.existsSync(path.join(distDir, 'index.html')), 'dist/index.html missing');
assert(fs.existsSync(path.join(distDir, 'sw.js')), 'dist/sw.js missing');
assert(fs.existsSync(path.join(distDir, 'manifest.webmanifest')), 'dist/manifest.webmanifest missing');

const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.webmanifest'), 'utf8'));
assert(manifest.id === '/', 'manifest.id must be /');
assert(manifest.short_name === 'הממלכה שלי', 'manifest.short_name must be הממלכה שלי');
assert(manifest.short_name.length <= 12, 'manifest.short_name exceeds 12 chars');
assert(manifest.display === 'standalone', 'manifest.display must be standalone');
assert(manifest.dir === 'rtl', 'manifest.dir must be rtl');

for (const icon of manifest.icons) {
  const iconPath = path.join(distDir, icon.src.replace(/^\//, ''));
  assert(fs.existsSync(iconPath), `Missing icon file in dist: ${icon.src}`);
}
assert(
  fs.existsSync(
    path.join(distDir, 'assets/aistudio/Screenshot_20261220_185619_WhatsAppBusiness_d22e7f21.jpg')
  ),
  'Missing official logo image in dist/assets/aistudio'
);
console.log('  ✓ PWA Manifest, PNG icons, Service Worker, and Vercel config verified.');

console.log('--- 4. Live Production Preview HTTP Server Smoke Test ---');
const previewPort = 4179;
const serverProc = spawn('npx', ['vite', 'preview', '--port', String(previewPort), '--host', '127.0.0.1'], {
  cwd: root,
  stdio: 'ignore',
});

function httpGet(urlPath) {
  return new Promise((resolve, reject) => {
    http
      .get(`http://127.0.0.1:${previewPort}${urlPath}`, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () =>
          resolve({
            status: res.statusCode,
            contentType: res.headers['content-type'] || '',
            body: Buffer.concat(chunks),
          })
        );
      })
      .on('error', reject);
  });
}

async function waitForServer(retries = 25) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await httpGet('/');
      if (res.status === 200) return;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  throw new Error('Preview server failed to start');
}

try {
  await waitForServer();
  const routes = [
    { path: '/', type: 'text/html' },
    { path: '/manifest.webmanifest', type: 'manifest' },
    { path: '/sw.js', type: 'javascript' },
    { path: '/pwa-192x192.png', type: 'image/png' },
    { path: '/pwa-512x512.png', type: 'image/png' },
    { path: '/apple-touch-icon.png', type: 'image/png' },
    { path: '/assets/aistudio/Screenshot_20261220_185619_WhatsAppBusiness_d22e7f21.jpg', type: 'image/jpeg' },
  ];

  for (const r of routes) {
    const res = await httpGet(r.path);
    assert(res.status === 200, `HTTP ${res.status} on ${r.path}`);
    assert(res.body.length > 100, `Empty body on ${r.path}`);
    console.log(`  ✓ GET ${r.path} -> 200 OK (${res.body.length} bytes)`);
  }
} finally {
  serverProc.kill('SIGTERM');
}

console.log('ALL QA AUDITS PASSED SUCCESSFULLY!');
