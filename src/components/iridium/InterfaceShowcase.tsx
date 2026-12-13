import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  FileCode2,
  Link2,
  Maximize2,
  Minus,
  Play,
  RotateCcw,
  Terminal as TerminalIcon,
  X,
} from "lucide-react";
import interfaceAsset from "@/assets/iridium-interface.png.asset.json";
import { GlassTabs } from "./LiquidGlassUI";

interface WorkspaceChapter {
  index: number;
  tickIndex: number;
  tag: string;
  title: string;
  summary: string;
}

const TOTAL_TICKS = 37;
const PER = 4;

const CHAPTERS: WorkspaceChapter[] = [
  {
    index: 0,
    tickIndex: 0,
    tag: "01. Explorer",
    title: "Structured script tree.",
    summary:
      "Keep scripts organized cleanly inside the left Explorer rail without obscuring your active code.",
  },
  {
    index: 1,
    tickIndex: 12,
    tag: "02. Workspace",
    title: "Distraction-free editor.",
    summary:
      "A sharp, high-contrast editing canvas designed for rapid iteration and clear readability.",
  },
  {
    index: 2,
    tickIndex: 24,
    tag: "03. Execution",
    title: "Immediate execution bar.",
    summary:
      "Attach and run directly from the focused top control strip without nested configuration menus.",
  },
  {
    index: 3,
    tickIndex: 36,
    tag: "04. Terminal",
    title: "Inline runtime output.",
    summary:
      "Inspect execution responses and live terminal streams cleanly anchored below your workspace.",
  },
];

interface SandboxScript {
  name: string;
  code: string;
  output: string[];
}

const SANDBOX_SCRIPTS: SandboxScript[] = [
  {
    name: "init_env.luau",
    code: `-- Iridium Runtime Verification
local env = getgenv()
local uncReady = type(hookfunction) == "function"
local suncReady = type(getscripts) == "function"

print("[IRIDIUM] Environment:", uncReady and "100% UNC" or "Limited")
print("[IRIDIUM] Extended:", suncReady and "100% sUNC" or "Pending")
return true`,
    output: [
      "[IRIDIUM] Environment: 100% UNC",
      "[IRIDIUM] Extended: 100% sUNC",
      "[OK] Dispatched in 0.4ms (preview output)",
    ],
  },
  {
    name: "remote_spy.luau",
    code: `-- Minimal Signal Inspector
local mt = getrawmetatable(game)
setreadonly(mt, false)

local oldNamecall = mt.__namecall
mt.__namecall = newcclosure(function(self, ...)
  local method = getnamecallmethod()
  return oldNamecall(self, ...)
end)`,
    output: [
      "[HOOK] Metatable attached cleanly",
      "[SPY] Listening on __namecall",
      "[OK] Hook ready in 0.6ms (preview output)",
    ],
  },
  {
    name: "fov_controller.luau",
    code: `-- Precision Viewport Override
local Players = game:GetService("Players")
local camera = workspace.CurrentCamera

if camera then
  camera.FieldOfView = 85
  print("[CAMERA] FOV locked to 85")
end`,
    output: ["[CAMERA] FOV locked to 85", "[OK] Script completed with zero warnings"],
  },
];

type ShowcaseMode = "real" | "sandbox";

