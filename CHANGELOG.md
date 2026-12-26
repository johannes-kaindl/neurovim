# Changelog

All notable changes to this project are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/), and the project aims to follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.2.10] — 2026-12-26

### Fixed
- **Escape no longer leaves full screen in the macOS app.** Pressing it in normal mode went on to the window, which closed full screen in the middle of a mission.
- The KATA generator reads model answers with code-kit's `llm-json`: a draft object inside a `<think>` block no longer replaces the real answer.

## [0.2.9] — 2026-12-10

### Changed
- **License identifier is now `AGPL-3.0-or-later`** (was `AGPL-3.0-only`) in `package.json` (root and workspaces), `Cargo.toml`, `LICENSING.md`, `CLA.md`, `CONTRIBUTING.md` and `ANGEBOT.md`, so that every repo of the maintainer carries the same identifier. The `LICENSE` text is unchanged (the unmodified AGPL v3).

### Fixed
- **The daily streak counts the player's local day.** The defaults of `ProgressionEngine.recordCompletion` and `recordMissionRun`, and the day the web app passes to `completeMission`, came from `toISOString()`, the UTC day: in Berlin a mission solved between midnight and 02:00 counted for the day before, so a streak broke or failed to grow there. A new `localDay()` in the core reads the local date fields, and every "today" from the clock goes through it; "yesterday" stays calendar arithmetic on the date string. The conformance vectors are unchanged (they pass `today` explicitly), and `packages/core/conformance/README.md` states the rule for ports. The zone probes run under `node --test` (`scripts/lib/local-day.test.mjs`), because jest gives each test file a copy of `process.env` and a `TZ` set there never reaches Node.

## [0.2.8] — 2026-10-14

### Added
- **Data export and conformance vectors for consumers that do not run TypeScript.** `npm run build:content` also writes `packages/content/export/neurovim-data.json` (missions with objective and solution, chapters, levels, unlocks, cheatsheet); `npm run build:conformance` writes JSON vectors for twelve rule functions (scoring, progression, par tiers), computed by the TS core. Tests keep both current and show that wrong implementations fail the vectors. First user: the planned Lua port `neurovim.nvim`.
- `check-consumers` knows a consumer `kind` (`source` | `data`) and counts the pin lag over what each consumer actually copies.
- **`completeMission` and `metricsResult` in the core.** What happens when a mission is solved — XP on every completion, the daily streak, the completed list, personal bests, the par score — moved up from adapter-web's `submit()`, which now calls it. It also carries neurovim-obsidian's rule that a run without a single keystroke wins the mission and its XP but sets no bests (`unverified`), so the web app and the Neovim port apply it too; `MetricsTracker.getResult` delegates to the pure `metricsResult`. Conformance vectors grow to 15 functions / 101 cases (`completeMission`, `metricsResult`, `unlockLevelFor`), and the export carries `default_plugin_data`, so the Neovim port starts a player from the same defaults.
- **Par for every mission, measured.** Each of the 54 missions now has a reference run: an agent solved it blind (transmission, briefing and objective only, with the keys taught so far) in real Neovim, the keys were counted by the plugin's own rules (`:help neurovim-keys`), and par is that count rounded up to a multiple of 5. The runs are kept in `packages/content/par/reference-runs.json`, and a content gate ties every par to its run. 48 missions gain a par; KATA-12 (22 to 20), KATA-13 (16 to 15), KATA-14 (14 to 15) and R-10 (24 to 25) follow their measured run, and so do the two that deviated by more than 25 % and went to the maintainer: R-06 (14 to 10, measured 9) and R-14 (30 to 45, measured 45 along the register route its briefing teaches). A mission without an authored par fell back to the formula `20 + difficulty × 20`, a guess; a measured par replaces it. Reasoning: `docs/dev/explanation/decisions.md`.
- **`npm run par`** (`scripts/par/par.mjs`) — plays key sequences in a throwaway copy of `neurovim.nvim` with this repo's export swapped in and counts them. Every sequence runs in its own Neovim process, because in a shared one a macro recorded by an earlier run stays in its register and a later run measures cheaper than any player pays; a run that exceeds 60 s or whose Neovim dies becomes that run's error instead of ending the batch, and unknown mission ids or non-string keys are rejected up front (exit 2). `--self-test` replays a known 19-key solution of M-01 and a run that must fail. Not part of `npm test`: it needs the neighbouring plugin repo and Neovim. How-to: `docs/dev/how-to/measure-par.md`.
- **A frame gate and a playthrough gate in the content tests.** The frame gate fails on any line of a `╔…╗` box in solutions, briefings and lore that is not as wide as its top line (transmissions are not checked, since a glitch may change a line's length on purpose; R-24's solution stays exempt because its `:%s` shifts the border on purpose). The playthrough gate plays the curriculum once, each mission once, and fails unless it unlocks every mission and reaches the top level; it also checks that the level tables in both quick references equal `LEVELS`.
- More conformance vectors for the cases a port could get wrong silently (the set now stands at 15 functions / 140 cases): odd par (silver ends at 52.5 and bronze at 87.5, so at par 35 a run of 88 keys has no tier; `keystrokesToNextTier` returns fractions, 60 keys at par 35 is 7.5 to the next tier and 100 keys is 12.5 to bronze), with counter-checks for a port that rounds the bronze limit up, the line-alignment order and limit (below), and a check that vectors built with a clock twenty years ahead are byte-identical, so no case depends on today.

