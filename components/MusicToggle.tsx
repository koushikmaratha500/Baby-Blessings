"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";

// Brahms' Lullaby (public domain) as [semitones above middle C, beats], played as a soft music box.
const TUNE: [number, number][] = [
  [4, 0.5], [4, 0.5], [7, 2], [4, 0.5], [4, 0.5], [7, 2], [4, 0.5], [7, 0.5],
  [12, 1], [11, 1], [9, 1], [9, 1], [7, 1], [2, 0.5], [4, 0.5],
  [5, 1], [2, 1], [2, 0.5], [4, 0.5], [5, 2], [2, 0.5], [5, 0.5],
  [11, 0.5], [9, 0.5], [7, 1], [11, 1], [12, 2], [0, 0.5], [0, 0.5],
  [12, 2], [9, 0.5], [5, 0.5], [7, 2], [4, 0.5], [0, 0.5],
  [5, 1], [7, 1], [9, 1], [7, 2], [0, 0.5], [0, 0.5],
  [12, 2], [9, 0.5], [5, 0.5], [7, 2], [4, 0.5], [0, 0.5],
  [5, 1], [4, 1], [2, 1], [0, 3],
];
const BEAT = 0.72;

function playLoop(ctx: AudioContext) {
  let at = ctx.currentTime + 0.1;
  const start = at;
  for (const [semitone, beats] of TUNE) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = 523.25 * 2 ** (semitone / 12);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.11, at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 1.7);
    at += beats * BEAT;
  }
  return (at - start) * 1000;
}

/** Silent until the guest asks for music. */
export default function MusicToggle() {
  const [on, setOn] = useState(false);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => () => stop.current?.(), []);

  function toggle() {
    if (on) {
      stop.current?.();
      stop.current = null;
    } else {
      const ctx = new AudioContext();
      let timer: ReturnType<typeof setTimeout>;
      const loop = () => {
        timer = setTimeout(loop, playLoop(ctx));
      };
      loop();
      stop.current = () => {
        clearTimeout(timer);
        ctx.close();
      };
    }
    setOn(!on);
  }

  return (
    <button type="button" onClick={toggle} className="btn-quiet text-base">
      {on ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
      {on ? "Mute music" : "Play music"}
    </button>
  );
}
