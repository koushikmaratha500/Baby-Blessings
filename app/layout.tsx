import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito" });
const baloo = Baloo_2({ subsets: ["latin"], variable: "--font-baloo" });

export const metadata: Metadata = {
  title: "Baby Blessings",
  // Neutral on purpose: link previews must not spoil the surprise.
  description: "Answer 12 playful questions and send your blessings to our family.",
};

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#fffdf8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${nunito.variable} ${baloo.variable}`}>
      <body>
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
