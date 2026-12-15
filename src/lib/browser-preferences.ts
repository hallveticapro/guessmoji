export function browserStorage(): Storage | undefined {
  if (typeof window === "undefined") return;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function readPreference(key: string) {
  try {
    return browserStorage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function savePreference(key: string, value: string) {
  try {
    browserStorage()?.setItem(key, value);
  } catch {
    // A blocked preference must not interrupt the current game.
  }
}
