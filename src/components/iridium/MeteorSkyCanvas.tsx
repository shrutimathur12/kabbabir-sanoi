import { useEffect, useRef } from "react";

interface Meteor {
  x: number;
  y: number;
  length: number;
  speed: number;
  width: number;
  alpha: number;
  crimson: boolean;
}

interface RippleWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  chromatic: boolean;
}

export function MeteorSkyCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let pointerX = 0.68;
    let pointerY = 0.32;
    let pointerPxX = 0;
    let pointerPxY = 0;
    let pointerInside = false;
    let meteors: Meteor[] = [];
    const ripples: RippleWave[] = [];

    const resetMeteor = (m: Meteor, initial = false) => {
      if (initial) {
        m.x = Math.random() * (width + 160) - 80;
        m.y = Math.random() * height;
      } else if (Math.random() < 0.72) {
        // Spawn across upper horizon
        m.x = Math.random() * width * 1.05 - width * 0.15;
        m.y = -80 - Math.random() * 260;
      } else {
        // Spawn along upper-left edge so bottom/right corners stay lively without bunching
        m.x = -80 - Math.random() * 140;
        m.y = Math.random() * height * 0.55;
      }
      m.length = 68 + Math.random() * 145;
      m.speed = 4.2 + Math.random() * 6.8;
      m.width = Math.random() > 0.78 ? 1.8 : 1.1;
      m.alpha = 0.24 + Math.random() * 0.52;
      m.crimson = Math.random() > 0.25;
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      const count = Math.max(8, Math.min(18, Math.floor(width / 96)));
      meteors = Array.from({ length: count }, (_, idx) => {
        const m: Meteor = { x: 0, y: 0, length: 0, speed: 0, width: 1, alpha: 0, crimson: true };
        resetMeteor(m, true);
        m.y -= idx * 24;
        return m;
      });
    };

    let lastRippleTime = 0;
    const spawnRipple = (x: number, y: number, chromatic = true, size = 180) => {
      if (reduced || ripples.length > 10) return;
      ripples.push({
        x,
        y,
        radius: 6,
        maxRadius: size,
        alpha: chromatic ? 0.44 : 0.22,
        chromatic,
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointerPxX = e.clientX;
      pointerPxY = e.clientY;
      pointerX = e.clientX / Math.max(1, width);
      pointerY = e.clientY / Math.max(1, height);
      pointerInside = true;

      const now = performance.now();
      if (now - lastRippleTime > 180) {
        lastRippleTime = now;
        spawnRipple(e.clientX, e.clientY, false, 110);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("a, button, input, [role='slider']")) return;
      spawnRipple(e.clientX, e.clientY, true, 240);
      for (const m of meteors) {
        const dist = Math.hypot(m.x - e.clientX, m.y - e.clientY);
        if (dist < 260) {
          m.speed = Math.min(17, m.speed + (1 - dist / 260) * 6.0);
          m.alpha = Math.min(1, m.alpha + 0.28);
        }
      }
      window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
    };

    const onPointerLeave = () => {
      pointerInside = false;
    };

    const draw = (time = 0) => {
      ctx.clearRect(0, 0, width, height);

      // Parallax micro-star points (wrapped cleanly inside viewport bounds)
      const starCount = Math.min(100, Math.floor(width / 12));
      for (let i = 0; i < starCount; i++) {
        const seed = (i * 9137) % 997;
        const rawX = (seed / 997) * width + pointerX * ((i % 5) - 2) * 5;
        const rawY = (((i * 47) % 101) / 101) * height + pointerY * ((i % 5) - 2) * 4;
        const x = ((rawX % width) + width) % width;
        const y = ((rawY % height) + height) % height;
        const shimmer = reduced ? 0.3 : 0.16 + Math.sin(time * 0.0018 + i) * 0.12;
        ctx.fillStyle =
          i % 19 === 0
            ? `rgba(217, 31, 44, ${Math.max(0.08, shimmer)})`
            : `rgba(240, 243, 250, ${Math.max(0.06, shimmer)})`;
        const size = i % 17 === 0 ? 1.6 : 1;
        ctx.fillRect(x, y, size, size);
      }

      // Soft crimson & silver pointer glow beam
      if (pointerInside && !reduced) {
        const glow = ctx.createRadialGradient(
          pointerPxX,
          pointerPxY,
          0,
          pointerPxX,
          pointerPxY,
          260,
        );
        glow.addColorStop(0, "rgba(217, 31, 44, 0.11)");
        glow.addColorStop(0.45, "rgba(214, 220, 229, 0.03)");
        glow.addColorStop(1, "rgba(217, 31, 44, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      // Interactive chromatic cursor shockwave ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]!;
        r.radius += (r.maxRadius - r.radius) * 0.08 + 1.8;
        r.alpha *= 0.94;

        if (r.alpha < 0.015 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }

        if (r.chromatic) {
          ctx.beginPath();
          ctx.arc(r.x - 1.5, r.y, r.radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(217, 31, 44, ${r.alpha * 0.8})`;
          ctx.lineWidth = 1.3;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(r.x + 1.5, r.y, Math.max(1, r.radius - 3), 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(170, 210, 255, ${r.alpha * 0.5})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${r.alpha * 0.3})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Diagonal Meteors
      for (const m of meteors) {
        const tailX = m.x - m.length * 0.58;
        const tailY = m.y - m.length;
        const trail = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
        trail.addColorStop(0, "rgba(217, 31, 44, 0)");
        trail.addColorStop(
          0.72,
          m.crimson
            ? `rgba(217, 31, 44, ${m.alpha * 0.52})`
            : `rgba(214, 220, 229, ${m.alpha * 0.36})`,
        );
        trail.addColorStop(1, `rgba(255, 255, 255, ${m.alpha * 0.95})`);

        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(m.x, m.y);
        ctx.strokeStyle = trail;
        ctx.lineWidth = m.width;
        ctx.lineCap = "round";
        ctx.stroke();

        // Crisp subtle ionized coma head
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.width * 1.15, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${m.alpha * 0.92})`;
        ctx.fill();

        if (!reduced) {
          m.y += m.speed;
          m.x += m.speed * 0.58;
          m.speed += (6.2 - m.speed) * 0.015;
          if (tailY > height + 40 || tailX > width + 40) {
            resetMeteor(m);
          }
        }
      }

      if (!reduced && !document.hidden) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const onScatterSky = () => {
      if (reduced) return;
      for (let i = 0; i < 4; i++) {
        spawnRipple(
          width * (0.2 + Math.random() * 0.6),
          height * (0.2 + Math.random() * 0.55),
          true,
          240 + i * 35,
        );
      }
      for (const m of meteors) {
        m.speed = 11 + Math.random() * 9;
        m.alpha = Math.min(1, m.alpha + 0.45);
      }
    };

    const onVisibilityChange = () => {
      if (!document.hidden && !reduced) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(draw);
      }
    };

    resize();
    draw(0);

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("iridium:scatter-sky", onScatterSky);
    document.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("iridium:scatter-sky", onScatterSky);
      document.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] block"
    />
  );
}
