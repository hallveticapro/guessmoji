// @vitest-environment jsdom

import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GameBoard } from "@/components/game/GameBoard";
import { ROUND_HISTORY_STORAGE_KEY } from "@/components/game/round-history-storage";
import type { Category, Puzzle } from "@/types/puzzle";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const categories = [
  {
    id: "pixar",
    name: "Pixar",
    slug: "pixar",
    description: "Animated favorites.",
    icon: "🚀",
  },
  {
    id: "random-mix",
    name: "Random Mix",
    slug: "random-mix",
    description: "A shuffled mix.",
    icon: "🎲",
  },
] satisfies Category[];

const puzzle = {
  id: "toy-story",
  answer: "Toy Story",
  emojis: "🤠🚀🧸",
  categoryId: "pixar",
  difficulty: "easy",
  hint: "Toys go on adventures.",
  details: "Released: 1995",
  explanation: "Cowboy, space ranger, and toys point to Toy Story.",
  funFact: "Toy Story was Pixar's first feature film.",
  tags: ["pixar"],
} satisfies Puzzle;

const sourcePuzzles = Array.from({ length: 20 }, (_, index) => ({
  ...puzzle,
  id: `source-${index + 1}`,
  answer: `Source answer ${index + 1}`,
  categoryId: "pixar",
})) satisfies Puzzle[];

