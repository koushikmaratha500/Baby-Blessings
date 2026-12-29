// shortcut: counts live in one server instance's memory, move to the Vercel Firewall if real abuse appears.
const hits = new Map<string, { count: number; resetAt: number }>();

/** True when this caller has gone over `max` requests in the current minute. */
export function overLimit(req: Request, bucket: string, max: number) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const key = `${bucket}:${ip}`;
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  return ++entry.count > max;
}
