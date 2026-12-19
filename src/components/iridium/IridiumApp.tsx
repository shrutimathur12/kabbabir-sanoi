import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { FloatingNav } from "@/components/iridium/FloatingNav";
import { HeroSection } from "@/components/iridium/HeroSection";
import { BrandTicker } from "@/components/iridium/BrandTicker";
import { InterfaceShowcase } from "@/components/iridium/InterfaceShowcase";
import { CapabilitiesSection } from "@/components/iridium/CapabilitiesSection";
import { SystemStatusSection } from "@/components/iridium/SystemStatusSection";
import { DownloadSection } from "@/components/iridium/DownloadSection";
import { DownloadModal } from "@/components/iridium/DownloadModal";
import { Footer } from "@/components/iridium/Footer";
import { IntroSequence } from "@/components/iridium/IntroSequence";
import { InteractiveLayer } from "@/components/iridium/InteractiveLayer";
import { LiquidGlassFilters } from "@/components/iridium/LiquidGlassFilters";
import { LiquidDeployOverlay } from "@/components/iridium/LiquidGlassUI";
import { MacDock } from "@/components/iridium/MacDock";
import { ScrollTimelineRail } from "@/components/iridium/ScrollTimelineRail";
import { SecretArcadeModal } from "@/components/iridium/SecretArcadeModal";
import { SignalCursor } from "@/components/iridium/SignalCursor";
import { useLiquidGlassPointer } from "@/hooks/useLiquidGlassPointer";
import { installGlobalFeedbackListeners } from "@/lib/iridiumFeedback";
import type { SceneMood } from "@/components/iridium/CinematicScene";

const CinematicScene = lazy(() =>
  import("@/components/iridium/CinematicScene").then((mod) => ({ default: mod.CinematicScene })),
);

const MeteorSkyCanvas = lazy(() =>
  import("@/components/iridium/MeteorSkyCanvas").then((mod) => ({ default: mod.MeteorSkyCanvas })),
);

export function IridiumApp() {
  const [mounted, setMounted] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [introRevealing, setIntroRevealing] = useState(false);
  const [introSettled, setIntroSettled] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [sceneMood, setSceneMood] = useState<SceneMood>("crimson");
  const [glassShattered, setGlassShattered] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [refractionScale, setRefractionScale] = useState(12);
  const [dispersion, setDispersion] = useState(2);
  const toastTimerRef = useRef<number>(0);

  useLiquidGlassPointer();

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
    setIntroRevealing(true);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 1850);
  }, []);

  useEffect(() => {
    setMounted(true);

    if (navigator.userAgent.includes("Chrome/")) {
      document.documentElement.classList.add("liquid");
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntroRevealing(true);
      setIntroSettled(true);
    }

    let settleTimer = 0;

    const onIntroLoaded = () => {
      setIntroRevealing(true);
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        setIntroSettled(true);
      }, 1250);
    };

    const onScroll = () => {
      const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollPct(Math.round((window.scrollY / maxS) * 100));
    };

    const onGlassState = (e: Event) => {
      const detail = (e as CustomEvent<{ shattered?: boolean }>).detail;
      if (typeof detail?.shattered === "boolean") {
        setGlassShattered(detail.shattered);
      }
    };

    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<{ message?: string }>).detail;
      if (detail?.message) {
        showToast(detail.message);
      }
    };

    onScroll();
    const removeFeedback = installGlobalFeedbackListeners();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("iridium:intro-loaded", onIntroLoaded);
    window.addEventListener("iridium:glass-state", onGlassState);
    window.addEventListener("iridium:toast", onToast);

    return () => {
      removeFeedback();
      window.clearTimeout(toastTimerRef.current);
      window.clearTimeout(settleTimer);
      document.documentElement.classList.remove("liquid");
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("iridium:intro-loaded", onIntroLoaded);
      window.removeEventListener("iridium:glass-state", onGlassState);
      window.removeEventListener("iridium:toast", onToast);
    };
  }, [showToast]);

  useEffect(() => {
    if (!introDone) {
      document.body.style.overflow = "hidden";
      document.body.classList.add("iridium-intro-active");
    } else {
      document.body.style.overflow = "";
      document.body.classList.remove("iridium-intro-active");
    }
    return () => {
      document.body.style.overflow = "";
      document.body.classList.remove("iridium-intro-active");
    };
  }, [introDone]);

  return (
    <div className="relative min-h-screen bg-[#070809] pb-20 text-[#F5F5F5]">
      <LiquidGlassFilters refractionScale={refractionScale} dispersion={dispersion} />
      <LiquidDeployOverlay />

      {!introDone && <IntroSequence onComplete={handleIntroComplete} />}
      <SignalCursor hidden={!introDone} />
      <InteractiveLayer active={introDone} />

      {/* Persistent Obsidian-Titanium Meteoroid & Interactive Broken Smoked-Glass Scene */}
      {mounted ? (
        <Suspense fallback={<div className="fixed inset-0 z-0 bg-[#070809]" aria-hidden="true" />}>
          <CinematicScene mood={sceneMood} />
          <MeteorSkyCanvas />
        </Suspense>
      ) : (
        <div className="fixed inset-0 z-0 bg-[#070809]" aria-hidden="true" />
      )}

      {/* Fixed Chrome — opacity-only fade so fixed positioning & backdrop refraction stay pristine */}
      <div
        className={`transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          introRevealing ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <FloatingNav onOpenDownload={() => setDownloadOpen(true)} />
        <ScrollTimelineRail />

        <MacDock
          mood={sceneMood}
          onMoodChange={setSceneMood}
          onOpenDownload={() => setDownloadOpen(true)}
          glassShattered={glassShattered}
          scrollPct={scrollPct}
          toastMsg={toastMsg}
          onNotify={showToast}
          refractionScale={refractionScale}
          onRefractionChange={setRefractionScale}
          dispersion={dispersion}
          onDispersionChange={setDispersion}
        />
      </div>

      {/* Main Content — silky optical focus-in settle; clears transform/filter once settled */}
      <main
        className="relative z-10 transition-[opacity,transform,filter] duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={
          introSettled
            ? undefined
            : {
                opacity: introRevealing ? 1 : 0,
                transform: introRevealing
                  ? "scale(1) translate3d(0, 0, 0)"
                  : "scale(0.985) translate3d(0, 12px, 0)",
                filter: introRevealing ? "blur(0px)" : "blur(8px)",
                willChange: "opacity, transform, filter",
              }
        }
      >
        <HeroSection onOpenDownload={() => setDownloadOpen(true)} />
        <BrandTicker />
        <InterfaceShowcase />
        <CapabilitiesSection />
        <SystemStatusSection />
        <DownloadSection onOpenDownload={() => setDownloadOpen(true)} />
      </main>

      <div
        className={`transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          introRevealing ? "opacity-100" : "opacity-0"
        }`}
      >
        <Footer />
      </div>
      <DownloadModal open={downloadOpen} onClose={() => setDownloadOpen(false)} />
      <SecretArcadeModal />
    </div>
  );
}
