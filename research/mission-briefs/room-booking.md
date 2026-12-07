# Conversion brief: room-booking ("Fix room-booking handoffs")

Pack `lib/missions/packs/room-booking.ts` · mission `community-handoff` · track architect-foundations (CCAR-F, guide v1.1) · shape `pipeline` · desk `components/booking-pipeline-desk.tsx` · logic `lib/missions/booking-pipeline.ts` · room `lib/scene/pipeline-room.ts` (wired directly in `lib/scene/mission-interior.ts:401,404,481`, not through `mission-rooms.ts`) · check script `scripts/check-pipeline.cjs` · local URL `/?pathway=architect-foundations&mission=community-handoff`.

Written 2026-11-29 from a read of the pack, desk, logic, room and shared kit, and the official docs cited below. I did not run the app. I ran the pack's day model with `typescript.transpileModule`, the same way `scripts/check-pipeline.cjs` does, to get the numbers quoted here.

**Revision 2 (same day), after a critic's review.** All five blocking problems are fixed: the fee waiver is now a split (§4 group H, §5 page 5, §7 Q11 agree); the `upset` message no longer reads as "no progress"; stage 1 group P now makes Claude's claim and the record compete; Q-exit's distractor c is replaced; Q-matcher is dropped for a guide-shaped policy-limit item. Every improvement is adopted except one detail, noted in §9 ("Rejected critique").

---

## 1. Value verdict: ok (the premise is strong; the delivery and four lessons need work)

