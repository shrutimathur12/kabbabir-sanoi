/**
 * Pure decorative SVG overlay restoring the translucent blue frost sheen, delicate
 * hairline fractures, and fine suspended frost specks — crisp and see-through.
 */
export function IceFrostOverlay({ density = "normal" }: { density?: "subtle" | "normal" }) {
  const crackOpacity = density === "subtle" ? 0.3 : 0.5;
  const specOpacity = density === "subtle" ? 0.2 : 0.34;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {/* Translucent blue frost condensation glow at edges */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 88% at 4% 8%, rgba(176,230,255,0.16), transparent 62%), radial-gradient(52% 80% at 96% 12%, rgba(164,226,255,0.14), transparent 60%), radial-gradient(70% 58% at 50% 100%, rgba(120,202,248,0.11), transparent 68%)",
        }}
      />

      {/* Crisp hairline fractures & fine frost corner lines */}
      <svg
        viewBox="0 0 600 180"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        fill="none"
      >
        <path
          d="M-6 96 L48 104 L92 118 L124 126 M48 104 L68 94 L82 91"
          stroke="rgba(216,244,255,0.88)"
          strokeWidth="0.95"
          strokeOpacity={crackOpacity}
          strokeLinecap="round"
        />
        <path
          d="M214 98 Q228 134 242 184"
          stroke="rgba(222,246,255,0.8)"
          strokeWidth="1"
          strokeOpacity={crackOpacity * 0.78}
          strokeDasharray="1.8 1.7"
        />
        <path
          d="M358 -4 L374 44 L388 94 L402 146 M464 114 L528 62 L592 12 M528 62 L548 56"
          stroke="rgba(220,245,255,0.9)"
          strokeWidth="0.95"
          strokeOpacity={crackOpacity * 0.85}
          strokeLinecap="round"
        />
        <path
          d="M14 0 L22 26 M19 10 L9 17 M20 15 L30 19"
          stroke="rgba(202,238,255,0.85)"
          strokeWidth="0.75"
          strokeOpacity={specOpacity}
        />
        <path
          d="M534 0 L526 36 M531 12 L521 18 M530 17 L540 22"
          stroke="rgba(202,238,255,0.85)"
          strokeWidth="0.75"
          strokeOpacity={specOpacity}
        />

        <circle cx="96" cy="48" r="1.3" fill="rgba(206,240,255,0.44)" />
        <circle cx="142" cy="128" r="1.1" fill="rgba(182,232,255,0.38)" />
        <circle cx="298" cy="34" r="1.6" fill="rgba(188,236,255,0.28)" />
        <circle cx="312" cy="118" r="1.2" fill="rgba(218,246,255,0.4)" />
        <circle cx="430" cy="46" r="1.1" fill="rgba(208,242,255,0.4)" />
        <circle cx="496" cy="136" r="1.4" fill="rgba(192,236,255,0.34)" />
      </svg>
    </div>
  );
}
