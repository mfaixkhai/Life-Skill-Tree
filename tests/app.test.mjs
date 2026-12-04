// Checks the skill tree app: add a sub-skill, rings grow, drag moves a branch, reset layout.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

let b; // one browser, always closed, so a failing test can't hang the run
before(async () => { b = await chromium.launch(); });
after(() => b?.close());
// the whole-tree view shows every node; tests of the Areas view start from page(opts, false)
const page = async (opts, whole = true) => {
  const p = await b.newPage(opts); if (!whole) return p;
  // switch to the whole tree after load (writing storage in an init script can wipe other saved keys on reload)
  const goto = p.goto.bind(p);
  p.goto = async (...args) => { const r = await goto(...args); await p.evaluate(() => { if (!whole) { whole = true; localStorage.setItem('life-skill-tree-v1-view', 'whole'); showView(); crumb(); fit(); } }); return r; };
  return p;
};

const PAGE = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html')).href;

test('skill tree app', async () => {
  const p = await page({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }) // no zoom animation, so clicks land where the node is;
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(PAGE); await p.waitForSelector('.node');
  const count = () => p.locator('.node').count();
  const start = await count();

  const goal = await p.locator('.node.goal .shape').first().boundingBox();
  await p.mouse.click(goal.x + goal.width / 2, goal.y + goal.height / 2);
  assert.ok(await p.locator('#panel .subs li').count() > 0, 'details list what the goal needs');
  await p.click('#edit');
  await p.fill('#childName', 'Music theory'); await p.click('#newChild button');
  assert.equal(await count(), start + 1, 'sub-skill added');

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
  assert.deepEqual(errs, []);
});

test('inside-out rules, links, highlight path', async () => {
  const p = await page();
  await p.goto(PAGE); await p.waitForSelector('.node');
  const r = await p.evaluate(() => {
    const add = (name, parent, status = 'locked') => { const id = uid(); nodes[id] = { id, name, type: parent ? 'skill' : 'goal', parent, status }; return id; };
    nodes = {}; const g = add('Ironman', null), s = add('Swim 1km', g), k = add('Freestyle', s), g2 = add('Triathlon club', null);
    const o = {};
    o.firstStep = nextSteps().map(n => n.name).sort();                       // only nodes needing nothing can start
    o.swimBlocked = blocked(nodes[s], 'learning') !== '';
    o.layoutInsideOut = (() => { const pos = layout(), d = id => Math.hypot(pos[id].x, pos[id].y); return d(k) < d(s) && d(s) < d(g); })();
    nodes[k].status = 'learning'; nodes[k].status = 'mastered';
    o.swimNow = blocked(nodes[s], 'learning') === '';
    nodes[s].status = 'learning';
    o.cantUnmaster = blocked(nodes[k], 'learning') !== '';                     // something after it is started
    o.linkOptions = linkable(nodes[g2]).map(n => n.name).sort();
    nodes[g2].links = [g];
    o.noLoop = !linkable(nodes[g]).some(n => n.id === g2);                     // Ironman can't need the club that needs Ironman
    o.clubWaits = blocked(nodes[g2], 'learning') !== '';
    o.before = [...before(g2)].map(id => nodes[id].name).sort();
    selected = g; drawMap();
    o.lit = [...document.querySelectorAll('.node.path')].map(e => nodes[e.dataset.id].name).sort();
    o.dimmed = document.querySelectorAll('.node.dim').length;
    return o;
  });
  assert.deepEqual(r, {
    firstStep: ['Freestyle', 'Triathlon club'], swimBlocked: true, layoutInsideOut: true, swimNow: true, cantUnmaster: true,
    linkOptions: ['Freestyle', 'Ironman', 'Swim 1km'], noLoop: true, clubWaits: true,
    before: ['Freestyle', 'Ironman', 'Swim 1km'], lit: ['Freestyle', 'Ironman', 'Swim 1km'], dimmed: 1,
  });
  await p.close();
});

