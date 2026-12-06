import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync('index.html', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const pubSw = fs.readFileSync('public/sw.js', 'utf8');
const ver = JSON.parse(fs.readFileSync('version.json', 'utf8'));
const pubVer = JSON.parse(fs.readFileSync('public/version.json', 'utf8'));

test('version 2.6.0 is consistent across HTML, SW, and version.json', () => {
  assert.match(html, /^<!-- V2\.6\.0 -->/);
  assert.match(html, /const APP_VERSION = '2\.6\.0';/);
  assert.match(html, /versionBadgeText:\s*'v2\.6\.0'/);
  assert.equal(html.includes('2.5.1'), false, 'No stale 2.5.1 references should remain');
  assert.match(sw, /const CACHE_NAME = 'focusspot-v2\.6\.0';/);
  assert.equal(sw, pubSw);
  assert.equal(ver.v, '2.6.0');
  assert.equal(pubVer.v, '2.6.0');
});

test('head has zero external CDN links or render-blocking scripts', () => {
  const headMatch = html.match(/<head>([\s\S]*?)<\/head>/i);
  assert.ok(headMatch);
  assert.equal(/https?:\/\//i.test(headMatch[1]), false);
});

test('sw.js excludes version.json from cache (Network-Only)', () => {
  assert.match(sw, /version\.json/);
  assert.match(sw, /cache:\s*'no-store'/);
});

test('export modal contains Share Backup File button and shareBackupJsonFile handler', () => {
  assert.match(html, /id="shareBackupFileBtn"/);
  assert.match(html, /id="shareBackupFileText"/);
  assert.match(html, /async function shareBackupJsonFile\(fileBaseName\)/);
  assert.match(html, /navigator\.share\(\{[\s\S]*?files:\s*\[jsonFile\]/);
  assert.match(html, /shareBackupFileText:\s*'مشاركة ملف النسخة'/);
  assert.match(html, /shareBackupFileText:\s*'Share Backup File'/);
});
