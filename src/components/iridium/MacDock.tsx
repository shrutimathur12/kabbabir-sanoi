import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Activity,
  AppWindow,
  Check,
  Compass,
  Download,
  Layers,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { SceneMood } from "./CinematicScene";
import { IceFrostOverlay } from "./IceFrostOverlay";
import { GlassSlideToConfirm, triggerLiquidDeployEffect } from "./LiquidGlassUI";
import {
  isHapticsEnabled,
  isSoundEnabled,
  setHapticsEnabled,
  setSoundEnabled,
} from "@/lib/iridiumFeedback";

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
const DEFAULT_REFRACTION = 12;
const DEFAULT_DISPERSION = 2;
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
  const [soundOn, setSoundOn] = useState(true);
  const [hapticsOn, setHapticsOn] = useState(true);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pointerX, setPointerX] = useState<number | null>(null);
  const [dockDownloadStage, setDockDownloadStage] = useState<
    "idle" | "merging" | "flashing" | "settled"
  >("idle");
  const dockDeployTimersRef = useRef<number[]>([]);

  const dockRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    setHapticsOn(isHapticsEnabled());
    return () => {
      dockDeployTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const triggerDockDownload = (el?: HTMLElement | null) => {
    if (prefersReduced) {
      window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
      onOpenDownload();
      return;
    }
    if (dockDownloadStage !== "idle") return;
    dockDeployTimersRef.current.forEach((id) => window.clearTimeout(id));
    dockDeployTimersRef.current = [];
    setDockDownloadStage("merging");
    const t1 = window.setTimeout(() => {
      setDockDownloadStage("flashing");
      triggerLiquidDeployEffect(el ?? itemRefs.current[7]);
    }, 220);
    const t2 = window.setTimeout(() => setDockDownloadStage("settled"), 440);
    const t3 = window.setTimeout(() => onOpenDownload(), 580);
    const t4 = window.setTimeout(() => setDockDownloadStage("idle"), 1550);
    dockDeployTimersRef.current.push(t1, t2, t3, t4);
  };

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
      label:
        dockDownloadStage === "merging"
          ? "Preparing..."
          : dockDownloadStage === "flashing" || dockDownloadStage === "settled"
            ? "Notice Ready"
            : "Download Iridium",
      icon:
        dockDownloadStage === "merging" ? (
          <Loader2 className="size-4.5 animate-spin" />
        ) : dockDownloadStage === "flashing" || dockDownloadStage === "settled" ? (
          <Check className="size-4.5 stroke-[2.5]" />
        ) : (
          <Download className="size-4.5" />
        ),
      active: false,
      accent: true,
      tint: "text-[#070809]",
      onClick: () => triggerDockDownload(itemRefs.current[7]),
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
                    max={36}
                    step={1}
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
                    max={6}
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
                    Feedback
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-no-sfx="true"
                      onClick={() => {
                        const next = !soundOn;
                        setSoundOn(next);
                        setSoundEnabled(next);
                        onNotify(next ? "Sound SFX enabled" : "Sound SFX muted");
                      }}
                      className={`liquid-squish flex items-center justify-center gap-1.5 rounded-xl py-2 text-[10px] uppercase tracking-[0.14em] transition ${
                        soundOn
                          ? "liquid-glass-lens font-semibold text-white"
                          : "bg-white/[0.08] text-[#A8ADB8] hover:bg-white/[0.14] hover:text-white"
                      }`}
                    >
                      {soundOn ? (
                        <Volume2 className="size-3.5" />
                      ) : (
                        <VolumeX className="size-3.5" />
                      )}
                      <span>{soundOn ? "SFX On" : "SFX Off"}</span>
                    </button>

                    <button
                      type="button"
                      data-no-sfx="true"
                      onClick={() => {
                        const next = !hapticsOn;
                        setHapticsOn(next);
                        setHapticsEnabled(next);
                        onNotify(next ? "Haptics enabled" : "Haptics disabled");
                      }}
                      className={`liquid-squish flex items-center justify-center gap-1.5 rounded-xl py-2 text-[10px] uppercase tracking-[0.14em] transition ${
                        hapticsOn
                          ? "liquid-glass-lens font-semibold text-white"
                          : "bg-white/[0.08] text-[#A8ADB8] hover:bg-white/[0.14] hover:text-white"
                      }`}
                    >
                      <Vibrate className="size-3.5" />
                      <span>{hapticsOn ? "Haptics On" : "Haptics Off"}</span>
                    </button>
                  </div>
                </div>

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
          className="ice-frost liquid-pull pointer-events-auto relative flex max-w-full items-center gap-1.5 rounded-[24px] px-2.5 py-2 sm:gap-2 sm:px-3"
        >
          <IceFrostOverlay density="subtle" />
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

                {isDownloadItem ? (
                  <button
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={item.onClick}
                    onPointerEnter={() => setHoveredIdx(idx)}
                    onPointerLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                    aria-label={item.label}
                    className="relative flex items-center focus:outline-none"
                    style={getScaleStyle(idx)}
                  >
                    {/* Gooey silhouette layer fusing squircle button + detached droplet */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none relative flex items-center"
                      style={{ filter: "url(#iridium-gooey)" }}
                    >
                      <span
                        className={`flex size-10 items-center justify-center rounded-[14px] transition-[background-color,transform,box-shadow] duration-300 ease-[cubic-bezier(0.28,1.35,0.4,1)] sm:size-11 ${
                          dockDownloadStage === "flashing"
                            ? "scale-[1.18] bg-[#30D1FF] shadow-[0_0_24px_rgba(48,209,255,0.75)]"
                            : dockDownloadStage === "settled"
                              ? "scale-100 bg-[#0E66EC] shadow-[0_4px_16px_rgba(14,102,236,0.5)]"
                              : dockDownloadStage === "merging"
                                ? "scale-x-105 scale-y-95 bg-[#1890FF]"
                                : "bg-[#F5F5F5]"
                        }`}
                      />
                      <span
                        className={`size-3.5 shrink-0 rounded-full transition-[background-color,transform] duration-400 ease-[cubic-bezier(0.32,1.35,0.4,1)] ${
                          dockDownloadStage === "flashing"
                            ? "bg-[#30D1FF]"
                            : dockDownloadStage === "settled"
                              ? "bg-[#0E66EC]"
                              : dockDownloadStage === "merging"
                                ? "bg-[#1890FF]"
                                : "bg-[#F5F5F5]"
                        }`}
                        style={{
                          marginLeft: "7px",
                          transform:
                            dockDownloadStage !== "idle"
                              ? "translate3d(-26px, 0, 0) scale(0.72)"
                              : hoveredIdx === idx
                                ? "translate3d(3px, 0, 0) scale(1.1)"
                                : "translate3d(0, 0, 0) scale(1)",
                        }}
                      />
                    </span>

                    {/* Crisp unblurred icon overlay */}
                    <span
                      className={`pointer-events-none absolute top-0 left-0 flex size-10 items-center justify-center rounded-[14px] transition-[color,transform] duration-300 ease-[cubic-bezier(0.28,1.35,0.4,1)] sm:size-11 ${
                        dockDownloadStage === "flashing"
                          ? "scale-[1.18] text-white"
                          : dockDownloadStage === "settled" || dockDownloadStage === "merging"
                            ? "scale-100 text-white"
                            : "text-[#070809]"
                      }`}
                    >
                      {item.icon}
                    </span>
                  </button>
                ) : (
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
                      item.active
                        ? "liquid-glass-lens text-white"
                        : `mac-tile ${item.tint} hover:brightness-115`
                    } ${idx === 2 || idx === 3 ? "hidden sm:flex" : "flex"}`}
                    style={getScaleStyle(idx)}
                  >
                    {item.icon}
                    {item.active && (
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-white shadow-[0_0_6px_#ffffff]"
                      />
                    )}
                  </button>
                )}

                {/* Slide to download right beside the download button on the dockbar */}
                {isDownloadItem && (
                  <div className="flex items-center pl-1">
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
