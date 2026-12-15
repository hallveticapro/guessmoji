import Link from "next/link";
import { useRef } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import type { useGameAudio } from "./audio";
import {
  coerceTimerSeconds,
  MAX_TIMER_SECONDS,
  MIN_TIMER_SECONDS,
} from "./timer";
import type { useFullscreenMode } from "./useFullscreenMode";
import styles from "./board.module.css";

type SettingsProps = {
  returnHref: string;
  returnLabel: string;
  canGoPrevious: boolean;
  timerDuration: number;
  letterShortcuts: boolean;
  onLetterShortcutsChange: () => void;
  audio: ReturnType<typeof useGameAudio>;
  screen: ReturnType<typeof useFullscreenMode>;
  onClose: () => void;
  onPrevious: () => void;
  onRestart: () => void;
  onShuffle: () => void;
  onTimerChange: (duration: number) => void;
};

function AudioControls({ audio }: Pick<SettingsProps, "audio">) {
  const { settings, updateSettings, available, play } = audio;
  const volume = Math.round(settings.volume * 100);
  const dragStart = useRef<number | undefined>(undefined);
  if (!available) return <p>Sound isn’t available on this browser.</p>;
  return (
    <div className={styles.sound}>
      {(["effects", "music"] as const).map((channel) => (
        <button
          type="button"
          key={channel}
          role="switch"
          aria-checked={settings[channel]}
          onClick={() => {
            updateSettings({ [channel]: !settings[channel] });
            if (channel === "effects" && !settings.effects) play("tap");
          }}
        >
          <Icon name={channel === "effects" ? "volume" : "music"} />
          {channel === "effects" ? "Sound effects" : "Background music"}
          <span aria-hidden="true" className={styles.switch} />
        </button>
      ))}
      <label>
        Volume
        <input
          type="range"
          min="0"
          max="100"
          step="1"
          value={volume}
          aria-label="Volume"
          aria-valuetext={volume + "%"}
          onPointerDown={() => {
            dragStart.current = settings.volume || settings.restoreVolume;
          }}
          onChange={(event) =>
            updateSettings({
              volume: Number(event.target.value) / 100,
              restoreVolume: dragStart.current,
            })
          }
          onPointerUp={() => {
            dragStart.current = undefined;
            play("tap");
          }}
          onLostPointerCapture={() => {
            dragStart.current = undefined;
          }}
          onBlur={() => {
            dragStart.current = undefined;
          }}
        />
        <span>{volume}%</span>
      </label>
    </div>
  );
}

export function GameControls({
  returnHref,
  returnLabel,
  canGoPrevious,
  timerDuration,
  letterShortcuts,
  onLetterShortcutsChange,
  audio,
  screen,
  onClose,
  onPrevious,
  onRestart,
  onShuffle,
  onTimerChange,
}: SettingsProps) {
  const timer = useRef<HTMLInputElement>(null);
  function apply(duration: number) {
    onTimerChange(duration);
    onClose();
  }

  return (
    <Dialog
      labelledBy="game-settings-title"
      onClose={onClose}
      className={styles.dialog}
    >
      <div className={styles.settingsHeader}>
        <h2 id="game-settings-title">Game settings</h2>
        <button
          type="button"
          className={styles.tool}
          onClick={onClose}
          aria-label="Close settings"
        >
          <Icon name="close" size={22} />
        </button>
      </div>
      <div className={styles.options}>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            apply(coerceTimerSeconds(timer.current?.valueAsNumber ?? 0));
          }}
        >
          <label htmlFor="timer-seconds">
            Timer per clue <span>(seconds)</span>
          </label>
          <div className={styles.timerForm}>
            <input
              id="timer-seconds"
              ref={timer}
              defaultValue={timerDuration}
              type="number"
              inputMode="numeric"
              min={MIN_TIMER_SECONDS}
              max={MAX_TIMER_SECONDS}
            />
            <button className="button button-teal" type="submit">
              Apply
            </button>
            <button
              className="button button-white"
              type="button"
              onClick={() => apply(0)}
            >
              Off
            </button>
          </div>
        </form>

        <AudioControls audio={audio} />
        <div className={styles.roundTools}>
          <button
            type="button"
            className="button"
            onClick={onPrevious}
            disabled={!canGoPrevious}
          >
            <Icon name="arrow-left" />
            Previous
          </button>
          <button type="button" className="button" onClick={onShuffle}>
            <Icon name="shuffle" />
            Shuffle
          </button>
          <button type="button" className="button" onClick={onRestart}>
            <Icon name="restart" />
            Restart
          </button>
          {screen.available && (
            <button
              type="button"
              className="button"
              onClick={() => {
                onClose();
                void screen.toggleFullscreenMode();
              }}
            >
              <Icon name={screen.isFullscreen ? "collapse" : "expand"} />
              {screen.isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            </button>
          )}
        </div>
        {screen.denied && (
          <p role="status">Your browser couldn’t switch fullscreen mode.</p>
        )}
        <details className={styles.shortcuts}>
          <summary>
            <Icon name="keyboard" />
            Keyboard shortcuts
            <Icon name="chevron-down" />
          </summary>
          <button
            type="button"
            role="switch"
            aria-checked={letterShortcuts}
            onClick={onLetterShortcutsChange}
            className={styles.letterToggle}
          >
            Letter shortcuts
            <span aria-hidden="true" className={styles.switch} />
          </button>
          <dl>
            <div>
              <dt>Reveal or hide answer</dt>
              <dd>Space</dd>
            </div>
            <div>
              <dt>Previous or next clue</dt>
              <dd>← &nbsp; →</dd>
            </div>
            <div>
              <dt>Close settings or hide answer</dt>
              <dd>Esc</dd>
            </div>
            {letterShortcuts && (
              <>
                <div>
                  <dt>Show or hide hint</dt>
                  <dd>H</dd>
                </div>
                <div>
                  <dt>Shuffle this round</dt>
                  <dd>S</dd>
                </div>
                <div>
                  <dt>Restart this round</dt>
                  <dd>R</dd>
                </div>
                {screen.available && (
                  <div>
                    <dt>Fullscreen</dt>
                    <dd>F</dd>
                  </div>
                )}
              </>
            )}
          </dl>
        </details>
        <Link className={styles.exit} href={returnHref} prefetch={false}>
          <Icon name="arrow-left" />
          {returnLabel}
        </Link>
      </div>
    </Dialog>
  );
}
