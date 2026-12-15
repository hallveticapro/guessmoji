"use client";

import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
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

// Keep a search in this tab only for the return trip from a game.
let onReturn: { query: string; group: CategoryGroup } | undefined;

export function CategoryBrowser({
  categories,
}: {
  categories: CategoryListing[];
}) {
  const [query, setQuery] = useState(() => onReturn?.query ?? "");
  const [group, setGroup] = useState<CategoryGroup>(
    () => onReturn?.group ?? "all",
  );
  const selectedTopic = useRef<HTMLButtonElement>(null);
  function rememberSelection() {
    onReturn = { query, group };
  }

  useLayoutEffect(() => {
    onReturn = undefined;
    const topic = selectedTopic.current;
    const row = topic?.parentElement;
    if (!topic || !row || row.scrollWidth <= row.clientWidth) return;
    const left = topic.offsetLeft - row.scrollLeft;
    if (left < 0 || left + topic.offsetWidth > row.clientWidth)
      row.scrollLeft =
        topic.offsetLeft - (row.clientWidth - topic.offsetWidth) / 2;
  }, [group]);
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
            <h1>Choose a category</h1>
            <p className={styles.description}>
              Ten clues per round. Freshly shuffled.
            </p>
          </div>
          <div className={styles.introActions}>
            {randomMix && (
              <Link
                href={`/play/${randomMix.slug}`}
                onNavigate={rememberSelection}
                prefetch={false}
                className={styles.randomMix}
              >
                <span className={styles.randomArt} aria-hidden="true">
                  <Emoji value="🎲" />
                </span>
                Play Random Mix <Icon name="arrow-right" size={18} />
              </Link>
            )}
            <Link href="/studio" prefetch={false} className={styles.studioLink}>
              <Icon name="plus" size={17} /> Make a pack
            </Link>
          </div>
        </div>

        <LastCategoryLink
          categories={categories}
          onNavigate={rememberSelection}
        />

        <div className={styles.browse}>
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
              placeholder="Search movies, animals…"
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
                ref={item.id === group ? selectedTopic : undefined}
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
                onNavigate={rememberSelection}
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
                <h2>{category.name}</h2>
                <p className={styles.cardDescription}>{category.description}</p>
                <div className={styles.cardMeta}>
                  <span>{category.difficultyLabel}</span>
                  {category.recommendedGradeBand && (
                    <span>Grades {category.recommendedGradeBand}</span>
                  )}
                </div>
                <span className={styles.cardArrow} aria-hidden="true">
                  <Icon name="arrow-right" size={18} />
                </span>
              </Link>
            ))}
          </div>
          {filtered.length === 0 && (
            <div className={styles.empty}>
              <span className={styles.emptyArt} aria-hidden="true">
                <Emoji value="🔎" />
              </span>
              <h2>No categories found</h2>
              <p>Try a different word or explore another topic.</p>
              <button type="button" onClick={clearFilters}>
                Show all categories <Icon name="arrow-right" size={18} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
