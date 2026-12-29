import type { GuestResponse } from "./stats.ts";
import type { Submission } from "./validate.ts";

type Results = {
  submit: { surprise: boolean };
  settings: { surprise: boolean };
  setSurprise: { surprise: boolean };
  list: { surprise: boolean; responses: GuestResponse[] };
};

/** Server-only call to the Apps Script web app. Throws unless Google confirms success. */
export async function callSheet<A extends keyof Results>(
  action: A,
  payload: Partial<Submission> | { surprise?: boolean } = {},
): Promise<Results[A]> {
  const url = process.env.APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;
  if (!url || !secret) throw new Error("APPS_SCRIPT_URL or APPS_SCRIPT_SECRET is not set");
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, action, secret }),
    signal: AbortSignal.timeout(30_000),
  });
  // Apps Script always answers 200, and sends an HTML page when the deployment is misconfigured.
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Apps Script did not return JSON (HTTP ${res.status}). Check the deployment access setting.`);
  }
  if (!data.ok) throw new Error(`Apps Script: ${data.error}`);
  return data;
}
