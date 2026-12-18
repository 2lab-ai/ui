# @2lab.ai/ui

Agent UI components from the 2lab soma-work dashboard, as **Web Components** with zero runtime dependencies.

**Demo & docs: https://2lab.ai/ui**

| Component | Tag | What it tells you |
|---|---|---|
| Agent Run (screen) | `<ui-agent-run>` | What the agent is doing now, its plan, and what it needs from you |
| Agent Inbox | `<ui-agent-inbox>` | Which runs need you, which are running, which are done |
| Agent Tree | `<ui-agent-tree>` | Who started whom, what each agent is doing, and which branch costs what |
| Agent Island | `<ui-agent-island>` | A live run you are not looking at — a pill with its status, title and running clock (or “+N” more) that grows into the run: the step it is on, how far, Stop and Open (`ui-action`); one spring for the shape, Esc to close |
| Working | `<ui-working>` | What the agent is doing right now, and for how long — one line: the state’s mark (the working ring, a waiting dot, a check, a cross), the step it is on with a slow highlight while it works, the running time (“Done in 4m 12s” once over) and a detail such as tokens; the step swaps in place |
| AI Answer | `<ui-ai-answer>` | The answer, the links in it, copy, response time |
| Tool Call Card | `<ui-tool-call-card>`, `<ui-tool-call-group>` | What the agent called, with what, what came back, and how long it took |
| Conversation | `<ui-conversation>` | Who said what and when — instructions, answers with their response time, system events and the files they carried; older turns load as you scroll up; Retry on a summary, answers loaded on demand, select turns, or lay it out as the page |
| Work Log | `<ui-work-log>` | What the agent did, task by task — instructions, narration, tool calls, raw output, child agents; a meta line per task, entries between tasks, slotted tool cards on the same keyboard path |
| Choice Form | `<ui-choice-form>` | What the agent needs you to decide — numbered questions, the recommended choice, your own answer, submit all at once; or locked with the reason you cannot answer |
| Goal Card | `<ui-goal-card>` | What the agent is working toward, how far it is, and what is queued — only the actions the host answers, meta and a note on the current and past goals; complete, pause, delete with a second press; drag (or ↑ ↓) to reorder the queue and edit a queued goal in place, a host add box in `slot="add"` (0.50.0) |
| Task Plan | `<ui-task-plan>` | The plan step by step — done, running, dropped or moved — and the plans before it; `setOpen()` / `isOpen()` for the folds; or a window of `max` rows for a card, with one “+N” button (`ui-more`) to the whole plan |
| Task Runs | `<ui-task-runs>` | Each run of a task — status, time, tokens, tools and revisions, approximate runs with a note, a totals row the host can give (“n of m shown”) |
| Action Node | `<ui-action-node>` | A scheduled job (cron) — what it runs, when next, which channels and models it touches, its status; Run now / Pause / Edit / Delete fanned out of the corner on hover or the corner button, Delete with a second press |
| Agent Queue | `<ui-agent-queue>` | Provider capacity as one calm table — a line per provider (ink meter, left / total, %, the next gain, notes in words), the same lines folded and unfolded, a detail card with accounts and a 7-day step forecast (redrawn 0.42.0: the meters are ink, so `--ui-aq-now` / `--ui-aq-wk` are gone; `axisPos` / `timelineMarks` stay as deprecated exports, the forecast uses `forecastSteps` / `forecastMarks`) — and the scheduled-job lane |
| Context Window | `<ui-context-window>` | How full the context is and how far auto-compaction is |
| Approval Card | `<ui-approval-card>` | What the agent wants to do and how risky it is — Approve / Deny, or answer its question, before it expires; an irreversible action (prod 배포, force push) is approved by sliding |
| Agent Steering | `<ui-agent-steering>` | What you told the agent mid-run, whether it has it yet — queue a note for its next step, Send now (stop the current step and run it now), Edit, Cancel; a delivered note the agent has not read yet keeps Send now and Cancel (0.40.0); queued notes wait behind a round count button (hover or press for the queue, a bottom sheet on phones) |
| Toaster | `<ui-toaster>` + `toast()` | Whether what you just did worked — results, failures with Retry, promise spinners, Undo |
| Compact Breakdown | `<ui-compact-breakdown>` | One number and what it is made of — spend and tokens by model or by user |
| Memory Panel | `<ui-memory-panel>` | What the agent remembers about you — search, edit, delete with undo |
| Model Picker | `<ui-model-picker>` | Which model and effort to run, with window, compaction and price |
| Status Bar | `<ui-status-bar>` | Whether the session is live — status word, start time and running clock, and its actions (named, toggled, quiet) |
| Deck Nav | `<ui-deck-nav>` | Which card of a one-at-a-time deck you are on — ‹ n / m ›, with peeking edges (or the edges alone) |

