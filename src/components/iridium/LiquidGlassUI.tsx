import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Loader2 } from "lucide-react";

interface DeployBurst {
  id: number;
  x: number;
  y: number;
  diameter: number;
}

const SPARKS = Array.from({ length: 20 }, (_, i) => {
  const angle = (i / 20) * Math.PI * 2 + (i % 3) * 0.21;
  const dist = 64 + ((i * 53) % 150);
  return {
    dx: Math.cos(angle) * dist,
    dy: Math.sin(angle) * dist,
    size: i % 3 === 0 ? 2.5 : 1.75,
    delay: (i % 5) * 0.025,
  };
});

export function triggerLiquidDeployEffect(
  el?: HTMLElement | null,
  clientX?: number,
  clientY?: number,
) {
  if (typeof window === "undefined") return;
  let x = clientX ?? window.innerWidth * 0.5;
  let y = clientY ?? window.innerHeight * 0.5;
  if (el) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      x = rect.left + rect.width * 0.5;
      y = rect.top + rect.height * 0.5;
    }
  }
  const dx = Math.max(x, window.innerWidth - x);
  const dy = Math.max(y, window.innerHeight - y);
  const diameter = Math.ceil(Math.hypot(dx, dy) * 2.5);

  window.dispatchEvent(new CustomEvent("iridium:deploy-effect", { detail: { x, y, diameter } }));
  window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
}

/**
 * Full-screen optical refractive liquid-glass wave modeled directly on liquidglass.onemorethink.dev/docs:
 * Expands radially from the activated Download button or Slider as a thick Gaussian-feathered
 * donut lens (`backdrop-filter: blur(...)`) with a luminous ice-blue/white refractive halo
 * that bends and blurs the page beneath it as it sweeps past the viewport.
 */