### Changed
- `ProgressionEngine.recordCompletion` takes an optional `today`; "yesterday" is derived from it rather than from the clock.
- **Level thresholds follow one pass.** Levels 7 to 10 now need 900, 1150, 1300 and 1500 XP (were 1150, 1550, 2000 and 2500). Story plus KATAs, each mission once, carried a player only to level 6 (955 XP), and R-09 to R-24 needed about 600 XP of replays; now one pass reaches level 10, and replaying earns XP as a bonus rather than a wall. The conformance vectors for the progression functions changed, so the Lua port sees the new table only after it takes them. The generated manual reference and both quick references carry the new table. Reasoning: `docs/dev/explanation/decisions.md`.
- **Lines align along a longest common subsequence.** `getDiff` compared line *i* with line *i*, so one inserted or deleted line made every following line count as corrupted; 13 of the 54 missions change their line count while being solved, so `check` reported the rest of the document and `reveal` marked it. Lines are now aligned: common prefix first, then the common suffix over what the prefix left, then an LCS table over the middle; on a tie the current line is dropped before a solution line is added. `lines_off` is `max(n, m) − LCS`, and `first_divergent_line` is the length of the common prefix. The vectors changed, so the Lua port must follow (`packages/core/conformance/README.md` states the rule). The table is capped at `LCS_CELL_LIMIT = 250000` cells (500 × 500 lines of the middle): it costs O(n·m) time and memory, and a huge pasted text would freeze `check` and `reveal`, a gap an automated security review found. Past the cap the middle is not aligned — every current line is dropped, then every solution line is added. The vectors pin what a port could get wrong silently (prefix matched before suffix, the limit and its boundary, a moved line, lines added at the very start), with counter-checks for suffix first, no limit and the limit applied at `>=`: a suffix-first port passed every vector until one pinned the order.

