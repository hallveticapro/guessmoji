// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CategoryBrowser } from "./CategoryBrowser";
import type { CategoryListing } from "./category-browser";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const categories: CategoryListing[] = [
  {
    id: "pixar",
    slug: "pixar",
    name: "Pixar",
    description: "Animated movie adventures.",
    icon: "💡",
    puzzleCount: 10,
    difficultyLabel: "Easy to Medium",
    group: "stories",
  },
  {
    id: "space",
    slug: "space",
    name: "Space",
    description: "Planets and distant discoveries.",
    icon: "🚀",
    puzzleCount: 30,
    difficultyLabel: "Easy to Hard",
    group: "discovery",
  },
  {
    id: "animals",
    slug: "animals",
    name: "Animals",
    description: "Wildlife and familiar friends.",
    icon: "🐾",
    puzzleCount: 20,
    difficultyLabel: "Easy to Medium",
    group: "nature",
  },
  {
    id: "random-mix",
    slug: "random-mix",
    name: "Random Mix",
    description: "A shuffled cross-category game.",
    icon: "🎲",
    puzzleCount: 10,
    difficultyLabel: "Mixed",
    group: "all",
  },
];

let root: Root;
let container: HTMLDivElement;

function button(label: string) {
  const match = [
    ...container.querySelectorAll<HTMLButtonElement>("button"),
  ].find(
    (item) =>
      item.textContent?.includes(label) ||
      item.getAttribute("aria-label") === label,
  );
  if (!match) throw new Error(`Button ${label} not found`);
  return match;
}

function search(value: string) {
  const input = container.querySelector<HTMLInputElement>(
    'input[type="search"]',
  );
  if (!input) throw new Error("Search input not found");
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set?.call(input, value);
  act(() => input.dispatchEvent(new Event("input", { bubbles: true })));
}

function visibleCategories() {
  return [...container.querySelectorAll("#category-results h3")].map(
    (item) => item.textContent,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(<CategoryBrowser categories={categories} />));
  act(() => vi.runAllTimers());
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("CategoryBrowser", () => {
  it("keeps Random Mix prominent and links every source pack with its full pool count", () => {
    expect(
      container.querySelector('a[href="/play/random-mix"]')?.textContent,
    ).toContain("Play Random Mix");
    expect(visibleCategories()).toEqual(["Pixar", "Space", "Animals"]);
    expect(
      container.querySelector('a[href="/play/space"]')?.textContent,
    ).toContain("30 clues");
    expect(container.textContent).toContain("Ten clues per round");
  });

  it("filters cards as the host types, then clears the search and keeps focus", () => {
    search("PLANETS");
    expect(visibleCategories()).toEqual(["Space"]);
    expect(container.querySelector('[role="status"]')?.textContent).toBe(
      "1 category found",
    );
    act(() => button("Clear search").click());
    expect(visibleCategories()).toEqual(["Pixar", "Space", "Animals"]);
    expect(document.activeElement).toBe(container.querySelector("input"));
  });

  it("combines topic and search and offers recovery when nothing matches", () => {
    act(() => button("Nature").click());
    expect(visibleCategories()).toEqual(["Animals"]);
    search("space");
    expect(visibleCategories()).toEqual([]);
    expect(container.textContent).toContain("No categories found");
    act(() => button("Show all categories").click());
    expect(visibleCategories()).toEqual(["Pixar", "Space", "Animals"]);
    expect(button("All categories").getAttribute("aria-pressed")).toBe("true");
  });

  it("clears only search with Escape while preserving the chosen topic", () => {
    act(() => button("Nature").click());
    search("missing");
    act(() =>
      container
        .querySelector("input")
        ?.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
        ),
    );
    expect(visibleCategories()).toEqual(["Animals"]);
    expect(button("Nature").getAttribute("aria-pressed")).toBe("true");
  });
});
