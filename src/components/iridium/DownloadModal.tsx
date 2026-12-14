import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ShieldAlert, Terminal, X } from "lucide-react";
import { GlassSlideToConfirm } from "./LiquidGlassUI";

interface DownloadModalProps {
  open: boolean;
  onClose: () => void;
}

export function DownloadModal({ open, onClose }: DownloadModalProps) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleConfirmDownload = () => {
    window.open("https://work.ink/33yZ/iridium-download", "_blank", "noopener,noreferrer");
    window.setTimeout(() => {
      onClose();
    }, 820);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="download-modal-backdrop"
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#050608]/82 p-4 backdrop-blur-xl"
          role="presentation"
          onClick={onClose}
        >
          <motion.div
            key="download-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="download-notice-title"
            onClick={(e) => e.stopPropagation()}
            initial={
              prefersReduced ? false : { opacity: 0, scale: 0.86, y: 28, filter: "blur(12px)" }
            }
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.9, y: 18, filter: "blur(8px)" }
            }
            transition={{ type: "spring", stiffness: 360, damping: 27 }}
            className="liquid-glass-modal liquid-pull relative w-full max-w-lg rounded-[26px] p-6 sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-white/12 pb-4">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close notice"
                  className="size-3 rounded-full bg-[#FF5F57] transition-transform hover:scale-120"
                />
                <span className="size-3 rounded-full bg-[#FEBC2E]" aria-hidden="true" />
                <span className="size-3 rounded-full bg-[#28C840]" aria-hidden="true" />
                <span className="ml-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[#FF3B4A]">
                  Pre-Download Notice
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close notice"
                className="liquid-squish flex size-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.08] text-[#D6DCE5] transition hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            <h3
              id="download-notice-title"
              className="mt-6 font-display text-3xl font-extrabold leading-[1.05] tracking-tight text-[#F5F5F5]"
            >
              READ BEFORE
              <br />
              <span className="text-[#FF3B4A]">YOU DOWNLOAD.</span>
            </h3>

            <ul className="mt-6 space-y-3.5">
              <li className="flex items-start gap-3.5 border-b border-white/12 pb-4">
                <Terminal className="mt-0.5 size-4 shrink-0 text-[#E6EAF2]" />
                <div>
                  <strong className="block text-sm font-semibold text-[#FFFFFF]">
                    .NET 10.0 required
                  </strong>
                  <p className="mt-1 text-xs leading-relaxed text-[#D0D5DF]">
                    Install .NET 10.0 on Windows before running Iridium.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3.5 pt-1">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#FF3B4A]" />
                <div>
                  <strong className="block text-sm font-semibold text-[#FFFFFF]">
                    Run as administrator
                  </strong>
                  <p className="mt-1 text-xs leading-relaxed text-[#D0D5DF]">
                    Only grant administrator access if you trust the download source and understand
                    why Iridium needs it.
                  </p>
                </div>
              </li>
            </ul>

            <div className="mt-7 flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div className="w-full sm:w-auto">
                <GlassSlideToConfirm
                  label="Continue to download"
                  confirmedLabel="Opening download..."
                  onConfirm={handleConfirmDownload}
                  immediateConfirm
                  className="w-full sm:w-[260px]"
                />
              </div>

              <button
                type="button"
                onClick={onClose}
                className="liquid-glass liquid-squish inline-flex h-13 items-center justify-center rounded-full px-6 text-sm font-medium text-[#E6EAF2] transition hover:text-white"
              >
                Not now
              </button>
            </div>

            <p className="mt-4 text-center font-mono text-[10px] tracking-[0.12em] text-[#9AA2B0]">
              This opens the official Iridium download page in a new tab.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
