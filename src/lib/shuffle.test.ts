import { describe, expect, it } from "vitest";
import { getRandomizedPuzzles } from "./shuffle";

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
