"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Emoji } from "@/components/ui/Emoji";
import styles from "./categories.module.css";
import type { Category } from "@/types/puzzle";
import { LAST_CATEGORY_SLUG_KEY, resolveLastCategory } from "./last-category";

type LastCategoryLinkProps = {
  categories: Category[];
};

export function LastCategoryLink({ categories }: LastCategoryLinkProps) {
  const [lastCategory, setLastCategory] = useState<Category | null>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      try {
        const savedSlug = window.localStorage.getItem(LAST_CATEGORY_SLUG_KEY);
        const { category, shouldClearSavedSlug } = resolveLastCategory(
          categories,
          savedSlug,
        );

        setLastCategory(category);

        if (shouldClearSavedSlug) {
          window.localStorage.removeItem(LAST_CATEGORY_SLUG_KEY);
        }
      } catch {
        setLastCategory(null);
      }
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [categories]);

  if (!lastCategory) {
    return null;
  }

  return (
    <div className={styles.lastPlayed}>
      <span className={styles.lastArt} aria-hidden="true">
        <Emoji value={lastCategory.icon ?? "🧩"} />
      </span>
      <div className={styles.lastCopy}>
        <p>Last played</p>
        <strong>{lastCategory.name}</strong>
      </div>
      <Link
        href={`/play/${lastCategory.slug}`}
        prefetch={false}
        className={styles.lastAction}
      >
        Play another round <Icon name="arrow-right" size={18} />
      </Link>
    </div>
  );
}
