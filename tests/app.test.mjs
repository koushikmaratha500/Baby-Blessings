import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import * as XLSX from "xlsx";
import { LETTERS, QUESTIONS, answerText } from "../lib/questions.ts";
import { countParticipants, tally } from "../lib/stats.ts";
import { parseSubmission } from "../lib/validate.ts";
import { buildWorkbook } from "../lib/workbook.ts";
import { loadScript } from "../scripts/fake-google.mjs";

const guest = (over = {}) => ({ id: randomUUID(), name: "Asha", relationship: "Family", answers: Array(15).fill(0), ...over });

const PROFESSION = 11;

test("there are 15 questions, and the ultimate wish comes last", () => {
  assert.equal(QUESTIONS.length, 15);
  for (const q of QUESTIONS) {
    assert.equal(new Set(q.options).size, q.options.length);
    assert.ok(q.options.length >= 2 && q.options.length <= LETTERS.length);
  }
  assert.match(QUESTIONS[10].text, /first word/);
  assert.match(QUESTIONS[PROFESSION].text, /profession/);
  assert.match(QUESTIONS[12].text, /technology/);
  assert.match(QUESTIONS[13].text, /siblings team up/);
  assert.match(QUESTIONS[14].text, /ultimate wish/);
});

test("a 12-question sheet is upgraded once, keeping every old answer with its question", () => {
  const old = ["old-id", new Date(), "Asha", "Family", ...Array.from({ length: 12 }, (_, i) => `A. old${i + 1}`)];
  const headers = ["Response ID", "Submission Timestamp", "Participant Name", "Relationship", ...Array.from({ length: 12 }, (_, i) => `Question ${i + 1}`)];
  const s = loadScript("local-secret", [headers, [...old]]);
  s.call({ action: "submit", ...parseSubmission(guest()) });
  const { responses } = s.call({ action: "list" });
  assert.equal(responses.length, 2);
  assert.deepEqual(responses[0].answers, [...old.slice(4, 14), "", "", "", "A. old11", "A. old12"]);
  assert.deepEqual(s.rows[1].slice(0, 4), old.slice(0, 4));
  assert.deepEqual([...s.rows[0]].slice(4), Array.from({ length: 15 }, (_, i) => `Question ${i + 1}`));
  assert.deepEqual(tally(responses)[PROFESSION].options.map((o) => o.votes), [1, 0, 0, 0, 0, 0, 0, 0]);
  buildWorkbook(responses);
});

test("a sheet with unfamiliar headings is left alone", () => {
  const rows = [Array(16).fill("My notes"), Array(16).fill("x")];
  const s = loadScript("local-secret", rows);
  assert.equal(s.call({ action: "submit", ...parseSubmission(guest()) }).ok, false);
  assert.deepEqual(rows, [Array(16).fill("My notes"), Array(16).fill("x")]);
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
    guest({ answers: Array(14).fill(0) }),
    guest({ answers: [...Array(14).fill(0), 4] }),
    guest({ answers: [...Array(14).fill(0), null] }),
    guest({ website: "spam" }),
  ])
    assert.ok("error" in parseSubmission(bad));
});

test("every question and option is accepted and stored in its own column", () => {
  const s = loadScript();
  const picks = (o) => QUESTIONS.map((q) => o % q.options.length);
  const most = Math.max(...QUESTIONS.map((q) => q.options.length));
  for (let o = 0; o < most; o++) {
    const res = s.call({ action: "submit", ...parseSubmission(guest({ answers: picks(o) })) });
    assert.equal(res.ok, true);
  }
  assert.equal(s.rows.length, most + 1);
  assert.equal(s.rows[0].length, 19);
  for (let o = 0; o < most; o++) picks(o).forEach((p, q) => assert.equal(s.rows[o + 1][4 + q], answerText(q, p)));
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
  assert.equal(s.rows.length, 1); // headings only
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
    s.call({ action: "submit", ...parseSubmission(guest({ name, answers: Array(15).fill(o) })) });
  const { responses } = s.call({ action: "list" });
  assert.equal(countParticipants(responses), 2);
  const [q1] = tally(responses);
  assert.deepEqual(q1.options.slice(0, 3).map((o) => o.votes), [2, 1, 0]);
  assert.deepEqual(q1.options.slice(0, 3).map((o) => o.top), [true, false, false]);
  assert.ok(tally([]).every((q) => q.options.every((o) => o.share === 0 && !o.top)));

  const wb = XLSX.read(XLSX.write(buildWorkbook(responses), { type: "buffer", bookType: "xlsx" }));
  assert.deepEqual(wb.SheetNames, ["All Responses", "Summary", "Question Analytics"]);
  const all = XLSX.utils.sheet_to_json(wb.Sheets["All Responses"], { header: 1 });
  assert.equal(all.length, 4);
  assert.equal(all[0].length, 19);
  assert.deepEqual(all[3].slice(4), responses[2].answers);
  const analytics = XLSX.utils.sheet_to_json(wb.Sheets["Question Analytics"], { header: 1 });
  assert.equal(analytics.length, 1 + QUESTIONS.flatMap((q) => q.options).length);
  assert.equal(analytics[1][2], 2);
  assert.equal(wb.Sheets["Question Analytics"].D2.w, "66.7%");
  buildWorkbook([]); // An empty event still exports.
});
