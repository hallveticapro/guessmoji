import type { Puzzle } from "@/types/puzzle";
import { getRandomizedPuzzles } from "@/lib/shuffle";

export const SOURCE_CATEGORY_ROUND_COUNT = 10;

export type CategoryRoundSelection = {
  puzzles: Puzzle[];
  seenIds: string[];
  didResetCycle: boolean;
};

export function normalizeSeenPuzzleIds(
  storedIds: readonly string[],
  puzzlePool: readonly Puzzle[],
): string[] {
  const poolIds = new Set(puzzlePool.map((puzzle) => puzzle.id));
  const normalizedIds: string[] = [];
  const seenIds = new Set<string>();

  for (const id of storedIds) {
    if (!poolIds.has(id) || seenIds.has(id)) {
      continue;
    }

    seenIds.add(id);
    normalizedIds.push(id);
  }

  return normalizedIds;
}

export function selectCategoryRound(
  puzzlePool: readonly Puzzle[],
  seenIds: readonly string[],
  count = SOURCE_CATEGORY_ROUND_COUNT,
  random: () => number = Math.random,
): CategoryRoundSelection {
  const uniquePool = uniquePuzzlesById(puzzlePool);
  const normalizedSeenIds = normalizeSeenPuzzleIds(seenIds, uniquePool);
  const safeCount = Number.isFinite(count)
    ? Math.min(uniquePool.length, Math.max(0, Math.floor(count)))
    : 0;

  if (safeCount === 0) {
    return { puzzles: [], seenIds: normalizedSeenIds, didResetCycle: false };
  }

  const seenIdSet = new Set(normalizedSeenIds);
  const didResetCycle = normalizedSeenIds.length === uniquePool.length;
  const cycleSeenIds = didResetCycle ? [] : normalizedSeenIds;
  const unseenPuzzles = getRandomizedPuzzles(
    uniquePool.filter((puzzle) => didResetCycle || !seenIdSet.has(puzzle.id)),
    random,
  );
  const selectedPuzzles = unseenPuzzles.slice(0, safeCount);
  const selectedIds = selectedPuzzles.map((puzzle) => puzzle.id);

  if (selectedPuzzles.length < safeCount) {
    const selectedIdSet = new Set(selectedIds);
    const nextCyclePuzzles = getRandomizedPuzzles(
      uniquePool.filter((puzzle) => !selectedIdSet.has(puzzle.id)),
      random,
    ).slice(0, safeCount - selectedPuzzles.length);

    return {
      puzzles: [...selectedPuzzles, ...nextCyclePuzzles],
      seenIds: nextCyclePuzzles.map((puzzle) => puzzle.id),
      didResetCycle: true,
    };
  }

  return {
    puzzles: selectedPuzzles,
    seenIds: [...cycleSeenIds, ...selectedIds],
    didResetCycle,
  };
}

function uniquePuzzlesById(puzzlePool: readonly Puzzle[]): Puzzle[] {
  const seenIds = new Set<string>();
  const uniquePuzzles: Puzzle[] = [];

  for (const puzzle of puzzlePool) {
    if (seenIds.has(puzzle.id)) {
      continue;
    }

    seenIds.add(puzzle.id);
    uniquePuzzles.push(puzzle);
  }

  return uniquePuzzles;
}
