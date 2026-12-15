// @vitest-environment jsdom

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CustomPack } from "@/types/custom-pack";
import { PackEditor } from "./PackEditor";
import { PackPreview } from "./PackPreview";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const pack: CustomPack = {
  id: "pack-1",
  name: "Class themes",
  description: "",
  icon: "🎨",
  createdAt: 1,
  updatedAt: 1,
  cards: [
    {
      id: "card-1",
      answer: "First answer",
      emojis: "🌤️🧩",
      difficulty: "easy",
      hint: "Look up",
      explanation: "First explanation",
    },
    {
      id: "card-2",
      answer: "Second answer",
      emojis: "🏔️🧭",
      difficulty: "hard",
      hint: "Go exploring",
      explanation: "Second explanation",
    },
  ],
};
let root: Root;
let container: HTMLDivElement;
function render(element: React.ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(element));
}
function button(text: string) {
  const match = [...container.querySelectorAll("button")].find(
    (item) =>
      item.textContent?.trim() === text ||
      item.getAttribute("aria-label") === text,
  );
  if (!match) throw new Error(`Button ${text} not found`);
  return match;
}
function openTray() {
  const tray = container.querySelector("details")!;
  act(() => {
    tray.open = true;
    tray.dispatchEvent(new Event("toggle"));
  });
}
function change(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
function Editor({
  initialPack = pack,
  onEdit = () => {},
}: {
  initialPack?: CustomPack;
  onEdit?: (value: CustomPack) => void;
}) {
  const [value, setValue] = useState(initialPack);
  return (
    <PackEditor
      pack={value}
      saved
      onChange={(next) => {
        setValue(next);
        onEdit(next);
      }}
      onDelete={vi.fn()}
    />
  );
}
afterEach(() => {
  act(() => root?.unmount());
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("custom pack editing", () => {
  it("focuses the new answer as the card appears and respects the next field choice", async () => {
    render(<Editor initialPack={{ ...pack, cards: [] }} />);
    for (const action of ["Add card", "Duplicate card", "Card 1"]) {
      act(() => button(action).click());
      const answer = container.querySelector<HTMLInputElement>(
        'input[placeholder="What should players guess?"]',
      )!;
      expect(document.activeElement).toBe(answer);
      const clue = container.querySelector<HTMLInputElement>(
        'input[aria-describedby~="clue-help"]',
      )!;
      await act(async () => {
        clue.focus();
        await new Promise(requestAnimationFrame);
      });
      expect(document.activeElement).toBe(clue);
    }
  });

  it("duplicates a card with a new identity and selects the new copy", () => {
    const onEdit = vi.fn();
    render(<Editor onEdit={onEdit} />);
    act(() => button("Duplicate card").click());
    const next: CustomPack = onEdit.mock.calls.at(-1)?.[0];
    expect(next.cards).toHaveLength(3);
    expect(next.cards[1]).toEqual({ ...pack.cards[0], id: expect.any(String) });
    expect(next.cards[1].id).not.toBe(pack.cards[0].id);
    expect(new Set(next.cards.map((card) => card.id)).size).toBe(3);
    expect(
      container.querySelector('button[aria-pressed="true"]')?.textContent,
    ).toContain("2. First answer");
    expect(container.textContent).toContain("Card duplicated");
  });

  it("moves through cards without changing their contents", () => {
    const onEdit = vi.fn();
    render(<Editor onEdit={onEdit} />);
    expect(button("Previous card").disabled).toBe(true);
    act(() => button("Next card").click());
    expect(
      container.querySelector<HTMLInputElement>(
        'input[placeholder="What should players guess?"]',
      )?.value,
    ).toBe("Second answer");
    expect(button("Next card").disabled).toBe(true);
    act(() => button("Previous card").click());
    expect(
      container.querySelector<HTMLInputElement>(
        'input[placeholder="What should players guess?"]',
      )?.value,
    ).toBe("First answer");
    expect(onEdit).not.toHaveBeenCalled();
  });

  it("inserts at the cursor and keeps a fresh selection and every other field", async () => {
    const onEdit = vi.fn();
    render(<Editor onEdit={onEdit} />);
    const input = container.querySelector<HTMLInputElement>(
      'input[aria-describedby~="clue-help"]',
    )!;
    openTray();
    input.setSelectionRange(0, 0);
    act(() => button("Add rocket emoji").click());
    expect(onEdit.mock.calls.at(-1)?.[0]).toEqual({
      ...pack,
      cards: [{ ...pack.cards[0], emojis: "🚀🌤️🧩" }, pack.cards[1]],
    });
    expect(input.value).toBe("🚀🌤️🧩");
    expect(input.selectionStart).toBe("🚀".length);
    await act(async () => {
      input.setSelectionRange(0, 2);
      await new Promise(requestAnimationFrame);
    });
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2]);
    act(() => button("Add rocket emoji").click());
    expect(input.value).toBe("🚀🌤️🧩");
    expect([input.selectionStart, input.selectionEnd]).toEqual([2, 2]);
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it("loads the tray on demand and removes complete graphemes, including trailing spaces", () => {
    const initialPack = {
      ...pack,
      cards: [{ ...pack.cards[0], emojis: "🏄🏾‍♀️ 3️⃣ 🇳🇿 🏳️‍🌈  " }],
    };
    render(<Editor initialPack={initialPack} />);
    expect(
      container.querySelector('[aria-label="Add rocket emoji"]'),
    ).toBeNull();
    openTray();
    const field = container.querySelector<HTMLInputElement>(
      '[aria-describedby~="clue-help"]',
    )!;
    for (const text of ["🏄🏾‍♀️ 3️⃣ 🇳🇿", "🏄🏾‍♀️ 3️⃣", "🏄🏾‍♀️", ""]) {
      act(() => button("Remove last").click());
      expect(field.value).toBe(text);
    }
    expect(button("Remove last").disabled).toBe(true);
  });

  it("limits tray additions while explaining an overlong manually entered clue", () => {
    const initialPack = {
      ...pack,
      cards: [{ ...pack.cards[0], emojis: "🌙".repeat(8) }],
    };
    render(<Editor initialPack={initialPack} />);
    openTray();
    expect(button("Add rocket emoji").disabled).toBe(true);
    const input = container.querySelector<HTMLInputElement>(
      'input[aria-describedby~="clue-help"]',
    )!;
    expect(input.getAttribute("aria-describedby")).toBe("clue-help");
    change(input, "🌙".repeat(9));
    expect(input.getAttribute("aria-describedby")).toBe(
      "clue-help emojis-error",
    );
    expect(document.getElementById("emojis-error")?.textContent).toContain(
      "8 emoji",
    );
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(button("Play pack").disabled).toBe(true);
    expect(button("Export backup").disabled).toBe(false);
  });

  it("filters a large card list while retaining the selected card editor", () => {
    const cards = Array.from({ length: 10 }, (_, index) => ({
      ...pack.cards[0],
      id: `item-${index}`,
      answer: `Planet ${index + 1}`,
    }));
    render(<Editor initialPack={{ ...pack, cards }} />);
    const search = container.querySelector<HTMLInputElement>(
      'input[type="search"]',
    )!;
    change(search, "Planet 7");
    const choices = container.querySelector('[aria-label="Choose a card"]');
    expect(choices?.querySelectorAll("button")).toHaveLength(1);
    expect(choices?.textContent).toBe("7. Planet 7");
    expect(
      container.querySelector<HTMLInputElement>(
        'input[placeholder="What should players guess?"]',
      )?.value,
    ).toBe("Planet 1");
    act(() => button("7. Planet 7").click());
    expect(
      container.querySelector<HTMLInputElement>(
        'input[placeholder="What should players guess?"]',
      )?.value,
    ).toBe("Planet 7");
    change(search, "no such clue");
    expect(container.textContent).toContain("No cards match");
    act(() => button("Clear search").click());
    expect(choices?.querySelectorAll("button")).toHaveLength(10);
  });

  it("selects unfinished cards from the readiness summary", () => {
    const initialPack = {
      ...pack,
      cards: [pack.cards[0], { ...pack.cards[1], answer: "", emojis: "" }],
    };
    render(<Editor initialPack={initialPack} />);
    expect(container.textContent).toContain("1 of 2 cards ready");
    act(() => button("Card 2").click());
    expect(
      container.querySelector<HTMLInputElement>(
        'input[placeholder="What should players guess?"]',
      )?.value,
    ).toBe("");
    expect(
      container
        .querySelector('input[placeholder="What should players guess?"]')
        ?.getAttribute("aria-invalid"),
    ).toBe("true");
  });

  it("prevents adding or duplicating beyond the card limit", () => {
    const cards = Array.from({ length: 100 }, (_, index) => ({
      ...pack.cards[0],
      id: `item-${index}`,
    }));
    const onEdit = vi.fn();
    render(<Editor initialPack={{ ...pack, cards }} onEdit={onEdit} />);
    expect(button("Add card").disabled).toBe(true);
    expect(button("Duplicate card").disabled).toBe(true);
    act(() => button("Duplicate card").click());
    expect(onEdit).not.toHaveBeenCalled();
  });

  it("keeps preview answers hidden and exposes hints separately from reveals", () => {
    render(<PackPreview card={pack.cards[0]} packName={pack.name} />);
    expect(container.textContent).not.toContain("First answer");
    act(() => button("Hint").click());
    expect(container.textContent).toContain("Look up");
    expect(container.textContent).not.toContain("First answer");
    act(() => button("Reveal").click());
    expect(container.textContent).toContain("First answer");
    expect(container.textContent).toContain("First explanation");
    expect(button("Hint").disabled).toBe(true);
    act(() => button("Hide answer").click());
    expect(container.textContent).not.toContain("First answer");
  });

  it("deletes only the selected card after confirmation and preserves the pack", () => {
    const onChange = vi.fn();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(
      <PackEditor pack={pack} saved onChange={onChange} onDelete={vi.fn()} />,
    );
    act(() => button("2. Second answer").click());
    expect(container.querySelector("input")?.value).toBe(pack.icon);
    act(() => button("Delete card").click());
    expect(onChange).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    act(() => button("Delete card").click());
    expect(onChange).toHaveBeenCalledWith({ ...pack, cards: [pack.cards[0]] });
  });

  it("blocks playing incomplete or unsaved packs while retaining backup export", () => {
    render(
      <PackEditor
        pack={{ ...pack, name: "" }}
        saved={false}
        onChange={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(button("Play pack").disabled).toBe(true);
    expect(button("Export backup").disabled).toBe(false);
    expect(container.querySelector('a[href^="/studio/play"]')).toBeNull();
  });

  it("links a valid saved pack to the shared player with its identifier", () => {
    render(
      <PackEditor pack={pack} saved onChange={vi.fn()} onDelete={vi.fn()} />,
    );
    expect(
      container.querySelector('a[href="/studio/play?id=pack-1"]')?.textContent,
    ).toBe("Play pack");
  });
});
