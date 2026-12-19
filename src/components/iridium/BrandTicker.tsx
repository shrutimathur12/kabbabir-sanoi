import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";

const PRIMARY_PHRASES = [
  "PRECISION ENGINEERED",
  "BUILT FOR CONTROL",
  "ZERO DISTRACTIONS",
  "100% UNC / sUNC",
] as const;

const SECONDARY_PHRASES = [
  "WINDOWS 10 / 11 X64",
  "DIRECT EXECUTION",
  "INLINE TERMINAL",
  "FOCUSED WORKSPACE",
] as const;

export function BrandTicker() {
  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const rawSkew = useTransform(scrollVelocity, [-2400, 0, 2400], [-6, 0, 6]);
  const smoothSkew = useSpring(rawSkew, { stiffness: 140, damping: 24 });

  const primaryLoop = [...PRIMARY_PHRASES, ...PRIMARY_PHRASES, ...PRIMARY_PHRASES];
  const secondaryLoop = [...SECONDARY_PHRASES, ...SECONDARY_PHRASES, ...SECONDARY_PHRASES];

  const triggerPhrasePulse = (phrase: string) => {
    window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
    window.dispatchEvent(new CustomEvent("iridium:scatter-sky"));
    window.dispatchEvent(new CustomEvent("iridium:toast", { detail: { message: phrase } }));
  };

  return (
    <section
      aria-label="Iridium engineering principles"
      className="liquid-glass liquid-glass-refract relative z-10 overflow-x-clip border-y border-white/10 py-4"
    >
      <motion.div
        style={prefersReduced ? {} : { skewX: smoothSkew }}
        className="space-y-2.5 will-change-transform"
      >
        {/* Primary Kinetic Forward Lane */}
        <div
          className="iridium-ticker-wrap overflow-hidden"
          style={{
            maskImage:
              "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)",
          }}
        >
          <div className="iridium-ticker-track items-center gap-8 sm:gap-12">
            {primaryLoop.map((phrase, idx) => (
              <div key={`${phrase}-${idx}`} className="flex shrink-0 items-center gap-8 sm:gap-12">
                <button
                  type="button"
                  onClick={() => triggerPhrasePulse(phrase)}
                  className="font-display text-xs font-bold uppercase tracking-[0.26em] text-[#F5F5F5] transition-all duration-200 hover:scale-105 hover:text-sky-200 hover:[text-shadow:0_0_16px_rgba(125,211,252,0.75)] sm:text-sm"
                >
                  {phrase}
                </button>
                <span className="size-1.5 rotate-45 bg-[#D91F2C]" aria-hidden="true" />
              </div>
            ))}
          </div>
        </div>

        {/* Counter-Scrolling Secondary Technical Lane */}
        <div
          className="iridium-ticker-wrap overflow-hidden"
          style={{
            maskImage:
              "linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
          }}
        >
          <div className="iridium-ticker-track-rev items-center gap-8 sm:gap-12">
            {secondaryLoop.map((phrase, idx) => (
              <div key={`${phrase}-${idx}`} className="flex shrink-0 items-center gap-8 sm:gap-12">
                <button
                  type="button"
                  onClick={() => triggerPhrasePulse(phrase)}
                  className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#A0A3A8] transition-colors hover:text-white"
                >
                  {phrase}
                </button>
                <span className="size-1 rounded-full bg-white/30" aria-hidden="true" />
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
