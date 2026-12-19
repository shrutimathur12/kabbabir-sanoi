import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import {
  isSoundEnabled,
  playGlassPulse,
  setSoundEnabled,
  triggerHaptic,
} from "@/lib/iridiumFeedback";

interface ClickBurst {
  id: number;
  x: number;
  y: number;
  hue: "frost" | "crimson";
}

const SPARK_OFFSETS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * Math.PI * 2 + 0.35;
  const dist = 28 + (i % 2) * 14;
  return { dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist };
});

/**
 * Full-page ambient interactivity layer:
 * - Hairline kinetic scroll progress indicator at the top edge
 * - Soft dynamic pointer-following frost/crimson spotlight
 * - Click-anywhere expanding glass ripple + micro-spark bursts
 * - Double-click background to launch a meteor shower + shard impulse
 * - Keyboard shortcuts: P (pulse core), S (shatter/reassemble glass), M (toggle SFX)
 */
export function InteractiveLayer({ active }: { active: boolean }) {
  const prefersReduced = useReducedMotion();
  const spotlightRef = useRef<HTMLDivElement>(null);
  const [bursts, setBursts] = useState<ClickBurst[]>([]);
  const seqRef = useRef(1);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (!active || prefersReduced) return;

    let rafId = 0;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.4;
    let curX = targetX;
    let curY = targetY;
    let inside = false;
    const timers = new Set<number>();

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      targetX = e.clientX;
      targetY = e.clientY;
      inside = true;
      if (spotlightRef.current) spotlightRef.current.style.opacity = "1";
    };

    const onLeave = () => {
      inside = false;
      if (spotlightRef.current) spotlightRef.current.style.opacity = "0";
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [role='dialog']")) return;
      const id = seqRef.current++;
      const hue: "frost" | "crimson" = id % 2 === 0 ? "frost" : "crimson";
      setBursts((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY, hue }]);
      const t = window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
        timers.delete(t);
      }, 650);
      timers.add(t);
    };

    const onDblClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, input, textarea, [role='dialog']")) return;
      window.dispatchEvent(new CustomEvent("iridium:scatter-sky"));
      window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
      window.dispatchEvent(
        new CustomEvent("iridium:toast", { detail: { message: "Meteor shower triggered!" } }),
      );
      playGlassPulse();
      triggerHaptic("medium");
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "p") {
        window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
        window.dispatchEvent(
          new CustomEvent("iridium:toast", { detail: { message: "Core pulsed (P)" } }),
        );
      } else if (key === "s") {
        window.dispatchEvent(new CustomEvent("iridium:glass-toggle"));
      } else if (key === "m") {
        const next = !isSoundEnabled();
        setSoundEnabled(next);
        window.dispatchEvent(
          new CustomEvent("iridium:toast", {
            detail: { message: next ? "Sound SFX on (M)" : "Sound SFX muted (M)" },
          }),
        );
      }
    };

    const tick = () => {
      if (inside && spotlightRef.current) {
        curX += (targetX - curX) * 0.14;
        curY += (targetY - curY) * 0.14;
        spotlightRef.current.style.transform = `translate3d(${curX - 240}px, ${curY - 240}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("click", onClick, { passive: true });
    window.addEventListener("dblclick", onDblClick, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("click", onClick);
      window.removeEventListener("dblclick", onDblClick);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [active, prefersReduced]);

  if (!active) return null;

  return (
    <>
      {/* Top kinetic scroll progress hairline */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothProgress }}
        className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2px] origin-left bg-gradient-to-r from-[#5EC8FF] via-white to-[#FF3B4A] shadow-[0_0_10px_rgba(120,206,255,0.65)]"
      />

      {/* Ambient pointer-following light halo */}
      {!prefersReduced && (
        <div
          ref={spotlightRef}
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-[2] h-[480px] w-[480px] rounded-full opacity-0 transition-opacity duration-500"
          style={{
            background:
              "radial-gradient(circle, rgba(128,210,255,0.09) 0%, rgba(217,31,44,0.05) 38%, transparent 72%)",
          }}
        />
      )}

      {/* Click-anywhere expanding ripple & micro-spark bursts */}
      <div className="pointer-events-none fixed inset-0 z-[75] overflow-hidden" aria-hidden="true">
        <AnimatePresence>
          {bursts.map((burst) => (
            <div
              key={burst.id}
              className="pointer-events-none fixed"
              style={{ left: burst.x, top: burst.y }}
            >
              <motion.span
                initial={{ width: 8, height: 8, opacity: 0.75 }}
                animate={{ width: 84, height: 84, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
                className={`absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full border ${
                  burst.hue === "frost"
                    ? "border-sky-200/80 shadow-[0_0_14px_rgba(125,211,252,0.55)]"
                    : "border-[#FF5A68]/80 shadow-[0_0_14px_rgba(255,90,104,0.5)]"
                }`}
              />
              {SPARK_OFFSETS.map((sp, idx) => (
                <motion.span
                  key={idx}
                  initial={{ x: 0, y: 0, opacity: 0.9, scale: 1 }}
                  animate={{ x: sp.dx, y: sp.dy, opacity: 0, scale: 0.25 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                  className={`absolute top-0 left-0 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    burst.hue === "frost" ? "bg-sky-200" : "bg-[#FF6B78]"
                  }`}
                />
              ))}
            </div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
