"use client";

import { AnimatePresence, LazyMotion, MotionConfig, domAnimation, m } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Gift, Heart, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FAMILY } from "@/lib/family";
import { LETTERS, QUESTIONS, RELATIONSHIPS } from "@/lib/questions";
import BearScene from "./BearScene";
import { Clouds, Confetti, Floaters } from "./Decor";
import MusicToggle from "./MusicToggle";

// Steps: 0 welcome, 1 name, then one per question, then review, thank you and announcement.
const NAME = 1;
const FIRST = 2;
const REVIEW = FIRST + QUESTIONS.length;
const THANKS = REVIEW + 1;
const REVEAL = THANKS + 1;

const TINTS = ["bg-mint", "bg-butter", "bg-lavender", "bg-peach"];
const DRAFT = "baby-blessings-draft";

type Draft = { id: string; name: string; relationship: string; answers: (number | null)[] };

const emptyDraft = (): Draft => ({ id: "", name: "", relationship: "", answers: QUESTIONS.map(() => null) });

// crypto.randomUUID is missing on plain http, which is how phones reach a local dev server.
function newId() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("").replace(/(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}

/** The furthest step the saved answers allow, so Back/Forward or a reload can't skip a question. */
function clampStep(step: number, d: Draft) {
  if (step >= FIRST && !d.name.trim()) return NAME;
  const gap = d.answers.indexOf(null);
  return Math.max(0, Math.min(step, gap < 0 ? REVIEW : FIRST + gap));
}

/** Runs once the new screen is in the page, after the old one has slid away. */
function OnMount({ run }: { run: () => void }) {
  useEffect(run, []);
  return null;
}

export default function Quiz({ surprise }: { surprise: boolean }) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(emptyDraft);
  const [editing, setEditing] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [announce, setAnnounce] = useState(false);
  const latest = useRef({ step, draft });
  const heading = useRef<HTMLHeadingElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const moved = useRef(false);
  const busy = useRef(false);

  useEffect(() => {
    latest.current = { step, draft };
  });

  function show(next: number) {
    moved.current = true;
    setError("");
    setStep(next);
  }

  function go(next: number) {
    window.history.pushState({ ...window.history.state, bbStep: next }, "");
    show(next);
  }

  // Phones reload background tabs, so pick up where the guest left off. Back moves one screen, not off the site.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null");
      if (saved?.draft?.answers?.length === QUESTIONS.length) {
        setDraft(saved.draft);
        setStep(clampStep(saved.step, saved.draft));
      }
    } catch {
      // Storage is blocked or damaged: start fresh.
    }
    const onPop = (e: PopStateEvent) => {
      const { step: current, draft: d } = latest.current;
      if (current >= THANKS || busy.current) return;
      setEditing(false);
      show(clampStep(e.state?.bbStep ?? 0, d));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    try {
      if (step >= THANKS) sessionStorage.removeItem(DRAFT);
      else if (step > 0) sessionStorage.setItem(DRAFT, JSON.stringify({ step, draft }));
    } catch {
      // Private mode without storage: the quiz still works, it just won't survive a reload.
    }
  }, [step, draft]);

  function onScreenShown() {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }

  function choose(q: number, option: number) {
    setDraft((d) => ({ ...d, answers: d.answers.map((a, i) => (i === q ? option : a)) }));
  }

  function restart() {
    setDraft(emptyDraft());
    setAnnounce(false);
    go(NAME);
  }

  async function submit() {
    if (busy.current) return;
    busy.current = true;
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, website: honeypot.current?.value }),
        signal: AbortSignal.timeout(45_000),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) setError(data.error);
      else {
        setAnnounce(data.surprise);
        go(THANKS);
      }
    } catch {
      // The same ID is sent again on retry, so a lost reply never creates a second row.
      setError("The connection dropped. Your answers are safe, so check your internet and try again.");
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  const q = step - FIRST;
  const inQuestion = q >= 0 && q < QUESTIONS.length;
  // Long lists need the room: a smaller bear and tighter cards.
  const longList = inQuestion && QUESTIONS[q].options.length > 6;
  const answered = draft.answers.filter((a) => a !== null).length;
  const party = step === 0 || step >= THANKS;
  const tint = inQuestion ? TINTS[q % 4] : step === 0 ? "bg-butter" : step === NAME ? "bg-peach" : step === REVIEW ? "bg-sage" : "bg-lavender";
  const sceneHeight =
    step === 0 ? "h-[42svh]" : step >= THANKS ? "h-[38svh]" : step === NAME ? "h-[26svh]" : longList ? "h-[13svh]" : "h-[21svh]";

  let screen: React.ReactNode;
  if (step === 0) {
    screen = (
      <div className="text-center lg:text-left">
        <h1 ref={heading} tabIndex={-1} className="text-[clamp(2.75rem,14vw,4.5rem)] font-extrabold tracking-tight">
          Baby Blessings
        </h1>
        <p className="mt-1 font-display text-xl font-semibold text-leaf">
          {surprise ? "A little game of love and laughter" : "Double the Love, Double the Happiness!"}
        </p>
        <p className="mx-auto mt-3 max-w-sm text-lg lg:mx-0">
          {surprise
            ? `Answer ${QUESTIONS.length} playful questions and leave your blessings for ${FAMILY}. A surprise is waiting at the end!`
            : "A little bundle of joy is on the way. Let's shower Baby No. 2 with some love, laughter and beautiful wishes!"}
        </p>
        {!surprise && <p className="mt-2 text-lg font-bold">With love, {FAMILY}</p>}
        <button type="button" onClick={() => go(NAME)} className="btn-main mt-6 w-full max-w-sm">
          Send Your Blessings ❤️
        </button>
      </div>
    );
  } else if (step === NAME) {
    screen = (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.name.trim()) return setError("Please enter your name so the family knows who sent the blessings.");
          setDraft((d) => ({ ...d, id: d.id || newId() }));
          go(editing ? REVIEW : FIRST);
          setEditing(false);
        }}
        noValidate
        className="space-y-5"
      >
        <h1 ref={heading} tabIndex={-1} className="text-center text-3xl lg:text-left">
          Who are these blessings from?
        </h1>
        <p className="-mt-3 text-center text-lg text-balance lg:text-left">
          Sahasra&apos;s teddy is ready to fly. Every answer adds a balloon!
        </p>
        <div>
          <label htmlFor="name" className="mb-1.5 block font-bold">
            Your full name
          </label>
          <input
            id="name"
            className="field"
            autoComplete="name"
            maxLength={80}
            required
            enterKeyHint="go"
            value={draft.name}
            onChange={(e) => {
              setError("");
              setDraft({ ...draft, name: e.target.value });
            }}
            aria-invalid={!!error}
            aria-describedby="name-error"
          />
          <p id="name-error" role="alert" className="mt-1.5 font-semibold text-clay empty:hidden">
            {error}
          </p>
        </div>
        <div>
          <label htmlFor="relationship" className="mb-1.5 block font-bold">
            How do you know Koushik and Pavani? <span className="font-normal text-soft">(optional)</span>
          </label>
          <select
            id="relationship"
            className="field"
            value={draft.relationship}
            onChange={(e) => setDraft({ ...draft, relationship: e.target.value })}
          >
            <option value="">Choose one</option>
            {RELATIONSHIPS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        <button className="btn-main w-full">{editing ? "Back to review" : "Let's Begin!"}</button>
      </form>
    );
  } else if (inQuestion) {
    screen = (
      <fieldset>
        <legend className="mb-4 w-full">
          <h1 ref={heading} tabIndex={-1} className="text-center text-[1.6rem] lg:text-left lg:text-4xl">
            {QUESTIONS[q].text.replace("No. 2", "No.\u00a02")}
          </h1>
          {longList && (
            <span className="mt-1 block text-center text-soft lg:text-left">
              Scroll to see all {QUESTIONS[q].options.length} choices
            </span>
          )}
        </legend>
        <div className={longList ? "space-y-2" : "space-y-3"}>
          {QUESTIONS[q].options.map((option, i) => (
            <label
              key={option}
              className={`${longList ? "min-h-13 py-1.5 text-base" : "min-h-15 py-2.5 text-lg"} group flex cursor-pointer items-center gap-3 rounded-[1.75rem] bg-white pr-5 pl-4 leading-snug font-semibold shadow-[0_2px_0_rgb(55_65_81/.08)] transition-colors has-checked:bg-leaf has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-leaf`}
            >
              <input
                type="radio"
                name={`q${q}`}
                className="sr-only"
                checked={draft.answers[q] === i}
                onChange={() => choose(q, i)}
              />
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-sage font-display text-base font-bold text-leaf group-has-checked:bg-white"
              >
                {draft.answers[q] === i ? <Check size={19} strokeWidth={3.5} /> : LETTERS[i]}
              </span>
              {option}
            </label>
          ))}
        </div>
      </fieldset>
    );
  } else if (step === REVIEW) {
    screen = (
      <div>
        <h1 ref={heading} tabIndex={-1} className="text-center text-3xl lg:text-left">
          All set, {draft.name.trim().split(/\s+/)[0]}?
        </h1>
        <p className="mt-1 text-center text-lg text-balance lg:text-left">Take one last look before Sahasra's teddy takes off.</p>
        <dl className="mt-5 divide-y divide-ink/10 rounded-3xl bg-white px-4 py-1">
          {[
            { label: "From", value: draft.name.trim() + (draft.relationship ? ` (${draft.relationship})` : ""), to: NAME },
            ...QUESTIONS.map((question, i) => ({
              label: `${i + 1}. ${question.text}`,
              value: draft.answers[i] === null ? "" : question.options[draft.answers[i]!],
              to: FIRST + i,
            })),
          ].map((row) => (
            <div key={row.to} className="flex items-center gap-2 py-2.5">
              <div className="min-w-0 flex-1">
                <dt className="text-[.95rem] text-soft">{row.label}</dt>
                <dd className="text-lg leading-snug font-bold wrap-anywhere">{row.value}</dd>
              </div>
              <button
                type="button"
                disabled={sending}
                onClick={() => {
                  setEditing(true);
                  go(row.to);
                }}
                aria-label={`Edit: ${row.label}`}
                className="grid size-11 shrink-0 place-items-center rounded-full text-leaf hover:bg-mint disabled:opacity-40"
              >
                <Pencil size={19} aria-hidden />
              </button>
            </div>
          ))}
        </dl>
      </div>
    );
  } else if (step === THANKS) {
    screen = (
      <div className="text-center lg:text-left">
        <h1 ref={heading} tabIndex={-1} className="text-4xl lg:text-5xl">
          Your Blessings Have Been Sent! ❤️
        </h1>
        <p className="mt-3 text-lg">
          Thank you, {draft.name.trim().split(/\s+/)[0]}, for filling Baby No. 2&apos;s world with love, happiness and beautiful wishes.
        </p>
        {announce ? (
          <button type="button" onClick={() => go(REVEAL)} className="btn-main mt-6 w-full max-w-sm">
            <Gift size={22} aria-hidden /> Open your surprise
          </button>
        ) : (
          <p className="mt-4 font-display text-xl font-semibold text-leaf">
            Double the Love. Double the Trouble. Double the Happiness!
          </p>
        )}
        <p className="mt-4 text-lg font-bold">With love, {FAMILY}</p>
        <button type="button" onClick={restart} className="mt-3 min-h-11 px-3 font-bold text-leaf underline underline-offset-4">
          Send blessings from someone else
        </button>
      </div>
    );
  } else {
    screen = (
      <div className="rounded-[2rem] bg-ivory p-2 text-center shadow-[0_10px_40px_rgb(120_95_60/.16)]">
        <div className="rounded-[1.6rem] border-2 border-[#d9b48c]/60 px-4 py-6">
          <h1 ref={heading} tabIndex={-1}>
            <span className="block text-[clamp(2.4rem,12vw,3.5rem)] font-extrabold tracking-tight text-clay">SURPRISE!!!</span>
            <span className="mt-1 block text-[1.7rem]">BABY NO. 2 IS ON THE WAY!</span>
          </h1>
          <p className="mt-4 font-display text-xl leading-snug font-bold text-leaf">
            DOUBLE THE LOVE ❤️
            <br />
            DOUBLE THE TROUBLE 😂
          </p>
          <p className="mt-4 text-lg">
            Our family is growing. Double the happiness, double the laughter and double the beautiful memories!
          </p>
          <p className="mt-3 text-lg">And Sahasra is getting a promotion: elder sibling!</p>
          <p className="mt-3 text-lg">Thank you for being part of our special journey.</p>
          <p className="mt-4 text-soft">With love,</p>
          <p className="font-display text-2xl leading-tight font-bold text-leaf">{FAMILY}</p>
          <div className="mt-5">
            <MusicToggle />
          </div>
        </div>
      </div>
    );
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <main className={`relative min-h-dvh overflow-x-clip transition-colors duration-500 ${tint}`}>
          <Clouds />
          {party && <Floaters />}
          {step >= THANKS && <Confetti key={step} />}

          <div className="relative mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(1rem,env(safe-area-inset-top))] lg:grid lg:max-w-5xl lg:grid-cols-2 lg:items-center lg:gap-16">
            <m.div
              className={`flex shrink-0 justify-center transition-[height] duration-500 lg:sticky lg:top-[14vh] lg:h-[72vh] lg:self-start ${sceneHeight}`}
              animate={step === THANKS ? { y: [260, -14, 0] } : { y: 0 }}
              transition={{ duration: step === THANKS ? 2.2 : 0.4, ease: "easeOut" }}
            >
              <BearScene
                balloons={party ? QUESTIONS.length : answered}
                baby={step === REVEAL || (step === 0 && !surprise) || (step === THANKS && !announce)}
              />
            </m.div>

            <div className="flex flex-1 flex-col lg:py-12">
              {inQuestion && (
                <div className="mt-2 mb-4">
                  <p className="mb-2 text-center font-bold text-soft lg:text-left">
                    Question {q + 1} of {QUESTIONS.length}
                  </p>
                  <div
                    role="progressbar"
                    aria-label="Quiz progress"
                    aria-valuenow={answered}
                    aria-valuemin={0}
                    aria-valuemax={QUESTIONS.length}
                    className="h-2.5 overflow-hidden rounded-full bg-white"
                  >
                    <div
                      className="h-full rounded-full bg-leaf transition-[width] duration-500"
                      style={{ width: `${(answered / QUESTIONS.length) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              <AnimatePresence mode="wait" initial={false}>
                <m.div
                  key={step}
                  className={`pb-6 ${step === 0 || step === NAME || step >= THANKS ? "pt-4" : "pt-1"}`}
                  initial={{ opacity: 0, x: 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -28 }}
                  transition={{ duration: 0.18 }}
                >
                  <OnMount run={onScreenShown} />
                  {screen}
                </m.div>
              </AnimatePresence>

              {(inQuestion || step === REVIEW) && (
                <div className="sticky bottom-0 z-10 -mx-5 mt-auto bg-white/75 px-5 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:rounded-t-3xl">
                  {inQuestion && editing && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(false);
                        go(REVIEW);
                      }}
                      disabled={answered < QUESTIONS.length}
                      className="btn-main w-full"
                    >
                      Back to review
                    </button>
                  )}
                  {inQuestion && !editing && (
                    <div className="flex gap-3">
                      <button type="button" onClick={() => go(step - 1)} className="btn-quiet px-5">
                        <ArrowLeft size={20} aria-hidden /> Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => go(step + 1)}
                        disabled={draft.answers[q] === null}
                        className="btn-main flex-1"
                      >
                        {step + 1 === REVIEW ? "Review" : "Next"} <ArrowRight size={20} aria-hidden />
                      </button>
                    </div>
                  )}
                  {step === REVIEW && (
                    <>
                      <input
                        ref={honeypot}
                        name="website"
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                        className="pointer-events-none absolute size-px opacity-0"
                      />
                      <p role="alert" className="mb-2 text-center font-semibold text-clay empty:hidden">
                        {error}
                      </p>
                      <button type="button" onClick={submit} disabled={sending} aria-live="polite" className="btn-main w-full">
                        {sending ? (
                          <>
                            Sending your blessings
                            {[0, 1, 2].map((i) => (
                              <Heart
                                key={i}
                                size={16}
                                fill="#eda983"
                                stroke="none"
                                aria-hidden
                                className="animate-beat"
                                style={{ animationDelay: `${i * 0.18}s` }}
                              />
                            ))}
                          </>
                        ) : error ? (
                          "Try again"
                        ) : (
                          "Submit My Blessings ❤️"
                        )}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      </MotionConfig>
    </LazyMotion>
  );
}
