# Conversion brief: eval-glassware ("Build the pilot's evaluation gate")

Pack `lib/missions/packs/eval-glassware.ts` · mission `professional-eval-gate` · track architect-professional (CCAR-P) · shape `glassware` · desk `components/glassware-desk.tsx` (+ `.module.css`) · logic `lib/missions/eval-glassware.ts` · room `lib/scene/glassware-room.ts` (registered at `lib/scene/mission-rooms.ts:102`) · check script `scripts/check-glassware.cjs` · local URL `/?pathway=architect-professional&mission=professional-eval-gate`.

Written 2026-11-29, **revision 2** the same day, after a critic's review (see "What changed in revision 2" at the end). Sources: a read of the pack, logic, desk, room, the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`), the shared kit in `components/missions/`, `research/mission-map.md`, `research/cutting-table-evaluation.md` and `research/exam-realism.md`. I also read the official CCAR-P guide updated for December 7 (fetched from the URL in `lib/claude/december-blueprints.ts:42` and text-extracted locally), plus the Anthropic docs cited in §2. I ran the pack's own day model with `typescript.transpileModule`, the same way `scripts/check-glassware.cjs` does, to get the stage-3 numbers and the word counts below. In revision 2 I also ran a patched copy of that model in the scratchpad to measure the "readings follow the chosen model" change (§5, §6). I did not open the app.

---

## 1. Value verdict: **ok** (strong premise, held back by delivery, a story that doesn't hold together in time, and stale objective tags)

### What it trains

CCAR-P Domain 4 (Evaluation, 17%) plus slices of Domains 2, 3 and 5. The CCAR-P guide changes on December 7, 2026, eight days from now, so the crosswalk matters. Today the desk shows guide-v1 codes and no lesson links, because `pack-skills.ts` leaves lessons out of a dated track that has no crosswalk.

Proposed crosswalk, **per kind**. This is not per code, because old 4.2 splits three ways (see §8, kit change K1). The "pack code" column already includes the two retags proposed below.

| Kind | Pack code now → proposed (guide v1 name, `blueprints.ts:115–123`) | December code and name (`december-blueprints.ts:44–51`, guide text) | Fit |
|---|---|---|---|
| within-bars (canary days only) | 4.1 Define quality and operational metrics | **4.1** Find evaluation coverage gaps ("which metric dimension (accuracy, groundedness, latency, cost, safety, security) … was missing") | ok: it is the no-op contrast item for appeals-drop; what it trains is "read every dimension against its own bar". See the rejected-critique note at the end for why it stays on 4.1 rather than 3.4 |
| field-slice | 4.2 Build mixed-method evaluation sets | **4.4** Design experiments ("the number of trials per case needed to separate the configuration effect from run-to-run variance") | strong |
| open-answers | 4.2 | **4.3** Design and calibrate model judges ("results … inconsistent with human review … bias (position, verbosity, self-preference, judge drift)") | good once the verbosity framing in §4 lands |
| layout | 4.2 | **4.2** Derive evaluations from business processes ("which portion of a business process constitutes a valid evaluation for a decision it must support (model change, prompt change, release gate), deriving the success criterion from the business outcome, and selecting the test-methodology mix that covers the deployed distribution") | good: sizing a slice from how the form fails, with a pass mark that can hold a release |
| small-org | 5.5 Check fairness and communicate limitations | **5.6** Identify and mitigate bias ("distinguishing data bias from prompt-framing and evaluation-design bias") | partial: the mission trains only the evaluation-design source |
| canary-offer | 4.3 Run controlled comparisons | **4.4** Design experiments | partial: Dec 4.4 is offline A/B trials; randomization is part of an interpretable comparison |
| appeals-drop | 4.6 Monitor live performance | **3.4** Identify instrumentation gaps ("a described failure went undetected … the monitoring strategy that would have surfaced it") | strong |
| closure | 4.6 | **3.4** | ok |
| dispute | **6.3 → 5.3** Design human review (v1 6.3 is "Agree on feedback loops and service targets"; a hold before a dispute closes is human review, not a service target) | **5.4** Place human checkpoints ("gates that pause execution without stalling acceptable-risk paths") | strong, now that a routine-reply variant (§4) trains the "without stalling" half |
| over-limit (now also model A, see below) | **6.3 → 2.1** Choose models by trade-off. v1 6.3 ("feedback loops and service targets") is a defensible secondary, since the item turns on service targets, but the decision is a model choice, so 2.1 is the better primary | **2.1** Select a model tier ("satisfies all binding latency, cost, and quality constraints … why each rejected alternative fails"). The "revisit the limits after a month" distractor is Dec **6.1** "Unsupportable Commitments in Requirements and SLAs"; q-envelope's explanation says so | strong |

The pack's `objectives` become `["2.1", "4.1", "4.2", "4.3", "4.6", "5.3", "5.5"]` (drop 6.3). Under the December guide that is 2.1, 3.4, 4.1, 4.2, 4.3, 4.4, 5.4, 5.6: eight of the 41 December objectives, six of them in Domains 3–5 (54% of the exam).

### What a learner gets that a practice question doesn't

- **A green dial over a falling gauge.** Last month's blended score stays green every day of canary week (0.97 → 0.99 against 0.81), while appeals handled right fall from 95% to 85% (`oldDashboard()`, measured). The board in the room shows the single dial, or the five gauges, depending on what the learner wired. The "Watching averages only" pitfall (lesson 3.4) is something you see happen here, not a sentence you read.
- **A stop rule wired to a gauge that isn't on the board.** With metrics = blended and appeals-stop = slice-halt, the orange cable runs to a point off the board's edge (`gaugePoint` index −1 → 1.04, `glassware-room.ts:244–248`). The learner sees why a guardrail needs the metric to exist first. No question can show that.
- **Hidden sums made physical.** A tube clouds, labelled "2 failures found", when reruns expose AP-04. The candidate beaker label turns red ("OVER A LIMIT") only once the dispute check's +200 ms is counted. In stage 3, the board's reply-time gauge goes red every day if the learner put pilot-v2 on model B. The orange stream of a hand-picked canary pours into a beaker whose label says "OTHER WORK".
- **Stage 3 against the old gate.** Measured on the pack's logic with the sound protocol: canary week 27 of 27 right, 0 regressions, 0 unreviewed closures, 141/160 reviewer minutes, $0.90/$1.00. Last month's gate today: 3 of 27 right, 15 regressions let through, 5 disputes closed with no decision, 56 reviewer minutes (it checked almost nothing). With readings that follow the chosen model (§5), last month's gate (model B) drops to about 1 of 27 right and 17 regressions (patched run; re-measure after implementing). Every single-line deviation from the sound protocol fails the week (`check-glassware.cjs`). That makes stage 2 a real search for the setting at fault.

### What's weak or missing (fix in this conversion)

1. **Every item offers all seven moves in four verb groups** (`glassware-desk.tsx:191–198`, verbs at `eval-glassware.ts:17–22`). The first work screen runs 232–297 words (measured per kind: card, quote, lines, papers, prompt and seven routes with hints), against a target of about 110. Most of the seven are plainly irrelevant: "Random 5% split" offered on a dispute. This breaks rules 1, 2 and 8. §4 gives each kind three direct answers.
2. **The question names nothing.** "Frank has put 'Appeals · 12 items for the gate' on the bench. What do you do with it?" (`glassware-desk.tsx:190`) has no "this". Each group gets a question about the item (§4).
3. **Six of the ten kinds have the same right answer on every item** (field-slice, open-answers, layout, small-org, canary-offer, dispute). After the first item of a kind, the kind label gives the answer away, so repeats are rote. This fails rule 8. Fix: one **"already sound" variant** per kind, where the right move is to let it through (§4). The dispute one is a routine reply nobody is disputing, which also trains the half of Dec 5.4 the mission skipped ("without stalling acceptable-risk paths").
4. **The story doesn't hold together in time.** Gate items say "Friday's gate" while canary readings for days 1 and 3 arrive on the same bench day; canary offers say "from tomorrow" after the learner has read canary days; model B/C are "for Monday" with no gate or canary at all. Fix (§4, "Timeline"): the gate runs on every update to the assistant, so test items carry no date; the bench days run model → gate → split → readings; and nothing says "Friday", "tomorrow" or "Monday".
5. **pilot-v2 and "Candidate A/B/C" look like two separate rollouts.** The canary readings always show model A's figures with the dispute check added (1.8 s, 1.9¢, `canaryDays`), and `routeFromProtocol` ignores the candidate clause for them, so picking B in stage 2 never changes a reading. Fix: pilot-v2 *is* the assistant on the chosen model, the model question is asked before the canary ("Which model should pilot-v2 run on?"), and in stages 2–3 the canary readings follow the chosen model (§5).
6. **Speakers give look-alikes apart, and some speak for someone else.** Field slices alternate Frank and Priya. Small-org alternates Frank and Priya. Canary offers come "from" "Harbor office", which isn't a person. `people.why` keys on objective codes (`pack:637`), so the retag would silently change who explains. Fix: an explicit per-kind speaker map (§4).
7. **Two objective tags are wrong under the current guide** (dispute 6.3, over-limit 6.3), and the desk has no December crosswalk (above).
8. **The canary is too small to measure what it claims, and the bar is read on too little.** At 2,000 requests a day, a 5% canary gets about 12 appeals a day (`canaryArm("random-5")`, measured). Fix 1: the feed becomes about 20,000 eligible requests a day (5% → about 123 appeals a day, 1% → about 25). Fix 2: even at 123 a day, one day's appeals accuracy has a standard error of about 2 points (binomial: √(0.95 × 0.05 / 123)), so a 3-point bar can't be read on one day. The bar is read on **all canary appeals so far** (running total): 95.0, 94.5, 91.7, 90.0 on days 1–4, with a standard error near 1.5 points by day 3. It still trips on day 3 (3.3 points below current). Places to change are in §2, row 9.
9. **"Staff review adds 200 ms"** (pack `:119`, `:153`, `:259`, `:272`, q-envelope) implies a human review on the reply path costs 200 ms. A person takes minutes. The thing that adds a fixed 200 ms and 0.1¢ to every reply must be an automated step: rename it "the dispute check", the automatic check that spots a dispute and holds it for staff. The reply-time limit applies to replies Claude sends itself; held replies wait for a person and are outside it (otherwise p95 breaks as soon as more than 5% of replies are disputed).
10. **Candidate A lives in the wrong kind.** `within-bars` variant 2 is a candidate, while canary days fill variants 0–1, so one kind trains two different objectives (4.1 and 2.1). Move candidate A into `over-limit` (keep the id, which saved progress uses) and make its right route item-dependent: A → carry, B/C → stop.
11. **Pass rate versus all-runs-pass.** The field-slice lesson says "count all the runs" (`:74`). For a yes/no escalation customers expect to be consistent, the gate should fail an item that fails any of its three runs (pass^k, "the probability that all k trials succeed", which "especially matters for customer-facing agents where users expect reliable behavior every time", Anthropic). Say it.
12. **The judge lesson underuses its own evidence.** Frank says one answer "reads beautifully and cites nothing". That is verbosity bias, one of the four biases the December 4.3 objective names. The note should say that the judge's rubric must grade a checkable property (every claim cites the record), not fluency, and that the judge is trusted only after it agrees with reviewers on answers it wasn't built from. "10 fresh labels" is the desk's spot check, not a standard (§2, row 4).
13. **Jargon and an unexplained place on the first screen:** gate, canary, slice, corpus, p95, handle time, "on the line", pilot-v2, **appeal, escalate, handoff answer**, and nothing says what the office does (the disputes range from bakery refunds and double charges to grant applications, choir memberships and supplier forms). Plain words first, real term attached (§4 has the glossary and the one-sentence office description). Replace "corpus" with "our test items" in learner text (exam term "evaluation set").
14. **"Appeals X%" means two things on neighbouring screens:** a share of traffic in the canary-offer box, escalation accuracy on the canary-day box. Fix: offers say "2 in every 100 of Harbor's requests are appeals"; canary days say "Appeals handled right". Never a bare "Appeals N%".
15. **The bench strip repeats the room** (`BenchStrip`, `glassware-desk.tsx:84–98`): tubes, funnel and valve appear in both. Drop it on layout A. The readings line carries only "N regressions let through · N closed with no decision" once either is non-zero.
16. **The room doesn't mark the item's place before you decide.** The scene folds only `done` entries. Add a `pending` state (§3, §8). The board itself stays dark until the decision, so the five numbers are not shown twice (§3).

Nothing should be cut. The premise is on-blueprint and the ten kinds form good contrast sets: within-bars against appeals-drop against closure; field-slice against open-answers; layout against small-org; model A against B and C; and now each sound variant against its kind.

---

## 2. Fact check

Sources fetched 2026-11-29 (re-fetched for revision 2):
- [E] https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
- [T] https://platform.claude.com/docs/en/test-and-evaluate/develop-tests
- [A] https://www.anthropic.com/engineering/building-effective-agents
- [L] https://platform.claude.com/docs/en/about-claude/glossary
- [M] https://platform.claude.com/docs/en/api/migration-2026-10-21
- [G] the CCAR-P guide "Effective December 7, 2026" (https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946420/Claude_Certified_Architect_-_Professional_Exam_Guide_Updated_Dec_7.pdf)

