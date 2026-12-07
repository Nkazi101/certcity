# Mission briefs: the overview

Written 2026-11-29 from the 33 briefs in this folder, `lib/claude/blueprints.ts`, `lib/claude/december-blueprints.ts`, `research/ccdv-p-exam-guide.md`, `lib/claude/curriculum/city-guide.ts`, `lib/missions/lineup.ts`, `lib/scene/mission-rooms.ts` and the shared kit in `components/missions/`. Nothing in this file was checked in the browser. Section 5 says which facts I fetched again myself and which come from the briefs' own citations.

The briefs cover the 32 registered building missions plus the cutting table (archive-index). Three things are outside them:
- **service-envelope** (CCAR-P, "agree service targets"). The pack exists, but it isn't registered and nothing can reach it.
- **support-pilot**, the original CCAR-P first mission at the office. It is still live and is the study-guide home for December 1.2, 1.5, 2.1 and 4.6.
- **City Dispatch** (`dispatch-desk.tsx`), the CCAR-F first mission. It isn't a pack.

Nobody has audited any of the three.

How to read the codes: CCAO-F, CCDV-F and CCAR-P use the **December 7, 2026** guide codes below, crosswalked from each pack's v1.1 codes as the briefs propose. CCAR-F has only guide v1.1. CCDV-P has only guide v1.0 (November 2026).

---

## 1. Exam coverage

