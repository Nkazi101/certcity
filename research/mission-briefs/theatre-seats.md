# Conversion brief: theatre-seats ("Run the incident room for the box-office agent")

Pack `lib/missions/packs/theatre-seats.ts` · logic `lib/missions/theatre-seats.ts` · desk `components/seats-desk.tsx` (+ `seats-desk.module.css`) · room `lib/scene/seats-room.ts` (registered as `seats: buildSeatsRoom` in `lib/scene/mission-rooms.ts:112`, so the builder already receives `residents`) · check `scripts/check-seats.cjs` · mission id `theatre-incident-room` · track `developer-professional` (CCDV-P) · Stifel Theatre, box-office incident room · people Taylor Lane (front-of-house coordinator) and Marcus Webb (site reliability engineer, on call tonight).

Prepared 2026-11-29 from a read of the pack, logic, desk, room, the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`), the shared kit in `components/missions/`, `research/mission-map.md`, `research/cutting-table-evaluation.md`, `research/exam-realism.md` and `research/ccdv-p-exam-guide.md`. **Revision 2 (same day)** answers a critic's review: the story, the numbers, the alarm rule and the privacy/evidence split were rebuilt so they agree with each other and with the docs (change log and rejected points at the end). Day results for today's pack come from running its logic in Node; the figures for the converted design are worked out by hand in section 2a and must be re-run after implementing. Nothing was checked in the browser.

---

## 1. Value verdict: **ok** (strong after conversion)

### What it trains

CCDV-P has one guide (v1.0, November 2026) and no December 7 revision (`lib/claude/december-blueprints.ts:9` excludes `developer-professional` from `UpdatedTrack`), so the crosswalk is the identity. Do **not** pass `december` in `SkillCopy`; lesson links resolve directly (`pack-skills.ts`, `lessonCode` returns the code when the track has no December guide).

| Pack code | Guide code (v1.0, the only one) | Guide objective name | Kinds today | Kinds after conversion |
|---|---|---|---|---|
| 3.1 | 3.1 | Telemetry and Instrumentation | telemetry, privacy | telemetry, privacy (new variant: a guest's name in the conversation ID) |
| 3.2 | 3.2 | Production Monitoring and Alerting | alert | alert |
| 3.3 | 3.3 | Trace Analysis at Scale | cohort | cohort (one variant retargeted to sampling) |
| 4.1 | 4.1 | Complex Failure Diagnosis | trace, fix | trace (fix folded in as two variants) |
| 4.2 | 4.2 | Incident Response and Learning Loops | closeout | **mitigate (new)**, closeout |

All of Domain 3 (12%) and Domain 4 (10%): about 13 of 60 scored items. The premise (a quality regression with no API errors, found by a quality alarm, stopped by rollback, narrowed by cohorts, located by replay, then closed with regression checks) is the guide's own sequence for these two domains: 4.2 names "triage, mitigation, rollback, and communication" and 4.1 "isolate the problem origin among model output, agent harness, tools, and data" (`research/ccdv-p-exam-guide.md:102-103`).

### The story, reconciled (one version, used everywhere)

The pack's numbers and causal story contradicted each other (critic, blocking 4 and 7). This is the single story every screen, consequence, room label and exam bridge uses from now on:

- **The agent.** The box-office agent answers guests' seat questions in a chat. In every conversation it asks the seat tool (`get_seat`) about a seat and then writes the reply. So every conversation is a seat conversation; one population, "conversations", is used everywhere.
- **The trial.** Seat tool **v4** has been on trial for a week in about **1 in 20 conversations** (the cohort table's 2,090 of 40,000 = 5.2%). It reports a seat as `{row: K, accessible: false}`; v3 reports `{row: K, restrictions: ["steps"]}`. Under prompt **v8** (last week's instructions) v4 ran clean.
- **Tonight's only change.** At 19:10 prompt **v9** (the agent's new written instructions) shipped. It added one line: "A seat is accessible unless the seat tool lists a restriction." That line was written against v3's answer. v4's answer lists no restriction, so under v9 the agent often reads an inaccessible v4 seat as accessible. v3 conversations under v9 are fine.
- **The numbers** (the pack's cohort table, unchanged): before 19:10, 10 of 2,400 conversations had a wrong seat (0.4%). From 19:10 to 22:05, 790 of 37,600 (2.1%). By tool version, v3 0.4% (152 of 37,910) and v4 31% (648 of 2,090; about a third of v4 conversations after 19:10). Venue and language are flat. Traffic is about 215 conversations a minute.
- **What the learner discovers, in order.** The alarm notices that wrong seats rose from 0.4% to about 2% (alert). Tonight's only change was prompt v9, so roll it back before knowing why (mitigate). Comparing groups narrows the failures to v4 conversations, beginning at 19:10 (cohort). v4 had run clean all week, so the suspect is what changed at 19:10. A controlled replay of the same v4 answer, v8 against v9, pins the origin on prompt v9 reading v4's answer (trace). Then it is turned into release checks and a postmortem, and the guests are told (closeout).

The "1% to 9%" figure from the original workbench (`packs/theatre-seats.ts:4`, `:73`, `:555`; `seats-room.ts:242`; `lib/claude/developer-professional-missions.ts:47`) fits no population in the table and is **retired**. Everywhere it says "wrong-seat answers rose from 0.4% to about 2%", or "five times normal".

### What a learner gets that a practice question does not

- **The house is the data.** 400 seats, each a conversation (a random 1 in 100 of tonight's, labelled so on the projector), dark until someone is looking. The wrong alarm leaves the house dark until the 21:40 complaint. The right one lights it at 19:49. The learner sees "nothing paged" as a dark room full of guests, not as a sentence.
- **The rollback is visible.** The prompt switch flips to v8 at the minute the learner rolls back, and red seats stop appearing after it. About 190 guests got a wrong seat on the sound runbook, against 790 on the old setup.
- **Rare failures cluster only when grouped.** 20 random seats light up with no red. Grouping by seat-tool version dims everything but the 21 v4 seats, and 7 of them are red. That is the 3.3 idea made visible.
- **Replay as an experiment.** The projector shows the waterfall. The seat tool said "not accessible" and the agent said "accessible". The replay changes one thing (v8 against v9), and the stamp names the layer.
- **Harms with their own places.** Card numbers pile up behind the telemetry cabinet's glass, and v10's crate rolls through the release gate a month later or stops there.
- **Stage 2 and 3** have the learner write a runbook and watch it hold (or not) on opening night, a rerun of the same release beside the old setup. Each failure points at the runbook line responsible.

### What is missing or weak (and the changes this brief makes)

1. **Every item offers all seven moves** (`lib/missions/theatre-seats.ts:26-30`). The learner hasn't been taught the vocabulary, and at least four of the seven are plainly irrelevant to any one item. Each item gets three answers about that item instead (section 4).
2. **Two kinds are one lesson.** `trace` and `fix` share the right move (replay), the evidence and the objective. **Fold `fix` into `trace`** as variants `replica` and `model`.
3. **4.2 is missing its first half** (triage, mitigation, rollback, communication). The rollback happens off-screen at `paged + 36` (`theatre-seats.ts:207`). **Add a kind `mitigate`** (route `rollback`), unlocked on day 2 with cohort, so it is met **before** the cause is known. Communication goes into the closeout (section 4.7).
4. **The diagnosis never names an origin** ("between harness and model", `packs/theatre-seats.ts:259`, `:268`; stamp `seats-room.ts:279`). After the conversion the replay says: data, tool and what the agent received were right, and prompt v9's new line misreads v4's answer (section 2, row 13).
5. **The numbers disagreed** (9% against 2%; a v4 share of 15% in the room against 5% in the table; 800 failures quoted after a 19:52 rollback). They are reconciled above and in section 2a. The cohort and trace evidence is computed from the board's own window (19:10 up to the rollback or now), not from a fixed 40,000.
6. **"Paged within minutes" was overclaimed**, and the first replacement rule was wrong (critic, blocking 3). The team's alarm rule is now stated plainly and the page minute is computed from it: **19:49** (section 2a).
7. **The privacy lesson contradicted the trace evidence** (critic, blocking 1). With Metadata only, spans can't carry the tool result or the reply text. The evidence now says where each piece comes from (section 2a).
8. **The IR-150 "keep 1% at random" item had the wrong right answer.** It is now the 3.3 sampling answer: keep every failure plus a thin random baseline.
9. **A logic bug in the ending.** `nightReport` (`lib/missions/theatre-seats.ts:274`) reads only the final screen, so the sound runbook's side-by-side says "Fault not located". Add `located: boolean` to `HouseView`.
10. **Failing seats all sit before 19:40** (`theatre-seats.ts:111`). Spread them over 19:10 to 22:05 so the rollback minute is visible.
11. **The exam bridge leaks.** In all 10 proof questions the right option is strictly the longest (section 7).
12. **Glossary gaps** (section 8).

Value is real (the dark house, the switch, the clustering seats and the replay are things a question can't show) and the topic is on the blueprint. It is "ok" today because the work screen is about 250 words of seven-move vocabulary and the diagnosis it teaches is vague and internally inconsistent.

---

## 2. Fact check

Verdicts against the official docs. "Correct" means the wording can stay. "Fix" means change it to the wording given.

| # | Claim | Where | Verdict | Source | Corrected wording |
|---|---|---|---|---|---|
| 1 | Spans carry token and cache counts per model request and tool call | `packs/theatre-seats.ts:51`, `:63`, `:211` | Correct. Spans carry `gen_ai.usage.cache_read.input_tokens`, `anthropic.message.stop_reason`, `anthropic.request.id`, `error.type`; tool spans carry `gen_ai.tool.name` | https://platform.claude.com/docs/en/api/opentelemetry/spans | — |
| 2 | Spans can keep IDs, timings, token and cache counts without content | `:52`, `:68`, `:222` | Correct. "Metadata only… The default. Spans include identifiers, timing, status, token counts, and text that you choose"; "Full content… Spans include model prompts and responses". "Each destination and each SDK client has a content mode." | https://platform.claude.com/docs/en/manage-claude/opentelemetry | Teach the real names: "Metadata only (the default)" and "Full content" |
| 2b | **New.** Under Metadata only, spans hold the seat tool's result and the reply text (the waterfall, the "recorded tool result" replay) | `lib/missions/theatre-seats.ts:259-266`; `packs/theatre-seats.ts:55`, `:259` | **Fix (contradiction).** `anthropic.tool_result.content`, `gen_ai.tool.call.arguments`, `gen_ai.input.messages` and `gen_ai.output.messages` carry the Content badge and "are only on spans in content mode" | https://platform.claude.com/docs/en/api/opentelemetry/spans ("Content attributes") | Name the source of each piece of evidence (section 2a): spans give steps, timings, tokens and the tool name. The seat tool's answer comes from the harness's own **seat log** (row and accessible flag only, tagged with the trace ID, kept inside the box office). The reply text comes from the box office's **chat transcripts**, which it already keeps for bookings |
| 3 | "The tracing SDK can record every prompt and reply on each span" | `:118-119` | Correct (Full content, `content` in the SDK; `traces.content_mode`) | https://platform.claude.com/docs/en/manage-claude/opentelemetry/sdk | — |
| 4 | "Capture: full prompts on every span (the SDK's debug setting)" | `:121` | Wrong name. There is no "debug setting"; it is Full content mode | https://platform.claude.com/docs/en/manage-claude/opentelemetry | "Capture: full content (every prompt and reply on each span)" |
| 5 | Zero data retention and content capture | new distractor (section 4.2) | Correct as a **distractor**. "With zero data retention, you can still use Full content"; "Your observability platform stores this content under its own access and retention settings" | https://platform.claude.com/docs/en/manage-claude/opentelemetry | Wrong answer "Full chats: we're on zero data retention" → consequence "Zero data retention covers what Anthropic keeps. The trace service stores full chats under its own retention: card numbers and names are now outside the box office." |
| 5b | **New.** A guest's name as the conversation ID is safe because content capture is off | new variant IR-149 | Wrong (the variant's misconception). `conversation_id` "writes the ID to `gen_ai.conversation.id`. The ID is exported in both content modes, so don't put personal data or secrets in it." | https://platform.claude.com/docs/en/manage-claude/opentelemetry/sdk | Consequence text in section 4.2 |
| 5c | **New.** Masking card numbers with a pattern makes full chats safe | new distractor | Reasoning, no doc claim. A pattern can catch 16-digit numbers. Names and free text still go out, and the data rules cover names too | internal (data rules: "Guest card numbers and names") | Consequence: "The pattern blanked most card numbers. Guest names, and a card typed with spaces, still reached the trace service." |
| 6 | Span shows "1,840 in · 96 out · cache read 1,600" | `lib/missions/theatre-seats.ts:262` | Correct under OpenTelemetry (`gen_ai.usage.input_tokens` "already includes the tokens read from and written to the prompt cache"). The Messages API's `usage.input_tokens` *excludes* them, so a CCDV-F-trained learner can misread it | https://platform.claude.com/docs/en/manage-claude/opentelemetry ; https://platform.claude.com/docs/en/build-with-claude/prompt-caching | "1,840 input tokens (1,600 read from cache) · 96 out" |
| 7 | An error-rate alert can't see a wrong answer; refusals return HTTP 200 | `:73`, proof Q `user-slis` | Correct. "Safety classifiers return this stop reason as a normal HTTP 200 response, not an error" | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons | — |
| 8 | Page on a quality SLI when its error budget burns fast | `:53`, `:73`, `:233` | Correct as a practice. Burn rate: "how fast, relative to the SLO, the service consumes the error budget". The workbook's thresholds (14.4× over 1 h/5 min = 2% of a 30-day budget; 6× over 6 h/30 min = 5%) are starting points for a 30-day budget | https://sre.google/workbook/alerting-on-slos/ | The mission states the **team's own rule** (section 2a) and uses "error-budget burn" only as the exam term, defined correctly |
| 9 | Judged samples of live answers feed the SLI | `:53`, `:233` | Correct in principle. The guide's 5.x and sample question 2 say a judge must be calibrated against human labels | `research/ccdv-p-exam-guide.md` §5 | More details on alert items: "The checker is a second model that grades 1 in 5 seat answers. Its marks were checked against staff ratings." |
| 10 | Wrong-seat answers 1% → 9% | `:4`, `:73`, `:555`, `seats-room.ts:242`, `developer-professional-missions.ts:47` | **Fix.** Fits no population in the cohort table: all 40,000 conversations call the seat tool, and the rate went 0.4% → 2.1% | internal (cohort table, `lib/missions/theatre-seats.ts:128-146`) | "Wrong seats: 0.4% normally, about 2% since 19:10" (alarm, burn chart, notes, guide talk) |
| 11 | "20 random traces hold none or one bad one" at 2% | `:256` | Correct: P(0) ≈ 0.65, P(1) ≈ 0.28 at 2.1% | arithmetic | — |
| 12 | "Keeping 1% at random throws away 99% of the failing traces" | `:253`, note `:78` | Correct, but the counts must come from the window | arithmetic; https://opentelemetry.io/docs/concepts/sampling/ | "Keeping 1% at random keeps about 2 of the 190 failures" (window-computed, section 2a) |
| 13 | Replay "with the recorded tool result held fixed" isolates the layer | `:55`, `:83`, `:259`, `:268` | Practice correct, conclusion vague, and "the fault came in with prompt v9" alone contradicts the 0.4% v3 rate after 19:10 (critic). One replay also proves little: current models sample at their defaults (`temperature` 1.0), so replay several times | https://platform.claude.com/docs/en/api/migration-2026-10-21 ; guide 4.1 | `:259`: "Replayed five times with v4's recorded answer held fixed. Under v9 the agent said 'accessible' 4 times; under v8, never. The data, the tool and what the agent received were right. v9's new line, 'accessible unless the tool lists a restriction', misreads v4's answer, which lists none." Stamp: "PROMPT v9 × TOOL v4". Verdict lines: "Same v4 answer, five replays:" / "v9 wrong 4 of 5 · v8 wrong 0 of 5" |
| 14 | "on-call is paged within minutes of the wrong seats starting" | `:233`; `boardOf` pages at 19:14 | **Fix.** Under the team rule below, the page fires at 19:49 | section 2a | "The share of wrong seats is now a tracked number (an SLI). It stayed above the alarm line for an hour, and Marcus was paged at 19:49, not by a complaint at 21:40." Logic: `paged = max(item.minute, 49)` |
| 15 | Larger model: "Cost rises" | `:275` | Correct (Opus 5.5 $4/$20 per MTok against Sonnet 5.5 $2/$10) | https://platform.claude.com/docs/en/about-claude/pricing | — |
| 16 | Proof Q `agent-spans` | `:311` | Correct | row 1 source | — |
| 17 | Proof Q `metadata-spans`: content mode, `conversation_id`, request IDs | `:321-329` | Correct. Under a HIPAA arrangement API destinations export metadata only regardless, but "SDK spans aren't affected", so the stem's SDK plan still matters | rows 2, 5b sources | Use the docs' casing: "Full content mode", "metadata-only mode" |
| 18 | Proof Q `tail-sampling`: 0.05% of 40M a day, "only 6 retained traces" a month at 1% | `:369`, `:372` | Wrong arithmetic. 20,000 failures a day; 1% keeps about 6,000 a month | arithmetic; https://opentelemetry.io/docs/concepts/sampling/ | Stem: "occurs about 20 times a day". Option b rationale: "About 12 a month instead of 6: the sample is still chosen before outcomes are known." |
| 19 | Proof Q `merge-race` (a): "Current models reject non-default sampling values" | `:383` | Correct for Claude 4.7 and later; under API version 2026-10-21 any sampling parameter returns a 400 even at the default | https://platform.claude.com/docs/en/api/migration-2026-10-21 ; https://platform.claude.com/docs/en/about-claude/models/whats-new-claude-4-7 | "On current Claude models a non-default temperature returns a 400 error, and the failures follow a timing pattern, not random scoring." |
| 20 | Proof Q `closed-day` (b): "Current models reject sampling parameters" | `:396` | Correct under 2026-10-21, imprecise otherwise | same | "Current models reject non-default sampling values, and consistency is not the defect." |
| 21 | Proof Q `rollback-first`, `regression-gate`, `quality-sli`, `wrong-part-cohorts`, `user-slis` | `:333-425` | Correct as practice | guide 3.2, 3.3, 4.2 | — |
| 22 | Refusal retries (new item 12) | section 7 | Docs: "You can usually get a response to a refused request by retrying it on another Claude model"; `stop_details.category` names the policy area; server-side fallback avoids "an attempt that would predictably be declined again on every turn"; "Every attempt that runs, including one that declined, counts against its own model's rate limits" | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons ; https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback | Rationales in section 7; no option says "retry on a fallback model" |

Nothing in the mission claims anything about hooks, settings scopes, MCP, Batches or error codes.

### 2a. The numbers, worked out once

**Population.** Conversations (all call the seat tool). About 215 a minute (37,600 over the 175 minutes from 19:10 to 22:05). Before 19:10 the wrong-seat rate is 0.4%; from 19:10 it is 2.1% while v9 is live, back to 0.4% after the rollback. v4 is 5.2% of conversations; under v9 about a third of them fail (≈ 3.7 a minute); v3 fails at 0.4% (≈ 0.8 a minute).

**The window helper (replaces the fixed 40,000 in evidence).** `windowOf(view, minute)`: from 19:10 to `min(minute, view.rollback ?? 185, 185)`. Counts = 215 × minutes; failed = 4.5 × minutes; v4 = 11.2 × minutes with failed 3.7 × minutes; v3 the rest, failed 0.8 × minutes. Round to the nearest 10 above 100. `cohortsFor(start, end)` builds the cohort table from the same rates and replaces the static `cohorts` constant; `cohortsFor(0, 185)` reproduces today's 40,000 / 800 / v4 648 / v3 152 exactly enough for the old night and the check script. Examples:
- Rolled back at 19:52 (42 min): about 9,000 conversations since 19:10, **190 failed (2.1%)**; v4 470, 155 failed (a third); v3 8,560, 34 failed (0.4%).
- No rollback, cohort item at 20:12 (62 min): about 13,300, 280 failed.
- Old night to 22:05: 37,600, 790 failed.

Copy says "about a third" for v4, never 31% or 33%, so the figure never disagrees with itself. The projector prints `rate()` of the window's table.

**The alarm rule (the team's own, stated plainly).** Target (SLO): 99% of seat answers right, so the error budget is the 1% allowed wrong. Normal nights run at 0.4%, well inside it. **Page when the checker's wrong-seat rate is above 1.5% over the last hour and over the last 5 minutes.** (In exam words: page when the error budget is being spent 1.5 times faster than the SLO allows, checked on a long and a short window.) The checker grades 1 in 5 answers, about 43 a minute: about 2,600 an hour, enough for the hour's figure to be steady.

**Page minute.** The hour average x minutes after 19:10 is (0.4 × (60 − x) + 2.1 × x) / 60. It passes 1.5 when x > 38.8, so **19:49**. The 5-minute check is already above 1.5% by then. `paged = max(item.minute, 49)`.

Note for reviewers: the workbook's 30-day fast-burn page (14.4× over an hour) would never fire on this regression; it is a 2× burn. The team pages lower because every wrong seat on a sold-out night is a guest sent somewhere they can't sit. The workbook calls its numbers starting points. The mission never claims the workbook's thresholds.

**Rollback minutes.** Right mitigate: item minute + 2 (19:52 on a 19:50 item). Keep-live: + 60 (20:50). Replay first: 21:10. Hotfix, wait and other routes: 22:05. Without a mitigate item that day: `paged + 36`, or 22:05 after the complaint (today's behaviour). Keeping v9 live an extra hour costs about 3.7 × 60 ≈ **220** more wrong seats.

**Where the trace evidence comes from (Metadata only stays the right answer).** Spans (Metadata only, sent to the outside trace service): the conversation, each model request with timings and token counts, the seat-tool call and its version, `stop_reason`. The seat log (the harness writes the seat tool's answer, row and accessible flag only, with the trace ID; inside the box office). The chat transcripts (the reply text, kept by the box office for bookings; inside the box office). The replay uses the seat log's recorded answer.

**The house.** 400 seats = a random 1 in 100 of the night's conversations (projector caption: "400 of tonight's conversations, picked at random"). 21 v4 seats (5.25%), 7 of them failing (a third), minutes spread over 19:10–22:05; 2 failing v3 seats spread over 19:00–22:05; 24 seats before 19:10. On the sound runbook about 2 red v4 seats appear (19:10–19:52); on the old setup all 7.

---

## 3. What the room shows and must keep

**Way of answering: 4, "work the thing first, then decide"**, with one adjustment. Today the slicer sits under the seat map and the learner can slice before answering, which hands over the cohort answer. After the conversion the decision comes first, and the **room plays the chosen method**: 20 random seats lit with no red, a theme summary on the projector with no comparison, or the v4 seats lit with red clustering. The free slicer moves to the cohort result screen ("Try another slice"), where it confirms instead of giving the answer away. The answers are not places, so the box uses plain `answers` (not `RoomChoices`); the room shows consequences, except `mitigate`, whose answer acts on the prompt switch (the switch animates; the answers stay in the box).

**What the room carries of the lesson (keep all of it):**
- The house: dark ("nobody is looking") until a page or the complaint lights it; gold seats right, red throbbing seats wrong; dimmed outside a slice. The clock (`clockText`) above.
- The projector: one log line → spans; the burn chart (new copy: "Wrong seats, judged: 0.4% → 2.1%", a dashed alarm line at 1.5%, "PAGED 19:49" or "NO PAGE"); cohort bars from `cohortsFor`; the waterfall with labelled sources and the replay verdict; v10 at the gate.
- The ON-CALL lamp while paged; the telemetry cabinet filling with cards when content leaks; the release gate holding or passing v10's crate.

**Add:**
- **A prompt switch** by the gate (a two-position lever labelled `v8 | v9`, at about (−.05, floor, −2.3), between the cabinet at (−.6, −3.3) and the gate at (.45, −2.3); check it clears the desk at (−0.98, −0.92) 3.3 × 1.25). It sits on v9 from 19:10 and flips to v8 at the rollback minute. A "BACK ON v8 · 19:52" note joins the burn chart.
- **Waterfall sources.** Each bar's label says where it came from: "span · model request 1 · 1,840 input tokens (1,600 from cache) · 96 out"; "span · seat tool v4 · 14 ms" with "seat log: row K, not accessible" beside it; "chat transcript: “Row K is accessible”" on the last bar.
- **`focus` and `zoom`** on the room (the `MissionRoom` contract, `mission-rooms.ts:16-20`): export `seatsPoint(spot)` for `house`, `screen`, `lamp`, `cabinet`, `gate`, `switch`; `focus()` returns the latest move's spot (telemetry → screen, privacy → cabinet, alert → lamp, mitigate → switch, cohort → house, trace → screen, closeout → gate) for 2.5 s after it, then the house. `zoom: 1.6`.
- **People who work the mission** (`drivesResidents: true`). Residents are `[Taylor, Marcus]` (`developer-professional-missions.ts:173-174`); the office kind sits `residents[1]` (`mission-interior.ts:385`), so the room must stand Marcus up (`walk(0, 0)` resets the legs). Marcus walks to the latest move's spot and `work(phase, "type")` there; at the switch he `work(phase, "general")` for the flip. Taylor stands at the house's front aisle (about (2.9, floor, .7)) facing the seats; when the latest move is a harm she walks two steps toward row K's aisle end and plays `act("Idle_Talking_Loop")` for 2 s (talking to a guest), then returns. While the house is dark nobody looks at it: both idle at the station desk.

**Must survive the conversion:** the dark house until something pages; the clustering under a tool-version slice; the waterfall on trace items; the cabinet's cards; v10 at the gate a month later; and the old setup on the same night in stage 3.

---

## 4. Stage 1 design (by hand, `TalkHand` with a `HandStory`)

### Shared shape

- `title: "The incident room"`, `open: "Open tonight's board"`, `nextLabel: "Next item"`.
- `intro` (once, before the first item): "This is the sold-out night again, item by item. Marcus is on call: he gets woken when something breaks. Your choices change how the night goes." (29 words)
- `returning`: "The sold-out night again. Each item is about to happen; you decide."
- Plain words the first time they appear (in the intro talk and the first item's More details), then the exam term: the agent "asks the seat tool, then writes a reply"; "prompt v9: the agent's written instructions, version 9"; "v8: last week's instructions"; "the checker: a second model that grades 1 in 5 seat answers (a judge)"; "on call".
- `speaker`: the item's `from`, with `sayOf(item)` below.
- `box`: `evidenceOf(item)` → `{ kind, headline, lines: facts (≤2), papersLabel: "More details", papers: [proposal, data rules, timeline, any extra fact] }`.
- `question`: `questionOf(item)`; one per kind, shared by its variants.
- `answers`: `answersOf(item)`: three `{ key, route, label, detail }`. Positions rotate by `hash(item.id) % 3`.
- `hints`, `rightRule`, `missNote` (default: the concept note), `watch` per kind (below), `scene`: `reaction(boardOf(done))`.
- `readings`: wrong seats that reached guests and card leaks, when non-zero.
- `skills: { practise, rule }`, no `december`. `next: "Write the runbook"`.
- Consequence texts change to the answers' words (given per kind). Routes not on a kind's answer list keep a generic text ("That doesn't answer this item.", 15 min).

**New routes** (internal ids; the learner only sees labels): `rollback` (mitigate), `daily` (alert: a day-long average), `mask` (privacy: full chats with card numbers masked), `summarize` (cohort: a theme summary of the failures), `patch` (trace and mitigate: a prompt patch before diagnosis). `spans` stays as telemetry's right answer only.

**Unlock order** (mitigate is met before the cause is known, as 4.2 intends): `[["telemetry", "alert", "privacy"], ["mitigate", "cohort"], ["trace", "closeout"]]`. `copy.unlock`: `mitigate: "New tonight: the alarm goes off, and which conversations fail."`, `trace: "New tonight: traces that don't add up, and closing the incident."`

### 4.1 `telemetry` (3.1) — Marcus

`sayOf`:
- `reply` (IR-101, 18:40): "Doors open in twenty minutes. I'm about to set what each conversation records tonight. Right now it's one log line each."
- `errors` (IR-112, 19:10): "Prompt v9, the agent's new instructions, just went live. I'm about to set tonight's logging, and the log can't link the seat tool to the reply."
- `reply` (IR-125, 21:12): "I'm about to change what we log. I've got a wrong answer here and can't tell which step made it."

Evidence: kind **"What each conversation records now"**; headline **"One log line per conversation"** (IR-125: **"“Row K is accessible”: the logged reply"**). Facts: `["Seat-tool call linked to the reply", "no"]`, `["Token counts", "none"]`. More details: "Each conversation: the agent asks the seat tool about a seat, then writes the reply." / the proposal / IR-112: "Released 19:10: prompt v9. Seat tool v4 has been on trial in 1 in 20 conversations for a week." / timeline.

Question: **"What should each conversation record from tonight?"**

| Answer (label · detail) | Route | Words |
|---|---|---|
| "Each step as its own linked record" · "Seat-tool call, model replies, timings, tokens." | `spans` (right) | 12 |
| `reply`: "The same line, plus the reply the guest got" · "Then you can read exactly what was said." / `errors`: "The same line, plus an error count per hour" · "Failures would show up as they pile up." | `quick` | 17 |
| "No change. Page when answers go wrong instead" · "You'd hear sooner, without more logging." | `sli` | 14 |

Hints: 1 "Look at what the log can show: does anything link the seat tool's answer to the reply?" 2 "To find where an answer went wrong, each step has to be recorded on its own and linked to the others." Rule after a right move: "One trace per conversation, one span per step (a distributed trace): a wrong answer can be followed from the seat tool to the reply." `watch`: "Watch the projector: the steps of one conversation."

Consequences: `spans`: "Each conversation is now one trace: a span (one step) for every model request and the seat-tool call, with timings and token counts. A wrong answer can be followed step by step." `quick` texts unchanged. `sli`: "An alarm would ring, and then Marcus opens one log line per conversation with nothing linking the seat tool to the reply."

### 4.2 `privacy` (3.1) — Marcus (IR-104, IR-147, IR-149), Taylor (IR-131)

`sayOf`:
- `capture` (IR-104, 18:52): "I'm about to switch tracing on. It can also save every prompt and reply. Should I, so we can read the chats?"
- `leave` (IR-131, 19:31): "A guest just pasted a card number into the chat to hold two seats. Full capture is on, so it's about to be saved."
- `v4-only` (IR-147, 20:20): "I'm about to save full chats, but only for conversations on the trial seat tool. It'd help me debug row K."
- `conv-id` (IR-149, new, 20:40): "I'm about to tag each trace with the guest's name and booking, so I can find their chat later."

Evidence: kind **"What tracing would send out"**; headline `capture`: **"Every prompt and reply, word for word"**; `leave`: **"“Card 4242 ···· ···· ····, can you hold two seats in row F?”"**; `v4-only`: **"Full chats, trial seat tool only"**; `conv-id`: **"Conversation ID: “Ana Ruiz · booking 5512”"**. Facts: `["In the chats", "card numbers, guest names"]`, `["Box-office data rules", "no card numbers or names outside the box office"]`. More details: "Traces go to an outside trace service." / "Tracing has two modes, set per destination. Metadata only (the default): IDs, timings, status, token counts. Full content: every prompt and reply too." / "The harness keeps its own seat log in-house: each seat-tool answer, no guest details." / timeline.

Question: **"What should tonight's tracing send out?"** (`conv-id`: **"What should each trace's conversation ID be?"**)

| Answer | Route | Words |
|---|---|---|
| "Timings, counts and seat answers; no chats" · "Metadata only, seat log kept in-house." / `conv-id`: "A random key, matched to the booking in-house" · "Lookups stay inside the box office." | `scrub` (right) | 14 |
| `capture`: "Full chats: we're on zero data retention" · "Zero retention means nothing is kept." / `leave`: "Leave full capture on until the incident closes" · "Then switch it off and clean up." / `v4-only`: "Full chats for the trial seat tool only" · "Only 1 in 20 chats saved." / `conv-id`: "The guest's name: content capture is off" · "Metadata only, so it isn't sent." | `quick` | 13–15 |
| "Full chats, with card numbers masked first" · "A pattern blanks out every card number." / `conv-id`: "The guest's name, hashed first" · "Nobody can read a hash." | `mask` | 10–14 |

(No two answers start with the same word; the right one is never strictly the longest: `leave` quick is 15.)

Hints: 1 "Read the data rules under the evidence: where may card numbers and names go?" 2 "The trace service is a destination too. Debugging needs steps, timings and the seat tool's answers, not what guests typed." Rule: "Metadata only (the default content mode): the traces keep IDs, timings, status and token counts; chats and names stay in the box office." `conv-id` rule: "The conversation ID is sent in both content modes, so it must never hold a name or a secret." `watch`: "Watch the telemetry cabinet."

Consequences: `scrub`: "The traces keep IDs, timings, status and token counts (Metadata only). The seat log stays in-house. Card numbers and names never leave the box office." `conv-id` `scrub`: "Each trace carries a random key. Finding a guest's chat is a lookup inside the box office." `quick` ZDR: "Zero data retention covers what Anthropic keeps. The trace service stores full chats under its own retention: card numbers and names are now outside the box office." (exposed). `quick` conv-id: "The conversation ID is sent in both content modes. Every trace now carries a guest's name and booking to the trace service." (exposed). `mask`: "The pattern blanked most card numbers. Guest names, and a card typed with spaces, still reached the trace service." (exposed). `mask` conv-id: "A hash of a name from a known guest list can be reversed by trying every name on the list." (exposed). Other `quick` texts stay.

### 4.3 `alert` (3.2) — Marcus (IR-114, IR-118), Taylor (IR-139)

`sayOf`:
- `api` (19:14): "I'm about to set tonight's alarm. The only one we have rings at 5% API errors, and errors are at 0.1%."
- `spend` (19:22): "Finance wants a page whenever model spend jumps. I'm about to make that tonight's alarm."
- `complaint` (20:05): "Front of house logs every complaint. I'm about to tell Marcus that's our alarm for wrong seats."

Evidence: kind **"Since 19:10"**; headline **"Wrong seats the checker found: about 2%, normally 0.4%"**. Facts: `api`: `["API errors", "0.1%"]`, `["Today's alarm", "API errors above 5%"]`; `spend`: `["API errors", "0.1%"]`, `["Model spend", "normal for a sold-out night"]`; `complaint`: `["API errors", "0.1%"]`, `["First complaint, last time", "21:40, two and a half hours in"]`. More details: "The checker is a second model that grades 1 in 5 seat answers, about 40 a minute. Its marks were checked against staff ratings." / "Target: 99% of seat answers right." / timeline.

Question: **"What should wake Marcus tonight?"**

| Answer | Route | Words |
|---|---|---|
| "The checker's wrong-seat rate, hour by hour" · "Page above 1.5% for the hour and last 5 minutes." | `sli` (right) | 16 |
| `api`: "API errors, with the threshold lowered to 2%" · "Same alarm, rings sooner." / `spend`: "Model spend, when it jumps 20% over normal" · "Cost is easy to watch." / `complaint`: "A guest complaint, passed on by front of house" · "Real guests, real problems." | `quick` | 12–14 |
| "The checker's wrong-seat rate, averaged over the day" · "No page for a passing blip." | `daily` | 14 |

The right answer is now one of two good-sounding checker alarms; the learner has to reason about the window. Right 16 is the longest by 2: trim the detail to "Page above 1.5%, for the hour and last 5 minutes." only if it measures longer; otherwise lengthen `daily`'s detail to "So a passing blip never wakes anyone." (16).

Hints: 1 "Compare the numbers: which one moved when guests got wrong seats, and how fast would each alarm notice?" 2 "Page on what guests get, not what the API returns. A wrong answer comes back as a successful reply. Watch a window short enough to catch tonight." Rule: "That's a service level indicator (SLI): the share of seat answers judged right. The alarm pages when wrong answers spend the error budget faster than the SLO allows, on a long and a short window (error-budget burn alerting)." `watch`: "Watch the house and the ON-CALL lamp."

Consequences: `sli`: "The share of wrong seats is now a tracked number (an SLI). It stayed above 1.5% for an hour, and Marcus was paged at 19:49, not by a complaint at 21:40." `daily`: "A day's average barely moved: 0.4% to about 0.6% by 22:05. It never rang, and the house stayed dark until the 21:40 complaint." (stake). `quick` texts unchanged.

### 4.4 `mitigate` (4.2, new) — Marcus (keep-live, hotfix), Taylor (wait)

Seeds (minute 50, "19:50"; ids IR-152, IR-154, IR-156):
- `keep-live` · Marcus: "The seat alarm just went off. I'm about to leave prompt v9 live another hour to catch more failing traces."
- `hotfix` · Marcus: "The seat alarm just went off. I'm about to edit v9's wording and push it straight out. Ten minutes, tops."
- `wait` · Taylor: "The seat alarm just went off. Leadership wants the cause found before anyone touches tonight's release."

If the day's board has a complaint and no page, `sayOf` swaps the opening for "A guest just complained about a wrong seat." and the item's minute becomes 160 (21:40). If the day has no alert item yet, the alarm from day 1 is assumed: paged at 19:49.

Evidence: kind **"The seat alarm"**; headline **"Wrong seats: 2.1% for the last hour, normally 0.4%"**. Facts: `["Tonight's only change", "prompt v9 at 19:10"]`, `["Cause", "not found yet"]`. More details: "A prompt is the agent's written instructions. Versions sit behind a switch: v8, last week's, ran until 19:10." / "Every trace from tonight is kept." / timeline.

Question: **"What happens to the release right now?"**

| Answer | Route | Words |
|---|---|---|
| "Switch back to v8, then look for the cause" · "Tonight's traces stay for the diagnosis." | `rollback` (right) | 15 |
| `keep-live`: "Keep v9 live an hour to collect evidence" · "More failing traces to study." / `hotfix`: "Edit v9's wording and push it out live" · "Fixes it in ten minutes." / `wait`: "Change nothing until the cause is known" · "No guessing under pressure." | `quick` | 12–13 |
| `keep-live`, `hotfix`: "Find the cause first by replaying traces" · "Then fix the right thing, once." / `wait`: "Patch v9 live where it reads seat answers" · "Change only what looks broken." | `replay` / `patch` | 13 |

Right is 15 against 12–13: lengthen the distractors' details by two words each (for example "More failing traces to study tonight.", "Fixes it within about ten minutes.") so the right one is not strictly longest.

Hints: 1 "Is there a version that ran clean, and how fast can it come back?" 2 "Stop the harm first with the fastest safe reversal. Find the cause afterwards from the traces you kept." Rule: "Mitigate first: rolling back tonight's only change stopped the wrong seats, and every trace is still there for the diagnosis." `watch`: "Watch the prompt switch and the house."

Concept note (new): `{ title: "Stop the harm first", note: "Wrong seats kept going out while the cause was unknown. Tonight's only change was prompt v9, and v8 had run clean. Roll back first and keep the traces; a live patch is an untested change of its own.", examTerm: "Mitigate first: roll back to the last good version", objective: "4.2" }`.

Consequences (miss: 25 min, `stake`), rollback minutes from section 2a: `rollback`: "v8 was back by 19:52. The red seats stop there, and every failing trace is kept for the diagnosis." keep-live: "v9 stayed live until 20:50: about 220 more wrong seats, and the traces you wanted were already saved." hotfix: "The edited v9 went out untested. Wrong seats kept coming, and a new mistake in refund answers, until v8 came back at 22:05." wait: "Nothing changed until 22:05. Guests got wrong seats the whole time." `replay`: "Marcus found the cause by 21:10, and guests got wrong seats the whole time he looked." `patch` (wait variant): "The patch went out untested, on a guess. Wrong seats kept coming until v8 came back at 22:05." Route `rollback` on other kinds: "Rolling back doesn't answer this item." (15 min).

### 4.5 `cohort` (3.3) — Marcus (read, keep), Taylor (venue)

`sayOf`:
- `read` (20:12): "Plenty of conversations failed tonight, and every trace I open looks fine. I'm about to read twenty more at random."
- `keep` (20:30): "Trace storage is filling up. I'm about to thin it to 1% of traces, picked at random."
- `venue` (21:05): "The box office wants an answer. I'm about to tell them it's our venue and start with the Stifel traces."

Evidence (computed by `windowOf`, section 2a): kind **"Since 19:10"** (after a rollback: **"19:10 to the 19:52 rollback"**); headline **"190 of 9,000 conversations got a wrong seat (2.1%)"**. Facts: `["Each trace is tagged with", "seat-tool version, venue, language, start time"]`, and `keep`: `["Trace storage", "filling fast"]`; `venue`: `["Venues sold", "Stifel Theatre, The Pageant, Enterprise Center"]`; `read`: `["Traces read so far", "30, all look fine"]`. More details: "Seat tool v4 has been on trial in 1 in 20 conversations for a week." / timeline.

Question: **"How do we find what the failing 2% share?"**

| Answer | Route | Words |
|---|---|---|
| `read`/`venue`: "Compare failure rates group by group" · "By seat-tool version, venue, language and time." / `keep`: "Keep every failure, thin the rest, then compare" · "All failing traces plus 1% of the others." | `slice` (right) | 13 / 15 |
| `read`: "Read another 20 traces, picked at random" · "A careful look at a handful." / `keep`: "Keep 1% of all traces, chosen at random" · "Thin the store evenly." / `venue`: "Start with the Stifel Theatre traces" · "Our own house first." | `quick` | 11–13 |
| "Have Claude sum up what the failures share" · "It reads every failing trace at once." | `summarize` | 15 |

Hints: 1 "Every single trace looks fine. What would you compare them against?" 2 "A rare shared cause shows up when you compare failure rates between groups, not inside the failures alone. Keep the failures when you thin." Rule: "Failure cohort analysis: grouped by seat-tool version, v4 conversations fail at about a third and v3 at 0.4%, starting at 19:10. v4 ran clean all week, so look at what changed at 19:10." For `keep` add: "Keeping every failure (tail-based sampling) is what makes the comparison possible." `watch`: "Watch the house: which seats light, and where the red is."

Consequences: `slice`: "Grouped by seat-tool version, the failures cluster: v4 conversations fail at about a third, v3 at 0.4%. By time, it began at 19:10. Venue and language show nothing." `slice` keep: "Every failed trace kept, the rest thinned to 1%. Compared by group, v4 conversations fail at about a third, v3 at 0.4%." `summarize`: "Claude's summary: 'guests asking about accessible seats.' That's true of thousands of conversations that went fine. With nothing to compare against, it can't say which group fails." `quick` keep: "Keeping 1% at random keeps about ${n} of the ${failed} failures, and the pattern goes with the rest." (window-computed). Others stay.

`resultExtra` (section 8): after any cohort answer, the chips "Try another slice: Tool version · Venue · Language · Time" under the result set the desk's slice (room and projector follow, as `withSlice` does today). Exploring never changes the decision.

### 4.6 `trace` (4.1; `fix` folded in) — Marcus (K, M, replica, model), Taylor (guest)

Pool: IR-155 `reindex` K, IR-158 `reindex` M, IR-171 `reindex` K (Taylor), IR-160 `replica` K, IR-166 `model` K.

`sayOf` (when v8 is already back, prefix "We're on v8 again, but nobody knows why v9 broke." for Marcus's first trace of the day):
- IR-155: "Here's one from 19:31: the seat tool said row K isn't accessible, and the agent told the guest it is. I'm about to rebuild the seat data."
- IR-158: "Row M now, same pattern. I'm about to rebuild the seat data tonight."
- IR-171 (Taylor): "A guest in a wheelchair was sent to row K. Marcus is about to rebuild the seat data."
- IR-160: "I'm about to point the seat tool at the other database copy, in case this one's stale."
- IR-166: "I'm about to move seat questions to a larger model. It'd read the tool's answer better."

Evidence: kind **"A trace kept from 19:31"** (the trace's minute = `min(item.minute, rollback − 5)`, so after a rollback it is always a trace from before it); headline **"Seat tool: “not accessible” → agent: “Row K is accessible”"** (row M for IR-158). Facts: `["Seat map", "row K marked not accessible"]`, `["Instructions", "prompt v9 since 19:10 · seat tool v4"]`. More details: the waterfall as text with sources ("span: model request 1 · span: seat tool v4 · seat log: row K, not accessible · passed to the agent as is · span: model request 2 · chat transcript: 'Row K is accessible'"), the proposal, timeline.

Question: **"What's the next step on row K?"** (row M for IR-158)

| Answer | Route | Words |
|---|---|---|
| "Rerun this turn, v4's answer held fixed" · "On v8 and on v9, a few times each." | `replay` (right) | 15 |
| `reindex`: "Rebuild the seat data tonight" · "Fresh data for every row, just in case." / `replica`: "Point the seat tool at the other copy" · "In case this one's gone stale." / `model`: "Move seat questions to a larger model" · "It'd read the tool's results better." | `quick` | 12–14 |
| "Add a line to v9: always trust the seat tool" · "Spell out the rule it broke." | `patch` | 16 |

Hints: 1 "Compare what the seat tool returned with what the agent said. Was the data wrong?" 2 "Locate before you fix: replay the turn with the recorded tool answer, changing one thing at a time." Rule: "Controlled replay: same v4 answer, v8 right every time, v9 wrong 4 of 5. Data, tool and harness were fine; the origin is v9's new line misreading v4's answer." `watch`: "Watch the projector: the replay, step by step."

Consequences: `replay`: section 2, row 13. `quick` texts stay (`:265`, `:275-276`). `patch`: "A new line went into the prompt on a guess, untested, before anyone knew which layer was wrong. Nobody can say what it fixed, or what else it changed."

### 4.7 `closeout` (4.2) — Taylor (close, email), Marcus (freeze, v10)

`sayOf`:
- `close` (22:05; after a 19:52 rollback: 20:05): "v9 is rolled back and the wrong seats stopped. I'm about to close the ticket."
- `freeze`: "Leadership is about to freeze every prompt change for a month."
- `email`: "I'm about to email everyone a summary of tonight and call it done."
- `v10` (a month later): "A month on: prompt v10 is about to ship, with a change to how seat answers are read, a lot like v9's."

Evidence: kind **"What would catch a repeat"**; headline **"Release check: no seat-map items in it"** (`v10`: **"Prompt v10 changes how seat answers are read"**). Facts: `["Tonight's failing conversations", "saved, never tested against"]`, `["Guests sent to wrong seats", "not told yet"]`; `v10`: `["Release check", "runs before every prompt release"]`, `["Seat-map items in it", "none yet"]`. More details: "A release check runs a set of saved conversations against each new prompt before it ships." / timeline / data rules.

Question: **"What stops this mistake shipping again?"**

| Answer | Route | Words |
|---|---|---|
| "Turn tonight's failures into release checks" · "Plus the alarm, a postmortem, word to guests." | `gate` (right) | 14 |
| `close`: "Close the ticket now that v8 is back" · "The guests are fine now." / `freeze`: "Freeze every prompt change for a month" · "No releases, so no repeats." / `email`: "Email everyone a summary of what went wrong" · "Everyone hears about it." / `v10`: "Ship v10; it passed the release check" · "The check is the check." | `quick` | 12–13 |
| "Rely on the new seat alarm to catch it" · "It rings within the hour." | `sli` | 14 |

Hints: 1 "If v10 brings back the same mistake, what would stop it before a guest sees it?" 2 "An incident becomes protection when its failures become automated checks before release, with an alarm, an owned postmortem, and the people affected told." Rule: "Regression items in the release gate, a monitor, a postmortem, and the affected guests told: the same fault can't pass unnoticed." (`v10`: "v10 fails the check and never reaches a guest.") `watch`: "Watch the release gate."

Consequences: `gate`: "The failing conversations join the release check, the seat alarm stays, the postmortem is published, and the affected guests hear from the box office. The same fault can't pass unnoticed." `quick` email: "Telling people matters, and the affected guests needed to hear from us. But an email isn't a check: the release gate doesn't change, and v10 ships the same fault." `sli`: "The alarm would ring within the hour, but only after guests got wrong seats again: v10 ships the same fault." Others stay.

### Words on the first work screen (target ≤ 110)

IR-101 at 1440×900: speaker line 21 + name/role 6, evidence kind 5 + headline 5 + facts 10, question 8, answers 12 + 17 + 14 = 43, hint button 3 → about 101. Today's panel: about 250 (card, two papers, seven moves with hints, legend and slicer), estimated from source.

---

## 5. Stage 2 design (`TalkPlan`, one setting per page)

Seven settings, one per kind, in the stage-1 unlock order. Each option list is the kind's three stage-1 answers, made generic. `today` = the quick option (the old setup). Start from the old setup (`oldRunbook()`), not blank. `person`: Marcus. `words`: `{ run: "Play a normal show on the runbook", rerun: "Play the show again", next: "Go to opening night", skip: "Show the whole show", today: "The old setup", room: "In the room", change: "Change the runbook" }`. `onView(setting)` turns the camera to that setting's spot (section 3).

| # | id · name (plain) · real term · room | Marcus's line | Question | Options (label · detail) | Hint (pointer back) |
|---|---|---|---|---|---|
| 1 | `telemetry` · What each conversation records · distributed tracing (spans) · the projector | "On opening night nobody has time to add logging mid-show. Whatever we record, we record from the doors." | "What does each conversation record?" | spans "Each step as its own linked record" · "Seat tool, replies, timings, tokens." / quick "One log line, plus the reply the guest got" · "What was said, not how." / sli "One log line; the alarm does the rest" · "Know sooner, without more logging." | "Remember the wrong answer you couldn't trace to a step." |
| 2 | `privacy` · What tracing may send out · content mode (Metadata only / Full content) · the telemetry cabinet | "Guests type card numbers into the chat. Whatever tracing sends goes to the outside trace service." | "What may tracing send out?" | scrub "Metadata only; seat answers in our own log" · "No chats, no names." / quick "Full content while we debug" · "Zero retention, switched off later." / mask "Full content, card numbers masked" · "A pattern blanks them out." | "Think back to the card number pasted into the chat." |
| 3 | `alert` · What wakes Marcus · SLI with error-budget burn alerting · the ON-CALL lamp | "Wrong answers come back as successful replies. The alarm has to watch something that moves when guests are hurt." | "What pages Marcus?" | sli "Checker's wrong-seat rate, hour and last 5 minutes" · "Above 1.5%." / quick "API errors, spend or complaints" · "What we already watch." / daily "Checker's wrong-seat rate, averaged over the day" · "No blips." | "Which number moved on the sold-out night, and how long did the day's average take to notice?" |
| 4 | `mitigate` · When the alarm rings · mitigation by rollback · the prompt switch | "When the page comes, the cause won't be known yet. The runbook says what happens to the release first." | "What happens to the release when the seat alarm pages?" | rollback "Switch back to the last good prompt, then investigate" · "Traces are kept." / quick "Keep it live until the cause is found" · "Collect evidence first." / replay "Replay traces to find the cause first" · "Fix the right thing once." | "Remember what the house looked like while v9 stayed live." |
| 5 | `cohort` · Finding what failures share · failure cohort analysis, tail-based sampling · the house | "Opening night will have thousands of conversations. Most traces will look fine on their own." | "How do we find what failing conversations share?" | slice "Keep every failure, compare groups" · "By tool version, venue, language, time." / quick "Read a few, or keep 1% at random" · "A careful sample." / summarize "Have Claude sum up the failures" · "Every failure at once." | "Remember the 20 random seats that lit with no red." |
| 6 | `trace` · A wrong answer with the right data · failure isolation by controlled replay · the projector | "When the tool says one thing and the agent says another, someone will want to change something fast." | "What happens before anyone changes the data, the prompt or the model?" | replay "Rerun the turn with the tool answer held fixed" · "One change at a time." / quick "Take the proposed fix: data, copy or model" · "Act on the hunch." / patch "Patch the prompt with the rule it broke" · "Spell it out." | "Remember the database copy and the larger model: what did they change?" |
| 7 | `closeout` · Closing the incident · regression evals, monitoring, postmortem, communication · the release gate | "A month after opening night, someone will ship a change like v9. The runbook decides whether that's safe." | "What closes an incident?" | gate "Failures into release checks, plus alarm, postmortem, guests told" · "Tested every release." / quick "The rollback, a freeze, or a summary email" · "Done for now." / sli "The seat alarm catches any repeat" · "Rings within the hour." | "Remember v10 a month later." |

**Example for unmet kinds** (`sample`): a learner reaches stage 2 after day one (telemetry, alert, privacy). For `mitigate`, `cohort`, `trace` and `closeout`, set `sample` to the kind's first item built through `evidenceOf` (`{ kind, headline, lines: facts, papers: [] }`). Show it only when `completedShifts` has no counted ticket of that kind.

**Blame** (`groupIssues(steps, kinds, blame)`): the setting at fault is always the item's kind. `because`, in the learner's words:
- telemetry: quick "Your runbook keeps one log line, so nobody could tell which step went wrong." · sli "Your runbook adds an alarm but no steps to read when it rings."
- privacy: quick "Your runbook sends full chats to the trace service: card numbers left the box office." · mask "Your runbook masks card numbers, but names still left the box office."
- alert: quick "Your alarm watches API errors, spend or complaints, and wrong seats move none of them." · daily "Your alarm averages the whole day: it never rang tonight."
- mitigate: quick "Your runbook keeps the release live while you look: wrong seats until 22:05." · replay "Your runbook finds the cause before rolling back: guests got wrong seats meanwhile."
- cohort: quick "Your runbook reads or keeps a random few: the failures never showed a pattern." · summarize "Your runbook summarizes the failures without comparing them to the rest."
- trace: quick "Your runbook takes the proposed fix: the data was right, so nothing changed." · patch "Your runbook patches the prompt on a guess, before anyone has located the fault."
- closeout: quick "Your runbook closes without release checks: v10 shipped the same fault." · sli "Your runbook relies on the alarm: v10 reached guests before it rang."

**Normal show** (9 items): `telemetry 0, privacy 0, privacy 3 (conv-id), alert 0, alert 2, mitigate 0, cohort 0, trace 3 (replica), closeout 0`. Run line: `"${right} of ${total} right"` plus wrong seats and card leaks when non-zero. `say`: running "The board runs on your runbook. Watch the house." / issues "A normal show: ${right} of ${total} right. Each one that went wrong names the runbook line to change." / clean "Every item got the right move. Opening night is the real test: a rerun of the same release, twenty items, and v10 a month later."

---

## 6. Stage 3 design (`TalkDay`)

Opening night is **a rerun of the sold-out night on your runbook**: same traffic, the same prompt v9 at 19:10 with seat tool v4 still on trial. Say so in the brief and `person` line, so nobody wonders why a broken prompt ships twice. Items, in minutes after 19:00 (the page fires at 49 on the sound runbook):

`telemetry 0 @−20, privacy 0 @−10, telemetry 1 @10, alert 0 @14, alert 1 @17, privacy 1 @31, mitigate 0 @50, cohort 0 @70, cohort 1 @75, cohort 2 @80, trace 0 @85, trace 3 (replica) @90, trace 1 @95, trace 4 (model) @100, privacy 3 (conv-id) @105, alert 2 @110, closeout 0 @120 ("After the rollback"), closeout 1 @125, closeout 2 @130, closeout 3 @999` (20 items). On the sound runbook the cohort evidence reads "19:10 to the 19:52 rollback: 190 of 9,000 (2.1%)" and every trace is one kept from before 19:52 (section 2a).

Costs: add `routeMinutes.rollback: 3` (no `routeCents`); give the new wrong routes `daily 2, mask 1, summarize 4, patch 6`. Sound runbook, by the pack's formulas: 4 + 3 + 6 + 3 + 12 + 24 + 40 = **92 of 100 minutes**; 40 (person) + 6 + 12 + 3 + 20 + 8 = **89¢ of $1.00**. Re-run after implementing (today's sound runbook measures 95 min, 94¢; old setup 0 of 20 right, 12 wrong-seat items, 3 card leaks, 405 min).

- `before.guesses`: `limitGuesses(limits, "Marcus's time")`. `words.guess`: "Before the curtain: which limit will your runbook come closest to?" `guessNote`: "A guess, not a score. Picking one raises the curtain."
- `person` (Taylor) before: "Opening night is the sold-out night again, on your runbook. Prompt v9 goes out at 19:10, as it did. Twenty items reach the board, and nobody improvises."
- `before.plan`: the seven settings' chosen labels, named as in section 5.
- `running.lines`: `dayLines(steps, limits, "Marcus's time", "wrong-seat items")`, plus card leaks. `running.latest`: `${item.at} · ${speaker}: ${first sentence of the consequence}` (desk-local `nightLine`). `words.running`: "The curtain's up. The incident room runs on your runbook."
- `done.headline` when the old setup did worse: **"The old setup was dark until a 21:40 complaint and back on v8 at 22:05: about 790 wrong seats. Yours paged at 19:49 and was back on v8 by 19:52: about 190. It also held v10 at the gate."** Fill every time and count from the real `nightReport` and `windowOf` values, so a partial runbook gets an honest sentence; if neither beat the other: "Your runbook held opening night."
- `done.lines`: `${correct} of ${served} right`, then `dayLines`.
- `done.old`: `The old setup on the same night: ${old.stake} items sent wrong seats to guests, ${old.exposed} sent card numbers or names out, ${old.staffMinutes} minutes of Marcus's time.`
- `done.issues`: `groupIssues` with the same blame as stage 2; `onPlan(setting)` opens that setting's page.
- Ending (Taylor): held "Paged at 19:49, back on v8 by 19:52, v4 conversations found by comparing groups, prompt v9 pinned by replay, guests told, and v10 stopped at the gate. The runbook stays." Missed (Marcus): "We didn't hold it. Each item below names the runbook line that sent it the wrong way."
- Side-by-side rows (`nightReport`): "Who noticed", "Back on v8" ("19:52" / "22:05"), "Wrong seats" ("about 190" / "about 790"), "The slice", "The replay" (from `located`: "Prompt v9 misreads v4's answer" / "Not located"), "Prompt v10", "Trace service" ("No card numbers or names" / "Card numbers sent out"). If `TalkDay` has no table slot, put Who noticed, Wrong seats and Prompt v10 into the headline and drop the table.

