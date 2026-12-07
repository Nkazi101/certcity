# Mission map: what each mission teaches, what the learner does, and what the room shows

Started 2026-11-28 for the rollout of layout A (the conversation box over the room) from the cutting table to every desk. Source: a read of each mission's pack (`lib/missions/packs/`), desk (`components/*-desk.tsx`), mission logic (`lib/missions/`) and room (`lib/scene/*-room.ts`). Nothing here was verified by running the app unless it says so.

The point of this file: the desks are not copies of each other. What counts as "an answer" differs from mission to mission, and the room carries a different part of each lesson. A conversion keeps that.

## The shared model (every pack)

- Stage 1, by hand: people arrive with items; the learner routes each item (5–7 routes, 7–10 kinds of situation; day one unlocks about three kinds).
- Stage 2, the setup: the learner writes rules or settings; a normal day (8–12 items) runs on them.
- Stage 3, the big day: 26–30 items against limits on staff minutes and spend, beside the old system.
- One keyed scene object per desk in `RoomReaction`; most rooms leave the two residents on the generic loop (`lib/scene/mission-interior.ts`). Only the catalog room scripts its people.

## What "an answer" is (the main difference between missions)

| Kind of answer | Missions | What the conversion keeps |
|---|---|---|
| A labelled choice | catalog-forms, night-freight (and the cutting table) | One question, direct answers |
| A place on a path | night-watch (a guard on the floor plan), room-booking (a station on the pipeline) | The answers stay places, in their order; the room shows the path |
| A set | repair-counter stage 2 (tags on a pegboard) | Multi-select, one board per page |
| An assembly | permit-intake (slot capsules, flag, send) | The rack stays; it cannot be one question |

## Group C: developer and architect foundations

### repair-counter → `tool-crib-desk.tsx` (Sam's Repair Shop, shape `crib`)
- **Lesson.** Least-privilege tool access (CCAR-F 2.3), MCP server scopes (2.4), the built-in that fits (2.5). Pegboard = an assistant's `permissions.allow`; "crate" tag = a whole server or `Bash(*)`; Team shelf = committed `.mcp.json`; Gail's drawer = user/local scope.
- **Stage 1** (`Counter`). 5–6 requests of nine kinds (day one: lookup, job-change, reserve). Pick any, read a card, then one of 4 tool moves ("Hand over X", "Allow just X, by name", "Hand over Grep instead", "Refuse") or 3 placements ("Team shelf", "Gail's drawer", "Leave it as it is"). Sam only opens and closes.
- **Stage 2** (`Loadouts`). Three pegboards × 13 multi-select tags, then three servers × 3 placements. A 9-request day plays.
- **Stage 3** (`Launch`). 28 requests, 28 minutes, $1.60, plus "Sam's audit: no assistant holds a tool its job doesn't need".
- **Room** (`crib`: boards, using, phones). A back-wall canvas draws the three pegboards live; the used tag turns green or red; phones land on the repair bench in four colours. No shelf or drawer object. The room shows what each assistant holds, side by side.
- **Keep.** The pegboard, one board per page. Which assistant (station) is asking is the lesson.
- **Stuck points.** "Hand over get_status" and "Allow just get_status, by name" name the same tool and one is wrong. "Leave it as it is" on a proposed server counts as committing it. Stage 2 asks about tools day one never showed. The pack's context papers and route hints are never rendered. Hint: "Is this tool already named on this assistant's board?"
- **Reference.** Correct routes: lookup, reserve → run; job-change, list-all → deny; whole-server → narrow; shared → share; experiment → personal; search, patch → builtin. Sound loadout: counter [get_status, parts_lookup], parts [reserve], triage [get_status, Grep, Edit].

### room-booking → `booking-pipeline-desk.tsx` (Lucas Community Center, shape `pipeline`)
- **Lesson.** CCAR-F 1.4 prerequisites checked in code at the point of action; 1.5 a PreToolUse hook blocks and a PostToolUse hook normalizes; 5.2 one clarifying question and a structured handoff. Papers gate = prerequisite gate; Clash check = PreToolUse hook; Time check = PostToolUse hook; Exceptions desk = escalation.
- **Stage 1** (`Desk`). Pick any request (5 on day one), read `BookingCard`, then press one of six buttons on a vertical `Pipe`: five "Catch it here" or "Let it run". Fix and ask bookings come back for a second move. Nobody speaks during work.
- **Stage 2** (`Builder`). Five station fieldsets, 3–4 radios each including "Nothing here"; "Switch it on for a normal Saturday" (8 bookings). The station at fault is not named on a failure.
- **Stage 3** (`Graduation`). 30 requests, 40 minutes, $1.70, four goals.
- **Room** (`pipeline`). A gold box rides the track, stops at a gate whose lamp flashes, or flies to the wall calendar. A fitted gate is a solid arch (enforced), a pale arch (prompt line) or a floor mark. The room shows a prompt line as a ghost arch the booking passes straight through.
- **Keep.** The stations in their order, and the two-move return. Stage 2's enforced-versus-advice choice maps well to one setting at a time.
- **Stuck points.** Stage 2 opens after day one, which covers only three kinds; the clash, time and unclear stations are set unseen. "epoch seconds", "ISO 8601", "exits 2", "PreToolUse" are explained only in papers. Traps: hold versus block; "Gate at session start" versus "Gate before book_room". Hint at Papers: "Can anything on file change after the session starts?"

### catalog-forms → `forms-desk.tsx` (the drafting table, Central Library, shape `forms`)
- **Lesson.** The shape of a handoff decides what the next step can use. CCDV-F 1.3 (subagent status: verified / no_records / incomplete), 6.1 (cited fields, not transcripts, within an 8,000-token budget), 8.2 (MCP resource vs tool vs prompt), 8.3 (Skills). Worker = subagent; editor's packet = context handed on; stamp = coverage value; cabinet window = MCP primitive; binder = Skill.
- **Stage 1** (`Table`). Five pieces on day one. Pick any piece, then four buttons: four packet moves for a worker's report, or four mounts for anything else.
- **Stage 2** (`SpecStage`). Eleven radio parts in three files on one scroll, starting blank. A nine-piece morning plays.
- **Stage 3** (`ThreeDesks`). 29 pieces, 40 minutes, $1.60.
- **Room** (`forms`). A report rides the rail as an envelope (amber INCOMPLETE, grey NO_RECORDS, four times thicker for a transcript). A glass packet gauge fills and spills past 8,000. The draft board reads CITED, GAP, SEARCHED or a struck ✕. You see a transcript flood the packet and a gap stay visible in the draft.
- **Keep.** The packet gauge, the draft board, and the "Eastside only" trap that passes stage 2 and fails stage 3. Group the eleven settings by file.
- **Stuck points.** "Worker", "editor", "accession", "coverage" and "503" aren't tied to real terms before a miss. A 503 looks like "found nothing". Hints: "Who opens this: an app, Claude or a person, and does it send inputs?" and, for reports, "Did the search finish?"

### night-freight → `freight-desk.tsx` (Jefferson Market Hall, shape `freight`)
- **Lesson.** CCDV-F 2.3, 2.4, 5.4, 6.2, 6.3. Night truck = Message Batches API; counter = a live request; crate label = `custom_id`; handbook binder in front = cached prefix; returns "in any order" = join results on `custom_id`; binder examples = paired few-shot; posting rule = the schema guarantees shape, code checks the sum.
- **Stage 1** (`Dock`). Two phases: night (4 moves) and morning (5 moves). A correct repack, retry or example returns a follow-up item. Day one is 5 items.
- **Stage 2** (`ManifestBuilder`). Nine radio lines in three sections, starting empty. A 10-customer night plays.
- **Stage 3** (`BigNight`). 12 counter replies plus 48 rows in 24 crates; 40 minutes, $1.80.
- **Room** (`freight`). Truck crates stack; vendors wait at the counter under a pulsing lamp when replies ride the truck; archive slots turn green FILED, red WRONG ROW, orange TWICE; a CACHE READ bar. The room shows a return landing in another order's slot and the cache bar at 0%.
- **Keep.** Night then morning, and label versus arrival order. Each of the eleven concepts needs its own question (today there is one generic question).
- **Stuck points.** "The depot", "cache mark" and "the dock's check" are never defined. `overloaded_error` versus `invalid_request_error` is explained only after a miss. Hint on failed returns: "Read the Result line. Would sending the very same request again end differently?"

