import { describe, expect, it } from "vitest";
import type { Puzzle } from "@/types/puzzle";
import {
  normalizeSeenPuzzleIds,
  selectCategoryRound,
  SOURCE_CATEGORY_ROUND_COUNT,
} from "@/components/game/round-history";

function createPuzzlePool(count: number): Puzzle[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `puzzle-${index + 1}`,
    answer: `Answer ${index + 1}`,
    emojis: "😀",
    categoryId: "fixture",
    difficulty: "easy",
  }));
}

describe("category round history", () => {
  it("selects the first unseen source round and records its IDs", () => {
    const pool = createPuzzlePool(20);
    const firstRound = selectCategoryRound(
      pool,
      [],
      SOURCE_CATEGORY_ROUND_COUNT,
      () => 0,
    );

    expect(firstRound).toMatchObject({
      puzzles: pool.slice(0, 10),
      seenIds: pool.slice(0, 10).map((puzzle) => puzzle.id),
      didResetCycle: false,
    });

    const secondRound = selectCategoryRound(
      pool,
      firstRound.seenIds,
      SOURCE_CATEGORY_ROUND_COUNT,
      () => 0,
    );

    expect(secondRound.puzzles).toEqual(pool.slice(10));
    expect(secondRound.seenIds).toEqual(pool.map((puzzle) => puzzle.id));
  });

  it("resets the cycle before selecting when every pool card was seen", () => {
    const pool = createPuzzlePool(20);
    const allPuzzleIds = pool.map((puzzle) => puzzle.id);

    expect(
      selectCategoryRound(
        pool,
        allPuzzleIds,
        SOURCE_CATEGORY_ROUND_COUNT,
        () => 0,
      ),
    ).toMatchObject({
      puzzles: pool.slice(0, 10),
      seenIds: pool.slice(0, 10).map((puzzle) => puzzle.id),
      didResetCycle: true,
    });
  });

  it("removes stale and repeated stored IDs while preserving valid order", () => {
    const pool = createPuzzlePool(3);

    expect(
      normalizeSeenPuzzleIds(
        [pool[0].id, "stale", pool[0].id, pool[2].id],
        pool,
      ),
    ).toEqual([pool[0].id, pool[2].id]);
  });

  it("returns every card when a pool is smaller than the requested round", () => {
    const pool = createPuzzlePool(3);

    expect(selectCategoryRound(pool, [], 10, () => 0)).toMatchObject({
      puzzles: pool,
      seenIds: pool.map((puzzle) => puzzle.id),
      didResetCycle: false,
    });
  });

  it("does not repeat a puzzle within a round", () => {
    const pool = createPuzzlePool(20);
    const selection = selectCategoryRound(pool, [], 10, () => 0.5);

    expect(new Set(selection.puzzles.map((puzzle) => puzzle.id)).size).toBe(
      selection.puzzles.length,
    );
  });

  it("deals three exact ten-card blocks before a deterministic wrap", () => {
    const pool = createPuzzlePool(30);

    const firstRound = selectCategoryRound(pool, [], 10, () => 0);
    const secondRound = selectCategoryRound(
      pool,
      firstRound.seenIds,
      10,
      () => 0,
    );
    const thirdRound = selectCategoryRound(
      pool,
      secondRound.seenIds,
      10,
      () => 0,
    );
    const wrappedRound = selectCategoryRound(
      pool,
      thirdRound.seenIds,
      10,
      () => 0,
    );

    expect(firstRound.puzzles).toEqual(pool.slice(0, 10));
    expect(secondRound.puzzles).toEqual(pool.slice(10, 20));
    expect(thirdRound.puzzles).toEqual(pool.slice(20, 30));
    expect(new Set(thirdRound.puzzles.map((puzzle) => puzzle.id)).size).toBe(
      10,
    );
    expect(thirdRound.seenIds).toEqual(pool.map((puzzle) => puzzle.id));
    expect(wrappedRound.didResetCycle).toBe(true);
    expect(wrappedRound.puzzles).toEqual(pool.slice(0, 10));
    expect(wrappedRound.seenIds).toEqual(
      pool.slice(0, 10).map((puzzle) => puzzle.id),
    );
  });

  it("does not mutate the pool or stored history inputs", () => {
    const pool = createPuzzlePool(20);
    const seenIds = [pool[1].id, pool[3].id];
    const originalPool = [...pool];
    const originalSeenIds = [...seenIds];

    selectCategoryRound(pool, seenIds, 10, () => 0.25);

    expect(pool).toEqual(originalPool);
    expect(seenIds).toEqual(originalSeenIds);
  });

  it("fills a partial final round and records only cards dealt in the new cycle", () => {
    const pool = createPuzzlePool(20);
    const selection = selectCategoryRound(
      pool,
      pool.slice(0, 15).map((puzzle) => puzzle.id),
      10,
      () => 0,
    );

    expect(selection).toEqual({
      puzzles: [...pool.slice(15), ...pool.slice(0, 5)],
      seenIds: pool.slice(0, 5).map((puzzle) => puzzle.id),
      didResetCycle: true,
    });

    const nextRound = selectCategoryRound(pool, selection.seenIds, 10, () => 0);
    expect(nextRound.puzzles).toEqual(pool.slice(5, 15));
    expect(nextRound.didResetCycle).toBe(false);
  });

  it("keeps round size, uniqueness and unseen priority for every partial history length", () => {
    const failures: string[] = [];

    for (const poolSize of [0, 1, 3, 10, 20, 30]) {
      const pool = createPuzzlePool(poolSize);
      for (let seenCount = 0; seenCount <= poolSize; seenCount += 1) {
        for (let offset = 0; offset < Math.max(1, poolSize); offset += 1) {
          const rotated = [...pool.slice(offset), ...pool.slice(0, offset)];
          const seenIds = rotated
            .slice(0, seenCount)
            .map((puzzle) => puzzle.id);
          const unseenIds = new Set(
            pool
              .filter((puzzle) => !seenIds.includes(puzzle.id))
              .map((puzzle) => puzzle.id),
          );
          for (const count of [
            -1,
            0,
            0.5,
            1,
            9,
            10,
            11,
            30,
            100,
            NaN,
            Infinity,
          ]) {
            const selection = selectCategoryRound(
              [...pool, ...pool.slice(0, 2)],
              [...seenIds, ...seenIds, "stale"],
              count,
              () => 0.7,
            );
            const selectedIds = selection.puzzles.map((puzzle) => puzzle.id);
            const expectedCount = Number.isFinite(count)
              ? Math.min(poolSize, Math.max(0, Math.floor(count)))
              : 0;
            const unseenCount = Math.min(expectedCount, unseenIds.size);
            const roundIsValid =
              selectedIds.length === expectedCount &&
              new Set(selectedIds).size === expectedCount &&
              selectedIds.every((id) =>
                pool.some((puzzle) => puzzle.id === id),
              ) &&
              selectedIds
                .slice(0, unseenCount)
                .every((id) => unseenIds.has(id)) &&
              new Set(selection.seenIds).size === selection.seenIds.length &&
              selection.seenIds.every((id) =>
                pool.some((puzzle) => puzzle.id === id),
              );

            if (!roundIsValid)
              failures.push(`${poolSize}/${seenCount}/${offset}/${count}`);
          }
        }
      }
    }

    expect(failures).toEqual([]);
  });

  it("handles every subset of a small history without losing an unseen card", () => {
    const pool = createPuzzlePool(6);

    for (let mask = 0; mask < 2 ** pool.length; mask += 1) {
      const seenIds = pool
        .filter((_, index) => mask & (1 << index))
        .map((puzzle) => puzzle.id);
      const unseen = pool.filter((puzzle) => !seenIds.includes(puzzle.id));
      const selection = selectCategoryRound(pool, seenIds, 6, () => 0);

      expect(selection.puzzles).toHaveLength(6);
      expect(new Set(selection.puzzles.map((puzzle) => puzzle.id)).size).toBe(
        6,
      );
      expect(selection.puzzles.slice(0, unseen.length)).toEqual(unseen);
    }
  });

  it("does not consume or reset history when no cards are requested", () => {
    const pool = createPuzzlePool(3);
    const seenIds = pool.map((puzzle) => puzzle.id);

    expect(selectCategoryRound(pool, seenIds, 0)).toEqual({
      puzzles: [],
      seenIds,
      didResetCycle: false,
    });
  });
});