"Trained" means a stage-1 decision in the mission (the brief's proposed design) practises the skill. "Secondary" means it appears only in concept notes or exam items. "Home" is the mission that `city-guide.ts` sends a learner to from the December study guide.

**How placement works, and why the briefs' separate edits would break it.** `guideMissionId` returns the *first* mission whose list includes the code. `scripts/check-claude-content.cjs:408-415` fails if any December objective has no home. Listing an objective twice is harmless: the later listing does nothing.

Taken one at a time, the briefs' placement edits would leave December objectives with no home and fail the check:
- permit-intake drops 1.1 and 1.3.
- permit-hearing drops 4.1 and 6.1.
- archive-index drops 2.2.
- market-scales drops 2.6.
- control-audit drops 1.6 and 5.3.
- handover-binder drops 7.2 and 7.3.

The tables below give **one consolidated placement per track**. It keeps every objective homed, and it moves an objective only from a mission that doesn't train it to one that does. Apply it in one edit (batch 0). An asterisk (\*) marks a **home only**: no mission trains that objective yet, and the brief or the conversion should add a kind for it.

### CCAO-F (December guide, 21 objectives)

| Dec | Objective | Trained by | Proposed home |
|---|---|---|---|
| 1.1 | Construct a task prompt | market-bulletin | market-bulletin |
| 1.2 | Decompose and sequence work | market-bulletin, activity-kit | market-bulletin |
| 1.3 | Diagnose and revise prompts | notice-pilot, billing-audit, market-bulletin | school-notice-pilot |
| 2.1 | Evaluate output fitness | market-bulletin, notice-pilot | **market-bulletin** (was enrollment-replies) |
| 2.2 | Detect and verify unsupported content | enrollment-table, notice-pilot, market-bulletin | enrollment-replies |
| 2.3 | Choose review depth and escalation | enrollment-table, notice-pilot, billing-audit | enrollment-replies |
| 2.4 | Adapt output and select formats | market-bulletin, activity-kit, billing-audit | market-bulletin |
| 3.1 | Choose Claude capabilities | reference-project | library-desk |
| 3.2 | Select model tier and effort | activity-kit (the only effort route), billing-audit | **library-activity-kit** (was kitchen-billing-audit) |
| 3.3 | Manage context and memory | reference-project, activity-kit | library-desk |
| 4.1 | Complete a deliverable end to end | notice-pilot | school-notice-pilot |
| 4.2 | Delegate and redesign steps | applicant-protection, market-bulletin | community-policy |
| 4.3 | Design repeatable workflows | **none** | library-activity-kit\* (the kit is rebuilt every week; add a kind: a Project for the recurring task vs re-pasting the prompt vs a one-off chat) |
| 4.4 | Communicate capability and oversight | notice-pilot | school-notice-pilot |
| 5.1 | Configure a Project | reference-project | library-desk |
| 5.2 | Manage knowledge and connectors | reference-project | library-desk |
| 5.3 | Design persistent instructions | reference-project, billing-audit | **library-desk** (was library-activity-kit) |
| 5.4 | Diagnose configuration degradation | billing-audit (its core lesson), reference-project; market-bulletin exam item only | **kitchen-billing-audit** (was library-activity-kit) |
| 6.1 | Judge use-case appropriateness | applicant-protection | community-policy |
| 6.2 | Protect data in practice | applicant-protection, reference-project | community-policy |
| 6.3 | Apply policy, ethics and diligence | applicant-protection | community-policy |

Proposed `placements["associate-foundations"]`: enrollment-replies `2.2, 2.3`; market-bulletin `1.1, 1.2, 2.1, 2.4`; school-notice-pilot `1.3, 4.1, 4.4`; library-desk `3.1, 3.3, 5.1, 5.2, 5.3`; library-activity-kit `3.2, 4.3`; kitchen-billing-audit `5.4`; community-policy `4.2, 6.1, 6.2, 6.3`.

Untrained: **4.3**. Thin: December 2.2's bias half (enrollment-table left it out on purpose).

Added 2026-12-07 as secondary listings (homes unchanged, `guideMissionId` still returns the first mission): library-activity-kit also lists `1.2, 2.1, 2.4, 3.3`; CCAR-P public-permit-discovery also lists `1.5`; market-scale also lists `2.1, 4.1, 4.2` (its December crosswalk). permit-hearing's 5.1 and 5.4 were not added: public-permit-discovery comes before their home, community-controls, so listing them would move the home.

### CCDV-F (December guide, 24 objectives)

| Dec | Objective | Trained by | Proposed home |
|---|---|---|---|
| 1.1 | Select agent architecture and runtime | **none** | permit-agent\* (keep it there; add a kind where the acknowledgment step is fixed code in a workflow, not an agent's choice) |
| 1.2 | Construct agents and hooks | permit-intake; night-watch (secondary) | permit-agent |
| 1.3 | Diagnose agent patterns | catalog-forms; permit-intake (secondary) | **library-workers** (was permit-agent) |
| 2.1 | Apply Messages API mechanics | permit-intake, supplier-ledger, night-freight | **permit-agent** (was vendor-batch-api) |
| 2.2 | Evaluate application and surface boundaries | permit-intake | **permit-agent** (was library-workers) |
| 2.3 | Integrate configurations into delivery | release-yard | developer-release |
| 2.4 | Build resilient integrations | proof-stream, night-freight; catalog-forms, night-watch, permit-intake (secondary) | printworks-stream |
| 3.1 | Operate Claude Code | proof-stream | printworks-stream |
| 3.2 | Customize and distribute extensions | secondary only (catalog-forms' Skill kinds, proof-stream) | **library-workers**\* (was developer-release, which doesn't touch it) |
| 4.1 | Design evaluations | release-yard | developer-release |
| 4.2 | Diagnose failure modes | proof-stream | printworks-stream |
| 5.1 | Apply generation mechanics and model options | release-yard | **developer-release** (was vendor-batch-api) |
| 5.2 | Select a tier and plan releases | release-yard | developer-release |
| 5.3 | Diagnose and optimize cost | night-freight; release-yard (secondary) | vendor-batch-api |
| 6.1 | Manage long-running context | catalog-forms | library-workers |
| 6.2 | Revise prompts | night-freight | **vendor-batch-api** (was supplier-invoices) |
| 6.3 | Use structured output and defensive parsing | supplier-ledger | supplier-invoices |
| 6.4 | Ground answers and cite sources | secondary only (catalog-forms' finding kind) | library-workers\* |
| 7.1–7.3 | Untrusted instructions, guardrails, credentials | night-watch | repair-desk-safety |
| 8.1 | Design tools and response contracts | night-watch; catalog-forms, permit-intake (secondary) | **repair-desk-safety** (was permit-agent) |
| 8.2 | Develop and integrate MCP servers | catalog-forms; night-watch (part) | library-workers |
| 8.3 | Select a capability mechanism | catalog-forms | library-workers |

Proposed `placements["developer-foundations"]`: supplier-invoices `6.3`; permit-agent `1.1, 1.2, 2.1, 2.2`; printworks-stream `2.4, 3.1, 4.2`; vendor-batch-api `5.3, 6.2`; library-workers `1.3, 3.2, 6.1, 6.4, 8.2, 8.3`; repair-desk-safety `7.1, 7.2, 7.3, 8.1`; developer-release `2.3, 4.1, 5.1, 5.2`.

Untrained: **1.1**. Secondary only: **3.2, 6.4**. The stop_reason loop and the order rule (2.1) are exam items only, per permit-intake.

### CCAR-F (guide v1.1, 31 objectives, no December guide, no city-guide placements)

| v1.1 | Objective | Trained by |
|---|---|---|
| 1.1 | Run the agent loop | central-library |
| 1.2 | Coordinate specialist agents | archive-search (gaps: choosing which specialists, parallel calls, forks are exam-only) |
| 1.3 | Invoke workers with scoped context | archive-search |
| 1.4 | Enforce prerequisites and handoffs | room-booking |
| 1.5 | Intercept or transform tool calls with hooks | room-booking |
| 1.6 | Decompose complex work | migration-review |
| 1.7 | Resume or branch a session | migration-review (its stale-session branch needs the new kind) |
| 2.1 | Define clear tool boundaries | central-library |
| 2.2 | Return structured tool errors | **no pack mission** (City Dispatch is the likely home; not audited) |
| 2.3 | Scope tool access and select tools | repair-counter (tool_choice is exam-only) |
| 2.4 | Configure MCP integrations | repair-counter (tool descriptions and resources are exam-only) |
| 2.5 | Choose built-in tools | repair-counter |
| 3.1, 3.2, 3.3, 3.6 | Project instructions, commands and Skills, path rules, CI | printworks (multi-pass review, prior findings, `context: fork` are exam-only) |
| 3.4, 3.5 | Plan mode, refining by feedback | migration-review (3.5's interview pattern is left to the lesson) |
| 4.1, 4.6 | Review criteria, independent review passes | printworks |
| 4.2, 4.3, 4.4, 4.5 | Examples, schema, validate and repair, batch scheduling | market-close |
| 5.1, 5.5 | Preserve critical facts, calibrate human review | market-close |
| 5.2 | Resolve ambiguity and escalate | room-booking |
| 5.3 | Propagate worker errors | archive-search |
| 5.4 | Long codebase investigations | migration-review |
| 5.6 | Preserve source provenance | central-library |

Untrained by a pack mission: **2.2**.

### CCAR-P (December guide, 40 objectives)

| Dec | Objective | Trained by | Proposed home |
|---|---|---|---|
| 1.1 | Delegate work between Claude and people | permit-hearing (partly, through reversibility and accountability) | public-permit-discovery |
| 1.2 | Evaluate end-to-end architectures | support-pilot (original, not audited) | support-pilot |
| 1.3 | Select an architectural pattern | permit-hearing | public-permit-discovery |
| 1.4 | Decompose orchestrator and subagent work | handover-binder | **regional-operations** (was tenant-tools, which doesn't train it) |
| 1.5 | Choose by business value | permit-hearing | support-pilot (listed first) |
| 1.6 | Select deployment surface and runtime | **none** | **public-permit-discovery**\* (was community-controls; a pilot-design kind fits: a Project for staff vs an API app for the public) |
| 2.1 | Select a model tier | market-scales, eval-glassware | support-pilot |
| 2.2 | Diagnose and revise system prompts | **none** (handover-binder's diagnosis kind comes closest) | **regional-operations**\* (was library-retrieval-architecture) |
| 2.3 | Choose prompting techniques | **none** | professional-eval-gate\* |
| 2.4 | Compose context within a token budget | market-scales | market-scale |
| 2.5 | Place cache breakpoints and package reuse | market-scales (the Skills-packaging half is untrained) | market-scale |
| 2.6 | Choose reasoning effort and context lifecycle | **none** | market-scale\* |
| 3.1, 3.2 | Least-privilege tools; authentication and authorization | tenant-keys (3.2's token audience and passthrough half is untrained) | tenant-tools |
| 3.3, 3.5 | Binding constraint; retrieval architecture | archive-index | library-retrieval-architecture |
| 3.4 | Identify instrumentation gaps | archive-index, eval-glassware | library-retrieval-architecture |
| 3.6, 3.7 | Connection mechanism; progressive discovery | tenant-keys | tenant-tools (3.6 was at market-scale, which doesn't train it) |
| 3.8 | Specify reliability controls | control-audit, handover-binder | **community-controls** (was regional-operations) |
| 4.1 | Find evaluation coverage gaps | eval-glassware, market-scales | **professional-eval-gate** (was public-permit-discovery) |
| 4.2 | Derive evaluations from business processes | eval-glassware, permit-hearing | public-permit-discovery |
| 4.3, 4.4 | Model judges; experiments | eval-glassware (4.4 partly: offline trials vs a live canary) | professional-eval-gate |
| 4.5 | Isolate root causes from traces | archive-index, handover-binder | library-retrieval-architecture |
| 4.6 | Optimize cost and latency | market-scales | support-pilot (listed first) |
| 4.7 | Plan model-version migration | **none** | professional-eval-gate\* (the glassware story already swaps the model before the gate) |
| 5.1 | Place guardrails | control-audit, permit-hearing | community-controls |
| 5.2 | Control untrusted instruction risk | tenant-keys, control-audit | tenant-tools (listed before community-controls) |
| 5.3 | Rank production risks | **none** (control-audit says so) | community-controls\* |
| 5.4 | Place human checkpoints | control-audit, permit-hearing, eval-glassware | community-controls |
| 5.5 | Design compliance controls | control-audit | community-controls |
| 5.6 | Identify and mitigate bias | eval-glassware (evaluation design only) | professional-eval-gate |
| 6.1 | Identify unsupported SLA commitments | **none** (service-envelope would, if registered) | public-permit-discovery\* (keep it there: a sponsor who promises "answers in two minutes" fits the hearing) |
| 6.2 | Evaluate architecture decision records | permit-hearing | **public-permit-discovery** (was regional-operations) |
| 6.3 | Complete operational handoff | handover-binder | regional-operations |
| 7.1 | Package and distribute Claude Code workflows | handover-binder | regional-operations |
| 7.2 | Configure Agent SDK and Claude Code | **none** | regional-operations\* |
| 7.3 | Retain accountability for generated code | **none** | regional-operations\* |

Proposed `placements["architect-professional"]` (order unchanged): support-pilot `1.2, 1.5, 2.1, 4.6`; public-permit-discovery `1.1, 1.3, 1.6, 4.2, 6.1, 6.2`; library-retrieval-architecture `3.3, 3.4, 3.5, 4.5`; professional-eval-gate `2.3, 4.1, 4.3, 4.4, 4.7, 5.6`; market-scale `2.4, 2.5, 2.6`; tenant-tools `3.1, 3.2, 3.6, 3.7, 5.2`; community-controls `3.8, 5.1, 5.3, 5.4, 5.5`; regional-operations `1.4, 2.2, 6.3, 7.1, 7.2, 7.3`.

Untrained: **1.6, 2.2, 2.3, 2.6, 4.7, 5.3, 6.1, 7.2, 7.3** (9 of 40). In December items that's roughly a quarter of the exam with no mission. Domain 7 (8%) and the prompting half of Domain 2 (13%) are the biggest holes. CCAR-P is the track most worth a new mission or a new kind on an existing one. Two cheap options:
- Register service-envelope for 6.1.
- Give eval-glassware a "the model is changing next month" kind for 4.7 and 2.3.

### CCDV-P (guide v1.0, 25 objectives, no December guide)

| Objective | Trained by | Strand not trained |
|---|---|---|
| 1.1–1.4 | arena-engine | supervisor design, approval flows, model-version change for durable state |
| 2.1, 2.2 | stadium-breakers | cross-platform parity (proof item only) |
| 2.3, 2.4 | arena-engine | MCP and tool versioning, citation and uncertainty declaration |
| 3.1–3.3, 4.1, 4.2 | theatre-seats | none named |
| 5.1–5.3, 6.1, 6.2 | plaza-race | inter-rater reliability, contamination, CI gate wiring, cost forecasting, per-tenant budgets; parallel tools is exam-only |
| 7.1–7.3, 8.1–8.4 | fleet-console | none named |

Every objective has a mission. arena-engine carries six objectives, about 30% of scored items, with one strand each. It is the thinnest per objective.

---

## 2. Missions ranked by value to an exam-taker

The value is the exam weight the mission trains, times how much it beats a practice question (a consequence you can see, a decision that's really either way), less the risk of teaching something wrong today. Each learner sits one exam, so the ranking is per track. Verdicts are the briefs' own; "ok" means strong only after conversion.

### CCAO-F
1. **enrollment-table** (strong; 2.2, 2.3; Domain 2, 20%). The track's first mission. Laying a reply on the cited paper makes "unsupported" visible, and over-escalating has a cost.
2. **applicant-protection** (ok; 4.2, 6.1–6.3; all of Domain 6, 17%). Its traps run both ways: blacking out everything empties the packet, and a rubber-stamp review fails. It needs the bank rebalanced off key "b" (exam answers cluster on one letter).
3. **reference-project** (ok; 3.1, 3.3, 5.1–5.4, 6.2; Domain 5 and half of Domain 3). Most coverage per hour. **It teaches a false connector lesson today** (a folder scope that doesn't exist), which section 5 says to fix first.
4. **notice-pilot** (ok; 1.3, 2.1–2.3, 4.1, 4.4). The only home for 4.1 and 4.4.
5. **market-bulletin** (ok; eight objectives across Domains 1, 2 and 4). Broad. Its old one-pass model taught that Claude ignores explicit rules.
6. **billing-audit** (ok; 5.4 plus 1.3, 2.3, 2.4, 3.2, 5.3). The best "diagnose a drifted setup" lesson. Today its stage 1 contradicts itself, and its card shows a false "model rule".
7. **activity-kit** (ok; 1.2, 2.4, 3.2, 3.3). **Weakest today.** It teaches allergy notes as fast-tier work, and it scores catalog lists that drop an approved program as correct. Worth the time only with those fixes and the new effort route, which makes it the one place 3.2 (tier *and* effort) is practised. Its 4.3 kind (section 1) would give it a reason no other mission covers.

### CCDV-F
1. **permit-intake** (strong; 2.1, 1.2, 2.2; Domain 2 at 20% plus Domain 1). It covers the heaviest API mechanics, and over-gating is punished.
2. **night-watch** (strong, converted; 7.1–7.3 and 8.1, about 12%). What's missing: the crosswalk, exam items of real length, and residents who act.
3. **release-yard** (strong; 2.3, 4.1, 5.1, 5.2). Its stage-2 trap (an average gate passes Tuesday and fails release day) is exactly what one question can't show.
4. **supplier-ledger** (ok; 6.3, 2.1). The track's first mission. Today the answer key depends on paper the importer can't see. Converted, it is the track's strongest first impression.
5. **catalog-forms** (ok; 1.3, 6.1, 8.2, 8.3). It teaches MCP primitives wrongly in places (11 fact errors), and its answers can be read off the card today.
6. **proof-stream** (ok; Dec 2.4, 4.2, 3.1). It is the guide's own Sample 1. It needs the raw-headline kit prop.
7. **night-freight** (ok; 2.1, 2.4, 5.3, 6.2). It has the most fact errors of the developer missions (14). It is worth the time once it is batch-only (done in the brief) and its cost model is real (`Outcome.cents`).

### CCAR-F
1. **archive-search** (strong; 1.2, 1.3, 5.3). The guide's Multi-Agent Research scenario. A ward written up as "no records" that nobody searched is the lesson in one picture.
2. **printworks** (ok; six objectives, Domain 3 at 20%). It shows where an instruction reaches. Today CLAUDE.md is the answer far too often, and `--allowedTools` is taught backwards.
3. **market-close** (ok; six objectives in Domains 4 and 5; the guide's Structured Data Extraction scenario). **Weak today:** the longest option is always right, the speaker leaks the answer, the batch prices and timing are wrong, and stage 2 repeats stage 1.
4. **migration-review** (ok; 1.6, 1.7, 3.4, 3.5, 5.4). Cost on a timeline makes "rework pushes the lane" concrete.
5. **room-booking** (ok; 1.4, 1.5, 5.2). Checking at the point of action, shown as a physical gate.
6. **central-library** (ok; 1.1, 2.1, 5.6). The agent loop in its plainest form. Revision 2 made every photo turn a real decision.
7. **repair-counter** (ok; 2.3, 2.4, 2.5, the only home for all three). Its claims were false until the recast to a subagent `tools` list. Worth the time only with that recast and the corrected Glob and `Bash(*)` facts.

### CCAR-P
1. **eval-glassware** (ok; 4.1–4.4, 5.6, plus 3.4, 5.4, 2.1). The broadest. A blended score stays green while one slice falls.
2. **tenant-keys** (ok; 3.1, 3.2, 3.6, 3.7, 5.2; Domain 3 at 21%, the heaviest). Revision 2's counter-cases make the strict answer wrong sometimes.
3. **archive-index** (strong, converted; 3.3–3.5, 4.5). Finishing it means the mixed kind, the Approach page and five exam items.
4. **control-audit** (ok; 5.1, 5.2, 5.4, 5.5, 3.8). Today the "where" question is a lookup, and a few facts are wrong (`isError: unavailable`).
5. **permit-hearing** (ok; 1.3, 1.5, 4.2, 5.1, 5.4, 6.2). The sponsor's draft beside the learner's is a strong ending. The rollout map may sit under the box at 1440×900.
6. **market-scales** (ok; 2.1, 2.4, 2.5, 4.1, 4.6). **Weak today:** the bill is computed backwards (the faulty build looks cheaper), and it has 13 fact errors. Worth the time only once `weigh()` drives the bill.
7. **handover-binder** (ok, converted; 1.4, 3.8, 4.5, 6.3, 7.1). Stage 3 confirms at scale and teaches nothing new. Its exam bridge is written but not built.

### CCDV-P
1. **theatre-seats** (ok; Domains 3 and 4, 22%). A quality regression with no API errors, found by a slice and a controlled replay.
2. **fleet-console** (ok; Domains 7 and 8, 21%). Three of nine kinds punish "always pick the strongest control".
3. **plaza-race** (ok; Domains 5 and 6, 20%). Yes is right on only 2 of 9 kinds (a structural limit). Its spend model wrongly makes streaming save money.
4. **stadium-breakers** (ok; 2.1, 2.2). The guide's sample question 1, made playable. **Today it teaches a wrong refusal lesson and a wrong context-window lesson**, and its stage 1 is a seven-switch lookup with the answer on the card.
5. **arena-engine** (ok; 1.1–1.4, 2.3, 2.4, about 30% of weight). The most weight and the thinnest per objective. Today stage 1 is a valve lookup and stage 2 repeats it.

### The weak ones, and what would make them worth the time
| Mission | Why it's weak today | What makes it worth the time |
|---|---|---|
| activity-kit | Harmful lessons (allergy notes as routine; partial lists marked right); seven moves on every piece | §1 #4–#6 of its brief, plus a 4.3 kind |
| market-scales | Bill computed backwards; seven places on every item; one 315-word stage-2 form | Bill from `weigh()`; RoomChoices; one card line per page |
| stadium-breakers | Wrong refusal and context-window lessons; answer named on the card | Classify-then-act answers (the generic retry is always offered); the per-model rate-limit fix |
| arena-engine | Stage 1 is a valve lookup, stage 2 repeats it | Look-alike pairs told apart only by the worker's log; six one-setting pages |
| repair-counter | Its board claimed `permissions.allow` semantics that are false | The `tools`-list recast; three answers per item from real misconceptions |
| market-close | Longest option is always the answer; wrong batch numbers | Shared slip question with three 6-word answers; deadline-driven live vs batch |
| night-freight | 14 fact errors; ledger kinds duplicated supplier-ledger | Batch-only scope (done in the brief); `Outcome.cents`; 10 MB image limit |
| handover-binder | Stage 3 is confirmation at scale | A stage-3 prediction that can be wrong (e.g. which binder page Devon needs first) |

---

## 3. Shared-kit needs, de-duplicated

Every one is backward compatible. Ordered by how many missions need it.

| # | What | Missions | Proposed API |
|---|---|---|---|
| K1 | **Room registry that carries residents and camera.** `keyed()` drops residents, focus, zoom and drivesResidents. Seven CCAR-F rooms (night, map, crib, wall, shelf, lanes, pipeline) are wired straight into `mission-interior.ts` | archive-search, migration-review, repair-counter, printworks, market-close, central-library, room-booking, arena-engine, market-bulletin (nearly every brief touches `mission-rooms.ts`) | `keyed<T>(key, build)` passes `residents` through and forwards the built room's `focus`, `zoom`, `drivesResidents` and `staging`. Register the seven rooms as `MissionRoomBuilder`s and delete their branches (and the `mission-interior.ts:485` focus fallback). `MissionRoom.staging: () => string \| readonly string[] \| null` (enrollment-table stages Jordan while Felicia stays) |
| K2 | **Scene types out of `room-reactions.ts`.** Six briefs add fields to MapScene, CribScene, ShelfScene, NightScene, LanesScene and the pipeline scene in that one file | archive-search, market-close, migration-review, printworks, repair-counter, room-booking | Move each scene type into its room file, as `EditionsScene` and `EngineScene` already are, and keep `RoomReaction` as `Record<shape, unknown>`. After that, each mission edits only its own room |
| K3 | **RoomChoices: one label per place** | control-audit, printworks, room-booking | Render one room label per distinct `place.name`. Light it while any choice that shares it is hovered or focused. When every choice shares one place, show that label once. No prop change |
| K4 | **Multi-response exam items** ("Choose two.") | billing-audit (q-select-two), arena-engine and fleet-console (both dropped theirs for lack of it); CCDV-P items "state how many responses to select" | `ProofQuestion.correct: string \| readonly string[]` and `select?: number` in `lib/shifts/engine.ts`; checkboxes in the proof UI; all-or-nothing scoring; a rationale per option. Reuse the scoring in `lib/exam-practice.ts` |
| K5 | **Day words and spend** | market-scales ("for March"), billing-audit ("for the month"), reference-project and market-bulletin (no spend: claude.ai is priced per seat), activity-kit and market-bulletin (goal label) | `dayLines`, `limitGuesses` and `closestLimit` take `words?: { period?: string; budget?: string; spend?: string \| false }` (false drops spend lines). `pack.day.allGoal?: string` and `pack.day.spend?: false` are read by `goalLabels` in `lib/missions/kit.ts` |
| K6 | **TalkPlan fixes** | enrollment-table, supplier-ledger, night-freight, release-yard, permit-intake, night-watch, fleet-console | (a) Blank detection `!picked && !custom` becomes `!picked`, so multi-row custom pages wait for every row. (b) `start?: number`, so pre-filled pages don't skip page 1. (c) `opening?: { lines: RunLine[]; issues: PlanIssue[] }` for a first-visit "run the old setup" result. (d) Option `code?: string`, rendered as a mono line (`.optionCode`). (e) `PlanSetting.sample` accepts an array. (f) `today?: T \| readonly T[]` on `Choices` and `Toggles` for the old-setup chip |
| K7 | **Per-item story hooks** | catalog-forms, permit-intake (inRoom); plaza-race (watch); theatre-seats (resultExtra) | `HandStory.inRoom: boolean \| ((item) => boolean)`; `HandStory.watch: string \| ((item, route) => string)`; `HandStory.resultExtra?: (item, route, correct) => ReactNode`, passed through `WorkModel.review.extra` and rendered under the result |
| K8 | **Evidence formats in `Slip`** | proof-stream (SSE frames); fleet-console and arena-engine (logs, optional); central-library (thread board) | `WorkModel.item.raw?: boolean` (mono, `white-space: pre-wrap`, `overflow-wrap: anywhere`). `WorkModel.item.body?: ReactNode`, rendered after the headline and hidden in `[data-review]` |
| K9 | **Per-item cost** | night-freight, tenant-keys | `Outcome.cents?: number`. `runDay` adds `result.cents ?? 0` to spend |
| K10 | **Concept-level December crosswalk** | eval-glassware (old 4.2 splits into Dec 4.2, 4.3 and 4.4) | `SkillCopy.decemberByConcept?: Record<string, string>`, checked before `december`. Separately, **every** CCAO-F, CCDV-F and CCAR-P desk must pass `SkillCopy.december`, or `skillKit` drops the lesson links. Almost every brief calls this a must |
| K11 | **Proof-overlap check** | fleet-console (several briefs found proof items copied from the practice bank) | `scripts/check-proof-overlap.cjs`: fail when a pack proof prompt shares a 12-word run with the practice banks, follow-ups or assessment forms. Run it over every pack |
| K12 | Backtick code in answers | handover-binder (noted, not needed) | `Glossed` in `work-layouts.tsx` renders `` `x` `` as `<code>` |

Not kit, but files several missions write to: `lib/claude/curriculum/city-guide.ts`, `lib/claude/orientations/batch-a…f.ts` (most describe retired workbenches), `lib/claude/mission-experiences.ts`, `lib/glossary/claude.ts`, `lib/glossary/claude-lessons.ts`, `lib/scene/portrait-looks.ts` and `lib/claude/lessons/*`. Section 4 gives them to one integrator per batch.

---

## 4. Conversion order

**Why this order.** Parallel sessions share one checkout. The conflicts come from the shared files above, not from the missions, because each mission's pack, logic, desk, room and check script are its own. So:
1. **Batch 0, one session, serial.** K1 to K12, the consolidated placements from section 1 (one edit to `city-guide.ts`, then run `node scripts/check-claude-content.cjs`), and the cross-mission fact sweep in section 5 for shared content files only (glossary, lessons, orientations).
2. **Batch 0b, one session.** Patch only the harmful wrong facts in pack copy, because learners meet them today and full conversions take weeks: activity-kit allergy notes and partial lists; reference-project's connector folder scope and per-chat cents; stadium-breakers' refusal, context-window and rate-limit lessons; billing-audit's model rule; market-scales' backwards bill; control-audit's `isError: unavailable`; printworks' `--allowedTools`; repair-counter's `Bash(*)` and allow list; market-close and plaza-race batch timing; proof-stream's "personal settings"; fleet-console's repository telemetry. The conversions will overwrite these lines later, so there's no conflict.
3. **Batches 1 to 7, up to five parallel sessions each.** One mission per track where possible, so every exam's learners see progress. In these, a mission session touches only its own files. It writes the lines it needs in the shared content files into a "Shared edits" list at the end of its brief. The batch's integrator applies them, runs every `scripts/check-*.cjs`, and commits per mission with explicit paths. Each mission is played at 1440×900 before its batch closes.

| Batch | CCAO-F | CCDV-F | CCAR-F | CCAR-P | CCDV-P | Kit it relies on |
|---|---|---|---|---|---|---|
| 1 | enrollment-table (first mission) | supplier-ledger (first mission) | archive-search | eval-glassware | theatre-seats | K1, K2, K6a/b, K7, K10 |
| 2 | applicant-protection | permit-intake | printworks | tenant-keys | fleet-console | K3, K6, K7, K9 |
| 3 | reference-project | release-yard | market-close | control-audit | plaza-race | K3, K5, K6d, K7 |
| 4 | notice-pilot | night-watch (finish: crosswalk, exam bridge, residents) | migration-review | archive-index (finish: mixed kind, Approach page) | stadium-breakers | K1, K2, K6f |
| 5 | market-bulletin | catalog-forms | room-booking | permit-hearing | arena-engine | K1, K3, K5, K7 |
| 6 | billing-audit | proof-stream | central-library | market-scales, handover-binder (finish) | | K4, K5, K8 |
| 7 | activity-kit | night-freight | repair-counter | | | K1, K2, K5, K9 |

None of these pairs share a room, desk, pack or logic file. The missions in one building use different shapes: night-watch and repair-counter; market-bulletin and night-freight; room-booking and applicant-protection; enrollment-table and notice-pilot.

**Decisions to settle before each batch, one at a time:**
- Batch 1: whether theatre-seats gets `resultExtra` (K7). If not, drop its free slicer from stage 1.
- Batch 6: whether billing-audit gets "Choose two" (K4).
- Later: whether to register service-envelope (it would take CCAR-P 6.1).

---

## 5. Cross-mission fact errors worth one sweep

The briefs record 318 fact findings in all, from 6 (activity-kit) to 15 (archive-index). These recur across missions or sit in shared files, so one sweep fixes them everywhere. **V** means I re-fetched the source this session. The rest are the briefs' own verdicts, with their URLs.

1. **The MCP spec version.** **V** Current is **2026-07-28** (https://modelcontextprotocol.io/specification/latest links schema 2026-07-28). The repo's lessons and `lib/claude/items.ts` already cite it. Four briefs don't:
   - catalog-forms, control-audit and night-watch cite 2025-11-25.
   - stadium-breakers cites 2025-06-18.
   - control-audit's proposed "MCP links to 2025-11-25" edit would be a **regression**. Don't apply it.

   What 2026-07-28 says (https://modelcontextprotocol.io/specification/2026-07-28/server/tools):
   - `isError` is a boolean on tool execution errors; unknown tools and malformed requests are protocol errors. control-audit's `isError: unavailable` is wrong.
   - The tool list "MUST NOT vary per-connection" but "MAY vary by the authorization presented on the request" (this supports tenant-keys).
   - "MCP has no protocol-level session." Re-check any copy about MCP sessions against this.
2. **Message Batches timing.** **V** "most batches completing within 1 hour. You can access batch results when all messages have completed or after 24 hours, whichever comes first. Batches expire if processing does not complete within 24 hours"; "reducing costs by 50 percent" (https://platform.claude.com/docs/en/build-with-claude/batch-processing). Wrong in the repo today:
   - plaza-race: "up to an hour" (`lib/missions/packs/plaza-race.ts:97, 351, 375`; `race-room.ts:363`).
   - market-close: "back by 7 a.m." and 60% off (`packs/market-close.ts:53, 223`; `lib/missions/market-lanes.ts:19, 61`; `mission-experiences.ts:88`).
   - night-freight: "the whole batch was refused" for `stream`. Unsupported parameters fail that one request's validation, not the batch.

   Results come back in any order; match them by `custom_id`. Batch cache hits are best-effort ("30 percent to 98 percent", per night-freight's citation of the same page).
3. **Sampling parameters.** **V** "In `2026-10-21`, a request that sends `temperature`, `top_p`, or `top_k` returns a 400 error, even at the parameter's default value"; "Models that already accept only the defaults, such as Claude 4.7 and later models, sample as before" (https://platform.claude.com/docs/en/api/migration-2026-10-21). Temperature 0 was never fully deterministic. This affects release-yard, eval-glassware and theatre-seats (replay several times). Sweep:
   - the glossary `temperature` entry (`lib/glossary/claude.ts:22`, "Lower is more consistent"), which has no current-model caveat;
   - `lib/claude/cases/developer.ts:440` ("fixes … temperature").
4. **Prompt caching prices.** **V** Reads cost 0.1× base input in general, **0.05× on Opus 5.5 and Sonnet 5.5**, and 0.025× on Fable and Mythos 5.1 and 5.2. Writes cost 1.25× (5-minute) or 2× (1-hour). The minimum cacheable prompt is 512 tokens on the 5.5 models and 1,024 to 4,096 on older ones. Shorter prompts are processed uncached and no error is returned (https://platform.claude.com/docs/en/build-with-claude/prompt-caching). Never quote one multiplier as universal (market-scales, night-freight, plaza-race). The Messages API's `usage.input_tokens` *excludes* cache tokens, while OpenTelemetry's `gen_ai.usage.input_tokens` includes them (theatre-seats).
5. **Allow lists approve; they don't restrict.** `--allowedTools`, `permissions.allow` and the SDK's `allowedTools` auto-approve the tools they list. Listed tools run without asking, and tools not listed are still available. To take tools away, use `--tools` (built-in tools only), `--disallowedTools`, deny rules, or a subagent's `tools` field. `Bash(*)` equals `Bash`, and read-only tools need no approval (https://code.claude.com/docs/en/cli-reference, https://code.claude.com/docs/en/permissions). Wrong in printworks, repair-counter, archive-search (its blueprint 1.3 text) and the glossary `allowed-tools` entry (`lib/glossary/claude.ts:67`). night-watch's "anything else is refused" holds only in `-p` Manual mode.
6. **Hooks** (https://code.claude.com/docs/en/hooks, hooks-guide; SDK hooks):
   - A command hook blocks a PreToolUse call with exit 2. Agent SDK callbacks use `permissionDecision: "deny"` plus a reason, and an SDK app should lead with that form (room-booking).
   - Other non-zero exits don't block, unless `onFailure: "block"` is set on newer versions.
   - SessionStart can't be blocked (fleet-console).
   - Matchers are unanchored regexes: `Edit.*` also matches NotebookEdit.
   - A Bash command bypasses a `Write|Edit` matcher.
   - PostToolUse runs after the change.
7. **Skills, CLAUDE.md and settings** (https://code.claude.com/docs/en/skills, /memory, /settings, /monitoring-usage):
   - By default Claude may start a Skill itself when it fits; manual-only is an option (printworks).
   - Precedence is enterprise, then personal, then project (handover-binder).
   - `allowed-tools` in a Skill pre-approves tools for that turn.
   - Standing instructions live in CLAUDE.md or rules files, never in `settings.json` (proof-stream).
   - `CLAUDE.local.md` isn't gitignored automatically.
   - Path rules load when a matching file is read or edited, then stay.
   - Repository `.claude/settings.json` OTEL exporter variables are ignored (fleet-console).
8. **claude.ai memory, Projects and connectors** (support.claude.com articles 11817273, 9517075, 9519189 as cited):
   - Memory and chat search are on by default on paid plans, so "a new chat knows nothing" holds only across accounts. Scope it, or point to Project knowledge (activity-kit, reference-project, billing-audit).
   - A connector reaches whatever its connected account can open. There is no folder-level scope (reference-project, applicant-protection).
   - Team plans are priced per seat with per-member usage limits, so remove per-chat or per-read cents (reference-project, billing-audit, market-bulletin).
   - The model picker is not a Project instruction line (billing-audit).
9. **Effort is not thinking.** They are separate controls; effort affects all tokens, and lower effort doesn't simply mean shorter replies (https://platform.claude.com/docs/en/build-with-claude/effort; activity-kit, plaza-race).
10. **Stop reasons, context and refusals** (handling-stop-reasons, context-windows, refusals-and-fallback, structured-outputs pages):
    - A refusal can succeed on another Claude model, not on the same one.
    - `model_context_window_exceeded` was mis-explained.
    - On Claude 4.5 and newer, input plus `max_tokens` above the window is accepted, so "more output room leaves less for the thread" is wrong (stadium-breakers).
    - `stop_reason` is on the response, not inside Claude's JSON (supplier-ledger).
    - Structured outputs guarantee the schema "in most cases"; refusals and `max_tokens` are the exceptions. Numeric and cross-field constraints aren't supported (market-close), and SDK helpers strip them into descriptions (supplier-ledger).
11. **Rate limits are per model.** A backup model has its own row of limits (https://platform.claude.com/docs/en/api/rate-limits; stadium-breakers).
12. **Forced `tool_choice`.** It returns 400 on Opus 5.5, Sonnet 5.5 and Fable and Mythos 5.1 and 5.2, and fails with manual extended thinking on any model. No copy may present it as a guaranteed tool call (room-booking, market-close, repair-counter; `lib/glossary/claude-lessons.ts:743-744`).
13. **Subagents** (https://code.claude.com/docs/en/sub-agents, Agent SDK subagents and sessions):
    - "Subagents never talk to each other directly" (`lib/glossary/claude-lessons.ts:712`, `lib/claude/lessons/architect-foundations.ts:116`) is outdated as a platform fact, because subagents with `SendMessage` can message each other. Keep the hub-and-spoke rule as a *design choice*.
    - A named subagent doesn't see the parent's conversation; a fork does.
    - Forking branches the conversation, not the filesystem (migration-review).
    - New worktrees branch from the remote default branch.
14. **Model IDs.** No `claude-sonnet` alias exists, and IDs from the 4.6 generation on are dateless. Learner copy shouldn't name versions that will change (release-yard, activity-kit).
15. **Image limit.** 10 MB base64 per image on the Claude API (5 MB on Bedrock), per https://platform.claude.com/docs/en/build-with-claude/vision (night-freight, stadium-breakers).
16. **Orientation files are stale.** `lib/claude/orientations/batch-a…e.ts` still describe retired workbenches, and `batch-b.ts:12` contains an `"[object Object]"` term (room-booking, migration-review, supplier-ledger, control-audit, activity-kit). Rewrite each one with its mission.
17. **Statistics on small samples.** By nearest rank, a p95 over fewer than 20 values is the maximum (archive-index's meters). Percentages must come from one `pct()` with consistent rounding (applicant-protection).
18. **Objective tags.** A wrong or stale code shows the wrong skill strip and lesson link: handover-binder's file header, eval-glassware's stale tags, market-scales' 2.3 really being 4.2. Fix them together with the December crosswalk (K10) and the section 1 placements.
19. **Artifacts and who can revise them** (decided 2026-12-07; **V**, all fetched this day). The course had two teachings: "an editable Artifact" for anything staff revise (the 2.4/3.1 lessons, `associate.ts` `reusable-checklist`, `associate-practice.ts` 2.4 and 3.1, `skill-notes.ts`) and, in activity-kit, "an Artifact is a poor fit for a kit several staff revise" (its brief: "Artifacts are personal; shared ones are view/remix"). Neither is right as stated:
    - "In an artifact made from a template, edit directly: type in a doc, edit a slide, or move elements on a design canvas"; other artifacts change when you "Ask Claude to change the artifact"; "Artifacts start private to you"; Docs "export to Word, PDF, Markdown, and Google Docs" (https://support.claude.com/en/articles/9487310).
    - Sharing has three access levels, Viewer, Commenter and Editor ("Everything in Commenter, plus make changes"); Team and Enterprise share with chosen people in the organization at a chosen level; email invitations (beta, paid plans) also offer Editor. Docs and sheets shared by link open only for signed-in people, who "can only view them"; outside invitees "can duplicate most artifacts into their own organization", and signed-in Free, Pro, Max and Ultra users can copy a published chat artifact, so a copy is a separate version, not shared editing (https://support.claude.com/en/articles/9547008). Legacy artifacts are those "made in a chat before September 16, 2026"; they can still be published and shared, but no new ones can be made (https://support.claude.com/en/articles/9487310).
    - A Claude doc "is saved in the Artifacts tab"; "People with edit access can work on the same doc at the same time as you and Claude", and edits "appear right away for everyone who has the doc open" (https://support.claude.com/en/articles/16923645).
    - The CCAO-F December guide lists Artifacts among the capabilities to choose and artifacts among output formats (2.4, 3.1); none of its three sample questions is about Artifacts, so no official sample treats either answer as a distractor.

    **The teaching now everywhere:** an Artifact is the right deliverable for substantial, standalone work. When other people will revise it themselves, make it a **doc** (an Artifact from the Docs template) and share it with them as **editors**, or hand over a Word file. An Artifact Claude builds in chat without a template changes only when someone asks Claude, and a view-only share or a PDF can't be revised. Applied in `associate.ts` (`reusable-checklist` key "A doc Artifact both colleagues can edit"; `handoff-context` memory rationale), `curriculum/associate-practice.ts` (2.4, 3.1), `lessons/associate-foundations.ts` (2.4 table and help-center paragraph, 3.1 table; new sources), `skill-notes.ts`, `role-missions.ts` (activity-kit 2.6 station), `cases/debriefs.ts` (activity-kit) and `missions/packs/activity-kit.ts` (the locked-plan note and two proof rationales now say "built in chat, not as a doc" instead of implying no Artifact can be edited by others). Also applied in `cases/associate.ts` (library-activity-kit term, kit answer and explanation), `assessment/associate.ts` (clinic-format, theatre-export, theatre-find), `assessment/december-cases.ts` (newsroom-calc) and `assessment/retest-associate.ts` (water-output, assoc-dec-formats); keys unchanged.
