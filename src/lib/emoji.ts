const segmenter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("en", { granularity: "grapheme" })
    : null;

export function splitSymbols(value: string): string[] {
  if (segmenter)
    return Array.from(segmenter.segment(value), ({ segment }) => segment);
  return (
    value.match(
      /\p{Regional_Indicator}{2}|[\s\S][\p{Mark}\p{Emoji_Modifier}\u{e0020}-\u{e007f}]*(?:\u200d[\s\S][\p{Mark}\p{Emoji_Modifier}]*)*/gu,
    ) ?? []
  );
}

export function clueGlyphs(value: string) {
  return splitSymbols(value).filter((symbol) => symbol.trim());
}
