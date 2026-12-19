import { useEffect, useState } from "react";

interface LiquidGlassFiltersProps {
  refractionScale?: number;
  dispersion?: number;
}

/**
 * Generates a calm, refined rounded-rectangle convex bezel displacement map.
 * Flat neutral center keeps text and UI crisp and irritation-free, while a narrow
 * soft bezel gives a subtle physical glass rim bend.
 */
function subtleBezelCurve(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  const smooth = t * t * (3 - 2 * t);
  return smooth * 0.62;
}

function buildConvexBezelMapDataUrl(
  width = 256,
  height = 256,
  radiusPx = 42,
  bezelWidth = 28,
): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const img = ctx.createImageData(width, height);
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const innerW = halfW - radiusPx;
  const innerH = halfH - radiusPx;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - halfW;
      const py = y + 0.5 - halfH;
      const ax = Math.abs(px);
      const ay = Math.abs(py);

      const qx = Math.max(ax - innerW, 0);
      const qy = Math.max(ay - innerH, 0);
      const distOut =
        Math.hypot(qx, qy) + Math.min(Math.max(ax - innerW, ay - innerH), 0) - radiusPx;

      let nx = 0;
      let ny = 0;

      if (distOut <= 0 && distOut > -bezelWidth) {
        if (qx > 0 || qy > 0) {
          const len = Math.hypot(qx, qy) || 1;
          nx = (px >= 0 ? 1 : -1) * (qx / len);
          ny = (py >= 0 ? 1 : -1) * (qy / len);
        } else if (ax - innerW > ay - innerH) {
          nx = px >= 0 ? 1 : -1;
        } else {
          ny = py >= 0 ? 1 : -1;
        }

        const t = Math.max(0, Math.min(1, 1 + distOut / bezelWidth));
        const edgeFade = distOut > -2 ? Math.max(0.2, -distOut / 2) : 1;
        const mag = subtleBezelCurve(t) * edgeFade;
        nx *= mag;
        ny *= mag;
      }

      nx = Math.max(-1, Math.min(1, nx));
      ny = Math.max(-1, Math.min(1, ny));

      const idx = (y * width + x) * 4;
      img.data[idx] = Math.round(128 + nx * 127);
      img.data[idx + 1] = Math.round(128 + ny * 127);
      img.data[idx + 2] = 255;
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
}

/**
 * Generates a gentle spherical lens displacement map for small traveling tabs & thumbs.
 */
function buildSphericalLensMapDataUrl(size = 128): string {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const img = ctx.createImageData(size, size);
  const half = size * 0.5;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5 - half) / half;
      const dy = (y + 0.5 - half) / half;
      const r = Math.hypot(dx, dy);

      let vx = 0;
      let vy = 0;
      if (r < 1 && r > 1e-4) {
        const mag = subtleBezelCurve(r) * 0.55;
        const edgeFade = r > 0.94 ? Math.max(0.2, (1 - r) / 0.06) : 1;
        vx = (dx / r) * mag * edgeFade;
        vy = (dy / r) * mag * edgeFade;
      }

      vx = Math.max(-1, Math.min(1, vx));
      vy = Math.max(-1, Math.min(1, vy));

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(128 + vx * 127);
      img.data[idx + 1] = Math.round(128 + vy * 127);
      img.data[idx + 2] = 255;
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
}

export function LiquidGlassFilters({
  refractionScale = 12,
  dispersion = 2,
}: LiquidGlassFiltersProps) {
  const [bezelUrl, setBezelUrl] = useState<string>("");
  const [lensUrl, setLensUrl] = useState<string>("");

  useEffect(() => {
    setBezelUrl(buildConvexBezelMapDataUrl(256, 256, 42, 28));
    setLensUrl(buildSphericalLensMapDataUrl(128));
  }, []);

  const rScale = Math.max(0, refractionScale - dispersion);
  const gScale = refractionScale;
  const bScale = refractionScale + dispersion;

  return (
    <svg
      className="pointer-events-none fixed h-0 w-0 overflow-hidden"
      width="0"
      height="0"
      aria-hidden="true"
    >
      <defs>
        {/* 1. Calm, Subtle Optical Bezel Refraction (crisp interior, soft rim) */}
        <filter
          id="iridium-liquid-glass"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          {bezelUrl ? (
            <feImage
              href={bezelUrl}
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="dispMap"
            />
          ) : (
            <feFlood floodColor="rgb(128,128,255)" result="dispMap" />
          )}

          <feDisplacementMap
            id="iridium-disp-r"
            in="SourceGraphic"
            in2="dispMap"
            scale={rScale}
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispR"
          />
          <feColorMatrix
            in="dispR"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="onlyR"
          />

          <feDisplacementMap
            id="iridium-disp-g"
            in="SourceGraphic"
            in2="dispMap"
            scale={gScale}
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispG"
          />
          <feColorMatrix
            in="dispG"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="onlyG"
          />

          <feDisplacementMap
            id="iridium-disp-b"
            in="SourceGraphic"
            in2="dispMap"
            scale={bScale}
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispB"
          />
          <feColorMatrix
            in="dispB"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="onlyB"
          />

          <feBlend in="onlyR" in2="onlyG" mode="screen" result="rg" />
          <feBlend in="rg" in2="onlyB" mode="screen" result="chromaticGlass" />
        </filter>

        {/* 2. Subtle Spherical Traveling Lens Filter */}
        <filter
          id="iridium-lens-travel"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          {lensUrl ? (
            <feImage
              href={lensUrl}
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="lensMap"
            />
          ) : (
            <feFlood floodColor="rgb(128,128,255)" result="lensMap" />
          )}

          <feDisplacementMap
            id="iridium-disp-lens"
            in="SourceGraphic"
            in2="lensMap"
            scale={Math.round(refractionScale * 0.9)}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        {/* 3. Gooey Liquid Droplet Merge Filter (liquidglass.onemorethink.dev Merge / Deploy verb) */}
        <filter
          id="iridium-gooey"
          x="-40%"
          y="-60%"
          width="180%"
          height="220%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
    </svg>
  );
}