### night-watch → `night-watch-desk.tsx` (Sam's Repair Shop, shape `watch`)
- **Lesson.** CCDV-F 7.1–7.4, 8.1: put each control where the action happens, and let authorised work pass. Assistant's desk = tool allowlist; job ledger = authorisation in the server; back-room door = PreToolUse hook on the resolved path; key safe = server-side keys; stock counter = `isError` true or false.
- **Stage 1** (`FloorPlan`). 5 requests; a card, then a 2×3 mini floor plan with five guard buttons plus "Let it through: it's legitimate". Feedback includes "It was really heading for…".
- **Stage 2** (`GuardPlanStage`). Five fieldsets, 12 controls, the allowlist multi-select. A 12-request day; `nightLine` names the exact misconfiguration (the only desk in this group that does).
- **Stage 3** (`NightShift`). 27 requests, 50 minutes, $1.40.
- **Room** (`watch`). A chalk plan on the floor; torch pillars per guard; a pawn walks from the way in to an asset and ends green, amber or red. Stage 2 redraws live: the path-guard pillar moves before the door, inside it, or to the "shell door". The lesson is spatial: a guard off the request's path, or behind the door, visibly cannot stop it.
- **Keep.** Answers as places, the delayed reveal of the true target, live pillar placement.
- **Stuck points.** Injected paperwork: the ledger also stops it but is marked wrong. Key rotation looks legitimate. Hint on the picker: "Trace who is asking and what they could reach if nobody stopped them. Does this guard stand on that route?"

### permit-intake → `tubes-desk.tsx` (Old Courthouse, shape `tubes`)
- **Lesson.** Returning parallel tool results and gating a tool in code (CCDV-F 1.1, 1.2, 2.1, 2.5). Capsule = tool call or result; tag = `tool_use_id`; rack slot = one `tool_result` per call; red tab = `is_error`; "send the set up" = all results in one message, else a 400.
- **Stage 1** (`TubeRoom`). 5–6 applications in three shapes. `Rack`: pick up, slot three capsules, an "is_error" checkbox, then send or hold. `Acknowledgment` and `Drawer` have two buttons each.
- **Stage 2** (`TubePlan`). Five settings (2, 3, 2, 4, 3 options). An 8-application morning plays.
- **Stage 3** (`PermitDay`). 26 applications, 24 minutes, $1.50.
- **Room** (`tubes`). Capsules fly to three offices, return in landing order and dock where the learner put them. The set climbs the CLAUDE tube: green, red, or bounced back (400). The room makes arrival order versus tag visible.
- **Keep.** The rack: the room replays the learner's own mis-slotting.
- **Stuck points.** "spike", "400" and `is_error` are unexplained; slots show five characters while capsules show full ids; on "early" items the primary button is the wrong answer. Hint at the flag: "Did this office answer, or did nothing come back?"

### What this group shares
- A left-docked panel, a free-pick queue, and nobody speaking per item.
- Stage 1 feedback is one line stacked above the next item, with the note only on a miss.
- Stage 2 is one scrolling form starting empty. Five of six explain a failure by the item's concept note, not the setting at fault, so issue-to-setting attribution has to be written.
- Stage 3 has no decision.

## Group F: developer professional, and the application office

Facts that apply to all five: none of these rooms scripts its people or moves the camera to the work; each desk already feeds its stage-3 playback through its own hook (`useDayScene`, `useNightScene`, `useDayInRoom`), which can drive the run line directly. `components/dispatch-desk.tsx` is City Dispatch at the depot, not a pack desk. `components/mission-desk.tsx` is the generic fallback and renders for no pack today.

| Mission | Kinds → right move | "Today" default | Days (normal / big) | People |
|---|---|---|---|---|
| fleet-console | command, comment → insert; key → input; parallel → bus; queue → send; nightly → automation; server, telemetry → master | `oldScene`: all talkback | 9 / 30 | Reese Lane (brief, setup), Kai Brennan (big day) |
| plaza-race | suite → refresh; judge → calibrate; early → wait; cache → layout; latency, guest → stream; nightly → batch; final, judge-ready → ship | always ship | 10 / 30 | Jordan Ellis (brief, big day), Ana Torres (setup) |
| stadium-breakers | 429 → wait; 500 → retry; 529 → breaker; 400, budget-spent → busy; max_tokens → raise; refusal → safety; context → compact | `deployedPanel`: all retry | 18 / 34 | Alex Rivera (brief, big day), Dev Okafor (setup) |
| theatre-seats | telemetry → spans; privacy → scrub; alert → sli; cohort → slice; trace, fix → replay; closeout → gate | always quick fix | 9 / 20 | Taylor Lane (brief, big day), Marcus Webb (setup) |
| applicant-protection | personal, health → redact; topic, complete, signed → keep; blank-date → ask; unsigned → sign; decision → decider; audit → breakdown | always keep | 13 / 31 | Malik Reed (brief, big day), Nina Patel (setup) |

Stage names: "The console / The scene file / A quiet weekend"; "The review table / The scorecard / Game weekend"; "The panel room / The panel / Doubleheader"; "The house / The runbook / Opening night"; "The outgoing tray / The release rules / Intake week".

### fleet-console → `console-desk.tsx` (The Pageant, platform engineering bay, shape `console`)
- **Lesson.** CCDV-P 7.1–7.3, 8.1–8.4: governing a fleet of coding agents by choosing the layer that enforces a rule; a written instruction is only advice. Strip = one agent or workflow; INPUT = OIDC short-lived credentials; INSERT = PreToolUse hook or deny rule; BUS = own worktree and merge order; SEND = advisory AI review; AUTOMATION = bounded unattended run; MASTER = managed settings on every machine; TALKBACK = a line in CLAUDE.md or the wiki.
- **Stage 1** (`ByHand`). 5 events from 8 kinds; one click among all seven controls.
- **Stage 2** (`SceneFileStage`). 8 kinds × the same 7 controls, starting empty; a 9-event weekday; misses show "Your scene file: … → …".
- **Stage 3** (`Weekend`). 30 events, 60 minutes, $15.00.
- **Room** (`console`). A strip's LED pulses; the chosen control glows; a token flies green to the strip's beacon or red to where that harm lands ("LIVE PA · PRODUCTION", the "OUTSIDE THE ORG" door, the MCP rack). The room shows scope (one strip versus the master section) and a separate place for each harm.
- **Keep.** Talkback always on offer is the lesson. Per kind, offer talkback, the right control and one or two near-misses.
- **Stuck points.** Two jargon layers at once (insert/bus/send plus OIDC, OTEL, `allowManagedMcpServersOnly`). Near-ties: command → MASTER, key → AUTOMATION. Hint: "Is this one agent's problem or every machine's?" then "If it must hold when nobody reads it, a sentence won't do."

### plaza-race → `race-desk.tsx` (Ballpark Village, shape `race`)
- **Lesson.** CCDV-P 5.1–5.3, 6.1, 6.2: a saturated suite needs per-slice thresholds; an LLM judge is calibrated against staff labels before it gates; an A/B test runs to its pre-set sample; caching needs a stable prefix; streaming fixes time to first token; batches for work that can wait. Box score = release suite by slice; race with a sample line = A/B test; judges' paddles = judge versus staff labels; prompt rail and cache crate = prefix before the breakpoint.
- **Stage 1** (`Table`). 5 readings from 9 kinds, each with a proposal from the old desk. One pick among 7 routes in three groups: "Go ahead as proposed, or make another call?"
- **Stage 2** (`ScorecardStage`). 9 rows in 5 "innings", each the same 7 chips; a 10-reading week.
- **Stage 3** (`Weekend`). 30 readings over a month ending on a game weekend; 26 minutes, $1,560.
- **Room** (`race`). The board is stamped "SHIPPED · EVENT-DAY WORSE" or "LEAD REVERSED AFTER SHIP"; paddles and a gate lamp; the prompt blocks slide; a stopwatch; a spotlight (`focus`). You watch an early lead reverse when the weekend arrives.
- **Keep.** Accepting or overriding a proposal is the point; keep the two kinds where going ahead is right. Six instruments share one room, so the spotlight matters.
- **Stuck points.** "slice", "gate", "cache breakpoint", "p95 time to first token". Hint on the race: "Compare 'Sample' and 'Covered' with the A/B plan." then "A lead counts once the planned sample is in."

