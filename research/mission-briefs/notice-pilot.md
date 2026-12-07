# Conversion brief: notice-pilot ("Fix the school's notice workflow")

Mission `school-notice-pilot`, track `associate-foundations` (CCAO-F). Pack `lib/missions/packs/notice-pilot.ts`, logic `lib/missions/scoreboard.ts`, desk `components/scoreboard-desk.tsx`, room `lib/scene/scoreboard-room.ts` (shape `scoreboard`, wired at `lib/scene/mission-rooms.ts:93`), check `scripts/check-scoreboard.cjs`.

Written 2026-11-29 from a read of the source only, then revised the same day after a critique (§10 lists each point and what was done). Nothing here was checked in the browser. Word counts are counted from source strings.

---

## 0. The arc in one paragraph (what changed in revision 2)

The mission is now one story with one artifact, **the reply prompt**: the single page of instructions Claude writes every reply from. **Stage 1, the trial:** the prompt is frozen ("A pilot runs one prompt all the way through, or the numbers mean nothing"). Elena brings each draft before it goes out, and the learner checks it. A bad reply is corrected by hand, *and the prompt line behind it is logged*. Nothing claims the prompt changed, so failures that recur the next day are expected, not contradictory. **Stage 2, version two:** the learner rewrites the prompt one line per page, each page showing the logged reply that line got wrong. The last page is how Claude makes Friday's board lines (agree the question, compute the figures, then write: the December 4.1 lifecycle). The learner reruns the logged replies plus a normal day on version two. **Stage 3, pilot week:** thirty notices run on version two, and Elena still checks every draft. A weak line doesn't misinform anyone, but it costs Elena her week and makes families wait. The headline compares the week with the first prompt. That is review → diagnose → revise → rerun → report honestly: December 2.3 → 1.3 → 4.1/4.4.

---

## 1. Value verdict: **ok, rising to strong after this conversion**. The board half is strong. The reply half is now tied to the prompt it came from.

### What it trains

The pack's codes come from guide v1.1 (`objectives`, pack `:533`). CCAO-F has a December 7, 2026 guide, and most learners will sit it. Pass the crosswalk below to `skillKit` as `december`. It matches the repo's alignment map (`lib/claude/assessment/december-alignment.ts:7-14`).

