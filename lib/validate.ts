import { QUESTIONS, RELATIONSHIPS, answerText } from "./questions.ts";

export type Submission = {
  id: string;
  name: string;
  relationship: string;
  answers: string[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Turns an untrusted request body into a clean submission, or an error message. */
export function parseSubmission(body: unknown): Submission | { error: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  // Honeypot: real guests never see or fill this field.
  if (b.website) return { error: "Submission rejected." };
  if (typeof b.id !== "string" || !UUID.test(b.id)) return { error: "Invalid submission ID." };
  if (typeof b.name !== "string") return { error: "Please enter your name." };
  const name = b.name.replace(/[\p{Cc}\s]+/gu, " ").trim();
  if (!name || name.length > 80) return { error: "Please enter a name of up to 80 characters." };
  const relationship = b.relationship || "";
  if (relationship !== "" && !RELATIONSHIPS.includes(relationship as never))
    return { error: "Invalid relationship." };
  const picks = b.answers;
  if (
    !Array.isArray(picks) ||
    picks.length !== QUESTIONS.length ||
    !picks.every((p, q) => Number.isInteger(p) && p >= 0 && p < QUESTIONS[q].options.length)
  )
    return { error: `Please answer all ${QUESTIONS.length} questions.` };
  return {
    id: b.id.toLowerCase(),
    name,
    relationship: relationship as string,
    answers: picks.map((p, q) => answerText(q, p)),
  };
}
