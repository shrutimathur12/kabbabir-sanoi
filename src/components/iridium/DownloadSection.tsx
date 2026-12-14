import { motion, useReducedMotion } from "motion/react";
import { Download } from "lucide-react";
import { MeteorMark } from "./MeteorMark";
import { GlassActionButton } from "./LiquidGlassUI";

interface DownloadSectionProps {
  onOpenDownload: () => void;
}

export function DownloadSection({ onOpenDownload }: DownloadSectionProps) {
  const prefersReduced = useReducedMotion();

  return (
    <section id="download" className="relative z-10 py-24 sm:py-32">
      <div className="mx-auto max-w-4xl px-5 text-center sm:px-8">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="liquid-glass-strong liquid-glass-refract liquid-pull relative overflow-hidden rounded-[32px] px-6 py-14 sm:px-12 sm:py-20"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-52 w-96 rounded-full bg-[#D91F2C]/15 blur-3xl"
          />

          <div className="relative z-10 flex flex-col items-center">
            <div className="mac-tile liquid-squish mb-6 flex size-14 items-center justify-center rounded-[18px] text-[#F5F5F5]">
              <MeteorMark />
            </div>

            <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#D91F2C]">
              04. Download
            </span>

            <h2 className="mt-4 font-display text-4xl font-extrabold leading-[0.98] tracking-[-0.02em] text-[#F5F5F5] sm:text-6xl">
              ENTER THE
              <br />
              <span className="bg-gradient-to-r from-[#FFFFFF] via-[#E5E8EE] to-[#D91F2C] bg-clip-text text-transparent">
                IRIDIUM FIELD.
              </span>
            </h2>

            <p className="mt-5 max-w-md text-sm leading-relaxed text-[#C6CCD8] sm:text-base">
              The Iridium Windows build is live. Check the requirements before starting the
              download.
            </p>

            <div className="mt-8 flex justify-center">
              <GlassActionButton
                label="Download for Windows"
                icon={<Download className="size-4" />}
                onClick={onOpenDownload}
                tone="light"
                deployEffect
              />
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8E95A3]">
              <span className="text-[#D6DCE5]">WINDOWS 10 / 11</span>
              <span aria-hidden="true">·</span>
              <span>64-BIT</span>
              <span aria-hidden="true">·</span>
              <span>BUILD 01</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
