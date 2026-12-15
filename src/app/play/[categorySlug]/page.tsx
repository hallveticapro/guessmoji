import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GameBoard } from "@/components/game/GameBoard";
import { SOURCE_CATEGORY_ROUND_COUNT } from "@/components/game/round-history";
import {
  getAllCategories,
  getCategoryBySlug,
  getPuzzlesByCategoryId,
  getRandomMixPuzzlePool,
  RANDOM_MIX_SESSION_COUNT,
} from "@/lib/puzzles";

type PlayPageProps = {
  params: Promise<{
    categorySlug: string;
  }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllCategories().map((category) => ({
    categorySlug: category.slug,
  }));
}

export async function generateMetadata({
  params,
}: PlayPageProps): Promise<Metadata> {
  const { categorySlug } = await params;
  const category = getCategoryBySlug(categorySlug);

  return {
    title: category ? `Play ${category.name}` : "Category Not Found",
    description: category
      ? `Play the ${category.name} Guessmoji category.`
      : "Choose a valid Guessmoji category.",
  };
}

export default async function PlayPage({ params }: PlayPageProps) {
  const { categorySlug } = await params;
  const category = getCategoryBySlug(categorySlug);

  if (!category) notFound();

  const mixed = category.id === "random-mix";
  const puzzles = mixed
    ? getRandomMixPuzzlePool()
    : getPuzzlesByCategoryId(category.id);
  if (!puzzles.length) notFound();

  const cards = puzzles.map((puzzle) => {
    const card = { ...puzzle };
    delete card.tags;
    return card;
  });

  return (
    <GameBoard
      key={category.id}
      category={category}
      categories={
        mixed ? getAllCategories().map(({ id, name }) => ({ id, name })) : []
      }
      initialPuzzles={cards}
      sessionPuzzleCount={
        mixed ? RANDOM_MIX_SESSION_COUNT : SOURCE_CATEGORY_ROUND_COUNT
      }
    />
  );
}