export function LiquidDeployOverlay() {
  const prefersReduced = useReducedMotion();
  const [bursts, setBursts] = useState<DeployBurst[]>([]);
  const seqRef = useRef(1);

  useEffect(() => {
    const timers = new Set<number>();
    const onDeploy = (e: Event) => {
      if (prefersReduced) return;
      const detail = (e as CustomEvent<{ x?: number; y?: number; diameter?: number }>).detail;
      const x = typeof detail?.x === "number" ? detail.x : window.innerWidth * 0.5;
      const y = typeof detail?.y === "number" ? detail.y : window.innerHeight * 0.5;
      const diameter =
        typeof detail?.diameter === "number"
          ? detail.diameter
          : Math.ceil(Math.hypot(window.innerWidth, window.innerHeight) * 2.35);

      const id = seqRef.current++;
      setBursts((prev) => [...prev.slice(-2), { id, x, y, diameter }]);
      const t = window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
        timers.delete(t);
      }, 1050);
      timers.add(t);
    };

    window.addEventListener("iridium:deploy-effect", onDeploy);
    return () => {
      window.removeEventListener("iridium:deploy-effect", onDeploy);
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, [prefersReduced]);

  if (prefersReduced) return null;

  const ringMask =
    "radial-gradient(circle, transparent 40%, rgba(0,0,0,0.88) 49%, rgba(0,0,0,1) 56%, rgba(0,0,0,0.85) 63%, transparent 74%)";

  return (
    <div className="pointer-events-none fixed inset-0 z-[95] overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {bursts.map((burst) => (
          <div
            key={burst.id}
            className="pointer-events-none fixed"
            style={{ left: burst.x, top: burst.y }}
          >
            {/* Primary Thick Refractive Glass Torus Wave (blurs & refracts page underneath) */}
            <motion.div
              initial={{ width: 64, height: 64, opacity: 0.98 }}
              animate={{ width: burst.diameter, height: burst.diameter, opacity: [0.98, 0.94, 0] }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 0.92,
                ease: [0.16, 1, 0.3, 1],
                opacity: { duration: 0.92, times: [0, 0.62, 1], ease: "easeOut" },
              }}
              className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                backdropFilter: "blur(18px) saturate(215%) brightness(1.22)",
                WebkitBackdropFilter: "blur(18px) saturate(215%) brightness(1.22)",
                maskImage: ringMask,
                WebkitMaskImage: ringMask,
                background:
                  "radial-gradient(circle, transparent 42%, rgba(92,184,255,0.16) 49%, rgba(220,242,255,0.42) 55%, rgba(56,148,255,0.28) 60%, rgba(24,84,218,0.12) 66%, transparent 74%)",
              }}
            />

            {/* Crisp Luminous Specular Rim Crest riding the front of the wave */}
            <motion.div
              initial={{ width: 58, height: 58, opacity: 0.9 }}
              animate={{
                width: burst.diameter * 0.98,
                height: burst.diameter * 0.98,
                opacity: [0.9, 0.72, 0],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 0.88,
                ease: [0.16, 1, 0.3, 1],
                opacity: { duration: 0.88, times: [0, 0.55, 1], ease: "easeOut" },
              }}
              className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, transparent 49%, rgba(255,255,255,0.34) 54.5%, rgba(110,198,255,0.22) 58%, transparent 66%)",
              }}
            />

            {/* Delicate atmospheric micro-sparkles inside the blast radius */}
            {SPARKS.map((sp, idx) => (
              <motion.span
                key={idx}
                initial={{ x: 0, y: 0, opacity: 0, scale: 0.5 }}
                animate={{
                  x: sp.dx,
                  y: sp.dy,
                  opacity: [0, 0.85, 0],
                  scale: [0.5, 1.15, 0.4],
                }}
                transition={{
                  duration: 0.68,
                  delay: sp.delay,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#DCEEFF] shadow-[0_0_8px_rgba(110,205,255,0.9)]"
                style={{ width: sp.size, height: sp.size }}
              />
            ))}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}

interface GlassActionButtonProps {
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  href?: string;
  target?: string;
  rel?: string;
  tone?: "light" | "crimson" | "glass";
  size?: "sm" | "md";
  deployEffect?: boolean;
  className?: string;
}

/**
 * Inspired by liquidglass.onemorethink.dev/docs ("Action Button"):
 *  1) Gooey silhouette layer (`filter: url(#iridium-gooey)`) where the detached circular droplet
 *     melts cleanly into the capsule pill.
 *  2) As the droplet fuses, the pill flashes bright cyan-aqua (`scale 1.16`), fires the global
 *     refractive torus shockwave, and springs smoothly down (`scale 1.0`) to deep cobalt glass.
 */
export function GlassActionButton({
  label,
  icon,
  onClick,
  href,
  target,
  rel,
  tone = "light",
  size = "md",
  deployEffect = false,
  className = "",
}: GlassActionButtonProps) {
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [stage, setStage] = useState<"idle" | "merging" | "flashing" | "settled">("idle");
  const timersRef = useRef<number[]>([]);
  const elRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleTrigger = (e: React.MouseEvent<HTMLElement>) => {
    if (!deployEffect || prefersReduced) {
      window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
      onClick?.();
      return;
    }

    if (stage !== "idle") return;

    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const clientX = e.clientX || undefined;
    const clientY = e.clientY || undefined;
    setStage("merging");

    const t1 = window.setTimeout(() => {
      setStage("flashing");
      triggerLiquidDeployEffect(elRef.current, clientX, clientY);
    }, 220);

    const t2 = window.setTimeout(() => {
      setStage("settled");
    }, 440);

    const t3 = window.setTimeout(() => {
      onClick?.();
    }, 580);

    const t4 = window.setTimeout(() => {
      setStage("idle");
    }, 1550);

    timersRef.current.push(t1, t2, t3, t4);
  };

  const isMerging = stage === "merging";
  const isFlashing = stage === "flashing";
  const isSettled = stage === "settled";
  const merged = stage !== "idle";
  const isSm = size === "sm";

  const gooColorClass = isFlashing
    ? "bg-[#30D1FF]"
    : isSettled
      ? "bg-[#0E66EC]"
      : isMerging
        ? "bg-[#1890FF]"
        : tone === "crimson"
          ? "bg-[#D91F2C]"
          : tone === "glass"
            ? "bg-[#242834]"
            : "bg-[#F5F5F5]";

  const textToneClass =
    isFlashing || isSettled || isMerging
      ? "text-white"
      : tone === "crimson"
        ? "text-white"
        : tone === "glass"
          ? "text-[#F5F5F5]"
          : "text-[#070809]";

  const orbGapPx = isSm ? 9 : 12;
  const orbSizeClass = isSm ? "size-9" : "size-11";
  const pillHeightClass = isSm ? "h-9 px-4 text-xs" : "h-12 px-6 text-sm";

  const orbTransform = merged
    ? isSm
      ? "translate3d(-34px, 0, 0) scale(0.74)"
      : "translate3d(-44px, 0, 0) scale(0.76)"
    : hovered
      ? "translate3d(4px, 0, 0) scale(1.06)"
      : "translate3d(0, 0, 0) scale(1)";

  const pillTransform = isFlashing
    ? "scale(1.16)"
    : isSettled
      ? "scale(1)"
      : isMerging
        ? "scaleX(1.05) scaleY(0.95)"
        : hovered
          ? "scale(1.015)"
          : "scale(1)";

  const content = (
    <span className="relative inline-flex shrink-0 items-center select-none whitespace-nowrap">
      {/* Glow aura behind pill during cyan flash & cobalt settle */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-full blur-lg transition-all duration-300 ${
          isFlashing
            ? "scale-125 bg-[#30D1FF]/65 opacity-100"
            : isSettled
              ? "bg-[#0E66EC]/45 opacity-100"
              : isMerging
                ? "bg-[#1890FF]/40 opacity-100"
                : tone === "crimson"
                  ? "bg-[#D91F2C]/30 opacity-85"
                  : "bg-white/10 opacity-0 group-hover/deploy:opacity-75"
        }`}
      />

      {/* Layer 1: Gooey Metaball Silhouette Layer */}
      <span
        aria-hidden="true"
        className="pointer-events-none relative inline-flex items-center"
        style={{ filter: "url(#iridium-gooey)" }}
      >
        <span
          className={`inline-flex items-center rounded-full font-semibold transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.28,1.35,0.4,1)] ${pillHeightClass} ${gooColorClass}`}
          style={{ transform: pillTransform }}
        >
          <span className="inline-flex items-center gap-2 opacity-0">
            {merged && <span className={isSm ? "size-3.5" : "size-4"} />}
            <span>{label}</span>
          </span>
        </span>

        <span
          className={`inline-block shrink-0 rounded-full transition-[transform,background-color] duration-400 ease-[cubic-bezier(0.32,1.35,0.4,1)] ${orbSizeClass} ${gooColorClass}`}
          style={{
            marginLeft: `${orbGapPx}px`,
            transform: orbTransform,
          }}
        />
      </span>

      {/* Layer 2: Crisp Specular Rim + Text + Icon Overlay */}
      <span className="pointer-events-none absolute inset-0 flex items-center">
        <span
          className={`relative inline-flex items-center justify-center rounded-full font-semibold transition-[transform,color] duration-300 ease-[cubic-bezier(0.28,1.35,0.4,1)] ${pillHeightClass} ${textToneClass}`}
          style={{
            transform: pillTransform,
            boxShadow:
              isFlashing || isSettled
                ? "inset 0 1.5px 0 rgba(255,255,255,0.62), inset 0 -1px 0 rgba(0,25,90,0.28)"
                : tone === "glass" && !merged
                  ? "inset 0 1.25px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(255,255,255,0.18)"
                  : "inset 0 1.25px 0 rgba(255,255,255,0.72), inset 0 -1px 0 rgba(0,0,0,0.12)",
          }}
        >
          <span className="inline-flex items-center gap-2">
            {isMerging && <Loader2 className={`${isSm ? "size-3.5" : "size-4"} animate-spin`} />}
            {(isFlashing || isSettled) && (
              <Check className={`${isSm ? "size-3.5" : "size-4"} stroke-[2.5]`} />
            )}
            <span>{label}</span>
          </span>
        </span>

        <span
          aria-hidden="true"
          className={`relative flex shrink-0 items-center justify-center rounded-full transition-[transform,opacity,color] duration-400 ease-[cubic-bezier(0.32,1.35,0.4,1)] ${orbSizeClass} ${textToneClass}`}
          style={{
            marginLeft: `${orbGapPx}px`,
            transform: orbTransform,
            opacity: merged ? 0 : 1,
            boxShadow:
              tone === "glass" && !merged
                ? "inset 0 1.25px 0 rgba(255,255,255,0.55)"
                : "inset 0 1.25px 0 rgba(255,255,255,0.72)",
          }}
        >
          {icon ?? <ArrowRight className={isSm ? "size-3.5" : "size-4"} />}
        </span>
      </span>
    </span>
  );

  if (href) {
    return (
      <a
        ref={(node) => {
          elRef.current = node;
        }}
        href={href}
        target={target}
        rel={rel}
        onClick={handleTrigger}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        className={`group/deploy inline-flex shrink-0 items-center no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#30D1FF] ${className}`.trim()}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      ref={(node) => {
        elRef.current = node;
      }}
      type="button"
      onClick={handleTrigger}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className={`group/deploy inline-flex shrink-0 items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#30D1FF] ${className}`.trim()}
    >
      {content}
    </button>
  );
}

