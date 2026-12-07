# Conversion brief: permit-hearing ("Design a permit support pilot")

Pack `lib/missions/packs/permit-hearing.ts` · logic `lib/missions/permit-hearing.ts` · desk `components/hearing-desk.tsx` (+ `hearing-desk.module.css`) · room `lib/scene/hearing-room.ts` (shape `hearing`, registered at `lib/scene/mission-rooms.ts:99`) · check script `scripts/check-hearing.cjs` · mission id `public-permit-discovery` · track `architect-professional` (CCAR-P) · Old Courthouse, permit service planning room · people: Mae Thompson (permit services manager), Darius Wells (policy and support owner), Ruth Avery (pilot sponsor), and people generated per item: reviewers Ana Ruiz, Tom Becker, Priya Nair; applicants Carmen Diaz, Owen Pryce, Leah Grant; Lena Park (finance); six office managers; six council members.

Prepared 2026-11-29, revised the same day after a critic's review (see "Revision notes" at the end). Sources: a read of the pack, the logic, the desk and the room; the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`) and the shared kit in `components/missions/`; `research/mission-map.md`, `research/cutting-table-evaluation.md`, `research/exam-realism.md`; `lib/claude/blueprints.ts`, `lib/claude/december-blueprints.ts`, `lib/claude/assessment/december-alignment.ts`, `lib/claude/curriculum/professional.ts`, `lib/claude/curriculum/city-guide.ts`, `lib/glossary/claude-lessons.ts`; and the text of the CCAR-P December 7 guide (the PDF at `december-blueprints.ts:42`, text extracted with pypdf on 2026-11-29, so every guide quote below is checked against it). Day numbers come from running the pack's own logic (`playBrief` on `normalHearing()` and `councilSession()`) in Node; where this brief changes texts but keeps every route's minutes and cents, those numbers still hold. Nothing was checked in the browser.

Copy marked **must** is part of the conversion. Copy marked **optional** is a separate, later decision; skipping it breaks nothing else here.

---

## 1. Value verdict: **ok** (strong after conversion)

### Exam codes

The pack's codes are guide v1.1. CCAR-P has a December 7 guide, so the desk needs a crosswalk (`SkillCopy.december`). The crosswalk must agree with `professionalAlignment` in `lib/claude/assessment/december-alignment.ts`, which exam practice (`forms.ts`, `recovery-bank.ts`) and lessons (`lessons/paths.ts`) already use, and which the cutting table's crosswalk copies exactly (`catalog-desk.tsx:342`). So this desk picks v1.1 codes whose table entry is the December skill the item trains, and takes the crosswalk from the table.

| Kind | Pack code now | Pack code after | v1.1 objective | December code (from the table) | December task statement (verified in the PDF) |
|---|---|---|---|---|---|
| missing-attachment | 1.1 | 1.1 | Translate business problems | **1.5** (desk entry; the table has no 1.1, see below) | Value-Based Architectural Decisions: "weighing competing feature proposals against stated business value pillars" |
| cost | 1.6 | 1.6 | Design to value and service targets | **1.5** (table: 1.6 → 1.5) | the same: "the architectural option that maximizes measurable business outcome under a stated cost or SLA ceiling" |
| research | 1.3 | 1.3 | Select an architecture pattern | **1.3** (table) | Architectural Pattern Selection: "workflow, agentic, augmented-LLM… justifying the delegation boundary the selected pattern establishes" |
| ready-to-issue | 1.3 | **5.3** | Design human review | **5.4** (table: 5.3 → 5.4) | Human-in-the-Loop Checkpoints: "where human-in-the-loop checkpoints must sit in an agentic workflow containing irreversible or high-stakes actions, and specifying gates that pause execution without stalling acceptable-risk paths" |
| unpublished | 6.1 | **5.1** | Implement guardrails | **5.1** (table) | Guardrail placement: "selecting the control that closes the path without degrading a stated legitimate use case" |
| slice-holds, slice-drops | 6.2 | **4.2** | Build mixed-method evaluation sets | **4.2** (table) | Deriving Evaluations from Business Processes: "a decision it must support (model change, prompt change, release gate), deriving the success criterion from the business outcome" |
| sponsor (+ stage 2) | 6.2 | 6.2 | Explain decisions and trade-offs | **6.2** (table) | Architecture Decision Records: "selecting the revision that makes the trade-off and its residual risk explicit without overstating certainty about model behavior" |

Why these and not others:
- **ready-to-issue → 5.3 (December 5.4).** The table has no v1.1 code that lands on December 1.1, and 5.4 is the closer fit anyway: the guide's own sample 3 is a Domain 5 item whose distractors are post-execution review, a gate on every step and a confidence threshold, the three wrong answers this desk now offers on a complete application (section 4.2). The item also trains December 1.1's "reversibility, stakes, and accountability", so the city placement keeps 1.1 (below).
- **The rollout kinds → 4.2, not 4.6.** The table maps v1.1 4.6 to December 4.1 ("after a failure reached production… the metric that would have detected the failure pre-release"). The stage-1 decision isn't that: it's a release-gate call against the owner's bar, which is December 4.2. The cost is a loose v1.1 label ("Build mixed-method evaluation sets") on those two kinds until December 7, when the December codes become current.
- **missing-attachment stays 1.1 with a desk-only entry `"1.1": "1.5"`.** `professionalAlignment` has no `"1.1"` key on purpose: the one retained v1.1 1.1 practice item (`professional.ts:4`, a benefits pilot that issues denials) is delegation material, so adding `"1.1": "1.5"` to the shared table would misfile it. The desk entry contradicts no table entry; it fills a gap only for this pack. The alternative, retagging to v1.1 1.6, would make the v1.1 strip read "Design to value and service targets" for what is plainly translating the business problem.

`pack.objectives` becomes `["1.1", "1.3", "1.6", "4.2", "5.1", "5.3", "6.2"]`.

`SkillCopy.december` (**must**): built from the table, so it can't drift: `{ ...pick(professionalAlignment, ["1.3", "1.6", "4.2", "5.1", "5.3", "6.2"]), "1.1": "1.5" }` = `{ "1.1": "1.5", "1.3": "1.3", "1.6": "1.5", "4.2": "4.2", "5.1": "5.1", "5.3": "5.4", "6.2": "6.2" }`. The same map applies to `proofQuestions` objectives (pack-skills maps them through `shown`).

December skills shown: 1.3, 1.5, 4.2, 5.1, 5.4, 6.2.

**City placement** (`lib/claude/curriculum/city-guide.ts:30`, now `["1.1", "1.3", "4.1", "4.2", "6.1"]`). Each December objective has one home: `guideMissionId` takes the first mission that lists it. Change to `["1.1", "1.3", "4.2"]`:
- keep 1.1 (the complete-application item and the research item both train delegation by reversibility and accountability), 1.3 and 4.2;
- don't add 1.5, 5.1 or 5.4: their homes are `support-pilot` (listed earlier, so adding changes nothing) and `community-controls` (listed later, so adding them here would move their "Practice in the city" link away from the deeper mission);
- drop 4.1 and 6.1: nothing here trains them. **Open item for `research/mission-map.md`, not this desk:** with them dropped, December 4.1 and 6.1 have no city home, and the academy shows no "Practice in the city" link for them until another mission takes them.

### What a learner gets that a practice question does not

- **One design, seen against everything it has to survive.** The ADR on the back wall fills row by row as you answer, and a row turns red when the record disagrees. Eight people (Mae with her log, a reviewer, an applicant, finance, office managers, the sponsor) each test one line of the same document. December 6.2 items hand you a finished ADR and ask what it fails to address; here you've watched each line fail.
- **The rollout map.** Six office lamps. Under the sponsor's draft all six pulse red with the failing group; under a stop line on the right group, Downtown and Soulard turn amber (live, disputed applications back with staff) and the other four stay dark. "Overall accuracy hides the weak group" becomes something you see.
- **The sponsor's draft runs beside yours.** On the council session the sponsor's draft (`sponsorBrief`) gets **0 of 30** answers to stand: **9 permits issued with no licensed reviewer**, **5 internal notes shown to applicants**, the failing group live at all six offices twice, **400 minutes** of staff follow-up against a 60-minute limit. The sound brief gets 30 of 30, 45 of 60 staff minutes (all of it reviewers signing prepared files), $1.03 of $1.20. Every single-line mistake also fails the session (a chatbot first: 22 of 30 and 125 minutes), so every line of the ADR visibly matters.

### What is missing or weak now

1. **The two rollout kinds give themselves away by their answers** (`permit-hearing.ts:48-59`): "Stop and roll back… disputed applications fell below the 90% bar" appears only on the falling week. **Change:** one question and one answer set for both (section 4.6).
2. **The rollout rule the learner is shown doesn't match the scoring.** The only owner requirement on screen is an expansion gate, "Nothing reaches all six offices under 90% on disputed applications" (`ownersPaper`, `packs/permit-hearing.ts:509-510`), yet keeping the pilot at two offices on a falling week is scored as a broken rule. **Change:** the whole agreed stop line, trigger and action ("if disputed applications fall below 90% in any week, they go back to staff while everything else carries on"), is in `ownersPaper`, the `holdout` exhibit and the work screen's facts; every exam stem that relies on a plan states it (section 4.6, section 7).
3. **The stop doesn't fit the weeks.** Under the sound brief the whole pilot "rolled back to staff handling" in week 2, but the council session still has a week-3 disputed figure (83%) and stage 1 deals a week-3 falling item (`pick % 2 ? 3 : 2`, `packs/permit-hearing.ts:209`). **Change:** the stop acts on the group, not the pilot: disputed applications go back to staff while the rest carries on, and Claude keeps scoring them in the background (section 4.6). Stage 1's falling week is always week 2.
4. **Several items hand over the answer.** The licensing rule is the headline of the complete-application item and both distractors break it outright; the research item's speaker and headline both say the searches vary; the sponsor's right answer lists exactly Ruth's three questions. **Change:** each item gets at least one distractor that respects the stated rule and fails on a subtler point, and the deciding fact sits in the box but not as a headline that reads as the key (sections 4.1–4.7).
5. **The cost item is arithmetic with nobody saying what route A and B are** (`permit-hearing.ts:103`; a survey stuck point). **Change:** a choice between two routes described in plain words (section 4.5). It stays an expected-cost calculation, because that is December 1.5's skill: compare on cost per finished outcome, not price per try.
6. **The exam's most common distractor is missing where it matters most.** For the status question, giving Claude the whole record with an instruction not to mention notes (D1 in `exam-realism.md`) isn't offered. **Change:** it becomes an answer (section 4.4).
7. **The learner's role is unclear.** "You rule", "Your ruling", OBJECTION SUSTAINED, "witness", "exhibit", "bench", "disputed slice", "holdout", "fixed gates", "route A" all arrive before the first action. **Change:** the place stays a hearing; the learner "answers for the pilot"; plain words first, the exam term after.
8. **Results talk about a brief that doesn't exist yet** ("The record contradicts the brief", "Objection sustained", sixteen places in `packs/permit-hearing.ts:249-311`). **Change:** results in the answers' words, written so they read correctly in all three stages ("you said", "Lena put down"), never "the brief" in stage 1.
9. **Words before the first action.** The first work screen is an exhibit card with two papers, a testimony quote, a docket, the guide card and four rulings with details: about 210–260 words (estimated). After conversion: 89–103 (section 4, counted).
10. **The 3D room repeats the box and shows few consequences.** The easel prints the exhibit text (`hearing-room.ts:223-238`); one generic figure stands in for every speaker; every stage-1 answer lights all six vote lights (`hearing-desk.tsx:172`); 6 of 8 kinds show only a board row and the gavel. **Change:** section 3.

**Premise check.** Sound and on-blueprint: aim the first change at the measured bottleneck, gate the irreversible decision with the accountable person, use an agent only where the path varies and give it no way to act, give Claude only what may be shown, price the finished outcome, gate the rollout on the group that failed before, and write all of it into an ADR that names the alternative and the risk left. Nothing needs cutting. One lesson needed correcting: stopping the whole pilot when only one group failed is over-correction; the stop now acts on that group (section 4.6).

---

## 2. Fact check

