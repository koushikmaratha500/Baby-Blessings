const HEART = "M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.800A5 5 0 0 1 22 8c0 4-3 7.500-10 13z";
const STAR = "M12 2l2.900 6.300 6.900.8-5.100 4.700 1.400 6.800L12 17.200l-6.100 3.400 1.400-6.800L2.200 9.100l6.900-.8z";
const PALETTE = ["#eda983", "#f0cd7c", "#b9a8dc", "#94cdb4", "#8fae8c"];

const FLOATERS: [path: string, x: string, y: string, size: number, color: number][] = [
  [STAR, "8%", "9%", 22, 1],
  [HEART, "86%", "13%", 20, 0],
  [STAR, "80%", "33%", 16, 2],
  [HEART, "6%", "37%", 16, 2],
  [STAR, "91%", "54%", 18, 1],
  [HEART, "4%", "62%", 14, 3],
];

/** Drifting stars and hearts, kept to the edges and away from text. */
export function Floaters() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {FLOATERS.map(([path, left, top, size, color], i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          width={size}
          height={size}
          className="absolute animate-drift"
          style={{ left, top, animationDelay: `${i * -1.3}s` }}
        >
          <path d={path} fill={PALETTE[color]} />
        </svg>
      ))}
    </div>
  );
}

/** Soft cloud bank along the bottom of the page. */
export function Clouds() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 200"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none fixed inset-x-0 bottom-0 h-40 w-full overflow-visible lg:h-56"
    >
      <g fill="#fff" opacity=".55">
        <circle cx="60" cy="150" r="80" />
        <circle cx="200" cy="190" r="90" />
        <circle cx="390" cy="210" r="90" />
        <circle cx="560" cy="180" r="85" />
        <circle cx="740" cy="140" r="90" />
      </g>
      <g fill="#fff" opacity=".8">
        <circle cx="0" cy="200" r="80" />
        <circle cx="130" cy="220" r="80" />
        <circle cx="290" cy="235" r="90" />
        <circle cx="470" cy="230" r="85" />
        <circle cx="640" cy="225" r="85" />
        <circle cx="800" cy="200" r="85" />
      </g>
    </svg>
  );
}

/** One gentle shower. Positions are derived from the index so server and client agree. */
export function Confetti() {
  return (
    <div aria-hidden="true" className="confetti pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {Array.from({ length: 44 }, (_, i) => (
        <span
          key={i}
          className="absolute top-0 animate-fall"
          style={{
            left: `${(i * 37) % 100}%`,
            width: 7 + (i % 4) * 2,
            height: i % 3 ? 7 + (i % 4) * 2 : 15,
            borderRadius: i % 3 ? "50%" : 3,
            background: PALETTE[i % PALETTE.length],
            animationDelay: `${((i * 13) % 26) / 10}s`,
            animationDuration: `${3.6 + (i % 5) * 0.5}s`,
          }}
        />
      ))}
    </div>
  );
}
