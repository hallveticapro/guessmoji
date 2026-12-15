import { describe, expect, it, vi } from "vitest";
import { clueFontWidth } from "./emoji-fit";
import { clueGlyphs } from "@/lib/emoji";
import { puzzles } from "@/data/puzzles";

describe("single-line clue fitting", () => {
  it("keeps joined emoji, flags and keycaps intact", () => {
    expect(clueGlyphs("  👩🏽‍🚀  🇺🇸 3️⃣\n🌊 ")).toEqual(["👩🏽‍🚀", "🇺🇸", "3️⃣", "🌊"]);
  });

  it("splits the full catalog and mixed emoji consistently without Intl.Segmenter", async () => {
    const limitedIntl = Object.create(Intl, {
      Segmenter: { value: undefined },
    });
    vi.stubGlobal("Intl", limitedIntl);
    vi.resetModules();
    try {
      const fallback = await import("@/lib/emoji");
      for (const { emojis } of puzzles) {
        expect(fallback.clueGlyphs(emojis)).toEqual(clueGlyphs(emojis));
      }
      const symbols = [
        "👩🏽‍🚀",
        "🇺🇸",
        "3️⃣",
        "🌊",
        "👨‍👩‍👧‍👦",
        "🏴\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}",
      ];
      expect(fallback.clueGlyphs(symbols.join(" "))).toEqual(symbols);
      expect(fallback.splitSymbols("A\n🙂B").join("")).toBe("A\n🙂B");
    } finally {
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  });

  it("allows room for all symbols and gaps in every built-in clue", () => {
    const lengths = new Set(
      puzzles.map(({ emojis }) => clueGlyphs(emojis).length),
    );
    for (const count of [...lengths, 1, 8]) {
      expect(count).toBeGreaterThan(0);
      const glyph = clueFontWidth(count);
      expect(glyph * count + (count - 1) * glyph * 0.14).toBeLessThanOrEqual(
        97,
      );
      expect(glyph).toBeGreaterThan(7);
    }
  });
});
