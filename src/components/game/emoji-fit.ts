export function clueFontWidth(count: number) {
  return 96 / Math.max(1, count + (count - 1) * 0.14);
}