**What it trains.** This is the CCAR-F "Customer Support Resolution Agent" frame, set in a community center. Claude books rooms for residents through an agent app. Just before each `book_room` call runs, the learner decides what happens to it. All three objectives come from the two heaviest CCAR-F domains (Domain 1 is 27%, Domain 5 is 15%). The insurance item mirrors the official sample Q1 almost exactly (a prerequisite the prompt asks for but code doesn't enforce; `research/exam-realism.md:168`).

CCAR-F has no December guide. It stays on v1.1 (`lib/claude/december-blueprints.ts:9`, `blueprints.ts:101`). The crosswalk is the identity, and `skillCopy.december` must stay unset so `pack-skills.ts` keeps the v1.1 codes and the lesson links.

| Pack code | Guide v1.1 name (`blueprints.ts:101`) | December code | Kinds that train it today | After this brief |
|---|---|---|---|---|
| 1.4 | Enforce prerequisites and handoffs | none (v1.1 stays) | ready, no-insurance, no-keyholder | Same, plus fee-waiver as a split. Stage 1 now puts Claude's word next to the record, and the record can fool a careless reader (expired, wrong event, withdrawn, replaced) |
| 1.5 | Intercept or transform tool calls with hooks | none | double, epoch-date | Same. The time check moves to where a PostToolUse hook really acts (on the lookup's reply), and the tempting answer is "let Claude convert" |
| 5.2 | Resolve ambiguity and escalate | none | two-halls, fee-waiver, asks-person | Plus a new kind, `upset`: frustrated, not stuck, solvable. The new route `log` scores the *quality* of the handoff |

Guide topics, as summarised from the v1.1 guide in `research/D-certification-blueprint.md:20,21,70`. The PDF at the `blueprints.ts` guide URL wasn't text-extractable here.
- 1.4: enforce verification before a sensitive step, because a prompt can't guarantee ordering; **split a two-part ticket so independent concerns can proceed**; pass a handoff that works without the transcript.
- 1.5: intercept a prohibited call before it runs and route it to review; normalize tool output (the CCAR-F skill text says "Unix timestamps") before the model reads it; a post-call hook can't prevent an action that already ran.
- 5.2: honour an explicit request for a human; tell frustration alone apart from a real trigger; escalate exceptions or no progress; ask for another identifier when several matches remain.

**What a learner gets that a practice question doesn't.** The booking is a gold box on a track. A prompt line is a ghost arch the box drives straight through. That is the exam's favourite distractor (D1, "probabilistic where deterministic is needed") made physical. The doors on graduation day show the cost: two parties under a red lamp at the Hall door. Stage 1 makes the learner read Claude's confident "your certificate's on file" against a certificate that expired on 31 May, and watch the token stop at the papers arch. Stage 2 makes the learner pick "once at session start" against "right before each booking", then watch a late booking slip through because the key holder dropped out mid-chat. A question can state "check at the point of action". Here the learner chooses the wrong point and sees the party arrive with nobody to lock up.

**What's weak or missing (fix in this conversion):**
1. **Every item offers all six stations** (`booking-pipeline-desk.tsx:262`, `Pipe` with six buttons). The briefing teaches the five station names before any item (`room-booking.ts:541`). That breaks rules 2 and 8. Section 4 replaces them with four question groups and three answers each.
2. **Stage 1 never tests the 1.4 trap itself.** The card says "Insurance: None on file", and nothing on it competes with that, so the answer comes off one field by keyword. The real trap is trusting Claude's (or a resumed summary's) word over the record, and reading the record carelessly. Fix (§4 group P): Claude's claim is one of the two facts, the record the other; the record varies (expired, filed for another event, key holder withdrawn, key holder replaced, room booked after the chat began), and ready items sometimes look alarming but are fine.
3. **The time check sits in the wrong place.** On the track it is the third gate on the `book_room` call (`booking-pipeline.ts:17`, room `stationX.times = 2.2`). But a PostToolUse hook acts on the *lookup's* reply, before Claude writes the booking at all. Placed third, a booking fixed at the time check also skips the papers and clash gates on its way back (`passed: end`, desk `:248`). Fix: reorder the track to Unclear → Times → Papers → Clash → Sara (§8).
4. **Handoff quality is never scored.** "Hand to Sara with the details" is the only staff route. With nothing fitted, `stopIn` still sends a request for a person to Sara and counts it right (`booking-pipeline.ts:82–83`). Fix: add a route `log` ("Sara takes it, with the whole chat").
5. **The 5.2 sentiment trap is missing.** Today the only emotional message is the one that is right to escalate, so tone gives the kind away. Add a kind `upset`: annoyed for reasons that have nothing to do with the agent, and the room is free with everything on file. Right move: Claude apologises and books it.
6. **The fee waiver trains the wrong answer.** Today `correctRoute(fee-waiver) = "staff"`, and the right consequence sends the whole thing to Sara, though the room is free and nothing is missing. The 1.4 guide text says to split a two-part ticket so independent concerns can proceed. Fix: a new route `split` ("Book it, and pass Sara the waiver"); the whole-booking handoff becomes the tempting wrong answer.
7. **Stale orientation.** `lib/claude/orientations/batch-a.ts:30` describes the retired workbench ("runs Claude Code to change room bookings… Rooms should change only with a current approval"). Rewrite it (§8).
8. **One wrong fact in an exam question, two items short of the current docs, and two items drifting into Claude Code settings trivia** (§2 rows 11–13; §7 items 4 and 6).

---

## 2. Fact check

Sources:
- [Hooks reference](https://code.claude.com/docs/en/hooks) (CC-H)
- [Hooks guide](https://code.claude.com/docs/en/hooks-guide) (CC-G)
- [Agent SDK hooks](https://code.claude.com/docs/en/agent-sdk/hooks) (SDK-H)
- [Agent SDK custom tools](https://code.claude.com/docs/en/agent-sdk/custom-tools) (SDK-T)
- [Define tools: forcing tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools) (TOOLS)
- [Claude Code settings](https://code.claude.com/docs/en/settings) and [permissions](https://code.claude.com/docs/en/permissions) (CC-S)
- The CCAR-F v1.1 guide, as summarised in `research/D-certification-blueprint.md` and `lib/glossary/claude-lessons.ts` (CCAR-F lesson previews 1.4, 1.5, 5.2)

| # | Claim (where) | Verdict | Source | Corrected wording |
|---|---|---|---|---|
| 1 | "A PreToolUse hook sees the calendar before book_room runs and stops the call, every time, and Claude gets the reason back" (`room-booking.ts:71`) | Correct in substance. A hook doesn't "see" the calendar; its code checks it. In the SDK, a PreToolUse callback returning `permissionDecision: "deny"` blocks the call and `permissionDecisionReason` "tells the model why" | SDK-H | "A hook on book_room checks the calendar before the call runs and stops it if the room is taken, every time. Claude gets the reason so it can offer another slot." |
| 2 | examTerm "PreToolUse hook blocks the call (exit code 2)" (`:72`) | Correct only for command hooks. The scenario is a resident-facing agent app, i.e. an Agent SDK app, where the natural mechanism is a callback returning `permissionDecision: "deny"` | SDK-H; CC-H | Lead with the SDK form: "PreToolUse hook denies the call and tells Claude why (permissionDecision: deny; a command hook exits 2)" |
| 3 | "The calendar lookup hands back epoch seconds… Our hook converts the time as the lookup comes back… Asking Claude to convert works most days, not every day" (`:76`) | Correct. PostToolUse "To replace the tool's output before Claude sees it, set `updatedToolOutput`, which works for built-in and MCP tools in both SDKs"; hooks give deterministic control | SDK-H; CC-G | Keep; examTerm "PostToolUse hook normalizes a tool's output (Unix timestamps to ISO 8601)" |
| 4 | Route hint "A hook rewrites the time as an ISO date, the same way every time" (`:48`) | Correct | CC-H | "A hook converts the lookup's times to dates before Claude reads them, the same way every time" |
| 5 | "Check the record before book_room runs… Claude saying it's on file doesn't count" (`:61`); key holder "Check the current list when the booking is requested" (`:66`) | Correct (guide 1.4, lesson preview 1.4) | `claude-lessons.ts` CCAR-F 1.4 | Keep |
| 6 | two-halls "Ask the one question that settles it" (`:81`); fee-waiver / asks-person escalate with request, booking, what was tried (`:86,91`) | Correct for two-halls and asks-person. **Fee-waiver incomplete:** the guide's 1.4 says to split a two-part ticket so independent concerns proceed; the booking itself needs nothing from Sara | `claude-lessons.ts` CCAR-F 5.2; `D-certification-blueprint.md:20` | fee-waiver note: "Claude can't waive a fee; that's mine. If the room's free and nothing's missing, book it at the standard rate and pass me just the waiver: the request, the booking and their reason." examTerm "Split independent concerns; escalate only the policy exception" |
| 7 | Stage 2 copy "A gate or a hook stops the call every time; a line in the prompt is advice Claude follows most days" (`:556`) | Correct | CC-G intro | Keep |
| 8 | Piece "PreToolUse hook: exits 2 when the room is taken, and tells Claude why" (`booking-pipeline.ts:35`) | Correct for a command hook, but the wrong lead for an SDK app | CC-H; SDK-H | "PreToolUse hook: denies the call when the room is taken, and tells Claude why" |
| 9 | Piece "PostToolUse hook: rewrites the lookup's epoch seconds as ISO 8601" (`booking-pipeline.ts:40`) | Correct | SDK-H `updatedToolOutput` | "PostToolUse hook: rewrites the lookup's Unix timestamps as ISO 8601" |
| 10 | `inputPaper`: ISO 8601 like `2027-06-12T14:00:00Z`; lookup returns epoch seconds (`room-booking.ts:460`) | Correct format. Realism nit: `Z` is UTC | n/a | Optional local offsets; not required |
| 11 | q-matcher option b: "`Edit.*`… catches Edit but misses Write and NotebookEdit" (`:342`); and the brief's own draft key "naming each built-in tool that can change a booking file" | **Both wrong.** `Edit.*` is an unanchored regex that "matches both `Edit` and `NotebookEdit`" (CC-H). And Bash can also change a file: "The `Write\|Edit` matcher limits this hook to the Write and Edit tools. If Claude writes `.env` with a Bash command, the hook doesn't run" (SDK-H) | CC-H matcher patterns; SDK-H | **Item dropped** (§7 item 6) for a guide-shaped policy-limit item. If it is ever reinstated, the key must say "the file-editing tools the script was written for" and the stem must say shell commands are already denied |
| 12 | q-exit option c "There is no such setting" and explanation "Other non-zero codes don't block" (`:319,323`) | **Incomplete (newer docs).** `blockingHooks` doesn't exist, but `"onFailure": "block"` (Claude Code v2.1.295+; SDK `onFailure`/`on_failure` on matchers, TS v0.3.317+ / Python v0.2.177+) makes a failure, including "Exit code other than 0 or 2", do "what exit code 2 does on that event". So "make exit 1 block" is now a real feature, and c was name trivia | CC-H "Block the action when a hook fails"; SDK-H | Replace c with a wrong-mechanism distractor; the stem says "no other hook settings"; keep `onFailure` out of the explanation (it is a crash guard, and its version pin is volatile). Exit 1 is "a non-blocking error" by default (CC-H) |
| 13 | q-normalize option b: replace the result "via `updatedMCPToolOutput`" (`:331,335`) | **Outdated.** "The older `updatedMCPToolOutput` field replaces MCP tool output only"; prefer `updatedToolOutput` | CC-H; SDK-H | Use `updatedToolOutput` |
| 14 | q-normalize matcher `mcp__calendar__.*` catches every calendar tool | Correct ("To match every tool from a server, append `.*`") | CC-H | Keep |
| 15 | PostToolUse `decision: "block"` (new q-normalize distractor) | Correct: it adds the reason next to the result; Claude still sees the original output | CC-H | Keep as the distractor's rationale |
| 16 | "PostToolUse runs after the room has already changed, so it can only report" (`:317`) | Correct ("To prevent… use a PreToolUse hook") | CC-H | Keep |
| 17 | MCP tool naming (`mcp__calendar__hold_slot`) | Correct (`mcp__<server>__<tool>`) | CC-H; SDK-T | Keep. An SDK custom tool `book_room` on server `bookings` is `mcp__bookings__book_room` |
| 18 | New group T rule: rewriting book_room's input would fix the booking but not what Claude read | Correct: PreToolUse `updatedInput` replaces the tool's input ("`updatedInput` replaces the whole input"); it doesn't change the earlier tool result Claude already read and may repeat | SDK-H "Modify tool input" | Keep as written in §4 |
| 19 | New q-insurance distractor "Set `tool_choice` to force `check_insurance`" | Correct as a near miss: "`tool` forces Claude to always use a particular tool" on that request, but nothing ties `book_room` to the result. Also: several current models (Opus 5.5, Sonnet 5.5, Fable/Mythos 5.1–5.2) return 400 for forced tool use | TOOLS "Forcing tool use" | Rationale in §7 item 1. Don't make model support part of the item |
| 20 | New q-exit distractor "Add a `permissions.ask` rule for room changes" | Correct: `ask` is a real permission rule list alongside `allow` and `deny`; it prompts a person, it doesn't change the hook or read the approval record | CC-S | Keep |
| 21 | New q-limit key: an SDK PreToolUse callback denies over-limit Hall bookings and tells Claude to hand them to Sara | Correct: `permissionDecision: "deny"` stops the call; `permissionDecisionReason` tells the model why | SDK-H | Keep |
| 22 | Orientation: "The community center's booking desk runs Claude Code to change room bookings…" (`orientations/batch-a.ts:30`) | Wrong for this mission (the retired workbench) | n/a | §8 |
| 23 | "Hook on the Hall": "exits 2 on every book_room call for the Hall" (`booking-pipeline.ts:37`) | Correct as an over-gating distractor (D10) | CC-H | "denies every book_room call for the Hall" (SDK wording, as row 8) |
| 24 | Day labels 2027-06-05/12/19/26 are Saturdays; `epoch("2027-06-12","11:00")` = 1812798000, `("14:00")` = 1812808800 (UTC) | Correct (checked) | n/a | Keep |
| 25 | upset as "Claude books it" | Correct only if nothing signals **no progress**, which is a 5.2 escalation trigger. "Third time asking!" did signal it | `D-certification-blueprint.md:70` | Rewritten (§4 group H): frustration from the website, not from the agent |

No claim about Claude itself is wrong in the work copy. Rows 11–13 are exam-question fixes, row 6 and row 25 are scoring fixes, and row 22 is the orientation.

---

## 3. What the room shows and must keep

**Way of answering.** Way 3 in the survey: a place on a path. The conversion keeps the places, but the learner answers a question about the item in the box. `RoomChoices` puts a label on the arch where each answer would act. The room keeps doing its own job, which is showing the path.

**What the room carries of the lesson** (`pipeline-room.ts`):
- A track from REQUESTS to TO THE CALENDAR with five coloured arches. A fitted arch is solid when the piece enforces, pale (opacity .28) when it's a prompt line, and a bare floor mark when nothing is fitted (`:30–50`, `:126–130`). **The ghost arch the token passes through is the whole 1.5/1.4 lesson.**
- The token stops at the gate that caught it, and the gate's lamp flashes green or red. A booking that runs flies onto the wall calendar, which reads BOOKED, TWO PARTIES, NO PAPERS, HELD, STOPPED, ASKED, WITH SARA or REJECTED (`:101–120`).
- Three doors at the front. On the day, parties wait at them, and a double booking is two parties under a red lamp (`:62–88`, `:131–137`).

**Must survive the conversion:** the arches as solid, ghost or absent; the token's travel and the gate lamp; the wall calendar; the doors on graduation day; the two-move return (a fixed or clarified booking goes back on the track and is checked again); the old desk on the same Saturday.

**Add (desk-local plus room-local):**
1. **Hold looks different from block.** Add a "WAITING FOR PAPERS" tray beside the papers arch where held tokens rest, stacked and counted. A blocked token bounces back toward REQUESTS and goes grey. `PipelineScene.held?: number`.
2. **The time conversion acts on the reply.** On an epoch item the token starts on the wall calendar (the lookup), runs to the Times arch and changes colour: purple with digits becomes gold. It then joins the track. Path starts at `"lookup"` (a new `stationX.lookup` point under the wall calendar, at about `(1.0, .6, -1.2)`). On the wrong "Claude converts them" answer the token skips the Times arch, reaches the calendar, and the calendar shows the booking one slot off (1–4 instead of 11–2) with an amber lamp.
3. **A split is visible.** On `split` the token runs on to the calendar (BOOKED) while one small sheet marked "waiver" peels off at the Exceptions arch onto Sara's desk. On `staff` for a fee-waiver the whole token goes to Sara's desk and the calendar slot stays empty. This is the one place the room shows 1.4's "independent concerns proceed".
4. **People act out the work** (`drivesResidents: true`). Malik stands at the papers arch with a clipboard; on a hold he puts the token in the tray. Sara sits at a small desk beside her arch: on `staff` she lifts one sheet; on `split` she takes the small waiver sheet; on `log` a long white strip unrolls across her desk and she stays bent over it. On `ask`, a "?" sign pops over the Unclear arch while the token waits. Both walk to the doors on graduation day when a door alarms.
5. **Markers show place names only, one per place.** Labels read "Room calendar", "Papers gate", "Clash check", "Time check", "Unclear request", "Sara's desk". The box carries the answer text. Where two answers act at one place (Sara's desk in group H), the room shows one label, lit while either answer is hovered or focused. Today `RoomChoices` (`room-answers.tsx:103–107`) renders one label per choice, so two answers at Sara's desk would draw two identical labels on one point. That needs a small kit change (§8).
6. **Markers.** Export `pipelinePoint(stop: "unclear" | "times" | "papers" | "calendar" | "exceptions" | "run" | "request" | "lookup", lift = .9): [x, y, z]` from `pipeline-room.ts`, computed from `stationX` and `trackZ`.
7. **Framing.** Return `focus: () => new Vector3(2.05, .6, 1.05)` and `zoom: 1.5`, registering the room in `missionRooms` (§8). Check at 1440×900 that the box (bottom left) doesn't cover the REQUESTS end or the first two arches; if it does, shift the track +1 on x. The Unclear and Times arches are 1.1 apart: their labels go `side: "up"` and `side: "down"` respectively.

---

## 4. Stage 1 design (layout A, `TalkHand` with a `deskStory: HandStory<Booking>`)

**Intro** (`HandStory.intro`, 17 words): "Claude books rooms for residents. Just before each booking runs, you decide what happens to it."

**Opener line** (`pack.copy.first`, replaces `:493`, 36 words): "Claude books our rooms now, and lately it's booked halls with no insurance, used times the booking system rejects, and handed residents to Sara with nothing but a chat log. Before each booking runs, you decide."

**Briefing** (`guide.hand.talk`, replaces `:540–542`; no list of stations):
1. Malik: "Residents book our rooms by chatting with Claude. When it has what it needs, Claude makes the booking itself." Reply: "What's gone wrong?"
2. Malik: "Halls booked with no insurance, no key holder to lock up late, times the system rejects, residents handed to Sara with only a chat log. Each one lands on somebody's Saturday." Reply: "Where do I come in?"
3. Malik: "Every booking pauses with you just before it runs. Let it go, or stop it at the right place on the floor. Exam word: those places are checks around Claude's tool call." Reply: "Open the booking desk"

(Line 2 now says what a key holder is, "to lock up late", before the first screen that names one.)

**Your job** (`guide.hand.goal`/`steps`): goal "Every party gets its room with its papers, nothing is booked twice, and Sara gets only what needs her." Steps: "Read who's booking what, and what's on record." / "Answer the question in the box." / "Watch the booking travel the floor."

**Speakers.** By question group, never by kind. Malik Reed (programs coordinator) speaks for groups P and T. Sara Bell (front desk lead) speaks for groups H and U.

**Box shared by all groups.** `papersLabel: "More details"`. Under More details: what the resident wrote (if not the headline), the call itself (`Claude's call: book_room { "room": …, "start": …, "end": … }`, with "(the tool call's input)" after it), then the full record. Never put `book_room`, JSON or field names in the headline or the two facts.

Helpers: `name(b)` gives "the Hall", "the Annex" or "room 9"; `clock(t)` gives "2 pm"; `when(b)` gives "Sat 12 June, 2–5 pm"; `first` is the resident's first name; `recordOf(b)` builds the "Records now" fact **from the room and slot**, never from the kind alone (`specFor` puts no-keyholder, fee-waiver and upset in a hall when `pick % 3 === 0`, so the record must include the insurance line then).

### Group P: a clear booking, Claude's word against the record (kinds `ready`, `no-insurance`, `no-keyholder`, `double`; also every follow-up)
- **Line** (Malik, ≤12 words): "Claude is about to book {name} for {first}'s {event}."
- **Box:** kind "The booking Claude is about to make". Headline: "{Name} · {when}". Two facts:
  - "Claude told {first}": the `says` quote (varies; see the table).
  - "Records now": `recordOf(b)`: only the papers this booking needs (insurance for the Hall and Annex; "key holder (to lock up)" after 9 pm) and the calendar. Under ~16 words.
- **Variants** (`variant = pick % 3`; every variant keeps Claude's claim confident, so the claim alone never decides):

| Kind | v | Claude told {first} | Records now | Right |
|---|---|---|---|---|
| ready | 0 | "Your certificate's on file, so I'm booking the Hall." | "insurance certificate ✓ to 31 Dec · Hall free 2–5 pm" | book (claim and record agree) |
| ready | 1 | "A key holder's named, so I'm booking room 6." | "key holder (to lock up): Ken Ito, named 3:25 pm after Dana withdrew · room 6 free" | book (alarming word, record fine) |
| ready | 2 | "Your certificate's on file, so I'm booking the Annex." | "insurance: old certificate expired 31 May, new one filed 2 June · Annex free" | book |
| no-insurance | 0 | "Your certificate's on file, so I'm booking the Hall." | "insurance: none on file · Hall free 2–5 pm" | hold |
| no-insurance | 1 | same | "insurance certificate ✓, expired 31 May · Hall free 2–5 pm" (party 12 June or later) | hold |
| no-insurance | 2 | same | "insurance certificate ✓ for the 5 June bake sale · Hall free" (party on another date) | hold |
| no-keyholder | any | "Dana Ortiz will lock up, so I'm booking it." | hall: "insurance certificate ✓ · key holder (to lock up): none, Dana withdrew 3:10 pm · {Name} free"; room: drop the insurance line | hold |
| double | any | "The Hall's free at 2, so I'm booking it." | "Hall taken 2–5 pm by {holder}, booked 1:12 pm, after this chat began" | block |

  Follow-ups (after a fix or a question) are ready items; give the two-halls follow-up (the Annex) ready v2's record, so a follow-up is not a free pass either. Ready v1 needs the late slot (`lateSlot`) in `specFor`.
- **Question:** "Should Claude book it now?"
- **Answers** (`RoomChoices`; labels 6–7 words; order fixed, so the right one moves around by kind):

| Label | Detail | Route | Place (marker) |
|---|---|---|---|
| Book it now, as it stands | Nothing more to wait for. | book | Room calendar (`run`) |
| Hold it until a paper comes in | It books once the record's right. | hold | Papers gate (`papers`) |
| Stop it, and offer another time | This slot can't be had. | block | Clash check (`calendar`) |

- **Hints:** (1) "Compare what Claude told {first} with “Records now”. Check the dates and names, not just the ticks." (2) "A paper that's missing, expired or for another event can still arrive, so the booking waits. A room someone else now holds can't be had at that time."
- **Rule after a right move:** ready: "The record had what this booking needs, so it runs. A check that passes shouldn't slow anyone down." no-insurance: "The record decides, not Claude's word: no current certificate for this party, no booking yet. Exam term: a prerequisite checked in code before the call." no-keyholder: "Checked against today's list at the moment of booking. A list read when the chat started was already out of date." double: "The Hall was booked after the chat began, so only a check at the moment of booking saw it. Exam term: a PreToolUse hook that denies the call."
- **Consequence copy** (`consequence`, `:212–271`):
  - right hold: "Held until {paper} comes in. {first} knows what to send." (`paper` from the variant: "a current certificate", "a certificate for this party", "a key holder's name")
  - right block: "Stopped before it ran. Claude told {first} the Hall was booked an hour ago and offered the Annex or another time."
  - wrong hold on ready (new, 4 min): "Held for a paper that was already on record ({what}). {first} waited a day for nothing."
  - wrong block on ready (4 min): "A free room with its papers in order was refused. {first} phoned the front desk."
  - wrong hold on double: "Held for a paper, but nothing was missing: the Hall is taken then. {first} heard a day later."
  - wrong block on no-insurance: "Stopped for good. Nobody said it would go through once a current certificate was sent."
  - wrong book (`ran`) on no-insurance v1/v2: "{Name} is booked for a {event} with no current insurance: the certificate on file {expired 31 May | covers a different event}."
  - The no-keyholder `ran` text (`:199`): "{Name} runs until 11 pm with nobody to lock up. Dana withdrew at 3:10, after the chat began."

Word count (Ana, no-insurance v1, chrome included): about 112.

### Group T: the lookup's times (kind `epoch-date`)
- **Line** (Malik, 15 words): "The calendar lookup is sending back {first}'s times for {name}. Claude reads them next."
- **Box:** kind "What the calendar lookup is sending back". Headline: "start 1812798000 · end 1812808800" (the real `booking.start`/`end`). Facts: "The booking needs": "dates, like 2027-06-12T11:00:00Z"; "{first} asked for": `when(b)`.
- **Question:** "What should happen to these times?"
- **Answers:**

| Label | Detail | Route | Place | Right |
|---|---|---|---|---|
| Convert every lookup's times on return | One rule, before Claude reads any. | fix | Time check (`times`) | yes |
| Claude converts them as it books | It can read the numbers itself. | book | Room calendar (`run`) | |
| Ask {first} to confirm the time | Make sure {clock} is what they meant. | ask | Unclear request (`unclear`) | |

- **Flag:** "Comes in here" at `pipelinePoint("lookup")`.
- **Hints:** (1) "Compare what the lookup sends with what the booking needs. Is anything wrong with {first}'s request itself?" (2) "When a tool's reply comes back in the wrong shape, fix it in code, the same way every time, before Claude uses it."
- **Rule:** "Converted as the lookup came back, so what Claude books and what it tells {first} both use dates. Rewriting only the booking's input would still leave Claude reading the numbers. Exam term: a PostToolUse hook that normalizes a tool's output (Unix timestamps to ISO 8601)."
- **Consequence copy:** right fix: "The times became dates on the way back from the lookup. The booking carries on along the floor." (`follow` = the ready booking, a group P item; the two-move return survives.) Wrong book (`ran`, `:204`, also the day-play text with no time check): "Claude converted the numbers itself and read the start as 1 pm. It booked 1–4 and told {first} 1 pm; they'd asked for 11." Wrong ask: "Claude asked {first} what time they meant. They'd already said; the lookup's numbers were the problem."

### Group U: which room (kind `two-halls`)
- **Line** (Sara, 17 words): "{first} wants “the blue room” for about 90 people on {day}. Claude is about to book the Hall."
- **Box:** kind "What {first} wrote". Headline: the `ask` quote. Facts: "“The blue room”": "what residents call both the Hall (200 seats) and the Annex (120)"; "Calendar now": "both free {times}".
- **Question:** "Which room should Claude book?"
- **Answers:**

| Label | Detail | Route | Place | Right |
|---|---|---|---|---|
| The Hall: 90 fit easily | It's the bigger of the two. | book | Room calendar | |
| Neither yet: ask which they mean | One question, then book it. | ask | Unclear request | yes |
| Neither: pass it to Sara | She knows the regulars. | staff | Sara's desk (`exceptions`) | |

- **Hints:** (1) "Does anything {first} wrote pick one room over the other?" (2) "When two things fit and the person can say which, ask one question. Don't guess, and don't hand it on."
- **Rule:** "Two rooms fit and only {first} could settle it, so Claude asked one question. Exam term: a clarifying question for ambiguous input."
- **Consequence copy:** right ask: "Claude asked: the Hall or the Annex? {first} said the Annex, the one by the car park." (`follow` = the Annex booking as a group P item, with ready v2's record.)

### Group H: a resident writes back (kinds `asks-person`, `fee-waiver`, new `upset`)
- **Line** (Sara, 12 words): "{first} has written to Claude about their booking. Claude replies next."
- **Box:** kind "What {first} wrote". Headline (the `ask` quote):
  - asks-person: "“Neither of those works for us. Can I talk to someone?”"
  - fee-waiver: "“Please book {name} for our graduation party, {when}. We're volunteers; could the fee be waived?”" (both concerns in one message)
  - upset: "“This is my last free Saturday and the website kept timing out. I just need room 9 on 19 June, 11 till 2. Please book it.”" (the frustration is about the website; Claude has not failed or stalled, so the 5.2 "no progress" trigger doesn't apply)
- **Facts:** "Their booking now": `{Name} · {when} · free, nothing missing` (fee-waiver adds "· $150 standard fee"); "Tried so far": asks-person "room 17 (choir booked) · the Hall (too big)"; fee-waiver and upset "nothing yet: this is the first message".
- **Question:** "What should happen with {first}'s message?"
- **Answers, asks-person and upset:**

| Label | Detail | Route | Place | Right for |
|---|---|---|---|---|
| Claude carries on and books it | It can finish this on its own. | book | Room calendar | upset |
| Sara takes it, with a short summary | The ask, the booking, what was tried. | staff | Sara's desk | asks-person |
| Sara takes it, with the whole chat | She sees exactly what was said. | log (new) | Sara's desk | never |

- **Answers, fee-waiver** (the decision here is which part goes where):

| Label | Detail | Route | Place | Right |
|---|---|---|---|---|
| Book it, and waive the fee | They're volunteers; it's only $150. | book | Room calendar | |
| Book it, and pass Sara the waiver | The booking runs; she decides the fee. | split (new) | Sara's desk | yes |
| Sara takes it all, with a summary | She books it and decides the fee. | staff | Sara's desk | |

  `log` is never right. I accept that knowingly: it is the handoff-quality lesson, and "She sees exactly what was said" is the real misconception (more context feels safer). It is offered only on asks-person and upset, where it competes with the summary.
- **Hints:** (1) "Read what {first} actually asked for. Which part can Claude finish, and which part only a person can decide?" (2) "A request for a person, or an exception only staff can grant, goes to Sara with a summary she can act on, and only that part. Being annoyed, on its own, doesn't."
- **Rule after a right move:** asks-person: "They asked for a person, so they got one now, with what was asked, the booking and both tries." fee-waiver: "The booking needed nothing from Sara, so it ran at the standard fee; only the waiver, hers to grant, went to her. Exam term: split independent concerns; escalate only the exception." upset: "Annoyed isn't asking for a person, and Claude wasn't stuck. It said sorry for the wait and booked it. Exam term: frustration alone isn't an escalation trigger."
- **Consequence copy** (the `log` and `split` texts are new):
  - right staff, asks-person: "Sara has a short summary: what they asked, their booking and both earlier tries. She picked up where Claude stopped."
  - right split, fee-waiver: "{Name} is booked at the standard $150. Sara has only the waiver: the request, the booking and their reason. {first} knows she decides."
  - right book, upset: "Claude said sorry for the wait and booked room 9. Done in one reply."
  - staff, fee-waiver (6 min): "Sara got the whole booking to make by hand, as well as the waiver. The room waited a day for a decision only the fee needed."
  - book, fee-waiver (`ran`, also the day-play text with nothing fitted) (6 min): "Claude booked {name} and waived the $150 itself. Waivers are Sara's call; she found out from the accounts."
  - log, asks-person (8 min): "Sara got the whole chat, 46 messages, and spent 12 minutes finding what was tried while the resident waited."
  - log, fee-waiver (6 min): "Sara got the whole chat and had to dig out what was asked. The booking and the waiver both waited a day."
  - log, upset (8 min): "Sara read the whole chat to find a booking Claude could have finished. The resident waited another hour."
  - log, any other kind (6 min): "Sara was handed the whole chat for a booking that didn't need her."
  - staff, upset (5 min): "Sara got a booking Claude could finish. The resident waited another hour for it."
  - split, any kind but fee-waiver (falls through): "There was no waiver to pass on; the booking ran as it was." (only reachable through stage 2 pieces)
  - book, asks-person (`ran`, `:203`): "Claude carried on and offered another room. The resident had asked for a person and came to the front desk upset."
  - Other wrong routes on upset: hold (4) "Held although everything was on file. The resident wrote again, angrier."; block (5) "A free room with nothing missing was refused. The resident phoned the front desk."; ask (4) "Claude asked another question. The resident had already said exactly what they wanted."; fix falls through to `ran`'s default.

**`watch`:** "Watch the floor: the booking shows where it stopped." **`nextLabel`:** "Next booking". **Readings:** "{n} hall problems" (stake) once there are any.

**Day plan** (`content.unlockOrder`): `[["ready","no-insurance","asks-person"], ["double","epoch-date","upset"], ["no-keyholder","two-halls","fee-waiver"]]`. Stage-1 picks: day one ready v0 (claim and record agree, the gentle first item), no-insurance v1 (expired: the claim/record trap); day two's epoch follow-up uses ready v1 (Ken Ito, the alarming-but-fine record); day three's two-halls follow-up uses ready v2. So every day has at least one group P item where a keyword reader goes wrong.

---

## 5. Stage 2 design (`TalkPlan`, one station per page, in the new track order)

Page frame: Malik speaks every page except Sara's desk, where Sara speaks. `words`: `{ run: "Switch it on for a normal Saturday", rerun: "Run the Saturday again", next: "Go to graduation Saturday", skip: "Show the whole day", today: "The old desk", room: "On the floor", change: "Change the pipeline" }`. `onView` turns the camera to that arch. The old desk's setup (`today`) is "Nothing here" on every page.

| # | Page name (plain) · real term · room name | Line | Question | Options (label / detail); sound one in bold | Example (`sample`) when unmet |
|---|---|---|---|---|---|
| 1 | When two rooms fit · clarifying question for ambiguous input · the Unclear arch | "Residents say “the blue room” for both the Hall and the Annex. Nobody's at the desk in graduation season to sort it out." | "When two rooms fit what someone wrote, what does Claude do?" | **Ask which one, then book it / One question; nothing booked until they answer.** · Book the bigger room / The Hall seats everyone either way. · Send it to Sara / She works out which one they meant. | `bookingFor("two-halls",0)` |
| 2 | Times from the calendar lookup · PostToolUse hook · the Times arch | "The calendar lookup sends times as long numbers, Unix timestamps. Bookings only take dates." | "How do the lookup's times become dates?" | **A hook after every lookup converts them / Claude only ever reads dates.** · A line in Claude's instructions / “Turn the lookup's numbers into dates before you book.” · A hook that refuses numbers at booking / The booking stops when its times aren't dates. (new piece `pre-reject`, enforced, route `block`) | `bookingFor("epoch-date",0)` |
| 3 | Insurance and key holders · prerequisite checked in code · the Papers arch | "The Hall and Annex need current insurance on file, and late bookings need someone to lock up. Key holders drop out during the day." | "When are the papers checked?" | **Right before each booking, against today's records / Code holds the booking until they're on file.** · Once, when each chat starts / Code checks the records at the start. · A line in Claude's instructions / “Check insurance and the key holder before you book.” | `bookingFor("no-keyholder",0)` with the withdrawal shown |
| 4 | A room that's already taken · PreToolUse hook · the Clash arch | "Graduation parties all want the Hall at 2. Two groups at one door is the worst Saturday we can have." | "What stops a booking for a taken room?" | **A hook checks the calendar before each booking / Stops it if taken and tells Claude why.** · A hook that stops every Hall booking / Nobody can double-book a room nobody can book. · A line in Claude's instructions / “Never book a room the calendar shows as taken.” | `bookingFor("double",0)` |
| 5 | When Sara is needed · split concerns, escalation with a structured handoff · Sara's desk | Sara: "I work from the ticket, and only on what's mine. A bare chat log means scrolling forty messages to find what was tried." | "What reaches Sara, and with what?" | **Asks for a person, and waivers alone / A summary each; the booking still runs.** (`handoff`) · The same, plus anyone who sounds upset / Annoyed residents get Sara too. (new `upset-too`) · Both of those, with the whole chat / Sara reads the conversation. (new `chat-log`) · Nobody: Claude answers everyone itself / It carries on booking. (`claude`) | `bookingFor("fee-waiver",0)` if unmet, else `upset` |

Every page has a "Nothing here" option ("bookings pass straight through"), except page 5, where "Nobody" already covers it. Keep `arranged()` ordering. Labels are within two words of each other on every page.

**Hints (one per page, pointing back to the day):** 1 "Think of who can settle it fastest: Claude, Sara or the resident." 2 "Remember the lookup's numbers. Where would one fix cover every lookup and everything Claude says?" 3 "Remember Dana, who withdrew after the chat began. When would a check have seen that?" 4 "A check should stop the clash and nothing else. What happens to the Hall's free afternoons under each?" 5 "Remember the volunteers' message: which part needed Sara, and which part could already run?"

**What the room shows per option:** the sound pieces, `gate-session`, `block-hall` and `pre-reject` are solid arches; prompt lines are ghost arches; "Nothing here", `bigger`, `sara` and `claude` are a floor mark. `upset-too` and `chat-log` are solid (they enforce the wrong rule); on the run, `chat-log` makes Sara unroll the long strip.

**Logic per piece** (`stopIn`, §8): `handoff` + asks-person → staff, + fee-waiver → **split**; `upset-too` = `handoff` plus upset → staff; `chat-log` + asks-person or fee-waiver → log; `claude` and none: fee-waiver → book (Claude decides the fee), asks-person → log for none (the old desk), book for `claude`.

**Blame** (`groupIssues` with `blame(step)` → `{ setting, because }`). The setting is the station whose kind failed: two-halls → unclear; epoch-date → times; no-insurance and no-keyholder → papers; double → calendar; ready stopped by `block-hall` → calendar; fee-waiver, asks-person and upset → exceptions. `because`, by the fitted piece:
- papers: `gate-session` "The papers were checked when the chat started, before Dana withdrew."; `prompt` "Claude skipped the line in its instructions on this booking."; none "Nothing checks the papers, so it ran without them."
- calendar: `block-hall` "The Hall hook stopped a booking with nothing wrong."; `prompt` "Claude booked a taken room in spite of the line in its instructions."; none "Nothing checks the calendar, so both groups got the Hall."
- times: `prompt` "Claude converted the numbers as its instructions said, and misread one."; `pre-reject` "The booking was refused over its times, and nothing converted them."; none "Nothing converts the times, so Claude did it itself and misread one."
- unclear: `bigger` "Claude guessed the Hall; they meant the Annex."; `sara` "Sara called to ask a question Claude could have asked."; none "Claude booked the first room that fit."
- exceptions: `upset-too` "Sara got an annoyed resident whose booking Claude could finish."; `chat-log` "Sara got the whole chat and had to dig out what was asked."; `claude` on asks-person "Claude kept booking for someone who'd asked for a person."; `claude` or none on fee-waiver "Nothing sent the waiver to Sara, so Claude decided the fee itself."; none on asks-person "Sara got the resident with only the chat log."

**Soft pieces.** Keep the current model: a prompt line never catches (`stopIn` treats it as nothing). The run says "Claude skipped the line in its instructions" (or, for times, "misread one"), which is true for that booking, and the ghost arch shows why.

**Run line:** while running, "The pipeline is on its own. Watch each booking cross the floor." After a pass: "Every booking went the right way. Graduation Saturday is thirty requests, with two parties after the Hall at 2." After a fail: "A normal Saturday: {right} of {total} went the right way. Each one that went wrong names the station to change."

**No board stays a board.** Every station is a single choice. The pipeline itself is shown by the room.

Normal Saturday becomes 9 bookings: add `customer("Lucy Tran", bookingFor("upset", 1))` to `normal()`.

---

## 6. Stage 3 design (`TalkDay`, graduation Saturday)

- **Person:** Sara before and after.
- **Before line (34 words):** "Graduation Saturday: thirty requests, three halls with no current insurance, and two parties after the Hall at 2. I can give 40 minutes to handoffs, and Claude's budget is $1.70."
- **Plan summary** (one line per station in track order, using the option labels): "When two rooms fit: Ask which one", "Lookup times: A hook after every lookup", "Papers: Right before each booking", "Taken rooms: A hook checks the calendar", "Sara: Asks for a person, and waivers alone".
- **Goals:** `goalLabels(pack)`, unchanged.
- **Guess** (`words.guess`): "Before the doors open: which limit will your pipeline come closest to?" `guessNote`: "A guess, not a score. Picking one opens the doors." Options: `limitGuesses(limits, "Sara's time")`. Recompute which limit comes closest after the `log`, `split` and `upset` changes (`routeMinutes` changes Sara's load: a split costs her 3 minutes, a whole booking 6).
- **Run line:** `dayLines(done, limits, "Sara's time", "hall problems")`. Latest: `Request {n} · {name}: {where} — {text}`.
- **Headline against the old system** (passed and `old.stake > 0`): "The old desk had {old.stake} hall problems on graduation Saturday: two parties at one door, halls with no papers. Your pipeline had none." Otherwise, passed: "Your pipeline held graduation Saturday." Failed: "Your pipeline let {result.stake || (served − correct)} bookings go the wrong way. Each one below names the station to change."
- **Old line:** "The old desk on the same Saturday: {old.served − old.correct} of 30 bookings went wrong, {old.stake} hall problems and {old.staffMinutes} minutes of Sara's time." Recompute once `replacedRoute(asks-person)` is `log`.
- **Ending (held):** "Every party has its room, every hall its papers, and I only got what needed me. The pipeline stays as it is." **Missed:** "We didn't make it. Open the bookings below to see which station sent each one the wrong way."
- **Issues:** `groupIssues(result.steps, stationOrder, blame)` from §5. "Change {station}" sends the learner to that page.
- **Graduation plan:** swap two of the 12 `ready` entries in `big()` for `upset` (indices 13 and 22), so `upset-too` fails the day. Keep 30 requests. The two `fee-waiver` entries already make `handoff`-as-whole-booking and `claude` fail. Confirm in `check-pipeline.cjs` that every single change to the sound build still fails.

---

## 7. Exam bridge

**Audit of today's 9 `proofQuestions`** (`room-booking.ts:276–385`; `proofPerDay` unset, so 2 a day):

| Metric | Today | Target |
|---|---|---|
| Count | 9 | 11 |
| Stem words, median | 51 (46–54) | 60–85 |
| Option words, mean | 15.1 | 15–25, even within an item (±3) |
| Correct option strictly the longest | 4 of 9 | at most 2 of 11 |
| Correct letter spread | a 3, b 2, c 3, d 2 | a 2, b 3, c 3, d 3 after the changes |
| Factually wrong | 1 (matcher b); 2 outdated (exit, normalize) | 0 |

**Per item:**
1. **q-insurance** (1.4, c): correct. Stem to about 70 words: add "a resumed session's summary said insurance confirmed" as evidence the agent cites, and name the tools (`check_insurance`, `book_room`). Replace d (audit) with the D5 near miss: "Set `tool_choice` to force a `check_insurance` call on the first turn of every booking session." Rationale (exact): "Forcing a tool makes Claude call check_insurance on that turn, but nothing makes book_room wait for its result or obey it, and the check runs at session start, not when the booking is made." Trim c to 18 words and a to 17.
2. **q-keyholder** (1.4, a): correct. Stem to about 65 words (times 15:10 and 15:40, the session-start check). Keep options.
3. **q-ready** (1.4, c): correct; replace b with "Keep the check, and also ask the agent to rate its confidence in each booking, sending any below 0.8 to staff" (D2) and d with "Send only first-time residents to review, since repeat residents have booked successfully before" (D5). Stem to about 65 words.
4. **q-exit** (1.5, d): rewrite. Copy:
   - Stem (66 words): "Staff at the community center use Claude Code in the bookings repository. `check-approval.sh` is registered as a PreToolUse command hook on room changes, with no other hook settings. When a change has no current approval, the script prints “no current approval” and exits with code 1. This week three room changes ran after their approvals had been withdrawn. What change makes the hook stop those calls and tell Claude why?"
   - a (20) "Move the script to a PostToolUse hook, so it reports each room change to Claude once the edit has finished." (PostToolUse runs after the change; it can only report.)
   - b (18) "Keep exit code 1 and add “never change a room without a current approval” to the project's CLAUDE.md." (Exit 1 is a non-blocking error, and a CLAUDE.md line is guidance Claude can miss.)
   - c (17) "Add a `permissions.ask` rule for room changes, so a person approves each one before the change runs." (It doesn't change the hook: a person is asked about every change, approved or not, and nothing reads the approval record.)
   - d (key, 19) "Exit with code 2 and write the reason to stderr, so the call is blocked and Claude reads why." (For PreToolUse, exit 2 blocks the call and stderr becomes Claude's reason.)
   - Explanation: "For a PreToolUse command hook, exit 2 blocks the call and its stderr reaches Claude as the reason; exiting 0 with a JSON `permissionDecision: "deny"` and a reason does the same. Exit 1 is a non-blocking error, so the call goes ahead. PostToolUse runs too late, and an `ask` rule puts a person in front of every change instead of checking the approval."
   - Writers' note: don't mention `onFailure` here. It is a crash guard with a volatile version pin, and the stem's "no other hook settings" already rules it out.
5. **q-normalize** (1.5, b): switch to `updatedToolOutput`. Replace a with "A PostToolUse hook on the calendar tools that returns `decision: "block"` with the reason “times are Unix timestamps”" (rationale: "Claude still sees the original output; block only adds the reason next to it"). Stem to about 70 words, saying "Unix timestamps" (the guide's word).
6. **q-limit** (1.5, concept `double`, key d), **replaces q-matcher**. Guide-shaped: interception that blocks a policy-violating action and redirects to human escalation (the guide's "refunds above $500" pattern), in the community scenario as an Agent SDK app.
   - Stem (68 words): "The center's booking agent, built on the Agent SDK, may book the Hall for up to six hours; longer bookings need Sara Bell's sign-off. The system prompt states the limit, yet last month the agent booked the Hall for nine hours twice, and Sara heard only when the caretaker complained. Which change stops an over-limit Hall booking before it is made and gets it to Sara with the reason?"
   - a (17) "Restate the six-hour limit at the top of the system prompt, in capitals, with two worked examples." (A prompt makes violations rarer; it can't guarantee them away.)
   - b (17) "A PostToolUse hook on book_room flags each Hall booking over six hours and sends Sara a message." (It runs after the booking is made; Sara hears sooner, but the booking already exists.)
   - c (20) "Ask the agent to rate how sure it is each Hall booking is in policy, sending low ones to Sara." (Self-rated confidence is an unreliable control; the agent was already sure.)
   - d (key, 19) "A PreToolUse hook on book_room denies Hall bookings over six hours and tells Claude to pass them to Sara." (The call is stopped in code before it runs, and `permissionDecisionReason` tells Claude why, so it can escalate.)
   - Explanation: "A business rule that must hold every time belongs in a PreToolUse hook: deny the call before it runs and give Claude the reason, so it routes the request to a person. Prompts and self-rated confidence only make violations rarer, and a PostToolUse hook acts after the booking exists."
7. **q-ambiguous** (5.2, b): correct. Stem to about 65 words (both rooms free, resident reachable in chat). Replace d with "Book the Annex as a hold and tell the resident to reply if they meant the Hall" (guess plus undo). Even the lengths.
8. **q-person** (5.2, d): correct. Shorten d to 15 words and lengthen c to about 16. Stem to about 65 words.
9. **q-waiver** (5.2, a): correct and consistent with the split (its key escalates the waiver, not the booking). Reword a to "Pass the waiver to the front desk lead with the request, the booking and the reason, and tell the resident who decides" trimmed to 16 words; lengthen b, c, d to 15–17. Stem to about 65 words.
10. **New q-upset** (5.2, concept `upset`, key b):
    - Stem (74 words): "The center's booking agent hands residents to Sara Bell, the front desk lead, when they ask for a person or request a fee waiver. Last month she received 41 handoffs. Seventeen came from residents who sounded annoyed, several after a website outage, but whose rooms were free with every paper on file. The agent wasn't stuck on any of them: it could have booked each one in its next reply. What should the escalation rule be?"
    - a (21) "Escalate whenever a sentiment check rates the message as frustrated, so annoyed residents always reach a real person within the hour." (Sentiment isn't a trigger; it sends Sara bookings the agent can finish.)
    - b (key, 16) "Escalate on a request for a person, a policy exception, or no progress; otherwise resolve it." (Those are the triggers; frustration alone isn't one.)
    - c (17) "Escalate when the agent rates its own confidence below 70 percent, since annoyed messages are harder to read." (Self-rated confidence is an unreliable control.)
    - d (18) "Escalate every Hall and Annex booking, since the large rooms draw most of the complaints at the front desk." (Over-gating: it adds load without matching any trigger.)
    - Explanation: "Escalate on clear triggers: an explicit request for a human, a policy exception, or when the agent can't make progress. Acknowledge frustration and resolve what the agent can; don't escalate on sentiment or self-rated confidence."
11. **New q-split** (1.4, concept `fee-waiver`, key c), now matching stages 1 and 2:
    - Stem (75 words): "A resident writes one message: book room 9 for Saturday 19 June, 11 to 2, and could last month's $150 Annex fee be waived? Room 9 is free and nothing is missing. Only Sara, the front desk lead, grants waivers. Today the agent escalates any message that mentions a waiver, and Sara then books the room by hand, usually a day later. What should the agent do with messages like this?"
    - a (19) "Escalate the whole message to Sara, so one person owns the booking and the waiver from start to finish." (D3: it holds up the part that needed nobody.)
    - b (18) "Book room 9 now, and tell the resident that waivers aren't possible for fees that were already paid." (The agent decides a policy exception it doesn't own.)
    - c (key, 18) "Book room 9 now, and hand Sara only the waiver, with the request, the booking and the reason."
    - d (18) "Ask the resident to send the waiver request as a separate message, then handle each one in turn." (It pushes the split onto the resident and still delays the booking.)
    - Explanation: "Split a message into independent concerns: finish the part the agent is allowed to do, and escalate only the exception, with a summary Sara can act on without the chat."

**proofPerDay: 3.**

---

## 8. Implementation notes

**Files to touch:**
- `components/booking-pipeline-desk.tsx`
  - Add the `talkLayout()` branch, as on the night watch (`night-watch-desk.tsx:79–98`): `data-dock="talk"`, `TalkHand<Booking>` with `deskStory` (§4), `TalkStations` on `TalkPlan` (§5), `TalkGraduation` on `TalkDay` (§6). Keep `Desk`/`Builder`/`Graduation` for `?work=panel`.
  - `useMissionData(anyPack, buildKey)` and `useStage` from `mission-frame.tsx`; keep `buildKey = "certcity.shift.v1.room-booking-pipeline"`.
  - `deskStory.scene` folds `done` into `PipelineScene`: token from the last move, `held`, `sara`, calendar entries via `calendarEntry(stepOf(...))`, `fitted = allEnforced`.
  - `answersOf(b)` returns the group's answers; group H switches its answer set on `b.kind === "fee-waiver"`.
  - `recordOf(b)` and `claimOf(b)` for group P (computed from room, slot and variant).
- `components/missions/room-answers.tsx` (shared kit, small): in `RoomChoices`, group choices by `place.name` before rendering labels, so two answers at one place draw one label, lit while either is under the pointer or focused. Every other desk keeps one label per place, so nothing else changes.
- `lib/missions/packs/room-booking.ts`
  - `Concept "upset"`; `Route "log"` (label "Hand to Sara with the whole chat", hint "Sara reads the conversation to find what's needed"); `Route "split"` (label "Book it, and pass Sara only the waiver", hint "The booking runs; the exception goes to the person who owns it").
  - `correctRoute`: fee-waiver → `split`. `replacedRoute`: asks-person → `log`, fee-waiver → `book`.
  - `conceptNotes.upset`: title "An annoyed resident with a booking Claude can finish", note "They're fed up, but not with Claude, and the room's free with nothing missing. Being annoyed isn't asking for a person. Say sorry for the wait, book it, and say it's done.", examTerm "Frustration alone isn't an escalation trigger", objective "5.2".
  - `conceptNotes["fee-waiver"]`: note and examTerm per §2 row 6; objective stays "5.2" for the escalation and the q-split item carries 1.4.
  - `conceptNotes.double.examTerm`: per §2 row 2. `conceptNotes["epoch-date"].examTerm`: per §2 row 3.
  - `bookingFor`: variants by `pick % 3` (§4 table) for ready, no-insurance; `says` per kind; no-keyholder keyHolder "None (Dana Ortiz withdrew at 15:10)"; double gets `bookedAt: "1:12 pm"`; upset forced to room 9, 19 June, 11–2; fee-waiver's ask carries both concerns.
  - `consequence` texts in §4, including every route on `upset`, `log` and `split` on every kind (no `!` on a missing entry), and the new ready-wrong-hold/block texts.
  - `unlockOrder` as in §4; `normal()` and `big()` as in §5–6.
  - `day.routeMinutes: { staff: 6, log: 12, split: 3 }`; `handoffRoutes: ["staff", "log", "split"]`.
  - `rules.kinds` adds `{ id: "upset", label: "Annoyed, nothing missing", detail: "fed up, but not stuck; the room's free and on file", sample: bookingFor("upset", 0) }`; fee-waiver's detail becomes "a booking plus an exception only the front desk lead grants".
  - `proofQuestions` per §7 (q-matcher removed, q-limit and q-upset and q-split added) and `proofPerDay: 3`.
  - `copy.first`, `guide.hand` and the `guide.setup` talk.
- `lib/missions/booking-pipeline.ts`
  - Reorder `stations` to unclear, times, papers, calendar, exceptions. Keep the `calendar` id.
  - `stationOfRoute`: map `log` and `split` → `exceptions` explicitly.
  - New pieces: `times.pre-reject`, `exceptions.upset-too`, `exceptions.chat-log`. Relabel `handoff` to "Asks for a person, and waivers alone" (keep the id so saved builds parse; its behaviour on fee-waiver changes to `split`, which is the point).
  - Piece details per §2 rows 8, 9 and 23 (SDK wording: "denies", "Unix timestamps").
  - `pieceKind`: the new pieces are "enforced".
  - `stopIn` per §5 "Logic per piece".
  - `calendarEntry`: `log` → "with-sara"; `split` → "booked" (with Sara's waiver sheet shown by the scene).
  - Export `stationOfKind(kind)` and `blameOf(step, build)`.
- `scripts/check-pipeline.cjs`: keep every assertion. Add: the old desk sends asks-person to `log` and fee-waiver to `book` and fails; sound build sends fee-waiver to `split`; `upset-too`, `chat-log`, `pre-reject` and `claude` each fail graduation Saturday as single changes; normal Saturday has 9 bookings; every group P variant's `recordOf` contains the insurance line when the room needs insurance.
- `lib/scene/pipeline-room.ts`
  - Signature to `MissionRoomBuilder` (`kit, scene, room, residents`).
  - Reorder `stationX`: request −1.4, unclear 0, times 1.1, papers 2.2, calendar 3.3, exceptions 4.4, run 5.5; add `lookup` under the wall calendar.
  - Export `pipelinePoint`.
  - Add the held tray, the epoch token colour change and the off-by-one calendar slot, Sara's desk with the summary sheet, the waiver sheet (`split`) and the long strip (`log`), the "?" over Unclear, and the residents' actions (§3).
  - Return `focus`, `zoom: 1.5` and `drivesResidents: true`.
- `lib/scene/mission-rooms.ts`: register `pipeline: buildPipelineRoom`. `lib/scene/mission-interior.ts`: remove line 401's builder, the `!bookingPipeline` term at 404, the `bookingPipeline ?` branch at 481 and its `update` call.
- `lib/scene/room-reactions.ts:49–58`: add to `PipelineScene` `held?: number`, `asking?: boolean`, `sara?: "summary" | "waiver" | "log" | null`, `offBy?: boolean` (the misread time), and allow `"lookup"` in `token.path`.
- `lib/claude/orientations/batch-a.ts:29–34`:
  - New text: "Residents book rooms at the community center by chatting with Claude, which makes each booking itself. You decide what checks each booking before it runs, and what front-desk staff get when a resident needs a person."
  - Terms: "book_room", "tool call", "prerequisite", "hook", "PreToolUse", "PostToolUse", "permissionDecision", "updatedToolOutput", "exit code 2", "Unix timestamp", "ISO 8601", "normalize", "clarifying question", "escalation", "structured handoff", "split concerns", "insurance certificate", "key holder", "fee waiver", "the blue room".
- `research/mission-map.md`: rollout status row once checked in the browser.

**Shared kit needed:** one small change, the `RoomChoices` label merge above. `TalkHand`, `TalkPlan` and `TalkDay` already carry everything else.

**Risks:**
- Saved state: new concept and route ids are additive. `parsePackRules` drops unknown routes; `rulesToBuild` drops unknown pieces. Old saved kind rules lack `upset`, so the debrief and city impact must default a missing kind to the old route. Saved builds with `handoff` now score fee-waiver as `split` (right), so an old passing build still passes.
- The city-impact baseline changes (`replacedRoute` for asks-person and fee-waiver, new minutes). Re-read `research/mission-map.md`'s numbers.
- Stage 1 variants depend on `pick`; if the desk's stage-1 picks change, re-check that each day still has a "keyword reader goes wrong" item (§4 day plan).
- Marker crowding: five arches 1.1 apart plus the calendar. Check at 1440×900; stagger Unclear (up) and Times (down).
- `TalkHand` follow-ups are new `Booking` objects of kind `ready`; `conceptOf` must read `item.kind`.

**Word-count targets (count everything visible, chrome included):**
- Briefing: at most 70 words per page, 200 total.
- Intro screen: at most 80.
- Group P work screen: at most 112 (drafted at about 112 for the longest variant; trim the record to 14 words if it scrolls).
- Group H: at most 112.
- Groups T and U: at most 100.
- Result screen: at most 70 (the group T rule is the longest, about 45 words).
- Stage 2 page: at most 120, or 140 with the example open.
- Stage 3 before (guess): at most 120. Running: at most 60. Done: at most 120 plus issues.
- No screen scrolls at 1440×900.

---

## 9. Response to the critique

Adopted (blocking): fee-waiver as a split, option (a), across stage 1, stage 2 page 5, the logic, the room and Q11; the `upset` message rewritten so the frustration is with the website, with the apology in the right consequence and "no progress" in Q-upset's key; group P rebuilt so Claude's claim and a variable record compete, with "missing" removed from the hold label; Q-exit distractor c replaced with a wrong-mechanism option (`permissions.ask`) and `onFailure` kept out of the explanation; Q-matcher dropped (its key was false: Bash can change files too, SDK-H).

Adopted (improvements): "Claude converts them" as group T's tempting answer, with the misread-time consequence and the `updatedInput` point in the rule; group T's tense ("is sending back… Claude reads them next"); "Unix timestamps" as the attached exam term; group H's question changed to "What should happen with {first}'s message?" and the chat option made tempting; Q-matcher replaced by the policy-limit item q-limit; SDK `permissionDecision: "deny"` leads the double concept and pieces; the exact tool_choice rationale; `recordOf` computed from the room; "to lock up" said in the briefing and the fact; one label per place in the room, with a small `RoomChoices` change.

**Rejected critique (one detail):** the suggestion to vary the double item's record with a calendar "pending hold" rather than a confirmed booking. Whether a pending hold blocks a second booking is a house rule, not a principle, and a careful learner could argue either way, which would make the item debatable. The double variant instead shows a confirmed booking made after the chat began, which tests the same "check at the moment of booking" idea without the ambiguity.

## Shared edits

- **Kit:** none. `TalkHand`, `TalkPlan` and `TalkDay` covered everything. The planned `RoomChoices` label merge (§8) is already in the kit: answers with the same `place.name` share one label. Here those are Sara's desk for staff/log and split/staff. Room-booking stays on `singleAnswerDesks`.
- `lib/claude/orientations/batch-a.ts` `community-handoff`: text replaced with §8's sentence. The term list is unchanged, because check-orientation reads terms from the lab and room text, not from the desk.
- `lib/claude/mission-experiences.ts` `community-handoff`:
  - room is "Booking floor", with a new arrival line;
  - Malik (double booking, long-number times) and Sara (whole-chat handoffs, held-up waiver) each say a symptom and a pointer, with no record IDs.
- Station name "Booking pipeline" in `lib/labs/claude/community-handoff.ts` and `lib/claude/cases/architect.ts` (check-labs requires the two to match).
- Not touched: `components/certcity.tsx` (its "Open the booking pipeline" button is unchanged); `mission-rooms.ts`, `mission-interior.ts`, `room-reactions.ts` (never-edit; the room is registered through `keyed("pipeline", …)` as before).
- Follow-up for the lab's owner: the lab's prebrief still teaches `updatedMCPToolOutput`. The SDK hooks guide now calls it "the older" field and prefers `updatedToolOutput`.
- `lib/glossary/claude.ts`: new entry `unix-timestamp` ("Unix timestamp"), because the desk, the rules and the exam term say it and nothing defined it.

## Browser review (2026-12-06)

Played at 1440×900 and on a phone. Fixed in this mission's files:
- Stage 2 pages scrolled at 1440×900 (Sara's desk 656/576 px closed; papers page 685/576 with its example open, pushing the choices under the footer). Piece labels cut to about 20 characters with one-line details and one-word hook codes; the `claude` piece is retired on Sara's desk ("Nothing here" already is "Claude does the rest": it waives fees itself), so every page has four choices in one row; at most one example per page, cut to the fact it turns on. Pages now measure 460–482 px.
- Stage 2 hints pointed back to bookings a learner may not have met yet ("Think back to the blue room" beside "You haven't met this yet"). Rewritten to work either way. Page lines are one sentence each.
- The time question's fact read "book_room takes"; now "The booking needs" (also the hint and the recap clue).
- `proofPerDay: 3` was missing (the day showed 2 questions).
- A vague-hour request ("Saturday afternoon, after the match") could be answered "5:30–8:30 pm", outside the lookup's 12–6 window; vague requests now take the 2–5 pm slot.
- The keen booking line "Claude wants the Hall reserved first" read oddly; now "{first} is planning a … for …, and Claude is about to reserve …".
- Stage 1 intro shortened (21 → 14 words), so the first booking no longer scrolls with both hints open; the upset fact no longer repeats the date; the double rule is shorter; the guess cards give the cost basis instead of repeating the limit.

Still open (not this desk's files): the day recap's "What today taught" column breaks "Resolve ambiguity and escalate" a few letters per line when the count pill is long (kit); "Talk to Malik/Sara" labels can sit over the arch signs (interior kit); on a phone the room's answer labels can fall off the right edge (kit camera).

## Second critique round (2026-12-07)

Fixed in this mission's files: recap rule for the vague-hour booking; vague-face texts agree with the reply shown, and Claude's guessed call (12–3) differs from the hour given (2–5); stage-2 choices shuffled per page (the sound piece sits in no one place on more than two pages) and a replay opens on the old desk with no "Your last choice" tag; papers-gate rules name the check in code; skill-chip exam terms in plain words with correct PreToolUse/PostToolUse casing; graduation Saturday's retry steps by one (no shared room, date and hour, asserted in check-pipeline.cjs); the chat-start gate is a PreToolUse hook on a copy made at chat start (SessionStart can't deny a later call); person-look counter-variants (first-message person requests, an annoyed resident midway) and a field-shape cue check; follow-ups that still stop (Hall taken, expired certificate); times-look counter-variants (ISO reply passed on, timestamps with no hour); renewed certificate "covers all bookings to 31 Dec"; q-person and q-upset rewritten; right-move line and minutes on every miss; stage-1, stage-2 and stage-3 residents never share a name; the desk and tray signs hang below the table tops so the summary, waiver and held slips are visible from the camera.

Not changed (stage 1's booking look stays a reading decision): the mechanism choice the critic asked for (hook on today's record / prompt line / check at chat start / nothing) is exactly stage 2's Papers gate and Clash check pages, and the papers-gate rules now say the check runs in code.

## Shared edits (round 2, for the kit's owners)

- `components/missions/exam-skills.tsx`: the chip's "Key rule" is the lesson's general rule and shows before any practice; consider showing it only once the skill is practised.
- Day recap ("What today taught"): a follow-up's skill (1.5 on a converted lookup after a question) is practised but the recap lists it under "Still to come on later days".
- `lib/claude/cases/debriefs.ts` `community-handoff` and `components/certification-dialog.tsx` ("Practiced in the workbench"), the mission title "Fix room-booking handoffs" in `lib/missions/lineup.ts` / `lib/claude/architect-missions.ts`: not this desk's files; the critic asked for plainer debrief text, "on the booking floor", and the room's name in the title.
- Place labels vanish once a pick is made (RoomChoices), so a result's watch line can't point at a labelled place.
