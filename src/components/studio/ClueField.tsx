import { useLayoutEffect, useRef, useState } from "react";
import { MAX_CLUE_EMOJI, PACK_LIMITS } from "@/lib/custom-packs";
import { clueGlyphs, splitSymbols } from "@/lib/emoji";
import { Icon } from "@/components/ui/Icon";
import { Emoji, EmojiText } from "@/components/ui/Emoji";
import { fieldClass } from "./styles";

const emojiChoices = [
  ["😀", "Grinning face"],
  ["😴", "Sleeping face"],
  ["🤔", "Thinking face"],
  ["👑", "Crown"],
  ["🦁", "Lion"],
  ["🐱", "Cat"],
  ["🐶", "Dog"],
  ["🐼", "Panda"],
  ["🐉", "Dragon"],
  ["🦋", "Butterfly"],
  ["🐟", "Fish"],
  ["🦖", "Dinosaur"],
  ["🌞", "Sun"],
  ["🌙", "Moon"],
  ["⭐", "Star"],
  ["🌈", "Rainbow"],
  ["🔥", "Fire"],
  ["❄️", "Snowflake"],
  ["🌊", "Wave"],
  ["🌳", "Tree"],
  ["🏠", "House"],
  ["🏰", "Castle"],
  ["🚀", "Rocket"],
  ["🚗", "Car"],
  ["✈️", "Airplane"],
  ["🚢", "Ship"],
  ["📚", "Books"],
  ["🔎", "Magnifying glass"],
  ["⚽", "Soccer ball"],
  ["🏆", "Trophy"],
  ["🎸", "Guitar"],
  ["🎵", "Music note"],
  ["🎈", "Balloon"],
  ["🎁", "Gift"],
  ["🍎", "Apple"],
  ["🍕", "Pizza"],
  ["🍰", "Cake"],
  ["🍯", "Honey"],
  ["💡", "Light bulb"],
  ["🧩", "Puzzle piece"],
] as const;

export function ClueField({
  value,
  invalid,
  onChange,
}: {
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const pendingCaret = useRef<number | null>(null);
  useLayoutEffect(() => {
    const caret = pendingCaret.current;
    if (caret === null) return;
    pendingCaret.current = null;
    field.current?.setSelectionRange(caret, caret);
  }, [value]);
  const [replacing, setReplacing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const symbols = clueGlyphs(value);
  const clueCount = symbols.length;
  const full = clueCount >= MAX_CLUE_EMOJI;
  function readSelection() {
    const input = field.current;
    if (!input || !full) return;
    const { selectionStart: start, selectionEnd: end } = input;
    setReplacing(
      start !== null &&
        end !== null &&
        start < end &&
        clueGlyphs(value.slice(0, start) + value.slice(end)).length <
          MAX_CLUE_EMOJI,
    );
  }

  function commit(next: string, caret: number) {
    setReplacing(false);
    if (next === value) {
      field.current?.setSelectionRange(caret, caret);
      return;
    }
    pendingCaret.current = caret;
    onChange(next);
  }
  function insertEmoji(glyph: string) {
    const start = field.current?.selectionStart ?? value.length;
    const end = field.current?.selectionEnd ?? start;
    const next = value.slice(0, start) + glyph + value.slice(end);
    if (
      next.length > PACK_LIMITS.emojis ||
      clueGlyphs(next).length > MAX_CLUE_EMOJI
    )
      return;
    commit(next, start + glyph.length);
  }
  function removeLast() {
    const trimmed = value.trimEnd();
    const last = splitSymbols(trimmed).at(-1);
    if (!last) return;
    const next = trimmed.slice(0, -last.length).trimEnd();
    commit(next, next.length);
  }
  return (
    <>
      <label className="block text-sm font-extrabold">
        Emoji clue <span className="font-normal">(required)</span>
        <span className="emoji-entry">
          <input
            ref={field}
            className={`${fieldClass} text-2xl`}
            value={value}
            maxLength={PACK_LIMITS.emojis}
            onChange={(e) => {
              setReplacing(false);
              onChange(e.target.value);
            }}
            onSelect={readSelection}
            onBlur={readSelection}
            placeholder="Paste or choose emoji"
            aria-describedby={invalid ? "clue-help emojis-error" : "clue-help"}
            aria-invalid={invalid}
          />
          {!invalid && (
            <span aria-hidden="true">
              <EmojiText text={symbols.join("")} />
            </span>
          )}
        </span>
        <span
          id="clue-help"
          className="mt-2 flex flex-wrap justify-between gap-2 font-normal leading-5 text-[#445d70]"
        >
          <span>Use 1–{MAX_CLUE_EMOJI} emoji to hint at the answer.</span>
          <span
            className={`font-bold ${clueCount > MAX_CLUE_EMOJI ? "text-red-800" : ""}`}
          >
            {clueCount} / {MAX_CLUE_EMOJI}
          </span>
        </span>
      </label>

      <details
        className="group rounded-xl border border-[#c9ded7] bg-[#f6fbf7]"
        onToggle={(event) => setExpanded(event.currentTarget.open)}
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-bold text-[#005c58]">
          Choose emoji
          <Icon
            name="chevron-down"
            size={17}
            className="group-open:rotate-180"
          />
        </summary>
        {expanded && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-[#dce9e1] px-3 py-1">
              <p className="min-w-28 flex-1 text-xs leading-5 text-[#445d70]">
                {full
                  ? replacing
                    ? "Choose a replacement."
                    : "Select emoji in your clue to replace them."
                  : "Tap to add to the clue."}
              </p>
              <button
                type="button"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-xs font-extrabold text-[#005c58] hover:bg-[#def7ee] disabled:opacity-50"
                onClick={removeLast}
                disabled={!clueCount}
              >
                <Icon name="back" size={16} /> Remove last
              </button>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(2.6rem,1fr))] gap-1 px-2 pb-2">
              {emojiChoices.map(([glyph, label]) => (
                <button
                  key={glyph}
                  type="button"
                  className="grid min-h-11 place-items-center rounded-lg text-2xl hover:bg-[#def7ee] focus-visible:outline-2 focus-visible:outline-[#007570] disabled:opacity-40"
                  aria-label={`Add ${label.toLowerCase()} emoji`}
                  title={label}
                  disabled={full && !replacing}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => insertEmoji(glyph)}
                >
                  <Emoji value={glyph} />
                </button>
              ))}
            </div>
            <p className="px-3 pb-3 text-xs leading-5 text-[#445d70]">
              You can also paste emoji or use your device’s emoji keyboard.
            </p>
          </>
        )}
      </details>
    </>
  );
}
