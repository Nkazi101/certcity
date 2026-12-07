# Conversion brief: handover-binder ("Hand the service to operations")

Pack `lib/missions/packs/handover-binder.ts` · logic `lib/missions/handover-binder.ts` · desk `components/handover-binder-desk.tsx` (+ `handover-binder-desk.module.css`) · room `lib/scene/binder-room.ts` (shape `binder`, registered at `lib/scene/mission-rooms.ts:101`) · check script `scripts/check-binder.cjs` · mission id `regional-operations` · track `architect-professional` (CCAR-P) · Northline Systems, service handoff and incident room · people Priya Shah (engineering lead, leaving tonight), Devon Hill (incoming operations lead), residents (ten generated names), reviewers Ana and Ben (afternoon) and Cy and Dee (night), two Claude helpers (subagents, unnamed).

Prepared 2026-11-29; **revised the same day after a critic's review** (what changed is listed at the end, with the one critique not taken as proposed). Sources read: the pack, the logic, the desk and the room; the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`) and the shared kit in `components/missions/`; `research/mission-map.md`, `research/cutting-table-evaluation.md`, `research/exam-realism.md`; `lib/claude/blueprints.ts`, `lib/claude/december-blueprints.ts`, `lib/claude/curriculum/city-guide.ts`, `lib/claude/lessons/architect-professional.ts`; and the text of the CCAR-P guide effective December 7, 2026 (the PDF at `december-blueprints.ts:42`, whose task statements are quoted below). Day numbers come from running the pack's own logic (`playBinder`, `devonsNight`, `oldBinder`) in Node with the TypeScript loader that `scripts/check-binder.cjs` uses. Nothing was checked in the browser.

