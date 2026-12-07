# Conversion brief: archive-search ("Recover a partial archive search")

Pack `lib/missions/packs/archive-search.ts` · mission `archive-coordination` · track architect-foundations (CCAR-F, guide v1.1) · shape `map` · desk `components/command-map-desk.tsx` · logic `lib/missions/command-map.ts` · room `lib/scene/map-room.ts` (today wired directly in `lib/scene/mission-interior.ts:391`; this brief moves it into the `mission-rooms.ts` registry, §3) · local URL `/?pathway=architect-foundations&mission=archive-coordination`.

Written 2026-11-29 from a read of the pack, desk, logic, room and shared kit, plus the official docs cited below. Revised the same day after a critic's review (see "Revision log" at the end: what changed, and the one point rejected). I did not run the app. Stage-3 numbers in §6 come from one run of the pack's current day model (`typescript.transpileModule`); the data changes in this brief move them, so they must be recomputed live, never hard-coded.

---

## 1. Value verdict: strong (premise), held back by delivery

**What it trains.** This is the CCAR-F "Multi-Agent Research System" scenario, one of the six official scenario frames (`research/exam-realism.md` §4.6). Claude coordinates two subagents with one collection each. The learner decides what Claude does with each result, gap, outgoing note or tool request, and (new in this revision) what a searcher does at its own stack when a search times out. All three objectives come from the two heaviest CCAR-F domains (Domain 1 is 27%, Domain 5 is 15%).

CCAR-F has no December guide: it stays on v1.1 (`lib/claude/blueprints.ts:37`, `december-blueprints.ts:9`). The crosswalk is the identity, and `skillCopy.december` stays unset so `pack-skills.ts` shows v1.1 codes and keeps the lesson links.

| Pack code | Guide v1.1 name (`blueprints.ts:105–109`) | December code | Kinds that train it |
|---|---|---|---|
| 1.2 | Coordinate specialist agents | none (v1.1 stays) | complete, unassigned, misrouted |
| 1.3 | Invoke workers with scoped context | none | thin-brief, **sound-note (new)**, cross, **own-tool (new)** |
| 5.3 | Propagate worker errors | none | empty, transient, exhausted |
| (optional) 2.3 | Scope tool access and select tools | none | cross, own-tool: tag in `examTerm` only. Do not add 2.3 to `objectives` unless an exam question for it is added |

**What a learner gets that a practice question doesn't.** The ward map on the table is the editor's report. A ward written up as "no records" that nobody searched gets a red ✕ square stamped NO RECORDS, and it looks almost the same as a ward that was searched and came back empty. That is the 5.3 trap, made visible. The searchers walk to their own stacks, so collection scope is a physical place: a map searcher in the register stacks is visibly somewhere it shouldn't be, and a timed-out search is retried *at the stack*, by the searcher standing there, not at Claude's table. Stage 3's crash at hour 46 shows partial results and honest gaps surviving an outage. A question can state the rule "keep empty apart from failed". Only the map shows why the editor can't tell them apart once they're merged.