### stadium-breakers → `breaker-panel-desk.tsx` (Busch Stadium, shape `breakers`)
- **Lesson.** CCDV-P 2.1, 2.2: classify a Claude failure before retrying, and keep extra calls inside a shared rate limit. The room keeps the real names (429, 500, 529, 400, `max_tokens`, refusal, context window).
- **Stage 1** (`PanelRoom`). One failed fan question at a time in fixed order; one pick among the same 7 switches: "Which switch do you throw?"
- **Stage 2** (`Wiring`). 7 circuits × 7 chips, plus RETRY BUDGET (4) and BREAKER THRESHOLD (3). Starts as the deployed policy.
- **Stage 3** (`Doubleheader`). 34 questions; "No fan saw an error page"; safety desk ≤ 12 minutes; ≤ 51 calls.
- **Room** (`breakers`). Eight levers with lamps, a dial needle with a red line at 1.5 shared with ticketing, a TICKETING beacon, an ERROR PAGES tray. The room shows the shared limit as one needle that every handling moves.
- **Keep.** The same seven answers on every circuit are the lesson: trim with care. The fan's question can be the spoken line.
- **Stuck points.** retry-after, backoff, compact, 529 versus 429. "Busy reply" is right for both 400 and budget-spent. Key facts sit in a folded note. Hint: "Read 'Came back' and what the response says about waiting." then "Ask whether the identical request would succeed if sent again now, later, or on another model."

