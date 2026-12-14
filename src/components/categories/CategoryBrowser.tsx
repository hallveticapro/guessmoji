"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Emoji } from "@/components/ui/Emoji";
import { getCategoryThemeStyle } from "@/lib/category-theme";
import { LastCategoryLink } from "./LastCategoryLink";
import {
  categoryGroups,
  filterCategories,
  type CategoryGroup,
  type CategoryListing,
} from "./category-browser";
import styles from "./categories.module.css";

export function CategoryBrowser({
  categories,
}: {
  categories: CategoryListing[];
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<CategoryGroup>("all");
  const searchRef = useRef<HTMLInputElement>(null);
  const themedCategories = useMemo(
    () => categories.filter((category) => category.id !== "random-mix"),
    [categories],
  );
  const filtered = useMemo(
    () => filterCategories(themedCategories, query, group),
    [themedCategories, query, group],
  );
  const randomMix = categories.find((category) => category.id === "random-mix");
  const hasFilters = query.trim().length > 0 || group !== "all";

  function clearFilters() {
    setQuery("");
    setGroup("all");
    searchRef.current?.focus();
  }

  return (
    <section className={styles.page}>
      <div className={styles.container}>
        <div className={styles.intro}>
          <div className={styles.heading}>
            <p className={styles.eyebrow}>A little clue. A big aha.</p>
            <h1>What are we guessing?</h1>
            <p className={styles.description}>
              Pick something your group loves. We’ll deal ten emoji clues. You
              bring the guesses.
            </p>
            <div className={styles.collectionStats}>
              <span>
                <Icon name="cards" size={18} /> {themedCategories.length} themed
                categories
              </span>
              <span>
                <Icon name="check" size={18} /> No sign-up. Just play.
              </span>
            </div>
          </div>
          {randomMix && (
            <Link
              href={`/play/${randomMix.slug}`}
              prefetch={false}
              className={styles.randomMix}
            >
              <div className={styles.randomArt} aria-hidden="true">
                <Emoji value="🎲" />
              </div>
              <div className={styles.randomCopy}>
                <span className={styles.randomEyebrow}>Can’t choose?</span>
                <h2>Mix it up.</h2>
                <p>Ten surprises from across the collection.</p>
                <span className={styles.randomAction}>
                  Play Random Mix <Icon name="arrow-right" size={19} />
                </span>
              </div>
            </Link>
          )}
        </div>

        <LastCategoryLink categories={categories} />

        <div className={styles.browse}>
          <div className={styles.browseHeading}>
            <h2>Find your kind of fun</h2>
            <Link href="/studio" prefetch={false} className={styles.studioLink}>
              <Icon name="plus" size={18} /> Make your own pack
            </Link>
          </div>
          <div className={styles.search}>
            <Icon name="search" size={21} />
            <label className={styles.srOnly} htmlFor="category-search">
              Search categories
            </label>
            <input
              id="category-search"
              ref={searchRef}
              type="search"
              value={query}
              placeholder="Search movies, animals, space…"
              autoComplete="off"
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && query) {
                  event.preventDefault();
                  setQuery("");
                }
              }}
              aria-controls="category-results"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
              >
                <Icon name="close" size={19} />
              </button>
            )}
          </div>
          <div
            className={styles.filters}
            role="group"
            aria-label="Filter by topic"
          >
            {categoryGroups.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.id === group}
                onClick={() => setGroup(item.id)}
              >
                <span aria-hidden="true">
                  <Emoji value={item.icon} />
                </span>
                {item.label}
              </button>
            ))}
          </div>
          <div className={styles.resultHeading}>
            <p role="status" aria-live="polite">
              {hasFilters
                ? `${filtered.length} ${filtered.length === 1 ? "category" : "categories"} found`
                : `All ${themedCategories.length} categories`}
            </p>
            {hasFilters && (
              <button type="button" onClick={clearFilters}>
                Reset filters <Icon name="close" size={14} />
              </button>
            )}
          </div>
          <div id="category-results" className={styles.grid}>
            {filtered.map((category) => (
              <Link
                key={category.id}
                href={`/play/${category.slug}`}
                prefetch={false}
                className={styles.card}
              >
                <div className={styles.cardTop}>
                  <span
                    className={styles.categoryArt}
                    style={getCategoryThemeStyle(category)}
                    aria-hidden="true"
                  >
                    <Emoji value={category.icon ?? "🧩"} />
                  </span>
                  <span className={styles.cardCount}>
                    {category.puzzleCount} clues
                  </span>
                </div>
                <h3>{category.name}</h3>
                <p className={styles.cardDescription}>{category.description}</p>
                <div className={styles.cardMeta}>
                  <span>{category.difficultyLabel}</span>
                  {category.recommendedGradeBand && (
                    <span>Grades {category.recommendedGradeBand}</span>
                  )}
                </div>
                <div className={styles.cardBottom}>
                  <span>Let’s play</span>
                  <span className={styles.cardArrow}>
                    <Icon name="arrow-right" size={18} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
          {filtered.length === 0 && (
            <div className={styles.empty}>
              <span className={styles.emptyArt} aria-hidden="true">
                <Emoji value="🔎" />
              </span>
              <h3>No categories found</h3>
              <p>Try a different word or explore another topic.</p>
              <button type="button" onClick={clearFilters}>
                Show all categories <Icon name="arrow-right" size={18} />
              </button>
            </div>
          )}
        </div>
        <p className={styles.roundNote}>
          <Icon name="shuffle" size={16} /> A fresh shuffle every time. Ten
          clues per round.
        </p>
      </div>
    </section>
  );
}
