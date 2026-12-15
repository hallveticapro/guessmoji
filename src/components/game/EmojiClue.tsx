import { memo, type CSSProperties } from "react";
import { Emoji } from "@/components/ui/Emoji";
import { clueFontWidth } from "./emoji-fit";
import { clueGlyphs } from "@/lib/emoji";

type EmojiClueProps = {
  emojis: string;
  minFontSize?: number;
};

export const EmojiClue = memo(function EmojiClue({
  emojis,
  minFontSize = 40,
}: EmojiClueProps) {
  const glyphs = clueGlyphs(emojis);
  return (
    <p
      className="emoji-clue whitespace-nowrap"
      style={
        {
          fontSize: minFontSize,
          "--clue-width": clueFontWidth(glyphs.length) + "cqw",
        } as CSSProperties
      }
    >
      <span className="clue-symbols">
        {glyphs.map((glyph, index) => (
          <Emoji key={`${index}-${glyph}`} value={glyph} clue />
        ))}
      </span>
    </p>
  );
});
