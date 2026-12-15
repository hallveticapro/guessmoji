export function hasEmoji(text: string) {
  return /[\p{Extended_Pictographic}\p{Emoji_Presentation}\u20e3▦]/u.test(text);
}

export function emojiFile(value: string): string | null {
  if (value === "▦") return "/assets/grid-clue.svg";
  if (!value || value.length > 40 || !hasEmoji(value)) return null;
  if (/^A\ufe0f?\u20e3$/u.test(value)) return "/emoji/1f170.svg";
  if (/^B\ufe0f?\u20e3$/u.test(value)) return "/emoji/1f171.svg";
  const normalized = value.includes("\u200d")
    ? value
    : value.replaceAll("\ufe0f", "");
  const codes = Array.from(normalized, (character) =>
    character.codePointAt(0)?.toString(16),
  );
  return "/emoji/" + codes.join("-") + ".svg";
}
