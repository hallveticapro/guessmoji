"use client";

import { useState } from "react";
import { EmojiClue } from "@/components/game/EmojiClue";
import { AnswerReveal } from "@/components/game/AnswerReveal";
import { Icon } from "@/components/ui/Icon";
import type { CustomCard } from "@/types/custom-pack";
import { quietButtonClass, primaryButtonClass } from "./styles";

export function PackPreview({
  card,
  packName,
}: {
  card: CustomCard;
  packName: string;
}) {
  const [showAnswer, setShowAnswer] = useState(false);
  const [showHint, setShowHint] = useState(false);

  return (
    <section
      aria-labelledby="preview-title"
      className="min-w-0 overflow-hidden rounded-3xl border border-[#bcd8cc] bg-[#eef8f0] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3
          id="preview-title"
          className="flex items-center gap-2 text-xl font-bold"
        >
          <Icon name="eye" size={20} />
          Live preview
        </h3>
        <p className="text-xs font-bold text-[#445d70]">
          Only you can see this
        </p>
      </div>
      <div className="relative mt-4 flex min-h-48 min-w-0 items-center overflow-hidden rounded-2xl border border-[#d2e3d9] bg-white px-3 py-10 shadow-[0_4px_0_#dbe9de]">
        {card.emojis.trim() ? (
          <EmojiClue emojis={card.emojis} minFontSize={16} />
        ) : (
          <div className="w-full px-3 text-center text-[#617782]">
            <span className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl border-2 border-dashed border-[#bcd8cc]">
              <Icon name="sparkles" size={25} />
            </span>
            <p className="text-sm leading-6">Your emoji clue appears here.</p>
          </div>
        )}
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          className={quietButtonClass}
          disabled={!card.hint.trim() || showAnswer}
          onClick={() => setShowHint(!showHint)}
        >
          <Icon name="bulb" size={17} />
          {showHint ? "Hide hint" : "Hint"}
        </button>
        <button
          type="button"
          className={primaryButtonClass}
          disabled={!card.answer.trim()}
          onClick={() => {
            setShowAnswer(!showAnswer);
            setShowHint(false);
          }}
        >
          <Icon name={showAnswer ? "eye" : "sparkles"} size={17} />
          {showAnswer ? "Hide answer" : "Reveal"}
        </button>
      </div>
      {!card.hint.trim() && (
        <p className="mt-3 text-center text-xs leading-5 text-[#445d70]">
          Add a hint to give players a nudge.
        </p>
      )}
      <div
        className="mt-4 min-w-0 [overflow-wrap:anywhere] [&_h2]:text-3xl [&_dl]:grid-cols-1 [&_dl]:text-sm [&_p]:text-sm"
        aria-live="polite"
      >
        <AnswerReveal
          categoryName={packName.trim() || "Your pack"}
          isAnswerVisible={showAnswer}
          isHintVisible={showHint}
          puzzle={{ ...card, categoryId: "custom" }}
        />
      </div>
    </section>
  );
}
