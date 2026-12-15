"use client";

import { readPreference } from "@/lib/browser-preferences";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/Icon";
import { Emoji } from "@/components/ui/Emoji";
import styles from "./categories.module.css";
import type { Category } from "@/types/puzzle";
import { LAST_CATEGORY_SLUG_KEY, resolveLastCategory } from "./last-category";

type LastCategoryLinkProps = {
  categories: Category[];
  onNavigate?: () => void;
};

function readSlug() {
  return readPreference(LAST_CATEGORY_SLUG_KEY);
}

function subscribe(refresh: () => void) {
  function update(event: StorageEvent) {
    if (event.key === LAST_CATEGORY_SLUG_KEY || event.key === null) refresh();
  }
  window.addEventListener("storage", update);
  return () => window.removeEventListener("storage", update);
}

export function LastCategoryLink({
  categories,
  onNavigate,
}: LastCategoryLinkProps) {
  const slug = useSyncExternalStore(subscribe, readSlug, () => null);
  const { category: lastCategory, shouldClearSavedSlug } = resolveLastCategory(
    categories,
    slug,
  );

  useEffect(() => {
    if (!shouldClearSavedSlug || readSlug() !== slug) return;
    try {
      window.localStorage.removeItem(LAST_CATEGORY_SLUG_KEY);
    } catch {
      return;
    }
  }, [slug, shouldClearSavedSlug]);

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
        onNavigate={onNavigate}
        className={styles.lastAction}
      >
        Play another round <Icon name="arrow-right" size={18} />
      </Link>
    </div>
  );
}
