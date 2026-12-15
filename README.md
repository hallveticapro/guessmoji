# Guessmoji

![Guessmoji cover](./public/assets/guessmoji-embed.png)

Guessmoji is a fast emoji Pictionary game for browsers. Pick a themed category,
show the group an emoji clue and offer a hint if they get stuck. You decide when
to reveal the answer.

One host runs the game from a phone, tablet, laptop or shared display. Players
guess aloud. Use the built-in decks or make your own in **My Packs**. Packs and
preferences stay in the host's browser. The app runs without accounts or a
database and includes a Docker image for self-hosting.

## Table of Contents

- [How It Works](#how-it-works)
- [Features](#features)
- [Requirements](#requirements)
- [Install and Run Locally](#install-and-run-locally)
- [Controls](#controls)
- [Category Discovery](#category-discovery)
- [Custom Pack Studio](#custom-pack-studio)
- [Puzzle Data](#puzzle-data)
- [Run the Checks](#run-the-checks)
- [Docker Compose](#docker-compose)
- [Use a Published GHCR Image](#use-a-published-ghcr-image)
- [Reverse Proxy and HTTPS](#reverse-proxy-and-https)
- [Run on Unraid](#run-on-unraid)
- [Social Preview Metadata](#social-preview-metadata)
- [Troubleshooting](#troubleshooting)
- [Security Notes](#security-notes)
- [Artwork, Fonts and Sound](#artwork-fonts-and-sound)
- [Project Structure](#project-structure)
- [Unofficial Content Notice](#unofficial-content-notice)

## How It Works

1. Pick a category.
2. Show the emoji clue on a shared screen.
3. Let players guess the answer.
4. Use the hint when the group needs a nudge.
5. Choose **Reveal** to show the answer and any extra details.
6. Choose **Next** for a new clue. After the last card, choose **Finish** to
   see how many fresh clues are left, play again or choose another category.

Answers stay hidden until the host reveals them. The game is designed for quick
rounds, projector use, smartboards, Chromebooks, tablets, and phones.

## Features

- 60 source categories with 1,320 source puzzles, plus the derived Random Mix option
  (61 category choices total).
- Classroom-friendly packs for movies, characters, shows, games, school topics,
  animals, science, landmarks, holidays, idioms, emotions, and more.
- Random Mix mode built from a 1,299-card pool deduplicated by normalized answer.
- Category search, topic filters and a shortcut back to your last category.
- Fullscreen clues, optional hints, host-controlled reveals and a countdown you
  can pause. The board follows the device's reduced-motion preference.
- Ten-card rounds drawn from clues you haven't seen. A new cycle begins once
  you've used the deck. Shuffle and restart stay within the current round.
- Per-category history and preferences for the timer, sound and letter shortcuts
  saved locally when browser storage is available.
- Custom packs with live previews, unfinished drafts, an emoji picker and
  downloadable backups for one pack or the whole library.

- Static TypeScript seed data with no database requirement.
- Open Graph, Twitter, Discord, and Facebook-friendly preview image.
- Dockerfile, Docker Compose, and GitHub Actions workflow for GHCR publishing.

## Requirements

For local development:

- Node.js 22
- npm

For container deployment:

- Docker with Compose support

The game serves its own fonts and artwork. The browser generates the sound.

## Install and Run Locally

Clone the repository and install dependencies:

```bash
git clone https://github.com/<github-owner>/guessmoji.git
cd guessmoji
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). To preview a production
build locally, stop the development server and run these commands.

```bash
npm run build
npm start
```

## Controls

### Hosting a round

**Hint** gives a nudge while the answer is hidden. **Reveal** shows the answer.
Choose **Hide answer** to let another group guess. Use the arrow keys to revisit
or skip a card. Open **Game settings** for shuffle, restart, the timer and audio.

- Set the timer to 1–999 seconds per clue, or 0 to turn it off. Press the timer
  to pause, resume or start it again after time runs out. Settings pause the
  countdown. Revealing the answer stops it. Time running out never shows the answer.
- Sound starts off on a new browser. Turn on **Sound effects** or **Background
  music** independently and adjust the volume. The speaker button mutes both and
  restores the previous volume. A browser may require a tap or keypress first.
- Fullscreen is available on supported browsers. You can leave fullscreen from
  the completion screen.

### Keyboard

| Key | Action |
| --- | --- |
| `Space` | Reveal or hide the answer |
| `H` | Show or hide the hint before reveal |
| `Right Arrow` | Next puzzle |
| `Left Arrow` | Previous puzzle |
| `S` | Shuffle |
| `R` | Restart |
| `F` | Fullscreen |
| `Escape` | Close overlays, then hide visible hint or answer |

Turn off **Letter shortcuts** in **Game settings** when using dictation or other
tools that send keystrokes. Space, the arrow keys and Escape still work. Space
activates a focused button. Typing in a field leaves the board alone.

## Category Discovery

Search by name or topic. Press Escape in the search box to clear its text.
Returning from a round keeps your search and topic in the same tab.

The current 60 source categories
are Disney Movies, Disney Princesses, Pixar, Marvel, Star Wars, DreamWorks, Video
Game Movies, Kid TV Shows, Animated Classics, Animals, Ocean Animals, Dinosaurs,
Birds, Insects and Bugs, Fruit, Vegetables, Desserts, Snacks, Breakfast, Sports,
Outdoor Games, Board Games, Card and Party Games, Video Games, Arcade Classics,
Pokemon, Minecraft, Science, Space, Weather, Math, Books and Stories, Fairy Tales,
Myths and Legends, World Landmarks, U.S. Landmarks, World Geography, Vehicles,
Construction & Building, Jobs, Musical Instruments, Music Genres, Art Supplies,
School Supplies, Camping, National Parks, Holidays, Halloween, Winter Holidays,
Summer Fun, Beach Day, Amusement Park, Around the House, Kitchen Tools, Literal
Phrases, Idioms, Emotions, Robots, Plants, and Harry Potter. Random Mix is the
61st derived category choice.

Each source category has 10, 20 or 30 audited cards. Random Mix pulls from the safe source pool, keeps the first occurrence of each
normalized answer, and starts a ten-card session without revealing a card's source
category until the answer is revealed.

## Custom Pack Studio

Open **My Packs** to create a game for your group:

1. Create a pack and name it. Add an icon and description if you like.
2. Add cards with an answer and 1–8 emoji per clue. Choose the difficulty and
   optionally add a hint and explanation.
3. Use the live preview to try Hint and Reveal before playing.
4. Choose **Play pack** when every card is ready. Answers remain hidden until
   the host reveals them. Use game settings or the completion screen to return
   to My Packs.

Studio saves as you edit, including unfinished cards. A library can hold up to
30 packs of 100 cards each, subject to the browser's storage quota. Custom games
use every card in the selected pack and keep the built-in play history separate.

### Back up and restore

**Export backup** in Pack details downloads the current pack, including drafts.
For a library with several packs, use **Back up all packs**. Keep a copy outside
the browser, especially before clearing site data or changing devices.

Use **Import pack** to open either JSON file. A single pack can be up to 1 MB
and a full library backup up to 30 MB. Studio validates the entire file before
adding new copies with fresh IDs. If the copies won't all fit, the existing
library stays unchanged.

### Recover an edit

- If saving fails, keep the tab open. Export your work before reloading or
  closing the page. You can retry a failed save after freeing browser space.
- Edit in one tab at a time. On browsers with Web Locks, the first editing tab
  holds the library until it leaves Studio. If a second tab has an unsaved draft,
  use **Export backup** there. Leave Studio in the first tab, choose **Reload
  saved library** in the second and use **Import pack** to add the exported
  draft as a separate copy. Browsers without Web Locks compare the saved
  snapshot before writing but cannot guarantee simultaneous edits are safe.
- Studio preserves unreadable data and unknown versions. **Reload saved library**
  discards the current unsaved edits after confirmation and rereads this site's
  data. It cannot repair a damaged file. Keep backups for recovery.

## Puzzle Data

Puzzle data lives in TypeScript files under `src/data` and `src/lib`.

Each puzzle can include:

- Answer
- Emoji clue
- Category
- Difficulty
- Hint
- Details
- Explanation
- Fun fact
- Tags

The seed set is static and checked into the repository: 1,320 source cards across
60 source categories. This keeps setup simple, portable, and database-free.

## Run the Checks

Use Node.js 22. After `npm ci`, run the following from the repository root.

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:browser
```

Browser tests start the production build at `127.0.0.1:3387`. Leave that port
free. To run Chromium, Firefox and WebKit locally, install the other two engines
and run the full suite.

```bash
npx playwright install --with-deps firefox webkit
npm run test:browsers
```

The suite covers game and Studio workflows, accessibility checks with axe,
responsive layouts, storage conflicts and audio interruptions. A failed journey
leaves traces and screenshots in `test-results/`. Pull requests run the Chromium
suite against the actual Docker image. The canonical repository publishes to
GHCR on a qualifying push or manual release.

## Docker Compose

The included `docker-compose.yml` runs Guessmoji from a GHCR image:

```bash
docker compose up -d
docker compose ps
```

The app listens on container port `3000`. Override the host port with `APP_PORT`:

```env
APP_PORT=3000
NEXT_PUBLIC_APP_NAME="Guessmoji"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

The URL used for Open Graph and Twitter metadata is baked into an image during its
build. Runtime `NEXT_PUBLIC_APP_URL` keeps container configuration consistent, but it
does not rewrite metadata in an already-built image. To build a local production image
for a deployment URL, pass the build argument in the build command.

```bash
docker build --build-arg NEXT_PUBLIC_APP_URL=https://guessmoji.example.com -t guessmoji:local .
```

To build with Compose instead of pulling an image, uncomment the `build` block in
`docker-compose.yml`. Its commented `args` entry passes the value from `.env` to
the Docker build.

To update an existing Compose deployment that uses the published image, pull the new
image and recreate the service:

```bash
docker compose pull
docker compose up -d --force-recreate
docker compose ps
```

The example Compose file tracks `latest`. For a reproducible deployment, look
up the digest of the published `sha-<full-commit-sha>` tag. Pin the image as
`ghcr.io/<github-owner>/guessmoji@sha256:<digest>`. Keep the previous digest
to roll back and verify the running container uses the intended image.

## Use a Published GHCR Image

Published image format:

```txt
ghcr.io/<github-owner>/guessmoji:latest
```

Example Compose image line:

```yaml
image: ghcr.io/<github-owner>/guessmoji:latest
```

If you fork the project, update your workflow and Compose image owner to match your
repository or package namespace.

## Reverse Proxy and HTTPS

Guessmoji works behind common reverse proxies such as NGINX Proxy Manager, SWAG,
Traefik, Caddy, and Cloudflare Tunnel.

Typical proxy settings:

- Forward hostname: the container host or Docker service name.
- Forward port: `3000`.
- Public URL: build the image with `NEXT_PUBLIC_APP_URL` set to your public HTTPS URL.
- WebSocket support: not required for the MVP.

HTTPS is recommended for public deployments and for clean social preview metadata.

## Run on Unraid

Guessmoji can run on Unraid as a single Docker Compose stack. No database, cache,
login service, or mounted storage is required.

Example stack:

```yaml
services:
  guessmoji:
    image: ghcr.io/<github-owner>/guessmoji:latest
    container_name: guessmoji
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
      NEXT_PUBLIC_APP_NAME: "Guessmoji"
      NEXT_PUBLIC_APP_URL: "https://guessmoji.example.com"
```

Unraid notes:

- Use any open host port if `3000` is already taken.
- Point your reverse proxy to the chosen host port or to container port `3000`.
- When building your own production image, pass `NEXT_PUBLIC_APP_URL` as a Docker
  build argument set to the public URL. Production values must include the full
  `https://` scheme, such as `https://guessmoji.example.com`.
- A prebuilt image carries its original metadata URL. Set this variable at build
  time to change the social preview tags.
- Keep `.env` limited to safe public values unless you intentionally add secrets later.

## Social Preview Metadata

The app uses local assets for social previews and install metadata:

- Preview image: `public/assets/guessmoji-embed.png`
- Logo: `public/assets/guessmoji-logo.png`
- Web manifest: `public/site.webmanifest`
- Favicons: files in `public/`

Pass `NEXT_PUBLIC_APP_URL` before building a production image so Open Graph and Twitter
metadata resolve against the correct deployment URL. Use an absolute URL with
`https://` for public deployments. A prebuilt image must be rebuilt and republished if
its metadata URL needs to change.

## Troubleshooting

If the app does not start:

- Confirm dependencies are installed with `npm ci`.
- Confirm port `3000` is available or set `APP_PORT`.
- Run `npm run typecheck` and `npm run build` to catch configuration issues.

If a GHCR image cannot be pulled:

- Confirm the package exists.
- Confirm the package visibility is public, or authenticate Docker for private packages.
- Confirm the image owner in Compose matches the package owner.

If social previews show stale images:

- Confirm `NEXT_PUBLIC_APP_URL` points to the public deployment.
- Confirm the preview image is reachable at `/assets/guessmoji-embed.png`.
- Re-scrape the URL in the target platform's preview tool.

## Security Notes

- Do not commit real secrets.
- The provided `.env` values are safe starter defaults.
- The app stores browser preferences and user-created pack content locally.
- Backups are ordinary JSON. Check the contents before sharing someone else's work.

## Artwork, Fonts and Sound

The dev and build commands prepare local SVG files in `public/emoji/` from
[`@twemoji/svg`](https://www.npmjs.com/package/@twemoji/svg). That generated
directory is ignored by Git. Twemoji artwork by Twitter and other contributors
is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Clues fall back to text while artwork loads or for unrecognized sequences.
The browser's emoji support affects how unusual sequences look.

The local [Fredoka](./public/fonts/fredoka-license.txt),
[Nunito](./public/fonts/nunito-license.txt) and
[Noto Emoji](./public/fonts/noto-emoji-license.txt) fonts use the SIL Open Font
License 1.1. Web Audio generates the original music and sound effects in the
browser without an audio download.

## Project Structure

```txt
.
├── AGENTS.md
├── README.md
├── TASKS.md
├── UPDATES.md
├── docker-compose.yml
├── public/
│   ├── assets/
│   ├── fonts/
│   └── site.webmanifest
├── scripts/
├── tests/browser/
└── src/
    ├── app/
    ├── components/
    ├── data/
    ├── lib/
    ├── styles/
    └── types/
```

## Unofficial Content Notice

Guessmoji is an unofficial fan-made game and is not affiliated with featured
brands, studios, publishers, platforms, or rightsholders. Emoji clues are used as
transformative guessing prompts for casual group play.
