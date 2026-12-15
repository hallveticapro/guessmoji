"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AUDIO_SETTINGS_KEY,
  DEFAULT_AUDIO_SETTINGS,
  GameAudio,
  normalizeAudioSettings,
  readAudioSettings,
  saveAudioSettings,
  type AudioSettings,
} from "./engine";
import type { SoundCue } from "./score";

export {
  AUDIO_SETTINGS_KEY,
  DEFAULT_AUDIO_SETTINGS,
  GameAudio,
  normalizeAudioSettings,
  readAudioSettings,
  saveAudioSettings,
} from "./engine";
export {
  MUSIC_PHRASE_SECONDS,
  scheduleCue,
  scheduleMusicPhrase,
} from "./score";
export type { AudioSettings } from "./engine";
export type { ScheduledAudio, SoundCue } from "./score";

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

function getAudioConstructor() {
  if (typeof window === "undefined") return undefined;
  return window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
}

function browserStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function activeGesture() {
  return (
    typeof navigator !== "undefined" &&
    navigator.userActivation?.isActive === true
  );
}

export function useGameAudio() {
  const [settings, setSettings] = useState<AudioSettings>({
    ...DEFAULT_AUDIO_SETTINGS,
  });
  const [available, setAvailable] = useState(false);
  const engine = useRef<GameAudio | null>(null);
  const current = useRef(settings);
  const edited = useRef(false);
  const paused = useRef(false);

  useEffect(() => {
    const audio = new GameAudio(() => {
      const Constructor = getAudioConstructor();
      return Constructor
        ? new Constructor({ latencyHint: "interactive" })
        : null;
    });
    engine.current = audio;
    audio.configure(current.current);
    audio.setPaused(paused.current);
    audio.setHidden(document.hidden);
    const hydrate = window.setTimeout(() => {
      setAvailable(Boolean(getAudioConstructor()));
      if (!edited.current) {
        current.current = readAudioSettings(browserStorage());
        setSettings(current.current);
        audio.configure(current.current);
      }
    }, 0);
    const activate = (event: Event) => {
      if (event.isTrusted) audio.activate();
    };
    const visibility = () => audio.setHidden(document.hidden);
    const storage = (event: StorageEvent) => {
      if (event.key !== AUDIO_SETTINGS_KEY && event.key !== null) return;
      current.current = readAudioSettings(browserStorage());
      setSettings(current.current);
      audio.configure(current.current);
    };
    document.addEventListener("pointerdown", activate, { capture: true });
    document.addEventListener("keydown", activate, { capture: true });
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("storage", storage);
    return () => {
      window.clearTimeout(hydrate);
      document.removeEventListener("pointerdown", activate, true);
      document.removeEventListener("keydown", activate, true);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("storage", storage);
      audio.dispose();
      if (engine.current === audio) engine.current = null;
    };
  }, []);

  const updateSettings = useCallback((partial: Partial<AudioSettings>) => {
    edited.current = true;
    const next = normalizeAudioSettings(partial, current.current);
    if (next.volume === 0 && !next.restoreVolume && current.current.volume > 0)
      next.restoreVolume = current.current.volume;
    current.current = next;
    setSettings(current.current);
    saveAudioSettings(current.current, browserStorage());
    engine.current?.configure(current.current);
    if (activeGesture()) engine.current?.activate();
  }, []);
  const play = useCallback((cue: SoundCue) => {
    if (activeGesture()) engine.current?.activate();
    engine.current?.play(cue);
  }, []);
  const setPaused = useCallback((value: boolean) => {
    paused.current = value;
    engine.current?.setPaused(value);
  }, []);

  return { settings, updateSettings, play, setPaused, available };
}
