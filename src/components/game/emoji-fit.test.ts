import { describe, expect, it } from "vitest";
import { clueFontWidth, clueGlyphs } from "./emoji-fit";
import { puzzles } from "@/data/puzzles";

describe("single-line clue fitting", () => {
  it("keeps joined emoji, flags and keycaps intact", () => {
    expect(clueGlyphs("  👩🏽‍🚀  🇺🇸 3️⃣\n🌊 ")).toEqual(["👩🏽‍🚀", "🇺🇸", "3️⃣", "🌊"]);
  });

  it("allows room for all symbols and gaps in every built-in clue", () => {
    const lengths = new Set(puzzles.map(({ emojis }) => clueGlyphs(emojis).length));
    for (const count of [...lengths, 1, 8]) {
      expect(count).toBeGreaterThan(0);
      const glyph = clueFontWidth(count);
      expect(glyph * count + (count - 1) * glyph * .14).toBeLessThanOrEqual(97);
      expect(glyph).toBeGreaterThan(7);
    }
  });
});