describe("GameBoard", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("hides the Random Mix source category until answer reveal", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <GameBoard
          category={categories[1]}
          categories={categories}
          initialPuzzles={[puzzle]}
          sessionPuzzleCount={1}
        />,
      );
    });

    expect(container.textContent).not.toContain("Pixar");
    expect(container.textContent).not.toContain("Toy Story");

    await act(async () => {
      await new Promise((resolve) => {
        window.setTimeout(resolve, 0);
      });
    });

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    });

    expect(container.textContent).toContain("Category");
    expect(container.textContent).toContain("Pixar");
    expect(container.textContent).toContain("Toy Story");

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("limits a source category to a ten-card round", async () => {
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);

    await flushEffects();

    expect(container.textContent).toContain("1 / 10");

    await unmountGameBoard(root, container);
  });

  it("starts a new source round with cards not seen in the first round", async () => {
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);

    await flushEffects();
    expect(container.textContent).toContain("1 / 10");
    const firstRoundIds = await revealRound(
      container,
      sourcePuzzles.length / 2,
    );

    expect(container.textContent).toContain("Pixar");
    expect(container.textContent).toContain("You finished round 1 of 2");
    expect(container.textContent).toContain("10 fresh clues left.");
    expect(container.textContent).not.toContain("Category complete");
    expect(document.activeElement).toBe(container.querySelector("h1"));

    await act(async () => {
      clickButton(container, "Play Again");
    });
    const secondRoundIds = await revealRound(
      container,
      sourcePuzzles.length / 2,
    );

    expect(secondRoundIds.filter((id) => firstRoundIds.includes(id))).toEqual(
      [],
    );
    expect(container.textContent).toContain("Category complete");
    expect(container.textContent).toContain("All 20 clues drawn.");
    expect(container.textContent).not.toContain("fresh clues left");

    await unmountGameBoard(root, container);
  });

  it("does not invent a round number for a partially restored category", async () => {
    window.localStorage.setItem(
      ROUND_HISTORY_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        categories: { pixar: sourcePuzzles.slice(0, 9).map((item) => item.id) },
      }),
    );
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);
    try {
      await flushEffects();
      await revealRound(container, 10);
      expect(container.querySelector("h1")?.textContent).toBe(
        "You finished a round",
      );
      expect(container.textContent).toContain("1 fresh clue left.");
      expect(container.textContent).not.toContain("Category complete");
    } finally {
      await unmountGameBoard(root, container);
    }
  });

  it.each(["quota", "blocked", "future"])(
    "remembers this session’s fresh clues when browser history is unavailable (%s)",
    async (cause) => {
      const future = JSON.stringify({
        version: 2,
        categories: { pixar: ["future"] },
      });
      if (cause === "future")
        window.localStorage.setItem(ROUND_HISTORY_STORAGE_KEY, future);
      if (cause === "blocked")
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
          throw new Error("Access denied");
        });
      if (cause === "quota")
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
          throw new Error("Full");
        });
      const { container, root } = renderGameBoard(categories[0], sourcePuzzles);
      try {
        await flushEffects();
        const first = await revealRound(container, 10);
        await act(async () => clickButton(container, "Play Again"));
        const second = await revealRound(container, 10);
        expect(new Set([...first, ...second]).size).toBe(20);
        expect(container.textContent).toContain("All 20 clues drawn.");
        await act(async () => clickButton(container, "Play Again"));
        expect(container.textContent).toContain("1 / 10");
        if (cause === "future")
          expect(window.localStorage.getItem(ROUND_HISTORY_STORAGE_KEY)).toBe(
            future,
          );
      } finally {
        await unmountGameBoard(root, container);
      }
    },
  );

  it("does not consume a source round when the timer changes", async () => {
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);

    await flushEffects();
    const historyBeforeTimerChange = window.localStorage.getItem(
      ROUND_HISTORY_STORAGE_KEY,
    );

    await act(async () => {
      clickButton(container, "Open game settings");
    });
    await act(async () => {
      changeTimerInput(container, "30");
      clickButton(container, "Apply");
    });
    await flushEffects();

    expect(window.localStorage.getItem(ROUND_HISTORY_STORAGE_KEY)).toBe(
      historyBeforeTimerChange,
    );
    expect(container.textContent).toContain("1 / 10");

    await unmountGameBoard(root, container);
  });

  it("keeps the timer stopped when duration changes after revealing an answer", async () => {
    vi.useFakeTimers();
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);

    try {
      await flushFakeEffects();
      await act(async () => {
        clickButton(container, "Open game settings");
      });
      await act(async () => {
        changeTimerInput(container, "30");
        clickButton(container, "Apply");
      });
      await flushFakeEffects();

      await act(async () => {
        clickButton(container, "Reveal");
      });
      await act(async () => {
        clickButton(container, "Open game settings");
      });
      await act(async () => {
        changeTimerInput(container, "45");
        clickButton(container, "Apply");
      });

      const timerBeforeTick = readDisplayedTimer(container);
      expect(timerBeforeTick).toBe("45s");

      await act(async () => {
        vi.advanceTimersByTime(1000);
      });

      expect(readDisplayedTimer(container)).toBe(timerBeforeTick);
    } finally {
      await unmountGameBoard(root, container);
      vi.useRealTimers();
    }
  });

  it("restarts the current source round without consuming another block", async () => {
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);

    await flushEffects();
    const currentRoundIds = readStoredCategoryIds("pixar");

    await act(async () => {
      clickButton(container, "Reveal");
    });
    await act(async () => {
      clickButton(container, "Next");
    });
    await act(async () => {
      clickButton(container, "Open game settings");
    });
    await act(async () => {
      clickButton(container, "Restart");
    });
    await act(async () => {
      clickButton(container, "Reveal");
    });

    expect(container.querySelector("h2")?.textContent?.trim()).toBe(
      "Source answer 1",
    );
    expect(readStoredCategoryIds("pixar")).toEqual(currentRoundIds);

    await unmountGameBoard(root, container);
  });

  it("preserves source history across remounts and resets after a full cycle", async () => {
    const firstRender = renderGameBoard(categories[0], sourcePuzzles);
    await flushEffects();
    const firstRoundIds = readStoredCategoryIds("pixar");
    await unmountGameBoard(firstRender.root, firstRender.container);

    const secondRender = renderGameBoard(categories[0], sourcePuzzles);
    await flushEffects();
    const secondRoundIds = readStoredCategoryIds("pixar");
    await unmountGameBoard(secondRender.root, secondRender.container);

    const thirdRender = renderGameBoard(categories[0], sourcePuzzles);
    await flushEffects();
    const thirdRoundIds = readStoredCategoryIds("pixar");

    expect(secondRoundIds).toHaveLength(sourcePuzzles.length);
    expect(secondRoundIds.slice(0, firstRoundIds.length)).toEqual(
      firstRoundIds,
    );
    expect(thirdRoundIds).toEqual(firstRoundIds);

    await unmountGameBoard(thirdRender.root, thirdRender.container);
  });

  it("keeps the same source round cards when Shuffle is used", async () => {
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);

    await flushEffects();
    expect(container.textContent).toContain("1 / 10");
    const originalIds = await revealRound(
      container,
      sourcePuzzles.length / 2,
      false,
    );

    await act(async () => {
      clickButton(container, "Open game settings");
    });
    await act(async () => {
      clickButton(container, "Shuffle");
    });

    const shuffledIds = await revealRound(
      container,
      sourcePuzzles.length / 2,
      false,
    );

    expect(new Set(shuffledIds)).toEqual(new Set(originalIds));

    await unmountGameBoard(root, container);
  });

  it("recovers from malformed source history storage", async () => {
    window.localStorage.setItem(ROUND_HISTORY_STORAGE_KEY, "not-json");

    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);

    await flushEffects();

    expect(container.textContent).toContain("1 / 10");
    const document = JSON.parse(
      window.localStorage.getItem(ROUND_HISTORY_STORAGE_KEY) ?? "{}",
    ) as { categories?: Record<string, string[]> };
    expect(document.categories?.pixar).toHaveLength(10);

    await unmountGameBoard(root, container);
  });

  it("keeps Random Mix at its configured ten-card session count", async () => {
    const randomMixPuzzles = Array.from({ length: 25 }, (_, index) => ({
      ...puzzle,
      id: `mix-${index + 1}`,
      answer: `Mix answer ${index + 1}`,
      categoryId: "pixar",
    })) satisfies Puzzle[];
    const { container, root } = renderGameBoard(
      categories[1],
      randomMixPuzzles,
      10,
    );

    await flushEffects();

    expect(container.textContent).toContain("1 / 10");
    expect(window.localStorage.getItem(ROUND_HISTORY_STORAGE_KEY)).toBeNull();
    await revealRound(container, 10);
    expect(container.textContent).toContain("Round complete");
    expect(container.textContent).not.toContain("Category complete");
    expect(container.textContent).not.toContain("fresh clues left");

    await unmountGameBoard(root, container);
  });
  it("plays a full twelve-card custom deck without reading or writing round history", async () => {
    const customCategory = {
      ...categories[0],
      id: "custom-pack",
      slug: "custom-pack",
      name: "My pack",
    };
    const customPuzzles = sourcePuzzles.slice(0, 12).map((item) => ({
      ...item,
      categoryId: customCategory.id,
    }));
    window.localStorage.setItem(ROUND_HISTORY_STORAGE_KEY, "existing history");
    const readStorage = vi.spyOn(Storage.prototype, "getItem");
    const writeStorage = vi.spyOn(Storage.prototype, "setItem");
    const { container, root } = renderGameBoard(
      customCategory,
      customPuzzles,
      undefined,
      { useRoundHistory: false, rememberCategory: false },
    );

    try {
      await flushEffects();
      expect(container.textContent).toContain("1 / 12");
      const answers = await revealRound(container, 12);
      expect(new Set(answers)).toEqual(
        new Set(customPuzzles.map((item) => item.answer)),
      );
      expect(container.textContent).toContain("12 Guessmoji cards played.");

      await act(async () => clickButton(container, "Play Again"));
      expect(container.textContent).toContain("1 / 12");
      expect(
        readStorage.mock.calls.some(
          ([key]) => key === ROUND_HISTORY_STORAGE_KEY,
        ),
      ).toBe(false);
      expect(
        writeStorage.mock.calls.some(
          ([key]) => key === ROUND_HISTORY_STORAGE_KEY,
        ),
      ).toBe(false);
    } finally {
      await unmountGameBoard(root, container);
    }
  });

  it("plays custom cards with both studio exits and preserves the last built-in category", async () => {
    window.localStorage.setItem("guessmoji:lastCategorySlug", "pixar");
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    const clickButton = async (label: string) => {
      const button = [...container.querySelectorAll("button")].find(
        (element) =>
          element.textContent?.trim() === label ||
          element.getAttribute("aria-label") === label,
      );
      expect(button, label).toBeDefined();
      await act(async () => button!.click());
    };

    try {
      await act(async () => {
        root.render(
          <GameBoard
            category={{
              ...categories[0],
              id: "custom-pack",
              slug: "custom-pack",
              name: "My pack",
            }}
            categories={[]}
            initialPuzzles={[puzzle]}
            rememberCategory={false}
            useRoundHistory={false}
            returnHref="/studio?pack=example"
            returnLabel="Back to My Packs"
          />,
        );
      });
      await act(async () => {
        await new Promise((resolve) => window.setTimeout(resolve, 0));
      });
      expect(container.textContent).not.toContain(puzzle.answer);
      expect(window.localStorage.getItem("guessmoji:lastCategorySlug")).toBe(
        "pixar",
      );

      await clickButton("Hint");
      expect(container.textContent).toContain(puzzle.hint);
      expect(container.textContent).not.toContain(puzzle.answer);
      await clickButton("Reveal");
      expect(container.textContent).toContain(puzzle.answer);
      await clickButton("Open game settings");
      expect(
        container.querySelector('a[href="/studio?pack=example"]')?.textContent,
      ).toBe("Back to My Packs");
      await clickButton("Close settings");
      await clickButton("Finish");
      expect(container.textContent).toContain("You finished My pack");
      expect(
        container.querySelector('a[href="/studio?pack=example"]')?.textContent,
      ).toBe("Back to My Packs");
    } finally {
      await act(async () => root.unmount());
      container.remove();
    }
  });
  it("does not start a saved timer after a host reveals the very first frame", async () => {
    vi.useFakeTimers();
    window.localStorage.setItem("guessmoji:timerSeconds", "12");
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);
    try {
      await act(async () => {
        await Promise.resolve();
      });
      await act(async () => clickButton(container, "Reveal"));
      await flushFakeEffects();
      await act(async () => {
        vi.advanceTimersByTime(2500);
      });
      expect(readDisplayedTimer(container)).toBe("12s");
      expect(container.querySelector("h2")?.textContent).toBe(
        "Source answer 1",
      );
    } finally {
      await unmountGameBoard(root, container);
      vi.useRealTimers();
    }
  });

  it("preserves fractional seconds through pause, settings and resume and never reveals on expiry", async () => {
    vi.useFakeTimers();
    window.localStorage.setItem("guessmoji:timerSeconds", "5");
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);
    const advance = (ms: number) =>
      act(async () => {
        vi.advanceTimersByTime(ms);
      });
    const click = (label: string) =>
      act(async () => {
        clickButton(container, label);
      });
    try {
      await flushFakeEffects();
      await advance(1420);
      expect(readDisplayedTimer(container)).toBe("4s");
      await click("Pause timer, 4s");
      await advance(6000);
      expect(readDisplayedTimer(container)).toBe("4s");
      await click("Resume timer, 4s");
      await advance(579);
      expect(readDisplayedTimer(container)).toBe("4s");
      await click("Open game settings");
      await advance(5000);
      expect(readDisplayedTimer(container)).toBe("4s");
      await click("Close settings");
      await advance(1);
      expect(readDisplayedTimer(container)).toBe("3s");
      await advance(3000);
      expect(readDisplayedTimer(container)).toBe("0s");
      expect(container.textContent).toContain("Time’s up!");
      expect(container.textContent).not.toContain("Source answer");
      await click("Restart timer, 0s");
      expect(readDisplayedTimer(container)).toBe("5s");
      await advance(1000);
      await click("Reveal");
      await advance(2000);
      expect(readDisplayedTimer(container)).toBe("4s");
      await click("Hide answer");
      await advance(2000);
      expect(readDisplayedTimer(container)).toBe("4s");
      await click("Reveal");
      await click("Next");
      expect(readDisplayedTimer(container)).toBe("5s");
      await click("Open game settings");
      await click("Off");
      expect(readDisplayedTimer(container)).toBeUndefined();
      expect(window.localStorage.getItem("guessmoji:timerSeconds")).toBe("0");
    } finally {
      await unmountGameBoard(root, container);
      vi.useRealTimers();
    }
  });

  it("catches up after a delayed tick and cancels the old clock on restart", async () => {
    vi.useFakeTimers();
    const now = vi.spyOn(performance, "now").mockReturnValue(250);
    window.localStorage.setItem("guessmoji:timerSeconds", "30");
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);
    try {
      await flushFakeEffects();
      now.mockReturnValue(18_750);
      await act(async () => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      expect(readDisplayedTimer(container)).toBe("12s");
      await act(async () => {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "r" }));
      });
      expect(readDisplayedTimer(container)).toBe("30s");
      now.mockReturnValue(31_000);
      await act(async () => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      expect(readDisplayedTimer(container)).toBe("18s");
    } finally {
      await unmountGameBoard(root, container);
      now.mockRestore();
      vi.useRealTimers();
    }
  });

  it("respects browser shortcuts, focus, composition and the active modal", async () => {
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);
    const key = async (
      key: string,
      options: KeyboardEventInit = {},
      target: EventTarget = window,
    ) => {
      const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...options,
      });
      await act(async () => {
        target.dispatchEvent(event);
      });
      return event.defaultPrevented;
    };
    try {
      await flushEffects();
      for (const options of [
        { ctrlKey: true },
        { altKey: true },
        { metaKey: true },
        { isComposing: true },
        { repeat: true },
      ]) {
        expect(await key("ArrowRight", options)).toBe(false);
      }
      expect(await key(" ", {}, container.querySelector("button")!)).toBe(
        false,
      );
      expect(container.textContent).not.toContain("Source answer");
      const opener = container.querySelector<HTMLButtonElement>(
        'button[aria-label="Open game settings"]',
      )!;
      opener.focus();
      await act(async () => {
        opener.click();
      });
      const input =
        container.querySelector<HTMLInputElement>("#timer-seconds")!;
      expect(document.activeElement?.getAttribute("aria-label")).toBe(
        "Close settings",
      );
      expect(await key("ArrowRight", {}, input)).toBe(false);
      expect(await key(" ")).toBe(false);
      expect(await key("h")).toBe(false);
      expect(container.textContent).not.toContain(puzzle.hint);
      expect(await key("Escape", {}, input)).toBe(true);
      expect(container.querySelector("dialog")).toBeNull();
      expect(document.activeElement).toBe(opener);
      expect(container.textContent).toContain("1 / 10");
      expect(await key("h")).toBe(true);
      expect(container.textContent).toContain(puzzle.hint);
      expect(await key(" ")).toBe(true);
      expect(container.textContent).toContain("Source answer 1");
      expect(container.textContent).not.toContain(puzzle.hint);
      expect(await key("Escape")).toBe(true);
      expect(container.textContent).not.toContain("Source answer");
      await key("ArrowRight");
      expect(container.textContent).toContain("2 / 10");
      await key("ArrowLeft");
      expect(container.textContent).toContain("1 / 10");
    } finally {
      await unmountGameBoard(root, container);
    }
  });

  it("can switch off letter commands for this game when preferences are unavailable", async () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("Denied", "SecurityError");
    });
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);
    try {
      await flushEffects();
      expect(container.querySelector('[aria-keyshortcuts="H"]')).not.toBeNull();
      for (const label of [
        "Open game settings",
        "Letter shortcuts",
        "Close settings",
      ]) {
        await act(async () => clickButton(container, label));
      }
      expect(container.querySelector('[aria-keyshortcuts="H"]')).toBeNull();
      const key = new KeyboardEvent("keydown", {
        key: "h",
        bubbles: true,
        cancelable: true,
      });
      await act(async () => {
        window.dispatchEvent(key);
      });
      expect(key.defaultPrevented).toBe(false);
      expect(container.textContent).not.toContain(puzzle.hint);
      await act(async () => clickButton(container, "Hint"));
      expect(container.textContent).toContain(puzzle.hint);
    } finally {
      await unmountGameBoard(root, container);
    }
  });

  it.each([true, false])(
    "only prepares distinct symbols one clue ahead with data saver %s",
    async (saveData) => {
      const requested: string[] = [];
      vi.stubGlobal(
        "Image",
        class {
          set src(file: string) {
            requested.push(file);
          }
        },
      );
      const original = Object.getOwnPropertyDescriptor(navigator, "connection");
      Object.defineProperty(navigator, "connection", {
        configurable: true,
        value: { saveData },
      });
      const { container, root } = renderGameBoard(categories[0], [
        { ...sourcePuzzles[0], emojis: "🌱" },
        { ...sourcePuzzles[1], emojis: "🌞🌞☀️" },
        { ...sourcePuzzles[2], emojis: "⭐" },
      ]);
      try {
        await flushEffects();
        expect(requested).toEqual(
          saveData ? [] : ["/emoji/1f31e.svg", "/emoji/2600.svg"],
        );
        expect(container.textContent).not.toContain("🌞");
        expect(container.textContent).not.toContain("⭐");
        await act(async () => {
          window.dispatchEvent(
            new KeyboardEvent("keydown", { key: "ArrowRight" }),
          );
        });
        expect(requested).toEqual(
          saveData
            ? []
            : ["/emoji/1f31e.svg", "/emoji/2600.svg", "/emoji/2b50.svg"],
        );
        expect(container.textContent).not.toContain("⭐");
      } finally {
        await unmountGameBoard(root, container);
        vi.unstubAllGlobals();
        if (original) Object.defineProperty(navigator, "connection", original);
        else Reflect.deleteProperty(navigator, "connection");
      }
    },
  );

  it("syncs browser fullscreen state and reports denied requests without losing the round", async () => {
    const request = vi.fn().mockRejectedValue(new Error("Denied"));
    Object.defineProperty(document, "fullscreenEnabled", {
      configurable: true,
      value: true,
    });
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: request,
    });
    const { container, root } = renderGameBoard(categories[0], sourcePuzzles);
    try {
      await flushEffects();
      await act(async () => {
        clickButton(container, "Fullscreen");
      });
      expect(request).toHaveBeenCalledTimes(1);
      expect(container.textContent).toContain("couldn’t switch fullscreen");
      Object.defineProperty(document, "fullscreenElement", {
        configurable: true,
        value: document.documentElement,
      });
      await act(async () => {
        document.dispatchEvent(new Event("fullscreenchange"));
      });
      expect(
        container.querySelector('[aria-label="Exit Fullscreen"]'),
      ).toBeTruthy();
      expect(container.textContent).not.toContain("couldn’t switch fullscreen");
      expect(container.textContent).toContain("1 / 10");
    } finally {
      await unmountGameBoard(root, container);
      Reflect.deleteProperty(document, "fullscreenEnabled");
      Reflect.deleteProperty(document, "fullscreenElement");
      Reflect.deleteProperty(document.documentElement, "requestFullscreen");
    }
  });

  it("deals exactly once across the Strict Mode mount replay", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    try {
      await act(async () => {
        root.render(
          <StrictMode>
            <GameBoard
              category={categories[0]}
              categories={categories}
              initialPuzzles={sourcePuzzles}
            />
          </StrictMode>,
        );
      });
      await flushEffects();
      expect(readStoredCategoryIds("pixar")).toHaveLength(10);
      expect(container.textContent).toContain("1 / 10");
    } finally {
      await unmountGameBoard(root, container);
    }
  });
});

