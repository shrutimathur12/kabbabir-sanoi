import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Award,
  Crosshair,
  Flame,
  Gamepad2,
  Gem,
  Maximize2,
  Minimize2,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Target,
  X,
  Zap,
} from "lucide-react";
import { IceFrostOverlay } from "./IceFrostOverlay";
import { playGameMiss, playGameWin, playTone, triggerHaptic } from "@/lib/iridiumFeedback";

const LEGACY_STORAGE_KEY = "iridium:games-rewards-v2";

const REWARD_IMAGES = {
  reflex: "https://i.ibb.co/YzH33yr/Iridium-Latvia-Chibi-Bank-Chaos.png",
  memory: "https://i.ibb.co/FdLMzw7/Iridium-Latvia-Chaotic-Chibi-Hearts.png",
  signal: "https://i.ibb.co/PvZ9Ptf4/Chat-GPT-Image-Sep-30-2026-10-46-31-PM.png",
} as const;

export type SecretGameId = keyof typeof REWARD_IMAGES;

const GAME_IDS: SecretGameId[] = ["reflex", "memory", "signal"];

const GAME_META: Record<
  SecretGameId,
  { title: string; subtitle: string; rewardLabel: string; alt: string }
> = {
  reflex: {
    title: "Core Reflex",
    subtitle: "Score 10 pts in 15s. Gold cores give +2 and shrink each hit!",
    rewardLabel: "Reward #1",
    alt: "Reward artwork unlocked from Core Reflex",
  },
  memory: {
    title: "Vector Match",
    subtitle: "1-second peek at start, then pair all 6 obsidian tiles.",
    rewardLabel: "Reward #2",
    alt: "Reward artwork unlocked from Vector Match",
  },
  signal: {
    title: "Pulse Sequence",
    subtitle: "Audio-visual synth memory — clear 4 accelerating rounds.",
    rewardLabel: "Reward #3",
    alt: "Reward artwork unlocked from Pulse Sequence",
  },
};

interface Spot {
  id: SecretGameId;
  topPct: number;
  side: "left" | "right";
  edgePx: number;
  nudgeY: number;
}

/**
 * Generates randomized scroll positions across distinct vertical bands of the document,
 * shuffling which game lands in which band every load/close so players find them in
 * different corners every time they scroll.
 */
function rollRandomSpots(): Spot[] {
  const shuffled = [...GAME_IDS];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }

  const bands: Array<[number, number]> = [
    [13, 33],
    [39, 63],
    [69, 91],
  ];

  return shuffled.map((id, idx) => {
    const [minTop, maxTop] = bands[idx]!;
    const side: "left" | "right" = Math.random() < 0.5 ? "left" : "right";
    return {
      id,
      topPct: Number((minTop + Math.random() * (maxTop - minTop)).toFixed(2)),
      side,
      edgePx: Math.round(14 + Math.random() * 28),
      nudgeY: Math.round((Math.random() - 0.5) * 18),
    };
  });
}

function moveSingleSpot(spots: Spot[], targetId: SecretGameId): Spot[] {
  return spots.map((s) => {
    if (s.id !== targetId) return s;
    const nextSide: "left" | "right" = Math.random() < 0.5 ? "left" : "right";
    const nextTop = Number((13 + Math.random() * 78).toFixed(2));
    return {
      ...s,
      topPct: nextTop,
      side: nextSide,
      edgePx: Math.round(14 + Math.random() * 28),
      nudgeY: Math.round((Math.random() - 0.5) * 18),
    };
  });
}

export function openSecretGame(game: SecretGameId = "reflex") {
  window.dispatchEvent(new CustomEvent("iridium:open-secret-game", { detail: { game } }));
}

