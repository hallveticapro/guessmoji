// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { EmojiClue } from "./EmojiClue";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("EmojiClue", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders without throwing when ResizeObserver is unavailable", () => {
    const originalResizeObserver = window.ResizeObserver;
    Reflect.deleteProperty(window, "ResizeObserver");

    const container = document.createElement("div");
    document.body.append(container);

    const root = createRoot(container);
    expect(() => {
      act(() => {
        root.render(<EmojiClue emojis="🌋🧊🏔️🧭" />);
      });
    }).not.toThrow();

    const clue = container.querySelector("p");

    expect(clue?.textContent).toBe("🌋🧊🏔️🧭");
    expect(clue?.className).toContain("whitespace-nowrap");
    expect(clue?.querySelectorAll("img")).toHaveLength(4);

    act(() => root.unmount());
    if (originalResizeObserver) {
      window.ResizeObserver = originalResizeObserver;
    }
  });
});
