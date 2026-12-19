import { lazy, Suspense, useEffect, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowDown, Download, Flame, RotateCcw, Sparkles } from "lucide-react";
import { GlassActionButton } from "./LiquidGlassUI";
import { IceFrostOverlay } from "./IceFrostOverlay";

const VerletIridiumCloth = lazy(() =>
  import("./VerletIridiumCloth").then((mod) => ({ default: mod.VerletIridiumCloth })),
);

interface HeroSectionProps {
  onOpenDownload: () => void;
}

const HUD_BARS = [42, 74, 58, 92, 66, 84, 52];

export function HeroSection({ onOpenDownload }: HeroSectionProps) {
  const prefersReduced = useReducedMotion();
  const [shattered, setShattered] = useState(false);
  const [introRevealed, setIntroRevealed] = useState(false);
  const [wordmarkLit, setWordmarkLit] = useState(false);
  const [wordmarkSpot, setWordmarkSpot] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  const { scrollY } = useScroll();
  const rawWordmarkX = useTransform(scrollY, [0, 800], [0, -68]);
  const rawWordmarkSkew = useTransform(scrollY, [0, 800], [0, -7]);
  const wordmarkX = useSpring(rawWordmarkX, { stiffness: 120, damping: 24 });
  const wordmarkSkew = useSpring(rawWordmarkSkew, { stiffness: 120, damping: 24 });

  useEffect(() => {
    if (prefersReduced) setIntroRevealed(true);
    const onGlassState = (e: Event) => {
      const detail = (e as CustomEvent<{ shattered?: boolean }>).detail;
      if (typeof detail?.shattered === "boolean") {
        setShattered(detail.shattered);
      }
    };
    const onIntroLoaded = () => setIntroRevealed(true);
    window.addEventListener("iridium:glass-state", onGlassState);
    window.addEventListener("iridium:intro-loaded", onIntroLoaded);
    return () => {
      window.removeEventListener("iridium:glass-state", onGlassState);
      window.removeEventListener("iridium:intro-loaded", onIntroLoaded);
    };
  }, [prefersReduced]);

  const headlineLines = [
    { text: "STRIKE", accent: false },
    { text: "BEYOND", accent: true },
    { text: "LIMITS.", accent: false },
  ];

  const wordmarkChars = ["I", "R", "I", "D", "I", "U", "M"] as const;

  return (
    <section
      id="top"
      className="relative z-10 flex min-h-screen items-center overflow-x-clip pt-24 pb-16 sm:pt-28 sm:pb-20"
    >
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1.16fr_0.84fr] lg:gap-8">
        {/* Left Hero Typography, Scroll-Kinetic Outlined Wordmark, Live Liquid-Glass HUD & Actions */}
        <div>
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="mb-3 flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-[#A0A3A8]"
          >
            <span className="text-[#D91F2C]">SYSTEM ONLINE</span>
            <span className="text-[#666B73]" aria-hidden="true">
              /
            </span>
            <span>BUILD 01</span>
            <span className="text-[#666B73]" aria-hidden="true">
              /
            </span>
            <span className="text-[#D6DCE5]">KINETIC WORKSPACE</span>
          </motion.div>

          {/* Giant Scroll-Linked Outlined Display Wordmark with Hover Light-Up & Reverse Dim */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            style={prefersReduced ? {} : { x: wordmarkX, skewX: wordmarkSkew }}
            onPointerEnter={() => {
              setWordmarkLit(true);
              window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
            }}
            onPointerMove={(e) => {
              if (e.pointerType === "touch") return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
              const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
              setWordmarkSpot({ x, y });
            }}
            onPointerLeave={() => setWordmarkLit(false)}
            onClick={() => {
              window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
              window.dispatchEvent(
                new CustomEvent("iridium:toast", {
                  detail: { message: "Red core energized" },
                }),
              );
            }}
            className={`relative mb-2 inline-block cursor-pointer select-none will-change-transform ${
              wordmarkLit ? "iridium-wordmark-lit" : ""
            }`}
          >
            {/* Soft backlighting halo that fades in smoothly when hovered and out when unhovered */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-6 -inset-y-3 -z-10 rounded-full blur-2xl transition-opacity duration-400"
              style={{
                opacity: wordmarkLit ? 0.9 : 0,
                background: `radial-gradient(240px circle at ${wordmarkSpot.x.toFixed(1)}% ${wordmarkSpot.y.toFixed(1)}%, rgba(255, 72, 88, 0.42), rgba(217, 31, 44, 0.14) 52%, transparent 78%)`,
              }}
            />

            <span
              aria-label="IRIDIUM"
              className="display-outlined block font-display text-[clamp(3.2rem,9.4vw,6.8rem)] font-black leading-[0.84] tracking-[0.04em] transition-[clip-path] duration-600 ease-[cubic-bezier(0.65,0,0.35,1)]"
              style={{
                clipPath:
                  prefersReduced || introRevealed
                    ? "inset(-10% -4% -10% -2%)"
                    : "inset(-10% 100% -10% -2%)",
              }}
            >
              {wordmarkChars.map((ch, idx) => (
                <span
                  key={`${ch}-${idx}`}
                  className="iridium-glyph"
                  style={{
                    transitionDelay: wordmarkLit
                      ? `${idx * 26}ms`
                      : `${(wordmarkChars.length - 1 - idx) * 20}ms`,
                  }}
                >
                  {ch}
                </span>
              ))}
            </span>
          </motion.div>

          <h1 className="font-display text-[clamp(2.5rem,6.4vw,4.7rem)] font-extrabold leading-[0.94] tracking-[-0.02em] text-[#F5F5F5] text-balance">
            {headlineLines.map((line, index) => (
              <span key={line.text} className="block overflow-hidden py-0.5">
                <motion.span
                  initial={prefersReduced ? false : { y: "105%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    duration: 0.78,
                    delay: prefersReduced ? 0 : 0.08 + index * 0.09,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={
                    line.accent
                      ? "block bg-gradient-to-r from-[#FFFFFF] via-[#E5E8EE] to-[#D91F2C] bg-clip-text text-transparent"
                      : "block"
                  }
                >
                  {line.text}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 max-w-xl text-base leading-relaxed text-[#A0A3A8] sm:text-lg"
          >
            A precision-built Windows executor with a focused workspace, fast workflow, and
            uncompromising control.
          </motion.p>

          {/* GALLOP-inspired Deep Frosted Squishy Liquid-Glass Telemetry HUD */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="ice-frost liquid-pull relative mt-6 max-w-xl overflow-hidden rounded-2xl p-3.5 sm:p-4"
          >
            <IceFrostOverlay density="subtle" />
            <div className="relative z-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              <div>
                <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[#666B73]">
                  ENV UNC
                </span>
                <strong className="mt-0.5 block font-display text-base font-bold text-[#F5F5F5]">
                  100%
                </strong>
              </div>
              <div>
                <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[#666B73]">
                  EXT sUNC
                </span>
                <strong className="mt-0.5 block font-display text-base font-bold text-[#F5F5F5]">
                  100%
                </strong>
              </div>
              <div>
                <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[#666B73]">
                  ARCH
                </span>
                <strong className="mt-0.5 block font-display text-base font-bold text-[#D6DCE5]">
                  WIN x64
                </strong>
              </div>
              <div>
                <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[#666B73]">
                  STATUS
                </span>
                <strong className="mt-0.5 block font-display text-base font-bold text-[#36D67E]">
                  READY
                </strong>
              </div>
            </div>

            <div className="relative z-10 mt-3 flex items-center justify-between gap-3 border-t border-white/12 pt-2.5">
              <div className="flex h-4 items-end gap-1" aria-hidden="true">
                {HUD_BARS.map((h, i) => (
                  <span
                    key={i}
                    className="signal-wave-bar w-1 rounded-full bg-gradient-to-t from-[#D91F2C]/50 via-[#FF3B4A] to-white"
                    style={{ height: `${h}%`, animationDelay: `${i * 0.12}s` }}
                  />
                ))}
                <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#A0A3A8]">
                  Direct Hook Ready
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
                  window.dispatchEvent(
                    new CustomEvent("iridium:toast", {
                      detail: { message: "Pulsed crimson planet core" },
                    }),
                  );
                }}
                className="liquid-glass liquid-squish inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#FF3B4A] hover:text-white"
              >
                <Flame className="size-3" />
                Pulse Core
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.48, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 flex flex-wrap items-center gap-3.5 sm:gap-4"
          >
            <GlassActionButton
              label="Download for Windows"
              icon={<Download className="size-4" />}
              onClick={onOpenDownload}
              tone="light"
              deployEffect
            />

            <a
              href="#interface"
              className="liquid-glass liquid-glass-refract liquid-squish inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-medium text-[#F5F5F5] transition hover:bg-white/[0.1]"
            >
              Explore the interface
              <ArrowDown className="size-4 text-[#C6CCD8]" />
            </a>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("iridium:glass-toggle"))}
              className="liquid-glass liquid-glass-refract liquid-squish inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 font-mono text-xs uppercase tracking-[0.14em] text-[#E6EAF2] transition hover:text-white"
            >
              {shattered ? (
                <>
                  <RotateCcw className="size-3.5 text-[#D91F2C]" />
                  Reassemble Glass
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5 text-[#D91F2C]" />
                  Shatter Glass
                </>
              )}
            </button>
          </motion.div>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.56 }}
            className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#666B73]"
          >
            <span className="text-[#A0A3A8]">WINDOWS 10 / 11</span>
            <span aria-hidden="true">·</span>
            <span>X64 BUILD</span>
            <span aria-hidden="true">·</span>
            <span>VERSION 1.0</span>
          </motion.div>
        </div>

        {/* Right: Interactive 3D Verlet Holographic Metallic Iridium Banner */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          <ClientOnly
            fallback={
              <div className="liquid-glass mx-auto aspect-square w-full max-w-[380px] rounded-2xl" />
            }
          >
            <Suspense
              fallback={
                <div className="liquid-glass mx-auto aspect-square w-full max-w-[380px] rounded-2xl" />
              }
            >
              <VerletIridiumCloth />
            </Suspense>
          </ClientOnly>
        </motion.div>
      </div>
    </section>
  );
}
