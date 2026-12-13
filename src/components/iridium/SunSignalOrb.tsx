import { useEffect, useRef, useState } from "react";

interface OrbPreset {
  c0: [number, number, number];
  c1: [number, number, number];
  c2: [number, number, number];
  glow: [number, number, number];
  gI: number;
  freq: number;
  warp: number;
  boil: number;
}

const ORB_PRESETS: Record<"connection" | "runtime" | "editor" | "output", OrbPreset> = {
  connection: {
    c0: [0.04, 0.25, 0.14],
    c1: [0.16, 0.84, 0.48],
    c2: [1.4, 2.5, 1.9],
    glow: [0.22, 0.88, 0.52],
    gI: 0.95,
    freq: 3.1,
    warp: 1.2,
    boil: 1.0,
  },
  runtime: {
    c0: [0.22, 0.02, 0.04],
    c1: [0.85, 0.12, 0.18],
    c2: [2.6, 0.75, 0.65],
    glow: [0.92, 0.18, 0.24],
    gI: 1.05,
    freq: 3.6,
    warp: 1.65,
    boil: 1.3,
  },
  editor: {
    c0: [0.12, 0.14, 0.2],
    c1: [0.55, 0.64, 0.82],
    c2: [2.2, 2.35, 2.6],
    glow: [0.65, 0.74, 0.92],
    gI: 0.82,
    freq: 2.7,
    warp: 0.95,
    boil: 0.75,
  },
  output: {
    c0: [0.06, 0.18, 0.24],
    c1: [0.2, 0.72, 0.78],
    c2: [1.5, 2.2, 2.4],
    glow: [0.28, 0.82, 0.86],
    gI: 0.92,
    freq: 3.4,
    warp: 1.4,
    boil: 1.15,
  },
};

const VERT_SRC = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const FRAG_SRC = `
precision highp float;
uniform vec2 res;
uniform float t, evo, rot, blur, freq, warp, gI;
uniform vec3 c0, c1, c2, glow;

float h(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){
  vec3 i = floor(x), f = fract(x);
  f = f*f*(3.-2.*f);
  return mix(
    mix(mix(h(i),h(i+vec3(1,0,0)),f.x), mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x), f.y),
    mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x), mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x), f.y),
    f.z
  );
}
float fbm(vec3 p){
  float a=.5, s=0.;
  for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; }
  return s;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - .5*res)/res.y;
  float rad = 0.34;
  float d = length(uv);
  float e = max(d - rad, 0.0);
  vec3 col = vec3(0.035, 0.04, 0.05);

  vec2 dir = uv / max(d, 1e-4);
  float rays = .78 + .44 * fbm(vec3(dir*2.4, evo*.45));
  float hal = exp(-e/(rad*.22)) * smoothstep(rad*.85, rad*.05, e);
  col += glow * gI * .55 * hal * rays;

  if (d < rad + 0.02) {
    float k = min(d / rad, 1.0);
    vec3 nrm = vec3(uv / rad, sqrt(max(1.0 - k*k, 0.0)));
    float cr = cos(rot), sr = sin(rot);
    vec3 n = vec3(nrm.x*cr + nrm.z*sr, nrm.y, -nrm.x*sr + nrm.z*cr);
    float sq = 1.0 / (1.0 + blur * 2.8);
    vec3 q = vec3(n.x * sq, n.y, n.z * sq);
    float w1 = fbm(q*freq + vec3(0.,0.,evo*.28));
    float w2 = fbm(q*freq*.9 + 7. - vec3(evo*.22,0.,0.));
    float v = fbm(q*freq*1.6 + warp*2.0*vec3(w1, w2, w1-w2));
    float s = smoothstep(.22, .78, v);
    vec3 c = mix(c0, c1, smoothstep(.0, .55, s));
    c = mix(c, c2, smoothstep(.5, 1.0, s));
    float mu = nrm.z;
    c *= mix(0.45, 1.0, pow(mu, 0.55));
    c += glow * pow(1.0 - mu, 2.5) * 0.45 * min(gI, 1.0);
    float a = smoothstep(1.0, 0.96, k);
    col = mix(col, c, a);
  }

  col = 1.0 - exp(-col * 1.15);
  gl_FragColor = vec4(pow(col, vec3(0.4545)), 1.0);
}
`;

