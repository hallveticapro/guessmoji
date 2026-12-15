import { describe, expect, it } from "vitest";
import { categories } from "@/data/categories";
import { getPuzzlesByCategoryId } from "@/lib/puzzles";
import PlayPage, { generateStaticParams } from "./page";
import type { Puzzle } from "@/types/puzzle";

describe("play route catalog aggregation", () => {
  it("generates a static route for every category, including Harry Potter", () => {
    const params = generateStaticParams();

    expect(params).toHaveLength(categories.length);
    expect(params).toContainEqual({ categorySlug: "harry-potter" });
  });

  it("keeps Harry Potter reachable through the derived category data", () => {
    expect(getPuzzlesByCategoryId("harry-potter")).toHaveLength(30);
  });

  it.each(["animals", "random-mix"])(
    "sends playable fields without catalog tags for %s",
    async (categorySlug) => {
      const page = await PlayPage({
        params: Promise.resolve({ categorySlug }),
      });
      const cards = page.props.initialPuzzles as Puzzle[];
      expect(cards.length).toBeGreaterThan(0);
      expect(cards.some((card) => "tags" in card)).toBe(false);
      const original = getPuzzlesByCategoryId(cards[0].categoryId).find(
        (card) => card.id === cards[0].id,
      )!;
      expect(original.tags?.length).toBeGreaterThan(0);
      expect({ ...cards[0], tags: original.tags }).toEqual(original);
    },
  );
});
