"use client";

import { Download, Printer } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FAMILY } from "@/lib/family";
import { QUESTIONS } from "@/lib/questions";
import BearScene from "./BearScene";

export default function QrPanel({ siteUrl }: { siteUrl: string }) {
  const url = `${(siteUrl || window.location.origin).replace(/\/+$/, "")}/`;
  const local = /\/\/(localhost|127\.|192\.168\.|10\.)/.test(url);
  const [png, setPng] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    // 1600px prints sharply at A4; level Q still scans when a print is creased or smudged.
    QRCode.toDataURL(url, { width: 1600, margin: 4, errorCorrectionLevel: "Q", color: { dark: "#1f2937", light: "#ffffff" } }).then(
      setPng,
      () => setError("Couldn't create a QR code. Check NEXT_PUBLIC_SITE_URL."),
    );
  }, [url]);

  return (
    <section className="rounded-3xl bg-white p-5">
      <h2 className="text-2xl">Event QR code</h2>
      <p className="mt-1 wrap-anywhere">
        Opens <strong>{url}</strong>
      </p>
      {local && (
        <p className="mt-3 rounded-2xl bg-butter px-4 py-3 font-semibold">
          This address only works on your own network. Create the final QR code from your live website.
        </p>
      )}
      {error && <p role="alert" className="mt-3 font-semibold text-clay">{error}</p>}
      {png && (
        <>
          <img src={png} alt={`QR code for ${url}`} width={260} height={260} className="mx-auto my-3" />
          <div className="flex flex-wrap gap-3">
            <a href={png} download="baby-blessings-qr.png" className="btn-main flex-1 whitespace-nowrap">
              <Download size={20} aria-hidden /> Download PNG
            </a>
            <button type="button" onClick={() => window.print()} className="btn-quiet flex-1 whitespace-nowrap">
              <Printer size={20} aria-hidden /> Print A4 poster
            </button>
          </div>
          {createPortal(
            <div className="poster h-[296mm] w-[210mm] flex-col items-center justify-center gap-[7mm] bg-ivory text-center">
              <div className="h-[88mm]">
                <BearScene balloons={QUESTIONS.length} />
              </div>
              <p className="font-display text-[46pt] leading-none font-extrabold">Baby Blessings</p>
              <p className="font-display text-[20pt] leading-none font-semibold">for {FAMILY}</p>
              <img src={png} alt="" className="size-[100mm] rounded-[6mm] border-[1.5mm] border-[#8fae8c]" />
              <p className="max-w-[170mm] font-display text-[25pt] leading-tight font-bold text-leaf">
                Scan to Send Your Baby Blessings!
              </p>
              <p className="text-[13pt]">{url.replace(/^https?:\/\/|\/$/g, "")}</p>
            </div>,
            document.body,
          )}
        </>
      )}
    </section>
  );
}