export function SunSignalOrb({
  stateKey,
}: {
  stateKey: "connection" | "runtime" | "editor" | "output";
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const omegaRef = useRef(12);
  const targetRef = useRef<OrbPreset>(ORB_PRESETS[stateKey]);

  useEffect(() => {
    targetRef.current = ORB_PRESETS[stateKey];
    omegaRef.current += 11; // physical spin whip on tab switch
  }, [stateKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const gl = canvas.getContext("webgl", { antialias: false, alpha: true });
    if (!gl) {
      setFallback(true);
      return;
    }

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      setFallback(true);
      return;
    }

    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFallback(true);
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aLoc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(aLoc);
    gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);

    const u = {
      res: gl.getUniformLocation(prog, "res"),
      t: gl.getUniformLocation(prog, "t"),
      evo: gl.getUniformLocation(prog, "evo"),
      rot: gl.getUniformLocation(prog, "rot"),
      blur: gl.getUniformLocation(prog, "blur"),
      freq: gl.getUniformLocation(prog, "freq"),
      warp: gl.getUniformLocation(prog, "warp"),
      gI: gl.getUniformLocation(prog, "gI"),
      c0: gl.getUniformLocation(prog, "c0"),
      c1: gl.getUniformLocation(prog, "c1"),
      c2: gl.getUniformLocation(prog, "c2"),
      glow: gl.getUniformLocation(prog, "glow"),
    };

    const cur: OrbPreset = JSON.parse(JSON.stringify(targetRef.current)) as OrbPreset;
    let rot = 0;
    let evo = 0;
    let lastTime = performance.now();
    const startTime = lastTime;
    let rafId = 0;
    let disposed = false;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(120, Math.floor(rect.width * dpr));
      canvas.height = Math.max(120, Math.floor(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    let dragX: number | null = null;
    const onPointerDown = (e: PointerEvent) => {
      dragX = e.clientX;
      omegaRef.current += 8;
      canvas.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (dragX === null) return;
      const dx = e.clientX - dragX;
      dragX = e.clientX;
      omegaRef.current += dx * 0.14;
    };
    const onPointerUp = () => {
      dragX = null;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };

    resize();
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("webglcontextlost", onContextLost);
    window.addEventListener("resize", resize);

    const draw = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      const elapsed = (now - startTime) * 0.001;

      const f = reduced ? 1 : 1 - Math.exp(-dt * 10);
      const tgt = targetRef.current;

      for (let k = 0; k < 3; k++) {
        cur.c0[k] = cur.c0[k]! + (tgt.c0[k]! - cur.c0[k]!) * f;
        cur.c1[k] = cur.c1[k]! + (tgt.c1[k]! - cur.c1[k]!) * f;
        cur.c2[k] = cur.c2[k]! + (tgt.c2[k]! - cur.c2[k]!) * f;
        cur.glow[k] = cur.glow[k]! + (tgt.glow[k]! - cur.glow[k]!) * f;
      }
      cur.gI += (tgt.gI - cur.gI) * f;
      cur.freq += (tgt.freq - cur.freq) * f;
      cur.warp += (tgt.warp - cur.warp) * f;
      cur.boil += (tgt.boil - cur.boil) * f;

      omegaRef.current *= Math.exp(-dt * 3.8);
      const spin = reduced ? 0 : 0.25 + omegaRef.current;
      const blur = Math.min(1.3, Math.abs(omegaRef.current) * 0.09);
      rot += spin * dt;
      evo += dt * cur.boil * (1 + Math.abs(omegaRef.current) * 0.08);

      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.t, elapsed);
      gl.uniform1f(u.evo, evo);
      gl.uniform1f(u.rot, rot);
      gl.uniform1f(u.blur, blur);
      gl.uniform1f(u.freq, cur.freq);
      gl.uniform1f(u.warp, cur.warp);
      gl.uniform1f(u.gI, cur.gI);
      gl.uniform3fv(u.c0, cur.c0);
      gl.uniform3fv(u.c1, cur.c1);
      gl.uniform3fv(u.c2, cur.c2);
      gl.uniform3fv(u.glow, cur.glow);

      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!reduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      window.removeEventListener("resize", resize);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  if (fallback) {
    return (
      <div className="flex size-24 items-center justify-center rounded-full border border-[#36D67E]/40 bg-[#36D67E]/10 font-mono text-xs text-[#36D67E]">
        READY
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      title="Drag to spin signal core"
      aria-label="Interactive WebGL Iridium signal sphere. Drag to spin."
      className="size-24 shrink-0 cursor-grab touch-none rounded-xl border border-white/10 active:cursor-grabbing sm:size-28"
    />
  );
}
