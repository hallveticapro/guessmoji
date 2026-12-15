import { describe, expect, it, vi } from "vitest";
import { getRandomizedPuzzles, samplePuzzles } from "./shuffle";

describe("shuffle", () => {
  it("can produce each three-item permutation with equally likely choices", () => {
    const outcomes = new Set<string>();

    for (const first of [0, 1 / 3, 2 / 3]) {
      for (const second of [0, 0.5]) {
        const choices = [first, second];
        outcomes.add(
          getRandomizedPuzzles([1, 2, 3], () => choices.shift() ?? 0).join(),
        );
      }
    }

    expect(outcomes).toEqual(
      new Set(["1,2,3", "1,3,2", "2,1,3", "2,3,1", "3,1,2", "3,2,1"]),
    );
  });

  it.each([-1, 0, 0.5, 1, 2, NaN, Infinity, -Infinity])(
    "preserves every item and its input when random returns %s",
    (value) => {
      const input = Object.freeze([1, 2, 3, 4, 5]);
      const shuffled = getRandomizedPuzzles(input, () => value);

      expect(shuffled).not.toBe(input);
      expect(shuffled).toHaveLength(input.length);
      expect(new Set(shuffled)).toEqual(new Set(input));
      expect(input).toEqual([1, 2, 3, 4, 5]);
    },
  );

  it("returns a fresh empty array and leaves a single item unchanged", () => {
    const empty: number[] = [];
    expect(getRandomizedPuzzles(empty)).toEqual([]);
    expect(getRandomizedPuzzles(empty)).not.toBe(empty);
    expect(getRandomizedPuzzles(["one"])).toEqual(["one"]);
  });
});

describe("sample puzzles", () => {
  function fullShuffle<T>(list: readonly T[], choices: readonly number[]) {
    const result = [...list];
    for (let i = 0; i < result.length - 1; i += 1) {
      const j = i + Math.floor(choices[i] * (result.length - i));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function allChoices(size: number): number[][] {
    if (size <= 1) return [[]];
    return Array.from({ length: size }, (_, index) =>
      allChoices(size - 1).map((tail) => [(index + 0.5) / size, ...tail]),
    ).flat();
  }

  it("matches every full-shuffle prefix across every choice for pools of up to six items", () => {
    for (let size = 0; size <= 6; size += 1) {
      const input = Object.freeze(
        Array.from({ length: size }, (_, index) => index),
      );
      for (const choices of allChoices(size)) {
        const full = fullShuffle(input, choices);
        for (let count = 0; count <= size; count += 1) {
          let cursor = 0;
          const sample = samplePuzzles(input, count, () => choices[cursor++]);
          expect(sample).toEqual(full.slice(0, count));
          expect(new Set(sample).size).toBe(count);
          expect(sample).not.toBe(input);
        }
      }
    }
  });

  it("gives each ordered two-card sample the same number of equally likely paths", () => {
    const counts = new Map<string, number>();
    for (const choices of allChoices(5)) {
      let cursor = 0;
      const outcome = samplePuzzles(
        [0, 1, 2, 3, 4],
        2,
        () => choices[cursor++],
      ).join();
      counts.set(outcome, (counts.get(outcome) ?? 0) + 1);
    }
    expect(counts.size).toBe(20);
    expect(new Set(counts.values())).toEqual(new Set([6]));
  });

  it("uses ten draws for a ten-card Random Mix deal", () => {
    const random = vi.fn(() => 0.5);
    const pool = Object.freeze(
      Array.from({ length: 1299 }, (_, id) => ({ id })),
    );
    const selected = samplePuzzles(pool, 10, random);
    expect(selected).toHaveLength(10);
    expect(new Set(selected).size).toBe(10);
    expect(selected.every((item) => pool.includes(item))).toBe(true);
    expect(random).toHaveBeenCalledTimes(10);
  });

  it.each([
    [-Infinity, 0],
    [-1, 0],
    [0, 0],
    [0.9, 0],
    [1.9, 1],
    [3, 3],
    [999, 3],
    [Infinity, 3],
    [NaN, 0],
    [undefined, 3],
  ])("bounds a count of %s to %s cards", (count, length) => {
    const random = vi.fn(() => 0);
    expect(samplePuzzles([1, 2, 3], count, random)).toEqual(
      [1, 2, 3].slice(0, length),
    );
    expect(random).toHaveBeenCalledTimes(Math.min(length, 2));
  });

  it.each([-1, 0, 0.5, 1, 2, NaN, Infinity, -Infinity])(
    "keeps a valid sample and immutable input when random returns %s",
    (value) => {
      const input = Object.freeze([1, 2, 3, 4, 5]);
      const selected = samplePuzzles(input, 3, () => value);
      expect(selected).toHaveLength(3);
      expect(new Set(selected).size).toBe(3);
      expect(selected.every((item) => input.includes(item))).toBe(true);
      expect(input).toEqual([1, 2, 3, 4, 5]);
    },
  );
});
