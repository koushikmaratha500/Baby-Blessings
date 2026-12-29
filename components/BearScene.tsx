"use client";

import { AnimatePresence, m } from "framer-motion";

const COLORS = {
  tan: ["#f3dcc0", "#d9b48c"],
  sage: ["#c9dcc6", "#8fae8c"],
  butter: ["#fff0c0", "#f0cd7c"],
  lavender: ["#e9e1f6", "#b9a8dc"],
  peach: ["#fcdcc9", "#eda983"],
  mint: ["#dcf3e8", "#94cdb4"],
} as const;

// One balloon per question, in the order they are earned.
const BALLOONS: [cx: number, cy: number, r: number, color: keyof typeof COLORS][] = [
  [150, 112, 44, "tan"],
  [98, 86, 38, "sage"],
  [204, 88, 40, "peach"],
  [150, 46, 36, "lavender"],
  [62, 130, 30, "butter"],
  [238, 134, 30, "mint"],
  [110, 150, 27, "peach"],
  [190, 150, 27, "sage"],
  [100, 36, 24, "mint"],
  [202, 36, 25, "butter"],
  [48, 82, 21, "lavender"],
  [252, 86, 20, "tan"],
  [150, 176, 19, "butter"],
  [66, 48, 18, "peach"],
  [236, 50, 18, "sage"],
];

function Bear({ pacifier = false }: { pacifier?: boolean }) {
  return (
    <g>
      <ellipse cx="0" cy="58" rx="31" ry="32" fill="#dcb286" />
      <ellipse cx="0" cy="62" rx="18" ry="22" fill="#f4e0c8" />
      {[-1, 1].map((s) => (
        <g key={s}>
          <circle cx={s * 27} cy="-25" r="13" fill="#d3a677" />
          <circle cx={s * 27} cy="-25" r="7" fill="#f4e0c8" />
        </g>
      ))}
      <ellipse cx="0" cy="0" rx="39" ry="35" fill="#dcb286" />
      <ellipse cx="0" cy="13" rx="19" ry="14" fill="#f8ebda" />
      <circle cx="-16" cy="-3" r="4" fill="#4b3a30" />
      <circle cx="16" cy="-3" r="4" fill="#4b3a30" />
      <circle cx="-14.6" cy="-4.4" r="1.3" fill="#fff" />
      <circle cx="17.4" cy="-4.4" r="1.3" fill="#fff" />
      <circle cx="-26" cy="9" r="6" fill="#f0b79a" opacity=".6" />
      <circle cx="26" cy="9" r="6" fill="#f0b79a" opacity=".6" />
      <ellipse cx="0" cy="7" rx="5.5" ry="4" fill="#4b3a30" />
      {pacifier ? (
        <g>
          <rect x="-13" y="13" width="26" height="12" rx="6" fill="#b9a8dc" />
          <circle cx="0" cy="21" r="6.5" fill="none" stroke="#8d79bd" strokeWidth="3" />
        </g>
      ) : (
        <>
          <path d="M-7 14q3.500 5 7 0q3.500 5 7 0" fill="none" stroke="#4b3a30" strokeWidth="2" strokeLinecap="round" />
          <path d="M0 38l-17-9q-4 9 0 18zM0 38l17-9q4 9 0 18z" fill="#8fae8c" />
          <circle cx="0" cy="38" r="5" fill="#769874" />
        </>
      )}
    </g>
  );
}

const spring = { type: "spring", stiffness: 170, damping: 15 } as const;

/** The bear's basket gains one balloon per answer. `baby` adds the second, smaller bear. */
export default function BearScene({ balloons, baby = false }: { balloons: number; baby?: boolean }) {
  const shown = BALLOONS.slice(0, balloons);
  return (
    <svg viewBox="0 0 300 366" className="h-full w-auto max-w-full overflow-visible" aria-hidden="true">
      <defs>
        {Object.entries(COLORS).map(([name, [light, dark]]) => (
          <radialGradient key={name} id={`b-${name}`} cx="36%" cy="30%" r="78%">
            <stop offset="0" stopColor={light} />
            <stop offset="1" stopColor={dark} />
          </radialGradient>
        ))}
        {/* Hides the baby until it rises above the basket rim. */}
        <clipPath id="above-rim">
          <rect width="300" height="298" />
        </clipPath>
      </defs>
      <AnimatePresence initial={false}>
        {shown.map(([cx, cy, r], i) => (
          <m.path
            key={i}
            d={`M${cx} ${cy + r}Q${(cx + 150) / 2} ${cy + r + 60} ${cx < 150 ? 106 : 194} 296`}
            fill="none"
            stroke="#a58763"
            strokeWidth="1.3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.8 }}
            exit={{ opacity: 0 }}
          />
        ))}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {shown.map(([cx, cy, r, color], i) => (
          <m.g
            key={i}
            initial={{ x: 150 - cx, y: 270 - cy, scale: 0 }}
            animate={{ x: 0, y: 0, scale: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={spring}
          >
            <path d={`M${cx - 4} ${cy + r + 5}l4-6 4 6z`} fill={COLORS[color][1]} />
            <circle cx={cx} cy={cy} r={r} fill={`url(#b-${color})`} />
            <ellipse
              cx={cx - r * 0.38}
              cy={cy - r * 0.42}
              rx={r * 0.13}
              ry={r * 0.24}
              fill="#fff"
              opacity=".65"
              transform={`rotate(38 ${cx - r * 0.38} ${cy - r * 0.42})`}
            />
          </m.g>
        ))}
      </AnimatePresence>

      <m.g initial={false} animate={{ x: baby ? 126 : 150, y: 236 }} transition={spring}>
        <Bear />
      </m.g>
      <g clipPath="url(#above-rim)">
      <AnimatePresence>
        {baby && (
          <m.g initial={{ x: 184, y: 340 }} animate={{ x: 184, y: 266 }} exit={{ y: 340 }} transition={{ ...spring, delay: 0.5 }}>
            <g transform="scale(.6)">
              <Bear pacifier />
            </g>
          </m.g>
        )}
      </AnimatePresence>
      </g>

      <path d="M97 298h106l-9 48q-3 14-18 14h-52q-15 0-18-14z" fill="#a9bfa2" />
      <g stroke="#8aa483" strokeWidth="3" strokeLinecap="round" fill="none">
        {[316, 332, 347].map((y, row) =>
          Array.from({ length: 7 - row }, (_, i) => {
            const x = 103 + row * 7 + i * 14;
            return <path key={`${y}-${i}`} d={`M${x} ${y}q5-6 10 0`} />;
          }),
        )}
      </g>
      <rect x="110" y="313" width="80" height="25" rx="8" fill="#fffaf0" stroke="#8aa483" strokeWidth="2" />
      <text x="150" y="331" textAnchor="middle" fontSize={baby ? 14 : 16} fontWeight="700" fill="#4a6b55" className="font-display">
        {baby ? "Sahasra +1" : "Sahasra"}
      </text>
      <rect x="92" y="290" width="116" height="14" rx="7" fill="#8fae8c" />
      <circle cx="120" cy="291" r="8" fill="#d3a677" />
      <circle cx="150" cy="291" r={baby ? 8 : 0} fill="#d3a677" />
      <circle cx="180" cy="291" r={baby ? 0 : 8} fill="#d3a677" />
    </svg>
  );
}
