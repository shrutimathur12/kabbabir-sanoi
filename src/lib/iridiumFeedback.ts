/**
 * Zero-dependency Web Audio API glass sound synthesizer + Vibration API haptics engine.
 * Safe in SSR/iframes and gracefully degrades if audio or vibration is unavailable.
 */

const SOUND_KEY = "iridium:sound-enabled-v1";
const HAPTICS_KEY = "iridium:haptics-enabled-v1";

let audioCtx: AudioContext | null = null;
let soundEnabled = true;
let hapticsEnabled = true;
let lastHoverTime = 0;

function readBool(key: string, fallback: boolean): boolean {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === "1";
  } catch {
    return fallback;
  }
}

function writeBool(key: string, value: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value ? "1" : "0");
  } catch {
    // Ignore restricted storage
  }
}

function getAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function initFeedbackPreferences() {
  soundEnabled = readBool(SOUND_KEY, true);
  hapticsEnabled = readBool(HAPTICS_KEY, true);
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function isHapticsEnabled(): boolean {
  return hapticsEnabled;
}

export function setSoundEnabled(next: boolean) {
  soundEnabled = next;
  writeBool(SOUND_KEY, next);
  if (next) playGlassClick(1.12);
}

export function setHapticsEnabled(next: boolean) {
  hapticsEnabled = next;
  writeBool(HAPTICS_KEY, next);
  if (next) triggerHaptic("light");
}

export function triggerHaptic(kind: "light" | "medium" | "success" | "error" = "light") {
  if (
    !hapticsEnabled ||
    typeof navigator === "undefined" ||
    typeof navigator.vibrate !== "function"
  ) {
    return;
  }
  try {
    const pattern =
      kind === "success"
        ? [16, 40, 26]
        : kind === "error"
          ? [32, 30, 32]
          : kind === "medium"
            ? 20
            : 9;
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported vibration calls
  }
}

/** Delicate crystalline tap for buttons, tabs, and glass controls. */
export function playGlassClick(pitchScale = 1) {
  if (!soundEnabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(980 * pitchScale, now);
  osc.frequency.exponentialRampToValueAtTime(520 * pitchScale, now + 0.055);

  overtone.type = "triangle";
  overtone.frequency.setValueAtTime(2150 * pitchScale, now);
  overtone.frequency.exponentialRampToValueAtTime(1420 * pitchScale, now + 0.032);

  const overGain = ctx.createGain();
  overGain.gain.setValueAtTime(0.018, now);
  overGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.055, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

  osc.connect(gain);
  overtone.connect(overGain);
  overGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  overtone.start(now);
  osc.stop(now + 0.075);
  overtone.stop(now + 0.045);
}

/** Ultra-soft brushed glass hover tick (rate-limited). */
export function playGlassHover() {
  if (!soundEnabled) return;
  const nowMs = performance.now();
  if (nowMs - lastHoverTime < 85) return;
  lastHoverTime = nowMs;

  const ctx = getAudioCtx();
  if (!ctx || ctx.state !== "running") return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(1420, now);
  osc.frequency.exponentialRampToValueAtTime(1180, now + 0.025);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.012, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.032);
}

/** Resonant obsidian-glass swell for pulses, shockwaves, and shatter/reassemble. */
export function playGlassPulse() {
  if (!soundEnabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const sub = ctx.createOscillator();
  const shimmer = ctx.createOscillator();
  const gain = ctx.createGain();

  sub.type = "sine";
  sub.frequency.setValueAtTime(150, now);
  sub.frequency.exponentialRampToValueAtTime(58, now + 0.34);

  shimmer.type = "triangle";
  shimmer.frequency.setValueAtTime(640, now);
  shimmer.frequency.exponentialRampToValueAtTime(980, now + 0.16);
  shimmer.frequency.exponentialRampToValueAtTime(420, now + 0.38);

  const shimGain = ctx.createGain();
  shimGain.gain.setValueAtTime(0.022, now);
  shimGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.09, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

  sub.connect(gain);
  shimmer.connect(shimGain);
  shimGain.connect(gain);
  gain.connect(ctx.destination);

  sub.start(now);
  shimmer.start(now);
  sub.stop(now + 0.44);
  shimmer.stop(now + 0.38);
}

/** Musical pitch tone for game pads and hits. */
export function playTone(freq: number, duration = 0.16, volume = 0.065) {
  if (!soundEnabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Celebratory ascending triad chord when winning an Iridium Game. */
export function playGameWin() {
  triggerHaptic("success");
  if (!soundEnabled) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    window.setTimeout(() => playTone(freq, 0.28, 0.06), i * 75);
  });
}

/** Soft low buzz on miss / round loss. */
export function playGameMiss() {
  triggerHaptic("error");
  playTone(170, 0.22, 0.055);
}

/**
 * Installs delegated pointer/hover feedback listeners across buttons, links,
 * and glass interactions so the whole interface feels responsive and alive.
 */
export function installGlobalFeedbackListeners(): () => void {
  initFeedbackPreferences();

  const onPointerDown = (e: PointerEvent) => {
    const target = e.target as Element | null;
    if (!target) return;
    if (target.closest("[data-no-sfx]")) return;
    const hit = target.closest(
      "button, a, [role='button'], [role='slider'], .liquid-pull, .liquid-squish",
    );
    if (!hit) return;
    playGlassClick(hit.tagName === "A" ? 1.06 : 1);
    triggerHaptic("light");
  };

  const onPointerOver = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const target = e.target as Element | null;
    if (!target || target.closest("[data-no-sfx]")) return;
    if (target.closest("button, a, [role='button']")) {
      playGlassHover();
    }
  };

  const onPulse = () => {
    playGlassPulse();
    triggerHaptic("medium");
  };

  document.addEventListener("pointerdown", onPointerDown, { passive: true, capture: true });
  document.addEventListener("pointerover", onPointerOver, { passive: true });
  window.addEventListener("iridium:scene-pulse", onPulse);

  return () => {
    document.removeEventListener("pointerdown", onPointerDown, true);
    document.removeEventListener("pointerover", onPointerOver);
    window.removeEventListener("iridium:scene-pulse", onPulse);
  };
}
