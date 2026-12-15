# TASKS.md

# Guessmoji — Project Tasks

## Project Summary

Build a group-friendly web app called **Guessmoji**.

Guessmoji is an emoji-based Pictionary / guessing game. A host selects a category, displays emoji clues one at a time, lets players guess the answer, then reveals the correct answer.

## Shared-screen polish and reliability

The December 2026 pass keeps the 60 audited source decks, ten-card rounds, versioned browser data, custom games and host-controlled reveals. It covers five routes plus the recovery states. After verification, release the reviewed change through a pull request, the protected main branch, GitHub Actions and the existing Arcane project. Verify the published digest against the running revision and exercise the public game.

- [x] Reproduce incomplete history rollover, prevent overwriting a newer history format, and test round size, uniqueness and cycle behavior.
- [x] Keep the puzzle catalog out of the shared shuffle helper and prepare each validated Studio save once.
- [x] Verify the production bundle, patch dependencies and check the standalone container.
- [x] Replace missing emoji glyphs, improve navigation and make categories searchable.
- [x] Check keyboard, timer, audio, focus, reveal and replay behavior on wide and narrow screens.
- [x] Improve editing, backup and recovery workflows without changing the saved format.
- [x] Repeat production playtests, compare captures and record final evidence.
- [x] Review, merge and deploy the verified image with the previous digest recorded for rollback.
- [x] Check forced colors with a keyboard and keep switch positions, progress and selections visible.

