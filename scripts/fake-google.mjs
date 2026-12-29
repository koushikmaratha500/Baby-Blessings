// Runs the real apps-script/Code.gs against an in-memory spreadsheet.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Like Sheets: a leading apostrophe marks text and is not kept, and an unescaped "=" becomes a formula.
const asCell = (x) => (typeof x !== "string" ? x : x.startsWith("=") ? "#FORMULA" : x.replace(/^'/, ""));

export function loadScript(secret = "local-secret", initialRows = []) {
  const rows = initialRows;
  const props = new Map([["SECRET", secret]]);
  const range = (r, c, h = 1, w = 1) => ({
    getValue: () => rows[r - 1]?.[c - 1] ?? "",
    getValues: () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => rows[r - 1 + i]?.[c - 1 + j] ?? "")),
      setValues(values) {
      values.forEach((v, i) => (rows[r - 1 + i] = v.map(asCell)));
      return this;
    },
    setFontWeight() { return this; },
    setNumberFormat() { return this; },
  });
  const sheet = { getLastRow: () => rows.length, getRange: range, setFrozenRows() {},
    insertColumnsAfter: (after, n) => rows.forEach((row) => row.splice(after, 0, ...Array(n).fill(""))),
  };
  let created = initialRows.length > 0;
  const book = {
    getId: () => "fake",
    getSheetByName: () => (created ? sheet : null),
    insertSheet: () => ((created = true), sheet),
  };
  const context = vm.createContext({
    console,
    SpreadsheetApp: { getActiveSpreadsheet: () => book, openById: () => book, flush() {} },
    PropertiesService: {
      getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }),
    },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: { getUuid: randomUUID },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: (text) => ({ text, setMimeType() { return this; } }),
    },
  });
  vm.runInContext(readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8"), context);
  const post = (contents) => context.doPost({ postData: { contents } }).text;
  return { rows, post, call: (body) => JSON.parse(post(JSON.stringify({ secret, ...body }))) };
}
