import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check } from "lucide-react";

interface GlassActionButtonProps {
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  href?: string;
  target?: string;
  rel?: string;
  tone?: "light" | "crimson" | "glass";
  className?: string;
}

/**
 * Inspired by bilalgursen/liquid-glass ("Merge" verb):
 * A crystal pill capsule paired with a detached orbiting liquid droplet orb
 * that stretches outward on hover and merges into the body on press/click.
 */
export function GlassActionButton({
  label,
  icon,
  onClick,
  href,
  target,
  rel,
  tone = "light",
  className = "",
}: GlassActionButtonProps) {
  const [hovered, setHovered] = useState(false);
  const [merged, setMerged] = useState(false);
  const timerRef = useRef<number>(0);

  useEffect(() => {
    return () => window.clearTimeout(timerRef.current);
  }, []);

  const triggerMerge = () => {
    setMerged(true);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setMerged(false), 380);
  };

  const pillTone =
    tone === "crimson"
      ? "bg-[#D91F2C]/90 text-white shadow-[0_14px_38px_rgba(217,31,44,0.34)]"
      : tone === "glass"
        ? "liquid-glass-strong liquid-glass-refract text-[#F5F5F5]"
        : "bg-[#F5F5F5]/95 text-[#070809] shadow-[0_14px_38px_rgba(217,31,44,0.22)]";

  const orbTone =
    tone === "crimson"
      ? "bg-[#FF3B4A] text-white"
      : tone === "glass"
        ? "liquid-glass-strong text-[#F5F5F5]"
        : "bg-[#F5F5F5]/95 text-[#070809]";

  const content = (
    <span
      className="relative inline-flex shrink-0 items-center whitespace-nowrap"
      style={{ filter: "url(#iridium-gooey)" }}
    >
      <span
        className={`relative z-10 inline-flex h-12 items-center gap-2.5 rounded-full px-6 text-sm font-semibold transition-transform duration-300 ease-[cubic-bezier(0.3,1.35,0.45,1)] ${pillTone}`}
        style={{
          transform: merged ? "scaleX(1.035) scaleY(0.95)" : hovered ? "scale(1.015)" : "scale(1)",
        }}
      >
        <span>{label}</span>
      </span>

      <span
        aria-hidden="true"
        className={`relative z-0 flex size-11 shrink-0 items-center justify-center rounded-full transition-transform duration-400 ease-[cubic-bezier(0.3,1.4,0.4,1)] ${orbTone}`}
        style={{
          marginLeft: "-10px",
          transform: merged
            ? "translate3d(-20px, 0, 0) scale(0.84)"
            : hovered
              ? "translate3d(12px, 0, 0) scale(1.08)"
              : "translate3d(4px, 0, 0) scale(1)",
        }}
      >
        {icon ?? <ArrowRight className="size-4" />}
      </span>
    </span>
  );

  if (href) {
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        onClick={() => {
          triggerMerge();
          onClick?.();
        }}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        className={`inline-flex shrink-0 items-center no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D91F2C] ${className}`.trim()}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        triggerMerge();
        onClick?.();
      }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className={`inline-flex shrink-0 items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D91F2C] ${className}`.trim()}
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
  className?: string;
}

/**
 * Inspired by bilalgursen/liquid-glass ("Drag" verb) & macOS Slide-to-Unlock:
 * Translucent glass track with an optically refracting spring thumb.
 */
export function GlassSlideToConfirm({
  label = "Slide to download",
  confirmedLabel = "Opening notice",
  onConfirm,
  compact = false,
  className = "",
}: GlassSlideToConfirmProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const startXRef = useRef(0);
  const maxTravelRef = useRef(compact ? 120 : 180);

  const THUMB_SIZE = compact ? 34 : 44;
  const PAD = compact ? 6 : 8;

  const completeAction = useCallback(() => {
    setConfirmed(true);
    setProgress(1);
    onConfirm();
    window.setTimeout(() => {
      setConfirmed(false);
      setProgress(0);
    }, 1500);
  }, [onConfirm]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (confirmed) return;
    const track = trackRef.current;
    if (!track) return;
    maxTravelRef.current = Math.max(compact ? 64 : 80, track.clientWidth - THUMB_SIZE - PAD);
    startXRef.current = e.clientX - progress * maxTravelRef.current;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || confirmed) return;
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

  return (
    <div
      ref={trackRef}
      className={`liquid-glass liquid-glass-refract relative flex items-center overflow-hidden rounded-full ${
        compact ? "h-10 w-[186px] p-[3px] sm:h-11" : "h-13 w-full max-w-[300px] p-1"
      } ${className}`.trim()}
    >
      {/* Subtle progress luminance fill */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#D91F2C]/30 to-[#FF3B4A]/55 transition-[width] duration-150"
        style={{ width: `${Math.round(progress * 100)}%` }}
      />

      <span
        className={`pointer-events-none relative z-10 w-full whitespace-nowrap text-center font-mono uppercase text-[#E6EAF2] transition-opacity ${
          compact
            ? "pl-9 pr-3 text-[9.5px] tracking-[0.12em]"
            : "pl-12 pr-4 text-[11px] tracking-[0.16em]"
        }`}
        style={{ opacity: Math.max(0.28, 1 - progress * 0.78) }}
      >
        {confirmed ? confirmedLabel : label}
      </span>

      <button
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
          dragging ? "" : "transition-transform duration-300 ease-[cubic-bezier(0.3,1.35,0.45,1)]"
        }`}
        style={{
          transform: `translate3d(${thumbX.toFixed(1)}px, 0, 0) scale(${
            dragging ? 1.08 : 1
          }, ${dragging ? 0.94 : 1})`,
        }}
      >
        {confirmed ? (
          <Check className={compact ? "size-3.5 text-[#36D67E]" : "size-4 text-[#36D67E]"} />
        ) : (
          <ArrowRight className={compact ? "size-3.5" : "size-4"} />
        )}
      </button>
    </div>
  );
}
