import Link from "next/link";
import Image from "next/image";
import { Icon } from "@/components/ui/Icon";
import { Emoji } from "@/components/ui/Emoji";
import styles from "./home.module.css";

const steps = [
  ["🃏", "Show a clue", "Pick a theme and share your screen."],
  ["💬", "Guess out loud", "Play together or split into teams."],
  ["🎉", "Reveal the answer", "Try a hint first if you get stuck."],
];

export default function Home() {
  return (
    <div className={styles.home}>
      <link
        rel="preload"
        as="image"
        type="image/avif"
        media="(max-width: 780px)"
        href="/assets/guessmoji-mascot-small.avif"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        type="image/avif"
        media="(min-width: 781px)"
        href="/assets/guessmoji-mascot.avif"
        fetchPriority="high"
      />
      <section className={styles.hero} aria-labelledby="welcome">
        <div className={styles.pitch}>
          <h1 id="welcome">
            Guess the <br />
            <span>
              emoji!
              <svg
                aria-hidden="true"
                viewBox="0 0 326 31"
                preserveAspectRatio="none"
              >
                <path
                  d="M3 21Q121-15 310 12q10 1 14 9-47-6-81-3 21 3 25 7Q157 13 12 30 0 30 3 21Z"
                  fill="#ffca36"
                />
              </svg>
            </span>
          </h1>
          <p>
            One screen, a handful of emoji, and a room full of guesses. Can you
            crack the clues?
          </p>
          <div className={styles.actions}>
            <Link
              href="/categories"
              prefetch={false}
              className="button button-yellow"
            >
              <Icon name="play" size={19} /> Choose a category
            </Link>
            <Link
              href="/play/random-mix"
              prefetch={false}
              className="button button-white"
            >
              <Icon name="shuffle" size={22} /> Random Mix
            </Link>
          </div>
        </div>
        <div className={styles.art} aria-hidden="true">
          <svg className={styles.swoop} viewBox="0 0 684 472" fill="none">
            <path
              d="M13 203C-48 62 104-17 136 67c12 30-28 52-46 20-31-67 126-93 246-63M431 434c100 55 221-2 201-71-18-58-84-5-34 19 33 17 83-8 86-58"
              stroke="#81c5b8"
              strokeWidth="3.5"
              strokeDasharray="6 12"
              strokeLinecap="round"
            />
          </svg>
          <picture>
            <source
              type="image/avif"
              media="(max-width: 780px)"
              srcSet="/assets/guessmoji-mascot-small.avif"
            />
            <source type="image/avif" srcSet="/assets/guessmoji-mascot.avif" />
            <Image
              src="/assets/guessmoji-mascot.webp"
              alt=""
              width={1080}
              height={720}
              unoptimized
              loading="lazy"
              fetchPriority="high"
              draggable={false}
            />
          </picture>
        </div>
      </section>
      <section className={styles.instructions} aria-label="How to play">
        <svg
          className={styles.wave}
          preserveAspectRatio="none"
          viewBox="0 0 1440 60"
          aria-hidden="true"
        >
          <path
            d="M0 37C237-20 448 1 706 25S1180 68 1440 9V60H0Z"
            fill="currentColor"
          />
        </svg>
        <ol>
          {steps.map(([symbol, label, text], index) => (
            <li key={label}>
              <div aria-hidden="true" className={styles.stepArt}>
                <Emoji value={symbol} />
                <span>{index + 1}</span>
              </div>
              <div>
                <h2>{label}</h2>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
