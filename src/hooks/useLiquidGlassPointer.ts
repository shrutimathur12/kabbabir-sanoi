import { useEffect } from "react";

interface SpringState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  sx: number;
  sy: number;
  vsx: number;
  vsy: number;
}

export function useLiquidGlassPointer() {
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let causticRaf = 0;
    let lastX = 0;
    let lastY = 0;

    // Active drag-stretch element state
    let activePullEl: HTMLElement | null = null;
    let grabStartX = 0;
    let grabStartY = 0;
    let didDragStretch = false;
    let activePointerId = -1;

    // Spring-rebound map for smooth elastic bounce-back after release
    const springs = new Map<HTMLElement, SpringState>();
    let springRaf = 0;

    const getElasticFactor = () => {
      const raw = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue("--glass-elastic") || "1",
      );
      return Number.isFinite(raw) ? raw : 1;
    };

    const getSpring = (el: HTMLElement): SpringState => {
      let st = springs.get(el);
      if (!st) {
        st = { x: 0, y: 0, vx: 0, vy: 0, sx: 1, sy: 1, vsx: 0, vsy: 0 };
        springs.set(el, st);
      }
      return st;
    };

    const applyPullVars = (el: HTMLElement, st: SpringState) => {
      el.style.setProperty("--pull-x", `${st.x.toFixed(2)}px`);
      el.style.setProperty("--pull-y", `${st.y.toFixed(2)}px`);
      el.style.setProperty("--pull-sx", st.sx.toFixed(4));
      el.style.setProperty("--pull-sy", st.sy.toFixed(4));
    };

    const stepSprings = () => {
      const stiffness = 260;
      const damping = 16;
      const dt = 0.016;
      let anyActive = false;

      for (const [el, st] of springs.entries()) {
        if (el === activePullEl) {
          anyActive = true;
          continue;
        }

        const ax = -st.x * stiffness - st.vx * damping;
        const ay = -st.y * stiffness - st.vy * damping;
        const asx = (1 - st.sx) * stiffness - st.vsx * damping;
        const asy = (1 - st.sy) * stiffness - st.vsy * damping;

        st.vx += ax * dt;
        st.vy += ay * dt;
        st.vsx += asx * dt;
        st.vsy += asy * dt;

        st.x += st.vx * dt;
        st.y += st.vy * dt;
        st.sx += st.vsx * dt;
        st.sy += st.vsy * dt;

        const settled =
          Math.abs(st.x) < 0.08 &&
          Math.abs(st.y) < 0.08 &&
          Math.abs(st.vx) < 0.25 &&
          Math.abs(st.vy) < 0.25 &&
          Math.abs(st.sx - 1) < 0.001 &&
          Math.abs(st.sy - 1) < 0.001;

        if (settled) {
          el.style.removeProperty("--pull-x");
          el.style.removeProperty("--pull-y");
          el.style.removeProperty("--pull-sx");
          el.style.removeProperty("--pull-sy");
          springs.delete(el);
        } else {
          applyPullVars(el, st);
          anyActive = true;
        }
      }

      if (anyActive) {
        springRaf = requestAnimationFrame(stepSprings);
      } else {
        springRaf = 0;
      }
    };

    const ensureSpringLoop = () => {
      if (!springRaf) {
        springRaf = requestAnimationFrame(stepSprings);
      }
    };

    let lastHoveredPull: HTMLElement | null = null;

    const updateCaustics = () => {
      causticRaf = 0;
      const elements = document.elementsFromPoint(lastX, lastY);
      let nextHoveredPull: HTMLElement | null = null;

      for (const el of elements) {
        const glassEl = el.closest(
          ".liquid-glass, .liquid-glass-strong, .liquid-glass-modal",
        ) as HTMLElement | null;
        if (!glassEl) continue;
        const rect = glassEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
        const nx = (lastX - rect.left) / rect.width;
        const ny = (lastY - rect.top) / rect.height;
        glassEl.style.setProperty("--gx", `${(nx * 100).toFixed(1)}%`);
        glassEl.style.setProperty("--gy", `${(ny * 100).toFixed(1)}%`);

        if (
          !nextHoveredPull &&
          glassEl.classList.contains("liquid-pull") &&
          !glassEl.closest("[role='dialog']")
        ) {
          nextHoveredPull = glassEl;
          const tiltY = (nx - 0.5) * 3.4;
          const tiltX = -(ny - 0.5) * 2.8;
          glassEl.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`);
          glassEl.style.setProperty("--tilt-y", `${tiltY.toFixed(2)}deg`);
        }
      }

      if (lastHoveredPull && lastHoveredPull !== nextHoveredPull) {
        lastHoveredPull.style.removeProperty("--tilt-x");
        lastHoveredPull.style.removeProperty("--tilt-y");
      }
      lastHoveredPull = nextHoveredPull;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      lastX = e.clientX;
      lastY = e.clientY;

      if (!causticRaf) {
        causticRaf = requestAnimationFrame(updateCaustics);
      }

      if (activePullEl && e.pointerId === activePointerId) {
        const rawDx = e.clientX - grabStartX;
        const rawDy = e.clientY - grabStartY;
        const dist = Math.hypot(rawDx, rawDy);

        if (dist > 3) {
          didDragStretch = true;
          activePullEl.setAttribute("data-pulling", "true");
        }

        const elastic = getElasticFactor();
        const maxShift = 22 * elastic;
        // Rubber-band logarithmic falloff for authentic tactile glass tension
        const clampedDist = (dist * 0.36 * elastic) / (1 + (dist * 0.36 * elastic) / maxShift);
        const angle = Math.atan2(rawDy, rawDx);

        const st = getSpring(activePullEl);
        st.x = Math.cos(angle) * clampedDist;
        st.y = Math.sin(angle) * clampedDist;
        st.vx = 0;
        st.vy = 0;

        const stretchNorm = Math.min(1, clampedDist / Math.max(1, maxShift));
        const absCos = Math.abs(Math.cos(angle));
        const absSin = Math.abs(Math.sin(angle));

        // Preserve volume while elastically stretching along drag vector
        const primaryStretch = stretchNorm * 0.068 * elastic;
        const crossCompress = stretchNorm * 0.036 * elastic;
        st.sx = 1 + absCos * primaryStretch - absSin * crossCompress;
        st.sy = 1 + absSin * primaryStretch - absCos * crossCompress;
        st.vsx = 0;
        st.vsy = 0;

        applyPullVars(activePullEl, st);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as Element | null;
      if (!target) return;

      // Never hijack inputs, interactive sliders, or selectable code blocks
      if (target.closest("input, textarea, select, [role='slider'], pre, code")) return;

      const pullEl = target.closest(".liquid-pull") as HTMLElement | null;
      if (pullEl && !target.closest("a, button")) {
        activePullEl = pullEl;
        activePointerId = e.pointerId;
        grabStartX = e.clientX;
        grabStartY = e.clientY;
        didDragStretch = false;
        getSpring(pullEl);
      } else {
        const glassEl = target.closest(".liquid-glass, .liquid-glass-strong") as HTMLElement | null;
        if (glassEl && !glassEl.classList.contains("liquid-pull")) {
          glassEl.animate(
            [
              { transform: "scaleX(0.962) scaleY(1.038)" },
              { transform: "scaleX(1.018) scaleY(0.986)" },
              { transform: "scaleX(1) scaleY(1)" },
            ],
            {
              duration: 360,
              easing: "cubic-bezier(0.34, 1.56, 0.64, 1)",
            },
          );
        }
      }
    };

    const releaseActivePull = () => {
      if (!activePullEl) return;
      const el = activePullEl;
      el.removeAttribute("data-pulling");

      const st = getSpring(el);
      if (!didDragStretch) {
        // Quick tap on glass panel gives a crisp tactile jelly impulse
        const elastic = getElasticFactor();
        st.vsx = -0.35 * elastic;
        st.vsy = 0.42 * elastic;
      }

      activePullEl = null;
      activePointerId = -1;
      ensureSpringLoop();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", releaseActivePull, { passive: true });
    window.addEventListener("pointercancel", releaseActivePull, { passive: true });

    return () => {
      cancelAnimationFrame(causticRaf);
      cancelAnimationFrame(springRaf);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", releaseActivePull);
      window.removeEventListener("pointercancel", releaseActivePull);
    };
  }, []);
}
