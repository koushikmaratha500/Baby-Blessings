import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "bb_admin";
const HOURS = 12;

const sha = (s: string) => createHash("sha256").update(s).digest();
const sign = (value: string) =>
  createHmac("sha256", `${process.env.ADMIN_PASSWORD}:${process.env.APPS_SCRIPT_SECRET}`).update(value).digest("hex");

export const passwordMatches = (input: unknown) =>
  typeof input === "string" &&
  !!process.env.ADMIN_PASSWORD &&
  timingSafeEqual(sha(input), sha(process.env.ADMIN_PASSWORD));

export async function startSession() {
  const expires = String(Date.now() + HOURS * 3600_000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: HOURS * 3600,
  });
}

export const endSession = async () => (await cookies()).delete(COOKIE);

export async function isAdmin() {
  if (!process.env.ADMIN_PASSWORD) return false;
  const [expires, mac] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return !!mac && Number(expires) > Date.now() && timingSafeEqual(sha(mac), sha(sign(expires)));
}