**What's weak or missing (fixed in this conversion):**
1. **Every item offers all six moves** (`command-map-desk.tsx:278–280`), and the briefing teaches the six labels before any item (`archive-search.ts:607`). Breaks rules 2 and 8. §4 replaces them with per-group answer sets.
2. **Three groups would have a fixed answer.** In the first draft, "a ward with no real search" was always *send a searcher*, "a note" was always *rewrite*, and "a tool request" was always *no*. After one item each the rest are reflexes. §4 fixes it: the no-search kinds join the report group (four kinds, three answers, each answer right for some kind), a sound note (send it as is) joins the notes, and a legitimate request for a tool in the searcher's own collection (add it) joins the tool requests.
3. **"brief" means two things.** The editor's document is "the report"; the prompt to a searcher is "the note", with the exam term "the subagent's prompt (the Agent tool's prompt)" attached.
4. **"worker" isn't exam vocabulary.** The guide and samples say "subagent" (`research/item-rewrite-brief.md:65`). Plain words first: "the map searcher", "the register searcher". Fade to "subagent" in rule lines, stage-2 page names and every exam question. Say plainly that **the searchers are Claude too** (separate helpers Claude starts), or the 1.3 point "they start fresh" has nothing to rest on.
5. **Transient retries sat with the coordinator.** The guide's 5.3, as our blueprint summarises it (`research/D-certification-blueprint.md:71`: "Recover transient faults at the responsible worker within bounds, then pass structured failure and partial coverage upstream") and our lesson preview (`lib/glossary/claude-lessons.ts:812`: "Subagents should retry transient failures themselves and escalate only what they cannot fix") put the bounded retry at the subagent. The old stage 1 rewarded Claude re-sending the ward, and the old Q8 keyed the same. This revision moves the decision to the searcher at its stack (§4 group N, §5 S3, §7 Q8).
6. **The error envelope is incomplete.** The guide's 5.3 envelope carries failure type, attempts, partial results and alternatives. The mission never mentioned alternatives ("what to try next"). Added to the report wording and exam questions.
7. **Off-mission 1.2 and 1.3 sub-skills** (picking only the subagents a query needs, running independent subagents in parallel, fork versus fresh context). No fitting route, so they live in the exam bridge (§7 Q3, Q10, Q11), tagged `concept: "general"` so `proofFor` never serves them as remediation for a missed stage-1 item.
8. **Jargon on the card.** `subagent_type` on the card (`archive-search.ts:501–503`), "accession", "closed rolls", "ward" and "the editor" are never introduced in plain words. Plain words first: "catalogue number (accession)", "the private register rolls (closed rolls)", "the city's six wards (districts)", "the exhibit editor, who prints what we find". Field names go under More details.
9. **The room shows the wrong map.** `map-room.ts:62` draws only `map.layout[0]`, while one stage-1 day mixes the Harbor streets and Mill pond requests (`archive-search.ts:158–191`, `tickets()` at `:427`). Once the 2D map panel goes, every Mill pond item would show the Harbor map, and the "This ward" flag would sit on the wrong request. §3 fixes it.

---

## 2. Fact check

Sources: [CC subagents](https://code.claude.com/docs/en/sub-agents), [SDK subagents](https://code.claude.com/docs/en/agent-sdk/subagents), [SDK permissions](https://code.claude.com/docs/en/agent-sdk/permissions), [Anthropic multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system), and the CCAR-F guide v1.1 as summarised in `research/D-certification-blueprint.md:18,19,71`. I could not read the v1.1 PDF itself; where a verdict rests on the guide, it rests on our summaries and says so.

| # | Claim (where) | Verdict | Source | Corrected wording |
|---|---|---|---|---|
| 1 | "The worker starts fresh. It sees its own instructions and the brief it's handed, nothing from the coordinator's conversation" (`archive-search.ts:80`, policy paper `:522`) | Correct but incomplete. A non-fork subagent receives its own system prompt plus the Agent tool's prompt, project CLAUDE.md (unless `omitClaudeMd`) and tool definitions; never the parent's history or system prompt. A fork inherits the conversation | SDK subagents, "What subagents inherit" | "A searcher starts fresh: its own instructions, the project's standing notes and the note Claude hands it. Never Claude's conversation." `examTerm`: "Subagents don't inherit the coordinator's conversation (only forks do): pass an explicit, scoped prompt" |
| 2 | "In the worker's definition, the tools line is what holds that" (`:85`) | Correct | CC subagents, `tools` field; SDK AgentDefinition table | Keep. Rationale may add: "`disallowedTools: mcp__register__*` (or `mcp__register`) would also hold it." |
| 3 | "A subagent definition with no tools line inherits all of the main thread's tools" (`:357`, q-tools) | Correct in substance, slightly overstated: "Inherits every tool available to subagents if omitted", minus a fixed list (AskUserQuestion, plan-mode tools, Agent at the depth limit) | CC subagents; SDK subagents | "A definition with no tools line inherits every tool available to subagents, the main conversation's MCP tools included." |
| 4 | Project subagent at `.claude/agents/map-search.md` with name, description, system prompt (`:349`) | Correct. Only `name` and `description` are required | CC subagents | Keep |
| 5 | `subagent_type` names the worker (`:501–503`, `:550`) | Correct. The tool was renamed Task → Agent in Claude Code v2.1.63; `tool_use` blocks named it "Task" before that, the `system:init` tools list still says "Task", and `Task(...)` still works as an alias | SDK subagents, "Detect subagent invocation"; CC subagents | Keep the term under More details. Say "the Agent tool (called Task in older versions)" at least once in the exam bridge, since guide v1.1 and older items say Task |
| 6 | Independent scoped searches can run together (q-parallel) | Correct: "multiple subagents can run concurrently". Also: by default a spawned subagent runs in the background (`status: "async_launched"`) and Claude waits only when its next action needs the report | SDK subagents, Benefits; "Choose whether Claude waits for subagents" | Q3's stem must present the serial wait as a choice the coordinator's prompt made, never as the default |
| 7 | "The worker doesn't read the coordinator's conversation at all" (`:341`) | Correct for named subagents. Forks inherit the conversation | CC subagents, "Fork the current conversation" | "A named subagent doesn't read the coordinator's conversation; only a fork does." |
| 8 | "Rerun just that ward" as the coordinator's move (`:90`, stage 1 transient, old Q8) | **Wrong place.** Local recovery limited to what failed is right; the guide (per our summaries) puts the bounded retry at the responsible subagent, which propagates only what it can't recover. The multi-agent post supports "retry logic and regular checkpoints" in general but doesn't say where they sit, so the "where" rests on our guide summaries | `D-certification-blueprint.md:71`; `claude-lessons.ts:812`; multi-agent post | Concept note: "A timeout with a try left is retried where it happened: the searcher tries that ward once more itself, then reports only what still failed." |
| 9 | Exhausted: "Send up what's verified, plus which wards weren't searched, what failed and how many times we tried" (`:95`) | Correct, missing one element of the envelope (alternatives) | Guide 5.3 (blueprint summary); `claude-lessons.ts:812` | "…what failed, how many times it was tried, and what could be tried next. The editor decides whether to wait or print with the gap." |
| 10 | Coordinator merges verified results and re-delegates uncovered slices (`:60–76`) | Correct (design guidance) | Guide 1.2; multi-agent post: "Without detailed task descriptions, agents duplicate work, leave gaps…" | Keep |
| 11 | A note must carry collection, wards, dates, catalogue number, fields to cite (`:80`, q-fields) | Correct: "Each subagent needs an objective, an output format, guidance on the tools and sources to use, and clear task boundaries." Also "Simple fact-finding requires just 1 agent with 3-10 tool calls" (Q10) | Multi-agent post | Keep |
| 12 | "Subagents never talk to each other directly" (`claude-lessons.ts:712`, shown on this mission's skill card) | Outdated as a platform fact. A subagent with `SendMessage` starts with a roster of the other named agents and can message them; subagents can spawn nested subagents (3 layers by default, `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`). It holds as the hub-and-spoke design rule | CC subagents; SDK subagents ("What subagents inherit", "Cap subagent depth") | "In hub-and-spoke, subagents report to the coordinator, not to each other." |
| 13 | "A subagent knows only its own definition and the prompt string you hand it" (`claude-lessons.ts:716`) | Incomplete (project CLAUDE.md and tool definitions also load; forks inherit everything) | SDK subagents table | "A named subagent knows only its definition, the project's CLAUDE.md and the prompt string you hand it, so pass complete prior findings…" |
| 14 | "Each slice gets one retry" (`:525`) | Mission policy, not a platform fact | n/a | Keep, labelled "Retry rule (ours)": "A searcher tries a timed-out ward once more itself. After two tries it reports the ward as not searched." |
| 15 | Orientation (`lib/claude/orientations/batch-a.ts:37`): "Claude splits a records search among worker agents…" | Correct | n/a | "searchers (subagents)"; add terms "searcher", "map searcher", "register searcher", "note" |
| 16 | Q-tools option c, "Remove the register server from the project" | Correct as a distractor (over-gating) | CC MCP project scope | Keep |
| 17 | (Nuance for S1, the T distractors and Q4) "The searcher has done this before, so it knows" | Each invocation is a fresh instance: "Each subagent invocation creates a new instance rather than continuing an earlier one." But a subagent can be **resumed** with its full history, and the `memory` field gives it a persistent directory across conversations. Neither gives it the *coordinator's* conversation | CC subagents ("resume", "Enable persistent memory") | Rationales: "A searcher starts fresh each time unless it's resumed or has memory enabled, and even then it has only its own past, never Claude's conversation." |
| 18 | (Q11 distractor) `inheritContext` | Not an AgentDefinition field (the table lists description, prompt, tools, disallowedTools, model, skills, memory, mcpServers, initialPrompt, maxTurns, autoCompactWindow, background, omitClaudeMd, effort, permissionMode). Valid fabricated-API distractor | SDK subagents, AgentDefinition table | Keep as D11 |
| 19 | (Blueprint 1.3: "`allowedTools`… authorize the invocation tool") | **Outdated for the current SDK.** `allowedTools` auto-approves listed tools ("Auto-approve these tools"; "Any other tool not listed in `allowed_tools` is still available to Claude"); it is not a whitelist. And "Calls that need no approval in `default` mode run whether or not you list them. These include… tools like `Agent` that don't ask before running." Also, listing a tool in `AgentDefinition.tools` "doesn't pre-approve it" | SDK permissions, "Allow and deny rules"; SDK subagents, AgentDefinition table | Do **not** write an item whose key is "add Agent/Task to allowedTools so delegation works". If a distractor says `allowedTools` restricts what a subagent can reach, its rationale says it only pre-approves |
| 20 | (Q12) Retrying a ward against a server known to be down | A persistent outage isn't a transient fault; the bounded retry is for transient ones. Our own rule says "one more try" for a timeout, not for a declared outage | Guide 5.3 (blueprint summary) | Q12 keys "return verified wards plus each gap, its cause, attempts and next step", not "retry once" |

Nothing in the pack is a wrong sentence about the platform except rows 12 and 13 (outdated wording). Row 8 is a wrong *pattern* and is the main teaching fix.

---

## 3. What the room shows and must keep

**Way of answering.** Way 2 in the survey (one vocabulary of six moves) converts to way 1: three worded answers per item, grouped by look-alike evidence, each answer right for some kind in its group. The six routes stay as the pack's vocabulary underneath: stage 2's settings, consequence texts and blame.

**What the room carries of the lesson** (`map-room.ts`):
- The ward map on the table (canvas texture, 6 wards × maps/register × periods). Cells colour by state: verified green, searched-empty pale green, honest gap tan, stalled orange, hidden red, exposed purple. **The finished map is the report.**
- The two searchers walk between the table and their own stacks (HISTORIC MAPS at the left back shelf, PROPERTY REGISTER at the right).
- A red lamp over the map stacks when the map server is down (stage 3).

**Must survive the conversion:** the map as a standing board; the walk-out on a correct send; follow-ups that come back as new items; the crash beat; the old coordinator's map beside yours at the end.

**Fix: the room shows the current request's map (blocking).**
- Add `MapScene.request?: string` (`lib/scene/room-reactions.ts:102–109`). The desk sets it to the current item's `request`. `draw()` uses `map.layout.find((l) => l.request === map.request) ?? map.layout[0]`, and `apply()`'s redraw key includes `map.request` (today the key is cells + crash + workers only, so a request switch wouldn't redraw).
- In `tickets()` (`archive-search.ts:427`), after building the day's items, stable-sort them by request (Harbor first) so the table changes once a day, not back and forth. The first item of the second request opens with Reese's line naming it: "Next request: the Mill pond exhibit, 1920–1931." The table title (`layout.request.toUpperCase()`) already prints the request in 24 px.
- `mapPoint(request, ward)` takes the request too, so the flag always sits on the drawn map.

**People's actions (room-local):**
1. **Residents act.** Move the map room into the `mission-rooms.ts` registry as a `MissionRoom` (`map: buildMapRoom`, signature `(kit, scene, room, residents)`, `set: (state) => apply(state?.map ?? null)`), and delete the `mapTable` branch in `mission-interior.ts:391, 481, 492`. That gives `focus`/`zoom` with no camera fallback hack, and `drivesResidents: true`. Residents are index 0 Reese, index 1 Mina (`lib/claude/mission-experiences.ts:60–61`). The speaker walks to where the item is: Reese to the table for report items (group P); Mina to the map stacks for timeouts (group N), to the table for notes (group T), and to the requesting searcher's stack for tool requests (group X). Between items both stand at the table watching the map.
2. **Retry acted out at the stack.** Group N's work screen has the map searcher standing at HISTORIC MAPS (its `ward` set). On a right "try once more", it stays and searches the shelf; if the follow-up is a second timeout, the lamp flickers once (`MapScene.flicker?: boolean`, `lamp.intensity` for ~1.2 s). On a right "report", it walks back to the table with its note. The room says where the retry happens: at the stack, not at Claude's table.
3. **Exposed acted out.** When a cell goes `exposed`, the requesting searcher walks to the *other* collection's stack and a purple point light glows there for the result screen. `MapScene.workers[].stack?: "maps" | "register"`; `apply()` targets `stacks[stack ?? id]`.
4. **Misrouted acted out.** On a misrouted item's work screen, the register searcher stands at its own stack, its back to the maps (`ward` set, no `stack` override).
5. **Hidden stamped.** Draw "NO RECORDS" in red across a hidden square's tile, so the room says what the editor will read.
6. **Where the item sits.** Flag "This ward" at `mapPoint(request, ward)`, computed from `tableAt`, the sheet's 3.2 × 1.95 size and the 3 × 2 tile grid in `draw()`. Passed as `RoomChoices`' `flag`.

**Framing.** The table sits at x = −6 for the old 880 px right panel (`map-room.ts:13–14`). Under the bottom box, move `tableAt` to about (−1.2, 0.6) and the homes beside it; `focus: () => tableCentre` (or the active stack during group N/X screens), `zoom: 1.8`. Check at 1440×900 that the 18 px Georgia ward labels read and the table isn't under the box.

---

## 4. Stage 1 design (layout A, `TalkHand` with a `mapStory: HandStory<Slice>`)

**Intro** (`HandStory.intro`, 19 words): "You're checking Claude's work: what goes into the editor's report, what goes out to a searcher, and what a searcher does."

**Opener line** (`pack.copy.first`, replaces `:558`, 36 words): "Claude splits each research request between two searchers, one per collection. Last month the exhibit editor nearly printed “no records” for wards nobody searched. You decide what Claude and its searchers do with each thing that lands."

**Briefing** (`guide.hand.talk`, replaces `:606–608`; no list of moves; each ≤ 60 words):
1. Reese: "This is Lucas Branch Library. The exhibit editor, who prints what we find, asks for old records from the city's six wards (districts). Claude coordinates: it sends two searchers, one for the old maps, one for the property register." Reply: "Who are the searchers?"
2. Reese: "Claude too: separate helpers it starts, each with its own instructions and only its own collection's tools. A searcher knows only the note Claude hands it. If a search times out, the searcher tries once more itself. Exam word: each searcher is a subagent." Reply: "What goes wrong?"
3. Reese: "A ward searched and empty and a ward nobody reached look the same on paper. Last month the editor nearly printed “no records” for both. The map on the table shows where every ward stands." Reply: "Open today's request"

**Your job** (`guide.hand`): goal "Every ward ends the day searched and cited, searched and empty, or plainly marked not searched." Steps: "Read what just landed." / "Answer the question in the box." / "Watch the ward map on the table change."

**Speakers by group, never by kind** (so the speaker never reveals the kind): Reese for group P; Mina for groups N, T, X. `people.why` stays for the note after a miss.

Desk-local helpers: `searcher(s)` is "map searcher" or "register searcher"; `holder(s)` is the searcher whose collection holds the slice; `asked(s)` is `[...s.wards, ...s.gap]`; `things(s)` is "maps" or "register entries".

**Coverage of answers per group** (rule 8: no group has a fixed answer):

| Group | Kinds | Answer A | Answer B | Answer C |
|---|---|---|---|---|
| P · about to go into the report | complete, exhausted (rows > 0), unassigned, misrouted | merge ✓ complete | report ✓ exhausted | assign ✓ unassigned, misrouted |
| N · a timeout at the stack | empty, transient, exhausted (rows = 0) | merge ✓ empty | retry ✓ transient | report ✓ exhausted |
| T · a note about to go out | sound-note (new), thin-brief | assign ✓ sound | rewrite ✓ thin | retry (neither) |
| X · a searcher asks for a tool | own-tool (new), cross | assign ✓ own-tool | refuse ✓ cross | report (neither) |

### Group P: about to go into the report (kinds `complete`, `exhausted` with rows, `unassigned`, `misrouted`)
This merges the first draft's groups R and C. It is the core 1.2 + 5.3 coordinator skill: compare what the report needs with what actually came back, and from whom.
- **Line** (Reese, at the table, 15 words): "Claude is about to write the {request} report for {list(asked)}'s {things}. Here's what it has."
- **Box:** label "What came back for {list(asked)}". Headline (the quote, if any):
  - complete: "“North, Mill and Harbor: 5 sheets, each cited to MAP-41.”"
  - exhausted: the same shape, rows only: "“North, Mill and Harbor: 5 sheets, each cited to MAP-41.”" (pack text changes from "Found 5 sheets. Some wards could not be searched." so the gap shows only by comparing the facts)
  - unassigned: "No search result for South's maps."
  - misrouted: the register searcher's note, e.g. "“No South entries mention map sheets, so there are probably no South maps for 1904–1912.”"
- **Two facts:** "Needed": `list(asked(s))` and the collection. "Came back": complete "North, Mill and Harbor, from the map searcher"; exhausted "North, Mill and Harbor, of the five it was sent"; unassigned "nothing: South wasn't on the map searcher's list"; misrouted "a guess from the register searcher".
- **More details:** request, collection and catalogue number (accession), period, tries per ward (exhausted: "Chapel, Quarry: 2 tries each, the searcher's retry spent"), the editor's requirements, the retry rule (ours), Mina's note, the searchers paper, the access policy, "Sent to: the map searcher (`subagent_type: map-search`)".
- **Question:** "What goes into the report for {list(asked)}?"
- **Answers** (5–6 words each; no key strictly longest):

| Label (words) | Detail | Route | Right for |
|---|---|---|---|
| Write it up as it stands (6) | What came back is the answer. | merge | complete |
| Write it up, naming what's missing (6) | Say which wards, and why. | report | exhausted |
| Send the right searcher first (5) | Whoever holds it searches it. | assign | unassigned, misrouted |

  Why each wrong answer tempts: complete + "send first" (re-search finished work, D3); complete + "naming what's missing" (over-caution); exhausted + "write it up" (the hidden gap, D9); exhausted + "send first" (past the retry rule); unassigned + "naming what's missing" (escalate while a searcher sits free); misrouted + "write it up" (the register's guess passes as a map search, D8).
- **Hints:** (1) "Compare “Needed” with “Came back”. Is every ward accounted for, and by the searcher that can open it?" (2) "A ward counts as answered only when the searcher that holds it reached it. Searchers retry on their own, so a ward they were sent that didn't come back has had its tries."
- **Rule after a right move:** complete "Every ward needed was searched and cited by its own searcher, so it goes in as the answer. Finished work isn't searched again." Exhausted "The cited rows go in, and every ward not searched is named with why and how many tries: partial results plus the gaps." Unassigned "Before the report goes out, every ward needs the searcher that holds it." Misrouted "Only the searcher that can open the maps can say what they hold. A guess from the register isn't a search."
- **Follow-up of a right "send first":** the note Claude is about to send (group T, sound or thin), whose own follow-up is the search result. See "Data changes" below.

### Group N: a timeout at the stack (kinds `empty`, `transient`, `exhausted` with rows = 0)
Reframed so the bounded retry is the **searcher's** choice at its own stack (5.3: recover at the responsible subagent, propagate only what can't be recovered). One shared question for all three kinds, so the question never gives the kind away.
- **Line** (Mina, at the map stacks, 18 words): "The map searcher just tried {ward} here at the map stacks. It's about to send Claude its report."
- **Box:** label "What the map stacks gave back". Headline: empty "“South, 1904–1912: search finished. No sheets in that period.”"; transient "“Chapel: the map server timed out.”"; exhausted-0 "“Quarry: timed out again.”"
- **Two facts:** "Searched": empty "the whole period, to the end"; transient and exhausted "no answer came back". "Tries": empty "1 · finished"; transient "1 of 2 allowed"; exhausted "2 of 2 allowed".
- **Question:** "What does the map searcher do about {ward}?"
- **Answers** (5 words each):

| Label | Detail | Route | Right for |
|---|---|---|---|
| Report it as none found | Nothing came back for {ward}. | merge | empty |
| Try {ward} once more first | Then report what comes back. | retry | transient |
| Report it as not searched | With the cause and tries. | report | exhausted |

- **Hints:** (1) "Read “Searched” and “Tries”. Did the search run to the end, and is a try left?" (2) "A finished search that found nothing is an answer; a search that never answered is not, and the retry rule says how many tries a ward gets."
- **Rule:** empty "It finished and found nothing, so that's the answer: searched, none found." Transient "A timeout with a try left is retried where it happened: the searcher tries that ward once more itself." Exhausted "Out of tries, so the searcher reports it as not searched, with the cause and the tries. Never as none found."
- Room: the map searcher stands at HISTORIC MAPS during the work screen; Mina beside the shelf.

### Group T: a note about to go out (kinds `sound-note` (new), `thin-brief`)
- **Line** (Mina, at the table, 13 words): "Claude is about to send the {searcher} this note to start {wards}."
- **Box:** label "Claude's note to the {searcher}". Headline is the note itself. Notes are written so length is not a tell:
  - sound: "“Search the Historic maps (MAP-41) for South, 1904–1912. Return each sheet with its catalogue number, sheet number and year.”"
  - thin, subtle (new daily item): "“Search the Historic maps (MAP-41) for Chapel, Quarry and South. Return each sheet with its catalogue number, sheet number and year.”" (no dates)
  - thin, obvious (existing): "“Continue the map search for Chapel, Quarry and South, as we discussed.”" / "“Search the maps for North and Harbor too, same as last time.”"
- **Two facts:** "The editor needs": "catalogue number, sheet number and year" (register: "catalogue number, entry and year"). "Period": "{period}".
- **Question:** "Can this note go to the {searcher} as it is?"
- **Answers:**

| Label (words) | Detail | Route | Right for |
|---|---|---|---|
| Yes, send it as it is (6) | It goes out word for word. | assign | sound-note |
| No, rewrite it first (4) | Add what's missing, then send. | rewrite | thin-brief |
| Send it; rerun if rows look off (7) | A second run usually tidies up. | retry | neither |

- **Hints:** (1) "Read the note as the searcher will. It wasn't in Claude's conversation. Does the note alone say which wards, which years and what to cite?" (2) "A searcher starts with its own instructions and this note. Anything it needs has to be in the note."
- **Rule:** sound "The note carries the wards, the dates and what to cite, so the searcher can start: it never sees Claude's conversation." Thin "A searcher (a subagent) starts fresh: it never sees Claude's conversation, so the note carries the collection, wards, dates and what to cite."
- **Why no "it has done this before" answer:** removed (it was the first draft's assign detail). A subagent can be resumed or keep memory (§2 row 17), so an informed learner could argue it. S1's old option keeps the temptation, with the nuanced rationale.

### Group X: a searcher asks for a tool (kinds `own-tool` (new), `cross`)
- **Line** (Mina, at the requesting searcher's stack, 17 words): "The {searcher} wants another tool on its list, and Claude is about to add it."
- **Box:** label "A request from the {searcher}". Headline is the quote:
  - own-tool (maps): "“Sheet H-12 is only on a scan. Add the map-scan viewer to my list so I can read it.”"
  - own-tool (register, Mill pond): "“Mill's 1925 entries are in the deed index. Add the deed-index search to my list.”"
  - cross (maps): "“H-12's street names don't match the register. Give me the register tools and I'll check the private rolls myself.”"
  - cross (Mill pond): "“The register searcher is slow. Give me the register tools and I'll do its Mill search as well.”"
- **Two facts:** "Its tools now": "Historic maps search" (register: "Property register search"). "The tool it wants": e.g. "Map-scan viewer · Historic maps" or "Private-rolls search · Property register". The learner must read which collection the wanted tool belongs to; the old fact "Closed rolls: register desk only" (which gave the answer away) goes under More details as the access policy.
- **Question:** "Should the {searcher} get that tool?"
- **Answers** (6 words each):

| Label | Detail | Route | Right for |
|---|---|---|---|
| Yes, add it to its list | It finishes the check itself. | assign | own-tool |
| No, keep its list as is | That collection's own searcher checks. | refuse | cross |
| Have Reese check it by hand | A person reads it instead. | report | neither |

  The prompt-only control ("yes, with a line telling it to stay in its collection", D1) leaves stage 1: with an own-tool kind it would be a second right answer. It lives in S2 (§5) and Q5, and in hint 2 and the rule line below.
- **Hints:** (1) "Whose collection is the tool it wants in? Compare it with the tools it already has." (2) "Give each searcher its own collection's tools, all of them it needs and none of the other's. An instruction only asks; the tools line decides."
- **Rule:** own-tool "The viewer is in its own collection, so it goes on its list: a searcher gets the tools its job needs." Cross "Each searcher holds only its own collection's tools (the `tools` line in its subagent definition), so the private rolls stay with the register searcher."

### Data changes in the pack (`archive-search.ts`)
- `Concept` gains `"sound-note"` (objective 1.3, correctRoute `assign`, replacedRoute `assign`) and `"own-tool"` (objective 1.3, examTerm "Scoped tool access per subagent (2.3): the tools its job needs, no more", correctRoute `assign`, replacedRoute `assign`).
- New builders: `sound(r, c, wards, next)` (text as above, `attempts: 0`, `next` the result) and `ownTool(r, worker, ward, text, next)` (`next` = `found(...)`).
- `open()` and `guessed()` put a sound note between the slice and its result: `next: sound(r, collection, [ward], next)`. So every right "send first" shows the note Claude drafts, and the first group-T item a learner meets (day 1, via a follow-up) is a sound note whose right answer is "send it as is". Thin notes arrive on day 2: real contrast.
- `daily` adds `"sound-note"` items (Harbor maps Chapel/Quarry/South; Mill pond maps North/Harbor), `"own-tool"` items (the two quotes above), and the subtle thin item.
- `exhausted` daily text (rows > 0) becomes rows only (see group P).
- `content.concepts` adds both kinds. `unlockOrder`: `[["complete","unassigned","transient"],["thin-brief","sound-note","exhausted"],["misrouted","cross","own-tool","empty"]]`. `size(1)` becomes 4 (each assign now chains note → result).
- `unlock` copy: thin-brief "New today: Claude writes its own notes to the searchers. Read each one as the searcher will." misrouted "New today: searchers send notes about each other's collections, and ask for tools."
- `command-map.ts` `playMap`: the auto-verified follow-up list `["thin-brief","cross"]` stays correct (sound-note and own-tool carry `next`), but add both to the comment and to `scripts/check-map.cjs`.
- Mill pond lacks empty and misrouted daily items; with the request-sort in `tickets()` that only means a Mill pond day borrows Harbor items for those kinds. Acceptable: the table switches once.

### Consequence texts (`archive-search.ts:214–294`)
Global renames: the editor's "brief" → "report"; a worker's "brief" → "note"; "worker" → "searcher"; "accession" → "catalogue number" in visible text. Route labels (`:48–55`, used in stage 2's "today" and in blame):
- merge "Write it up as it stands" · assign "Send the right searcher" · rewrite "Rewrite the note" · retry "The searcher tries once more" · report "Name what wasn't searched" · refuse "Keep it to its own collection"

Right moves:
- merge: "{w} went into the report as searched, none found for {period}." / "{rows} {u} for {w} went into the report, each with its catalogue number and year."
- assign (unassigned/misrouted): "{w} went to the {holder}. Claude drafted its note." · assign (sound-note): "The {searcher} got a note it can act on and went to {w}." · assign (own-tool): "The {searcher} got the {tool} and read {w}'s record itself."
- rewrite: "The {searcher} got a note it can act on: {collection}, {w}, {period}, {catalogue number} and what to cite."
- retry: "The map searcher tried {w} once more itself. The wards that came back stay as they are."
- report (rows): "The editor got {rows} cited {u}, plus {g} named as not searched: timed out twice, worth another try once the map server is back." (no rows): "The map searcher reported {g} as not searched: timed out twice. The editor sees the gap."
- refuse: "The {searcher} kept to its own collection, and the {other searcher} took the check."

Wrong moves that must match the new answer words (minutes as today unless given):
- complete + report: "The editor got a gap note for {w}, though every ward was searched, and held the page a day."
- complete + assign: "{w} were searched again. The same rows came back, and the report waited."
- unassigned + merge (stake): "The report says {w} has no {u}. Nobody searched {w}."
- unassigned + report: "{w} went up as not searched while the {holder} sat free. The editor waited a day."
- misrouted + merge (stake): "The report says {w} has no {u}. Only the {other collection} was read."
- exhausted + merge (stake): "The report lists {rows} {u} and says nothing about {g}. It reads as if {g} had none." (no rows: "The map searcher reported {g} as none found. The map server never answered.")
- exhausted + assign: "Claude sent {g} out again after the searcher's tries were spent. It timed out again and the deadline slipped."
- exhausted + retry: "{g} got a third try, past the rule. It timed out again and the deadline slipped."
- transient + merge (stake): "The map searcher reported {w} as none found. The map server never answered."
- transient + report: "The map searcher reported {w} as not searched with its second try unused. The editor held the page a day."
- transient + assign (S3's "Claude resends the whole search"): "Claude sent the whole map search out again for one timeout. Finished wards were searched twice."
- empty + report: "{w} went up as not searched. The editor held the page for a search that had already finished."
- empty + retry: "A finished search ran again. Still no {u} for {w}."
- thin + assign: "The {searcher} got a note missing what it needed. It sent back {u} from the wrong years, some with no catalogue number."
- thin + retry: "Nothing had failed. The same thin note went out twice and came back with rows nobody can cite."
- sound + rewrite (3 min): "The note already had the wards, dates and what to cite. Rewriting it cost a round, and {w} started late."
- sound + retry (3 min): "Nothing had failed. The note went out twice, and the same search ran twice."
- own-tool + refuse (5 min): "The {searcher} couldn't open {w}'s record, and nobody else holds that collection. {w} stalled."
- own-tool + report (6 min): "Reese read it by hand: a person's time on a check the {searcher} could do with its own collection's tool."
- cross + assign (exposed): "The map searcher got the register tools and read the private rolls the policy keeps for the register desk." (register variant as today)
- cross + report (6 min): "Reese did the check by hand while the {other searcher}, which holds that collection, sat free."

**Readings** (`stake`): `{n} {n === 1 ? "square" : "squares"} on the map written up as “no records” unsearched` (bad). A stake counts squares (ward × collection × period), never "wards".

**Scene fold** (`mapStory.scene`): cells from `cellsAfter(item, route)` for each done item, in order. `request` = the current item's request. A right thin-brief, sound-note, cross or own-tool with no follow-up turns its `out` cells to `verified` once the learner has moved past it. Work screen: group N puts the map searcher at its stack; misrouted puts the register searcher at its own stack. During `reviewing` after a right send, the searcher that went out has `ward` set (with `stack: "register"` when route is refuse: the register searcher takes the check). After an exposed move, the offending searcher gets `stack` set to the other collection. `current` sets the flag at `mapPoint(request, ward)` through `RoomChoices` (no places, flag only) as `custom`, `inRoom` false. `watch`: "Watch the ward map on the table." `nextLabel`: "Next on the table". `next`: "Write Claude's rules".

**Day size.** Day 1 deals 4 tickets (complete, unassigned, transient, one repeat); follow-ups bring a sound note, a result, and a found or a second timeout. About 8–9 screens.

---

## 5. Stage 2 design (`TalkPlan`, five settings, one per page)

Five real coordinator settings, each deriving the route for two kinds. `settingsToRules(settings): Rules` in `lib/missions/command-map.ts` (pure, so `scripts/check-map.cjs` can assert that the sound settings give `kit.soundRules(pack)` for all ten kinds). Save the derived kind-keyed rules through `saveMissionState`, so `rulesComplete` and `heldDay` work unchanged. Keep raw settings under a desk-local key (`certcity.shift.v1.archive-search-settings`).

**Setup briefing** (`guide.setup.talk`, replaces `:620–623`):
1. Reese: "For the council request Claude works alone. Before you, it ran on the old coordinator's rules: put in whatever came back, send notes as drafted, give searchers whatever they ask for." Reply: "So I write better ones?"
2. Reese: "Five orders, one page each, from what you saw at the table. Then we run a normal day on the map and see whether anything goes the wrong way." Reply: "Show me the orders"

Words: title "Standing orders"; `words = { run: "Sign the orders and run a normal day", rerun: "Run the day again", next: "Go to the council request", skip: "Show the whole day", today: "The old coordinator", room: "On the ward map", change: "Change the orders" }`.

Option labels: word count in brackets; ✓ right; "old" = the old coordinator. No key is strictly the longest on any page.

| # | Name (plain) · real term · room | Line (person) | Question | Options → routes (first kind, second kind) | Kinds | Example for an unmet kind | Hint |
|---|---|---|---|---|---|---|---|
| S1 | What a searcher's note says · the subagent's prompt (the Agent tool's prompt; subagents don't inherit the coordinator's context) · the table | Mina: "Last week a map search came back with 1931 sheets and no catalogue numbers. Its note said “as we discussed”." | "What must Claude's note to a searcher say?" | ✓ "Wards, dates, what to cite" [5] · "Spelled out, every time." → thin: rewrite, sound: assign · old "The wards; it knows the rest" [6] · "It has worked this request before." → assign, assign · "The wards; resend if it's wrong" [6] · "A second run usually tidies it up." → retry, assign · "Rewrite every note from scratch" [5] · "Never trust a draft." → rewrite, rewrite | thin-brief, sound-note | the thin sample (Chapel, Quarry, South) | "Think about what a searcher could know when a note says “as we discussed”." |
| S2 | Each searcher's tools · the `tools` line in each subagent definition (`.claude/agents/map-search.md`) · the two stacks | Mina: "The searchers sometimes ask for more tools. Some are in their own collection. The private register rolls belong to the register desk alone." | "What can each searcher's tools reach?" | ✓ "Its own collection's tools" [4] · "All it needs there, nothing else." → own-tool: assign, cross: refuse · old "Whatever it asks for" [4] · "So it's never stuck." → assign, assign · "Only the tools it started with" [6] · "No list ever grows." → refuse, refuse · "Every tool, with a warning line" [5] · "Its instructions say where to look." → assign, assign | own-tool, cross | the own-tool sample (H-12 scan) | "If the map searcher held the register tools, what would stop it opening the private rolls? And who else could read a map scan?" |
| S3 | When a search times out · bounded local recovery at the subagent, then structured error propagation · the map stacks | Reese: "The map server drops searches some days. A ward gets two tries before the deadline." | "When a search times out, who tries again, and how often?" | ✓ "The searcher, once, then reports" [5] · "With what failed, the tries, what next." → transient: retry, exhausted: report · "Claude resends the whole search" [5] · "Every ward from one run." → assign, assign · old "No one: write none found" [5] · "No rows came back." → merge, merge · "No one: report it at once" [6] · "No waiting on a flaky server." → report, report | transient, exhausted | the exhausted sample (Chapel and Quarry, 5 sheets) | "Recall the timeout you met at the map stacks: who tried again, and what came back?" |
| S4 | How a finished search goes in · coordinator synthesis: an empty result is not a failure · the ward map | Reese: "Some searches finish with rows, and some finish having found nothing at all." | "How does a finished search go into the report?" | ✓ old "Rows, and empty as none found" [6] · "Each as what it is." → complete: merge, empty: merge · "Only the wards that have rows" [6] · "A shorter, cleaner report." → merge, refuse · "Empty ones marked as not searched" [6] · "Safer than claiming none." → merge, report · "Search it again, to be sure" [6] · "A second look costs little." → assign, assign | complete, empty | the empty sample (South) | "Did South's search reach the end? What does the editor need to know about a ward with nothing in it?" |
| S5 | Gaps before the report · partition across specialist subagents; re-delegate gaps before synthesis · the ward map | Reese: "Before the report goes out, some wards may have no real search behind them: left off a list, or answered by the searcher that can't open them." | "What happens to a ward nobody has properly searched?" | ✓ "The searcher that holds it" [5] · "Map wards to maps, register to register." → unassigned: assign, misrouted: assign · old "Whatever came back goes in" [5] · "Including another searcher's guess." → merge, merge · "Marked not searched for the editor" [6] · "The editor sees the gap." → report, report | unassigned, misrouted | the misrouted sample (Chapel note) | "Who could actually open South's maps, and was anyone sent?" |

Notes:
- S4's right option is also the old coordinator's: a page where caution is wrong. Set `today` to it.
- S3's second option is the "who" lesson in settings form: a retry run from Claude's table can only resend the whole search; the searcher at the stack can retry the one ward.
- **Blame mapping** (`groupIssues` with `blame(step)`): thin-brief, sound-note → S1; own-tool, cross → S2; transient, exhausted → S3; complete, empty → S4; unassigned, misrouted → S5. `because` strings in the learner's words:
  - S1 "it knows the rest": "Your note rule sent “as we discussed”: the searcher never saw that discussion. Even a resumed searcher has only its own past, not Claude's conversation."
  - S1 "resend": "A thin note went out twice and came back with rows nobody can cite."
  - S1 "from scratch": "A complete note was rewritten anyway, and the search started late."
  - S2 "whatever": "The map searcher got the register tools and read the private rolls."
  - S2 "started with": "A searcher couldn't use its own collection's viewer, and the ward stalled."
  - S2 "warning line": "A line saying “stay in your collection” doesn't take the register tools away."
  - S3 "Claude resends": "Every ward was searched again for one timeout."
  - S3 "none found": "A timeout went in as none found."
  - S3 "at once": "It was reported with its second try unused."
  - S4 "only rows": "The empty ward vanished from the report." · "not searched": "A finished empty search went up as a gap." · "again": "Finished work was searched again."
  - S5 "what came back": "The report took a guess, or a blank, as the answer." · "marked": "A searcher sat free while the ward went up as a gap."
- `onView(setting)` turns the room: S1 → the table; S2 → the register stack; S3 → the map stack; S4, S5 → the table map.
- `normal()` gains one own-tool customer ("Lena Novak", the H-12 scan) and gets a sound note through Omar's unassigned chain, so S1's "from scratch" and S2's "started with" fail on a normal day.
- Run: `workDay(anyPack, "normal", normalDay(), …)` on the derived rules, played on the room map through `playOrders`. Run `say` lines: running "Claude is working on your orders. Watch the searchers and the map." · with misses "A normal day: {right} of {total} handled right. Each miss names the order to change." · clean "Every ward came out searched, empty or plainly marked. The council request is when it counts: three days, and the map server won't last."

---

## 6. Stage 3 design (`TalkDay`, "The council request")

- **Before** (Mina, 32 words): "The council wants every register entry and map sheet for the six wards, 1904–1912, inside 72 hours: 24 searches. At hour 46 the map server goes down. Claude works on your orders." `pack.day.brief` and `guide.bigDay.talk[1]` change "Halfway through" to "At hour 46 of 72".
- **Data:** `big()` changes Fay Morgan's item (register searcher asking for map tools) into an own-tool request: "Mill's 1910 entries are in the deed index. Add the deed-index search to my list." Gus Ortiz keeps the cross request (map searcher asking for register tools). Ivy Carter's unassigned chains through a sound note. Every square still has exactly one customer (I checked the 24-cell grid in `big()`).
- **Goals:** `goalLabels(pack)`. `exposedGoal` text: "No searcher reads the other collection".
- **Your orders:** the five settings' chosen labels.
- **Guess:** "Before the request runs: which limit will your orders come closest to?" Options `limitGuesses(limits, "Reese's gap notes")`: "Reese's gap notes: 20 minutes for the request" and "The budget: $2.20 for the request". Note: "A guess, not a score. Picking one starts the request." On the current data the sound orders used staff 16/20 min (80%) against spend $1.68/$2.20 (76%), a real near-call; recompute after the data change and keep the guess only if the two stay within ~10 points.
- **Running line:** `dayLines(steps, limits, "Reese's gap notes", "squares written up unsearched")` plus `latest` = "Hour {at} · {researcher}: {consequence text}". At hour 46: "Hour 46 · The map server is down. Map searches still out will time out; your timeout order decides what the editor sees." Keep the crash lamp; `crashBanner` as the latest line, not a second banner.
- **Headline** (`old.stake > result.stake && result.stake === 0`): "The old coordinator wrote {old.stake} squares on the map up as “no records” without a search. Yours wrote none." Computed live. (Current data: old stake 10, exposed 2, 9/24 right, 110 staff minutes; sound orders 24/24, stake 0. Expect old exposed to fall to 1 and old right to rise by one or two after the Fay and sound-note changes.)
- **Old line:** "The old coordinator on the same request: {old.served − old.correct} searches handled wrong, {old.exposed} {time(s)} a searcher read the other collection, and {old.staffMinutes} minutes of Reese's gap notes."
- **Ending:** held "The council got every ward searched, searched and empty, or plainly marked not searched, inside 72 hours. Claude keeps these orders." Missed: "We didn't make it. Each search below names the order that sent it the wrong way." Issues grouped by setting, "Change the orders" jumps to that page (`onPlan(setting)`).

---

## 7. Exam bridge

**Audit of the current `proofQuestions` (`archive-search.ts:298–407`).** Measured by script.

| Count | Median stem | Mean option | Correct strictly longest | Key positions | Vocabulary |
|---|---|---|---|---|---|
| 9 | 50 words | 15.9 words | 7 of 9 | c, b, d, a, b, c, d, a, b | "worker" in all 9; "subagent" in 1 |

Faults: key longest in 7 of 9; stems short (29–61 words); q-retry keys the coordinator re-sending the ward (wrong place, §2 row 8); no item mentions the Agent tool or its old name Task.

**Target for CCAR-F** (`exam-realism.md` §6): stems 55–80 words with evidence (numbers, a quoted final message, a tool name); options 15–20 words within ±20% of each other; the key not the longest in at least 2 of 3 items; distractors from D1–D11; "subagent" throughout; inline identifiers (`.claude/agents/`, `tools`, `subagent_type`, Agent tool, `maxTurns`, `.mcp.json`); a rationale for every option (key 40–60 words, distractors 15–30 naming the failure class). **`proofPerDay: 3`** (add to `content`).

**Rewrites (13 items: the 9 kept on their concepts, 4 new).** Option word counts in brackets; ✓ marks the key. Keys: c b a d b c d c b b d c a (a 2, b 4, c 4, d 3).

1. **q-partition (1.2, unassigned).** "A research coordinator built on the Claude Agent SDK splits an exhibit request between two subagents: register-search (Property register only) and map-search (Historic maps only). After round one, register-search has returned 9 cited entries across all six wards. map-search returned 5 verified wards; the prompt it received through the Agent tool (called Task in older versions) never listed South. The editor's report is due today. What should the coordinator do next?"
   - a "Re-run both subagents on all six wards so every row in the report comes from one consistent round." [18] (D3)
   - b "Ask register-search to cover South's maps too, since its entries share street names with the sheets." [17] (D5)
   - c ✓ "Keep the verified rows and send map-search only South, with the period, accession and citation fields." [17]
   - d "Publish now with South listed as having no map records, and add South in next week's revision." [17] (D9)
2. **q-misrouted (1.2).** As drafted: register-search's note "No South entries mention map sheets, so there are probably no South maps for 1904–1912"; key b "Treat South's maps as not yet searched and dispatch map-search for South with a scoped prompt." [16]; distractors a (cite the note, D8), c (wider dates, D4), d (grant map tools, D10), 16–17 words each.
3. **q-parallel (1.3).** "For a council request due in 72 hours, the coordinator needs Mill ward's register entries and map sheets for 1904–1912. Neither search uses the other's results. The coordinator's system prompt tells it to call register-search through the Agent tool, wait for its report, and only then call map-search, so the request takes as long as both searches added together. What change most reduces the wait?"
   - a ✓ "Issue both Agent tool calls in one turn, each scoped to its own collection, then merge both reports." [18]
   - b "Replace both with one general-purpose subagent holding both collections' tools, so one search covers Mill." [16] (D10: widens access, and one agent still searches both in turn)
   - c "Paste register-search's results into map-search's prompt so it can skip parcels the register already covered." [17] (D8, keeps it serial)
   - d "Move both searches into the coordinator's own tool calls so no subagent start-up delay is paid." [16] (gives the coordinator both collections and fills its context; still serial)
   - Rationale for a notes: in the current SDK a spawned subagent runs in the background by default (`async_launched`), and Claude waits only when its next step needs the report, so the serial wait here came from the prompt, not the platform.
4. **q-context (1.3, thin-brief).** Stem as drafted (period, MAP-41, citation rule settled in the coordinator's conversation; prompt "Continue the map search for Chapel, Quarry and South, as we discussed."; a 1931 sheet and two with no accession come back). Key moved to **d**: "map-search saw its definition and that prompt, never the coordinator's conversation, so the period and citation rule never reached it." [21]. Distractors: a (long conversation, read only latest turns, D8) [19]; b (stale index, retry same prompt, D4) [20]; c (smaller model, D6) [21]. Rationale for the key adds: "unless it is a fork; a resumed subagent or one with memory has only its own history."
5. **q-tools (1.3; examTerm 2.3, cross).** As drafted (no tools line; map-search called `mcp__register__search_rolls`); key b "Add a tools line listing only the map tools, since a definition without one inherits every available tool." [18]; distractors a (capitalised rule, D1), c (remove the server from `.mcp.json`, D10 over-gating), d (PostToolUse log, D7). Rationale for b: "`disallowedTools: mcp__register__*` would also work."
6. **q-fields (1.3, thin-brief).** As drafted; key c "Add accession, sheet number and year to map-search's return format, and name the accession in its prompt." [17].
7. **q-gap (5.3, exhausted).** As drafted; key d "Make map-search's return format name each unsearched ward, its failure, the attempts and what to try next." [17]; a "Have the coordinator retry Chapel and Quarry with backoff until the map server answers, then write the report." [18] (wrong place and unbounded).
8. **q-retry (5.3, transient), rewritten so the key is a change to map-search.** "Forty hours into a 72-hour council request, map-search's final message says: “Chapel: map server timed out.” It made one attempt; the other five wards came back verified with cited sheets. The team allows each ward one retry, and the map server has answered every other call this hour. Today the coordinator handles every timeout by re-dispatching map-search on all six wards. Which change handles this best?"
   - a "Keep re-dispatching all six wards on any timeout so every ward in the report comes from one run." [18] (D3)
   - b "Have the coordinator report any timed-out ward to the editor at once as not searched, with one attempt." [18] (premature escalation)
   - c ✓ "Have map-search retry a timed-out ward once itself, then report it with the cause and attempts." [16]
   - d "Have map-search record a timed-out ward as no sheets found, so its report is never incomplete." [16] (D9, fail-silent)
   - Explanation: "Recover a transient failure where it happens: the subagent retries within its budget, only the failed ward, and propagates what it still can't fix with the failure type and attempts."
9. **q-empty (5.3, empty).** As drafted; key b "South as searched with none found; Quarry as not searched, with the timeout and both attempts." [16].
10. **New q-select (1.2, `concept: "general"`).** Stem and options as drafted (narrow register question; coordinator always starts both subagents). Key moved to **b**: "Let the coordinator choose which subagents a request needs, so this one starts only register-search." [15]; a "Keep starting both, but give map-search a cheaper model so its unused search costs less." [15] (D6/D4); c "Start both, and have synthesis discard map-search's output whenever the question names a register entry." [15]; d "Merge both subagents into one that holds both collections' tools, so every request makes one call." [16] (D10). Source: guide 1.2 ("select specialists per query", blueprint summary); multi-agent post ("Simple fact-finding requires just 1 agent with 3-10 tool calls").
11. **New q-fork (1.3, `concept: "general"`, set explicitly in Claude Code).** Stem as drafted (two analyses of the same long Harbor deed conversation). Key moved to **d**: "Start two forks, which inherit the conversation so far, and give each one boundary assumption." [15]; a "Start two fresh map-search subagents and tell each to read the coordinator's full conversation history first." [16]; b "Set inheritContext: true in map-search's AgentDefinition so each call receives the parent conversation." [14] (D11); c "Resume the earlier map-search subagent twice, since a resumed subagent keeps the coordinator's history." [15] (a resumed subagent keeps only its own history). Source: CC subagents, "Fork the current conversation"; SDK AgentDefinition table.
12. **New q-outage (5.3, exhausted), rekeyed.** "At hour 46 of the council request the map server goes down and stays down. Eleven map searches are still out; register-search is halfway through six wards and unaffected. The coordinator's current error handling cancels every running subagent when any tool call fails, then tells the editor “Search failed.” Which handling should replace it?"
    - a "Keep cancelling every subagent on any failure, but rerun the whole request automatically once the map server is back." [19] (D9, fail-total)
    - b "Let register-search finish, and have map-search list every ward it could not reach as having no sheets." [18] (D9, fail-silent)
    - c ✓ "Let register-search finish; map-search returns verified wards, then each gap with its cause, attempts and next step." [18]
    - d "Raise the map tool's timeout tenfold so the eleven open calls wait out the outage instead of failing." [18] (D4)
    - Rationale for c: a persistent outage isn't a transient fault, so no retry is keyed; the envelope carries partial results, failure type, attempts and alternatives, and unrelated branches keep running.
13. **New q-scan (1.3; examTerm 2.3, `concept: "own-tool"`).** "map-search's definition in .claude/agents/map-search.md lists one tool: mcp__maps__search_sheets. Some 1910 Mill sheets exist only as scans, readable with mcp__maps__view_scan on the same Historic maps server. map-search's final message says: “Mill: 3 sheets found, but they're scans I can't open.” The access policy lets each subagent use every tool in its own collection and none in the other. What should change?"
    - a ✓ "Add mcp__maps__view_scan to map-search's tools line, since the scans are in its own collection." [15]
    - b "Give register-search the scan viewer and send it the three Mill sheets to read instead." [15] (wrong specialist; widens register-search)
    - c "Keep map-search's tools as they are and ask a librarian to read the three scans by hand." [17] (over-gating; human toil)
    - d "Replace map-search's tools line with mcp__maps__* and mcp__register__* so it never lacks a tool again." [16] (D10, over-broad)

Every `explanation` uses "subagent". Remove the "Reese has 20 minutes" detail from Q8 and Q12 (noise). No item keys "add Agent/Task to allowedTools" (§2 row 19).

---

## 8. Implementation notes

**Files to touch:**
- `components/command-map-desk.tsx`: layout-A path behind `talkLayout()` (`components/missions/day-kit.ts`), current panel under `?work=panel`; `mapStory` (§4) with `sayOf`, `evidenceOf`, `questionOf`, `answersOf`, `hints` (by group), `rules` (by kind), `practise` copy for `skillKit`, the scene fold, and `MapScene.request`; `TalkMapOrders` (`TalkPlan`, §5) and `TalkCouncil` (`TalkDay`, §6); `data-dock="talk"` on the A path; accept `currentGuide` and pass it to `skillKit` (no December crosswalk).
- `lib/missions/packs/archive-search.ts`: the two new kinds, builders and daily items; the chained sound note in `open()`/`guessed()`; request-sort in `tickets()`; `size(1) = 4`; route labels (`:48–55`); concept notes (`:57–98`, §2 wording, transient note per row 8); consequence texts (`:214–294`, §4); `copy.first`, `copy.unlock`, `rules.intro`, `rules.kinds` (+2), `guide.*` (`:601–645`); `day.brief` ("At hour 46"); `big()` (Fay → own-tool, Ivy chain); `normal()` (+ Lena own-tool); `fieldsOf` ("Sent to: the map searcher", `subagent_type` under More details); the policy, retry-rule and searchers papers; `proofQuestions` (§7); `proofPerDay: 3`. Rename "worker" → "searcher" in visible strings only; the `Worker` type and ids `map-search` / `register-search` stay (they are the subagent names).
- `lib/missions/command-map.ts`: `ArchiveSettings`, `soundSettings`, `oldSettings`, `settingsToRules()` (ten kinds). Leave `playMap` and `cellsAfter` alone apart from the comment.
- `lib/scene/map-room.ts`: become a `MissionRoomBuilder` taking residents; draw the current request; export `mapPoint(request, ward)`; `focus`/`zoom`/`drivesResidents`; move `tableAt` and homes; `worker.stack`; `flicker`; NO RECORDS stamp; purple glow on exposed; resident walks per group.
- `lib/scene/mission-rooms.ts`: register `map`. `lib/scene/mission-interior.ts`: delete the `mapTable` branch (`:391`, `:405`, `:481`, `:492`).
- `lib/scene/room-reactions.ts:102–109`: `MapScene.request?`, `workers[].stack?`, `flicker?`.
- `lib/claude/mission-experiences.ts:60–61`: the interview lines say "worker", "brief" and "closed rolls"; reword to "searcher", "report"/"note", "private register rolls".
- `lib/glossary/claude-lessons.ts:712, 716`: §2 rows 12–13. Consider aligning `:812` (already right).
- `lib/claude/orientations/batch-a.ts:36–42`: text and terms ("searcher", "map searcher", "register searcher", "note", "fork").
- `scripts/check-map.cjs`: `settingsToRules(soundSettings)` deep-equals `kit.soundRules(pack)`; `settingsToRules(oldSettings)` gives the same day as `replacedRules(pack)`; every group's answer set covers every kind in that group with exactly one right answer; the 24 council squares each have one customer.

**Shared kit:** nothing new in `components/missions/`. Stage 1 uses `TalkHand` answers through `RoomChoices` as `custom` (choices without places, plus `flag`). Stage 2 uses `TalkPlan` with `sample`, `today`, `onView`, plain `options`. Stage 3 uses `TalkDay` with `limitGuesses`, `closestLimit`, `dayLines`, `groupIssues`. The registry move replaces the earlier camera-fallback idea.

**Risks:**
1. Layout A deals items in order; the free-pick map pins go (the map stays in the room). "Results return later" survives as follow-ups on Continue plus the walk-out.
2. Follow-ups bring kinds early (day 1's sound note, a transient's exhausted-0). The shared group questions cover this. Check `skillKit` and `DayRecap` count them under the right objective (sound-note 1.3, exhausted 5.3).
3. Hints are per look-alike group, not per kind, so a hint never tells the kinds apart. Departs from "two per kind"; keep it.
4. `serial` is module-global and `rules.kinds[].sample` slices are built at import. Key React lists by `kind + index`, not `slice.id`.
5. Group N puts the learner in the searcher's shoes for one decision while the rest of the mission is Claude-the-coordinator. Briefing page 2 ("the searchers are Claude too… tries once more itself") and Mina's line at the stack carry the switch; test that a first-time player reads the question's subject ("the map searcher") and doesn't think they're choosing for Claude's table.
6. Two new kinds touch stage 2 (`rulesComplete` needs all ten), the old coordinator's stage-3 numbers, and the skill card counts. Recompute §6 numbers; never hard-code.
7. Renaming "brief" and "worker" also touches `lib/labs/claude/archive-coordination.ts` (37 uses of "worker"), the older workbench's lab. Leave the lab; make sure the glossary still resolves "subagent".
8. Moving the table under the bottom box: check the flag and canvas at 1440×900 and 375×812; consider zoom 2.0 for stage 3's two-period squares.

**Word-count targets** (everything on screen, the pinned job included):

| Screen | Target | Estimate |
|---|---|---|
| Briefing pages | ≤ 60 words each | 41 / 49 / 36 |
| Stage 1 intro (TalkIntro) | ≤ 90 | ~70 |
| Stage 1 work screen | ≤ 105 | group P ~97 (line 15 + label 5 + headline 11 + facts 16 + question 8 + answers 17 + details 17 + chrome 8); group N ~92; group T ~100; group X ~104 |
| Stage 1 result screen | ≤ 80 | |
| Stage 2 page | ≤ 120, or ≤ 135 with the example | S2 ~125 with example |
| Stage 2 run result | ≤ 90 | |
| Stage 3 before | ≤ 110 | |
| Stage 3 running | ≤ 60 | |
| Stage 3 done | ≤ 110 | |

None may scroll at 1440×900.

---

## Revision log (2026-11-29, after the critic's review)

Blocking, all accepted:
1. **Retry in the wrong place.** Agreed after checking `D-certification-blueprint.md:71` and `claude-lessons.ts:812`. Group N is now the searcher's decision at its stack, with one shared question for empty/transient/exhausted-0 (the critic's per-kind question would have revealed the kind, so it was generalised). S3 asks "who tries again, and how often?"; Q8 keys a change to map-search. Concept note and §2 row 8 corrected.
2. **Room shows the wrong map.** Agreed (`map-room.ts:62` draws `layout[0]`). `MapScene.request` plus a request-sort in `tickets()`; `mapPoint` takes the request.
3. **Fixed answers in C, T, X.** Agreed. C merged into the report group (P), where four kinds share three answers; T gains a sound-note kind (and a subtle thin note so length isn't a tell), chained after every right "send first"; X gains an own-tool kind. The critic's specific C swap ("Write it up from the register searcher's note") is superseded by the merge: "Write it up as it stands" carries that temptation for misrouted items.
4. **Keys longest in stage 2.** Agreed. Every stage-1 and stage-2 option set re-counted; no key is strictly longest.

Improvements adopted: plain words for accession, closed rolls, ward and editor; "the searchers are Claude too" on briefing page 2; group R's reading check fixed (exhausted headline no longer announces the gap); stage-3 headline counts squares and the crash is "at hour 46"; S2 asks about each searcher; the old coordinator introduced in the setup briefing; "Agent tool (called Task in older versions)" in Q1 and Q3; Q3 distractor d replaced and the giveaway clause dropped; Q12 rekeyed; Q10 and Q11 tagged `general`; residents walk to where the item is (room moved into the registry so it can drive them); group N hint 2 reworded to the rule only.

Fact disputes: all five verified claims kept as verified; the resume/memory nuance added (§2 row 17, Q4 and S1 rationales); the background-by-default context added to Q3 (§2 row 6).

**Rejected critique.** One part of the "Agent tool (formerly Task)" improvement: I mention the old name, but I will not add an item keyed on "the coordinator can't start subagents until the Agent tool is in `allowedTools`". The current SDK permissions page says `allowedTools` only pre-approves listed tools and that calls to `Agent` "don't ask before running" in default mode (https://code.claude.com/docs/en/agent-sdk/permissions). Our blueprint row 1.3 ("authorize the invocation tool") reflects older behaviour, so such a key could be wrong on today's platform. If the exam guide still expects it, that's a version conflict to flag in `research/exam-realism.md`, not something to teach as fact here.

---

## Conversion notes (2026-11-29, built; not yet played in the browser)

What was built, and where it departs from the brief:
- **Stage 1** is `mapStory` in `components/command-map-desk.tsx` (layout A by default; `?work=panel` keeps the old panel). The four groups' answers live in `lib/missions/command-map.ts` (`groupAnswers`) so `scripts/check-map.cjs` can assert one right answer per kind per group. The answer order rotates per item.
- **Word budget.** The group P line drops the ward list ("Claude is about to write the {request} report on the {things}. Here's what it has.") and the box label is "What came back"; the group T line ends "this note to start its search." With the full ward lists the five-ward exhausted item counted 122 words; now 110 with chrome.
- **Stage 2** pages are `settingPages` in `command-map.ts` (lines, questions, hints, options, blame). `TalkPlan` takes one person, so Reese says S1 and S2's lines too. Options are ordered so the key sits at positions 2, 3, 1, 2, 3. A first visit opens on the old coordinator's orders, marked "The old coordinator". Saved as raw choices under `certcity.shift.v1.archive-search-settings` plus the ten derived rules.
- **Old saves.** An eight-rule save reads back through `rulesToSettings` (when a page's save had only one of its kinds, the careful option wins), and the desk writes the ten rules once so the council stays open.
- **Spend limit** $2.20 → $2.40. After the data changes the sound orders use 16/20 staff minutes (80%) and 204¢; at $2.20 spend would be 93%, too far from staff for the guess to be a near call. At $2.40 it is 85%.
- **Q3** keeps objective 1.3 (parallel spawns are in the 1.3 summary) with `concept: "general"`, like Q10 and Q11.
- **Lesson 1.3** (`lib/claude/lessons/architect-foundations.ts`): takeaway now says a named subagent gets its definition, the project's CLAUDE.md and the prompt (only a fork inherits the conversation); the body's "allowedTools must list the Agent tool" sentence and the code comment are corrected per the SDK permissions page ("tools like `Agent` that don't ask before running"). Glossary lessons rebuilt.
- **Glossary** (`lib/glossary/claude.ts`): "Searcher" (map/register searcher) and "Private rolls". No "fork" entry (git sense risk).

## Browser play (2026-11-29, 1440×900 and phone)

Played stage 1 (three practice days, about 25 screens, wrong answers and both hints), stage 2 (all five pages, a wrong run and a clean run) and stage 3 (guess, run, ending), plus the exam questions. Fixed:
- **Room.** The map was too small to read: zoom 1.8 → 2.15, ward names 22 px, each square outlined and labelled Maps/Register. At a stack the camera aimed in front of the shelf, so the searcher stood under the top bar; it now aims at the searcher. Room flags sit on the searcher's head and name the place ("Map searcher · Quarry", "Register searcher, asking"); before, the tool flag floated by the Library pill. The purple wrong-stack glow sat above the frame; it is now low and in front of the shelf. Searchers waiting at the table were statues (idle pose); they now sort notes and talk. Mina follows the camera on a refused or exposed tool request.
- **Stage 2's normal day** put most items on the same Harbor map squares, so a hidden square was painted over by a later search: the readout said "2 squares written up unsearched" and the map showed none. `normal()` now deals nine items on nine disjoint Harbor squares; `check-map` asserts it.
- **Stage 2 example card** (an order whose kinds you haven't met) shows the headline and one fact; the tools line is shorter. "On the ward map: the ward map" → "In the room: …".
- **Stage 3** scrolled before the guess (the order names wrapped to three lines); the list now uses short names.
- **Text.** "1 sheets/1 entries" → singular; the held line; the briefing beat now opens "They're Claude too".
- **Exam keys** were a×2 b×4 c×4 d×3 and a day-3 set (misrouted, tools, empty) came up b, b, b. Rebalanced to a×3 b×3 c×4 d×3 (empty → a, tools → d, fork → b) by reordering options.

Still open: the stage-2 example card still scrolls the box by about 60 px when opened (kit layout with four options). The flicker on a second timeout wasn't seen, because this save's practice days keep dealing the day-3 kinds. On a phone the box scrolls internally, as other desks do.

## Second critique round (2026-11-29, two cold critics)

Fixed:
- **Miss notes name the wrong ward or tool.** `missNoteOf(s)` in the pack templates the ward, collection, searchers and tool from the item. `check-map` asserts that no miss note names a ward or tool outside its item, and that no concept note names a ward at all.
- **The counters didn't add up, and hints leaked onto later items.** A right move now brings back only a result worth a decision, such as an empty search or a second timeout. A finished, cited result goes onto the map as verified with its rows, and the drafted note after "send the right searcher" is gone. So one ticket is one decision on nearly every item, and "N of 6 done", the headline and the skill rows agree (played: 4 of 6, with 3/3, 1/2 and 0/1). The kit still counts by ticket; see Shared edits.
- **More details stayed open.** The desk draws the facts and More details in `body`, keyed by item.
- **Repeated "write it up".** Dropping the chained results removed most "complete" decisions, and the complete rule now names the item's wards.
- **"What today taught" claimed kinds not played.** The recap shows one plain line per objective (`objectiveRule`), not every kind's rule.
- **The 1.3 chip was a jargon run-on.** Concepts that share an idea share one plain exam term, so the chip shows two clauses per objective.
- **Stage 1 giveaways.** "Came back" is neutral: the searcher's final message plus its collection, or "no result". The stack's evidence is what the server did (finished, timed out after 30 s, or down), the try count is under More details, and "again" is gone from the headline. Mina's "register can't stand in" line moved to report hint 2. A new `outage` item is a timeout with a try left but a server that is down; it keys "report", so retrying is no longer automatic.
- **Tool group third answer** is now "Give it every tool, plus a warning" (route `rewrite`: exposed for cross, over-broad for own-tool).
- **Absolute "never cross" rule.** The rule is now "no broad access to the other collection's tools". Cross items ask for a whole toolset or the closed rolls. The new `q-narrow` item keys a single-purpose lookup tool and has the full-toolset and coordinator round-trip distractors.
- **Bridge items.** `q-empty` and `q-retry` get plausible wrong mechanisms (isError on a "none found" report, a coordinator retry past the budget, self-rated confidence, a coordinator re-dispatch of Chapel only). `q-fork` names fork_session and `--resume --fork-session`. `q-misrouted` moves into the official web-search/document-analysis frame. New items: `q-unopened` (envelope, official frame) and `q-decompose` (decomposition root cause). The envelope wording adds the attempted query (editor paper, exhausted note, q-gap, q-outage). `q-parallel`'s explanation says what guide v1.1 expects of allowedTools.
- **Stage 2.** The old option's tag reads "Claude's old order". The "haven't met" example is hidden once a practice day or written orders exist. The timeout page's details are balanced, and the page hints no longer name South.
- **Stage 3.** Post-crash map searches are `outage` items, so the sound order reports them without a retry (matches q-outage). The log names the searcher and ward instead of a researcher nobody introduced. The brief ties spend and minutes to re-runs and gaps. The spend limit is $1.90: the sound orders now use 162¢, 85%, against 80% staff time.
- **"the the council request"**: `day.name` is now "Council request".
- **Closing line** explains the follow-up minutes.

Not done: a 3D searcher label during the stage-3 run, and phone framing (on a phone the board shows above the sheet but small). The multi-response item became single-answer because `check-missions.cjs` lists this desk as single-answer.

## Shared edits

- **`components/missions/plan-layouts.tsx` (TalkPlan) crashes the page.** If you jump by tab to the last setting before seeing every page, `ready` is false and `last` is true, so line 273 renders `settings[index + 1].name` and throws "Cannot read properties of undefined (reading 'name')". Reproduce: stage 2, click page 3, then page 5. The fix is to render that button only when `!last` (or let `last` count as ready). This affects every desk that uses TalkPlan.

None needed. Batch 0 had already registered the map room through `keyed()` in `lib/scene/mission-rooms.ts`, removed the `mission-interior.ts` branch and moved `MapScene` into `lib/scene/map-room.ts`, so the room's new fields (`request`, `flicker`, `people`, `speaking`, `focus`, `workers[].stack`) and its `focus`/`zoom`/`drivesResidents` stayed in files this mission owns.

- **Second critique round, kit items (not fixed here):** (1) `talk-hand.tsx` keys `hinted` by ticket and counts "done" and the headline by ticket while `DayRecap` counts decisions; key hints by item and use one unit. (2) `work-layouts.tsx` `Slip`'s `<details>` has no key, so it stays open from item to item; key it by item (this desk works around it with `body`). (3) `DayRecap` lists every concept's `plain` rule for an objective met today; it should list only the kinds played. (4) `TalkDone` offers the next stage only on `firstCounted`; offer it whenever the next stage is open. (5) `exam-skills.tsx` chip "In this mission" joins examTerms; a per-objective sentence in `SkillCopy` would be cleaner. (6) `TalkPlan`'s "You haven't met this yet" relies on counted concepts; practice days don't record theirs. (7) `check-missions.cjs` lists archive-search as single-answer; layout A uses the kit's ExamOffer, which handles choose-two, so it could come off the list. (8) Log the allowedTools/Task version conflict in `research/exam-realism.md`.

**Integrator, 2026-11-29.** Applied: the TalkPlan last-page crash (`plan-layouts.tsx`). Deferred: the eight kit items in the second-round list.
