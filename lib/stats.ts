import { LETTERS, QUESTIONS } from "./questions.ts";

export type GuestResponse = {
  id: string;
  timestamp: string;
  name: string;
  relationship: string;
  answers: string[];
};

export type OptionTally = { label: string; votes: number; share: number; top: boolean };

/** Votes per option for every question. Matches on the letter so edits to wording in the sheet still count. */
export function tally(responses: GuestResponse[]): { text: string; options: OptionTally[] }[] {
  return QUESTIONS.map((q, qi) => {
    const votes = q.options.map((_, oi) => responses.filter((r) => r.answers[qi]?.startsWith(`${LETTERS[oi]}.`)).length);
    const total = votes.reduce((a, b) => a + b, 0);
    const max = Math.max(...votes);
    return {
      text: q.text,
      options: q.options.map((label, oi) => ({
        label,
        votes: votes[oi],
        share: total ? votes[oi] / total : 0,
        top: max > 0 && votes[oi] === max,
      })),
    };
  });
}

/** Distinct people: the same name submitted twice counts once. */
export const countParticipants = (responses: GuestResponse[]) =>
  new Set(responses.map((r) => r.name.trim().toLowerCase())).size;

export function byRelationship(responses: GuestResponse[]) {
  const counts = new Map<string, number>();
  for (const r of responses) {
    const key = r.relationship || "Not given";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

export const formatTime = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
};
