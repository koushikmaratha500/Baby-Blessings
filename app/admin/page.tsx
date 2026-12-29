import type { Metadata } from "next";
import Dashboard from "@/components/Dashboard";
import Login from "@/components/Login";
import { isAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Baby Blessings admin", robots: { index: false, follow: false } };

export default async function Admin() {
  return (await isAdmin()) ? <Dashboard siteUrl={process.env.NEXT_PUBLIC_SITE_URL ?? ""} /> : <Login />;
}
