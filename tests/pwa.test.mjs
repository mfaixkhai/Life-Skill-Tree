// Home-screen (full screen) setup: manifest, icons, iPhone tags, and the map filling a phone screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

test('manifest asks for standalone and every icon exists', () => {
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/);
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.equal(m.display, 'standalone');
  assert.equal(m.start_url, './'); assert.equal(m.scope, './');
  assert.ok(m.short_name.length <= 12, 'short name fits under the icon');
  for (const i of m.icons) assert.ok(fs.existsSync(path.join(ROOT, i.src)), i.src);
  assert.ok(m.icons.some(i => i.purpose === 'maskable'));
});

test('iPhone tags and viewport are present', () => {
  const touch = html.match(/<link rel="apple-touch-icon" href="([^"]+)">/);
  assert.ok(touch && fs.existsSync(path.join(ROOT, touch[1])), 'apple-touch-icon file exists');
  assert.match(html, /<meta name="apple-mobile-web-app-capable" content="yes">/);
  assert.match(html, /<meta name="viewport" content="[^"]*width=device-width[^"]*viewport-fit=cover/);
});

test('map fills a phone screen', async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    await p.goto(pathToFileURL(path.join(ROOT, 'index.html')).href); await p.waitForSelector('.node');
    const r = await p.locator('#map').boundingBox();
    assert.deepEqual([r.x, r.y, r.width, r.height], [0, 0, 390, 844]);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390, 'no sideways scroll');
  } finally { await b.close(); }
});
