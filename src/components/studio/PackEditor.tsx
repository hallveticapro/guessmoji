"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  createEmptyCard,
  getCardProblems,
  MAX_CARDS,
  PACK_LIMITS,
} from "@/lib/custom-packs";
import { Icon } from "@/components/ui/Icon";
import { EmojiText } from "@/components/ui/Emoji";
import { ClueField } from "./ClueField";
import type { CustomCard, CustomPack } from "@/types/custom-pack";
import { PackPreview } from "./PackPreview";
import { downloadPack } from "./backup";
import {
  fieldClass,
  quietButtonClass,
  primaryButtonClass,
  panelClass,
} from "./styles";

export function PackEditor({
  pack,
  saved,
  needsRecovery = false,
  onChange,
  onDelete,
}: {
  pack: CustomPack;
  saved: boolean;
  needsRecovery?: boolean;
  onChange: (pack: CustomPack) => void;
  onDelete: () => void;
}) {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [cardSearch, setCardSearch] = useState("");
  const [exportError, setExportError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const answerRef = useRef<HTMLInputElement>(null);
  const card =
    pack.cards.find((item) => item.id === selectedCardId) ?? pack.cards[0];
  const cardIndex = card
    ? pack.cards.findIndex((item) => item.id === card.id)
    : -1;
  const cardProblems = useMemo(
    () => new Map(pack.cards.map((item) => [item.id, getCardProblems(item)])),
    [pack.cards],
  );
  const unfinished = pack.cards.filter(
    (item) => cardProblems.get(item.id)?.length,
  );
  const ready = Boolean(
    pack.name.trim() && pack.cards.length && !unfinished.length,
  );
  const playHref =
    saved && ready ? `/studio/play?id=${encodeURIComponent(pack.id)}` : null;
  const visibleCards = pack.cards
    .map((item, index) => ({ item, index }))
    .filter(({ item, index }) =>
      `${index + 1} ${item.answer}`
        .toLocaleLowerCase()
        .includes(cardSearch.trim().toLocaleLowerCase()),
    );
  const errors = (card && cardProblems.get(card.id)) || [];
  const invalidClue = errors.some(({ field }) => field === "emojis");
  const updateCard = (changes: Partial<CustomCard>) => {
    if (card)
      onChange({
        ...pack,
        cards: pack.cards.map((item) =>
          item.id === card.id ? { ...item, ...changes } : item,
        ),
      });
  };
  const selectCard = (id: string) => {
    setSelectedCardId(id);
    setNotice("");
  };
  const addCard = () => {
    if (pack.cards.length >= MAX_CARDS) return;
    const next = createEmptyCard();
    onChange({ ...pack, cards: [...pack.cards, next] });
    setSelectedCardId(next.id);
    setCardSearch("");
    requestAnimationFrame(() => answerRef.current?.focus());
  };
  const duplicateCard = () => {
    if (!card || pack.cards.length >= MAX_CARDS) return;
    const copy = { ...card, id: createEmptyCard().id };
    const cards = [...pack.cards];
    cards.splice(cardIndex + 1, 0, copy);
    onChange({ ...pack, cards });
    setSelectedCardId(copy.id);
    setCardSearch("");
    setNotice("Card duplicated. Edit its answer and clue to make it your own.");
    requestAnimationFrame(() => answerRef.current?.focus());
  };
  return (
    <div data-pack-editor="" className="min-w-0 space-y-6">
      <section aria-labelledby="pack-title" className={panelClass}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2
              id="pack-title"
              tabIndex={-1}
              className="scroll-mt-10 text-2xl font-bold"
            >
              Pack details
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className={quietButtonClass}
              onClick={() => {
                try {
                  downloadPack(pack);
                  setExportError(null);
                } catch {
                  setExportError(
                    "Your backup could not be downloaded. Please try again.",
                  );
                }
              }}
            >
              <Icon name="download" size={18} />
              Export backup
            </button>
            {playHref ? (
              <Link
                href={playHref}
                prefetch={false}
                className={primaryButtonClass}
              >
                <Icon name="play" size={18} />
                Play pack
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className={primaryButtonClass}
                aria-describedby="play-requirements"
              >
                <Icon name="play" size={18} />
                Play pack
              </button>
            )}
          </div>
        </div>
        {exportError && (
          <p role="alert" className="mt-4 text-red-800">
            {exportError}
          </p>
        )}
        <div className="mt-5 grid grid-cols-[5rem_minmax(0,1fr)] gap-3 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-4">
          <label className="text-sm font-extrabold">
            Pack icon
            <span className="emoji-entry emoji-icon">
              <input
                className={`${fieldClass} px-2 text-center text-2xl`}
                value={pack.icon}
                maxLength={PACK_LIMITS.icon}
                onChange={(event) =>
                  onChange({ ...pack, icon: event.target.value })
                }
                placeholder="🎨"
              />
              <span aria-hidden="true">
                <EmojiText text={pack.icon || "🎨"} />
              </span>
            </span>
          </label>
          <label className="text-sm font-extrabold">
            Pack name <span className="font-normal">(required)</span>
            <input
              className={fieldClass}
              id="pack-name"
              value={pack.name}
              maxLength={PACK_LIMITS.name}
              onChange={(event) =>
                onChange({ ...pack, name: event.target.value })
              }
              placeholder="Name your theme"
            />
          </label>
        </div>
        <label className="mt-4 block text-sm font-extrabold">
          Description <span className="font-normal">(optional)</span>
          <textarea
            rows={2}
            className={fieldClass}
            value={pack.description}
            maxLength={PACK_LIMITS.description}
            onChange={(event) =>
              onChange({ ...pack, description: event.target.value })
            }
            placeholder="What will players be guessing?"
          />
        </label>
        <div
          id="play-requirements"
          tabIndex={-1}
          className={`mt-5 scroll-mt-6 rounded-2xl px-4 py-3 text-sm leading-6 ${!ready ? "bg-[#fff6dc]" : "bg-[#def7ee]"}`}
        >
          {!ready ? (
            <>
              <p className="flex items-center gap-2 font-extrabold">
                <Icon name="edit" size={17} />
                {!pack.name.trim()
                  ? "Give your pack a name."
                  : !pack.cards.length
                    ? "Add your first card to start."
                    : `${pack.cards.length - unfinished.length} of ${pack.cards.length} cards ready`}
              </p>
              {unfinished.length > 0 && (
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>Finish</span>
                  {unfinished.slice(0, 5).map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className="min-h-9 font-bold text-[#005c58] underline decoration-[#87bcb1] underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
                      onClick={() => {
                        selectCard(item.id);
                        setCardSearch("");
                        requestAnimationFrame(() => answerRef.current?.focus());
                      }}
                    >
                      Card {pack.cards.indexOf(item) + 1}
                    </button>
                  ))}
                  {unfinished.length > 5 && (
                    <span>and {unfinished.length - 5} more</span>
                  )}
                </div>
              )}
            </>
          ) : !saved ? (
            <p>Save this pack in your browser before starting a game.</p>
          ) : (
            <p className="flex items-center gap-2 font-bold">
              <Icon name="check" size={18} />
              Ready to play. Answers stay hidden until you reveal them.
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="cards-title" className={panelClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="cards-title"
            className="flex items-baseline gap-2 text-2xl font-bold"
          >
            Your cards{" "}
            <span className="text-sm font-semibold text-[#445d70]">
              {pack.cards.length} / {MAX_CARDS}
            </span>
          </h2>
          <button
            type="button"
            className={quietButtonClass}
            disabled={pack.cards.length >= MAX_CARDS}
            onClick={addCard}
          >
            <Icon name="plus" size={18} />
            Add card
          </button>
        </div>
        {pack.cards.length >= MAX_CARDS && (
          <p className="mt-3 text-sm text-[#445d70]">
            This pack has reached the {MAX_CARDS}-card limit.
          </p>
        )}
        {!card ? (
          <div className="py-10 text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-[#def7ee] text-[#007570]">
              <Icon name="cards" size={30} />
            </span>
            <h3 className="mt-4 text-xl font-bold">
              Start with your first clue
            </h3>
            <p className="mx-auto mt-2 max-w-sm leading-7 text-[#445d70]">
              Choose an answer, then build a clue with a few well-chosen emoji.
            </p>
            <button
              type="button"
              className={`${primaryButtonClass} mt-5`}
              onClick={addCard}
            >
              <Icon name="plus" size={18} />
              Add first card
            </button>
          </div>
        ) : (
          <>
            {(pack.cards.length > 5 || Boolean(cardSearch)) && (
              <label className="relative mt-5 block">
                <span className="sr-only">Find a card</span>
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[#617782]">
                  <Icon name="search" size={18} />
                </span>
                <input
                  type="search"
                  className={`${fieldClass} mt-0 pl-10`}
                  value={cardSearch}
                  onChange={(event) => setCardSearch(event.target.value)}
                  placeholder="Find a card by answer or number"
                />
              </label>
            )}
            <div
              className="mt-4 grid max-h-48 grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2 overflow-y-auto p-1"
              aria-label="Choose a card"
            >
              {visibleCards.map(({ item, index }) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={item.id === card.id}
                  title={
                    cardProblems.get(item.id)?.length
                      ? `Card ${index + 1} needs an answer or emoji clue`
                      : item.answer
                  }
                  onClick={() => selectCard(item.id)}
                  className={`flex min-h-11 min-w-0 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#007570] ${item.id === card.id ? "border-[#007570] bg-[#def7ee] text-[#005c58]" : "border-[#d7e5de] bg-white hover:bg-[#f3fbf7]"}`}
                >
                  <span className="min-w-0 flex-1 truncate">
                    {index + 1}.{" "}
                    <EmojiText text={item.answer.trim() || "Untitled card"} />
                  </span>
                  {Boolean(cardProblems.get(item.id)?.length) && (
                    <span
                      className="shrink-0 text-[#a05b20]"
                      aria-label="Needs attention"
                    >
                      <Icon name="warning" size={14} />
                    </span>
                  )}
                </button>
              ))}
            </div>
            {visibleCards.length === 0 && (
              <p className="py-3 text-sm text-[#445d70]">
                No cards match.{" "}
                <button
                  type="button"
                  className="font-bold text-[#005c58] underline"
                  onClick={() => setCardSearch("")}
                >
                  Clear search
                </button>
              </p>
            )}
            <div className="mt-6 border-t border-[#dfebe3] pt-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-bold">Card {cardIndex + 1}</h3>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      aria-label="Previous card"
                      className={`${quietButtonClass} min-h-11 px-3`}
                      disabled={cardIndex <= 0}
                      onClick={() => selectCard(pack.cards[cardIndex - 1].id)}
                    >
                      <Icon name="arrow-left" size={18} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next card"
                      className={`${quietButtonClass} min-h-11 px-3`}
                      disabled={cardIndex >= pack.cards.length - 1}
                      onClick={() => selectCard(pack.cards[cardIndex + 1].id)}
                    >
                      <Icon name="arrow-right" size={18} />
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={`${quietButtonClass} min-h-11 px-3`}
                    disabled={pack.cards.length >= MAX_CARDS}
                    onClick={duplicateCard}
                  >
                    <Icon name="copy" size={16} />
                    Duplicate card
                  </button>
                  <button
                    type="button"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-red-800 hover:bg-red-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-red-800"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Delete ${card.answer.trim() ? `“${card.answer}”` : "this card"}? This cannot be undone.`,
                        )
                      ) {
                        onChange({
                          ...pack,
                          cards: pack.cards.filter(
                            (item) => item.id !== card.id,
                          ),
                        });
                        setSelectedCardId(
                          pack.cards[Math.max(0, cardIndex - 1)]?.id ?? null,
                        );
                        setNotice("Card deleted.");
                      }
                    }}
                  >
                    <Icon name="trash" size={16} />
                    Delete card
                  </button>
                </div>
              </div>
              {notice && (
                <p
                  role="status"
                  className="mb-4 rounded-xl bg-[#def7ee] px-4 py-3 text-sm"
                >
                  {notice}
                </p>
              )}
              <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="min-w-0 space-y-4">
                  <label className="block text-sm font-extrabold">
                    Answer <span className="font-normal">(required)</span>
                    <input
                      ref={answerRef}
                      className={fieldClass}
                      value={card.answer}
                      maxLength={PACK_LIMITS.answer}
                      onChange={(event) =>
                        updateCard({ answer: event.target.value })
                      }
                      placeholder="What should players guess?"
                      aria-invalid={!card.answer.trim()}
                      aria-describedby={
                        !card.answer.trim() ? "answer-error" : undefined
                      }
                    />
                  </label>
                  <ClueField
                    key={card.id}
                    value={card.emojis}
                    invalid={invalidClue}
                    onChange={(emojis) => updateCard({ emojis })}
                  />
                  {errors.map(({ field, message }) => (
                    <p
                      key={field}
                      id={field + "-error"}
                      className="text-sm leading-6 text-[#92501d]"
                    >
                      {message.charAt(0).toUpperCase() + message.slice(1)}
                    </p>
                  ))}
                  <label className="block text-sm font-extrabold">
                    Difficulty
                    <span className="relative block">
                      <select
                        className={`${fieldClass} appearance-none pr-12`}
                        value={card.difficulty}
                        onChange={(event) =>
                          updateCard({
                            difficulty: event.target
                              .value as CustomCard["difficulty"],
                          })
                        }
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                      <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center">
                        <Icon name="chevron-down" size={18} />
                      </span>
                    </span>
                  </label>
                  <label className="block text-sm font-extrabold">
                    Hint <span className="font-normal">(optional)</span>
                    <textarea
                      className={fieldClass}
                      rows={2}
                      value={card.hint}
                      maxLength={PACK_LIMITS.hint}
                      onChange={(event) =>
                        updateCard({ hint: event.target.value })
                      }
                      placeholder="A nudge without giving the answer away"
                    />
                  </label>
                  <label className="block text-sm font-extrabold">
                    Explanation <span className="font-normal">(optional)</span>
                    <textarea
                      className={fieldClass}
                      rows={3}
                      value={card.explanation}
                      maxLength={PACK_LIMITS.explanation}
                      onChange={(event) =>
                        updateCard({ explanation: event.target.value })
                      }
                      placeholder="How do the emojis connect to the answer?"
                    />
                    <span className="mt-2 block font-normal text-[#445d70]">
                      Shown after the answer is revealed.
                    </span>
                  </label>
                </div>
                <div className="min-w-0 xl:sticky xl:top-6">
                  <PackPreview key={card.id} card={card} packName={pack.name} />
                </div>
              </div>
              <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-[#dfebe3] pt-5 max-[410px]:flex-col">
                {pack.cards.length < MAX_CARDS && (
                  <button
                    type="button"
                    className={quietButtonClass}
                    onClick={addCard}
                  >
                    <Icon name="plus" size={18} />
                    Add another card
                  </button>
                )}
                {playHref ? (
                  <Link
                    href={playHref}
                    prefetch={false}
                    className={primaryButtonClass}
                  >
                    <Icon name="play" size={18} />
                    Play {pack.cards.length}{" "}
                    {pack.cards.length === 1 ? "card" : "cards"}
                  </Link>
                ) : (
                  <a
                    href={
                      needsRecovery ? "#save-recovery" : "#play-requirements"
                    }
                    className={quietButtonClass}
                  >
                    <Icon name={needsRecovery ? "warning" : "edit"} size={18} />
                    {needsRecovery ? "Review unsaved changes" : "Review pack"}
                  </a>
                )}
              </div>
            </div>
          </>
        )}
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-sm text-[#445d70]">
        <p>Keep an exported backup outside this browser.</p>
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-bold text-red-800 hover:bg-red-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-red-800"
          onClick={() => {
            if (
              window.confirm(
                `Delete “${pack.name.trim() || "Untitled pack"}” and all its cards? Export a backup first if you want to keep it. This cannot be undone.`,
              )
            )
              onDelete();
          }}
        >
          <Icon name="trash" size={16} />
          Delete pack
        </button>
      </div>
    </div>
  );
}
