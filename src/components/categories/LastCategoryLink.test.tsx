// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LastCategoryLink } from "./LastCategoryLink";
import { LAST_CATEGORY_SLUG_KEY } from "./last-category";
import type { Category } from "@/types/puzzle";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const categories = [
  {
    id: "pixar",
    name: "Pixar",
    slug: "pixar",
    description: "Pixar movie clues.",
    icon: "💡",
    colorTheme: "amber",
    recommendedGradeBand: "2-6",
  },
] satisfies Category[];

describe("LastCategoryLink", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    vi.restoreAllMocks();
    vi.useRealTimers();
    container.remove();
    window.localStorage.clear();
  });

  function render() {
    act(() => root.render(<LastCategoryLink categories={categories} />));
    act(() => vi.runAllTimers());
  }

  it("renders a saved category only when the slug is valid", () => {
    window.localStorage.setItem(LAST_CATEGORY_SLUG_KEY, "pixar");
    render();
    expect(container.textContent).toContain("Last played");
    expect(container.querySelector("a")?.getAttribute("href")).toBe(
      "/play/pixar",
    );
    expect(window.localStorage.getItem(LAST_CATEGORY_SLUG_KEY)).toBe("pixar");
  });

  it("hides and clears a stale saved slug", () => {
    window.localStorage.setItem(LAST_CATEGORY_SLUG_KEY, "retired-category");
    render();
    expect(container.textContent).not.toContain("Last played");
    expect(container.querySelector("a")).toBeNull();
    expect(window.localStorage.getItem(LAST_CATEGORY_SLUG_KEY)).toBeNull();
  });

  it("updates the previous category when a different tab plays or clears it", () => {
    render();
    expect(container.querySelector("a")).toBeNull();
    window.localStorage.setItem(LAST_CATEGORY_SLUG_KEY, "pixar");
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: LAST_CATEGORY_SLUG_KEY,
          newValue: "pixar",
        }),
      );
    });
    expect(container.querySelector("a")?.getAttribute("href")).toBe(
      "/play/pixar",
    );
    window.localStorage.clear();
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
    });
    expect(container.querySelector("a")).toBeNull();
  });
  it("hides a retired slug even if clearing it is denied", () => {
    window.localStorage.setItem(LAST_CATEGORY_SLUG_KEY, "retired");
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new DOMException("Denied", "SecurityError");
    });
    expect(render).not.toThrow();
    expect(container.querySelector("a")).toBeNull();
  });

  it("keeps category browsing available when storage reads are denied", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Access denied", "SecurityError");
    });
    expect(render).not.toThrow();
    expect(container.querySelector("a")).toBeNull();
  });
});
