import type { Metadata } from "next";
import { CategoryBrowser } from "@/components/categories/CategoryBrowser";
import { getCategoryGroup } from "@/components/categories/category-browser";
import {
  getAllCategories,
  getPuzzlesByCategoryId,
  RANDOM_MIX_SESSION_COUNT,
} from "@/lib/puzzles";
import type { PuzzleDifficulty } from "@/types/puzzle";

const difficultyLabels: Record<PuzzleDifficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Find your next Guessmoji game. Browse themed categories or jump into a ten-card Random Mix.",
};

export default function CategoriesPage() {
  const categories = getAllCategories().map((category) => {
    const puzzles = getPuzzlesByCategoryId(category.id);
    const difficulties = new Set(puzzles.map((puzzle) => puzzle.difficulty));
    const difficultyLabel = [...difficulties]
      .sort(
        (a, b) =>
          ["easy", "medium", "hard"].indexOf(a) -
          ["easy", "medium", "hard"].indexOf(b),
      )
      .map((difficulty) => difficultyLabels[difficulty]);

    return {
      ...category,
      puzzleCount:
        category.id === "random-mix"
          ? RANDOM_MIX_SESSION_COUNT
          : puzzles.length,
      difficultyLabel:
        difficultyLabel.length > 1
          ? `${difficultyLabel[0]} to ${difficultyLabel.at(-1)}`
          : (difficultyLabel[0] ?? "Mixed"),
      group: getCategoryGroup(category.id),
    };
  });

  return <CategoryBrowser categories={categories} />;
}
