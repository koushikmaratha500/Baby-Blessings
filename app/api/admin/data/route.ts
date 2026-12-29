import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { callSheet } from "@/lib/sheet";

const denied = () => Response.json({ error: "Please sign in again." }, { status: 401 });
const failed = (e: unknown) => {
  console.error("Admin request failed:", e);
  return Response.json({ error: `Couldn't reach Google Sheets. ${(e as Error).message}` }, { status: 502 });
};

export async function GET() {
  if (!(await isAdmin())) return denied();
  try {
    const { responses, surprise } = await callSheet("list");
    return Response.json({ responses, surprise }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return failed(e);
  }
}

/** Turns the surprise announcement on or off. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return denied();
  const { surprise } = await req.json().catch(() => ({}));
  if (typeof surprise !== "boolean") return Response.json({ error: "Invalid setting." }, { status: 400 });
  try {
    const saved = await callSheet("setSurprise", { surprise });
    revalidatePath("/");
    return Response.json({ surprise: saved.surprise });
  } catch (e) {
    return failed(e);
  }
}
