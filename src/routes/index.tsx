import { ClientOnly, createFileRoute } from "@tanstack/react-router";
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
import { LiquidGlassFilters } from "@/components/iridium/LiquidGlassFilters";
import { MacDock } from "@/components/iridium/MacDock";
import { ScrollTimelineRail } from "@/components/iridium/ScrollTimelineRail";
import { SignalCursor } from "@/components/iridium/SignalCursor";
import { useLiquidGlassPointer } from "@/hooks/useLiquidGlassPointer";
import type { SceneMood } from "@/components/iridium/CinematicScene";

const CinematicScene = lazy(() =>
  import("@/components/iridium/CinematicScene").then((mod) => ({ default: mod.CinematicScene })),
);

const MeteorSkyCanvas = lazy(() =>
  import("@/components/iridium/MeteorSkyCanvas").then((mod) => ({ default: mod.MeteorSkyCanvas })),
);

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Iridium — Precision Windows Executor" },
      {
        name: "description",
        content:
          "A precision-built Windows executor with a focused workspace, fast workflow, and uncompromising control.",
      },
      { property: "og:title", content: "Iridium — Precision Windows Executor" },
      {
        property: "og:description",
        content:
          "A precision-built Windows executor with a focused workspace, fast workflow, and uncompromising control.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IridiumPage,
});

function IridiumPage() {
  const [introDone, setIntroDone] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [sceneMood, setSceneMood] = useState<SceneMood>("crimson");
  const [glassShattered, setGlassShattered] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [refractionScale, setRefractionScale] = useState(34);
  const [dispersion, setDispersion] = useState(4);
  const toastTimerRef = useRef<number>(0);

  useLiquidGlassPointer();

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 1850);
  }, []);

  useEffect(() => {
    if (navigator.userAgent.includes("Chrome/")) {
      document.documentElement.classList.add("liquid");
    }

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
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("iridium:glass-state", onGlassState);
    window.addEventListener("iridium:toast", onToast);

    return () => {
      window.clearTimeout(toastTimerRef.current);
      document.documentElement.classList.remove("liquid");
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("iridium:glass-state", onGlassState);
      window.removeEventListener("iridium:toast", onToast);
    };
  }, [showToast]);

  useEffect(() => {
    if (!introDone) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [introDone]);

  return (
    <div className="relative min-h-screen bg-[#070809] pb-20 text-[#F5F5F5]">
      <LiquidGlassFilters refractionScale={refractionScale} dispersion={dispersion} />

      {!introDone && <IntroSequence onComplete={handleIntroComplete} />}
      <SignalCursor />

      {/* Persistent Obsidian-Titanium Meteoroid & Interactive Broken Smoked-Glass Scene */}
      <ClientOnly fallback={<div className="fixed inset-0 z-0 bg-[#070809]" aria-hidden="true" />}>
        <Suspense fallback={<div className="fixed inset-0 z-0 bg-[#070809]" aria-hidden="true" />}>
          <CinematicScene mood={sceneMood} />
          <MeteorSkyCanvas />
        </Suspense>
      </ClientOnly>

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

      <main className="relative z-10">
        <HeroSection onOpenDownload={() => setDownloadOpen(true)} />
        <BrandTicker />
        <InterfaceShowcase />
        <CapabilitiesSection />
        <SystemStatusSection />
        <DownloadSection onOpenDownload={() => setDownloadOpen(true)} />
      </main>

      <Footer />
      <DownloadModal open={downloadOpen} onClose={() => setDownloadOpen(false)} />
    </div>
  );
}