[PR #7](https://github.com/hallveticapro/guessmoji/pull/7) shipped as
`27b9b4f20e89ccb952798f9ce02fb7cf511bc5d1` on December 15, 2026 UTC.
The [published image](https://github.com/hallveticapro/guessmoji/actions/runs/49444387821)
used digest `sha256:1393f4c4bbefef7db4bce9350eb6660649b887778854dc03c63f62795e7f78e0`.
The prior image was `sha256:9dd06f00efb893fb73355df8091f4a490ed336c1a2bfae9da4fcc686d7025c4c`.
Public play, pack recovery and the running revision were verified after the switch.

The decision log is in [docs/improvements.tsv](docs/improvements.tsv).
The standalone release candidate passed 427 unit and integration tests. The
container passed 87 Playwright journeys across Chromium, Firefox and WebKit.
At 1366×768 and 390×844 the catalog playthrough covered 1,320 source cards and
ten Random Mix cards per viewport with no hidden-answer leaks, image errors or
horizontal overflow. A same-origin rehearsal in all three browser engines
carried a saved pack, single-pack backups, a 75-second timer and round history
through an upgrade, rollback and second upgrade. The [README](README.md#run-the-checks) describes the
repeatable checks. The release record belongs with the merged revision and
published image digest.

## Current Scope Update

As of 2026-06-05:

- Public-facing app copy should describe general group play instead of only classroom use.
- The app should remain safe, readable, and useful for classroom environments, but it should not sound classroom-exclusive.
- The README must remain neutral and generic, with no personal usernames, profile links, or owner-specific deployment values.
- The current live app URL is `https://guessmoji.mrhallsclass.com/`.
- The original MVP content target was 60 total categories and 600 playable puzzles
  (historical baseline; the current catalog is recorded below).
- Game play should center on the emoji card, with Hint and Reveal actions before answer reveal and a Next/Finish action after reveal.
- Timer controls should live in a settings dialog behind a gear button.

As of 2026-06-06:

- App branding assets are stored in `public/assets`, with favicon and web manifest files in `public/`.
- Public README content must stay neutral/generic and use placeholder owner, image, and deployment values.
- The play screen should avoid a black gameboard and use the warm, friendly shared-screen card style established in the current UI.
- The About modal should use the embed banner first, followed by about, support, social, and copyright sections.
- Reveal metadata for default puzzles should use specific, researched details and fun facts instead of generic fallback copy.
- Category play should start in a fresh shuffled order every time, with the Shuffle button kept for an on-demand reshuffle.
- Emoji clues should shrink to fit on smaller screens instead of wrapping onto multiple lines.

As of 2026-06-07:

- The first review remediation batch addressed host keyboard controls, settings modal focus management, static play route generation, public URL metadata validation, puzzle data integrity tests, generic reveal fallback removal, category metadata usage, favicon source cleanup, runtime logo sizing, and several redundancy removals.
- The known upstream Next/PostCSS moderate audit finding remains deferred because the available npm fix would force a breaking downgrade.
- Every shipped puzzle card was audited so emoji clues do not include direct answer emoji or overly literal answer substitutes.
- `src/data/answerEmojiBanlist.ts` and `src/lib/clue-audit.test.ts` provide durable direct-answer emoji regression coverage. Future card packs must update the banlist when a new answer has a direct emoji representation and must pass clue-audit tests before commit.
- Completed review and audit artifacts were removed from the repo; keep future plans in `TASKS.md` unless a separate temporary artifact is truly needed.

As of 2026-08-18:

- `CONTENT_GENERATION_RULES.md` is the authoritative standard for category and card generation, the completed 2026-08 content audit, and future maintenance.
- Category pools must contain a multiple of 10 cards. Target 30 strong cards, prefer at least 20, and allow 10 when a narrow category cannot support more without obscure answers or weak clues.
- A round should draw 10 unique cards from its category pool.
- Store per-category seen-card history as safe local browser data. New rounds should prefer unseen cards, and the round after a pool is exhausted should begin a fresh cycle.
- Shuffle should reorder the current round rather than select a different set of cards.
- The 2026-08-18–19 content audit reviewed every existing category and card against `CONTENT_GENERATION_RULES.md`, applied confirmed remediations, and expanded only pools that supported complete blocks of high-quality cards.
- Future content maintenance should apply these rules to new or changed cards, update `src/data/answerEmojiBanlist.ts` when direct answer emoji are introduced, and run the clue-audit and catalog-invariant tests before release. Any further pool expansion remains selective and quality-gated.

As of 2026-08-19:

- Tasks 8 and 9 close the staged content audit. The balanced `Harry Potter` category comes from the core seven-book/eight-film saga; commit `5d5a28c` closes its staged blind evidence and source/rules approval. The final catalog totals are recorded below after the 2026-08-20 expansion closeout.

As of 2026-08-20:

- The 2026-08-19/20 deck expansion and blind audit is closed. All 60 source decks are locked by `src/data/auditedDeckCeilings.ts` to 9 ten-card, 30 twenty-card, and 21 thirty-card ceilings: 1,320 source puzzles across 60 source categories, 61 category choices including Random Mix, and a 1,299-card normalized-answer-unique Random Mix pool.

The app should support many themed categories, including:

- Disney Movies
- Disney Princesses
- Pixar
- Marvel
- Star Wars
- DreamWorks
- Animated Classics
- Video Game Movies
- Kid TV Shows
- Holidays
- Harry Potter
- Animals
- Books
- Science
- Math
- Random Mix
- Future custom teacher-created packs

The first production target is a Dockerized web app that can run on **Unraid** and be deployed through a Docker stack. The app must also publish a public Docker image to **GHCR**.

---

# App Name and Repository

## Required App Name

```txt
Guessmoji
```

## Required GitHub Repository

Create a new **public** GitHub repository named:

```txt
guessmoji
```

Repo naming rules:

- Repository name must be lowercase.
- Spaces must be replaced with hyphens if the name ever changes.
- App display name must remain Title Case: **Guessmoji**.

## Required GHCR Image

The production Docker image should publish to:

```txt
ghcr.io/hallveticapro/guessmoji
```

---

# Non-Negotiable Workflow Rules

Codex must follow these rules throughout the entire project.

## Required Documentation Files

Create and maintain these files from the beginning:

```txt
README.md
AGENTS.md
UPDATES.md
TASKS.md
CONTENT_GENERATION_RULES.md
```

---

## README.md Requirements

The README must explain:

- What Guessmoji is.
- How to run it locally.
- How to run it with Docker.
- How to deploy it on Unraid.
- Required environment variables.
- How to update / pull the latest GHCR image.
- Basic usage instructions for teachers.
- Current feature status.
- The current puzzle category list.
- Any known limitations.

---

## AGENTS.md Requirements

`AGENTS.md` is the persistent knowledge file for future AI/coding agents.

It must include:

- App purpose.
- Current tech stack.
- Folder structure.
- Development commands.
- Docker commands.
- Testing commands.
- Build/deployment workflow.
- Data model notes.
- Current design language.
- Important conventions.
- Known limitations.
- Rules for updating `UPDATES.md` after every meaningful change.

---

## UPDATES.md Requirements

`UPDATES.md` must be updated after **every meaningful change**.

Each entry must use this one-line format:

```txt
YYYY-MM-DD HH:mm: Short description of what changed.
```

Keep entries concise and avoid per-file or per-commit sections.

---

## TASKS.md Requirements

This file is the authoritative task plan.

When tasks are completed:

- Mark them complete.
- Add notes if implementation differs from the plan.
- Keep future tasks clear.
- Commit the updated file.

---

# Git and Commit Rules

After every completed task or meaningful checkpoint:

1. Run formatting.
2. Run linting.
3. Run typecheck.
4. Run tests if tests exist.
5. Build the app.
6. Update `UPDATES.md`.
7. Update `TASKS.md` if task status changed.
8. Commit changes.
9. Push when a useful milestone is complete.

Use clear checkpoint commit messages:

```txt
chore: initialize project documentation
feat: scaffold guessmoji app
feat: add puzzle data model and seed categories
feat: add classroom play mode
chore: add docker and ghcr workflow
docs: add unraid deployment instructions
```

Do not make one giant final commit.

---

# Recommended Tech Stack

Use a modern, maintainable stack that works well in Docker and on Unraid.

## Frontend / App

Use:

- Next.js
- React
- TypeScript
- Tailwind CSS
- App Router
- Server components where useful
- Client components for interactive game screens

## Data Layer

Start with local seed data in TypeScript or JSON so the app works immediately without a database.

The MVP should **not** require Postgres, Redis, or login.

Recommended progression:

1. MVP: static local puzzle packs.
2. Later: local browser-created packs.
3. Later: import/export JSON packs.
4. Later: Postgres for custom packs, saved games, teacher accounts, and student submissions.

Do not add a database before the main game is playable.

## UI

Use a clean classroom presentation style:

- Large emojis.
- Big readable text.
- High contrast.
- Simple controls.
- Works well on projector/smartboard.
- Works on desktop, tablet, and mobile.
- Minimal clutter.
- Fun but not visually chaotic.

Recommended styling:

- Tailwind CSS.
- Card-based layout.
- Rounded panels.
- Large emoji display.
- Playful but clean gradients.
- Accessible contrast.

## Testing

Add at minimum:

- ESLint.
- TypeScript checking.
- Basic utility tests for puzzle/category functions.
- Basic smoke test for app rendering if practical.

Recommended:

- Vitest for utility tests.
- Playwright later for end-to-end game flow tests.

---

# Core Product Requirements

## MVP Features

The first version must include the following.

---

## 1. Home Page

Create a polished landing page for **Guessmoji**.

Include:

- App title.
- Short classroom-friendly description.
- “Start Playing” button.
- Category preview cards.
- Link/button to view all categories.
- Clear explanation that the teacher shows emojis, students guess, then the teacher reveals the answer.

Suggested copy:

```txt
Turn movies, characters, shows, and classroom topics into a fast, funny emoji guessing game.
```

---

## 2. Category Selection Page

Teachers can choose a category.

Initial categories:

- Disney Movies
- Disney Princesses
- Pixar
- Marvel
- Star Wars
- DreamWorks
- Video Game Movies
- Kid TV Shows
- Animated Classics
- Random Mix

Each category card should show:

- Category name.
- Short description.
- Number of puzzles.
- Difficulty label if available.
- Start button.

---

## 3. Game Presentation Mode

This is the most important screen.

Requirements:

- Show one emoji clue at a time.
- Emojis must be very large.
- Do not show the answer until the teacher clicks reveal.
- Include buttons:
  - Reveal Answer
  - Hide Answer
  - Next
  - Previous
  - Shuffle
  - Restart Category
  - Back to Categories

- Optional but strongly preferred:
  - Hint button
  - Timer button
  - Fullscreen button

Presentation mode must work well on a classroom projector.

---

## 4. Answer Reveal

When revealed, show:

- Correct answer title.
- Optional short clue/explanation.
- Category.
- Difficulty.
- Optional “Fun Fact” field if available.

---

## 5. Random Mix Mode

Random Mix should pull puzzles from multiple categories.

Requirements:

- Randomized order.
- Ten-card session selected from a normalized-answer-unique derived pool.
- Avoid duplicate normalized answers and preserve the first source occurrence.
- Show the category only after answer reveal.
- Include a broad mix of kid-friendly content.

---

## 6. Puzzle Data Model

Create a clean puzzle data model.

Recommended file:

```txt
src/types/puzzle.ts
```

Recommended types:

```ts
export type PuzzleDifficulty = "easy" | "medium" | "hard";

export type Puzzle = {
  id: string;
  answer: string;
  emojis: string;
  categoryId: string;
  difficulty: PuzzleDifficulty;
  hint?: string;
  explanation?: string;
  funFact?: string;
  tags?: string[];
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  colorTheme?: string;
  recommendedGradeBand?: string;
};
```

Clue audit rule:

- Do not use the answer's own emoji in a clue when the answer has a direct emoji representation. For example, `Whale` should not use `🐋`, `Fox` should not use `🦊`, `Elephant` should not use `🐘`, `Giraffe` should not use `🦒`, and `Apple` should not use `🍎` or `🍏`.

---

## 7. Seed Data

Create initial seed puzzle packs.

Minimum launch content:

```txt
Disney Movies: 10+
Disney Princesses / Characters: 10+
Pixar: 10+
Marvel: 10+
Star Wars: 10+
DreamWorks / Animated Classics: 10+
Video Game Movies: 10+
Kid TV Shows: 10+
Mixed / General Kid Favorites: 20+
```

Minimum total MVP target:

```txt
100 puzzles
```

All puzzles must be classroom appropriate.

Avoid overly obscure clues in the default pack.

Example puzzle:

```ts
{
  id: "lion-king",
  answer: "The Lion King",
  emojis: "🦁👑🌅🐗🐦",
  categoryId: "disney-movies",
  difficulty: "easy",
  hint: "A young animal prince learns to take his place.",
  explanation: "Lion + crown points to The Lion King.",
  tags: ["disney", "animals", "classic"]
}
```

---

## 8. Teacher Controls

Add simple teacher-friendly controls:

- Show/hide answer.
- Move forward/backward.
- Shuffle.
- Restart.
- Toggle fullscreen if browser supports it.
- Optional timer.
- Optional keyboard shortcuts.

Recommended keyboard shortcuts:

```txt
Space = reveal / hide answer
ArrowRight = next puzzle
ArrowLeft = previous puzzle
S = shuffle
R = restart
F = fullscreen
Escape = hide answer if open
```

Make sure shortcuts do not interfere with typing if future input fields exist.

---

## 9. Responsive Design

The app must work on:

- Desktop
- Chromebook
- Tablet
- Phone
- Projector/smartboard

Presentation mode should prioritize projector readability.

---

## 10. Accessibility

Implement:

- Semantic HTML.
- Keyboard-accessible buttons.
- Sufficient color contrast.
- Clear focus states.
- Reduced motion support where applicable.
- Buttons with accessible labels.
- No essential information communicated by color alone.

---

# Future Feature Backlog

Do not build all of these in the first pass unless MVP is complete and stable.

---

## Custom Puzzle Builder

**Status:** Complete — Custom Pack Studio (2026-10-09), on `codex/custom-pack-studio`; implementation complete; PR review, merge, and deployment authorized on 2026-10-10.

Implementation and acceptance:

- [x] Versioned local library and draft card model, with bounded field-by-field validation and fresh identities on import.
- [x] Responsive `/studio` library and editor for pack name, description, icon, answer, emoji clue, difficulty, hint, and explanation; live clue/hint/answer preview.
- [x] Immediate local autosave with visible failure/conflict status; incomplete drafts remain exportable for recovery. Preserve corrupt storage and unsaved work.
- [x] JSON pack import/export, including incomplete drafts; reject malformed, unsupported, or oversized files without changing the library.
- [x] `/studio/play?id=…` plays saved, complete packs using existing controls, with both exit paths returning to My Packs and no custom slug written to built-in last-category preferences.
- [x] Behavioral tests, lint, typecheck, production build, desktop/mobile browser checks and screenshots, and final independent architecture review.

Scope: local packs only; no accounts, backend, public pack directory, or generated seed cards. Release scope now includes PR, Codex review remediation, merge, and scheduled GHCR verification/deployment. Custom packs may contain 1–100 playable cards; curated seed generation rules remain unchanged. Tags and additional reveal metadata are deferred. Validation: lint, typecheck, all 107 tests, and the production build passed in an isolated Unraid job; task-owned remote resources were removed. Desktop/mobile browser checks covered create/edit/reload, preview, export/import, malformed imports, both game exits, built-in playback, missing packs, long content, and failed-save Back/Forward recovery. Final architect review found no remaining material issues. Screenshots and verification logs are in the worktree’s ignored `test-results/studio/` directory.

Release acceptance (2026-10-10):

- [x] Integrate the studio with the latest main branch while preserving built-in round history and audited content; lint, typecheck, all 255 tests, and production build passed on Unraid after integration.
- [ ] Open a PR, await Codex feedback, address confirmed findings, and satisfy required checks before squash merge.
- [ ] Check the exact merge revision’s GHCR workflow every 10 minutes through a thread heartbeat; repair failures through reviewed PRs, then deploy the verified immutable image to the existing Unraid Guessmoji service.
- [ ] Verify running revision, service response, and live studio; pause the heartbeat after success.

Release observation: the unchanged dependency lockfile now reports 17 npm audit findings (3 moderate, 13 high, 1 critical). Dependency remediation is separate from the Studio feature; the previous two-moderate-only note is outdated.

Teacher can create custom emoji clues.

Fields:

- Answer
- Emoji clue
- Category
- Difficulty
- Hint
- Explanation
- Tags

Start with local browser storage before adding accounts or a database.

---

## Import / Export

**Status:** Complete for versioned local custom packs as part of Custom Pack Studio.

Allow exporting and importing packs as JSON.

Useful for sharing packs between teachers.

---

## Saved Game Sessions

Save progress through a category.

Potential first version:

- localStorage only.

Potential later version:

- database-backed sessions.

---

## Team Scoreboard

Optional classroom scoreboard.

Features:

- Add team names.
- Award points.
- Subtract points.
- Reset scoreboard.
- Save scoreboard locally.

Start with local browser state before adding a database.

---

## QR Student Join Mode

Future idea:

- Teacher displays game.
- Students join from devices.
- Students submit guesses.
- Teacher reveals answers.

This likely requires a database and/or WebSockets.

Do not implement until core app is working.

---

## Admin / Teacher Dashboard

Future dashboard to manage custom categories and packs.

---

## Pack Sharing

Future feature where teachers can share puzzle packs.

Do not build until custom packs exist.

---

# Repository Creation Tasks

## Task 1 — Create Public GitHub Repository

**Status:** Complete.

**Implementation note:** The user clarified on 2026-06-05 that the canonical public repository should be `hallveticapro/guessmoji`. The public README should remain neutral and avoid owner-specific personal details.

Create the public GitHub repository:

```bash
gh repo create guessmoji --public --description "A classroom emoji Pictionary game with themed guessing categories." --clone
```

If the repo already exists, clone it:

```bash
gh repo clone hallveticapro/guessmoji
```

Then enter the project directory:

```bash
cd guessmoji
```

Initial files should include:

```txt
README.md
AGENTS.md
UPDATES.md
TASKS.md
.gitignore
```

Initial commit:

```bash
git add .
git commit -m "chore: initialize project documentation"
git push origin main
```

---

# App Scaffolding Tasks

## Task 2 — Scaffold Next.js App

**Status:** Complete.

**Implementation note:** The official `create-next-app@latest` generator was run in `/tmp/guessmoji-scaffold`, then generated app files were copied into this repository while preserving the existing project documentation.

Create a Next.js TypeScript app.

Recommended command:

```bash
npx create-next-app@latest . \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir \
  --import-alias "@/*"
```

If using a different equivalent command, document the reason in `UPDATES.md`.

Required structure:

```txt
src/
  app/
  components/
  data/
  lib/
  types/
  styles/
```

Add or verify:

```txt
package.json
next.config.*
tsconfig.json
eslint.config.*
postcss.config.*
```

Commit:

```bash
git add .
git commit -m "feat: scaffold nextjs app"
```

---

# Documentation Tasks

## Task 3 — Create AGENTS.md

**Status:** Complete for the initial documentation checkpoint. Keep this file updated as the stack and commands are added.

Create `AGENTS.md` with at least:

````md
# AGENTS.md

## App Overview

Guessmoji is a classroom emoji Pictionary game.

## Current Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Docker
- GHCR
- Static seed data for MVP

## Commands

### Development

\```bash
npm install
npm run dev
\```

### Lint

\```bash
npm run lint
\```

### Typecheck

\```bash
npm run typecheck
\```

### Build

\```bash
npm run build
\```

### Docker

\```bash
docker compose up -d --build
\```

## Project Rules

- Update UPDATES.md after every meaningful change.
- Keep TASKS.md current.
- Commit after every completed task.
- Do not commit secrets.
- Keep UI classroom-friendly.
- Preserve projector readability.
````

Expand this as the project grows.

Commit:

```bash
git add AGENTS.md UPDATES.md TASKS.md
git commit -m "docs: add agent project instructions"
```

---

# Data Model Tasks

## Task 4 — Add Puzzle and Category Types

**Status:** Complete.

Create:

```txt
src/types/puzzle.ts
```

Include:

```ts
export type PuzzleDifficulty = "easy" | "medium" | "hard";

export type Puzzle = {
  id: string;
  answer: string;
  emojis: string;
  categoryId: string;
  difficulty: PuzzleDifficulty;
  hint?: string;
  explanation?: string;
  funFact?: string;
  tags?: string[];
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  colorTheme?: string;
  recommendedGradeBand?: string;
};
```

Commit:

```bash
git add .
git commit -m "feat: add puzzle and category types"
```

---

## Task 5 — Add Seed Categories

**Status:** Complete.

Create:

```txt
src/data/categories.ts
```

Seed categories:

```txt
disney-movies
disney-princesses
pixar
marvel
star-wars
dreamworks
video-game-movies
kid-tv-shows
animated-classics
random-mix
```

Each category should include:

- id
- name
- slug
- description
- icon
- recommended grade band

Commit:

```bash
git add .
git commit -m "feat: add seed categories"
```

---

## Task 6 — Add Seed Puzzles

**Status:** Complete.

**Implementation note:** Added 100 puzzles across the nine content categories. Random Mix is intentionally derived from the full puzzle pool by utility functions instead of storing duplicate `random-mix` puzzle rows.

Create:

```txt
src/data/puzzles.ts
```

Minimum 100 puzzles.

Start with these category targets:

```txt
Disney Movies: 10+
Disney Princesses / Characters: 10+
Pixar: 10+
Marvel: 10+
Star Wars: 10+
DreamWorks / Animated Classics: 10+
Video Game Movies: 10+
Kid TV Shows: 10+
Mixed / General Kid Favorites: 20+
```

Rules:

- Keep answers kid-friendly.
- Avoid inappropriate horror, violence, or mature content.
- Avoid clues that only adults would understand.
- Do not include copyrighted images or logos.
- Emoji-only clues are fine.
- Titles can be used as answer text.
- Make clues challenging but solvable for upper elementary students.

Commit:

```bash
git add .
git commit -m "feat: add initial puzzle seed data"
```

---

# Utility Function Tasks

## Task 7 — Puzzle Utilities

**Status:** Complete.

Create:

```txt
src/lib/puzzles.ts
```

Functions:

```ts
getAllCategories()
getCategoryBySlug(slug)
getPuzzlesByCategoryId(categoryId)
getPuzzleById(id)
getRandomizedPuzzles(puzzles)
getRandomMix(count?)
```

Requirements:

- Handle missing categories safely.
- Never crash on an invalid slug.
- Random Mix should exclude duplicates.
- Add basic tests if test framework is set up.

Commit:

```bash
git add .
git commit -m "feat: add puzzle utility functions"
```

---

# UI Tasks

## Task 8 — Build App Shell

**Status:** Complete.

Create a polished app shell.

Include:

- Header
- Main content area
- Footer
- App title
- Simple navigation

Suggested routes:

```txt
/
 /categories
 /play/[categorySlug]
```

Commit:

```bash
git add .
git commit -m "feat: add app shell and navigation"
```

---

## Task 9 — Build Home Page

**Status:** Complete.

Home page must include:

- Hero section.
- App name: Guessmoji.
- Short description.
- Start Playing button.
- Category preview.
- Teacher-friendly explanation.

Suggested copy:

```txt
Turn movie titles, characters, shows, and classroom topics into a fast, funny emoji guessing game.
```

Commit:

```bash
git add .
git commit -m "feat: build home page"
```

---

## Task 10 — Build Category Selection Page

**Status:** Complete.

Create:

```txt
src/app/categories/page.tsx
```

Requirements:

- Display all categories as cards.
- Each card links to `/play/[categorySlug]`.
- Show number of puzzles in each category.
- Include Random Mix mode.
- Responsive grid.
- Clear classroom-friendly descriptions.

Commit:

```bash
git add .
git commit -m "feat: build category selection page"
```

---

## Task 11 — Build Game Presentation Page

**Status:** Complete.

Create:

```txt
src/app/play/[categorySlug]/page.tsx
```

Use a client component for game interactivity.

Create:

```txt
src/components/game/GameBoard.tsx
src/components/game/GameControls.tsx
src/components/game/AnswerReveal.tsx
src/components/game/ProgressIndicator.tsx
```

Requirements:

- Display emoji clue very large.
- Hide answer until revealed.
- Reveal answer on button click.
- Hide answer on button click.
- Next and previous controls.
- Restart category.
- Shuffle puzzles.
- Back to categories.
- Track progress: `3 / 10`.
- Gracefully handle invalid category slug.
- Keep all controls large enough for a teacher at a smartboard.

Commit:

```bash
git add .
git commit -m "feat: build classroom game mode"
```

---

## Task 12 — Add Keyboard Shortcuts

**Status:** Complete.

Keyboard shortcuts:

```txt
Space = reveal / hide answer
ArrowRight = next puzzle
ArrowLeft = previous puzzle
S = shuffle
R = restart
F = fullscreen
Escape = hide answer if open
```

Make sure shortcuts do not interfere with typing if future input fields exist.

Commit:

```bash
git add .
git commit -m "feat: add classroom keyboard shortcuts"
```

---

## Task 13 — Add Fullscreen Support

**Status:** Complete.

Add a fullscreen button for presentation mode.

Requirements:

- Use browser Fullscreen API.
- Fail gracefully if unsupported.
- Button text should toggle between:
  - Enter Fullscreen
  - Exit Fullscreen

Commit:

```bash
git add .
git commit -m "feat: add fullscreen presentation support"
```

---

# Local State Tasks

## Task 14 — Persist Basic Preferences Locally

**Status:** Complete.

**Implementation note:** The app currently stores last category and timer preference locally. Shuffle is no longer stored as a preference because every category play starts in a fresh shuffled order.

Use localStorage for:

- Last selected category.
- Timer preference if added later.

Do not require login.

Commit:

```bash
git add .
git commit -m "feat: persist teacher preferences locally"
```

---

# Optional Timer Tasks

## Task 15 — Add Optional Timer

**Status:** Complete.

Add a simple classroom timer.

Requirements:

- Teacher can choose:
  - No timer
  - 30 seconds
  - 60 seconds
  - 90 seconds

- Timer starts when puzzle appears.
- Timer stops on reveal.
- Timer resets on next puzzle.

This can be delayed until after core game mode is stable.

Commit:

```bash
git add .
git commit -m "feat: add optional classroom timer"
```

---

# Styling Tasks

## Task 16 — Polish Classroom UI

**Status:** Complete.

Design goals:

- Big emojis.
- Large buttons.
- Projector-friendly.
- Fun theme.
- Not too visually busy.
- Works in bright classroom lighting.

Add:

- Consistent spacing.
- Clear hover/focus states.
- Responsive typography.
- Print/screenshot-friendly answer reveal.
- Reduced-motion consideration.

Commit:

```bash
git add .
git commit -m "style: polish classroom presentation UI"
```

---

# Docker Tasks

## Task 17 — Add Dockerfile

**Status:** Complete.

Create:

```txt
Dockerfile
```

Use a multi-stage production build.

Requirements:

- Install dependencies.
- Build Next.js app.
- Run production server.
- Expose port `3000`.
- Use non-root user if practical.
- Optimize image size.

Recommended Dockerfile:

```dockerfile
FROM node:22-alpine AS base

FROM base AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules

USER nextjs

EXPOSE 3000

CMD ["npm", "start"]
```

Adjust if Next.js standalone output is configured.

Commit:

```bash
git add .
git commit -m "chore: add production dockerfile"
```

---

## Task 18 — Add docker-compose.yml

**Status:** Complete.

Create:

```txt
docker-compose.yml
```

Minimum web-only version:

```yaml
services:
  guessmoji:
    image: ghcr.io/hallveticapro/guessmoji:latest
    container_name: guessmoji
    restart: unless-stopped
    ports:
      - "${APP_PORT:-3000}:3000"
    environment:
      NODE_ENV: production
      NEXT_PUBLIC_APP_NAME: "${NEXT_PUBLIC_APP_NAME:-Guessmoji}"
      NEXT_PUBLIC_APP_URL: "${NEXT_PUBLIC_APP_URL:-http://localhost:3000}"
    env_file:
      - .env
```

For local building, include comments or a compose override option:

```yaml
# To build locally instead of using GHCR:
# build:
#   context: .
#   dockerfile: Dockerfile
```

Commit:

```bash
git add .
git commit -m "chore: add docker compose stack"
```

---

## Task 19 — Add Environment Files

**Status:** Complete.

Create:

```txt
.env.example
.env
```

`.env.example` should be committed.

`.env` may contain safe local defaults only. Do not include secrets.

Recommended `.env.example`:

```env
APP_PORT=3000
NEXT_PUBLIC_APP_NAME="Guessmoji"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Recommended starter `.env` for local/Unraid use:

```env
APP_PORT=3000
NEXT_PUBLIC_APP_NAME="Guessmoji"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Also update `.gitignore`.

Important:

- Commit `.env.example`.
- Do not commit real secrets.
- If `.env` is committed, it must contain safe starter defaults only.
- If future database credentials are added, move real values to Unraid/Arcane secrets or local-only `.env`.

Commit:

```bash
git add .
git commit -m "chore: add environment templates"
```

---

# GHCR Publishing Tasks

## Task 20 — Add GitHub Actions Workflow for GHCR

**Status:** Complete.

**Implementation note:** The workflow targets `ghcr.io/hallveticapro/guessmoji`. It builds on non-canonical owners but skips the GHCR push unless `github.repository_owner == 'hallveticapro'`. On 2026-06-05, the pushed workflow run completed successfully and an anonymous GHCR manifest request for `latest` returned HTTP 200.

Create:

```txt
.github/workflows/docker-publish.yml
```

Requirements:

- Build Docker image on push to `main`.
- Publish to GHCR.
- Image name:

```txt
ghcr.io/hallveticapro/guessmoji
```

Tags:

- `latest`
- Git SHA
- Semantic version tag if pushed later

Workflow should use GitHub Actions permissions:

```yaml
permissions:
  contents: read
  packages: write
```

Recommended workflow:

```yaml
name: Build and Publish Docker Image

on:
  push:
    branches:
      - main
    tags:
      - "v*.*.*"
  workflow_dispatch:

permissions:
  contents: read
  packages: write

env:
  IMAGE_NAME: ghcr.io/hallveticapro/guessmoji

jobs:
  build-and-push:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Log in to GHCR
        if: github.repository_owner == 'hallveticapro'
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Extract metadata
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ env.IMAGE_NAME }}
          tags: |
            type=raw,value=latest,enable={{is_default_branch}}
            type=sha
            type=ref,event=tag

      - name: Note skipped publish for non-canonical owner
        if: github.repository_owner != 'hallveticapro'
        run: |
          echo "Skipping GHCR push because this repository owner is not hallveticapro." >> "$GITHUB_STEP_SUMMARY"

      - name: Build and maybe push
        uses: docker/build-push-action@v6
        with:
          context: .
          push: ${{ github.repository_owner == 'hallveticapro' }}
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
```

After pushing, verify the package visibility is public if needed.

Commit:

```bash
git add .
git commit -m "ci: publish docker image to ghcr"
```

---

# Unraid / Arcane Deployment Tasks

## Task 21 — Add Unraid Deployment Docs

**Status:** Complete.

Update `README.md` with a section:

````md
## Unraid Deployment

### Docker Compose Stack

Use this stack:

\```yaml
services:
guessmoji:
image: ghcr.io/hallveticapro/guessmoji:latest
container_name: guessmoji
restart: unless-stopped
ports: - "3000:3000"
environment:
NODE_ENV: production
NEXT_PUBLIC_APP_NAME: "Guessmoji"
NEXT_PUBLIC_APP_URL: "http://localhost:3000"
\```

### Updating

\```bash
docker compose pull
docker compose up -d
\```
````

Also mention:

- Can be proxied through NGINX Proxy Manager.
- App listens on container port `3000`.
- No database required for MVP.
- Arcane can run the compose stack directly.

Commit:

```bash
git add .
git commit -m "docs: add unraid deployment instructions"
```

---

# Quality Tasks

## Task 22 — Add Lint, Typecheck, Build Scripts

**Status:** Complete.

**Implementation note:** Next.js 16 scaffold uses `eslint` directly for linting, so `npm run lint` remains `eslint` instead of `next lint`.

Ensure `package.json` has appropriate scripts:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "typecheck": "tsc --noEmit"
  }
}
```

If `next lint` is unavailable due to framework version, use the appropriate ESLint command.

Commit:

```bash
git add .
git commit -m "chore: add quality check scripts"
```

---

## Task 23 — Add Tests

**Status:** Complete.

Set up Vitest for utilities.

Test:

- Category lookup by slug.
- Puzzles by category.
- Invalid category handling.
- Random mix count.
- Random mix duplicate prevention where practical.
- Shuffle function returns all original puzzles.

Commit:

```bash
git add .
git commit -m "test: add puzzle utility tests"
```

---

## Task 24 — Final MVP Verification

**Status:** Complete.

**Implementation note:** On 2026-06-04, lint, typecheck, Vitest tests, production build, Docker image build, Docker Compose startup, `curl`, and an in-browser smoke suite against the Docker container passed. The smoke suite verified home, categories, all category routes, answer reveal/hide, next/previous, shuffle, restart, Random Mix metadata behavior, and fullscreen graceful handling. On 2026-06-05, the owner-aligned GitHub Actions workflow published the GHCR image and an anonymous manifest request for `latest` returned HTTP 200.

Before considering MVP complete, run:

```bash
npm run lint
npm run typecheck
npm run build
docker compose build
docker compose up -d
```

Verify:

- Home page loads.
- Category page loads.
- Each category starts a game.
- Reveal answer works.
- Hide answer works.
- Next/previous works.
- Shuffle works.
- Restart works.
- Random Mix works.
- Fullscreen works or fails gracefully.
- Docker container serves app on configured port.
- README is accurate.
- AGENTS.md is accurate.
- UPDATES.md includes all meaningful changes.
- TASKS.md reflects completed tasks.

Commit:

```bash
git add .
git commit -m "chore: verify mvp build"
git push origin main
```

---

## Task 25 — Expand Category And Puzzle Catalog

**Status:** Complete.

**Implementation note:** Historical MVP expansion added 50 additional themed categories
with 10 cards each, bringing the app to 60 total categories including Random Mix and
600 playable puzzles at that milestone. Later content-audit tasks selectively expanded
strong source pools and added explicit reveal metadata.

Required:

- Add about 50 additional categories.
- Keep every new category at 10 or more emoji cards.
- Keep default content broadly friendly and safe.
- Preserve Random Mix as a derived mode.
- Add tests that protect category count, per-category puzzle count, and reveal metadata.

---

## Task 26 — Simplify Game Flow

**Status:** Complete.

**Implementation note:** Reworked the play screen around a single large emoji card, centered Hint and Reveal actions before answer reveal, a Next/Finish action after answer reveal, and a category completion screen with Play Again and Return to Categories actions.

Required:

- Hint must be available before answer reveal.
- Answer reveal should show answer, category, difficulty, details, optional explanation, and fun fact.
- Next should appear after reveal.
- End of category should show a completion state.
- Keep Random Mix category metadata hidden until answer reveal.

---

## Task 27 — Move Timer To Settings

**Status:** Complete.

**Implementation note:** Replaced fixed timer presets with a manual timer input in a settings dialog behind a gear button. The timer remains local-only and stops when an answer is revealed.

Required:

- Add a settings gear on the play screen.
- Move secondary controls into settings.
- Support manual timer seconds.
- Preserve fullscreen, previous, shuffle, restart, and back-to-categories access.

---

## Task 28 — Add App Information Modal

**Status:** Complete.

**Implementation note:** Added a header information button that opens an About Guessmoji modal with live site, repository, social, and support links.

Required:

- Add a visible information icon/button.
- Use an accessible modal dialog.
- Include app-specific information and requested links.

---

## Task 29 — Make Public Site Copy General Purpose

**Status:** Complete.

**Implementation note:** Updated visible app copy to describe general players, groups, and categories instead of classroom-only use. Puzzle content remains friendly and safe for broad audiences.

Required:

- Remove classroom-only wording from visible site copy.
- Keep the tone playful, readable, and shared-screen friendly.
- Preserve safe defaults.

---

## Task 30 — Reorganize README

**Status:** Complete.

**Implementation note:** Reworked README with a Table of Contents, horizontal section dividers, updated status, current category list, Docker/Unraid instructions, and neutral placeholder deployment values.

Required:

- Add a ToC.
- Separate major sections clearly.
- Keep README neutral/generic.
- Do not include personal usernames, profile links, or owner-specific deployment values.

---

## Task 31 — Process Brand Assets And Social Metadata

**Status:** Complete.

**Implementation note:** Optimized the provided logo, favicon master, and embed image with ImageMagick because Squoosh CLI was unavailable locally. Moved optimized app images into `public/assets`, extracted favicon files into `public/`, removed the source zip, updated the web manifest colors, and wired the favicon, Apple touch icon, Open Graph, and Twitter metadata in the root layout.

Required:

- Use `guessmoji_logo.png` as the main site logo.
- Use `guessmoji_favicon.png` as the favicon master.
- Use `guessmoji_embed.png` for social embeds.
- Extract and link the favicon bundle files.
- Delete the processed zip/source files after moving assets into the app.

---

## Task 32 — Warm Gameboard Restyle

**Status:** Complete.

**Implementation note:** Replaced the black play surface with a warm cream and mint presentation board, softened the emoji clue card, restyled progress, timer, answer reveal, and control surfaces, and kept the play flow centered on the large clue card and host actions.

Required:

- Remove the black background from the gameboard.
- Keep the emoji clue visually dominant.
- Use bright, friendly, projector-readable contrast.
- Keep secondary controls behind the settings gear where practical.

---

## Task 33 — Improve Original Puzzle Reveal Metadata

**Status:** Complete.

**Implementation note:** Added explicit details and fun facts for the original 100
entertainment puzzles and added a regression test that fails if generic fallback reveal
facts are exposed. The 600-puzzle value below is historical; the current catalog is
documented by the content-audit closeout.

Required:

- Improve generic details and fun facts for preexisting cards.
- Keep reveal metadata classroom-friendly and broadly recognizable.
- Preserve the historical 600-puzzle seed set while keeping later audited additions intact.
- Add or update tests to guard against generic fallback reveal copy.

---

## Task 34 — Restyle About Modal

**Status:** Complete.

**Implementation note:** Rebuilt the About modal with the embed banner first, an About section, a support cost callout, social link buttons with icons and handles, and the requested copyright copy.

Required:

- Show the embed banner as the first section.
- Explain what Guessmoji is.
- Include a support section with the requested Buy Me A Coffee call to action.
- Include social buttons with icons.
- Include the requested unofficial fan-made notice and copyright text.

---

## Task 35 — Refresh README With Neutral Deployment Guide

**Status:** Complete.

**Implementation note:** Replaced the README with a more complete guide modeled after the reference app structure while keeping all public deployment, image, and repository owner references generic.

Required:

- Use the embed banner in the README.
- Keep the README neutral/generic.
- Do not mention personal usernames, profile links, live URLs, or owner-specific deployment values.
- Include local development, checks, Docker, GHCR, reverse proxy, Unraid, social preview, troubleshooting, and security notes.

---

## Content Audit Task 9 — Final Invariants, Documentation, And Verification

**Status:** Complete.

**Current catalog evidence:** The source arrays derive 60 source categories, 61
category choices including Random Mix, 1,320 source puzzles, and a 1,299-card
normalized-answer-unique Random Mix pool. The explicit audited ceiling manifest
contains 9 ten-card, 30 twenty-card, and 21 thirty-card decks; Harry Potter contains
30 cards.

**Implementation note:** Final closeout keeps exactly three deterministic,
category-aligned answer-hidden/full audit packets; packet balancing minimizes the
largest packet and then residual spread while preserving whole-category ownership.
Source category sessions and Random Mix use 10 cards. Per-category unseen-card
history is retained in versioned localStorage, resets after exhaustion, and is not
consumed by timer changes, Restart, or Shuffle. Random Mix source-category metadata
appears only after answer reveal, and normalized-answer deduplication preserves the
first source occurrence.

**Required closeout evidence:**

- `findContentInvariantViolations(categories, puzzles)` returns no findings.
- Every source category count equals its explicit audited ceiling, is one of 10, 20,
  or 30, and satisfies `count % 10 === 0`.
- Every source card appears exactly once in each packet view with blind/full/hint ID parity.
- Focused and full Vitest suites, lint, typecheck, build, Docker build, and diff-check pass.

---

# Suggested Initial Puzzle Categories

Use these as the first content packs.

---

## Disney Movies

Examples:

- The Lion King
- Frozen
- Moana
- Beauty and the Beast
- Aladdin
- Encanto
- Tangled
- Mulan
- Lilo & Stitch
- The Emperor’s New Groove

---

## Disney Princesses / Characters

Examples:

- Cinderella
- Ariel
- Belle
- Jasmine
- Mulan
- Tiana
- Rapunzel
- Merida
- Moana
- Elsa
- Anna
- Mirabel

---

## Pixar

Examples:

- Toy Story
- Finding Nemo
- Cars
- Coco
- Inside Out
- The Incredibles
- Monsters Inc.
- Ratatouille
- WALL-E
- Up

---

## Marvel

Examples:

- Spider-Man
- Avengers
- Black Panther
- Guardians of the Galaxy
- Thor
- Captain America
- Iron Man
- Hulk
- Doctor Strange
- Ant-Man

---

## Star Wars

Examples:

- Luke Skywalker
- Darth Vader
- Yoda
- Princess Leia
- The Mandalorian
- Grogu
- R2-D2
- C-3PO
- Millennium Falcon
- Death Star

---

## DreamWorks / Animated Classics

Examples:

- Shrek
- Kung Fu Panda
- How to Train Your Dragon
- Madagascar
- Trolls
- The Croods
- Megamind
- Puss in Boots
- The Bad Guys
- Boss Baby

---

## Video Game Movies

Examples:

- The Super Mario Bros. Movie
- Sonic the Hedgehog
- Detective Pikachu
- Wreck-It Ralph
- Angry Birds
- Minecraft Movie, if appropriate/current
- Five Nights at Freddy’s, only if classroom-appropriate toggle is added later

Avoid scary content in the default elementary pack unless marked clearly.

---

## Kid TV Shows

Examples:

- Bluey
- SpongeBob SquarePants
- Pokémon
- Paw Patrol
- Gabby’s Dollhouse
- Peppa Pig
- Phineas and Ferb
- Avatar: The Last Airbender
- The Magic School Bus
- Teen Titans Go!

---

# Content Safety / Classroom Appropriateness Rules

The default app content must be safe for elementary classrooms.

Avoid:

- Adult movies.
- Horror content in default packs.
- Graphic violence.
- Political content.
- Inappropriate jokes.
- Profanity.
- Mature themes.

If questionable categories are added later, they must be opt-in and clearly labeled.

---

# Design Direction

The app should feel like:

```txt
Classroom game show + emoji puzzle board + clean teacher tool
```

Design keywords:

- Bright
- Friendly
- Fast
- Readable
- Projector-friendly
- Playful
- Simple

Avoid:

- Too many animations.
- Tiny text.
- Overcomplicated menus.
- Login requirements for MVP.
- Heavy admin features before the core game works.

---

# Definition of Done for MVP

MVP is complete when:

- Public GitHub repo exists at `hallveticapro/guessmoji`.
- App name displays as **Guessmoji**.
- App runs locally with `npm run dev`.
- App builds with `npm run build`.
- App runs in Docker.
- Docker Compose stack works.
- GHCR image publishes publicly at `ghcr.io/hallveticapro/guessmoji`.
- README includes Unraid deployment instructions.
- AGENTS.md exists and is accurate.
- UPDATES.md has been maintained.
- TASKS.md reflects completed work.
- At least 100 puzzles exist.
- Category selection works.
- Game presentation mode works.
- Answer reveal works.
- Random Mix works.
- UI is usable on a classroom projector.

---

# First Execution Order

Follow this exact order first:

1. Create public GitHub repo `guessmoji`.
2. Clone repo locally.
3. Add `TASKS.md`, `README.md`, `AGENTS.md`, `UPDATES.md`, `CONTENT_GENERATION_RULES.md`, and `.gitignore`.
4. Commit documentation checkpoint.
5. Scaffold Next.js app.
6. Commit scaffold checkpoint.
7. Add puzzle/category data model.
8. Add seed categories and puzzles.
9. Build category selection UI.
10. Build game presentation UI.
11. Add keyboard shortcuts.
12. Add fullscreen support.
13. Add Dockerfile.
14. Add `docker-compose.yml`.
15. Add `.env.example` and safe starter `.env`.
16. Add GHCR GitHub Actions workflow.
17. Update README with Unraid deployment.
18. Run full verification.
19. Commit final MVP checkpoint.
20. Push all commits to GitHub.