### Fixed
- **ASCII frames are straight again.** 72 skewed frame lines in 58 files were straightened (counted with the frame gate's rule): 33 lines in 26 solutions, where the target text itself was skewed, 34 lines in the 27 transmissions, which got the same repair so that no mission gains a corrupted line, and 5 lines in briefings and lore. R-24's one skewed solution line stays on purpose. The web app hid it in briefings behind its CSS frame; Obsidian and Neovim showed it as is. The frame gate keeps it from coming back.
- **Content defects from the derivability audit.** M-12's briefing named the wrong quarters; M-02's drill coordinates pointed into the Atlantic (13.4W, now 13.4E as in KATA-03); M-04's objective now says that blank lines after the last block do not count; R-20's roster data now does what its briefing says — CORP stores `SURNAME, Firstname`, the resistance writes `Firstname SURNAME` (Ren VOSS, as in the canon) — and its briefing example follows (`WRAITH, Ren` → `Ren WRAITH`).
- **Defects the blind par runs surfaced.** M-04 asks to move whole blocks, but no level-1 briefing taught cut or put; its SKILLS line now lists `d}` `dd` (cut) and `p` `P` (put). KATA-14 recommended `:g/TRACE/d`, which also deletes the heading "CHANNEL LOG - STRIP THE TRACE FLOOD" (7 lines off); its summary and why now give `:g/\[TRACE\]/d`, which solves in 15 keys. R-14's unlock text said Level 8 while `UNLOCK_MAP` lists it at level 7, like R-13, R-15 and R-16. M-04 (13 keys) and KATA-14 (15 keys) were re-measured and still solve with the same counts.
- **The web result no longer shows unchanged bests for a run without keystrokes.** The core has reported such a run as `unverified` since `981d25c` (XP yes, bests no), but the web result modal still printed the unchanged bests as if the run had counted. The modal data now comes from one pure function (`resultData.ts`), and an unverified run shows the same line as the Obsidian plugin.
- **Briefings no longer end on a dead launch line.** All 40 briefings closed with `→ [[…TRANSMISSION…]] — open to begin. Timer starts on file open.`, left over from when missions were vault notes. Every target has its own start control, so the line was noise at best: the web app showed it beside its *Begin Mission* button, the Obsidian plugin cut it out locally (`stripTransmissionLink`, now a no-op), and the Neovim plugin showed the raw wikilink — where the timer claim is also false. Removed from the Markdown source; R-24 keeps its closing words *This is the last one.* A content gate keeps the line from coming back. Found by an agent playtest of neurovim.nvim.
- `check-consumers` could skip a consumer and stay green: it extracted the whole vendor surface at the consumer's pin, which fails for any surface path added after that pin, and reported the failure as an unreachable pin. It now extracts only what the consumer copies, and only an unreachable pin is a skip.

## [0.2.7] — 2026-10-08

### Fixed
- **Every mission now says exactly what to do.** A player reported mission M-04 as a guessing game: the five blocks had to be put in an order that was written nowhere. An audit of all 54 missions and KATAs found the same class of gap in many of them — target spellings, counts, which lines go, which stay. Each mission now carries an `objective`: the concrete steps from the corrupted text to the solution, with every exact target string. A blind replay from text plus objective alone, without the solution, reproduced all 54 solutions.
- **Notes changed by other tools no longer fail a mission.** The check ignores YAML frontmatter and trailing spaces, which vault plugins such as Obsidian Linter add to the mission note. Before, every mission in such a vault was unsolvable.
- Content defects found on the way: a wrong count in a mission note (M-07), briefings that contradicted their solution (M-02, M-14, R-23), a solution typo (M-01 `compromized`), and targets that needed characters most keyboards cannot type (M-15, M-16 now use a plain hyphen).
- The cheatsheet listed Ctrl+a/Ctrl+x as selection actions; the game's Vim changes only the number at the cursor and reads `REF-4217` as negative. Moved to a "Numbers (cursor)" group; M-14 and M-16 name the trap.

### Added
- **`objective` field and an always-visible objective panel.** Content: a YAML list in the transmission frontmatter; core: `MissionFrontmatter.objective` and `splitInlineCode` to set exact strings apart. A content gate requires an objective for every mission and every new word of a solution to be named in it or already in the text.
- **`MissionGenerator` + `kataPrompt` in the core** — an authoring-side generator for KATA drills, and the second consumer of `LlmPort` (the first at a non-chat call site, which is where the port's optional streaming callback finally earns its "optional"). The model is never asked for an exercise: it writes a *clean* document plus typed, reversible corruptions, and `GlitchEngine` derives the exercise from those. The solution is therefore the clean text by identity rather than by inspection, which is the property three waves of hand-written missions lacked.
  - Refusals are typed, not thrown: `llm`, `unparseable`, `schema`, `unsupported-category`, `skill-mismatch`, `glitch-shape`, `glitch-miss`, `presolved`. No retry lives in the core — an author wants to see what went wrong where a runtime would roll again.
  - `glitch-miss` guards the hole the construction leaves open, and it counts *effects* rather than applications. `applyGlitches` drops a corruption whose `target_line_pattern` is absent, and silently no-ops one whose `target_word` is not on the line it matched — while still recording it as applied. Either way the drill announces more corruptions than it ships; in the limit, a presolved one. Both were observed against a real model within the first three generated drafts.
  - `glitch-shape` guards what derivability alone cannot: whether a corruption does what its own type promises. A `caps_word` that also appends punctuation still diffs cleanly against the solution, but `ciw` no longer repairs it — the drill quietly breaks the skill it advertises. Word fields must be single word-character runs, since an apostrophe or hyphen splits the inner-word object in two (measured on `CNFIRM'D` for `confirmed`).
  - Only categories whose corruptions have an inverse vim operation can be generated (`navigation`, `operators`, `text-objects`, `editing`, `fundamentals`). `regex` — 26 of the 54 missions — `visual-block`, `registers`, `marks-macros` and `ex-commands` are declined outright rather than served badly.
- **`WebLlm` — the web target's `LlmPort` implementation**, over three modules vendored verbatim from `code-kit` (`web/llm-stream`, `pure/sse`, `pure/error_body`, pinned in `packages/adapter-web/src/vendor/code-kit/VENDOR.json`). The transport was already written and tested upstream; what is new here is the translation between two error surfaces that do not line up — the transport throws and loses the partial, while `LlmPort.complete()` returns one of four kinds and never drops what already streamed.
  - A deadline and a caller abort both arrive as an indistinguishable `AbortError`, so `WebLlm` owns the controller that fires either one and remembers which it was.
  - A dead server, Chromium's Local-Network-Access denial and Safari's mixed-content block are one identical `TypeError: Failed to fetch`. The message says which browser refused and whether asking again can help — measured 2026-08-21: Chromium grants the whole loopback space on one click and remembers it, Safari offers no permission at all. The UI therefore never offers a retry that provably cannot work.
  - HTTP `404/502/503/504` read as `unavailable` ("no service at this address" — the `/v1` pitfall from the setup guide), every other status as `failed` ("the service answered and said no"), with the server's own message pulled from its error envelope.
  - Not wired into the app: nothing yet chooses an endpoint or a model.
- **`npm run generate:kata`** (`scripts/generate-kata.mjs`) — the consumer half: endpoint, model, retry policy and the fact that HTTP is involved all live here, behind `LlmPort`. Drafts land in `packages/content/src/_drafts/`, which `build.mjs` does not scan; nothing reaches the SSOT until a human moves it, at which point the three content gates apply unchanged. Generated drafts carry a `generated_by` frontmatter stamp.

- **The CIPHER uplink is reachable in the web app** — `src/uplink.ts` (settings + wiring) and `ui/UplinkPanel.tsx` (the surface in the NEXUS). It is **off by default** and connects only after a deliberate press, which is the whole design rather than a default: a Local Network Access refusal is stored per origin and permanently, so a permission prompt that appears unasked gets dismissed by reflex — and that one reflex would cost the feature forever, with no way back from inside the page.
  - Nothing reaches the network before the click, not even a preflight probe (measured in a real Chrome: 0 requests to the configured host on load). Endpoint and model persist in localStorage as device-local prefs, never in `PluginData` — an address has no business travelling in a save file.
  - **No "try again" button in any branch.** After a refusal the next attempt fails instantly and silently, so a retry would promise what it cannot deliver; the panel shows `WebLlm`'s browser-specific hint instead, which names the way back through the browser's own settings — or says plainly that Safari has none.
  - **Connect fetches the model catalogue** (`/models`) instead of pinging with a completion: cheaper, and it cannot fail over a model name the player has not picked yet. The field then becomes a dropdown, free text (server serves a model but publishes no list), or a locked field with the server's own refusal text — decided by code-kit's `resolveModelChoice`, whose invariant keeps a `<select>` from silently rewriting a saved model name.
  - Nothing calls `complete()` yet: `CipherUplink` still needs a chat surface in the web app.

### Fixed
- **`npm run build:manual` had been broken since `adapter-obsidian` was removed.** `gen-manual.mjs` relied on `esbuild` being hoisted from that workspace's dependencies; when the workspace went, so did the package. It is now an explicit root devDependency. The command is not part of `npm test`, which is why the break went unnoticed.
- **The upstream-contract gate accused a consumer of hand-editing when its sync script had stamped a provenance line.** `check-consumers` hashes whole files, so an origin comment written by a vendoring script is indistinguishable from an edit — every copy reads as `violated`, and the message sends whoever investigates into the wrong repo. A consumer may now declare its stamp as `provenanceHeader` in `consumers.json`; the declared lines are verified against the pattern and cut off, never skipped unchecked, and the body below must still match the source byte for byte. A broken preamble is reported as its own breach rather than as an edit. Without a declaration nothing changes. Found in `code-kit`, which vendored this script — `vim-dojo` already stamps its `obsidian-kit` tree, so the break here was one habit away.

## [0.2.6] — 2026-08-19

This repo became an explicit upstream. Two capabilities that grew in the Obsidian consumer moved into the core under a written rule, the dead adapter went, and the contract is now measured on every test run rather than asserted in prose.

### Fixed
- **The web app counted keystrokes the game does not score.** Modifier presses and navigation inside the editor inflated the count, so a run could miss its par tier while being played correctly. It now counts what the scoring actually rewards.

### Added
- **Upstream contract + back-flow rule** (`AGENTS.md`, `README.md` § Consumers). The vendor surface is `packages/core/src` + `packages/content/src`; `adapter-web` is a consumer of it like any other, with no privileged access. A capability that grows in a consumer moves up when it concerns the game rather than the platform — decided by a three-part test, applied before a second consumer needs it.
- **`scripts/check-consumers.mjs` in the test gate** — measures pin lag and verbatim status per consumer and regenerates `CONSUMERS.md`. An edited vendored copy is red; a pin that trails is yellow, because consumers keep their own release cadence. A missing consumer is skipped, so the gate stays green in foreign clones.
- **Keystroke tracing in the core** — `RunTrace`, `buildRunTrace`, the append-only `TraceStore`, and a `MetricsTracker` that records as well as counts, driven by an injected clock. First application of the back-flow rule; it came up from `vim-dojo`.
- **`LlmPort` — the fifth port**, plus `CipherUplink` as its caller in the core. The game-facing half of the CIPHER uplink now lives upstream: chat and debrief prompt building, the chat session, and the turn choreography that used to sit untested in the Obsidian consumer's `main.ts`. The port is streaming and transport-neutral — failures are `aborted`, `timeout`, `unavailable` or `failed`, deliberately not HTTP status codes, so a consumer over a socket or a local process fits it too. Endpoint resolution, retry, model choice, SSE and reasoning suppression stay in the consumer, behind `complete()`.

### Removed
- **`packages/adapter-obsidian`** (2,397 lines). It was superseded by `vim-dojo`, the plugin in the community store that vendors this core; nothing shipped from here, and the package duplicated what the consumer does better. The workspace count drops from four to three.

## [0.2.5] — 2026-08-13

Four missions that could not be solved without knowing the answer, and a pass over how loud the interface is.

### Fixed
- **Four unsolvable missions** — M-02, M-06 and KATA-03 asked for values (coordinates, codewords) that appeared nowhere in the transmission or briefing, and M-03 required three word replacements it never named. All four were only winnable by guessing. The missing anchors were authored into the briefings, and two invariant tests now guard the class: one comparing solution lines against the source, one checking every solution token.
- **Frontmatter values reaching the UI as `[object Object]`** — a YAML map or list in a field expecting a scalar (title, summary, tier) was stringified blindly. Scalars are now coerced only from the primitives YAML can legitimately produce.

### Changed
- **Feel pass over the guidance layer** — the CIPHER comms rail steps back beside the editor (dimmed edge, quieter key chips) so the text you are editing stays the loudest thing on screen, while the unlock reveal on NEXUS gains glow: it fires once per level-up and is the story mode's payoff. The Vim primer now waits for the Welcome screen to land instead of mounting on top of it, and the reveal-corruption highlight reads more clearly.
- **Moved off Codeberg** — the project now lives on [git.jkaindl.de](https://git.jkaindl.de/jkaindl/NeuroVIM) with GitHub as the mirror, and the web app is served from **https://pages.jkaindl.de/neurovim-standalone/**. The old Codeberg Pages URL is retired.

## [0.2.4] — 2026-06-15

Diegetic guidance: CIPHER now coaches you in character, adaptively, across the whole journey.

### Added
- **Diegetic guidance (Guidance-Backbone)** — CIPHER coaches you in character throughout: a **Comms-Rail** beside the editor (Objective · Why · Keys · reveal-corruption), guidance threaded through the Briefing, NEXUS, and Result screens, and a first-run **Vim primer**. Guidance is **adaptive** — verbose for new operators, receding as you rank up — with a pin to keep it open or quiet. A single unified **Reference overlay** replaces the former Cheatsheet overlay.
- **Player manual** — a [Diátaxis](https://diataxis.fr/)-structured guide under `docs/manual/` (tutorial · how-to · reference · explanation), linked from the README. Its Vim keymap and rank/unlock reference are generated from the game data, so they can't drift.
- **Eight new lore artifacts** — FRAGMENT-11–14, LOOT-07–09 (level 7/8/10 unlocks), and a `THE RAVEN` reference doc, closing open story threads.

### Changed
- **Canon pass** across all content — one unified timeline, a single 10-level rank table, and consistent clearance levels.
- NEXUS skill tags now use the muted secondary-text color instead of the full accent, so they read as quiet annotations beside the mission titles rather than competing with them.

### Fixed
- **26 presolved / unsolvable missions** — 23 missions (Arc II and several KATAs) shipped with the corrupted transmission already identical to the solution, so they could be "won" without editing; their corrupted start states were re-authored and Vim-verified. Three genuinely unsolvable missions were also fixed, and a content-gate test now guards against regressions.

## [0.2.3] — 2026-06-04

First **signed + notarized** desktop release (the macOS signing wired in 0.2.2 is now active with credentials in place — the `.dmg` opens without a Gatekeeper warning).

### Added
- **Story-Mode** — the web app now unlocks missions, KATAs, and LOOT **progressively** as you level up, instead of everything being open. The NEXUS gates from your unlock state (locked rows show the level they need), level-ups reveal new content with a "mission unlocked" animation + an unlocked-list in the result modal, and LOOT artifacts unlock as rewards. Existing saves migrate cleanly.
- **Three new KATAs** closing curriculum gaps: find-char motions `f/F/t/T/;/,` (Target Lock), the dot command `.` (Echo), and the global command `:g` (Dragnet).
- Mission **par-tier badges** surface on the NEXUS list (best gold/silver/bronze per mission), not just in the result modal.

### Changed
- **Arc 2 rebalanced** — the 24 encrypted missions now ramp smoothly in difficulty (1→5) instead of plateauing, and three of them were re-themed away from regex into a **visual-block** drill (Column Strike), a **macro** drill (Echo Chamber), and a **named-register** drill (Dead Drop) to break the all-regex monoculture.

## [0.2.2] — 2026-06-03

### Added
- **Par-tiers** — successful runs are scored by keystrokes against a per-mission par and earn a **gold / silver / bronze** tier. Surfaced as a badge with an "almost there" nudge in the result modal and a best-tier chip in the NEXUS list. Par is a deliberately generous, difficulty-scaled default, overridable per mission via a `par_keystrokes` frontmatter field; mission `difficulty` is now surfaced to the app. Pure core logic (`ParTier`), web-only UI.

### Changed
- **macOS desktop builds are now Developer ID-signed + notarized** — the `.dmg` opens without a Gatekeeper warning. Wired into the desktop CI via the `APPLE_*` repository secrets (`docs/DESKTOP.md`). Windows installers remain unsigned.

## [0.2.1] — 2026-06-03

### Added
- adapter-web test suite — WebStorage IndexedDB round-trip + a progression-persistence contract test (the submit-flow's `addXp → recordCompletion → recordMissionRun` chain through a real round-trip), the web target's first automated coverage.
- CI gate that fails when `packages/content/src/generated` is stale (drifted from its Markdown source), replacing the manual "always rebuild content" discipline.
- Documented macOS Developer ID signing + notarization for the desktop build (`docs/DESKTOP.md`).

### Changed
- **Relicensed from MIT to GNU AGPL-3.0**, then established a **dual-licensing model** (open-source AGPL + a separate commercial license) with a Contributor License Agreement — see `LICENSING.md`.
- README rewritten reader-first (internal/maintainer detail moved to `AGENTS.md`).
- The Obsidian adapter now persists mission bests via the shared core `ProgressionEngine.recordMissionRun` instead of a hand-rolled copy. Both targets now store identical bests — notably `best_ks_per_min` is the max throughput across all runs, not the value tied to the fastest time (the two adapters could previously record a different "best" for the same run).
- Workspace package versions reconciled to a single source of truth (were `0.0.0`).

### Fixed
- The mission Result modal is now keyboard- and screen-reader-dismissable — Escape to close, a Tab focus-trap, focus restored on close, and initial focus on the primary action (it previously required a mouse click, against the design spec's a11y contract).
- Favicon and Apple touch-icon paths now resolve under the Pages sub-paths (`/neurovim/`, `/NeuroVIM/`); they were absolute and 404'd on both hosted deploys.

## [0.2.0] — 2026-05-30

Cinematic-CRT visual overhaul.

### Added
- Two new surfaces: a **Lore Archive** (index → reader) and a **Cheatsheet** overlay.
- First-run audio hint; audio + reduce-effects toggles with visual audio-cue pendants.

### Changed
- Full cinematic-CRT redesign across every surface (Welcome → NEXUS → Briefing → Editor → Result → Sandbox): VT323 display + JetBrains Mono body, disciplined glow, story-coupled colors (green = resistance, amber = CORP/locked, red = fail).
- Accessibility pass: WCAG-AA contrast, ≥44px mobile tap targets, reduced-motion.
- Header / terminal boxes drawn as CSS frames instead of box-drawing glyphs.

## [0.1.0] — 2026-05-29

First public release of the standalone monorepo.

### Added
- Platform-neutral `@neurovim/core` (game logic, Web Audio, Preact UI, four ports).
- `@neurovim/content` — Markdown SSOT → generated typed manifest.
- `@neurovim/adapter-obsidian` — Obsidian-plugin target (esbuild → `main.js`).
- `@neurovim/adapter-web` — standalone web app (Vite SPA), feature-complete flow Welcome → NEXUS → Briefing → Editor → Result + Sandbox.
- Visual/UX polish pass: phosphor CodeMirror 6 theme + Vim-mode indicator, type-aware briefing callouts, CRT scanline, self-hosted JetBrains Mono.
- Native desktop app via Tauri v2 (macOS DMG ~3 MB) + multi-OS build CI.
- Brand kit: Chrome Raven app icon, favicons, OpenGraph card.

[Unreleased]: https://git.jkaindl.de/jkaindl/NeuroVIM/compare/v0.2.10...HEAD
[0.2.10]: https://git.jkaindl.de/jkaindl/NeuroVIM/compare/v0.2.9...v0.2.10
[0.2.9]: https://git.jkaindl.de/jkaindl/NeuroVIM/compare/v0.2.8...v0.2.9
[0.2.8]: https://git.jkaindl.de/jkaindl/NeuroVIM/compare/v0.2.7...v0.2.8
[0.2.7]: https://git.jkaindl.de/jkaindl/NeuroVIM/compare/v0.2.6...v0.2.7
[0.2.6]: https://git.jkaindl.de/jkaindl/NeuroVIM/compare/v0.2.5...v0.2.6
[0.2.5]: https://git.jkaindl.de/jkaindl/NeuroVIM/compare/v0.2.4...v0.2.5
[0.2.4]: https://git.jkaindl.de/jkaindl/NeuroVIM/compare/v0.2.3...v0.2.4
[0.2.3]: https://git.jkaindl.de/jkaindl/NeuroVIM/compare/v0.2.2...v0.2.3
[0.2.2]: https://git.jkaindl.de/jkaindl/NeuroVIM/compare/v0.2.1...v0.2.2
[0.2.1]: https://git.jkaindl.de/jkaindl/NeuroVIM/compare/v0.2.0...v0.2.1
[0.2.0]: https://git.jkaindl.de/jkaindl/NeuroVIM/compare/v0.1.0...v0.2.0
[0.1.0]: https://git.jkaindl.de/jkaindl/NeuroVIM/releases/tag/v0.1.0
