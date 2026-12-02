// Checks the skill tree app: add a sub-skill, rings grow, drag moves a branch, reset layout.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const PAGE = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html')).href;

test('skill tree app', async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(PAGE); await p.waitForSelector('.node');
  const count = () => p.locator('.node').count();
  const before = await count();

  const goal = await p.locator('.node.goal .shape').first().boundingBox();
  await p.mouse.click(goal.x + goal.width / 2, goal.y + goal.height / 2);
  await p.fill('#childName', 'Music theory'); await p.click('#newChild button');
  assert.equal(await count(), before + 1, 'sub-skill added');

  const ring = () => p.evaluate(() => { const pos = layout(), g = kids(null)[0]; return Math.hypot(pos[g.id].x, pos[g.id].y); });
  const r0 = await ring();
  await p.evaluate(() => { for (let i = 0; i < 6; i++) { const id = uid(); nodes[id] = { id, name: 'G' + i, type: 'goal', parent: null, status: 'locked' }; } fit(); });
  assert.ok(await ring() > r0, 'ring grows with more goals');

  const kid = () => p.evaluate(() => { const g = kids(null)[0]; return layout()[kids(g.id)[0].id]; });
  const k0 = await kid(); const box = await p.locator('.node.goal .shape').first().boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down();
  await p.mouse.move(box.x + 150, box.y + 80, { steps: 5 }); await p.mouse.up();
  const k1 = await kid(); assert.ok(Math.abs(k1.x - k0.x) > 50, 'child follows dragged goal');

  await p.click('#zreset'); const k2 = await kid();
  assert.ok(Math.abs(k2.x - k0.x) < 1 && Math.abs(k2.y - k0.y) < 1, 'reset layout restores positions');
  assert.deepEqual(errs, []); await b.close();
});
