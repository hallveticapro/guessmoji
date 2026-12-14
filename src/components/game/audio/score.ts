export type SoundCue =
  | "tap"
  | "deal"
  | "hint"
  | "reveal"
  | "warning"
  | "time-up"
  | "shuffle"
  | "complete";

export type ScheduledAudio = { stop: () => void };
type Note = readonly [
  offset: number,
  pitch: number,
  duration: number,
  gain: number,
];

const scores: Record<SoundCue, readonly Note[]> = {
  tap: [[0, 76, 0.1, 0.055]],
  deal: [
    [0, 67, 0.12, 0.06],
    [0.055, 74, 0.18, 0.065],
  ],
  hint: [
    [0, 76, 0.24, 0.065],
    [0.12, 79, 0.34, 0.07],
  ],
  reveal: [
    [0, 60, 0.52, 0.075],
    [0.035, 67, 0.48, 0.065],
    [0.07, 72, 0.5, 0.075],
    [0.14, 76, 0.56, 0.065],
    [0.22, 79, 0.6, 0.07],
  ],
  warning: [[0, 72, 0.14, 0.045]],
  "time-up": [
    [0, 72, 0.3, 0.065],
    [0.18, 67, 0.46, 0.06],
  ],
  shuffle: [
    [0, 67, 0.12, 0.045],
    [0.05, 72, 0.12, 0.045],
    [0.1, 76, 0.12, 0.045],
    [0.15, 79, 0.22, 0.06],
  ],
  complete: [
    [0, 60, 0.3, 0.065],
    [0, 72, 0.24, 0.075],
    [0.16, 76, 0.28, 0.075],
    [0.32, 79, 0.34, 0.075],
    [0.53, 65, 0.65, 0.06],
    [0.53, 77, 0.65, 0.065],
    [0.7, 67, 0.9, 0.055],
    [0.7, 72, 0.9, 0.07],
    [0.7, 79, 0.9, 0.055],
    [0.7, 84, 0.9, 0.055],
  ],
};

export const MUSIC_PHRASE_SECONDS = 20;

function scheduleNotes(
  context: BaseAudioContext,
  destination: AudioNode,
  notes: readonly Note[],
  when: number,
  volume: number,
): ScheduledAudio {
  const voices: { oscillator: OscillatorNode; envelope: GainNode }[] = [];
  const safeVolume = Number.isFinite(volume)
    ? Math.min(1, Math.max(0, volume))
    : 0;
  if (safeVolume === 0) return { stop() {} };
  const start = Number.isFinite(when)
    ? Math.max(context.currentTime, when)
    : context.currentTime;
  for (const [offset, pitch, duration, gain] of notes) {
    for (const [multiple, level, type] of [
      [1, 1, "triangle"],
      [2, 0.14, "sine"],
    ] as const) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const at = start + offset;
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(
        440 * 2 ** ((pitch - 69) / 12) * multiple,
        at,
      );
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(
        gain * level * safeVolume,
        at + 0.007,
      );
      envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      envelope.gain.linearRampToValueAtTime(0, at + duration + 0.02);
      oscillator.connect(envelope);
      envelope.connect(destination);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(at);
      oscillator.stop(at + duration + 0.025);
      voices.push({ oscillator, envelope });
    }
  }
  let stopped = false;
  return {
    stop() {
      if (stopped) return;
      stopped = true;
      for (const { oscillator, envelope } of voices) {
        const now = context.currentTime;
        envelope.gain.cancelScheduledValues(now);
        envelope.gain.setTargetAtTime(0, now, 0.003);
        try {
          oscillator.stop(now + 0.015);
        } catch {
          oscillator.disconnect();
          envelope.disconnect();
        }
      }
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
  const beat = 0.625;
  const roots = [48, 53, 57, 55, 48, 53, 50, 55];
  const melodies = [
    [76, 79, 74],
    [77, 81, 76],
    [79, 84, 81],
    [74, 79, 76],
  ];
  const notes: Note[] = [];
  for (let bar = 0; bar < roots.length; bar += 1) {
    const at = bar * beat * 4;
    const root = roots[bar];
    const melody = melodies[(bar + phrase) % melodies.length];
    notes.push([at, root, 1.1, 0.018], [at + beat * 2, root + 7, 0.85, 0.012]);
    notes.push(
      [at + beat, root + (root === 57 || root === 50 ? 15 : 16), 0.8, 0.012],
      [at + beat * 3, root + 19, 0.8, 0.01],
    );
    melody.forEach((pitch, index) =>
      notes.push([
        at + beat * (index + (phrase % 2 ? 0.5 : 0)),
        pitch,
        0.4 + index * 0.08,
        0.013,
      ]),
    );
  }
  return scheduleNotes(context, destination, notes, when, volume);
}
