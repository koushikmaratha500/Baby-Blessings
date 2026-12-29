import Quiz from "@/components/Quiz";
import { callSheet } from "@/lib/sheet";

// Served from cache so guests never wait on Google. The admin toggle refreshes it immediately.
export const revalidate = 300;

export default async function Home() {
  // If Google can't be reached, keep the secret. Each submission gets the live setting anyway.
  const surprise = await callSheet("settings").then((s) => s.surprise, () => true);
  return <Quiz surprise={surprise} />;
}
