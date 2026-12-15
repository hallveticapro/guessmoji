export function getRandomizedPuzzles<T>(
  puzzleList: readonly T[],
  random: () => number = Math.random,
): T[] {
  return samplePuzzles(puzzleList, puzzleList.length, random);
}

export function samplePuzzles<T>(
  puzzleList: readonly T[],
  count = puzzleList.length,
  random: () => number = Math.random,
): T[] {
  const size = Number.isNaN(count)
    ? 0
    : Math.min(puzzleList.length, Math.max(0, Math.floor(count)));
  if (size === 0) return [];
  const shuffled = [...puzzleList];

  for (let index = 0; index < Math.min(size, shuffled.length - 1); index += 1) {
    const value = random();
    const boundedValue = Number.isFinite(value)
      ? Math.min(1 - Number.EPSILON, Math.max(0, value))
      : 0;
    const swapIndex =
      index + Math.floor(boundedValue * (shuffled.length - index));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }

  return size === shuffled.length ? shuffled : shuffled.slice(0, size);
}