Surfaces — the page-level pieces around the agent (0.6.0):

| Surface | Tag | What it tells you |
|---|---|---|
| App Bar | `<ui-app-bar>` | Where you are, whether it is live, who is signed in — chip nav that folds into a menu, status dot, account, theme toggle — or, given `designs`, one theme menu with every theme and design (0.39.0) |
| Stat Strip | `<ui-stat-strip>` | How the period went — a period segmented control, rolling figures, per-metric breakdown tooltips, a More disclosure |
| Bar Chart | `<ui-bar-chart>` | How it moved over time — small single or stacked bars, axis ticks, keyboard and tooltip per bar, legend, empty state |
| File Card | `<ui-file-card>` | What a file is — kind glyph or thumbnail, name, size and age as a tile, row or chip |
| Media Grid | `<ui-media-grid>` | What pictures came with the message — a row of tiles (compact for a card's row), “+N” on the last for the rest, one picture whole in a wide box; each tile a button named by its action that opens it (`ui-open` with the index among all), lazy images, “No preview” for one that fails |
| Artifact Viewer | `<ui-artifact-viewer>` | What the agent made — a strip or grid of files, a hover peek, and a lightbox with previous / next, preview and Download; a trusted page runs its scripts, a PDF opens in the browser’s viewer, `ui-before-view` / `ui-closed` for a host’s own body |
| Image Compare | `<ui-image-compare>` | A change’s before and after — two pictures under one line you drag or flick (it glides to the edge), a slider on the keyboard, the labels in the corners, “No preview” for a picture that fails |
| Line Chart | `<ui-line-chart>` | How a number moved over time and against the period before — an area line, the previous period dashed, a normal band, a figures row on top; a crosshair and a tooltip per point by pointer or arrow keys (0.41.0) |
| Dot Grid | `<ui-dot-grid>` | A run history at a glance — a square per run (done ink, failed red, to come hatched) in a row per job, one tab stop with 2-D arrows, a legend and a “12 done · 2 failed · 1 to come” line; `size="lg"` for a tally (0.41.0) |
| Timeline | `<ui-timeline>` | Today as a checklist — a time column, a rail with a marker per item, a card with its status pill, actions and a box to tick (`ui-check`, `ui-action`); the overdue row outlined; `compact` for a plain list (0.41.0) |
| Week Calendar | `<ui-week-calendar>` | What runs when this week — day columns with hour rows, blocks by kind, the now line, drag (or Alt+arrows) to move a block (`ui-move`), a list grouped by day on phones (0.41.0) |
| Dock | `<ui-dock>` | Where you can go, one press away — the phone’s bottom tab bar (a glyph on a capsule, counts, the action raised in the middle, More for the rest) or a floating rail on a wide screen (0.41.0) |
| Composer | `<ui-composer>` | What you send next — a growing field, drop / paste attachments, a voice note, tools, `/` and `$` menus (commands, skills), Enter to send; `collapse` keeps it one line until it gets focus (0.50.0) |

Page parts — the pages around the app: settings, memory, sign-in (0.9.0):

| Page part | Tag | What it tells you |
|---|---|---|
| Settings Nav | `<ui-settings-nav>` | Where you are in a long settings page — section links that follow your scroll, search and Modified only, a notice slot; a chip row on phones |
| Setting Row | `<ui-setting-row>` | One preference — label, description, default, your own control, Saving… / Saved / an error, locked with the reason, modified |
| Knowledge Pages | `<ui-knowledge-pages>` | What the agent knows by topic — a searchable page list and an editor (title, aliases, markdown with preview or as raw source, history), save, delete twice, no lost drafts; or laid out as the page |
| Episode Log | `<ui-episode-log>` | What the agent noticed and when — entries by day, edit in place, delete twice, add a note to today |
| Auth Card | `<ui-auth-card>` | Who you are signing in as — providers, the account you have, or the session you are switching to; `authCardHtml()` renders it on the server (also from `@2lab.ai/ui/server`, ESM or CommonJS, no DOM), working without JavaScript, and the element hydrates that markup in place |

Primitives — the building blocks the dashboard shares, in the same tone and motion:

| Primitive | Tag | What it does |
|---|---|---|
| Resource Picker | `<ui-resource-picker>` | Find one person, destination or role by name, details or group. Arrow keys move the selection. The host confirms the change. |
| Segmented | `<ui-segmented>` | One choice among a few (period, view) on a raised chip that slides — radiogroup, roving arrows |
| Tabs | `<ui-tabs>` | Tab list over host-slotted panels; an ink underline glides to the selected tab |
| Menu | `<ui-menu>` | Menu anchored to a trigger: items, radios, checkboxes, typeahead, origin-aware pop in and out |
| Tooltip | `<ui-tooltip>` | Hover / focus label or rich card with a delay, hoverable, Esc to dismiss, `aria-describedby` |
| Hovercard | `<ui-hovercard>` | One preview card for many triggers (`for` selector or `anchor(el)`): hover intent, `ui-open` to fill it, hoverable, Esc; no `aria-describedby` |
| Dialog | `<ui-dialog>` | Native `<dialog>` with a fading scrim, enter / exit motion, focus trap and return, a bottom sheet on phones (`size-phone` picks its size there); `ui-closed` once the exit is over |
| Drawer | `<ui-drawer>` | Side sheet that docks beside the page on wide screens; resizable edge, scrim, interruptible slide |
| Disclosure | `<ui-disclosure>` | Summary row over a region that grows 0fr → 1fr and is inert while closed; a links row that stays in view while closed |
| Log Scroller | `<ui-log-scroller>` | Newest-at-bottom scroll box: follows the latest, pages older items in without moving your place (`[data-anchor]` rows inside an item count too), “jump to latest” with an unread count; or as tall as its items while the page scrolls |
| Elapsed | `<ui-elapsed>` | A live time — running for, stopwatch, how long ago, countdown — on one shared whole-second tick, text changed in place; a countdown in the host’s words (`after="후 복귀"`, `at-zero="곧 복귀"`, `precision="minute"` for 24분 · 1시간 20분) |
| Breadcrumbs | `<ui-breadcrumbs>` | Where you are — the trail root first, links or `ui-select` buttons, the current page last; the middle folds behind “…” when the row is narrow, a status chip in its end slot; `sm` for a panel’s path |
| Meter | `<ui-meter>` | How much is left (or used) of a bounded thing — a bar or a battery with its fill, the percent or your own words, a tone from `low` / `high` / `optimum` (the native `<meter>`'s rule); a new value slides the fill in place; `role="meter"`, unknown is “?” |
| Step Track | `<ui-step-track>` | Where a pipeline is — a dot per step (done, to do, failed, skipped) and the current one a pill filled to its progress (or a sweeping band), “Review · 3 of 5” under it; a change of step sends a wake through the dots crossed; `interactive` dots send `ui-select` |
| Slide to Confirm | `<ui-slide-confirm>` | An action that cannot be taken back — push the handle across; past the mark it takes over, `ui-confirm` (cancelable), the handle opens out into “Confirmed”, then the host’s busy / done / failed; a slider on the keyboard (→ to the end, End) |
| ASCII Wake | `<ui-ascii-wake>` | A quiet state that is still alive — a cube (or a whole field) of ink dots the pointer drags a wake of characters through, a press sends a ring; `activity` stirs it by itself while the agent works; still under reduced motion, no frames while idle |
| Dial | `<ui-dial>` | One bounded score at a glance — ticks on a 270° arc or a ring, the number in the middle, a delta chip whose tone respects which end is good; `role="meter"` (0.41.0) |
| Sparkline | `<ui-sparkline>` | The shape of a series in a row — a 72 × 24 smooth line in a tone or the row’s own colour (so it reads in an inverted row), its low, high and last read out (0.41.0) |
| Copy Field | `<ui-copy-field>` | A value you will paste elsewhere — a link (the middle folds, the end stays) or a command block, copied in one press with proof (a check, “Copied”), masked with Show / Hide for a secret; `ui-copy` (cancelable) lets the host copy something it builds, then `confirm()` |

Effects — the [Libraries.dev](https://libraries.dev) set, ported without React, three.js or a runtime dependency (0.44.0).
Each one decorates the host's own markup: no frame runs while it is idle, off screen or in a hidden tab, a WebGL
context exists only while it is needed and is released after, and reduced motion gets a still (or no) version. See
`AGENTS.md` › Effects for the contract.

| Effect | Tag | What it tells you |
|---|---|---|
| Distortion Wave | `<ui-distortion-wave>` | Something here just changed — a lens and dot wave that runs out from a point over the real content, loud (lens, gather, particles) or quiet (colour only); `playStatusWave()` is the agent board's status-change wave |
| Border Beam | `<ui-border-beam>` | This one is on its way — a soft beam of light that rides the border of the element it wraps (sizes, colour variants, a still glow under reduced motion) |
| Thinking Orb | `<ui-thinking-orb>` | The agent is thinking, and how — an orb whose motion follows its activity (searching, composing, working, weaving, connecting …) |
| Gooey | `<ui-gooey>`, `<ui-gooey-item>` | These pieces belong together — buttons and cards that split off and merge like liquid (morph, move, bend, melt) while their text stays crisp |
| Voice Glow | `<ui-voice-glow>` | It hears you — a glow that rises with the voice from the bottom of a chat input |
| Voice Ring | `<ui-voice-ring>` | Who has the line — light that bends with the voice: listening, speaking, thinking, from a level, an analyser or a stream |
| Voice Position | `<ui-voice-position>` | Where the voice is — the ring leans to the side it comes from, a readout says how sure |
| Magnetic | `<ui-magnetic>` | Where the pointer pulls — the interface leans toward a magnet (or the pointer) and springs back |
| Bot Avatar | `<ui-bot-avatar>` | Which agent, and what it is doing — a living face per agent (working, sleeping, default) |
| Metal | `<ui-metal>`, `<ui-metal-text>`, `<ui-metal-badge>` | The one thing to look at — liquid metal around a button, through a word, on a badge |
| Image Reveal | `<ui-image-reveal>` | The picture is coming — a pixel-mosaic loader that becomes the image |
| Mood | `<ui-mood>` | Is the person stuck — reads frustrated, confused or lost from the pointer, presses, scrolling and typing inside it; sets `mood` and `--mood` (0 … 1) so the screen can bring forward what helps. A heuristic of this library's own: the Libraries.dev model and kit are not included (0.49.0) |
| Mood HUD | `<ui-mood-hud>` | What the mood reader sees — the Libraries.dev cursor HUD on the pointer, for tuning a screen (0.49.0) |

Greeble Systems — [Syntax Labs](https://labs.sntx.co/greeble-systems/)' living instrument wall (MIT), ported whole: the
engine, its 32 instruments, the eight themes and the Customize panel, on one 2D canvas each, no dependency (0.54.0). A still
frame is pixel-identical to the original's for the same seed and size. Same Effects contract: no frame off screen, in a
hidden tab or while paused, a still wall under reduced motion, decorative unless labelled.

| Effect | Tag | What it tells you |
|---|---|---|
| Greeble | `<ui-greeble>` | This is the operations room — a wall of gauges, radar, scopes, spectra, waterfalls and 25 more instruments laid out from a seed, behind your own content; hover lights the panels near the pointer, a click runs a calibration line its neighbours echo, an idle wave sweeps it; eight themes or `auto`, ink only (Whiteout on dark, Ink and Paper with its red marks inked grey on light) |
| Greeble Instrument | `<ui-greeble-instrument>` | One of the wall's 32 instruments on its own, from a 28 px status mark to a panel with its telemetry header and footer (`kind="radar"`, `"waterfall"` …) |
| Greeble Studio | `<ui-greeble-studio>` | How the wall should look — the page's Customize panel (theme and glow; instrument size, large panels, spacing; speed, mouse, idle wave), Shuffle, Undo and Copy code, pointed at a wall with `for` |

Foundations: `@2lab.ai/ui/icons` (a 16-grid, 1.5-stroke `currentColor` SVG set — `icon('gear')` returns an SVG string) and
`@2lab.ai/ui/ui-kit.css` (light-DOM classes on the same tokens: `.ui-btn` with one ink primary, `.ui-icon-btn`, `.ui-fab` — round, or
`.is-extended` with a word that `.is-folded` folds away —, `.ui-chip` (`.is-sm`; `.is-toned` with an inline `--ui-tone` for a per-thing colour such as an environment tag — a tag, not a toggle: pressed and hover states stay the plain chip's), `.ui-select-chip` (a native `<select>` read as a label-sized chip,
alone or in a `<label>` with a leading word), `.ui-spinner` (the working ring; a still ring with a dot under reduced motion), `.ui-status`,
`.ui-kbd`, `.ui-dl`, `.ui-skeleton`, `.ui-empty`, `.ui-status-line`, `.ui-avatar`, `.ui-owner-badge` (the board's name pill; `.is-self` orbits — `syncOwnerBadgeOrbit(el)` keeps it in step with the board's), `.ui-sr-only`, `.ui-expand`, `.ui-section-head` with a
`.ui-count` badge, and for page parts `.ui-input`, `.ui-switch`, `.ui-card`, `.ui-notice`, `.ui-row` — the row that is the page,
`aria-current="page"`, keeps the hover fill), and for dashboard layout (0.41.0) `.ui-bento` (a 12-column card grid that reflows by its
own width — a container query), `.ui-hatch` (what is planned or still to come), `.ui-card.is-inverse`, `.ui-kpi` (a figure with its
unit and a round mark), `.ui-scroll-row` (a phone's chip row that scrolls sideways instead of wrapping), `.ui-date-tile` and
`.ui-icon-tile`. Korean prose (`lang="ko"`) breaks between words, never inside them, in every element and
every kit class (`word-break: keep-all`).

Designs — whole looks for a site built with these parts (0.38.0): `data-design="<id>"` on `<html>` (with `tokens.css`) recolours
every element and kit class, locked to the design's color scheme, and `designs/<id>/DESIGN.md` in this repository holds its tone & manner
(layout, type, composition, an acceptance list). Start at [`designs/README.md`](designs/README.md); docs site builds from 0.38.0 show them at https://2lab.ai/ui/docs/designs.

| Design | Attribute | Look |
|---|---|---|
| Modern Mono | `data-design="modern-mono"` | Near-black canvas, white type, aligned figures; colour only for meaning — green up, red down, yellow favourite, lavender focus (dark only) |

Server — `@2lab.ai/ui/server`, the one entry with no element in it: `authCardHtml(data)` renders the auth card as a declarative shadow
root the element later hydrates in place, `authCardCss` is its sheet as data, with `tokensCss`, `kitCss`, `icon()` and the escapers. Nothing
in it touches the DOM at load, so it runs on Node as ESM (`import`) or CommonJS (`require`, the `.cjs` build); its types resolve under
NodeNext and node10 (`typesVersions`).

```js
// a route handler, ESM or CommonJS — the page works before (and without) the script
const { authCardHtml, tokensCss } = require('@2lab.ai/ui/server');
res.send(`<style>${tokensCss}</style>${authCardHtml(data, { page: true })}<script type="module" src="/lib/auth-card.js"></script>`);
```

Sound — opt-in interface cues (0.11.0): every element plays a short cue for what the person just did (a detent when a tab
changes, air when a dialog opens, a soft chord when a run is done). Off until the person turns it on. `@2lab.ai/ui/sound` is
the policy (`setSound`, `bindSound`, quiet regions, opt-in typing) and loads no audio; `@2lab.ai/ui/sound-cuelume` is the
player — [Cuelume](https://github.com/danielwh2/cuelume)'s fourteen cues synthesized live with Web Audio, no audio files,
bundled so the package keeps zero runtime dependencies. See https://2lab.ai/ui/docs/sound.

```js
import { bindSound, setSound } from '@2lab.ai/ui/sound';
bindSound();                                   // your own <button data-ui-sound> … sound too
// in the click that turns sound on (keep the choice beside the theme switch):
const { cuelumeSound, unlockSound } = await import('@2lab.ai/ui/sound-cuelume');
setSound({ player: cuelumeSound, enabled: true });
unlockSound();
```

## Install

```
npm i @2lab.ai/ui
```
```js
import '@2lab.ai/ui';                 // registers every element
import '@2lab.ai/ui/context-window';  // or just one
import '@2lab.ai/ui/tokens.css';      // optional page tokens (data-theme="dark" switches)
import '@2lab.ai/ui/ui-kit.css';      // optional light-DOM classes (buttons, chips, status …)
import { icon } from '@2lab.ai/ui/icons';
import { authCardHtml } from '@2lab.ai/ui/server';  // on a server: no DOM, no element; require() works too
```
No build step: `<script type="module" src="https://2lab.ai/ui/lib/index.js"></script>`.

## Use
```html
<ui-context-window lang="en"></ui-context-window>
<script type="module">
  const el = document.querySelector('ui-context-window');
  el.data = { window: 1_000_000, autoCompactAt: 750_000, parts: { cacheRead: 272300, output: 10 }, canCompact: true };
  el.addEventListener('ui-compact', async () => {
    el.data = { ...el.data, compactState: 'sending' };   // assign a new object — in-place mutation does not re-render
    await fetch('/compact', { method: 'POST' });
    el.data = { ...el.data, compactState: 'sent' };
  });
</script>
```
Data in (`el.data = {...}` — always assign a new object), events out (`ui-*`, bubbling + composed). Elements never fetch. English by default, Korean with
`lang="ko"`. Light/dark follow the OS, `theme="light|dark"` pins one, `--ui-*` custom properties theme a page, and `data-design="modern-mono"`
applies a whole design (see [`designs/README.md`](designs/README.md)).

## Develop
```
npm i
npm run dev          # demo site with live reload
npm run verify       # biome · tsc · vitest · lib + site build · packed-tarball consumer check (NodeNext + node10 types, every element registers, require('@2lab.ai/ui/server'))
```
See `AGENTS.md` for the component contract.

## Credits
Interaction patterns were studied from [affectUI](https://www.affectui.com) and re-implemented for the soma-work dashboard's
own data. No affectUI code or assets are included.

Interface sounds: [Cuelume](https://github.com/danielwh2/cuelume) (MIT, Daniel Belyi) is bundled into
`dist/sound-cuelume.js`; the sound policy is ported from [Morphin UI](https://morphin.dev/docs/sound) (MIT, Ivan Oliinyk).

Six elements are ported from [bencho.dev](https://bencho.dev)'s free blocks (MIT, Lorenzo Cabra —
https://bencho.dev/licence): Slide to Confirm, Agent Island (Dynamic island), Step Track (Step player), Action Node,
Image Compare and ASCII Wake. Bencho Pro blocks may not be passed on inside a component library, so none is included.

The effects of 0.44.0 are ported from [Libraries.dev](https://libraries.dev) (MIT, Jakub Antalik): Distortion Wave,
Border Beam, Thinking Orb, Gooey, Voice Glow, Voice Ring, Voice Position, Magnetic, Bot Avatar, Liquid Metal and Image
Reveal (Image generation). Mood and Mood HUD (0.49.0) follow its Mood recognition page: the HUD and the replayed showcase
route are ported from the page's MIT source; the reader is this library's own heuristic, written from the page's
description — the model (`MoodRecognition.json`), the React kit and the page's loader are under the Libraries.dev Model
License and none of them is included. Liquid Metal inlines shaders from [Paper Shaders](https://shaders.paper.design) (Apache-2.0,
Paper; its licence and NOTICE are in `licenses/`).

Their notices ship in `dist/THIRD_PARTY_NOTICES.md`.

The dashboard-layout set of 0.41.0 (Dial, Line Chart, Sparkline, Dot Grid, Timeline, Week Calendar, Dock and the kit's bento, hatch,
KPI, scroll row and tiles) follows patterns studied in the Halvi dashboard template by Code and Chill
(https://demo.codeandchill.store/halvi/). Its licence forbids passing its source on in a component library, so none was used: each
element was drawn from scratch in this library's tokens, type and motion, from what the demo shows.
