import { useEffect, useState } from "react";

const CHAPTERS = [
  { id: "top", code: "00", label: "Intro" },
  { id: "interface", code: "01", label: "Interface" },
  { id: "capabilities", code: "02", label: "Capabilities" },
  { id: "status", code: "03", label: "Status" },
  { id: "download", code: "04", label: "Download" },
] as const;

export function ScrollTimelineRail() {
  const [active, setActive] = useState("top");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setProgress(Math.max(0, Math.min(1, window.scrollY / maxScroll)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-40% 0px -45% 0px" },
    );

    for (const c of CHAPTERS) {
      const el = document.getElementById(c.id);
      if (el) observer.observe(el);
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, []);

  return (
    <aside
      aria-label="Section progress rail"
      className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 xl:block"
    >
      <div className="liquid-glass liquid-glass-refract liquid-pull flex flex-col items-end gap-3 rounded-2xl px-3 py-4">
        <div className="mb-1 font-mono text-[10px] tabular-nums tracking-[0.18em] text-[#A0A3A8]">
          {String(Math.round(progress * 100)).padStart(3, "0")}%
        </div>
        <div className="flex flex-col items-end gap-2.5">
          {CHAPTERS.map((chapter) => {
            const isCurrent = active === chapter.id;
            return (
              <a
                key={chapter.id}
                href={`#${chapter.id}`}
                className="group flex items-center gap-2.5 py-0.5"
                aria-label={`Jump to ${chapter.label}`}
              >
                <span
                  className={`font-mono text-[10px] uppercase tracking-[0.18em] transition-opacity ${
                    isCurrent
                      ? "text-[#F5F5F5] opacity-100"
                      : "text-[#A0A3A8] opacity-0 group-hover:opacity-100"
                  }`}
                >
                  {chapter.label}
                </span>
                <span
                  className={`block h-[2px] transition-all duration-300 ${
                    isCurrent
                      ? "w-7 bg-[#F5F5F5]"
                      : "w-3 bg-white/25 group-hover:w-5 group-hover:bg-white/60"
                  }`}
                />
              </a>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
