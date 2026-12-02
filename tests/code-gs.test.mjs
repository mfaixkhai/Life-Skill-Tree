// Runs apps-script/Code.gs against a fake Google Sheet to check big saves split across cells and load back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function load() {
  const rows = [];
  const sheet = {
    appendRow: r => rows.push(r), setFrozenRows() {},
    getLastRow: () => rows.length, getLastColumn: () => Math.max(...rows.map(r => r.length)),
    getRange: (r, c, nr, nc) => ({
      setNumberFormat() { return this; },
      setValues: v => { rows[r - 1] = rows[r - 1] || []; v[0].forEach((x, i) => rows[r - 1][c - 1 + i] = x); },
      getValues: () => [Array.from({ length: nc }, (_, i) => rows[r - 1][c - 1 + i] ?? '')],
    }),
  };
  const ctx = {
    SpreadsheetApp: { getActive: () => ({ getSheetByName: () => rows.length ? sheet : null, insertSheet: () => sheet }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'k' }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }), MimeType: { JSON: 1 } },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8'), ctx);
  return { ctx, rows };
}

test('big tree with a picture is split across cells and read back whole', () => {
  const { ctx, rows } = load();
  const tree = { a: { id: 'a', name: 'Swim', img: 'data:image/jpeg;base64,' + 'x'.repeat(120000) } };
  const res = ctx.doPost({ postData: { contents: JSON.stringify({ key: 'k', savedAt: 5, tree, profile: { name: 'Faiq' } }) } });
  assert.equal(res.ok, true);
  assert.ok(rows[1].length >= 5, 'data spread over several cells');
  assert.ok(rows[1].slice(2).every(c => String(c).length <= 45000), 'no cell over the limit');
  const got = ctx.doGet({ parameter: { key: 'k' } });
  assert.deepEqual([got.savedAt, got.tree, got.profile], [5, tree, { name: 'Faiq' }]);
});

test('old one-cell saves still load; wrong key refused', () => {
  const { ctx, rows } = load();
  ctx.doPost({ postData: { contents: JSON.stringify({ key: 'k', savedAt: 1, tree: {} }) } }); // creates the header row
  rows.push([new Date(), 7, JSON.stringify({ b: { id: 'b', name: 'Old' } })]);
  assert.deepEqual(ctx.doGet({ parameter: { key: 'k' } }).tree, { b: { id: 'b', name: 'Old' } });
  assert.equal(ctx.doGet({ parameter: { key: 'nope' } }).ok, false);
});
