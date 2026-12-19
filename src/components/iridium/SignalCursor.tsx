import { useEffect, useRef } from "react";

interface SignalCursorProps {
  hidden?: boolean;
}

export function SignalCursor({ hidden = false }: SignalCursorProps) {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const invertLensRef = useRef<HTMLDivElement>(null);
  const trailRefs = useRef<Array<HTMLDivElement | null>>([]);
  const hiddenRef = useRef(hidden);
  const hasPointerRef = useRef(false);
  const setOpacityRef = useRef<(show: boolean) => void>(() => {});

  useEffect(() => {
    hiddenRef.current = hidden;
    if (hidden) {
      setOpacityRef.current(false);
    } else if (hasPointerRef.current) {
      setOpacityRef.current(true);
    }
  }, [hidden]);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    document.body.classList.add("iridium-custom-cursor");
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let ringX = x;
    let ringY = y;

    // Trail history points for the meteor tail behind the cursor
    const trailLen = 6;
    const trailCoords = Array.from({ length: trailLen }, () => ({ x, y }));

    let rafId = 0;
    let mode: "idle" | "interactive" | "headline" = "idle";
    let pressed = false;
    let visible = false;

    const updateOpacity = (show: boolean) => {
      const actuallyShow = show && !hiddenRef.current;
      visible = actuallyShow;
      const visValue = actuallyShow ? "visible" : "hidden";
      const opValue = actuallyShow ? "1" : "0";
      if (dotRef.current) {
        dotRef.current.style.opacity = opValue;
        dotRef.current.style.visibility = visValue;
      }
      if (ringRef.current) {
        ringRef.current.style.opacity = opValue;
        ringRef.current.style.visibility = visValue;
      }
      if (invertLensRef.current) {
        invertLensRef.current.style.opacity = opValue;
        invertLensRef.current.style.visibility = visValue;
      }
      trailRefs.current.forEach((el) => {
        if (el) {
          el.style.opacity = opValue;
          el.style.visibility = visValue;
        }
      });
    };

    setOpacityRef.current = updateOpacity;
    updateOpacity(false);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      hasPointerRef.current = true;

      if (hiddenRef.current) {
        if (visible) updateOpacity(false);
        return;
      }

      if (!visible) updateOpacity(true);

      const target = e.target as Element | null;
      const isHeadline = Boolean(target?.closest("h1, h2, .display-outlined"));
      const isInteractive = Boolean(
        target?.closest(
          "a, button, [role='slider'], [role='button'], input, canvas, .liquid-pull, .liquid-squish",
        ),
      );

      const nextMode: "idle" | "interactive" | "headline" = isHeadline
        ? "headline"
        : isInteractive
          ? "interactive"
          : "idle";

      if (nextMode !== mode) {
        mode = nextMode;
        if (ringRef.current) {
          ringRef.current.style.width =
            mode === "headline" ? "82px" : mode === "interactive" ? "44px" : "28px";
          ringRef.current.style.height =
            mode === "headline" ? "82px" : mode === "interactive" ? "44px" : "28px";
          ringRef.current.style.borderColor =
            mode === "interactive"
              ? "rgba(217, 31, 44, 0.88)"
              : mode === "headline"
                ? "rgba(255, 255, 255, 0.25)"
                : "rgba(255, 255, 255, 0.35)";
        }
        if (invertLensRef.current) {
          const size = mode === "headline" ? "80px" : mode === "interactive" ? "40px" : "18px";
          invertLensRef.current.style.width = size;
          invertLensRef.current.style.height = size;
        }
      }
    };

    const onDown = () => {
      pressed = true;
    };

    const onUp = () => {
      pressed = false;
    };

    const onLeave = () => {
      hasPointerRef.current = false;
      updateOpacity(false);
    };

    const tick = () => {
      ringX += (x - ringX) * 0.22;
      ringY += (y - ringY) * 0.22;
      const scale = pressed ? 0.84 : 1;

      // Update trailing meteor tail points
      let prevX = ringX;
      let prevY = ringY;
      for (let i = 0; i < trailLen; i++) {
        const pt = trailCoords[i];
        if (pt) {
          pt.x += (prevX - pt.x) * (0.35 + i * 0.05);
          pt.y += (prevY - pt.y) * (0.35 + i * 0.05);
          prevX = pt.x;
          prevY = pt.y;

          const el = trailRefs.current[i];
          if (el) {
            el.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0) translate(-50%, -50%)`;
          }
        }
      }

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${scale})`;
      }
      if (invertLensRef.current) {
        invertLensRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${scale})`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      setOpacityRef.current = () => {};
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
      document.body.classList.remove("iridium-custom-cursor");
    };
  }, []);

  return (
    <>
      {/* Meteor Tail Sparkle Particles Right Behind Cursor */}
      {Array.from({ length: 6 }).map((_, i) => {
        const size = Math.max(2, 6 - i);
        return (
          <div
            key={i}
            ref={(el) => {
              trailRefs.current[i] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none fixed top-0 left-0 z-[118] rounded-full bg-gradient-to-r from-[#D91F2C] to-[#FF3B4A] opacity-0 shadow-[0_0_6px_rgba(217,31,44,0.7)] transition-opacity duration-300"
            style={{
              width: `${size}px`,
              height: `${size}px`,
              filter: `blur(${i * 0.3}px)`,
              visibility: "hidden",
            }}
          />
        );
      })}

      {/* GALLOP-style optical invert lens cursor */}
      <div
        ref={invertLensRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[119] size-[18px] rounded-full bg-white opacity-0 mix-blend-difference transition-[width,height,opacity] duration-300 ease-out"
        style={{ visibility: "hidden" }}
      />
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[120] size-7 rounded-full border border-white/35 opacity-0 transition-[width,height,border-color,opacity] duration-300"
        style={{ visibility: "hidden" }}
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[121] size-1.5 rounded-full bg-[#d91f2c] opacity-0 shadow-[0_0_8px_rgba(217,31,44,0.85)] transition-opacity duration-300"
        style={{ visibility: "hidden" }}
      />
    </>
  );
}
