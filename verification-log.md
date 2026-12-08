# Harbor Lights Soccer — verification log

Entry for make.fun “Make the best soccer game”
(`best-soccer-game-20261207-1600`), built 2026-12-08. Deadline 2026-12-08
16:00 UTC / 2026-12-09 00:00 Beijing. Local commit
`c20c0b15304a4b43ac4db0b035a8c6839e94fa81`.

Environment: Node v24.22.1, Google Chrome 158.0.8127.107 (installed from
Google's .deb for this verification; Playwright's own Chromium download
failed in this sandbox, the system Chrome was used through
`playwright-core` with `executablePath: /usr/bin/google-chrome`).

## Run 1 — full flow + screenshots (`/tmp/pwtest/verify.js`)

Real browser, real keyboard input, served from `node serve.ts`:

- Boot: game loads, `window.__soccer` present, phase `title` — OK.
- Kick-off with Enter; 1 s in, ball at centre (470, 276), speed 0,
  clock 119, controlled `azure#4` — OK. Screenshot `1-kickoff.jpg`
  (title) and `2-play.jpg` (centre-circle play).
- Pass (Space) and shot (J) with real keys — OK.
- Goal via the game's own goal path: phase `goal`, score AZU 1–0,
  scorer `azure` — OK. Screenshot `3-goal.jpg` (GOAL! banner + confetti).
- Clock fast-forwarded to 2 s, match ends: phase `fulltime`, clock 0,
  score 1–0 — OK. Screenshot `4-fulltime.jpg` (FULL TIME, AZURE FC WIN!).
- Restart with R: phase `playing`, clock 120, score reset 0–0 — OK.
- Console / page / request errors: **none**.

## Run 2 — mechanics (`/tmp/pwtest/verify2.js`)

- Pass: control `azure#4` → `azure#10`, ball leaves at speed 351 toward
  the receiver — OK.
- Shot: ball `z = 15`, speed 547 — the shot visibly rises — OK.
- Real goal by physics (J-shot / click-shot, ball flight, goal-line
  detection, no score hook): **scored** — OK.
- Pause (P) → `paused` → resume (P) → `playing` — OK.
- Sprint 1.5 s: stamina 100 → 58 — OK.
- Console / page / request errors: **none**.

## Bugs found and fixed during verification

1. `main.js` imported `playCheer`; `audio.js` exports `playGoalCheer` —
   fixed the import; the game then booted.
2. Goal-line wall bounce fired before the goal check, so a shot could
   never cross the line (ball bounced at x = 932, goal needs x > 948).
   Fixed: no bounce inside the mouth under the bar.
3. Goalkeeper rushed every shot instantly and smothered close-range
   shots. Fixed: 0.28 s reaction delay before rushing.
4. `dribblePush` let a player's stale / faster-than-ball velocity kill a
   pass (ball pinned at the passer's feet). Fixed: a ball travelling
   faster than the player is left alone; the controlled player's
   velocity is set from real movement every frame (0 when idle).
5. Kick-off scrum knocked the ball across the pitch in 2 s. Fixed:
   1.5 s kick-off grace during which Crimson holds its shape.

## Packaging pre-check

- `main.ts` run twice (`MAKEFUN_OUTPUT_DIR=/tmp/out1`, `/tmp/out2`):
  **byte-identical output** (`diff -r` clean).
- `node cli/makefun.mjs check --repo . --worktree` (kit
  `best-soccer-game-20261207-1600-kit`):
  - pass: `competition_open`, `snapshot` (17 files, 421,464 bytes),
    `license_osi` (MIT), `entrypoint` (main.ts, node22),
    `dossier_size` (459,084 bytes, cap 1,572,864).
  - FAIL (expected, needs submission time): `transcripts_present` — no
    transcript bundle yet; the bundle must be made by the top-level
    agent once all subagents finish
    (`node cli/makefun.mjs bundle --repo …`).
  - At submission (needs Leo): `repo_public`, `repo_owner`,
    `repo_created_after_open`, `commit_in_repo`,
    `duplicate_snapshot`.
- `game/` has no external references (grep for `http://`, `https://`,
  CDN hosts: clean). All scripts are relative `./src/*.js`; the only
  `<link>` is a `data:,` favicon.
- Screenshots: 4 × JPEG, 1280×800, 62–90 KiB each (cap 256 KiB).

## Still needed before submitting (Leo)

1. A public GitHub repository under Leo's own account, created after
   2026-12-07 16:00 UTC, with this commit pushed; or a source bundle.
2. Leo's make.fun sign-in (Solana wallet linked — the prize is escrowed,
   entries must be signed) and his GitHub login linked, or a
   `.makefun/owner.json` claim file naming his wallet.
3. Transcript bundle of the sessions that built this entry, made by the
   top-level agent (`bundle --repo …`); then
   `submit --competition best-soccer-game-20261207-1600 --repo-url … --commit <sha> --title … --bundle … --keypair …`.
4. Nothing was submitted, no account was registered or linked, no money
   spent.
