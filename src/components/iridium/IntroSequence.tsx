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
  burstDone?: boolean;
}

interface DissolveBlock {
  x: number;
  y: number;
  delay: number;
  cleared: boolean;
}

interface PixelParticle {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  glow: boolean;
}

export function IntroSequence({ onComplete }: IntroSequenceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(onComplete);
  doneRef.current = onComplete;
  const skipTriggerRef = useRef<() => void>(() => {});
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
    const frameCtx = frameCanvas.getContext("2d", { willReadFrequently: true });
    const remCanvas = document.createElement("canvas");
    const remCtx = remCanvas.getContext("2d", { willReadFrequently: true });
    if (!frameCtx || !remCtx) {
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
      remCanvas.width = canvas.width;
      remCanvas.height = canvas.height;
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
    const T_DISSOLVE_START = T_SPARK_START + T_SPARK_DUR; // 6.235
    const T_DISSOLVE_DUR = 1.3;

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
    let dissolveInit = false;
    let loadedEventSent = false;
    let blocks: DissolveBlock[] = [];
    const particles: PixelParticle[] = [];
    let remPixels: Uint8ClampedArray | null = null;

    const initDissolve = () => {
      if (dissolveInit) return;
      dissolveInit = true;
      setClosing(true);

      // Copy final rendered frame into remnant canvas
      remCtx.setTransform(1, 0, 0, 1, 0, 0);
      remCtx.clearRect(0, 0, remCanvas.width, remCanvas.height);
      remCtx.drawImage(frameCanvas, 0, 0);
      remPixels = remCtx.getImageData(0, 0, remCanvas.width, remCanvas.height).data;

      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseUnit = Math.min(width * 0.37, height * 0.6);
      const centerSeed = { x: cx, y: cy, size: baseUnit * 1.9 * 0.47 * 2.2 };
      const allSeeds = [centerSeed, ...sparkles];

      const blockSize = 12;
      const bCols = Math.ceil(width / blockSize);
      const bRows = Math.ceil(height / blockSize);
      blocks = [];
      let maxEffDist = 1;

      for (let r = 0; r < bRows; r++) {
        for (let c = 0; c < bCols; c++) {
          const bx = c * blockSize;
          const by = r * blockSize;
          const px = bx + blockSize * 0.5;
          const py = by + blockSize * 0.5;
          let minEff = Infinity;
          for (let s = 0; s < allSeeds.length; s++) {
            const sd = allSeeds[s]!;
            const d = Math.hypot(px - sd.x, py - sd.y);
            const eff = Math.max(0, d - 1.2 * sd.size) / (1 + sd.size / 30);
            if (eff < minEff) minEff = eff;
          }
          if (minEff > maxEffDist) maxEffDist = minEff;
          blocks.push({ x: bx, y: by, delay: minEff, cleared: false });
        }
      }

      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i]!;
        b.delay = (0.72 * (b.delay / maxEffDist) + 0.15 * Math.random()) * T_DISSOLVE_DUR;
      }
    };

    skipTriggerRef.current = () => {
      if (simTime < T_DISSOLVE_START) {
        simTime = T_DISSOLVE_START;
      }
    };

    const onKeyOrPointerSkip = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button[data-skip-btn]")) return;
      skipTriggerRef.current();
    };

    const onResize = () => {
      if (!dissolveInit) setupBuffers();
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("pointerdown", onKeyOrPointerSkip, true);
    window.addEventListener("keydown", onKeyOrPointerSkip, true);

    const drawFrameToBuffer = (t: number) => {
      frameCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frameCtx.fillStyle = BG_HEX;
      frameCtx.fillRect(0, 0, width, height);

      // Jitter update at ~12Hz
      const jitterSlot = Math.floor(t * 12);
      if (jitterSlot !== lastJitterRoll) {
        lastJitterRoll = jitterSlot;
        for (let i = 0; i < cellJitter.length; i++) {
          cellJitter[i] = (Math.random() - 0.5) * 0.16;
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
      const zoom = 1 + 0.9 * zoomP;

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
      const starRad = irisR * (1 - 0.06 * morphP) * (1 + 0.015 * Math.sin(9 * t));

      const sW = CELL_W * dpr;
      const sH = CELL_H * dpr;
      const dustScale = 1 - sparkP * 0.5;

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
              // Concave 4-point star glow morphing smoothly toward incandescent silver-white
              rampPos = Math.min(1, 0.5 + 0.22 * (1 - nr) + 0.35 * sparkP);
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
            // Check 4 corner bolts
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

      // ✦ Twinkling Sparkles
      if (t > T_SPARK_START) {
        const sparkAge = t - T_SPARK_START;
        for (let i = 0; i < sparkles.length; i++) {
          const sp = sparkles[i]!;
          const age = sparkAge - sp.born;
          if (age <= 0) continue;
          const fade = Math.min(1, age / 0.25);
          const twinkle = 0.65 + 0.35 * Math.sin(age * sp.freq * Math.PI * 2 + sp.phase);
          const drawSize = sp.size * (0.75 + 0.25 * twinkle) * fade;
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

      // Bottom-left progress bar (visible during morph -> dissolve)
      if (t >= T_MORPH_START) {
        const progDur = T_DISSOLVE_START - T_MORPH_START;
        const p = easeInOutCubic(Math.min(1, (t - T_MORPH_START) / progDur));
        const trackW = Math.min(260, width * 0.5);
        const fadeBar = Math.min(1, (t - T_MORPH_START) / 0.2);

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
    };

    const tick = () => {
      if (finished) return;
      const now = performance.now();
      const rawDt = Math.min(0.1, Math.max(0.001, (now - prevNow) * 0.001));
      prevNow = now;
      simTime += rawDt * SPEED;

      if (simTime < T_DISSOLVE_START) {
        drawFrameToBuffer(simTime);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(frameCanvas, 0, 0);
      } else {
        if (!dissolveInit) {
          drawFrameToBuffer(T_DISSOLVE_START);
          initDissolve();
        }

        const dissTime = simTime - T_DISSOLVE_START;
        if (!loadedEventSent && dissTime >= T_DISSOLVE_DUR * 0.25) {
          loadedEventSent = true;
          window.dispatchEvent(new CustomEvent("iridium:intro-loaded"));
        }

        const blockSize = 12;
        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i]!;
          if (b.cleared || dissTime < b.delay) continue;
          b.cleared = true;

          const rx = Math.round(b.x * dpr);
          const ry = Math.round(b.y * dpr);
          const rw = Math.max(1, Math.round(blockSize * dpr));
          const rh = Math.max(1, Math.round(blockSize * dpr));
          remCtx.clearRect(rx, ry, rw, rh);

          if (remPixels) {
            let rSum = 0;
            let gSum = 0;
            let bSum = 0;
            const samples: Array<[number, number]> = [
              [rx + (rw >> 1), ry + (rh >> 1)],
              [rx + (rw >> 2), ry + (rh >> 2)],
              [rx + ((rw * 3) >> 2), ry + (rh >> 2)],
              [rx + (rw >> 2), ry + ((rh * 3) >> 2)],
              [rx + ((rw * 3) >> 2), ry + ((rh * 3) >> 2)],
            ];
            for (const [sx, sy] of samples) {
              const cxSample = Math.min(remCanvas.width - 1, Math.max(0, sx));
              const cySample = Math.min(remCanvas.height - 1, Math.max(0, sy));
              const pIdx = (cySample * remCanvas.width + cxSample) * 4;
              rSum += remPixels[pIdx] ?? 0;
              gSum += remPixels[pIdx + 1] ?? 0;
              bSum += remPixels[pIdx + 2] ?? 0;
            }
            const ar = Math.round(rSum / 5);
            const ag = Math.round(gSum / 5);
            const ab = Math.round(bSum / 5);
            const lum = (0.299 * ar + 0.587 * ag + 0.114 * ab) / 255;

            if (lum > 0.32 && particles.length < 750) {
              const count = lum > 0.62 ? 4 : 1;
              const pSize = count === 4 ? 5.5 : 10;
              const col = `rgb(${ar},${ag},${ab})`;
              for (let p = 0; p < count; p++) {
                particles.push({
                  x: b.x + (p % 2) * 5,
                  y: b.y + (p > 1 ? 5 : 0),
                  size: pSize,
                  vx: (Math.random() - 0.5) * 280,
                  vy: -60 - Math.random() * 220,
                  life: 1,
                  color: col,
                  glow: false,
                });
              }
            }
          }
        }

        // Sparkle bursts
        const burstFactor = dissTime / T_DISSOLVE_DUR;
        for (let i = 0; i < sparkles.length; i++) {
          const sp = sparkles[i]!;
          if (sp.burstDone) continue;
          const distRatio =
            Math.hypot(sp.x - width * 0.5, sp.y - height * 0.5) / Math.hypot(width, height);
          if (burstFactor > distRatio * 0.65) {
            sp.burstDone = true;
            const n = Math.min(10, Math.floor(4 + sp.size / 6));
            for (let j = 0; j < n; j++) {
              if (particles.length >= 820) break;
              particles.push({
                x: sp.x,
                y: sp.y,
                size: 2 + Math.random() * 3,
                vx: (Math.random() - 0.5) * 260,
                vy: -80 - Math.random() * 200,
                life: 0.9,
                color: j % 2 === 0 ? "#ffffff" : "#ff8d96",
                glow: true,
              });
            }
          }
        }

        // Render remnant + glitches + falling pixels
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(remCanvas, 0, 0);

        if (dissTime < T_DISSOLVE_DUR * 0.6) {
          for (let g = 0; g < 3; g++) {
            const bandH = Math.round((6 + Math.random() * 26) * dpr);
            const bandY = Math.floor(Math.random() * Math.max(1, canvas.height - bandH));
            const shift = Math.round(
              (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 40) * dpr,
            );
            ctx.drawImage(
              remCanvas,
              0,
              bandY,
              canvas.width,
              bandH,
              shift,
              bandY,
              canvas.width,
              bandH,
            );
          }
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i]!;
          pt.vy += 900 * rawDt * SPEED;
          pt.x += pt.vx * rawDt * SPEED;
          pt.y += pt.vy * rawDt * SPEED;
          pt.life -= rawDt * SPEED;
          if (pt.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = Math.max(0, pt.life);
          ctx.fillStyle = pt.color;
          if (pt.glow) {
            ctx.shadowColor = pt.color;
            ctx.shadowBlur = 8;
          }
          ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
          ctx.restore();
        }

        if (dissTime >= T_DISSOLVE_DUR && particles.length === 0) {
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
      window.removeEventListener("pointerdown", onKeyOrPointerSkip, true);
      window.removeEventListener("keydown", onKeyOrPointerSkip, true);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[100] ${
        closing ? "pointer-events-none bg-transparent" : "bg-[#070809]"
      }`}
      aria-label="Initializing Iridium"
    >
      <canvas ref={canvasRef} aria-hidden="true" className="block h-full w-full" />

      {!closing && (
        <button
          type="button"
          data-skip-btn="true"
          onClick={() => skipTriggerRef.current()}
          className="liquid-glass liquid-glass-refract liquid-squish fixed right-5 bottom-6 z-[101] rounded-full px-4 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F5F5F5] transition hover:text-white"
        >
          Skip intro
        </button>
      )}
    </div>
  );
}