export function InterfaceShowcase() {
  const prefersReduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<ShowcaseMode>("real");
  const [value, setValue] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [windowCollapsed, setWindowCollapsed] = useState(false);
  const [cinemaZoom, setCinemaZoom] = useState(false);

  // Interactive Sandbox state
  const [activeScriptIdx, setActiveScriptIdx] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [attached, setAttached] = useState(true);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    "[BOOT] Iridium workspace ready · Build 01",
    "[CONN] Client hook attached (interactive preview)",
  ]);
  const [runPulse, setRunPulse] = useState(0);

  const activeScript = SANDBOX_SCRIPTS[activeScriptIdx] ?? SANDBOX_SCRIPTS[0]!;

  // Auto-type effect inside Sandbox mode
  useEffect(() => {
    if (mode !== "sandbox") return;
    if (prefersReduced) {
      setTypedCount(activeScript.code.length);
      return;
    }

    setTypedCount(0);
    let idx = 0;
    let timer = 0;

    const step = () => {
      idx += 2;
      setTypedCount(Math.min(activeScript.code.length, idx));
      if (idx < activeScript.code.length) {
        const ch = activeScript.code[idx];
        timer = window.setTimeout(step, ch === "\n" ? 70 : 18);
      }
    };

    timer = window.setTimeout(step, 120);
    return () => window.clearTimeout(timer);
  }, [mode, activeScriptIdx, activeScript.code, prefersReduced]);

  const handleRunSandbox = () => {
    setTypedCount(activeScript.code.length);
    setRunPulse((prev) => prev + 1);
    window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
    if (!attached) {
      setTerminalLogs((prev) => [
        ...prev.slice(-4),
        `[WARN] Attach client first before executing ${activeScript.name}`,
      ]);
      return;
    }
    setTerminalLogs((prev) => [
      ...prev.slice(-3),
      `> Executing ${activeScript.name}...`,
      ...activeScript.output,
    ]);
  };

  const activeChapter = CHAPTERS.reduce((closest, item) =>
    Math.abs(item.tickIndex - value) < Math.abs(closest.tickIndex - value) ? item : closest,
  );

  const clampValue = (v: number) => Math.max(0, Math.min(TOTAL_TICKS - 1, v));

  const valueFromClientX = useCallback((clientX: number) => {
    const rail = railRef.current;
    if (!rail) return 0;
    const rect = rail.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(1, rect.width);
    return clampValue(ratio * (TOTAL_TICKS - 1));
  }, []);

  const snapNearestChapter = useCallback((currentVal: number) => {
    const nearest = CHAPTERS.reduce((prev, curr) =>
      Math.abs(curr.tickIndex - currentVal) < Math.abs(prev.tickIndex - currentVal) ? curr : prev,
    );
    setValue(nearest.tickIndex);
  }, []);

  const handleRailPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    setValue(valueFromClientX(e.clientX));
  };

  const handleRailPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rail = railRef.current;
    if (rail) {
      const rect = rail.getBoundingClientRect();
      setHoverX(e.clientX - rect.left);
    }
    if (dragging) {
      setValue(valueFromClientX(e.clientX));
    }
  };

  const handleRailPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (dragging) {
      setDragging(false);
      snapNearestChapter(value);
    }
  };

  const handleRailKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = CHAPTERS.find(
        (c) => c.index === Math.min(CHAPTERS.length - 1, activeChapter.index + 1),
      );
      if (next) setValue(next.tickIndex);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = CHAPTERS.find((c) => c.index === Math.max(0, activeChapter.index - 1));
      if (prev) setValue(prev.tickIndex);
    }
  };

  const handleStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType === "touch") return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    el.style.setProperty("--frame-rx", `${(ny * -2.2).toFixed(2)}deg`);
    el.style.setProperty("--frame-ry", `${(nx * 2.8).toFixed(2)}deg`);
  };

  const handleStageLeave = () => {
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty("--frame-rx", "0deg");
    el.style.setProperty("--frame-ry", "0deg");
  };

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
        e.preventDefault();
        setValue((prev) => clampValue(prev + e.deltaX * 0.04));
      }
    };
    rail.addEventListener("wheel", onWheel, { passive: false });
    return () => rail.removeEventListener("wheel", onWheel);
  }, []);

  const thumbPercent = (value / (TOTAL_TICKS - 1)) * 100;

  return (
    <section id="interface" className="relative z-10 py-20 sm:py-28">
      <div
        className={`mx-auto px-5 transition-[max-width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:px-8 ${
          cinemaZoom ? "max-w-7xl" : "max-w-6xl"
        }`}
      >
        {/* Clean Editorial Heading + 2-Mode Segmented Switcher (Real Interface & Live Sandbox) */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end"
        >
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#D91F2C]">
              01. Interface · Iridium in Motion
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.02em] text-[#F5F5F5] sm:text-5xl">
              Built for clarity and speed.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <GlassTabs
              options={
                [
                  { id: "real", label: "Real Interface" },
                  { id: "sandbox", label: "Live Sandbox" },
                ] as const
              }
              value={mode}
              onChange={(nextMode) => setMode(nextMode)}
            />
          </div>
        </motion.div>

        {/* Window Frame */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          style={{ perspective: "1300px" }}
        >
          <div
            ref={stageRef}
            onPointerMove={handleStageMove}
            onPointerLeave={handleStageLeave}
            className="liquid-glass-strong liquid-glass-refract liquid-pull relative overflow-hidden rounded-[26px] p-2.5 transition-[transform,box-shadow] duration-300 ease-out sm:p-4"
            style={{
              transform: "rotateX(var(--frame-rx, 0deg)) rotateY(var(--frame-ry, 0deg))",
            }}
          >
            {/* Authentic macOS Tahoe Window Titlebar Chrome */}
            <div className="mb-3 flex items-center justify-between gap-3 rounded-[16px] border border-white/12 bg-white/[0.04] px-3.5 py-2">
              <div className="group/lights flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Reset workspace view"
                  title="Reset view"
                  onClick={() => {
                    setMode("real");
                    setValue(0);
                    setWindowCollapsed(false);
                    setCinemaZoom(false);
                    window.dispatchEvent(
                      new CustomEvent("iridium:toast", { detail: { message: "Window reset" } }),
                    );
                  }}
                  className="flex size-3.5 items-center justify-center rounded-full bg-[#FF5F57] text-black/80 transition-transform hover:scale-115"
                >
                  <X className="size-2.5 opacity-0 transition-opacity group-hover/lights:opacity-100" />
                </button>
                <button
                  type="button"
                  aria-label={
                    windowCollapsed ? "Restore workspace panel" : "Minimize workspace panel"
                  }
                  title={windowCollapsed ? "Restore panel" : "Minimize panel"}
                  onClick={() => {
                    setWindowCollapsed((prev) => !prev);
                    window.dispatchEvent(
                      new CustomEvent("iridium:toast", {
                        detail: {
                          message: windowCollapsed ? "Window restored" : "Window minimized",
                        },
                      }),
                    );
                  }}
                  className="flex size-3.5 items-center justify-center rounded-full bg-[#FEBC2E] text-black/80 transition-transform hover:scale-115"
                >
                  <Minus className="size-2.5 opacity-0 transition-opacity group-hover/lights:opacity-100" />
                </button>
                <button
                  type="button"
                  aria-label={cinemaZoom ? "Exit expanded width" : "Expand workspace width"}
                  title={cinemaZoom ? "Default width" : "Expand width"}
                  onClick={() => {
                    setWindowCollapsed(false);
                    setCinemaZoom((prev) => !prev);
                    window.dispatchEvent(
                      new CustomEvent("iridium:toast", {
                        detail: {
                          message: cinemaZoom ? "Standard viewport" : "Expanded cinema viewport",
                        },
                      }),
                    );
                  }}
                  className="flex size-3.5 items-center justify-center rounded-full bg-[#28C840] text-black/80 transition-transform hover:scale-115"
                >
                  <Maximize2 className="size-2 opacity-0 transition-opacity group-hover/lights:opacity-100" />
                </button>
              </div>

              <span className="truncate font-mono text-[10px] uppercase tracking-[0.18em] text-[#D6DCE5]">
                {mode === "real"
                  ? "iridium.exe — Workspace Capture"
                  : `iridium.exe — ${activeScript.name}`}
              </span>

              <div className="flex items-center gap-2">
                <span className="hidden font-mono text-[10px] uppercase tracking-[0.16em] text-[#666B73] sm:inline">
                  WIN x64
                </span>
              </div>
            </div>

            {!windowCollapsed && (
              <>
                {mode === "real" ? (
                  <div className="relative overflow-hidden rounded-xl border border-white/12 bg-[#0A0B0D]/60">
                    <img
                      src={interfaceAsset.url}
                      alt="Iridium executor interface showing the Explorer, script workspace, and terminal"
                      className="block h-auto w-full select-none object-cover"
                      draggable={false}
                    />
                  </div>
                ) : (
                  /* Interactive Live Sandbox Mode (Workspace + Auto-Typing + Run Sparkline) */
                  <div className="overflow-hidden rounded-xl border border-white/12 bg-[#090A0D]/55 backdrop-blur-md">
                    {/* Sandbox Top Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
                      <div className="flex items-center gap-3 font-mono text-[11px] text-[#A0A3A8]">
                        <span className="font-display font-bold tracking-[0.16em] text-[#F5F5F5]">
                          IRIDIUM
                        </span>
                        <span className="text-[#666B73]">/</span>
                        <span>{activeScript.name}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAttached((prev) => !prev);
                            setTerminalLogs((prev) => [
                              ...prev.slice(-4),
                              !attached
                                ? "[CONN] Client hook attached (preview)"
                                : "[CONN] Client detached",
                            ]);
                          }}
                          className={`liquid-squish inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[11px] transition ${
                            attached
                              ? "border border-[#36D67E]/30 bg-[#36D67E]/10 text-[#36D67E]"
                              : "border border-white/15 bg-white/[0.04] text-[#A0A3A8] hover:text-[#F5F5F5]"
                          }`}
                        >
                          <Link2 className="size-3.5" />
                          {attached ? "Attached" : "Attach"}
                        </button>

                        <button
                          type="button"
                          onClick={handleRunSandbox}
                          className="liquid-squish inline-flex items-center gap-1.5 rounded-lg bg-[#D91F2C] px-3.5 py-1.5 font-mono text-[11px] font-medium text-white transition hover:bg-[#ff3241]"
                        >
                          <Play className="size-3.5 fill-current" />
                          Execute
                        </button>

                        <button
                          type="button"
                          onClick={() => setTypedCount(0)}
                          aria-label="Replay script typing"
                          className="liquid-squish inline-flex size-7 items-center justify-center rounded-lg border border-white/10 text-[#A0A3A8] hover:text-[#F5F5F5]"
                        >
                          <RotateCcw className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Sandbox Split Workspace */}
                    <div className="grid grid-cols-1 md:grid-cols-[210px_1fr]">
                      {/* Left Explorer Rail */}
                      <div className="border-b border-white/10 bg-white/[0.02] p-3 md:border-r md:border-b-0">
                        <span className="block px-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#666B73]">
                          Explorer
                        </span>
                        <div className="mt-2.5 space-y-1">
                          {SANDBOX_SCRIPTS.map((script, idx) => {
                            const selected = idx === activeScriptIdx;
                            return (
                              <button
                                key={script.name}
                                type="button"
                                onClick={() => setActiveScriptIdx(idx)}
                                className={`liquid-squish flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left font-mono text-xs transition ${
                                  selected
                                    ? "bg-white/[0.09] text-[#F5F5F5]"
                                    : "text-[#A0A3A8] hover:bg-white/[0.04] hover:text-[#F5F5F5]"
                                }`}
                              >
                                <FileCode2
                                  className={`size-3.5 shrink-0 ${
                                    selected ? "text-[#D91F2C]" : "text-[#666B73]"
                                  }`}
                                />
                                <span className="truncate">{script.name}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Mini Animated Sparkline Card */}
                        <div className="mt-5 border-t border-white/10 pt-4">
                          <div className="flex items-center justify-between font-mono text-[10px] text-[#666B73]">
                            <span>DISPATCH</span>
                            <span className="text-[#D6DCE5]">0.4ms</span>
                          </div>
                          <svg
                            key={runPulse}
                            viewBox="0 0 180 34"
                            className="mt-2 h-8 w-full overflow-visible"
                            aria-hidden="true"
                          >
                            <motion.path
                              d="M0 28 C28 28, 36 16, 62 19 C88 22, 102 8, 130 12 C152 15, 165 5, 180 4"
                              fill="none"
                              stroke="#D91F2C"
                              strokeWidth="1.8"
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
                            />
                          </svg>
                        </div>
                      </div>

                      {/* Right Code Editor + Terminal */}
                      <div className="flex flex-col justify-between">
                        <div className="min-h-[210px] p-4 font-mono text-xs leading-6 text-[#D6DCE5] sm:p-5 sm:text-[13px]">
                          <pre className="m-0 whitespace-pre-wrap break-words font-mono">
                            {activeScript.code.slice(0, typedCount)}
                            <span
                              aria-hidden="true"
                              className="iridium-caret ml-0.5 inline-block h-3.5 w-2 translate-y-0.5 bg-[#D91F2C]"
                            />
                          </pre>
                        </div>

                        {/* Simulated Inline Terminal */}
                        <div className="border-t border-white/10 bg-black/45 px-4 py-3 font-mono text-[11px]">
                          <div className="mb-2 flex items-center justify-between text-[#666B73]">
                            <span className="inline-flex items-center gap-1.5 text-[#A0A3A8]">
                              <TerminalIcon className="size-3" /> TERMINAL
                            </span>
                            <span>Interactive UI preview</span>
                          </div>
                          <div className="space-y-1 text-[#A0A3A8]">
                            {terminalLogs.map((line, i) => (
                              <div
                                key={`${i}-${line}`}
                                className={
                                  line.startsWith("[OK]")
                                    ? "text-[#36D67E]"
                                    : line.startsWith("[WARN]")
                                      ? "text-[#D91F2C]"
                                      : "text-[#D6DCE5]"
                                }
                              >
                                {line}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </motion.div>

        {/* 37-Tick Interactive Scrubber (shown when inspecting Real Interface) */}
        {mode === "real" && (
          <div className="liquid-glass-strong liquid-glass-refract liquid-pull mt-6 grid grid-cols-1 items-center gap-6 rounded-2xl p-5 lg:grid-cols-[1.15fr_0.85fr] lg:p-6">
            <div>
              <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#666B73]">
                <span>Workspace Inspection Scrubber</span>
                <span className="text-[#A0A3A8]">Drag · Click · Arrows</span>
              </div>

              <div
                ref={railRef}
                role="slider"
                tabIndex={0}
                aria-label="Inspect Iridium workspace sections"
                aria-valuemin={0}
                aria-valuemax={TOTAL_TICKS - 1}
                aria-valuenow={Math.round(value)}
                aria-valuetext={`${activeChapter.tag}: ${activeChapter.title}`}
                onPointerDown={handleRailPointerDown}
                onPointerMove={handleRailPointerMove}
                onPointerUp={handleRailPointerUp}
                onPointerLeave={() => {
                  setHoverX(null);
                  if (dragging) {
                    setDragging(false);
                    snapNearestChapter(value);
                  }
                }}
                onKeyDown={handleRailKeyDown}
                className="liquid-glass relative flex h-14 cursor-ew-resize touch-none items-end justify-between rounded-xl px-3 pt-3 pb-2.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D91F2C]"
              >
                <div
                  className="pointer-events-none absolute top-1.5 bottom-1.5 z-10 w-[2px] -translate-x-1/2 rounded-full bg-[#D91F2C] shadow-[0_0_12px_rgba(217,31,44,0.8)] transition-[left] duration-75"
                  style={{ left: `calc(${thumbPercent}% * 0.94 + 3%)` }}
                />

                {Array.from({ length: TOTAL_TICKS }, (_, idx) => {
                  const isMajor = idx % PER === 0;
                  const isChapterStop = CHAPTERS.some((c) => c.tickIndex === idx);
                  const railW = railRef.current?.clientWidth ?? 480;
                  const tickX = (idx / (TOTAL_TICKS - 1)) * railW;
                  const distFromHover = hoverX === null ? 999 : Math.abs(tickX - hoverX);
                  const bell = Math.exp(-(distFromHover * distFromHover) / 1600);
                  const nearValue = Math.exp(-Math.pow(idx - value, 2) / 6);

                  const baseH = isChapterStop ? 26 : isMajor ? 18 : 11;
                  const dynamicH = Math.round(baseH + bell * 10);
                  const opacity = Math.min(
                    1,
                    (isChapterStop ? 0.85 : isMajor ? 0.5 : 0.25) + nearValue * 0.4 + bell * 0.35,
                  );

                  return (
                    <span
                      key={idx}
                      className="pointer-events-none w-[1.5px] rounded-full bg-[#D6DCE5] transition-[height,opacity] duration-100"
                      style={{ height: `${dynamicH}px`, opacity }}
                    />
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {CHAPTERS.map((chapter) => {
                  const selected = chapter.index === activeChapter.index;
                  return (
                    <button
                      key={chapter.tag}
                      type="button"
                      onClick={() => setValue(chapter.tickIndex)}
                      className={`liquid-squish rounded-md px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition ${
                        selected
                          ? "bg-[#D91F2C] font-medium text-white"
                          : "border border-white/10 bg-white/[0.02] text-[#A0A3A8] hover:border-white/25 hover:text-[#F5F5F5]"
                      }`}
                    >
                      {chapter.tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-white/10 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
              <motion.div
                key={activeChapter.tag}
                initial={prefersReduced ? false : { opacity: 0, filter: "blur(5px)", y: 6 }}
                animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                transition={{ duration: 0.28, ease: "easeOut" }}
              >
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D91F2C]">
                  {activeChapter.tag}
                </span>
                <h3 className="mt-1.5 font-display text-xl font-bold tracking-tight text-[#F5F5F5]">
                  {activeChapter.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A0A3A8]">
                  {activeChapter.summary}
                </p>
              </motion.div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
