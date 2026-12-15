export type SoundCue =
  | "tap"
  | "deal"
  | "hint"
  | "reveal"
  | "warning"
  | "time-up"
  | "shuffle"
  | "complete";

export type ScheduledAudio = { stop: (when?: number) => void };
type Timbre = keyof typeof tones;
type Note = readonly [
  offset: number,
  pitch: number,
  duration: number,
  gain: number,
  timbre?: Timbre,
];

const scores: Record<SoundCue, readonly Note[]> = {
  tap: [[0, 76, 0.105, 0.046, "tick"]],
  deal: [
    [0, 64, 0.16, 0.045],
    [0.064, 72, 0.24, 0.052],
  ],
  hint: [
    [0, 74, 0.34, 0.048],
    [0.135, 79, 0.45, 0.054, "bell"],
  ],
  reveal: [
    [0, 60, 0.55, 0.05, "bass"],
    [0.04, 67, 0.38, 0.04],
    [0.086, 72, 0.45, 0.044],
    [0.15, 76, 0.49, 0.043],
    [0.24, 79, 0.65, 0.043, "bell"],
  ],
  warning: [[0, 79, 0.1, 0.056, "tick"]],
  "time-up": [
    [0, 79, 0.34, 0.051, "bell"],
    [0.2, 72, 0.52, 0.047, "bell"],
  ],
  shuffle: [
    [0, 67, 0.1, 0.039, "tick"],
    [0.05, 72, 0.13, 0.039, "tick"],
    [0.1, 76, 0.16, 0.042, "tick"],
    [0.15, 79, 0.25, 0.044],
  ],
  complete: [
    [0, 60, 0.36, 0.042, "bass"],
    [0, 72, 0.22, 0.05],
    [0.135, 76, 0.27, 0.053],
    [0.28, 79, 0.34, 0.051],
    [0.49, 77, 0.31, 0.038],
    [0.61, 79, 0.28, 0.038],
    [0.77, 60, 0.72, 0.043, "bass"],
    [0.8, 76, 0.72, 0.027],
    [0.84, 79, 0.72, 0.028],
    [0.88, 84, 0.88, 0.033, "bell"],
  ],
};

const beat = 0.625;
const chords = [
  [48, 64, 67],
  [45, 60, 64],
  [41, 60, 65],
  [43, 62, 67],
] as const;
const melodies = [
  [
    [72, 76, 74],
    [72, 69],
    [67, 69, 72],
    [74, 67],
  ],
  [
    [76, 74, 72],
    [69, 64],
    [65, 67, 69],
    [74, 72, 67],
  ],
  [
    [67, 72, 76],
    [72, 69],
    [69, 72, 77],
    [74, 71],
  ],
  [
    [72, 67],
    [69, 72, 76],
    [72, 69],
    [67, 74, 71],
  ],
] as const;
const barsPerPhrase = chords.length * 2;
export const MUSIC_PHRASE_SECONDS = barsPerPhrase * 4 * beat;

const tones = {
  mallet: { overtone: 4.02, amount: 0.13, attack: 0.006 },
  bell: { overtone: 2.01, amount: 0.23, attack: 0.01 },
  bass: { overtone: 2, amount: 0.31, attack: 0.025 },
  felt: { overtone: 2.007, amount: 0.15, attack: 0.095 },
  tick: { overtone: 3.2, amount: 0.28, attack: 0.003 },
};

function scheduleNotes(
  context: BaseAudioContext,
  destination: AudioNode,
  notes: readonly Note[],
  when: number,
  volume: number,
): ScheduledAudio {
  const safeVolume = Number.isFinite(volume)
    ? Math.min(1, Math.max(0, volume))
    : 0;
  if (safeVolume === 0) return { stop() {} };
  const voices = new Set<OscillatorNode>();
  const output = context.createGain();
  output.connect(destination);
  const start = Number.isFinite(when)
    ? Math.max(context.currentTime, when)
    : context.currentTime;
  for (const [offset, pitch, duration, gain, kind = "mallet"] of notes) {
    const at = start + offset;
    const tone = tones[kind];
    const frequency = 440 * 2 ** ((pitch - 69) / 12);
    for (const overtone of [false, true]) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const hz = frequency * (overtone ? tone.overtone : 1);
      const peak = gain * safeVolume * (overtone ? tone.amount : 1);
      const length = duration * (overtone ? 0.44 : 1);
      if (kind === "bass" && overtone) oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(hz, at);
      if (kind === "tick") {
        oscillator.frequency.exponentialRampToValueAtTime(
          hz * 0.77,
          at + length * 0.52,
        );
      }
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(peak, at + tone.attack);
      envelope.gain.exponentialRampToValueAtTime(
        peak * (kind === "felt" ? 0.58 : 0.25),
        at + length * (kind === "felt" ? 0.61 : 0.36),
      );
      envelope.gain.exponentialRampToValueAtTime(peak * 0.002, at + length);
      envelope.gain.linearRampToValueAtTime(0, at + length + 0.012);
      oscillator.connect(envelope);
      envelope.connect(output);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
        voices.delete(oscillator);
        if (voices.size === 0) output.disconnect();
      };
      oscillator.start(at);
      oscillator.stop(at + length + 0.015);
      voices.add(oscillator);
    }
  }
  let stopped = false;
  return {
    stop(when = context.currentTime) {
      if (stopped || !voices.size) return;
      stopped = true;
      // Cancelling a future envelope can restore unity gain just before its attack.
      output.gain.setTargetAtTime(0, when, 0.0025);
      for (const oscillator of voices) oscillator.stop(when + 0.015);
    },
  };
}

export function scheduleCue(
  context: BaseAudioContext,
  destination: AudioNode,
  cue: SoundCue,
  when = context.currentTime,
  volume = 1,
): ScheduledAudio {
  return scheduleNotes(context, destination, scores[cue], when, volume);
}

export function scheduleMusicPhrase(
  context: BaseAudioContext,
  destination: AudioNode,
  when = context.currentTime,
  phrase = 0,
  volume = 1,
): ScheduledAudio {
  const notes: Note[] = [];
  for (let bar = 0; bar < barsPerPhrase; bar++) {
    const [root, lower, upper] = chords[bar % chords.length];
    const at = bar * beat * 4;
    const line = melodies[(phrase * 2 + Math.floor(bar / 4)) % melodies.length];
    const melody = line[bar % 4];
    notes.push(
      [at, root, 1.35, 0.014, "bass"],
      [at + beat * 0.5, lower, 1.98, 0.0058, "felt"],
      [at + beat * 0.53, upper, 1.96, 0.0048, "felt"],
      [at + beat * 2, root + 7, 0.87, 0.009, "bass"],
    );
    if (bar % 2 === 0) notes.push([at + beat * 3.25, upper, 0.38, 0.0065]);
    const offsets = melody.length === 3 ? [0, 1.55, 2.5] : [0.5, 2];
    melody.forEach((pitch, index) =>
      notes.push([
        at + beat * offsets[index],
        pitch,
        index === 0 ? 0.83 : 0.6,
        index === 0 ? 0.012 : 0.0095,
        index === 2 ? "bell" : "mallet",
      ]),
    );
  }
  return scheduleNotes(context, destination, notes, when, volume);
}
