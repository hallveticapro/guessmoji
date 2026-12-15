import { savePreference } from "@/lib/browser-preferences";
import { useEffect } from "react";
import type { Category } from "@/types/puzzle";
import { LAST_CATEGORY_SLUG_KEY } from "@/components/categories/last-category";

const LAST_CATEGORY_NAME_KEY = "guessmoji:lastCategoryName";

export function useLastCategoryPersistence(category: Category, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    savePreference(LAST_CATEGORY_SLUG_KEY, category.slug);
    savePreference(LAST_CATEGORY_NAME_KEY, category.name);
  }, [category.name, category.slug, enabled]);
}
