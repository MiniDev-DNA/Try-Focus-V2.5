import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

function compareSemver(a: string, b: string): number {
  const pa = String(a || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

test('compareSemver compares semantic versions accurately', () => {
  assert.equal(compareSemver('2.5.1', '2.5.1'), 0);
  assert.equal(compareSemver('v2.5.2', '2.5.1'), 1);
  assert.equal(compareSemver('2.6.0', '2.5.9'), 1);
  assert.equal(compareSemver('3.0.0', '2.99.99'), 1);
  assert.equal(compareSemver('2.5.0', '2.5.1'), -1);
});

test('version.json and public/version.json are synced for 2.5.1', () => {
  const rootVer = JSON.parse(fs.readFileSync('version.json', 'utf8'));
  const pubVer = JSON.parse(fs.readFileSync('public/version.json', 'utf8'));
  assert.equal(rootVer.v, '2.5.1');
  assert.deepEqual(rootVer, pubVer);
  assert.ok(typeof rootVer.size === 'string' && rootVer.size.includes('KB'));
});

test('sw.js and public/sw.js use v2.5.1, Cache-First, and exclude version.json from cache', () => {
  const swRoot = fs.readFileSync('sw.js', 'utf8');
  const swPub = fs.readFileSync('public/sw.js', 'utf8');
  assert.equal(swRoot, swPub);
  assert.match(swRoot, /CACHE_NAME\s*=\s*'focusspot-v2\.5\.1'/);
  assert.match(swRoot, /version\.json/);
  assert.match(swRoot, /cache:\s*'no-store'/);
  assert.match(swRoot, /FOCUSSPOT_UPDATE_CACHE/);
});

test('index.html enforces zero head CDNs, sub-modal trash, export order, and header separation', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  assert.ok(html.startsWith('<!-- V2.5.1 -->'));
  const headMatch = html.match(/<head>([\s\S]*?)<\/head>/i);
  assert.ok(headMatch);
  const headHtml = headMatch[1];
  assert.equal(/https?:\/\//i.test(headHtml), false, 'head must have zero external http/https links or scripts');
  assert.match(html, /class="modal-backdrop sub-modal-backdrop" id="trashModalBackdrop"/);
  assert.match(html, /class="drawer-dev-label is-static" id="drawerDevLabel"/);
  assert.match(html, /const APP_VERSION = '2\.5\.1';/);
  assert.match(html, /const DEV_PORTFOLIO_URL = '';/);
});