function EmbeddedRewardCard({
  src,
  alt,
  label,
  onReplay,
}: {
  src: string;
  alt: string;
  label: string;
  onReplay: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#E6EAF2]">
        <span className="inline-flex items-center gap-1.5">
          <Award className="size-4 text-[#FF4D5C]" />
          {label} Unlocked
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[10px] text-white transition hover:bg-white/20"
          >
            {expanded ? <Minimize2 className="size-3" /> : <Maximize2 className="size-3" />}
            {expanded ? "Fit" : "Zoom"}
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] text-[#D0D5DF] transition hover:bg-white/15"
          >
            <RotateCcw className="size-3" />
            Play Again
          </button>
        </div>
      </div>

      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-sky-200/35 bg-[#07090d]/85 shadow-[0_0_32px_rgba(120,206,255,0.2)] transition-all ${
          expanded ? "max-h-[70vh]" : "max-h-[340px]"
        }`}
      >
        <img
          src={src}
          alt={alt}
          className={`mx-auto block w-full object-contain ${
            expanded ? "max-h-[70vh]" : "max-h-[340px]"
          }`}
        />
      </div>
    </div>
  );
}

/* 1. Core Reflex — Combo + Gold Overdrive Targets + Hit Ripple */
function CoreReflexGame({ unlocked, onWin }: { unlocked: boolean; onWin: () => void }) {
  const TARGET_GOAL = 10;
  const ROUND_SECONDS = 15;

  const [status, setStatus] = useState<"idle" | "playing" | "won" | "lost">(
    unlocked ? "won" : "idle",
  );
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [target, setTarget] = useState({ x: 50, y: 50, gold: false, size: 52 });
  const [hitPop, setHitPop] = useState<{ id: number; x: number; y: number; text: string } | null>(
    null,
  );
  const popSeqRef = useRef(1);

  const spawnTarget = useCallback((currentScore: number) => {
    const isGold = Math.random() < 0.28;
    const size = Math.max(36, 54 - currentScore * 1.4 - (isGold ? 4 : 0));
    setTarget({
      x: 15 + Math.random() * 70,
      y: 20 + Math.random() * 60,
      gold: isGold,
      size,
    });
  }, []);

  const start = () => {
    setScore(0);
    setStreak(0);
    setTimeLeft(ROUND_SECONDS);
    setHitPop(null);
    spawnTarget(0);
    setStatus("playing");
  };

  useEffect(() => {
    if (status !== "playing") return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          playGameMiss();
          setStatus("lost");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  const hitTarget = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (status !== "playing") return;
    const pts = target.gold ? 2 : 1;
    const nextScore = score + pts;
    const nextStreak = streak + 1;
    setScore(nextScore);
    setStreak(nextStreak);
    setHitPop({
      id: popSeqRef.current++,
      x: target.x,
      y: target.y,
      text: target.gold ? "+2 GOLD" : nextStreak >= 3 ? `+1 x${nextStreak}` : "+1",
    });
    playTone(target.gold ? 880 : 520 + Math.min(360, nextStreak * 45), 0.12, 0.06);
    triggerHaptic(target.gold ? "medium" : "light");

    if (nextScore >= TARGET_GOAL) {
      playGameWin();
      setStatus("won");
      onWin();
    } else {
      spawnTarget(nextScore);
    }
  };

  const missClick = () => {
    if (status !== "playing") return;
    setStreak(0);
    playTone(210, 0.09, 0.035);
    triggerHaptic("light");
  };

  if (status === "won") {
    return (
      <EmbeddedRewardCard
        src={REWARD_IMAGES.reflex}
        alt={GAME_META.reflex.alt}
        label={GAME_META.reflex.rewardLabel}
        onReplay={start}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#D0D5DF]">
        <span>
          Score: <strong className="text-white">{score}</strong>/{TARGET_GOAL}
        </span>
        {streak >= 2 && <span className="text-[#FF5A68]">Streak x{streak}</span>}
        <span className={timeLeft <= 4 && status === "playing" ? "text-[#FF4D5C]" : ""}>
          {timeLeft}s
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#D91F2C] to-[#FF6B78] transition-all duration-200"
          style={{ width: `${Math.min(100, (score / TARGET_GOAL) * 100)}%` }}
        />
      </div>

      <div
        onClick={missClick}
        className="relative h-60 w-full cursor-crosshair overflow-hidden rounded-xl border border-white/15 bg-[#07090d]/70"
      >
        {hitPop && (
          <motion.span
            key={hitPop.id}
            initial={{ opacity: 1, y: 0, scale: 0.9 }}
            animate={{ opacity: 0, y: -26, scale: 1.15 }}
            transition={{ duration: 0.45 }}
            style={{ left: `${hitPop.x}%`, top: `${hitPop.y}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 font-mono text-[11px] font-bold text-white"
          >
            {hitPop.text}
          </motion.span>
        )}

        {status === "playing" ? (
          <button
            type="button"
            data-no-sfx="true"
            onClick={hitTarget}
            aria-label={target.gold ? "Bonus gold target" : "Hit core target"}
            style={{
              left: `${target.x}%`,
              top: `${target.y}%`,
              width: `${target.size}px`,
              height: `${target.size}px`,
            }}
            className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition-all duration-100 active:scale-90 ${
              target.gold
                ? "border-amber-200 bg-gradient-to-br from-amber-200 to-amber-500 text-[#1a1100] shadow-[0_0_24px_rgba(251,191,36,0.9)]"
                : "border-white/90 bg-gradient-to-br from-[#FF4D5C] to-[#A8111E] text-white shadow-[0_0_22px_rgba(217,31,44,0.85)]"
            }`}
          >
            {target.gold ? <Zap className="size-4.5" /> : <Target className="size-4.5" />}
          </button>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
            <Crosshair className="size-6 text-[#FF4D5C]" />
            <p className="text-sm text-[#D0D5DF]">
              {status === "lost"
                ? `Scored ${score}/${TARGET_GOAL} — go again!`
                : "Hit crimson cores (+1) and gold overdrive cores (+2)."}
            </p>
            <button
              type="button"
              onClick={start}
              className="rounded-full bg-[#F5F5F5] px-6 py-2 text-xs font-semibold text-[#070809] transition hover:bg-white"
            >
              {status === "lost" ? "Retry" : "Start Match"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* 2. Vector Match — Opening Peek Flash + Streak + Crisp Glass Tiles */
const PAIR_ICONS = [
  { id: "target", Icon: Crosshair },
  { id: "gem", Icon: Gem },
  { id: "zap", Icon: Zap },
  { id: "flame", Icon: Flame },
  { id: "shield", Icon: Shield },
  { id: "star", Icon: Star },
] as const;

interface MemCard {
  uid: number;
  iconId: string;
  matched: boolean;
}

function makeShuffledDeck(): MemCard[] {
  const deck = [...PAIR_ICONS, ...PAIR_ICONS].map((item, idx) => ({
    uid: idx,
    iconId: item.id,
    matched: false,
  }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return deck;
}

function VectorMatchGame({ unlocked, onWin }: { unlocked: boolean; onWin: () => void }) {
  const [cards, setCards] = useState<MemCard[]>(() => makeShuffledDeck());
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [peeking, setPeeking] = useState(!unlocked);
  const [won, setWon] = useState(unlocked);
  const lockRef = useRef(false);

  useEffect(() => {
    if (!peeking || won) return;
    const id = window.setTimeout(() => setPeeking(false), 1050);
    return () => window.clearTimeout(id);
  }, [peeking, won]);

  const reset = () => {
    setCards(makeShuffledDeck());
    setFlipped([]);
    setMoves(0);
    setStreak(0);
    setWon(false);
    setPeeking(true);
    lockRef.current = false;
  };

  const handleFlip = (index: number) => {
    if (won || peeking || lockRef.current) return;
    if (flipped.includes(index) || cards[index]?.matched) return;

    playTone(540 + index * 22, 0.08, 0.045);
    const nextFlipped = [...flipped, index];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped;
      const ca = cards[a!];
      const cb = cards[b!];
      if (ca && cb && ca.iconId === cb.iconId) {
        const updated = cards.map((c, idx) =>
          idx === a || idx === b ? { ...c, matched: true } : c,
        );
        setCards(updated);
        setFlipped([]);
        setStreak((s) => s + 1);
        triggerHaptic("medium");
        playTone(784, 0.14, 0.055);
        if (updated.every((c) => c.matched)) {
          playGameWin();
          setWon(true);
          onWin();
        }
      } else {
        setStreak(0);
        lockRef.current = true;
        window.setTimeout(() => {
          setFlipped([]);
          lockRef.current = false;
        }, 520);
      }
    }
  };

  if (won) {
    return (
      <EmbeddedRewardCard
        src={REWARD_IMAGES.memory}
        alt={GAME_META.memory.alt}
        label={GAME_META.memory.rewardLabel}
        onReplay={reset}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#D0D5DF]">
        <span>Moves: {moves}</span>
        {peeking ? (
          <span className="text-[#FF5A68]">Memorize!</span>
        ) : streak >= 2 ? (
          <span className="text-[#36D67E]">Combo x{streak}</span>
        ) : (
          <span>Pairs: {cards.filter((c) => c.matched).length / 2}/6</span>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2.5">
        {cards.map((card, idx) => {
          const open = peeking || card.matched || flipped.includes(idx);
          const IconComp = PAIR_ICONS.find((p) => p.id === card.iconId)?.Icon ?? Gem;
          return (
            <button
              key={card.uid}
              type="button"
              data-no-sfx="true"
              onClick={() => handleFlip(idx)}
              aria-label={open ? card.iconId : "Hidden tile"}
              className={`flex h-16 items-center justify-center rounded-xl border transition-all duration-200 ${
                card.matched
                  ? "scale-[0.97] border-[#36D67E]/65 bg-[#36D67E]/20 text-[#66F0A3]"
                  : open
                    ? "border-white/75 bg-white/18 text-white shadow-[0_0_16px_rgba(255,255,255,0.16)]"
                    : "border-white/15 bg-[#07090d]/70 text-white/30 hover:border-white/45 hover:bg-white/10"
              }`}
            >
              {open ? (
                <IconComp className="size-5.5" />
              ) : (
                <Sparkles className="size-4 opacity-60" />
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={reset}
        className="w-full rounded-full border border-white/15 bg-white/5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#C6CCD8] transition hover:bg-white/10"
      >
        Shuffle Board
      </button>
    </div>
  );
}

/* 3. Pulse Sequence — Musical Synth Simon Pads */
const SIGNAL_PADS = [
  {
    id: 0,
    label: "Alpha",
    freq: 523.25,
    activeClass: "bg-[#FF4D5C] border-white text-white shadow-[0_0_26px_rgba(255,77,92,0.95)]",
  },
  {
    id: 1,
    label: "Beta",
    freq: 659.25,
    activeClass: "bg-[#36D67E] border-white text-[#06180f] shadow-[0_0_26px_rgba(54,214,126,0.95)]",
  },
  {
    id: 2,
    label: "Gamma",
    freq: 783.99,
    activeClass:
      "bg-[#F5F5F5] border-white text-[#070809] shadow-[0_0_26px_rgba(255,255,255,0.95)]",
  },
  {
    id: 3,
    label: "Delta",
    freq: 987.77,
    activeClass: "bg-[#30D1FF] border-white text-[#03141c] shadow-[0_0_26px_rgba(48,209,255,0.95)]",
  },
] as const;

function PulseSequenceGame({ unlocked, onWin }: { unlocked: boolean; onWin: () => void }) {
  const TARGET_ROUNDS = 4;

  const [status, setStatus] = useState<"idle" | "showing" | "input" | "won" | "lost">(
    unlocked ? "won" : "idle",
  );
  const [seq, setSeq] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [litPad, setLitPad] = useState<number | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  const flashPad = useCallback((padId: number, duration = 260) => {
    setLitPad(padId);
    const pad = SIGNAL_PADS[padId];
    if (pad) playTone(pad.freq, duration * 0.001, 0.065);
    const tOff = window.setTimeout(() => setLitPad(null), duration);
    timersRef.current.push(tOff);
  }, []);

  const playSequence = useCallback(
    (pattern: number[]) => {
      clearTimers();
      setStatus("showing");
      setStep(0);
      const pace = Math.max(360, 500 - pattern.length * 28);
      pattern.forEach((pad, idx) => {
        const tOn = window.setTimeout(
          () => flashPad(pad, Math.round(pace * 0.56)),
          320 + idx * pace,
        );
        timersRef.current.push(tOn);
      });
      const tEnd = window.setTimeout(() => setStatus("input"), 340 + pattern.length * pace);
      timersRef.current.push(tEnd);
    },
    [flashPad],
  );

  const start = () => {
    const first = [Math.floor(Math.random() * 4)];
    setSeq(first);
    playSequence(first);
  };

  const handlePad = (padId: number) => {
    if (status !== "input") return;
    flashPad(padId, 180);
    triggerHaptic("light");

    if (seq[step] !== padId) {
      playGameMiss();
      setStatus("lost");
      return;
    }

    const nextStep = step + 1;
    if (nextStep >= seq.length) {
      if (seq.length >= TARGET_ROUNDS) {
        playGameWin();
        setStatus("won");
        onWin();
      } else {
        const nextSeq = [...seq, Math.floor(Math.random() * 4)];
        setSeq(nextSeq);
        playSequence(nextSeq);
      }
    } else {
      setStep(nextStep);
    }
  };

  if (status === "won") {
    return (
      <EmbeddedRewardCard
        src={REWARD_IMAGES.signal}
        alt={GAME_META.signal.alt}
        label={GAME_META.signal.rewardLabel}
        onReplay={start}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#D0D5DF]">
        <span>
          Round: {seq.length}/{TARGET_ROUNDS}
        </span>
        <span>
          {status === "showing"
            ? "Listen & Watch"
            : status === "input"
              ? `Input ${step}/${seq.length}`
              : status === "lost"
                ? "Missed"
                : "Ready"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {SIGNAL_PADS.map((pad) => {
          const active = litPad === pad.id;
          return (
            <button
              key={pad.id}
              type="button"
              data-no-sfx="true"
              disabled={status !== "input"}
              onClick={() => handlePad(pad.id)}
              aria-label={pad.label}
              className={`h-20 rounded-xl border font-mono text-xs uppercase tracking-[0.16em] transition-all duration-150 ${
                active
                  ? `${pad.activeClass} scale-[0.97]`
                  : "border-white/15 bg-[#07090d]/70 text-[#A8ADB8] hover:border-white/45"
              } disabled:cursor-default`}
            >
              {pad.label}
            </button>
          );
        })}
      </div>

      {(status === "idle" || status === "lost") && (
        <button
          type="button"
          onClick={start}
          className="w-full rounded-full bg-[#F5F5F5] py-2.5 text-xs font-semibold text-[#070809] transition hover:bg-white"
        >
          {status === "lost" ? "Try Again" : "Start Sequence"}
        </button>
      )}
    </div>
  );
}

export function SecretArcadeModal() {
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [activeGame, setActiveGame] = useState<SecretGameId>("reflex");
  const [unlocked, setUnlocked] = useState<Partial<Record<SecretGameId, boolean>>>({});
  const [spots, setSpots] = useState<Spot[]>([]);

  useEffect(() => {
    setSpots(rollRandomSpots());
    try {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      window.localStorage.removeItem("iridium:secret-rewards-v1");
      window.localStorage.removeItem("iridium:minigame-rewards-v1");
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<{ game?: SecretGameId }>).detail;
      const targetGame = detail?.game;
      if (targetGame && targetGame in REWARD_IMAGES) {
        setActiveGame(targetGame);
      }
      setOpen(true);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("iridium:open-secret-game", onOpen);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("iridium:open-secret-game", onOpen);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const closeAndReshuffle = useCallback(() => {
    setOpen(false);
    // Relocate the game you just opened so it shows up somewhere else next time you scroll
    setSpots((prev) => moveSingleSpot(prev, activeGame));
  }, [activeGame]);

  const markUnlocked = useCallback((id: SecretGameId) => {
    setUnlocked((prev) => ({ ...prev, [id]: true }));
    window.dispatchEvent(new CustomEvent("iridium:scene-pulse"));
    window.dispatchEvent(
      new CustomEvent("iridium:toast", {
        detail: { message: `${GAME_META[id].title} cleared!` },
      }),
    );
  }, []);

  return (
    <>
      {/* Randomly Scattered Document-Level Hidden Game Portals (scroll to discover!) */}
      <div
        aria-label="Hidden Iridium Games portals"
        className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
      >
        {spots.map((spot) => {
          const isUnlocked = Boolean(unlocked[spot.id]);
          const meta = GAME_META[spot.id];
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => {
                setActiveGame(spot.id);
                setOpen(true);
              }}
              aria-label={`Play hidden game: ${meta.title}`}
              style={{
                top: `${spot.topPct}%`,
                [spot.side]: `${spot.edgePx}px`,
                transform: `translateY(${spot.nudgeY}px)`,
              }}
              className="ice-frost pointer-events-auto group absolute flex h-9 items-center gap-2 overflow-hidden rounded-full px-2.5 text-[#E6F2FF] opacity-75 transition-all duration-300 hover:scale-105 hover:pr-3.5 hover:text-white hover:opacity-100"
            >
              <IceFrostOverlay density="subtle" />
              <Gamepad2
                className={`relative z-10 size-4 shrink-0 ${
                  isUnlocked ? "text-emerald-300" : "text-[#FF4D5C]"
                }`}
              />
              <span className="relative z-10 max-w-0 overflow-hidden whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.14em] transition-all duration-300 group-hover:max-w-[150px]">
                {isUnlocked ? `${meta.title} ✓` : meta.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Single-Game Modal (no unified hub — each scattered portal opens its own game) */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="iridium-games-backdrop"
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={closeAndReshuffle}
            className="fixed inset-0 z-[92] flex items-center justify-center bg-[#04060a]/78 p-4 backdrop-blur-xl"
          >
            <motion.div
              key="iridium-games-card"
              role="dialog"
              aria-modal="true"
              aria-label={`Iridium Games — ${GAME_META[activeGame].title}`}
              onClick={(e) => e.stopPropagation()}
              initial={
                prefersReduced ? false : { opacity: 0, scale: 0.9, y: 20, filter: "blur(10px)" }
              }
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.94, y: 12, filter: "blur(8px)" }
              }
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="ice-frost relative w-full max-w-lg overflow-hidden rounded-[26px] p-5 sm:p-6"
            >
              <IceFrostOverlay />

              <div className="relative z-10 flex items-center justify-between border-b border-sky-200/20 pb-3">
                <div className="flex items-center gap-2">
                  <Gamepad2 className="size-4 text-[#FF4D5C]" />
                  <span className="font-display text-sm font-bold tracking-[0.16em] text-white">
                    IRIDIUM GAMES · {GAME_META[activeGame].title.toUpperCase()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={closeAndReshuffle}
                  aria-label="Close game"
                  className="flex size-7 items-center justify-center rounded-lg border border-sky-200/25 bg-white/10 text-sky-100 transition hover:bg-white/20 hover:text-white"
                >
                  <X className="size-3.5" />
                </button>
              </div>

              <div className="relative z-10 mt-4">
                <p className="mb-3 text-xs text-sky-100/80">{GAME_META[activeGame].subtitle}</p>
                {activeGame === "reflex" && (
                  <CoreReflexGame
                    key="reflex"
                    unlocked={Boolean(unlocked.reflex)}
                    onWin={() => markUnlocked("reflex")}
                  />
                )}
                {activeGame === "memory" && (
                  <VectorMatchGame
                    key="memory"
                    unlocked={Boolean(unlocked.memory)}
                    onWin={() => markUnlocked("memory")}
                  />
                )}
                {activeGame === "signal" && (
                  <PulseSequenceGame
                    key="signal"
                    unlocked={Boolean(unlocked.signal)}
                    onWin={() => markUnlocked("signal")}
                  />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
