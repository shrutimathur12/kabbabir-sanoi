import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type SceneMood = "crimson" | "titanium" | "emerald";

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function fract(x: number): number {
  return x - Math.floor(x);
}

function hash3(x: number, y: number, z: number): number {
  return fract(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123);
}

function noise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = lerp(n000, n100, ux);
  const nx10 = lerp(n010, n110, ux);
  const nx01 = lerp(n001, n101, ux);
  const nx11 = lerp(n011, n111, ux);
  const nxy0 = lerp(nx00, nx10, uy);
  const nxy1 = lerp(nx01, nx11, uy);
  return lerp(nxy0, nxy1, uz);
}

function ridgeFbm(x: number, y: number, z: number): number {
  let sum = 0;
  let amp = 0.52;
  let freq = 1.65;
  for (let i = 0; i < 4; i++) {
    const n = noise3(x * freq, y * freq, z * freq);
    const ridge = 1 - Math.abs(n * 2 - 1);
    sum += ridge * ridge * amp;
    freq *= 2.08;
    amp *= 0.48;
  }
  return sum;
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    if (!dbg) return false;
    const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? "");
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

// High-resolution procedural Obsidian-Titanium Meteor PBR surface maps
function createIridiumMeteorMaps(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  metalness: THREE.CanvasTexture;
} {
  const size = 512;
  const heightField = new Float32Array(size * size);

  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext("2d");

  const normalCanvas = document.createElement("canvas");
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d");

  const metalCanvas = document.createElement("canvas");
  metalCanvas.width = size;
  metalCanvas.height = size;
  const mCtx = metalCanvas.getContext("2d");

  if (aCtx && nCtx && rCtx && mCtx) {
    const aImg = aCtx.createImageData(size, size);
    const nImg = nCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const mImg = mCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const theta = (y / size) * Math.PI;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      for (let x = 0; x < size; x++) {
        const phi = (x / size) * Math.PI * 2;
        const sx = sinT * Math.cos(phi);
        const sy = cosT;
        const sz = sinT * Math.sin(phi);

        const ridge = ridgeFbm(sx * 2.1 + 1.1, sy * 2.1 - 0.7, sz * 2.1 + 2.3);
        const brushed = noise3(sx * 6.5, sy * 18.0, sz * 6.5);
        const micro = noise3(sx * 14.0, sy * 14.0, sz * 14.0);

        const h = ridge * 0.58 + brushed * 0.24 + micro * 0.18;
        heightField[y * size + x] = h;

        const idx = (y * size + x) * 4;

        // Deep Obsidian-Titanium Meteorite Alloy (sleek graphite & cool silver edge highlights)
        const ore = 16 + ridge * 38 + brushed * 22;
        aImg.data[idx] = Math.min(255, ore + 2);
        aImg.data[idx + 1] = Math.min(255, ore + 4);
        aImg.data[idx + 2] = Math.min(255, ore + 14);
        aImg.data[idx + 3] = 255;

        const roughVal = Math.min(255, Math.max(30, 124 - ridge * 68 + micro * 28));
        rImg.data[idx] = roughVal;
        rImg.data[idx + 1] = roughVal;
        rImg.data[idx + 2] = roughVal;
        rImg.data[idx + 3] = 255;

        const metalVal = Math.min(255, Math.max(150, 200 + ridge * 50));
        mImg.data[idx] = metalVal;
        mImg.data[idx + 1] = metalVal;
        mImg.data[idx + 2] = metalVal;
        mImg.data[idx + 3] = 255;
      }
    }

    const strength = 2.6;
    for (let y = 0; y < size; y++) {
      const yPrev = Math.max(0, y - 1);
      const yNext = Math.min(size - 1, y + 1);
      for (let x = 0; x < size; x++) {
        const xPrev = (x - 1 + size) % size;
        const xNext = (x + 1) % size;
        const dx = (heightField[y * size + xNext]! - heightField[y * size + xPrev]!) * strength;
        const dy = (heightField[yNext * size + x]! - heightField[yPrev * size + x]!) * strength;
        const nx = -dx;
        const ny = -dy;
        const nz = 1.0;
        const len = Math.hypot(nx, ny, nz) || 1;
        const idx = (y * size + x) * 4;
        nImg.data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
        nImg.data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
        nImg.data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
        nImg.data[idx + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    mCtx.putImageData(mImg, 0, 0);
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.ClampToEdgeWrapping;
  albedo.anisotropy = maxAnisotropy;

  const normal = new THREE.CanvasTexture(normalCanvas);
  normal.wrapS = THREE.RepeatWrapping;
  normal.wrapT = THREE.ClampToEdgeWrapping;
  normal.anisotropy = maxAnisotropy;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.ClampToEdgeWrapping;
  roughness.anisotropy = maxAnisotropy;

  const metalness = new THREE.CanvasTexture(metalCanvas);
  metalness.wrapS = THREE.RepeatWrapping;
  metalness.wrapT = THREE.ClampToEdgeWrapping;
  metalness.anisotropy = maxAnisotropy;

  return { albedo, normal, roughness, metalness };
}

function buildIridiumMeteorGeometry(): THREE.BufferGeometry {
  // High-detail subdivided mesh sculpted with crystalline ridgeFbm veins & sleek meteor taper
  const geo = new THREE.IcosahedronGeometry(1.24, 6);
  const posAttr = geo.attributes["position"] as THREE.BufferAttribute;
  const dir = new THREE.Vector3();
  const crackWeight = new Float32Array(posAttr.count);

  for (let i = 0; i < posAttr.count; i++) {
    dir.fromBufferAttribute(posAttr, i).normalize();

    const ridges = ridgeFbm(dir.x * 1.45 + 0.9, dir.y * 1.45 - 0.6, dir.z * 1.45 + 1.8);
    const broad = noise3(dir.x * 1.9 - 1.2, dir.y * 1.9 + 2.4, dir.z * 1.9);
    const fine = noise3(dir.x * 5.2, dir.y * 5.2, dir.z * 5.2);

    // Aerodynamic meteor shard profile: sleek elongated core + carved ridge planes
    const taper = dir.x > 0 ? 1.0 - dir.x * 0.14 : 1.0 + Math.abs(dir.x) * 0.08;
    const ax = dir.x * 1.28;
    const ay = dir.y * 0.86 * taper;
    const az = dir.z * 0.96 * taper;

    const chisel = (ridges - 0.42) * 0.34 + (broad - 0.5) * 0.16 + (fine - 0.5) * 0.028;
    const r = 1.15 + chisel;

    posAttr.setXYZ(i, ax * r, ay * r, az * r);

    // Sharp glowing internal magma fissures inside carved obsidian valleys
    const fissure = smoothstep(0.58, 0.24, ridges) * 0.88 + (ridges < 0.24 ? 0.25 : 0);
    crackWeight[i] = Math.min(1, fissure);
  }

  geo.setAttribute("aCrack", new THREE.BufferAttribute(crackWeight, 1));
  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildMoonletGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.19, 3);
  const posAttr = geo.attributes["position"] as THREE.BufferAttribute;
  const dir = new THREE.Vector3();
  for (let i = 0; i < posAttr.count; i++) {
    dir.fromBufferAttribute(posAttr, i).normalize();
    const r = 0.17 + (ridgeFbm(dir.x * 2.1 + 3.1, dir.y * 2.1, dir.z * 2.1 - 1.4) - 0.4) * 0.09;
    posAttr.setXYZ(i, dir.x * r * 1.24, dir.y * r * 0.88, dir.z * r);
  }
  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.28, "rgba(255, 110, 120, 0.82)");
    grad.addColorStop(0.65, "rgba(217, 31, 44, 0.26)");
    grad.addColorStop(1, "rgba(217, 31, 44, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const img = ctx.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const dx = (x - 127.5) / 127.5;
        const dy = (y - 127.5) / 127.5;
        const r = Math.hypot(dx, dy);
        // Smooth Gaussian exponential falloff that reaches 0.0 cleanly before edge (zero square clip)
        const falloff = r >= 0.96 ? 0 : Math.exp(-r * r * 5.2) * (1 - smoothstep(0.68, 0.96, r));
        const idx = (y * 256 + x) * 4;
        img.data[idx] = 255;
        img.data[idx + 1] = Math.round(78 + falloff * 60);
        img.data[idx + 2] = Math.round(92 + falloff * 64);
        img.data[idx + 3] = Math.round(falloff * 115);
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface FacetCellDef {
  id: string;
  scatter: [number, number, number];
  rot: [number, number, number];
  phase: number;
}

const FACET_CELL_DEFS: FacetCellDef[] = [
  { id: "cell-hero", scatter: [-1.85, -0.35, 2.25], rot: [0.65, -0.82, 0.36], phase: 0.2 },
  { id: "cell-top-mid", scatter: [-0.25, 1.35, 2.65], rot: [-0.72, 0.58, -0.45], phase: 1.4 },
  { id: "cell-top-right", scatter: [1.55, 1.15, 2.35], rot: [0.54, 0.91, 0.52], phase: 2.6 },
  { id: "cell-bot-mid", scatter: [0.15, -1.65, 2.75], rot: [-0.88, -0.44, 0.62], phase: 3.9 },
  { id: "cell-bot-right", scatter: [1.95, -1.35, 2.45], rot: [0.76, -0.78, -0.51], phase: 5.1 },
];

/**
 * Computes the 5 Facet "Designed in glass" shard polygons in centered panel space,
 * with live slow sine breathing & subtle cursor push away from pointer.
 */
function computeFacetPolygons(
  slabW: number,
  slabH: number,
  t: number,
  ptrNormX: number,
  ptrNormY: number,
  portrait: boolean,
  gap: number,
): Array<Array<[number, number]>> {
  // Pointer in normalized [0..1, 0..1] panel coordinates (y down)
  const mx = THREE.MathUtils.clamp(ptrNormX * 0.5 + 0.5, 0, 1);
  const my = THREE.MathUtils.clamp(-ptrNormY * 0.5 + 0.5, 0, 1);

  const pushPt = (px: number, py: number): [number, number] => {
    const dx = px - mx;
    const dy = py - my;
    const d = Math.hypot(dx, dy);
    if (d < 0.6 && d > 1e-4) {
      const mag = (1 - d / 0.6) * 0.048;
      return [
        THREE.MathUtils.clamp(px + (dx / d) * mag, 0.06, 0.94),
        THREE.MathUtils.clamp(py + (dy / d) * mag, 0.06, 0.94),
      ];
    }
    return [px, py];
  };

  const tABx = THREE.MathUtils.clamp(0.22 + Math.sin(t * 0.42) * 0.025, 0.14, 0.34);
  const tBCx = THREE.MathUtils.clamp(0.515 + Math.sin(t * 0.33 + 1.4) * 0.026, 0.38, 0.66);
  const tCEx = THREE.MathUtils.clamp(0.84 + Math.sin(t * 0.37 + 2.8) * 0.022, 0.72, 0.92);
  const bADx = THREE.MathUtils.clamp(0.34 + Math.sin(t * 0.39 + 0.7) * 0.025, 0.2, 0.48);
  const bDEx = THREE.MathUtils.clamp(0.865 + Math.sin(t * 0.31 + 2.1) * 0.022, 0.72, 0.93);

  const [j0x, j0y] = pushPt(0.385 + Math.sin(t * 0.47) * 0.028, 0.72 + Math.cos(t * 0.38) * 0.042);
  const [j1x, j1y] = pushPt(
    0.48 + Math.sin(t * 0.41 + 1.2) * 0.028,
    0.62 + Math.cos(t * 0.44 + 0.5) * 0.042,
  );
  const [j2x, j2y] = pushPt(
    0.716 + Math.sin(t * 0.35 + 2.5) * 0.026,
    0.49 + Math.cos(t * 0.49 + 1.9) * 0.042,
  );

  const rawCells: Array<Array<[number, number]>> = [
    [
      [0, 0],
      [tABx, 0],
      [j0x, j0y],
      [bADx, 1],
      [0, 1],
    ],
    [
      [tABx, 0],
      [tBCx, 0],
      [j1x, j1y],
      [j0x, j0y],
    ],
    [
      [tBCx, 0],
      [tCEx, 0],
      [j2x, j2y],
      [j1x, j1y],
    ],
    [
      [j0x, j0y],
      [j1x, j1y],
      [j2x, j2y],
      [bDEx, 1],
      [bADx, 1],
    ],
    [
      [tCEx, 0],
      [1, 0],
      [1, 1],
      [bDEx, 1],
      [j2x, j2y],
    ],
  ];

  // Convert normalized [0..1] coords to world plane [-slabW/2..+slabW/2, +slabH/2..-slabH/2] (CCW)
  return rawCells.map((pts) => {
    const mapped: Array<[number, number]> = pts.map(([nx, ny]) => {
      const px = portrait ? ny : nx;
      const py = portrait ? nx : ny;
      return [(px - 0.5) * slabW, (0.5 - py) * slabH];
    });
    // In portrait mode transposing swaps handedness — ensure CCW orientation
    let area = 0;
    for (let i = 0; i < mapped.length; i++) {
      const a = mapped[i]!;
      const b = mapped[(i + 1) % mapped.length]!;
      area += a[0] * b[1] - b[0] * a[1];
    }
    if (area < 0) mapped.reverse();

    // Inset each edge inward by gap * 0.5 using vertex centroid pull + edge miter
    const halfGap = gap * 0.5;
    const inset: Array<[number, number]> = [];
    const n = mapped.length;
    for (let i = 0; i < n; i++) {
      const prev = mapped[(i - 1 + n) % n]!;
      const curr = mapped[i]!;
      const next = mapped[(i + 1) % n]!;

      const e1x = curr[0] - prev[0];
      const e1y = curr[1] - prev[1];
      const l1 = Math.hypot(e1x, e1y) || 1;
      const n1x = -e1y / l1;
      const n1y = e1x / l1;

      const e2x = next[0] - curr[0];
      const e2y = next[1] - curr[1];
      const l2 = Math.hypot(e2x, e2y) || 1;
      const n2x = -e2y / l2;
      const n2y = e2x / l2;

      const bx = n1x + n2x;
      const by = n1y + n2y;
      const bl = Math.hypot(bx, by) || 1;
      const dot = (bx / bl) * n1x + (by / bl) * n1y;
      const shift = Math.min(halfGap * 2.2, halfGap / Math.max(0.45, dot));
      inset.push([curr[0] + (bx / bl) * shift, curr[1] + (by / bl) * shift]);
    }
    return inset;
  });
}

function buildRoundedShardGeometry(
  points: Array<[number, number]>,
  cornerRadius: number,
  depth: number,
  bevelSize: number,
): { geo: THREE.ExtrudeGeometry; cx: number; cy: number } {
  const shape = new THREE.Shape();
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n]!;
    const curr = points[i]!;
    const next = points[(i + 1) % n]!;

    const vx1 = prev[0] - curr[0];
    const vy1 = prev[1] - curr[1];
    const len1 = Math.hypot(vx1, vy1) || 1;
    const r1 = Math.min(cornerRadius, len1 * 0.28);

    const vx2 = next[0] - curr[0];
    const vy2 = next[1] - curr[1];
    const len2 = Math.hypot(vx2, vy2) || 1;
    const r2 = Math.min(cornerRadius, len2 * 0.28);

    const p1x = curr[0] + (vx1 / len1) * r1;
    const p1y = curr[1] + (vy1 / len1) * r1;
    const p2x = curr[0] + (vx2 / len2) * r2;
    const p2y = curr[1] + (vy2 / len2) * r2;

    if (i === 0) shape.moveTo(p1x, p1y);
    else shape.lineTo(p1x, p1y);
    shape.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize,
    bevelThickness: bevelSize * 1.1,
    curveSegments: 5,
  });
  geo.computeBoundingBox();
  const bbox = geo.boundingBox!;
  const cx = (bbox.min.x + bbox.max.x) * 0.5;
  const cy = (bbox.min.y + bbox.max.y) * 0.5;
  geo.translate(-cx, -cy, -depth * 0.5);
  return { geo, cx, cy };
}

