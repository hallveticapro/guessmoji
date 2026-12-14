import {
  MUSIC_PHRASE_SECONDS,
  scheduleCue,
  scheduleMusicPhrase,
  type ScheduledAudio,
  type SoundCue,
} from "./score";

export type AudioSettings = {
  effects: boolean;
  music: boolean;
  volume: number;
};
export const AUDIO_SETTINGS_KEY = "guessmoji:audio:v1";
export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  effects: false,
  music: false,
  volume: 0.45,
};

export function normalizeAudioSettings(
  value: Partial<AudioSettings> | Record<string, unknown>,
  fallback = DEFAULT_AUDIO_SETTINGS,
): AudioSettings {
  return {
    effects:
      typeof value.effects === "boolean" ? value.effects : fallback.effects,
    music: typeof value.music === "boolean" ? value.music : fallback.music,
    volume:
      typeof value.volume === "number" && Number.isFinite(value.volume)
        ? Math.max(0, Math.min(1, value.volume))
        : fallback.volume,
  };
}

export function readAudioSettings(
  storage?: Pick<Storage, "getItem">,
): AudioSettings {
  try {
    const raw = storage?.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const value: unknown = JSON.parse(raw);
    if (
      !value ||
      typeof value !== "object" ||
      !("version" in value) ||
      value.version !== 1
    )
      return { ...DEFAULT_AUDIO_SETTINGS };
    return normalizeAudioSettings(value);
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(
  settings: AudioSettings,
  storage?: Pick<Storage, "getItem" | "setItem">,
) {
  try {
    const raw = storage?.getItem(AUDIO_SETTINGS_KEY);
    if (raw) {
      const stored: unknown = JSON.parse(raw);
      if (
        !stored ||
        typeof stored !== "object" ||
        !("version" in stored) ||
        stored.version !== 1
      )
        return;
    }
    storage?.setItem(
      AUDIO_SETTINGS_KEY,
      JSON.stringify({ version: 1, ...normalizeAudioSettings(settings) }),
    );
  } catch {}
}

export class GameAudio {
  private context: AudioContext | null = null;
  private effects: GainNode | null = null;
  private music: GainNode | null = null;
  private settings = { ...DEFAULT_AUDIO_SETTINGS };
  private tracks = new Set<ScheduledAudio>();
  private musicTrack: ScheduledAudio | null = null;
  private musicTimer: ReturnType<typeof setTimeout> | null = null;
  private cleanupTimers = new Set<ReturnType<typeof setTimeout>>();
  private paused = false;
  private hidden = false;
  private disposed = false;
  private activated = false;
  private pendingCue: SoundCue | null = null;
  private phrase = 0;
  private generation = 0;

  constructor(private readonly createContext: () => AudioContext | null) {}

  configure(settings: AudioSettings) {
    this.settings = normalizeAudioSettings(settings);
    const now = this.context?.currentTime ?? 0;
    this.effects?.gain.setValueAtTime(
      this.settings.effects && !this.paused && !this.hidden
        ? this.settings.volume
        : 0,
      now,
    );
    this.music?.gain.setValueAtTime(
      this.settings.music && !this.paused && !this.hidden
        ? this.settings.volume
        : 0,
      now,
    );
    if (!this.settings.effects) this.stopEffects();
    if (!this.settings.music || this.settings.volume === 0) this.stopMusic();
    else this.startMusic();
  }

  activate() {
    if (
      this.disposed ||
      (!this.settings.effects && !this.settings.music) ||
      this.settings.volume === 0
    )
      return;
    this.activated = true;
    try {
      if (!this.context || this.context.state === "closed") {
        this.context = this.createContext();
        if (!this.context) return;
        this.effects = this.context.createGain();
        this.music = this.context.createGain();
        this.effects.connect(this.context.destination);
        this.music.connect(this.context.destination);
        this.configure(this.settings);
      }
      const generation = this.generation;
      const ready = () => {
        if (
          this.disposed ||
          generation !== this.generation ||
          this.paused ||
          this.hidden ||
          this.context?.state !== "running"
        )
          return;
        this.startMusic();
        if (this.pendingCue) {
          const cue = this.pendingCue;
          this.pendingCue = null;
          this.play(cue);
        }
      };
      if (this.context.state === "running") ready();
      else
        void this.context
          .resume()
          .then(ready)
          .catch(() => {
            this.pendingCue = null;
          });
    } catch {
      this.pendingCue = null;
    }
  }

  play(cue: SoundCue) {
    if (
      this.disposed ||
      this.paused ||
      this.hidden ||
      !this.settings.effects ||
      this.settings.volume <= 0
    )
      return;
    if (!this.context || this.context.state !== "running" || !this.effects) {
      if (this.activated) this.pendingCue = cue;
      return;
    }
    this.stopEffects();
    const track = scheduleCue(this.context, this.effects, cue);
    this.tracks.add(track);
    const timer = setTimeout(() => {
      this.tracks.delete(track);
      this.cleanupTimers.delete(timer);
    }, 2200);
    this.cleanupTimers.add(timer);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.syncVisibility();
  }

  setHidden(hidden: boolean) {
    this.hidden = hidden;
    this.syncVisibility();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.generation += 1;
    this.stopEffects();
    this.stopMusic();
    this.effects?.disconnect();
    this.music?.disconnect();
    if (this.context && this.context.state !== "closed")
      void this.context.close().catch(() => {});
    this.context = null;
  }

  private syncVisibility() {
    this.generation += 1;
    if (this.paused || this.hidden) {
      this.stopEffects();
      this.stopMusic();
    }
    this.configure(this.settings);
  }

  private stopEffects() {
    this.pendingCue = null;
    for (const track of this.tracks) track.stop();
    this.tracks.clear();
    for (const timer of this.cleanupTimers) clearTimeout(timer);
    this.cleanupTimers.clear();
  }

  private stopMusic() {
    if (this.musicTimer !== null) clearTimeout(this.musicTimer);
    this.musicTimer = null;
    this.musicTrack?.stop();
    this.musicTrack = null;
  }

  private startMusic() {
    if (
      this.disposed ||
      this.paused ||
      this.hidden ||
      !this.settings.music ||
      this.settings.volume <= 0 ||
      this.context?.state !== "running" ||
      !this.music ||
      this.musicTimer !== null
    )
      return;
    let nextPhraseAt = this.context.currentTime + 0.025;
    const playPhrase = () => {
      if (
        !this.context ||
        !this.music ||
        this.disposed ||
        this.paused ||
        this.hidden ||
        !this.settings.music ||
        this.context.state !== "running"
      ) {
        this.stopMusic();
        return;
      }
      nextPhraseAt = Math.max(nextPhraseAt, this.context.currentTime + 0.025);
      this.musicTrack = scheduleMusicPhrase(
        this.context,
        this.music,
        nextPhraseAt,
        this.phrase++,
      );
      nextPhraseAt += MUSIC_PHRASE_SECONDS;
      this.musicTimer = setTimeout(
        playPhrase,
        Math.max(20, (nextPhraseAt - this.context.currentTime - 0.15) * 1000),
      );
    };
    playPhrase();
  }
}