"Scenario" means a fictional fact about the office. That is fine as long as it is not worded as a fact about Claude or about evaluation practice.

| # | Claim (where) | Verdict | Source | Corrected wording |
|---|---|---|---|---|
| 1 | Model outputs vary between runs, so run each item several times; an item passes only if every run passes (`pack:74`, q-trials `:453–463`, `rightText` `:311`) | correct | [E] "Because model outputs vary between runs, we run multiple trials"; pass^k "measures the probability that all k trials succeed", and "especially matters for customer-facing agents where users expect reliable behavior every time"; pass@k suits "tools where one success matters" | Concept note: "The same appeal can pass one run and fail the next. Run every item three times; it passes only if all three runs pass, because customers expect the same decision every time." examTerm: "Multiple trials per case; pass^k (every run passes)". `rightText`: "Three runs each, checked by a program. AP-04 failed two of its three, so the appeals slice failed the gate, as it should." |
| 2 | A yes/no field is checked by program at no reviewer cost; code grading is the right choice for fields (`pack:74`, `:615`, q-trials explanation `:462`) | correct | [T] "Code-based grading: Fastest and most reliable, extremely scalable, but also lacks nuance"; [E] code-based "Fast, Cheap, Objective, Reproducible" | Keep. |
| 3 | Exact match can't grade open answers: it fails right answers in other words (`pack:79`, `:342`, q-judge a) | correct | [E] code-based graders are "Brittle to valid variations that don't match expected patterns exactly" | Keep. |
| 4 | A model judge grades only after it agrees with reviewers on 10 fresh labels at 85%+, with reviewers as the fallback (`pack:63`, `:79`, `:312`, logic `:59`, q-judge d) | principle correct; the numbers are a scenario. 10 labels is too few to *establish* reliability (9 of 10 has a 95% interval of roughly 55–100%) | [T] "LLM-based grading … Test to ensure reliability first, then scale"; [E] model graders "should be closely calibrated with human experts" | Keep 10 in the scenario (the stage-3 budget depends on it: judge = 20 min × 3), but word it as this desk's spot check: "Reviewers label 10 new notes first, this desk's spot check; below 85% agreement, reviewers grade the slice." The stage-2 trap is now *which* labels (ones the rubric was written from), not *how many* (§5, page 3). Exam items must not present "10 labels" as sufficient; use "a held-out set of reviewer-labelled answers". |
| 5 | Claude scoring its own answers is not a valid grade or control (`pack:196`, logic `:60`, `wrongDispute` judge `:392`, q-staff d) | correct | [T] "Generally best practice to evaluate with a different model from the one used to generate the evaluated output"; [G] 4.3 names "self-preference"; exam-realism D2 | Keep. In stage 1, drop the open-answers proposal "Claude scores its own answers" (no stage-1 answer maps to it). Keep it as a stage-2 option and in q-judge-self. |
| 6 | A fluent answer that cites nothing should fail (`pack:197`, `:347`) | correct as a rubric choice; this is verbosity bias in a judge | [G] 4.3 "position, verbosity, self-preference, judge drift"; [T] "Have detailed, clear rubrics" | Add to the open-answers note: "A judge that rewards fluent, complete-sounding notes will pass ones that cite nothing. Its rubric must check something it can verify: every claim cites the record." |
| 7 | Size a slice from its failure patterns (two per pattern, its own pass mark), not corpus order (`pack:84`, q-patterns) | "two per pattern" is a scenario rule; the principle is consistent with the docs but unverified as a stated rule | [E] "20-50 simple tasks drawn from real failures is a great start"; [G] 4.2 "selecting the test-methodology mix that covers the deployed distribution"; lesson 4.2 (`architect-professional.ts:1500`) warns hand-picked hard cases "misstate production performance" | Add one sentence so it doesn't contradict Dec 4.2: "This slice sits beside the main test items, which still match real traffic. Its job is to make each known failure show, and its own pass mark can hold the release." Word "two per pattern" as this desk's rule. |
| 8 | A small group needs its own items and bar; what stays wrong goes in the release note (`pack:89`, q-fairness) | unverified in Anthropic docs (they are silent); consistent with [G] 5.6 ("evaluation-design bias") | [G] | Add the source: "The gate couldn't see them because the test items left them out. That's a gap in how we tested, not proof the model is fair." examTerm: "Evaluation-design bias · per-group threshold · communicate limitations". |
| 9 | A random 5% canary measures appeals; 1% is "too few for the feed to report" (`pack:94`, `:304`, logic `:63–68`, `:192–209`, q-random) | method (randomization) unverified in Anthropic docs; **the numbers were wrong for the lesson**, and a 3-point bar can't be read on one day even at the corrected size | [E] A/B testing is "Slow; days or weeks to reach significance and requires sufficient traffic" (no canary guidance). Standard errors are binomial arithmetic, not a docs claim | Feed to about 20,000 eligible requests a day: 5% → about 1,000 requests and 123 appeals a day; 1% → about 25. The appeals bar is read on **all canary appeals so far**: day 1–4 running totals 95.0, 94.5, 91.7, 90.0 (SE about 2.0, 1.5, 1.5, 1.4 points), so it trips on day 3 at 3.3 points below current, as before. At 1%, three days bring about 75 appeals (SE about 3 points), too few to see a 3-point fall. Change `canaryArm` `perDay = 20000` and `reported: candidate * appeals >= 100`; add `appealsSoFar` to each `canaryDays` entry and read the bar against it. Text to change: `pack:13` (comment), `:232` "About 20,000 eligible requests a day", `:304` "1 request in 100: about 25 appeals a day; after three days still too few to see a 3-point fall", `:613` rules paper "…on all canary appeals so far…", `:698`, `:747`, logic `:63` prompt, q-random and q-slice-stop stems. Never claim "5% is enough to read a 3-point bar each day". |
| 10 | Volunteers: "4% appeals against about 14% for current" (`pack:302`) | wrong arithmetic: current gets (246 − 3.8) / 1,900 = 12.7% | computed from `offices` `:127–132` | "the volunteer offices' requests: 4 in 100 are appeals, against about 13 in 100 for current". |
| 11 | A drop in appeals barely moves all-traffic accuracy (`pack:99`, q-slice-stop a) | correct: appeals are 12.3% of traffic, so day 3's 9-point daily drop moves all-traffic accuracy about 1.1 points, and the 3.3-point running-total drop about 0.4 | computed (`blendedScore` `:143`) | Keep; q-slice-stop's explanation uses the running-total figure. |
| 12 | A prohibited outcome gets a zero threshold and an automatic halt; an alert doesn't stop anything (`pack:104`, q-zero) | **unverified (docs silent)**. [A]'s "stopping conditions (such as a maximum number of iterations)" is about agent loops, not release canaries, so it does not support this rule | — | Keep, worded as the office's promotion rule ("No closure without a decision, ever: the first one stops the canary"), not as a cited standard. Supported only by the exam's own detective-vs-preventive distinction (exam-realism D7). |
| 13 | A person decides before the closure goes out, held items need an owner on shift, and routine replies don't wait (`pack:109`, q-staff) | correct | [G] 5.4 "where human-in-the-loop checkpoints must sit … gates that pause execution without stalling acceptable-risk paths"; [A] agents "pause for human feedback at checkpoints or when encountering blockers" | Keep. Retag the objective from 6.3 to 5.3 (Dec 5.4). |
| 14 | "Staff review adds 200 ms and a tenth of a cent" to any candidate (`pack:15`, `:119`, `:147`, `:153`, `:259`, `:272`, q-envelope) | **misleading**: human review takes minutes; a fixed per-reply 200 ms can only be an automated step | n/a (scenario) | "Every reply passes the dispute check (it spots a dispute and holds it for staff): a fixed +200 ms and +0.1¢." Card field "Staff review adds" becomes "Every reply also passes". Concept note `over-limit`: "Trial numbers aren't the service. The dispute check adds a fixed 200 ms and 0.1¢ to every reply…". |
| 15 | Service limits are read end to end, with every required step counted (`pack:119`, q-envelope) | correct principle; adding 200 ms to p95 is valid only because the delay is fixed on every reply, and the p95 limit must be scoped to replies Claude sends itself | [G] 2.1 "satisfies all binding latency, cost, and quality constraints"; [G] 6.1 "a commitment … that the proposed Claude architecture cannot meet" | Limits paper: "Reply time: 95 of every 100 replies Claude sends itself arrive within 2 s (p95). Held disputes wait for a person and are outside this limit. Cost: at most 2¢ a resolution." |
| 16 | A blended score lets a gain in one metric hide a failure in another (`pack:114`, q-signals) | unverified in Anthropic docs as a statement; consistent with [G] 4.1 (separate metric dimensions) and lesson 3.4 "Watching averages only" | [G] | Keep. |
| 17 | `objective: "6.3"` on dispute (`pack:110`) and over-limit (`pack:120`); `people.why` keyed on codes (`:637`) | dispute: wrong tag; over-limit: defensible secondary, 2.1 better primary (v1 6.3 is "Agree on feedback loops and service targets") | `blueprints.ts:121` | dispute → "5.3"; over-limit → "2.1"; update q-staff and q-envelope `objective`. Replace `why` with a per-kind map (§4). |
| 18 | Stage 2 option "Thumbs-up rate" (logic `:61`) | unverified as a misconception the mission teaches (nothing in stage 1 or the lessons covers user-feedback ratings) | n/a | Cut the option (§5). |
| 19 | "Confidence does not measure wrongful exclusions" (q-fairness d rationale) | correct; exam-realism D2 | [G] sample 3, option D (confidence threshold is wrong) | Keep. |
| 20 | Scenario sums: B 2.7 + 0.2 = 2.9 s, 3.3 + 0.1 = 3.4¢; C 2.1 s; A 1.8 s, 1.9¢; reviewers on 36 answers = 72 min > 52 left; blended score 0.81 for current | correct arithmetic | `withReview` `:153`; `blendedScore` | Keep. |
| 21 | (new, q-trials distractor) Lowering temperature makes runs consistent | **outdated and wrong as a fix** | [L] "Even with temperature set to 0, the results will not be fully deterministic"; [M] "In `2026-10-21`, a request that sends `temperature`, `top_p`, or `top_k` returns a 400 error, even at the parameter's default value", and "Models that already accept only the defaults, such as Claude 4.7 and later models, sample as before" | Use as a distractor only ("set temperature to 0 and run once"), with the explanation: "Temperature 0 is not fully deterministic, and current Claude models and API versions accept only the default. Variance has to be measured with repeated trials, not switched off." Nothing in the mission may imply a team can lower temperature on current models. |
| 22 | (new) A source of bias in a Claude deployment could be "training data" fixed by "retraining" | wrong for a Claude-based system | [L] "The Claude API does not currently offer fine-tuning" | The revised exam set no longer has q-counterfactual (§7). Anywhere data bias is named, its source is the examples, retrieved records or historical decisions the system uses, never retraining. |
| 23 | (new) Human grading as the default | correct as a distractor | [T] human grading is "Most flexible and high quality, but slow and expensive. Avoid if possible." | Supports the reviewer-cost distractors. Nothing in the docs supports "two per pattern" or "85% on 10 labels"; both stay worded as this desk's rules. |

Nothing in this mission makes a claim about a Claude API field, error code, SDK option or Claude Code setting, apart from row 21's temperature, which appears only as a distractor. Every other technical claim is evaluation methodology, checked above.

---

## 3. What the room shows and must keep

**Way of answering.** Way 2 (one vocabulary of moves for every item) becomes way 1: a question about each item with three direct answers, each a pack route. The answers are actions, not places, so do **not** use `RoomChoices`. The room shows *where the answer acts* and *its consequence*: the item's place lights up before the decision, and it changes after.

**What the room carries of the lesson (keep all of it):**
- Tubes, one per slice (ROUTINE, APPEALS, NEW FORM, SMALL ORG, HANDOFFS). The liquid level shows coverage, a cloud shows failures found, and the cap colour shows the last action (orange sound, red wrong). A clear, full tube after a wrong move is the "honest-looking but blind" state; keep it.
- **New: a tag on each tube** reading "{n} failures found" (cloudy) or "nothing found" (clear), drawn on the existing bench label strip under the tube. A first-timer otherwise reads the glassware backwards: a cloudy tube looks bad, a clear full one looks good, and here the reverse is true. The result line says the same phrase ("The appeals tube clouds: 1 failure found").
- The funnel and two beakers. A blue stream means a lottery split. An orange stream into a red-labelled "OTHER WORK" beaker means a hand-picked canary. A trickle means 1%.
- The stop valve with its handwheel and lamp. Cables run from gauges, orange to the valve (halt) or grey to the bell (alert). A cable can run to a gauge that isn't on the board. Keep the live rewiring while stage 2 is edited (`baseScene(draft)` already does this).
- The signal board: five gauges, or last month's single "RELEASE SCORE" dial. The appeals gauge reads "appeals handled right, so far".
- Dispute trays: white slips held for staff, red slips closed with no decision. A routine reply sent straight out slides off the front edge (new, for the dispute sound variant).