function renderGameBoard(
  category: Category,
  initialPuzzles: Puzzle[],
  sessionPuzzleCount?: number,
  options: { useRoundHistory?: boolean; rememberCategory?: boolean } = {},
) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  act(() => {
    root.render(
      <GameBoard
        category={category}
        categories={categories}
        initialPuzzles={initialPuzzles}
        sessionPuzzleCount={sessionPuzzleCount}
        {...options}
      />,
    );
  });

  return { container, root };
}

function changeTimerInput(container: HTMLElement, value: string) {
  const input = container.querySelector<HTMLInputElement>("#timer-seconds");
  if (!input) {
    throw new Error("Could not find timer input");
  }

  const setValue = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set;
  setValue?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function readStoredCategoryIds(categoryId: string) {
  const storedDocument = JSON.parse(
    window.localStorage.getItem(ROUND_HISTORY_STORAGE_KEY) ?? "{}",
  ) as { categories?: Record<string, string[]> };

  return storedDocument.categories?.[categoryId] ?? [];
}

function readDisplayedTimer(container: HTMLElement) {
  return container.querySelector('[role="timer"]')?.textContent?.trim();
}

async function flushEffects() {
  await act(async () => {
    await new Promise((resolve) => {
      window.setTimeout(resolve, 0);
    });
  });
}

async function flushFakeEffects() {
  await act(async () => {
    vi.advanceTimersByTime(0);
  });
}

async function revealRound(
  container: HTMLElement,
  count: number,
  finish = true,
) {
  const ids: string[] = [];

  for (let index = 0; index < count; index += 1) {
    await act(async () => {
      clickButton(container, "Reveal");
    });
    ids.push(container.querySelector("h2")?.textContent?.trim() ?? "");

    if (index < count - 1 || finish) {
      await act(async () => {
        clickButton(container, index === count - 1 ? "Finish" : "Next");
      });
    }
  }

  return ids;
}

function clickButton(container: HTMLElement, label: string) {
  const button = Array.from(container.querySelectorAll("button")).find(
    (candidate) =>
      candidate.textContent?.trim() === label ||
      candidate.getAttribute("aria-label") === label,
  );

  if (!button) {
    throw new Error(`Could not find button: ${label}`);
  }

  button.click();
}

async function unmountGameBoard(
  root: ReturnType<typeof createRoot>,
  container: HTMLElement,
) {
  await act(async () => {
    root.unmount();
  });
  container.remove();
}
