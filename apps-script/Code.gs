// Google Apps Script backend for syncing the skill tree between devices.
// Paste into Extensions > Apps Script of a Google Sheet. Needs the TREE_KEY script property.
// Every save appends a row; the newest row is the current tree, older rows are history.
const SHEET = 'Trees';

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET);
    sh.appendRow(['Time', 'Saved at (ms)', 'Tree JSON']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function keyOk_(key) {
  const k = PropertiesService.getScriptProperties().getProperty('TREE_KEY');
  return Boolean(k) && key === k;
}

// Returns the newest saved tree
function doGet(e) {
  if (!keyOk_(e.parameter.key)) return json_({ ok: false, error: 'Wrong sync key' });
  const sh = sheet_(), last = sh.getLastRow();
  if (last < 2) return json_({ ok: true, tree: null, savedAt: 0 });
  const v = sh.getRange(last, 1, 1, 3).getValues()[0];
  return json_({ ok: true, savedAt: Number(v[1]), tree: JSON.parse(v[2]) });
}

// Saves the whole tree as a new row
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (!keyOk_(d.key)) return json_({ ok: false, error: 'Wrong sync key' });
    if (!d.tree || typeof d.tree !== 'object') throw new Error('No tree sent');
    const j = JSON.stringify(d.tree);
    if (j.length > 49000) throw new Error('Tree is too big for one Sheet cell (about 49,000 characters)');
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet_().appendRow([new Date(), Number(d.savedAt) || Date.now(), j]);
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
