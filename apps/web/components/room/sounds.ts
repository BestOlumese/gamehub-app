// Tiny generated sounds (no audio files). Created on first use; browsers only let audio
// start after a tap, and by the time a game is running the player has tapped Start or Join.
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

type Tone = {
  f: number;
  at?: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
  to?: number;
};

function tones(list: Tone[]) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime;
  for (const { f, at = 0, dur, type = "sine", gain = 0.12, to } of list) {
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t0 + at);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + at + dur);
    g.gain.setValueAtTime(0.0001, t0 + at);
    g.gain.exponentialRampToValueAtTime(gain, t0 + at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
    osc.connect(g).connect(a.destination);
    osc.start(t0 + at);
    osc.stop(t0 + at + dur + 0.02);
  }
}

export const sfx = {
  /** Football: a short rising "goal" fanfare (no audio files). */
  goal: () =>
    tones([
      { f: 392, dur: 0.14, type: "triangle", gain: 0.12 },
      { f: 523, at: 0.12, dur: 0.14, type: "triangle", gain: 0.12 },
      { f: 659, at: 0.24, dur: 0.3, type: "triangle", gain: 0.14 },
    ]),
  play: () => tones([{ f: 320, dur: 0.07, type: "triangle", gain: 0.16, to: 180 }]),
  market: () => tones([{ f: 900, dur: 0.12, type: "sine", gain: 0.06, to: 400 }]),
  turn: () =>
    tones([
      { f: 660, dur: 0.12, gain: 0.1 },
      { f: 880, at: 0.1, dur: 0.16, gain: 0.1 },
    ]),
  penalty: () =>
    tones([
      { f: 180, dur: 0.16, type: "square", gain: 0.05 },
      { f: 140, at: 0.14, dur: 0.2, type: "square", gain: 0.05 },
    ]),
  special: () =>
    tones([
      { f: 520, dur: 0.08, type: "triangle" },
      { f: 780, at: 0.07, dur: 0.12, type: "triangle" },
    ]),
  lastCard: () => tones([{ f: 988, dur: 0.25, gain: 0.1 }]),
  dice: () =>
    tones(
      [0, 0.07, 0.15, 0.24, 0.34].map((at, i) => ({
        f: 220 + i * 37,
        at,
        dur: 0.05,
        type: "square" as const,
        gain: 0.04,
      })),
    ),
  /** An emote with no voice clip yet. */
  pop: () => tones([{ f: 520, dur: 0.08, type: "sine", gain: 0.08, to: 780 }]),
  hop: () => tones([{ f: 600, dur: 0.04, type: "triangle", gain: 0.05 }]),
  capture: () =>
    tones([
      { f: 520, dur: 0.1, type: "square", gain: 0.06, to: 160 },
      { f: 200, at: 0.1, dur: 0.18, type: "triangle", gain: 0.08 },
    ]),
  ladder: () =>
    tones(
      [440, 554, 659, 880].map((f, i) => ({
        f,
        at: i * 0.08,
        dur: 0.12,
        type: "triangle" as const,
        gain: 0.08,
      })),
    ),
  snake: () => tones([{ f: 700, dur: 0.6, type: "sawtooth", gain: 0.04, to: 140 }]),
  // Chess: a wooden "tock" for a move, sharper for a capture.
  move: () => tones([{ f: 180, dur: 0.06, type: "triangle", gain: 0.2, to: 120 }]),
  take: () =>
    tones([
      { f: 260, dur: 0.05, type: "square", gain: 0.06, to: 140 },
      { f: 150, at: 0.04, dur: 0.08, type: "triangle", gain: 0.16 },
    ]),
  castle: () =>
    tones([
      { f: 180, dur: 0.05, type: "triangle", gain: 0.18, to: 120 },
      { f: 200, at: 0.09, dur: 0.05, type: "triangle", gain: 0.18, to: 130 },
    ]),
  check: () =>
    tones([
      { f: 740, dur: 0.09, type: "triangle", gain: 0.08 },
      { f: 988, at: 0.08, dur: 0.14, type: "triangle", gain: 0.08 },
    ]),
  tick: () => tones([{ f: 1400, dur: 0.03, type: "square", gain: 0.03 }]),
  draw: () =>
    tones([
      { f: 523, dur: 0.18, gain: 0.08 },
      { f: 523, at: 0.2, dur: 0.22, gain: 0.08 },
    ]),
  win: () =>
    tones([523, 659, 784, 1047].map((f, i) => ({ f, at: i * 0.11, dur: 0.22, gain: 0.1 }))),
  // Naija Plots 2.5D accents: short synthesized tones (zero audio files).
  siren: () =>
    tones([
      { f: 680, dur: 0.14, type: "triangle", gain: 0.08, to: 960 },
      { f: 960, at: 0.14, dur: 0.15, type: "triangle", gain: 0.08, to: 640 },
      { f: 680, at: 0.29, dur: 0.16, type: "triangle", gain: 0.07, to: 920 },
    ]),
  cash: () =>
    tones([
      { f: 1047, dur: 0.07, type: "sine", gain: 0.09 },
      { f: 1568, at: 0.06, dur: 0.18, type: "triangle", gain: 0.1 },
    ]),
  build: () =>
    tones([
      { f: 150, dur: 0.06, type: "triangle", gain: 0.18, to: 95 },
      { f: 540, at: 0.05, dur: 0.09, type: "triangle", gain: 0.09, to: 720 },
    ]),
  gavel: () =>
    tones([
      { f: 240, dur: 0.045, type: "triangle", gain: 0.16, to: 140 },
      { f: 250, at: 0.09, dur: 0.055, type: "triangle", gain: 0.14, to: 130 },
    ]),
  swoosh: () => tones([{ f: 280, dur: 0.22, type: "sine", gain: 0.09, to: 840 }]),
  cardFlip: () => tones([{ f: 820, dur: 0.045, type: "triangle", gain: 0.06, to: 420 }]),
  // Sabi trivia studio cues (zero audio files).
  quizCorrect: () =>
    tones([
      { f: 523, dur: 0.09, type: "triangle", gain: 0.11 },
      { f: 659, at: 0.08, dur: 0.1, type: "triangle", gain: 0.11 },
      { f: 784, at: 0.16, dur: 0.18, type: "triangle", gain: 0.12 },
    ]),
  quizWrong: () =>
    tones([
      { f: 210, dur: 0.14, type: "sawtooth", gain: 0.045, to: 155 },
      { f: 165, at: 0.12, dur: 0.18, type: "sawtooth", gain: 0.04, to: 120 },
    ]),
  quizClose: () =>
    tones([
      { f: 440, dur: 0.07, type: "sine", gain: 0.08 },
      { f: 494, at: 0.07, dur: 0.09, type: "sine", gain: 0.08 },
    ]),
  quizSteal: () =>
    tones([
      { f: 587, dur: 0.07, type: "triangle", gain: 0.12 },
      { f: 880, at: 0.06, dur: 0.16, type: "triangle", gain: 0.12 },
    ]),
  quizStreak: () =>
    tones(
      [523, 659, 784, 1047].map((f, i) => ({
        f,
        at: i * 0.06,
        dur: 0.14,
        type: "triangle" as const,
        gain: 0.1,
      })),
    ),
  // Jackpot card-table & table-slam cues (zero audio files).
  cardPass: () => tones([{ f: 420, dur: 0.055, type: "triangle", gain: 0.09, to: 260 }]),
  tellTap: () => tones([{ f: 680, dur: 0.05, type: "sine", gain: 0.05, to: 860 }]),
  jackpotWin: () =>
    tones([
      { f: 523, dur: 0.1, type: "triangle", gain: 0.13 },
      { f: 659, at: 0.08, dur: 0.11, type: "triangle", gain: 0.13 },
      { f: 784, at: 0.16, dur: 0.12, type: "triangle", gain: 0.13 },
      { f: 1047, at: 0.25, dur: 0.28, type: "triangle", gain: 0.15 },
    ]),
  doubleJackpot: () =>
    tones([
      { f: 523, dur: 0.08, type: "triangle", gain: 0.13 },
      { f: 659, at: 0.07, dur: 0.09, type: "triangle", gain: 0.13 },
      { f: 784, at: 0.14, dur: 0.1, type: "triangle", gain: 0.14 },
      { f: 1047, at: 0.22, dur: 0.14, type: "triangle", gain: 0.15 },
      { f: 1318, at: 0.34, dur: 0.32, type: "triangle", gain: 0.16 },
    ]),
  suspectSlam: () =>
    tones([
      { f: 150, dur: 0.07, type: "triangle", gain: 0.22, to: 80 },
      { f: 540, at: 0.05, dur: 0.12, type: "square", gain: 0.05, to: 720 },
    ]),
  caughtAlarm: () =>
    tones([
      { f: 880, dur: 0.11, type: "triangle", gain: 0.11, to: 660 },
      { f: 660, at: 0.11, dur: 0.14, type: "triangle", gain: 0.11, to: 440 },
    ]),
  falseAlarm: () =>
    tones([
      { f: 220, dur: 0.15, type: "sawtooth", gain: 0.045, to: 150 },
      { f: 165, at: 0.14, dur: 0.22, type: "sawtooth", gain: 0.04, to: 110 },
    ]),
  // Master & Scum table cues (zero audio files).
  scumPlay: () => tones([{ f: 360, dur: 0.06, type: "triangle", gain: 0.13, to: 220 }]),
  scumPass: () => tones([{ f: 240, dur: 0.06, type: "sine", gain: 0.06, to: 180 }]),
  scumBurn: () =>
    tones([
      { f: 440, dur: 0.07, type: "triangle", gain: 0.12, to: 660 },
      { f: 660, at: 0.06, dur: 0.14, type: "triangle", gain: 0.12, to: 880 },
    ]),
  scumBomb: () =>
    tones([
      { f: 160, dur: 0.09, type: "triangle", gain: 0.22, to: 75 },
      { f: 520, at: 0.06, dur: 0.16, type: "triangle", gain: 0.13, to: 988 },
    ]),
  scumRevolution: () =>
    tones([
      { f: 880, dur: 0.1, type: "triangle", gain: 0.11, to: 440 },
      { f: 440, at: 0.09, dur: 0.14, type: "triangle", gain: 0.12, to: 880 },
    ]),
  scumTax: () =>
    tones([
      { f: 587, dur: 0.07, type: "sine", gain: 0.09 },
      { f: 784, at: 0.07, dur: 0.12, type: "sine", gain: 0.09 },
    ]),
  // Paper Bingo biro-strike & schoolyard cues (zero audio files).
  bingoCall: () => tones([{ f: 520, dur: 0.055, type: "triangle", gain: 0.09, to: 340 }]),
  bingoReady: () => tones([{ f: 620, dur: 0.07, type: "sine", gain: 0.08, to: 780 }]),
  bingoLine: () =>
    tones([
      { f: 587, dur: 0.08, type: "triangle", gain: 0.12 },
      { f: 880, at: 0.07, dur: 0.15, type: "triangle", gain: 0.13 },
    ]),
  bingoDouble: () =>
    tones([
      { f: 587, dur: 0.07, type: "triangle", gain: 0.13 },
      { f: 740, at: 0.06, dur: 0.08, type: "triangle", gain: 0.13 },
      { f: 1175, at: 0.12, dur: 0.22, type: "triangle", gain: 0.15 },
    ]),
  bingoShout: () =>
    tones([
      { f: 523, dur: 0.09, type: "triangle", gain: 0.14 },
      { f: 659, at: 0.08, dur: 0.1, type: "triangle", gain: 0.14 },
      { f: 784, at: 0.16, dur: 0.11, type: "triangle", gain: 0.14 },
      { f: 1047, at: 0.24, dur: 0.3, type: "triangle", gain: 0.16 },
    ]),
  // The Mole: footsteps, task chime, knock-out thud, sabotage siren, meeting bell, eject reveal.
  moleStep: () => tones([{ f: 240, dur: 0.045, type: "triangle", gain: 0.07, to: 170 }]),
  moleTask: () =>
    tones([
      { f: 587, dur: 0.08, type: "triangle", gain: 0.11 },
      { f: 880, at: 0.07, dur: 0.14, type: "triangle", gain: 0.12 },
    ]),
  moleKill: () =>
    tones([
      { f: 165, dur: 0.1, type: "sawtooth", gain: 0.08, to: 72 },
      { f: 110, at: 0.08, dur: 0.18, type: "triangle", gain: 0.14, to: 58 },
    ]),
  moleAlarm: () =>
    tones([
      { f: 620, dur: 0.12, type: "triangle", gain: 0.09, to: 880 },
      { f: 880, at: 0.12, dur: 0.12, type: "triangle", gain: 0.09, to: 580 },
      { f: 620, at: 0.25, dur: 0.14, type: "triangle", gain: 0.08, to: 880 },
    ]),
  moleMeeting: () =>
    tones([
      { f: 784, dur: 0.1, type: "triangle", gain: 0.14 },
      { f: 523, at: 0.09, dur: 0.14, type: "triangle", gain: 0.14 },
      { f: 784, at: 0.22, dur: 0.22, type: "triangle", gain: 0.14 },
    ]),
  moleEject: () =>
    tones([
      { f: 392, dur: 0.14, type: "triangle", gain: 0.11, to: 262 },
      { f: 262, at: 0.15, dur: 0.24, type: "sine", gain: 0.11, to: 196 },
    ]),
};
