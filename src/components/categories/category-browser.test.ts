import { describe, expect, it } from "vitest";
import { categories } from "@/data/categories";
import {
  categoryGroups,
  filterCategories,
  getCategoryGroup,
  type CategoryListing,
} from "./category-browser";

const entries: CategoryListing[] = [
  {
    id: "space",
    slug: "space",
    name: "Space",
    description: "Planets and cosmic discoveries.",
    puzzleCount: 30,
    difficultyLabel: "Easy to Hard",
    group: "discovery",
  },
  {
    id: "pixar",
    slug: "pixar",
    name: "Pixar",
    description: "Animated movie characters and adventures.",
    puzzleCount: 10,
    difficultyLabel: "Easy to Medium",
    group: "stories",
  },
  {
    id: "pokemon",
    slug: "pokemon",
    name: "Pokémon",
    description: "Game favorites.",
    puzzleCount: 20,
    difficultyLabel: "Mixed",
    group: "games",
  },
];

describe("category discovery", () => {
  it("searches names, descriptions, and topic labels with case and accent normalization", () => {
    expect(
      filterCategories(entries, "POKEMON", "all").map((entry) => entry.id),
    ).toEqual(["pokemon"]);
    expect(
      filterCategories(entries, "cosmic", "all").map((entry) => entry.id),
    ).toEqual(["space"]);
    expect(
      filterCategories(entries, "movies", "all").map((entry) => entry.id),
    ).toEqual(["pixar"]);
  });

  it("requires every search word while combining the selected topic", () => {
    expect(
      filterCategories(entries, "animated adventures", "stories").map(
        (entry) => entry.id,
      ),
    ).toEqual(["pixar"]);
    expect(filterCategories(entries, "animated adventures", "games")).toEqual(
      [],
    );
    expect(filterCategories(entries, "space animated", "all")).toEqual([]);
  });

  it("ignores surrounding whitespace and preserves catalog order", () => {
    expect(filterCategories(entries, "  ", "all")).toEqual(entries);
    expect(
      filterCategories(entries, "   game   favorites ", "all").map(
        (entry) => entry.id,
      ),
    ).toEqual(["pokemon"]);
  });

  it("assigns every themed source category to a browseable topic", () => {
    const allowedGroups = categoryGroups
      .filter((group) => group.id !== "all")
      .map((group) => group.id);
    for (const category of categories.filter(
      (item) => item.id !== "random-mix",
    )) {
      expect(allowedGroups, category.id).toContain(
        getCategoryGroup(category.id),
      );
    }
    expect(getCategoryGroup("random-mix")).toBe("all");
  });
});
