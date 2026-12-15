"use client";

import {
  browserStorage,
  readPreference,
  savePreference,
} from "@/lib/browser-preferences";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { clueGlyphs } from "@/lib/emoji";
import { emojiFile } from "@/components/ui/emoji-file";
import { EmojiText } from "@/components/ui/Emoji";
import { Icon } from "@/components/ui/Icon";
import { getRandomizedPuzzles, samplePuzzles } from "@/lib/shuffle";
import type { Category, Puzzle } from "@/types/puzzle";
import { AnswerReveal } from "./AnswerReveal";
import { DEFAULT_AUDIO_SETTINGS, useGameAudio } from "./audio";
import { EmojiClue } from "./EmojiClue";
import { GameControls } from "./GameControls";
import { getGameKeyboardAction, shouldHandleGameKey } from "./keyboard";
import { ProgressIndicator } from "./ProgressIndicator";
import {
  readCategoryRoundHistory,
  writeCategoryRoundHistory,
} from "./round-history-storage";
import {
  selectCategoryRound,
  SOURCE_CATEGORY_ROUND_COUNT,
} from "./round-history";
import { useFullscreenMode } from "./useFullscreenMode";
import { useGameTimer } from "./useGameTimer";
import { useLastCategoryPersistence } from "./useLastCategoryPersistence";
import styles from "./board.module.css";

type GameBoardProps = {
  category: Category;
  categories: Pick<Category, "id" | "name">[];
  initialPuzzles: Puzzle[];
  sessionPuzzleCount?: number;
  returnHref?: string;
  returnLabel?: string;
  rememberCategory?: boolean;
  minEmojiFontSize?: number;
  useRoundHistory?: boolean;
};

type Face = "clue" | "hint" | "answer" | "complete";
type Round = {
  puzzles: Puzzle[];
  remaining?: number;
  unsavedHistory?: string[];
};

const LETTER_SHORTCUTS_KEY = "guessmoji:letterShortcuts";

function focusOnCompletion(heading: HTMLHeadingElement | null) {
  heading?.focus({ preventScroll: true });
}

function SoundButton({ audio }: { audio: ReturnType<typeof useGameAudio> }) {
  const { effects, music, volume, restoreVolume } = audio.settings;
  const muted = volume === 0 || (!effects && !music);
  if (!audio.available) return null;
  const label = muted ? "Turn sound on" : "Mute sound";
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={styles.tool}
      onClick={() => {
        if (muted) {
          audio.updateSettings({
            effects: effects || !music,
            volume: volume || restoreVolume || DEFAULT_AUDIO_SETTINGS.volume,
          });
          audio.play("tap");
        } else {
          audio.updateSettings({ volume: 0 });
        }
      }}
    >
      <Icon name={muted ? "mute" : "volume"} size={22} />
    </button>
  );
}

