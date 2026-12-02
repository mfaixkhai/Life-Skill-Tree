// Google Apps Script backend for syncing the skill tree between devices.
// Paste into Extensions > Apps Script of a Google Sheet. Needs the TREE_KEY script property.
// Every save appends a row; the newest row is the current tree, older rows are history.
// A save is split across cells (one cell holds at most 50,000 characters), so pictures fit.
const SHEET = 'Trees';
const CHUNK = 45000;

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET);
    sh.appendRow(['Time', 'Saved at (ms)', 'Data (continues in the next columns)']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function keyOk_(key) {
  const k = PropertiesService.getScriptProperties().getProperty('TREE_KEY');
  return Boolean(k) && key === k;
}

// Returns the newest saved tree and profile
function doGet(e) {
  if (!keyOk_(e.parameter.key)) return json_({ ok: false, error: 'Wrong sync key' });
  const sh = sheet_(), last = sh.getLastRow();
  if (last < 2) return json_({ ok: true, tree: null, savedAt: 0 });
  const v = sh.getRange(last, 1, 1, Math.max(3, sh.getLastColumn())).getValues()[0];
  const o = JSON.parse(v.slice(2).join(''));
  // Older saves hold only the tree; newer ones are { v: 2, tree, profile }
  return o && o.v === 2
    ? json_({ ok: true, savedAt: Number(v[1]), tree: o.tree, profile: o.profile || null })
    : json_({ ok: true, savedAt: Number(v[1]), tree: o });
}

// Saves the whole tree (and profile) as a new row
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (!keyOk_(d.key)) return json_({ ok: false, error: 'Wrong sync key' });
    if (!d.tree || typeof d.tree !== 'object') throw new Error('No tree sent');
    const j = JSON.stringify({ v: 2, tree: d.tree, profile: d.profile || null });
    if (j.length > CHUNK * 100) throw new Error('Tree is too big to save (over 4.5 million characters). Remove some pictures.');
    const parts = [];
    for (let i = 0; i < j.length; i += CHUNK) parts.push(j.slice(i, i + CHUNK));
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sh = sheet_(), r = sh.getLastRow() + 1;
      sh.getRange(r, 3, 1, parts.length).setNumberFormat('@'); // keep the data as plain text
      sh.getRange(r, 1, 1, parts.length + 2).setValues([[new Date(), Number(d.savedAt) || Date.now()].concat(parts)]);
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