test('tap a node: focus moves to it; tap You: profile with starting skills', async () => {
  const p = await page({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await p.goto(PAGE); await p.waitForSelector('.node');
  const id = await p.evaluate(() => Object.values(nodes).find(n => n.name === 'Busk in Tokyo').id);
  await p.evaluate(id => select(id), id);
  const a = await p.evaluate(() => area()), lit = await p.locator('.node.path .shape').evaluateAll(els => els.map(e => e.getBoundingClientRect().toJSON()));
  assert.ok(lit.length >= 10, 'the whole path to the dream is lit');
  for (const c of lit) assert.ok(c.x >= 0 && c.x + c.width <= a.w && c.y >= a.top - 10 && c.y + c.height <= a.top + a.h + 10, 'every lit node fits in the free area');
  await p.click('#zfit'); // the focus moved the view out to the edge
  const hub = await p.locator('.hub .hub-bg').boundingBox();
  await p.mouse.click(hub.x + hub.width / 2, hub.y + hub.height / 2);
  assert.match(await p.locator('#panel').innerText(), /YOUR TREE/i);
  assert.ok(await p.locator('.node.path').count() > 0, 'starting skills glow');
  await p.close();
});

test('long names wrap; icon shows on the node', async () => {
  const p = await page();
  await p.goto(PAGE); await p.waitForSelector('.node');
  const r = await p.evaluate(() => {
    const n = Object.values(nodes).find(n => n.name === 'Playing with a metronome'); n.icon = '🎵'; drawMap();
    const g = document.querySelector(`.node[data-id="${n.id}"]`);
    return { lines: g.querySelectorAll('tspan').length, emoji: g.querySelector('.emoji')?.textContent };
  });
  assert.deepEqual(r, { lines: 2, emoji: '🎵' });
  await p.close();
});

test('sync: new device loads the Sheet tree, edits are saved back', async () => {
  const SCRIPT = 'https://script.google.com/macros/s/'; // the app's own URL is built in
  const p = await page(); const posts = [];
  const remote = { a: { id: 'a', name: 'From my phone', type: 'goal', parent: null, status: 'learning' } };
  await p.route(SCRIPT + '**', route => {
    const req = route.request(), headers = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
    if (req.method() === 'POST') { posts.push(JSON.parse(req.postData())); return route.fulfill({ headers, body: '{"ok":true}' }); }
    const ok = new URL(req.url()).searchParams.get('key') === 'secret';
    route.fulfill({ headers, body: JSON.stringify(ok ? { ok: true, savedAt: 1, tree: remote } : { ok: false, error: 'Wrong sync key' }) });
  });
  await p.goto(PAGE); await p.waitForSelector('.node');
  await p.click('#gear'); // sync lives in Settings
  assert.equal(await p.locator('#syncUrl').count(), 0, 'only the key is asked for'); await p.fill('#syncKey', 'secret'); await p.click('#syncForm button');
  await p.waitForFunction(() => Object.values(nodes).some(n => n.name === 'From my phone'));
  assert.equal(await p.locator('.node').count(), 1, 'Sheet tree replaced the example tree');

  await p.evaluate(() => select(null, true)); await p.click('[data-add="goal"]'); await p.fill('#adderName', 'Learn to swim'); await p.click('#adder .primary');
  await p.waitForTimeout(2000);
  assert.equal(posts.length, 1, 'one save sent after the edit');
  assert.equal(posts[0].key, 'secret');
  assert.ok(Object.values(posts[0].tree).some(n => n.name === 'Learn to swim'));
});

test('phone: hide panel makes the tree bigger, pinch zooms', async () => {
  const p = await page({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true });
  await p.goto(PAGE); await p.waitForSelector('.node');
  const k = () => p.evaluate(() => view.k);
  await p.evaluate(() => select('you')); // the panel opens when something is tapped
  await p.click('#toggle');
  assert.equal(await p.locator('#panel').isVisible(), false, 'panel hidden');
  assert.ok((await p.locator('#sheet').boundingBox()).height < 80, 'panel shrinks to a small bar');

  const before = await k();
  await p.evaluate(() => { // two fingers moving apart
    const fire = (type, id, x, y) => map.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }));
    fire('pointerdown', 1, 150, 400); fire('pointerdown', 2, 240, 400);
    fire('pointermove', 1, 100, 400); fire('pointermove', 2, 290, 400);
    fire('pointerup', 1, 100, 400); fire('pointerup', 2, 290, 400);
  });
  assert.ok(await k() > before * 1.5, 'pinch out zooms in');
  assert.equal(await p.evaluate(() => selected), 'you', 'pinch does not change what is selected');

  await p.click('#toggle');
  assert.equal(await p.locator('#panel').isVisible(), true, 'panel shown again');
  await p.close();
});

