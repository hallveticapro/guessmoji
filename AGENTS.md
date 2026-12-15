# AGENTS.md

## App Overview

Guessmoji is a group-friendly emoji Pictionary game. A host selects a themed category, shows large emoji clues, lets players guess, then reveals answers on a shared screen.

`TASKS.md` is the authoritative project plan. Keep it current when scope or task status changes. `CONTENT_GENERATION_RULES.md` is the authoritative standard for creating or revising categories and cards.

## Current Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- ESLint
- Vitest
- Playwright and axe for browser checks
- Static local seed data
- Docker
- GitHub Actions
- GHCR image publishing

The MVP must not require login, accounts, multiplayer, Redis, Postgres, or any database.

## Repository And Deployment

- Canonical repo: `https://github.com/hallveticapro/guessmoji`
- Live URL: `https://guessmoji.mrhallsclass.com/`
- Canonical image: `ghcr.io/hallveticapro/guessmoji`
- GitHub Actions publishes to GHCR only in the canonical repository.
- Keep `README.md` generic: no live URL, personal usernames, profile URLs, or owner-specific deployment values.
- README examples should use placeholders like `<github-owner>` and `https://guessmoji.example.com`.

## Project Structure

Source lives in `src/app`, `src/components`, `src/data`, `src/lib`, and `src/types`. Public assets live in `public/` and `public/assets/`.

Current routes:

- `/`
- `/categories`
- `/play/[categorySlug]`
- `/studio`
- `/studio/play?id=<pack-id>`

## Commands

```bash
npm ci
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
npx playwright install --with-deps chromium
npm run test:browser
docker build -t ghcr.io/hallveticapro/guessmoji:latest .
docker compose up -d
docker compose ps
```

## Workflow

1. Make focused changes and keep them within the requested task.
2. Run checks that cover the changed behavior; broaden for cross-cutting or release work.
3. Update `UPDATES.md` after meaningful changes and `TASKS.md` when task status or scope changes.
4. Commit or push only when the user requests that outcome or the selected release workflow authorizes it.

## Data Model

- `src/types/puzzle.ts`
- `src/data/categories.ts`
- `src/data/puzzles.ts`
- `src/data/expandedPacks.ts`
- `src/lib/puzzles.ts`
- `PuzzleDifficulty`: `easy`, `medium`, `hard`
- `Puzzle`: answer, emoji clue, category, difficulty, optional hint, details, explanation, fun fact, tags
- `Category`: id, name, slug, description, icon, theme, grade band

The shipped seed set has 1,320 source puzzles across 60 source categories, plus the
derived Random Mix option (61 category choices total). Random Mix currently derives
a 1,299-card pool by normalized-answer deduplication and preserves the first source
occurrence. Audited source ceilings are recorded explicitly in
`src/data/auditedDeckCeilings.ts` and cover 9 ten-card, 30 twenty-card, and 21
thirty-card decks.

Keep default puzzles broadly friendly, recognizable, and free of mature or horror content unless a future opt-in pack is explicitly added. Do not ship generic fallback reveal copy for default puzzles.

Future card additions must update `src/data/answerEmojiBanlist.ts` whenever an answer has a direct emoji representation. Run `src/lib/clue-audit.test.ts` for new or changed cards before reporting them complete.

Follow `CONTENT_GENERATION_RULES.md` for category scope, answer selection, clue construction, repetition limits, difficulty, reveal copy, safety, automated validation, and clean-context blind review. Quality outranks card-count targets.

## Game Conventions

- Keep answers hidden until host action.
- Hint is separate from Reveal and should be available before reveal.
- Main play should emphasize one large emoji card with centered Hint, Reveal, and Next actions.
- Emoji clues should stay one line on small screens and shrink to fit.
- Put secondary controls in the settings dialog when practical.
- Hide Random Mix category metadata until answer reveal.
- Keep controls large, high-contrast, and keyboard accessible.
- Start every source category and Random Mix session with exactly 10 cards; source
  sessions prefer unseen cards and reset after the pool is exhausted.
