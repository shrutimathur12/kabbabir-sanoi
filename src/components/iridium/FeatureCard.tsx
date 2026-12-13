import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

interface FeatureCardProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function FeatureCard({ children, className = "", delay = 0 }: FeatureCardProps) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReduced || e.pointerType === "touch") return;
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    card.style.setProperty("--card-mx", `${((nx + 0.5) * 100).toFixed(1)}%`);
    card.style.setProperty("--card-my", `${((ny + 0.5) * 100).toFixed(1)}%`);
    card.style.setProperty("--card-rx", `${(ny * -2.8).toFixed(2)}deg`);
    card.style.setProperty("--card-ry", `${(nx * 2.8).toFixed(2)}deg`);
  };

  const handlePointerLeave = () => {
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty("--card-rx", "0deg");
    card.style.setProperty("--card-ry", "0deg");
  };

  return (
    <motion.article
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      initial={prefersReduced ? false : { opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.8, delay: prefersReduced ? 0 : delay, ease: "easeOut" }}
      className={`liquid-glass-strong liquid-glass-refract liquid-pull group relative overflow-hidden rounded-[24px] p-6 sm:p-7 transition-[box-shadow,border-color] duration-200 ease-out ${className}`.trim()}
      style={{
        transform: "perspective(900px) rotateX(var(--card-rx, 0deg)) rotateY(var(--card-ry, 0deg))",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 -z-10 rounded-2xl opacity-30 blur-xl transition-opacity duration-500 group-hover:opacity-75"
        style={{
          background:
            "radial-gradient(80% 70% at 50% 0%, rgba(217, 31, 44, 0.2), rgba(214,220,229,0.12) 55%, transparent 78%)",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(320px circle at var(--card-mx, 50%) var(--card-my, 50%), rgba(217,31,44,0.12), transparent 72%)",
        }}
      />

      <div className="relative z-10 flex h-full flex-col">{children}</div>
    </motion.article>
  );
}