interface GlassTabsOption<T extends string> {
  id: T;
  label: string;
}

interface GlassTabsProps<T extends string> {
  options: readonly GlassTabsOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Inspired by bilalgursen/liquid-glass ("Travel" verb):
 * A refractive convex glass lens pill that smoothly glides and stretches horizontally
 * across tabs with spring overshoot.
 */
export function GlassTabs<T extends string>({
  options,
  value,
  onChange,
  className = "",
}: GlassTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [lensRect, setLensRect] = useState<{ left: number; width: number }>({ left: 4, width: 0 });
  const [stretching, setStretching] = useState(false);

  const measure = useCallback(() => {
    const activeBtn = btnRefs.current[value];
    if (!activeBtn) return;
    setLensRect({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
    });
  }, [value]);

  useEffect(() => {
    measure();
    setStretching(true);
    const id = window.setTimeout(() => setStretching(false), 260);
    return () => window.clearTimeout(id);
  }, [measure]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  return (
    <div
      ref={containerRef}
      className={`liquid-glass liquid-pull relative inline-flex items-center rounded-2xl p-1 ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className="liquid-glass-lens pointer-events-none absolute top-1 bottom-1 left-0 rounded-xl"
        style={{
          width: `${lensRect.width}px`,
          transform: `translate3d(${lensRect.left}px, 0, 0) scaleX(${stretching ? 1.09 : 1}) scaleY(${
            stretching ? 0.92 : 1
          })`,
          transition:
            "transform 0.44s cubic-bezier(0.28, 1.35, 0.45, 1), width 0.42s cubic-bezier(0.28, 1.35, 0.45, 1)",
        }}
      />
      {options.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              btnRefs.current[tab.id] = el;
            }}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative z-10 shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:px-4 ${
              active ? "text-[#FFFFFF]" : "text-[#A8ADB8] hover:text-[#F5F5F5]"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

interface GlassSlideToConfirmProps {
  label?: string;
  confirmedLabel?: string;
  onConfirm: () => void;
  compact?: boolean;
  immediateConfirm?: boolean;
  className?: string;
}

/**
 * Inspired by liquidglass.onemorethink.dev/docs:
 * Glass track + sliding liquid thumb orb inside `#iridium-gooey` silhouette layer;
 * on slide completion the thumb melts into the pill, flashes luminous cyan with a pop,
 * launches the full-screen refractive glass wave, and settles to deep cobalt glass.
 */
export function GlassSlideToConfirm({
  label = "Slide to download",
  confirmedLabel = "Notice open",
  onConfirm,
  compact = false,
  immediateConfirm = false,
  className = "",
}: GlassSlideToConfirmProps) {
  const prefersReduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLButtonElement>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<"idle" | "merging" | "flashing" | "settled">("idle");
  const startXRef = useRef(0);
  const maxTravelRef = useRef(compact ? 120 : 180);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const THUMB_SIZE = compact ? 34 : 44;
  const PAD = compact ? 6 : 8;

  const completeAction = useCallback(() => {
    if (stage !== "idle") return;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    setProgress(1);

    if (prefersReduced) {
      window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
      setStage("settled");
      onConfirm();
      const tReset = window.setTimeout(() => {
        setStage("idle");
        setProgress(0);
      }, 1450);
      timersRef.current.push(tReset);
      return;
    }

    if (immediateConfirm) {
      setStage("flashing");
      triggerLiquidDeployEffect(thumbRef.current ?? trackRef.current);
      onConfirm();
      const tSettle = window.setTimeout(() => setStage("settled"), 260);
      const tReset = window.setTimeout(() => {
        setStage("idle");
        setProgress(0);
      }, 1500);
      timersRef.current.push(tSettle, tReset);
      return;
    }

    setStage("merging");
    const tFlash = window.setTimeout(() => {
      setStage("flashing");
      triggerLiquidDeployEffect(thumbRef.current ?? trackRef.current);
    }, 200);
    const tSettle = window.setTimeout(() => {
      setStage("settled");
    }, 420);
    const tFire = window.setTimeout(() => {
      onConfirm();
    }, 560);
    const tReset = window.setTimeout(() => {
      setStage("idle");
      setProgress(0);
    }, 1550);
    timersRef.current.push(tFlash, tSettle, tFire, tReset);
  }, [stage, immediateConfirm, onConfirm, prefersReduced]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (stage !== "idle") return;
    const track = trackRef.current;
    if (!track) return;
    maxTravelRef.current = Math.max(compact ? 64 : 80, track.clientWidth - THUMB_SIZE - PAD);
    startXRef.current = e.clientX - progress * maxTravelRef.current;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || stage !== "idle") return;
    const raw = (e.clientX - startXRef.current) / Math.max(1, maxTravelRef.current);
    const clamped = Math.max(0, Math.min(1, raw));
    setProgress(clamped);
    if (clamped >= 0.84) {
      setDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      completeAction();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
    if (progress >= 0.8) {
      completeAction();
    } else {
      setProgress(0);
    }
  };

  const trackWidth = trackRef.current?.clientWidth ?? (compact ? 186 : 280);
  const maxOffset = Math.max(compact ? 64 : 80, trackWidth - THUMB_SIZE - PAD);
  const thumbX = progress * maxOffset;
  const isMerging = stage === "merging";
  const isFlashing = stage === "flashing";
  const isSettled = stage === "settled";
  const isConfirmed = isFlashing || isSettled;
  const isMerged = stage !== "idle";

  const gooColor = isFlashing
    ? "bg-[#30D1FF]"
    : isSettled
      ? "bg-[#0E66EC]"
      : isMerging
        ? "bg-[#1890FF]"
        : "bg-[#D91F2C]/85";

  return (
    <div
      ref={trackRef}
      className={`liquid-glass liquid-glass-refract relative flex items-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.28,1.35,0.4,1)] ${
        compact ? "h-10 w-[186px] p-[3px] sm:h-11" : "h-13 w-full max-w-[300px] p-1"
      } ${
        isFlashing
          ? "scale-[1.1] shadow-[0_0_28px_rgba(48,209,255,0.65)]"
          : isSettled
            ? "scale-100 shadow-[0_6px_22px_rgba(14,102,236,0.45)]"
            : isMerging
              ? "scale-[1.04]"
              : ""
      } ${className}`.trim()}
    >
      {/* Layer 1: Gooey Metaball Liquid Layer fusing the thumb droplet & track progress */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center overflow-hidden rounded-full"
        style={{ filter: "url(#iridium-gooey)" }}
      >
        <span
          className={`absolute inset-y-0 left-0 rounded-full transition-[width,background-color,opacity] duration-300 ${gooColor}`}
          style={{
            width: isMerged
              ? "100%"
              : `${Math.max(0, Math.round(progress * trackWidth + (progress > 0.04 ? THUMB_SIZE * 0.55 : 0)))}px`,
            opacity: isMerged || progress > 0.03 ? 1 : 0,
          }}
        />

        <span
          className={`absolute rounded-full transition-[background-color,transform,opacity] duration-300 ${
            compact ? "top-[3px] left-[3px] size-[34px] sm:size-[38px]" : "top-1 left-1 size-11"
          } ${
            isFlashing
              ? "bg-[#30D1FF]"
              : isSettled
                ? "bg-[#0E66EC]"
                : isMerging
                  ? "bg-[#1890FF]"
                  : "bg-[#F5F5F5]"
          }`}
          style={{
            transform: isMerged
              ? `translate3d(${Math.max(0, maxOffset - (compact ? 18 : 26)).toFixed(1)}px, 0, 0) scale(0.75)`
              : `translate3d(${thumbX.toFixed(1)}px, 0, 0) scale(${dragging ? 1.08 : 1}, ${
                  dragging ? 0.92 : 1
                })`,
          }}
        />
      </div>

      {/* Layer 2: Crisp Unblurred Typography Overlay */}
      <span
        className={`pointer-events-none relative z-10 w-full whitespace-nowrap text-center font-mono uppercase transition-all duration-300 ${
          isConfirmed ? "font-semibold text-white" : "text-[#F5F5F5]"
        } ${
          compact
            ? isMerged
              ? "px-3 text-[9.5px] tracking-[0.14em]"
              : "pl-9 pr-3 text-[9.5px] tracking-[0.12em]"
            : isMerged
              ? "px-4 text-[11px] tracking-[0.16em]"
              : "pl-12 pr-4 text-[11px] tracking-[0.16em]"
        }`}
        style={{
          opacity: isMerged ? 1 : Math.max(0.3, 1 - progress * 0.78),
        }}
      >
        <span className="inline-flex items-center justify-center gap-1.5">
          {isMerging && (
            <Loader2 className={compact ? "size-3 animate-spin" : "size-3.5 animate-spin"} />
          )}
          {isConfirmed && (
            <Check className={compact ? "size-3 stroke-[2.5]" : "size-3.5 stroke-[2.5]"} />
          )}
          <span>{isMerging ? "Preparing..." : isConfirmed ? confirmedLabel : label}</span>
        </span>
      </span>

      {/* Layer 3: Interactive Thumb Hit Target + Icon */}
      <button
        ref={thumbRef}
        type="button"
        aria-label={label}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            completeAction();
          }
        }}
        className={`liquid-glass-lens absolute z-20 flex cursor-grab items-center justify-center rounded-full text-white active:cursor-grabbing ${
          compact ? "top-[3px] left-[3px] size-[34px] sm:size-[38px]" : "top-1 left-1 size-11"
        } ${
          dragging
            ? ""
            : "transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.3,1.35,0.45,1)]"
        }`}
        style={{
          opacity: isMerged ? 0 : 1,
          transform: `translate3d(${thumbX.toFixed(1)}px, 0, 0) scale(${dragging ? 1.08 : 1}, ${
            dragging ? 0.92 : 1
          })`,
        }}
      >
        <ArrowRight className={compact ? "size-3.5 text-white" : "size-4 text-white"} />
      </button>
    </div>
  );
}
