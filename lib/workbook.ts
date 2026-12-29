import * as XLSX from "xlsx";
import { LETTERS, QUESTIONS } from "./questions.ts";
import { countParticipants, formatTime, tally, type GuestResponse } from "./stats.ts";

type Cell = string | number | null;

function sheet(rows: Cell[][], widths: number[], percentColumn?: number, headerRow = 0) {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = widths.map((wch) => ({ wch }));
  const last = XLSX.utils.encode_cell({ r: rows.length - 1, c: widths.length - 1 });
  ws["!autofilter"] = { ref: `${XLSX.utils.encode_cell({ r: headerRow, c: 0 })}:${last}` };
  if (percentColumn !== undefined)
    rows.forEach((_, r) => {
      const cell = ws[XLSX.utils.encode_cell({ r, c: percentColumn })];
      if (cell?.t === "n") cell.z = "0.0%";
    });
  return ws;
}

export function buildWorkbook(responses: GuestResponse[]) {
  const stats = tally(responses);
  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    wb,
    sheet(
      [
        [
          "Response ID",
          "Submission Timestamp",
          "Participant Name",
          "Relationship",
          ...QUESTIONS.map((q, i) => `Question ${i + 1}: ${q.text}`),
        ],
        ...responses.map((r) => [
          r.id,
          formatTime(r.timestamp),
          r.name,
          r.relationship,
          ...QUESTIONS.map((_, i) => r.answers[i] ?? ""),
        ]),
      ],
      [38, 24, 26, 14, ...QUESTIONS.map(() => 42)],
    ),
    "All Responses",
  );

  // One row per question, with a count and a percentage column for each option. Options a question lacks stay blank.
  const summary: Cell[][] = [
    ["Total participants", countParticipants(responses)],
    ["Total submissions", responses.length],
    [],
    ["Question", ...LETTERS.flatMap((l) => [`${l} votes`, `${l} %`]), "Most popular answer"],
    ...stats.map((q, i) => [
      `${i + 1}. ${q.text}`,
      ...LETTERS.flatMap((_, oi) => [q.options[oi]?.votes ?? null, q.options[oi]?.share ?? null]),
      q.options.filter((o) => o.top).map((o) => o.label).join(" / "),
    ]),
  ];
  const summarySheet = sheet(summary, [54, ...LETTERS.flatMap(() => [9, 9]), 48], undefined, 3);
  for (let r = 4; r < summary.length; r++)
    LETTERS.forEach((_, oi) => {
      const cell = summarySheet[XLSX.utils.encode_cell({ r, c: 2 + oi * 2 })];
      if (cell) cell.z = "0.0%";
    });
  XLSX.utils.book_append_sheet(wb, summarySheet, "Summary");

  XLSX.utils.book_append_sheet(
    wb,
    sheet(
      [
        ["Question", "Answer Option", "Votes", "Percentage"],
        ...stats.flatMap((q, i) =>
          q.options.map((o, oi): Cell[] => [`${i + 1}. ${q.text}`, `${LETTERS[oi]}. ${o.label}`, o.votes, o.share]),
        ),
      ],
      [54, 44, 9, 12],
      3,
    ),
    "Question Analytics",
  );
  return wb;
}

export const downloadWorkbook = (responses: GuestResponse[]) =>
  XLSX.writeFile(buildWorkbook(responses), `baby-blessings-${new Date().toISOString().slice(0, 10)}.xlsx`);
