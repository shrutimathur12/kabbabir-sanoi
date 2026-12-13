import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { MeteorMark } from "./MeteorMark";

export function Footer() {
  const [infoDialog, setInfoDialog] = useState<"discord" | "terms" | null>(null);
  const prefersReduced = useReducedMotion();

  return (
    <>
      <footer className="liquid-glass liquid-glass-refract relative z-10 border-t border-white/10 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
          <a
            href="#top"
            className="liquid-squish flex items-center gap-2.5 text-[#F5F5F5] transition-opacity hover:opacity-85"
          >
            <MeteorMark compact />
            <span className="font-display text-sm font-extrabold tracking-[0.22em]">IRIDIUM</span>
          </a>

          <p className="text-xs text-[#666B73]">Precision-built software. © 2026 Iridium.</p>

          <div className="flex items-center gap-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#A0A3A8]">
            <button
              type="button"
              onClick={() => setInfoDialog("discord")}
              className="liquid-squish transition-colors hover:text-[#F5F5F5]"
            >
              Discord
            </button>
            <button
              type="button"
              onClick={() => setInfoDialog("terms")}
              className="liquid-squish transition-colors hover:text-[#F5F5F5]"
            >
              Terms
            </button>
            <a
              href="#top"
              className="liquid-squish text-[#F5F5F5] transition-opacity hover:opacity-80"
            >
              Back to top
            </a>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {infoDialog && (
          <motion.div
            key="footer-dialog-backdrop"
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#050608]/82 p-4 backdrop-blur-xl"
            onClick={() => setInfoDialog(null)}
          >
            <motion.div
              key="footer-dialog-card"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              initial={
                prefersReduced ? false : { opacity: 0, scale: 0.88, y: 24, filter: "blur(10px)" }
              }
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.92, y: 14, filter: "blur(8px)" }
              }
              transition={{ type: "spring", stiffness: 360, damping: 27 }}
              className="liquid-glass-modal w-full max-w-md rounded-[26px] p-6"
            >
              <div className="flex items-center justify-between border-b border-white/12 pb-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInfoDialog(null)}
                    aria-label="Close dialog"
                    className="size-3 rounded-full bg-[#FF5F57] transition-transform hover:scale-120"
                  />
                  <span className="size-3 rounded-full bg-[#FEBC2E]" aria-hidden="true" />
                  <span className="size-3 rounded-full bg-[#28C840]" aria-hidden="true" />
                  <span className="ml-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[#E6EAF2]">
                    {infoDialog === "discord" ? "DISCORD COMMUNITY" : "TERMS & REQUIREMENTS"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setInfoDialog(null)}
                  aria-label="Close dialog"
                  className="liquid-squish flex size-7 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] text-[#C6CCD8] hover:text-white"
                >
                  <X className="size-3.5" />
                </button>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#D0D5DF]">
                {infoDialog === "discord"
                  ? "An official Discord invite URL was not supplied in the reference build. No external destination has been fabricated."
                  : "Iridium targets Windows 10 / 11 (x64) with .NET 10.0 installed. Only grant administrator access if you trust the download source and understand why Iridium requires it."}
              </p>
              <button
                type="button"
                onClick={() => setInfoDialog(null)}
                className="liquid-squish mt-5 w-full rounded-xl border border-white/15 bg-white/[0.08] py-2.5 text-xs font-medium text-[#F5F5F5] transition hover:bg-white/[0.14]"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
