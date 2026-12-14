const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });

export function clueGlyphs(value: string): string[] {
  return Array.from(segmenter.segment(value), ({ segment }) => segment)
    .filter((part) => part.trim().length > 0);
}

export function clueFontWidth(count: number) {
  return 96 / Math.max(1, count + (count - 1) * 0.14);
}