### theatre-seats → `seats-desk.tsx` (Stifel Theatre, shape `seats`)
- **Lesson.** CCDV-P 3.1–3.3, 4.1, 4.2: observability and incident response for an agent. A wrong answer raises no API error, so you trace every step, keep content out of telemetry, page on a quality measure, compare cohorts, replay before fixing. Seat = conversation; red seat = wrong-seat answer; projector = trace or cohort view.
- **Stage 1** (`House`). 5 items from 7 kinds; one pick from 7 buttons (six fixed moves plus the item's own quick fix). `SeatChart`'s "Slice by" is free exploration.
- **Stage 2** (`RunbookStage`). 7 rules × 7 options; a 9-item show.
- **Stage 3** (`Night`). 20 items, 100 minutes, $1.00.
- **Room** (`seats`). 400 seats recoloured (dark, gold, throbbing red), the projector, an ON-CALL lamp. Only the room shows a house that stays dark until something pages, and red seats clustering once sliced by tool version.
- **Keep.** The slicer, the waterfall and the clock-driven house: exploring before answering is the mission.
- **Stuck points.** SLI, error budget, spans, cohort, release gate. "Trace every step" and "Replay the trace" look alike. Hint: "Slice the house before you choose." then "Has anyone shown which layer changed the answer?"

### applicant-protection → `redaction-desk.tsx` (Lucas Community Center, shape `redaction`)
- **Lesson.** CCAO-F 4.2, 6.1–6.4: data minimization before transfer; access is not authorization; Claude organizes evidence and a named person decides; subgroup evaluation. Outgoing slot = the data boundary; black marker = redaction; "OWNER SIGNED" light = the data owner's sign-off; wall chart = error rate by group.
- **Stage 1** (`Tray`). 5 papers from 9 kinds in 5 shapes; 3–4 buttons worded per shape. A blank-date form handled right comes back for a second move.
- **Stage 2** (`Rules`). A release checklist of 9 kinds in 5 sections; a 13-paper Monday.
- **Stage 3** (`Week`). 31 papers, 30 minutes of Malik's time, $1.40.
- **Room** (`redaction`). The pad under the lamp redraws (black bars, red "LEFT THE OFFICE"); envelopes pile on the post box; a signature light; a chart that splits from one grey bar into 14% beside 3%; applicants on a bench with day counters. Both harms, leaking and making people wait, pile up side by side.
- **Keep.** Closest to the cutting table already. Keep the two-move form, the packet blacked out line by line, and the pairs where caution is wrong.
- **Stuck points.** "analysis workspace", "connector", "owner". "Send it to Malik" looks safe everywhere. Hint: "Where is this paper going, and what does the Program policy let that place receive?" then "Being able to send or connect isn't permission."

### What this group shares
- In each, stage 2 is one rule per kind of item, drawn from the stage-1 moves, so one setting at a time maps directly; four of the five need the option list trimmed per kind.
- Each room already shows its harm in a place of its own, but nobody acts it and the camera never follows it.
- Missing everywhere: a line after a right move, failures grouped by the setting at fault, and a stage-3 guess.

## Shared components: what has to become configurable

`TalkPlan` and `TalkDay` still carry the cutting table's words ("Run a normal morning", "Go to research day", "The archive is open…", "Skip to closing time", "Picking one opens the archive", "How it runs today"). These become props before any other desk uses them.

## Group E: architect professional, and the arena

**Service-envelope is not wired in.** Its pack is absent from `missionPacks`, there is no `envelope` entry in `missionDesks` or `missionRooms`, and `certcity.tsx` never mentions it. The desk, its styles, the room and `scripts/check-envelope.cjs` are untracked. It is out of the rollout until someone decides to register it.

### market-scales → `scales-desk.tsx` (shape `scales`)
- **Lesson.** Prompt caching, lean context, model choice under joint limits, contrastive holdouts and CI cost assertions (CCAR-P 2.1, 2.3, 2.4, 2.5, 4.5). Sack = cached prefix before the `cache_control` breakpoint; pan = per-request content; shelf = not sent; grade = model; test weights = labelled holdout files; CI's gauge = the usage field CI asserts.
- **Stage 1** (`TheScales`). A rail of 5–6 things in any order (a request part, a candidate model, a holdout file, a usage reading). "Where does it go?" One click among seven places, all shown in four groups.
- **Stage 2** (`WeightsCard`). Five radio fieldsets on one screen (3, 4, 4, 5, 4 options). An 11-item morning.
- **Stage 3** (`March`). 30 items; Cal's 30 minutes, $170; against "Build 53".
- **Room** (`scales`). The beam tilts with price past a red "$0.02 LINE"; the sack appears, dulls, or glows when reused; blocks ride the pan; three limit lamps; a CI dial. You see a tiny ID spoil a big sack, and three limits lit together.
- **Keep.** The scale reading as the result. Four kinds of thing need four questions; models and readings have only two real answers.
- **Stuck points.** Day one brings only request parts, yet every place shows. `cost_usd ≤ $0.02` mirrors Inez's limit; only one paper refutes it. Hint: "Which reading differs between builds 52 and 53?"
- **Known wiring faults.** `scales.placed` is never read. The build-53 lamp pulses green when the bad build passes CI. March unlocks even if the test morning failed.

### permit-hearing → `hearing-desk.tsx` (shape `hearing`)
- **Lesson.** CCAR-P 1.1, 1.3, 1.6, 6.1, 6.2: aim the pilot at the measured bottleneck, not the sponsor's request; a fixed workflow with human approval plus a bounded read-only agent; cost per resolved item; the data owner's disclosure scope; staged rollout with a stop rule on the weak slice. Ruling = design decision; brief "ADR-014" = architecture decision record; bench vote = stakeholder sign-off.
- **Stage 1** (`Hearing`). 5–6 witnesses in order. One question (for example "Who issues it under the pilot?"), 3–4 worded rulings, then "Call the next witness". Already close to the pattern.
- **Stage 2** (`BriefWriter`). Seven tabbed sections, one at a time, with a live ADR preview. "Read the brief to the hearing" plays eight questions; each miss names the section and "Change the brief" jumps there.
- **Stage 3** (`Council`). Thirty questions over three weeks; 60 reviewer minutes, $1.20.
- **Room** (`hearing`). A figure in the stand, an exhibit on the easel; wall-board rows struck red "CONTRADICTED"; six bench lights; a gavel; a rollout map with lamps green, amber, pulsing red. The room shows one rollout choice spreading a failing slice across six offices.
- **Keep.** The exhibit as evidence, the growing ADR text, Rollout governing two kinds.
- **Stuck points.** "route A/B", "disputed slice" and "fixed gates" aren't introduced. Three Rollout options begin "Two offices". Hint at Rollout: "Which group of applications already failed a test? Does your stop condition watch that group?"

### tenant-keys → `keys-desk.tsx` (shape `keys`)
- **Lesson.** CCAR-P 3.1 least-privilege tools, 3.2 tenant scope from verified identity, 3.7 deterministic API versus agent, 3.8 scope-filtered tools/list. Key and tooth = allowlist and tool; badge = `token.tenant_id` scope; lookup door = server-side filter; freight door = a bulk API.
- **Stage 1** (`Bench`). 5–6 arrivals in order; 3–4 shuffled buttons; notes spawn a follow-up item; then "Next at the bench". Maps 1:1.
- **Stage 2** (`KeyCabinet`). Four keys × 19 tooth toggles, badge source (4), isolation (4), tools/list (3), two doors (3 each), lookup (2). A 10-arrival Tuesday.
- **Stage 3** (`LaunchWeek`). 32 arrivals, 40 minutes, $1.70, including "Gail's key check".
- **Room** (`keys`). A cutter spins; a shop-coloured badge prints at a shop door (reader green or red); drawers slide out; a freight shutter. The learner sees a wrong-coloured badge open another shop's door.
- **Keep.** The multi-select tooth board per assistant is the least-privilege lesson: do not flatten it. Badge and door only work together, so they belong on one page.
- **Stuck points.** Contracts are folded and absent in stage 2. "Name the shop in its prompt" and "Fetch, then hide other shops" look safe. Hint: "Three fields name a shop. Which could the sender not have typed?"

### arena-engine → `engine-desk.tsx` (shape `engine`)
- **Lesson.** CCDV-P 1.1–1.4, 2.3, 2.4. Splitter = orchestrator fan-out, where a subagent reply carries status and error; journal tank = idempotency keys and a stored session; diverter = workflow versus agent; context tank and memory flask = context editing and the memory tool; rollout valve and flag lever = versioned prompt, percentage rollout, flag rollback; ranking dial = retrieval ranked by effective date.
- **Stage 1** (`ByHand`). 5–6 arrivals as time chips in any order. "Which valve does it go through?" All seven valves always shown.
- **Stage 2** (`EngineSettings`). Eight `<select>` rows, seven options each, preset to the old runtime. This is stage 1 restated, not real settings.
- **Stage 3** (`EventDay`). 27 arrivals over four hours; 30 desk minutes, $3.40.
- **Room** (`engine`). One machine: worker dials, a ledger with red coins for double refunds, a tank that spills, a glowing memory flask, a rollout wheel, up to nine guests queuing at the transfers desk. Each failure has its own gauge and harm piles up as a queue of people.
- **Keep.** The cumulative gauges and the clock. Seven answers need per-kind subsets.
- **Stuck points.** Timeout and found-nothing cards both say "[] (an empty list)"; only the time taken and the live count differ. Hint: "How long did the worker take, and what does the live count say? Did it fail, or answer?"
- **Known wiring faults.** `EngineScene.day` is never read; the splitter flash always uses the parking lamp.

### service-envelope → `envelope-desk.tsx` (not reachable)
- **Lesson.** CCAR-P 6.3: agree service targets and feedback loops before a pilot. Stage 2 is already one situation at a time. Closest of this group to the pattern, if it is ever registered.

### What this group shares
- Stage 1 is close to the pattern in hearing and keys (ordered items, 3–4 worded answers, a Continue button). Scales and engine show all seven routes and have no Continue.
- The biggest difference is what stage 2 is: engine's is the per-kind routing again; hearing's is already one choice per page; scales' is five real settings; keys' is a tooth board that must stay a board.
- Stage 2 unlocks after a day that covers 3 of about 8 kinds, in every mission.
- Glossary gaps: "stop condition", "feedback loop", "effective date".

## Group A: associate foundations

Files: `billing-audit` → `recipe-desk` / `recipe-card.ts` / `recipe-room.ts`; `market-bulletin` → `editions-desk` / `bulletin-request.ts` / `editions-room.ts`; `enrollment-table` → `light-table-desk` / `light-table.ts` / `light-table-room.ts`; `notice-pilot` → `scoreboard-desk` / `scoreboard.ts` / `scoreboard-room.ts`; `reference-project` → `fresh-chat-desk` / `reference-project.ts` / `freshchat-room.ts`; `activity-kit` → `kit-table-desk` / `kit-table.ts` / `kit-room.ts`.

### billing-audit → recipe desk (Juniper Kitchen)
- **Lesson.** CCAO-F 3.3, 7.1–7.3: trace a bad output to its cause, turn feedback into the rule, keep fixes in one shared versioned template, use the cheapest model that clears the bar. Recipe card = the shared template every new chat loads; "route" = model tier.
- **Stage 1** (`ThePass`). Plates hang on a rail. The learner taps one of seven fixes, most printed on a line of the Version 3 card. A refund fixed right comes back as its posting (trace, then fix). The blamed line turns green or red.
- **Stage 2** (`WriteCard`). Six lines preset to Version 3 (4, 3, 3, 3, 3, 3 options). Failures say "back to the … line".
- **Stage 3** (`MonthEnd`). 32 plates; Arturo 20 minutes; $9.00.
- **Room** (`recipe`). The card hangs on a board and a line tints amber, green or red; plates get coloured rims; a coin jar fills and spills. It shows a fix lighting a line of the one shared card, not a plate.
- **Keep.** The answer is a place on a document: keep the card beside the plate, and the refund-then-posting chain.
- **Stuck points.** "Route" is never called a model. Two kinds look alike; only "Cooked in Theo's new chat" differs. Hint: "Read where it was cooked," then "A fix typed into one chat is gone when the next chat opens."

### market-bulletin → editions desk (Jefferson Market Hall)
- **Lesson.** CCAO-F 1.1, 1.2, 2.1, 2.5, 4.4: a prompt naming reader, source and required fields; verifying against the approved source; adapting per audience; keeping the sign-off. Request card = the prompt; editions = audience versions; signed hours sheet = approved source; Inez's tray = approval step.
- **Stage 1** (`Bench`). Strips arrive; one pick of six: "Vendor edition", "Staff edition", "Both editions", "Inez's tray", "Cut", "Back to the request card".
- **Stage 2** (`RequestCard`). Six slots of whole prompt sentences, preset to the old request.
- **Stage 3** (`Holiday`). 23 strips on a new sheet; Inez 20 minutes; $1.20. Times typed into the request pass Friday and fail here.
- **Room** (`editions`). A strip flies to the VENDORS or STAFF board, Inez's tray, the CUT basket or the request-card lectern; then crowds stand at the open bay, the shut bay or Dock B. It shows people standing where each edition sent them.
- **Keep.** "Place it" and "fix the prompt" are different kinds of answer. Keep the arrivals as the ending.
- **Stuck points.** Stage 1 never says the request card is Claude's prompt. Hint: "Is the strip wrong, or what Claude was asked?" then "If next week's draft would repeat it, placing this strip fixes nothing."

### enrollment-table → light-table desk (Maplewood School)
- **Lesson.** CCAO-F 2.3, 2.4: check each claim against the current, approved source, and know which answers only a person may give. "Lines up" = supported; "doubled" = contradicted; "nothing beneath" = unsupported; Felicia's stack = escalation.
- **Stage 1** (`Table`). Two steps. First, unjudged: lay the sheet on any of eight stamped papers and read what the table shows. Then one of five fates ("Send it as written", "Correct it to the signed paper", "Strike the date", "Hold the reply for Felicia", "Back to Claude with the signed bulletin").
- **Stage 2** (`Checklist`). Nine rows, one per kind of claim, each with the same five fates; starts blank.
- **Stage 3** (`Week`). 32 families; Felicia 45 minutes; $1.40.
- **Room** (`lighttable`). The sheet glides onto a paper, which shows LINES UP, DOUBLED or NOTHING BENEATH; then a family walks in: through the door, to a shut door, to Felicia's desk or the callback bench. It shows one wrong date glowing on an old paper and doubling on the signed one.
- **Keep.** The evidence step is free exploration before the question, and it is the mission.
- **Stuck points.** Nothing makes them try the bulletin, so a date that "lines up" on last year's template gets sent. Hint: "Read the stamp on the paper it lines up on," then "A match counts only on a current, signed paper."

### notice-pilot → scoreboard desk (Maplewood School)
- **Lesson.** CCAO-F 1.3, 2.2–2.4, 4.1, 4.3, 4.5: iterate a prompt without losing fixed content, stop bad input at intake, escalate exceptions, report net value with its limits. Scoreboard = the pilot's measurements; signed checklist = fixed requirements.
- **Stage 1** (`Station`). Replies offer five moves; board lines offer four ("Post it as written", "Post the measured figure and its limit", "Send it back to Claude to reword", "Keep it off the board for now").
- **Stage 2** (`Protocol`). Nine dropdown rows, each listing all six routes; starts blank.
- **Stage 3** (`Week`). 30 notices then three board lines; Elena 50 minutes; $1.80.
- **Room** (`scoreboard`). An LED board redraws (BEFORE 14, AFTER 11, SENT BACK, MISINFORMED, survey bars with empty weekend columns) and a headline band, green "MEASURED" or red "NOT WHAT WAS MEASURED"; a family walks to the notices window. It puts the claim under the numbers that refute it.
- **Keep.** Two kinds of thing with different answer sets. For a board line, the scoreboard is the thing in the box.
- **Stuck points.** A blank-date draft reads perfectly; only "Visit date (blank)" gives it away. Hint: "Trace every date in the draft back to the form," then "A value nobody supplied was made up."

### reference-project → fresh-chat desk (Central Library)
- **Lesson.** CCAO-F 3.1, 5.1–5.4: a shared Project over one chat; rules go in instructions, files in knowledge; scope connectors; retire old files; test in a new chat. Binder = the Project; brass strips = instructions; tabs = knowledge files; cable = connector; grate = restricted data.
- **Stage 1** (`Bench`). Changes arrive as slips; the learner places one on a four-zone `ProjectMap` with seven targets. `ChatPane` then plays the result: "New chat. Nothing in it yet.", then the reply and its citations.
- **Stage 2** (`ProjectStage`). Instructions card (4 tick boxes), knowledge shelf (4 tick boxes), connector (3), where each question starts (2).
- **Stage 3** (`Monday`). 32 patrons, four stations; 40 minutes; $1.25.
- **Room** (`freshchat`). Strips and tabs are added to the binder; a teal cable to PUBLIC PROGRAMS or an amber one through the CIRCULATION grate; a station screen blanks, a spark comes from the binder, then the answer draws. It shows a chat starting empty.
- **Keep.** The result is a small simulation: keep it as the result screen. Two stage 2 settings are multi-select.
- **Stuck points.** For borrowing records, "Connector: program folder only" is marked wrong though it keeps them out. Hint: "Is this a rule for answering, or a file to answer from?" then "Rules live in instructions; files that change live in knowledge."

### activity-kit → kit-table desk (Central Library)
- **Lesson.** CCAO-F 1.4, 2.6, 3.2, 3.4: separate brainstorming from extraction, match the output format to its reader, pick a model tier from a trial, carry only sourced facts into a new chat. Staff kit box = editable Artifact; catalog envelope = JSON for a loader; handoff envelope = next chat's context; Quick and Deep readers = model tiers.
- **Stage 1** (`TableDay`). Pieces in a pile; one pick of seven. A right "Back to Claude" returns "Claude's new draft" to pack again.
- **Stage 2** (`PackingList`). Nine lines, one per kind, each with the same seven chips; starts blank.
- **Stage 3** (`Launch`). 30 pieces; 36 minutes; $1.60. Ends on next week's chat answering "Which events are confirmed?".
- **Room** (`kit`). A sheet flies from the pile to its spot; the kit box, the CATALOG LOADER (lamp, "NOT VOTED", "REJECTED ×1: not a JSON array") and the QUICK and DEEP boards fill. It shows a green lamp on a wrong program.
- **Keep.** Four unrelated decisions share one answer list: ask a different question per kind. Keep the redraft chain and the parent's question.
- **Stuck points.** A voted and an unvoted payload look alike; only the source and one ID differ. Hint: "Check each ID against the signed minutes," then "Valid shape is not approved content."

### What this group shares
- In every stage 1 the wrong options are real pack routes with their own consequence text, so 3–4 direct answers can be a subset of the existing routes.
- Every stage 3 already has an ending the room plays: arrivals, families at doors, the headline band, the parent's question, the coin jar, the station screens.
- Stage 2 differs: billing, bulletin and reference build a real artifact that maps onto settings almost one to one; enrollment, notice and kit are per-kind routing tables that need regrouping.

## Group D: developer foundations and architect professional

### proof-stream → `ticker-desk.tsx` (`proof-ticker.ts`, `ticker-room.ts`)
- **Lesson.** CCDV-F 4.1 (an SSE event ends at its blank line, not at a chunk boundary; only `message_stop` means finished; a mid-stream `overloaded_error` means partial), 5.2 (the backend checks the session and translates events), 3.1 (path-scoped project rule vs root `CLAUDE.md` vs personal settings). Tape slice = network chunk; buffer tray = parser buffer; bridge gate = backend socket auth.
- **Stage 1** (`TickerStage`). Strict order. Three lanes with fixed moves: tape 5, screen 3, file 2. A cut frame is two steps: hold, then "The rest of the frame arrives".
- **Stage 2** (`DecoderStage`). Five settings (3, 2, 3, 4, 4), blank. A 12-slip proof.
- **Stage 3** (`NightStage`). 33 slips, Riley 12 minutes, $1.00.
- **Room** (`ticker`). Slices land on the tape stamped HELD, PRINTED, WORDS LOST or GARBLED; the preview shows the proof with dashed gaps and red garbled fields. You see the customer's proof with a hole exactly where half a frame was parsed.
- **Keep.** The thing is raw text and must stay verbatim. Two-step frames need a second question in one encounter.
- **Stuck points.** "bridge", "frame", "provisional". Hint: "Does the slice end in a blank line (⏎⏎)?" then "An event ends at its blank line."

### release-yard → `release-yard-desk.tsx` (`release-yard.ts`, `railyard-room.ts`)
- **Lesson.** CCDV-F 2.6 (pin model ID, prompt version, eval-set revision), 5.1 (three runs per example), 2.2 (every slice ≥ 80%; roll back to the last version that passed), 5.3 (route to the cheapest model that meets the bar). Car and plate = config part and pinned version; signal = release gate; rollback switch; points = model routing.
- **Stage 1** (`ByHand`). Five fixtures with their own shuffled controls (3, 3, 3, 4, 2). Some items come back.
- **Stage 2** (`YardRules`). Five settings (4, 4, 5, 6, 4), most with a config line. Opens on the old yard. A 10-arrival Tuesday.
- **Stage 3** (`ReleaseDay`). 31 arrivals, 40 minutes, $6.30.
- **Room** (`railyard`). Plated cars carry a brass plate, floating ones are hollow shells that drift; a signal lamp; a green train departs to production; red letters pile where wrong addresses came from. You see a green signal send out a train with one red slice.
- **Keep.** Maps well already. Keep the config lines in stage 2.
- **Stuck points.** "slice", "cohort", "spread". "Average of slices" 81% hides PO boxes at 67%. Hint: "Read each slice, not the average." then "The contract is 80% on every slice."

### supplier-ledger → `till-desk.tsx` (`till.ts`, `till-room.ts`)
- **Lesson.** CCDV-F 6.3. Schema-valid is not correct: recompute and compare; retry with the validation error; a null plus a status instead of an invented value; `stop_reason: "max_tokens"` means ask again with a higher limit. Tape = recomputed sum; receipt = Claude's JSON; spike = human review.
- **Stage 1** (`Machine`). Do, then decide: pick an invoice, click each line to ring it, press "Total ∗". Only then the question, with all six routes.
- **Stage 2** (`CardBuilder`). 7 situations × the same 6 routes, opening on all "Post it as extracted".
- **Stage 3** (`Close`). 32 invoices, Arturo 45 minutes, $1.00.
- **Room** (`till`). The tape spools longer with every line rung; ledger lines black, red or amber; slips pile on the spike; a named supplier walks in the back door when their printed total was overwritten (scripted).
- **Keep.** Ringing is the lesson: keep ring, Total, then the question. The six answers cannot be trimmed per kind without naming the kind, which is the diagnosis.
- **Stuck points.** Flag versus send back hinges on whether Claude's lines match the copy. Hint: "Compare Claude's lines with the supplier's lines first." then "If Claude copied faithfully, asking again changes nothing."

### control-audit → `audit-desk.tsx` (`control-audit.ts`, `audit-room.ts`)
- **Lesson.** CCAR-P 2.2 (an uploaded document is data, not authority), 5.1 (an approval covers one exact action), 5.3 (two named signers), 5.4 (metadata-only diagnostics; deletion in every store), 5.2 (a failed lookup is not an empty one). Station = enforcement point; control map = standing policy.
- **Stage 1** (`FloorStage`). Two questions: which station do you trace it to (5), then what happens to it (1–3 moves).
- **Stage 2** (`MapStage`). 10 lines under 5 obligations, each a select of 7.
- **Stage 3** (`AuditStage`). 30 tests, 50 minutes, $1.60.
- **Room** (`audit`). A folder flies from the board to a station and its thread lights; an auditor walks station to station and stamps land (scripted). Every rule lives at one physical place.
- **Keep.** Where, then how, is the mission: keep both questions as two screens. Stage 2 fits five obligation pages of two lines.
- **Stuck points.** A fully signed write can only be let through at the Write queue. Hint: "Compare the ledger's sign-off line with this write's version, amount and payee." then "A sign-off covers only the write the signer saw."

### eval-glassware → `glassware-desk.tsx` (`eval-glassware.ts`, `glassware-room.ts`)
- **Lesson.** CCAR-P 4.1 (separate signals, not a blended score), 4.2 (code grading over three runs; a judge calibrated on human labels), 4.3 (randomised canary), 4.6 (slice stop rules), 5.5 (a small group needs its own bar), 6.3 (staff gate with an owner). Tube = eval slice; funnel = traffic split; valve = automatic halt; cables = what a metric is wired to.
- **Stage 1** (`Bench`). One question with all seven routes in four groups.
- **Stage 2** (`ProtocolStage`). 11 clauses in 5 sections, 44 options, blank. An 11-item evaluation. "Why" lists every clause that decided the miss.
- **Stage 3** (`Week`). 27 items over four days, 160 minutes, $1.00. `OldGate` runs live beside it: last month's score stays green as appeals fall.
- **Room** (`glassware`). Tubes fill, cloud and take a cap; the stream is blue (lottery), orange (hand-picked) or a trickle; cables run to the valve or to a bell. It rewires live while the protocol is written. You can see a stop rule cabled to a gauge that is not on the board.
- **Keep.** Live rewiring and `OldGate`. Each kind needs its own answer set. Some outcomes need several clauses together, so one setting per issue is too narrow: page by section.
- **Stuck points.** Hidden sums (1.9 s plus 200 ms; 44 answers × 2 minutes against 52 left). Hint: "Add what staff review adds before comparing with the limits."

### handover-binder → `handover-binder-desk.tsx` (`handover-binder.ts`, `binder-room.ts`)
- **Lesson.** CCAR-P 6.5 (a named on-call owner), 1.2 (manual fallback), 7.3 (compare identity and scopes across releases), 6.4, 1.4, 1.5 (resume at a checkpoint), 7.1, 7.2. Binder page = runbook section; incident clock = time to a person; staffed queue = fallback.
- **Stage 1** (`Afternoon`). Already close: a quoted person, a card, "What's your move?", four moves each with its minutes, result in place, no auto-advance.
- **Stage 2** (`BinderPages`). Already one page at a time: 8 pages × 4. "Hand the binder to Devon" (8 events).
- **Stage 3** (`Night`). 30 events, 60 minutes, $1.40.
- **Room** (`binder`). The clock hand sweeps the move's minutes; rim lamps run to 10 in red; residents walk in or stay at the door; Devon walks in and works each page (scripted). A one-minute auto-reply still leaves people at the door at minute 10.
- **Keep.** Least to change. Keep the minutes on each answer and the clock.
- **Stuck points.** The cheapest move is often wrong. Hint: "Who can act on this in the next ten minutes?" then "Telling people is not the same as someone owning it."

### What this group shares
- Only till, audit and binder script a person, and none drives the two residents.
- Biggest difference is what one "move" is: binder and yard are one question with a few answers; ticker has two-step frames; audit is where-then-how; glassware offers the same seven verbs for everything; the till makes you work the machine before any question exists.
- Each room was composed for a left panel. Under the bottom box, each room's framing needs a look.

## Group B: architect foundations (the older desks)

These five are chosen by the `switch (interiorPack.scene.shape)` in `components/certcity.tsx` and their rooms are wired in `lib/scene/mission-interior.ts`, not `mission-rooms.ts`. Each carries its own copy of state loading, playback and the exam offer (none uses the shared hooks in `mission-frame.tsx`). In all five, stage 2 is one route per kind and `replacedRules(pack)` already gives a "how it runs today" value.

### archive-search → `command-map-desk.tsx` (shape `map`; `command-map.ts`, `map-room.ts`)
- **Lesson.** CCAR-F 1.2 a coordinator splits work across specialist subagents and merges verified results; 1.3 subagents inherit nothing (scoped briefs and tools); 5.3 one local retry, then report results plus gaps; empty is not failed. Ward map = coverage report; pin = worker message; workers = subagents; stacks = tool scope.
- **Stage 1** (`Today`). Click a pin on a ward, read the slice card, then all six routes. A correct send-out walks a worker out for 1.7 s, then a new pin arrives.
- **Stage 2** (`Orders`). 8 selects × 6 options. Misses show "Order used: kind → route".
- **Stage 3** (`Council`). 24 slices over 72 hours, a staged crash at hour 46; Reese 20 minutes, $2.20.
- **Room** (`map`). The table map recolours per cell; two workers walk to their stacks (the only room in this group whose people act the work). It shows the finished map as the report: a red "never searched" cell beside an honest gap.
- **Keep.** Results return later; the map is a standing board; the walk-out. Panel is `data-dock="right"`, 880px.
- **Stuck points.** "brief" means both the editor's report and a worker's prompt. Assign, retry and rewrite all read as "send it out again". Hint: "Check 'Searched': which collection did this worker open?"

### central-library → `evidence-wall-desk.tsx` (shape `wall`; `evidence-wall.ts`, `wall-room.ts`)
- **Lesson.** CCAR-F 1.1 the agent loop (`stop_reason` `tool_use` against `end_turn`, `tool_result` by `tool_use_id`); 2.1 tool boundaries (a read tool, a write tool); 5.6 provenance. Catalog drawers = read tool; drafts tray = write tool; wall = what is published; thread = citation; Iris = human review.
- **Stage 1** (`Room`). Pick a caption frame, read the turn card. On a finished turn, optionally thread a figure to a record (holds, differs or elsewhere; never judged). Then 4–5 shuffled moves. A right move often brings the same visitor's next stop.
- **Stage 2** (`LoopCard`). 7 fieldsets × 5 radios, worded differently from stage 1.
- **Stage 3** (`Opening`). 26 visitors, Iris 20 minutes, $1.50.
- **Room** (`wall`). Twelve caption frames (SOURCED, NO RECORD red, WITH IRIS); a gold token flies desk → drawers or drafts → desk → wall or Iris. It shows the loop as a round trip, and read against write as two places.
- **Keep.** Threading stays in the "thing" box; one visitor through the loop.
- **Stuck points.** `stop_reason`, `tool_use_id`, "docent". Hint: "Does any record hold this number for this day? None holding, and one holding while another disagrees, are different problems."

### market-close → `market-lanes-desk.tsx` (shape `lanes`; `market-lanes.ts`, `lanes-room.ts`)
- **Lesson.** CCAR-F 4.2 examples for a boundary; 4.3 schema is shape, not correctness; 4.4 retry with the validator's message; 4.5 batches and `custom_id`; 5.1 facts from the record, not a summary; 5.5 calibrated review. Counter lane = synchronous call; overnight cart = batch; Paul's table = review capacity; docket cabinet = source of record.
- **Stage 1** (`Closing`). Pick a slip, read up to 8 fact rows and 4–5 papers, then six lanes with their costs. Paul's table fills; a clock runs on every minute; a fixed slip comes back.
- **Stage 2** (`Plan`). 7 kind cards; tap a kind, then a lane.
- **Stage 3** (`Saturday`). 30 vendors, Paul 36 minutes (9 slots), $1.60.
- **Room** (`lanes`). Six floor lanes; a paper token travels its lane; the cart stack grows; vendors queue. It shows review as finite and waiting as faces.
- **Keep.** The budget (slots, clock, cents) as the numbers line; the ledger close as the ending.
- **Stuck points.** Most reading before a first action of any desk. Hint: "Three numbers: Total Claude read, Lines add to, Total printed on the slip. Which is the odd one out?"

### migration-review → `night-desk.tsx` (shape `night`; `night.ts`, `night-room.ts`)
- **Lesson.** CCAR-F 3.4 plan mode against a direct edit; 1.6 decompose by dependency; 1.7 `--resume` against `--fork-session`; 5.4 notes that survive `/compact`, a subagent for a wide search; 3.5 test-driven refinement. Wall = the night's schedule; lane = one Claude Code session; red bar = rework.
- **Stage 1** (`Tonight`). No tray: a needle runs to the next slot and stops; the task card appears with all seven approaches. Each pick becomes a bar; rework pushes later tasks in that lane.
- **Stage 2** (`Runbook`). 8 selects × 7 options. Red bars open the line that caused them.
- **Stage 3** (`Cutover`). 24 tasks, three lanes, finish by 6 a.m., Priya 80 minutes, $6.00. One real dependency: a wrong notes rule at 1:20 costs 30 extra minutes at 2:04.
- **Room** (`night`). Three racks with LEDs; a wall screen draws the bars; an "ORDERS" shelf loses boxes. No people. It shows cost as time: a wrong approach shoves everything toward 6:00.
- **Keep.** The clock fixes the order; keep the timeline as the run line. Already `data-dock="bottom"`, the nearest to the new box.
- **Stuck points.** Plan against split; resume against branch. Hint: "A saved session is named. Add to it, or leave it exactly as it is?"

### printworks → `file-shelf-desk.tsx` (shape `shelf`; `file-shelf.ts`, `shelf-room.ts`)
- **Lesson.** CCAR-F 3.1 project against user `CLAUDE.md`; 3.3 `.claude/rules` with `paths:`; 3.2 Skills; 4.1 measurable criteria; 3.6 `claude -p` in CI; 4.6 independent review. Compartment = where an instruction lives; lamps = where it loads; Riley's drawer = the personal file.
- **Stage 1** (`Floor`). Pick a card, then six compartments. Hovering one previews "Filed here, it would load: …" across four stations, and the room's lamps light. One click files.
- **Stage 2** (`Stock`). 9 kind cards; tap a card, then a compartment, with the same preview.
- **Stage 3** (`Election`). "Riley clocks out", then 30 jobs; 50 minutes, $2.50.
- **Room** (`shelf`). Six pigeonholes; hanging lamps light every station a compartment reaches; on the night Riley's drawer reads "GONE HOME WITH RILEY". No people. It shows scope as light.
- **Keep.** Preview before commit is the teaching move: select, the room lights, then confirm. The clock-out beat could host the prediction.
- **Stuck points.** The preview needs hover; on touch a tap files at once. Hint: "Both load on the same presses. One loads when a matching file is open, the other when someone types its name. Which is this?"

### What this group shares
- The single biggest difference is what a move costs beyond right or wrong, and that is each mission's point: a result that returns later on a map, evidence threaded before deciding, a finite review table and clock, time that cascades in a fixed order, and reach previewed before filing.

---

## Synthesis: six ways a mission asks for an answer

Thirty-two missions are in play (service-envelope is not registered). The conversion keeps each one's way of answering inside the same shell (a person, the thing, one question, the answer, the result with Continue).

| Way of answering | Missions | What changes in the conversion |
|---|---|---|
| 1. A few worded answers per item (closest to the cutting table) | handover-binder, permit-hearing, applicant-protection, tenant-keys, release-yard | The shell, a person per item, the result screen, hints |
| 2. One vocabulary of 5–7 moves for every item | fleet-console, stadium-breakers, arena-engine, eval-glassware, activity-kit, notice-pilot, market-bulletin, catalog-forms, night-freight, plaza-race, archive-search, market-close, migration-review | A question per kind and a per-kind answer set drawn from the pack's own routes, the rest under "Something else". Where the fixed vocabulary is the lesson (console, breakers), trim with care |
| 3. A place: on a path, a board or a document | night-watch, room-booking, billing-audit, reference-project, printworks, market-scales, control-audit | The desk's own picker stays as the answer, inside the box; the room shows the place |
| 4. Work the thing first, then decide | supplier-ledger, enrollment-table, central-library, theatre-seats, permit-intake, proof-stream | The doing stays (ring up, lay the sheet, thread, slice, slot, hold); the question comes after it |
| 5. A set, in stage 2 | repair-counter, tenant-keys, reference-project | The board stays a board, one per page |
| 6. Cost is part of the answer | handover-binder (minutes), market-close (slots and a clock), migration-review (a timeline) | The cost stays on each answer and in the numbers line |

## What every mission is missing today

1. Nobody speaks per item in most desks.
2. The result is one line stacked above the next item; nothing follows a right move.
3. No hint before answering, anywhere.
4. Stage 2 is one long form, and it opens after a day that covers about three of eight kinds. It then asks about kinds the learner has never met.
5. Stage 2 failures name the kind of item, not the setting at fault (night-watch, permit-hearing, glassware and a few others are the exceptions).
6. Stage 3 is watched.
7. No room scripts its two residents; only the catalog room does. Map, till, audit and binder script extra people.
8. Each room was framed for a left panel.

## Where hints go (the equip plan)

- **Stage 1.** Two per kind: where to look, then the rule. The survey's suggestions above are the starting copy.
- **Stage 2.** One per setting, pointing back to the day by hand. For a kind the learner has not met, the setting shows an example item first.
- **Stage 3.** None: the guess is not scored.
- **Exam questions.** None.
- **Terms.** Glossary gaps found: "stop condition", "feedback loop", "effective date", and possibly "fixture", "on-call", "symlink".

## Suggested order

1. The five closest (way 1).
2. The thirteen with one vocabulary (way 2), which mostly need writing, not rebuilding.
3. The seven with places (way 3).
4. The six that work the thing first (way 4), plus the stage-2 boards.

---

## Rollout status

| Desk | Stage 1 | Stage 2 | Stage 3 | Hints | Checked in the browser |
|---|---|---|---|---|---|
| archive-index (cutting table) | done | done | done | done | 2026-11-28, desktop and phone |
| handover-binder | done | done | done | done | 2026-11-28, desktop only |
| night-watch | done, answered in the room | done | done | done | 2026-11-28, desktop only |
| enrollment-table (light table) | done | done | done | done | 2026-11-29 integration pass, desktop: one answer, stage-2 last-page jump |
| supplier-ledger (till) | done | done | done | done | 2026-11-29 integration pass, desktop: one answer |
| archive-search (map) | done | done | done | done | 2026-11-29, desktop and phone (mission session); integration pass one answer |
| eval-glassware (glassware) | done | done | done | done | 2026-11-29 integration pass, desktop: one answer |
| theatre-seats (seats) | done | done | done | done | 2026-11-29, headless desktop and phone (mission session); integration pass one answer |
| applicant-protection | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (stage 2 page) |
| permit-intake (tubes) | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (practice day) |
| printworks (file shelf) | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (practice day) |
| tenant-keys (key bench) | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (practice day) |
| fleet-console (mixing console) | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (practice day) |
| reference-project (fresh chat) | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (practice day) |
| release-yard | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (practice day) |
| market-close (lanes) | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (practice day) |
| control-audit | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (practice day) |
| plaza-race (review table) | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (practice day) |
| notice-pilot (scoreboard) | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (practice day) |
| migration-review (night wall) | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (practice day) |
| stadium-breakers (breaker panel) | done | done | done | done | 2026-12-06 integration pass, desktop: one answer (practice day) |
| night-watch, archive-index (above) | | | | | 2026-12-06 integration pass, desktop: one answer each |
| market-bulletin (composing bench) | done | done | done | done | 2026-12-07 integration pass, desktop: one answer (practice day) |
| catalog-forms (forms) | done | done | done | done | 2026-12-07 integration pass, desktop: one answer (practice day) |
| room-booking (booking pipeline) | done | done | done | done | 2026-12-07 integration pass, desktop: one answer (practice day) |
| permit-hearing (hearing) | done | done | done | done | 2026-12-07, desktop: practice day and debrief rows |
| arena-engine (engine room) | done | done | done | done | 2026-12-07, desktop and phone: practice day |
| billing-audit (recipe card) | done | done | done | done | 2026-12-07, desktop: practice day and stage-2 replay |
| proof-stream (ticker) | done | done | done | done | 2026-12-07, desktop: practice day |
| central-library (evidence wall) | done | done | done | done | 2026-12-07, desktop and phone: practice day |
| market-scales (scales) | done | done | done | done | 2026-12-07, desktop and phone |
| handover-binder (finished per brief) | done | done | done | done | 2026-12-07 integration pass, desktop: one answer |
| activity-kit (prep table) | done | done | done | done | 2026-12-07, desktop: stage-2 replay |
| night-freight (freight) | done | done | done | done | 2026-12-07, desktop: practice day |
| repair-counter (tool crib) | done | done | done | done | 2026-12-07, desktop: practice day |

All 32 registered desks are converted (service-envelope stays unregistered). Each pack has: exam-length questions in new settings, the December-guide crosswalk (codes and lesson links follow the learner's guide), people who act in the room, counter-variants per kind, and its own `scripts/check-<shape>.cjs`, most with a surface-cue guesser. Every mission was played in the browser and reviewed by two cold critics (a first-time learner and an exam-item author) before its fix pass; each brief's later sections record the findings and fixes.

Course-wide rules added in the final kit rounds (2026-12-06/07): the exam skill, its key rule and "what it means here" show only after the learner has handled that skill; the day's exam questions are on concepts dealt that day, one per concept, missed ones first (`proofFor`, asserted over every pack in `check-shifts.cjs`); stage-2 replays start from the old setup; the exam guide is pinned per session; `check-proof-overlap.cjs` runs in `check:city`; pre-pick speaker lines are scanned for answer leaks (scanner in the session scratch area; every pack at 0–8%).

Still open: the debrief as a pop-up; phones where plan pages scroll inside the sheet; objective lists in `role-missions.ts` that the content checks block; the Today plan still counts reading the debrief as a step.

## How a desk is converted (the recipe the binder followed)

Shared pieces, all in `components/missions/`:
- `talk-hand.tsx` — stage 1 for any pack. A desk supplies a `HandStory`: `speaker`, `question`, `answers` (or `custom` for a desk's own picker), `hints`, `rightRule`, `readings`, and `scene` (the room's state folded from the moves so far). Follow-up items (`outcome.follow`) are handled.
- `plan-layouts.tsx` — `TalkPlan` (stage 2: one setting per page; `custom` for a board, `sample` for a kind not met yet, `today` for the old setup, `words` for the desk's own labels, `onView` so the room turns to the open setting) and `TalkDay` (stage 3: a guess, the run line, the ending).
- `day-kit.ts` — `talkLayout()` (`?work=panel` keeps the old panel), `dayLines`, `limitGuesses`, `closestLimit`, `groupIssues`.
- `pack-skills.ts` — exam skills for any pack; takes an optional December crosswalk.

Answering in the room (for missions where the answer is a place; first used on the night watch):
- `room-answers.tsx` — `RoomAnswers`: markers pinned to the room's real objects, the same places as a row in the box, and a confirm strip. The story sets `inRoom: true`, so the box steps to the bottom left and the room stays whole. A `flag` marks where something comes in. `watch` on the story adds "Watch the plan…" to the result screen.
- The room exports its points (`watchPoint` in `watch-room.ts`) and returns `focus` and `zoom`, so the camera comes in on the thing the markers sit on.
- Stage 2 settings made of several small choices use `Fields`, `Choices` and `Toggles` from `plan-layouts.tsx`, one guard per page.
- Per room, check at 1440×900 that no marker overlaps another, sits under the box, or leaves the screen (the night watch needed its labels offset by hand).

Per desk:
0a. Three things to look at, in order: what's happening (one sentence from a person, small), the evidence (the one large thing, with at most two facts under it and the rest behind "More details"), and the choice (one bold question, then the options). No orientation paragraph on the work screen. Count the words before showing it.
0. Convert the words, not only the layout (the night watch failed this first time). A person at the place says what is happening; the raw request sits in the box, labelled as what it is; `HandStory.intro` says what you're doing; every option says what it does first, with the real term after it is picked. Read the first work screen cold.
1. Write the question for each kind in the words of the real work, never naming the move.
2. Choose the answers per kind from the pack's own routes (3–4), keeping what the survey says is the point (a cost on each answer, a fixed vocabulary, a place).
3. Write two hints per kind (where to look, then the rule) and the rule said after a right move.
4. Fold the desk's scene from the list of moves so far.
5. Map stage 2 onto settings; write the blame for a failure (which setting did it).
6. Give stage 3 its words, its headline against the old system, and the guess.
7. Set `data-dock="talk"` on the section and switch on `talkLayout()`.
8. Play all three stages at 1440×900: no screen should scroll.

### Recipe addition (2026-11-28, third night-watch correction: "something doesn't feel right")

Cutting words did not fix the night watch, because the options were the problem. Before converting a place-based desk, check these four things:

1. **The answers are about this request.** Three answers to a question about the thing in front of the learner ("Should the repair server do it?"), each a pack route with its own consequence. Never the mission's full list of safeguards on every item: the learner has not been taught the list, and most of it is plainly about something else.
2. **The person says what is about to happen.** Who or what is acting, on what, and that it is about to. "Claude is reading it" left "Should this go ahead?" with no "this".
3. **Nothing is shown twice.** The answers live in the box. The room marks where each way of stopping would act (`RoomChoices` in `components/missions/room-answers.tsx`: labels, not controls) and where the request comes in.
4. **Results use the answers' words.** If the answer says "Claude's cancel tool", the result does not say "the intake session's allowlist".

`RoomAnswers` (pick a place, then confirm) is kept for stages where the places have already been taught.
