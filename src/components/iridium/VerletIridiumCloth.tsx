import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

function createClothPrintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Deep brushed carbon foil background
    const bg = ctx.createLinearGradient(0, 0, 1024, 1024);
    bg.addColorStop(0, "#12141a");
    bg.addColorStop(0.5, "#0a0b0f");
    bg.addColorStop(1, "#18141a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle metallic diagonal micro-grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 1;
    for (let i = -1024; i < 2048; i += 48) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 1024, 1024);
      ctx.stroke();
    }

    // Outer technical frame
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, 928, 928);

    // Crimson diagonal strike accent bar
    const stripe = ctx.createLinearGradient(120, 780, 880, 180);
    stripe.addColorStop(0, "rgba(217, 31, 44, 0.05)");
    stripe.addColorStop(0.5, "rgba(217, 31, 44, 0.85)");
    stripe.addColorStop(1, "rgba(255, 110, 120, 0.95)");
    ctx.strokeStyle = stripe;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(140, 740);
    ctx.lineTo(860, 220);
    ctx.stroke();

    // Large Meteor emblem in center
    ctx.save();
    ctx.translate(512, 430);
    ctx.scale(8.5, 8.5);
    ctx.translate(-24, -24);
    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.beginPath();
    ctx.moveTo(7, 41);
    ctx.lineTo(19, 18);
    ctx.lineTo(41, 7);
    ctx.lineTo(30, 29);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#f5f5f5";
    ctx.beginPath();
    ctx.moveTo(8, 40);
    ctx.lineTo(26, 29);
    ctx.lineTo(40, 8);
    ctx.lineTo(29, 21);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#d91f2c";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(5, 26);
    ctx.lineTo(19, 19);
    ctx.moveTo(10, 34);
    ctx.lineTo(22, 25);
    ctx.stroke();
    ctx.restore();

    // Typography
    ctx.fillStyle = "#f5f5f5";
    ctx.font = '800 92px "ROG Lyon", "Inter Tight", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("IRIDIUM", 512, 760);

    ctx.fillStyle = "rgba(214, 220, 229, 0.72)";
    ctx.font = '500 28px "Fira Code", monospace';
    ctx.fillText("PRECISION EXECUTOR · BUILD 01", 512, 830);

    ctx.fillStyle = "rgba(217, 31, 44, 0.92)";
    ctx.font = '500 22px "Fira Code", monospace';
    ctx.textAlign = "left";
    ctx.fillText("SYS // X64", 84, 112);

    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.textAlign = "right";
    ctx.fillText("100% UNC / sUNC", 940, 112);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function VerletIridiumCloth() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [statusLabel, setStatusLabel] = useState<"idle" | "over" | "held">("idle");
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallback(true);
      return;
    }

    const box = container.getBoundingClientRect();
    const initW = Math.max(280, box.width);
    const initH = Math.max(300, box.height);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.domElement.className = "block h-full w-full touch-pan-y select-none";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, initW / initH, 0.1, 30);
    camera.position.set(0, -0.02, 5.45);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envTarget = pmrem.fromScene(envScene, 0.04);
    scene.environment = envTarget.texture;
    envScene.dispose();
    pmrem.dispose();

    const keyLight = new THREE.DirectionalLight("#ffffff", 2.4);
    keyLight.position.set(3.2, 4.2, 4.8);
    scene.add(keyLight);

    const crimsonRim = new THREE.DirectionalLight("#d91f2c", 2.1);
    crimsonRim.position.set(-3.5, -1.8, 2.2);
    scene.add(crimsonRim);

    const fillLight = new THREE.AmbientLight("#a0a8b8", 0.5);
    scene.add(fillLight);

    // Cloth Grid (28 x 28 for crisp silky 60fps simulation framed comfortably inside viewport)
    const COLS = 28;
    const ROWS = 28;
    const CW = 1.66;
    const CH = 1.66;
    const count = COLS * ROWS;

    const pos = new Float32Array(count * 3);
    const prev = new Float32Array(count * 3);
    const rest = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const pinned = new Uint8Array(count);

    const rollRad = (4.5 * Math.PI) / 180;
    const cosR = Math.cos(rollRad);
    const sinR = Math.sin(rollRad);

    for (let r = 0; r < ROWS; r++) {
      const v = r / (ROWS - 1);
      for (let c = 0; c < COLS; c++) {
        const u = c / (COLS - 1);
        const idx = r * COLS + c;
        const fx = (u - 0.5) * CW;
        const fy = (v - 0.5) * CH;
        const fz = 0.026 * (Math.sin(u * 4.5 + v * 3.1) * 0.5 + Math.cos(u * 6.2 - v * 4.4) * 0.35);

        rest[idx * 3] = fx;
        rest[idx * 3 + 1] = fy;
        rest[idx * 3 + 2] = fz;

        const spreadX = fx * (0.96 + 0.04 * (1 - v) * (1 - v));
        const topOffsetY = fy - CH * 0.5;
        const rx = spreadX * cosR - topOffsetY * sinR;
        const ry = spreadX * sinR + topOffsetY * cosR + CH * 0.5;

        pos[idx * 3] = rx;
        pos[idx * 3 + 1] = ry;
        pos[idx * 3 + 2] = fz;
        prev[idx * 3] = rx;
        prev[idx * 3 + 1] = ry;
        prev[idx * 3 + 2] = fz;

        uvs[idx * 2] = u;
        uvs[idx * 2 + 1] = v;
      }
    }

    const leftPinIdx = (ROWS - 1) * COLS;
    const rightPinIdx = ROWS * COLS - 1;
    pinned[leftPinIdx] = 1;
    pinned[rightPinIdx] = 1;

    // Max tether distance from each top corner pin so cloth never stretches out of frame
    const maxDistFromLeft = new Float32Array(count);
    const maxDistFromRight = new Float32Array(count);
    const lx0 = pos[leftPinIdx * 3]!;
    const ly0 = pos[leftPinIdx * 3 + 1]!;
    const lz0 = pos[leftPinIdx * 3 + 2]!;
    const rx0 = pos[rightPinIdx * 3]!;
    const ry0 = pos[rightPinIdx * 3 + 1]!;
    const rz0 = pos[rightPinIdx * 3 + 2]!;

    for (let i = 0; i < count; i++) {
      const x = pos[i * 3]!;
      const y = pos[i * 3 + 1]!;
      const z = pos[i * 3 + 2]!;
      maxDistFromLeft[i] = Math.hypot(x - lx0, y - ly0, z - lz0) * 1.04 + 0.03;
      maxDistFromRight[i] = Math.hypot(x - rx0, y - ry0, z - rz0) * 1.04 + 0.03;
    }

    interface Link {
      a: number;
      b: number;
      len: number;
      k: number;
    }
    const links: Link[] = [];
    const addLink = (a: number, b: number, k: number) => {
      const dx = rest[b * 3]! - rest[a * 3]!;
      const dy = rest[b * 3 + 1]! - rest[a * 3 + 1]!;
      const dz = rest[b * 3 + 2]! - rest[a * 3 + 2]!;
      links.push({ a, b, len: Math.hypot(dx, dy, dz), k });
    };

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        if (c + 1 < COLS) addLink(i, i + 1, 1.0);
        if (r + 1 < ROWS) addLink(i, i + COLS, 1.0);
        if (c + 1 < COLS && r + 1 < ROWS) {
          addLink(i, i + COLS + 1, 0.55);
          addLink(i + 1, i + COLS, 0.55);
        }
        if (c + 2 < COLS) addLink(i, i + 2, 0.35);
        if (r + 2 < ROWS) addLink(i, i + COLS * 2, 0.35);
      }
    }

    const indices: number[] = [];
    for (let r = 0; r < ROWS - 1; r++) {
      for (let c = 0; c < COLS - 1; c++) {
        const a = r * COLS + c;
        const b = a + 1;
        const d = a + COLS;
        const e = d + 1;
        indices.push(a, b, d, b, e, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(pos, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("position", posAttr);
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const printTex = createClothPrintTexture();
    const clothMat = new THREE.MeshPhysicalMaterial({
      map: printTex,
      roughness: 0.24,
      metalness: 0.45,
      iridescence: 0.85,
      iridescenceIOR: 1.4,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
      side: THREE.DoubleSide,
      envMapIntensity: 1.5,
    });

    const clothMesh = new THREE.Mesh(geo, clothMat);
    // Crucial: deformed vertex meshes must disable frustumCulled or Three.js can cull them!
    clothMesh.frustumCulled = false;
    clothMesh.rotation.y = -0.14;
    clothMesh.rotation.x = -0.04;
    scene.add(clothMesh);

    const pinGeo = new THREE.SphereGeometry(0.032, 12, 12);
    const pinMat = new THREE.MeshStandardMaterial({
      color: "#d91f2c",
      emissive: "#d91f2c",
      emissiveIntensity: 0.6,
      metalness: 0.8,
      roughness: 0.2,
    });
    const leftPinMesh = new THREE.Mesh(pinGeo, pinMat);
    leftPinMesh.position.set(lx0, ly0, lz0);
    const rightPinMesh = new THREE.Mesh(pinGeo, pinMat);
    rightPinMesh.position.set(rx0, ry0, rz0);
    clothMesh.add(leftPinMesh);
    clothMesh.add(rightPinMesh);

    const clampTether = (i: number, pinX: number, pinY: number, pinZ: number, maxD: number) => {
      const i3 = i * 3;
      const dx = pos[i3]! - pinX;
      const dy = pos[i3 + 1]! - pinY;
      const dz = pos[i3 + 2]! - pinZ;
      const d = Math.hypot(dx, dy, dz);
      if (d > maxD && d > 1e-5) {
        const s = maxD / d;
        pos[i3] = pinX + dx * s;
        pos[i3 + 1] = pinY + dy * s;
        pos[i3 + 2] = pinZ + dz * s;
      }
    };

    const stepPhysics = (
      h: number,
      tSec: number,
      dampFactor: number,
      heldIdx: number,
      targetLocal: THREE.Vector3,
    ) => {
      const gust = 0.65 + 0.35 * Math.sin(0.5 * tSec) * Math.sin(0.31 * tSec + 1.1);
      const wind = 1.05 * gust;
      const gravity = 3.2;

      for (let i = 0; i < count; i++) {
        if (pinned[i] || i === heldIdx) continue;
        const r = Math.floor(i / COLS);
        const c = i % COLS;
        const u = c / (COLS - 1);
        const v = r / (ROWS - 1);
        const i3 = i * 3;

        const px = pos[i3]!;
        const py = pos[i3 + 1]!;
        const pz = pos[i3 + 2]!;
        const vx = (px - prev[i3]!) * dampFactor;
        const vy = (py - prev[i3 + 1]!) * dampFactor;
        const vz = (pz - prev[i3 + 2]!) * dampFactor;

        const w1 = Math.sin(8.5 * u - 3.4 * v + 3.0 * tSec);
        const w2 = Math.cos(5.8 * u + 7.2 * v - 2.1 * tSec);
        const ax = wind * 0.22 * Math.sin(3.3 * v + 1.1 * tSec);
        const ay = -gravity + wind * 0.1 * w2;
        const az = wind * (0.42 * w1 + 0.28 * w2);

        prev[i3] = px;
        prev[i3 + 1] = py;
        prev[i3 + 2] = pz;

        pos[i3] = px + vx + ax * h * h;
        pos[i3 + 1] = py + vy + ay * h * h;
        pos[i3 + 2] = pz + vz + az * h * h;
      }

      if (heldIdx >= 0 && !pinned[heldIdx]) {
        const hi3 = heldIdx * 3;
        const dx = targetLocal.x - pos[hi3]!;
        const dy = targetLocal.y - pos[hi3 + 1]!;
        const dz = targetLocal.z - pos[hi3 + 2]!;
        const hr = Math.floor(heldIdx / COLS);
        const hc = heldIdx % COLS;

        for (let i = 0; i < count; i++) {
          if (pinned[i]) continue;
          const r = Math.floor(i / COLS);
          const c = i % COLS;
          const dist = Math.hypot((c - hc) / COLS, (r - hr) / ROWS);
          if (dist < 0.24) {
            const w = Math.pow(1 - dist / 0.24, 2);
            const i3 = i * 3;
            pos[i3] = pos[i3]! + dx * w * 0.55;
            pos[i3 + 1] = pos[i3 + 1]! + dy * w * 0.55;
            pos[i3 + 2] = pos[i3 + 2]! + dz * w * 0.55;
          }
        }
      }

      for (let s = 0; s < links.length; s++) {
        const l = links[s]!;
        const a3 = l.a * 3;
        const b3 = l.b * 3;
        const dx = pos[b3]! - pos[a3]!;
        const dy = pos[b3 + 1]! - pos[a3 + 1]!;
        const dz = pos[b3 + 2]! - pos[a3 + 2]!;
        const dist = Math.hypot(dx, dy, dz) || 1e-5;
        const diff = ((dist - l.len) / dist) * l.k;
        const pa = pinned[l.a] || l.a === heldIdx;
        const pb = pinned[l.b] || l.b === heldIdx;

        if (!pa && !pb) {
          pos[a3] = pos[a3]! + dx * 0.5 * diff;
          pos[a3 + 1] = pos[a3 + 1]! + dy * 0.5 * diff;
          pos[a3 + 2] = pos[a3 + 2]! + dz * 0.5 * diff;
          pos[b3] = pos[b3]! - dx * 0.5 * diff;
          pos[b3 + 1] = pos[b3 + 1]! - dy * 0.5 * diff;
          pos[b3 + 2] = pos[b3 + 2]! - dz * 0.5 * diff;
        } else if (pa && !pb) {
          pos[b3] = pos[b3]! - dx * diff;
          pos[b3 + 1] = pos[b3 + 1]! - dy * diff;
          pos[b3 + 2] = pos[b3 + 2]! - dz * diff;
        } else if (!pa && pb) {
          pos[a3] = pos[a3]! + dx * diff;
          pos[a3 + 1] = pos[a3 + 1]! + dy * diff;
          pos[a3 + 2] = pos[a3 + 2]! + dz * diff;
        }
      }

      // Enforce pin tethers + keep all cloth coordinates inside safe canvas bounds
      for (let i = 0; i < count; i++) {
        if (pinned[i]) continue;
        clampTether(i, lx0, ly0, lz0, maxDistFromLeft[i]!);
        clampTether(i, rx0, ry0, rz0, maxDistFromRight[i]!);
        const i3 = i * 3;
        pos[i3] = THREE.MathUtils.clamp(pos[i3]!, -1.25, 1.25);
        pos[i3 + 1] = THREE.MathUtils.clamp(pos[i3 + 1]!, -1.25, 1.05);
        pos[i3 + 2] = THREE.MathUtils.clamp(pos[i3 + 2]!, -0.55, 0.72);
      }
    };

    const dummyTarget = new THREE.Vector3();
    for (let i = 0; i < 160; i++) {
      stepPhysics(1 / 200, 0, 0.99, -1, dummyTarget);
    }
    geo.computeVertexNormals();

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const planeHitWorld = new THREE.Vector3();
    const grabOffsetLocal = new THREE.Vector3();
    const targetLocal = new THREE.Vector3();

    let grabbedIdx = -1;
    let isHovered = false;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    };

    const onPointerDown = (e: PointerEvent) => {
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(clothMesh, false);
      if (hits.length === 0) return;

      const hit = hits[0]!;
      const localPt = clothMesh.worldToLocal(hit.point.clone());

      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < count; i++) {
        if (pinned[i]) continue;
        const d = Math.hypot(
          pos[i * 3]! - localPt.x,
          pos[i * 3 + 1]! - localPt.y,
          pos[i * 3 + 2]! - localPt.z,
        );
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }

      if (bestIdx >= 0) {
        grabbedIdx = bestIdx;
        dragPlane.setFromNormalAndCoplanarPoint(
          camera.getWorldDirection(new THREE.Vector3()).negate(),
          hit.point,
        );
        grabOffsetLocal.set(
          pos[bestIdx * 3]! - localPt.x,
          pos[bestIdx * 3 + 1]! - localPt.y,
          pos[bestIdx * 3 + 2]! - localPt.z,
        );
        targetLocal.set(pos[bestIdx * 3]!, pos[bestIdx * 3 + 1]!, pos[bestIdx * 3 + 2]!);
        renderer.domElement.setPointerCapture(e.pointerId);
        setStatusLabel("held");
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updateNdc(e.clientX, e.clientY);
      if (grabbedIdx >= 0) {
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(dragPlane, planeHitWorld)) {
          clothMesh.worldToLocal(planeHitWorld);
          targetLocal.copy(planeHitWorld).add(grabOffsetLocal);
          targetLocal.x = THREE.MathUtils.clamp(targetLocal.x, -1.12, 1.12);
          targetLocal.y = THREE.MathUtils.clamp(targetLocal.y, -1.12, 0.92);
          targetLocal.z = THREE.MathUtils.clamp(targetLocal.z + 0.14, -0.45, 0.65);
        }
        return;
      }

      if (e.pointerType !== "touch") {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObject(clothMesh, false);
        const nextOver = hits.length > 0;
        if (nextOver !== isHovered) {
          isHovered = nextOver;
          setStatusLabel(nextOver ? "over" : "idle");
        }
      }
    };

    const releaseGrab = (e: PointerEvent) => {
      if (grabbedIdx >= 0) {
        grabbedIdx = -1;
        setStatusLabel(isHovered ? "over" : "idle");
        if (renderer.domElement.hasPointerCapture(e.pointerId)) {
          renderer.domElement.releasePointerCapture(e.pointerId);
        }
      }
    };

    const onResize = () => {
      const b = container.getBoundingClientRect();
      const w = Math.max(260, b.width);
      const h = Math.max(280, b.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", releaseGrab);
    renderer.domElement.addEventListener("pointercancel", releaseGrab);
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let isDisposed = false;
    let lastTime = performance.now();
    const startTime = lastTime;

    const tick = () => {
      if (isDisposed) return;
      if (!document.hidden) {
        const now = performance.now();
        const dt = Math.min(1 / 30, Math.max(0.004, (now - lastTime) * 0.001));
        lastTime = now;
        const elapsed = (now - startTime) * 0.001;

        const subSteps = 6;
        const h = dt / subSteps;
        const dampFactor = Math.exp(-1.5 * h);
        for (let s = 0; s < subSteps; s++) {
          stepPhysics(h, elapsed, dampFactor, grabbedIdx, targetLocal);
        }

        posAttr.needsUpdate = true;
        geo.computeVertexNormals();
        renderer.render(scene, camera);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", releaseGrab);
      renderer.domElement.removeEventListener("pointercancel", releaseGrab);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      window.removeEventListener("resize", onResize);
      envTarget.dispose();
      geo.dispose();
      pinGeo.dispose();
      clothMat.dispose();
      pinMat.dispose();
      printTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  if (fallback) {
    return (
      <div className="liquid-glass-strong relative flex aspect-square w-full max-w-[380px] flex-col items-center justify-center rounded-2xl p-8 text-center">
        <span className="font-mono text-[10px] tracking-[0.22em] text-[#D91F2C]">
          BUILD 01 · X64
        </span>
        <span className="mt-3 font-display text-3xl font-extrabold tracking-[0.12em] text-[#F5F5F5]">
          IRIDIUM
        </span>
        <span className="mt-2 font-mono text-xs text-[#A0A3A8]">100% UNC · 100% sUNC</span>
      </div>
    );
  }

  return (
    <div className="relative mx-auto w-full max-w-[440px]">
      <div
        ref={containerRef}
        className={`relative aspect-square w-full ${
          statusLabel === "held"
            ? "cursor-grabbing"
            : statusLabel === "over"
              ? "cursor-grab"
              : "cursor-default"
        }`}
        aria-label="Interactive 3D holographic metallic Iridium banner. Grab and tug it around."
      />
      <div className="pointer-events-none mt-1 flex items-center justify-center">
        <span className="liquid-glass rounded-xl px-3.5 py-1 font-mono text-[10px] tracking-[0.2em] text-[#A0A3A8]">
          {statusLabel === "held" ? "HOLDING CLOTH · RELEASE TO SETTLE" : "GRAB & TUG BANNER IN 3D"}
        </span>
      </div>
    </div>
  );
}
