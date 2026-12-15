import type { Category } from "@/types/puzzle";

export const categoryGroups = [
  { id: "all", label: "All categories", icon: "✨" },
  { id: "stories", label: "Movies & stories", icon: "🎬" },
  { id: "nature", label: "Nature", icon: "🌿" },
  { id: "food", label: "Food & treats", icon: "🍓" },
  { id: "games", label: "Games & sports", icon: "🎮" },
  { id: "discovery", label: "Explore & learn", icon: "🚀" },
  { id: "everyday", label: "Everyday & celebrations", icon: "🎉" },
] as const;

export type CategoryGroup = (typeof categoryGroups)[number]["id"];

const groupCategories: Record<
  Exclude<CategoryGroup, "all">,
  readonly string[]
> = {
  stories: [
    "disney-movies",
    "disney-princesses",
    "pixar",
    "marvel",
    "star-wars",
    "dreamworks",
    "video-game-movies",
    "kid-tv-shows",
    "animated-classics",
    "books",
    "fairy-tales",
    "myths",
    "harry-potter",
  ],
  nature: ["animals", "ocean-animals", "dinosaurs", "birds", "bugs", "plants"],
  food: [
    "fruit",
    "vegetables",
    "desserts",
    "snacks",
    "breakfast",
    "kitchen-tools",
  ],
  games: [
    "sports",
    "outdoor-games",
    "board-games",
    "party-games",
    "video-games",
    "arcade-classics",
    "pokemon",
    "minecraft",
    "amusement-park",
  ],
  discovery: [
    "science",
    "space",
    "weather",
    "math",
    "world-landmarks",
    "us-landmarks",
    "world-geography",
    "vehicles",
    "construction",
    "jobs",
    "robots",
    "national-parks",
  ],
  everyday: [
    "music-instruments",
    "music-genres",
    "art-supplies",
    "school-supplies",
    "camping",
    "holidays",
    "halloween",
    "winter-holidays",
    "summer-fun",
    "beach-day",
    "around-the-house",
    "literal-phrases",
    "idioms",
    "emotions",
  ],
};

const groupsByCategory = new Map(
  Object.entries(groupCategories).flatMap(([group, ids]) =>
    ids.map((id) => [id, group as Exclude<CategoryGroup, "all">] as const),
  ),
);

export type CategoryListing = Category & {
  puzzleCount: number;
  difficultyLabel: string;
  group: CategoryGroup;
};

export function getCategoryGroup(id: string): CategoryGroup {
  return groupsByCategory.get(id) ?? "all";
}

export function filterCategories(
  categories: readonly CategoryListing[],
  query: string,
  group: CategoryGroup,
): CategoryListing[] {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  return categories.filter((category) => {
    if (group !== "all" && category.group !== group) return false;
    const searchable = normalizeSearch(
      `${category.name} ${category.slug} ${category.description} ${categoryGroups.find((item) => item.id === category.group)?.label ?? ""}`,
    );
    return terms.every((term) => searchable.includes(term));
  });
}

function normalizeSearch(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}