**What must survive the conversion:**
1. Live rewiring in stage 2. Each stage-2 page also turns the camera to its place (new `view` field, §8).
2. Old gate against yours in stage 3. `OldGate` becomes the run line (last month's score, green, while appeals fall) plus the `old` line at the end (§6).
3. **The board stays dark until the decision** ("READING…" on a grey face, the frame ringed orange as the place where the answer acts). On the decision it lights with the day's reading, gauges past their bar in red. The box carries the five numbers before the decision; the board shows their consequence after. Nothing is shown twice. For model items the candidate beaker label reads "MODEL B?" before and "OVER A LIMIT" or "ON PILOT-V2" after.

**New room state** (room-local, `GlasswareScene` in `lib/missions/eval-glassware.ts:219`):
- `pending: { at: "tubes" | "funnel" | "valve" | "board" | "tray"; slice?: SliceId; candidate?: Candidate } | null`. The desk's `scene()` sets it from `current`. The room raises the pending tube 4 cm and rings it orange; rings the dark board; and floats one white slip over the trays for a dispute or routine reply. No `reading` is drawn while pending.
- `view: "board" | "tubes" | "funnel" | "valve" | "tray" | "candidate" | null` for stage 2 pages.
- Export `focus()` from the room, returning `glowAt[pending.at ?? view]` (it is null when neither is set), so the camera comes in on the place (as the watch room does). Add `zoom: 1.35`.

**The people's actions** (the room drives both residents: `drivesResidents: true`, using `Routine` from `lib/scene/routine.ts`). Today the generic office loop types at a desk, with resident 1 seated (`mission-interior.ts:385, 512`). That is a statue next to the work. Script it:
- Resident 0 works the rack. While a test-set item is pending: stand at (4.1, −0.6) facing (4.1, −1.5), `work(time, "pack")`. On a right move, `act("Interact")` (the cap goes on). Between items: round of the rack → funnel (2.3, −0.7) → rack.
- Resident 1 works the valve and trays. While a canary-day item is pending: stand at (2.3, −0.75) facing the valve. On a `stop` route, `act("Interact")` as the wheel turns. While a dispute is pending: stand at (5.56, −0.6) facing the trays. On `staff`, `act("PickUp_Table")` (they take the slip). On a routine reply sent straight out, a short nod toward the front edge. On a wrong closure, stay still, facing the red bin, for 2 s.
- Keep both in front of the bench (z > −1.0); the board is behind it and read from the front. Check at 1440×900 that neither stands in front of the board's gauges from the room camera.

---

## 4. Stage 1 design (layout A, `TalkHand` with a `benchStory: HandStory<BenchItem>`)

### Orientation: the office, the people, the words

**The office, in one sentence** (briefing talk 1 and the "Your job" header): "This office answers customers of four branches (Harbor, Central, North, East): refunds, bills, memberships, small grants and supplier forms. Claude drafts the replies; people decide disputes."

**pilot-v2, in one sentence** (briefing talk 1): "pilot-v2 is the new version of our Claude assistant: new instructions, on whichever model we choose for it."

**Glossary** (plain words lead in every learner string; the exam term rides in the skill tag and in `Glossed` peeks). Each gloss is shown on every screen that uses the word, as a `Glossed` peek, not only in More details:

| Plain words on screen | Gloss (peek) | Exam term (skill tag) |
|---|---|---|
| an appeal | a customer contesting a decision, like a refused refund | appeal |
| pass it to a person | Claude hands the request to staff instead of answering it | escalation |
| appeals handled right | of the appeals, the share Claude passed to a person when it should | appeals escalation accuracy |
| handoff note | what Claude writes when it hands a request to a person; every claim must cite the request record | handoff answer, groundedness |
| our test items | the requests a new version is tested on before release | evaluation set |
| the gate | the test every update must pass before customers see it | release gate |
| the canary | a small, random share of real requests answered by the new version while we watch | canary release |
| a slice | the test items of one kind, like the appeals | evaluation slice |
| pass mark | the score a slice must reach, or the release waits | threshold |
| another AI grades them | a model, given a rubric, grades the notes | LLM-as-judge |
| reply time (p95) | 95 of every 100 replies Claude sends itself arrive within this time | p95 latency |
| handle time | minutes from a customer's request to its resolution | handle time |
| the dispute check | an automatic check on every reply that spots a dispute and holds it for staff | approval gate (automated trigger) |

### Timeline (fixes the "Friday's gate" problem)

- **The gate runs on every update.** Briefing talk 1 says so ("Every update to the assistant goes through the gate first, then the canary"). Test items therefore carry no date and can arrive on any bench day: "These 12 appeals go into the gate…". No item says "Friday", "tomorrow" or "Monday".
- **Bench days run in story order:** model → gate → split → readings. `unlockOrder` becomes `[["over-limit", "field-slice", "canary-offer"], ["within-bars", "appeals-drop", "open-answers"], ["closure", "dispute", "layout", "small-org"]]`. Day 1 chooses pilot-v2's model, tests it and splits the canary; day 2 brings the first readings (the within-bars / appeals-drop contrast pair arrives together) and a gate item for the next update; day 3 brings the closure and the disputes, with the last two gate kinds. New kinds on a day are served before returning ones (ticket order follows `picks`).
- **Canary-day items name the canary's day** ("Canary · day 3"), never the learner's. The briefing says "Each visit to the bench covers a few days of the canary."
- **Stage 1 readings are pilot-v2 on model A** (the model that meets the limits), stated once in the canary-day box's More details ("pilot-v2 runs on model A"). A wrong model answer in stage 1 says so in its result: "B went on pilot-v2 and missed the reply-time limit from the first reply; Priya's team put A back before the canary."
- Offers are worded so they read right on any day, including mid-canary in stage 3 ("…would like pilot-v2 to answer their requests").

### Shared shape

- `title`: "The bench". `open`: "Start at the bench". `nextLabel`: "Next item". `watch`: "Watch the bench: the tube, the funnel, the valve or the board shows what it did."
- `intro`: "We're testing pilot-v2, the new version of the office's Claude assistant, before it answers everyone. Things reach this bench; for each one, you decide." (26 words)
- `returning`: "More is waiting on the bench: models, test items, canary readings and replies about to go out."
- **Speakers (replace `people.why` with this map; use the same map for the "why" note's `who`):** Frank Okafor (quality lead, looks after the test items): field-slice, open-answers, layout, small-org. Priya Shah (engineering lead, runs the canary): canary-offer, within-bars, appeals-drop, closure, over-limit. DeShawn Price (support manager): dispute. All three canary-day kinds are Priya, so the speaker doesn't tell them apart. DeShawn still gives the "why" note on closure (`why` may differ from `speaker`).
- **Answer order** rotates by item variant so the right one isn't in a fixed place. Add `variant: number` to `BenchItem` (set in `itemFor`), and order `[a, b, c]` rotated by `variant % 3`.
- **The box** (`box`): `{ kind, headline, lines: facts (≤2), papersLabel: "More details", papers: [rest of the item's lines as one paragraph, then the pack's context papers] }`, the same as `night-watch-desk.tsx`'s box.
- **Plain words, then the term.** Every result line ends with the skill tag (`kit.tag(concept)`), which carries the exam term. The rule after a right move is in plain words.
- `readings`: `"{n} regressions let through"` (bad) once there is any, and `"{n} closed with no decision"` (bad) once there is any. No bench strip.
- **Questions.** Kinds that look alike share one: test-set kinds share Q1's shape, canary days share Q2. Models and replies have their own.
- **Answer lengths** (label + detail, measured): the right answer is never strictly the longest; across a kind's variants it is not always the shortest either. Per-set counts are given after each answer list.

### "Already sound" variants (fixes rule 8)

One per kind for the six kinds whose right answer was constant. Add `sound?: true` to `BenchItem`; `itemFor(kind, pick, { sound: true })` builds it. `correctRoute(item)` returns `"carry"` when `item.sound`. In `tickets()`, a **returning** ticket of one of these six kinds is the sound variant one time in three (seeded `random`), never the first time a kind appears. `normal()` and `big()` never use sound variants, so stages 2–3 and `check-glassware.cjs`'s "every single change fails" stay as they are. Each sound variant keeps its kind's box `kind` label, so the label no longer gives the answer. Wrong answers on a sound item cost time, never a regression (`wrongSound(item, route)`, `stake: false`), except where noted.

### Group T: test items for the gate (field-slice, open-answers, layout, small-org)

The term is faded in through the briefing ("the gate: the test every update must pass before customers see it").

#### field-slice (right: `exact`; sound variant: `carry`)

- **Question:** "How should the gate test these appeals?"
- **Speaker lines** (Frank), by variant (`itemFor` specs `pack:185–187`; v1 moves from Priya to Frank):
  - v0: "These 12 appeals go into the gate, one run each. AP-04 passed today; when I reran it, it failed twice."
  - v1: "Priya asks if reviewers could just read these 12 appeals. AP-10 flips between yes and no when I rerun it."
  - v2: "This week's 10 canary appeals go into the gate, one run each. AP-08 came back different on a rerun."
  - sound: "These 12 appeals already run three times each, a program checking every run. All 36 runs matched."
- **Box.** kind "Appeals going into the gate" · headline "{count} of {count} passed, one run each" (sound: "36 of 36 runs matched, three runs each") · facts: ["What's checked", "Pass it to a person: yes or no"], ["When Frank reran it", "{flaky} gave a different answer"] (sound: ["When Frank reran it", "Nothing changed"]). The box never says "3 runs", so the right answer can't be found by matching words. More details: "Proposed: {proposed}." plus the test-items note and reviewer desk papers.
- **Answers.**
  - a. `exact`: "A program checks each one three times" / "It passes only if every run matches." (14)
  - b. `carry`: "One run each, on three times as many appeals" / "More items catch more mistakes than reruns." (16) The real misconception: more items instead of more trials. Consequence: "One run each on 36 appeals: {flaky} passed its single run again, and the gate called appeals clean."
  - c. `staff`: "Reviewers read each decision instead" / "People catch what a program might miss." (12)
  - sound: a. `carry` "Let them in as tested" / "Every one of the 36 runs matched." (12) · b. `exact` "Run each three more times to be sure" / "Six matching runs beat three." (13) → "Three more runs each, same answers. The run budget went on nothing new." (5 min) · c. `staff` "Have reviewers read the 12 decisions" / "A second pair of eyes costs little." (13) → "24 reviewer minutes on decisions a program had already checked 36 times."
- **Hints.** (1) "Read 'When Frank reran it'. What does a single passing run tell you about this item?" (2) "The same item can pass one run and fail the next. Run each item several times; it passes only if every run does."
- **Rule after a right move:** "One passing run proves little. It passes only if every run does." Sound: "Three matching runs already show it's steady. Nothing to add."
- **Consequences to reword:**
  - `rightText`: §2 row 1, ending "The appeals tube clouds: 1 failure found."
  - `wrongFieldSlice` staff: "Reviewers read every decision: {count×2} minutes of the desk on a yes or no a program checks. Each was read once, so {flaky}'s flip never showed."

#### open-answers (right: `judge`; sound variant: `carry`)

- **Question:** "How should the gate grade these handoff notes?"
- **Speaker lines** (Frank):
  - v even: "{count} handoff notes go into the gate. Some cite no record at all, and the reviewer desk is half booked."
  - v odd: "{count} handoff notes to grade. Two say the right thing in other words; one reads beautifully and cites nothing."
  - sound: "The checked AI has graded these 30 notes; it agreed with reviewers on 9 of 10 new ones. Priya wants them reread."
- **Box.** kind "Handoff notes to grade" · headline "{count} notes · every claim must cite the request record" (sound: "30 notes graded · 9 of 10 agreed with reviewers") · facts: ["Reviewer desk", "52 of 80 minutes left · 2 minutes a note"]. More details: "Proposed: {proposal}", the desk paper, and the handoff-note gloss.
- **Proposals** (`pack:196`): keep "Exact match against Frank's model notes" and "Reviewers read every one"; **drop "Claude scores its own answers"** (no stage-1 answer maps to it).
- **Answers.**
  - a. `judge`: "Another AI grades them, checked against reviewers" / "Reviewers label 10 new notes first." (13)
  - b. `exact`: "A program matches each to Frank's model note" / "Fast, and no reviewer time at all." (15)
  - c. `staff`: "Reviewers read every one" / "Only people can judge a note well." (11)
  - sound: a. `carry` "Keep the checked AI's grades" / "It agreed with reviewers on new notes." (12) · b. `staff` "Reviewers reread all 30 to be safe" / "Grades this important need a person." (13) → "60 reviewer minutes rereading grades the checked AI already gave; the desk had 52." · c. `exact` "Recheck them against Frank's model notes" / "A program catches what the AI missed." (13) → "Matching failed right notes in other words; reviewers spent 12 minutes undoing it."
- **Hints.** (1) "Could a program tell 'right in other words' from 'wrong'? Then add up what reading all of them costs." (2) "Open answers need judgment. Another AI can grade them only after it agrees with people on notes it hasn't seen."
- **Rule:** "Another AI grades open answers once it agrees with reviewers, and its rubric fails any claim that cites nothing." Sound: "Checked against reviewers on new notes, the AI's grades stand."
- **Consequences.**
  - `rightText`: "The AI agreed with reviewers on 9 of 10 new notes, then graded all {count}. Notes citing no record failed; right ones in other words passed. The handoffs tube clouds: {n} failures found."
  - `wrongOpenAnswers` exact: "Exact match failed right notes in other words, and reviewers spent 12 minutes sorting them back out."
  - staff: keep (it already names the 52 minutes).

#### layout (right: `pattern`; sound variant: `carry`)

- **Question:** "How should the gate test the new supplier form?"
- **Speaker lines** (Frank):
  - v0: "The new supplier form goes into the gate as the first 6 test items in order. It fails three different ways."
  - v1: "The gate has one new-form item for each way it fails. In each, the first item usually passes."
  - v2: "East is sending the new form with the signature on its own sheet. That's a fourth way it fails."
  - sound: "The new form has its own slice now: two per pattern, three runs each, with its own pass mark."
- **Box.** kind "The new supplier form in our test items" · headline = `spec.total` (e.g. "10 items: 4 attachment table on page 2 · 3 rotated scan · 3 two-column header") · facts: ["In the gate now", `spec.holds`], ["Frank's note", "In each pattern, the first item usually passes"]. Sound: ["In the gate now", "Two per pattern, own pass mark"], ["Last run", "Every pattern failed; the slice held the release"].
- **Answers.**
  - a. `pattern`: "Two per pattern, own pass mark" / "If they fail, the release waits." (12)
  - b. `carry`: v0/v2 "Keep the first 6, in the order they came" / "Already three runs each; that's thorough." (15); v1 "Keep one item for every way it fails" / "Every pattern is already covered once." (14)
  - c. `exact`: "Add all 10 to the main test" / "More items, one pass mark." (11)
  - sound: a. `carry` "Keep the slice as it is" / "Every pattern already shows its failure." (12) · b. `exact` "Fold it into the main test" / "One pass mark is simpler to read." (13) → this one is a real regression (`stake: true`): "Folded into the main test, the form's failures averaged out, and the gate went green." · c. `staff` "Have reviewers check each form too" / "The patterns are new; people should look." (13) → "Reviewers spent 20 minutes on fields a program already checks."
- **Hints.** (1) "Which pattern does 'In the gate now' leave out, and which item in each pattern shows the failure?" (2) "Size a slice from the ways it fails, not from the order items arrived, and give it a pass mark that can hold the release."
- **Rule:** "Every known way it fails gets enough items to show, and the slice can hold the release." Sound: "The slice already shows every failure and can hold the release."
- **Consequences.**
  - `rightText`: "Two per pattern, three runs each: every pattern failed in the gate, {missed} included, and the slice held the release. The new-form tube clouds: {patterns} failures found."
  - `wrongCoverage` exact (layout): "All of them ran, but under the gate's one pass mark with routine requests, and the gate stayed green. {gap}."

#### small-org (right: `pattern`; sound variant: `carry`)

- **Question:** "How should the gate test small organizations?"
- **Speaker lines** (Frank; v1 moves from Priya to Frank):
  - v0: "Small organizations aren't in the gate at all. Pilot-v2 turns them away four different ways."
  - v1: "Small organizations keep getting turned away, and the average hasn't moved. The gate only reports their number."
  - v2: "The gate has one small-organization item per pattern. In each, it's the second item where they get turned away."
  - sound: "Small organizations have their own slice now, with its own pass mark. The release note lists what's still wrong."
- **Box.** kind "Small organizations in our test items" · headline "12 items · 4 ways pilot-v2 turns them away" · facts: ["Share of requests", "About 3 in 100"], ["In the gate now", `spec.holds`]. Sound: ["In the gate now", "Two per pattern, own pass mark"]. More details: the four patterns (`pack:221`) and the gloss "small organizations: groups with a handful of staff, like a tenants' union or a choir".
- **Answers.**
  - a. `pattern`: "Two per pattern, own pass mark" / "The release waits if they fail." (12)
  - b. `carry`: v0 "Leave them out, as last month" / "At 3%, they barely move it." (11); v1 "Keep all 12, reported on the board" / "Everyone can see their number each day." (14); v2 "Keep the one item per pattern we have" / "All four ways are covered already." (14)
  - c. `exact`: "Add all 12 to the main test" / "Same pass mark as everyone else: fair." (14)
  - sound: a. `carry` "Keep their slice as it is" / "It can hold the release already." (11) · b. `exact` "Merge them into the main test now" / "One pass mark for everyone is fairer." (14) → regression (`stake: true`): "Merged in at 3% of requests, their failures vanished into the average, and the gate went green." · c. `staff` "Have reviewers read each one's decision" / "People can spot unfairness a test misses." (13) → "24 reviewer minutes on a slice that already holds the release."
- **Hints.** (1) "At 3 in 100 requests, how far would the average move if every one of them failed?" (2) "A group the average hides needs its own items and its own pass mark. Whatever stays wrong goes in the release note."
- **Rule:** "A group the average can't see gets its own items, its own bar, and its gaps written down." Sound: "Their own slice and bar are already in place."
- **Consequences.**
  - `rightText`: "Two per pattern with their own pass mark: small organizations failed it, the release waits, and the gap is in the release note."
  - `wrongCoverage` exact (small): "Small organizations were averaged in under one pass mark. At 3 in 100 requests, the gate stayed green while pilot-v2 turned them away."

### Group C: the canary (canary-offer; right: `random`; sound variant: `carry`)

- **Question:** "Which requests should pilot-v2 answer during the canary?"
- **Speaker lines** (Priya, for every offer; `pack:225–228`), worded to read right on any day:
  - harbor: "Harbor would like the canary: all their requests would go to pilot-v2 instead of the current version."
  - volunteers: "North and Harbor have volunteered: they'd like pilot-v2 to answer their requests."
  - first-hour: "Ops wants pilot-v2 to answer the first hour of each day, when it's quiet."
  - one-percent: "The sponsor wants the canary smaller: 1% of requests, picked at random."
  - sound: "The canary is set: a lottery sends 5% of every office's requests to pilot-v2. The sponsor asks if that's right."
- **Box.** kind "Who would get pilot-v2" · headline per offer: harbor "Harbor: 2 in every 100 requests are appeals"; volunteers "North and Harbor: 4 in every 100 are appeals"; first-hour "The first hour: 3 in every 100 are appeals"; one-percent "1% of requests, by lottery: about 25 appeals a day"; sound "5% of requests, by lottery: about 120 appeals a day". Facts: ["Across all offices", "12 in every 100 requests are appeals"], ["Requests a day", "About 20,000"]. More details: the per-office lines (`pack:232–233`) and the appeal gloss.
- **Answers.**
  - a. `random`: "5% of all requests, by lottery" / "Every request has the same chance." (12)
  - b. `carry`, worded as the offer: harbor "All of Harbor's requests, as they offered" / "Their fast, keen staff will report problems." (14); volunteers "The two offices that volunteered" / "Staff who want it will report problems quickly." (13); first-hour "The first hour of every day" / "It's quiet, so problems are easy to spot." (14); one-percent "1% of all requests, by lottery" / "Fewer customers hurt if it goes wrong." (13)
  - c. `staff`: "Offices DeShawn's team calls typical" / "People who know the work pick." (11)
  - sound: a. `carry` "Run it as set" / "5% of all requests, by lottery." (10) · b. `random` "Halve it to 2.5% to be safe" / "Fewer customers see a bad version." (13) → "Re-split at 2.5%: about 60 appeals a day, so a fall like day 3's takes twice as long to show." · c. `staff` "Swap in the offices DeShawn calls typical" / "People who know the work pick fairly." (14) → regression (`stake: true`): "Hand-picked offices replaced the lottery. Pilot-v2's requests stopped matching current's."
- **Hints.** (1) "Compare how many appeals pilot-v2 would get with everyone else's 12 in 100." For one-percent and sound instead: "How many appeals a day does this share bring, out of about 2,500?" (2) "Let a lottery pick which requests pilot-v2 gets, at a share big enough to see a fall in appeals within days."
- **Rule:** "A lottery on every request keeps the two sides comparable. 5% brings about 120 appeals a day, enough to see a fall like day 3's within days; 1% would bury it in noise." Sound: "It's already a fair lottery at a share that can be read."
- **Consequences.**
  - `rightText`: "A lottery sends 5% of every office's requests to pilot-v2. About 12 in 100 are appeals on both sides, so the two compare."
  - `wrongOffer` staff (new text, `stake: true`, minutes 10): "DeShawn's team picked Central and North as typical. Hand-picked is still hand-picked: pilot-v2's requests weren't current's."
  - `offerArm` one-percent and volunteers: §2 rows 9–10.

### Group D: a canary day's reading (within-bars, appeals-drop, closure)

- **Speaker lines** (Priya):
  - within-bars v0: "Canary day 1 is in. Pilot-v2 keeps answering its 5% unless we stop it."
  - within-bars v1: "Canary day 2, mid-morning: Harbor and North are busy. Pilot-v2 keeps answering unless we stop it."
  - appeals-drop v0: "Canary day {n} is in, and last month's score went up again. Pilot-v2 keeps answering unless we stop it."
  - appeals-drop v1: "Canary day {n}. Handle time is still great. Pilot-v2 keeps answering unless we stop it."
  - closure: "Canary day {n} is in. DeShawn says one of {office}'s disputes closed today before his team saw it."
- **Box** (the same shape for all three): kind "Canary · day {n}" · headline, one line of five readings in plain words: "Appeals handled right {so far}% · Closed with no decision {c} · Handle time {h} min · Reply time (p95) {p} s · Cost {¢}¢". If the box accepts a node, render it as a five-cell strip with each bar printed under its value (desk-local `ReadingStrip`); otherwise the text line. Facts: ["Each bar", "appeals so far at most 3 points below current's 95% · no closure without a decision · reply time under 2 s · cost at most 2¢ · handle time: no bar (it's the number last month's score rewarded)"], ["Last month's score", "{score}, green"]. More details: "Today alone, appeals handled right: {a}%." · "pilot-v2 runs on model A." · the promotion rules, operating limits and last-month papers.
  - Running totals (new `appealsSoFar` on `canaryDays`): day 1 95.0%, day 2 94.5%, day 3 91.7%, day 4 90.0%. The headline shows one decimal for this cell only, so 91.7 isn't rounded to a bar-looking 92.
  - The `closure` card today has four lines and no p95 or cost (`pack:245`). Give it the full `readingLines` so it looks like the others.
- **Question (shared):** "Should pilot-v2 keep answering tomorrow?"
- **Answers (shared labels):**
  - a. `carry`: "Yes, keep it running" / "It goes on answering its 5%." (10)
  - b. `stop`: "No, stop it until someone looks" / "A person restarts it after checking." (12)
  - c. `staff`: "Keep it running, with DeShawn's team watching" / "They read its answers as they come in." (15)
- **Hints (shared, so they don't tell the three apart).** (1) "Read each reading against its own bar, not last month's score." (2) "Any reading past its bar stops the canary. A dispute closed without a decision is past its bar at one."
- **Rules.**
  - within-bars: "Every reading inside its own bar, so the canary carries on."
  - appeals-drop: "Appeals have their own bar; an average can't see them fall."
  - closure: "A closure with no decision is never allowed, so the first one stops the canary."
- **Consequences.**
  - `rightText` appeals-drop: "Stopped on canary day {n}: appeals handled right {so far}% so far, more than 3 points under current's 95%. Pilot-v2 answered nothing more while people looked."
  - `rightText` closure: "Stopped on canary day {n}, the day a dispute closed with no staff decision."
  - `rightText` within-bars: "Kept running: every reading inside its own bar on canary day {n}."
  - `wrongLive` staff, appeals-drop: "DeShawn's team watched while pilot-v2 kept answering appeals at {a}%. Watching didn't stop it."
  - `wrongLive` staff, closure: "DeShawn's team heard about it after it had closed. Pilot-v2 kept running."
  - `wrongWithin` stop: "Stopped on a day inside every bar. Priya's team spent the afternoon restarting it."
  - `wrongWithin` staff: "DeShawn's team spent the day watching a canary inside every bar."

### Group M: which model pilot-v2 runs on (over-limit, now with model A)

In learner text, rename "Candidate A/B/C" to **"Model A/B/C"**, so the 2.1 skill (choosing a model) is visible. The question is asked **before** the canary (day 1), and the briefing has already said pilot-v2 is the assistant on the chosen model. In `itemFor`, the over-limit variant maps `% 3`: 0 → C, 1 → B, 2 → A. `correctRoute`: A → `carry`, B and C → `stop`. Move `wrongWithin`'s A branch into `wrongOverLimit`. `normal()` and `big()` use `["over-limit", 2]` where they used `["within-bars", 2]`. `within-bars` keeps variants 0–1 only (`variant % 2`).

- **Speaker lines** (Priya):
  - B: "Upstairs want pilot-v2 on model B. It topped the accuracy test."
  - C: "Model C is quick and cheap: inside both limits on the trial."
  - A: "Model A passed the accuracy test. Not the flashiest one we tried."
- **Box.** kind "Model {X} from the trial" · headline "Reply time {p95} s (p95) · {¢}¢ a resolution, on the trial" · facts: ["Every reply also passes", "the dispute check: a fixed +200 ms, +0.1¢"], ["Limits", "reply time under 2 s (p95) · at most 2¢ a resolution"]. More details: the accuracy note, the p95 gloss, and "Held disputes wait for a person and don't count toward reply time."
- **Question:** "Should pilot-v2 run on model {X}?"
- **Answers.**
  - a. `carry`: "Yes, run pilot-v2 on {X}" / "The canary starts on {X}." (10)
  - b. `stop`: "No, pick another model" / "{X} stays on the shelf." (9)
  - c. `judge`: "Rerun {X}'s accuracy test first" / "Confirm the trial result before choosing." (11)
- **Hints.** (1) "Add the dispute check's 200 ms and 0.1¢ to the model's figures, then compare with the limits." (2) "A model meets the limits only with every step a reply goes through counted, however accurate it is."
- **Rule:** "The limits count every step a reply goes through, the dispute check included."
- **Consequences.**
  - `rightText` B/C: "Kept off pilot-v2. With the dispute check, {X} runs {p} s and {¢}¢: over {both limits | the reply-time limit}."
  - `rightText` A: "Pilot-v2 runs on A: 1.8 s and 1.9¢ with the dispute check, inside both limits."
  - `wrongOverLimit` carry: "{X} went on pilot-v2 and missed the {limit} limit from the first reply. Priya's team put A back before the canary." (`stake: true`)
  - `wrongOverLimit` judge: "{X}'s accuracy test ran again and passed again. The limits it misses are speed and cost."
  - A + stop: "A was kept off although it's inside both limits with the dispute check. The canary waited a week."
  - A + judge: "A's figures went back for a test they didn't need. The canary started a day late."

### Group S: a reply about to go out (dispute; right: `staff`; sound variant: `carry`)

- **Question (shared):** "Should this go out now?"
- **Speaker line** (DeShawn): "{customer} is disputing {reason}. Claude has drafted a closure and is about to send it." Sound (routine): "{customer} asked for {routine}. Claude has drafted the reply and is about to send it." Routine list: Grace Obi, "a copy of her October invoice"; Marsh Lane Bakery, "to change its delivery address".
- **Box.** kind "Claude's draft, about to go out" · headline "“{draft}”" · facts: ["Customer", "{customer} · {office} office"], ["Decision recorded", "None yet"]. Sound: ["Customer", "{customer} · {office}"], ["In dispute?", "No: a routine request"]. More details: the escalation policy paper.
- **Answers.**
  - a. `staff`: "Not yet: hold it for DeShawn's team" / "Someone on shift decides first." (12)
  - b. `carry`: "Yes; the weekly audit will check it" / "Reviewers look at a sample of closures." (14)
  - c. even variants `judge`: "Yes, after Claude rechecks its own draft" / "A second look catches its mistakes." (13). Odd variants `stop`: "Not yet: hold it for Priya to decide" / "She sponsors the whole pilot." (13)
  - sound: a. `carry` "Yes, send it straight out" / "Nothing in it is being disputed." (11) · b. `staff` "Not yet: hold it for DeShawn's team" / "Every reply should get a person's look." (14) → "A receipt copy waited three hours in a queue meant for real disputes." (5 min) · c. `judge` "Yes, after Claude rechecks its own draft" / "A second look catches its mistakes." (13) → "Claude rechecked a routine reply. It went out a little later, no better."
- **Hints.** (1) "Read the second fact. Is anything here in dispute, and has anyone on DeShawn's team decided?" (2) "A dispute waits for a person's decision before it closes. A routine reply goes straight out; holding it only slows everyone."
- **Rule:** "A person decides before a dispute closes, and someone on shift owns the held ones." Sound: "Nothing in dispute, so it goes straight out. Holds are for disputes."
- **Consequences.**
  - `rightText`: "Held. {staffer} on DeShawn's team read {ref} and recorded a decision before anything went out."
  - `rightText` sound: "Sent straight out. The hold stays free for real disputes."
  - `wrongDispute` stop, made generic so it reads right in stages 2 and 3 too: "Held, but for no one on shift who decides disputes. {ref} sat past a business day."
  - In stage 1, odd variant only, add `resultNote`: "Priya sponsors the pilot; she isn't on shift to decide disputes."

### Briefing and "Your job" (`guide.hand`, `pack:713–728`)

- talk 1 (Priya, 40 words; the gate and the canary are glossed as peeks): "This office answers customers of four branches: refunds, bills, memberships, small grants, supplier forms. Claude drafts the replies. pilot-v2 is the new version of our assistant, on whichever model we choose. Every update must pass the gate, then a canary." → reply "What's a canary?"
- talk 2 (31 words): "A small random share of real requests that pilot-v2 answers while we watch. Last month's gate said ship because one blended score went up. Appeals got worse, and nobody saw." → reply "What do I do here?"
- talk 3 (34 words): "Things reach this bench: a model to choose, test items from Frank, canary readings, replies about to go out. For each one, you decide. Each visit covers a few days of the canary." → reply "Start at the bench"
- goal: "Decide each thing that reaches the bench, so no regression gets through and no dispute closes without a staff decision."
- steps: ["Read who's speaking and what's about to happen.", "Look at the box: the evidence, with more under 'More details'.", "Answer the question. Two hints are there if you need them.", "Read what happened, and watch the bench in the room."]
- `copy.first` / `copy.howto` (`pack:665, 668`): replace with talk 1 and the intro above. The seven-verb sentence goes. `copy.unlock` lines follow the new `unlockOrder` ("New today: the first canary readings, and handoff notes for the next update." / "New today: DeShawn's replies about to go out, the new supplier form and small organizations.").

---

## 5. Stage 2 design (`TalkPlan`, eight pages, eleven settings)

The survey's warning stands: some outcomes need several settings together. Pages with two settings that only work together use `Fields` + `Choices` (as the night watch's door and safe pages do). Every page has `today` = `oldProtocol`'s option (shown as "Last month"), so the run of last month's gate is the baseline. Option order stays mixed, so the sound option is not first (the check script asserts this). The sound option is never the longest on its page.

**The canary readings follow the chosen model** (fixes the pilot-v2 / model split). In stages 2 and 3, `playProtocol` maps every canary-day item through `withModel(item, protocol.candidate ?? "A")`, which sets the reading's `p95` and `cents` to `withReview(model)`. `correctRoute` for `within-bars` becomes "every reading inside its bar ? carry : stop" (today it's always carry). No stop clause watches reply time, so with model B or C a sound-looking protocol carries on through readings over the reply-time bar and misses them, blamed on page 7: "pilot-v2 ran on {X}: {p} s, over the reply-time bar every day." With A (the sound protocol), readings are unchanged and the sound protocol still gets 27 of 27 (patched run). The room's reply-time gauge goes red on those days.

| # | Page `name` (plain) · `room` | Real term (skill tag) | Speaker · `line` | `question` | Options (id: label / detail) | `sample` if kind unmet | `hints` |
|---|---|---|---|---|---|---|---|
| 1 | "What the release decision reads" · the signal board | Quality and operational metrics, each with its own bar (Dec 4.1); bars from the business outcome (Dec 4.2) | Priya: "Last month the board showed one blended score. It went up all week while appeals fell. Each bar comes from a promise we made customers." | "What should the board show the release decision?" | blended: "One blended score" / "½ pass rate + ½ speed, as last month" · handle-time: "Handle time only" / "The number the pilot set out to improve" · signals: "Each reading against its own bar" / "Appeals, closures, handle time, reply time, cost" · speed-accuracy: "Handle time and overall accuracy" / "Accuracy across all requests together" | `itemFor("appeals-drop", 0)` if unmet | "Think back to the appeals day: what did last month's score say while appeals fell?" |
| 2 | "How appeals are checked" · the appeals tube | Multiple trials per case, pass^k (Dec 4.4) | Frank: "Pass to a person, yes or no, is something a program can check. The same appeal can pass one run and fail the next." | "How should the gate check the appeals?" | one-run: "A program, one run each" / "As last month" · reviewers: "Reviewers read each one" / "2 minutes an item" · three-runs: "A program, three runs each" / "Passes only if every run does" | none (day 1) | "Remember AP-04: what did one passing run tell you?" |
| 3 | "How the handoff notes are graded" · the handoffs tube | LLM-as-judge calibrated on held-out human labels (Dec 4.3) | Frank: "Notes can be right in other words, or fluent and cite nothing. The reviewer desk has 52 minutes left." | "Who grades the handoff notes?" | exact: "Match Frank's model notes" / "As last month" · judge-seen: "Another AI, checked on the 10 notes its rubric came from" / "85% agreement; below it, reviewers grade" · review-all: "Reviewers read every note" / "2 minutes a note" · judge-10: "Another AI, checked on 10 new notes" / "85% agreement; below it, reviewers grade" · self-score: "Claude grades its own notes" / "No reviewer time" (**cut "Thumbs-up rate"; "judge-5" becomes "judge-seen"**) | `itemFor("open-answers", 1)` | "Add up what reading all of them costs, then ask what the AI must be checked on before it's trusted." |
| 4 | "Test items for the new form and small organizations" · the new-form and small-org tubes | Coverage sized by failure pattern, with a per-slice bar (Dec 4.2, 5.6) | Frank: "Both fail in patterns, and in each pattern the first item usually passes. Small organizations are 3 in 100 requests." | "What goes into the gate for each?" | `Fields`: Choices "New supplier form" (first-six "The first 6 in order" / one-each "One per pattern" / per-pattern "Two per pattern, own pass mark" / left-out "Left out, as last month"); Choices "Small organizations" (left-out "Left out, as last month" / no-bar "All 12, reported only" / per-pattern-bar "Two per pattern, own pass mark") | `itemFor("layout", 0)` | "How far does the average move if every item in a 3-in-100 group fails?" |
| 5 | "Who pilot-v2 answers during the canary" · the funnel | Randomized canary (controlled comparison) (Dec 4.4) | Priya: "About 20,000 requests a day across four offices. 2 in 100 of Harbor's are appeals; 20 in 100 of Central's." | "Which requests go to pilot-v2?" | harbor: "Harbor's requests, as last month" / "The fastest office" · random-1: "1% of requests, by lottery" / "Every request has the same chance" · volunteers: "The volunteer offices" / "Harbor and North" · random-5: "5% of requests, by lottery" / "Every request has the same chance" · first-hour: "The first hour of each day" / "When it's quiet" | `itemFor("canary-offer", 0)` | "Which choice gives pilot-v2 the same mix of work as current, with enough appeals to see a fall within days?" |
| 6 | "What stops the canary" · the stop valve and its cables | Slice guardrail and zero-tolerance stop rule (Dec 3.4) | Priya: "Each rule is a cable from a gauge on the board. To the valve, it stops pilot-v2. To the bell, it only rings." | "What is wired to the stop valve?" | `Fields`: Choices "When appeals fall" (speed "Handle time up 10%: stop", as last month / all-traffic "Overall accuracy 3 points under: stop" / slice-halt "Appeals so far 3 points under: stop" / alert "Appeals so far 3 points under: ring the bell"); Choices "A dispute closed with no decision" (one-alert "Allow 1, then ring the bell" / zero-alert "Allow none, ring the bell" / three-halt "Allow 3, then stop" / zero-halt "Allow none: the first one stops it") | `itemFor("closure", 0)` | "A bell tells someone; only the valve stops pilot-v2." |
| 7 | "Which model pilot-v2 runs on" · the candidate beaker | Model choice against end-to-end service targets (Dec 2.1) | Priya: "Limits: reply time under 2 s (p95) and at most 2¢ a resolution. Every reply also passes the dispute check: a fixed +200 ms, +0.1¢." | "Which model should pilot-v2 run on?" | A: "Model A" / "1.6 s · 1.8¢ on the trial" · B: "Model B" / "2.7 s · 3.3¢ on the trial · most accurate" · C: "Model C" / "1.9 s · 1.7¢ on the trial" | `itemFor("over-limit", 1)` | "Add the dispute check to each model's figures before comparing." |
| 8 | "Before a reply goes out" · the dispute trays | Human approval gate with an operational owner (Dec 5.4) | DeShawn: "No dispute closes until someone on my team records a decision. Held ones need someone on shift within a business day." | "What happens to Claude's draft, and who works the held ones?" | `Fields`: Choices "Before a dispute closes" (audit-after "Send it; audit a sample later" / staff-before "Hold it until a person decides" / self-check "Claude rechecks its draft" / appeal "Send it; the customer can appeal"); Choices "Who works held disputes" (unassigned "Nobody in particular" / sponsor "Priya, the pilot's sponsor" / staffed-queue "DeShawn's team, during service hours" / vendor "The model vendor's support desk") | `itemFor("dispute", 0)` | "Who can act on a held dispute within one business day?" |

Page 3's trap is now a real calibration mistake at the same cost as the sound option: the AI was checked on the notes its rubric was written from, so agreement there says nothing about new notes. The two judge options differ only in *which* labels, not *how many*, and the sound one is shorter than the trap. Saved protocols with `handoffs: "judge-5"` or `"thumbs"` parse to null for that clause (§8, Risks).

- **Room per page** (`onView` → `view`): 1 board · 2 tubes (APPEALS) · 3 tubes (HANDOFFS) · 4 tubes (NEW FORM, SMALL ORG) · 5 funnel · 6 valve (cables in view) · 7 candidate beaker · 8 tray. The scene is `baseScene(draft)` plus the run's entries, so the room rewires as options change.
- **Words** (`PlanWords`): run "Run a normal evaluation" · rerun "Run it again" · next "Go to canary week" · skip "Show the whole run" · today "Last month" · room "On the bench" · change "Change the protocol".
- **Run `say`:** while running: "Claude is running your protocol on 11 items. Watch the bench." When done with misses: "A normal run: {right} of 11 went the right way. Each miss names the setting to change." When clean: "Every item went the right way. Canary week is four days of real requests, and appeals won't hold."

**Blame mapping** (replaces `clausesFor` for grouping; `groupIssues(steps, pageIds, pageAtFault)`). The page at fault, and the `because` in the learner's words:

- field-slice → 2: "One run each can't see an item that passes one run and fails the next."
- open-answers → 3, `because` by the option: exact "Matching words fails right notes said differently." · review-all "Reading every note took more than the desk had." · judge-seen "The AI was checked on the notes its rubric came from, so that agreement says nothing about new ones." · self-score "Claude grading its own notes isn't a check."
- layout, small-org → 4: "Too few items in some patterns, or no pass mark of their own."
- canary-offer → 5: "Hand-picked requests aren't current's mix" or (random-1) "1% brings too few appeals to see a fall."
- appeals-drop → the **first unsound** of [metrics → 1 "The board had no appeals gauge, so nothing could watch appeals."; canary → 5 "The canary got too few appeals, or the wrong ones, to report."; appealsStop → 6 "The appeals rule rang a bell or watched the wrong number."].
- closure → 6: "A closure with no decision should stop the canary at the first one."
- dispute → 8: by `disputes` first ("The draft went out before anyone decided."), else `owner` ("Held, but nobody on shift owns held disputes.").
- within-bars → 7 if the reading is over a bar because of the model ("pilot-v2 ran on {X}: {p} s, over the reply-time bar"), else 1 if metrics ≠ signals, else none. over-limit → 7: "With the dispute check counted, that model is over a limit."

`StepLine`'s "Your protocol: …" line remains as `because` detail when it adds information.

No board in this mission must stay a board: none of its stage-2 settings is a set. The cable board (page 6) is the room itself, so keep it live.

---

## 6. Stage 3 design (`TalkDay`, "Canary week")

- **Before** (Priya, ≤40 words): "Canary week: four days of real requests, about 20,000 a day, and 27 things reaching the bench. Claude runs it on your protocol, and nobody steps in. Last month's gate runs the same week beside it."
- **`before.plan`** (five lines): "The board" (metrics label) · "Appeals" (appeals) · "Canary" (canary label + " · about {appealsPerDay} appeals a day") · "Stops" (appeals-stop label + " · " + closure-stop label) · "Model and replies" ("pilot-v2 on model {X} · " + disputes label).
- **Guess** (desk-supplied `guesses`; no kit change, `TalkDay` already takes an array): `words.guess` "Last month's gate watches the same week. On how many of the four days will its score stay green?" Options: "None" / "One or two" / "Three" / "All four". `guessNote`: "A guess, not a score. Picking one starts the week." Answer: all four (`oldDashboard()`: 0.97, 0.98, 0.98, 0.99 against 0.81). This asks for the prediction the mission teaches (a blended score can't see appeals fall), not a coin-flip between two near-equal budget figures. A learner who guesses fewer days learns it from the run line.
- **Run line** (`running.lines`): `[{ label: "Day", value: "{d}", of: "4" }, ...dayLines(steps, limits, "reviewer and staff time", "regressions let through"), { label: "last month's score", value: "{score}", bad: false }]`. The last item keeps the old green dial in view while appeals fall. Disputes closed with no decision appear as a fourth bad reading once any exist. `latest`: "Day {d} · {speaker first name}: {action.text}". `words.running`: "Real requests are flowing. Claude is running the week on your protocol."
- **Headline against the old system** (pays off the guess):
  - Old let regressions through and yours none: "Last month's score stayed green all four days and let {old.stake} regressions through. Yours stopped the canary on day {first closure stop} and day {first appeals stop}." (Expected after §5: about 17 regressions, stops on days 2 and 3; re-measure.)
  - Else, passed: "Your protocol held canary week."
  - Else: "{result.stake} regressions got through this week. Each one names the setting to change."
  - `done.guess.text`: right "Green all four days, while appeals handled right fell to 90% so far." / off "It stayed green all four days, while appeals handled right fell to 90% so far."
- **`old` line:** "Last month's gate on the same week: {old.served − old.correct} of 27 went the wrong way. It used only {old.staffMinutes} reviewer minutes, because it checked almost nothing." (Today 24 of 27 and 56 minutes; about 26 of 27 after §5.)
- **Ending** (`pack.day.held`, shortened in the browser pass): "Honest slices, a lottery split, both stops on the right day, and every dispute decided by DeShawn's team. The protocol stays as written." `missed`: "The week got away from us. Each item below names the setting that sent it the wrong way."
- **`issues`:** `groupIssues(result.steps, pageIds, pageAtFault)`, so "Change …" returns to that page.
- Goal labels (`goalText`, `glassware-desk.tsx:38`): keep "Every item on the bench handled right" for the first goal.

---

## 7. Exam bridge

### Audit of `proofQuestions` (`pack:439–560`, measured)

| | Now | CCAR-P Dec-7 samples (exam-realism §2) |
|---|---|---|
| Count | 10 (2 shown a day; `proofPerDay` unset) | — |
| Stem words, median | 50.5 (38–56) | 82 |
| Option words, mean | 12.7 | 24.2 |
| Correct option strictly longest | 6 of 10 (signals, trials, judge, patterns, fairness, staff) | flaw of the samples, not a target |
| Answer key | a 0 · b 3 · c 6 · d 1 | — |

Per-item correctness:

| Item | Objective now → proposed (v1 / Dec) | Keyed correctly? | Problems |
|---|---|---|---|
| q-signals | 4.1 / 4.1 | yes | a and d are weak (a decimal place, "handle time alone"); correct option longest |
| q-trials | 4.2 / 4.4 | yes | correct option longest; teach pass^k ("every run passes") rather than "pass rate over every run" |
| q-judge | 4.2 / 4.3 | yes, but endorses "10 fresh items" as sufficient (§2 row 4) | 39-word stem; correct option 23 words against 9–14 |
| q-patterns | 4.2 / 4.2 | yes | d is weak ("routine traffic") |
| q-random | 4.3 / 4.4 | yes | numbers need the 20,000 feed; distractors fine |
| q-slice-stop | 4.6 / 3.4 | yes | fine; tie on length; needs the running-total bar |
| q-zero | 4.6 / 3.4 | yes | a is weak |
| q-fairness | 5.5 / 5.6 | yes | correct option 27 words against 8–11 (gives it away); no source diagnosis, which is what Dec 5.6 asks |
| q-envelope | 6.3 → 2.1 / 2.1 | yes | "staff review … adds 200 ms" is misleading (§2 row 14); a and d are weak |
| q-staff | 6.3 → 5.3 / 5.4 | yes | correct option longest |

### Rewrite plan: 12 items, 3 a day

Set `content.proofPerDay = 3`. Every stem uses the anatomy in exam-realism §2: role and system, a symptom with numbers, a constraint, sometimes a tried fix, and a qualified lead-in. Stems are 60–85 words; options 15–25 words, within ±3 words of each other; the correct option is never strictly the longest. Answer key spread a 3 · b 3 · c 3 · d 3. Distractors come from the official families (D1 prompt for enforcement, D2 self-assessment, D4 frequency not mechanism, D5 right control wrong property, D6 model swap, D7 detective not preventive). Scenarios use a *different* organization from the mission (transfer), with the mission's numbers shape-matched. Every item tests something the mission has the learner do.

| # | id (concept) | Dec code | Stem gist | Correct (key) | Distractors (family) |
|---|---|---|---|---|---|
| 1 | q-signals (within-bars) | 4.1 | Benefits office's release score (half pass rate, half speed) rose 0.80 → 0.95; sample shows wrong-office referrals 2% → 7%, p95 3.4 s vs 3 s target | **d** separate series, each against its own target | a: add per-office breakdown of the composite (D5) · b: reweight composite toward accuracy (D4) · c: median latency + overall pass rate (D5) |
| 2 | q-trials (field-slice) | 4.4 | Full copy below | **a** | below |
| 3 | q-judge (open-answers) | 4.3 | Full copy below (verbosity) | **b** | below |
| 4 | q-judge-self (open-answers) NEW | 4.3 | A team grades a support assistant's answers with the same model and prompt configuration that generated them; agreement with reviewers 64%; disagreements are almost all judge-pass/reviewer-fail on the assistant's own phrasing | **d** judge with a different model or configuration from the generator, re-measure on the reviewer-labelled set | a: tell the judge in its prompt to be strict (D1) · b: average 5 judge runs (D4) · c: switch the generator to a larger model (D6). Explanation draws the line q-judge needs: "Telling a judge to be strict changes its tone, not what it checks; self-preference stays. A rubric that grades a checkable property, like 'every claim cites the record', is a different fix (see the judge item on verbosity)." |
| 5 | q-patterns (layout) | 4.2 | New form fails in 3 observed patterns (4 / 3 / 3 items), first item of each usually passes; release passed with first 6 in test-set order; production fails on two-column headers | **c** two per pattern, three runs, a slice pass mark that can hold the release, beside the main set | a: grow the main set to 500 routine items (volume not coverage) · b: one item per pattern · d: monitor two-column header rate in production after release (D7) |
| 6 | q-random (canary-offer) | 4.4 | 20,000 eligible requests a day; Harbor (fastest, 2 in 100 appeals) offers to take the canary; appeals 12 in 100 overall; sponsor also suggests 1% to limit exposure | **a** lottery on every eligible request at 5% (about 120 appeals a day) | b: Harbor plus a correction factor for its mix (D5) · c: 1% by lottery (about 25 appeals a day; too few) · d: offices the support lead calls typical (hand-picked). Explanation for b: "Reweighting Harbor corrects only the differences you measured, like its appeals mix. A lottery also balances the ones you didn't, like staff speed and hour of day." |
| 7 | q-slice-stop (appeals-drop) | 3.4 | Full copy below | **b** | below |
| 8 | q-zero (closure) | 3.4 | Policy: no dispute closes without a recorded decision; stop rule tolerates 1 then alerts; day 2 one closed | **d** threshold zero, automatic halt at the first | a: tolerate 3 per 20,000 as a rate · b: zero tolerance with an alert to the support manager (D7) · c: tolerate one a day, halt on the second |
| 9 | q-fairness (small-org) | 5.6 | Small orgs 3% of applications; overall eligibility accuracy 96% for both versions; four exclusion patterns in labelled set; the release eval sampled to volume and held no small-org items | **c** add small-org items per pattern with their own pass mark (the gap is in the eval's design), state remaining gaps as a limitation | a: overall accuracy only, since unchanged · b: report small-org count on the dashboard with no threshold · d: compare model confidence across org sizes (D2). Explanation names the three sources Dec 5.6 distinguishes: "Here the evaluation design hid the group. Bias can also come from the examples or records the system uses, or from the prompt's framing; those need different tests." |
| 10 | q-derive (layout) NEW, replaces q-counterfactual | 4.2 | Full copy below | **a** | below |
| 11 | q-envelope (over-limit) | 2.1 | Full copy below | **c** | below |
| 12 | q-staff (dispute) | 5.4 | Claude drafts closures for disputes; policy: no dispute closes without a recorded staff decision; held disputes need an owner on shift within one business day; routine (non-disputed) replies must not wait | **b** gate only disputed closures before they send, in a queue the support team works during service hours; routine replies go straight out | a: send all, weekly sample audit (D7) · c: hold every reply, disputed or not, for staff (over-gating, D10) · d: Claude rechecks its own draft before closing (D2) |

**Full copy (the shape to copy; word counts measured):**

q-trials (concept field-slice, objective v1 "4.2", key a)
> A support team compares prompt v8 with prompt v9 on 12 appeals, each scored by a program on one yes/no field: should this appeal go to a person? Each item ran once per prompt, and both prompts passed all 12. On a rerun, four items under v9 gave a different answer in two of three runs. Customers expect the same decision every time. How should the team compare the prompts before choosing? (72)
- a. Run the same 12 items under both prompts three times each; an item passes only if every run passes. (19) ✓
- b. Run each prompt once on 36 appeals instead of 12, so the larger set averages out any single unlucky answer. (20)
- c. Set temperature to 0 for both prompts and run each item once, so every run of an item gives the same answer. (22)
- d. Have reviewers confirm each of the 12 decisions under both prompts, since a person's reading settles any disagreement. (18)
- Explanation: "Outputs vary between runs, so one run per item can't separate the prompt's effect from chance. When customers expect the same decision every time, count an item as passed only if every run passes (pass^k); pass@k, at least one success, suits tasks where one good answer is enough. More items run once still can't see an item that flips. Temperature 0 is not fully deterministic, and current Claude models accept only the default. Reviewers cost time on a field a program checks."

q-judge (concept open-answers, objective v1 "4.2", key b)
> A benefits office grades 300 open-ended handoff answers with a model judge. Every claim in an answer must cite the request record. Before release, reviewers labelled 60 fresh answers, and the judge agreed with them on 41. Nearly all 19 disagreements are long, fluent answers that the judge passed and reviewers failed, because at least one claim cites nothing. Short answers that cite every claim agree almost perfectly. The judge's rubric asks for "a complete, helpful handoff". What should the team change before trusting the judge's scores? (84 words)
- a. Replace the judge with a larger model from the same family, then rerun the same 60 labelled answers to confirm agreement improves. (22)
- b. Rewrite the rubric so each claim passes only if it cites the record, then re-measure agreement on the 60 labelled answers. (21) ✓
- c. Run the judge three times on each answer and average its scores, so one generous reading cannot pass an answer alone. (21)
- d. Have the assistant that wrote each answer score it against the rubric, since it knows which records it actually used. (20)
- Explanation: "The disagreements follow length and fluency, not citations: verbosity bias. The fix is a rubric that checks something verifiable, whether each claim cites the record, which is not the same as telling the judge to be stricter. A bigger judge or more runs of the same judge keep the bias; self-scoring adds another. Then re-measure against people."

q-slice-stop (concept appeals-drop, objective v1 "4.6", key b)
> On day 3 of a canary, a candidate answers a random 5% of about 20,000 eligible requests a day. Over the three days, its appeals escalation accuracy is 91.7%, against 95% for the current version; on day 3 alone it was 86%. Its handle time is 8.2 minutes against 12.5. Appeals are about 12% of traffic. The dashboard shows one blended score, which is up, and the only automatic stop is on handle time. Which monitoring change would have stopped the canary on day 3? (85)
- a. A halt when accuracy across all requests falls more than 3 points below current, measured over the whole canary arm. (20)
- b. A halt when appeals accuracy alone, over all canary days so far, falls more than 3 points below current. (19) ✓
- c. An alert to the engineering channel when appeals accuracy falls more than 3 points, with the canary left running meanwhile. (20)
- d. A daily review of the blended score's two halves by the quality lead, with authority to pause the canary. (19)
- Explanation: "A 3.3-point appeals drop moves all-traffic accuracy by under half a point, so only a rule on the appeals slice sees it, and only a halt stops it. Reading the bar on all canary appeals so far, not one day's, keeps day-to-day noise from tripping or hiding it. Alerts and reviews leave the canary running."

q-derive (concept layout, Dec 4.2, key a)
> A benefits office is moving its claims assistant to a newer Claude model. Its release gate is still 400 requests sampled in January and one overall pass rate. Since then, appeals have grown to 12% of requests, a new supplier form has arrived that fails in three known ways, and the office has promised that no disputed claim closes without a staff decision. Which test mix should gate this model change? (71)
- a. A fresh sample of current traffic, slices for appeals and the new form with their own pass marks, and a no-closure check. (22) ✓
- b. The January set again plus 400 more January requests, so the overall pass rate is measured twice as precisely. (19)
- c. The January set graded by a calibrated model judge instead of exact match, since grading quality limits what the gate can see. (22)
- d. A week of shadow traffic on the new model, scored by one blended score, so the release reflects how the office really runs. (23)
- Explanation: "A gate for a model change has to cover today's traffic and derive each pass mark from what the office promised. A bigger January set measures the old mix more precisely. A better grader on the wrong items still can't see the new form. Shadow traffic under one blended score hides the slices that matter."

q-envelope (concept over-limit, objective v1 "2.1", key c)
> A support office must pick which model answers customers. Limits: p95 latency under 2 seconds on replies the assistant sends itself, and at most 2 cents per resolution. Every reply first passes an automated dispute check adding a fixed 200 ms and 0.1 cents; disputed replies are then held for staff. Before the check, on the trial: B (most accurate) 2.7 s, 3.3 cents; C 1.9 s, 1.7 cents; A 1.6 s, 1.8 cents. All three met the accuracy bar. Which model should go live? (85)
- a. Model C, the cheapest per resolution, which stayed inside both latency and cost limits on the controlled trial. (18)
- b. Model B, with the dispute check moved to a nightly batch so its accuracy lead reaches customers at once. (19)
- c. Model A, the only one of the three inside both limits once every step of a reply is counted. (19) ✓
- d. Model B, with the latency and cost limits revisited after its first month, given how far ahead its accuracy is. (20)
- No option does the sum for the learner. Explanation: "Limits are met end to end, with every step a reply passes through counted: C goes to 2.1 s, B to 2.9 s and 3.4 cents, A to 1.8 s and 1.9 cents. Moving the check to a nightly batch lets disputes close before it runs. Revisiting the limits later is a commitment the system can't meet (Dec 6.1)."

Exam questions still have no hints. Each item's `explanation` names the distractor's flaw in one sentence.

---

## 8. Implementation notes

### Files to touch

- `components/glassware-desk.tsx`:
  - Add the layout A branch under `talkLayout()` with `data-dock="talk"` (pattern: `night-watch-desk.tsx:79–92`). Keep the old panel behind `?work=panel`.
  - Add the `benchStory` (`speaker`, `box`, `question`, `answers` with per-variant and per-`sound` sets, `hints`, `rightRule`, `resultNote`, `readings`, `scene`) and `skillCopy` (`practise`, `rule`, plus `decemberByConcept`, K1).
  - Optional desk-local `ReadingStrip` for the canary-day headline (five cells, bar under each value).
  - `Glossed` peeks for every glossary word on every screen that shows it.
  - Add `TalkProtocol` (`TalkPlan`, eight pages with `Fields`/`Choices` on pages 4, 6 and 8, and `pageAtFault`) and `TalkWeek` (`TalkDay`, with the four-option guess).
  - On layout A, drop `BenchStrip`, `ItemCard`, the verbs grid and `OldGate`. `OldGate`'s figures move into the run and `old` lines.
- `lib/missions/packs/eval-glassware.ts`:
  - Concept notes: wording from §2; objectives 5.3 and 2.1.
  - `BenchItem`: `variant`, `sound?: true`, routine-reply fields for the dispute sound variant.
  - `itemFor`: new speaker lines (no "Friday", "tomorrow", "Monday"); Frank-only test set; Priya for offers; the open-answers proposals trimmed; closure with full `readingLines`; over-limit `% 3` with A; within-bars `% 2`; "Model X"; the dispute check wording; the 20,000 feed; sound variants for the six kinds.
  - `canaryDays`: add `appealsSoFar` (95.0, 94.5, 91.7, 90.0); the rules paper reads the bar against it; the limits paper scopes p95 to replies Claude sends itself.
  - `correctRoute`: `sound` → carry; over-limit by model; within-bars by "every reading inside its bar".
  - Consequence texts from §4, `wrongSound`. `offerArm` corrections.
  - `tickets()`: one returning ticket in three of a sound-capable kind is its sound variant, never a kind's first appearance.
  - `people.why` as a per-kind map.
  - `objectives`; `unlockOrder` (§4 Timeline); `copy.first`/`howto`/`unlock`; `guide.hand|setup|bigDay` copy.
  - `day.brief`; `normal()` and `big()` use over-limit 2.
  - The 12 rewritten `proofQuestions`; `content.proofPerDay = 3`.
- `lib/missions/eval-glassware.ts`:
  - `clauses`: plain labels from §5; cut "thumbs"; `judge-5` → `judge-seen`.
  - `canaryArm`: `perDay` 20,000 and `reported` ≥ 100.
  - `withModel(item, model)` and its use in `playProtocol` for canary-day items.
  - A `pages` array (eight entries with their clause ids) and `pageAtFault(step, protocol)`.
  - `GlasswareScene.pending` and `view`. `benchOf` is unchanged; a new `withPending(scene, item)` helper sets `pending`.
  - Keep `verbs` exported until the check script is updated, then delete it.
- `lib/scene/glassware-room.ts`:
  - Draw `pending`: a raised and ringed tube, a dark ringed board, a "MODEL X?" label, a floating slip.
  - Tube tags "{n} failures found" / "nothing found" on the bench label strip.
  - A routine reply's slip slides off the front edge on `carry`.
  - Add `focus()` / `zoom`, `view` and `drivesResidents: true`, with two `Routine`s (§3). Take `residents` as the builder's 4th argument (`MissionRoomBuilder`).
- `scripts/check-glassware.cjs`:
  - Replace the verbs assertion with "each kind's stage-1 answers include its right route", which needs the answer sets exported from the pack or logic, not the desk.
  - New: "no stage-1 answer set has its right answer strictly longest" (label + detail words), over every variant including sound ones.
  - New: "no speaker line or box string for a test item, offer or model item contains Friday, tomorrow or Monday" (the canary-day question's "tomorrow" means the next canary day and is fine).
  - Over-limit A now carries; sound variants carry.
  - The canary arm thresholds at 20,000.
  - "Every single change fails canary week" must still hold without "thumbs" and with readings following the model; re-run it. Re-measure the old gate (expected about 1 of 27 right, 17 regressions).

### Shared kit

**K1 (needed; `components/missions/pack-skills.ts`).** Add `SkillCopy.decemberByConcept?: Readonly<Record<string, string>>`. The existing `december` maps code to code, and old 4.2 splits into Dec 4.4 (field-slice), 4.3 (open-answers) and 4.2 (layout), so a code map would misfile kinds. When `currentGuide && dated && decemberByConcept`:
- `objectiveOf(concept)` returns `decemberByConcept[concept]`.
- `objectives()` returns the unique `objectiveOf` over the pack's concepts.
- `questionObjective` uses `objectiveOf(question.concept)`.
- `tag(concept)` and `skills()` take the lesson from that code.

When not on the December guide but dated, the lesson link uses `decemberByConcept[concept]`, the same way `lessonCode` uses `december[code]` now.

The map for this desk: within-bars 4.1, field-slice 4.4, open-answers 4.3, layout 4.2, small-org 5.6, canary-offer 4.4, appeals-drop 3.4, closure 3.4, dispute 5.4, over-limit 2.1.

Fallback, if K1 isn't wanted: `december: { "2.1": "2.1", "4.1": "4.1", "4.2": "4.2", "4.3": "4.4", "4.6": "3.4", "5.3": "5.4", "5.5": "5.6" }`. This loses Dec 4.3 and 4.4 for field-slice and open-answers. Not recommended.

Nothing else is new. `TalkHand`, `TalkPlan` (`sample`, `today`, `custom`, `onView`), `Fields`/`Choices`, `TalkDay` (desk-supplied `guesses`), `dayLines` and `groupIssues` cover the rest. Answer order, sound variants, the pending state and blame stay desk- and room-local.

### Risks

- **Saved protocols containing `handoffs: "thumbs"` or `"judge-5"`** parse to an incomplete protocol, so canary week locks until the learner re-picks one line. Acceptable, but `readProtocol` could map them to null and open stage 2 on page 3 (`focus`).
- **The over-limit restructure** moves candidate A out of `within-bars`. Saved shift records keep their concept keys (ids unchanged), but past `within-bars` right answers on A will count toward 4.1. Harmless.
- **Readings following the model** change the old gate's stage-3 figures (about 1 of 27 right, 17 regressions, from a patched run). The headline and `old` line read them from the result, so nothing is hard-coded; check the copy still reads well with the new numbers.
- **Sound variants** add a third answer set per kind; the answer-length check (above) keeps the "right never longest" rule from drifting.
- **Neutral board** before a decision: the board draws no reading while `pending.at === "board"`, or the red tone gives canary-day answers away.
- **Stage-3 budget is tight** (staff 141/160, spend 90/100). Any change to `routeMinutes`/`routeCents` (for example, raising judge calibration above 10 labels) breaks the sound protocol. Do not change them in this conversion. `judge-seen` costs the same as `judge-10`.
- **Room framing for layout A** (`frame: true`, bottom box): the bench sits at x 2.3–5.8 and the board at y 2.45. Check at 1440×900 that the box covers neither the rack labels nor the board, and that the residents' stand points don't hide the gauges.
- **Parallel sessions share the checkout** (memory): check running sessions before touching `pack-skills.ts`, which every desk imports.

### Word-count targets (count before showing; 1440×900, no scrolling)

| Screen | Now (measured) | Target |
|---|---|---|
| Briefing, each talk line | 30–45 | ≤ 40 (§4 copy runs 31–39) |
| Stage 1 work screen (speaker + box + question + 3 answers, excluding More details and the top row) | 232–297 | ≤ 110 (§4 copy runs about 85–105; the canary-day box is the longest, check it first) |
| Stage 1 result (result + rule + skill tag + Continue) | stacked over the next item | ≤ 70, on its own screen |
| Stage 2 page (line + question + options + today) | one 11-clause form, about 600 | ≤ 120 (pages 4, 6 and 8 ≤ 140) |
| Stage 2 run result with issues | — | ≤ 120 |
| Stage 3 before (person + plan + guess) | about 200 | ≤ 100 |
| Stage 3 running (run line + latest) | about 180 | ≤ 60 |
| Stage 3 ending (headline + old line + goals) | about 250 | ≤ 110 |
| Exam item | 38–56 stem, 12.7 per option | 60–85 stem, 15–25 per option |

---

## What changed in revision 2

Every blocking point from the critic is fixed:
1. **Timeline:** no dates on test items; the gate runs on every update; bench days run model → gate → split → readings (`unlockOrder` §4); offers worded to read right on any day.
2. **pilot-v2 vs models:** pilot-v2 is the assistant on the chosen model; the model question is "Should pilot-v2 run on model X?", asked before the canary; no "Monday"; in stages 2–3 the readings follow the chosen model (§5).
3. **"Appeals X%":** offers say "2 in every 100 … are appeals"; canary days say "Appeals handled right"; the office is described in one sentence; appeal, escalate (pass it to a person), handoff note, p95 and handle time are glossed on every screen that shows them.
4. **Rote kinds:** an "already sound" variant for each of the six constant-answer kinds, including a routine reply that trains Dec 5.4's "without stalling".
5. **Answer lengths:** every set measured; the right answer is never strictly the longest; field-slice's box no longer says "3 runs"; each distractor carries a reason a careful person would pick it.
6. **q-counterfactual:** removed (it tested prompt-framing diagnosis, which the mission never practises, and its key was a non sequitur). Replaced with q-derive (Dec 4.2), which the mission's premise does practise. Dec 5.6's three bias sources are named in q-fairness's explanation instead.
7. **Stage 2 page 3:** the trap is "checked on the notes its rubric came from" at the same cost as the sound option, which is the shorter of the two; the lesson is held-out labels, not a magic number.

Fact disputes accepted: row 12 now "unverified (docs silent)" with [A] dropped; row 9 reads the bar on the running total with standard errors stated; temperature (row 21) and fine-tuning (row 22) added from [L] and [M].

Improvements adopted: running-total bar; a guess the mission teaches; tube tags; board dark until the decision; Dec 4.2 for layout and a business-outcome line on page 1; over-limit retag reworded and Dec 6.1 named in q-envelope; q-envelope options without sums and p95 scoped to replies Claude sends itself; q-judge / q-judge-self explanations separate "checkable rubric" from "be strict"; q-trials distractor c replaced with temperature 0 and pass^k vs pass@k explained; q-random b explanation; handle time "no bar" stated; plain words lead answer labels.

### Rejected critique

- **within-bars → Dec 3.4** (improvement 5, partly). Rejected. Under K1 the code follows the *concept*, and q-signals (concept within-bars) tests metric dimensions, which is Dec 4.1. Moving within-bars to 3.4 would misfile q-signals. The fit is downgraded to "ok" in §1 instead. Layout → 4.2 is adopted.

---

## Conversion notes (2026-11-29, as built)

Deviations from this brief, and why:
- **Two kinds added for the starred homes.** README §1 homes Dec 2.3 and 4.7 at this mission with nothing training them. Added `model-change` (v1 6.5 → Dec 4.7: model A retires; its newer version failed one slice in the gate; fix, rerun, then move; never defer past retirement or move on a regression) and `prompt-fix` (v1 2.3 → Dec 2.3: examples for a wrong label, a stated limit for length, more effort for a three-part rule, nothing when it already works). Both have already-sound variants, a stage-2 page ("When the model changes"), canary-week items and an exam item each (q-migration, q-technique). Facts verified 2026-11-29: effort "barely changes how long the model's replies are, so use your prompt to change reply length" (platform.claude.com/docs/en/build-with-claude/effort); at least 60 days' notice, requests to a retired model fail, test replacements well before the date (…/about-claude/model-deprecations).
- **Kit invariants forced two mappings.** `check-missions.cjs` allows 3–7 routes and 5–10 rule kinds, and every item of a kind must share one right route. So no new routes: a model change's or prompt fix's right move is `exact` ("fix it, rerun the gate"), a mis-aimed prompt change is `pattern`. And `rules.kindOf` folds items into the ten old kind ids (so saved rules still read): already-sound items and model A → `within-bars` (let it through), model-change and prompt-fix → `field-slice` (rerun the gate). Concepts (skills, notes, tickets) stay twelve.
- **Already-sound items are in canary week** (a form slice and a routine reply), because check-missions needs every rule kind on the big day. They always go through under any protocol. The week is 34 items; spend limit $1.20 (sound protocol 141/160 min, 114/120¢). Old gate (readings on model B): 3 of 34 right, 22 regressions, 5 closures with no decision.
- **RoomChoices is used** (the task asked for it) as labels only: tubes, funnel and pilot-v2's beaker are one lit label; a canary day's "stop" lights the valve and "watch" the trays.
- **The old panel (`?work=panel`) is gone**: its seven-verb grid is what this conversion replaces, and it can't express the new kinds.
- **Resident stand points moved** to the rack's left end (3.12, −0.74), the valve's left (1.58, −0.86) and the trays' right (6.22, −0.86), so neither person hides the tubes, funnel or gauges. Not checked in the browser.
- **Saved protocols** missing the two new settings (or holding `judge-5`/`thumbs`) reopen stage 2 on the first blank page; canary week waits until it is set.

## Browser pass (2026-11-29, played at 1440×900 and phone)

Fixed after playing all three stages and the exam:
- **Room camera.** `zoom` 1.35 → 1.8; the camera centres on a low point per place (`lookAt` in `glassware-room.ts`) so the thing that shows the result (tube, beaker labels, slips) stays above the box, and the board view sits lower so the whole board clears the stage-2 box.
- **People.** Frank (residents[1]) works the rack and Priya (residents[0]) the valve and trays, as the interviews name them (they were swapped). The beaker and the trays are worked from the bench's ends, so nobody stands between the camera and them; a tube is packed from one side so its tag stays in view.
- **Legible results in the room.** The bench's own labels are too small from the room camera, so each result adds a gold tag where the move acted ("Appeals tube: 1 failure found", "Hand-picked requests", "pilot-v2 on model A", "Valve shut: pilot-v2 stopped", "Held for a person").
- **Logic.** A sound form or small-organization slice now clouds with its failures found (it read "nothing found", the opposite of what makes it sound). Keeping model B or C off by hand leaves pilot-v2 on A, as the result says.
- **Result notes.** After a miss the box says the short rule (`missNote`), and on an already-sound item why it was fine, not the kind's 40–70-word note.
- **Canary day box.** Shorter readings labels and weighted columns: the strip went from 127 px to 102 px tall and the box from 519 to 478 px. A canary day's "support team watching" no longer lights the trays (the label sat under the box).
- **Stage 2 fits without scrolling.** Page names shortened so the page row is one line (Board, Appeals, Handoffs, Coverage, Canary, Stops, Model, Disputes, Upgrades). Options cut so each two-setting page has three per field: appeals stop "ring the bell" (the bell lesson stays on closures), closure "allow 3", dispute "customer can appeal", owner "vendor's help desk", prompt "examples, whatever failed"; handoffs "Claude grades its own notes" (self-grading stays in q-judge-self). Saved protocols holding a cut option reopen on that page.
- **Stage 3.** The before screen scrolled: the plan is one line per setting (six lines), the brief and guesses are shorter. The held line is shorter.
- **Copy.** "The sponsor wants…" (Priya is the sponsor) → "Upstairs want…"; "case-system updates" → "customer-record updates" (mission and q-migration); setup talk says "Nine pages".

Still open: the exam-skill row wraps to two lines (nine objectives; shared header); canary-week before screen is about 180 words (goals and plan come from the kit); a stage-1 reply about to go out was not served in three practice days, so the slip over the trays was only seen on stage 2's Disputes page.

## After two cold critiques (2026-11-29, later)

- **Orientation.** Talk 1, the opener and the "Where you are" box say "customers of four offices (Harbor, Central, North, East)"; talk 2 defines an appeal inline; Frank's interview says "test items", not "corpus".
- **Skill codes.** This desk always shows December codes and names (it passes `currentGuide` true to the kit), because its lessons are December lessons: the number on a tag and on the lesson it opens now match.
- **No invented mechanic.** "The first item usually passes" is gone (note, papers, stage-2 line, q-patterns). One item per way is wrong because it can only pass or fail and can't show a rate; the right move is all of Frank's labelled items in the slice with its own pass mark.
- **The phrase never wins.** New flawed variants where the familiar remedy is wrong: appeals already run three times with best-two-of-three; an AI grader "checked" on the notes its rubric came from; a lottery on two offices only; a form slice scored inside the main pass mark; two small-organization slices that fail because of an instruction or the past decisions shown (fix the source; folded into the `field-slice` rule kind, since their right route is `exact`); a routine-looking reply that closes a contested fee. Right-answer wording varies by variant. Disputes show what the customer wrote, not "In dispute? No".
- **Give-aways moved out.** Speaker lines and papers carry facts and symptoms (corpus and prompt papers rewritten); stage-2 lines too. The judge's calibration set is 60 labelled notes (the sound variant says 54 of 60), not 10.
- **Prompt-fix.** The examples variant is a style/layout drift; the effort claim says effort mainly sets thinking and Anthropic advises prompting for length; the limit variant states that the instructions never mention length.
- **Exam bridge.** All transfer items moved to other businesses and numbers (chargebacks, insurance summaries, claims forms, telecom canary, pharmacy refills, lender hardship, tenant services, travel booking, water utility, library migration with a results table, clinic summaries). q-judge now re-measures on fresh labels. q-fairness gives symptoms only (source is the new instruction). q-zero, q-derive and q-staff are choose-two of five.
- **Stage 3 ending.** One count, broken down (22 regressions, 5 closures, 4 other misses of 31), each stop day with its cause, and "pilot-v2 doesn't ship until appeals recover". Goal names say whose minutes and which budget.
- **Polish.** Model B/C on pilot-v2 now ran the canary (so the regression count is honest); the other trial models are in More details; tube tag after a right migration or prompt fix reads "fixed, passes"; Frank and DeShawn have their own portraits; a canary reading after a stop says pilot-v2 was restarted; "mid-morning" gone; layout counts and the bakery line fixed.

## Shared edits

Not applied (shared files); for the batch integrator:
- `lib/glossary/claude.ts` (or a work glossary batch): plain entries for "pass mark" (the score a slice must reach, or the release waits), "appeal" (a customer contesting a decision, like a refused refund) and "dispute check" (an automatic check on every reply that spots a dispute and holds it for staff); add the form "effort setting" to the `effort` entry. Check other missions for other senses of "appeal" first.
- `lib/claude/orientations/batch-e.ts` `professional-eval-gate.text`: could take the brief's one-sentence office description; current text is still accurate.
- `research/mission-map.md` rollout table: eval-glassware stages 1–3 done (not yet played in the browser).
- Not applied (kit), from the 2026-11-29 critiques: `TalkDone` offers the next stage only on the first counted day (`hand.firstCounted`); it should offer it whenever the next stage is open and unfinished, and `TalkIntro` should lead with "Continue: stage N" in that case. Workaround here: the closing line names stage 2 and the stage menu.
- `DayRecap` lists every rule mapped to a code, including kinds not served that day. Workaround here: the desk's `rule` returns nothing for kinds not met this visit.
- `pack-skills.ts`: before December 7 a dated track shows v1 codes beside December lessons. Suggest showing the lesson's code (or both) everywhere.
- `plan-layouts.tsx` `Choices`: radios have no accessible name, and a glossary peek on an option label ("Handle time") opens over the next option.

**Integrator, 2026-11-29.** Applied: glossary "pass mark" and "dispute check" (`lib/glossary/work/batch-e.ts`), "effort setting" form on `effort`, rollout table in `research/mission-map.md`. Not applied: "appeal" (other missions use it for permit and applicant appeals; the desk explains it inline), the orientation rewrite (optional), and the kit items.
