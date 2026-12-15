import { readPreference, savePreference } from "@/lib/browser-preferences";
import { useCallback, useEffect, useRef, useState } from "react";
import { coerceTimerSeconds } from "./timer";

const TIMER_PREFERENCE_KEY = "guessmoji:timerSeconds";
type Countdown = { duration: number };

export function useGameTimer(held = false) {
  const [countdown, setCountdown] = useState<Countdown>(() => ({
    duration: coerceTimerSeconds(readPreference(TIMER_PREFERENCE_KEY) ?? 0),
  }));
  const [timeRemaining, setTimeRemaining] = useState(countdown.duration);
  const [paused, setPaused] = useState(false);
  const previous = useRef<{ countdown: Countdown; left: number } | null>(null);
  const start = useCallback((duration: number, stopped = false) => {
    setCountdown({ duration });
    setTimeRemaining(duration);
    setPaused(stopped);
  }, []);

  useEffect(() => {
    if (!countdown.duration || held || paused) return;
    const left =
      previous.current?.countdown === countdown
        ? previous.current.left
        : countdown.duration * 1000;
    const deadline = performance.now() + left;
    let timeout: number;
    const remaining = () => Math.max(0, deadline - performance.now());
    function tick() {
      window.clearTimeout(timeout);
      const ms = remaining();
      const seconds = Math.ceil(ms / 1000);
      setTimeRemaining(seconds);
      if (seconds > 0) {
        timeout = window.setTimeout(
          tick,
          Math.max(1, Math.ceil(ms - (seconds - 1) * 1000)),
        );
      }
    }
    timeout = window.setTimeout(tick, 0);
    document.addEventListener("visibilitychange", tick);
    return () => {
      previous.current = { countdown, left: remaining() };
      window.clearTimeout(timeout);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [countdown, held, paused]);

  const changeTimer = useCallback(
    (duration: number, shouldStop: boolean) => {
      const seconds = coerceTimerSeconds(duration);
      start(seconds, shouldStop);
      savePreference(TIMER_PREFERENCE_KEY, String(seconds));
    },
    [start],
  );

  return {
    changeTimer,
    resetTimer: () => start(countdown.duration),
    stopTimer: () => setPaused(true),
    toggleTimer: () =>
      timeRemaining ? setPaused((value) => !value) : start(countdown.duration),
    timerDuration: countdown.duration,
    timeRemaining,
    paused,
  };
}
