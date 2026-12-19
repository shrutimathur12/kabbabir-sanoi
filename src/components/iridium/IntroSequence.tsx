import { useEffect, useRef, useState } from "react";

interface IntroSequenceProps {
  onComplete: () => void;
}

const ASCII_RAMP =
  " .`-':,_^=;><+!rc*/z?sLTv)J7(|Fi{C}fI31tlu[neoZ5Yxjya]2ESwqkP6h9d4VpOGbUAKXHm8RD#$Bg0MNWQ%&@";

const CELL_W = 8;
const CELL_H = 12;
const SPEED = 1.42;

const BG_HEX = "#070809";
const BG_RGB: [number, number, number] = [7, 8, 9];
const ACCENT_RGB: [number, number, number] = [235, 42, 56]; // Crimson ember core
const CREAM_RGB: [number, number, number] = [243, 238, 232]; // Titanium cream
const WHITE_RGB: [number, number, number] = [255, 255, 255];

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function rgbStr(c: [number, number, number]): string {
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function easeInOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 4);
}

function easeInOutQuart(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function periodicAngleNoise(angle: number, freq: number): number {
  const a = ((angle + Math.PI) / (Math.PI * 2)) * freq;
  const i0 = Math.floor(a) % freq;
  const i1 = (i0 + 1) % freq;
  const f = a - Math.floor(a);
  const u = f * f * (3 - 2 * f);
  const h0 = Math.abs(Math.sin(i0 * 127.1 + freq * 31.7) * 43758.5453) % 1;
  const h1 = Math.abs(Math.sin(i1 * 127.1 + freq * 31.7) * 43758.5453) % 1;
  return h0 + (h1 - h0) * u;
}

function buildGlyphAtlas(dpr: number): HTMLCanvasElement {
  const atlas = document.createElement("canvas");
  const rampLen = ASCII_RAMP.length;
  atlas.width = Math.ceil(rampLen * CELL_W * dpr);
  atlas.height = Math.ceil(32 * CELL_H * dpr);
  const ctx = atlas.getContext("2d");
  if (!ctx) return atlas;

  ctx.scale(dpr, dpr);
  ctx.font = '600 11px ui-monospace, "Fira Code", Menlo, Consolas, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const deep = lerpRgb(ACCENT_RGB, BG_RGB, 0.8);
  const crimsonDark = lerpRgb(ACCENT_RGB, [0, 0, 0], 0.38);
  const crimsonLight = lerpRgb(ACCENT_RGB, WHITE_RGB, 0.54);
  const creamDark = lerpRgb(CREAM_RGB, BG_RGB, 0.62);

  for (let row = 0; row < 32; row++) {
    const isCream = row >= 16;
    const p = (row % 16) / 15;
    let col: [number, number, number];
    if (!isCream) {
      if (p < 0.28) col = lerpRgb(deep, crimsonDark, p / 0.28);
      else if (p < 0.62) col = lerpRgb(crimsonDark, ACCENT_RGB, (p - 0.28) / 0.34);
      else if (p < 0.85) col = lerpRgb(ACCENT_RGB, crimsonLight, (p - 0.62) / 0.23);
      else col = lerpRgb(crimsonLight, WHITE_RGB, (p - 0.85) / 0.15);
    } else {
      if (p < 0.38) col = lerpRgb(deep, creamDark, p / 0.38);
      else if (p < 0.78) col = lerpRgb(creamDark, CREAM_RGB, (p - 0.38) / 0.4);
      else col = lerpRgb(CREAM_RGB, WHITE_RGB, (p - 0.78) / 0.22);
    }
    ctx.fillStyle = rgbStr(col);
    const y = row * CELL_H + CELL_H * 0.5;
    for (let c = 1; c < rampLen; c++) {
      ctx.fillText(ASCII_RAMP[c]!, c * CELL_W + CELL_W * 0.5, y);
    }
  }
  return atlas;
}

interface SparkleDef {
  x: number;
  y: number;
  size: number;
  born: number;
  freq: number;
  phase: number;
}

export function IntroSequence({ onComplete }: IntroSequenceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(onComplete);
  doneRef.current = onComplete;
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.dispatchEvent(new CustomEvent("iridium:intro-loaded"));
      doneRef.current();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      window.dispatchEvent(new CustomEvent("iridium:intro-loaded"));
      doneRef.current();
      return;
    }

    const frameCanvas = document.createElement("canvas");
    const frameCtx = frameCanvas.getContext("2d");
    if (!frameCtx) {
      window.dispatchEvent(new CustomEvent("iridium:intro-loaded"));
      doneRef.current();
      return;
    }

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;
    let cols = 0;
    let rows = 0;
    let atlas = buildGlyphAtlas(dpr);

    let cellAppear = new Float32Array(0);
    let cellDust = new Float32Array(0);
    let cellJitter = new Float32Array(0);
    let lastJitterRoll = -1;
    let sparkles: SparkleDef[] = [];

    const setupBuffers = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      frameCanvas.width = canvas.width;
      frameCanvas.height = canvas.height;
      atlas = buildGlyphAtlas(dpr);

      cols = Math.ceil(width / CELL_W);
      rows = Math.ceil(height / CELL_H);
      const total = cols * rows;
      cellAppear = new Float32Array(total);
      cellDust = new Float32Array(total);
      cellJitter = new Float32Array(total);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          cellAppear[i] = Math.random() * 0.33 + (r / Math.max(1, rows)) * 0.12;
          cellDust[i] = Math.random() < 0.55 ? 0.03 + Math.random() * 0.1 : 0;
          cellJitter[i] = (Math.random() - 0.5) * 0.16;
        }
      }

      const sparkleCount = Math.max(36, Math.min(180, Math.floor((width * height) / 8000)));
      sparkles = Array.from({ length: sparkleCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 7 + 44 * Math.pow(Math.random(), 3.2),
        born: Math.random() * 0.75 * 1.3,
        freq: 2 + Math.random() * 3,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    setupBuffers();

    // Timeline milestones (seconds before SPEED multiplier)
    const T_FADE_END = 0.5;
    const T_OPEN_END = 1.5;
    const T_LOOK_END = 3.5;
    const T_ZOOM_START = 3.5;
    const T_ZOOM_DUR = 1.3;
    const T_MORPH_START = T_ZOOM_START + 0.55 * T_ZOOM_DUR; // 4.215
    const T_MORPH_DUR = 1.2;
    const T_SPARK_START = T_MORPH_START + 0.6 * T_MORPH_DUR; // 4.935
    const T_SPARK_DUR = 1.3;
    const T_EXIT_START = T_SPARK_START + T_SPARK_DUR; // 6.235
    // ~1.55s real-time silky optical aperture reveal
    const T_EXIT_DUR = 2.2;

    const LOOK_KEYS: Array<[number, number, number]> = [
      [0, 0, 0],
      [0.12, 0, 0],
      [0.24, -0.42, 0.02],
      [0.4, -0.42, 0.02],
      [0.5, 0.38, -0.04],
      [0.64, 0.38, -0.04],
      [0.74, -0.12, -0.16],
      [0.86, -0.12, -0.16],
      [1, 0, 0],
    ];

    let simTime = 0;
    let prevNow = performance.now();
    let rafId = 0;
    let finished = false;
    let exitStarted = false;
    let loadedEventSent = false;

    const onResize = () => {
      if (!exitStarted) setupBuffers();
    };

    window.addEventListener("resize", onResize);

    const drawFrameToBuffer = (t: number, exitP = 0) => {
      frameCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frameCtx.fillStyle = BG_HEX;
      frameCtx.fillRect(0, 0, width, height);

      // Jitter update at ~12Hz, gently calming as the transition begins
      const jitterSlot = Math.floor(t * 12);
      if (jitterSlot !== lastJitterRoll) {
        lastJitterRoll = jitterSlot;
        const calm = 1 - Math.min(1, exitP * 1.4);
        for (let i = 0; i < cellJitter.length; i++) {
          cellJitter[i] = (Math.random() - 0.5) * 0.16 * calm;
        }
      }

      // 1. Openness
      let openness = 0.04;
      if (t > T_FADE_END && t <= T_OPEN_END) {
        openness = 0.04 + 0.96 * easeInOutCubic((t - T_FADE_END) / (T_OPEN_END - T_FADE_END));
      } else if (t > T_OPEN_END) {
        openness = 1;
      }

      // 2. Gaze & Blink
      let gx = 0;
      let gy = 0;
      if (t >= T_OPEN_END && t <= T_LOOK_END) {
        const lt = (t - T_OPEN_END) / (T_LOOK_END - T_OPEN_END);
        for (let k = 0; k < LOOK_KEYS.length - 1; k++) {
          const [t0, x0, y0] = LOOK_KEYS[k]!;
          const [t1, x1, y1] = LOOK_KEYS[k + 1]!;
          if (lt >= t0 && lt <= t1) {
            const seg = easeInOutCubic((lt - t0) / Math.max(1e-4, t1 - t0));
            gx = x0 + (x1 - x0) * seg;
            gy = y0 + (y1 - y0) * seg;
            break;
          }
        }
        // Single mechanical blink at 45% (duration 0.24s)
        const blinkStart = T_OPEN_END + 0.45 * (T_LOOK_END - T_OPEN_END);
        if (t >= blinkStart && t <= blinkStart + 0.24) {
          const bp = (t - blinkStart) / 0.24;
          openness *= 1 - 0.97 * Math.sin(Math.PI * bp);
        }
      }

      // 3. Zoom, Morph, Sparkle progress
      const zoomP =
        t > T_ZOOM_START ? easeInOutCubic(Math.min(1, (t - T_ZOOM_START) / T_ZOOM_DUR)) : 0;
      const exitZoom = exitP > 0 ? 0.28 * easeInOutCubic(exitP) : 0;
      const zoom = 1 + 0.9 * zoomP + exitZoom;

      const morphP =
        t > T_MORPH_START ? easeInOutCubic(Math.min(1, (t - T_MORPH_START) / T_MORPH_DUR)) : 0;

      const sparkP = t > T_SPARK_START ? Math.min(1, (t - T_SPARK_START) / T_SPARK_DUR) : 0;

      const unit = Math.min(width * 0.37, height * 0.6) * zoom;
      const cx = width * 0.5;
      const cy = height * 0.5;

      const topLift = Math.max(0, -gy) * 0.06;
      const topEdge = -(0.5 + topLift) * openness;
      const bottomEdge = 0.5 * openness;
      const irisCx = gx * 0.5;
      const irisCy = gy * 0.5;
      const irisR = 0.47;
      const starPow = 2 - 1.5 * morphP;
      const starRad = irisR * (1 - 0.06 * morphP) * (1 + 0.015 * Math.sin(9 * t) * (1 - exitP));

      const sW = CELL_W * dpr;
      const sH = CELL_H * dpr;
      const dustScale = Math.max(0, (1 - sparkP * 0.5) * (1 - exitP * 0.85));

      for (let r = 0; r < rows; r++) {
        const py = r * CELL_H + CELL_H * 0.5;
        const ey = (py - cy) / unit;
        const oddRowFactor = r % 2 === 1 ? 0.84 : 1;

        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const appearT = cellAppear[idx]!;
          if (t < appearT) continue;
          const fadeAlpha = Math.min(1, (t - appearT) / 0.15);

          const px = c * CELL_W + CELL_W * 0.5;
          const ex = (px - cx) / unit;

          let isCream = true;
          let rampPos = 0.05;
          let brightness = cellDust[idx]! * dustScale;

          const q = Math.pow(Math.abs(ex), 4) + Math.pow(Math.abs(ey) / 0.74, 4);
          const distSocket = Math.hypot(ex, ey);
          const dx = ex - irisCx;
          const dy = ey - irisCy;

          const inShuttersTop =
            morphP < 0.99 &&
            ((distSocket < 0.6 && ey <= topEdge) ||
              (Math.abs(ex) < 0.64 && ey <= topEdge && ey >= topEdge - 0.17));
          const inShuttersBot =
            morphP < 0.99 &&
            ((distSocket < 0.6 && ey >= bottomEdge) ||
              (Math.abs(ex) < 0.64 && ey >= bottomEdge && ey <= bottomEdge + 0.17));

          // Star / Iris check
          const starMetric =
            morphP > 0
              ? Math.pow(Math.abs(dx) / starRad, starPow) +
                Math.pow(Math.abs(dy) / starRad, starPow)
              : (dx * dx + dy * dy) / (irisR * irisR);

          if (inShuttersTop || inShuttersBot) {
            isCream = false;
            const edgeRef = inShuttersTop ? topEdge : bottomEdge;
            const distEdge = Math.abs(ey - edgeRef);
            const groove = Math.floor(distEdge / 0.042) % 2 === 0 ? 0.95 : 0.7;
            const lip = distEdge < 0.025 ? 0.25 : 0;
            const sideFade = 1 - 0.3 * Math.pow(Math.abs(ex) / 0.64, 4);
            rampPos = Math.min(1, 0.56 + (distEdge < 0.025 ? 0.15 : 0));
            brightness = (0.72 * groove + lip) * sideFade * (1 - morphP);
          } else if (
            starMetric < 1 &&
            (morphP > 0 || (ey > topEdge && ey < bottomEdge && distSocket < 0.6))
          ) {
            isCream = false;
            const nr = Math.pow(starMetric, 1 / starPow);
            if (morphP > 0.01) {
              rampPos = Math.min(1, 0.5 + 0.22 * (1 - nr) + 0.35 * sparkP + 0.15 * exitP);
              brightness = Math.min(1, 0.64 + 0.34 * (1 - nr) + 0.3 * sparkP);
            } else {
              const pupilR = 0.39 * (1 + 0.05 * Math.sin(t * 1.6));
              const angle = Math.atan2(dy, dx);
              const wCx = -0.36 * irisR;
              const wCy = -0.36 * irisR;
              const inWin =
                Math.abs(dx - wCx) < 0.14 * irisR &&
                Math.abs(dy - wCy) < 0.14 * irisR &&
                Math.abs(dx - wCx) > 0.022 * irisR &&
                Math.abs(dy - wCy) > 0.022 * irisR;
              const inDot = Math.hypot(dx - 0.3 * irisR, dy - 0.28 * irisR) < 0.06 * irisR;

              if (inWin || inDot) {
                isCream = true;
                rampPos = 1;
                brightness = 1;
              } else if (nr < pupilR) {
                brightness = 0.02;
                rampPos = 0.05;
              } else {
                const rings = 0.5 + 0.5 * Math.cos(nr * 9 * Math.PI);
                const fibres =
                  0.5 * periodicAngleNoise(angle, 24) +
                  0.3 * periodicAngleNoise(angle, 48) +
                  0.2 * periodicAngleNoise(angle, 96);
                const collarette = 0.25 * Math.exp(-Math.pow((nr - 0.6) / 0.06, 2));
                const limbal = nr > 0.9 ? 0.55 : 1;
                const nearPupil = nr < 0.5 ? 0.9 : 1;
                const light = 1 + 0.15 * (dy / irisR);
                const topShadow = 0.55 * Math.exp(-Math.max(0, ey - topEdge) / 0.12);

                rampPos = Math.min(1, 0.58 + 0.2 * (1 - nr) + 0.08 * rings);
                brightness =
                  (0.74 + 0.22 * rings + 0.12 * fibres + collarette) *
                  limbal *
                  nearPupil *
                  light *
                  (1 - topShadow);
              }
            }
          } else if (distSocket < 0.6 && morphP < 0.99) {
            isCream = false;
            const rimGlow = Math.exp(-Math.pow((distSocket - 0.6) / 0.03, 2));
            const topShadow = 1 - 0.5 * Math.exp(-Math.max(0, ey - topEdge) / 0.1);
            rampPos = 0.12 + 0.3 * rimGlow;
            brightness = (0.13 + 0.45 * rimGlow) * topShadow * (1 - morphP);
          } else if (distSocket >= 0.6 && distSocket < 0.67 && morphP < 0.99) {
            isCream = false;
            rampPos = 0.08;
            brightness = 0.22 * (1 - morphP);
          } else if (q < 1 && morphP < 0.99) {
            isCream = true;
            const bx = Math.abs(ex) - 0.82;
            const by = Math.abs(ey) - 0.47;
            const boltD = Math.hypot(bx, by);
            if (boltD < 0.055) {
              if (boltD < 0.025) {
                rampPos = 0.9;
                brightness = 0.85 * (1 - morphP);
              } else {
                rampPos = 0.25;
                brightness = 0.2 * (1 - morphP);
              }
            } else {
              const dome = 1 - 0.32 * q * q;
              const lit = 1 - 0.12 * ey;
              const seam = Math.abs(Math.abs(ex) - 0.74) < 0.012 ? 0.45 : 1;
              const outline = q > 0.92 ? 0.55 : 1;
              rampPos = Math.min(1, 0.6 + 0.2 * dome);
              brightness = 0.92 * dome * lit * seam * outline * (1 - morphP);
            }
          }

          const finalBright = Math.max(
            0,
            Math.min(1, (brightness + cellJitter[idx]!) * oddRowFactor),
          );
          const charIdx = Math.round(finalBright * (ASCII_RAMP.length - 1));
          if (charIdx <= 0) continue;

          const rampRow = (isCream ? 16 : 0) + Math.min(15, Math.max(0, Math.round(rampPos * 15)));
          frameCtx.globalAlpha = fadeAlpha * (0.3 + 0.7 * finalBright);
          frameCtx.drawImage(
            atlas,
            charIdx * sW,
            rampRow * sH,
            sW,
            sH,
            c * CELL_W,
            r * CELL_H,
            CELL_W,
            CELL_H,
          );
        }
      }
      frameCtx.globalAlpha = 1;

      // Subtle warm atmospheric core glow building cleanly into the handoff
      if (sparkP > 0 || exitP > 0) {
        const glowAmt = Math.min(1, sparkP * 0.65) * (1 - exitP * 0.8);
        if (glowAmt > 0.01) {
          const glowR = Math.min(width, height) * (0.34 + exitP * 0.25);
          const grad = frameCtx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
          grad.addColorStop(0, `rgba(255, 110, 122, ${(0.22 * glowAmt).toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(217, 31, 44, ${(0.1 * glowAmt).toFixed(3)})`);
          grad.addColorStop(1, "rgba(217, 31, 44, 0)");
          frameCtx.fillStyle = grad;
          frameCtx.fillRect(0, 0, width, height);
        }
      }

      // ✦ Twinkling Sparkles (gracefully fade during the smooth reveal)
      if (t > T_SPARK_START) {
        const sparkAge = t - T_SPARK_START;
        const exitSparkFade = Math.max(0, 1 - exitP * 1.15);
        if (exitSparkFade > 0.01) {
          for (let i = 0; i < sparkles.length; i++) {
            const sp = sparkles[i]!;
            const age = sparkAge - sp.born;
            if (age <= 0) continue;
            const fade = Math.min(1, age / 0.25) * exitSparkFade;
            const twinkle = 0.65 + 0.35 * Math.sin(age * sp.freq * Math.PI * 2 + sp.phase);
            const drawSize = sp.size * (0.75 + 0.25 * twinkle) * (1 + exitP * 0.16) * fade;
            const warmCol = lerpRgb(ACCENT_RGB, [255, 224, 228], Math.min(1, age / 0.9));
            const colStr = rgbStr(warmCol);

            frameCtx.save();
            frameCtx.globalAlpha = fade * twinkle;
            frameCtx.fillStyle = colStr;
            frameCtx.shadowColor = colStr;
            frameCtx.shadowBlur = 4 + 0.35 * sp.size;
            frameCtx.font = `${Math.max(7, Math.round(drawSize))}px system-ui, "Segoe UI Symbol", sans-serif`;
            frameCtx.textAlign = "center";
            frameCtx.textBaseline = "middle";
            frameCtx.fillText("✦", sp.x, sp.y);
            frameCtx.restore();
          }
        }
      }

      // Bottom-left progress bar (reaches 100%, then softly fades away during handoff)
      if (t >= T_MORPH_START) {
        const progDur = T_EXIT_START - T_MORPH_START;
        const p = easeInOutCubic(Math.min(1, (t - T_MORPH_START) / progDur));
        const trackW = Math.min(260, width * 0.5);
        const fadeBar = Math.min(1, (t - T_MORPH_START) / 0.2) * Math.max(0, 1 - exitP * 2.4);

        if (fadeBar > 0.01) {
          frameCtx.save();
          frameCtx.globalAlpha = fadeBar;
          frameCtx.fillStyle = rgbStr(lerpRgb(ACCENT_RGB, BG_RGB, 0.78));
          frameCtx.fillRect(16, height - 42, trackW, 4);
          frameCtx.fillStyle = rgbStr(ACCENT_RGB);
          frameCtx.fillRect(16, height - 42, trackW * p, 4);

          frameCtx.fillStyle = "rgba(243, 238, 232, 0.7)";
          frameCtx.font = '600 10px ui-monospace, "Fira Code", monospace';
          frameCtx.textAlign = "left";
          frameCtx.fillText(
            `IRIDIUM // EYE CORE  ${String(Math.round(p * 100)).padStart(3, "0")}%`,
            16,
            height - 54,
          );
          frameCtx.restore();
        }
      }
    };

    const tick = () => {
      if (finished) return;
      const now = performance.now();
      const rawDt = Math.min(0.1, Math.max(0.001, (now - prevNow) * 0.001));
      prevNow = now;
      simTime += rawDt * SPEED;

      if (simTime < T_EXIT_START) {
        drawFrameToBuffer(simTime, 0);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(frameCanvas, 0, 0);
      } else {
        if (!exitStarted) {
          exitStarted = true;
          setClosing(true);
        }

        const exitP = Math.min(1, (simTime - T_EXIT_START) / T_EXIT_DUR);
        const eased = easeInOutQuart(exitP);
        const ringEase = easeOutQuart(exitP);

        // Trigger the website's smooth focus-in reveal right as the veil begins to open
        if (!loadedEventSent && exitP >= 0.12) {
          loadedEventSent = true;
          window.dispatchEvent(new CustomEvent("iridium:intro-loaded"));
        }

        // Draw live breathing final frame (zero abrupt freeze, zero glitch slices, zero shatter)
        drawFrameToBuffer(simTime, eased);

        const cx = width * 0.5;
        const cy = height * 0.5;
        const diag = Math.hypot(cx, cy);

        // Smooth feathered radial aperture cutout so the site blooms organically out of the center
        const holeInner = Math.max(0, diag * eased * 1.18 - diag * 0.24);
        const holeOuter = Math.max(holeInner + 1, diag * eased * 1.38 + 48);

        frameCtx.save();
        frameCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        frameCtx.globalCompositeOperation = "destination-out";
        const maskGrad = frameCtx.createRadialGradient(cx, cy, holeInner, cx, cy, holeOuter);
        maskGrad.addColorStop(0, "rgba(0, 0, 0, 1)");
        maskGrad.addColorStop(0.52, "rgba(0, 0, 0, 0.72)");
        maskGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        frameCtx.fillStyle = maskGrad;
        frameCtx.fillRect(0, 0, width, height);
        frameCtx.restore();

        // Composite onto display canvas with silky global fade
        const veilAlpha = Math.max(0, 1 - Math.pow(eased, 1.35));
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = veilAlpha;
        ctx.drawImage(frameCanvas, 0, 0);

        // Delicate expanding optical iris hairline ring tracing the aperture opening
        const ringAlpha = Math.sin(exitP * Math.PI) * 0.42;
        if (ringAlpha > 0.01) {
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = ringAlpha;
          const irisR = Math.max(8, diag * 0.96 * ringEase);
          const ringInner = Math.max(0, irisR - 22);
          const ringOuter = Math.max(ringInner + 1, irisR + 22);
          const ringGrad = ctx.createRadialGradient(cx, cy, ringInner, cx, cy, ringOuter);
          ringGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
          ringGrad.addColorStop(0.5, "rgba(255, 190, 198, 0.75)");
          ringGrad.addColorStop(0.7, "rgba(217, 31, 44, 0.38)");
          ringGrad.addColorStop(1, "rgba(217, 31, 44, 0)");
          ctx.strokeStyle = ringGrad;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Smooth container backdrop dissolve from soft optical haze to crystal clarity
        const container = containerRef.current;
        if (container) {
          const hazeBlur = (1 - eased) * 14 * Math.min(1, exitP * 4);
          container.style.backdropFilter =
            hazeBlur > 0.2 ? `blur(${hazeBlur.toFixed(1)}px)` : "none";
          (
            container.style as CSSStyleDeclaration & { webkitBackdropFilter?: string }
          ).webkitBackdropFilter = hazeBlur > 0.2 ? `blur(${hazeBlur.toFixed(1)}px)` : "none";
        }

        if (exitP >= 1) {
          finished = true;
          if (!loadedEventSent) {
            window.dispatchEvent(new CustomEvent("iridium:intro-loaded"));
          }
          doneRef.current();
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      finished = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-[100] cursor-none select-none ${
        closing ? "pointer-events-none bg-transparent" : "pointer-events-auto bg-[#070809]"
      }`}
      aria-label="Initializing Iridium"
    >
      <canvas ref={canvasRef} aria-hidden="true" className="block h-full w-full cursor-none" />
    </div>
  );
}