test('phone: no zoom on typing, small panel, swipe to hide/show, no pulse on unstarted nodes', async () => {
  const p = await page({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await p.goto(PAGE); await p.waitForSelector('.node');
  await p.click('[data-add="goal"]');
  const size = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#adderName')).fontSize));
  await p.click('#adderX'); await p.evaluate(() => select('you')); // the panel opens when something is tapped
  assert.ok(size >= 16, 'iPhone only zooms into fields under 16px');
  const sheetH = async () => (await p.locator('#sheet').boundingBox()).height;
  assert.ok(await sheetH() <= 844 * 0.25 + 1, 'panel is at most a quarter of the screen (panel 1 : tree 4... by default)');
  assert.equal(await p.locator('.node.next.locked').count(), 0, 'unstarted nodes do not pulse');
  assert.ok(await p.locator('.node.next.learning').count() > 0, 'started nodes ready to master still pulse');

  const t = await p.locator('#toggle').boundingBox(), x = t.x + t.width / 2, y = t.y + t.height / 2;
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x, y + 150, { steps: 6 }); await p.mouse.up();
  assert.equal(await p.locator('#panel').isVisible(), false, 'drag down most of the way hides');
  const t2 = await p.locator('#toggle').boundingBox();
  await p.mouse.move(x, t2.y + 10); await p.mouse.down(); await p.mouse.move(x, t2.y - 30, { steps: 4 }); await p.mouse.up(); // a short pull is enough
  const state = () => p.evaluate(() => JSON.stringify({ h: sheet.offsetHeight, hidden: sheet.classList.contains('collapsed'), toggleY: Math.round(toggle.getBoundingClientRect().y), vh: innerHeight }));
  assert.equal(await p.locator('#panel').isVisible(), true, 'swipe up shows ' + await state() + ' t2=' + JSON.stringify(t2));
  const t3 = await p.locator('#toggle').boundingBox();
  await p.mouse.move(x, t3.y + 10); await p.mouse.down(); await p.mouse.move(x, t3.y - 250, { steps: 6 }); await p.mouse.up();
  const big = await sheetH();
  assert.ok(big > 844 * 0.25 + 100, 'drag up makes the panel taller than the default');
  await p.reload(); await p.waitForSelector('.node'); await p.evaluate(() => select('you'));
  { const again = await sheetH(), saved = await p.evaluate(() => localStorage.getItem('life-skill-tree-v1-panel-h')); assert.ok(Math.abs(again - big) < 2, `chosen height is remembered: dragged ${big}, saved ${saved}, after reload ${again}`); }
  await p.close();
});

test('life areas: gate between You and first skills; deleting an area keeps dreams', async () => {
  const p = await page();
  await p.goto(PAGE); await p.waitForSelector('.node');
  const r = await p.evaluate(() => {
    const f = n => Object.values(nodes).find(x => x.name === n), o = {};
    const fromYou = () => [...document.querySelectorAll('#world line')].filter(l => l.getAttribute('x1') === '0' && l.getAttribute('y1') === '0').length;
    drawMap(); o.linesFromYou = fromYou();                                  // only the 3 areas touch You
    o.areaNotNeeded = !needs(f('Weekly mileage plan')).length && blocked(f('Weekly mileage plan'), 'learning') === ''; // areas never block
    const music = f('Music'); selected = music.id; editing = true; panel();
    return o;
  });
  assert.deepEqual(r, { linesFromYou: 3, areaNotNeeded: true });
  await p.click('#del'); await p.click('#del');
  const after = await p.evaluate(() => ({ areaGone: !Object.values(nodes).some(n => n.name === 'Music'), dreamKept: !!Object.values(nodes).find(n => n.name === 'Play guitar at an open mic' && !n.area) }));
  assert.deepEqual(after, { areaGone: true, dreamKept: true });
  await p.close();
});

test('drag: Branch moves the whole branch, One node moves just that node', async () => {
  const p = await page({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await p.goto(PAGE); await p.waitForSelector('.node');
  const pos = name => p.evaluate(n => { const id = Object.values(nodes).find(x => x.name === n).id; return layout()[id]; }, name);
  const dragNode = async name => {
    const id = await p.evaluate(n => Object.values(nodes).find(x => x.name === n).id, name);
    const bx = await p.locator(`.node[data-id="${id}"] .shape`).first().boundingBox();
    await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.mouse.down();
    await p.mouse.move(bx.x + 120, bx.y + 60, { steps: 5 }); await p.mouse.up();
  };
  let kid = await pos('Strumming patterns');
  await dragNode('Rhythm');
  let k2 = await pos('Strumming patterns');
  assert.ok(Math.hypot(k2.x - kid.x, k2.y - kid.y) > 40, 'branch mode: child follows');
  await p.click('#zreset'); await p.click('#zmove');
  assert.equal(await p.locator('#zmove').textContent(), 'Move: One node');
  kid = await pos('Strumming patterns'); const own = await pos('Rhythm');
  await dragNode('Rhythm');
  k2 = await pos('Strumming patterns'); const own2 = await pos('Rhythm');
  assert.ok(Math.hypot(k2.x - kid.x, k2.y - kid.y) < 1, 'one-node mode: child stays');
  assert.ok(Math.hypot(own2.x - own.x, own2.y - own.y) > 40, 'one-node mode: the node moves');
  await p.close();
});

test('sub-areas: nest inside an area, sit further out, move up when deleted', async () => {
  const p = await page({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await p.goto(PAGE); await p.waitForSelector('.node');
  const f = n => `Object.values(nodes).find(x => x.name === ${JSON.stringify(n)})`;
  await p.evaluate(`select(${f('Music')}.id)`);
  await p.fill('#subName', 'Guitar'); await p.click('#newSub button');
  await p.evaluate(`connect(${f('Play guitar at an open mic')}, ${f('Guitar')}.id)`);
  await p.click('#toast button:has-text("Move here")');
  const r = await p.evaluate(`(() => {
    const pos = layout(), d = n => Math.hypot(pos[n.id].x, pos[n.id].y), m = ${f('Music')}, g = ${f('Guitar')};
    return { further: d(g) > d(m), path: areaPath(g), inMusic: members(m).some(x => x.name === 'Chords') }; })()`);
  assert.deepEqual(r, { further: true, path: 'Music › Guitar', inMusic: true });
  await p.evaluate(`(selected = ${f('Guitar')}.id, editing = true, panel())`);
  await p.click('#del'); await p.click('#del');
  assert.equal(await p.evaluate(`areaOf(${f('Play guitar at an open mic')}).name`), 'Music', 'dream moves up to the parent area');
  await p.close();
});

test('profile tree: only top parents first, then open level by level', async () => {
  const p = await page({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await p.goto(PAGE); await p.waitForSelector('.node');
  await p.evaluate(() => select('you'));
  const visible = () => p.locator('.tree .name').evaluateAll(els => els.filter(e => e.checkVisibility()).map(e => e.textContent.replace(/^\p{Extended_Pictographic}\uFE0F?\s/u, '')));
  assert.deepEqual(await visible(), ['Music', 'Fitness', 'Languages']);
  await p.click('.tree summary:has-text("Music")');
  assert.deepEqual(await visible(), ['Music', 'Play guitar at an open mic', 'Busk in Tokyo', 'Fitness', 'Languages']);
  await p.click('.tree summary:has-text("Play guitar")');
  assert.ok((await visible()).includes('Chords'), 'skills under the dream');
  await p.click('.tree summary:has-text("Chords")');
  assert.ok((await visible()).includes('Open chords'), 'sub-skills under the skill');
  await p.evaluate(() => panel()); // redraw keeps what was open
  assert.ok((await visible()).includes('Open chords'));
  await p.click('.tree .leaf:has-text("Open chords") .go');
  assert.equal(await p.evaluate(() => nodes[selected].name), 'Open chords');
  await p.close();
});

test('put one skill branch of a dream into another area (e.g. Cycling)', async () => {
  const p = await page({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await p.goto(PAGE); await p.waitForSelector('.node');
  const f = n => `Object.values(nodes).find(x => x.name === ${JSON.stringify(n)})`;
  await p.evaluate(`(() => { const id = uid(); nodes[id] = { id, name: 'Endurance', type: 'area', parent: null, area: ${f('Fitness')}.id, notes: '' }; draw(); })()`);
  await p.evaluate(`connect(${f('Base endurance')}, ${f('Endurance')}.id)`);
  await p.click('#toast button:has-text("Move here")');
  const r = await p.evaluate(`(() => { const e = ${f('Endurance')}, pos = layout(), at = id => pos[id];
    const gateTo = n => [...document.querySelectorAll('#world line')].some(l => Math.abs(+l.getAttribute('x1') - at(e.id).x) < .01 && Math.abs(+l.getAttribute('y1') - at(e.id).y) < .01 && Math.abs(+l.getAttribute('x2') - at(n.id).x) < .01);
    return { branch: areaOf(${f('Base endurance')}).name, child: areaOf(${f('Zone 2 training')}).name, dreamStays: areaOf(${f('Run a marathon')}).name,
      sibling: areaOf(${f('Race-day nutrition')}).name, gate: gateTo(${f('Zone 2 training')}), stillNeeded: needs(${f('Run a marathon')}).some(x => x.name === 'Base endurance') }; })()`);
  assert.deepEqual(r, { branch: 'Endurance', child: 'Endurance', dreamStays: 'Fitness', sibling: 'Fitness', gate: true, stillNeeded: true });
  // take it back out from the skill's Edit
  await p.evaluate(`(selected = ${f('Base endurance')}.id, editing = true, panel())`);
  await p.click('button:has-text("Take out of")');
  assert.equal(await p.evaluate(`areaOf(${f('Zone 2 training')}).name`), 'Fitness');
  await p.close();
});

test('home has no Next steps list; areas are never listed as steps', async () => {
  const p = await page();
  await p.goto(PAGE); await p.waitForSelector('.node');
  assert.doesNotMatch(await p.locator('#panel').innerText(), /NEXT STEPS/i);
  assert.equal(await p.evaluate(() => { for (const a of areas()) a.status = 'locked'; return nextSteps().filter(isArea).length; }), 0);
  await p.close();
});

test('a dream can grow from two gates; gates never block', async () => {
  const p = await page({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await p.goto(PAGE); await p.waitForSelector('.node');
  const f = n => `Object.values(nodes).find(x => x.name === ${JSON.stringify(n)})`;
  await p.evaluate(`(() => { const add = (name, area) => { const id = uid(); nodes[id] = { id, name, type: 'area', parent: null, area, notes: '' }; return id; };
    add('Kickboxing', ${f('Fitness')}.id); add('Boxing', ${f('Fitness')}.id); const d = uid(); nodes[d] = { id: d, name: 'Join tournament', type: 'goal', parent: null, status: 'locked', area: ${f('Kickboxing')}.id }; draw(); })()`);
  await p.evaluate(`connect(${f('Join tournament')}, ${f('Boxing')}.id)`);
  await p.click('#toast button:has-text("Also connect")');
  const r = await p.evaluate(`(() => { const d = ${f('Join tournament')}; select(d.id); const pos = layout();
    const from = a => [...document.querySelectorAll('#world line.lit')].some(l => Math.abs(+l.getAttribute('x1') - pos[a.id].x) < .01 && Math.abs(+l.getAttribute('x2') - pos[d.id].x) < .01);
    return { area: areaOf(d).name, canStart: blocked(d, 'learning') === '', needsNothing: needs(d).length, kick: from(${f('Kickboxing')}), box: from(${f('Boxing')}) }; })()`);
  assert.deepEqual(r, { area: 'Kickboxing', canStart: true, needsNothing: 0, kick: true, box: true });
  await p.close();
});

test('Areas view: main map shows areas only; tap to go inside; Back; Whole tree button', async () => {
  const p = await page({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }, false);
  await p.goto(PAGE); await p.waitForSelector('.node');
  const shown = () => p.evaluate(() => [...document.querySelectorAll('#world .node')].map(g => nodes[g.dataset.id].name).sort());
  assert.deepEqual(await shown(), ['Fitness', 'Languages', 'Music']);
  assert.equal(await p.locator('#crumb').isHidden(), true);
  const id = await p.evaluate(() => Object.values(nodes).find(x => x.name === 'Music').id);
  const bx = await p.locator(`.node[data-id="${id}"] .shape`).first().boundingBox();
  await p.mouse.click(bx.x + bx.width / 2, bx.y + bx.height / 2);
  const inMusic = await shown();
  assert.ok(inMusic.includes('Chords') && inMusic.includes('Busk in Tokyo') && !inMusic.includes('Base endurance'), 'only Music inside');
  assert.match(await p.locator('#where').textContent(), /Music/);
  await p.click('#up'); assert.deepEqual(await shown(), ['Fitness', 'Languages', 'Music']);
  await p.click('#zview'); assert.ok((await shown()).length > 15, 'whole tree shows everything');
  assert.equal(await p.locator('#zview').textContent(), '🌌 Areas');
  await p.close();
});

test('hold and drag to connect; gate choice; cut with ✂; cross-gate links become a badge', async () => {
  const p = await page({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }, false);
  await p.goto(PAGE); await p.waitForSelector('.node');
  const f = n => `Object.values(nodes).find(x => x.name === ${JSON.stringify(n)})`;
  await p.evaluate(`(() => { const add = (name, area) => { const id = uid(); nodes[id] = { id, name, type: 'area', parent: null, area, notes: '' }; return id; };
    const fi = ${f('Fitness')}.id; ${f('Base endurance')}.area = add('Endurance', fi); add('Strength', fi); save(); select(fi); })()`);
  const center = async name => { const id = await p.evaluate(`${f(name)}.id`); const bx = await p.locator(`[data-id="${id}"] .shape`).first().boundingBox(); return [bx.x + bx.width / 2, bx.y + bx.height / 2]; };
  const hold = async (from, to) => { const [x, y] = await center(from), [tx, ty] = await center(to);
    await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(550); await p.mouse.move(tx, ty, { steps: 8 }); await p.mouse.up(); };
  // a node onto another node: that one now needs it
  await hold('Race-day nutrition', 'Injury prevention');
  assert.match(await p.locator('#toast').textContent(), /"Injury prevention" now needs "Race-day nutrition"/);
  assert.ok(await p.evaluate(`needs(${f('Injury prevention')}).some(q => q.name === 'Race-day nutrition')`));
  // a node already in an area onto another gate: choose
  await hold('Zone 2 training', 'Strength');
  await p.click('#toast button:has-text("Also connect")');
  assert.deepEqual(await p.evaluate(`[areaOf(${f('Zone 2 training')}).name, gatesOf(${f('Zone 2 training')}).map(g => g.name)]`), ['Endurance', ['Strength']]);
  // a quick drag still just moves the node
  const [x, y] = await center('Weekly mileage plan'); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 80, y + 40, { steps: 4 }); await p.mouse.up();
  assert.ok(await p.evaluate(`!!${f('Weekly mileage plan')}.dx`));
  // the marathon's child in another gate is a badge until the marathon is tapped
  assert.ok(await p.evaluate(`!!document.querySelector('[data-id="' + ${f('Run a marathon')}.id + '"] .badge')`));
  // tap Injury prevention: its link shows with ✂; cut it
  const [ix, iy] = await center('Injury prevention'); await p.mouse.click(ix, iy);
  const cut = await p.locator('.cut').first().boundingBox(); await p.mouse.click(cut.x + cut.width / 2, cut.y + cut.height / 2);
  assert.ok(!(await p.evaluate(`needs(${f('Injury prevention')}).some(q => q.name === 'Race-day nutrition')`)), 'cut');
  // loops are refused
  await p.evaluate(`connect(${f('Run a marathon')}, ${f('Base endurance')}.id)`);
  assert.match(await p.locator('#toast').textContent(), /loop/);
  await p.close();
});

test('tool column: add buttons change with what is tapped; type a name to add; settings and light theme', async () => {
  const p = await page({ viewport: { width: 844, height: 390 }, reducedMotion: 'reduce' }); // phone, landscape
  await p.goto(PAGE); await p.waitForSelector('.node');
  const f = n => `Object.values(nodes).find(x => x.name === ${JSON.stringify(n)})`;
  const adds = () => p.locator('#adds button').evaluateAll(bs => bs.map(b => b.dataset.add));
  assert.equal(await p.locator('#sheet').isHidden(), true, 'no panel until something is tapped');
  assert.deepEqual(await adds(), ['area', 'goal', 'skill', 'knowledge']);
  await p.evaluate(`select(${f('Fitness')}.id)`); assert.deepEqual(await adds(), ['goal', 'skill', 'knowledge']);
  await p.evaluate(`select(${f('Run a marathon')}.id)`); assert.deepEqual(await adds(), ['area', 'skill', 'knowledge']);
  await p.evaluate(`select(${f('Base endurance')}.id)`); assert.deepEqual(await adds(), ['skill', 'knowledge']);
  await p.click('[data-add="knowledge"]'); await p.fill('#adderName', 'Heart-rate zones'); await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(`${f('Heart-rate zones')}.parent === ${f('Base endurance')}.id && ${f('Heart-rate zones')}.type`), 'knowledge');
  await p.evaluate(`select(${f('Fitness')}.id)`);
  await p.click('[data-add="goal"]'); await p.fill('#adderName', 'Triathlon'); await p.click('#adder .primary');
  assert.equal(await p.evaluate(`areaOf(${f('Triathlon')}).name`), 'Fitness');
  await p.evaluate(`select(${f('Triathlon')}.id)`);
  await p.click('[data-add="area"]'); await p.fill('#adderName', 'Multisport'); await p.click('#adder .primary');
  assert.equal(await p.evaluate(`areaPath(areaOf(${f('Triathlon')}))`), 'Fitness › Multisport', 'a dream moves into its new gate');
  const box = await p.locator('#tools').boundingBox(); assert.ok(box.x + box.width <= 844 && box.height < 390, 'tool column fits a landscape phone');
  await p.click('#gear'); assert.match(await p.locator('#panel').innerText(), /SETTINGS/i);
  await p.click('[data-theme-set="light"]');
  assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'light');
  assert.equal(await p.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(244, 245, 249)');
  await p.click('#back'); assert.equal(await p.locator('#sheet').isHidden(), true);
  await p.close();
});