**Naming.** Both CCAR-P guides call themselves "Version 1.1" (the December PDF's header reads "Version 1.1 · Effective December 7, 2026"). This brief says **pre-December** for the July guide's codes (`blueprints.ts`, the pack's `objective`) and **December** for the new ones (`december-blueprints.ts`, `SkillCopy.december`).

**This desk is already on layout A.** Stages 1–3 keep their shape. What this brief changes is the words, the number of answers, two kinds' content (the packet becomes specific to a Claude system; the procedure becomes a plugin across two repositories), what the room and the readings say about kinds that aren't on the incident clock, the facts, and the exam bridge (never done for this desk).

Each change is marked **must** (a fact error, a broken rule or the exam bridge) or **decision** (a design choice for the user to settle, one at a time). The decisions are listed together in section 8.

---

## 1. Value verdict: **ok** (strong after the exam bridge and the musts in section 4)

### What it trains

The pack's codes are pre-December. CCAR-P's December guide takes effect in eight days, so the desk needs a crosswalk (`SkillCopy.december`). Four findings first:

- **Claude is almost invisible in this mission.** W-19 is "a worker", the specialists are unnamed, the procedure is for "the next team's assistant". Every December item is about "a Claude system" (6.3: "the team receiving a Claude system entering operation"). **Change (must):** W-19 is the Claude agent that files residents' requests, and its save tool is what's refused; the specialists are "two Claude helpers (subagents)"; the reviewers ran Claude review passes; the procedure is for "Claude Code".
- **The packet kind taught a generic software handoff.** Release, replay file, owner: true of any service. December 6.3 asks for the element "that would block the team receiving a Claude system". **Change (must):** the packet's key becomes what's running (release, **model ID**, **instructions version**), a replay file, and the **test set (eval set)** to rerun before any change; its strongest distractor is the same packet without the test set (section 4.4).
- **The diagnosis kind couldn't separate a prompt failure from a tool error.** A changed prompt line *can* produce "permission denied" (the model might ask to save somewhere its account can't write). December 4.5 is exactly this separation, "and specifying the corrective action". **Change (must):** the box shows that W-19's save requests are the same as before r17, so ruling out the prompt rests on evidence; the right consequence states the fix (give the account back only the write permission it lost), which also touches December 3.1 (least privilege). The pre-December code moves from 7.3 to **4.4** "Isolate system failures", the direct ancestor of December 4.5.
- **The procedure kind didn't train December 7.1 in play.** A Skill committed to one repo is the start of 7.1 ("a Claude Code workflow proven on one team"), not its point ("across an organization … plugin … marketplace"). **Change (must):** Devon's teams work in two repositories (the service repo by day, the permits repo at night, which is where W-31 lives), so the right move is one plugin both repos install; copying the Skill into the second repo is the tempting wrong answer, and the afternoon's box already shows two copies that disagree (section 4.7). Pre-December code **2.5** "Reuse prompts and Skills", crosswalked to December **7.1**.

| Kind | Pack code now | Pack code after | Pre-December objective | December code | December task statement (abridged, from the guide) | Fit |
|---|---|---|---|---|---|---|
| alert | 6.5 | 6.5 | Plan handoff, monitoring, and iteration | **6.3** | Operational Handoff Completeness: "the missing assumption, dependency, or runbook element in a handoff package that would block the team receiving a Claude system" | good: page 1 of the binder is the escalation runbook element |
| stranded | 1.2 | 1.2 | Design the end-to-end flow | **3.8** | Production Reliability Controls: "specifying the reliability control (rate-limit handling, retry and backoff, idempotency for side-effecting tools, or fallback routing) that addresses it without introducing duplicate effects" | good: the staffed queue is the fallback route; the held queue now visibly files each try again (section 4.2) |
| denied | 7.3 | **4.4** | Isolate system failures | **4.5** | Root-Cause Isolation from Logs and Traces: "among prompt failure, retrieval failure, hallucination, tool or subagent error, and model mismatch, and specifying the corrective action" | good once the box carries the same-requests fact and the consequence states the fix |
| packet | 6.4 | 6.4 | Document the architecture and implementation | **6.3** | Operational Handoff Completeness (as above) | exact once the key names the model, instructions version and test set |
| evidence | 1.4 | 1.4 | Orchestrate specialist agents | **1.4** | Orchestrator and Subagent Decomposition: "identifying where task boundaries, control flow, or result synthesis will fail" | exact (a synthesis that hides an unread source) |
| import | 1.5 | 1.5 | Decompose a complex problem | **3.8** | Production Reliability Controls ("without introducing duplicate effects") | good: resuming over half-written rows doubles them |
| procedure | 7.1 | **2.5** | Reuse prompts and Skills | **7.1** | Packaging and Distributing Claude Code Workflows: "a Claude Code workflow proven on one team across an organization, including plugin contents (skills, hooks, subagents, commands, MCP configuration), marketplace, and managed settings, and deciding which controls are enforced centrally versus left to teams" | good once the right move is a plugin across two repos; the managed-settings half lives in the exam item `q-plugin` |
| findings | 7.2 | 7.2 | Improve team development workflows | **1.4** | Orchestrator and Subagent Decomposition ("… result synthesis will fail") | ok once the reports come from parallel Claude review passes merged by a coordinator |

`pack.objectives` becomes `["1.2", "1.4", "1.5", "2.5", "4.4", "6.4", "6.5", "7.2"]`.

`SkillCopy.december = { "1.2": "3.8", "1.4": "1.4", "1.5": "3.8", "2.5": "7.1", "4.4": "4.5", "6.4": "6.3", "6.5": "6.3", "7.2": "1.4" }`.

December coverage: **1.4, 3.8, 4.5, 6.3, 7.1**. `lib/claude/curriculum/city-guide.ts:36` currently places this mission on `["3.8", "6.2", "6.3", "7.1", "7.2", "7.3"]`. Nothing here trains 6.2 (decision records), 7.2 (Agent SDK and Claude Code configuration) or 7.3 (accountability for generated code). **Change (must):** `["1.4", "3.8", "4.5", "6.3", "7.1"]`. (December 3.1, least privilege, is touched by the denied fix and `q-scopes` option c; not claimed as a code.)

### What a learner gets that a practice question does not

- **Minutes you can watch.** Each incident move sweeps its minutes on the red clock; when it doesn't settle the matter, the hand runs on to 10, the lamps go red and the residents stay at the door. An auto-reply "costs" one minute and still leaves people there at minute 10.
- **Writing for someone who can't ask you.** Stage 2 is a handoff package: eight binder pages, each one instruction. Devon works the evening and the night only from what the pages say. That is December 6.3 experienced from the receiving side. Measured on the current logic: every single wrong page fails the night; the sound binder gets 30 of 30.
- **The old handoff beside yours.** On Devon's night the old binder gets **0 of 30** and leaves **6 groups of residents** at the door (all six stranded events of the night: measured, `old.stake = 6`, the night has 6 `stranded` events), and nobody is in charge within 10 minutes; the sound binder: 30 of 30, someone in charge at minute 1, residents reach a person at 4, cause found at 6.
- **Physical traces of handoff mistakes.** The import tray shows a second stack when rows are written twice; the findings spike gets one ticket too many when two reports of one bug go up separately.

### What is missing or weak

1. **No exam bridge.** Nine questions, median stem 47 words, mean option 12.8 words, the right option strictly longest in 6 of 9, never in position d (section 7).
2. **The work screens are over budget and break rule 1.** No headline in the box; 4 to 6 facts shown; papers labelled "Background: Incident clock". Measured content 93 to 125 words; with the top row and readings about 120 to 155.
3. **Claude is invisible**, and the packet kind isn't about a Claude system (above).
4. **Answers can be found by matching words.** The first draft of this brief had this defect too: the box stated the requirement ("Who answers the pager: this week's on-call engineer") next to the answer that meets it, and answer details said why a move was right. Fixed below by one rule for every kind: **the box shows the current state; an answer's detail says what the move does, never why it's right; hint 2 states a principle without the answer's words** (the `night-watch-desk.tsx:109–125` pattern).
5. **Jargon before the first action.** The opener: "deployment", "W-19", "write", "r17". The first box: "Reads allowed", "Writes from W-19 denied", "pager: platform-oncall". Import answers are bare CLI commands, which render with literal backticks in layout A (`Glossed` doesn't render code, `work-layouts.tsx:141`). Words a teenager meets unexplained: trace, endpoint, fixture, scope, service account.
6. **The speaker is sometimes not a person** ("Service monitor", "Access and records specialists").
7. **The incident clock is shown for things that aren't on it.** Only alert, stranded and denied enter `firstTenMinutes()`.
8. **Four answers on every item,** one usually a straw man. Rule 2: three.
9. **Two kinds were common sense.** Alert ("page on-call, don't email everyone") and stranded ("let a person take it") were right for anyone who has never studied. Fixed: alert's wrong answer becomes the move engineers really make first (roll back the release), and stranded's held queue shows the duplicate effect.
10. **"Your job" describes the old panel** (`guide.hand.steps`, pack:585–590).
11. **The room has Priya standing on the generic loop**, and the camera never follows the work.

**Premise check.** Sound and on-blueprint once the musts land. December 6.3 is the mission's spine and the binder makes it concrete; with the packet's key now naming the model, the instructions version and the test set, the handoff is a Claude system's handoff, not any service's.

---

## 2. Fact check

Verdicts against official documentation fetched 2026-11-29. "General practice" means a sound engineering claim no Anthropic page states, which the mission doesn't present as a Claude feature. Scenario facts (the 10-minute target, the importer's flags, Northline's paths, the one-way records change) need no source.

| # | Claim | Where | Verdict | Source | Corrected wording |
|---|---|---|---|---|---|
| 1 | "A wiki page isn't loaded" (concept note) | `packs/handover-binder.ts:135` | **overstated** | [Skills](https://code.claude.com/docs/en/skills): project Skills load in "Sessions in this repository"; nothing says a wiki can't be read if someone tells Claude Code to fetch it | "A wiki page isn't picked up by itself: each reviewer pastes their own version." |
| 2 | "The assistant can't load a wiki page, so the new team's reviews drift." | `packs/handover-binder.ts:292` | **overstated** | as 1 | section 4.7 consequence |
| 3 | q-skill rationale "The assistant doesn't load a wiki page" | `packs/handover-binder.ts:410` | **overstated** | as 1 | replaced (section 7) |
| 4 | q-skill: a Skill in the repo "so every team's assistant loads the same procedure" | `packs/handover-binder.ts:411` | **ambiguous**: true only if every team works in that repo | [Skills](https://code.claude.com/docs/en/skills): "commit it to a repository to share it with everyone who works there, or distribute it through a plugin or managed settings to reach a whole team" | rewritten as a two-repo item whose key is a plugin (section 7) |
| 5 | "A Skill packages a procedure … so teams share one workflow without new permissions." | `packs/handover-binder.ts:416` | **imprecise**: a Skill's `allowed-tools` pre-approves tools for its turn | [Skills](https://code.claude.com/docs/en/skills): `allowed-tools` lists "Tools Claude can use without asking permission during the turn that invokes this skill" | dropped; the new note doesn't claim it |
| 6 | "The Skill in the repo … loads the same for every team." | `handover-binder-desk.tsx:133` | **overstated**: a same-named personal Skill wins over the project's | [Skills](https://code.claude.com/docs/en/skills): "Enterprise over personal, and personal over project" | replaced by the plugin rule (section 4.7) |
| 7 | `.claude/skills/contract-review/SKILL.md` as the in-repo location | `packs/handover-binder.ts:486` | **correct** | [Skills](https://code.claude.com/docs/en/skills): project `.claude/skills/<skill-name>/SKILL.md` | none |
| 8 | Plugin Skills load wherever the plugin is enabled, namespaced as `/plugin-name:skill-name`, and don't collide with project Skills | new (4.7, q-skill) | **correct** | [Skills](https://code.claude.com/docs/en/skills): plugin skills load "wherever the plugin is enabled, as `/plugin-name:skill-name`"; "Both load, because plugin skills are namespaced" | — |
| 9 | examTerm "Agent Skill (versioned procedure in the repo)" | `packs/handover-binder.ts:136` | **correct but now off-lesson** | as 7 | "A Skill packaged as a plugin, shared through a marketplace" |
| 10 | "A confidence score can't be checked, and a merged conclusion makes the unchecked collection read as verified." | `packs/handover-binder.ts:125` | **correct** (judgment) | [Multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) (a citation step attributes claims to sources); CCAR-P December sample 3 rationale: a self-reported confidence threshold is not a reliable control | none |
| 11 | Subagents hand the coordinator cited claims and explicit gaps | `packs/handover-binder.ts:392` | **correct** | Multi-agent post: each subagent needs "an objective, an output format, guidance on the tools and sources to use, and clear task boundaries"; [Agent SDK subagents](https://code.claude.com/docs/en/agent-sdk/subagents): "only its final message returns to the parent" | none |
| 12 | Resume from the failed stage after clearing its partial rows | `packs/handover-binder.ts:130`, `:404` | **correct** (general practice) | Multi-agent post: "systems that can resume from where the agent was when the errors occurred"; December 3.8 "without introducing duplicate effects" | none |
| 13 | Page the on-call owner first; that person decides a rollback | `packs/handover-binder.ts:105`, `:332` | **correct** (general practice) | December 6.3 names runbook elements; no Anthropic page on paging | none |
| 14 | Staffed manual intake as the fallback; a held queue that replays every try files requests twice | `packs/handover-binder.ts:110`, `:356` | **correct** (general practice) | December 3.8 lists "fallback routing" and "idempotency for side-effecting tools" | none |
| 15 | "A refused tool call is a permissions problem, not a wording problem" (first draft's hint and rule); "The model is calling the tool correctly" (first draft's q-scopes rationale) | brief v1, 4.3 and q-scopes | **unverified as a general claim, and false in general**: a prompt change can change the arguments the model sends and so trigger a refusal. No Anthropic page says otherwise | December 4.5 asks to isolate the cause "from its logs or traces" | **fixed by evidence**: the box shows "What W-19 asks to save: the same as under r16", and q-scopes' stem says the trace shows the same arguments. Hint and rule now reason from that |
| 16 | Release record, replay file, test set to rerun before a change, as the core of a Claude system's handoff | new (4.4, q-packet) | **correct** | December 6.3; [Model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations): "Test your applications with newer models well before the retirement date of your current model"; lesson `architect-professional.ts:2401` | — |
| 17 | "Every Claude model ID is a pinned snapshot" with a published retirement date, so the packet names the model ID | new (4.4 concept note) | **correct** | [Models overview](https://platform.claude.com/docs/en/about-claude/models/overview): "Every Claude model ID is a pinned snapshot, including the dateless IDs used from the 4.6 generation on"; retirement shown as "Not sooner than …"; [Model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations): "at least 60 days' notice before model retirement for publicly released models", and after retirement "requests to it fail" | **Guardrail:** never write that an alias silently moves to a newer model under a current deployment; don't name a real model ID in play (it dates) |
| 18 | Dedupe by API call and failing input | `packs/handover-binder.ts:140`, `:428` | **correct** (general practice) | Multi-agent post: without clear division "agents duplicate work, leave gaps" | none |
| 19 | File header: "7.1 configuration and operational diagnosis, 7.2 team workflows" | `packs/handover-binder.ts:2–3` | **wrong label**: pre-December 7.1 is "Configure tools and environments" | `lib/claude/blueprints.ts` | "2.5 reusing a Skill, 4.4 isolating a failure, 7.2 team workflows" |
| 20 | q-plugin: a plugin carries a Skill, a subagent and a hook; distributed through a marketplace; a hook set in managed settings can't be switched off by a team | new | **correct where managed settings are deployed** | [Settings](https://code.claude.com/docs/en/settings): managed settings apply to "every project on every machine your organization deploys it to", "Nothing in your own settings files or `--settings` overrides a managed key", and "a `managed-settings.json` file or MDM profile on your device doesn't reach a cloud session"; [Hooks](https://code.claude.com/docs/en/hooks): "`disableAllHooks` set in user, project, or local settings can't disable those managed hooks" | the stem states that managed settings are deployed to every developer machine and the CI runner image |
| 21 | q-plugin option c: a hook shipped only inside a plugin that teams enable themselves can be switched off by a team | new | **correct** | [Hooks](https://code.claude.com/docs/en/hooks): `disableAllHooks` in project settings is honoured for hooks that aren't managed; `allowManagedHooksOnly` exempts only "Hooks from plugins force-enabled in managed settings `enabledPlugins`"; [Settings](https://code.claude.com/docs/en/settings): the shared project file holds "Team permissions, hooks, plugins" | — |
| 22 | A personal Skill with the same name shadows the project's | q-skill option c | **correct** | [Skills](https://code.claude.com/docs/en/skills): "With `deploy` in both `~/.claude/skills/` and the project's `.claude/skills/`, `/deploy` runs the personal one" | — |
| 23 | Claude Code loads a Skill's full content only when it's used | hint copy | **correct** | [Skills](https://code.claude.com/docs/en/skills): "full skill content only loads when invoked" | — |

No claim in the mission concerns the API's request parameters, Message Batches, caching or error codes.

---

## 3. What the room shows and must keep

**Way of answering:** way 1 (a few worded answers per item) plus way 6 (cost is part of the answer) on the three incident kinds. The answers are moves, not places, so `RoomChoices` doesn't apply; the room shows consequences.

**Keep:** the red incident clock (`binder-room.ts:440–470`); the agent cabinet (red while saves are refused, amber blinking while the wrong cause is chased, green once found); the residents' door under the STAFFED QUEUE light box; the handover desk (binder with coloured tabs, the turning page that writes the line your move would put in the binder, the pager, the import tray, the findings spike); Devon walking in at 18:00.

**Must change:**
- **The clock only for incident kinds.** In `afternoonStory.scene`, `TalkBinder`'s `writing` scene and `sceneOfDay`, set `clock: null` unless the latest kind is `alert`, `stranded` or `denied` (the sweep already handles `null`, `binder-room.ts:440`).
- **Cabinet plate:** "WORKER" → "CLAUDE AGENT" over the agent id (`binder-room.ts:372–374`).
- **Alert rollback (with 4.1):** when the alert move is `redo` (roll back), the cabinet lamp goes amber, then red again at minute 6 (reading breaks too). Uses the existing `cause: "chasing"`-style lamp states; no new object.

**Decision D3 (people act out the work).** The room ignores `residents`, so Priya stands on the generic loop. `MissionRoom.drivesResidents` exists (`mission-rooms.ts:21–23`; reference `catalog-room.ts:335–336`, `:641`). Room-local: drive `residents[0]` (Priya) to the object of the item's kind and play `work(…)` there (alert → pager; stranded → the door; denied → the cabinet; packet, evidence, procedure → the binder; import → the tray; findings → the spike); she leaves when Devon walks in. Add `focus()` returning that object's position. Optional in the same change: a second, doubled request stack on the door's tray when the stranded move was the held queue (section 4.2); the consequence text carries the lesson without it.

**Nothing is shown twice:** the box carries the evidence; the room carries the consequence; the binder page in the room shows only the line your move wrote, after the move.

---

## 4. Stage 1 design (`TalkHand`, `afternoonStory`)

### Shared shape

- `speaker: (event, ticket) => ({ name, role, portrait, line: sayOf(event, ticket) })`, a person per kind, never `ticket.customer`.
- `box`: `{ kind, headline, lines: facts (≤2), papersLabel: "More details", papers: [{ title: "The rest", text }, ...pack.context(...)] }` (the night-watch `evidenceOf` pattern, `night-watch-desk.tsx:184–200`, `:251–256`). **The headline and facts state what is true right now, never what is required.**
- `answers`: three per kind from `movesFor(event)` (shuffled by `arranged`). **The detail says what the move does, never why it's right.** The detail ends in `· N min` only for alert, stranded and denied (decision D2).
- `readings`: alert, stranded, denied as now (incident clock). The other five: `{ label: "Devon's follow-up", value: `${minutes} min`, bad: !correct, hint: correct ? "none owed" : "he'd have to work this out alone" }`.
- `hints`: two per kind. Hint 1 says where to look. **Hint 2 states the principle in words that don't appear in any answer.**
- `rightRule` from `rules`; `missNote` the concept note (rewritten, ≤ 45 words).
- No `intro` (the briefing does that).
- Speakers: Priya `{ name: "Priya Shah", role: "Engineering lead, leaving tonight", portrait: "priya" }`; Devon `{ name: "Devon Hill", role: "Takes over at 18:00" }`; a resident `{ name, role: "Resident at the door" }`; Ben `{ name: "Ben Okafor", role: "Reviewer on Priya's team" }`; Ana `{ name: "Ana Ruiz", role: "Reviewer on Priya's team" }`.
- **One plain phrase per thing** (rule 3), with the exam term attached once, in the rule or the concept note's `examTerm`:

| Plain words (used everywhere in play) | Exam term (attached once) |
|---|---|
| the account W-19's tools run as | service account and its permissions (scopes) |
| W-19's instructions | system prompt |
| W-19's activity record | trace |
| a replay file | fixture |
| the test set: past requests with checked answers | eval set |
| the API call a report is about (POST /refunds) | endpoint, contract |
| one package any repo can install, from the team's catalogue | plugin, marketplace |
| Claude helpers | subagents |

- **Pack data the copy below needs** (`Incident`): `prompt` (afternoon "one line of W-19's instructions"; night "one line of W-31's instructions"); `version` / `next` (afternoon "v12" / "v13"; night "v7" / "v8"); `evals` (afternoon "evals/w19: 40 past requests with checked answers"; night "evals/w31: 30"); `fixture` renamed in copy to "replay file" (afternoon `w19-save-refused.json`, night `w31-permit-save-refused.json`); `migration` ("a one-way change to the records" on both); `repos` (afternoon day team "the service repo", night team "the permits repo"); `Report.where` (R-1 `refunds.ts:88`, R-2 `validate.ts:41`, R-3 `export.ts:12`; R-4 `invoices.ts:52`, R-5 `permits.ts:31`, R-6 `fees.ts:17`); `change` afternoon → "moved W-19's tools to an account that can't write", night → "moved W-31's tools to an account that can't write permits".

Word budget per work screen: speaker line ≤ 22, box ≤ 32 (kind + headline + two facts), question ≤ 10, answers ≤ 40 (3 × label ≤ 7 + detail ≤ 7 + minutes). Content ≤ 100; with the top row and readings ≤ 110.

### 4.1 `alert`: the alarm goes off

- **Speaker:** Priya. `The alarm on ${worker}, the Claude agent that saves residents' requests, just went off.` (14)
- **Box:** kind "The alarm"; headline `Every save refused since ${release} went out at ${at}`; facts `["Reading records", "still works"]`, `["In charge", "nobody yet"]`. More details: "r17 also made a one-way change to the records at 14:00. On call this week: the platform rotation, by pager." + the Incident clock paper.
- **Question:** "The alarm is going off. What do you do first?"
- **Answers** (route, label, detail):
  - `person`: "Page the engineer on call" · "The pager rings one named person · 1 min"
  - `announce`: "Post it on the status dashboard" · "Everyone who looks sees saves failing · 5 min"
  - `redo`: "Roll back to yesterday's release" · "Put r16 back in place of r17 · 6 min"
  - cut: `pile` (email the team: the same broadcast misconception as the dashboard), `defer` (vendor), `trace`, `pin`.
  - Lengths 5 / 6 / 5 words. The rollback is what many engineers do first, so it is the genuinely tempting wrong answer; it fails here for a reason the box's More details states, and the rule doesn't teach "never roll back".
- **Hints:** 1 "Under each answer, who is in charge one minute later?" 2 "Before anyone fixes or announces anything, one person has to own the incident."
- **Rule after a right move:** "Page the person on call first. One person in charge decides the rest, including whether rolling back is safe."
- **Consequences:** right → "The engineer on call answered the page at minute 1 and took charge." `announce` → "The dashboard said saves were failing. Plenty of people saw it, and at minute 5 nobody was in charge." `redo` (new text, minutes 6) → "You started putting r16 back with nobody in charge. r17 had already changed the records one way, so at minute 6 r16 couldn't read them either."
- **Concept note:** "Page the person on call first: the rotation answers in a minute, and that person owns every decision after, including a rollback. A dashboard post tells people without putting anyone in charge." examTerm "Escalation path: a named on-call owner".
- **Old handoff:** `replacedRoute` alert stays `announce`.

### 4.2 `stranded`: residents at the door

- **Speaker:** the resident. `I've tried three times to ${need}. It just spins. There are ${count - 1} more of us out here.` (≤ 20)
- **Box:** kind "At the residents' door"; headline `${count} residents waiting to ${need}`; facts `["Saving anything", "refused while ${worker} is down"]`, `["First in line", "waiting since 14:06"]`. More details: "Each resident has tried more than once." + the Incident clock paper. (The 10-minute target lives in the briefing and on the clock, not in the box.)
- **Question:** "Saving is broken for now. What happens to these residents?"
- **Answers:**
  - `person`: "Staff take requests by hand" · "A person writes each one down · 3 min"
  - `pile`: "Hold requests until saving works" · "They're saved when ${worker} recovers · 2 min"
  - `announce`: "Send them an auto-reply" · "Each gets a message saying we know · 1 min"
  - cut: `defer` (wait for the next deploy), `redo`, `trace`, `pin`.
- **Hints:** 1 "Under each answer, what can a resident actually get done before minute 10?" 2 "While the agent is down, anything that still goes through the agent leaves people waiting."
- **Rule:** "With saving down, a person takes the request by hand. The cheapest move often doesn't settle it." (The second sentence is said here, after the most expensive right move, so learners don't take "pick the cheapest" away from the alert.)
- **Consequences:** right → `Staff started taking requests by hand at minute 3. All ${count} residents reached a person.` `pile` → stranded(`Their requests were held until saving came back. Every try was saved, so most requests were filed two or three times.`) `announce` → stranded("Residents got an auto-reply at minute 1, and nobody to talk to.") (the helper appends "At minute 10 no resident had reached a person.")
- **Concept note:** "Saving is down, so give residents a way round it: a person takes the request by hand. An auto-reply leaves them with nobody, and a held queue files every try when saving returns." examTerm "Fallback routing to staffed intake, without duplicate effects".
- **Old handoff (must):** `replacedRoute` stranded `defer` → `announce`.

### 4.3 `denied`: why saves are refused

- **Speaker:** Priya. `Since ${release} went out, ${worker} can read records, but every save comes back “permission denied”. I'm about to dig in.` (20)
- **Box:** kind "What r17 changed"; headline `Reading works; every save: “permission denied”`; facts `["r17 changed", "one line of ${worker}'s instructions, and the account its tools run as"]`, `["What ${worker} asks to save", "the same as under r16"]`. More details: "Since: 14:00. The code that saves: unchanged. Also in r17: a one-way change to the records." + the Incident clock paper.
- **Question:** "Where do you look first for why saves are refused?"
- **Answers:**
  - `trace`: "Compare W-19's account in r16 and r17" · "What its tools may write, before and after · 2 min"
  - `redo`: "Undo r17's instruction line" · "Put the old line back and watch · 2 min"
  - `announce`: "Turn the logs up to full detail" · "Record every refused save in full · 2 min"
  - cut: `pile` (dashboard export), `defer`, `person`, `pin`.
  - Lengths 7 / 4 / 6.
- **Hints:** 1 "Two things changed in r17. Read what W-19 asks to save: did that change?" 2 "When the very same request is refused after an update, look at who is asking, not at what is asked."
- **Rule:** "Same save requests, now refused: the account changed, not W-19's instructions. Give the account back only the permission it lost."
- **Consequences:** right → `At minute 2 the comparison found it: ${release} moved ${worker}'s tools to an account that can't write. Giving it back write permission, and nothing more, fixed saves.` `redo` → `The old instruction line went back. ${worker} asked to save exactly as before and was still refused. At minute 10 the cause was still open.` `announce` → "The logs filled with more “permission denied”, not why. At minute 10 the cause was still open."
- **Concept note:** "W-19 asks to save exactly as before and is refused, and r17 changed the account its tools run as. Compare what that account may do in each release, then give back only what it lost." examTerm "Root cause from the activity record (trace): a tool permission error; fix with least privilege"; `objective: "4.4"`.
- **Old handoff:** `replacedRoute` denied `pile` → `redo`.

### 4.4 `packet`: what Devon will have

- **Speaker:** Devon. "I take over at 18:00, and you'll all be gone. If W-19 breaks again at midnight, what will I have in my hands?" (22)
- **Box:** kind "Devon's packet"; headline "So far: 18 screenshots and Priya's two-page write-up"; facts `["Running now", "${release}: W-19's model ID and instructions ${version}, set in its config"]`, `["Devon's job tonight", "ship the save fix, then instructions ${next}"]`. More details: "In the repo: `${fixture}` replays one refused save (a replay file). `${evals}` (a test set)." + the Handoff standard paper.
- **Question:** "What goes into Devon's packet?"
- **Answers** (no minutes):
  - `pin`: "Release, replay file and test set" · "r17 · w19-save-refused.json · 40 requests"
  - `trace` (reworded as the partial packet): "Release, replay file and the pager" · "r17 · w19-save-refused.json · on-call"
  - `announce`: "The screenshots and Priya's write-up" · "18 shots from 14:00 to 16:30 · two pages"
  - cut: `defer` (a write-up alone: now folded into `announce`), `pile` (chat log), `person`, `redo`.
  - Each answer has concrete details; the partial one is "the right idea, one part missing", the shape December 6.3 items use.
- **Hints:** 1 "Read Devon's job tonight. What does he need to do both parts without ringing anyone?" 2 "The next team has to see a failure for itself, and check a change before it ships."
- **Rule:** "A Claude system's handoff says what's running (release, model, instructions), how to replay the failure, and what to rerun before any change."
- **Consequences:** right → `Devon replayed the refused save on ${release} and fixed it, then ran ${next} against the 40 test requests. All 40 passed before it shipped.` `trace` → `Devon replayed the refused save and fixed it. With nothing to rerun, he couldn't tell what ${next} would break, so it waited for Priya's team, who had left.` `announce` → `Devon got screenshots and a write-up: nothing to replay, no release named, and nothing to test ${next} against.`
- **Concept note:** "Name what's running: release, model ID and instructions version. Claude model IDs are pinned snapshots with retirement dates, so the next team knows when to test a replacement. Add the replay file and the test set to rerun before any change." examTerm "Operational handoff: deployed version (model and prompt), a replay fixture, the eval set".
- **Night variant:** the packet is for the morning team; `${next}` = v8, test set 30 requests.
- **Old handoff / name:** `replacedRoute` packet stays `announce`; `day.replacedName` → "The old handoff (screenshots and a wiki link)".

### 4.5 `evidence`: the Claude helpers report

- **Speaker:** Priya. "Our two Claude helpers have reported back: one checked access, one checked records." (13)
- **Box:** kind "What the two Claude helpers (subagents) sent back"; headline `Access: saves refused since ${release} · Records: no failures found`; facts `["The records helper read", "${checked}"]`, `["${Gap}", "unreachable while it ran"]`. More details: "How sure each helper says it is: 0.92 and 0.88. Where each finding came from: W-19's activity record; ${checked}." + the Handoff standard paper.
- **Question:** "How do their findings go into Devon's packet?"
- **Answers:**
  - `trace`: "Each finding with where it came from" · "plus a line: ${gap}, not read"
  - `announce`: "Each finding with how sure the helper is" · "0.92 and 0.88"
  - `defer`: "One summary both helpers agree on" · "“Saves refused; records fine”"
  - cut: `pile` (every raw output), `pin`, `redo`, `person`. Lengths 7 / 8 / 6.
- **Hints:** 1 "Read the records helper's line again. Which collections did it actually read?" 2 "Whoever reads the packet will trust every line that doesn't carry a warning."
- **Rule:** "Each finding with where it came from, and what wasn't checked said out loud: Devon can tell what's known."
- **Consequences:** right → `Each finding names where it came from, and the packet says ${gap} wasn't read. Devon knows what's been checked.` `announce` → `The packet says 0.92 and 0.88. Nobody can check a score, and the unread ${gap} reads as fine.` `defer` → `“Records fine” went in. ${Gap} was never read, and nothing says so.`
- **Concept note:** keep the pack's (accurate) note with "helpers" for "specialists". examTerm "Subagent output for synthesis: cited claims and explicit gaps".
- **Pack:** the night `who` "Access and records specialists" becomes Devon ("The night helpers have reported…").

### 4.6 `import`: last night's import

- **Speaker:** Devon. `Last night's import stopped halfway: ${done} finished, then ${failed} died with ${rows} rows half-written. It has to run before the morning batch.` (22)
- **Box:** kind "The importer"; headline `${done} ✓ ${doneAt} → ${failed} ✕ ${failedAt}, ${rows} rows half-written`; facts `["${done}'s result", "saved"]`, `["The importer can", "run from the top · resume at a stage · clear a stage's partial rows"]`. More details: "Stages: …. Commands: importer run · importer resume --from <stage> · add --discard-partial to clear that stage's partial rows first." + Handoff standard.
- **Question:** "How do you get the import going again?"
- **Answers** (plain words first, the command in the detail, no backticks):
  - `redo`: "Start the import again from the top" · "importer run: every stage again"
  - `pile`: "Pick up again at ${failed}" · "importer resume --from ${failed}"
  - `pin`: "Clear ${failed}'s partial rows, then resume" · "… --from ${failed} --discard-partial"
  - cut: `defer` (restore last night's backup). Lengths 7 / 5 / 6.
- **Hints:** 1 `One stage finished and was saved; the next stopped halfway. Under each answer, what happens to the ${rows} half-written rows?` 2 "A safe restart does nothing twice: not the stage that finished, and not the rows already written."
- **Rule:** "Resume at the stage that failed, after clearing its partial rows: nothing runs twice or is written twice."
- **Consequences:** right (keep) `The importer resumed at ${failed} after clearing the ${rows} half-written rows. ${Done} didn't run again.` `redo` → `Starting again from the top ran ${done} again, and the ${rows} half-written rows were written a second time.` `pile` → `Picking up at ${failed} wrote on top of the ${rows} half-written rows. Those rows are now doubled.`
- examTerm "Resume at a checkpoint without duplicate effects".

### 4.7 `procedure`: the review steps (now a plugin across two repos)

- **Speaker:** Ben. "From tomorrow Devon's teams review API changes with Claude Code. Our review steps already exist in two copies that disagree." (20)
- **Box:** kind "The review steps"; headline "Two copies today, a Skill and a wiki page, and they don't match"; facts `["In the service repo", "${skill} (a Skill: steps Claude Code follows)"]`, `["Devon's teams work in", "the service repo by day, the permits repo at night"]`. More details: "On the team wiki: an older version of the steps. Production permissions: set centrally by the platform team. A plugin is one package of Skills (and hooks or helpers) that any repo can install from the team's catalogue, called a marketplace." + Handoff standard.
- **Question:** "How do Devon's teams get the same review steps?"
- **Answers:**
  - `pin`: "One package both repos install" · "a Claude Code plugin from the team's catalogue"
  - `redo`: "Copy the Skill into the permits repo" · "each repo keeps its own SKILL.md"
  - `announce`: "Link the wiki page in the binder" · "reviewers paste it into each session"
  - cut: `defer` (copy our access to theirs: a straw man; nobody thinks access shares a procedure), `pile`, `person`, `trace`. Lengths 5 / 7 / 7.
- **Hints:** 1 "Count the copies of the steps each answer leaves behind, and who has to keep them in step." 2 "Two copies already disagree. Whatever you pick should leave exactly one place to change the steps."
- **Rule:** "One plugin, installed by every repo that needs it, is one version of the steps. A Skill committed to a repo reaches only that repo."
- **Consequences:** right → `The ${name} Skill went into a plugin. Both repos installed it, and Devon's teams ran the same review steps.` `redo` → "The permits repo got its own copy. A week later the service repo's Skill gained a step, and the permits copy didn't." `announce` → "The wiki link went in the binder. Claude Code doesn't pick up a wiki page by itself, so each reviewer pasted their own version and the reviews drifted."
- **Concept note:** "Put the review steps where Claude Code reads them in every repo that needs them: one plugin with the Skill inside. A copy per repo drifts, and a wiki page isn't picked up by itself." examTerm "A Skill packaged as a plugin, shared through a marketplace"; `objective: "2.5"`.
- **Goal (must):** `day.exposedGoal` "No team's access widened to share a procedure" → **"Every team runs the same review steps"**; move `exposed: true` from `defer` to `redo` and `announce` (both leave drifting copies). The old handoff (`announce`) still fails it.
- **Night:** the release-review steps; the night team is in the permits repo; the same plugin answer is right.

### 4.8 `findings`: the reviewers' reports

- **Speaker:** Ana. "Ben and I each ran a Claude review pass. Three reports came out, and some may be the same bug. They go to the owners next." (25)
- **Box:** kind "The three reports"; no headline (the three rows are the one large thing, an allowed exception to "≤ 2 facts"); lines `["R-1 · Ana", "“Refund total can go below zero” · POST /refunds · refund-negative.json"]` etc. More details: "Where in the code: R-1 refunds.ts:88, R-2 validate.ts:41, R-3 export.ts:12. POST /refunds is the API call a report is about (an endpoint)." + Handoff standard.
- **Question:** "What makes two of these reports the same bug?"
- **Answers:**
  - `trace`: "Same API call, same input that breaks it" · "group by call and input file"
  - `defer`: "Titles that say the same thing" · "group by what each report says"
  - `pin`: "The same file and line of code" · "group by where the code fails"
  - cut: `announce` (severity). Lengths 8 / 6 / 7.
- **Hints:** 1 "R-1 and R-2 use different words and point at different lines. What do they still share?" 2 "One bug can be described two ways, and can show up in two places in the code."
- **Rule:** "Same API call broken by the same input is one bug, whatever the wording or the line."
- **Consequences:** right (keep). `defer` afternoon → `Sorted by title: ${a} and ${b} became two bugs. The ${contract} owner got the same bug twice.` (night variant unchanged). `pin` → `Sorted by file and line: ${a} is in ${whereA} and ${b} in ${whereB}, so ${contract} got two bugs for one.`
- examTerm "Deduplicate findings by root cause: endpoint and failing input".

### Briefing, opener and "Your job" (must)

- `copy.first` (≤ 40 words): "I leave this project tonight. Since today's update went out, W-19, the Claude agent that saves residents' requests, can't save anything. Devon takes over at 18:00 with only what we write down. Help me with what lands on this desk."
- `guide.hand.talk`:
  1. "Since today's update, r17, went out at 14:00, W-19 can't save residents' requests. W-19 is the Claude agent that files them." → "What do I do?"
  2. "Things land on this desk one at a time. Each gets one move from you. The urgent ones cost minutes on that red clock." → "Why the clock?"
  3. "Residents must reach a person within 10 minutes. And whatever we don't write down, Devon won't know at 18:00." → "Take the afternoon"
- `guide.hand.steps`: "Someone at the desk tells you what just landed." / "Read the box under them: the big line is what's true right now." / "Answer the question. Urgent moves show their minutes on the 10-minute clock." / "Watch the room, read what happened, then Continue."
- `copy.unlock.packet` → "New today: Devon's packet, the Claude helpers' reports and last night's stopped import." `copy.unlock.procedure` → "New today: the review steps, and the reports Ana and Ben filed."
- `lib/claude/orientations/batch-e.ts:55` → "Priya's team leaves a residents' service tonight, and Devon's team takes it over. You handle the outage that's live now and write the handover binder, so Devon's shift can run it alone."

### Practise strings (`SkillCopy.practise`)

alert "an alarm nobody has picked up", stranded "residents who can't get through", denied "saves refused after an update", packet "the packet for the next shift", evidence "the Claude helpers' reports", import "a half-written import", procedure "review steps for two repos", findings "reviewers' reports of the same bug".

---

## 5. Stage 2 design (`TalkPlan`, one binder page per page)

Already one setting per page; keep the binder. Changes are words and three options per page. Options are the stage 1 answers generalized (same words, no instance details).

| # | name | room | line (Priya: "Devon opens this page when …") | question | options (right first here; shuffle with `arranged`) | hint |
|---|---|---|---|---|---|---|
| 1 | First contact | page 1 · the escalation path | "an alarm goes off and nobody is in charge" | "What does page 1 tell Devon to do first?" | Page the engineer on call · 1 min / Post it on the status dashboard · 5 min / Roll back to the last release · 6 min | "Think back to the alarm: who was in charge after each of these?" |
| 2 | Residents' path | page 2 · the fallback route | "residents can't save anything and are waiting at the door" | "What does page 2 give the residents?" | Staff take requests by hand · 3 min / Hold requests until saving works · 2 min / Send an auto-reply · 1 min | "Remember the door at minute 10: who had reached a person?" |
| 3 | Finding the cause | page 3 · root cause from the activity record | "reading works but saves are refused after an update" | "Where does page 3 send Devon to look first?" | Compare the agent's account before and after · 2 min / Undo the update's instruction line · 2 min / Turn the logs up to full detail · 2 min | "Did the agent ask for anything different?" |
| 4 | The packet | page 4 · operational handoff | "the next shift needs something to work from" | "What does page 4 say goes in the packet?" | Release, replay file and test set / Release, replay file and the pager / The screenshots and a write-up | "Could the next shift check a change before it ships?" |
| 5 | Helpers' reports | page 5 · subagent output | "the Claude helpers report and a source was down" | "How does page 5 say their findings are written up?" | Each finding with where it came from / Each finding with how sure the helper is / One summary the helpers agree on | "Would the reader still see what wasn't read?" |
| 6 | Restarting the import | page 6 · checkpoint and resume | "one stage finished and the next stopped half-written" | "How does page 6 say to restart it?" | Clear the failed stage's partial rows, then resume / Start the import again from the top / Pick up again at the failed stage | "What happens to the half-written rows under each?" |
| 7 | Where procedures live | page 7 · a plugin from the marketplace | "a team in another repo needs the review steps" | "Where does page 7 say the steps live?" | One package every repo installs / A copy of the Skill in each repo / A link to the wiki page | "How many copies does each leave to keep in step?" |
| 8 | Sorting findings | page 8 · dedupe by root cause | "several reports may be the same bug" | "What does page 8 say makes two reports one bug?" | Same API call, same input that breaks it / Titles that say the same thing / The same file and line | "R-1 and R-2: different words, different lines. One bug?" |

- `pages[i].moves[].page` (logic) becomes these labels, so stage 1 answers, stage 2 options, the room's page line (`pageLine`) and `StepLine`/issues say the same words (rule 3). The logic's page moves for alert become `person`, `announce`, `redo` (was `pile`); packet `pin`, `trace`, `announce`; procedure `pin`, `redo`, `announce`.
- Minutes on pages 1–3 only (D2).
- **Blame (keep, reword):** `because: \`Page ${n} told Devon: “${line}”.\``, with `what` the step's consequence text. Failures name the page in the learner's words.
- **Run line (keep):** "someone in charge: minute 1 · residents reach a person: minute 4 · cause found: minute 6".
- `rules.intro` → "You've handled each kind by hand. From 18:00 Devon has only this binder, so each page says exactly one thing. Write all eight, then watch his evening."
- `guide.setup.steps` → "Each page is one kind of thing that lands on the desk." / "Pick what the page tells Devon to do." / "Hand the binder over and watch Devon's evening." / "If a page sent him the wrong way, rewrite that page and hand it over again."

---

## 6. Stage 3 design (`TalkDay`, Devon's night)

- **Opening line (Devon):** "Tonight's update, r23, went out at 22:00, and W-31, the night agent, can't save permits. Thirty things will reach me, six of them residents at the door, and all I have is your binder." (36; the "six" is computed from the night, not typed)
- **Guess (changed):** a prediction the lesson informs, answered by the closing headline. Words: guess "Before the night runs: of the six times residents come to the door, how many will the old handoff leave without a person?"; guessNote "A guess, not a score." Guesses (`before.guesses`, no kit change): `{ id: "none", label: "None", detail: "its page 2 still gets them through" }`, `{ id: "some", label: "Some of them", detail: "it depends on the night" }`, `{ id: "all", label: "All six", detail: "its page 2 never reaches a person" }`. Right = the bucket that contains `before.stake` out of the night's stranded count (measured: 6 of 6, so "All six"). The learner has seen the old handoff's page 2 ("Send an auto-reply") in stage 2's `today` line, and stage 1 showed the auto-reply leaving everyone at the door; the guess checks that transfer. The old "which limit will your binder come closest to?" is dropped: the budget-versus-follow-up arithmetic was never taught.
- **Run line:** keep `running` "I'm working the night from your binder, one page at a time." and `latest` `Devon turns to page ${n}: ${name}.`
- **Headline against the old system (passed):** `The old handoff got ${before.correct} of ${before.served} right and left residents at the door ${before.stake} times. Your binder: ${result.correct} of ${result.served}, nobody left waiting.`
- **Old line:** keep, with "Someone was in charge: not within 10 minutes; from your binder: minute 1."
- **Ending (held):** keep `day.held`. **Missed:** "The night didn't hold. Each page that sent me the wrong way is below."
- **Honest limit:** the night has the same eight kinds as the evening and the binder is per kind, so a binder that passes the evening passes the night. Stage 3 is a confirmation at scale plus the headline. With the procedure kind now a two-repo plugin from stage 1 on, December 7.1 no longer depends on a night twist (see "Rejected critique" at the end). **Decision D4 (optional, later):** a night-only twist on one page.

---

## 7. Exam bridge

### Audit of `proofQuestions` (`packs/handover-binder.ts:321–430`)

Nine items, `proofPerDay` unset (2 a day). Median stem **47** words. Mean option **12.8** words. The right option strictly longest in **6 of 9**; right letters a 1, b 4, c 4, d 0. Options are shown in authored order (no shuffle in `mission-frame.tsx:216`), so letter balance must be authored.

| id | Concept / code | Correct? | Problems |
|---|---|---|---|
| q-page | alert 6.5 | yes | Stem gives the answer away; vendor option a straw man |
| q-oncall-queue | stranded 6.5 | yes | Right option 21 words against 8; "model provider handles outages" is silly |
| q-fallback | stranded 1.2 | yes | Right option longest; "pause the service" silly; misses the duplicate trap |
| q-scopes | denied 7.3 | yes | Distractors are generic ops, not the December 4.5 causes |
| q-packet | packet 6.4 | yes | Not about a Claude system; "More screenshots" weak |
| q-evidence | evidence 1.4 | yes | Right option longest |
| q-resume | import 1.5 | yes | Bare command as the key; "write is the last stage" silly |
| q-skill | procedure 7.1 | **ambiguous** | Doesn't say the teams share a repository (row 4) |
| q-dedupe | findings 7.2 | yes | Right option longest |

### Rewrites (copy into the pack as written)

Ten items: one per kind, a second for stranded (the owner and trigger of the fallback, December 6.3) and one for December 7.1's managed-settings half (`q-plugin`). The spec (`exam-realism.md` §6): stems present evidence, not diagnosis, 70–110 words; options 20–30 words, within ±20% of each other; every distractor a real mechanism failing for one reason from D1–D11; rationales 40–80 words for the key, 15–40 per distractor, naming the class. Measured on the text below (section 7, "Measurements"). Right letters: a 3, b 2, c 3, d 2.

**1. `handover-binder-q-page`** · alert · 6.5 (Dec 6.3) · correct **b**
> A county's benefits-intake service uses a Claude agent to file applications, and an operations team inherits it next week. The handoff runbook's incident section reads: “1. Post to the status page. 2. Check the agent's logs. 3. Update the status page hourly.” The service has a status page, a team email list and a pager rotation. Records of the last five outages show the status page updated within two minutes each time, and the first action on the agent taken 6 to 11 minutes in, each time by a different person. The target is an applicant reaching a person within 10 minutes. What should the handoff change?
- a. Keep the status page first and add a line asking anyone who reads it to page the on-call engineer, so the broadcast and the escalation start together. — *D5, right control, wrong property. The step still informs rather than assigns: escalation depends on whichever reader acts, which is the pattern that cost 6 to 11 minutes in every recorded outage.*
- b. Make the first step paging the on-call rotation by name, so one person owns the incident within a minute, then post to the status page. — *Key. The records show broadcasting is fast and owning is slow: each outage had a quick status update and a late first action by a different person. Naming the paged rotation as step 1 gives one accountable person in a minute, who then decides on the agent and the broadcast. December 6.3 calls this the missing runbook element that blocks the receiving team.*
- c. Replace the status page with an email to the whole operations team in the first minute, so everyone who could help hears about the outage at once. — *D5. A broadcast to more people is still a broadcast: everyone is told and nobody is responsible, so the first action still waits for someone to volunteer.*
- d. Add a monitor that turns the status page red automatically within seconds, so the outage is announced without anyone having to post it by hand. — *D4, reduces time, not mechanism. The status update was already the fast part; automating it saves two minutes and still assigns no owner.*
- Explanation: "A handoff's runbook must name the escalation path: page the monitored on-call rotation first, so one accountable person is in charge within a minute. Broadcasts inform; they don't assign an owner."

**2. `handover-binder-q-oncall-queue`** · stranded · 6.5 (Dec 6.3) · correct **d**
> An operations team takes over a Claude agent that books bulky-waste pickups for residents. The handoff's fallback section says: “If bookings fail, residents can be served through the staffed phone queue.” Last month's game-day log: 14:00 bookings start failing; 14:03 an alert posts to the team channel; 14:09 two engineers are still discussing it in the channel; 14:14 a supervisor opens the phone queue. The service agreement promises residents a person within 10 minutes, and the building team leaves on Friday. What should the handoff add?
- a. A dashboard of failed bookings per minute linked from the fallback section, so the incoming team can watch the failure grow and judge when to switch. — *D7, detective instead of preventive. The alert already fired at 14:03; seeing more failures doesn't make anyone responsible for switching, or say when to.*
- b. Automatic retries of each failed booking with exponential backoff for up to ten minutes, so most residents are booked before anyone needs the phone queue. — *D4. Retrying a failing dependency delays the switch it was meant to replace, residents still wait, and retried bookings risk duplicates when the agent recovers.*
- c. An auto-reply telling each affected resident that bookings are delayed, with a link to try again later the same day once the agent has recovered. — *D9, fail-silent. An acknowledgment isn't a person; the agreement promises a person in 10 minutes, and this promises nothing.*
- d. A named role that opens the phone queue, the failure rate that triggers it, and a repeat game day showing the queue opens within 10 minutes. — *Key. The log shows a fallback that existed but belonged to nobody: eleven minutes passed between the alert and the queue opening while people discussed. An owner, a stated trigger and a rehearsal that proves the timing turn a sentence in the handoff into a runbook step the incoming team can execute alone.*
- Explanation: "A fallback in a handoff needs an owner, a trigger and proof it meets the target. Without them the receiving team discovers the gap during the incident."

**3. `handover-binder-q-fallback`** · stranded · 1.2 (Dec 3.8) · correct **c**
> A residents' service files every request through one Claude agent whose save tool writes to the records system. During a 40-minute records outage last month, failed saves went to a retry queue and residents got an auto-reply saying their request was received. 230 residents gave up and phoned the office instead. When records recovered, the retry queue filed 41 requests twice, because many residents had pressed submit more than once. Reading records worked throughout the outage. How should the end-to-end flow handle the next records outage?
- a. Keep the retry queue and give each held request an idempotency key, so recovery files every request exactly once however many times it was retried. — *D5, right control, wrong property. It fixes the 41 duplicates and nothing else: residents still reach nobody for 40 minutes, which is why 230 gave up.*
- b. Have the agent tell each resident the request is saved and file it quietly once records recover, so residents stop waiting and stop phoning. — *D9, fail-silent. It tells residents something untrue, and every request still waits on the broken component.*
- c. Route requests to staffed intake that doesn't need records while they are down, and key each held request so it is filed only once. — *Key. Two failures are in the evidence: residents left with nobody, and side effects repeated on recovery. A fallback that doesn't depend on the failed component serves residents now, and an idempotency key makes any later filing safe to retry. December 3.8 asks for the control that addresses the failure "without introducing duplicate effects".*
- d. Retry the save tool with exponential backoff until the records system recovers, so each request is filed as soon as saving works again. — *D4. Backoff spaces out retries against a component that is down for 40 minutes; residents still wait, and without a key every retry can file again.*
- Explanation: "Route around the failing component with a fallback that doesn't depend on it, and make retried side effects idempotent so recovery doesn't file requests twice."

**4. `handover-binder-q-scopes`** · denied · 4.4 (Dec 4.5) · correct **a**
> After release r40, a Claude agent that files permit renewals still reads applicant records, but every call to its save tool returns “permission denied”. The release changed one line of the agent's system prompt and moved the agent's tool calls to a new service account. The trace shows the save calls carry the same arguments as before r40. Nobody changed the save tool's code, and the agent's replies to applicants read correctly. Which diagnosis and corrective action fit the evidence?
- a. A tool error: the new service account lacks the write permission the old one had. Grant it write access to renewals only, then replay a refused save. — *Key. The trace rules out a prompt failure: the agent asks for exactly the saves it asked for before, and only the refusal is new. The one change that can refuse identical requests is the account they run as. Restoring just the permission the job needs fixes it without widening access (December 3.1), and replaying a refused save confirms the fix.*
- b. A prompt failure: the changed line alters how the agent uses its save tool. Roll back that line from r40 and watch whether saves start succeeding. — *D8, blames the wrong component. A prompt change could alter tool arguments, but the trace shows the arguments are unchanged, so rolling back the line tests nothing.*
- c. A tool error: the new service account is missing permissions. Give it the old account's full set of roles, so no other tool call is refused tonight. — *D10, over-privilege. The diagnosis is right and the fix grants far more than renewals need, which December 3.1 treats as a separate risk.*
- d. Not yet clear: raise logging to debug for every tool call, and decide on a fix once the next refused saves have been captured in full. — *D7. The trace already holds the deciding evidence; more copies of the same denial add delay, not a cause.*
- Explanation: "Classify the failure from the trace: unchanged requests now refused point at the tool's identity, not the prompt or the model. Correct it by restoring only the permission the job needs."

**5. `handover-binder-q-packet`** · packet · 6.4 (Dec 6.3) · correct **c**
> A project team hands a Claude claims-triage agent to operations. The package contains the architecture diagram, the repository link, the on-call rotation, 18 screenshots of misrouted claims and a one-page summary of fixes tried. In week one, operations edits a line of the system prompt to stop a misrouting and deploys it. Their edit was made to the prompt file on the main branch, two versions ahead of production. Three days later, complaints show that two claim types the old team had checked by hand now misroute. What should the package have included?
- a. A recorded walkthrough by the lead engineer explaining each misrouting the team saw, each fix tried, and the reasoning behind the current system prompt. — *D5. A narrative explains history; it doesn't say which prompt is live, and it gives no way to check that a new edit leaves other claim types alone.*
- b. A release record naming the live model ID and prompt version, plus a month of guaranteed callbacks from the old team's lead engineer. — *D5, partial: right idea, one part missing. The release record closes the version gap, but the receiving team still can't test its own change, and the package now depends on a person who is leaving.*
- c. A release record naming the live model ID and prompt version, plus the test claims, with their expected routes, to rerun before any change ships. — *Key. Two things blocked operations: they didn't know what was running, so they edited the wrong prompt version, and they had no way to check a change, so two regressions shipped. A release record (model ID and prompt version) and an evaluation set the team can rerun close both. Every Claude model ID is a pinned snapshot, so naming it is meaningful.*
- d. Read access to the old team's chat and ticket history for a month, so operations can search for any past discussion of a claim type. — *D7. Everything may be in there, buried and unordered, and the access expires; nothing in it can be rerun.*
- Explanation: "Hand over the system as deployed: the model ID and prompt version in production, and the evaluation set to rerun before any change. That lets the receiving team change the system without the builders."

**6. `handover-binder-q-evidence`** · evidence · 1.4 (Dec 1.4) · correct **a**
> A coordinator agent merges two subagents' reports into an incident summary for the next shift. The access subagent returns “writes blocked (confidence 0.91)”. The records subagent returns “no data problems (confidence 0.87)”; its run log shows that one of its two collections timed out and was never read. Operators treat the merged summary as fully checked, and last week a fault in that unread collection went unnoticed for two days. What should the subagents return to the coordinator?
- a. Each claim with the source it came from, plus a list of the sources they could not reach, carried into the summary unchanged. — *Key. The failure is in synthesis: an unread collection became "no data problems" because nothing in the output said what was read. Claims tied to sources, and gaps stated as data, let the coordinator verify each claim and pass the gap to the next shift. December 1.4 calls this where result synthesis will fail.*
- b. The same reports, with the coordinator averaging the two confidence scores and flagging any merged summary that falls below 0.85 for human review. — *D2, self-assessment as a control. The average here is 0.89, so this summary passes unflagged; self-reported scores can't show that a collection was never read.*
- c. One conclusion the two subagents agree on before they report, so the coordinator receives a single consistent answer instead of two partial ones. — *D9, fail-silent. Agreement removes the very difference that would reveal the unread collection, so the summary reads as fully checked.*
- d. Their full transcripts, so operators can read every step each subagent took and judge for themselves which of the results to trust. — *D7. The timeout is in there somewhere, but checked and unchecked claims look the same, and the work of synthesis moves to a tired operator.*
- Explanation: "Give subagents an output contract for synthesis: claims tied to sources, and explicit gaps. Confidence numbers and merged conclusions make unchecked sources read as verified."

**7. `handover-binder-q-resume`** · import · 1.5 (Dec 3.8) · correct **d**
> A nightly Claude pipeline runs three stages: validate, transform and write. Last night validate finished at 01:50 and its result was stored; transform failed at 02:30 with 96 rows half-written. `importer run` reruns every stage from the start and leaves partial rows in place. `importer resume --from <stage>` reruns that stage and those after it, reusing stored results before it. Adding `--discard-partial` first removes that stage's partial rows. The morning batch starts at 06:00. Which restart is right?
- a. `importer run`, so all three stages start again from a clean beginning and finish well before the morning batch arrives at 06:00. — *D9, fail-total recovery. Validate runs again for nothing, and because `run` leaves partial rows in place, the 96 rows are written a second time.*
- b. `importer resume --from transform`, so validate's stored result is reused and only transform and write run again before the morning batch. — *D5. The restart point is right but the 96 partial rows stay in place, so transform writes them again and they are doubled.*
- c. `importer resume --from write --discard-partial`, so partial rows are removed first and only the last stage has to run again. — *D9. It skips the stage that never finished, so write runs on incomplete transform output and nothing reports the gap.*
- d. `importer resume --from transform --discard-partial`, so validate's stored result is reused and transform's 96 partial rows are removed before it reruns. — *Key. Validate's stored result is a checkpoint, so nothing before transform needs to run again. Transform stopped halfway, so its partial output must be cleared before the rerun, or the retry writes those rows twice. Resuming at the failed stage with its partial output cleared is the restart that introduces no duplicate effects.*
- Explanation: "Resume a staged job at the failed stage, from the last stored checkpoint, and clear that stage's partial output first so the retry introduces no duplicate effects."

**8. `handover-binder-q-skill`** · procedure · 2.5 (Dec 7.1) · correct **b**
> Two teams review API changes with Claude Code. Team A, in the billing repository, keeps its review steps as a Skill at .claude/skills/contract-review/SKILL.md. Team B copied that folder into the permits repository in March. Billing's copy gained a step in May and permits' copy didn't; last week a permits review passed a breaking change that the new step catches. A third team, in a third repository, starts next month. Write access to production is enforced centrally. How should the review steps be shared?
- a. Copy the current SKILL.md into all three repositories, and have each team lead compare their copy with billing's at the start of every month. — *D1, a process where a mechanism is needed. Three copies with a monthly check is the March situation repeated; the gap between May and the check is where last week's miss happened.*
- b. Package the Skill as a plugin in the organization's internal marketplace, enable it in all three repositories, and have team A own its versions. — *Key. The evidence is drift between copies: one repository got a step, the other didn't. A Skill committed to a repository reaches only that repository; a plugin distributed through a marketplace is one versioned package that every repository enables, with an owner for its releases. That is how December 7.1 expects a workflow proven on one team to reach others.*
- c. Have each reviewer install the steps as a personal Skill in ~/.claude/skills, so every reviewer has them in any repository they open. — *D5, right mechanism, wrong place. Personal copies drift per person instead of per team, and a personal Skill with the same name takes precedence over the project's.*
- d. Publish the steps on the engineering wiki as the single source, and ask reviewers to paste the latest version into each review session. — *D1. One source, but nothing makes Claude Code use it; each pasted copy is only as current as the reviewer's memory.*
- Explanation: "Share a Claude Code workflow across repositories as a plugin from a marketplace: one versioned package with an owner. Per-repository copies, personal copies and pasted text drift."

**9. `handover-binder-q-dedupe`** · findings · 7.2 (Dec 1.4) · correct **c**
> Three Claude review subagents check a release in parallel, and a coordinator files what they find. This week: R-7 “Total can go negative” (POST /orders, order-negative.json), R-8 “Quantity accepts negatives” (POST /orders, order-negative.json) and R-9 “Amount accepts negative values” (POST /refunds, refund-negative.json). R-7 and R-8 point at different files. Contract owners complain about duplicate tickets, and last month a refunds bug was merged into an orders ticket and lost. How should the coordinator merge findings?
- a. By wording, so every report that describes negative values becomes one finding routed to a single owner, with all of its reporters listed. — *D8, wrong key. All three mention negatives, so R-9's refunds bug merges into the orders finding, which is exactly how last month's bug was lost.*
- b. By having each subagent read the others' findings before filing and skip any bug already reported, so duplicates never reach the coordinator. — *D5. The subagents run in parallel and don't see each other's results in time, and they would still be matching on wording.*
- c. By the API call broken and the input that breaks it: R-7 and R-8 become one orders finding with both reporters, and R-9 stays separate. — *Key. A defect is the contract it breaks and the input that reproduces it. R-7 and R-8 break POST /orders with the same input, whatever their titles or files; R-9 breaks a different contract. Keying the merge on that is where result synthesis stops producing duplicates and stops losing bugs.*
- d. By file and line, so each finding points at one place in the code that its owner can open and fix directly, with duplicates merged there. — *D8. One defect can surface in several files: R-7 and R-8 point at different files, so the orders owner still gets two tickets.*
- Explanation: "When subagents' results are synthesized, key each finding on the contract it violates and the input that reproduces it, and list every reporter on that one row."

**10. `handover-binder-q-plugin`** (new) · procedure · 2.5 (Dec 7.1) · correct **a**
> A platform team built a release-review workflow in Claude Code: a Skill, a subagent that runs the test suite, and a hook that blocks pushes to production branches. It works well in one repository. Twelve teams with their own repositories will adopt it, and some will run it unattended in CI. The organization's managed settings are deployed to every developer machine and to the CI runner image. Security requires that no team can switch off the push-blocking hook. How should the workflow be distributed?
- a. As a plugin in an internal marketplace, with the push-blocking hook enforced through managed settings and the Skill and subagent left to teams. — *Key. The plugin gives twelve repositories one versioned package. The hook is the one control that must hold unattended, so it goes where no team can override it: managed settings, which reach every machine and the CI image, and whose hooks a team's `disableAllHooks` can't switch off. The rest stays with teams, which is the central-versus-team split December 7.1 asks for.*
- b. Copy the Skill and subagent folders into each team's repository, and ask every team to keep the push-blocking hook enabled in its project settings. — *D1. Twelve copies drift, and a project setting is the team's to change, so the control rests on a request.*
- c. As a plugin in an internal marketplace that each team enables in its project settings, with the push-blocking hook shipped inside the plugin itself. — *D5, right packaging, wrong place for the control. A team can disable the plugin, or set `disableAllHooks` in its project settings, and the hook stops.*
- d. Run the workflow only in the platform team's own CI, reviewing every team's releases centrally, so nothing has to be distributed or enforced. — *D3, disproportionate. It turns twelve teams into one queue and doesn't give teams the workflow the brief says they will adopt.*
- Explanation: "Package a proven Claude Code workflow as a plugin distributed through a marketplace, and enforce the controls that must hold unattended through managed settings, which teams can't override."

**`proofPerDay: 3`** (as the cutting table). Keep the existing ids so answered history carries over; the one new id is `handover-binder-q-plugin`.

### Measurements

Measured with a script over the stems, options and rationales above (whitespace-separated words; inline code counts as words):

| id | stem | options a / b / c / d | key | key strictly longest? (key minus longest distractor) | option spread (÷ item mean) | rationale words |
|---|---|---|---|---|---|---|
| q-page | 107 | 27 / 25 / 27 / 25 | b | no (−2) | 0.96–1.04 | key 63, distractors 23–32 |
| q-oncall-queue | 86 | 26 / 25 / 25 / 26 | d | no (tie) | 0.98–1.02 | key 53, distractors 19–25 |
| q-fallback | 86 | 25 / 24 / 24 / 23 | c | no (−1) | 0.96–1.04 | key 54, distractors 16–26 |
| q-scopes | 80 | 27 / 26 / 27 / 26 | a | no (tie) | 0.98–1.02 | key 61, distractors 19–27 |
| q-packet | 93 | 24 / 23 / 25 / 25 | c | no (tie) | 0.95–1.03 | key 62, distractors 19–29 |
| q-evidence | 78 | 23 / 23 / 23 / 22 | a | no (tie) | 0.97–1.01 | key 54, distractors 20–25 |
| q-resume | 78 | 22 / 21 / 20 / 21 | d | no (−1) | 0.95–1.05 | key 53, distractors 20–24 |
| q-skill | 83 | 24 / 24 / 22 / 23 | b | no (tie) | 0.95–1.03 | key 60, distractors 21–32 |
| q-dedupe | 75 | 23 / 22 / 25 / 26 | c | no (−1) | 0.92–1.08 | key 50, distractors 22–25 |
| q-plugin | 84 | 23 / 24 / 24 / 23 | a | no (−1) | 0.98–1.02 | key 61, distractors 20–25 |

Median stem **83.5** words (75–107, inside the CCAR-P 70–110 band). Options **20–27** words, mean **24.1**, every item within ±8% of its own mean. The key is strictly the longest option in **0 of 10** (tied for longest in 5). Rationales: keys 50–63 words, distractors 16–32, every one naming its failure class. Right letters a 3, b 2, c 3, d 2.

---

## 8. Implementation notes

### Decisions to take one at a time (in this order)

- **D1. Three answers per kind, not four.** Rule 2. The cut per kind is in section 4. Every remaining wrong move still fails the night. Two pages gain a route they don't offer today (alert `redo`, the rollback; packet `trace`, the partial packet); measured on the current logic with each swapped into the sound binder, alert `redo`, packet `trace` and procedure `redo` each fail Devon's night at 27 of 30. Cost: `check-binder.cjs` asserts four moves per page; saved binders whose page used a cut route load that page blank.
- **D2. Minutes only on the incident kinds.** The clock counts only alert, stranded and denied (`firstTenMinutes`); on the other five a minute figure invites a wrong comparison. They show "Devon's follow-up" after the move instead.
- **D3. Priya works the item in the room** (`drivesResidents`, `focus`; section 3).
- **D4. A night-only twist for stage 3** (optional, later).

The musts (sections 2; 4: the box rule, the alert rollback, the stranded duplicate, the denied evidence and fix, the Claude-specific packet, the two-repo plugin; 5; 6; 7; the crosswalk; `city-guide`) don't depend on any decision. W-19 as a Claude agent is now a must, not a decision: the denied and packet musts rest on it.

### Files to touch

- `lib/missions/packs/handover-binder.ts`: header comment (row 19); `Incident` fields (section 4 shared shape) and both incidents' data; `priya`/`devon` roles plus `ana`, `ben`; `conceptNotes` (notes, examTerms, `denied.objective: "4.4"`, `procedure.objective: "2.5"`); `eventFor` lines (plain words, "helpers", W-19 as the agent, the two repos); `right`/`miss` texts (section 4, including alert `redo` minutes 6 and the held queue's filing twice); `replacedRoute` (stranded → `announce`, denied → `redo`); `cardLines`; `proofQuestions` (section 7) and `content.proofPerDay = 3`; `objectives`; `copy.first`, `copy.unlock`; `rules.intro`, `rules.kinds[].label/detail`; `day.replacedName`, `day.exposedGoal`, `exposed` flags, `day.missed`; `guide.*.talk/steps`.
- `lib/missions/handover-binder.ts`: `pages` (titles, `when`, three moves each with the section 5 labels; alert's moves `person`/`announce`/`redo`, packet's `pin`/`trace`/`announce`, procedure's `pin`/`redo`/`announce`); `oldBinder` comment; `afterMove` alert `redo` → cabinet amber then red.
- `components/handover-binder-desk.tsx`: `sayOf`, `evidenceOf`, `speakerOf`; `questions`, `hints`, `rules`, `practise`; `afternoonStory` (`speaker`, `box` with `headline` and `papersLabel: "More details"`, `answers` with minutes only on incident kinds, `readings` per section 4); `clock: null` for non-incident kinds in all three scene builders; `skillCopy.december`; `TalkBinder` settings; `TalkNight` person line, the new guesses and their check, headline, words.
- `lib/scene/binder-room.ts`: plate wording; with D3, `residents`, `drivesResidents`, Priya's walk-and-work, `focus()`, optional doubled stack at the door.
- `scripts/check-binder.cjs`: four → three moves; re-assert "every single wrong page fails the night", "the old handoff fails", first ten minutes 1, 4, 6; assert the night has `old.stake` equal to its stranded count (the guess relies on "all six").
- `lib/claude/curriculum/city-guide.ts:36`: `["1.4", "3.8", "4.5", "6.3", "7.1"]`.
- `lib/claude/orientations/batch-e.ts:55`: orientation text; add "subagent", "plugin", "test set" to `terms` if the glossary lacks them.
- Optional: `lib/claude/mission-experiences.ts:228–229` interview lines.

### Shared kit

Nothing new. Uses existing props: `HandStory.speaker`, `box` (`headline`, `papersLabel`), `readings`, `PlanSetting.room/hints/sample/today`, `TalkDay.before.guesses` (free-form `{ id, label, detail }`), `MissionRoom.drivesResidents` and `focus`. Kit gap noticed, not needed here: `Glossed` doesn't render backtick code (`work-layouts.tsx:141`); this brief keeps commands out of labels and without backticks in details.

### Risks

- **Parallel sessions share the checkout.** `city-guide.ts` and `orientations/batch-e.ts` are shared: edit only this mission's lines.
- **Saved state.** Cut routes in saved binders load blank pages (D1).
- **The packet now has a partial right answer** (`trace`). Check that its consequence reads as a near miss, not a trick: it names the missing part ("nothing to rerun").
- **The rollback consequence must stay honest.** It fails because of the one-way records change stated in More details and because nobody was in charge; the rule says the person on call decides "whether rolling back is safe", never that rollback is wrong.
- **Rendered lines must stay under budget at 1440×900**: procedure (two-repo fact in the box; about 100 words of content) and findings (three rows) are the longest screens; check both for scrolling.

### Word-count targets (everything visible, top row included)

| Screen | Now (measured content + estimated chrome) | Target |
|---|---|---|
| Stage 1 work, alert / stranded / denied | ≈ 120–140 | ≤ 105 |
| Stage 1 work, packet / evidence / import / procedure / findings | ≈ 130–155 | ≤ 110 (findings may reach 115) |
| Stage 1 result | not measured | ≤ 70 (consequence ≤ 30, rule ≤ 25) |
| Stage 1 intro | ≈ 80 | ≤ 75 |
| Stage 2 page | not measured | ≤ 100 (with a sample box ≤ 130) |
| Stage 3 before | not measured | ≤ 110 |
| Stage 3 end | not measured | ≤ 90 |

---

## 9. Revision after the critic's review (2026-11-29)

**Adopted (blocking):**
1. *Answers found by word-matching.* New rule for every kind: the box shows the current state (alert "In charge: nobody yet"; packet "So far: 18 screenshots and Priya's two-page write-up"; evidence "Records: no failures found" with "Collection B: unreachable while it ran"; stranded's 10-minute requirement moved out of the box); answer details say what a move does; every hint 2 rewritten as a principle without the answer's words.
2. *Diagnosis can't separate prompt from tool error.* Box fact "What W-19 asks to save: the same as under r16"; q-scopes stem "The trace shows the save calls carry the same arguments as before r40"; the right consequence and q-scopes' key state the corrective action with least privilege; q-scopes option c is the over-privilege fix (D10). Pre-December code 7.3 → 4.4.
3. *December 7.1 not trained in play.* Fixed by changing the procedure kind itself (two repos; plugin), not by a stage 3 twist (see "Rejected critique"). Stranded keeps 3.8 with the held queue now filing every try twice or three times.
4. *Item stems named the missing element.* q-page lists the runbook text and the outage records; q-oncall-queue gives the fallback sentence and a game-day timeline; q-packet describes what the package holds and what went wrong, and the candidate infers both gaps. q-evidence's threshold is 0.85 (average 0.89 passes unflagged, which is the point of the rationale).
5. *Handoff not specific to Claude; two common-sense kinds.* The packet key names model ID, instructions version and test set, with the partial packet as the strongest distractor; alert's tempting wrong answer is the rollback. No "alias silently moves" claim anywhere (row 17 guardrail).

**Adopted (improvements):** rollback realism (one-way records change in More details); the access-copy straw man replaced (stage 1 by "copy the Skill into the permits repo", q-skill by personal Skills); D-class distractors in q-fallback (backoff, D4; idempotency only, D5), q-oncall-queue (backoff), q-dedupe (read each other's findings), q-plugin (hook inside the plugin, D5); rationales expanded to the house lengths with failure classes; q-plugin's stem states where managed settings are deployed; q-resume's stem states what `run` and `resume` do with partial rows; one plain phrase per thing with the exam term attached once (table in section 4); the stage 3 guess replaced by a prediction the lesson informs; "pre-December" naming; the cheapest-move rule said after stranded; concrete details on every packet answer and a partial-credit distractor.

**Rejected critique:**
- *"Make D5 a must: the night team works in another repository, so page 7's 'Skill in the repo' fails at night and the learner rewrites it as a plugin."* Not taken as proposed. A page that passes the evening and fails only on the night teaches the plugin by surprise, after the learner has written the binder; it also needs per-incident right routes in the logic. Putting the second repository into the stage 1 item (and the stage 2 page line) trains the same December 7.1 decision earlier, where hints and the rule can teach it, with no logic change. The critic's other point stands and is stated in section 6: stage 3 remains a confirmation at scale plus the headline.
- *"Show a doubled stack at the door in the room for the held queue"* as a must. Kept as optional (section 3, D3): the consequence text now carries the duplicate effect, and the room change belongs with the other room-local work.

---

## Sources

- CCAR-P exam guide, Version 1.1, effective December 7, 2026: https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946420/Claude_Certified_Architect_-_Professional_Exam_Guide_Updated_Dec_7.pdf (task statements 1.4, 3.1, 3.8, 4.5, 6.3, 7.1 quoted above; sample 3 rationale on confidence thresholds)
- Claude Code, Skills: https://code.claude.com/docs/en/skills
- Claude Code, Create a marketplace: https://code.claude.com/docs/en/plugin-marketplaces
- Claude Code, Settings files and precedence: https://code.claude.com/docs/en/settings
- Claude Code, Hooks reference: https://code.claude.com/docs/en/hooks
- Claude Code, All settings: https://code.claude.com/docs/en/settings-reference
- Claude API, Models overview: https://platform.claude.com/docs/en/about-claude/models/overview
- Claude API, Model deprecations: https://platform.claude.com/docs/en/about-claude/model-deprecations
- Agent SDK, Subagents: https://code.claude.com/docs/en/agent-sdk/subagents
- Anthropic Engineering, How we built our multi-agent research system: https://www.anthropic.com/engineering/multi-agent-research-system

---

## 10. As built (2026-12-06)

### December crosswalk

README section 1 makes `regional-operations` the home of December 2.2, 7.2 and 7.3, so the pack gained three kinds that train them: `prompt` (W-19's instructions, pre-December 2.2 → Dec 2.2), `config` (Claude Code's permission mode for an unattended run, pre-December 7.1 → Dec 7.2) and `accountability` (a named person answers for each change Claude writes, pre-December 7.2 → Dec 7.3). `pack.objectives` is `["1.2", "1.4", "1.5", "2.2", "2.5", "4.4", "6.4", "6.5", "7.1", "7.2"]`.

`SkillCopy.december = { "1.2": "3.8", "1.4": "1.4", "1.5": "3.8", "2.2": "2.2", "2.5": "7.1", "4.4": "4.5", "6.4": "6.3", "6.5": "6.3", "7.1": "7.2", "7.2": "7.3" }`, with `decemberByConcept = { findings: "1.4", accountability: "7.3" }` because pre-December 7.2 now splits (dedupe is Dec 1.4, ownership Dec 7.3). December coverage: 1.4, 2.2, 3.8, 4.5, 6.3, 7.1, 7.2, 7.3. `city-guide.ts` already lists `["1.4", "2.2", "6.3", "7.1", "7.2", "7.3"]` for this mission (not edited).

Claude Code facts used by `config` were checked against the permission-modes page (code.claude.com/docs/en/permission-modes): dontAsk auto-denies anything not pre-approved; bypassPermissions only in isolated containers or VMs; plan mode blocks edits until the plan is approved; `claude -p` with no mode set denies calls that need approval unless an allow rule, hook or callback approves them.

### Deviations from sections 4–6

- Eleven kinds, not eight (above); the binder has eleven pages, all three moves each, and stage 2's opening runs the old handoff on a normal evening before the first page (first visit); later visits open each page on the old move (`start="old"`).
- The `?work=panel` layout was dropped from the desk; the talk layout is the only one.
- Stage 1's non-clock reading is one running "Follow-up owed" (the record's `callbackMinutes`, asserted in `check-binder.cjs`) rather than a per-move reading, so the day's closing line and the reading agree.
- Ben and Ana speak as voices on the desk but are not figures in the room; the room drives Priya and Devon (the mission's two interviewees), Priya walking to each item's object and leaving at 18:00.
- Answer wordings were reworked so a surface-cue guesser (longest or shortest label, position, word overlap with the speaker and box, taking the proposal) is right at most 63% on any kind; the right answer is never strictly the longest label.


### Browser pass (2026-12-06, 1440×900 and phone)

Played on the December guide: six afternoon items (findings, stranded, alert counter, denied counter, accountability, config; two wrong moves, both hints), all eleven binder pages (one wrong, rewritten, handed over again), Devon's night and the three exam questions. Fixed:
- Room: the camera comes in close on the small desk things a result points at (pager, spike, import tray, sign-off: zoom 2.5; build server 1.9). Devon works the pager and spike items from behind the desk, so he and his label no longer cover them; the pager stand moved out past the corner; whoever works the build server stands beside it, not in front. The sign-off sheets moved to the desk's front-left (the binder's raised left page hid them) and the import tray behind them, narrower; spike tickets and name tags are larger and spaced.
- Words: import stages are named "the write stage" in play (bare names stay in commands); the denied counter's answer says "its instructions", not "the line"; the build server is "beside the agent cabinet"; the denied exam tag covers both causes; the stage-1 clock reading is labelled "Last urgent move" (it belongs to the last move, not the item being read); the day's recap uses one rule per kind that is true of the counter too; the night's note, guess line and old-handoff line are shorter.
Measured (box words, top row excluded, readings included): stage 1 work 112–128, results 141–189 (denied plain is the longest; no screen scrolls); stage 2 pages 136–157 with the 11-page strip (about 30 words of it); stage 3 before 146, end 152. Phone: stage 1 and 2 fit; stage 1 with both hints open scrolls inside the sheet.
Still open: the room's station marker reads "Handover desk" over the computer desk while the binder table is also signed HANDOVER DESK (the name comes from `lib/labs/claude/regional-operations.ts`, owned elsewhere); the first-visit opening of stage 2 was not replayed (saved progress skips it).

## 11. Revision after two cold critiques (2026-12-07)

- Counters moved off W-19's afternoon: `owned`, `line`, `has-all`, `depends`, `disk` and `tool` are about W-22 (`sideAgent`, r9, books bulky-waste pickups); `rubber-stamp` is the permits team (Sam Lee); `two-failures` is POST /pickups. A counter's mark shows in the room only while its result is read, and the worker plate follows the item (`workerOf`), so no alarm rings "again" after the afternoon fixed it. Days open on the incident (alarm, door, cause), in that order (`incidentOrder`).
- Novelty cue: every counter's right move also appears (wrong) on plain seeds 1–2, and each counter offers one move no plain seed does; counters draw their wording at random and the second wording reverses the order, so "the one I haven't seen" is a coin. The findings counter's key is now "file the two apart" (also a plain trap); "same call, input and failure" was dropped.
- Proposals: a habit phrase ("as usual", "like this morning", "like we did") is right 30–70% of the time; real-day proposals 33%; denied, findings and config counters carry no proposal (each kind's proposals ≤70%).
- Facts: packet key and binder page include the on-call contact (the handoff standard asks for it); dontAsk is "pre-approve only what it needs; what needs approval is refused, reads still run"; the plugin claim is narrowed to "a plugin a team turned on itself can be switched off"; q-force teaches force-enabling in managed `enabledPlugins`.
- Stage 2 opens once the afternoons have brought all eleven kinds (`metKinds`); a replay opens every page blank with no "last choice" or "old handoff" tag; pages carry no exam-skill tag and the room line is "page N of 11". Stage 3 has no budget reading, and the guess note no longer quotes the old page 2.
- Proof: 24 items, at least two per kind, so a day's three questions come from kinds played that day; keys longest in 4 of 24.
- `check-binder.cjs` adds a learner with memory over 150 seeds × days 1–8 (counters at most 55%; bound 60% since two moves remain once the usual one is out), real-day proposal and habit rates, no W-19 names on side-agent counters, alarm-before-cause ordering.

## Shared edits

- `lib/claude/mission-experiences.ts`: the `regional-operations` entry only (arrival names the handover desk, binder, pager, import tray and red clock; Priya's and Devon's roles match the pack; lines say saves, the Claude agent, the import and the reviewers' reports, without naming papers).
- `lib/claude/orientations/batch-e.ts`: the `regional-operations` text, as section 4 prescribes (terms unchanged).
- Kit (not changed; worked around): a ~400 ms guard against a double click on Continue landing on the next item's first answer would belong in `components/missions/work-layouts.tsx` (`TalkWork`), shared by every desk.
- `lib/claude/mission-experiences.ts` (2026-12-07): Devon's line says "Our Claude review helpers filed three reports" (the reports come from helpers, not Ana and Ben).
- Kit, not changed (2026-12-07 critiques): `proofFor` serves stale questions after fresh ones, so a day's questions can come from kinds not played (worked around with two questions per kind; a today-first tier belongs in `lib/shifts/engine.ts`); the guide popover should link to switch codes when the default guide is pre-December (`components/certcity.tsx`; today's default is already December); the 1.5 chip's lesson rule on the old guide comes from the shared crosswalk; `lib/claude/cases/debriefs.ts` regional-operations debrief still has fixed text ("You staffed the manual queue…") and jargon; mission title casing "the devon's night" and "Practiced" spelling come from shared title/progress code; the progress card's "1 of 3" needs a label; the glossary peek stays open on stale hover, and its --permission-mode text should say dontAsk lets reads run; a ~400 ms double-click guard on Continue.
