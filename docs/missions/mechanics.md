# Building missions: one mechanic per building

Every building mission in CertCity runs the same three-stage arc, and every building plays it differently. This file records why: the evidence the design rests on, the test each mechanic has to pass, and the mechanic chosen for each of the 32 missions with its reasoning.

## What the research says, and what it means here

| Finding | Source | What it means for a mission |
|---|---|---|
| Games teach better when the learning content *is* the core mechanic ("intrinsic integration"). In Zombie Division, children who played the intrinsically integrated version learned more and played longer than those on the same game with the maths bolted on. | Habgood & Ainsworth (2011), *Journal of the Learning Sciences* 20(2) | The thing the learner manipulates must be the thing the exam asks about: a hook is a gate a booking can't pass, a tool permission is a tag on a pegboard, a fresh chat is a librarian who only has the Project binder. A mechanic that dresses an unrelated choice in a costume fails this test. |
| Serious games beat conventional instruction on learning (d = 0.29) and retention (d = 0.36). | Wouters, van Nimwegen, van Oostendorp & van der Spek (2013), *Journal of Educational Psychology* 105(2) | Worth building, and the gain is modest: the game has to be paired with the practice questions and debrief, not replace them. |
| Games beat non-game conditions (g = 0.33), and **design matters more than the medium**: enhanced designs added g = 0.34; simple visuals did at least as well as rich ones; repeated sessions mattered. | Clark, Tanner-Smith & Killingsworth (2016), *Review of Educational Research* 86(1) | Spend effort on the decision design, not polish. Keep the daily return (the shift engine's spaced schedule). |
| Simulations are among the most effective ways to learn complex skills in higher education (g = 0.85), and scaffolding helps at each phase. | Chernikova et al. (2020), *Review of Educational Research* 90(4) | The big day is a simulation of the learner's own setup under load; the "why" notes on every miss are the scaffold. |
| Problem solving before instruction ("productive failure") beats instruction first for learners with some prior knowledge. | Sinha & Kapur (2021), *Review of Educational Research* 91(5) | Stage 1 asks for a decision before any explanation; the teaching note arrives with the consequence. |
| Fading worked examples into independent problem solving supports transfer. | Renkl & Atkinson (2003); Renkl, Atkinson, Maier & Staley (2002) | Stage 1 (one item at a time, consequence explained) → stage 2 (write the general rule once) → stage 3 (the rule works a day you only watch). |
| Interleaving problem kinds trains *choosing* the strategy, not just executing it; varied practice transfers better though it feels harder. | Rohrer, Dedrick & Burgess (2014); Rohrer et al. (2020); Shea & Morgan (1979) | Kinds of situation arrive mixed within a day, and the same skill appears in different representations across buildings. Exam questions are "choose the approach" questions, so the choice is the skill. |
| Learning transfers best when practice processing matches test processing (transfer-appropriate processing). | Morris, Bransford & Franks (1977) | Every mechanic decision maps one-to-one onto a route the pack judges, and each day ends with optional exam-style questions on the same situations. |
| Extraneous load competes with learning. | Sweller (1988) and cognitive load theory since | Orient before the task; keep words before the first action low; one new verb per building, learned in stage 1 and reused in 2 and 3. |
| A service is run on targets agreed in advance with the people who depend on it: an indicator that is actually measured (the 95th-percentile latency of every request, not the mean, which hides the slow tail), an objective on it, and an error budget whose exhaustion triggers a pre-agreed response such as freezing or rolling back change. Feedback improves a system only when a named owner watches the signal on a cadence and acts on it. | Beyer, Jones, Petoff & Murphy (eds., 2016), *Site Reliability Engineering*, O'Reilly: ch. 3 "Embracing Risk" (error budgets), ch. 4 "Service Level Objectives", ch. 15 "Postmortem Culture" (action items with owners) | The service envelope (support-pilot, CCAR-P 6.3): each stakeholder's loose ask becomes a measurable target (p95 on every reply, cost per resolution, review included), a feedback loop with a named owner, signal and cadence, a stop or rollback condition with a threshold, a pushback with the trial data, or the ask as stated. The chart draws the agreed box, cables to owners and red stop lines; the pilot month shows whether the agreement holds. |
| Producing the check yourself beats reading a finished one: generative activities (summarising, self-testing, self-explaining, enacting) improve understanding and transfer over studying the worked result. In software, model outputs are handled in three steps: parse (reading stop_reason first), validate what the schema can't express, then retry once with the validation error in the request before handing the record to a person. | Fiorella & Mayer (2016), "Eight ways to promote generative learning", *Educational Psychology Review* 28(4); the Claude API's structured outputs and stop_reason handling (the parse → validate → retry-with-error pattern) | supplier-invoices (Juniper Kitchen) is **the adding machine and the ledger**: the learner **rings up** every line of Claude's reading and compares the tape with total_cents and the supplier's copy before choosing what happens (post, flag both totals, send back with the error, ask again with more room, call the supplier). Computing the sum is the verification act, and each choice is one step of that pipeline (6.3). |

## The test every mechanic passes

1. **It is the concept.** Describe the exam objective using only the mechanic's verbs. If you can't, it's decoration.
2. **One verb, learned once.** Stage 1 teaches the verb on single items; stage 2 uses it to build a general setup; stage 3 shows the setup at scale.
3. **Decisions map to the pack.** Every action amounts to one of the pack's routes, so `scripts/check-missions.cjs` and the mechanic's own check judge the same thing.
4. **The room answers.** The 3D room shows the consequence physically (a crowd at the wrong door, a red phone, a flooded tank), not a label.
5. **No repeats.** No two missions in one track share a mechanic; no building reuses a mechanic another track's mission already uses there; across all tracks the verbs differ.

## The lineup

Verbs in **bold** are what the learner does with their hands.

### CCAR-F · Architect Foundations (built)

| Building | Mechanic | Verb |
|---|---|---|
| City Dispatch | The counter | **route** customers at a counter (a counter is literally a queue) |
| Northline Systems | Night timeline | **schedule** lanes against a night clock with dependencies |
| Lucas Branch Library | Command map | **dispatch** workers to wards and read what comes back |
| Sam's Repair Shop | Tool crib | **hang** tools on each assistant's pegboard |
| Central Library | Evidence wall | **thread** each figure to its record |
| Printworks | Two crews, one shelf | **file** instructions where they load |
| Market Hall | Lanes against a clock | **send** slips down lanes under a clock and review slots |
| Community Center | Booking pipeline | **fit** gates and hooks on a pipeline |

### CCAO-F · Associate Foundations (the person using Claude at work)

| Mission | Mechanic | Verb | Why this mechanic is the concept |
|---|---|---|---|
| market-bulletin (Market Hall) | **Two editions** | **compose** the vendor and staff bulletins from fact strips; then write the bulletin request (prompt) whose slots decide what Claude does | 1.1/1.2 are about what a request must specify; 2.1/2.5/4.4 are about what goes in which edition and what waits for Inez. Composing editions is the work itself. Big day: the Friday 6:00 auto-send; vendors turn up at whatever time and place their edition says. |
| library-desk (Central Library) | **Fresh-chat test bench** | **configure** the Project (knowledge, instructions, connector scope) and **test** it in a brand-new chat | A Project's whole point (3.1, 5.1–5.4) is what a fresh chat inherits. The bench makes the fresh chat visible: an empty conversation assembles only from the Project, then answers. |
| school-notice-pilot + enrollment-replies (Maplewood School) | **Pilot scoreboard** | **measure** each reply with stopwatch and tally, then **claim** only what the measurements support | 4.5 (explain value), 2.2 (bias in the sample), 1.3 (iterate without losing the checklist), 2.3/2.4 (verify, escalate). The honest headline is computed, not asserted. |
| enrollment-replies (Maplewood School) | **The light table** | **lay** each claim of Claude's reply over a paper on the lit table (the words line up and glow, a doubled ghost, nothing beneath) and **decide** its fate: send it, correct it to the signed paper, strike the date, hold it for Felicia, or back to Claude with the signed bulletin | 2.3 is checking a claim against the source that counts, so choosing which paper to lay it on is the skill: last year's template makes a wrong date glow as if supported. That is lateral reading, judging the source before the content (Wineburg & McGrew 2019, *Teachers College Record* 121(11)). 2.4 is deciding what a person must verify: exceptions and money go to Felicia's stack, whose height is her minutes, so human review is spent where an error costs a family most and not on what a signed paper already settles (automation bias and complacency, Parasuraman & Manzey 2010, *Human Factors* 52(3); oversight proportionate to impact, NIST AI RMF 1.0, 2023). Big day: enrollment week, 32 families, beside the old office that sent every draft as written. |
| library-activity-kit (Central Library) | **Kit table and two readers** | **pack** outputs into the container their reader needs and **choose** which reader (Quick or Deep) takes each batch | 2.6 is the format a consumer needs (artifact vs ID array); 3.2 is model choice by task; 1.4 and 3.4 are what goes in the ideas tray and the handoff envelope. |
| kitchen-billing-audit (restaurant) | **Sent-back plates and the recipe card** | **trace** a bad plate back to the recipe line that caused it and **version** the shared card | 7.1–7.3 are diagnosis, feedback and making the fix stick; 3.3 is the cost route. A kitchen sends plates back; the standing instructions are the recipe card. |
| community-policy (Community Center) | **Redaction and sign-off** | **redact** spans of the packet, **collect** the owner's signature, **break down** error rates by group | 6.2 is literally what leaves the building; 6.3 is who must sign; 6.4 is the group breakdown; 6.1/4.2 are who decides and what to ask for. |

### CCDV-F · Developer Foundations (building on the API)

| Mission | Mechanic | Verb | Why |
|---|---|---|---|
| permit-agent (Old Courthouse) | **Pneumatic tubes** | **pair** returning capsules to their call tags and **gate** the acknowledgment | Parallel tool calls come back in any order; `tool_result` must carry the matching `tool_use_id` (1.2, 2.1); the acknowledgment waits for both checks (1.1); the right session loads by verified ID (2.5). |
| printworks-stream (Printworks) | **Ticker tape** | **frame** streamed events from tape that arrives in arbitrary slices and **bridge** them to authorised screens only | SSE chunks split events (4.1); the server bridge translates and authenticates (5.2); the proof-test rule is path-scoped (3.1). |
| vendor-batch-api + supplier-invoices (Market Hall) | **Freight manifest and returns dock** | **label** crates (custom_id), **load** the night truck, **unload** returns out of order, **post** only what passes the ledger rule | Batches vs live (2.3), join by custom_id and resubmit only retryable failures (2.4), cache the shared prefix (5.4), examples for blank vs smudged (6.2), schema plus a business rule before posting (6.3). |
| library-workers (Central Library) | **Form designer** | **shape** the structures: the worker packet, the coverage field, each MCP capability's primitive and schema, the Skill card | 6.1 (what context crosses), 1.3 (an explicit incomplete state), 8.2 (resource vs tool vs prompt, inputSchema), 8.3 (Skill vs other extensions). These are all schema decisions. |
| repair-desk-safety (Sam's Repair Shop) | **Night watch floor plan** | **post** guards at doors and assets on the shop's floor plan; at night the threats walk in | Defence in depth is spatial: injected documents come through the mail slot (7.1), approvals are checked at the ledger (7.2), the cleanup path guard sits on the back-room door (7.3), keys live in the safe by environment (7.4), outages aren't "0 in stock" (8.1). |
| developer-release (office) | **Release rail yard** | **couple** pinned cars to a release train, set the **signal** on every slice, throw the **rollback** switch, set the **points** that route corrections | Pinning (2.6), trials (5.1), per-slice gates and rollback (2.2), routing by flag (5.3). Environments are tracks. |

### CCAR-P · Architect Professional

| Mission | Mechanic | Verb | Why |
|---|---|---|---|
| public-permit-discovery (Old Courthouse) | **The hearing** | **hear** testimony, **enter** findings in the brief, **rule** on the design before the council | 1.1 (the real problem), 1.3 (pattern), 1.6 (cost per resolved case), 6.1 (what applicants may see), 6.2 (rollout with a stop rule, explained to the sponsor). A courthouse hearing is how a public body decides. |
| library-retrieval-architecture (Olive Library) | **Scissors and catalog** | **cut** sources into chunks, **index** them, send **queries** to the drawers and watch the stopwatch | 3.5 (chunking with metadata), 3.6 (hybrid for IDs and prose), 3.3 (rerank only flagged), 3.4 (linked traces), 4.4 (isolate the stale revision). |
| professional-eval-gate + support-pilot (office) | **Lab glassware** | **mix** the evaluation set by slice, **split** the canary, **wire** the stop rules | 4.1 (per-signal metrics), 4.2 (mixed methods, calibrated judge), 4.3 (random canary), 4.6 (live stop rules), 5.5 (small-org slice), 6.3 (staff before closure, stop at zero). |
| market-scale (Market Hall) | **Merchant's scales** | **weigh** the request: tokens, prefix, model; **balance** against the signed limits | 2.1 (model by targets), 2.3 (holdout pairs), 2.4 (only verified records), 2.5 (cache the stable prefix), 4.5 (assert the cache in CI). Cost is weight. |
| tenant-tools (Sam's Repair Shop) | **Keys and badges** | **cut** each assistant's key (tools it may use) and **issue** tenant badges whose scope comes from the signed token | 3.1 (capability surface), 3.2 (tenant from the token, enforced at the service), 3.7 (protocol per integration), 3.8 (discovery limited to allowed tools). |
| community-controls (Community Center) | **Audit walk-through** | **trace** each obligation to the control that enforces it; on audit day the auditor tests every one | 5.4 (obligations into controls), 5.1 (what a sign-off binds), 5.3 (two sign-offs), 2.2 (an attachment is evidence, not approval), 5.2 (failure modes as distinct states). |
| regional-operations (office) | **The handover binder** | **act** on a live incident against a 10-minute clock, then **write** the binder the next shift works from | 6.5 (first contact), 1.2 (resident path), 7.1 (diagnosis), 6.4 (packet), 1.4 (evidence with gaps), 1.5 (resume from the failed stage), 7.2/7.3 (procedure and dedupe). Devon only has the binder. |

### CCDV-P · Developer Professional

| Mission | Mechanic | Verb | Why |
|---|---|---|---|
| stadium-fallbacks (Busch Stadium) | **Breaker panel** | **wire** a breaker and handling per error type, **set** the shared retry budget | 2.1 (handle each error by its meaning: retry-after, max_tokens, refusal, 400, context window, 529 breaker), 2.2 (a retry budget on shared capacity). Overload is amperage. |
| venue-agent-runtime (Enterprise Center) | **Engine room** | **set** valves and gauges: the fan-out splitter, the journal, the workflow pipe, the context tank, the rollout valve, the ranking dial | 1.1–1.4, 2.3, 2.4 are runtime properties that only show under flow over hours. The event day runs the arena's agent for four hours. |
| theatre-incident-room (Stifel Theatre) | **Seating chart** | **slice** 40,000 conversations by cohort until the failing seats light up, **replay** one trace | 3.1 (instrumentation), 3.2 (SLI paging), 3.3 (cohort analysis), 4.1 (replay with the recorded tool result), 4.2 (close-out). The sold-out house is the data. |
| village-quality-desk (Ballpark Village) | **Big-screen race and the judges' table** | **calibrate** the judge against staff, **run** the A/B race to its sample size, **lay out** the prompt for the cache | 5.1–5.3, 6.1, 6.2. The plaza screen shows the early lead that reverses on the weekend. |
| pageant-agent-fleet (The Pageant) | **Mixing console** | **set** a channel strip per agent: credentials in, hooks on the insert, its own bus (worktree), output to review, automation with a stop | 7.1–7.3, 8.1–8.4. A concert venue's console is where every channel is governed by one master. |

## Merges

The three old station-style starters were first planned to fold into siblings. Instead, each now has a building mission of its own, under its own mission id, as `stadium-fallbacks` has the breaker panel. So their exam objectives, their place as the track's first mission and learners' saved progress all carry over:

- enrollment-replies → the light table (`enrollment-table`, CCAO-F 2.3/2.4)
- supplier-invoices → the adding machine (`supplier-ledger`, CCDV-F 6.3)
- support-pilot → the service envelope (CCAR-P 6.3)

Their old station screens are no longer reachable. The siblings still list those objectives where they genuinely teach them too.

## Briefing and on-screen guide

Every stage of every mission is briefed before its work and guided during it (`components/missions/briefing.tsx`; the rules are in `build-guide.md`). Why each piece is there:

- **A conversation before the work, not a paragraph beside it.**
  - Learners do better when the words address them conversationally. Mayer's personalization principle held in all eleven comparisons in one review, most strongly for beginners.
  - Learners also do better when they know the names and characteristics of the key parts before the task (pre-training).
  - So the stage's person briefs you in 2–4 short beats you move on yourself (segmenting), in the city's own conversation dialog, before the workspace appears.
- **The how-to beside the work, at the moment of use.**
  - 4C/ID separates supportive information (how the domain works, given before practice) from procedural, just-in-time information (how to do this step, given during practice, where it applies). Kester, Kirschner, van Merriënboer & Bäumer 2001; van Merriënboer, Clark & de Croock 2002.
  - Upfront manuals present mechanics out of context. Tutorials paid off in the most complex of three games (up to 29% more play) and not in the simple ones (Andersen et al., CHI 2012). These missions are complex, so they get guidance, and it's in context.
  - So the goal and steps are pinned above the work, naming the parts on screen (spatial contiguity, signaling).
  - Each set of choices carries an action prompt: the question you're answering about the item in front of you.
- **Guidance that fades but never disappears.**
  - The steps are open on a first visit and folded afterwards (expertise reversal: guidance that helps novices burdens experts).
  - The Briefing button replays the conversation at any time: recognition rather than recall, and user control (Nielsen).
- **Progress that moves when you do.**
  - The progress card shows the mission's own three stages while its first exam step is under way, so a day by hand or a finished setup visibly moves you on (visibility of system status).

Sources:
- Mayer, *Multimedia Learning*, personalization and pre-training chapters (Cambridge).
- Kester et al. 2001, "Just-in-time information presentation and the acquisition of complex cognitive skills", *Computers in Human Behavior*.
- van Merriënboer, Clark & de Croock 2002, "Blueprints for complex learning: the 4C/ID-model", *ETR&D*.
- Andersen et al. 2012, "The impact of tutorials on games of varying complexity", CHI.
- Kalyuga et al. 2003, "The expertise reversal effect".
- Nielsen, 10 usability heuristics.