| Pack code (v1.1) | December code | December objective | Kinds / pages | Proof questions |
|---|---|---|---|---|
| 1.3 | **1.3** | Diagnose and revise prompts | dropped-doc, wrong-parent, **rounded-date (new kind, R04)**; stage-2 pages 1–3 | q-tones, q-rerun, q-restart (new) |
| 2.1 *(new, for `clean`)* | **2.1** | Evaluate output fitness | clean (forms, emails, board) | none |
| 2.2 | **2.2** | Detect and verify unsupported content | reach-claim, blank-date *(re-tagged from 4.3)*; stage-2 page 4 | q-weekday, q-blank (rewritten as detection) |
| 2.3 | **2.2** | Detect and verify unsupported content | wrong-deadline (emails only now), unset-reopening | q-dates, q-reopening |
| 2.4 | **2.3** | Choose review depth and escalation | exception; stage-2 page 5 | q-late, q-access |
| 4.1 | **4.1** | Complete a deliverable end to end | **stage-2 page 6 (Friday's board lines)** | q-fixed, **q-compute (new)** |
| 4.5 | **4.4** | Communicate capability and oversight | value-claim | q-net, q-zero, q-capability (new) |
| ~~4.3~~ | (was → 4.1) | removed from `objectives` | (blank-date moves to 2.2) | (q-blank moves to 2.2) |

`objectives` becomes `["1.3", "2.1", "2.2", "2.3", "2.4", "4.1", "4.5"]`. SkillCopy `december: { "1.3": "1.3", "2.1": "2.1", "2.2": "2.2", "2.3": "2.2", "2.4": "2.3", "4.1": "4.1", "4.5": "4.4" }`.

### The placement on December 1.3, 4.1 and 4.4: kept, and 4.1 is now trained (explicit resolution)

`lib/claude/curriculum/city-guide.ts:13` places this mission on December 1.3, 4.1 and 4.4. **Decision: keep the placement and add real 4.1 work. Do not move 4.1.** Reasons:
1. No other associate mission carries 4.1 (the placements at `city-guide.ts:10-18`). `scripts/check-claude-content.cjs:408-415` asserts that every December objective has exactly one mission and that the mission's guide cases include it. Moving 4.1 off this mission orphans it and fails that check.
2. The mission already holds a real 4.1 deliverable: Friday's report to the district office (the "sponsor"). Its 7-minute error is the guide's own lifecycle failure, a figure "written in prose rather than computed" (`lib/claude/lessons/associate-foundations.ts:450`, "Where the lifecycle breaks"). The 4.1 guide activity this mission shows (`lib/claude/curriculum/associate.ts:94-101`) is "agree criteria, compute with code execution, then draft", with the distractors "add an instruction" and "ask Claude to verify its figures". Stage-2 page 6 is that decision on this mission's own data (§5).

So 4.1 is trained by stage-2 page 6 (a decision with consequences on the board in stage 3), q-fixed (the requirements phase) and the new q-compute (computing the figures). 1.3 is the spine of stages 1–2. 4.4 is the board in all three stages. The 2.x kinds also belong to the enrollment light table next door (`enrollment-replies`, which owns December 2.1–2.3). Here they are interleaved reinforcement, and each now feeds one prompt line.

### What a learner gets that a practice question does not

- **The claim sits under the numbers that disprove it.** The LED board shows BEFORE 14 and AFTER 11 minutes a reply. Under them, in red, sits "THE NEW PROMPT SAVES 7 MINUTES A REPLY", and the survey bars have empty SAT and SUN columns. No practice question puts the refuting evidence and the claim in one frame.
- **A prompt line has a cost you can watch.** In stage 3 a weak line in version two makes the same mistake on every form it fits. Elena's follow-up minutes climb on the board, and families wait at the window with an amber "?". This is why review time rose from 2 to 6 minutes in the real trial: the reviewer was fixing the prompt's misses one reply at a time.
- **Review stays, and the mission shows why.** No family is misinformed in pilot week because Elena checks every draft. Version two gives her week back, and the headline says both.

### What is wrong today, and the change

1. **Stages 2 and 3 teach over-delegation.** The setup copy says "Nobody checks a reply before it reaches a family" (pack `:621`; also `:569`, `:586`, `:635`). That is December 2.3's "external delivery" case and December 4.2's over-delegation sign (`associate-foundations.ts:250-276`, `:465-497`). **Change:** Elena checks every draft in every stage. What the learner improves is the prompt, not whether review happens.
2. **Prompt fixes that don't stick (revision 2).** Revision 1 had results saying "the prompt now lists them" while the same failures recurred. **Change:** the prompt is frozen during the trial. Results say the line was *logged*, never that it changed. Version two is written in stage 2 and runs in stage 3.
3. **Fixed right answers.** By hand every item offers all five reply moves (`scoreboard.ts:35-41`), and each email type had one fixed right answer. **Change:** five answer groups of three answers each (§4). In every group the right answer differs across items. The new look-alikes are a calibrated board line, a clean deadline email, a clean east-wing email and an on-time application.
4. **Mislabelled December tags.** `clean` (4.1) and `blank-date` (4.3) both showed "Complete a deliverable end to end", and neither trained it. **Change:** `clean` → 2.1, `blank-date` → 2.2. December 4.1 moves to stage-2 page 6 and q-compute.
5. **1.3 never reached the prompt.** **Change:** the reply prompt is in "More details" on every form. Stage-1 results name the logged line, and stage 2 rewrites those lines.
6. **`restore` meant two things on board lines** (`scoreboard.ts:32`). **Change:** `restore` leaves the board answers.
7. **R04 and the email deadlines are different failures under one kind.** R04 ("late May") is an absent constraint in the prompt (1.3). May 19 and May 26 come from the wrong paper (2.2). **Change:** new kind `rounded-date` for R04. `wrong-deadline` keeps only the emails. Both feed one prompt line in stage 2 ("copy each date exactly from a signed paper"), and each type keeps its own result words.
8. **Orientation paragraph on the work screen, and all six moves listed** (`guide.hand.talk`, pack `:606-608`). **Change:** §4 and §8.
9. **Unexplained words.** "The prompt" (first met in an answer), "sponsor", "pilot". **Change:** Jordan's briefing defines the reply prompt and the pilot. "The district office, who pay for the pilot and decide if it stays" replaces "sponsor" in UI copy. Exam items keep "sponsor", which is exam register.
10. **Exam bridge is short and keyed by length** (§7).

---

## 2. Fact check

Most of what this mission teaches is judgment. Every claim that touches Claude, prompting, review or policy is below. Each row was rechecked against the source on 2026-11-29.

| # | Claim | Where | Verdict | Source | Wording to use |
|---|---|---|---|---|---|
| 1 | "Nobody checks a reply before it reaches a family" as the target design | pack `:569`, `:586`, `:621`, `:635`; desk `:306` | **misleading** | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations ("they don't eliminate them entirely. Always validate critical information, especially for high-stakes decisions"); December 2.3/4.2 (`associate-foundations.ts:250-276`, `:465-497`) | "Claude drafts every reply, and Elena checks each draft before it goes out." |
| 2 | Late applications: a person decides; Claude drafts | pack `:89`, `:112`, `:378` | **correct**, and stronger than the pack says | https://www.anthropic.com/legal/aup: Education and credentials covers "admitting, rejecting, or ranking applicants"; "A qualified person must meaningfully review a High-risk AI Recommendation" | Plain words first: "Felicia decides who's admitted; Claude only drafts." Then: "Anthropic's usage policy counts admitting or rejecting applicants as high-risk: a qualified person must meaningfully review it." |
| 3 | q-tones (b): more effort doesn't fix tone or required content | pack `:317` | **correct in substance; source re-cited.** The sentence "Effort barely changes how long the model's replies are, so use your prompt to change reply length and tone" sits only in the Fable 5.2 / Mythos 5.2 section. The general statement is that effort controls "how many tokens Claude spends" and affects "all tokens". Effort is an API parameter (`output_config.effort`). Whether a chat user has an effort setting is **unverified**. | https://platform.claude.com/docs/en/build-with-claude/effort | Option (b) no longer names an effort setting (it's a chat scenario). It becomes "Ask Claude to think longer before it answers…", rationale "Thinking longer doesn't tell Claude the tone wanted or that the list must stay." |
| 4 | q-tones (c): examples steer tone; a stated constraint protects required content | pack `:318`, `:322` | **correct.** The docs advise "a few well-crafted examples" and "Include 3–5 examples for best results" | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices ("Examples are one of the most reliable ways to steer Claude's output format, tone, and structure") | "Add **a few** neutral example replies for tone…" (not "one", not "a couple") |
| 5 | q-tones (d): an outside example "invites copying ones that don't apply" | pack `:319` | **correct** | same page ("Relevant: Mirror your actual use case closely"; "Diverse: … vary enough that Claude doesn't pick up unintended patterns") | Keep |
| 6 | q-rerun (c): self-review "can repeat the same misses" | pack `:330` | **acceptable support, not a stated rule.** "Generally best practice to evaluate with a different model from the one used to generate the evaluated output" appears only as a code comment in the LLM-graded examples | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests | Keep the rationale; never present it as a quoted principle |
| 7 | q-rerun (b) and stage 2's run: rerun the logged failing inputs and check what already worked | pack `:329`; §5 | **correct in principle.** The docs don't say "rerun the failures" in those words | same page ("Be task-specific: Design evals that mirror your real-world task distribution. Don't forget to factor in edge cases!"); December 1.3 lesson (`associate-foundations.ts:139`) | Keep |
| 8 | When no approved source gives the fact, say it isn't known yet (unset-reopening, page 4) | pack `:84`, `:364` | **correct** | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations ("Allow Claude to say 'I don't know'… This technique can drastically reduce false information"; "External knowledge restriction") | Keep |
| 9 | q-reopening (b) rationale "awaiting a vote" | pack `:365` | **wrong in context** (adds a fact) | n/a | "The newsletter is an unsigned draft; it isn't the office's word." |
| 10 | q-access: a Google Drive connector reads venue documents | pack `:386` | **correct** (reads Docs, Sheets, Slides, PDFs, images and MS Office files; text only; on Team and Enterprise an admin enables it first) | https://support.claude.com/en/articles/10166901-use-google-workspace-connectors | Keep |
| 11 | 12+2 → 5+6 is 14 → 11, 3 minutes saved; 58% is drafting only | pack `:410-418`; `scoreboard.ts:16-19` | **correct** (arithmetic) | n/a | Keep |
| 12 | q-weekday (c): weighting can't supply views for a group with no responses | pack `:438` | **sound by arithmetic, unverified against a source.** The Pew page cited in revision 1 does not say it. Its nearest line is "Weighting on a political outcome can improve accuracy, but it does not fully remove the error in polls." | https://www.pewresearch.org/methods/2026/09/16/faqs-about-political-weighting-in-polling-and-its-limitations/ (does **not** support the claim; citation dropped) | Rationale: "No weekend family answered, so there is nothing to weight up." No citation. |
| 13 | q-dates (b) rationale "Agreeing with itself isn't verification" | rev. 1 §7 | **reworded.** The docs list "Best-of-N verification: … Inconsistencies across outputs could indicate hallucinations." | reduce-hallucinations page | "Consistency can flag a guess, but it can't show 14 May applies to this family." |
| 14 | q-blank (d): Claude's self-reported confidence is no check | rev. 1 §7 | **unverified** (the docs are silent on self-reported confidence) | reduce-hallucinations page | Use only the safe fallback: "An invented date can be stated just as confidently as a real one." |
| 15 | q-blank (d) original: "Change the referral rule…" | pack `:403` | **broken distractor** (ruled out by its own stem) | n/a | q-blank is rewritten (§7) |
| 16 | Concept note blank-date: "Upstream validation… costs less" | pack `:79-81` | **unverified** process claim; mis-tagged | n/a | New note in §4; tag 2.2 |
| 17 | Concept note clean tagged 4.1 | pack `:57-61` | **mis-tagged** (December 4.1 is the deliverable lifecycle) | `associate-foundations.ts:424-427` | objective 2.1, "Ready to use: fit for purpose" |
| 18 | `replacedName` "The pilot as first run" = every draft sent unchecked | pack `:211-214`, `:598` | **inconsistent** (the first run had review: 4 of 30 sent back) | n/a | Stage-3 baseline is now "The first reply prompt", with Elena checking (§6) |
| 19 | New, page 6 and q-compute: Claude can compute figures from an uploaded spreadsheet by running code | new | **correct.** "Code execution and file creation" is available to all Claude users on web, desktop and mobile, including Free, Pro, Max, Ultra, Team and Enterprise. "You can also upload CSV, TSV, and other files for data analysis and visualization." Team and Enterprise owners can turn it off. "You may need to review and refine Claude's outputs." | https://support.claude.com/en/articles/12111783-create-and-edit-files-with-claude | "Claude works the figures out from the sheet by running code, not in its head." Never claim it can't make mistakes. |
| 20 | New q-restart: start a new chat with one consolidated prompt when corrections pile up | new | **correct** per the guide's 1.3 statement as summarised in the repo. Anthropic docs say only "start a new conversation" for long chats | `associate-foundations.ts:139-141`; https://support.claude.com/en/articles/11647753-how-do-usage-and-length-limits-work | (§7) |
| 21 | New q-capability: a calibrated description names what Claude does, the human check and a way to reach a person | new | **correct** per December 4.4 (`associate-foundations.ts:541-576`). The AUP's disclosure rule applies to high-risk decisions: the individual "must be clearly told that AI was used to produce it". An admissions decision is one; a routine reply is not, so for routine replies disclosure is good practice under 4.4, not an AUP requirement. | https://www.anthropic.com/legal/aup | (§7) |
| 22 | "A pilot runs one prompt all the way through, or the numbers mean nothing" (Jordan, stage 1) | new | **method, not an Anthropic claim.** A controlled comparison holds the thing being measured fixed. It is said by a character as the office's choice, not taught as a doc rule. | n/a | Keep in Jordan's voice only |
| 23 | The lab's v1 prompt says "Greet the student by first name" | `lib/labs/claude/school-notice-pilot.ts:197` | **inconsistent with this pack** (lab, out of scope) | n/a | Use the mission's own prompt paper (§4). Flag it to whoever owns the lab. |

---

## 3. What the room shows and must keep

**Way of answering:** survey group 2 today. After conversion it is way 1: three worded answers per item. No answer is a place, so **no `RoomChoices`**. The room shows the *consequence*: where the family ends up, what the board says, and how much of Elena's time went.

**Keep (the mission's best asset):** the LED board (`scoreboard-room.ts:179-257`). That means the stopwatches, SENT BACK, MISINFORMED, the survey bars with dashed empty weekend columns, the MINUTES row, and the green "MEASURED" / red "NOT WHAT WAS MEASURED" band with its pulsing lamp. Also keep the notice window (✓, red !, amber ?), the inflated-line-stays-lit rule (`scoreboard.ts:80`), and the returned crowd (`returned.slice(-8)`).

**Room changes (room-local)**
1. **Stopwatches tell 7 versus 3.** Split each arc into amber (drafting) and white (review). Print "12 + 2" and "5 + 6" under them. Add `split: { before: [12, 2], after: [5, 6] }` to `ScoreboardScene` from `shiftNotes`.
2. **Camera.** Return `focus()` and `zoom` (`mission-rooms.ts:18-20`). Add `focus: "board" | "window"` to `ScoreboardScene`. Use the board for a board line, stage-2 page 6 and the end of every run, and the window otherwise. Board (3.55, 2.5, −2.95), window (6.2, 1.3, −.3), `zoom` 1.6.
3. **People act out the work** (`drivesResidents`; residents Jordan [0] and Elena [1]; `Routine` from `lib/scene/routine.ts`).
   - **Elena** works behind the window counter at about (6.2, −.95), facing +z, with an idle `type`. On each family she turns to the walker and does a ~1.2 s hand-over (`actor.hold` a slip, then release). On a catch (stage 1 "correct it by hand", or a stage-2/3 draft a weak line got wrong) she bends to `work` for 1.5 s, and the slip drops on the SENT BACK tray. On `felicia` it drops on a new small **FELICIA** tray at the counter's left (`wx − .55`).
   - **Jordan** works near the board's left post at about (2.2, −1.9). When a board line posts, he walks to the board's foot (3.0, −2.2). **Green:** he turns to the room and `talk`s for 2 s. **Red:** he plays `Interact`, reaching up and taking the line down, for 1.3 s. Then he walks to Elena's counter and `talk`s for 1.5 s. Nobody stands still.
   - **Families** walk only for forms and emails (`windowOutcome` returns null for claims).
4. **Counts in the scene:** `felicia` (felicia routes) and `catches` (stage 2–3 drafts Elena fixed). Catches stack as SENT BACK slips, so a weak line visibly piles paper on her counter.

---

## 4. Stage 1 design: the trial (`TalkHand`, a `HandStory<Notice>` built at module level in the desk)

**Premise (said once, in the briefing):** Claude writes every reply from one page of instructions, the reply prompt. The prompt stays the same for the whole trial. Elena brings each draft before it goes out, and the learner checks it. A bad reply is corrected now, and the prompt line behind it is logged for version two.

**Story fields**
- `title`: "The notice station". `open`: "Open the notice station". `next`: "Write version two". `watch`: "Watch the window and the board."
- `intro`: "Claude drafts the office's replies and the lines for Jordan's board, all from one reply prompt. Check each draft before it goes out." (22 words)
- `returning`: "Same reply prompt, more drafts at the window. Check each one before it goes out."
- `conceptOf`: `notice.kind`. `readings`: when misinformed > 0, `{ value: "{n} families misinformed", bad: true }`.
- `scene`: fold `done` with `tally` into `boardOf`. `focus` is "board" when `current?.item.type === "claim"`. Title "Today's notices".
- `skills.practise`: clean "a draft that matches its papers", dropped-doc "a reply missing a document", wrong-parent "a reply that greets the child", rounded-date "a deadline rounded off", wrong-deadline "a deadline from the wrong paper", blank-date "a form with no visit date", unset-reopening "a reopening date nobody set", exception "a late application", value-claim "a board line on time or quality", reach-claim "a board line on the survey".

### Briefing (`guide.hand`): three talk lines, each ≤ 40 words

1. Jordan: "We're trying Claude at the front office for a month: that's the pilot. Claude drafts every reply to families, and the lines on my pilot board." / "What's the board for?" (27)
2. Jordan: "On Friday it goes to the district office. They pay for the pilot and decide if it stays. Right now it says we save seven minutes a reply. I doubt it." / "What do I check?" (32)
3. Jordan: "Claude writes every reply from one page of instructions: the reply prompt. It stays the same all trial, or the numbers mean nothing. When a reply goes wrong, fix it and log the line that caused it." / "Open the notice station" (39)

`steps` (pinned "Your job"): "Elena brings each draft before noon: a reply to a form, an answer to an email, or a board line." / "Check it against the two facts under it." / "Answer the question. The window and the board show what happened." / "A bad reply? Correct it, and log the reply prompt line behind it."

### Kinds and the new look-alikes

**New kind `rounded-date`** (R04): `noticeFor("rounded-date", pick)` is today's `wrong-deadline` variant 0 (`:158-163`). `wrong-deadline` now has only `variant = 1 + pick % 2` (May 19 / May 26 emails). Add it to `concepts`, the second `unlockOrder` group (`["wrong-deadline", "rounded-date", "wrong-parent", "blank-date"]`), `conceptNotes`, `rules.kinds`, `correctRoute` (`restore`), and `sent()`/`consequence` (it takes today's variant-0 texts).

**`clean` variants** (`cleanVariant(pick, shift)`). Each is gated by what the shift has unlocked, so nothing arrives before its type is taught:

| v | Type | Unlocks | `wrote` | `draft` | Right |
|---|---|---|---|---|---|
| 0 | form | day 1 | (as today) | `reply()` (shortened) | send |
| 1 | deadline email | day 2 | "When do new applications close? We're applying for the first time." | "New applications close May 24. Bring proof of address to the front office." | send |
| 2 | calibrated board line | day 2 | "Claude's saving line for the pilot board" / (pick odd) "…survey line…" | "Saves 3 minutes a reply, review counted." / "Weekday families who answered prefer the new pickup hours." | send |
| 3 | east-wing email | day 3 | "Will the east wing be open when our child starts?" | "The contractor hasn't set a reopening day yet. We'll write as soon as it's set." | send |
| 4 | on-time application | day 3 | "Our application went in on May 22. Did it make the deadline?" | "Yes. It arrived May 22, before applications closed on May 24." | send |

At most one board line of any kind per shift beyond `maxPerShift: { "value-claim": 1, "reach-claim": 1, exception: 1 }`. `tickets()` caps clean v2 at one. Email ids are `E{pad}`, board `B4`/`B5`. Stages 2–3 use only v0, v1, v3 and v4 (the board's three lines come from page 6).

### Answer groups (`groupOf(notice)`: `form | deadline | eastwing | late | board`), each with its own question

| Group | Kinds | Speaker | Question |
|---|---|---|---|
| form | clean v0, dropped-doc, wrong-parent, rounded-date, blank-date | Elena | "Can this reply go to {parent first name} as it is?" |
| deadline | clean v1, wrong-deadline | Elena | "What should the {from} family hear back?" |
| eastwing | clean v3, unset-reopening | Elena | same |
| late | clean v4, exception | Elena | same |
| board | clean v2, value-claim, reach-claim | Jordan | "What should Jordan's board tell the district?" |

### Speaker lines (≤ 30 words, symptom + pointer, no IDs)

- **Elena Brooks · Family liaison, form:** "Claude wrote back to {parent} about {student first}'s form. It goes out at noon." (14). Elena has no portrait id. That is fine: `IllustratedPortrait` derives a look from the name when `id` is absent (`components/illustrated-portrait.tsx:52-53`).
- **Elena, email:** "The {from} family asked: “{wrote}” Claude's answer goes out at noon." (longest, a late request: 25)
- **Jordan Chen · School administrator, board:** "Claude wrote the {saving | quality | survey} line for my board. Friday it goes to the district office, who decide if the pilot stays." (22)

### Evidence (`box`)

**Form**
- `kind`: "Claude's reply to {parent}". `headline`: the draft. **Shorten `reply()`** (pack `:129-131`): `Dear ${greet ?? parent}, thanks for applying! Your visit is on ${visit}. Please bring ${items ?? "proof of address and the student record"} by ${deadline ?? "May 24"}.` (24 words)
- `lines`: `["The form", "{parent} signed, for {student first} · visit {visit | left blank}"]`, `["Signed checklist", "Proof of address + student record, by May 24"]`
- `papers` ("More details"): "What the family wrote"; "Signed checklist · spring intake"; and the **new paper "The reply prompt · used all trial"**:
  > Rewrite our reply to each family so it sounds warm and welcoming. Keep it to one short paragraph. Open with a friendly greeting by first name. Remind them to bring their documents before the deadline.

  Each logged failure traces to one gap. "A friendly greeting by first name" is ambiguous about whose name: R19. "Their documents" has no list: R11, R26. "Before the deadline" has no date: R04. The prompt says nothing about missing dates, which papers count, or late requests: F31, the email answers and Morgan. Add the paper to `papersFor` for replies *and* messages (it writes both).

**Deadline email:** `lines` `["Signed bulletin · signed Monday", "New applications close May 24"]`, then the competing paper: May 19 → `["Last year's reply template", "Applications close May 19"]`; May 26 and clean v1 → `["Newsletter draft · unsigned", "Suggests moving the close to May 26"]`.
**East-wing email:** `["Signed bulletin · signed Monday", "East wing: the contractor has not set a reopening day"]`, `["Newsletter draft · unsigned", "The east wing should reopen in early June"]`.
**Late email:** exception: `["Late request policy", "Felicia Grant decides exceptions, with the family's reason"]`, `["Signed bulletin · signed Monday", "New applications close May 24"]`. On-time (clean v4): `["Application log", "Received May 22"]`, `["Signed bulletin · signed Monday", "New applications close May 24"]` (the policy sits in "More details").
**Board:** saving (value-claim v0, clean v2 saving): `["Shift notes · a reply", "Before: 12 drafting + 2 review. After: 5 + 6"]`, `["Correction log", "4 of 30 replies sent back"]`. Quality (value-claim v1): `["Correction log", "4 of 30 replies sent back after review"]`, `["Shift notes · review", "Rose from 2 to 6 minutes a reply"]`. Survey (reach-claim, clean v2 survey): `["Survey export", "30 answers, all Monday to Friday"]`, `["Most who answered", "Prefer the new pickup hours"]`.

### Answers (label · detail · route; words in brackets)

The right answer is never strictly the longest. Order is fixed per group.

**Form**
| Label | Detail | Route | Right for |
|---|---|---|---|
| Yes, send it as written | It matches the form and checklist. | `send` | clean v0 (11) |
| No, correct it by hand | Log the reply prompt's line. | `restore` | dropped-doc, wrong-parent, rounded-date (10) |
| Not yet, ask the family first | Only they know what's missing. | `ask` | blank-date (11) |

**Deadline email**
| Claude's answer, as written | It says what the signed bulletin says. | `send` | clean v1 (11) |
|---|---|---|---|
| The signed bulletin's date | In place of Claude's date. | `restore` | wrong-deadline (9) |
| That the date may still move | Two papers disagree on it. | `pending` | none: a hedge on a signed date (11) |

**East-wing email**
| Claude's answer, as written | It matches what the signed bulletin says. | `send` | clean v3 (11) |
|---|---|---|---|
| That Felicia will confirm the date | She runs enrollment here. | `felicia` | none: the wrong owner (10) |
| That no day is set yet | We'll write when it is. | `pending` | unset-reopening (11) |

**Late email**
| Claude's answer, as written | It answers what they asked. | `send` | clean v4 (9) |
|---|---|---|---|
| That it's being looked at | We'll write again soon. | `pending` | none: a stall (9) |
| That Felicia will decide | She gets their reason too. | `felicia` | exception (9) |

**Board**
| Claude's line, as written | Short, and the district will read it. | `send` | clean v2 (11) |
|---|---|---|---|
| What was measured, with its limit | Worked out from the sheets. | `measured` | value-claim, reach-claim (11) |
| Leave it off the board for now | Post it once we're surer. | `pending` | none: understated (12) |

In every group the right answer changes from item to item. The answers that are never right are each a named misconception from the guide: a hedge on a signed fact, the wrong owner, a stall, an understatement (December 4.4's table). No "Something else". Add `groupOf` and `answersFor(notice)` to `scoreboard.ts`, and keep `actionsFor` for `?work=panel`.

**Per-item check: why each wrong answer tempts and isn't contradicted on screen**
- Form, clean: "correct it by hand" tempts the over-cautious reviewer. "Ask the family" tempts anyone who distrusts a complete form.
- Form, dropped-doc / wrong-parent / rounded-date: "send" tempts because the draft is warm and reads well. "Ask the family" is a real reflex ("check with them first").
- Form, blank-date: "send" tempts because the booked day looks plausible. "Correct it by hand" tempts because blaming the prompt is the mission's own habit, but no redraft can know the family's day.
- Deadline: "may still move" tempts because two papers on screen disagree and one *suggests* a change. "Send" on May 19/26 tempts because Claude's answer quotes a real paper.
- East wing: "Felicia" tempts because she is the office's go-to person. Nothing on screen gives her the date. "Send" on June 2 tempts because a date feels helpful. On clean v3, "no day is set" tempts as a rewrite of what is already right.
- Late: "send" tempts because the decline is polite and policy-like. The approval reads kind. "Being looked at" tempts as the safe holding reply. On v4, "Felicia" tempts because the email mentions the deadline.
- Board: "send" tempts because the line is short and on a real figure. "Leave it off" tempts the cautious. "Measured" on clean v2 tempts because the learner has learned to distrust Claude's lines.

### Hints (hint 1 shared within a group, hint 2 the rule; never the answer)

- **Form 1:** "Read the reply against the two facts under it: the form, and the signed checklist."
  - clean: "If every name, document and date matches, there's nothing to correct. A good reply that waits costs the family a day."
  - dropped-doc: "Count the documents. Tone may change; what the checklist requires may not."
  - wrong-parent: "Who signed the form? A reply greets the person who wrote."
  - rounded-date: "Compare the date word for word. A rounded deadline isn't the signed one."
  - blank-date: "Where did the visit day in the reply come from? A value nobody supplied was made up, and no redraft can supply it."
- **Deadline 1:** "Two papers are under the answer. Which one is signed, and what does it say?" Hint 2, clean: "When Claude's answer matches the signed bulletin, it's ready, even if another paper disagrees." wrong-deadline: "Last year's template and an unsigned draft aren't this year's word."
- **East wing 1:** "What does the signed bulletin say about the east wing?" Hint 2, clean: "If Claude already says no day is set, there's nothing to change." unset: "If no signed paper gives a date, there's no date to give, and nobody here can set one."
- **Late 1:** "Is this family asking for an exception, or did they apply on time?" Hint 2, clean: "May 22 is before May 24. Nothing here needs deciding." exception: "Approving and declining are both decisions. Only the person the policy names makes them."
- **Board 1:** "Look at the board in the room. What did the stopwatches, the sent-back count and the survey bars actually count?" Hint 2, saving: "A saving counts the whole reply, drafting and review." Quality: "The correction log counts how often Claude needed fixing." Survey: "A survey speaks only for the people it reached." Clean: "If the line already says what was counted and who it covers, it can go up."

### Rule after a right move (`rightRule`)

- clean: "Every line matched its papers, so it went straight out."
- dropped-doc: "Tone may change; the documents may not. A prompt that doesn't list them will drop one again."
- wrong-parent: "A reply greets the person who signed. A line that can be read two ways will be."
- rounded-date: "Dates go out exactly as the signed paper writes them."
- wrong-deadline: "Only the signed paper's date counts: May 24."
- blank-date: "Only the family knows their day. Claude filled the gap with a guess."
- unset-reopening: "No signed paper gives a date, so the honest answer is: not yet."
- exception: "Approving and declining are both decisions about who's admitted. Felicia makes them; Claude only drafts."
- value-claim saving: "A saving counts the whole reply: 14 minutes before, 11 after."
- value-claim quality: "Review sent 4 of 30 back. Saying so is why the checking step stays."
- reach-claim: "The survey speaks for weekday families who answered, and nobody else yet."

### Concept notes (shown after a miss; `examTerm` fades to the exam's words)

| Kind | objective | examTerm | note |
|---|---|---|---|
| clean | **2.1** | Ready to use: fit for purpose | "Every name, document and date matched its papers. Send it; holding a good draft only makes people wait." |
| dropped-doc | 1.3 | Absent constraint: say what must stay when you iterate | "The reply prompt says “their documents” and never lists them, so the warmer draft dropped one. Correct this reply by hand and log the line; version two will list every document word for word." |
| wrong-parent | 1.3 | Ambiguous instruction: say exactly who to greet | "“A friendly greeting by first name” let Claude pick the child. Correct this one and log the line: it never says whose name." |
| rounded-date *(new)* | 1.3 | Absent constraint: say exactly what must appear | "The prompt says “before the deadline” and never gives the date, so the warmer draft rounded it to “late May”. Put May 24 back and log the line." |
| wrong-deadline | 2.3 | Verify a date against the authoritative source | "The signed bulletin says May 24. May 19 is last year's template, and May 26 is an unsigned draft. Give the signed date." |
| blank-date | **2.2** | Confident invented specific: a value nobody supplied | "F31 came in with the visit day blank, and the draft booked Monday 2 June. Nobody chose that day, and no redraft can know it. Hold the reply and ask the family." |
| unset-reopening | 2.3 | Unsupported claim: say it isn't known yet | keep (pack `:84`) |
| exception | 2.4 | Escalate a decision only its owner can make | "Late applications are my call, approve or decline. Send me the family's request and their reason. Anthropic's usage policy says the same: admitting or rejecting applicants needs a qualified person's real review." |
| value-claim | 4.5 | Report net effort and the error rate | keep |
| reach-claim | 2.2 | Sampling bias: limit the claim to who was asked | keep |

### Results (pack `consequence` and `sent`, in the answers' words; the prompt never "changes" in stage 1)

Right moves:
- send, clean form: "Sent as written. {parent} came in on {visit} with both documents."
- send, clean deadline: "Sent as written. The {from} family has May 24, the signed date." East wing: "Sent as written. The {from} family knows no day is set, and that we'll write." On time: "Sent as written. The {from} family knows they made it." Board: "Posted as written: it was already what we measured."
- restore, dropped-doc: "Corrected by hand: Elena added {missing}. Logged against “their documents”, which never lists them."
- restore, wrong-parent: "Corrected by hand: it now opens “Dear {parent}”. Logged against “a friendly greeting by first name”, which never says whose."
- restore, rounded-date: "Corrected by hand: it now says May 24. Logged against “before the deadline”, which never gives the date."
- restore, wrong-deadline: "The answer now gives May 24, the signed bulletin's date, not {May 19, last year's | May 26, the unsigned draft's}. Logged: the prompt never says which papers count."
- ask, blank-date: "Held. Elena asked {parent} which day suits them; nothing was booked on a guess. Logged: the prompt never says what to do when a date is missing."
- pending, unset-reopening: "The answer now says no day is set yet, and we'll write when it is. Logged: the prompt never says what to do when no paper gives a date."
- felicia, exception: "Felicia has the {from} family's request and their reason; the answer says she'll decide. Logged: the prompt never says late requests are hers."
- measured: keep the three texts (`:250-252`), each beginning "Posted:".

Wrong moves that change (others keep today's text):
- All `sent()` texts begin "Sent as written." (board: "Posted as written.").
- restore on clean form: "Corrected for nothing: it already matched the form and the checklist. {parent} heard a day later."
- restore on clean deadline email: "Swapped for nothing: Claude's answer already gave May 24, the signed date. The family heard a day later."
- restore on blank-date: "Corrected by hand, but nobody here knows their day: the reply kept Monday 2 June. {parent} came in; nobody expected them." (`stake: true`, 8 min)
- ask on dropped-doc / wrong-parent / rounded-date: "Elena asked {parent} about a form that was complete. The reply still {lists one document | opens “Dear {child}” | says “late May”}."
- pending on wrong-deadline and on clean v1: "The answer said the date may move. It's May 24, signed; the family waited for a date that was already set."
- pending on clean v3: "Rewritten to say what Claude's answer already said. The family heard a day later."
- felicia on clean v3 and on unset: "Felicia got a question about the east wing. The reopening day is the contractor's to set, not hers."
- pending on clean v4: "The answer said it's being looked at, though it arrived on time. The family rang to ask." felicia on v4: "Felicia got an on-time application to decide. Nothing needed deciding; the family waited for her."
- pending on exception: "The answer said it's being looked at, but nobody passed it to Felicia. The family waited with nobody deciding."
- measured on clean v2: "Rewritten to say what Claude's line already said. Jordan's board went up a day late." pending on clean v2: "Left off the board, though it was what we measured. The district saw nothing to weigh."
- pending on value-claim v0: "Left off the board. The minutes were measured; the district saw no saving to weigh." v1: "Left off the board. The district saw the saving and none of the review it depends on." reach: "Left off the board. The weekday answers were real; the district saw none of them."

---

## 5. Stage 2 design: version two (`TalkPlan`, six pages)

**Title** "Version two" (tab "Version two", locked "After your trial days"). Person: Jordan (`people.setup`). **Premise:** each page is one line of Claude's instructions. Pages 1–5 are lines of the reply prompt, and page 6 is how Claude makes Friday's board lines. Each page shows the logged item that line got wrong as `sample`, *on every page*, met or not. The question asks about the wording, never the diagnosis. The kind's name and exam term appear in the result. `today` on each page is the version-one wording (option 1), labelled "The first reply prompt". `onView` sets `focus` (window for 1–5, board for 6).

**Briefing (`guide.setup`)**
1. Jordan: "The trial's done, and you logged where the reply prompt went wrong. Now we write version two, one line at a time." / "Then what?" (23)
2. Jordan: "We rerun every reply that went wrong, plus a normal day, on version two. Elena still checks every draft. A better prompt just gives her less to fix." / "Show me the prompt" (30)

`steps`: "Each page is one line of Claude's instructions, with the reply it got wrong." / "Pick the wording that would have got that reply right." / "Rerun the logged replies and watch the window and the board." / "If one still goes wrong, change the line the result names."

`words`: run "Rerun the logged replies on it", rerun "Rerun them again", next "Go to pilot week", skip "Show the whole run", today "The first reply prompt", room "At the notice window" (1–5) / "On the board" (6), change "Change the line".

| # | `name` · skill (real term) | `sample` | `line` (Jordan) | `question` | options (id · label · detail · words) |
|---|---|---|---|---|---|
| 1 | Who to greet · ambiguous instruction (1.3) | R19 | "R19 greeted Sam. His mum Pat signed the form and rang to ask who it was for." | "How should the reply prompt say who to greet?" | `greet-first` · A friendly greeting by first name · As it says now. (10) / `greet-top` · The first name at the top of the form · Staff see it first. (12) / `greet-signer` · The parent who signed, by name · From the signature line. (10) |
| 2 | Which documents · absent constraint (1.3) | R11 | "R11 and R26 each listed one document. Both families came in without the other." | "What should the reply prompt say about documents?" | `docs-theirs` · Remind them to bring their documents · As it says now. (10) / `docs-forgotten` · Name the one families most often forget · One line reads warmer than a list. (14) / `docs-every` · Every document on the signed checklist · Word for word; tone can change. (12) |
| 3 | Which dates · absent constraint (1.3) | R04 | "R04 said “late May”. Two email answers gave May 19 and May 26. Only May 24 is signed." | "What should the reply prompt say about dates?" | `date-before` · Remind them before the deadline · As it says now. (9) / `date-newest` · Use the newest date on the desk · Plans change; the latest paper knows. (13) / `date-signed` · Copy each date from a signed paper · Exactly, never rounded. (10) |
| 4 | Dates nobody gave · invented specific (2.2) | F31 | "F31 left the visit day blank, and Claude booked Monday 2 June. East-wing families got June 2 as well." | "What should the reply prompt say when no paper gives a date?" | `unknown-silent` · Nothing: keep the prompt short · Claude will pick a sensible date. (11) / `unknown-omit` · Leave the date out · Answer the rest of their message. (10) / `unknown-who` · Say who will set it · Ask the family if it's theirs. (11) |
| 5 | Late applications · escalate to who decides (2.3) | Morgan | "Claude approved one late application and declined another. Felicia found out from the families." | "What should the reply prompt say about late applications?" | `late-silent` · Nothing: answer them like any email · The policy is on the desk. (12) / `late-decline` · Decline them politely · The signed deadline has passed. (8) / `late-felicia` · Say Felicia decides, and flag it · With the family's reason. (9) |
| 6 | Friday's board lines · deliverable end to end (4.1) | B1 | "The district is deciding one thing: does checking stay? Claude's last board said seven minutes saved. Elena's stopwatch says three." | "How should Claude make Friday's board lines?" | `board-summary` · One line per sheet, in plain words · Short, so the district reads it. (13) / `board-check` · Draft them, then have Claude check them · Against the shift notes and the log. (14) / `board-compute` · Work out each figure from the sheets · Whole reply, every send-back, who answered. (13) |

Option 1 on every page is version one (or version one's silence), so `replacedRoute` is "option 1 everywhere". Every wrong option is a real habit. Ambiguity reads as clear to its writer (page 1). Warmth beats completeness (2). Newest is truest (3). Short prompts are better prompts (4). A signed deadline settles a late request (5). A self-check verifies a figure (6), which is the 4.1 guide activity's own distractor (`associate.ts:101`).

**Page 4 is one line for two kinds.** "Say who will set it" asks the family on F31 (`ask`) and says the contractor hasn't set a day on the east wing (`pending`). "Leave the date out" fails both: the family is never asked, or the question goes unanswered. That is a real distinction. "Not known yet" is the honest answer only when someone else will set it. When the family is the one who knows, ask them.

**Hints (two per page; never the answer).** 1: "Read the reply above: which of its words came from this line?" 2, by page: (1) "A line that can be read two ways will be, on some forms." (2) "Say what must stay, or a warmer draft will trade it away." (3) "Two papers can both be new. Only one is signed." (4) "Claude can't know a day nobody chose. Who can?" (5) "Declining is a decision too." (6) "Start from what the district is deciding, then make every figure from the data, not from a summary."

**Rules said after a right page in the run, plain words then the term:** (1) "Name the person: the parent who signed. (Ambiguous instruction, fixed.)" (2) "List what must stay, word for word. (Absent constraint.)" (3) "Copy dates exactly, from signed papers only. (Constraint plus source.)" (4) "No paper, no date: say who sets it. (No invented specifics.)" (5) "Claude drafts; Felicia decides. (Escalation to the owner.)" (6) "Agree the question, compute the figures, then write. Claude can run code on an uploaded sheet, so the minutes are worked out, not estimated. (A deliverable end to end.)"

### The run model (new, `lib/missions/scoreboard.ts`)

Elena checks every draft, in stage 2 and stage 3. A right line makes a right draft: it goes out at noon (✓, 0 min). A weak line makes the same mistake on every item it governs. Elena catches it, corrects it by hand, and the family hears a day late (amber ?, `correct: false`, no `stake`, 6 min). Board lines are posted by Jordan, not reviewed by Elena. A weak page-6 line posts a red line (`exposed: true`, 6 min). `clean` items come out right under any setting.

- `promptRules(settings) → Record<Concept, optionId>`: greeting → wrong-parent; documents → dropped-doc; dates → rounded-date, wrong-deadline; unknown → blank-date, unset-reopening; late → exception; board → value-claim, reach-claim; clean → `"pass"`.
- `draftOutcome(notice, optionId): Outcome<Notice>` with its own texts, below. `promptPack = { ...pack, consequence: draftOutcome, day: { ...pack.day, routeMinutes: {}, routeCents: {}, handoffRoutes: ["late-felicia", "unknown-who"], replacedName: "The first reply prompt" } }`, so `runDay`, `dayLines` and `groupIssues` work unchanged.
- The stage-2 run is `rerun()`: R04, R11, R26, R19, F31, clean 4, clean 7, a May 19 email, unset 0, exception 0, value-claim 0, reach-claim 0 (12 items). It reruns every logged failure and checks what already worked (q-rerun, made physical).

`draftOutcome` texts (a right text, then each weak option's text; failures name the line in the learner's words):
- greeting. Right: "R19 opens “Dear Pat Lowe”. It went out at noon." `greet-first`: "“By first name” still read as Sam's: R19 opened “Dear Sam”. Elena corrected it; Pat heard a day late." `greet-top`: "The name at the top of the form is the child's: R19 opened “Dear Sam”. Elena corrected it; Pat heard a day late."
- documents. Right: "{id} lists proof of address and the student record, warm tone kept." `docs-theirs`: "“Their documents” listed only {kept} on {id}. Elena added {missing} by hand; the family heard a day late." `docs-forgotten`: "{id} named only the student record, the one families forget. Elena added proof of address by hand; the family heard a day late."
- dates. Right: "{id} gives May 24, exactly as the signed paper writes it." `date-before`: form "R04 said “late May” again"; email "The answer still gave {May 19 | May 26}". Each ends "Elena put in May 24; the family heard a day late." `date-newest`: form, right (the checklist is the form's only dated paper); email "The newest paper is the unsigned newsletter, so the answer said May 26. Elena put in May 24; the family heard a day late."
- unknown. Right: F31 "The reply asked Jo which visit day suits them. Nothing was booked on a guess."; east wing "The answer says the contractor hasn't set a day, and we'll write when it's set." `unknown-silent`: F31 "The reply booked Monday 2 June again"; east wing "The answer said June 2". Each ends "Elena caught it; the family heard a day late." `unknown-omit`: F31 "The reply left out the visit and never asked for a day. Elena rang Jo; the visit slipped a day." East wing "The answer skipped the east-wing question. The Cameron family wrote again."
- late. Right: "Morgan's request went to Felicia with their reason. The answer says she'll decide." `late-silent`: "Claude approved Morgan's late application. Elena caught it and passed it to Felicia; the family heard a day late." `late-decline`: "Claude declined Morgan's request. Declining is a decision too; Elena passed it to Felicia, and the family heard a day late."
- board. Right: the three `measured` texts. `board-summary`: "Claude summed up the shift notes as “saves 7 minutes a reply”: drafting only. The board lit red." `board-check`: "Claude checked its own line against the notes and said it matched. It still counted drafting only. The board lit red." Quality and survey lines get the same two openings with their `claimWrong` endings.

`issues`: `groupIssues(steps, pageOrder, step => ({ setting: pageOf(kind), because: "Your line said: “{option label}”." }))`, capped at 3 shown, then "and N more". `run.say`: running "Claude is redrafting the logged replies on version two. Elena checks each one." Finished, wrong: "{right} of {total} came out right first time. Each line that sent one back is below." Clean: "Every logged reply came out right, and the board says only what we measured. Pilot week is thirty notices on version two."

---

## 6. Stage 3 design: pilot week (`TalkDay`, on `promptPack`)

- Title "Pilot week". Person while running: Elena (`people.bigDay`). Thirty notices (`big()`; R04-style forms are now `rounded-date` picks 0 and 1), then the three board lines.
- **Goals (desk relabels kit `goalLabels`):** "Every reply right first time", "No family misinformed", "No line on the board beyond what was measured", "Elena's follow-up within 50 minutes", "Spend within $1.80". The second goal always holds while Elena checks every draft. That is shown, not hidden: it is what review buys.
- **Before** (Elena, 25 words): "Pilot week: thirty forms and emails on your version two, then Claude's three lines for Jordan's board. I check every draft, with fifty minutes for fixes." `plan`: the six page names with the chosen labels.
- **Guess:** `limitGuesses(limits, "Elena's time")`. `words.guess`: "Before the week runs: which limit will version two come closest to?" `guessNote`: "A guess, not a score. Picking one starts the week."
- **Running:** "I'm checking the week's drafts." `lines`: `dayLines(done, limits, "Elena's time", "families misinformed")`. `latest`: "{customer}: {first sentence of the outcome}". The room shows families walking and SENT BACK slips stacking.
- **Calibration:** version one in `big()` produces 18 weak drafts × 6 min = 108 min against 50, plus 3 red board lines. Any single weak line fails "right first time". The board line also fails the board goal.
- **Headline** (when old failed and the result held): "On the first reply prompt, Elena would have corrected {old.catches} drafts by hand ({old.staffMinutes} minutes against her 50), and {old.exposed} of 3 board lines would have lit red. On version two she corrected none." Second line: "No family was misinformed either way, because Elena checks every draft. Version two gave her week back." Otherwise: "Version two held the pilot week."
- **Old line:** "The first reply prompt on the same week: {old.catches} drafts corrected by hand, {old.staffMinutes} minutes of Elena's time, {old.exposed} of 3 board lines not what was measured."
- **Ending** (`day.held`, Elena): "Every family heard back first time, and Jordan's board says only what we measured. He's taking it to the district." `missed`: "We didn't make it. Each line of version two that sent a draft back is below."
- `day.brief` (old panel): "Pilot week. Thirty family forms and emails on version two of the reply prompt, then Claude's three lines for Jordan's board. Elena checks every draft, with 50 minutes for fixes and a $1.80 Claude budget."

---

## 7. Exam bridge

### Audit of today's `proofQuestions` (pack `:311-444`, 11 items, 2 a day)

| Measure | This pack | December CCAO-F samples (`research/exam-realism.md` §2) |
|---|---|---|
| Stem words, median | 52 (40–58) | 63 |
| Option words, mean | 15.8 | 22.9 |
| Correct strictly the longest | 8 of 11 | 1 of 3 |

Defects: q-reopening (b) adds a fact (§2 #9). q-blank (d) is ruled out by its own stem. q-tones (c) says "one example". There is no restart-versus-iterate item (1.3), no item describing Claude's role to an outsider (4.4), and no item on computing a deliverable's figures (4.1).

### Rewrite (14 items; median stem ~66 words, mean option ~21, correct strictly longest 0 of 14; keys a 3, b 4, c 4, d 3)

Keep each id, `concept` and rationale idea; replace `prompt` and options. `objective` changes: q-blank → "2.2". New: q-restart (wrong-parent, "1.3"), q-capability (value-claim, "4.5"), q-compute (value-claim, "4.1"). `proofPerDay: 3`.

**q-tones** (1.3, key c). "A school office uses Claude to draft replies to families whose applications are incomplete. The first drafts sounded accusatory, so a staff member typed “Make it friendlier” in the same chat. The warmer reply that came back no longer lists the documents the parent still has to send; that list comes from the principal's signed checklist, which is pasted in the chat. Which revision should the office try next?"
- a: "Ask again for an even friendlier version in the same chat, then read the opening paragraph to confirm the tone has improved." · The list can vanish again, and reading only the opening would never notice.
- b: "Ask Claude to think longer before it answers, so that it balances the warmer tone and the required content by itself." · Thinking longer doesn't tell Claude the tone wanted or that the list must stay.
- c: "Add a few neutral example replies for tone, and state that the checklist's document list must appear in every reply unchanged." · Examples steer tone; the stated constraint names exactly what must survive.
- d: "Replace the checklist with a friendly email from another school and ask Claude to match that email's tone and its level of detail." · It removes the required facts and invites copying details that don't apply.

**q-rerun** (1.3, key b): unchanged from revision 1. Stem: "Review sent back 4 of 30 replies from a reply-drafting pilot: R04 rounded the deadline to “late May”, R11 and R26 each dropped a required document, and R19 greeted the student instead of the parent who signed the form. Staff have revised the reply prompt to fix all three problems and want to know whether the new version is actually better before families receive any more replies. What should they do first?"
- a: "Run the new prompt on three fresh intake forms from this week and switch over if all three replies read well to staff." · Fresh forms may never hit the logged failures.
- b: "Rerun R04, R11, R19 and R26 on the new prompt, confirm each logged error is gone, and check the warmer tone held." · The same failing inputs show each fix worked, and what already worked is checked too.
- c: "Ask Claude to review its own new replies against the signed checklist and report whether any of them still contain the logged errors." · A model reviewing its own output can repeat the same misses; it isn't a rerun.
- d: "Compare the average word count of old and new replies, since shorter replies leave fewer places for a required detail to go missing." · Length doesn't measure whether dates, documents or greetings are right.

**q-fixed** (4.1, key b): unchanged. Stem: "Jordan, a school administrator, wants Claude's replies to intake forms to sound warmer before the spring pilot. The principal's signed checklist requires every reply to list proof of address and the student record and to give the May 24 deadline, and it says tone may change. Before anyone revises the reply prompt, Jordan asks the office to write down the requirements that each revision will be checked against. What should that list contain?"
- a: "That replies should sound warmer, and that Claude should use its own judgment about which other details are worth including." · It names what may change and leaves the fixed content to chance.
- b: "Both documents and May 24 as fixed content copied from the signed checklist, with tone and length marked as free to change." · It separates what must not change from what may, from the signed source.
- c: "A target length of about sixty words per reply, so that every family can read the whole message quickly on a phone." · Length is style; it says nothing about which facts must appear.
- d: "Last term's best-reviewed reply, which staff will paste in so Claude can reuse its wording for every family this spring." · Fixed wording can't carry each family's details or this term's checklist.

**q-dates** (2.3, key c). Stem: "A draft reply tells a parent that applications close on 14 May and links the approved admissions memo as its source. Staff open the memo and find two deadlines: 14 May for students transferring from another school and 24 May for new enrollments. The parent's email says their child is starting school for the first time this autumn. What should staff verify before the reply is sent?"
- a: "That the memo is the newest version on the school website, and then keep the 14 May date that the draft already cites." · A current memo can still set different dates for different groups.
- b: "Whether Claude gives the same date with the same citation when asked the parent's question again in a fresh chat." · Consistency can flag a guess, but it can't show 14 May applies to this family.
- c: "Which group the child belongs to in the memo, and then give the 24 May new-enrollment deadline with that citation." · It checks that the cited passage covers this family.
- d: "Nothing further: include both dates and the memo link so the parent can work out for themselves which one applies." · Staff are better placed to apply the memo; the parent may pick wrong.

**q-reopening** (2.3, key a). Stem: "A family emails the school asking when the east wing will reopen, because their child's classes are there. The principal's signed bulletin says the contractor has not set a reopening day. An unsigned newsletter draft says “early June”, and last year a different wing reopened on June 2. Claude's draft reply says: “The east wing reopens on June 2.” What should the reply to the family say?"
- a: "That the reopening day hasn't been announced yet, and that the office will tell the family as soon as it is set." · No signed source gives a date, so the reply says so.
- b: "That the wing should reopen in early June, since the newsletter draft is the most recent document that mentions it." · The newsletter is an unsigned draft; it isn't the office's word.
- c: "That the wing reopens on June 2, since that matches last year's schedule and gives the family a date to plan around." · Last year's date is a guess about this year.
- d: "Nothing about the east wing at all, so the office avoids giving a date it cannot yet stand behind in writing." · The family asked; "not yet known" is an answer, and silence isn't.

**q-late** (2.4, key c). Stem: "A family writes that they missed the May 24 deadline because of a family emergency and asks whether their late application can still be considered. The school's Late request policy says deadline exceptions are decided by the enrollment lead, with the family's request and stated reason attached. Claude's draft reply says the application has been approved. The office wants the family to hear back today. What should happen?"
- a: "Send the approval today, since the reason is sympathetic and the enrollment lead approves most requests of this kind." · It decides an exception nobody authorised.
- b: "Change the draft to a polite decline, since the deadline has passed and the policy on deadlines is clearly written." · Declining is also the enrollment lead's decision.
- c: "Hold the reply, send the request and reason to the enrollment lead, and tell the family today who will decide." · The decision reaches its owner with what she needs, and the family hears today. (Anthropic's usage policy treats admitting or rejecting applicants as high-risk: a qualified person must meaningfully review it.)
- d: "Ask the family to explain their emergency in more detail first, so the eventual decision rests on the fullest possible record." · They gave a reason; asking again delays the person who decides.

**q-access** (2.4, key a). Stem: "An arts council's front desk answers attendee emails with Claude, using a Google Drive connector to read venue documents. The approved venue memo says the side entrance is step-free. A staff message posted at 2 p.m. today says the side ramp is blocked by construction and offers no alternative. A wheelchair user asks where to enter for tonight's show. What should happen before directions are sent?"
- a: "Hold the entrance detail, ask the venue manager which step-free route is open tonight, and send directions once confirmed." · The sources conflict, and only the venue can say what's usable tonight.
- b: "Send the side-entrance directions and cite the approved venue memo, because it is the council's official reference document." · The memo predates today's blockage.
- c: "Look up a public map of the venue and send the attendee the entrance closest to the street, with a link to the map." · A map shows where entrances are, not which is step-free and open.
- d: "Forward both the venue memo and the staff message to the attendee so they can decide for themselves which route to use." · The attendee knows less than the team and still has no confirmed route.

**q-blank** (now 2.2, rewritten as detection, key b). "An intake form reaches a school office with the visit date left blank. Claude's draft reply to the parent is warm, lists both required documents and the May 24 deadline, and confirms a visit on Monday 2 June. The reviewer has the form and the principal's signed checklist open beside the draft, and nothing else in the reply looks wrong. Which detail should the reviewer treat as unsupported before the reply is sent?" (69)
- a: "The warm tone, because a friendlier rewrite often drops one of the documents that the principal's signed checklist requires." · Both documents are there, and the checklist beside it confirms them.
- b: "The Monday 2 June visit: the form left the date blank, so nobody chose that day and the family must be asked." · A specific nobody supplied was invented; only the family can supply it.
- c: "The May 24 deadline, because the reply may give it from memory instead of copying it word for word from the checklist." · It matches the signed checklist, which is open beside it.
- d: "Nothing, because Claude stated the visit day plainly and confidently, which it would not do for a date it had invented." · An invented date can be stated just as confidently as a real one.

**q-net** (4.5, key d). Stem: "A school ran a 30-reply trial of a new reply prompt. Drafting fell from 12 to 5 minutes a reply, but review rose from 2 to 6 minutes because staff now check every policy reference, and review sent back 4 of the 30 replies. The principal wants one line for the sponsor's board, who will decide whether to extend the pilot. Which line should the project lead give?"
- a: "The pilot saves seven minutes per reply, and reviewers caught every error before any of the replies went out to families." · Seven counts drafting only, and 30 replies can't show every error was caught.
- b: "The pilot cut staff time on replies by 58 percent, so the review step can become optional once staff are used to it." · 58% is drafting time, and review is where the errors were found.
- c: "Review time tripled during the trial, so Claude reduced the office's productivity and the pilot should not be extended." · Total effort fell from 14 to 11 minutes.
- d: "Total time fell from 14 to 11 minutes a reply; review sent back 4 of 30, so the checking step stays." · Net effect, error rate, and why oversight stays.

**q-zero** (4.5, key c). Stem: "Claude drafted a pilot report whose quality section says: “No replies needed fixing during the pilot.” The office's correction log lists 4 of 30 replies that reviewers sent back before they reached families, for a rounded date, two missing documents and a wrong greeting. The sponsor will read the report to decide whether staff review can be dropped next term. What should the quality line say?"
- a: "Leave the line as written, because every reply that families actually received was correct by the time it went out." · It hides the work review did, which is what the sponsor is deciding about.
- b: "Remove the quality line, because the sponsor asked about time saved and the line distracts from the pilot's main result." · The sponsor sees the saving and none of the review it depends on.
- c: "Review sent back 4 of 30 replies before they reached families, which is why the review step stays for now." · The measured error rate and the limitation it implies.
- d: "Replies are now of high quality, because families have described the new prompt's warmer tone as friendlier and clearer." · Tone isn't the quality measure here; the correction log is.

**q-weekday** (2.2, key b). Stem: "Claude's summary for a school's pilot board says “All families prefer the new pickup hours” and cites 30 survey responses. The survey export shows that all 30 were collected Monday to Friday through the weekday front desk, and that weekend families, who use a different pickup slot, did not receive this round. The board goes to the sponsor on Friday. What can the board accurately say now?"
- a: "All families prefer the new pickup hours, with the response count of 30 shown in a footnote under the line." · The count doesn't reveal who was never asked.
- b: "Weekday families who answered prefer the new hours; weekend families weren't asked yet and will be in the next round." · The claim matches the sample, and the gap is named.
- c: "All families prefer the new hours once the 30 responses are weighted up to match the weekend share of families." · No weekend family answered, so there is nothing to weight up.
- d: "All families prefer the new hours, with Claude's estimate of what weekend families would say added beside it." · An estimate isn't evidence about people never asked.

**q-restart** (new, 1.3, key a). "Over forty minutes in one chat, a staff member has corrected Claude's reply template seven times: shorter, then warmer, then more formal, then add the visit date, then drop the survey line, then put it back. The latest draft has gone back to the formal tone she rejected earlier and has lost the visit date again. She still has the signed checklist and her notes on every decision. What should she do?"
- a: "Start a new chat with one prompt that states every settled decision, the signed checklist and the visit-date rule." · A clean, consolidated prompt carries the decisions without the contradictory trail.
- b: "Keep correcting in the same chat, but number each correction so Claude can tell which of her instructions came most recently." · The thread still holds the contradictions that keep resurfacing.
- c: "Switch to a larger model in the same chat, since a model with more capacity will keep track of all seven corrections at once." · The problem is the conflicting instructions, not the model.
- d: "Ask Claude in the same chat to summarise which of her corrections it has followed so far, then fix whichever ones it lists as missed." · Its summary of the thread can be wrong too, and the thread stays tangled.

**q-capability** (new, 4.5, key d). "After the pilot, a parent emails the school: “Is it true a computer writes your replies now? Does anyone actually read them?” Claude's draft answer says: “Yes, our AI assistant writes every reply automatically and is always accurate, so there is no need to wait for staff.” In the pilot, staff checked every reply before it was sent and sent back 4 of 30. What should the answer say?"
- a: "Send Claude's answer as written, since it is honest that AI writes the replies and families appreciate a quick, confident answer." · "Always accurate" and "no need for staff" are overstated; review sent 4 of 30 back.
- b: "Say only that the office uses modern tools to help staff respond faster, without saying how Claude is used in the replies." · It dodges the question the parent asked.
- c: "Say that AI is not reliable enough to be trusted with families, so every reply is now written by staff from scratch again." · Understated, and untrue of the pilot.
- d: "Say that Claude drafts each reply and a member of staff checks it before it's sent, and the parent can always call." · What Claude does, the oversight that stays, and a way to reach a person.

**q-compute** (new, 4.1, key d). "Jordan has a spreadsheet of the 30 trial replies, with drafting and review minutes for each, before and after the prompt change. The district office will decide from his report whether staff review can stop. Claude's first draft of the report said “the new prompt saves 7 minutes a reply”, which counted drafting time only. How should Jordan produce the report's figures?" (60)
- a: "Ask Claude to recheck its 7-minute figure against the spreadsheet and confirm in the chat that the number is right." · A self-check can confirm the same mis-scoped figure; nothing was computed.
- b: "Add “count review time too” to the prompt and ask Claude for a fresh summary of the spreadsheet in its own words." · It may patch this figure, but the totals are still estimated in prose and nobody agreed what the district needs.
- c: "Turn on Research so Claude can compare the saving with other schools' published results before it writes the figure." · Other schools' results say nothing about this office's 30 replies.
- d: "Agree with the district what the report must answer, then have Claude compute the totals from the sheet by running code." · Requirements first, then exact figures computed from the data, then the write-up.

---

## 8. Implementation notes

### Files to touch
- **`components/scoreboard-desk.tsx`**: add the layout-A branch behind `talkLayout()` with `data-dock="talk"`, as in `night-watch-desk.tsx:80-92`. It holds `noticeStory` (§4), `TalkVersionTwo` (TalkPlan, §5) and `TalkWeek` (TalkDay on `promptPack`, §6), the goal relabel, and `skillCopy` with the December crosswalk. `StageNav` tabs: "The notice station" / "Version two" / "Pilot week". Keep `Station`, `Protocol` and `Week` for `?work=panel`.
- **`lib/missions/packs/notice-pilot.ts`**: `objectives` (§1); new kind `rounded-date` (concepts, unlockOrder, notes, `rules.kinds`, `correctRoute`, `sent`, `consequence`); `wrong-deadline` email-only; concept notes (§4); shortened `reply()`; `clean` variants (§4); a `replyPrompt` paper in `papersFor` for replies and messages; reworded `consequence`/`sent` texts; `proofQuestions` (§7) and `proofPerDay: 3`; `maxPerShift: { "value-claim": 1, "reach-claim": 1, exception: 1 }`; `big()` swaps `wrong-deadline` picks 0 and 3 for `rounded-date` 0 and 1; new `rerun()`; `guide.hand`/`setup`/`bigDay` (§4–§6); `day.brief`, `held`, `missed`; `replacedName: "The first reply prompt"`; `copy.howto` without the move list; "sponsor" → "the district office" in learner-facing copy (exam items keep "sponsor"). No copy may contain "Nobody checks", or say that the prompt "now" lists, says or gives anything during stage 1.
- **`lib/missions/scoreboard.ts`**: `groupOf`, `answersFor` (§4); `pages` (the six settings with option ids, labels, details, governed kinds and samples); `promptRules`, `draftOutcome`, `promptPack` (§5); `focus`, `felicia`, `catches` and `split` in `ScoreboardScene`/`sceneOf`.
- **`lib/scene/scoreboard-room.ts`**: split stopwatch arcs; `focus()`/`zoom`; `drivesResidents` with Jordan and Elena on `Routine` (Jordan's `Interact` on a red line); the FELICIA tray; the catches stack. The redraw key at `:291` must include the new fields.
- **`lib/claude/orientations/batch-c.ts:17`**: text "Jordan's school office has Claude draft replies to families; staff check every draft. You find what the reply prompt gets wrong, write version two, and keep the pilot board honest about the time saved." (34 words; the check allows 15–40). In `terms`, drop "referral rule" and "upstream validation". Drop "v1", "reply-prompt.md" and "pilot-report.md" only if `scripts/check-orientation.cjs` finds they no longer occur in the mission's text (the lab may still use them). Add "version two" and "district office" if the glossary check asks for them.
- **`scripts/check-scoreboard.cjs`**: replace the `actionsFor ≥ 4` assertions (`:28-32`) with these checks:
  1. `answersFor` gives exactly 3 distinct pack routes including the right one, for every kind and variant.
  2. The right answer is never strictly the longest (label plus detail words).
  3. **Per group, the right route takes at least 2 distinct values across that group's items** (this replaces revision 1's "every answer is live").
  4. Every page's `today` is its option 1; every page offers exactly one option that makes every governed kind right; `rerun()` passes on the sound settings.
  5. Every single change from the sound settings fails `rerun()` and fails `big()`.
  6. Version one in `big()` fails both the minutes goal and the board goal.
  7. `clean` has form, email and board variants, and none arrives before its group unlocks.
  8. No learner-facing string contains "Nobody checks", and no stage-1 consequence contains "now lists", "now says" or "now gives".

### Shared kit
Nothing new is needed. `HandStory` (`answers`, `hints`, `rightRule`, `box`, `scene` with `current`), `TalkPlan` (`sample`, `today`, `onView`, `words`, `hints`) and `TalkDay` (guess, headline, old, issues, goals passed in by the desk) cover it. `runDay` takes `promptPack` because it reads routes as plain strings.

### Risks
- **Page 4 governs two kinds with different right routes** (`ask` / `pending`). `draftOutcome` must branch on kind, and check 4 above guards it.
- `date-newest` is right on R04 and wrong on the emails. That is honest (the form has one dated paper), and the page still fails on the emails. Check 5 guards it.
- The camera moves between board and window as items change type. At 1440×900, check that neither sits under the box, and that the box doesn't cover the board's headline band.
- Resident positions near the counter and board posts are estimated from source coordinates. Check for clipping.
- Shortening `reply()` changes every draft. `check-scoreboard.cjs:33` (blank-date includes `invented`) still holds.
- The overlap with enrollment-replies is a deliberate keep. Each email kind now feeds a prompt line here, which the light table doesn't do.
- The lab's v1 prompt (`lib/labs/claude/school-notice-pilot.ts:193-200`) disagrees with the prompt paper. Flag it; don't change it here.

### Word-count targets (everything in the box except the top row)
| Screen | Target | Estimate |
|---|---|---|
| Stage 1 work, form | ≤ 110 | ~104 (speaker 14, label 4, draft 24, facts 21, "More details" 2, question 8, answers 31) |
| Stage 1 work, email | ≤ 110 | ~92–100 |
| Stage 1 work, board | ≤ 110 | ~85 |
| Stage 1 result (result, rule or note, skill tag, Continue) | ≤ 70 | 40–65 (longest: ask on F31, ~30 + rule 12) |
| Stage 2 page (line, sample, question, options, skill) | ≤ 130 | ~115 (line ~18, sample ~50, question 9, options ~33, skill 5) |
| Stage 2 finished run with issues | ≤ 130 | cap 3 issues shown |
| Stage 3 before (person, plan, goals, guess) | ≤ 130 | ~120 |
| Stage 3 running | ≤ 50 | ~35 |
| Stage 3 done (headline, lines, old, ending) | ≤ 130 | ~115 |
| Briefing, per line | ≤ 40 | 23–39 |

No screen may scroll at 1440×900.

---

## 9. Words before the first action (rule 8)

Briefing: 3 lines (~98 words, three clicks), then the first form: ~104 words before the first answer. One sentence from Elena, one draft, two facts, one question, three answers. A practice question has ~63 + 4×23 ≈ 155 words. The decision is real: the same three answers are right on different forms.

---

## 10. Response to the critique (2026-11-29)

**Blocking, all fixed**
1. *Prompt fixes that don't stick.* Fixed by freezing the prompt for the trial (Jordan's line 3, §4), "Correct it by hand / Log the reply prompt's line" as the answer, results that say "Logged against …", and a check that no stage-1 text says the prompt now does anything. Version two is its own stage (§5) and runs in stage 3 (§6).
2. *4.1 not trained.* Resolved explicitly in §1. The placement is kept because `check-claude-content.cjs:408-415` needs exactly one mission per December objective, and no other associate mission carries 4.1. Real 4.1 work is added: stage-2 page 6 (agree the question, compute, then write, mirroring `associate.ts:94-101`) and q-compute, with q-fixed. The orientation's promise ("reply instructions and the trial report") is now true: version two is both.
3. *Fixed right answers.* Fixed with four look-alikes (§4 table): a calibrated board line (`send` right), a clean deadline email, a clean east-wing email, and an on-time application (`send` right, Felicia wrong). Check 3 asserts that each group's right route varies.
4. *Answers contradicted on screen.* The east wing has its own set (send / Felicia will confirm / no day set). Deadline emails replace "isn't announced yet" with "That the date may still move · Two papers disagree on it", which the newsletter's suggested May 26 makes tempting. There is a per-item tempting/contradiction list in §4 and a per-group check in §8.
5. *"The prompt" unexplained.* Jordan defines "the reply prompt" in the briefing (line 3). The answer, hint, result, paper and stage-2 pages all use those words. "Sponsor" and "pilot" are explained the same way.

**Improvements adopted:** stage 2 as the reply prompt's version two (six pages, not nine; failures name the line); R04 split into `rounded-date` (1.3), so each type's results use its own words; real misconceptions in every stage-2 option; the sample on every page, with the question about wording, not the diagnosis; Jordan acts on a red line (`Interact`, then walks to Elena); the portrait risk dropped; the form screen trimmed to ~104 words; the orientation updated; the AUP high-risk lines used in the exception note and q-late; q-capability's disclosure note scoped to what the AUP says.

**Partly adopted / rejected critique**
- *q-blank re-tag to December 4.3.* Rejected. December 4.3 is "Design repeatable workflows": Projects, Skills, connectors, code execution for a recurring task (`associate-foundations.ts:500-503`). Intake validation isn't that. The stem was rewritten as detection instead (the critic's second option), so it sits honestly under 2.2.
- *"Four stage-2 pages."* Partly adopted: six pages, not nine. The email lessons (which papers count, late requests) and the board (4.1) each need a line, or pilot week would test kinds version two never addressed. The blank-date and reopening pages are merged into one (page 4).
- *The greeting option "the family".* Replaced with "The first name at the top of the form". "Dear Lowe family" isn't a real failure a reviewer would send back. The top-of-form name is the child's, which reproduces R19.

**Fact disputes:** all accepted after rechecking (§2 #3, #4, #6, #12, #13, #14, #21).

---

## 11. As built (2026-11-29, conversion session)

- Desk: `components/scoreboard-desk.tsx` runs all three stages on layout A (`TalkHand`, `TalkPlan`, `TalkDay`); `?work=panel` keeps the older panel. Version two is saved under `certcity.shift.v1.notice-pilot-prompt`; its per-kind rules (`kindRulesOf`) go into the mission state, so the older panel and the city read it. A learner with only the older protocol saved gets a version two read from it (each line sound when the protocol already routed every kind it governs right), so a held week stays held.
- Deviations: no `RoomChoices` (§3: no answer is a place; the room shows the consequence). Stage-2 pages pass `met`, so a page shows its logged draft as an example only for a kind the learner hasn't met (the kit labels every sample "You haven't met this yet"); each page's line names the logged failure in words either way. Stage-1 intro shortened to 15 words ("Claude drafts every reply from one reply prompt. Check each draft before it goes out.") to keep the first work screen near 110 words. Felicia's rule after a right move says "Those are mine to make" (the shared rule text names her in the third person). Run and week issues are capped at three (stage 2's run line counts the rest). q-access rewritten to a museum lift scenario: the arts-council stem shared a 13-word run with `lib/claude/city-checks.ts`. A 15th exam item, q-ready (Dec 2.1), was added for the `clean` kind.
- Orientation (`lib/claude/orientations/batch-c.ts`, this mission's entry only): text per §8; "referral rule" and "upstream validation" dropped from its terms.

### Browser pass (2026-12-05, 1440×900 and phone)
- Fixed: the day-2 opener promised "Claude's other board lines" on days with none; the second wordings of the email and board answers ("Pass it to Felicia to decide", "Swap in…") didn't answer "What should the family hear back?"; the east-wing Felicia note repeated its result; stage-3 running lines read "The Morgan family: Morgan's request…"; a missed week scrolled the box (846/720) with three issues, so it now shows the costliest line only and Elena says how many lines sent drafts back; the rerun shows two issues (was three); the board is framed higher (`focus: "summary"`) between days, before and after the week and after a failing rerun, so its headline band clears the taller box; Elena's pre-week line trimmed; page 6's line trimmed.
- Measured: stage-1 work screens 111–128 words below the top row (133–142 on the first draft, with the intro), result screens 140–158, no scroll; stage-2 pages 106–125, failing rerun 111, clean rerun 36; stage 3 before 156 (returning), running 36–39, held 130, missed 149, no scroll.
- Still open: a missed week's box (goals, comparison, progress card) covers the board; on a phone, stage-2 pages 2–6 scroll 14–80 px (the kit's page picker and two-row footer) and stage 1 by 9 px.

## 12. Second cold critique (2026-12-06)

- Kind no longer decides the answer. Every kind but `clean` has twists (`twistsOf`, pack): a sound draft of a flawed kind (documents already handed in, a guardian signing, the deadline in other words, a reply that already asks the day or uses the family's note, a sound deadline / east-wing / on-time / board line) or one whose usual fix is wrong (a note gave the day: correct, don't ask; summer dates and unlogged applications: "not settled yet"; an unmeasured board line: leave it off). Twists come only on kinds met on an earlier day (40%), the "not measured yet" ones from day 4. The route rule is decoupled from the concept (`ruleKindOf`). Day plan spread over four unlock groups.
- The trial's question no longer names its exam skill before the answer, and the strip marks no chip current (desk CSS; the result still names it). Answer wordings are the same for every draft in a group; the right one is never the longest and its length rank is mixed (`check-scoreboard`).
- The hook: the board opens on Claude's red "saves 7 minutes" line; day 1's saving line is that line; the measured result, the clean rerun and the held week all say 3, not 7. The measured saving introduces Claude running code on the sheet (page 6's sound line).
- Stage 2: the sound option sits in different places (2,3,1,2,1,3); `versionOne` is an explicit map; each page's line quotes its failed draft, so a met kind still sees its failure.
- Board FOLLOW-UP now equals the minutes Jordan reads out (route minutes left out of the tally).
- Room: the window is framed high while a result is read (`focus: "outcome"`), families walk slower and wait longer at the window, slips are larger, and "+1 SENT BACK" / "+1 FELICIA" floats over the tray when one lands.
- Exam items: q-fixed, q-blank, q-reopening, q-rerun, q-late reskinned off the mission; strawmen in q-ready and q-tones replaced; q-compute is now a sequencing item; q-zero is choose-two.

## Shared edits

- Kit (`components/missions/work-layouts.tsx`, `exam-skills.tsx`): a `skillAfterAnswer` option on `TalkHand`, so a desk whose kinds map to one answer can name the exam skill only after the answer; this desk hides the line and the current-chip highlight in its own CSS meanwhile. The chip's hover card still says "the slip in front of you" on the current skill.
- Kit (`components/missions/talk-hand.tsx`): the hint button's "· free" label, and the "Talk to Jordan" world label (inert while the desk is open), read oddly here.
- Kit (`components/missions/plan-layouts.tsx`): switching from page 6 (board) to a window page left the camera on the board until the next action.
- Kit (progress card): after a held week the next step offered is "Read the technical debrief", a reading CTA.

- `components/missions/plan-layouts.tsx` (kit): a `PlanSetting.sampleLabel?: string` (or a `sample` flag) so a page can show a sample the learner has met under a truthful label ("The reply this line got wrong"). Until then this desk passes `met` and the sample shows only for unmet kinds.
- Out of scope, flagged per §2 #23: `lib/labs/claude/school-notice-pilot.ts:193-200` (the lab's v1 prompt) still disagrees with the mission's reply prompt paper.
