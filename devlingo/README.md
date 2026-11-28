# Devlingo

Duolingo-style learning for software engineering: **Python**, **System Design**, and **AI/ML**, taught in two-minute lessons with real spaced repetition, streaks, hearts, leagues, and the animation-first feel that makes the habit stick.

It runs entirely in the browser. No account, no server: progress lives on your device, and Python code challenges execute locally in WebAssembly.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173. Other commands:

```bash
npm test                              # 281 tests: engine, content, storage
npm run build --workspace @devlingo/web   # static build in apps/web/dist
```

The build in `apps/web/dist` is plain static files. Deploy it to any static host (Vercel, Netlify, GitHub Pages, S3). It installs as a PWA and works offline.

## What's inside

| | |
|---|---|
| **3 courses** | Python, System Design, AI & ML |
| **24 lessons** | 6 units, each a winding path of lessons, a chest, practice, and a trophy |
| **133 exercises** | across **13 exercise types** |
| **84 concepts** | the unit spaced repetition schedules |

### The 13 exercise types

| Type | What you do |
|---|---|
| Multiple choice | Tap the answer |
| Select all | Tap every correct option |
| Build the answer | Tap tiles in order; they fly into place |
| Fill the blanks | Drop tokens into gaps in real code |
| Match pairs | Clear the board two tiles at a time |
| Order lines | Drag code lines or steps into sequence |
| Predict output | Read code, say what it prints |
| Write code | Real Python, run in-browser against hidden tests |
| Calculate | Back-of-envelope and ML maths, with tolerance |
| Design builds | Assemble an architecture from components, in request order |
| Rank trade-offs | Order by latency, strength, or cost |
| True or false | Fast concept checks |
| Find the bug | Tap the broken line |

## How it works

```
packages/core      The engine. Pure TypeScript: no DOM, storage, or network.
packages/content   The curriculum, as typed data.
packages/store     Persistence behind a 3-method key-value interface.
apps/web           The React client.
```

The engine is deliberately platform-agnostic, so a React Native / Expo client can reuse every game rule unchanged and only add a ~20-line AsyncStorage adapter.

### Spaced repetition: FSRS-5

Devlingo schedules reviews with **FSRS-5**, the modern successor to the SM-2 algorithm behind classic flashcard apps. SM-2 tracks one "ease" number; FSRS separates *difficulty* (how hard a concept is for you) from *stability* (how many days until recall drops to 90%), and models forgetting as an explicit curve. That is what powers the per-concept memory strength on the Profile screen.

Two design choices worth knowing:

- **Concepts are scheduled, not cards.** "List comprehensions" can be reviewed through a choice question, a tile build, or a code challenge. Reviewing with a *different* exercise each time tests the idea rather than recognition of one card.
- **Ratings are inferred.** FSRS expects an Again/Hard/Good/Easy self-rating, which a lesson app never asks for. Devlingo infers it from correctness, hint use, and answer time relative to the exercise type.

### Game rules (matching Duolingo)

- **Path**: lessons unlock strictly in order, including against deep links.
- **Lessons**: the progress bar counts *cleared* exercises. A miss goes to the back of the queue and must be answered correctly to finish.
- **Hearts**: 5; a wrong answer costs one; one regenerates every 4 hours. Practice never costs hearts and refunds one, so the way out of an empty bar is the behaviour you want anyway.
- **Streak**: one finished lesson per local calendar day. Streak freezes cover a missed day. The daily XP goal is a separate target.
- **Leagues**: a weekly 30-person cohort, top 7 promote, bottom 5 demote, across 7 tiers. With no server, rivals are simulated pace-setters, deterministic per week, and labelled as such in the app.
- **Quests and achievements**: three daily quests, plus tiered long-term achievements.

## Quality gates

`npm test` runs 281 tests, including two that matter most for a learning app:

- **Every Python answer key is executed against a real interpreter.** Predict-output answers must match what Python prints, no wrong option may *also* match, every reference solution must pass its tests, and no starter template may already pass.
- **Content is linted structurally**: unique ids, no orphan concepts, tile banks that can actually build their solutions, valid answer keys.

The full curriculum has also been played end to end through the real UI by an automated browser, answering every exercise and checking the app grades it as expected.

## Python in the browser

Code challenges run on [Pyodide](https://pyodide.org) (CPython compiled to WebAssembly), served from the app's own origin so it works offline. It runs in a **Web Worker**: an infinite loop freezes the worker, not the app, and a 6-second timeout kills and replaces the worker.

## Private project courses

Courses written from private code (your own projects) never appear here in
readable form. Write them in `private-courses/<name>.course.ts` (gitignored,
each exporting `track`), then:

```bash
npx vite-node scripts/seal-courses.ts   # encrypt into apps/web/src/sealed-courses.json
npm test                                # lints them, checks the ciphertext matches
```

Only the ciphertext is committed and deployed: AES-256-GCM with a key derived
by PBKDF2-SHA256 (600k rounds) from a generated passphrase kept in
`private-courses/.passphrase`. The app asks for the passphrase on launch and can
remember the key on a device as a non-extractable CryptoKey. The passphrase is
the only thing to keep safe: on a fresh clone,
`DEVLINGO_PASSPHRASE=... npx vite-node scripts/unseal-courses.ts` recreates the
editable course files from the committed ciphertext.

## Your data

Everything is stored in your browser (IndexedDB, falling back to localStorage). Use **Profile → Export backup** to save it or move it to another device.

## Credits

Inspired by Duolingo's learning design. Devlingo is an independent project: the mascot, Byte the hacker raccoon, is an original character, and no Duolingo assets or branding are used.