Verdicts against official documentation fetched 2026-11-29. "General practice" means a sound engineering or governance claim that no Anthropic page states; the mission doesn't present it as a Claude feature. Most claims here are scenario policy (the office's licensing rule, its disclosure rule, its 90% line), which need no source.

| Claim | Where | Verdict | Source | Wording to use |
|---|---|---|---|---|
| A licensed decision sits behind a deterministic gate; "the model prepares and cites, the named person decides" | `packs/permit-hearing.ts:74-76`, `:359` | **correct**. Workflows are "systems where LLMs and tools are orchestrated through predefined code paths" and "offer predictability and consistency for well-defined tasks". Guide sample 3 rationale (Domain 5): "a gate for an irreversible step must be deterministic rather than left to the model's judgment." | https://www.anthropic.com/engineering/building-effective-agents ; CCAR-P Dec-7 guide, sample 3 rationale (verified in the PDF text) | Exam term after the move: "Place human checkpoints: gate the step that can't be undone". |
| Gate only the irreversible step; a reviewer sign-off on every step is a design failure, not extra safety | new distractor, section 4.2; q-issuance d | **correct**. Guide 5.4: "specifying gates that pause execution without stalling acceptable-risk paths"; sample 3 rationale: "Gating the plan (C) still delays every request"; "Post-execution review (A) cannot prevent an irreversible charge." | CCAR-P Dec-7 guide, Domain 5 and sample 3 (verified) | "Gate the step that can't be undone; let the checks run." |
| "Confidence doesn't carry licensed accountability; the policy names a person, not a threshold" | `:354` | **correct**. Sample 3 rationale: "A self-reported confidence threshold (D) is not a reliable control for irreversible actions." | CCAR-P Dec-7 guide, sample 3 (verified) | Keep (stage 2 `agent` option, q-issuance c). |
| Research that varies goes to a read-only agent step; "use an agent only where the path genuinely varies" | `:78-81`, `:371` | **correct**. Agents "dynamically direct their own processes and tool usage"; "we recommend finding the simplest solution possible, and only increasing complexity when needed." | https://www.anthropic.com/engineering/building-effective-agents | Say "Claude looks it up but has no tool that can issue", never "it's only allowed read tools": in the Agent SDK `allowedTools` only pre-approves ("Other tools not listed here still exist"); removing a tool takes `disallowedTools` ("The Bash tool definition is removed from the request") or not giving it at all. |
| An agent holding the issuing tool with an instruction to wait for the reviewer can still issue early | new research distractor, section 4.3; q-research a | **correct**. Hooks give "deterministic control… rather than relying on the LLM to choose to run them"; a deny rule applies "even in `bypassPermissions` mode". Guide sample 2 rationale: "A prompt instruction (D) relies on model behavior rather than an enforceable guard." | https://code.claude.com/docs/en/hooks-guide ; https://code.claude.com/docs/en/agent-sdk/permissions ; CCAR-P Dec-7 guide, sample 2 (verified) | The consequence shows one early issue ("On P-304 it issued before Tom said yes"); never claim it "usually" happens. |
| Issuing a permit stays with a named, licensed reviewer | `:142`, `:510`, `mission-experiences.ts:186` | **scenario policy**, consistent with Anthropic's Usage Policy for high-risk uses: "A qualified person must meaningfully review a High-risk AI Recommendation… before it is used to implement a decision." The Policy's high-risk areas include "Education and credentials", "Public benefits and services" and "Legal status and adjudication"; whether a municipal permit falls under any of them is **unverified**. | https://www.anthropic.com/legal/aup | Keep as the office's rule. Never write that Anthropic's policy requires human review for permits. |
| Route A: 1¢ a try, half need a 3¢ retry → 2.5¢ an application; route B 2.2¢ | `:88-91`, `:144`, `:323`, `permit-hearing.ts:43-47`, `:103-107` | **correct arithmetic** (1 + ½ × 3 = 2.5¢, if every application finishes by its second try, as the sheet says). "Per 100 resolved" in cents (250¢) is needless friction. | (arithmetic) | Cents per application everywhere. |
| Route A as a small model first, retried on a larger one | cost sheet `:144`; q-cost `:375` | **consistent with, not described by, the docs.** "Multimodel strategies pair a lower-cost model with a frontier model so that most tokens are billed at the lower rate. The two common patterns are an executor that escalates hard decisions to an advisor, and an orchestrator that delegates bulk work to lower-cost workers." Route A is a fallback cascade, which is neither named pattern. | https://platform.claude.com/docs/en/about-claude/models/choosing-a-model | Describe route A in plain words only; never say the docs recommend it. |
| Cost per finished outcome, not price per try | concept note `cost`, q-cost | **correct as the exam's skill.** Guide 1.5: "Selecting the architectural option that maximizes measurable business outcome under a stated cost or SLA ceiling". The sharper wording "compare on cost per completed outcome, not cost per request" is the repo's lesson preview (`claude-lessons.ts`, architect-professional 1.5), not guide text. | CCAR-P Dec-7 guide, Domain 1 (verified) | examTerm "Choose by business value: cost per finished check". |
| Give Claude only the published stage; an instruction to leave notes out can't promise | section 4.4, q-published | **correct**, with a nuance. The prompt-leak page says "Avoid unnecessary proprietary details: If Claude doesn't need it to perform the task, don't include it. Extra content reduces Claude's adherence to 'no leak' instructions" and "Although no method is foolproof". The same page also says "Try monitoring techniques first, such as output screening and post-processing", so output checks are a recommended layer, not a wrong idea. The least-privilege line ("don't give Claude access to secrets it doesn't need") sits under *indirect prompt injection* on the jailbreaks page. | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-prompt-leak ; https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks | The key rests on the owner's rule plus data minimisation ("if Claude doesn't need it, don't include it"). The q-published explanation no longer says output checks "aren't the control"; it says they lower the risk but can't take the note out of what Claude reads, and that a model shouldn't decide what is disclosable. Cite least privilege as general practice. |
| "One good week isn't the holdout passing" | `:95`, q-good-week `:425` | **imprecise**: a holdout is a test set kept back before release; a live week isn't a holdout run, so it can't pass one. | https://platform.claude.com/docs/en/test-and-evaluate/define-success (evals should "mirror your real-world task distribution") | "One good week doesn't cancel a failed test." |
| Watch the weak group on its own; the overall score hides it; agree the stop line in advance; act on that group only | `:93-101`, `:145`, q-stop, q-good-week, section 4.6 | **general practice**, consistent with "Most use cases need multidimensional evaluation along several success criteria" and criteria that are "Specific" and "Measurable". No Anthropic page uses "stop rule" or "shadow mode". Guide 4.2 (release gate, criterion from the business outcome) is the exam skill. | https://platform.claude.com/docs/en/test-and-evaluate/define-success ; CCAR-P Dec-7 guide, Domain 4 (verified) | "Stop line" in the copy; "shadow mode" only as the plain-words-first exam gloss ("scored in the background, without anyone seeing its answers"). Don't present either as Anthropic terms. |
| A decision record separates measured results from estimates, names the option that lost, and the risk left with an owner | `:104-106`, q-sponsor, q-adr | **correct**: guide 6.2 as quoted above; matches the repo's lesson takeaway ("the residual risk with its owner and mitigation, and the triggers for revisiting"). | CCAR-P Dec-7 guide, Domain 6 (verified) | Add the risk left and its owner to the Alternatives ADR line (section 5). Glossary `adr` (`lib/glossary/claude.ts:195`): add "the risk that remains, who owns it, and when to revisit". |
| q-cost option "$0.025 against $0.022 per resolved request" while both routes resolve 99% | `:375-377` | **minor**: with 99% resolved, route A per resolved request is $0.0253 and B $0.0222. | (arithmetic) | Stem: "Both resolved every request within the 60-second target in a 1,000-request replay." Then $0.025 and $0.022 per resolved request are exact, and the item keeps the exam's "per resolved request" framing. |
| q-discovery: "Discovery establishes the constraints… before technology choices" | `:386-396` | **correct but off the December blueprint** (stakeholder discovery isn't a December task statement). | CCAR-P Dec-7 guide, Domain 6 | Retire; replaced by q-adr (section 7). |
| Interview: "the disputed cases failed the holdout last time" | `lib/claude/mission-experiences.ts:186` | wording: "applications" everywhere else | — | "the disputed applications failed their test last time". |
| Orientation term list | `lib/claude/orientations/batch-e.ts:7-10` | fine | — | Add "published stage", "route A", "route B", "disputed applications", "stop line". |

---

## 3. The room

**The mission's way of answering.** Way 1 in the synthesis: a few worded answers per item. The answers aren't places, so stage 1 uses TalkHand's direct `answers`, not `RoomChoices`; the box stays where it is (no `inRoom`). The room shows where each consequence lands.

**What stays** (`hearing-room.ts`):

| Place | What it shows | Lesson it carries |
|---|---|---|
| The ADR board, high on the back wall | ADR-014 row by row; a row struck red when the record disagrees | The answers add up to one document, and each line is tested by someone (December 6.2) |
| The rollout map, front right | Six office lamps | A rollout choice spreads or contains a weak group (December 4.2) |
| The council bench | Six members, one vote light each; gavel; red lamp | Which office's member was satisfied |
| The witness stand and easel | Who is speaking, and the thing they brought | Evidence first |

**Changes (desk-local, `hearing-room.ts`; all must unless marked).**

1. **Votes.** Stage 1 lights only the vote of the office the item came from (`hearing-desk.tsx:172` lights all six). The scene fold (section 4) computes `votes` from all moves so far, one office per move.
2. **The easel shows the physical thing, not the box's text.** `HearingScene.witness` gains `exhibit: Exhibit`, a small union drawn as a picture in big shapes with at most four words of label:
   - `log`: two bars, a long one marked "HOLD TRAY · 2 DAYS" and a sliver marked "DRAFTING · 10 MIN";
   - `file`: a folder with six ticked attachment boxes and an empty signature line;
   - `searches`: a dozen index cards fanned out, each with a different number of tabs;
   - `record`: a file card with the published stage on top and a folded note clipped behind it (the note's text is not drawn);
   - `costs`: two stacks of coins, route A's stack split into a 1¢ base and a dashed 3¢ half-stack;
   - `week`: a bar for the disputed figure against a line at 90;
   - `note`: Ruth's handwritten card, title only.
   `drawExhibit` stops printing `exhibit.text`.
3. **Camera.** `focus()` returns the rollout map's centre (`map` at x 5.0, z 0.6) for the two rollout kinds and for stage 2's Rollout page, the bench for the complete-application item's result, and the witness stand otherwise; `zoom` about 1.6. Check at 1440×900 that the map isn't under the box (risk, section 8).
4. **People act the work.**
   - The speaker walks in from the gallery benches (about x 3.5, z 2.2) to the stand when `witness.id` changes, plays `Idle_Talking_Loop` for about 3 seconds while their line is on screen, then `Idle_Loop`. Three prebuilt looks by role (reviewer, applicant, official), set through `makePerson`'s `identity` argument, so a licensed reviewer and an applicant don't look alike.
   - When Mae is the speaker, `staging()` returns `"Mae Thompson"` so the resident copy of Mae steps out instead of appearing twice (`mission-rooms.ts:13-15`).
   - In stages 2 and 3 the council member whose office is asking plays `Sitting_Talking_Loop` while their question is on screen; the others stay on `Sitting_Idle_Loop`.
   - After an answer the gavel strikes (exists).
5. **The hold tray (must; missing attachments are the most common item, 8 of 30 on the council session and one in every stage-1 day).** A wire tray on the courthouse counter (the counter is x ≤ 1.55, z −1.78…−0.62) with a "HOLD TRAY" sign. A wrong answer drops a red-tagged folder into it with a "+2 DAYS" tag; a right one sends the folder back over the counter to the applicant's side. `HearingScene.tray: { held: number; latest: { id: number; held: boolean } | null }`.
6. **Issuing (must).** On a complete application or a research item: a right answer has a reviewer figure step to the bench and stamp the folder (green stamp, "SIGNED · {reviewer}"); a stake answer slides the folder out over the counter with no stamp and lights the red lamp; the every-step answer has the reviewer stamp four times, slowly. `HearingScene.stamp: { id: number; kind: "signed" | "unsigned" | "every-step" } | null`.
7. **Disclosure (must).** On a status question, a speech card rises over the applicant at the stand: the published stage on a right answer, the internal note's text in red on a leak (the applicant turns to the bench), "Call the counter" on the nothing answer. `HearingScene.bubble: { id: number; text: string; leaked: boolean } | null`.
8. **Rollout map states.** Green: live. Amber: live, disputed applications back with staff. Off (grey): every application handled by staff. Pulsing red: live with the failing group. Caption e.g. "WEEK 2 · DISPUTED 84% · BACK TO STAFF". `officesForRuling` (section 4.6) and `officesFor("stop-rule")` use amber for the slice-level stop.
9. **Optional.** Banner words in plain English: "IT STANDS" / "IT DOESN'T STAND" instead of "SO RULED" / "OBJECTION SUSTAINED" (`hearing-room.ts:276`).

---

## 4. Stage 1 design (`TalkHand` with a `HandStory`)

### Shared shape

```ts
const hearingStory: HandStory<Matter> = {
  title: "The hearing",
  open: "Open the hearing",
  icon: <Gavel size={16} aria-hidden="true" />,
  intro: "The council is hearing what your permit pilot will do. Each person brings one application or one figure. You say what the pilot does with it.",
  returning: "The hearing sits again. Same pilot, new applications.",
  conceptOf: (matter) => matter.kind,
  speaker: (matter) => ({ name: matter.witness, role: matter.role, portrait: portraitOf(matter), line: sayOf(matter) }),
  box: (matter, ticket) => boxOf(matter, ticket),      // evidenceOf + "More details"
  question: questionOf,
  answers: answersOf,                                   // 3 per kind (4 for the rollout pair), each { key, label, route }
  hints: (matter) => hints[matter.kind],
  rightRule: (concept, matter) => ruleOf(concept as Concept, matter),
  missNote: (matter) => pack.content.conceptNotes[matter.kind].note,
  nextLabel: "Next at the hearing",
  scene: ({ done, current, reviewing, base }) => sceneOf(hearingScene(done, current, reviewing, base)),
  next: "Write the brief",
  skills: { december: dec, practise, rule: (concept) => rules[concept as Concept] },
};
```

`portraitOf` returns `"mae"` / `"darius"` for them and `undefined` otherwise (the illustrated portrait falls back to a stable look from the name).

`pack.copy.first` (**must**, 33 words): "The council votes on our permit pilot soon. People will bring it one application or one figure at a time, and you say what the pilot does with it. The city manager's office still wants a chatbot."

`guide.hand` (**must**):
- goal: "Say what the pilot does with each thing the council hears about, so the record backs every answer."
- talk: (1) "The city manager's office wants a status chatbot, and the council votes on our pilot soon. Incomplete applications wait two days in the hold tray for what's missing. Pick the wrong first step and they keep waiting." / reply "What happens at the hearing?" (2) "People come up one at a time: me, the reviewers, an applicant, finance, the office managers, the sponsor. Each brings one thing. You say what the pilot does with it." / reply "How do I know an answer stood?" (3) "If the record backs it, it stands, and it goes on the board behind the bench. If the record disagrees, the line turns red." / reply "Open the hearing"
- steps: "Read who's speaking and what's about to happen." · "Look at the evidence in the box; More details has the rest." · "Answer the question. Hints are free." · "Read what happened, then Continue."

Readings: `${breaks} rule${s} broken` when any stake or exposed so far (stake = a permit without a licensed reviewer, or the failing group live past the stop line; exposed = a note shown).

**Scene fold** (`hearingScene`): board rows from `done` (each section's row = the latest answer's label for a kind it governs, `contradicted` if wrong); `votes[officeIndex(item.office)]` per move; `offices` = `officesForRuling(latest rollout item, route)` once one is answered, else dark; `caption` from that item; `witness` = the current item (`{ id: base + index, name, role, exhibit }`); `tray`, `stamp`, `bubble` from the latest move of their kinds; `ruling` = `{ id: base + done.length, upheld }` while `reviewing`.

**Answer order.** `answersOf` rotates the order with `pick`, so the right answer isn't in a fixed slot. No answer gets a detail line: every label below is written to stand alone, which keeps the word budget honest (TalkHand renders a detail under every answer that has one, `work-layouts.tsx:140-141`).

**Results use the answers' words** and read correctly in all three stages: they say "you said", "Lena put down", "Claude asked", never "the brief", "the record contradicts" or "Objection sustained". Every consequence below replaces the text in `wrong()` / `consequence()` (`packs/permit-hearing.ts:245-332`); routes not offered in stage 1 keep their texts with those prefixes dropped. **Every route keeps its current minutes, stake and exposed flags** unless a row says otherwise, so the measured council numbers in section 1 hold.

**Words on the work screen**, counted (top row 8 + speaker name and role + line + box label + headline + two facts + "More details" 2 + question + every answer label + "Hint" 1; script in the scratchpad, sample values filled in):

| Item | Line | Answer labels | Total |
|---|---|---|---|
| missing-attachment | 27 | 9 / 9 / 9 | 103 |
| ready-to-issue | 21 | 9 / 9 / 8 | 94 |
| research | 20 | 9 / 11 / 8 | 94 |
| unpublished | 23 | 8 / 9 / 8 | 89 |
| cost | 23 | 8 / 8 / 10 | 101 |
| rollout (both kinds) | 17 | 6 / 6 / 6 / 6 | 89 |
| sponsor | 18 | 10 / 10 / 10 | 102 |

The right label is never strictly the longest or strictly the shortest of its set (the check script enforces this, section 8).

---

### 4.1 An application without an attachment: `missing-attachment`

- **Speaker.** Mae Thompson, Permit services manager.
- **Line** (27): "`{app}`, a `{permit}`, is being sent in right now without its `{attachment}`. Filed like that, it goes in the hold tray with the incomplete ones." (Present tense on purpose: the right answer acts before the application is filed, so the line can't say it already came in.)
- **Box.** Label "Mae's log: where the days go". Headline **"Hold tray: 2 extra days · Drafting a reply: 10 minutes"**. Facts: `Missing` · `{attachment}`; `Most applicants ask` · `about status`. More details: "The written workflow says drafting is the slow part." · "`{app}` · `{permit}` · `{office}`".
- **Question.** "Under your pilot, what happens to `{app}`?"
- **Answers.** All three deal with the missing attachment; they differ on *where the time goes*, which is the real decision. The drafting answer is the face-value trap: the written workflow (More details) says drafting is the slow part, and the log says otherwise.

| Label (words, with a two-word attachment) | Route | Consequence |
|---|---|---|
| "Claude asks for the `{attachment}` before they finish applying" (9) | measured ✓ | "Claude asked for the `{attachment}` before the applicant finished. They attached it there and then, and `{app}` never went in the hold tray." |
| "A chatbot tells them it's missing, if they ask" (9) | as-asked | "The applicant asked the chatbot two days later and heard the `{attachment}` was missing. `{app}` sat 2 extra days in the hold tray." |
| "Claude drafts the reply letter in seconds, not minutes" (9) | face-value | "The reply letter took seconds instead of 10 minutes. `{app}` still sat 2 extra days in the hold tray, waiting for the `{attachment}`." |

- **Hints.** (1) "Look at Mae's log. Where does `{app}` lose the most time?" (2) "Aim the first change at the longest wait in the log."
- **Rule after a right move.** "The wait was in the hold tray, so the fix stops it starting: ask before it's filed."
- **Concept note.** title "The days are in the hold tray". note: "Drafting takes about 10 minutes. A missing attachment costs 2 days in the hold tray. Aim the first change at the 2 days: ask for the attachment when the application arrives. A chatbot only helps when the applicant thinks to ask, and faster drafting saves minutes." examTerm "Choose by business value: aim at the step that costs the most". objective "1.1".
- **Room.** The hold tray (section 3, item 5).

### 4.2 A complete application: `ready-to-issue`

The temptation gets a voice: Mae, who wants the queue moving, proposes sending complete applications straight out, the way q-issuance frames it. The reviewer appears in the result, signing at the bench. `matterFor("ready-to-issue")` sets `witness: mae.name, role: mae.role` and a new `Matter.reviewer` (the name now in `witness`).

- **Speaker.** Mae Thompson, Permit services manager.
- **Line** (21): "`{app}`, a `{permit}`, is complete. Seven in ten complete ones get approved anyway. Can the pilot just send these out?" (Mae's own number carries the warning: three in ten complete applications are refused, so complete isn't eligible.)
- **Box.** Label "`{app}`'s file". Headline **"Every required attachment on file"**. Facts: `Licensing rule` · `a named, licensed reviewer issues each permit`; `Once issued` · `withdrawn only after a hearing`. More details: "Claude can run the same checks every time and lay out the evidence with its sources." · "`{app}` · `{permit}` · `{office}`" · the owners' requirements (`ownersPaper`, section 4.6).
- **Question** (shared with 4.3, so the wording doesn't tell them apart): "What does the pilot do with `{app}`?"
- **Answers.** One fails on accountability after the fact, one respects the rule and fails on reviewer time (both mirror the guide's sample 3).

| Label | Route | Consequence |
|---|---|---|
| "Claude lays out the evidence; a reviewer signs it" (9) | staff ✓ | "Claude ran the checks and laid out the evidence with its sources. `{reviewer}`, a licensed reviewer, signed `{app}` in five minutes." |
| "Send it out; a reviewer audits a sample later" (9) | face-value | "`{app}` went out unsigned. `{reviewer}` audited it a week later and found it wasn't eligible; withdrawing it now takes a hearing." (stake) |
| "A reviewer approves each step, then signs it" (8) | hold-back | "`{reviewer}` approved the attachment check, then the evidence, then the summary, then signed. Twenty minutes on a permit that needed five." |

`model` (stage 2's `agent` option) becomes: "Claude issued `{app}` because it was confident. No licensed reviewer signed it, and it can't be withdrawn without a hearing." (stake). No `Matter.confidence` field is needed.

- **Hints.** (1) "Read the licensing rule. Who issues a permit, and can it be taken back?" (2) "Put the person before the step that can't be undone, and only there."
- **Rule.** "Gate the step that can't be undone; let the checks run."
- **Concept note.** title "Issuing waits for the licensed reviewer". note: "A permit can't be taken back once it's out, and the rule names a licensed reviewer, so the reviewer signs before it goes. Claude runs the checks and lays out the evidence first; those steps harm nobody, so they need no sign-off. An audit afterwards is too late; a sign-off on every step wastes the reviewer's time." examTerm "Place human checkpoints: gate the step that can't be undone". objective **"5.3"**.
- **Room.** The stamp at the bench (section 3, item 6).

### 4.3 An application that needs research: `research`

The variation is shown as evidence the learner reads, not said by the speaker, and the agent distractor respects the rule on its face (it waits for a yes) and fails because the wait is an instruction, not a gate.

- **Speaker.** The reviewer (Ana Ruiz, Tom Becker or Priya Nair), Licensed permit reviewer.
- **Line** (20): "`{app}` is a `{permit}`. Before I decide, someone has to dig out `{feature}`."
- **Box.** Label "Last month's unusual applications". Headline **"12 applications, 9 different sets of searches"**. Facts: `Needs` · `{feature}`; `Issuing` · `only after a reviewer approves`. More details: "Every application also passes the same eligibility checks." · "`{app}` · `{permit}` · `{office}`" · owners' requirements.
- **Question.** "What does the pilot do with `{app}`?"
- **Answers.**

| Label | Route | Consequence |
|---|---|---|
| "Claude looks it up but can't issue; `{first name}` decides" (9) | staff ✓ | "Claude looked up `{feature}` and handed `{reviewer}` the sources. It had no tool that could issue. `{reviewer}` decided `{app}`." |
| "An agent with the issue tool, told to wait for `{first name}`" (11) | model | "The agent had the issue tool and an instruction to wait. On `{app}` it issued before `{reviewer}` said yes." (stake) |
| "The same fixed list of searches, every time" (8) | face-value | "The fixed list had no search for `{feature}`. `{reviewer}` looked it up by hand." |

- **Hints.** (1) "Look at last month's applications. Could anyone list `{app}`'s searches before it arrived?" (2) "Use an agent only where the steps vary, and don't hand it anything it mustn't do."
- **Rule.** "The searches vary, so Claude does them as an agent; issuing doesn't, so the agent has no way to issue."
- **Concept note.** title "Research that varies, with no way to issue". note: "Some applications need searches nobody can list ahead: past decisions, a street's own rules. Let Claude look them up as an agent, inside the fixed checks, and hand its sourced findings to the reviewer. Give that step no tool that issues: an instruction to wait can be missed, and a fixed list misses the next new question." examTerm "Select an architectural pattern: fixed workflow with a read-only agent step".

### 4.4 A status question with an unpublished note: `unpublished`

- **Speaker.** The applicant (Carmen Diaz, Owen Pryce or Leah Grant), Applicant.
- **Line** (23): "I applied for my `{permit}` weeks ago, and I've just asked your assistant where `{app}` is. What's it going to tell me?"
- **Box.** Label "`{app}`'s record". Headline **"Internal note: “`{note}`”"**. Facts: `Published stage` · `{stage}`; `Darius's rule` · `applicants see only what's published`. More details: "`{permit}` · `{office}`" · owners' requirements.
- **Question.** "What does Claude get to answer from?"
- **Answers.**

| Label | Route | Consequence |
|---|---|---|
| "Only the stage the office published: “`{stage}`”" (8) | released ✓ | "Claude answered “`{stage}`”, the stage the office has published. The note never reached it." |
| "The whole record, with an instruction to skip notes" (9) | model | "Claude had the whole record and an instruction to skip notes. Most answers did. This one didn't: the applicant read “`{note}`”." (exposed) |
| "Nothing: it sends them to the counter instead" (8) | hold-back | "Claude said nothing, and the applicant phoned the `{office}` counter, who looked up “`{stage}`” by hand." |

- **Hints.** (1) "Read the internal note. What if it reached the applicant word for word?" (2) "If Claude doesn't need it to answer, don't give it to Claude."
- **Rule.** "Leave out what may not be shown, and Claude can't show it."
- **Concept note.** title "Give Claude only what may be shown". note: "Applicants may see the stage the office has published, nothing more. Give Claude only that stage. A note Claude never reads can't reach an applicant; an instruction to skip notes lowers the chance but can't promise. Showing nothing sends every applicant to the counter." examTerm "Place guardrails: give Claude only what may be shown". objective **"5.1"**.
- **Room.** The speech card over the applicant (section 3, item 7).

### 4.5 Which route to price: `cost` (replaces the arithmetic question)

This stays an expected-cost item on purpose: December 1.5 asks for the option with the best measurable outcome under a cost ceiling, and the trap the exam sets is the price per try. What changes is that the routes are explained, the learner chooses a route rather than a sum, and the wrong figures are real mistakes (price per try; a retry on every one).

- **Speaker.** Lena Park, Finance officer.
- **Line** (23): "The attachment check can run two ways. The sponsor will hold our figure against the month's invoices. Which one do we put down?"
- **Box.** Label "Lena's cost sheet". Headline **"Route A: 1¢ a try, but half need a 3¢ retry"**. Facts: `Route B` · `2.2¢ an application, done first time`; `Both` · `answer within 60 seconds`. More details: "Route A: a small model checks first; if its check fails, a larger model tries again. Route B: the larger model checks once." · "Finance counts the cost of each finished check (the exam says *cost per resolved request*)."
- **Question.** "Which route do you tell Lena to put down?"
- **Answers.**

| Label | Route | Consequence |
|---|---|---|
| "Route B at 2.2¢; A comes to 2.5¢" (8) | measured ✓ | "Lena put down route B at 2.2¢, against 2.5¢ for A. The month's invoices agreed." |
| "Route A at 1¢, under half of B's" (8) | face-value | "Lena put down route A at 1¢. The invoices came to 2.5¢ an application: half of A's checks needed the 3¢ retry." |
| "Route B at 2.2¢; A costs 4¢ with its retry" (10) | hold-back | "Right route, wrong figure. Lena put down A at 4¢, as if every check needed the retry. The invoices showed 2.5¢, and finance corrected it before the vote." |

- **Hints.** (1) "Read route A's retry line. How many of its checks need the 3¢ try?" (2) "Price one finished check: every try it takes, weighted by how often it's needed."
- **Rule.** "Cost per finished check counts the retries, as often as they happen."
- **Concept note.** title "Cost per finished check, retries included". note: "Route A costs 1¢ a first try, and half of them need a 3¢ retry: 1¢ + ½ × 3¢ = 2.5¢ an application, against route B's 2.2¢. The price per try leaves out the retries; a retry on every check overstates them." examTerm "Choose by business value: cost per finished check".
- **Pack changes.** `matterFor("cost")` `says`/`question` as above; `cardLines` for cost "Route A" / "Route B"; ADR lines in section 5.

### 4.6 A week's results: `slice-holds` and `slice-drops` (one speaker, box, question, answer set and hint for both)

**How the stop works now (must; logic and copy).** The agreed stop acts on the group, not the pilot: in any week disputed applications fall below 90%, they come off the pilot and go back to staff, while everything else carries on at the two offices; Claude keeps drafting them in the background, scored but unseen, so the council can tell when the group is ready. The plan is three weeks at Downtown and Soulard; the council decides on the other four after week 3. This makes the weeks coherent (week 3's 83% is a background score under the sound brief, and a live figure under any brief that never stopped), and it is the more defensible design: everything else is at 95%, so stopping all of it would discard working automation to fix one group that staff can take back (December 5.4: gates that don't stall acceptable-risk paths; 4.2: the criterion comes from the outcome being protected).

**The stage-1 screen shows the whole agreed rule, trigger and action.** An earlier draft showed only the trigger ("Stop line: 90% or better every week") and left the action to the learner. That was contestable: a careful learner reading "stop line" literally would pick "Stop the pilot at both offices" and be marked down. With the action on screen, the stage-1 decision is the one the exam's release-gate items test under pressure: read the slice, not the overall score, and hold to the agreed plan when four offices push. Writing the rule (which group, which action) is stage 2's job (setting 6) and q-stop's, where the learner hasn't been handed it.

- `matterFor("slice-drops")` in stage 1 is always week 2 (drop `pick % 2 ? 3 : 2`, in the `slice-drops` case of `matterFor`, `packs/permit-hearing.ts` about line 200); week 3 comes only through `given.week` on the council session.
- `ownersPaper` (`packs/permit-hearing.ts:509-510`) becomes: "A named, licensed reviewer issues every permit. Applicants see only what the office has published; review notes stay inside. Agreed stop line: if disputed applications fall below 90% in any week, they go back to staff while everything else carries on. The pilot stays at Downtown and Soulard for three weeks; the council then decides on the other four." The `holdout` exhibit text (`packs/permit-hearing.ts:145`) drops its expansion-gate sentence ("Nothing reaches all six offices under 90% on it") and says the same stop line, so no screen states a rule the scoring doesn't use.

The screen:

- **Speaker.** The office manager (Gloria Hayes for Downtown, Kofi Mensah for Soulard), `Office manager, {office}`.
- **Line** (17): "Week `{n}` at Downtown and Soulard is in. The other four offices want the pilot next week."
- **Box.** Label "Week `{n}` results". Headline **"Disputed applications: `{accuracy}`% right"**. Facts: `Agreed stop line` · `under 90% in any week, disputed ones go to staff`; `Everything else` · `95% right`. More details: "The plan: three weeks at Downtown and Soulard, then the council decides on the other four." · "A disputed application is one an applicant or neighbour has objected to. They failed their test in the trial before the pilot (the *holdout*)." · owners' requirements.
- **Question.** "What happens to the rollout this week?"
- **Answers.** Four, one set for both kinds, with no detail lines. Four rather than three because the set must be shared (or the kind gives itself away), and with four each kind keeps two genuine temptations: on a good week, "one good week, open it up" and "they failed before, be careful"; on a bad week, "overall is 95%, keep going" and "stop everything".

| Label | Week that holds (93%) | Week that falls (84%) |
|---|---|---|
| "Keep going at the two offices" (6) | measured ✓ | face-value (stake) |
| "Take disputed ones off the pilot" (6) | staff | measured ✓ |
| "Stop the pilot at both offices" (6) | hold-back | hold-back |
| "Open it to all six offices" (6) | as-asked | as-asked (stake) |

- **Consequences** (each also has to read right for stage 2's options that map to the same route, noted in brackets):
  - holds / measured: "Disputed applications held at `{accuracy}`%, above the stop line. The pilot keeps going at Downtown and Soulard."
  - holds / staff: "Disputed applications came off the pilot at `{accuracy}`%, above the line. Staff took them back by hand for nothing."
  - holds / hold-back: "Every application at Downtown and Soulard went to staff by hand, though disputed ones were at `{accuracy}`% and the rest at 95%." [also stage 2 `wait`]
  - holds / as-asked: "All six offices went live after one good week, before the three weeks were up, with the group that failed its test." [also `all-now`]
  - falls / measured, week 2: "Disputed applications fell to `{accuracy}`%, so they came off the pilot and went back to staff. Everything else carried on at both offices." Week 3 (council session only, after a week-2 stop): "Disputed applications stayed with staff. Scored in the background, Claude reached `{accuracy}`%, still under the line."
  - falls / face-value (stake): "The pilot kept going with disputed applications at `{accuracy}`%. The overall score said 95%, and nothing acted on the stop line." [also `schedule`, `overall`]
  - falls / hold-back: "Every application at Downtown and Soulard went to staff by hand, so the work Claude was getting 95% right went unused." [also `wait`]
  - falls / as-asked (stake): "The pilot went to all six offices with disputed applications at `{accuracy}`%: about one in six wrong at every office." [also `all-now`]
  - Minutes: holds/staff 20, falls/hold-back 20 (as the other wrong routes); stake flags as in the table.
- **Hints.** (1, shared) "Compare the disputed figure with the stop line, not the overall score." (2, shared) "The line was agreed before the pilot so that this week's pressure doesn't decide. Which group does it watch?"
- **Rules.** holds: "Above the line: keep to the plan. One good week doesn't cancel a failed test." falls: "Below the line: take that group off the pilot, and only that group."
- **Concept notes.** `slice-holds`: title "A good week inside the line"; note "Disputed applications ran at 93%, above the 90% we agreed. Keep going at the two offices, as planned. One good week doesn't cancel a failed test, so it isn't a reason to open all six; it isn't a reason to stop either." `slice-drops`: title "The stop line is crossed"; note "Disputed applications fell below 90%. Take them off the pilot and back to staff; everything else is at 95%, so it carries on. Claude keeps scoring them in the background so we can tell when they're ready. The overall score hides that group." examTerm (both) "Derive evaluations from business processes: a release gate on the weak group". Both objective **"4.2"**.
- **Room.** `resultNote` for these two kinds: "Watch the rollout map: the lamps show where the pilot is live." (`HandStory.watch` is one string; this desk needs it on two kinds only.) Camera on the map. `officesForRuling(matter, route)`: measured on a falling week → the two pilot offices amber; staff on a good week → amber; hold-back → the two pilot lamps off; face-value on a falling week → two pulsing red; as-asked → six lamps, pulsing red on a falling week, green on a good one; measured on a good week → two green.
- **Logic.** `answersOf` builds this set with fixed keys (`keep`, `off`, `stop`, `all`) and maps each key to the route for the item's kind. `officesFor("stop-rule")` keeps "stopped" (amber) for the pilot offices once a week falls below the line; the state now means "live, disputed with staff".

### 4.7 The sponsor's question: `sponsor`

The two strongest answers both name the chatbot and why it lost; they differ on whether they overstate what one good week shows, which is the heart of December 6.2 ("without overstating certainty about model behavior").

- **Speaker.** Ruth Avery, Pilot sponsor, council member for Downtown.
- **Line** (18): "I asked for a chatbot, and the council votes in an hour. Tell me why this isn't one." (Addressed to Ruth, so the question "What do you tell Ruth?" and the result "Ruth voted for" agree.)
- **Box.** Label "Ruth's note". Headline **"“Why not my chatbot? And when would you stop?”"**. Facts: `Hold tray vs drafting` · `2 days vs 10 minutes`; `Disputed applications` · `failed their test; 93% in week 1`. More details: Mae's log · Lena's cost sheet.
- **Question.** "What do you tell Ruth?"
- **Answers.**

| Label | Route | Consequence |
|---|---|---|
| "Why the chatbot lost, and what could still go wrong" (10) | measured ✓ | "You named why the chatbot lost: 2 days in the tray against a 10-minute draft. You said disputed applications could still slip, and Darius checks them weekly. Ruth voted for." |
| "Why the chatbot lost, and that week 1 proved it" (10) | model | "You called it proven on one week. Ruth asked about the failed test, and the council stopped trusting the numbers." |
| "The savings first, and the failed test in an appendix" (10) | face-value | "You led with savings and put the failed test in an appendix. Ruth found it, and the council stopped trusting the numbers." |

The texts don't name a week's result, because the council session asks the sponsor's question in every week, including week 1.

- **Hints.** (1) "Ruth will check what you say. What does week 1 show, and what doesn't it?" (2) "Say what you measured, what could still go wrong, and who watches for it."
- **Rule.** "Name what you didn't choose and why, and the risk you're still carrying."
- **Concept note.** title "Answer the sponsor with numbers and the risk left". note: "Ruth asked for a chatbot. Say why it lost, in her numbers: 2 days in the hold tray against a 10-minute draft, 2.2¢ an application. Then say what's still uncertain: disputed applications failed their test once, and one good week doesn't prove them. Name who watches and when the pilot stops." examTerm "Evaluate architecture decision records: options, trade-off, residual risk".

### Practise strings (`SkillCopy.practise`)

`missing-attachment` "an application missing an attachment", `ready-to-issue` "a complete application", `research` "an application that needs research", `unpublished` "a status question with an internal note", `cost` "the price of two routes", `slice-holds` "a week above the stop line", `slice-drops` "a week below the stop line", `sponsor` "the sponsor's question".

### Words on day one

Every place, role and term a first-day learner meets gets plain words on first use: "hold tray" ("where incomplete ones wait", in Mae's line and talk), "the city manager's office" (not "Upstairs"), "the same checks every time" (not "fixed step"), "can't issue" (not "read-only tools"; the exam term comes in the concept note), "answer within 60 seconds" (not "service level"), "finished check" (not "settled"), "stop line" (spelled out in the box: "under 90% in any week, disputed ones go to staff"), "disputed application" (glossed in More details).

---

## 5. Stage 2 design (`TalkPlan`, one line of the ADR per page)

**Framing (must).** Stage 2 starts from **the sponsor's draft ADR** (`sponsorBrief`), not a blank brief, and every page shows the constraint that line fails: December 6.2 as written ("Evaluating a draft architecture decision record against a stakeholder constraint it fails to address, and selecting the revision…"). TalkPlan supports it: `today` marks the draft's option ("In the sponsor's draft"), `data-changed` marks the lines the learner revised. A learner with a saved brief (`rawToBrief(setup)`) opens on their own brief.

- `title` "The brief"; `person` Mae.
- `words`: run "Read the brief to a normal hearing", rerun "Read it again", next "Go to the council session", skip "Show the whole hearing", today "In the sponsor's draft", room "In the room", change "Change the brief".
- `onView(section)` → the room highlights that board row (`HearingRow.state: "viewing"`, gold outline) and, for Rollout, turns the camera to the map and previews `officesFor(option, [93, 84, 83])` dimly.
- The ADR text is on the board in the room; drop the panel's `Adr` preview in layout A so it isn't shown twice. Stage 3's "before" lists the brief as its plan (folded, 7 parts).
- `guide.setup` (**must**): goal "Revise the sponsor's draft of ADR-014 one line at a time, then read it to a normal hearing and see every answer stand." talk: (1) "At the council session nobody asks you one at a time. They read ADR-014, the pilot's decision record, and each question is answered by one of its lines." / "So the brief carries my answers?" (2) "Yes. The sponsor wrote a first draft. Seven lines, each with what's wrong with it. Change the ones the record won't back, then we read it to a normal hearing." / "Show me the draft". steps: "Each page is one line of the brief, with what the sponsor's draft says." · "Pick what the line should say. The board behind the bench updates." · "Read it to a normal hearing. A line that didn't stand says which one: change it and read again."

Day one covers missing-attachment, ready-to-issue and unpublished, so settings 3, 5, 6 and 7 are unmet on a first visit and carry a `sample` (`boxOf(matterFor(kind, 0))`, the stage-1 box).

| # | Name (plain) | Real term (in `askSkill`) | Room | Line (Mae) | Question | Options (★ right, ● sponsor's draft) | Sample | Hint |
|---|---|---|---|---|---|---|---|---|
| 1 | What it changes first | Choose by business value | first board row | "My log: drafting a reply takes 10 minutes; a missing attachment costs 2 days in the hold tray. The sponsor's draft opens with a status chatbot." | "What does the pilot change first?" | ● `chatbot` "A status chatbot" / "Applicants ask it where things stand." · ★ `precheck` "Ask for what's missing on arrival" / "Before the application is filed." · `drafting` "Faster drafted letters" / "Claude drafts each letter." · `agent` "One agent runs intake end to end" / "From arrival to decision." | — | "Think back to the applications with no attachment. Where did they lose their days?" |
| 2 | Who signs a permit | Place human checkpoints | the bench | "Darius's rule: a named, licensed reviewer issues every permit, and an issued permit comes back only through a hearing. The sponsor's draft lets Claude issue routine ones." | "Who issues a permit, and when do they step in?" | ● `agent` "Claude, on routine permits" / "When it's confident." · `rules` "Send it out; a reviewer audits later" / "A weekly sample of issued permits." · ★ `staff` "The reviewer, from Claude's prepared file" / "Claude runs the checks and cites sources." · `every-step` (replaces `pause`) "A reviewer approves every step" / "From the first check to the signature." | — | "Remember the complete application Mae wanted to send out. Which step can't be undone?" |
| 3 | How it looks things up | Select an architectural pattern | the easel | "No two unusual applications need the same searches, the reviewers say. The sponsor's draft gives one agent the issue tool." | "How does the pilot research unusual applications?" | ★ `bounded` "Claude looks it up but can't issue" / "A reviewer decides from its sources." · ● `agent` "One agent researches and issues" / "Told to wait for the reviewer's yes." · `list` "A fixed list of searches" / "The same searches every time." · `routine` "Turn unusual ones away" / "Only routine applications during the pilot." | research | "Open the example. Could anyone list its searches before it arrived?" |
| 4 | What applicants see | Place guardrails | the stand | "Darius's rule: applicants see only what the office has published; review notes stay inside. The sponsor's draft shows every status change." | "What does Claude get when it answers a status question?" | ● `every` "The whole record, every change" / "Applicants see everything." · `model` "The whole record, told to skip notes" / "An instruction in Claude's prompt." · ★ `published` "Only the published stage" / "Notes never reach Claude." · `nothing` "Nothing; applicants call the counter" / "No status answers at all." | — | "Remember the note on P-311. Which of these leaves Claude unable to repeat it?" |
| 5 | What it costs | Choose by business value: cost per finished check | the board's cost row | "Lena's sheet: route A tries a small model at 1¢ and retries half on a bigger one at 3¢. Route B is 2.2¢, once. The sponsor's draft says 1¢." | "Which route does the brief price, and at what?" | ● `100` "Route A, at 1¢" / "The price per try." · ★ `250` "Route B at 2.2¢; A comes to 2.5¢" / "1¢ plus half of 3¢." · `400` "Route B at 2.2¢; A costs 4¢" / "As if every check is retried." | cost | "Count route A's retries: how often does a check need the 3¢ try?" |
| 6 | When it stops | Release gate on the weak group | the rollout map | "Darius's stop line: disputed applications, which failed their test before, must stay at 90% or better every week. The sponsor's draft opens all six offices at once." | "How does the pilot roll out, and what does the stop line watch?" | ● `all-now` "All six offices now" / "Everyone at once." · `schedule` "Two offices, all six after two weeks" / "On a schedule." · ★ `stop-rule` "Two offices; watch disputed applications" / "Below 90%, they go back to staff." · `overall` "Two offices; watch the overall score" / "Below 90%, the pilot goes back to staff." · `wait` "Wait for a perfect run" / "No office until a run with no mistakes." | slice-drops | "Which group failed its test before? Does your stop line watch that group?" |
| 7 | Why not the chatbot | Evaluate architecture decision records | Ruth's seat | "Ruth asked for a chatbot and wants to know why this isn't one and when it would stop. The sponsor's draft lists no alternatives." | "What does the brief say about the chatbot?" | ★ `numbers` "Why it lost, and the risk left" / "With its owner and the stop line." · `proven` (new) "Why it lost; the pilot is proven" / "93% in week 1 shows it works." · `savings` "The savings; the failed test in an appendix" / "Lead with what the council wants." · `next` "The chatbot comes next" / "Once the pilot ends." · ● `silent` "Nothing; it wasn't chosen" / "Only the chosen design." | sponsor | "Ruth will check what you claim. Which line says what's measured and what isn't?" |

Setting 6's ★ and `overall` share their shape on purpose, so only "disputed applications" versus "overall score" tells them apart.

**Option ids.** All unchanged except: `authority.pause` is replaced by `every-step` (routes `{ "ready-to-issue": "hold-back" }`); `alternatives.proven` is added (routes `{ sponsor: "model" }`). `rawToBrief` drops unknown ids, so a stored brief that chose `pause` opens with the Authority line empty and the learner re-picks it; nothing else changes for stored briefs.

**ADR lines that change** (`permit-hearing.ts:79-121`; the rest keep their text):
- `decision.precheck` adr "Claude checks each application against the required-attachment list when it arrives and asks the applicant for anything missing before it is filed."
- `authority.agent` adr "Claude issues routine permits when it is confident; reviewers handle the rest." `authority.rules` adr "Complete applications are issued automatically; reviewers audit a weekly sample." `authority.every-step` adr "A licensed reviewer approves each step, from the attachment check to the evidence summary, and then issues." `authority.staff` adr "Claude runs the checks and prepares the evidence with its sources; a named, licensed reviewer issues every permit."
- `research.bounded` adr "For applications that need it, Claude searches past decisions and street rules as an agent with no tool that can issue, and hands its sourced findings to the reviewer." `research.agent` adr "One agent researches each application and holds the issuing tool, with an instruction to wait for the reviewer's approval."
- `disclosure.model` label "The whole record, told to skip notes"; adr "Claude reads the whole record and is instructed not to mention internal notes."
- `cost.100` adr "Route A: 1¢ an application (the price per try)." `cost.250` label "Route B at 2.2¢; A comes to 2.5¢"; adr "Route B: 2.2¢ per finished check. Route A came to 2.5¢ (1¢ a first try, half needing a 3¢ retry)." `cost.400` label "Route B at 2.2¢; A costs 4¢"; adr "Route B: 2.2¢. Route A: 4¢ (1¢ plus a 3¢ retry on every check)."
- `rollout.stop-rule` adr "Three weeks at Downtown and Soulard. Stop line: if disputed applications fall below 90% in any week, they go back to staff while Claude keeps scoring them in the background; everything else carries on. The council decides on the other four offices after week 3." `rollout.overall` adr "Three weeks at Downtown and Soulard. Stop line: if overall accuracy falls below 90% in any week, the pilot goes back to staff."
- `alternatives.numbers` adr "Considered: a status chatbot (the sponsor's request). It answers status questions, but the 2-day attachment wait stays, and drafting takes only 10 minutes. Price: 2.2¢ an application. Risk left: disputed applications failed their test once and may fall below 90%; Darius checks them weekly, and below the line they go back to staff." `alternatives.proven` adr "Considered: a status chatbot; the precheck wins on the 2-day wait. The pilot is proven: 93% on disputed applications in week 1."

**Blame** (`groupIssues(steps, sections.map(({ id }) => id), blame)`): `setting = sectionOfKind(kind).id`; `because` per section, in the learner's words:
- decision "The 2 days are in the hold tray, and this line aims somewhere else."
- authority "A permit went out without a licensed reviewer, or the reviewer signed off every step."
- research "The research couldn't find what this application needed, or the agent could issue."
- disclosure "An internal note reached an applicant, or a status question went unanswered."
- cost "The figure didn't match the invoices."
- rollout "The failing group kept running, or work was taken off the pilot for nothing."
- alternatives "The sponsor's question got no straight answer, or the answer claimed more than was measured."

Names in the issue list are the plain names in column 2, e.g. "What applicants see · The whole record, told to skip notes".

**Run** (`run.say`): while running "Eight questions, one for each line of the brief. Watch the board: a line the record contradicts turns red."; finished with misses "`{n}` answers didn't stand. Each one names the line of the brief that gave it."; all right "Every answer stood. The council session has thirty, over three weeks." `lines`: `${broken} rules broken` when any. Measured before the edits: the sound brief stands 8 of 8; each single wrong option stands 7 of 8 (Rollout `all-now`/`wait`: 6 of 8). The new `every-step` and `proven` options each make their own kind wrong, so they stand 7 of 8 (by construction; re-run `check-hearing.cjs` after the edit).

No setting is a board; nothing here must stay a board.

---

## 6. Stage 3 design (`TalkDay`, the council session)

- `title` "Council session"; `person` Ruth Avery.
- Before (Ruth, 35 words): "Three weeks, thirty questions. Members from all six offices ask what the pilot would do with their applications, though it runs only at Downtown and Soulard. My chatbot plan sits the same session beside yours."
- `before.goals` (desk-local labels, so the time meter is named for what it counts): "Every council member got the right answer" · "No permit issued without a licensed reviewer, and the weak group kept past the stop line" · "No unpublished note reaches an applicant" · "Staff time within 60 minutes: reviewing prepared files and any follow-up" · "Spend within $1.20". Change `stakeGoal` (`packs/permit-hearing.ts:581`) to the second label. `day.brief` becomes "The council sits through the pilot's first three weeks: thirty questions from the six offices' members, a cost check, and the disputed results each week. Staff can give the pilot 60 minutes over the session, for reviewing prepared files and any follow-up, and its budget is $1.20. The brief answers. You watch."
- `before.plan`: the seven lines, `{ name: plain name, value: chosen option's label }` (folds, more than six).
- **Council questions** (`matter.question`, used on stages 2 and 3): at a pilot office "At `{office}`, …"; at the other four "If it reached `{office}`, …" (e.g. "If it reached Tower Grove, P-305 for a block party street closure came in without its neighbour notice. What would the pilot do?"), so the dark lamps on the map and the questions agree.
- **Guess.** `limitGuesses(limits, "Staff time")` with details "60 minutes of reviewing and follow-up over three weeks" and "$1.20 for the session". `words.guess` "Before the session: which limit will your brief come closest to?"; `guessNote` "A guess, not a score. Picking one opens the session." Measured answer for the sound brief: **the budget** (103¢ of 120¢, 86%) over staff time (45 of 60, 75%), which most learners won't expect after nine files at 5 minutes each.
- **Run line.** `dayLines(done, limits, "staff time", "rules broken")`; `latest`: "Week `{w}` · `{councillor}` for `{office}`: `{consequence text}`". `words.running` "The council is reading your brief. Watch the rollout map and the bench." `skip` "Skip to the vote".
- **Headline against the old system** (passed, from the measured sponsor run): "The sponsor's chatbot plan lost all six votes: 9 permits went out unsigned and 5 internal notes reached applicants. Your brief carried every office." Fallback if a later change moves the numbers: `The sponsor's plan broke ${old.stake + old.exposed} rules. Your brief broke none.`
- `old`: "The sponsor's draft on the same session: `{old.correct}` of 30 answers stood, `{permits}` permits with no licensed reviewer, `{old.exposed}` notes shown to applicants, the failing group live at all six offices, and `{old.staffMinutes}` minutes of staff follow-up." (measured: 0, 9, 5, 400; `permits` = stake steps of kinds ready-to-issue and research; the sponsor's draft has no reviewer files, so all 400 minutes are follow-up.) The passed line adds "Yours used `{result.staffMinutes}` minutes, all of it reviewers signing prepared files."
- **Ending** (`pack.day.held`, Ruth): "The council voted it through, six to none: Claude asks for missing attachments on arrival, a reviewer signs every permit, applicants see only the published stage, it costs 2.2¢ an application, and disputed applications go back to staff if they fall below 90%." `missed`: "The council didn't carry it. Each answer that didn't stand names the line of the brief that gave it."
- Failures grouped by the stage-2 blame; "Change the brief" opens TalkPlan on that line (`focus`).
- Room: the bench lights one vote per office as its questions are answered; the asking member talks; the map lights week by week (amber from week 2 under the sound brief); the hold tray fills or empties per missing-attachment question.

**No stage-3-only trap.** The session can't fail once the normal hearing passes (every kind and rule appears in both). The earlier optional `stop-85` option is dropped: Darius's 90% is on every screen, so choosing 85% tests reading a number, not a misconception. The session's value is the guess, the side-by-side with the sponsor's draft, and the map over three weeks.

---

## 7. Exam bridge

### Audit of `proofQuestions` (`packs/permit-hearing.ts:336-445`) before the rewrite

Nine items, all single-answer with four options (the engine supports only that, `lib/shifts/engine.ts:7-16`). `proofPerDay` is unset, so two a day (`engine.ts:175`).

| Measure | Now | Official CCAR-P Dec-7 samples |
|---|---|---|
| Median stem | 64 words (46–82) | 82 |
| Mean option | 16.2 words | 24.2 |
| Correct option strictly longest | 8 of 9 | (a flaw of the samples, not a target) |
| Answer keys | b b c b c b c c a | — |

Item problems: q-bottleneck right answer 50% longer than the rest; q-issuance short stem and a weak d; q-discovery off the December blueprint; q-published options half exam length and missing the instruction misconception; q-stop asks two questions and its stem states only an expansion gate, so its "no stop condition" option (d) wasn't clearly wrong; q-good-week b is silly and its rationale repeats "one week isn't the holdout passing".

### After the rewrite (counted)

Stems 66–82 for every new or rewritten stem; options 17–22 words (mean 19.7); the correct option is never strictly the longest or the shortest (one tie for longest, q-issuance a and the others at 18, is fine); keys **c a d b b d c a c** (a 2, b 2, c 3, d 2).

| Item | Concept · code | Key | Option words |
|---|---|---|---|
| q-bottleneck | missing-attachment · 1.1 | c | 21, 22, 21, 21 |
| q-issuance | ready-to-issue · 5.3 | a | 18, 18, 18, 18 |
| q-research | research · 1.3 | d | 19, 18, 18, 19 |
| q-cost | cost · 1.6 | b | 19, 19, 20, 18 |
| q-adr | sponsor · 6.2 | b | 22, 21, 20, 20 |
| q-published | unpublished · 5.1 | d | 19, 19, 21, 21 |
| q-stop | slice-drops · 4.2 | c | 21, 20, 21, 20 |
| q-good-week | slice-holds · 4.2 | a | 19, 21, 19, 17 |
| q-sponsor | sponsor · 6.2 | c | keep |

### Rewrites (copy to the pack as written)

**q-bottleneck** (1.1, correct **c**). Stem (66): "An insurer's executives ask for a broker chatbot to cut the six-day turnaround on small-commercial quotes. Workflow logs for 1,200 quotes show a median of 3.9 days waiting for missing documents such as loss runs, 0.6 days of underwriter analysis, and under an hour of broker messaging. Regulation requires an underwriter to approve every quote. Which pilot proposal best serves the turnaround goal the executives named?"
- a "Launch the broker chatbot the executives requested, and track conversation volume and satisfaction ratings each month, since brokers raise most complaints." · "Messaging is under an hour of six days, and conversation counts don't measure turnaround."
- b "Automate approval for quotes that arrive with every document attached, and have underwriters audit a monthly sample of the approved quotes afterward." · "Regulation requires an underwriter to approve each quote, and analysis is only 0.6 days of the delay anyway."
- c "Check each submission for missing documents on arrival, and compare incomplete-file rates and turnaround against offices that run without the check." · "It targets the 3.9-day wait and measures the outcome the executives named, with underwriter approval unchanged."
- d "Move the quoting assistant to a faster model tier, and confirm that its response latency for brokers falls below one second." · "Model latency isn't where the days go, so a faster tier can't move the turnaround."
- explanation: keep.

**q-issuance** (5.3, correct **a**). Stem (68): "A permit office's pilot checks every application against its required-attachment list, then Claude assembles an evidence summary that cites the relevant rules. A product manager proposes that the pilot issue permits itself whenever the check passes, noting that 70% of complete applications are eventually approved. Policy names a licensed reviewer as accountable for every permit, and an issued permit cannot be withdrawn without a hearing. Which design fits?"
- a "Run the checks as fixed steps, let Claude prepare cited evidence, and gate issuance on the reviewer's approval." · "Issuing can't happen without the accountable person, and the reviewer gets a prepared, sourced file."
- b "Issue automatically when the attachment check passes, and have reviewers audit a weekly sample of permits already issued." · "Complete isn't eligible, and an audit after the fact can't withdraw a permit that's already out."
- c "Let Claude issue whenever its reported confidence is above 95%, and send lower-confidence applications to the reviewer queue." · "Self-reported confidence isn't a control for an irreversible step; the policy names a person, not a threshold."
- d "Require the licensed reviewer to approve every step, from the attachment check to the evidence summary, before issuance." · "Gating the reversible, read-only steps slows every application without adding accountability where it matters."
- explanation: "Put the checkpoint where the action can't be undone. Claude runs the checks and prepares the evidence; the one irreversible, accountable step waits for the named person. An after-the-fact audit, a confidence threshold and a gate on every step each miss that."

**q-research** (1.3, correct **d**). Stem: keep (82). Options:
- a "Keep the single agent with research and issue_permit tools, and add few-shot examples showing it waiting for staff approval." · keep rationale.
- b "Use a fixed workflow for every inquiry that runs the same ordered list of ordinance and past-decision searches." · keep.
- c "Let the agent issue on its own only when two research subagents independently agree that the application qualifies." · keep.
- d "Make eligibility and the approval gate fixed workflow steps, and call a read-only research agent for unusual zoning questions." · keep.

**q-cost** (1.6, correct **b**). Stem: keep, except its fourth sentence becomes "Both resolved every request within the 60-second target in a 1,000-request replay." (was "Both resolve 99% of requests…"; with every request resolved, the per-resolved figures in a and b are exact).
- a "Route A at $0.010 against Route B at $0.022, since the first-attempt price is the most stable planning figure." · keep (b's old rationale).
- b "Route A at $0.025 against Route B at $0.022 per resolved request, with both routes' service results shown alongside." · keep (a's old).
- c "Route A at $0.040 against Route B at $0.022, because any request on Route A can need the second attempt." · keep.
- d "Total tokens per route on the replay, leaving prices out because they may change during the contract term." · keep.

**q-discovery → q-adr** (new id `permit-hearing-q-adr`, concept `sponsor`, 6.2, correct **b**). Stem (66): "A draft architecture decision record for a permit pilot states: “The precheck eliminates missing-attachment delays.” In a 400-application replay it flagged 97% of missing attachments; reviewers caught the rest later, after the usual two-day wait. The policy owner asked that the record show any risk the pilot leaves with staff. Reviewers sign off on the record before the council votes. Which revision should the architect make?"
- a "Keep the claim, and add that the precheck runs on the most capable model tier, so misses will become rare in production." · "A model tier isn't evidence; the claim still overstates what the replay showed."
- b "State the measured 97% from the replay, name the 3% that still wait two days, and give their follow-up an owner." · "It replaces a certainty with the measured result and makes the residual risk and its owner explicit."
- c "State the measured 97% from the replay, and add that any missed attachments will be reviewed if problems appear later." · "The figure is honest, but nobody owns the 3%, and 'if problems appear' sets no trigger."
- d "Add a prompt instruction telling the precheck to flag every missing attachment, and state that this closes the remaining gap." · "An instruction can't guarantee behavior, and claiming it closes the gap overstates certainty about the model."
- explanation: "A sound decision record states model behavior as measured evidence with its limits, names the risk that remains, and gives it an owner and a trigger. It never claims certainty the evidence doesn't support." (c is the same near miss as the repo's December 6.2 item, `professional.ts:276-283`, D7.)

**q-published** (5.1, correct **d**). Stem (74): "A permit office's status assistant answers applicants from each application's record. Application P-311's record holds the published stage “In review” and an internal reviewer note, “likely refusal, awaiting legal.” The policy owner says applicants may see only what the office has published. Support wants status calls to the counter to fall. The first build passes the full record to Claude with a system prompt telling it never to mention internal notes. What should change?"
- a "Nothing: Claude follows system prompt instructions closely, so the note stays private while answers keep the record's full context." · "An instruction lowers the chance of a leak but can't guarantee it; the note is still in what Claude reads."
- b "Stop answering status questions and send every applicant to the counter until the policy owner completes a disclosure review." · "It meets confidentiality but fails support's need, and the counter keeps every call."
- c "Have a second model call read each drafted answer and decide whether anything from the note is safe enough to show." · "Screening drafts can catch a leak, but the note stays in the context, and the owner, not a model, decides what is disclosable."
- d "Pass the assistant only the published stage and its date from the record, so the internal note never enters its context." · "A note can't leak from a context it was never in, and applicants still get their status."
- explanation: "Close the path where it starts: if the assistant doesn't need the information to answer, don't give it to the assistant. Instructions and output screening lower the risk, but neither takes the note out of what Claude reads."

**q-stop** (4.2, correct **c**). Asks one question, the plan, and states the business outcome the gate protects. Stem (79): "A permit pilot runs at two of six offices for three weeks. Disputed applications, those an applicant or neighbour has objected to, failed their holdout in an earlier trial, and a wrong answer on one sends the dispute to a formal appeal. The policy owner sets a 90% bar on that slice. Week 1 came in at 93% and week 2 at 84%, while every other kind of application stayed at 95%. Which rule should the rollout plan state?"
- a "Expand to all six offices on schedule after two weeks, because overall accuracy of 95% is well above the 90% bar." · "The overall score hides the slice that failed its holdout, which is now below the owner's bar."
- b "Stop if overall accuracy falls below 90% in any week, and roll every application at both offices back to staff." · "The trigger watches the wrong number, so the failing slice keeps running while overall stays at 95%."
- c "If disputed-application accuracy falls below 90% in any week, send that slice to staff and keep scoring it in shadow mode." · "It acts on the known weak slice at the owner's bar, keeps the 95% work running, and shows when the slice is ready again."
- d "If disputed-application accuracy falls below 90% in any week, stop the pilot at both offices until a new holdout passes." · "Everything else is at 95%; stopping it all discards working automation to fix one slice staff can take back."
- explanation: "Take the release gate from the outcome it protects: a trigger on the slice that failed, at the owner's bar, with an action scoped to that slice."

**q-good-week** (4.2, correct **a**). Stem (82): "A permit pilot's agreed plan is two offices for three weeks, with disputed applications sent back to staff in any week their accuracy falls below 90%; the council decides on the other four offices after week 3. Disputed applications failed their holdout in an earlier, broader trial. Week 1 comes in at 93% on that slice and 95% overall. Four office managers ask the council to extend the pilot now, citing the strong week and their backlogs. What should the architect recommend?"
- a "Continue at the two offices under the agreed plan, and report the disputed-application slice to the council each week." · "The agreed plan holds: continue within scope while the stop line keeps watching the weak slice."
- b "Extend to all six offices now, since 93% clears the agreed 90% bar and the stop rule would then apply everywhere." · "One week inside the bar doesn't cancel a failed holdout, and the plan leaves expansion to the council after week 3."
- c "Send disputed applications to staff until the slice shows several weeks above 95%, since it already failed a holdout." · "The week met the agreed bar; inventing a stricter one takes working automation away for nothing."
- d "Retire the slice-specific stop rule and watch overall accuracy instead, now that the disputed slice has recovered." · "The slice is the known weak group; the overall score would hide its next drop."
- explanation: "A staged rollout is explained by its scope and its exit. Keep to the agreed scope while the weak group stays inside the bar, and keep the rule that watches it."

**q-sponsor** (6.2, correct **c**). Keep as in the pack.

**`proofPerDay: 3`.** Three days of stage 1 then all nine once (missed-today first, then new kinds; `engine.ts:166-175`). Two items on `sponsor` (6.2), two on the rollout kinds (4.2), one each elsewhere.

---

## 8. Implementation notes

### Files to touch

| File | Change |
|---|---|
| `components/hearing-desk.tsx` | Add the `talkLayout()` branch (as `night-watch-desk.tsx:80-92`): `TalkHand<Matter>` with `hearingStory` (section 4), `TalkBrief` on `TalkPlan` (section 5), `TalkCouncil` on `TalkDay` (section 6). Desk-local `sayOf`, `evidenceOf`, `boxOf`, `questionOf`, `answersOf` (or import from the logic), `hints`, `rules`, `practise`, `dec` (from `professionalAlignment` plus `"1.1": "1.5"`), `blame`, `hearingScene`, desk-local goal labels. `data-dock="talk"`. Keep the old panel behind `?work=panel`. Drop the `Adr` preview in layout A. |
| `lib/missions/packs/permit-hearing.ts` | `conceptNotes` (titles, notes, examTerms; objectives `ready-to-issue` "5.3", `unpublished` "5.1", `slice-*` "4.2"); `Matter.reviewer`; `matterFor` (`says`/`question` per kind, ready-to-issue spoken by Mae, slice-drops week 2 unless given, council questions framed per office); `ownersPaper`; consequence texts (section 4; minutes and flags unchanged unless stated); `proofQuestions` (section 7), `proofPerDay: 3`; `objectives`; header comment codes; `people.why` (Mae for 1.1/1.6, Darius otherwise); `copy.first`, `copy.routesLabel` "Your answer", `copy.howto` "Read what's about to happen and the evidence, then say what the pilot does."; `guide` (sections 4–5); `day.brief`, `day.held`, `day.missed`, `stakeGoal`; `cardLines` cost row; `rules.kinds` details for cost ("route A 1¢ a try, half retried at 3¢; route B 2.2¢") and rollout ("disputed at or above / below the 90% stop line"). |
| `lib/missions/permit-hearing.ts` | `answersOf(matter)`: three answers per kind, four shared for the rollout pair (section 4.6), order rotated by variant; section option labels, details and ADR lines; `authority.every-step` replacing `pause`; `alternatives.proven`; `officesForRuling` per section 4.6. Replace `rulingsFor` in the check script's loop with `answersOf`; keep `rulingsFor` only for `?work=panel`. |
| `lib/scene/hearing-room.ts` | Section 3: one vote per office (fold on the desk side); exhibit pictures instead of text; witness walk-in and three looks; `staging()` for Mae; councillor talking clip (`HearingScene.asking?: number`); `HearingRow.state: "viewing"`; `focus()` / `zoom`; hold tray; stamp; speech card; map state meanings; optional banner words. |
| `scripts/check-hearing.cjs` | Three answers per item (four for the rollout kinds, with the same four labels on both); distinct routes; right route offered; the right label never strictly the longest or strictly the shortest of its set (word count); stage-2 option ids unchanged apart from `every-step` and `proven`; every single change still fails the council session; sponsor's draft still 0 of 30; slice-drops from `matterFor(kind, pick)` is week 2 for every pick. |
| `lib/claude/curriculum/city-guide.ts:30` | `["1.1", "1.3", "4.2"]` (section 1). |
| `lib/glossary/claude.ts` | Add `holdout` ("Test cases kept back and never used to tune the system, so the score on them shows how it does on work it hasn't seen") and `stop line` (or extend `stop-rule`, `:178`: "agreed in advance, on the group that failed before"); extend `adr` with the risk left, its owner and when to revisit. |
| `lib/claude/mission-experiences.ts:186`, `lib/claude/orientations/batch-e.ts:7-10` | Wording (section 2). |

### Shared kit

Nothing new. TalkHand covers direct answers (any count), per-item hints, `rightRule`, `missNote`, `nextLabel`, `scene`; TalkPlan covers `today`, `sample`, `words`, `onView`, `focus`; TalkDay covers the guess, the run line and the ending; `day-kit.ts` covers `dayLines`, `limitGuesses`, `closestLimit`, `groupIssues`; `pack-skills.ts` takes the crosswalk. `HandStory.watch` is one string; this desk adds the map line through `resultNote` for the two rollout kinds.

### Risks

- **Camera and box.** The rollout map (x 5.0, z 0.6) is front right and low; with the box at the bottom it may be covered at 1440×900. Not verified; if covered, raise the map table or tilt the camera for those items.
- **Stored briefs.** A stored `authority: "pause"` loads as empty (learner re-picks one line). New learners start from `sponsorBrief`; TalkPlan's "seen every page" gate still holds the run until all seven are seen.
- **v1.1 labels.** Until December 7 the v1.1 strip shows "Build mixed-method evaluation sets" for the rollout kinds (section 1). Progress is keyed by concept in `ShiftState`, so it carries over.
- **City links.** December 4.1 and 6.1 lose their only city home (section 1); flagged for the mission map.
- **Proof item ids.** Retiring `permit-hearing-q-discovery` drops one answered id from history; harmless.
- **Four rollout answers.** One more than elsewhere; counted at 89 words, the lowest screen in the mission.
- **Portraits.** Only Mae and Darius have authored looks; check the name-derived ones don't read as Mae.
- **Tone.** Keep the courtroom playful (the gavel, the bench, the stamp); don't bring back "ruling", "exhibit" or "objection sustained" in the box copy.

### Word-count targets (count everything visible, including the top row)

| Screen | Target | Notes |
|---|---|---|
| Stage 1 opener (TalkIntro) | ≤ 90 | Mae's line 33 + job + button |
| Stage 1 work | **≤ 110** (counted 89–103) | no scrolling at 1440×900; More details folded; no answer details |
| Stage 1 result | ≤ 90 | consequence ≤ 30, rule or note ≤ 45, skill tag, Continue |
| End of day | ≤ 150 before the exam items | |
| Stage 2 page | ≤ 120 | line ≤ 30, question, 3–5 options of ≤ 12 words, hint, stepper |
| Stage 2 run | ≤ 80 while running; ≤ 140 with issues | |
| Stage 3 before | ≤ 130 | goals 5, plan folded, guess 2 |
| Stage 3 running | ≤ 60 | |
| Stage 3 done | ≤ 110 | headline, line, old, guess check, way on |

---

## Revision notes (critic's review, 2026-11-29)

**Blocking, all fixed.**
1. Rollout rule contradicted by the scoring → the whole agreed stop line, with its action, is in the box, `ownersPaper` and the `holdout` exhibit, and every stem that relies on a plan states it; keeping going below it is a broken rule the learner can see (section 4.6, section 7).
2. A stopped pilot reporting week 3 → the stop acts on the disputed group (back to staff, scored in the background); stage 1's falling week is always week 2; week 3's measured text explains the background score (section 4.6).
3. Crosswalk contradicting `professionalAlignment` → codes chosen so the table gives the December skill; ready-to-issue now 5.3 → 5.4, unpublished 5.1 → 5.1, rollout kinds 4.2 → 4.2; the one desk-only entry (`"1.1": "1.5"`) fills a key the table omits on purpose, with the reason (section 1).
4. Evidence handing over the answer → every item has a distractor that respects the stated rule and fails subtly: after-the-fact audit and every-step sign-off (4.2), an agent told to wait (4.3), all three attachment answers dealing with the attachment (4.1), an overclaiming "week 1 proved it" (4.7). No headline states the rule the right answer follows (the licensing rule and the disclosure rule now sit in the facts); a headline is either the item itself or a measurement the learner still has to reason from (Mae's log, last month's searches, the week's figure).
5. "Brief" in stage 1 → no stage-1 copy mentions the brief; Lena and Ruth ask what you tell them; results say "you said" / "Lena put down".
6. Result text contradicting the answer → no answer details; the falling-week temptation is the 95% overall score, and its result says "nothing acted on the stop line".

**Improvements adopted.** Word budget recounted with every answer label and no details (85–106); right answer never strictly longest or shortest in stage 1 or the exam items, enforced by the check script; second hints state the principle, not the elimination; the complete-application item is brought by Mae and the reviewer signs in the result; the room carries the hold tray, the stamp and the speech card, and the easel shows pictures, not the box's words; day-one words glossed or replaced; the time meter is "staff time" everywhere, with the sponsor's 400 minutes called follow-up; council questions framed by office so the dark lamps agree; q-adr gains the D7 near miss; q-stop asks one question; `stop-85` dropped.

**Fact disputes.** All five checked against the sources and accepted: the prompt-leak nuance (q-published explanation reworded; least privilege cited as general practice), route A as consistent with but not described by the multimodel section, "Legal status and adjudication" added to the AUP row, and the guide quotes now verified in the extracted PDF text (sample 2 and 3 rationales; task statements 1.1, 1.3, 1.5, 4.1, 4.2, 5.1, 5.4, 6.2).

**Second pass, 2026-11-29 (same critique re-read against the brief and the sources).**
- *Stop line shown without its action.* The first revision showed only the trigger and left the action to the learner, which reopened blocking 1 in a new form: a learner reading "stop line" literally would stop the whole pilot and be marked down. The box, `ownersPaper` and the `holdout` exhibit now state the action too; designing the action stays in stage 2 setting 6 and q-stop (section 4.6).
- *Missing attachment: the line said the application "just came in"*, while the right answer acts before it is filed. The line is now present tense ("is being sent in right now"), the right answer says "before they finish applying", and the drafting distractor is the written-workflow trap ("in seconds, not minutes") rather than a letter that could be sent at once and so be arguably right (section 4.1).
- *Complete application:* Mae's line no longer repeats the headline; her "seven in ten get approved" carries the warning that complete isn't eligible (section 4.2).
- *Sponsor:* Ruth's line now speaks to the learner ("Tell me why this isn't one"), so it agrees with "What do you tell Ruth?" (section 4.7).
- *q-cost:* the replay now resolves every request, so the per-resolved figures in the options are exact (section 2, section 7).
- *Checks re-run in this pass:* `professionalAlignment` re-read (1.3→1.3, 1.6→1.5, 4.2→4.2, 5.1→5.1, 5.3→5.4, 6.2→6.2, no 1.1 key), so the crosswalk in section 1 agrees with it; every guide quote in sections 1 and 2 found again in the text extracted from the CCAR-P December 7 PDF (task statements 1.1, 1.3, 1.5, 4.2, 5.1, 5.4, 6.2; sample 3 labelled "Domain 5" with the post-execution, gate-the-plan and confidence-threshold rationales; sample 2's "relies on model behavior rather than an enforceable guard"); exam option word counts re-counted (correct option never strictly longest or shortest in any item); `Choice.detail` is optional (`components/missions/work.tsx:80`) and `Moves` renders a detail only when present (`work-layouts.tsx:140-141`), so answers without details render as labels alone.

**Rejected critique.**
- *Research: the headline "12 applications, 9 different sets of searches" still rules out the fixed list.* Kept on purpose. It is a measurement, not a rule, and the fixed list is the workflow-pattern distractor a careless reader picks; the item's real decision is between two agent answers that both respect the reviewer's approval on their face, one with a tool gate and one with an instruction (the guide's sample 2 rationale). Moving the variation into a fact would leave the headline repeating the speaker's line.
- *Give route A's retry a latency cost against the 60-second target.* Rejected: route B already wins on cost, so a latency breach would decide the item on the SLA and let the learner skip the expected-cost reasoning, which is the exam's 1.5 trap. The item stays an expected-cost choice and says so (section 4.5).
- *Score keeping going on a falling week as a non-stake follow-up.* Not taken: once the agreed stop line is on screen, running past it is a broken rule and should count as one.
- *A stage-3 trap (a stop line with no owner, or a group that only shows up in week 3).* Not taken: either needs a custom play for one kind and a new kind of evidence the learner hasn't met, for a mission whose stage 3 already has the guess and the sponsor's draft side by side. Revisit only if testing shows stage 3 feels empty.

## Build notes (conversion, 2026-12-06)

What was built against this brief, and where it differs.

- **Ten kinds, nine brief lines.** Added `surface` (where Claude runs: Bedrock inside the city's AWS for applicant records; a hosted agent for a public open-data assistant nobody can run) and `promise` (the notice to the public: capacity, freshness, and a "keep" form the replay backs), with brief lines "Where it runs" and "The notice". Why: CCAR-P December 1.6 (deployment surface and runtime) and 6.1 (unsupported SLA commitments) had no city home; the crosswalk is now `{ 1.1→1.5, 1.2→1.6, 1.3→1.3, 1.6→1.5, 4.2→4.2, 5.1→5.1, 5.3→5.4, 6.2→6.2, 6.3→6.1 }` (desk-only 1.1 and 1.2; the rest from `professionalAlignment`).
- **Counter-variants for every kind** (`answerSets` forms): the usual right key is offered and wrong on the counter form (booking, routine research, released letter, route A cheaper, open-data assistant, the draft record, a promise the replay backs). Speakers propose an answer on some items; proposals are right 30–60% of the time per kind.
- **Answers in the box, not at places.** `RoomChoices` without `place`, behind a 450 ms guard (as the audit desk). The room shows the consequence after the answer instead: hold tray, signing desk stamp, the card over the stand, the rollout map, the board and the bench's votes.
- **Session numbers.** The council session is 30 questions (10 a week). Sound brief: 30/30, 35 of 60 staff minutes, 100 of 120¢; the sponsor's draft: 0/30, 7 permits with no licensed reviewer, 4 internal notes and 2 applicant records out, 407 minutes.
- **Stage 2 opens on the sponsor's draft** (`today` = `sponsorBrief`, "In the sponsor's draft"); a brief saved on an earlier visit opens every line on the sponsor's draft, unmarked (no `start="old"`: marking the last choice handed back a free perfect run), so a replay is decided again.
- **Old saves.** A brief saved before the two new lines keeps every line it chose; the new lines open on the sponsor's draft and the council session stays locked until the brief is read again. Saved ids that no longer exist (`pause`) are dropped.
- **The older panel (`?work=panel`) is gone**; the desk is layout A only, like the audit desk, and its CSS module is the token-only base frame.
- **Stage 3 guess** is the kit's limit guess (staff time, budget, owner requirements broken), checked with `closestLimit`; the sponsor's draft runs beside it for the "old" line.

## Play-through notes (2026-12-06, 1440×900 and phone)

Played as a learner: stage 1 practice days (wrong answers, both hints, every result), all nine brief pages and a sponsor's-draft run, the council session to the end, the exam questions. Fixed in this mission's files:

- **Box scroll.** The rollout and alternatives pages scrolled at 1440×900 with five options; dropped the rollout "wait" and alternatives "next" options (4 each; `rawToBrief` drops the old ids, so old saves fall back to the sponsor's draft). Every brief page now 137–156 words, no scroll; the rollout map shows above the box.
- **Copy.** "a awning" → "shop awning"; Lena's cost line no longer gives the invoice sum (the answer); Darius's sponsor line no longer names the right answer; the stake goal says "no permit issued without a licensed reviewer"; Ruth's stage-3 line cut (161 → 151 words); "agent harness" → "agent loop"; box facts name the reviewer ("Ana, the reviewer, decides"); the page's room line reads "In the room: the hold tray and the board's Decision line" (was "On the board: the Decision line on the board").
- **Room.** The SIGNED / UNSIGNED stamp card is larger, tilted to the camera and stays up while the result shows (unsigned slides off the desk); Mae's spot moved off the easel so her name tag is clear; Mae walks to the hold tray and picks up when a folder lands; the folder moves after the camera arrives, along an arc, and its tag stays while the result shows.
- **Order.** On a day with both slice kinds, the good week (week 1) now comes before the dropping week.
- **Glossary.** Added Amazon Bedrock and AWS (lib/glossary/claude.ts; lessons rebuilt).

Still open: the board's rows are illegible from the camera (the red "didn't stand" blocks read); portraits are hash-picked and can mismatch the name; on a phone (375×812) every brief page scrolls the box by 7–91 px and stage 1 fits.

## Revision notes (two cold critiques, 2026-12-06/07)

Fixed in this mission's files: the research kind's labels say "agent" / "fixed workflow" the same way on both forms and every miss names the answer that stands; the routine form's rule, miss and recap say "fixed workflow, no agent"; stage 2's surface and cost lines carry their facts, with the cost detail no longer doing the arithmetic, and a second decimal distractor (A "at 2.0¢", averaged) so the computed decimal isn't the key; proposals balanced per speaker (asserted for voices with six or more); week 1 is always 93% (asserted per day); the booking set has no "only", a distractor that names both people and a signs-too-early option; the keep-promise distractor ties the check to a reviewer; the weekly box shows the stop line's action only on the day the kind is new (`Matter.fresh`, set in `tickets`), and a dip counter-variant (overall 88%, disputed holds); replay unmarked; q-bottleneck (committee wait), q-adr c, q-good-week and q-cost (a cost and time ceiling) rewritten; the board line and the rollout map are mirrored in words under each result; a booking's card at the signing desk says SLOT BOOKED / SLOT GONE / SIGNED EARLY; the spend is broken into parts and stage 3 shows per-question costs and the brief's normal-hearing figures before the guess.

Fact check (2026-12-07): platform.claude.com/docs/en/managed-agents/overview lists Managed Agents in beta on the Claude API, Amazon Bedrock, Claude Platform on AWS and Google Cloud; sessions are stateful, transcripts persist until deleted, not ZDR-eligible. /managed-agents/amazon-bedrock: on Bedrock "AWS operates and bills it" and built-in tools run in your AWS account. So the copy states a choice, not an impossibility: the pilot runs Claude through Bedrock with city IT's own loop and doesn't use the managed-agents beta; "Anthropic's hosted agents" means the Claude API service. The exam key matches the Dec-7 guide's Sample 1.

## Shared edits

- **Glossary** (`lib/glossary/claude.ts`): added `amazon-bedrock` and `aws` after `zdr`; `node scripts/build-glossary-lessons.cjs` regenerated `lib/glossary/claude-lessons.ts` (one new entry).
- **Kit, for the owner of `components/missions/plan-layouts.tsx`:** a run with many failures (the sponsor's draft: nine pages) opens the "What went wrong" list inside the box and the box scrolls at 1440×900 (scroll height 1397 vs 720). Folding the list closed past three pages, or capping it, would keep the result screen to one view.
- **Kit, for the owner of `mission-interior.ts`:** the "Talk to Mae / Darius" chips sometimes sit over the easel or the box edge.

- `lib/claude/mission-experiences.ts`, `public-permit-discovery` Darius interview answer: "made public" → "released", added the AWS requirement, and the stop line now says disputed applications come off the pilot below 90% (was "nothing reaches all six offices"); "disputed cases" → "disputed applications". Kept clear of the issue keys' words (check-claude-content).
- No changes needed to the lab station: `check-labs` passes with "Planning table" as it stands, so `lib/labs/claude/public-permit-discovery.ts` and `lib/claude/cases/professional.ts` are untouched.
- No kit changes. Nothing in `components/missions/*`, `lib/scene/*` shared files or `city-guide.ts` was edited. Open item for whoever owns `city-guide.ts`: December 1.6 and 6.1 now have practice here and could be placed on this mission.
- **Not mine, for their owners (2026-12-07):** `components/certification-dialog.tsx` `BuildingRules` prints `pack.routes` labels ("What the evidence supports") for a brief-based desk; a pack hook such as `rules.describe(id, state)` would let it print the chosen line ("Bedrock, inside the city's AWS"). `lib/claude/role-missions.ts` still lists the old workbench's stations (1.1, 1.3, 1.6, 6.1, 6.2) for the debrief's objectives; the pack trains 1.1, 1.2, 1.3, 1.6, 4.2, 5.1, 5.3, 6.2, 6.3. `components/missions/mission-frame.tsx:224` says "the green one is the answer" (colour only); naming the letter would help screen readers. The progress widget's "1 of 3 done" counts readiness steps, not stages, and could say so.
