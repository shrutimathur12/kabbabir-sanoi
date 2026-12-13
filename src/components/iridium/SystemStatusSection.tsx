import { lazy, Suspense, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { Activity } from "lucide-react";

const SunSignalOrb = lazy(() =>
  import("./SunSignalOrb").then((mod) => ({ default: mod.SunSignalOrb })),
);

const STATE_PANELS = [
  {
    id: "connection",
    label: "Connection",
    state: "READY",
    summary:
      "Direct attach channel positioned in the primary workspace bar for immediate hook readiness.",
  },
  {
    id: "runtime",
    label: "Runtime",
    state: "100% UNC / sUNC",
    summary: "Full UNC and sUNC compatibility layer built around .NET 10.0 on 64-bit Windows.",
  },
  {
    id: "editor",
    label: "Editor",
    state: "FOCUSED",
    summary: "Explorer tree and syntax workspace stay aligned without overlapping panels.",
  },
  {
    id: "output",
    label: "Output",
    state: "INLINE",
    summary:
      "Live terminal pane surfaces script logs and diagnostics right inside the main window.",
  },
] as const;

export function SystemStatusSection() {
  const prefersReduced = useReducedMotion();
  const [selectedTab, setSelectedTab] = useState<(typeof STATE_PANELS)[number]["id"]>("connection");
  const activePanel = STATE_PANELS.find((p) => p.id === selectedTab) ?? STATE_PANELS[0];

  return (
    <section id="status" className="relative z-10 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Copy & State Controls */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#D91F2C]">
              03. System
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.02em] text-[#F5F5F5] sm:text-5xl">
              Read the signal.
              <br />
              <span className="text-[#A0A3A8]">Stay in control.</span>
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#A0A3A8] sm:text-base">
              Every important state has a place: connection, runtime, editor, and output. Nothing is
              buried.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {STATE_PANELS.map((item) => {
                const isActive = item.id === selectedTab;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedTab(item.id);
                      window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
                    }}
                    className={`liquid-squish rounded-2xl px-3.5 py-2.5 text-left font-mono text-xs transition ${
                      isActive
                        ? "liquid-glass-lens font-semibold text-[#FFFFFF]"
                        : "liquid-glass liquid-glass-refract text-[#C6CCD8] hover:text-[#FFFFFF]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Right Smoked-Glass Status Console with Live WebGL Sun-Shader Signal Orb */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="liquid-glass-strong liquid-glass-refract liquid-pull rounded-[26px] p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-white/12 pb-4 font-mono text-[11px] uppercase tracking-[0.2em]">
                <span className="inline-flex items-center gap-2 text-[#D6DCE5]">
                  <Activity className="size-3.5 text-[#D91F2C]" />
                  SYSTEM STATUS
                </span>
                <span className="text-[#36D67E]">LIVE</span>
              </div>

              <div className="mt-6 flex flex-col items-start gap-5 border-b border-white/10 pb-6 sm:flex-row sm:items-center">
                <ClientOnly
                  fallback={
                    <div className="size-24 shrink-0 rounded-xl border border-white/10 bg-[#0A0B0D] sm:size-28" />
                  }
                >
                  <Suspense
                    fallback={
                      <div className="size-24 shrink-0 rounded-xl border border-white/10 bg-[#0A0B0D] sm:size-28" />
                    }
                  >
                    <SunSignalOrb stateKey={selectedTab} />
                  </Suspense>
                </ClientOnly>

                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#666B73]">
                    IRIDIUM STATUS
                  </span>
                  <strong className="mt-0.5 block font-display text-3xl font-extrabold tracking-[0.04em] text-[#F5F5F5]">
                    READY
                  </strong>
                  <p className="mt-1 text-sm text-[#36D67E]">All systems operational</p>
                  <span className="mt-1.5 block font-mono text-[10px] tracking-[0.12em] text-[#666B73]">
                    Drag the orb or switch subsystems to inspect
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em]">
                  <span className="text-[#A0A3A8]">{activePanel.label} state</span>
                  <span className="text-[#F5F5F5]">{activePanel.state}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#A0A3A8]">{activePanel.summary}</p>
              </div>

              <p className="mt-4 font-mono text-[10px] tracking-[0.1em] text-[#666B73]">
                Static Build 01 visual status readout · No external live endpoint connected.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
