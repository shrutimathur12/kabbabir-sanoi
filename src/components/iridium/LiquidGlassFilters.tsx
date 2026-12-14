import { useEffect, useState } from "react";

interface LiquidGlassFiltersProps {
  refractionScale?: number;
  dispersion?: number;
}

/**
 * Generates an accurate Signed Distance Field (SDF) rounded-rectangle convex bezel
 * displacement map inspired by gentpan/liquidglass, 0kzh/glisse, and bilalgursen/liquid-glass.
 * Neutral 128 in the flat interior preserves clarity, while curved bezel rims bend light cleanly.
 */
function buildConvexBezelMapDataUrl(
  width = 256,
  height = 256,
  radiusPx = 42,
  bezelWidth = 34,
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
        // Gradient of rounded-box SDF (exact surface outward normal)
        if (qx > 0 || qy > 0) {
          const len = Math.hypot(qx, qy) || 1;
          nx = (px >= 0 ? 1 : -1) * (qx / len);
          ny = (py >= 0 ? 1 : -1) * (qy / len);
        } else if (ax - innerW > ay - innerH) {
          nx = px >= 0 ? 1 : -1;
        } else {
          ny = py >= 0 ? 1 : -1;
        }

        // Apple Liquid Glass convex dome profile derivative near bezel rim
        const t = Math.max(0, Math.min(1, 1 + distOut / bezelWidth));
        const profile = Math.sin(t * Math.PI * 0.5);
        const rimCurve = profile * profile;
        nx *= rimCurve;
        ny *= rimCurve;
      } else if (distOut <= -bezelWidth) {
        // Ultra-subtle central lens curvature so scrolling content bows organically
        nx = (px / halfW) * 0.14;
        ny = (py / halfH) * 0.14;
      }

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
 * Generates a radial spherical droplet/lens displacement map for traveling tab lenses & thumbs.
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
        const slope = Math.pow(r, 1.45) * (1 - Math.pow(r, 4) * 0.18);
        vx = (dx / r) * slope;
        vy = (dy / r) * slope;
      }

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
  refractionScale = 34,
  dispersion = 4,
}: LiquidGlassFiltersProps) {
  const [bezelUrl, setBezelUrl] = useState<string>("");
  const [lensUrl, setLensUrl] = useState<string>("");

  useEffect(() => {
    setBezelUrl(buildConvexBezelMapDataUrl(256, 256, 44, 38));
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
        {/* 1. Primary Optical Convex Bezel + Chromatic RGB Dispersion Filter */}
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

          {/* Prismatic Red Channel Refraction */}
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

          {/* Prismatic Green Channel Refraction */}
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

          {/* Prismatic Blue Channel Refraction */}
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

        {/* 2. Spherical Traveling Lens Filter (for GlassTabs, Droplets, and Dock magnification) */}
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
            scale={Math.round(refractionScale * 1.15)}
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
