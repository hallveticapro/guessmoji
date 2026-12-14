export function getRandomizedPuzzles<T>(
  puzzleList: readonly T[],
  random: () => number = Math.random,
): T[] {
  const shuffled = [...puzzleList];

  for (let index = 0; index < shuffled.length - 1; index += 1) {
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

  return shuffled;
}
