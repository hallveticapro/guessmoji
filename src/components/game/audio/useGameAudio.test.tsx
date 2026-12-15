// @vitest-environment jsdom

import { act, StrictMode, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AUDIO_SETTINGS_KEY, useGameAudio } from "./index";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;
let current: ReturnType<typeof useGameAudio>;
let root: Root;
let container: HTMLDivElement;
function Harness() {
  const audio = useGameAudio();
  useEffect(() => {
    current = audio;
  }, [audio]);
  return <p>{audio.settings.effects ? "Effects enabled" : "Effects muted"}</p>;
}
function render() {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() =>
    root.render(
      <StrictMode>
        <Harness />
      </StrictMode>,
    ),
  );
  act(() => {
    vi.advanceTimersByTime(0);
  });
}
beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
});
afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe("game audio hook", () => {
  it("hydrates preferences without opening an audio context or playing during navigation", () => {
    window.localStorage.setItem(
      AUDIO_SETTINGS_KEY,
      JSON.stringify({ version: 1, effects: true, music: true, volume: 0.25 }),
    );
    const constructor = vi.fn();
    vi.stubGlobal("AudioContext", constructor);
    render();
    expect(current.settings).toEqual({
      effects: true,
      music: true,
      volume: 0.25,
    });
    expect(current.available).toBe(true);
    expect(constructor).not.toHaveBeenCalled();
    act(() => {
      document.dispatchEvent(new Event("pointerdown", { bubbles: true }));
      document.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
      current.play("reveal");
    });
    expect(constructor).not.toHaveBeenCalled();
  });

  it("saves settings immediately and clamps the volume", () => {
    render();
    act(() => current.updateSettings({ effects: true, volume: 5 }));
    expect(current.settings).toEqual({
      effects: true,
      music: false,
      volume: 1,
    });
    expect(
      JSON.parse(window.localStorage.getItem(AUDIO_SETTINGS_KEY) ?? "null"),
    ).toEqual({ version: 1, effects: true, music: false, volume: 1 });
    act(() => current.updateSettings({ music: true, volume: 0 }));
    expect(current.settings).toEqual({
      effects: true,
      music: true,
      volume: 0,
      restoreVolume: 1,
    });
    act(() => {
      current.setPaused(true);
      current.play("complete");
    });
  });

  it("persists the previous level when muted and keeps it through unrelated changes", () => {
    render();
    act(() => current.updateSettings({ effects: true, volume: 0.32 }));
    act(() => current.updateSettings({ volume: 0 }));
    act(() => current.updateSettings({ music: true }));
    expect(
      JSON.parse(window.localStorage.getItem(AUDIO_SETTINGS_KEY)!),
    ).toEqual({
      version: 1,
      effects: true,
      music: true,
      volume: 0,
      restoreVolume: 0.32,
    });
    act(() => current.updateSettings({ volume: 0.64 }));
    expect(current.settings).toEqual({
      effects: true,
      music: true,
      volume: 0.64,
    });
  });

  it("syncs preference changes from another tab without autoplay", () => {
    const constructor = vi.fn();
    vi.stubGlobal("AudioContext", constructor);
    render();
    const next = JSON.stringify({
      version: 1,
      effects: true,
      music: true,
      volume: 0.3,
    });
    window.localStorage.setItem(AUDIO_SETTINGS_KEY, next);
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: AUDIO_SETTINGS_KEY,
          newValue: next,
        }),
      ),
    );
    expect(current.settings.music).toBe(true);
    expect(current.settings.volume).toBe(0.3);
    expect(constructor).not.toHaveBeenCalled();
    act(() => root.unmount());
  });

  it("keeps usable in-memory preferences when storage is denied and Web Audio is absent", () => {
    vi.stubGlobal("AudioContext", undefined);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    render();
    expect(current.available).toBe(false);
    expect(() =>
      act(() => {
        current.updateSettings({ effects: true });
        current.play("hint");
        current.setPaused(false);
      }),
    ).not.toThrow();
    expect(current.settings.effects).toBe(true);
  });
});
