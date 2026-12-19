import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Braces, Cpu, Gauge, ShieldCheck, Zap } from "lucide-react";
import { FeatureCard } from "./FeatureCard";

const WAVEFORM_HEIGHTS = [32, 58, 86, 44, 96, 68, 82, 48, 74];

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Attach cleanly",
    body: "Connect directly from the toolbar without background clutter.",
  },
  {
    num: "02",
    title: "Write in focus",
    body: "Keep Explorer scripts and syntax editing in one unobstructed layout.",
  },
  {
    num: "03",
    title: "Execute & inspect",
    body: "Dispatch code immediately and verify every output line inline.",
  },
] as const;

function AnimatedPercent({ target }: { target: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const prefersReduced = useReducedMotion();
  const [val, setVal] = useState(prefersReduced ? target : 0);

  useEffect(() => {
    if (!inView || prefersReduced) {
      if (inView) setVal(target);
      return;
    }
    const start = performance.now();
    const duration = 900;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(eased * target));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, prefersReduced]);

  return (
    <span ref={ref} className="tabular-nums">
      {val}%
    </span>
  );
}

export function CapabilitiesSection() {
  const prefersReduced = useReducedMotion();
  const [activeStep, setActiveStep] = useState<string>("01");

  return (
    <section id="capabilities" className="relative z-10 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
        >
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#D91F2C]">
              02. Capabilities
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.02em] text-[#F5F5F5] sm:text-5xl">
              Everything you need.
              <br />
              <span className="text-[#A0A3A8]">Nothing you don’t.</span>
            </h2>
          </div>

          <p className="max-w-md text-sm leading-relaxed text-[#A0A3A8] sm:text-base">
            Iridium keeps the workflow direct: connect, write, execute, and inspect from one
            disciplined workspace.
          </p>
        </motion.div>

        {/* Asymmetric 5-card Feature Grid */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-6">
          <FeatureCard className="md:col-span-4" delay={0.04}>
            <div className="flex items-start justify-between">
              <div className="mac-tile flex size-11 items-center justify-center rounded-[14px] text-[#D91F2C]">
                <Zap className="size-5" />
              </div>
              <span className="font-mono text-xs tracking-[0.2em] text-[#666B73]">01</span>
            </div>

            <div className="mt-7">
              <h3 className="font-display text-2xl font-bold tracking-tight text-[#F5F5F5]">
                Immediate execution
              </h3>
              <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#A0A3A8]">
                Move from idea to output without stepping through unnecessary screens or
                configuration.
              </p>
            </div>

            <div
              className="mt-8 flex h-12 items-end gap-2 border-t border-white/10 pt-4"
              aria-hidden="true"
            >
              {WAVEFORM_HEIGHTS.map((height, idx) => (
                <span
                  key={idx}
                  className="signal-wave-bar w-2 rounded-sm bg-gradient-to-t from-[#D91F2C]/40 via-[#D6DCE5] to-white"
                  style={{
                    height: `${height}%`,
                    animationDelay: `${idx * 0.14}s`,
                  }}
                />
              ))}
              <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.2em] text-[#666B73]">
                Direct Pipeline
              </span>
            </div>
          </FeatureCard>

          <FeatureCard className="md:col-span-2" delay={0.1}>
            <div className="flex items-start justify-between">
              <div className="mac-tile flex size-11 items-center justify-center rounded-[14px] text-[#F5F5F5]">
                <Braces className="size-5" />
              </div>
              <span className="font-mono text-xs tracking-[0.2em] text-[#666B73]">02</span>
            </div>

            <div className="mt-7 flex items-baseline gap-2.5">
              <strong className="font-display text-4xl font-extrabold tracking-tight text-[#F5F5F5]">
                <AnimatedPercent target={100} />
              </strong>
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#D91F2C]">
                sUNC
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#A0A3A8]">
              Complete sUNC environment support for broad script compatibility.
            </p>
          </FeatureCard>

          <FeatureCard className="md:col-span-2" delay={0.14}>
            <div className="flex items-start justify-between">
              <div className="mac-tile flex size-11 items-center justify-center rounded-[14px] text-[#F5F5F5]">
                <Gauge className="size-5" />
              </div>
              <span className="font-mono text-xs tracking-[0.2em] text-[#666B73]">03</span>
            </div>

            <div className="mt-7 flex items-baseline gap-2.5">
              <strong className="font-display text-4xl font-extrabold tracking-tight text-[#F5F5F5]">
                <AnimatedPercent target={100} />
              </strong>
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#D91F2C]">
                UNC
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#A0A3A8]">
              Full UNC compatibility across the complete function set.
            </p>
          </FeatureCard>

          <FeatureCard className="md:col-span-2" delay={0.18}>
            <div className="flex items-start justify-between">
              <div className="mac-tile flex size-11 items-center justify-center rounded-[14px] text-[#F5F5F5]">
                <ShieldCheck className="size-5" />
              </div>
              <span className="font-mono text-xs tracking-[0.2em] text-[#666B73]">04</span>
            </div>

            <h3 className="mt-7 font-display text-xl font-bold tracking-tight text-[#F5F5F5]">
              Focused control
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#A0A3A8]">
              Session tools are kept close without crowding the code.
            </p>
          </FeatureCard>

          <FeatureCard className="md:col-span-2" delay={0.22}>
            <div className="flex items-start justify-between">
              <div className="mac-tile flex size-11 items-center justify-center rounded-[14px] text-[#F5F5F5]">
                <Cpu className="size-5" />
              </div>
              <span className="font-mono text-xs tracking-[0.2em] text-[#666B73]">05</span>
            </div>

            <h3 className="mt-7 font-display text-xl font-bold tracking-tight text-[#F5F5F5]">
              Native Windows experience
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#A0A3A8]">
              A desktop-first interface designed to feel fast, familiar, and precise.
            </p>

            <div className="mt-5 flex items-center gap-2.5 border-t border-white/10 pt-3.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#D6DCE5]">
              <span>WIN 10 / 11</span>
              <span className="text-[#666B73]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#A0A3A8]">64-BIT</span>
            </div>
          </FeatureCard>
        </div>

        {/* 3-Step Interactive Blue-Frost & Liquid Glass Workflow Strip */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {WORKFLOW_STEPS.map((step, i) => {
            const isSelected = activeStep === step.num;
            return (
              <button
                key={step.num}
                type="button"
                onClick={() => {
                  setActiveStep(step.num);
                  window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
                  window.dispatchEvent(
                    new CustomEvent("iridium:toast", {
                      detail: { message: `Step ${step.num}: ${step.title}` },
                    }),
                  );
                }}
                className={`liquid-pull relative overflow-hidden rounded-[22px] p-5 text-left transition-all duration-300 hover:scale-[1.02] ${
                  isSelected ? "ice-frost" : "liquid-glass liquid-glass-refract"
                }`}
              >
                <motion.span
                  aria-hidden="true"
                  initial={prefersReduced ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.6 }}
                  transition={{ duration: 1.1, delay: i * 0.14, ease: [0.2, 0.7, 0.2, 1] }}
                  className={`absolute top-0 left-0 h-[1.5px] w-3/5 origin-left bg-gradient-to-r to-transparent ${
                    isSelected ? "from-sky-300" : "from-[#D91F2C]"
                  }`}
                />
                <div className="flex items-start gap-3.5">
                  <span
                    className={`font-mono text-xs ${isSelected ? "text-sky-200" : "text-[#D91F2C]"}`}
                  >
                    {step.num}
                  </span>
                  <div>
                    <h4 className="font-display text-base font-bold text-[#F5F5F5]">
                      {step.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#A0A3A8]">{step.body}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
