import { endSession, passwordMatches, startSession } from "@/lib/auth";
import { overLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  if (overLimit(req, "login", 8))
    return Response.json({ error: "Too many attempts. Wait a minute, then try again." }, { status: 429 });
  if (!process.env.ADMIN_PASSWORD)
    return Response.json({ error: "ADMIN_PASSWORD is not set on the server." }, { status: 500 });
  const { password } = await req.json().catch(() => ({}));
  if (!passwordMatches(password)) return Response.json({ error: "That password isn't right." }, { status: 401 });
  await startSession();
  return Response.json({ ok: true });
}

export async function DELETE() {
  await endSession();
  return Response.json({ ok: true });
}
