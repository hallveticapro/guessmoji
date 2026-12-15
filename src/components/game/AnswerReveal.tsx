import type { Puzzle } from "@/types/puzzle";
import { Icon } from "@/components/ui/Icon";
import { EmojiText } from "@/components/ui/Emoji";
import styles from "./board.module.css";

type AnswerRevealProps = {
  categoryName: string;
  isAnswerVisible: boolean;
  isHintVisible: boolean;
  puzzle: Puzzle;
};

const difficultyLabels = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
} satisfies Record<Puzzle["difficulty"], string>;

export function AnswerReveal({
  categoryName,
  isAnswerVisible,
  isHintVisible,
  puzzle,
}: AnswerRevealProps) {
  if (!isAnswerVisible) {
    if (!isHintVisible || !puzzle.hint) return null;
    return (
      <div className={styles.hint}>
        <Icon name="bulb" size={24} />
        <p>
          <span className="sr-only">Hint. </span>
          <EmojiText text={puzzle.hint} />
        </p>
      </div>
    );
  }

  return (
    <div className={styles.answer}>
      <h2>
        <EmojiText text={puzzle.answer} />
      </h2>
      <dl className={styles.metadata}>
        <div>
          <dt className="sr-only">Category</dt>
          <dd>
            <EmojiText text={categoryName} />
          </dd>
        </div>
        <div>
          <dt className="sr-only">Difficulty</dt>
          <dd>{difficultyLabels[puzzle.difficulty]}</dd>
        </div>
        {puzzle.details && (
          <div>
            <dt className="sr-only">Details</dt>
            <dd>
              <EmojiText text={puzzle.details} />
            </dd>
          </div>
        )}
      </dl>
      {puzzle.explanation && (
        <p>
          <EmojiText text={puzzle.explanation} />
        </p>
      )}
      {puzzle.funFact && (
        <p className={styles.fact}>
          <strong>Fun fact</strong> <EmojiText text={puzzle.funFact} />
        </p>
      )}
    </div>
  );
}
