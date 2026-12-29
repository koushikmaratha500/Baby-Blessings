import { overLimit } from "@/lib/rate-limit";
import { callSheet } from "@/lib/sheet";
import { parseSubmission } from "@/lib/validate";

export async function POST(req: Request) {
  // High on purpose: every guest at the party may share one Wi-Fi address.
  if (overLimit(req, "submit", 90))
    return Response.json({ error: "Lots of blessings arriving at once. Wait a minute, then try again." }, { status: 429 });

  const raw = await req.text();
  if (raw.length > 4000) return Response.json({ error: "Submission too large." }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Invalid submission." }, { status: 400 });
  }
  const submission = parseSubmission(body);
  if ("error" in submission) return Response.json(submission, { status: 400 });

  try {
    const { surprise } = await callSheet("submit", submission);
    return Response.json({ ok: true, surprise });
  } catch (e) {
    console.error("Submission failed:", e);
    return Response.json({ error: "We couldn't save your blessings yet. Your answers are safe, so tap to try again." }, { status: 502 });
  }
}
