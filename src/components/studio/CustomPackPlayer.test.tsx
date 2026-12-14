// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CUSTOM_PACKS_STORAGE_KEY,
  serializePackLibrary,
} from "@/lib/custom-packs";
import { ROUND_HISTORY_STORAGE_KEY } from "@/components/game/round-history-storage";
import type { CustomPack } from "@/types/custom-pack";
import { CustomPackPlayer } from "./CustomPackPlayer";

const navigation = vi.hoisted(() => ({ query: "id=pack-1" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(navigation.query),
}));
(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const pack: CustomPack = {
  id: "pack-1",
  name: "Our space game",
  icon: "🚀",
  description: "Family clues",
  createdAt: 1,
  updatedAt: 1,
  cards: Array.from({ length: 12 }, (_, index) => ({
    id: `card-${index}`,
    answer: `Answer ${index + 1}`,
    emojis: "🚀🌙",
    hint: `Hint ${index + 1}`,
    explanation: `Explanation ${index + 1}`,
    difficulty: "easy",
  })),
};
let root: Root;
let container: HTMLDivElement;
function button(label: string) {
  const found = [...container.querySelectorAll("button")].find(
    (item) =>
      item.textContent?.trim() === label ||
      item.getAttribute("aria-label") === label,
  );
  if (!found) throw new Error(`Missing button ${label}`);
  return found;
}
async function render() {
  await act(async () => {
    root.render(<CustomPackPlayer />);
  });
  await flush();
}
async function flush() {
  await act(async () => {
    vi.advanceTimersByTime(0);
  });
}
async function click(label: string) {
  await act(async () => {
    button(label).click();
  });
}
beforeEach(() => {
  vi.useFakeTimers();
  navigation.query = "id=pack-1";
  window.localStorage.clear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("custom pack playback", () => {
  it("loads saved cards after hydration and keeps the built-in preferences and history", async () => {
    window.localStorage.setItem(
      CUSTOM_PACKS_STORAGE_KEY,
      serializePackLibrary([pack]),
    );
    window.localStorage.setItem("guessmoji:lastCategorySlug", "animals");
    window.localStorage.setItem("guessmoji:lastCategoryName", "Animals");
    const history = JSON.stringify({
      version: 1,
      categories: { animals: ["cat"] },
    });
    window.localStorage.setItem(ROUND_HISTORY_STORAGE_KEY, history);
    await render();
    expect(container.textContent).toContain("Our space game");
    expect(container.textContent).toContain("1 / 12");
    expect(container.textContent).not.toContain("Answer 1");
    await click("Hint");
    expect(container.textContent).toMatch(/Hint \d+/);
    expect(container.querySelector("h2")?.textContent ?? "").not.toMatch(
      /^Answer \d+/,
    );
    await click("Reveal");
    expect(container.querySelector("h2")?.textContent).toMatch(/^Answer \d+/);
    await click("Open game settings");
    expect(
      container.querySelector('a[href="/studio?pack=pack-1"]')?.textContent,
    ).toContain("Back to My Packs");
    await click("Close settings");
    for (let index = 0; index < pack.cards.length; index++) {
      if (index > 0) await click("Reveal");
      await click(index === pack.cards.length - 1 ? "Finish" : "Next");
    }
    expect(container.textContent).toContain("You finished Our space game");
    expect(
      container.querySelector('a[href="/studio?pack=pack-1"]')?.textContent,
    ).toContain("Back to My Packs");
    expect(window.localStorage.getItem("guessmoji:lastCategorySlug")).toBe(
      "animals",
    );
    expect(window.localStorage.getItem("guessmoji:lastCategoryName")).toBe(
      "Animals",
    );
    expect(window.localStorage.getItem(ROUND_HISTORY_STORAGE_KEY)).toBe(
      history,
    );
  });

  it("returns missing packs to the requested library selection", async () => {
    navigation.query = "id=missing%20pack";
    await render();
    expect(container.textContent).toContain("isn’t saved in this browser");
    expect(container.querySelector("a")?.getAttribute("href")).toBe(
      "/studio?pack=missing%20pack",
    );
    expect(
      container.querySelector('button[aria-label="Open game settings"]'),
    ).toBeNull();
  });

  it("provides a library return when the URL has no pack identifier", async () => {
    navigation.query = "";
    await render();
    expect(container.querySelector("a")?.getAttribute("href")).toBe("/studio");
  });

  it.each(["not-json", JSON.stringify({ version: 99, packs: [] })])(
    "preserves an unreadable library and offers recovery for %s",
    async (raw) => {
      window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, raw);
      await render();
      expect(container.textContent).toContain(
        "recover your library or import a backup",
      );
      expect(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY)).toBe(raw);
    },
  );

  it("handles denied storage without opening a game", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Denied", "SecurityError");
    });
    await render();
    expect(container.textContent).toContain("couldn’t be opened");
    expect(container.querySelector("h1")?.textContent).toContain(
      "find your pack",
    );
  });

  it("keeps incomplete drafts in the library and blocks their play route", async () => {
    const raw = serializePackLibrary([
      { ...pack, cards: [{ ...pack.cards[0], answer: "" }] },
    ]);
    window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, raw);
    await render();
    expect(container.textContent).toContain("needs a little more work");
    expect(container.textContent).toContain("add an answer");
    expect(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY)).toBe(raw);
  });

  it("keeps the current game snapshot when saved content changes in another tab", async () => {
    window.localStorage.setItem(
      CUSTOM_PACKS_STORAGE_KEY,
      serializePackLibrary([pack]),
    );
    await render();
    const other = {
      ...pack,
      name: "Changed elsewhere",
      cards: [{ ...pack.cards[0], answer: "Replacement answer" }],
    };
    window.localStorage.setItem(
      CUSTOM_PACKS_STORAGE_KEY,
      serializePackLibrary([other]),
    );
    await act(async () => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: CUSTOM_PACKS_STORAGE_KEY }),
      );
    });
    expect(container.textContent).toContain("Our space game");
    expect(container.textContent).toContain("1 / 12");
    await click("Reveal");
    expect(container.querySelector("h2")?.textContent).toMatch(/^Answer \d+/);
    expect(container.textContent).not.toContain("Replacement answer");
  });

  it("changes the loaded snapshot when the requested pack changes", async () => {
    const second = {
      ...pack,
      id: "pack-2",
      name: "Second game",
      cards: [{ ...pack.cards[0], answer: "New secret" }],
    };
    window.localStorage.setItem(
      CUSTOM_PACKS_STORAGE_KEY,
      serializePackLibrary([pack, second]),
    );
    await render();
    await click("Reveal");
    navigation.query = "id=pack-2";
    await render();
    expect(container.textContent).toContain("Second game");
    expect(container.textContent).toContain("1 / 1");
    expect(container.textContent).not.toContain("New secret");
    await click("Reveal");
    expect(container.querySelector("h2")?.textContent).toBe("New secret");
  });
});