- Store unseen-card history per category in versioned localStorage. Timer changes,
  restart, and Shuffle do not consume another round; Shuffle only reorders the
  current round.
- Store safe local browser preferences such as last category and timer length.
- Custom Pack Studio also stores user-created pack drafts in `guessmoji:customPacks`.
  Keep these separate from seed categories and Random Mix. Validate versioned JSON
  imports field by field and give imported copies fresh identities. Incomplete
  drafts must remain exportable; only saved, complete packs are playable.
- Keep custom pack reads client-side after hydration. Preserve failed saves in
  memory across in-app navigation and never overwrite corrupt or conflicting
  browser data. Both custom game exits return to My Packs, and custom play must
  not overwrite built-in last-category preferences.
- Shuffle cards automatically on each category start and keep the Shuffle button available.
- Timer choices are local only and stop when an answer is revealed.

## Shared Helpers

- Timer bounds live in `src/components/game/timer.ts` and use the shared `0-999` second policy.
- Last-category saved-slug resolution lives in `src/components/categories/last-category.ts`; stale saved slugs should be hidden and cleared.
- The SVG clue row uses container widths from `src/components/game/emoji-fit.ts`.
  Text fallbacks in `src/components/ui/Emoji.tsx` may measure unsupported glyphs.
  Keep the row on one line when `ResizeObserver` is unavailable.
- Content invariant checks live in `src/lib/content-audit.ts`; deterministic answer-hidden
  audit packets live in `src/lib/content-audit-packets.ts`.
- Pure unseen-round selection and safe storage live in
  `src/components/game/round-history.ts` and
  `src/components/game/round-history-storage.ts`.
- Shared class helpers live in `src/components/ui/styles.ts`; keep them small and specific.
- Custom pack validation and limits live in `src/lib/custom-packs.ts`; persistence
  and in-tab draft recovery live in `src/components/studio/useCustomPacks.ts`.
  Custom clues allow 1–8 emoji. Keep both the editing field and preview legible at narrow widths.

## Brand And Public Assets

Core assets are `public/assets/guessmoji-logo.png`, `public/assets/guessmoji-logo-512.png`, `public/assets/guessmoji-embed.png`, and `public/assets/guessmoji-favicon-master.png`. Root layout metadata should keep favicon, Apple touch icon, manifest, Open Graph, and Twitter image entries wired to public assets.

## Design Language

Guessmoji should feel like a friendly shared-screen game show plus a clean host tool:

- Big emoji clues
- Warm cream/mint background
- White game cards with soft teal borders
- Yellow primary actions and teal secondary controls
- High contrast and projector-friendly spacing
- Responsive across desktop, Chromebook, tablet, phone, projector, and smartboard
- Friendly, bright, and not visually chaotic

## Important Conventions

- Keep the app display name `Guessmoji`.
- Keep the repository name `guessmoji`.
- Do not commit real secrets.
- `.env` is intentionally committed with safe starter values; future secret-bearing values must not be committed.
- Do not add login, accounts, a database, or multiplayer until the core app is stable.
- Prefer established project patterns over new abstractions.

## Updating UPDATES.md

Use one line per meaningful change:

```txt
YYYY-MM-DD HH:mm: Short description of what changed.
```

## Known Limitations

- GHCR image is published and anonymously pullable at the configured package path.
- If the repository owner changes, update `.github/workflows/docker-publish.yml`, `docker-compose.yml`, `TASKS.md`, and this file together. Keep `README.md` generic.
- Storage quotas vary by browser. Web Locks coordinate Studio edits where supported.
  Without Web Locks, concurrent tabs have only a snapshot comparison before saving.
- The browser suite checks three engines on Linux. Physical device, projector and
  assistive technology checks remain useful for UI or audio changes.
