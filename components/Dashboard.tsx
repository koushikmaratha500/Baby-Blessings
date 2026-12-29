"use client";

import { Download, LogOut, RefreshCw, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FAMILY } from "@/lib/family";
import { LETTERS, QUESTIONS, RELATIONSHIPS } from "@/lib/questions";
import { byRelationship, countParticipants, formatTime, tally, type GuestResponse, type OptionTally } from "@/lib/stats";
import QrPanel from "./QrPanel";

const TABS = ["Overview", "Guests", "Answers", "Event"] as const;

const percent = (share: number) => `${Math.round(share * 100)}%`;

function Bar({ label, votes, share, top }: OptionTally) {
  return (
    <li>
      <div className="flex justify-between gap-3">
        <span className={top ? "font-bold" : ""}>{label}</span>
        <span className="shrink-0 tabular-nums">
          <strong>{votes}</strong> <span className="text-soft">({percent(share)})</span>
        </span>
      </div>
      <div aria-hidden="true" className="mt-1 h-3.5 rounded-md bg-ink/5">
        <div
          className={`h-full rounded-md transition-[width] duration-500 ${top ? "bg-[#6f9a78]" : "bg-[#bcd3bd]"}`}
          style={{ width: `${share * 100}%` }}
        />
      </div>
    </li>
  );
}