export function GameBoard({
  category,
  categories,
  initialPuzzles,
  sessionPuzzleCount,
  returnHref = "/categories",
  returnLabel = "Return to Categories",
  rememberCategory = true,
  minEmojiFontSize,
  useRoundHistory = true,
}: GameBoardProps) {
  const [round, setRound] = useState<Round>({ puzzles: [] });
  const { puzzles, remaining } = round;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [face, setFace] = useState<Face>("clue");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [letterShortcuts, setLetterShortcuts] = useState(
    () => readPreference(LETTER_SHORTCUTS_KEY) !== "off",
  );
  const audio = useGameAudio();
  const { play } = audio;
  const board = useRef<HTMLElement>(null);
  const screen = useFullscreenMode(board);
  const currentPuzzle = puzzles[currentIndex];
  const nextClue = puzzles[currentIndex + 1]?.emojis;
  const isLast = currentIndex === puzzles.length - 1;
  const revealed = face === "answer";
  const hint = face === "hint";
  const complete = face === "complete";
  const timer = useGameTimer(settingsOpen || !currentPuzzle);
  const { timerDuration, timeRemaining, paused } = timer;
  const previousSeconds = useRef(0);
  const card = useRef<HTMLDivElement>(null);
  const exitLabel =
    returnHref === "/categories" ? "Back to Categories" : returnLabel;

  useLastCategoryPersistence(category, rememberCategory);

  useEffect(() => {
    if (
      !nextClue ||
      (navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection?.saveData
    )
      return;
    for (const glyph of new Set(clueGlyphs(nextClue))) {
      const file = emojiFile(glyph);
      if (!file) continue;
      const img = new window.Image();
      img.fetchPriority = "low";
      img.src = file;
    }
  }, [nextClue]);

  useLayoutEffect(() => {
    if (card.current) card.current.scrollTop = 0;
  }, [face]);

  const deal = useCallback(
    (unsavedHistory?: string[]): Round => {
      if (useRoundHistory && category.id !== "random-mix") {
        const storage = browserStorage();
        const seen =
          unsavedHistory ?? readCategoryRoundHistory(storage, category.id);
        const selection = selectCategoryRound(
          initialPuzzles,
          seen,
          sessionPuzzleCount ?? SOURCE_CATEGORY_ROUND_COUNT,
        );
        const saved = writeCategoryRoundHistory(
          storage,
          category.id,
          selection.seenIds,
        );
        return {
          puzzles: selection.puzzles,
          remaining: initialPuzzles.length - selection.seenIds.length,
          unsavedHistory: saved ? undefined : selection.seenIds,
        };
      }
      return { puzzles: samplePuzzles(initialPuzzles, sessionPuzzleCount) };
    },
    [category.id, initialPuzzles, sessionPuzzleCount, useRoundHistory],
  );

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setRound(deal());
      setCurrentIndex(0);
      setFace("clue");
      setSettingsOpen(false);
    });
    return () => {
      cancelled = true;
    };
  }, [deal]);

  useEffect(() => {
    if (
      !settingsOpen &&
      !paused &&
      timerDuration > 0 &&
      timeRemaining < previousSeconds.current &&
      timeRemaining <= 3
    ) {
      play(timeRemaining === 0 ? "time-up" : "warning");
    }
    previousSeconds.current = timeRemaining;
  }, [paused, play, settingsOpen, timeRemaining, timerDuration]);

  function goTo(index: number, cue: "deal" | "shuffle" = "deal") {
    if (index < 0) return;
    setSettingsOpen(false);
    if (index >= puzzles.length) {
      setFace("complete");
      timer.stopTimer();
      play("complete");
      return;
    }
    setCurrentIndex(index);
    setFace("clue");
    timer.resetTimer();
    play(cue);
  }

  function shuffle() {
    setRound({ ...round, puzzles: getRandomizedPuzzles(puzzles) });
    goTo(0, "shuffle");
  }

  function toggleHint() {
    if (revealed || !currentPuzzle.hint) return;
    setFace(hint ? "clue" : "hint");
    play(hint ? "tap" : "hint");
  }

  function toggleAnswer() {
    setFace(revealed ? "clue" : "answer");
    if (!revealed) timer.stopTimer();
    play(revealed ? "tap" : "reveal");
  }

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (!currentPuzzle || !shouldHandleGameKey(event)) return;
    const action = getGameKeyboardAction(event.key, {
      letterShortcuts,
      isAnswerVisible: revealed,
      isComplete: complete,
      isSettingsOpen: settingsOpen,
    });
    if (!action) return;
    event.preventDefault();
    switch (action) {
      case "close-settings":
        setSettingsOpen(false);
        break;
      case "hide-clues":
        setFace("clue");
        break;
      case "toggle-answer":
        toggleAnswer();
        break;
      case "next":
        goTo(currentIndex + 1);
        break;
      case "previous":
        goTo(currentIndex - 1);
        break;
      case "hint":
        toggleHint();
        break;
      case "shuffle":
        shuffle();
        break;
      case "restart":
        goTo(0);
        break;
      case "fullscreen":
        void screen.toggleFullscreenMode();
        break;
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  if (!currentPuzzle) {
    return (
      <section data-game="" className={styles.loading} role="status">
        Dealing clues…
      </section>
    );
  }

  const fullscreenAction = screen.isFullscreen
    ? "Exit Fullscreen"
    : "Fullscreen";
  const fullscreenButton = screen.available && (
    <button
      type="button"
      className={
        styles.tool +
        " " +
        (complete ? styles.endFullscreen : styles.fullscreen)
      }
      aria-label={fullscreenAction}
      aria-keyshortcuts={letterShortcuts ? "F" : undefined}
      title={letterShortcuts ? fullscreenAction + " (F)" : fullscreenAction}
      onClick={screen.toggleFullscreenMode}
    >
      <Icon name={screen.isFullscreen ? "collapse" : "expand"} size={21} />
    </button>
  );

  if (complete) {
    const hasMore = remaining !== undefined && remaining > 0;
    const total = initialPuzzles.length;
    const count = puzzles.length;
    const roundNumber =
      hasMore && total % count === 0 && remaining % count === 0
        ? `round ${(total - remaining) / count} of ${total / count}`
        : "a round";
    const label = !useRoundHistory
      ? "Pack complete"
      : remaining === 0
        ? "Category complete"
        : "Round complete";
    return (
      <section ref={board} data-game="" className={styles.end}>
        <div className={styles.celebration}>
          <picture className={styles.trophy}>
            <source
              type="image/avif"
              srcSet="/assets/guessmoji-celebration.avif"
            />
            <Image
              className="h-auto w-full"
              src="/assets/guessmoji-celebration.webp"
              alt=""
              unoptimized
              width={750}
              height={500}
              loading="lazy"
            />
          </picture>
          <p className={styles.kicker}>{hasMore ? category.name : label}</p>
          <h1 tabIndex={-1} ref={focusOnCompletion}>
            You finished{" "}
            {hasMore ? roundNumber : <EmojiText text={category.name} />}
          </h1>
          <p>
            {hasMore
              ? `${count} ${count === 1 ? "card" : "cards"} played. ${remaining} fresh ${remaining === 1 ? "clue" : "clues"} left.`
              : remaining === 0 && total > count
                ? `All ${total} clues drawn. Play again for a fresh shuffle.`
                : `${count} Guessmoji ${count === 1 ? "card" : "cards"} played.`}
          </p>
          {screen.denied && (
            <p role="status">Your browser couldn’t switch fullscreen mode.</p>
          )}
          <div className={styles.endButtons}>
            <button
              type="button"
              className="button button-yellow"
              onClick={() => {
                setRound(deal(round.unsavedHistory));
                goTo(0);
              }}
            >
              <Icon name="restart" />
              Play Again
            </button>
            <Link
              className="button button-mint"
              href={returnHref}
              prefetch={false}
            >
              {returnLabel}
            </Link>
          </div>
        </div>
        {screen.isFullscreen && fullscreenButton}
        <div className={styles.endSound}>
          <SoundButton audio={audio} />
        </div>
      </section>
    );
  }

  const answerCategory = revealed
    ? (categories.find((item) => item.id === currentPuzzle.categoryId)?.name ??
      category.name)
    : "";
  const timerAction = revealed
    ? "Timer stopped"
    : !timeRemaining
      ? "Restart timer"
      : paused
        ? "Resume timer"
        : "Pause timer";
  return (
    <section ref={board} data-game="" className={styles.board}>
      <div className={styles.round}>
        <div className={styles.bar}>
          <Link
            href={returnHref}
            prefetch={false}
            className={styles.tool}
            title={exitLabel}
          >
            <Icon name="arrow-left" size={23} />
            <span className="sr-only">{exitLabel}</span>
          </Link>
          <h1>
            <span aria-hidden="true">
              <EmojiText text={category.icon || "🃏"} />
            </span>
            <span>
              <EmojiText text={category.name} />
            </span>
          </h1>
          <ProgressIndicator
            currentIndex={currentIndex}
            total={puzzles.length}
          />
          <div className={styles.tools} data-print-hidden="true">
            {timerDuration > 0 && (
              <button
                type="button"
                className={styles.timer}
                disabled={revealed}
                title={timerAction}
                aria-label={`${timerAction}, ${timeRemaining}s`}
                data-urgent={timeRemaining <= 3 && !paused}
                onClick={timer.toggleTimer}
              >
                <Icon
                  name={!timeRemaining ? "restart" : paused ? "play" : "pause"}
                  size={16}
                />
                <span role="timer">{timeRemaining}s</span>
              </button>
            )}
            <SoundButton audio={audio} />
            {fullscreenButton}
            <button
              type="button"
              className={styles.tool}
              onClick={() => setSettingsOpen(true)}
              aria-label="Open game settings"
              title="Game settings"
            >
              <Icon name="settings" size={23} />
            </button>
          </div>
        </div>

        <div
          ref={card}
          className={styles.card}
          data-face={face}
          key={currentPuzzle.id}
          role="region"
          aria-label={
            revealed ? "Card answer" : hint ? "Card hint" : "Emoji clue"
          }
          tabIndex={hint || revealed ? 0 : undefined}
        >
          <div className={styles.cardBody}>
            <div className={styles.clue}>
              {!revealed && <p className={styles.kicker}>Guess the answer</p>}
              <EmojiClue
                emojis={currentPuzzle.emojis}
                minFontSize={minEmojiFontSize}
              />
            </div>
            <div
              aria-live="polite"
              aria-atomic="true"
              className={styles.details}
            >
              <AnswerReveal
                puzzle={currentPuzzle}
                categoryName={answerCategory}
                isAnswerVisible={revealed}
                isHintVisible={hint}
              />
            </div>
          </div>
        </div>

        <div className={styles.host} data-print-hidden="true">
          {screen.denied && !settingsOpen && (
            <p role="status">Your browser couldn’t switch fullscreen mode.</p>
          )}
          {timerDuration > 0 && !timeRemaining && !revealed && (
            <p role="status">Time’s up!</p>
          )}
          <div className={styles.actions}>
            {revealed ? (
              <button
                type="button"
                className="button button-mint"
                onClick={toggleAnswer}
                aria-keyshortcuts="Space Escape"
                title="Hide answer (Space or Esc)"
              >
                <Icon name="eye-off" size={22} />
                Hide answer
              </button>
            ) : (
              currentPuzzle.hint && (
                <button
                  type="button"
                  className="button button-mint"
                  onClick={toggleHint}
                  aria-pressed={hint}
                  aria-keyshortcuts={letterShortcuts ? "H" : undefined}
                  title={
                    (hint ? "Hide hint" : "Show hint") +
                    (letterShortcuts ? " (H)" : "")
                  }
                >
                  <Icon name="bulb" size={22} />
                  {hint ? "Hide Hint" : "Hint"}
                </button>
              )
            )}
            <button
              type="button"
              className="button button-yellow"
              onClick={revealed ? () => goTo(currentIndex + 1) : toggleAnswer}
              aria-keyshortcuts={revealed ? "ArrowRight" : "Space"}
              title={
                revealed
                  ? isLast
                    ? "Finish (→)"
                    : "Next clue (→)"
                  : "Reveal (Space)"
              }
            >
              {revealed ? (
                <>
                  {isLast ? "Finish" : "Next"}
                  <Icon name={isLast ? "check" : "arrow-right"} size={24} />
                </>
              ) : (
                <>
                  <Icon name="eye" size={24} />
                  Reveal
                </>
              )}
            </button>
          </div>
        </div>
      </div>
      {settingsOpen && (
        <GameControls
          returnHref={returnHref}
          returnLabel={exitLabel}
          timerDuration={timerDuration}
          letterShortcuts={letterShortcuts}
          onLetterShortcutsChange={() => {
            setLetterShortcuts(!letterShortcuts);
            savePreference(
              LETTER_SHORTCUTS_KEY,
              letterShortcuts ? "off" : "on",
            );
          }}
          audio={audio}
          screen={screen}
          canGoPrevious={currentIndex > 0}
          onPrevious={() => goTo(currentIndex - 1)}
          onShuffle={shuffle}
          onRestart={() => goTo(0)}
          onTimerChange={(seconds) => timer.changeTimer(seconds, revealed)}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </section>
  );
}
