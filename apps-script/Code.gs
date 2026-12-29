/**
 * Baby Blessings: Google Sheets storage.
 *
 * Setup: paste this file into Extensions > Apps Script of your spreadsheet,
 * run setup() once, then deploy as a web app. See docs/SETUP.md.
 */

var SHEET_NAME = 'Responses';
var MAX_ROWS = 5000; // Stops a runaway script from filling the spreadsheet.
var HEADERS = ['Response ID', 'Submission Timestamp', 'Participant Name', 'Relationship'];
var QUESTION_COUNT = 15;
for (var n = 1; n <= QUESTION_COUNT; n++) HEADERS.push('Question ' + n);

/** Run once from the editor. Creates the sheet and a secret, and logs the secret. */
function setup() {
  var props = PropertiesService.getScriptProperties();
  // Remembered so the web app always writes to this spreadsheet.
  props.setProperty('SPREADSHEET_ID', SpreadsheetApp.getActiveSpreadsheet().getId());
  if (!props.getProperty('SECRET')) {
    props.setProperty('SECRET', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  }
  getSheet_();
  console.log('APPS_SCRIPT_SECRET = ' + props.getProperty('SECRET'));
}

function doGet() {
  return json_({ ok: true, service: 'Baby Blessings' });
}

function doPost(e) {
  try {
    if (!e || !e.postData || e.postData.contents.length > 8000) return fail_('Invalid payload');
    var body;
    try {
      body = JSON.parse(e.postData.contents);
    } catch (err) {
      return fail_('Invalid JSON');
    }
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret) return fail_('Run setup() first');
    if (!body || body.secret !== secret) return fail_('Unauthorized');

    upgradeSheet_();

    switch (body.action) {
      case 'submit': return submit_(body);
      case 'list': return json_({ ok: true, surprise: getSurprise_(), responses: list_() });
      case 'settings': return json_({ ok: true, surprise: getSurprise_() });
      case 'setSurprise':
        if (typeof body.surprise !== 'boolean') return fail_('Invalid setting');
        PropertiesService.getScriptProperties().setProperty('SURPRISE', String(body.surprise));
        return json_({ ok: true, surprise: body.surprise });
      default: return fail_('Unknown action');
    }
  } catch (err) {
    console.error(err);
    return fail_('Server error: ' + err.message);
  }
}

function submit_(body) {
  var error = validate_(body);
  if (error) return fail_(error);

  // One writer at a time, so simultaneous guests can't overwrite each other or slip past the duplicate check.
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return fail_('Busy, please retry');
  try {
    var sheet = getSheet_();
    var lastRow = sheet.getLastRow();
    if (lastRow > MAX_ROWS) return fail_('Response limit reached');
    var ids = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, 1).getValues() : [];
    var duplicate = ids.some(function (row) { return row[0] === body.id; });
    // A retry after a lost reply: the first copy is already saved, so report success without a second row.
    if (!duplicate) {
      var row = [body.id, new Date(), body.name.trim(), body.relationship || ''].concat(body.answers).map(safeCell_);
      sheet.getRange(lastRow + 1, 1, 1, row.length).setValues([row]);
      SpreadsheetApp.flush();
    }
    return json_({ ok: true, id: body.id, duplicate: duplicate, surprise: getSurprise_() });
  } finally {
    lock.releaseLock();
  }
}

function validate_(b) {
  if (typeof b.id !== 'string' || !/^[0-9a-f-]{36}$/.test(b.id)) return 'Invalid response ID';
  if (typeof b.name !== 'string' || !b.name.trim() || b.name.length > 80) return 'Invalid name';
  if (['', 'Family', 'Friend', 'Colleague', 'Other'].indexOf(b.relationship || '') < 0) return 'Invalid relationship';
  if (!Array.isArray(b.answers) || b.answers.length !== QUESTION_COUNT) return 'All ' + QUESTION_COUNT + ' answers are required';
  var valid = b.answers.every(function (a) {
    return typeof a === 'string' && a.length <= 120 && /^[A-Z]\. \S/.test(a);
  });
  return valid ? null : 'Invalid answer';
}

/** A leading apostrophe makes Sheets store text such as "=IMPORTXML(...)" as text, not as a formula. */
function safeCell_(value) {
  return typeof value === 'string' && /^[=+\-@']/.test(value) ? "'" + value : value;
}

function list_() {
  var sheet = getSheet_();
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  return sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues()
    .filter(function (r) { return r[0] !== ''; })
    .map(function (r) {
      return {
        id: String(r[0]),
        timestamp: r[1] && r[1].toISOString ? r[1].toISOString() : String(r[1]),
        name: String(r[2]),
        relationship: String(r[3]),
        answers: r.slice(4).map(String)
      };
    });
}

/** The surprise is on until the organizer turns it off. */
function getSurprise_() {
  return PropertiesService.getScriptProperties().getProperty('SURPRISE') !== 'false';
}

/**
 * Moves a 12-question sheet to 15 questions without touching any answer. Three new questions sit before the
 * old 11 and 12, so blank columns go in after Question 10 and the old answers shift right with their questions.
 */
function upgradeSheet_() {
  var sheet = getSheet_();
  if (sheet.getRange(1, HEADERS.length).getValue() === 'Question 15') return;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Busy, please retry');
  try {
    // Another request may have finished the upgrade while this one waited.
    if (sheet.getRange(1, HEADERS.length).getValue() === 'Question 15') return;
    if (sheet.getRange(1, 16).getValue() !== 'Question 12') {
      throw new Error('Unexpected column headings in "' + SHEET_NAME + '". Nothing was changed.');
    }
    sheet.insertColumnsAfter(14, 3);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

function getSheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  var book = SpreadsheetApp.openById(id);
  var sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.getRange('B2:B').setNumberFormat('dd mmm yyyy, h:mm am/pm');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function fail_(message) {
  return json_({ ok: false, error: message });
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
