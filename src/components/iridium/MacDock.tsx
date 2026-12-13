import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Activity,
  AppWindow,
  Compass,
  Download,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import type { SceneMood } from "./CinematicScene";
import { GlassSlideToConfirm } from "./LiquidGlassUI";

interface MacDockProps {
  mood: SceneMood;
  onMoodChange: (mood: SceneMood) => void;
  onOpenDownload: () => void;
  glassShattered: boolean;
  scrollPct: number;
  toastMsg: string | null;
  onNotify: (msg: string) => void;
  refractionScale: number;
  onRefractionChange: (val: number) => void;
  dispersion: number;
  onDispersionChange: (val: number) => void;
}

const DEFAULT_BLUR = 10;
const DEFAULT_REFRACTION = 34;
const DEFAULT_DISPERSION = 4;
const DEFAULT_ELASTIC = 1.05;

export function MacDock({
  mood,
  onMoodChange,
  onOpenDownload,
  glassShattered,
  scrollPct,
  toastMsg,
  onNotify,
  refractionScale,
  onRefractionChange,
  dispersion,
  onDispersionChange,
}: MacDockProps) {
  const prefersReduced = useReducedMotion();
  const [tweaksOpen, setTweaksOpen] = useState(false);
  const [blurPx, setBlurPx] = useState(DEFAULT_BLUR);
  const [elastic, setElastic] = useState(DEFAULT_ELASTIC);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pointerX, setPointerX] = useState<number | null>(null);

  const dockRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--glass-blur", `${blurPx}px`);
    root.style.setProperty("--glass-strong-blur", `${Math.min(34, blurPx + 4)}px`);
  }, [blurPx]);

  useEffect(() => {
    document.documentElement.style.setProperty("--glass-elastic", String(elastic));
  }, [elastic]);

  const resetTweaks = () => {
    setBlurPx(DEFAULT_BLUR);
    onRefractionChange(DEFAULT_REFRACTION);
    onDispersionChange(DEFAULT_DISPERSION);
    setElastic(DEFAULT_ELASTIC);
    onMoodChange("crimson");
    window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
    onNotify("macOS Liquid Glass defaults restored");
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const getScaleStyle = (idx: number) => {
    if (pointerX === null) {
      return { transform: "translate3d(0, 0, 0) scale(1)" };
    }
    const el = itemRefs.current[idx];
    if (!el) return { transform: "translate3d(0, 0, 0) scale(1)" };
    const rect = el.getBoundingClientRect();
    const center = rect.left + rect.width * 0.5;
    const dist = Math.abs(pointerX - center);
    const bell = Math.exp(-(dist * dist) / 3000);
    const scale = 1 + bell * 0.34;
    const lift = -(bell * 8);
    return {
      transform: `translate3d(0, ${lift.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
    };
  };

  const dockItems = [
    {
      key: "top",
      label: "Hero",
      icon: <Compass className="size-4.5" />,
      active: scrollPct < 15,
      tint: "text-[#F5F5F5]",
      onClick: () => scrollToSection("top"),
    },
    {
      key: "interface",
      label: "Interface",
      icon: <AppWindow className="size-4.5" />,
      active: scrollPct >= 15 && scrollPct < 45,
      tint: "text-[#D6DCE5]",
      onClick: () => scrollToSection("interface"),
    },
    {
      key: "capabilities",
      label: "Capabilities",
      icon: <Layers className="size-4.5" />,
      active: scrollPct >= 45 && scrollPct < 68,
      tint: "text-[#D6DCE5]",
      onClick: () => scrollToSection("capabilities"),
    },
    {
      key: "status",
      label: "Monitor",
      icon: <Activity className="size-4.5" />,
      active: scrollPct >= 68 && scrollPct < 88,
      tint: "text-[#36D67E]",
      onClick: () => scrollToSection("status"),
    },
    {
      key: "scatter",
      label: "Scatter Sky",
      icon: <Sparkles className="size-4.5 text-[#FF3B4A]" />,
      active: false,
      tint: "text-[#FF3B4A]",
      onClick: () => {
        window.dispatchEvent(new CustomEvent("iridium:scatter-sky"));
        window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
        onNotify("Meteor shower & shard impulse");
      },
    },
    {
      key: "glass",
      label: glassShattered ? "Reassemble Pane" : "Shatter Pane",
      icon: <RotateCcw className={`size-4.5 ${glassShattered ? "text-[#FF3B4A]" : ""}`} />,
      active: glassShattered,
      tint: "text-[#F5F5F5]",
      onClick: () => {
        window.dispatchEvent(new CustomEvent("iridium:glass-toggle"));
        onNotify(glassShattered ? "Glass pane reassembled" : "Glass pane shattered");
      },
    },
    {
      key: "tweaks",
      label: "Control Center",
      icon: <SlidersHorizontal className="size-4.5" />,
      active: tweaksOpen,
      tint: "text-[#F5F5F5]",
      onClick: () => setTweaksOpen((prev) => !prev),
    },
    {
      key: "download",
      label: "Download Iridium",
      icon: <Download className="size-4.5" />,
      active: false,
      accent: true,
      tint: "text-[#070809]",
      onClick: onOpenDownload,
    },
  ];

  return (
    <>
      {/* Dimmed Scrim Behind Open Dock Control Center for Effortless Reading Over Page */}
      <AnimatePresence>
        {tweaksOpen && (
          <motion.div
            key="control-center-scrim"
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            aria-hidden="true"
            onClick={() => setTweaksOpen(false)}
            className="fixed inset-0 z-30 bg-[#050608]/62 backdrop-blur-sm"
          />
        )}
      </AnimatePresence>

      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex flex-col items-center gap-2.5 px-3">
        {/* Live Feedback Capsule */}
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              key="dock-toast"
              role="status"
              aria-live="polite"
              initial={prefersReduced ? false : { opacity: 0, y: 10, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 420, damping: 28 }}
              className="liquid-glass-modal pointer-events-none rounded-full px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F5F5F5]"
            >
              {toastMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* macOS Control Center — High-Contrast Optical Liquid Glass Sheet with Genie Pop */}
        <AnimatePresence>
          {tweaksOpen && (
            <motion.div
              key="control-center-sheet"
              role="dialog"
              aria-label="macOS Control Center Liquid Glass settings"
              initial={
                prefersReduced ? false : { opacity: 0, scale: 0.84, y: 32, filter: "blur(12px)" }
              }
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.88, y: 20, filter: "blur(10px)" }
              }
              transition={{ type: "spring", stiffness: 360, damping: 27 }}
              className="liquid-glass-modal liquid-pull pointer-events-auto w-full max-w-[360px] rounded-[26px] p-4.5"
            >
              <div className="flex items-center justify-between border-b border-white/14 pb-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTweaksOpen(false)}
                    aria-label="Close control center"
                    className="size-2.5 rounded-full bg-[#FF5F57] transition-transform hover:scale-125"
                  />
                  <span className="size-2.5 rounded-full bg-[#FEBC2E]" aria-hidden="true" />
                  <span className="size-2.5 rounded-full bg-[#28C840]" aria-hidden="true" />
                  <span className="ml-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#FFFFFF]">
                    Control Center
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={resetTweaks}
                    className="liquid-squish rounded-lg px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#D0D5DF] hover:bg-white/[0.12] hover:text-white"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setTweaksOpen(false)}
                    aria-label="Close control center"
                    className="liquid-squish inline-flex size-6 items-center justify-center rounded-lg text-[#D0D5DF] hover:bg-white/[0.12] hover:text-white"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3.5 space-y-3 font-mono text-[11px]">
                <label className="block">
                  <div className="mb-1 flex items-center justify-between text-[#D0D5DF]">
                    <span className="uppercase tracking-[0.14em]">Frost Blur</span>
                    <span className="tabular-nums text-[#FFFFFF]">{blurPx}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={28}
                    step={1}
                    value={blurPx}
                    onChange={(e) => setBlurPx(Number(e.target.value))}
                    className="mac-slider w-full"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex items-center justify-between text-[#D0D5DF]">
                    <span className="uppercase tracking-[0.14em]">Bezel Refraction</span>
                    <span className="tabular-nums text-[#FFFFFF]">{refractionScale}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={72}
                    step={2}
                    value={refractionScale}
                    onChange={(e) => onRefractionChange(Number(e.target.value))}
                    className="mac-slider w-full"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex items-center justify-between text-[#D0D5DF]">
                    <span className="uppercase tracking-[0.14em]">Prism Dispersion</span>
                    <span className="tabular-nums text-[#FFFFFF]">{dispersion}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={14}
                    step={1}
                    value={dispersion}
                    onChange={(e) => onDispersionChange(Number(e.target.value))}
                    className="mac-slider w-full"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex items-center justify-between text-[#D0D5DF]">
                    <span className="uppercase tracking-[0.14em]">Stretch Elasticity</span>
                    <span className="tabular-nums text-[#FFFFFF]">{elastic.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.8}
                    step={0.1}
                    value={elastic}
                    onChange={(e) => setElastic(Number(e.target.value))}
                    className="mac-slider w-full"
                  />
                </label>

                <div className="border-t border-white/14 pt-2.5">
                  <span className="mb-2 block text-[10px] uppercase tracking-[0.16em] text-[#B4BAC6]">
                    Atmosphere Core
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["crimson", "titanium", "emerald"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          onMoodChange(m);
                          window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
                          onNotify(`Atmosphere: ${m}`);
                        }}
                        className={`liquid-squish rounded-xl py-1.5 text-[10px] uppercase tracking-[0.14em] transition ${
                          mood === m
                            ? "liquid-glass-lens font-semibold text-white"
                            : "bg-white/[0.08] text-[#D0D5DF] hover:bg-white/[0.14] hover:text-white"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* macOS Tahoe Floating Crystal Glass Dock */}
        <nav
          ref={dockRef}
          aria-label="macOS quick action dock"
          onPointerMove={(e) => {
            if (e.pointerType !== "touch") setPointerX(e.clientX);
          }}
          onPointerLeave={() => {
            setPointerX(null);
            setHoveredIdx(null);
          }}
          className="liquid-glass-strong liquid-glass-refract liquid-pull pointer-events-auto flex max-w-full items-center gap-1.5 rounded-[24px] px-2.5 py-2 sm:gap-2 sm:px-3"
        >
          {dockItems.map((item, idx) => {
            const isSeparatorBefore = idx === 4 || idx === 7;
            const isDownloadItem = item.key === "download";
            return (
              <div key={item.key} className="relative flex items-center gap-1.5 sm:gap-2">
                {isSeparatorBefore && (
                  <span
                    className="mx-0.5 hidden h-6 w-px bg-white/20 sm:block"
                    aria-hidden="true"
                  />
                )}

                {hoveredIdx === idx && (
                  <span className="liquid-glass-modal pointer-events-none absolute -top-11 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-xl px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#FFFFFF] sm:block">
                    {item.label}
                  </span>
                )}

                <button
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={item.onClick}
                  onPointerEnter={() => setHoveredIdx(idx)}
                  onPointerLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                  aria-label={item.label}
                  className={`relative flex size-10 items-center justify-center rounded-[14px] transition-[background-color,color,transform] duration-150 ease-out sm:size-11 ${
                    item.accent
                      ? "bg-[#F5F5F5] text-[#070809] shadow-[0_6px_20px_rgba(217,31,44,0.28)] hover:bg-[#D91F2C] hover:text-white"
                      : item.active
                        ? "liquid-glass-lens text-white"
                        : `mac-tile ${item.tint} hover:brightness-115`
                  } ${idx === 2 || idx === 3 ? "hidden sm:flex" : "flex"}`}
                  style={getScaleStyle(idx)}
                >
                  {item.icon}
                  {item.active && !item.accent && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-white shadow-[0_0_6px_#ffffff]"
                    />
                  )}
                </button>

                {/* Expandable Slide to download right beside the download button on the dockbar */}
                {isDownloadItem && (
                  <div className="flex items-center pl-1.5">
                    <GlassSlideToConfirm
                      compact
                      label="Slide to download"
                      confirmedLabel="Notice open"
                      onConfirm={onOpenDownload}
                    />
                  </div>
                )}
              </div>
            );
          })}

          <span
            className="hidden border-l border-white/20 pl-2.5 pr-1 font-mono text-[10px] tabular-nums tracking-[0.14em] text-[#D6DCE5] md:inline-block"
            aria-hidden="true"
          >
            {String(scrollPct).padStart(3, "0")}%
          </span>
        </nav>
      </div>
    </>
  );
}
