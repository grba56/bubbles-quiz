/** @OnlyCurrentDoc */
/**
 * BUBBLES pilot: receives quiz answers and writes them to this Google Sheet.
 * One row per person (session). The row is updated as they answer, so people
 * who stop halfway still show up, with status "started".
 *
 * Setup: Extensions > Apps Script, paste this file, Deploy > New deployment >
 * Web app, Execute as: Me, Who has access: Anyone. Copy the web app URL into
 * ENDPOINT in index.html.
 */

const ORDER = ['K11','S4','C1','K2','S2','K1','S8','C2','K5','S6','K4','S9','C3','K6','S12','K14','S11','K13','C4','K8'];

const HEAD = ['session_id','started_at','updated_at','status','answered','src','version','device','duration_sec']
  .concat(ORDER)
  .concat(['social','cultural','civic','country','age','feels_like_me','feedback']);

// For the Key sheet: axis and situation of each question
const KEY = {
  K11:['cultural','Cooking a well-known dish'], S4:['social','What children learn'], C1:['civic','Talking with family or friends who disagree'],
  K2:['cultural','A big decision'], S2:['social','Hiring'], K1:['cultural','Wedding'], S8:['social','Clinic waiting list'],
  C2:['civic','Talking with people you know less well'], K5:['cultural',"Children's manners"], S6:['social','Who to help first'],
  K4:['cultural','Holidays'], S9:['social','Extra money'], C3:['civic','Fixing a shared problem with others'],
  K6:['cultural','New ways at work'], S12:['social','A good place to rent'], K14:['cultural','How a language changes'],
  S11:['social',"A friend's argument"], K13:['cultural','Learning a hands-on skill'], C4:['civic','Telling whoever is responsible'],
  K8:['cultural',"A child's name"]
};

function doGet() {
  return ContentService.createTextOutput('BUBBLES endpoint is running.');
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (!/^s[a-z0-9]{6,30}$/.test(String(d.session_id))) return out('bad id');
    const sh = sheet_();
    const now = new Date();
    const last = sh.getLastRow();
    const ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(r => r[0]) : [];
    const found = ids.indexOf(d.session_id);
    const rowNum = found < 0 ? last + 1 : found + 2;
    const row = found < 0 ? HEAD.map(() => '') : sh.getRange(rowNum, 1, 1, HEAD.length).getValues()[0];

    const set = (k, v) => { const i = HEAD.indexOf(k); if (i >= 0) row[i] = v; };
    if (found < 0) { set('session_id', d.session_id); set('started_at', now); }
    set('updated_at', now);
    // Never move a finished row back to "started"
    if (row[HEAD.indexOf('status')] !== 'completed') set('status', d.status === 'completed' ? 'completed' : 'started');
    set('answered', num_(d.last_q));
    set('src', txt_(d.src, 40));
    set('version', txt_(d.version, 40));
    set('device', d.device === 'mobile' ? 'mobile' : 'desktop');
    set('duration_sec', num_(d.duration_sec));
    ORDER.forEach(id => { const v = d.items && d.items[id]; set(id, v === '' || v == null ? '' : num_(v)); });
    ['social','cultural','civic'].forEach(k => set(k, num_(d[k])));
    if (d.country) set('country', txt_(d.country, 60));
    if (d.age) set('age', txt_(d.age, 30));
    if (d.feels_like_me) set('feels_like_me', txt_(d.feels_like_me, 10));
    if (d.feedback) set('feedback', txt_(d.feedback, 1500));

    sh.getRange(rowNum, 1, 1, HEAD.length).setValues([row]);
    return out('ok');
  } catch (err) {
    return out('error');
  } finally {
    lock.releaseLock();
  }
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('Responses');
  if (!sh) {
    sh = ss.insertSheet('Responses');
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
    keySheet_(ss);
  }
  return sh;
}

function keySheet_(ss) {
  if (ss.getSheetByName('Key')) return;
  const k = ss.insertSheet('Key');
  const rows = [['Column','Axis','Situation','Meaning']];
  ORDER.forEach(id => rows.push([id, KEY[id][0], KEY[id][1], 'Score toward the +1 pole: -1, -0.33, 0.33 or 1. Empty = not answered']));
  rows.push(['social','social','','Average: -1 family and friends come first, +1 a stranger counts as much as a friend']);
  rows.push(['cultural','cultural','','Average: -1 what has worked for generations, +1 what makes sense to us now']);
  rows.push(['civic','civic','','Average: -1 quiet, +1 active (never = -1, once = -0.33, a few times = 0.33, often = 1)']);
  rows.push(['status','','','started = opened the quiz; completed = reached the result']);
  rows.push(['src','','','Where the person came from: the ?src= part of the link, e.g. ?src=debate']);
  k.getRange(1, 1, rows.length, 4).setValues(rows);
  k.getRange(1, 1, 1, 4).setFontWeight('bold');
}

// Run once by hand to create the sheets before the first answer
function setup() { sheet_(); }

function num_(v) { const n = Number(v); return isFinite(n) ? n : ''; }
// Text is stored as plain text: a leading = + - @ (or tab / line break) would otherwise run as a formula
function txt_(v, max) { let s = String(v == null ? '' : v).slice(0, max); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return s; }
function out(s) { return ContentService.createTextOutput(s); }