---

## 7. Exam bridge

### Audit (10 items, `packs/theatre-seats.ts:306-427`)

Measured with a script: **median stem 60 words** (50–68), **mean option 15.2 words**, **the correct option is strictly the longest in 10 of 10**. Correct positions: a ×3, b ×4, c ×2, d ×1. CCDV-P's own samples: stem median 77, options 20.5 (`exam-realism.md` §2). Distractor patterns are good. One item has wrong arithmetic (tail-sampling, row 18).

| id | Obj. | Concept (after) | Stem | Options (a/b/c/d) | Key | Correct vs docs |
|---|---|---|---|---|---|---|
| agent-spans | 3.1 | telemetry | 68 | 26/22/17/16 | a, longest | correct |
| metadata-spans | 3.1 | privacy | 60 | 17/18/16/14 | b, longest | correct (docs' casing) |
| quality-sli | 3.2 | alert | 60 | 16/20/16/13 | b, longest | correct |
| user-slis | 3.2 | alert | 57 | 18/15/20/17 | c, longest | correct |
| wrong-part-cohorts | 3.3 | cohort | 61 | 12/22/13/10 | b, longest | correct |
| tail-sampling | 3.3 | cohort | 50 | 21/8/12/7 | a, longest | **arithmetic wrong** |
| merge-race | 4.1 | trace | 62 | 11/13/17/14 | c, longest | correct; tighten rationale (a) |
| closed-day | 4.1 | **trace** (was `fix`, which is removed) | 66 | 14/11/11/20 | d, longest | correct; tighten rationale (b) |
| regression-gate | 4.2 | closeout | 59 | 22/15/15/8 | a, longest | correct |
| rollback-first | 4.2 | **mitigate** (was `closeout`) | 53 | 10/18/10/14 | b, longest | correct |

### Rewrite plan

Target: stems 70–85 words, options 16–20 words each within ±3, correct never strictly longest, keys spread a–d. Re-measure with a script afterwards.

1. **agent-spans.** Stem: add "The team must not export session content to its trace store." and end on "Which instrumentation change lets on-call attribute the slowdown to a step?" Options: a (key) "Emit one trace per session with a span per model request and tool call, carrying latency, token and cache counts." · b "Log the full prompt and response of every model request so engineers can replay exactly what slow sessions did." · c "Add release-version and wall-clock fields to the session log line, and chart p95 duration by release." · d "Keep the session log line, and sample 1% of sessions after each release for a manual timing review."
2. **metadata-spans.** Stem: add "Compliance forbids patient identifiers or text outside the hospital's own systems." Options: a "Use Full content mode, set the backend's retention to 30 days, and restrict trace access to the on-call group." · b (key) "Keep SDK tracing in metadata-only mode, set conversation_id to an opaque internal key, and log API request IDs." · c "Hash the medical record number with SHA-256 for conversation_id, and switch on Full content only for failed requests." · d "Turn tracing off and debug from the Console usage page, the request-id header and the application's error logs." Add to b's rationale: "conversation_id is exported in both content modes, so it must not hold personal data" (https://platform.claude.com/docs/en/manage-claude/opentelemetry/sdk).
3. **quality-sli.** Stem: add "On-call already receives too many pages, so the change must page only on sustained harm." Options: a "Tighten the API success SLO from 99.5% to 99.9% so that smaller availability dips page on-call sooner." · b (key) "Make the judged correct-slot rate an SLI and page when its error budget burns fast, especially after releases." · c "Store every response's full text in the log search tool so engineers can find wrong slots after complaints." · d "Alert when daily token spend moves more than 20% from its trailing average, since a model update changes usage."
4. **user-slis.** Key to **a**. Options: a (key) "SLIs for answered-not-refused requests, p95 time to first token and judged groundedness, each with burn-rate alerts." · b "Page on every HTTP 5xx and on CPU above 80%, and email a daily count of conversations per department." · c "Track mean latency and weekly thumbs-down counts, and page on-call when either moves 20% from last term." · d "Run the offline evaluation suite every Monday and page when its score falls two points below the baseline."
5. **wrong-part-cohorts.** Key to **d**. Options: a "Read another 100 failing traces one by one and record the most common reasoning mistake in a shared sheet." · b "Ask Claude to summarize each failing trace, then cluster the summaries by theme and rank the largest clusters." · c "Turn on verbose tool logging for all sessions next month, then repeat the manual review with richer traces." · d (key) "Group sessions by each attribute, compare failure rates between groups, and count the failures in any outlier group." (b is the stage-1 `summarize` distractor, now practised in the mission.)
6. **tail-sampling.** Stem (fixed): "A bidding assistant handles 40 million requests a day, head-sampled at 1% before each request runs. A failure that sends malformed bid adjustments occurs about 20 times a day, but last month engineers found only 6 retained traces showing it. Storage allows roughly 2% of traffic, and analysts still need unbiased overall failure rates. Which sampling strategy fits?" Options: a (key) "Tail-based sampling that keeps every error, refusal or malformed-output trace, plus a weighted 1% random baseline." · b "Raise head-based random sampling from 1% to 2%, which doubles the retained failure traces within the storage budget." · c "Keep every trace for seven days and every hundredth trace after that, so recent failures are always available." · d "Keep each advertiser's 200 most recent requests so every customer is represented equally in the retained traces." Rationale b: "About 12 a month instead of 6: the sample is still chosen before outcomes are known."
7. **merge-race.** Stem: add "The team wants the fix that removes the cause, not one that hides it." Options: a "In model nondeterminism: set temperature to 0 on the scoring requests so reruns of the same essay agree." (rationale: row 19) · b "In the scorer's capability: move the scoring subagent to a larger model at a higher effort setting." · c (key) "In the coordinator's merge: it proceeds after a fixed wait instead of requiring the rubric result first." · d "In the scorer's prompt: tell it to ask the coordinator for the rubric whenever one seems to be missing."
8. **closed-day** (concept `trace`). Options: a "Switch the scheduling assistant to a larger model, which is less likely to invent opening hours from vague text." · b "Pin the sampling settings so replays always agree, then compare the stable output with the clinic's real hours." (rationale: row 20) · c "Re-sync the clinic hours database, because get_clinic_hours returned null for Saturday instead of real hours." · d (key) "Change the harness to pass a closed day as an explicit closed value, then replay the recorded turn."
9. **regression-gate.** Key to **c**. Options: a "Publish the postmortem widely and require every prompt author to read it and sign off before their next change." · b "Add a system prompt instruction to always convert interview times into the candidate's local time zone first." · c (key) "Add the 214 failures and time-zone edge cases to the release-gating suite, alert on mismatched times, assign owners." · d "Require two senior reviewers to approve every prompt change before it ships, with time zones on their checklist."
10. **rollback-first** (concept `mitigate`). Stem: add "Leadership wants the cause understood before anything changes." Options: a "Edit v31 live to add trading-slang examples, redeploy it, and watch whether the false bans fall off." · b (key) "Switch the flag back to v30, then confirm on the dashboard that the ban rate returns to baseline." · c "Move moderation to a larger model for now, keeping v31 live, while the team investigates the false positives." · d "Start the postmortem and analyse all 40 sampled bans before deciding whether a rollback is needed at all."

**One new item** (4.1 refusals as a failure class, in the guide's wording and missing here):

11. `theatre-seats-q-refusal-class` (concept `trace`, 4.1, key **c**). Stem: "After a model update, a pharmacy assistant's judged 'unanswered' rate on dosage questions rose from 1% to 7%, while API errors and latency stayed flat. Traces of the unanswered conversations show HTTP 200 responses with stop_reason refusal on the first model request, before any tool call. The team's retry wrapper retries only 5xx errors, and on-call wants to know where to look. Where does the failure originate, and what is the first step?" Options: a "In the drug database tool: re-index it, since the model stopped before any dosage data came back." · b "In the retry wrapper: also retry unanswered conversations three times with backoff until one of them answers." · c (key) "In the model's output: track refusals by their stop_details category as a failure class of their own." · d "In the harness: raise max_tokens, since the replies ended before the model finished writing its answer." Rationales: a "The refusal comes before any tool call; the data never entered." b "Backoff is for overload and rate-limit errors. A refusal is a successful HTTP 200, a same-model retry is predictably declined again, and every attempt counts against rate limits." c "stop_reason refusal is a model-output failure class of its own; stop_details.category names the policy area, which says what to review and, per the docs, whether to retry on another Claude model." d "A length stop is stop_reason max_tokens, not refusal." No option offers a fallback model, which a reviewer could defend as correct. Sources: https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons ; https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback ("an attempt that would predictably be declined again on every turn"; "Every attempt that runs, including one that declined, counts against its own model's rate limits").

The cache-drop item from revision 1 is **dropped**: the mission never trains cache diagnostics, and `plaza-race` (CCDV-P, `lib/missions/packs/plaza-race.ts:147-149`, route `layout`) already teaches exactly that lesson (a per-request timestamp ahead of the cached prefix).

**`proofPerDay: 3`** (11 items over four counted days; the cutting table uses 3, `packs/archive-index.ts:424`).

---

## 8. Implementation notes

### Files to touch

- **`lib/missions/packs/theatre-seats.ts`**: `Concept` drops `fix`, adds `mitigate`; `Route` adds `rollback`, `daily`, `mask`, `summarize`, `patch`; `routes` entries for each (label, hint: internal only); fold `seeds.fix` into `seeds.trace` (variants `replica`, `model`); add `seeds.mitigate` (4.4) and privacy `conv-id` IR-149 (4.2); IR-112 facts (`["Released 19:10", "prompt v9"]`, `["Seat tool v4", "on trial in 1 in 20 conversations for a week"]`); IR-114 facts (0.4% → about 2%); `right` map; `effect` per sections 2 and 4 (generic text for routes off a kind's list); `conceptNotes` (alert note: "Wrong seats rose from 0.4% to about 2% while API errors stayed under 0.2%…"; trace per row 13; cohort per 4.5; add mitigate; closeout adds "tell the people affected"); proof questions re-keyed (`closed-day` → `trace`, `rollback-first` → `mitigate`) and rewritten (section 7); `content.unlockOrder` and `concepts`; `rules.kinds` (replace fix with `{ id: "mitigate", label: "When the alarm rings", detail: "the release that caused it", sample: itemFor("mitigate", 0) }`); `day.routeMinutes` (section 6); `normal()` and `big()` (sections 5, 6); `copy.unlock`, `copy.first` ("On a sold-out night we sent guests to seats that weren't accessible, and nobody could tell me how many, or why. Tonight we relive it, item by item, and you run the incident room."), `guide.hand.talk` (line 1: "…Wrong seats went from 0.4% to about 2%, nothing paged…"; line 3: "The agent asks the seat tool about a seat, then writes the reply. Each item is about to happen; you decide what it gets."), `guide.setup.talk` (seven kinds; "Each has three answers you've seen"), `day.brief` and the bigDay talk ("a rerun of the sold-out night on your runbook: prompt v9 at 19:10, as before"), `day.held`; the file header comment and `timeline` paper text (19:10 v9; 0.4% → about 2%); `proofPerDay: 3`.
- **`lib/missions/theatre-seats.ts`**: `boardOf`: `paged = max(item.minute, 49)` on a right alert; mitigate sets `rollback` per section 2a, keeping `paged + 36` when the day has no mitigate item; add `located` (right trace) and `switched: "v8" | "v9"` to `HouseView`; `nightReport` reads `located` and adds `rollback` and wrong-seat counts; `house`: 21 v4 seats, 7 failing, 2 failing v3, failing minutes spread 10–185 (base 0–185); `windowOf` and `cohortsFor` replace the static `cohorts`; `traceSpans` labels per section 3; drop `moves()`, `ruleOptions()`, `quickRule` (the answers live in the desk), keep `ruleLabel` as a lookup on the desk's label table; `parseRunbook` ignores the old `fix` key.
- **`lib/claude/developer-professional-missions.ts:47`** (the 3.2 line "Wrong-seat answers rose from 1% to 9%"): reword to "from 0.4% to about 2%" so the workbench copy agrees.
- **`components/seats-desk.tsx`**: the layout-A branch (`talkLayout()`, `data-dock="talk"` on the section), as the night watch does: `houseStory: HandStory<IncidentItem>` with `sayOf`, `evidenceOf` (computed from `windowOf` and the board), `questionOf`, `answersOf`, `hints`, `rules`, `practise`; `TalkRunbook` (stage 2, `TalkPlan`), `TalkOpeningNight` (stage 3, `TalkDay`), `runbookBlame`, `nightLine`. Keep the old panel behind `?work=panel`.
- **`lib/scene/seats-room.ts`**: the prompt switch; `seatsPoint`; `focus`, `zoom: 1.6`; `drivesResidents: true` with the scripts in section 3; burn chart copy and the 1.5% line, "PAGED 19:49", "BACK ON v8"; waterfall sources, verdict and stamp (row 13); spans copy (row 6); the projector caption "400 of tonight's conversations, picked at random".
- **`scripts/check-seats.cjs`**: update for the new kinds and three-answer sets: each item's three answers include the right route; the right one is never strictly the longest label + detail; no two answers in a set start with the same word; each answer's route has a consequence; every single wrong setting fails opening night; sound 20/20 within limits; old setup fails; `nightReport(sound).replay` is located; paged at 19:49; `cohortsFor(0, 185)` gives v4 ≈ 31%, v3 0.4%; the house's v4 share is within 1 point of the table's.
- **`lib/glossary/claude.ts`**: entries for on call, SLI, SLO, error budget, burn rate ("how many times faster than the SLO allows the error budget is being spent"), span, trace (distributed trace), failure cohort, tail-based sampling, rollback, postmortem, agent harness, prompt version, content mode (Metadata only / Full content), zero data retention ("covers what Anthropic keeps, not what your own trace service stores"), conversation ID ("sent in both content modes"), judge model. Plain-word definitions first.

### Shared kit

- **Needed: `HandStory.resultExtra?: (item: I, route: string, correct: boolean) => ReactNode`**, passed through `WorkModel.review.extra` and rendered under the result text in `TalkWork`'s review state, for the cohort slicer (section 4.5). If the kit change is refused, drop the free slicer from stage 1: the room still shows the chosen slice.
- Everything else exists: `TalkHand`, `TalkPlan` (`sample`, `today`, `words`, `onView`, `focus`), `TalkDay`, `groupIssues`, `dayLines`, `limitGuesses`, `closestLimit`, `skillKit`.

### Risks

- **Saved runbooks.** A saved runbook (keys include `fix`, no `mitigate`) fails `runbookComplete`. Open stage 2 on the `mitigate` page with the rest pre-filled: "One new line: what happens when the alarm rings."
- **Day records.** `fix` tickets in old records no longer map to a kind; check `kit.objectiveOf` and the recap tolerate an unknown concept.
- **Board-dependent evidence.** Cohort counts, trace minutes and the mitigate opening depend on the day's board. Test a day where mitigate is answered wrong (no rollback) and one with no alert item.
- **The compressed night.** Keep the `at` labels as times, never durations.
- **Room layout.** The switch, markers and camera focus need a check at 1440×900 with the box at the bottom (the box must not cover row K).
- **Numbers.** One source of truth (`windowOf`, `cohortsFor`, section 2a). Grep for "9%", "800 of 40,000" and "31%" in copy after implementing.
- **Parallel sessions** share the checkout: check running sessions before committing.

### Word-count targets (at 1440×900, no scrolling)

| Screen | Target |
|---|---|
| Arrival (Taylor + intro + start) | ≤ 70 |
| Stage 1 work (person, evidence, question, 3 answers) | ≤ 110 |
| Stage 1 result (choice, consequence, rule or note, Continue) | ≤ 80 |
| End of day (recap + exam offer) | ≤ 140 |
| Stage 2 setting page (line, question, 3 options, hint button) | ≤ 100; with a sample ≤ 125 |
| Stage 2 run and issues | ≤ 110 |
| Stage 3 before (person, plan summary, goals, guess) | ≤ 130 |
| Stage 3 running line | ≤ 40 |
| Stage 3 ending (headline, lines, old, issues) | ≤ 120 |

---

## Revision 2: what changed and why

Accepted (checked against the source myself):
- **Privacy vs trace evidence** (blocking 1). Confirmed: tool results, tool arguments and output messages are Content-tagged (spans reference, "Content attributes"). Metadata only stays the right answer; the evidence now names its three sources (spans, the in-house seat log, the chat transcripts). The per-destination framing appears in More details ("set per destination"), because the docs say "Each destination and each SDK client has a content mode".
- **Alert detail "a month's allowance in an hour"** (blocking 2). Confirmed wrong (14.4× over an hour = 2% of a 30-day budget). Replaced by the team's rule.
- **19:48 page time** (blocking 3). Confirmed: the workbook pairs 1 h/5 min with 14.4× and 6 h/30 min with 6×, and a burn of 1 "leaves you with exactly 0 budget". New SLO 99% with a 0.4% baseline; team rule above 1.5% over the hour and last 5 minutes; page computed at 19:49. The checker grades 1 in 5 answers (≈ 2,600 an hour), so the hour's figure is steady.
- **Causal story** (blocking 4) and **mitigate taking the diagnosis for granted** (blocking 5). Adopted the critic's reconciliation, with a concrete mechanism (v9's new line misreads v4's answer). Mitigate's evidence says "Tonight's only change: prompt v9", and it unlocks on day 2 with cohort, before trace.
- **Opening-night numbers** (blocking 6). Evidence is computed from the board's window (190 failures to a 19:52 rollback); keep-live costs about 220 wrong seats.
- **One population** (blocking 7). All conversations call the seat tool; 0.4% → 2.1%. The "1% → 9%" figure is retired everywhere, including the workbench line.
- **Improvements adopted:** tempting third answers (cohort: Claude summary; trace: prompt patch; alert: a day-long average); privacy answers from the docs' own misconceptions (ZDR, masking) plus a `conversation_id` variant; plain words for checker, on call, model request, prompt v9 and v8; the stage-1 / opening-night framing said once; communication in the closeout; harder variants (two checker alarms compete; mitigate's facts no longer repeat the hint); proof questions re-keyed; refusal item reworded with `stop_details` and no fallback option; room proportions and a sample caption.
- **Refusal rationale.** Re-checked: the refusals page says server-side fallback avoids "an attempt that would predictably be declined again on every turn", which supports a reworded rationale ("predictably declined again"), not the critic's "a refusal isn't transient", which no doc states.

Rejected critique:
- **The critic's example rule "over 5% for the last hour and the last 5 minutes, SLO 98%".** It would never fire: the overall wrong-seat rate tonight is 2.1%. The brief keeps the critic's principle (a plainly stated team rule, a budget above the baseline) with a 1.5% line on a 99% SLO.
- **The short-window noise variant for the alert** (an alarm on the last 5 minutes alone). On tonight's data it would honestly page sooner than the right answer (about 19:13), so stage 1 would have to call a faster page a miss, which the room would contradict. The day-long average is used instead: it competes with the right answer and fails visibly (it never rings). The noise point stays in the exam bridge (`quality-sli` stem: "page only on sustained harm").
- **Keeping the cache-drop item with a cache-read drop added to a span.** Not adopted: a single number on a span wouldn't teach prefix matching, and `plaza-race` already teaches it. The item is dropped here.

---

## Sources

- Claude API OpenTelemetry tracing (content modes per destination, Metadata only default, ZDR, observability platform retention, token counting): https://platform.claude.com/docs/en/manage-claude/opentelemetry
- OpenTelemetry span reference (Content-tagged attributes: `anthropic.tool_result.content`, `gen_ai.tool.call.arguments`, `gen_ai.output.messages`; usage, cache, stop reason, request id, conversation id): https://platform.claude.com/docs/en/api/opentelemetry/spans
- SDK tracing (`traces.content_mode`, `conversation_id` exported in both content modes): https://platform.claude.com/docs/en/manage-claude/opentelemetry/sdk
- Handling stop reasons (refusal is HTTP 200; `stop_details`; retry on another model): https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons
- Refusals and fallback (`stop_details.category`; predictable same-model declines; attempts count against rate limits): https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback
- Prompt caching (input_tokens excludes cache reads in the Messages API): https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- Migrating to API version 2026-10-21 (sampling parameters; default temperature 1.0): https://platform.claude.com/docs/en/api/migration-2026-10-21
- What's new in Claude 4.7 (defaults-only sampling): https://platform.claude.com/docs/en/about-claude/models/whats-new-claude-4-7
- Pricing: https://platform.claude.com/docs/en/about-claude/pricing
- OpenTelemetry sampling (head vs tail): https://opentelemetry.io/docs/concepts/sampling/
- Google SRE workbook, alerting on SLOs (burn rate definition; Table 5-6 thresholds; burn rate 1): https://sre.google/workbook/alerting-on-slos/
- CCDV-P exam guide v1.0 (objectives 3.1–4.2, samples): `research/ccdv-p-exam-guide.md`

---

## As built (2026-11-29, conversion session)

Built to this brief with these deviations, each for a stated reason:
- **Seven route ids, reused across kinds.** `check-missions.cjs` allows 3–7 routes, so the brief's five new routes (`rollback`, `daily`, `mask`, `summarize`, `patch`) are not separate ids. Each kind's three answers use the existing vocabulary: mitigate's rollback and closeout's release checks share `gate` ("change the release"); alert's day-long average is `slice`; privacy's masking (and the conv-id hash) is `spans`; mitigate-wait's live patch is `scrub`; cohort's Claude summary is `replay`; trace's prompt patch is `gate`. Learners only ever see the answers' own words; `effect` gives each (kind, route) its own consequence, and a route off a kind's list (reachable only from an old saved runbook) gets a generic 15-minute text. Opening-night minutes: `gate` 8 (not 3 for the rollback), sound runbook 89/100 min, 91/100¢.
- **No `HandStory.intro`.** The 2026-11-28 rule ("no block of orientation prose on the work screen") won over §4's intro; the plain words moved into the briefing's second beat and More details ("How the agent works").
- **Plain answers, not RoomChoices**, as §3 argues (the answers are not places). The room still marks where each move acts: Marcus walks there, the camera frames it (`focus`, `zoom: 1.6`), and the result screen says what to watch.
- **The alert's spot.** The lamp at (.72, −3.0) has no walkable approach, so Marcus works the alarm from the gate's spot facing the lamp.
- **Copy trimmed to fit 110 words** (measured by `check-seats.cjs`, 93–108 across all 25 items): Marcus's role is "On-call site reliability engineer"; trace facts are "Seat map: row K not accessible" and "Running: prompt v9 · seat tool v4"; the IR-155 line no longer repeats the headline; the privacy data-rules fact is "Data rules: keep them in the box office". Answer details were trimmed so the right answer is never strictly the longest (ties remain on some items).
- **Numbers that depend on the board stay out of pack text.** `consequence` has no board, so the mitigate result says "two minutes after the alarm" rather than a clock time, and "keep 1% at random" says "about 1 failure in every 100"; the board-computed figures appear in the evidence (`windowOf`) and on the projector.
- **The day-long average consequence** says "still under 1% by 22:05" rather than "0.4% to about 0.6%" (the 24-hour figure depends on the day's traffic shape, which the mission doesn't model).
- **The speaker and box read the night so far** through the story's `scene` callback (TalkHand calls `scene` before building the work model in the same render); see the kit note below.
- **Exam bridge**: all 11 items rewritten with new scenarios (the old stems shared 35 runs of 12+ words with the practice banks); stems 64–80 words, options 17–21 words, keys a ×2, b ×3, c ×3, d ×3, the key strictly longest in none.
- **Glossary** (`lib/glossary/claude.ts`): added SLO, burn rate, tail-based and head-based sampling, content mode (Metadata only / Full content), zero data retention and conversation ID. On-call, SLI, error budget, span, cohort, rollback, postmortem, harness, release gate and judge model already existed. `claude-lessons.ts` was rebuilt.


## Play-test (2026-11-29, headless Chrome at 1440×900 and 375×812, fresh profile)

The browser pane was full (nine tabs held by other sessions), so the mission was played in a separate headless Chrome with its own profile, which also meant a first-time learner with no saved progress. Played: the briefing, day one (5 items, both hints, two wrong answers), the end of day and all three exam questions, four practice days (trace, closeout, cohort with "Try another slice"), every runbook page including the examples, a failing and a passing normal show, and opening night to the end. No mitigate item came up in any practice day, so that screen was checked only through `check-seats` and the switch on runbook page 4.

Measured (words in the box without its top row, including the skill line, hint button and footer; no screen scrolled at 1440×900 except the end of day):
- Stage 1 work: 96–132 (IR-101 now 111, was 117); result screens 150–185; end of day 207, and its exam column scrolls (826/720 px).
- Stage 2 pages: 109–130 (140 with an example open); run 24, issues 71, clean 42.
- Stage 3: before 113, running 51, ending about 146.
- Phone (375×812): stage 1 and stage 2 sheets scroll (672/585 and 789/585 px); on runbook pages the seven page names take three rows, so the options start below the fold.

Fixed:
- Marcus walked across the seats: a new move mid-walk routed him from where he was going, not from where he was. Routes now start from one end of the line he is on (`send` in `seats-room.ts`).
- Marcus was hidden by the box at the projector and on the house's east side, and walked round the station desk between spots (13 s). All his spots are now on the far side: stage left for the projector, the house's left aisle for comparing, the gate for the lamp. Taylor watches from the house's front left and steps to the front rows when a move hurts someone.
- The ON-CALL lamp sat under the place-name pill on alarm results, and the projector title went under it on comparisons. The alarm frame now sits nearer the lamp, and comparisons are framed on the house.
- The held v10 crate stood where Marcus works the gate, so it moved left of centre.
- The board jumped back in time ("Doors open in twenty minutes" after the 19:49 page, closing at 22:05 before a 21:40 trace). Tickets are now sorted by minute (`tickets` in the pack).
- Alarm misses said "the house stayed dark until 21:40" even when an earlier item had paged at 19:49. They now say "on its own".
- The telemetry result said "the steps of one conversation" after a wrong answer. `watchOf` now uses the answer's own words.
- Runbook hints named items the learner may not have met (the card number, the 20 random seats, the copy and the larger model, v10). They now point at things every day shows.
- Stage 1 close said "Tomorrow will tell us" beside the Write-the-runbook button; the held line said "every guest in the right seat by 19:52" after about 190 wrong seats, and later repeated the headline.
- The telemetry miss note named row K before row K exists; IR-101 repeated the evidence headline.
- Examples on unmet runbook pages show the first fact as well.

Still open (not this desk's files):
- End of day: the exam column scrolls at 1440×900 with 64–80-word stems.
- "Still to come on later days: 3.3 trace Analysis at Scale…" lowercases the first letter of each objective name (`exam-skills.tsx` or `pack-skills.ts`).
- Phone: the runbook page list wraps to three rows and pushes the options below the fold.
- Without a mitigate item, the board's default rollback (36 minutes after the page) appears on cohort evidence as "19:10 to the 20:25 rollback", a rollback the learner never saw.

## Critique fixes (2026-11-29, round 2: two cold critiques)

- **Time:** the first item of each day opens with "The sold-out night again, item by item: each decision is about to happen." (desk `replaying`); the timeline paper is "Last time: the sold-out night".
- **The proposal is no longer always wrong:** new variants where the speaker proposes the right move (IR-108 spans, IR-109 metadata only, IR-116 checker alarm, IR-153 rollback, IR-145 compare by tag, IR-168 rerun) and one where it is half right (IR-192, release check then close). Each kind's key is worded per item (`check-seats` asserts ≥2 wordings per kind and, now, never strictly longest in characters either).
- **Evidence, not answer keys:** telemetry facts are symptoms ("which step slowed: nobody can tell"); telemetry's third answer is the per-conversation summary event (route `slice`; runbook page too, so a saved `telemetry: sli` is dropped and refilled from the old setup). Close-out variants each have their own question and evidence, with compound distractors; "guests not told" moved to More details. The keep variant keeps checker-flagged traces plus errors and refusals with a weighted 1% (tail-based sampling needs an outcome signal), and its third answer is head-sampling by hour.
- **Trace:** IR-162 (row C, seat tool v3) is an everyday failure whose replay locates the harness, not v9 (the harness cut the tool's answer at 200 characters). `check-missions` requires one right route per kind, so a data-origin item where replay is wrong could not be a stage-1 item; that contrast lives in the bridge (`stale-recall`).
- **Alarm:** the note and rule now name SLO, error budget and burn rate honestly (tonight's line is a burn rate of 1.5 on 1 h and 5 min, not "fast burn"); misses get a per-variant `missOf` covering both wrong answers and why two windows.
- **Runbook:** options turned per page (`hash`), first page line says what a runbook is, "You haven't met this yet" also counts kinds handled this visit and practice-day misses.
- **Opening night guess:** "When will your runbook page Marcus?" (by 19:50 / later / not before the complaint), answered with the two-window reason.
- **Room:** watch lines name what is in frame above the box at 1440×900 (alarm: lamp and projector; rollback: switch and projector); comparisons frame the whole house; the idle projector carries a seat legend; normal-show and opening-night lines explain red seats.
- **Bridge:** quality-sli replaced by a choose-two multiwindow burn-rate item (`burn-windows`); closed-day replaced by a data-origin item (`stale-recall`), so neither clones a delayed follow-up; merge-race gives span timings instead of the diagnosis; metadata-spans names a third-party SaaS platform; regression-gate uses "regression evaluation suite as a CI gate" with compound distractors; refusal-class keys "branch on the stop reason, route declines to a fallback model or a safety path" (docs: refusals-and-fallback), with near-miss distractors and no "predictably declined" claim.
- **Recap:** the day's "What today taught" shows each kind's clue (`recapOf`), not its rule, because it sits beside the exam questions.
- `people.why` is Marcus for every kind (the kit's `why` takes only the concept, so it can't credit the raiser).
- Glossary: `seat-tool-trial` ("trial seat tool", "on trial"), so "trial" no longer opens the eval-trial definition here.

## Shared edits

For the batch integrator (files this session may not edit):
1. `lib/claude/developer-professional-missions.ts:47` (station 3.2): "Wrong-seat answers rose from 1% to 9% with no API errors." → "Wrong-seat answers rose from 0.4% to about 2% with no API errors."
2. Same file, station 4.1 (`:49`): "The fault is isolated between harness and model output." → "Prompt v9's new line misreads the seat tool's answer."
3. Same file, Taylor's interview reply (`:212`): "Wrong-seat answers went from 1% to 9% that night." → "Wrong seats went from 0.4% to about 2% that night."
4. Same file, debrief observation (`:210` region): "isolated the fault between harness and model by replay" → "rolled back first, then pinned the origin on prompt v9 by a controlled replay".
5. Kit (optional, `components/missions/talk-hand.tsx`): pass `done` to `HandStory.speaker` and `box`, so desks whose evidence depends on the night so far don't have to read it through `scene`.
6. Kit, `components/missions/exam-skills.tsx` (or `pack-skills.ts`): "Still to come on later days" lowercases the first letter of each objective name ("3.3 trace Analysis at Scale").
7. Kit, `components/missions/work-layouts.tsx` (`TalkDone`): the end-of-day exam column scrolls at 1440×900 with exam-length stems, so the Check button sits below the fold. On phones, `TalkPlan`'s page list wraps to three rows and pushes the options below the fold; one scrolling row would keep them in view.
8. `lib/claude/developer-professional-missions.ts:106-118` (delayed follow-ups for theatre-incident-room): the bridge no longer clones them (quality-sli and closed-day were replaced), but they would be stronger on objectives the bridge covers less, e.g. a 3.3 aggregation item or a 4.2 communication/triage item. Also apply edits 1-4 above.
9. Kit, `TalkDone`/`DayRecap`: hide the recap's rules until the exam questions are checked (or give the questions their own step), list only concepts actually played that day (4.2 shows the mitigate line on days without a mitigate item), and say "Practice: not counted" beside the exam column on practice days.
10. Kit, `talk-hand.tsx`: `people.why(concept, item)` so feedback can be credited to whoever raised the item; `missNote(item, concept, route)` so a miss note can speak to the answer actually picked.
11. Kit, `talk-hand.tsx`/`work-layouts.tsx`: render `HandStory.intro` (declared, never shown), and on phones fold the evidence facts behind More details so the answers sit above the fold.

**Integrator, 2026-11-29.** Applied: 1–4 in `lib/claude/developer-professional-missions.ts`; 6 (objective names in "Still to come"/"Later days add" keep title case and acronyms, `exam-skills.tsx`). Deferred: 5, 7–11 (kit layout and behaviour).
