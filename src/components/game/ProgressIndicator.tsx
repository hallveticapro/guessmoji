import styles from "./board.module.css";

export function ProgressIndicator({
  currentIndex,
  total,
}: {
  currentIndex: number;
  total: number;
}) {
  return (
    <div className={styles.progress}>
      <span aria-live="polite">
        <span className="sr-only">Clue </span>
        {currentIndex + 1} / {total}
      </span>
      <div aria-hidden="true">
        <div style={{ width: ((currentIndex + 1) / total) * 100 + "%" }} />
      </div>
    </div>
  );
}
