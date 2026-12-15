// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { EmojiText } from "./Emoji";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

it("keeps the words around joined and adjacent emoji in contiguous text runs", () => {
  const paragraph = document.createElement("p");
  const root = createRoot(paragraph);
  const text = "Café 👩🏽‍🚀🇺🇸 on frame 3️⃣.\nReady?";
  try {
    act(() => root.render(<EmojiText text={text} />));
    expect(paragraph.textContent).toBe(text);
    expect(
      Array.from(paragraph.childNodes, (node) => node.textContent),
    ).toEqual(["Café ", "👩🏽‍🚀", "🇺🇸", " on frame ", "3️⃣", ".\nReady?"]);
    const image = paragraph.querySelector("img")!;
    act(() => {
      image.dispatchEvent(new Event("error"));
    });
    expect(paragraph.textContent).toBe(text);
    expect(paragraph.querySelector("[data-emoji-fallback]")?.textContent).toBe(
      "👩🏽‍🚀",
    );
  } finally {
    act(() => root.unmount());
  }
});
