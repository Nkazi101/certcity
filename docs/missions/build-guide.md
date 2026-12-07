# Building one mission's mechanic

You are turning one workbench mission into a building mission with its own mechanic, described in `docs/missions/mechanics.md`. Several missions are being built at the same time in this checkout. **Create only new files.** Never edit a file you didn't create (the integrator wires everything in). If `npx tsc --noEmit -p .` shows errors in files you didn't create, they're another build in progress: ignore them and fix only your own.

## The arc (same for every mission)

1. **Today's work, by hand.** A daily set of 5–6 items (tickets) from `planShift`. The learner handles each one with the mechanic's verb; each action amounts to one of the pack's routes; the consequence and, on a miss, the teaching note appear at once. The day records with `recordShift` (once a day counts; extra days are practice). Optional exam-style questions are offered in the progress card.
2. **The setup.** The learner builds, once, the general thing (rules, a configuration, a document, a panel) that decides what happens to each kind of item. Then a normal day plays on it.
3. **The big day.** 18–40 items play on the setup with the pack's limits; goals are judged; the replaced system's result on the same day is shown beside it.

## Files you create (names use your mission's id or mechanic)

| File | What |
|---|---|
| `lib/missions/packs/<pack-id>.ts` | The pack: content, routes, `correctRoute`, `replacedRoute`, `consequence`, rules (kinds with samples), days (`normal`, `big`), people, copy, `scene: { stake, shape: "<shape>" }`. Model it on `lib/missions/packs/room-booking.ts` and `market-close.ts`. Build it from the mission's existing content (decisions in `lib/claude/role-missions.ts` / `developer-professional-missions.ts`, labs in `lib/labs/claude/<id>.ts`, casework in `lib/claude/cases/*.ts`, interviews in `lib/claude/mission-experiences.ts`, fieldwork in `lib/claude/fieldwork.ts`). **Invent nothing that contradicts them; reuse their people, numbers, files and wording.** Where you need more items, vary the existing situations (other ids, amounts, people) the way the existing packs do. |
| `lib/missions/<mechanic>.ts` | The mechanic's pure logic: how each action maps to a route, what the setup amounts to (like `lib/missions/tool-crib.ts` or `booking-pipeline.ts` when the setup isn't the per-kind rules themselves), and anything the room or the panel computes. No React, no three.js. |
| `scripts/check-<mechanic>.cjs` | Assertions that the mechanic and the pack agree, modelled on `scripts/check-pipeline.cjs` / `check-crib.cjs` / `check-lanes.cjs`: the right action is always on offer, every action is a pack route, the sound setup holds the big day, the replaced system fails it, and (where the setup isn't per-kind rules) every single change to the sound setup fails it. Print one summary line. |
| `lib/scene/<mechanic>-room.ts` | The 3D staging: `export function build<Name>Room(kit, scene, room): { set(state: RoomReaction \| null): void; update(time: number): void }`. Read your own scene from `state?.<key>` (cast to your own exported type, e.g. `export type TubesScene = …`). Static frames into `room` (they get batched), everything that changes into `scene`. Model it on `lib/scene/pipeline-room.ts`, `lanes-room.ts`, `crib-room.ts`. |
| `components/<mechanic>-desk.tsx` + `.module.css` | The panel. Use the shared kit in `components/missions/mission-frame.tsx` (`useMissionData`, `useStage`, `MissionHeader`, `Speaker`, `useHandDay`, `ExamOffer`, `usePlayback`, `workDay`, `byRules`, `useBigDayRecord`, `Goals`, `heldOn`). Export `function <Name>Desk(props: MissionDeskProps)` (type from `components/missions/desks.ts`). Read `components/booking-pipeline-desk.tsx` and `components/tool-crib-desk.tsx` for the stage structure; the kit replaces their copied helpers. |

## How the panel talks to the room

Call `onScene({ waiting: 0, callbacks: 0, event: null, frame: true, <key>: yourScene })` where `<key>` is your mechanic's short name (e.g. `tubes`). Memoise every array/object you pass (`useMemo`) and depend on them, or you'll loop renders (`Maximum update depth exceeded`). Call `onScene(null)` on unmount (`useEffect(() => () => onScene(null), [onScene])`).

## The room

- The panel docks on the **left** of the screen (desktop) or bottom (phone). Keep every set piece the learner must see in the room's middle and right: x ≥ −2.5 in front, the whole back wall. Read your room kind's furniture in `lib/scene/mission-interior.ts` (`roomFeatures`, `roomStations`, `roomResidents`) and `lib/scene/room-scenes.ts` and don't build through it. The floor is 16 × 10.94 (x ±8, z ±5.47), floor top y ≈ 0.31, back wall at z −5.23, the left wall at x −7.76; the right and front walls are cut away; the camera looks from the front right, so surfaces facing +z (and +x) are the visible ones.
- The room must **show the consequence physically** (a crowd at the wrong door, a red crate in the returns bay, a dark press). Labels alone don't count. Use `kit.sign` for labels, `makePerson` (lib/scene/actors.ts) for people (set `castShadow = false` on anything hanging), canvas textures for boards and screens (draw big: 26px+ text, bold colours; the room camera is far away).
- Animate with `update(time)`; never allocate per frame.

## The panel

- **Orient first.** Show `MissionOrientation` (components/academy/mission-orientation) on the first day. Keep words before the first action low.
- **Characters speak human** (no log dumps, no answer keys in their lines). Say **"mission"**, never "case", in any learner-facing text (`check-missions` fails on "case"; rename "case 15" to "file 15", "record 15", etc.).
- **Don't give the answer away.** Show every option a learner could plausibly pick, not only the right one; the room may show what a choice physically *is* (a prompt line is advice, a hook is a gate) but not whether it's right.
- **Leaks the audit found, so check for each one.** Every one of these gave answers away in a built desk:
  - A header, chip or source line derived from the item's kind that names where it goes (e.g. "Journal tank", "heading for the billing folder", "Written to: Vendors").
  - Papers attached only to the kinds whose answer they support.
  - Options filtered per item, so the right one is among few.
  - The right option always first, or never last. Use `arranged(seed, options, keyOf)` from `lib/missions/arrange.ts` in stage 1 and in every stage-2 option list.
  - The right option the longest or most specific. Write wrong options just as concretely.
  - Stage-2 headings that name the mechanism.
  - Stage 2 opening on the sound setup. Open it on the replaced system or blank.
  - The room grading a draft (green/red, a gauge against a limit, a pass/fail board) before the run.
- Its own look: a palette and texture distinct from every other desk (see the theme you're given), defined as CSS variables on `.desk`; `.desk :global(.module-progress-card) { color: #1d2520; }` keeps the shared progress card readable on dark themes. Give primary buttons enough contrast. Phone: at ≤700px the desk becomes a bottom sheet (`top: auto; left: 0; right: 0; bottom: 0; width: 100%; height: 72vh`).
- No nested buttons: glossary terms (`Glossed`, `TermLabel` from components/glossary/peek) render buttons, so never put them inside a `<button>`.
- Respect `prefers-reduced-motion`.
- CSS modules reject impure selectors: every selector must include one of your module's classes (`.desk [data-x="y"]`, never a bare `[data-x="y"]` or `:root`). A bare one breaks the whole app's build at runtime, and `tsc` won't catch it.
- Keep the stage names short and specific to the mechanic ("The tube room", "Plan the tubes", "Permit day").

## Briefing, guide card and action prompts (every stage)

The learner must always know where they are, what they're doing and what to do with what's on screen, at the moment they need it. Reference implementation: `components/evidence-wall-desk.tsx` with `lib/missions/packs/central-library.ts` `guide`. The shared pieces are in `components/missions/briefing.tsx`.

1. **The pack's `guide`** (`hand`, `setup`, `bigDay`, type `StageGuide` in `lib/missions/kit.ts`):
   - **`name`:** exactly the stage's tab name; the progress card names stages with it.
   - **`goal`:** one sentence, at most 32 words: what the stage is for and what done looks like.
   - **`talk`:** 2–4 beats of `{ line, reply }`.
     - The line is the stage's person speaking: `people.brief` for hand, `people.setup` for setup, `people.bigDay` for the big day. At most 55 words, characters speak human.
     - The reply is the learner's words, at most 8; the last reply is the start action ("Open the reference desk").
     - The beats cover: what's going wrong and why it matters; what you'll handle and the choices you'll have, named as they appear on screen; what good looks like.
     - Never give an answer key: say what the choices are, never which one fits which situation.
   - **`steps`:** 2–5, at most 28 words each. How to work what's on screen, in order, naming the parts the learner sees ("the caption frames at the top", "the moves under it").
   - `check-missions` enforces these limits.
2. **The briefing comes before the work.**
   - A stage's briefing opens by itself only the first time the learner reaches that stage (heard briefings are saved, `lib/missions/briefed.ts`).
   - The city opens the panel on arrival only when the current stage's briefing is unheard, so on a first visit the briefing is the first thing you meet.
   - On later visits the building's entry bar waits. Its "Hear the briefing again" opens the panel with the briefing showing, through `BriefingProvider`; `useBriefing` handles both cases.
   - In each stage component: `const briefing = useBriefing(stage, auto)` and `{briefing.open && <MissionBriefing pack={anyPack} stage=… started={…} onStart={…} onClose={briefing.hide} />}`.
   - `auto`:
     - hand: the first day hasn't counted yet and a day is available;
     - setup: the setup isn't complete yet;
     - bigDay: it hasn't held yet.
   - `onStart`:
     - hand: starts the day (practice if none is available);
     - setup: nothing, with `started={false}`;
     - bigDay: runs the big day.
   - The hand stage's waiting screen (before the day starts) keeps a short `Speaker` line, the start button and a "Hear the briefing" text button.
   - Remove `MissionOrientation` and any how-to paragraph from that screen: the briefing shows the orientation and the guide card shows the steps.
   - Don't show the workspace (station strips, maps, boards) until the work starts.
3. **The guide card is pinned above the work** in all three stages: `<StageGuideCard guide={anyPack.guide?.<stage>} onBriefing={briefing.show} expanded={<stage not yet done>} />`.
   - Put it first in the work view: stage 1 while working, stage 2 above the form or setup, stage 3 above the run and its results.
   - Remove the speaker lines and paragraphs it replaces, when they only repeat instructions.
4. **An action prompt above every set of choices:** `<ActionPrompt>…</ActionPrompt>`, right above the buttons, options or controls that decide the item.
   - Write it as the question the learner answers about the thing in front of them, with its specifics: "Claude stopped to use a tool. Where does Ahmed Saleh's turn go next?"
   - Make it dynamic per item where the item has a name, an id or a state. It must not hint at the answer.
   - In stage 2, put one prompt above the setup ("For each situation, pick what happens").
5. Render nothing new inside a `<button>`.

## Checks you must pass before you hand back

```
npx tsc --noEmit -p .              # no errors in your files
node scripts/check-missions.cjs lib/missions/packs/<pack-id>.ts
node scripts/check-<mechanic>.cjs
```

`check-missions` demands: 3–7 routes; 5–10 kinds; one right route per item; wrong routes cost minutes or stake; outcome texts under 220 characters; a teaching note per concept on one of the mission's objectives; ≥ 8 exam-style questions with ids `<pack-id>-q-…` and a rationale per option; every kind arrives in daily missions and on the big day; 18–40 big-day people; sound rules hold the big day; the replaced system and **every single wrong rule** fail it; limits not loose (sound rules use at least half of each). Reuse the mission's existing exam-style questions where they exist (search `lib/claude/` and `lib/exam-practice.ts` for its objectives) and write new ones in the same style.

## What you hand back (your final message)

1. The files you created.
2. The integration lines, exactly:
   - `lib/missions/packs/index.ts`: the import and the entry.
   - `lib/missions/lineup.ts`: `{ packId, missionId, replaces, title }` (title = the mission's existing title).
   - `lib/scene/mission-rooms.ts`: `"<shape>": build<Name>Room` and its import.
   - `components/missions/desks.ts`: `"<shape>": { Desk: <Name>Desk, open: "<dock button label>" }` and its import.
   - `package.json` `check:city`: `node scripts/check-<mechanic>.cjs`.
   - Anything an existing check script will need when your pack retires a mission (see how CCAR-F packs did it: `lib/claude/pathway.ts` `mergeBuildingMissions` handles decisions and `requires`).
3. The three check outputs.
4. What you couldn't verify (you can't see the room until it's wired; say which coordinates you chose and why).