const MOOD_COLORS: Record<SceneMood, { accent: string; halo: string; label: string }> = {
  crimson: { accent: "#eb2132", halo: "#ff3849", label: "Crimson Core" },
  titanium: { accent: "#d6dce5", halo: "#a8b8d0", label: "Obsidian Chrome" },
  emerald: { accent: "#36d67e", halo: "#4ce693", label: "Ready Pulse" },
};

export function CinematicScene({ mood = "crimson" }: { mood?: SceneMood }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);
  const moodRef = useRef<SceneMood>(mood);
  moodRef.current = mood;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isCoarsePointer,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setContextLost(true);
      return;
    }

    const rawGl = renderer.getContext();
    const softwareGl = detectSoftwareGl(rawGl);
    const maxDpr = softwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    renderer.setPixelRatio(maxDpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    renderer.shadowMap.enabled = false;
    renderer.domElement.className = "h-full w-full block";
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2("#070809", 0.044);

    const camera = new THREE.PerspectiveCamera(
      40,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      65,
    );
    camera.position.set(0.18, 0.56, 6.4);
    scene.add(camera);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.016);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.52;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Soft white-blue top-left studio key light (Facet glass rim & sheen) + crimson meteoroid rig
    const hemiLight = new THREE.HemisphereLight("#dce8ff", "#0c0e14", 0.56);
    scene.add(hemiLight);

    const studioKeyLight = new THREE.DirectionalLight("#ddeaff", 3.4);
    studioKeyLight.position.set(-5.2, 5.6, 6.0);
    scene.add(studioKeyLight);

    const keyLight = new THREE.DirectionalLight("#fff2f2", 2.2);
    keyLight.position.set(5.5, 5.2, 4.6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#ff2c3d", 2.6);
    rimLight.position.set(-5.2, 1.8, -4.4);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight(MOOD_COLORS[moodRef.current].accent, 4.4, 22, 1.45);
    accentLight.position.set(1.2, -0.4, 2.6);
    scene.add(accentLight);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    const coreUniforms = {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uAccent: { value: new THREE.Color(MOOD_COLORS[moodRef.current].accent) },
      uPointerWorld: { value: new THREE.Vector2(0, 0) },
    };

    // =========================================================================
    // 1. SLEEK SMOOTH OBSIDIAN-IRIDIUM METEOROID & CRIMSON ENERGY CORE
    // =========================================================================
    const planetMaps = createIridiumMeteorMaps(maxAnisotropy);
    trackTex(planetMaps.albedo);
    trackTex(planetMaps.normal);
    trackTex(planetMaps.roughness);
    trackTex(planetMaps.metalness);

    const planetMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: planetMaps.albedo,
        normalMap: planetMaps.normal,
        normalScale: new THREE.Vector2(0.72, 0.72),
        roughnessMap: planetMaps.roughness,
        metalnessMap: planetMaps.metalness,
        metalness: 0.88,
        roughness: 0.34,
        clearcoat: 0.65,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.9,
      }),
    );

    planetMat.onBeforeCompile = (shader) => {
      shader.uniforms["uTime"] = coreUniforms.uTime;
      shader.uniforms["uPulse"] = coreUniforms.uPulse;
      shader.uniforms["uAccent"] = coreUniforms.uAccent;

      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           attribute float aCrack;
           varying float vCrack;
           varying vec3 vObjPos;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           vCrack = aCrack;
           vObjPos = position;`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           uniform float uTime;
           uniform float uPulse;
           uniform vec3 uAccent;
           varying float vCrack;
           varying vec3 vObjPos;`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
           float wave1 = 0.55 + 0.45 * sin(vObjPos.x * 4.8 - uTime * 2.1 + vObjPos.y * 4.0);
           float wave2 = 0.5 + 0.5 * cos(vObjPos.z * 5.2 + uTime * 1.6 - vObjPos.x * 2.8);
           float fissureHeat = pow(clamp(vCrack, 0.0, 1.0), 1.75) * (0.58 + uPulse * 1.35) * (wave1 * 0.65 + wave2 * 0.35);
           vec3 crimsonMagma = mix(vec3(0.92, 0.08, 0.16), vec3(1.0, 0.38, 0.22), pow(clamp(vCrack, 0.0, 1.0), 2.5));
           vec3 redEmberTint = mix(crimsonMagma, uAccent, 0.42);
           totalEmissiveRadiance += redEmberTint * fissureHeat * 1.65;`,
        );
    };

    const planetGeo = trackGeo(buildIridiumMeteorGeometry());
    const planetMesh = new THREE.Mesh(planetGeo, planetMat);

    // Conformal Atmospheric Corona Shell (clones & expands sculpted meteoroid contours with zero hard outer sphere ring)
    const auraGeo = planetGeo.clone();
    const auraPos = auraGeo.attributes["position"] as THREE.BufferAttribute;
    const auraNorm = auraGeo.attributes["normal"] as THREE.BufferAttribute;
    for (let i = 0; i < auraPos.count; i++) {
      auraPos.setXYZ(
        i,
        auraPos.getX(i) + auraNorm.getX(i) * 0.085,
        auraPos.getY(i) + auraNorm.getY(i) * 0.085,
        auraPos.getZ(i) + auraNorm.getZ(i) * 0.085,
      );
    }
    auraPos.needsUpdate = true;
    trackGeo(auraGeo);

    const plasmaMat = trackMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uAccent: coreUniforms.uAccent,
          uPulse: coreUniforms.uPulse,
          uTime: coreUniforms.uTime,
        },
        vertexShader: `
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          varying vec3 vObjNormal;
          void main() {
            vObjNormal = normalize(normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormalView = normalize(normalMatrix * normal);
            vViewPos = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uAccent;
          uniform float uPulse;
          uniform float uTime;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          varying vec3 vObjNormal;
          void main() {
            float ndotv = clamp(dot(normalize(vNormalView), normalize(vViewPos)), 0.0, 1.0);
            // Organic bell curve peaking near limb then tapering softly to 0 at grazing edge (no ring bubble)
            float limbGlow = pow(1.0 - ndotv, 2.2) * smoothstep(0.02, 0.34, ndotv);
            float wisp = 0.72 + 0.28 * sin(vObjNormal.x * 5.2 - uTime * 1.8) * cos(vObjNormal.y * 4.4 + uTime * 1.3);
            float alpha = limbGlow * (0.42 + uPulse * 0.34) * wisp;
            vec3 plasmaCol = mix(vec3(0.95, 0.1, 0.18), uAccent, 0.4);
            gl_FragColor = vec4(plasmaCol, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.FrontSide,
      }),
    );
    const plasmaInner = new THREE.Mesh(auraGeo, plasmaMat);

    const artifactRoot = new THREE.Group();
    artifactRoot.position.set(1.15, 0.08, -0.3);
    scene.add(artifactRoot);
    artifactRoot.add(planetMesh);
    artifactRoot.add(plasmaInner);

    // Captured obsidian moonlet orbiting the meteoroid
    const moonletGeo = trackGeo(buildMoonletGeometry());
    const moonletMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: planetMaps.albedo,
        normalMap: planetMaps.normal,
        roughness: 0.36,
        metalness: 0.86,
        clearcoat: 0.5,
        emissive: new THREE.Color("#45060b"),
        emissiveIntensity: 0.32,
        envMapIntensity: 1.7,
      }),
    );
    const moonletMesh = new THREE.Mesh(moonletGeo, moonletMat);
    artifactRoot.add(moonletMesh);

    // Machined Titanium + Crimson Telemetry Orbital Rings
    const brushedMetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: "#b4bcc9",
        metalness: 0.94,
        roughness: 0.18,
        envMapIntensity: 1.65,
      }),
    );

    const signalRingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: MOOD_COLORS[moodRef.current].accent,
        emissive: MOOD_COLORS[moodRef.current].accent,
        emissiveIntensity: 1.05,
        metalness: 0.5,
        roughness: 0.22,
      }),
    );

    const outerRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.14, 0.013, 14, 140)),
      brushedMetalMat,
    );
    outerRing.rotation.set(Math.PI * 0.36, Math.PI * 0.16, 0);
    artifactRoot.add(outerRing);

    const signalRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.86, 0.009, 10, 128)),
      signalRingMat,
    );
    signalRing.rotation.set(-Math.PI * 0.25, Math.PI * 0.24, 0.45);
    artifactRoot.add(signalRing);

    // Sculpted obsidian-titanium meteoroid micro-shard debris
    const DEBRIS_COUNT = softwareGl ? 32 : 64;
    const debrisBaseGeo = new THREE.OctahedronGeometry(0.062, 1);
    debrisBaseGeo.scale(1.65, 0.72, 0.96);
    trackGeo(debrisBaseGeo);

    const debrisMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: planetMaps.albedo,
        roughness: 0.32,
        metalness: 0.88,
        clearcoat: 0.6,
        emissive: new THREE.Color("#3b060a"),
        emissiveIntensity: 0.25,
        envMapIntensity: 1.6,
      }),
    );

    const debrisMesh = new THREE.InstancedMesh(debrisBaseGeo, debrisMat, DEBRIS_COUNT);
    debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const debrisSeeds: Array<{
      radius: number;
      speed: number;
      phase: number;
      inclination: number;
      scale: number;
    }> = [];
    for (let i = 0; i < DEBRIS_COUNT; i++) {
      debrisSeeds.push({
        radius: 1.85 + hash3(i, 1.3, 4.7) * 2.4,
        speed: (0.18 + hash3(i, 7.1, 2.2) * 0.32) * (i % 2 === 0 ? 1 : -1),
        phase: hash3(i, 4.4, 8.9) * Math.PI * 2,
        inclination: (hash3(i, 9.2, 3.1) - 0.5) * 1.2,
        scale: 0.42 + hash3(i, 2.7, 6.4) * 1.32,
      });
    }
    debrisMesh.computeBoundingSphere();
    artifactRoot.add(debrisMesh);

    // Refined glowing ionized ember coma wake (tapers cleanly without bottom-right clutter)
    const COMA_COUNT = softwareGl ? 56 : 110;
    const comaPos = new Float32Array(COMA_COUNT * 3);
    const comaSeeds = new Float32Array(COMA_COUNT * 4);
    for (let i = 0; i < COMA_COUNT; i++) {
      comaSeeds[i * 4] = Math.random(); // phase 0..1
      comaSeeds[i * 4 + 1] = 0.4 + Math.random() * 0.55; // speed
      comaSeeds[i * 4 + 2] = (Math.random() - 0.5) * 1.35; // spread y
      comaSeeds[i * 4 + 3] = (Math.random() - 0.5) * 1.25; // spread z
    }
    const comaGeo = trackGeo(new THREE.BufferGeometry());
    comaGeo.setAttribute("position", new THREE.BufferAttribute(comaPos, 3));
    const particleTex = trackTex(createParticleTexture());
    const comaMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.055,
        map: particleTex,
        color: "#ff5a66",
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const comaPoints = new THREE.Points(comaGeo, comaMat);
    artifactRoot.add(comaPoints);

    // =========================================================================
    // 2. FACET-STYLE 5-SHARD SEE-THROUGH SMOKED-GLASS PANE (Live Cut Pattern)
    // =========================================================================
    const glassStage = new THREE.Group();
    glassStage.position.set(0, 0, -4.65);
    camera.add(glassStage);

    interface BgShardRuntime {
      def: FacetCellDef;
      mesh: THREE.Mesh;
      mat: THREE.MeshPhysicalMaterial;
      uniforms: {
        uMouse: { value: THREE.Vector2 };
        uHover: { value: number };
        uAccent: { value: THREE.Color };
        uPulse: { value: number };
        uGlowRadius: { value: number };
      };
      baseX: number;
      baseY: number;
      lift: number;
      liftVel: number;
      tipX: number;
      tipY: number;
      hoverSmooth: number;
      kickSpinX: number;
      kickSpinY: number;
    }

    const bgShards: BgShardRuntime[] = [];
    let glassSlabW = 4.9;
    let glassSlabH = 2.8;
    let glassScaleS = 0.9;

    const initialPolys = computeFacetPolygons(glassSlabW, glassSlabH, 0, 0, 0, false, 0.064);

    for (let i = 0; i < FACET_CELL_DEFS.length; i++) {
      const def = FACET_CELL_DEFS[i]!;
      const poly = initialPolys[i]!;
      const { geo, cx, cy } = buildRoundedShardGeometry(poly, 0.075, 0.095, 0.022);
      trackGeo(geo);

      const shardUniforms = {
        uMouse: { value: new THREE.Vector2(0, 0) },
        uHover: { value: 0 },
        uAccent: coreUniforms.uAccent,
        uPulse: coreUniforms.uPulse,
        uGlowRadius: { value: 0.95 },
      };

      const shardMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color("#1f212a"),
          roughness: 0.18,
          metalness: 0.06,
          clearcoat: 1.0,
          clearcoatRoughness: 0.07,
          specularIntensity: 1.0,
          specularColor: new THREE.Color("#e8f0ff"),
          iridescence: 0.55,
          iridescenceIOR: 1.3,
          iridescenceThicknessMinimum: 250,
          iridescenceThicknessMaximum: 650,
          envMapIntensity: 1.25,
          transparent: true,
          opacity: 0.17,
          depthWrite: false,
          side: THREE.FrontSide,
          fog: false,
        }),
      );

      shardMat.onBeforeCompile = (shader) => {
        shader.uniforms["uMouse"] = shardUniforms.uMouse;
        shader.uniforms["uHover"] = shardUniforms.uHover;
        shader.uniforms["uAccent"] = shardUniforms.uAccent;
        shader.uniforms["uPulse"] = shardUniforms.uPulse;
        shader.uniforms["uGlowRadius"] = shardUniforms.uGlowRadius;

        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            `#include <common>
             varying vec3 vLocalGlassPos;
             varying vec3 vShardNormalView;
             varying vec3 vShardViewPos;`,
          )
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
             vLocalGlassPos = position;
             vShardNormalView = normalize(normalMatrix * objectNormal);
             vec4 shardMvPos = modelViewMatrix * vec4(transformed, 1.0);
             vShardViewPos = -shardMvPos.xyz;`,
          );

        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
             uniform vec2 uMouse;
             uniform float uHover;
             uniform vec3 uAccent;
             uniform float uPulse;
             uniform float uGlowRadius;
             varying vec3 vLocalGlassPos;
             varying vec3 vShardNormalView;
             varying vec3 vShardViewPos;`,
          )
          .replace(
            "#include <emissivemap_fragment>",
            `#include <emissivemap_fragment>
             float mDist = length(vLocalGlassPos.xy - uMouse) / max(0.25, uGlowRadius);
             float lavenderFlare = exp(-1.6 * mDist * mDist) * (0.16 + uHover * 0.45 + uPulse * 0.28);
             vec3 sheenTint = mix(vec3(0.42, 0.37, 0.62), uAccent, 0.18);
             float ndotv = clamp(abs(dot(normalize(vShardNormalView), normalize(vShardViewPos))), 0.0, 1.0);
             float rimFresnel = pow(1.0 - ndotv, 2.8);
             vec3 rimColor = mix(vec3(0.76, 0.83, 0.98), vec3(0.72, 0.64, 0.98), uHover);
             totalEmissiveRadiance += sheenTint * lavenderFlare + rimColor * rimFresnel * (0.34 + uHover * 0.36);`,
          )
          .replace(
            "#include <opaque_fragment>",
            `#include <opaque_fragment>
             float glassNdotV = clamp(abs(dot(normalize(vShardNormalView), normalize(vShardViewPos))), 0.0, 1.0);
             float glassFresnel = pow(1.0 - glassNdotV, 2.4);
             gl_FragColor.a = clamp(diffuseColor.a * (0.58 + glassFresnel * 2.6) + glassFresnel * 0.46, 0.09, 0.86);`,
          );
      };

      const shardMesh = new THREE.Mesh(geo, shardMat);
      shardMesh.position.set(cx, cy, 0);
      shardMesh.renderOrder = 20;
      shardMesh.userData["shardIdx"] = i;
      glassStage.add(shardMesh);

      bgShards.push({
        def,
        mesh: shardMesh,
        mat: shardMat,
        uniforms: shardUniforms,
        baseX: cx,
        baseY: cy,
        lift: 0,
        liftVel: 0,
        tipX: 0,
        tipY: 0,
        hoverSmooth: 0,
        kickSpinX: 0,
        kickSpinY: 0,
      });
    }

    // =========================================================================
    // 3. FLOOR, PRECISION GRID, HALO & AMBIENT STARDUST
    // =========================================================================
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: "#08090c",
        metalness: 0.84,
        roughness: 0.26,
        envMapIntensity: 0.72,
      }),
    );
    const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(46, 46)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.55;
    scene.add(floor);

    const grid = new THREE.GridHelper(38, 48, "#451920", "#16181f");
    grid.position.y = -2.53;
    const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material];
    for (const gm of gridMaterials) {
      gm.transparent = true;
      gm.opacity = 0.46;
      trackMat(gm);
    }
    trackGeo(grid.geometry);
    scene.add(grid);

    const beamTex = trackTex(createBeamTexture());
    const haloMat = trackMat(
      new THREE.SpriteMaterial({
        map: beamTex,
        color: MOOD_COLORS[moodRef.current].halo,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.scale.set(7.6, 7.6, 1);
    haloSprite.position.set(1.15, 0.14, -2.6);
    scene.add(haloSprite);

    const particleCount = softwareGl ? 90 : 180;
    const positions = new Float32Array(particleCount * 3);
    const baseYs = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const py = -1.6 + Math.random() * 6.8; // strictly above the reflective ground grid
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = py;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 11 - 1.5;
      baseYs[i] = py;
      phases[i] = Math.random() * Math.PI * 2;
    }
    const particleGeo = trackGeo(new THREE.BufferGeometry());
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particleMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.048,
        map: particleTex,
        color: "#ffd5da",
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // =========================================================================
    // 4. INTERACTION: RAYCASTED GLASS SHARDS + SCROLL + PULSE
    // =========================================================================
    let scrollTarget = 0;
    let scrollCurrent = 0;
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;
    let pulseEnergy = 0;
    let extraSpin = 0;
    let pointerX = 0;
    let pointerY = 0;
    let smoothPointerX = 0;
    let smoothPointerY = 0;
    let pointerOverUiModal = false;

    let glassShattered = false;
    let userLockedGlass = false;
    let shatterMix = 0;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(99, 99);
    const hitLocal = new THREE.Vector3();
    let hoveredShardIdx = -1;
    let hitPointWorld: THREE.Vector3 | null = null;

    const emitGlassState = () => {
      window.dispatchEvent(
        new CustomEvent("iridium:glass-state", { detail: { shattered: glassShattered } }),
      );
    };

    const updateScroll = () => {
      const y = window.scrollY;
      scrollVelocity = Math.min(2.4, scrollVelocity + Math.abs(y - lastScrollY) * 0.003);
      lastScrollY = y;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollTarget = Math.max(0, Math.min(1, y / maxScroll));

      if (!userLockedGlass) {
        const shouldShatter = scrollTarget > 0.04;
        if (shouldShatter !== glassShattered) {
          glassShattered = shouldShatter;
          if (glassShattered) pulseEnergy = Math.max(pulseEnergy, 0.9);
          emitGlassState();
        }
      }
    };

    const onScenePulse = () => {
      pulseEnergy = 1.25;
      for (let i = 0; i < bgShards.length; i++) {
        bgShards[i]!.liftVel += (Math.random() - 0.2) * 2.2;
      }
    };

    const onScatterSky = () => {
      pulseEnergy = 1.65;
      extraSpin += 1.4;
      for (let i = 0; i < bgShards.length; i++) {
        const sh = bgShards[i]!;
        sh.liftVel += (Math.random() - 0.15) * 4.5;
        sh.kickSpinX += (Math.random() - 0.5) * 0.85;
        sh.kickSpinY += (Math.random() - 0.5) * 0.85;
      }
    };

    const onGlassToggle = () => {
      userLockedGlass = true;
      glassShattered = !glassShattered;
      pulseEnergy = 1.15;
      for (let i = 0; i < bgShards.length; i++) {
        bgShards[i]!.liftVel += (i % 2 === 0 ? 1 : -1) * 1.6;
      }
      emitGlassState();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerY = -(e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      pointerNdc.set(pointerX, pointerY);
      const target = e.target as Element | null;
      pointerOverUiModal = Boolean(target?.closest("[role='dialog']"));
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      // Only trigger background shard kick / shatter when clicking directly on open background or non-control text
      if (
        target?.closest(
          "a, button, input, textarea, [role='slider'], [role='button'], [role='dialog'], canvas, .liquid-pull, .liquid-glass, .liquid-glass-strong",
        )
      ) {
        return;
      }
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = -(e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      pointerNdc.set(nx, ny);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(glassStage.children, false);
      if (hits.length > 0) {
        const hitIdx = hits[0]!.object.userData["shardIdx"] as number | undefined;
        if (typeof hitIdx === "number" && bgShards[hitIdx]) {
          bgShards[hitIdx]!.liftVel += 4.2;
          bgShards[hitIdx]!.kickSpinX += (Math.random() - 0.5) * 0.75;
          bgShards[hitIdx]!.kickSpinY += (Math.random() - 0.5) * 0.75;
        }
      }
      onGlassToggle();
    };

    const rebuildShardMeshes = (t: number, ptrX: number, ptrY: number) => {
      const portrait = window.innerWidth < window.innerHeight;
      const polys = computeFacetPolygons(
        glassSlabW,
        glassSlabH,
        t,
        ptrX,
        ptrY,
        portrait,
        0.072 * glassScaleS,
      );
      const cornerR = 0.095 * glassScaleS;
      const depth = 0.105 * glassScaleS;
      const bevel = 0.022 * glassScaleS;

      for (let i = 0; i < bgShards.length; i++) {
        const sh = bgShards[i]!;
        const oldGeo = sh.mesh.geometry;
        const { geo, cx, cy } = buildRoundedShardGeometry(polys[i]!, cornerR, depth, bevel);
        sh.mesh.geometry = geo;
        sh.baseX = cx;
        sh.baseY = cy;
        oldGeo.dispose();
      }
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      const viewHalfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * 4.65;
      const viewHalfW = viewHalfH * camera.aspect;
      const isPhone = w < 640;
      glassSlabW = viewHalfW * 2 * (isPhone ? 0.92 : 0.89);
      glassSlabH = viewHalfH * 2 * (isPhone ? 0.9 : 0.83);
      glassScaleS = Math.min(glassSlabW, glassSlabH) / 2.8;
      for (const sh of bgShards) {
        sh.uniforms.uGlowRadius.value = 0.92 * glassScaleS;
      }
      glassStage.scale.set(1, 1, 1);
      rebuildShardMeshes(0, 0, 0);
      updateScroll();
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };

    const onContextRestored = () => {
      setContextLost(false);
    };

    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("iridium:scene-pulse", onScenePulse);
    window.addEventListener("iridium:scatter-sky", onScatterSky);
    window.addEventListener("iridium:glass-toggle", onGlassToggle);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("resize", onResize);

    onResize();
    scrollCurrent = scrollTarget;
    if (scrollTarget > 0.04) {
      glassShattered = true;
      shatterMix = 1;
      emitGlassState();
    }

    const lookTarget = new THREE.Vector3(0.4, 0.05, 0);
    const targetAccentColor = new THREE.Color(MOOD_COLORS[moodRef.current].accent);
    const targetHaloColor = new THREE.Color(MOOD_COLORS[moodRef.current].halo);
    const tempDummy = new THREE.Object3D();

    let rafId = 0;
    let timeoutId = 0;
    let isDisposed = false;
    let prevNow = performance.now();
    const startTime = prevNow;

    const afterDraw = (callback: () => void) => {
      if (isDisposed) return;
      if (!softwareGl) {
        rafId = requestAnimationFrame(callback);
        return;
      }
      const gl2 = rawGl as WebGL2RenderingContext;
      if (typeof gl2.fenceSync === "function") {
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const check = () => {
          if (isDisposed) {
            if (sync) gl2.deleteSync(sync);
            return;
          }
          if (!sync) {
            rafId = requestAnimationFrame(callback);
            return;
          }
          const status = gl2.clientWaitSync(sync, 0, 0);
          if (status === gl2.CONDITION_SATISFIED || status === gl2.ALREADY_SIGNALED) {
            gl2.deleteSync(sync);
            rafId = requestAnimationFrame(callback);
          } else {
            timeoutId = window.setTimeout(check, 12);
          }
        };
        rafId = requestAnimationFrame(check);
      } else {
        rafId = requestAnimationFrame(callback);
      }
    };

    const renderFrame = (elapsedSec: number, dt: number) => {
      scrollCurrent = lerp(scrollCurrent, scrollTarget, reducedMotion ? 1 : 0.085);
      smoothPointerX = lerp(smoothPointerX, pointerX, reducedMotion ? 1 : 0.068);
      smoothPointerY = lerp(smoothPointerY, pointerY, reducedMotion ? 1 : 0.068);

      const targetShatter = glassShattered ? 1 : 0;
      shatterMix = lerp(shatterMix, targetShatter, reducedMotion ? 1 : 0.08);

      scrollVelocity *= Math.exp(-dt * 4.0);
      pulseEnergy *= Math.exp(-dt * 2.5);
      const totalPulse = Math.min(1.8, scrollVelocity + pulseEnergy);
      extraSpin += dt * totalPulse * 2.1;

      coreUniforms.uTime.value = elapsedSec;
      coreUniforms.uPulse.value = totalPulse;
      coreUniforms.uPointerWorld.value.set(smoothPointerX, smoothPointerY);

      const moodConf = MOOD_COLORS[moodRef.current];
      targetAccentColor.set(moodConf.accent);
      targetHaloColor.set(moodConf.halo);
      accentLight.color.lerp(targetAccentColor, 0.08);
      signalRingMat.color.lerp(targetAccentColor, 0.08);
      signalRingMat.emissive.lerp(targetAccentColor, 0.08);
      coreUniforms.uAccent.value.lerp(targetAccentColor, 0.08);
      haloMat.color.lerp(targetHaloColor, 0.08);

      const s = scrollCurrent;
      const isNarrow = window.innerWidth < 768;

      const c1 = smoothstep(0.0, 0.25, s);
      const c2 = smoothstep(0.25, 0.52, s);
      const c3 = smoothstep(0.52, 0.78, s);
      const c4 = smoothstep(0.78, 1.0, s);

      const camX =
        lerp(isNarrow ? 0.0 : 0.2, -0.55, c1) +
        lerp(0, 0.85, c2) +
        lerp(0, -0.65, c3) +
        lerp(0, 0.35, c4) +
        smoothPointerX * 0.26;

      const camY =
        lerp(0.56, 0.9, c1) - lerp(0, 0.38, c2) + lerp(0, 0.25, c3) + smoothPointerY * 0.16;

      const camZ =
        lerp(isNarrow ? 7.7 : 6.45, 7.6, c1) -
        lerp(0, 0.6, c2) +
        lerp(0, 0.35, c3) -
        lerp(0, 0.85, c4);

      camera.position.set(camX, camY, camZ);

      const targetX = isNarrow
        ? 0
        : lerp(0.8, -0.22, c1) + lerp(0, 0.52, c2) - lerp(0, 0.42, c3) + lerp(0, 0.14, c4);
      const targetY = lerp(0.06, -0.04, c2);
      lookTarget.set(targetX, targetY, 0);
      camera.lookAt(lookTarget);

      // Photorealistic Red Iridium Planet choreography & proper multi-axis orbital motion
      const baseX = isNarrow ? 0 : lerp(1.18, -1.42, c1) + lerp(0, 1.56, c2) - lerp(0, 1.48, c4);
      artifactRoot.position.x = baseX;
      artifactRoot.position.y = 0.08 + Math.sin(elapsedSec * 0.85) * (reducedMotion ? 0 : 0.09);
      artifactRoot.position.z = lerp(-0.22, -0.68, c2) + lerp(0, 0.42, c4);

      const spin = reducedMotion ? 0 : elapsedSec * 0.26;
      planetMesh.rotation.y = spin + extraSpin * 0.8 + s * Math.PI * 1.75 + smoothPointerX * 0.32;
      planetMesh.rotation.x = Math.sin(elapsedSec * 0.38) * 0.16 + s * 0.44 - smoothPointerY * 0.2;
      planetMesh.rotation.z = Math.cos(elapsedSec * 0.25) * 0.08 + s * 0.36;
      plasmaInner.rotation.copy(planetMesh.rotation);

      // Orbit captured craggy meteorite moonlet
      const moonAng = (reducedMotion ? 0 : elapsedSec * 0.58) + s * Math.PI * 2.2 + extraSpin * 0.3;
      moonletMesh.position.set(
        Math.cos(moonAng) * 2.38,
        Math.sin(moonAng * 1.4) * 0.56,
        Math.sin(moonAng) * 1.95,
      );
      moonletMesh.rotation.y += dt * 0.9;
      moonletMesh.rotation.x += dt * 0.45;

      outerRing.rotation.z = elapsedSec * (reducedMotion ? 0 : 0.18) + s * 0.85 + extraSpin * 0.28;
      signalRing.rotation.z = -elapsedSec * (reducedMotion ? 0 : 0.29) - s * 1.2 - extraSpin * 0.45;

      // Update instanced asteroid debris field
      for (let i = 0; i < DEBRIS_COUNT; i++) {
        const seed = debrisSeeds[i]!;
        const ang =
          seed.phase +
          (reducedMotion ? 0 : elapsedSec * seed.speed) +
          s * Math.PI * (i % 2 === 0 ? 1.4 : -1.2) +
          extraSpin * 0.2;
        const r = seed.radius + totalPulse * 0.2;
        tempDummy.position.set(
          Math.cos(ang) * r,
          Math.sin(ang * 1.3) * r * Math.sin(seed.inclination),
          Math.sin(ang) * r * 0.86,
        );
        tempDummy.rotation.set(
          ang * 1.2,
          ang * 0.9,
          seed.phase + (reducedMotion ? 0 : elapsedSec * 0.4),
        );
        tempDummy.scale.setScalar(seed.scale);
        tempDummy.updateMatrix();
        debrisMesh.setMatrixAt(i, tempDummy.matrix);
      }
      debrisMesh.instanceMatrix.needsUpdate = true;

      // Smooth fiery crimson coma wake trailing diagonally into rear depth
      const cAttr = comaGeo.getAttribute("position") as THREE.BufferAttribute;
      const cArr = cAttr.array as Float32Array;
      for (let i = 0; i < COMA_COUNT; i++) {
        const p0 = comaSeeds[i * 4]!;
        const spd = comaSeeds[i * 4 + 1]!;
        const sy = comaSeeds[i * 4 + 2]!;
        const sz = comaSeeds[i * 4 + 3]!;
        const life = fract(p0 + (reducedMotion ? 0 : elapsedSec * 0.24 * spd));
        const taperEnv = Math.sin(life * Math.PI);
        const dist = 0.85 + life * (1.85 + totalPulse * 0.45);
        cArr[i * 3] = -dist * 0.92;
        cArr[i * 3 + 1] =
          sy * taperEnv * 0.55 + life * 0.28 + Math.sin(elapsedSec * 1.5 + i) * 0.05;
        cArr[i * 3 + 2] = sz * taperEnv * 0.55 - life * 1.35;
      }
      cAttr.needsUpdate = true;

      // Live cut-pattern breathing on smoked-glass pane (~28Hz when idle)
      if (
        !reducedMotion &&
        !softwareGl &&
        shatterMix < 0.04 &&
        Math.floor(elapsedSec * 28) !== Math.floor((elapsedSec - dt) * 28)
      ) {
        rebuildShardMeshes(elapsedSec, smoothPointerX, smoothPointerY);
      }

      // Interactive Raycast onto 5-Shard Facet Smoked-Glass Pane
      hoveredShardIdx = -1;
      hitPointWorld = null;
      if (!pointerOverUiModal && pointerNdc.x < 10) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(glassStage.children, false);
        if (hits.length > 0) {
          const hit = hits[0]!;
          hoveredShardIdx = (hit.object.userData["shardIdx"] as number) ?? -1;
          hitPointWorld = hit.point;
        }
      }

      // Facet global slab tilt toward pointer
      glassStage.rotation.y = THREE.MathUtils.degToRad(smoothPointerX * 7 - 1.2);
      glassStage.rotation.x = THREE.MathUtils.degToRad(-smoothPointerY * 5.5 + 0.8);

      for (let i = 0; i < bgShards.length; i++) {
        const sh = bgShards[i]!;
        const isHovered = i === hoveredShardIdx;

        sh.hoverSmooth += ((isHovered ? 1 : 0) - sh.hoverSmooth) * 0.16;

        // Facet spring lift toward viewer (k 170, c 19)
        const targetLift = isHovered ? 0.38 : 0;
        const accel = (targetLift - sh.lift) * 170 - sh.liftVel * 19;
        sh.liftVel += accel * dt;
        sh.lift += sh.liftVel * dt;

        sh.kickSpinX *= Math.exp(-dt * 4.5);
        sh.kickSpinY *= Math.exp(-dt * 4.5);

        let targetTipX = 0;
        let targetTipY = 0;
        if (isHovered && hitPointWorld) {
          hitLocal.copy(hitPointWorld);
          sh.mesh.worldToLocal(hitLocal);
          sh.uniforms.uMouse.value.set(hitLocal.x, hitLocal.y);
          targetTipY = THREE.MathUtils.clamp(hitLocal.x * 0.16, -0.24, 0.24);
          targetTipX = THREE.MathUtils.clamp(-hitLocal.y * 0.16, -0.24, 0.24);
        } else {
          hitLocal.set(smoothPointerX * (glassSlabW * 0.5), smoothPointerY * (glassSlabH * 0.5), 0);
          glassStage.localToWorld(hitLocal);
          sh.mesh.worldToLocal(hitLocal);
          sh.uniforms.uMouse.value.set(hitLocal.x, hitLocal.y);
        }

        sh.tipX += (targetTipX - sh.tipX) * 0.16;
        sh.tipY += (targetTipY - sh.tipY) * 0.16;
        sh.uniforms.uHover.value = sh.hoverSmooth;
        sh.mat.iridescence = 0.55 + sh.hoverSmooth * 0.45;
        sh.mat.envMapIntensity = 1.2 + sh.hoverSmooth * 0.95;
        sh.mat.opacity = lerp(0.16, 0.25, shatterMix) + sh.hoverSmooth * 0.08;

        const drift = reducedMotion ? 0 : elapsedSec * 0.45 + sh.def.phase;
        const hoverShiftX = Math.sin(drift * 0.7) * 0.08 * shatterMix;
        const hoverShiftY = Math.cos(drift * 0.6) * 0.07 * shatterMix;
        const scrollDriftY = Math.sin(s * Math.PI * 2 + sh.def.phase) * 0.18 * shatterMix;

        sh.mesh.position.set(
          sh.baseX + sh.def.scatter[0] * shatterMix + hoverShiftX,
          sh.baseY + sh.def.scatter[1] * shatterMix + hoverShiftY + scrollDriftY,
          sh.def.scatter[2] * shatterMix + sh.lift,
        );

        sh.mesh.rotation.set(
          sh.tipX +
            sh.kickSpinX +
            sh.def.rot[0] * shatterMix +
            Math.sin(drift * 0.5) * 0.09 * shatterMix,
          sh.tipY +
            sh.kickSpinY +
            sh.def.rot[1] * shatterMix +
            Math.cos(drift * 0.4) * 0.11 * shatterMix,
          sh.def.rot[2] * shatterMix + s * (i % 2 === 0 ? 0.32 : -0.28) * shatterMix,
        );
      }

      haloSprite.position.set(baseX, 0.14, -2.6);
      accentLight.position.set(baseX + 0.5, -0.4, 2.6);
      accentLight.intensity = 3.6 + totalPulse * 2.4;

      if (!reducedMotion) {
        const posAttr = particleGeo.getAttribute("position") as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          const baseY = baseYs[i] ?? 0;
          const phase = phases[i] ?? 0;
          arr[i * 3 + 1] = baseY + Math.sin(elapsedSec * 0.6 + phase) * 0.14;
        }
        posAttr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    const tick = () => {
      if (isDisposed) return;
      if (document.hidden) {
        prevNow = performance.now();
        rafId = requestAnimationFrame(tick);
        return;
      }
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevNow) * 0.001));
      prevNow = now;
      const elapsedSec = (now - startTime) * 0.001;
      renderFrame(elapsedSec, dt);
      if (!reducedMotion) {
        afterDraw(tick);
      }
    };

    const onVisibilityChange = () => {
      if (!document.hidden && reducedMotion) {
        renderFrame(0, 0.016);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (reducedMotion) {
      const onScrollReduced = () => renderFrame(0, 0.016);
      window.addEventListener("scroll", onScrollReduced, { passive: true });
      renderFrame(0, 0.016);
      return () => {
        isDisposed = true;
        window.removeEventListener("scroll", onScrollReduced);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        window.removeEventListener("scroll", updateScroll);
        window.removeEventListener("iridium:scene-pulse", onScenePulse);
        window.removeEventListener("iridium:scatter-sky", onScatterSky);
        window.removeEventListener("iridium:glass-toggle", onGlassToggle);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("resize", onResize);
        renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
        renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
        envTarget.dispose();
        bgShards.forEach((sh) => {
          sh.mesh.geometry.dispose();
        });
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        textures.forEach((t) => t.dispose());
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    rafId = requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("iridium:scene-pulse", onScenePulse);
      window.removeEventListener("iridium:scatter-sky", onScatterSky);
      window.removeEventListener("iridium:glass-toggle", onGlassToggle);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      envTarget.dispose();
      bgShards.forEach((sh) => {
        sh.mesh.geometry.dispose();
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#070809]"
      aria-hidden="true"
    >
      {contextLost ? (
        <div
          className="h-full w-full"
          style={{
            background:
              "radial-gradient(60% 45% at 68% 36%, rgba(235,33,50,0.2) 0%, rgba(17,19,22,0.45) 48%, #070809 100%)",
          }}
        />
      ) : (
        <div ref={hostRef} className="h-full w-full" />
      )}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 65% 32%, transparent 22%, rgba(7, 8, 9, 0.36) 76%, rgba(7, 8, 9, 0.72) 100%)",
        }}
      />
    </div>
  );
}
