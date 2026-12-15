import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { categories } from "@/data/categories";
import { puzzles } from "@/data/puzzles";
import { emojiFile, hasEmoji } from "./emoji-file";

describe("local emoji artwork", () => {
  it("covers all clues, hints, reveals and category icons without platform emoji", () => {
    const glyphs = new Set<string>();
    const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
    for (const text of [
      ...categories.map((item) => item.icon ?? ""),
      ...puzzles.map((puzzle) => puzzle.emojis),
    ]) {
      for (const { segment } of segmenter.segment(text)) {
        if (segment.trim()) glyphs.add(segment);
      }
    }
    for (const puzzle of puzzles) {
      for (const text of [
        puzzle.answer,
        puzzle.hint,
        puzzle.details,
        puzzle.explanation,
        puzzle.funFact,
      ]) {
        if (!text || !hasEmoji(text)) continue;
        for (const { segment } of segmenter.segment(text)) {
          if (hasEmoji(segment)) glyphs.add(segment);
        }
      }
    }
    const missing = [...glyphs].filter((glyph) => {
      const file = emojiFile(glyph);
      return (
        !file ||
        !existsSync(
          file.startsWith("/assets/")
            ? "public" + file
            : "node_modules/@twemoji/svg/" + file.split("/").at(-1),
        )
      );
    });
    expect(glyphs.size).toBeGreaterThan(800);
    expect(missing).toEqual([]);
  });

  it("handles joined characters, variation selectors and keycaps", () => {
    expect(emojiFile("🧑‍🌾")).toBe("/emoji/1f9d1-200d-1f33e.svg");
    expect(emojiFile("⛰️")).toBe("/emoji/26f0.svg");
    expect(emojiFile("3️⃣")).toBe("/emoji/33-20e3.svg");
    expect(emojiFile("plain text")).toBeNull();
  });
});
