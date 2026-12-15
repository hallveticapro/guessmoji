export const MIN_TIMER_SECONDS = 0;
export const MAX_TIMER_SECONDS = 999;

export function coerceTimerSeconds(value: string | number): number {
  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue)) {
    return MIN_TIMER_SECONDS;
  }

  return Math.min(
    MAX_TIMER_SECONDS,
    Math.max(MIN_TIMER_SECONDS, Math.trunc(parsedValue)),
  );
}