export default function Dashboard({ siteUrl }: { siteUrl: string }) {
  const [responses, setResponses] = useState<GuestResponse[] | null>(null);
  const [surprise, setSurprise] = useState(true);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [query, setQuery] = useState("");
  const [relationship, setRelationship] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const request = useCallback(async (init?: RequestInit) => {
    setError("");
    try {
      const res = await fetch("/api/admin/data", init);
      if (res.status === 401) window.location.reload();
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    } catch (e) {
      setError(e instanceof TypeError ? "Couldn't connect. Check your internet and try again." : (e as Error).message);
      return null;
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await request();
    if (data) {
      setResponses(data.responses);
      setSurprise(data.surprise);
    }
    setLoading(false);
  }, [request]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleSurprise() {
    setSaving(true);
    const data = await request({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ surprise: !surprise }),
    });
    if (data) setSurprise(data.surprise);
    setSaving(false);
  }

  async function exportExcel() {
    // Loaded on demand: the spreadsheet library is large and most visits don't need it.
    try {
      const { downloadWorkbook } = await import("@/lib/workbook");
      downloadWorkbook(responses!);
    } catch {
      setError("Couldn't create the Excel file. Check your internet and try again.");
    }
  }

  async function signOut() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.reload();
  }

  const stats = useMemo(() => tally(responses ?? []), [responses]);
  const newestFirst = useMemo(
    () => [...(responses ?? [])].sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [responses],
  );
  const needle = query.trim().toLowerCase();
  const visible = newestFirst.filter(
    (r) =>
      (!relationship || (r.relationship || "Not given") === relationship) &&
      (!needle || r.name.toLowerCase().includes(needle) || r.id.toLowerCase().includes(needle)),
  );

  return (
    <div className="screen min-h-dvh bg-mint pb-10">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 pt-5 pb-4">
        <h1 className="mr-auto text-3xl">
          Baby Blessings
          <span className="block text-base font-semibold text-soft">for {FAMILY}</span>
        </h1>
        <button type="button" onClick={signOut} className="btn-quiet min-h-11 px-4 text-base">
          <LogOut size={18} aria-hidden /> Sign out
        </button>
        <div className="flex w-full gap-3 sm:w-auto">
          <button type="button" onClick={load} disabled={loading} className="btn-quiet min-h-11 px-4 text-base">
            <RefreshCw size={18} aria-hidden className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button
            type="button"
            onClick={exportExcel}
            disabled={!responses?.length}
            className="btn-main min-h-11 flex-1 px-5 text-base"
          >
            <Download size={18} aria-hidden /> Download Excel
          </button>
        </div>
      </header>

      <nav aria-label="Dashboard" className="sticky top-0 z-10 bg-mint/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl gap-1 px-4 py-2">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              aria-current={tab === t ? "page" : undefined}
              className="min-h-11 flex-1 rounded-full px-2 font-bold aria-[current=page]:bg-white aria-[current=page]:text-leaf sm:flex-none sm:px-5"
            >
              {t}
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-6xl space-y-4 px-4 pt-3">
        {error && (
          <p role="alert" className="rounded-2xl bg-white px-4 py-3 font-semibold wrap-anywhere text-clay">
            {error}
          </p>
        )}
        {!responses && loading && <p className="py-20 text-center text-lg">Loading blessings from Google Sheets…</p>}

        {responses && tab === "Overview" && (
          <>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-3xl bg-white p-5 sm:grid-cols-3">
              <div>
                <dt className="text-soft">Participants</dt>
                <dd className="font-display text-5xl leading-none font-bold">{countParticipants(responses)}</dd>
              </div>
              <div>
                <dt className="text-soft">Submissions</dt>
                <dd className="font-display text-5xl leading-none font-bold">{responses.length}</dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="text-soft">Latest submission</dt>
                <dd className="font-display text-2xl font-bold">
                  {newestFirst[0] ? formatTime(newestFirst[0].timestamp) : "None yet"}
                </dd>
              </div>
            </dl>
            {responses.length === 0 ? (
              <p className="rounded-3xl bg-white p-6 text-lg">
                No blessings yet. Open the Event tab to print the QR code, then share it with your guests.
              </p>
            ) : (
              <div className="grid items-start gap-4 lg:grid-cols-[2fr_3fr]">
                <section className="rounded-3xl bg-white p-5">
                  <h2 className="text-2xl">Who took part</h2>
                  <ul className="mt-3 space-y-3">
                    {byRelationship(responses).map(([label, votes]) => (
                      <Bar key={label} label={label} votes={votes} share={votes / responses.length} top={false} />
                    ))}
                  </ul>
                </section>
                <section className="rounded-3xl bg-white p-5">
                  <h2 className="text-2xl">Most popular answers</h2>
                  <ol className="mt-2 divide-y divide-ink/10">
                    {stats.map((q) => {
                      const top = q.options.filter((o) => o.top);
                      return (
                        <li key={q.text} className="flex items-center gap-4 py-2.5">
                          <div className="flex-1">
                            <p className="text-soft">{q.text}</p>
                            <p className="font-bold">{top.map((o) => o.label).join(" / ")}</p>
                          </div>
                          {top[0] && <span className="font-bold tabular-nums">{percent(top[0].share)}</span>}
                        </li>
                      );
                    })}
                  </ol>
                </section>
              </div>
            )}
          </>
        )}

        {responses && tab === "Guests" && (
          <section className="rounded-3xl bg-white p-5">
            <h2 className="text-2xl">Guests</h2>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search size={20} aria-hidden className="absolute top-4 left-4 text-soft" />
                <input
                  type="search"
                  aria-label="Search by name or response ID"
                  placeholder="Search by name or response ID"
                  className="field pl-12"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <select
                aria-label="Filter by relationship"
                className="field sm:w-52"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
              >
                <option value="">Everyone</option>
                {[...RELATIONSHIPS, "Not given"].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            <p role="status" className="mt-3 text-soft">
              {visible.length} of {responses.length} responses. Select one to see its answers.
            </p>
            <div className="mt-2 divide-y divide-ink/10">
              {visible.map((r) => (
                <details key={r.id}>
                  <summary className="grid min-h-14 grid-cols-[1fr_auto] items-center gap-x-4 py-2.5 sm:grid-cols-[2fr_1fr_1.5fr]">
                    <span className="text-lg font-bold wrap-anywhere">{r.name}</span>
                    <span>{r.relationship || "Not given"}</span>
                    <span className="col-span-2 text-soft sm:col-span-1 sm:text-right">{formatTime(r.timestamp)}</span>
                  </summary>
                  <div className="mb-3 rounded-2xl bg-ivory p-4">
                    <p className="text-sm wrap-anywhere text-soft">Response ID: {r.id}</p>
                    <ol className="mt-3 grid gap-x-8 gap-y-3 md:grid-cols-2">
                      {QUESTIONS.map((q, i) => (
                        <li key={q.text}>
                          <p className="text-soft">
                            {i + 1}. {q.text}
                          </p>
                          <p className="font-bold">{r.answers[i] || "Not answered"}</p>
                        </li>
                      ))}
                    </ol>
                  </div>
                </details>
              ))}
            </div>
          </section>
        )}

        {responses && tab === "Answers" && (
          <div className="grid gap-4 md:grid-cols-2">
            {stats.map((q, i) => (
              <section key={q.text} className="rounded-3xl bg-white p-5">
                <h2 className="text-xl">
                  {i + 1}. {q.text}
                </h2>
                <ul className="mt-4 space-y-3">
                  {q.options.map((o, oi) => (
                    <Bar key={o.label} {...o} label={`${LETTERS[oi]}. ${o.label}`} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        {responses && tab === "Event" && (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <QrPanel siteUrl={siteUrl} />
            <section className="rounded-3xl bg-white p-5">
              <h2 className="text-2xl">Surprise announcement</h2>
              <p className="mt-2">
                When this is on, the welcome page keeps the news quiet and guests open the announcement after they submit.
              </p>
              <button
                type="button"
                role="switch"
                aria-checked={surprise}
                disabled={saving}
                onClick={toggleSurprise}
                className="mt-4 flex min-h-14 w-full items-center justify-between rounded-2xl bg-ivory px-4 text-lg font-bold ring-1 ring-ink/15"
              >
                {saving ? "Saving…" : surprise ? "Announcement is on" : "Announcement is off"}
                <span aria-hidden="true" className={`flex h-8 w-14 rounded-full p-1 transition-colors ${surprise ? "bg-leaf" : "bg-ink/30"}`}>
                  <span className={`size-6 rounded-full bg-white transition-transform ${surprise ? "translate-x-6" : ""}`} />
                </span>
              </button>
              <p className="mt-4 text-soft">
                The quiz questions mention Baby No. 2, so guests will guess the news once they begin.
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
