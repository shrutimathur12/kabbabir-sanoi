import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Download, Menu, X } from "lucide-react";
import { MeteorMark } from "./MeteorMark";
import { GlassSlideToConfirm } from "./LiquidGlassUI";

interface FloatingNavProps {
  onOpenDownload: () => void;
}

const NAV_LINKS = [
  { id: "interface", label: "Interface", href: "#interface" },
  { id: "capabilities", label: "Capabilities", href: "#capabilities" },
  { id: "status", label: "Status", href: "#status" },
  { id: "download", label: "Download", href: "#download" },
] as const;

export function FloatingNav({ onOpenDownload }: FloatingNavProps) {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>("interface");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [thumbStyle, setThumbStyle] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  const navWrapRef = useRef<HTMLDivElement>(null);
  const linksContainerRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const sectionIds = ["top", "interface", "capabilities", "status", "download"];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id === "top" ? "interface" : entry.target.id);
          }
        }
      },
      { rootMargin: "-36% 0px -48% 0px", threshold: 0.01 },
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const updateThumb = useCallbackRef(() => {
    const activeEl = linkRefs.current[activeId];
    if (!activeEl) {
      setThumbStyle((prev) => ({ ...prev, opacity: 0 }));
      return;
    }
    setThumbStyle({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      opacity: 1,
    });
  });

  useLayoutEffect(() => {
    updateThumb();
  }, [activeId, updateThumb]);

  useEffect(() => {
    window.addEventListener("resize", updateThumb);
    return () => window.removeEventListener("resize", updateThumb);
  }, [updateThumb]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const el = navWrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    el.style.setProperty("--nav-mx", `${x.toFixed(1)}%`);
    el.style.setProperty("--nav-my", `${y.toFixed(1)}%`);
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-4 pt-3.5 sm:px-6 sm:pt-4">
        <div
          ref={navWrapRef}
          onPointerMove={handlePointerMove}
          className={`liquid-pull mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 rounded-[20px] px-4 transition-all duration-300 sm:px-5 ${
            scrolled
              ? "liquid-glass-strong liquid-glass-refract"
              : "liquid-glass liquid-glass-refract"
          }`}
          style={{
            backgroundImage: scrolled
              ? undefined
              : "radial-gradient(280px circle at var(--nav-mx, 50%) var(--nav-my, 50%), rgba(217,31,44,0.08), transparent 68%)",
          }}
        >
          {/* Zone 1: Brand Lockup */}
          <a
            href="#top"
            className="relative z-10 flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[#F5F5F5] transition-opacity hover:opacity-90"
            aria-label="Iridium home"
          >
            <MeteorMark compact />
            <span className="font-display text-sm font-bold tracking-[0.2em]">IRIDIUM</span>
          </a>

          {/* Zone 2: Clean Single-Line Links with Spring Overshoot Active Thumb */}
          <nav
            ref={linksContainerRef}
            aria-label="Primary navigation"
            className="relative z-10 hidden items-center gap-1 md:flex"
          >
            <span
              aria-hidden="true"
              className="liquid-glass-lens pointer-events-none absolute top-0.5 bottom-0.5 rounded-xl"
              style={{
                left: 0,
                width: `${thumbStyle.width}px`,
                transform: `translate3d(${thumbStyle.left}px, 0, 0)`,
                opacity: thumbStyle.opacity,
                transition:
                  "transform 0.42s cubic-bezier(0.28, 1.35, 0.45, 1), width 0.42s cubic-bezier(0.28, 1.35, 0.45, 1), opacity 0.2s",
              }}
            />

            {NAV_LINKS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  ref={(el) => {
                    linkRefs.current[item.id] = el;
                  }}
                  href={item.href}
                  className={`relative z-10 shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                    isActive ? "text-[#F5F5F5]" : "text-[#A0A3A8] hover:text-[#F5F5F5]"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Slide to Download + Primary Action & Mobile Drawer Trigger */}
          <div className="relative z-10 flex shrink-0 items-center gap-2.5">
            <div className="hidden xl:flex">
              <GlassSlideToConfirm
                compact
                label="Slide to download"
                confirmedLabel="Notice open"
                onConfirm={onOpenDownload}
              />
            </div>

            <button
              type="button"
              onClick={onOpenDownload}
              className="liquid-squish hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[#F5F5F5]/95 px-4 py-2 text-xs font-semibold text-[#070809] shadow-[0_6px_18px_rgba(0,0,0,0.28)] transition hover:bg-[#D91F2C] hover:text-white sm:inline-flex"
            >
              <Download className="size-3.5" />
              Download
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="liquid-squish inline-flex size-9 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-[#F5F5F5] transition hover:bg-white/[0.08] md:hidden"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#070809]/80 backdrop-blur-md md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <nav
            aria-label="Mobile navigation"
            className="liquid-glass-strong liquid-glass-refract mx-4 mt-20 flex flex-col gap-1 rounded-2xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="liquid-squish flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-[#F5F5F5] transition hover:bg-white/[0.06]"
              >
                <span>{item.label}</span>
              </a>
            ))}
            <div className="mt-2 border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenDownload();
                }}
                className="liquid-squish flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5F5F5] px-4 py-3 text-sm font-semibold text-[#070809] transition hover:bg-[#D91F2C] hover:text-white"
              >
                <Download className="size-4" />
                Download for Windows
              </button>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}

function useCallbackRef<T extends (...args: never[]) => void>(fn: T): T {
  const ref = useRef(fn);
  ref.current = fn;
  return useRef(((...args: never[]) => ref.current(...args)) as T).current;
}
