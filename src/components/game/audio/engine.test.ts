import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AUDIO_SETTINGS_KEY,
  DEFAULT_AUDIO_SETTINGS,
  GameAudio,
  normalizeAudioSettings,
  readAudioSettings,
  saveAudioSettings,
} from "./engine";
import {
  MUSIC_PHRASE_SECONDS,
  scheduleCue,
  scheduleMusicPhrase,
  type SoundCue,
} from "./score";

function fakeAudio(state: AudioContextState = "running") {
  const params: { events: { type: string; value: number; at: number }[] }[] =
    [];
  const oscillators: {
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
    onended?: () => void;
  }[] = [];
  const gains: {
    gain: ReturnType<typeof param>;
    disconnect: ReturnType<typeof vi.fn>;
  }[] = [];
  function param() {
    const events: { type: string; value: number; at: number }[] = [];
    const object = {
      events,
      setValueAtTime(value: number, at: number) {
        events.push({ type: "set", value, at });
      },
      linearRampToValueAtTime(value: number, at: number) {
        events.push({ type: "linear", value, at });
      },
      exponentialRampToValueAtTime(value: number, at: number) {
        events.push({ type: "exponential", value, at });
      },
      setTargetAtTime(value: number, at: number) {
        events.push({ type: "target", value, at });
      },
      cancelScheduledValues: vi.fn(),
    };
    params.push(object);
    return object;
  }
  const context = {
    currentTime: 0,
    state,
    destination: {},
    createGain: vi.fn(() => {
      const gain = { gain: param(), connect: vi.fn(), disconnect: vi.fn() };
      gains.push(gain);
      return gain;
    }),
    createOscillator: vi.fn(() => {
      const oscillator = {
        type: "sine",
        frequency: param(),
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: undefined as (() => void) | undefined,
      };
      oscillators.push(oscillator);
      return oscillator;
    }),
    resume: vi.fn(async () => {
      await Promise.resolve();
      if (context.state !== "closed") context.state = "running";
    }),
    close: vi.fn(async () => {
      context.state = "closed";
    }),
  };
  return {
    context: context as unknown as AudioContext,
    original: context,
    oscillators,
    params,
    gains,
  };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function memoryStorage(raw: string | null = null) {
  return {
    getItem: vi.fn(() => raw),
    setItem: vi.fn((_key: string, value: string) => {
      raw = value;
    }),
  };
}

const enabled = { effects: true, music: false, volume: 0.45 };

describe("audio preferences", () => {
  it("starts silent and restores only valid bounded values", () => {
    expect(readAudioSettings()).toEqual({
      effects: false,
      music: false,
      volume: 0.45,
    });
    const storage = memoryStorage(
      JSON.stringify({ version: 1, effects: true, music: "true", volume: 4 }),
    );
    expect(readAudioSettings(storage)).toEqual({
      effects: true,
      music: false,
      volume: 1,
    });
    expect(normalizeAudioSettings({ volume: -4 })).toEqual({
      ...DEFAULT_AUDIO_SETTINGS,
      volume: 0,
    });
    expect(normalizeAudioSettings({ volume: Number.NaN })).toEqual(
      DEFAULT_AUDIO_SETTINGS,
    );
  });

  it("retains a valid pre-mute volume only while muted", () => {
    const storage = memoryStorage();
    const muted = { ...enabled, volume: 0, restoreVolume: 0.32 };
    saveAudioSettings(muted, storage);
    expect(readAudioSettings(storage)).toEqual(muted);
    expect(normalizeAudioSettings({ ...muted, volume: 0.62 })).toEqual({
      ...enabled,
      volume: 0.62,
    });
    for (const restoreVolume of [0, -1, 2, NaN, Infinity, "0.1", null]) {
      expect(normalizeAudioSettings({ ...muted, restoreVolume })).toEqual({
        ...enabled,
        volume: 0,
      });
    }
  });

  it.each([
    "broken",
    "null",
    "[]",
    '{"version":2,"effects":true}',
    '{"effects":true}',
  ])("preserves unsupported or corrupt preference data %s", (raw) => {
    const storage = memoryStorage(raw);
    expect(readAudioSettings(storage)).toEqual(DEFAULT_AUDIO_SETTINGS);
    saveAudioSettings(enabled, storage);
    expect(storage.getItem()).toBe(raw);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("round trips settings and tolerates denied reads and writes", () => {
    const storage = memoryStorage();
    saveAudioSettings(enabled, storage);
    expect(storage.setItem).toHaveBeenCalledWith(
      AUDIO_SETTINGS_KEY,
      expect.any(String),
    );
    expect(readAudioSettings(storage)).toEqual(enabled);
    const denied = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(readAudioSettings(denied)).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(() => saveAudioSettings(enabled, denied)).not.toThrow();
    expect(() =>
      saveAudioSettings(enabled, {
        getItem: () => null,
        setItem: denied.setItem,
      }),
    ).not.toThrow();
  });
});

describe("game audio lifecycle", () => {
  it("does not create an audio context before the host enables audio and activates it", () => {
    const fake = fakeAudio();
    const factory = vi.fn(() => fake.context);
    const game = new GameAudio(factory);
    game.play("reveal");
    game.activate();
    expect(factory).not.toHaveBeenCalled();
    game.configure(enabled);
    game.play("reveal");
    expect(factory).not.toHaveBeenCalled();
    game.activate();
    game.play("reveal");
    expect(
      fake.oscillators.some((voice) => voice.start.mock.calls.length > 0),
    ).toBe(true);
    game.dispose();
  });

  it("plays the first cue after a suspended context resumes", async () => {
    const fake = fakeAudio("suspended");
    const game = new GameAudio(() => fake.context);
    game.configure(enabled);
    game.activate();
    game.play("deal");
    expect(fake.oscillators).toHaveLength(0);
    await Promise.resolve();
    await Promise.resolve();
    expect(fake.oscillators.length).toBeGreaterThan(0);
    expect(fake.original.resume).toHaveBeenCalledOnce();
    game.dispose();
  });

  it("cancels a pending first cue if the host mutes before resume finishes", async () => {
    const fake = fakeAudio("suspended");
    const game = new GameAudio(() => fake.context);
    game.configure(enabled);
    game.activate();
    game.play("complete");
    game.configure({ ...enabled, effects: false });
    await Promise.resolve();
    expect(fake.oscillators).toHaveLength(0);
    game.dispose();
  });

  it("does not play a stale cue after muting and unmuting during a browser resume", async () => {
    const fake = fakeAudio("suspended");
    const game = new GameAudio(() => fake.context);
    game.configure(enabled);
    game.activate();
    game.play("complete");
    game.configure({ ...enabled, volume: 0 });
    game.configure(enabled);
    await Promise.resolve();
    await Promise.resolve();
    expect(fake.oscillators).toHaveLength(0);
    game.play("tap");
    expect(fake.oscillators.length).toBeGreaterThan(0);
    game.dispose();
  });

  it("releases all effect voices on mute, without a cleanup timer", () => {
    const fake = fakeAudio();
    const game = new GameAudio(() => fake.context);
    game.configure(enabled);
    game.activate();
    game.play("complete");
    expect(vi.getTimerCount()).toBe(0);
    game.configure({ ...enabled, volume: 0 });
    expect(fake.oscillators.every((o) => o.stop.mock.calls.length === 2)).toBe(
      true,
    );
    game.dispose();
  });

  it("cancels older effects when new feedback arrives and releases nodes when notes end", () => {
    const fake = fakeAudio();
    const game = new GameAudio(() => fake.context);
    game.configure(enabled);
    game.activate();
    game.play("complete");
    const old = [...fake.oscillators];
    game.play("deal");
    expect(
      old.every((voice) =>
        voice.stop.mock.calls.some(([when]) => when === 0.015),
      ),
    ).toBe(true);
    for (const voice of old) voice.onended?.();
    expect(old.every((voice) => voice.disconnect.mock.calls.length > 0)).toBe(
      true,
    );
    game.dispose();
  });

  it("immediately silences effects and music on pause or hidden document and restarts music only when visible", () => {
    const fake = fakeAudio();
    const game = new GameAudio(() => fake.context);
    game.configure({ ...enabled, music: true });
    game.activate();
    game.play("hint");
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    game.setPaused(true);
    expect(vi.getTimerCount()).toBe(0);
    const count = fake.oscillators.length;
    game.play("reveal");
    vi.advanceTimersByTime(60000);
    expect(fake.oscillators).toHaveLength(count);
    game.setHidden(true);
    game.setPaused(false);
    expect(vi.getTimerCount()).toBe(0);
    game.setHidden(false);
    expect(vi.getTimerCount()).toBe(1);
    expect(fake.oscillators.length).toBeGreaterThan(count);
    game.dispose();
    expect(vi.getTimerCount()).toBe(0);
    expect(fake.original.close).toHaveBeenCalledOnce();
  });

  it("continues the background phrase without creating duplicate loops and stops it when disabled", () => {
    const fake = fakeAudio();
    const game = new GameAudio(() => fake.context);
    game.configure({ ...enabled, music: true });
    game.activate();
    const count = fake.oscillators.length;
    game.activate();
    game.configure({ ...enabled, music: true });
    expect(fake.oscillators).toHaveLength(count);
    fake.original.currentTime += MUSIC_PHRASE_SECONDS;
    vi.advanceTimersByTime(MUSIC_PHRASE_SECONDS * 1000);
    expect(fake.oscillators.length).toBeGreaterThan(count);
    game.configure({ ...enabled, music: false });
    expect(vi.getTimerCount()).toBe(0);
    game.dispose();
  });

  it("cancels queued playback and future music when disposed during resume", async () => {
    const fake = fakeAudio("suspended");
    const game = new GameAudio(() => fake.context);
    game.configure({ ...enabled, music: true });
    game.activate();
    game.play("reveal");
    game.dispose();
    game.dispose();
    await Promise.resolve();
    vi.advanceTimersByTime(100000);
    expect(fake.oscillators).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(fake.original.close).toHaveBeenCalledOnce();
  });

  it("tolerates missing audio support, rejected activation and a throwing constructor", async () => {
    for (const factory of [
      () => null,
      () => {
        throw new Error("unsupported");
      },
    ]) {
      const game = new GameAudio(factory);
      game.configure(enabled);
      expect(() => {
        game.activate();
        game.play("deal");
        game.dispose();
      }).not.toThrow();
    }
    const fake = fakeAudio("suspended");
    fake.original.resume.mockRejectedValueOnce(new Error("gesture required"));
    const game = new GameAudio(() => fake.context);
    game.configure(enabled);
    game.activate();
    game.play("deal");
    await Promise.resolve();
    await Promise.resolve();
    expect(fake.oscillators).toHaveLength(0);
    game.activate();
    game.play("deal");
    await Promise.resolve();
    await Promise.resolve();
    expect(fake.oscillators.length).toBeGreaterThan(0);
    game.dispose();
  });
});

describe("offline score scheduling", () => {
  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "keeps a muted or invalid offline volume silent %s",
    (volume) => {
      const fake = fakeAudio();
      scheduleCue(
        fake.context,
        fake.context.destination,
        "complete",
        0,
        volume,
      ).stop();
      scheduleMusicPhrase(
        fake.context,
        fake.context.destination,
        0,
        0,
        volume,
      ).stop();
      expect(fake.oscillators).toHaveLength(0);
    },
  );
  it.each<SoundCue>([
    "tap",
    "deal",
    "hint",
    "reveal",
    "warning",
    "time-up",
    "shuffle",
    "complete",
  ])("schedules finite bounded notes with soft envelopes for %s", (cue) => {
    const fake = fakeAudio();
    const track = scheduleCue(
      fake.context,
      fake.context.destination,
      cue,
      1,
      1,
    );
    expect(fake.oscillators.length).toBeGreaterThan(0);
    for (const param of fake.params) {
      expect(
        param.events.every(
          ({ value, at }) =>
            Number.isFinite(value) && Number.isFinite(at) && at >= 1,
        ),
      ).toBe(true);
    }
    const peaks = fake.gains.map(({ gain }) =>
      Math.max(...gain.events.map(({ value }) => value)),
    );
    expect(peaks.reduce((sum, value) => sum + value, 0)).toBeLessThan(0.8);
    for (const { gain } of fake.gains.slice(1)) {
      expect(gain.events[0].value).toBe(0);
      expect(gain.events.at(-1)?.value).toBe(0);
    }
    track.stop();
    const calls = fake.oscillators.map((voice) => voice.stop.mock.calls.length);
    track.stop();
    expect(
      fake.oscillators.map((voice) => voice.stop.mock.calls.length),
    ).toEqual(calls);
  });

  it("varies the music phrase and keeps its aggregate amplitude bounded", () => {
    const first = fakeAudio();
    const second = fakeAudio();
    scheduleMusicPhrase(first.context, first.context.destination, 0, 0);
    scheduleMusicPhrase(second.context, second.context.destination, 0, 1);
    const pitches = (fake: ReturnType<typeof fakeAudio>) =>
      fake.oscillators.map(
        (_voice, index) => fake.params[1 + index * 2]?.events,
      );
    expect(pitches(first)).not.toEqual(pitches(second));
    const peakAt = (time: number) =>
      first.gains.reduce((sum, { gain }) => {
        const peak = gain.events.find(
          (event) => event.type === "linear" && event.value > 0,
        );
        const end = gain.events.at(-1)?.at ?? 0;
        return (
          sum +
          (peak && time >= gain.events[0].at && time <= end ? peak.value : 0)
        );
      }, 0);
    expect(
      Math.max(
        ...Array.from({ length: 400 }, (_, index) => peakAt(index / 20)),
      ),
    ).toBeLessThan(0.12);
  });
});
