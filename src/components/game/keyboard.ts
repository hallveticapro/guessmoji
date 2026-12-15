export type GameKeyboardAction =
  | "close-settings"
  | "fullscreen"
  | "hide-clues"
  | "hint"
  | "next"
  | "previous"
  | "restart"
  | "shuffle"
  | "toggle-answer";

type GameKeyboardState = {
  isAnswerVisible: boolean;
  isComplete: boolean;
  isSettingsOpen: boolean;
  letterShortcuts?: boolean;
};

export function getGameKeyboardAction(
  key: string,
  {
    isAnswerVisible,
    isComplete,
    isSettingsOpen,
    letterShortcuts = true,
  }: GameKeyboardState,
): GameKeyboardAction | null {
  if (key === "Escape") {
    return isSettingsOpen ? "close-settings" : "hide-clues";
  }

  if (isComplete || isSettingsOpen) {
    return null;
  }

  if (key === " ") {
    return "toggle-answer";
  }

  if (key === "ArrowRight") {
    return "next";
  }

  if (key === "ArrowLeft") {
    return "previous";
  }

  if (!letterShortcuts) return null;

  const normalizedKey = key.toLowerCase();

  if (normalizedKey === "h") {
    return isAnswerVisible ? null : "hint";
  }

  if (normalizedKey === "s") {
    return "shuffle";
  }

  if (normalizedKey === "r") {
    return "restart";
  }

  if (normalizedKey === "f") {
    return "fullscreen";
  }

  return null;
}

export function shouldHandleGameKey(event: KeyboardEvent) {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.isComposing ||
    event.repeat
  )
    return false;
  if (document.querySelector('dialog[open], [aria-modal="true"]')) return false;
  const target = event.target;
  if (!(target instanceof Element)) return true;
  if (
    target.closest(
      'input, select, textarea, [contenteditable]:not([contenteditable="false"])',
    )
  )
    return false;
  return (
    event.key !== " " ||
    !target.closest('a[href], button, summary, [role="button"]')
  );
}
