import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import * as XLSX from "xlsx";
import { QUESTIONS, answerText } from "../lib/questions.ts";
import { countParticipants, tally } from "../lib/stats.ts";
import { parseSubmission } from "../lib/validate.ts";
import { buildWorkbook } from "../lib/workbook.ts";
import { loadScript } from "../scripts/fake-google.mjs";

const guest = (over = {}) => ({ id: randomUUID(), name: "Asha", relationship: "Family", answers: Array(12).fill(0), ...over });

test("there are 12 questions with four distinct options", () => {
  assert.equal(QUESTIONS.length, 12);
  for (const q of QUESTIONS) assert.equal(new Set(q.options).size, 4);
});

test("bad submissions are rejected before reaching Google", () => {
  assert.ok(!("error" in parseSubmission(guest())));
  assert.equal(parseSubmission(guest({ name: "  Ravi \n K " })).name, "Ravi K");
  for (const bad of [
    null,
    guest({ id: "x" }),
    guest({ name: "   " }),
    guest({ name: "a".repeat(81) }),
    guest({ relationship: "Boss" }),
    guest({ answers: Array(11).fill(0) }),
    guest({ answers: [...Array(11).fill(0), 4] }),
    guest({ answers: [...Array(11).fill(0), null] }),
    guest({ website: "spam" }),
  ])
    assert.ok("error" in parseSubmission(bad));
});

test("every question and option is accepted and stored in its own column", () => {
  const s = loadScript();
  for (let o = 0; o < 4; o++) {
    const res = s.call({ action: "submit", ...parseSubmission(guest({ answers: Array(12).fill(o) })) });
    assert.equal(res.ok, true);
  }
  assert.equal(s.rows.length, 5);
  assert.equal(s.rows[0].length, 16);
  for (let o = 0; o < 4; o++) for (let q = 0; q < 12; q++) assert.equal(s.rows[o + 1][4 + q], answerText(q, o));
});

test("a retry with the same ID does not add a second row", () => {
  const s = loadScript();
  const sub = parseSubmission(guest());
  assert.equal(s.call({ action: "submit", ...sub }).duplicate, false);
  assert.equal(s.call({ action: "submit", ...sub }).duplicate, true);
  assert.equal(s.rows.length, 2);
});

test("Apps Script rejects a wrong secret, broken JSON and incomplete data", () => {
  const s = loadScript();
  const sub = parseSubmission(guest());
  assert.equal(s.call({ action: "list", secret: "nope" }).error, "Unauthorized");
  assert.equal(JSON.parse(s.post("{")).error, "Invalid JSON");
  assert.equal(JSON.parse(s.post("null")).error, "Unauthorized");
  assert.equal(s.call({ action: "submit", ...sub, answers: sub.answers.slice(1) }).ok, false);
  assert.equal(s.call({ action: "submit", ...sub, name: "" }).ok, false);
  assert.equal(s.rows.length, 0);
});

test("names that look like formulas are escaped, and come back intact", () => {
  const s = loadScript();
  s.call({ action: "submit", ...parseSubmission(guest({ name: "=1+1" })) });
  assert.equal(s.call({ action: "list" }).responses[0].name, "=1+1");
});

test("the surprise is on by default and can be switched", () => {
  const s = loadScript();
  assert.equal(s.call({ action: "settings" }).surprise, true);
  s.call({ action: "setSurprise", surprise: false });
  assert.equal(s.call({ action: "submit", ...parseSubmission(guest()) }).surprise, false);
});

test("statistics and the Excel file match the responses", () => {
  const s = loadScript();
  for (const [name, o] of [["Asha", 0], ["asha ", 0], ["Ravi", 1]])
    s.call({ action: "submit", ...parseSubmission(guest({ name, answers: Array(12).fill(o) })) });
  const { responses } = s.call({ action: "list" });
  assert.equal(countParticipants(responses), 2);
  const [q1] = tally(responses);
  assert.deepEqual(q1.options.map((o) => o.votes), [2, 1, 0, 0]);
  assert.deepEqual(q1.options.map((o) => o.top), [true, false, false, false]);
  assert.ok(tally([]).every((q) => q.options.every((o) => o.share === 0 && !o.top)));

  const wb = XLSX.read(XLSX.write(buildWorkbook(responses), { type: "buffer", bookType: "xlsx" }));
  assert.deepEqual(wb.SheetNames, ["All Responses", "Summary", "Question Analytics"]);
  const all = XLSX.utils.sheet_to_json(wb.Sheets["All Responses"], { header: 1 });
  assert.equal(all.length, 4);
  assert.equal(all[0].length, 16);
  assert.deepEqual(all[3].slice(4), responses[2].answers);
  const analytics = XLSX.utils.sheet_to_json(wb.Sheets["Question Analytics"], { header: 1 });
  assert.equal(analytics.length, 1 + 48);
  assert.equal(analytics[1][2], 2);
  assert.equal(wb.Sheets["Question Analytics"].D2.w, "66.7%");
  buildWorkbook([]); // An empty event still exports.
});
