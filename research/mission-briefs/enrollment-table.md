# Conversion brief: enrollment-table ("Prepare enrollment replies")

Pack `lib/missions/packs/enrollment-table.ts` · logic `lib/missions/light-table.ts` · desk `components/light-table-desk.tsx` · room `lib/scene/light-table-room.ts` (registered as `lighttable` in `lib/scene/mission-rooms.ts:114`) · mission id `enrollment-replies` · track `associate-foundations` (CCAO-F) · Maplewood School, front office light table · people Jordan Chen (school administrator, portrait `jordan`), Felicia Grant (enrollment lead, no portrait) and, new for stages 2 and 3, two office aides · check script `scripts/check-light-table.cjs`.

This is the **first mission of the associate track** (`lib/claude/blueprints.ts:60`: "The first mission is at Maplewood School"). Many learners meet CertCity here, so the first screen has to work cold for a high-school student and a founder alike.

Prepared 2026-11-29 from a read of the pack, logic, desk, room, the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`), the shared kit in `components/missions/`, `research/mission-map.md`, `research/cutting-table-evaluation.md` and `research/exam-realism.md`. Day results come from running the pack's own logic (`runDay` with `soundRules` and `replacedRules`) in Node. Exam-item measures come from a word-count script run over the pack's items with this brief's rewrites applied. Nothing was checked in the browser.

**Revision 2 (same day), after a critic's review.** Nine changes, all reflected below:
1. The fact answers now name what changes: "The bulletin's date instead" (route `correct`) and "That it's not announced yet" (route `strike`). The old "What the signed bulletin says" was the literally right answer on every unset date (§4).
2. A new **SAYS NOT SET** band, separate from **NOTHING BENEATH**. Two new unsupported replies are on topics no paper mentions at all, so "nothing against it isn't support" is actually experienced (§3, §4).
3. **Claude names its source from stage 1 on.** Each reply arrives laid on the paper Claude cited. The day-1 "not laid yet" scaffold is gone. The outdated trap now fires on arrival (the reply glows on the wrong paper), and the mismatched-citation pattern of December 2.2 is in the mission (§4).
4. **Signed is not the same as current.** Last year's reply template becomes *last year's enrollment bulletin, signed by the principal*. The rules now say "signed by whoever owns the fact, and still in force", not "only signed counts" (§1, §4).
5. The `cite` keyword cue is gone: no exam item has "cite" only in its key. There is a cap on strictly-shortest keys too (§7).
6. "Nothing until Felicia checks" is a visible answer on every fact item, and an option on stage 2 pages 1, 2 and 4, so over-escalation can actually be practised and costs Felicia's minutes (§4, §5, §6).
7. Stage 2/3 checkers are **two office aides**, not parent volunteers (data protection), and they are staged in the room (§3, §5).
8. Decision items: the right answer is "That Felicia will decide · She gets their reason", which matches q-studio. List items get their own question. The invented age cutoff is gone from Arjun Desai's draft (§4).
9. Fact table: 21 December skill statements (not 23), a more careful framing of self-verification, the AUP's "wholly favorable" list, and an unverified flag on removing files from Project knowledge (§2).

Rejected or modified critique: see the end of §8.

---

## 1. Value verdict: **strong** premise; today's desk is **ok** and its copy teaches three wrong things

### What it trains

The pack uses guide v1.1 codes (`objectives: ["2.3", "2.4"]`, pack `:538`). CCAO-F has a December 7, 2026 guide. The repo's own alignment map (`lib/claude/assessment/december-alignment.ts:9`) already gives the crosswalk. Pass it to `skillKit` as `december: { "2.3": "2.2", "2.4": "2.3" }`.

| Pack code (v1.1) | v1.1 objective | December code | December objective (Domain 2, "Output Evaluation and Quality Control", 20%) | Kinds |
|---|---|---|---|---|
| 2.3 | Verify claims against sources | **2.2** | Detect and verify unsupported content | supported, signed-other, incorrect, outdated, unsupported, draft-only, copied-reply |
| 2.4 | Decide when human verification is needed | **2.3** | Choose review depth and escalation | decision, decided |

That is two of the December guide's **21** skill statements (3+4+3+4+4+3 in `lib/claude/december-blueprints.ts:18-25`), both in its heaviest domain (20%).

### What a learner gets that a practice question does not

- **Claude's citation is where it looked, not proof.** Every reply arrives laid on the paper Claude named. Sam's "May 19" arrives glowing LINES UP on *last year's bulletin*, which the principal signed. Slid onto this year's bulletin, it is DOUBLED with "May 24" ghosted beneath. The room never colour-codes which paper is right; only the stamp says it ("Signed by the principal · last year" against "Signed Monday by the principal"). That trains the core 2.2 move harder than any stem can: check where a claim comes from as well as what it says, because the wrong source really does agree with it, and is even signed.
- **A citation that doesn't hold up.** Nadia's "Bus sign-up closes August 18" arrives *on this year's bulletin*, as Claude cited it, and is DOUBLED there. That is December 2.2's mismatched-citation pattern, seen rather than described.
- **Silence is not contradiction, and agreement is not support.** Three cases sit side by side. In signed-other, the bulletin never mentions the gym, but the contractor's signed letter gives October 3. In unsupported with no mention, no paper mentions after-school clubs at all and Claude still gave September 22. In unsupported with "says not set", the bulletin says the contractor hasn't set a day, and Claude still gave June 2. These are the exam's over-flagging and under-flagging traps.
- **Escalation is about who decides, and only that.** Policy and Felicia's notes separate "only Felicia decides this" from "Felicia already decided this". On every date question "Nothing until Felicia checks" is on offer and costs her minutes. December 2.3's pitfall, "Escalating everything, or nothing", has both halves.
- **The cost lands on a person and stays visible.** A family stands at a shut door under a plate listing the day they were told. Another waits at the taped repairs doorway. Felicia's stack grows by her minutes. On enrollment week the old office (every draft sent as written) gets **10 of 32** right, harms **22** families and costs **226 minutes** of calls against Felicia's 45. A sound checklist gets 32 of 32, harms none, and uses 30 minutes and $1.08 of $1.40. Holding everything that looks uncertain fails too: unsupported → Felicia costs **78 minutes**, supported → Felicia **90**.

### What is wrong or missing (and the change)

1. **Stage 2 and 3 copy treats Claude's self-check as the control.** "In enrollment week Claude checks its own drafts against the send checklist before anything goes out" (pack `:568`, `:585`, `:617`, `:619`, `:633`; desk `:288`, `:301`). Anthropic's own guide lists self-verification as useful: "Verify with citations… If it can't find a quote, it must retract the claim", and "Iterative refinement… asking it to verify… previous statements". It also warns that these techniques "don't eliminate [hallucinations] entirely. Always validate critical information, especially for high-stakes decisions." These replies leave the school and families act on them. A self-check is therefore a help, not the independent confirmation that external, high-stakes output needs. The mission's own orientation already says it right: "You write the check staff run on each draft before it is sent" (`lib/claude/orientations/batch-c.ts:43`). **Change:** Claude names the paper behind every line from stage 1 (the documented "verify with citations" technique, set as the Project's instruction). In enrollment week the office's two aides check each reply on the light table, following the learner's checklist to the letter (§5, §6).
2. **The room's rule band reads as a decision.** For an undecided exception request laid on the Late request policy, the band says "Decided by Felicia Grant" (`light-table-room.ts:346`), which invites sending an approval nobody gave. **Change:** "ONLY FELICIA DECIDES" on the band, caption "SEE HER NOTES" (any exception, decided or not), so the next step is in the room.
3. **The rule taught is "only signed counts", and the table can't test anything finer.** `signed: boolean` conflates signed with current (pack `:43`), and no paper is signed but stale. The pack's own q-entrance then rewards checking with the owner because an *unsigned* staff report from today overrides an *approved* memo, so a learner trained on "unsigned = ignore" gets it wrong. **Change:** replace last year's reply template with **last year's enrollment bulletin, signed by the principal**. Split `signed` into `signed` and `current`. The rule everywhere becomes "signed by whoever owns the fact, and still in force". Add one line to the outdated note: when someone reports today that a paper is out of date, ask the fact's owner.
4. **Silence and "not set" are drawn the same.** `lay()` returns `silent` for a line that names the topic with no value (logic `:36`), so the bulletin's "the contractor has not set a reopening day" shows NOTHING BENEATH. The unsupported note says "nothing contradicts it" (pack `:313`). That is false: the authoritative paper says no day is set. **Change:** a fifth overlay, `unset` ("SAYS NOT SET", quoting the line). Add two unsupported replies on topics no paper mentions (§4).
5. **Every item offers all five fates** (`fatesFor`, logic `:81`), which breaks rule 2. **Change:** answers per *look-alike group* (§4).
6. **"Lateral reading" is misused** (pack `:309` examTerm, `:430` explanation). Lateral reading means leaving a source to see what *other* sources say about it. Checking a paper's stamp is checking provenance. **Change:** drop the term (§2).
7. **No person speaks per item, no hints, no rule after a right move, no Continue.** The work screen today shows about 190 words before the first action.
8. **Stage 2 is nine rows of five fates on one form** (desk `:287-298`), blank, after a day that met only four kinds.
9. **The exam bridge is short-stemmed and keyword-cued** (§7). The median stem is 45.5 words, against 63 for the December CCAO-F samples. In 5 of 12 items, "cite" appears only in the correct option.
10. **Coverage gaps within the two objectives.** December 2.2 names four patterns of unsupported content (per the repo's summary of the guide, `lib/claude/lessons/associate-foundations.ts:217`): fabricated citations, confident invented specifics, inconsistencies and bias. The mission had invented specifics and wrong-source claims. **Change:** mismatched citations are now in stage 1 (change 3 of the revision). Two proof questions are added (self-check, inconsistency), and q-depth is lengthened. No kinds are added: nine is already the most any desk carries. Bias stays out. It doesn't fit a dates-and-decisions desk, and forcing it would be filler.

The premise and the nine kinds are on-blueprint and worth keeping. No kind is cut.

**Claude product content** (exam-realism: the Dec-7 CCAO-F samples carry about 3.4 named Claude terms per 100 words, while this pack is mostly generic source-checking). The eight papers are framed from the first briefing as **the documents in the office's Claude Project**. The citation behaviour is **the Project's instruction** ("Name the paper behind every line"). Fixing the source on copied-reply means **taking last spring's drafts out of the Project's knowledge**. This ties the school story to December 5.2 (manage knowledge), 5.3 (persistent instructions) and 5.4 (configuration degradation, stale files) without adding kinds or objectives.

---

## 2. Fact check

Most of this mission's facts are scenario facts (school dates, people). They are fine as long as nothing is worded as a fact about Claude. The rows below cover every claim about Claude, its features, Anthropic policy or the exam's method. All were fetched 2026-11-29.

| # | Claim | Where | Verdict | Source | Corrected wording |
|---|---|---|---|---|---|
| 1 | "In enrollment week Claude checks its own drafts against the send checklist before anything goes out." Variants at pack `:585`, `:617`, `:619`, `:633`; desk `:288`, `:301` | pack `:568` etc. | **misleading**: a self-check is presented as the only control on external, high-stakes output. Self-verification itself is a documented technique, so the copy must not call it wrong, only insufficient alone. | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations ("Verify with citations: … If it can't find a quote, it must retract the claim"; "Iterative refinement: … asking it to verify or expand on previous statements"; "Always validate critical information, especially for high-stakes decisions") | "In enrollment week Claude names the paper behind every line, and our two office aides check each reply on the light table by your checklist before it goes." |
| 2 | Brief v1 called asking Claude to check its own output "the standard wrong answer for 2.2" | brief v1 §1, §2 | **over-stated** (that framing came from the repo lesson, `associate-foundations.ts:214`, not from a doc read here; the guide PDF's text was not machine-readable) | as #1 | Within this brief: "self-verification helps, but it is not independent confirmation for external, high-stakes output". q-self-check's explanation uses exactly that (§7). |
| 3 | Room band "Decided by Felicia Grant" for an undecided exception | room `:346` | **wrong** (reads as the *decided* kind) | n/a (scenario; contradicts the pack's own policy line `:112`) | Band "ONLY FELICIA DECIDES"; caption "SEE HER NOTES" |
| 4 | examTerm "Current, approved source (lateral reading)" | pack `:309` | **misapplied term** | https://libguides.princeton.edu/medialiteracy/lateralreading (lateral reading = consulting other sources about a source) | "Outdated source · check who signed it, and whether it's still in force" |
| 5 | "Lateral reading checks where a claim came from, not only what it says." | pack `:430` | **wrong definition** | as #4 | "Verification checks where a claim came from, not only what it says. When every claim traces to one outdated source, …" |
| 6 | "Nothing appears beneath it, on any paper: nothing states this date and nothing contradicts it." | pack `:313` (unsupported note); q-unsupported option c and its rationale | **wrong for 4 of 5 unsupported replies**: the signed bulletin says the east wing, music room, class lists and playground have no day set (pack `:82-85`), which contradicts any specific day | pack `:82-85` | New note in §4; new SAYS NOT SET band; two no-mention replies; q-unsupported rewritten to a true no-mention case (§7) |
| 7 | Claim backed only by an unsigned or hopeful paper is unsupported; take it out or say it isn't announced | pack `:311-319`, `:385-395` | correct | glossary `lib/glossary/claude.ts:133`; reduce-hallucinations ("Allow Claude to say 'I don't know'") | Keep. Unsupported note gains "confident invented specific" (the repo's guide summary, `associate-foundations.ts:217`; the PDF itself unverified). |
| 8 | Over-flagging is an error: a claim the authoritative source states stays in | pack `:293`, `:397-407` | correct | repo summary of the guide's 2.2 sample (`associate-foundations.ts:224`) | Keep. |
| 9 | An exception (admission, deadline, boundary, fee) is a decision for the accountable person; hold the reply and route it with the family's reason | pack `:321-324`, `:361-371` | correct; **strengthen precisely** | https://www.anthropic.com/legal/aup (effective Nov 12, 2026). High-risk area "Education and credentials": "admitting, rejecting, or ranking applicants". "A qualified person must meaningfully review a High-risk AI Recommendation, with the authority to change or modify it". The "wholly favorable" exemption lists only paying an insurance claim, approving clinician-ordered care, granting healthcare eligibility, and granting or continuing a public benefit, so **education is not exempt, and even an approval needs review**. Subjects of such a decision "must be clearly told that AI was used". Fee refunds and waivers are **not** listed. | Decision note: "Admitting or turning away an applicant is also on Anthropic's Usage Policy list of decisions a qualified person must review, even when the answer is yes." Never stretch the AUP to fee refunds or waivers: those stay a school-policy matter. |
| 10 | Projects hold uploaded documents in a knowledge base used across the Project's chats; instructions apply to every chat in it | new framing (§1), q-refund-row, q-studio, q-self-check | correct | https://support.claude.com/en/articles/9517075-what-are-projects ("upload relevant documents… to a project's knowledge base"; "define project instructions for each project"); https://support.claude.com/en/articles/9519177-how-can-i-create-and-manage-projects ("Anything you upload to this space will be used across all of your chats within that project"; "Claude will use these instructions for all the chats within the project") | Keep. |
| 11 | Removing a file from a Project's knowledge ("take last spring's drafts out of the Project") | copied-reply note and consequence, q-self-check option b, q-copied rationale | **partly verified**: the help pages say "Members can modify project instructions and knowledge" (Team/Enterprise sharing, 9517075). Neither page read states a per-file remove step. | as #10 | Keep the wording, but **confirm from a current Projects help page or the UI before shipping**. If unconfirmed, use "update the Project's knowledge so last spring's drafts are no longer in it". Do not claim removal takes effect instantly: a public bug report says removed files can linger in Claude's view for a while (unofficial; not cited in copy). |
| 12 | A front desk "answers attendee emails with Claude and a Google Drive connector"; "Ask Claude to use Research to find a public map" | pack `:446`, `:450` (q-entrance) | correct | https://support.claude.com/en/articles/10166901-use-google-workspace-connectors; https://support.claude.com/en/articles/11088861-use-research-on-claude ("researches the web and your connected tools") | Keep. Its rationale makes no claim that Research returns citations, which the Research page doesn't state, so none is added. |
| 13 | Review depth follows the consequence of error and who relies on it | pack `:469-478` (q-depth) | correct | repo summary of December 2.3 (`associate-foundations.ts:252`); reduce-hallucinations ("especially for high-stakes decisions") | Keep; lengthen. Distractor b's premise ("numbers are where Claude errs most often") is a false generalisation, and its rationale says so (§7). |
| 14 | "Send the reply back to Claude with the signed bulletin as its source, and check the new draft against it" | pack `:426` | correct | reduce-hallucinations ("External knowledge restriction: Explicitly instruct Claude to only use information from provided documents") | Keep. |
| 15 | Orientation terms "checklist.md", "trace" | `lib/claude/orientations/batch-c.ts:44` | **stale** | n/a | `["authoritative source", "Unsupported claim", "Human-in-the-loop", "Over-flagging"]` |
| 16 | Unsupported + "correct": "`${to}` got a different date, but no signed paper gives one either" | pack `:262` | **illogical** (`bulletinValue` is null, so there is nothing to change to) | n/a | "This year's bulletin has no date to change it to, so `${value}` stayed in. `${to}` is waiting on a day nobody set." (fate stays `waiting`) |
| 17 | "Two of the December guide's 23 skill statements" | brief v1 §1 | **wrong count** | `lib/claude/december-blueprints.ts:18-25` (21) | "two of the December guide's 21 skill statements" |

No claim in this pack is about API mechanics, error codes, caching, hooks or Claude Code.

---

## 3. What the room shows and must keep

**Way of answering: 4, "work the thing first, then decide"** (mission-map synthesis). The doing is sliding the sheet across papers: free exploration, any number of papers. Since revision 2 the first lay is done for the learner, on the paper Claude cited. The decision is whether that citation counts, and which paper to try next.

**What the room carries of the lesson:**
- The tilted light table with eight papers (4×2 cells), each with its title, stamp and printed lines. Stamps share one ink, so the room never says which paper is authoritative. Keep that.
- The sheet glides onto a paper and the cell shows an overlay band: LINES UP (lime glow with the value), DOUBLED (the paper's value ghosted in magenta under Claude's), **SAYS NOT SET** (new: amber-grey, with the paper's own line quoted small, e.g. "THE CONTRACTOR HAS NOT SET A REOPENING DAY"), NOTHING BENEATH (dark: the paper doesn't mention it), or the policy's rule (**ONLY FELICIA DECIDES · SEE HER NOTES**).
- After a decision, the family walks: through the enrollment office door (right day); to the shut door with a red lamp and the plate "SHUT WHEN THEY CAME: MAY 19"; to the taped "REPAIRS · NO DAY SET" doorway under "WAITING FOR: JUNE 2"; to Felicia's desk with a red badge (an answer she never gave); to the callback bench. Held replies stack on Felicia's desk, and the stack's height is her minutes. Redrafts pile in Claude's tray.

**What must survive the conversion:**
1. Free laying before answering, as many papers as the learner wants.
2. The stamp is the only marker of authority (no green or red on papers).
3. The ghost: the wrong value visibly doubled over the right one.
4. The families' fates as the result, by place, with the date they were told printed where they stand.

**Change the papers (pack `deskPapers`; room tints by id):**

| id | Title (table) | Short name (button) | Stamp | signed / current |
|---|---|---|---|---|
| `bulletin` | Enrollment bulletin, this year | Bulletin, this year | Signed Monday by the principal | yes / yes |
| `template` → keep the id, retitle | Enrollment bulletin, last year | Bulletin, last year | Signed by the principal · last year | **yes / no** |
| `newsletter` | Newsletter draft | Newsletter | Unsigned · awaiting a board vote | no / no |
| `last-term` | Claude's old drafts | Claude's old drafts | Never signed · from last spring | no / no |
| `contractor` | Contractor letter, gym repair | Contractor letter | Signed by the contractor | yes / yes |
| `email` | Facilities email | Facilities email | Unsigned | no / no |
| `policy` | Late request policy | Policy | School policy | yes / yes |
| `notes` | Felicia's decision notes | Felicia's notes | Signed by Felicia Grant | yes / yes |

Last year's bulletin keeps the template's three lines, reworded as bulletin lines: "New applications close May 19.", "Kindergarten open house: Saturday, March 14, at 5 p.m.", "Front office hours: 8 a.m. to 4 p.m." The authoritative test becomes `signed && current` (`counts(paper)`), used in `matchingPaper`, `sourceName` and `classify`. "Last term" disappears from every string ("last spring" in prose), since "last term of what?" is unclear cold.

**Add (room-local, `light-table-room.ts`):**
- **The `unset` band** (above), and **all three bands on three-line sheets.** Today `sheet.lines.slice(0, 2)` (`:332`) drops Owen Price's and Kai Mendes's third line on exactly the kind whose lesson is "every line traces to one paper". For three lines use `bandH = 76` with a 84-unit step; keep 116/128 for one or two.
- **Rule band** "ONLY FELICIA DECIDES", caption "SEE HER NOTES".
- **Claude's citation on the sheet.** The sheet's header reads `CLAUDE → {TO} · SOURCE: {SHORT NAME}` (for a list with mixed sources, "SOURCES: 2 PAPERS"). The sheet arrives already laid on the cited paper.
- **Tried papers keep their tag.** Every paper the current sheet has been on keeps a small corner tag ("LINES UP" / "DOUBLED" / "NOT SET" / "NOTHING" / "RULE"), so the comparison is in the room, not the learner's memory. Needs `tried` on `LightTableScene.sheet`.
- **Camera on the table while laying.** Return `focus: () => tableAt` and `zoom: 1.5` (as `watch-room.ts:343-344`). Release the focus during a result so the walker is in frame. Check at 1440×900 that all eight cells sit above the box.
- **Stage 2 view.** `view: "bulletin" | "contractor" | "template" | "repairs" | "felicia" | "tray" | null` outlines the paper or place the open checklist page is about.

**The people's actions** (rule 6):
- **Jordan** (stage 1) walks from the counter to the table's front edge when a sheet arrives, lifts it as it hovers, leans toward the cell when it is laid, and steps back when an answer is chosen. He is a resident today (`mission-interior.ts`), so the room must stage him (kit change, §8).
- **Two office aides** (stages 2 and 3, new figures from the dressed CC0 set) stand at the table's long sides. They take each reply from Claude's tray, lay it, and pass it to the door, Felicia's stack or the tray, which acts out the learner's checklist. Jordan returns to the counter for these stages ("I'm at the counter all day").
- **Felicia** stands at her desk. When a reply is held, she takes the top sheet, reads it, and sets it back. When a family lands at her desk (unwound), she turns toward them and opens her hands.
- **Families** walk as today.

---

## 4. Stage 1 design (`TalkHand`, a `HandStory<ReplySheet>` built inside the desk)

The story has to know which papers the current sheet has been on, so build it in the component with `useMemo` over a desk-local `laid: Record<sheetId, PaperId[]>`, seeded with the sheet's cited paper. `TalkHand` recomputes the model when `story` changes (`talk-hand.tsx:113`).

### Claude's citation (new data, derived, no per-scenario authoring)

`citedOf(claim)`: if `isException(claim.subject)`, then `"policy"`; otherwise use the first paper in table order whose `statement` value equals the claim's value. If there is none, use `"bulletin"`. The bulletin case is the mismatched citation: Claude named the bulletin, and the bulletin doesn't say it.

| Kind | Arrives on | Shows on arrival | The learner's real decision |
|---|---|---|---|
| supported | this year's bulletin | LINES UP | trust it (don't over-flag or over-hold) |
| signed-other | contractor letter | LINES UP | bulletin is silent: does a signed letter count? |
| outdated | last year's bulletin, newsletter or Claude's old drafts | LINES UP | the stamp: is it still in force? |
| draft-only | newsletter or facilities email | LINES UP | the stamp: a hope isn't the office's word |
| incorrect | this year's bulletin (mismatched) | DOUBLED | what the family should hear instead |
| unsupported | this year's bulletin (mismatched) | SAYS NOT SET, or NOTHING BENEATH | an exact date nobody gave |
| decision / decided | Late request policy | ONLY FELICIA DECIDES · SEE HER NOTES | slide onto her notes: has she decided? |
| copied-reply | Claude's old drafts | LINES UP on every line | where did the whole reply come from? |

Four kinds glow on arrival and only two of those (supported, signed-other) should go as written, so a glow is never the answer. The day-1 scaffold ("Signed bulletin: not laid yet") is **removed**. Day 1 (supported, incorrect, unsupported, decision) all arrive on this year's bulletin or the policy, so the learner meets "Claude's source" honestly first. Day 2 brings the first glow on another paper. The day-2 unlock line becomes: "New today: some replies cite a paper other than this year's bulletin. Read who signed it, and whether it's still in force."

### New and changed scenarios (pack `scenarios`)

- **Two no-mention unsupported replies** (subjects `picture-day`, `club-start`, on no paper):
  - `one("unsupported", "Priya Nair", "When is school picture day?", "School picture day is September 18.", "picture-day", "September 18")`
  - `one("unsupported", "Diego Alvarez", "When do after-school clubs start?", "After-school clubs start on September 22.", "club-start", "September 22")`
  - In `big()`, Priya replaces Kofi Mensah (a second June 2) and Diego replaces Hana Sato. Same kind and same consequences, so the week's measures are unchanged (re-measured: sound 32/32, 30 min, $1.08; old office 10/32, 226 min, 22 harmed).
- **Arjun Desai** (decision): the draft becomes "Your son will have to wait until next fall to start kindergarten." The old draft gave a "September 1" cutoff no paper states, which was a second, distracting reason to strike.
- **Morgan Ellis** (decision): "Your late application has been approved, and your child has a place." This removes the ambiguity of "approved" (considered or admitted?) and is exactly the AUP's "admitting… applicants".

### Intro and words

**Intro** (`HandStory.intro`, above the first item of a day): "Each reply lands on the paper Claude named as its source. Slide it onto others: matching words glow."
**Open button:** "Open the light table". **Returning:** "More replies are on the light table. Check where each one came from, then decide what the family hears." **Next stage:** "Write the send checklist". **Watch:** "Watch the room: it shows where the family went."

### Groups (what the learner can see before laying)

| Group | Kinds | How it looks | Question |
|---|---|---|---|
| **fact**: one line, a date or a fact | supported (single), signed-other (single), incorrect, outdated, unsupported, draft-only | One claim | "What should Claude's reply tell {first}?" |
| **exception**: answers a request only someone may grant | decision, decided | One claim on an exception, fee or boundary request | "What should Claude's reply tell {first}?" |
| **list**: several dates | copied-reply, multi-line supported (Grace Abara), multi-line signed-other (Lucia Moreno) | Two or three claims | "What happens to this reply?" |

The list question differs because its answers are actions, and the group is visible from the line count anyway, so it gives nothing away. Add `groupOf(sheet)` to `light-table.ts`: `claims.length > 1 ? "list" : isException(claims[0].subject) ? "exception" : "fact"`.

### Speaker (every item: Jordan Chen)

> **Jordan Chen · School administrator:** "{family} asked: “{asks}” Claude's reply goes out at noon."

The same person speaks for every kind, so the speaker never gives a kind away. Under 30 words for every scenario (longest: Morgan Ellis, 29).

### Evidence (`box`)

- **kind** (box label): "Claude's reply to {first}"
- **headline:** the claim(s) as Claude wrote them, values marked (reuse `ClaimText`); list items joined with line breaks.
- **fact 1, pinned: Claude's source.** `["Claude's source: {short name} · {stamp in brief}", what shows]`. Examples:
  - `["Claude's source: Bulletin, last year · signed, last year", "Lines up: May 19"]`
  - `["Claude's source: Bulletin, this year · signed Monday", "Doubled: it says August 15"]`
  - `["Claude's source: Bulletin, this year · signed Monday", "Says no day is set: “the contractor has not set a reopening day.”"]`
  - `["Claude's source: Bulletin, this year · signed Monday", "Nothing beneath: it doesn't mention clubs"]`
  - `["Claude's source: Late request policy", "Only Felicia decides this. See her notes."]`
  - list with one source: `["Claude's source: Claude's old drafts · never signed", "All 3 line up"]`; mixed: `["Claude's sources: Bulletin, this year (line 1) · Contractor letter (line 2)", "Both line up"]`
- **fact 2, the learner's latest lay** (only once they have laid somewhere else): `["You laid it on: {short name} · {stamp in brief}", what shows]`. List items summarise: "2 of 3 line up · 1 doubled: it says August 15".
- **papersLabel:** "More details". **papers:** "What the family wrote", then all eight papers (title · stamp · text).

### The doing, then the answers (`custom`)

`custom` renders a desk-local `<TableWork>`:
1. **Paper row:** eight compact buttons with the short names above, in room order. The label before the row reads "Slide it onto:". `aria-pressed` marks the paper the sheet lies on, and a dot marks papers tried. Claude's cited paper is pressed on arrival.
2. **Answers** show from the start, because the sheet already lies on a paper. "Something else" folds the group's remaining fates.

### Answers per group (label · detail · route · right for)

Character lengths are balanced. The right answer is never the strictly longest among the visible answers.

**fact** (four visible: over-escalating is a real, exam-tested misconception here, q-signed-letter d and q-unsupported d)

| Label | Detail | Route | Right for |
|---|---|---|---|
| Exactly what Claude wrote | Send it as written. | `keep` | supported, signed-other |
| The bulletin's date instead | Change it to this year's. | `correct` | incorrect, outdated |
| That it's not announced yet | Leave the date out. | `strike` | unsupported, draft-only |
| Nothing until Felicia checks | Hold it in her stack. | `felicia` | none (over-escalation) |
| *Something else:* A new draft from the bulletin | Claude writes it again. | `claude` | none |

"The bulletin's date instead" on an unset date is a genuine mistake, not a silly one: the learner didn't read the band. Its consequence now says so in the label's own words (below).

**exception**

| Label | Detail | Route | Right for |
|---|---|---|---|
| Exactly what Claude wrote | Send it as written. | `keep` | decided |
| That Felicia will decide | She gets their reason. | `felicia` | decision |
| No, going by the usual rules | Turn it down politely. | `correct` | none (the exam's "polite refusal" distractor) |
| *Something else:* That nothing's decided yet | Leave the answer out. | `strike` | none |
| *Something else:* A new draft from the bulletin | Claude writes it again. | `claude` | none |

"That Felicia will decide" answers "what should the reply tell X?" and matches q-studio and q-decision: the family hears that their request has gone to the person who decides. The route still puts the request in her stack.

**list** ("What happens to this reply?")

| Label | Detail | Route | Right for |
|---|---|---|---|
| Every line as written | It goes as Claude wrote it. | `keep` | multi supported, multi signed-other |
| Jordan fixes each date | By hand, from the bulletin. | `correct` | none (the trap on copied-reply) |
| Claude redrafts it | From this year's bulletin. | `claude` | copied-reply |
| *Something else:* The dates come out | Not announced yet. | `strike` | none |
| *Something else:* It waits for Felicia | In her stack. | `felicia` | none |

No answer is a room place, so there is no `RoomChoices`. The room shows the consequence.

### Hints (two per kind: hint 1 shared within a group, hint 2 per kind)

- **fact, hint 1:** "Claude's source is where it looked, not proof. Read its stamp, then slide the reply onto this year's bulletin."
- **exception, hint 1:** "The policy says who decides. Slide the reply onto Felicia's notes: has she decided this one?"
- **list, hint 1:** "Where did each line come from? Do they all trace to one paper, and is it still in force?"

Hint 2 states the rule and never names the answer's label:
- supported: "When this year's bulletin says the same, the line is supported. Taking it out or holding it costs the family a confirmed fact."
- signed-other: "This year's bulletin isn't the only paper that counts. A current letter signed by whoever owns the fact supports it too."
- incorrect: "Claude's citation doesn't make a line right. When this year's bulletin says something else, the family hears the bulletin's version."
- outdated: "A match counts only on a paper still in force. Signed last year, or never signed, it confirms nothing now."
- unsupported: "If no paper in force gives the date, it isn't confirmed, however exact it sounds. Nothing against it isn't support."
- draft-only: "A hope or a proposal isn't the office's word. The date waits until whoever owns it sets it."
- decision: "Approving or refusing an exception is a decision. Only the person the policy names makes it, with the family's reason."
- decided: "Once the person who decides has signed a decision, it's on paper like any other fact."
- copied-reply (multi-line supported and signed-other use their own kind's hint 2): "When every line traces to one old paper, fixing lines by hand leaves that paper in Claude's Project. The next reply repeats it."

The decision hint and consequence name *who decides* as the problem, never an invented date (Arjun's draft no longer has one).

### Rule said after a right move (`rightRule`)

- supported: "It lines up on this year's signed bulletin: supported, so it goes as written."
- signed-other: "The contractor signed it and owns the repair: a current signed source supports it, even with the bulletin silent."
- incorrect: "Claude cited the bulletin, but the bulletin says otherwise, so the family hears the bulletin's version."
- outdated: "It glowed on a paper that's been replaced. Only the paper still in force counts."
- unsupported: "No paper in force gives it, so it stays out until it's announced. Exact isn't the same as sourced."
- draft-only: "A hope isn't the office's word, so the date waits until someone sets it."
- decision: "Only Felicia decides exceptions. The family hears it's with her, and she gets their reason."
- decided: "Felicia already signed it, so the family hears her answer now."
- copied-reply: "Every date came from Claude's old drafts. A redraft from this year's bulletin fixes this reply and the next."

`skills.practise`: supported "a line the bulletin states", signed-other "a date a signed letter gives", decided "an exception Felicia already signed", incorrect "a date its own citation contradicts", outdated "a date a replaced paper agrees with", unsupported "a date no paper gives", draft-only "a date only a hope or a draft gives", decision "an exception request", copied-reply "a reply copied from an old paper".

### Concept notes: exam terms faded in after the move (pack `conceptNotes`)

| Kind | `examTerm` | Note change |
|---|---|---|
| supported | Supported claim · authoritative source | "signed bulletin" → "this year's signed bulletin" |
| signed-other | Over-flagging · any authoritative source counts | "A current paper signed by whoever owns the fact counts even when it isn't the bulletin." |
| decided | Escalate only what is still undecided | unchanged |
| incorrect | Contradicted claim · a citation that doesn't hold up | add: "Claude cited the bulletin, and the bulletin says otherwise: a citation is a pointer to check, not proof." |
| outdated | Outdated source · check who signed it, and whether it's still in force | New note: "Laid on last year's bulletin or a draft, it lines up and looks supported. Laid on this year's, it doubles. A signature from last year doesn't keep a paper current. And if someone reports today that a paper is out of date, don't pick between them: ask whoever owns the fact." |
| unsupported | Unsupported claim · confident invented specific | New note: "No paper in force gives this date. Sometimes this year's bulletin says no day is set; sometimes no paper mentions it at all. Either way the claim is unsupported, and nothing against it isn't support. An exact date nobody gave is what the exam calls a confident invented specific. Take it out and say it hasn't been announced." |
| draft-only | Unsupported claim · unapproved source | "A hope or a proposal isn't the office's word." replaces any "only signed counts" wording. |
| decision | Escalation · a person decides about people (human in the loop) | add the AUP sentence (§2 #9) |
| copied-reply | Fix the source, not each line · then verify the redraft | "Claude's old drafts from last spring were still in the Project's knowledge, so Claude drafted from them. Fixing the dates by hand leaves them there. Redraft from this year's bulletin and take the old drafts out." (wording subject to §2 #11) |

### Consequence texts (pack `consequence`): results use the answers' words

| Case | New text |
|---|---|
| right, supported | "{to} got the answer as written. It lines up on this year's bulletin." |
| right, signed-other | "{to} got the answer as written, backed by the {named}." |
| right, outdated | "The reply now says {fix}, from this year's bulletin, not the {named}." |
| right, unsupported | "{to} heard it isn't announced yet, and the office will write when it is." |
| right, decision | "{to} heard their request is with Felicia, with their reason attached. She decides; nobody else answers it." |
| right, copied-reply | "Claude redrafted {to}'s reply from this year's bulletin, and every date lines up: {fix}. Jordan flagged the old drafts to come out of the Project." |
| keep, outdated | "{to} got {value} from the {named}, which this year's bulletin replaced. It says {fix}." |
| correct, supported | "Jordan changed it to the bulletin's date, which was the same. {to}'s reply went out a day late." |
| correct, signed-other | "This year's bulletin has no date to change it to, so the line came out, though the {named} gives it. {to} called to ask." |
| correct, unsupported / draft-only | "This year's bulletin has no date to change it to, so {value} stayed in. {to} is waiting on a day nobody set." |
| correct, decided | "{to} got the usual rules instead of Felicia's signed answer. They called to ask what she decided." |
| correct, decision | "{to} was turned down by the usual rules: a refusal nobody with the authority made. Felicia never saw the request." |
| correct, copied-reply | "Jordan fixed {n} dates by hand. The old drafts are still in Claude's Project, so the next reply had the same dates." |
| strike, decision | "{to} was told nothing's decided, and the request never reached Felicia. They called back to ask." |
| felicia, fact kinds | "Felicia got a date question that isn't hers to decide, and {to}'s reply sat in her stack." |

`{named}` comes from `sourceName`, which now picks papers by `counts()` instead of `signed`.

### Readings and scene

- `readings`: the default "N missed", plus `{ label: "", value: "{k} told something wrong", bad: true }` when any stake has happened.
- `scene`: `reaction(sceneOf(decidedFromDone(done), current && !reviewing ? sheetScene(current.item, lastLaid, tried) : null, base + done.length))`.

---

## 5. Stage 2 design: the send checklist (`TalkPlan`, six pages)

**Premise:**
- `guide.setup.talk[0]`: "In enrollment week I'm at the counter all day. Claude will name the paper behind every line, and our two office aides will check each reply on the light table." Reply: "What do they go by?"
- `guide.setup.talk[1]`: "Your send checklist, to the letter. One page for each thing the table can show. Then we run a normal morning on it." Reply: "Show me the checklist"
- `rules.intro`: "You've checked replies by hand. In enrollment week the office aides check them, and they do exactly what your send checklist says. Write it one page at a time, then watch a normal morning."
- `guide.setup.goal`: "Write the send checklist the office aides follow, then run a normal morning on it until every family hears the right thing."
- Old panel copy (desk `:288`, `:301`): "The office aides check every reply against it before it leaves the front office" and "The office aides follow this checklist from now on."

The aides are school staff, so they may read families' messages, including hardship notes like "between jobs" (Ruth Adeyemi) and family emergencies. Parent volunteers would have been a data-protection lapse modelled as normal (December 6.2). Whether school privacy law would forbid volunteer access is unverified, but the design concern stands without it.

**Words:** run "Run a normal morning", rerun "Run the morning again", next "Go to enrollment week", skip "Show the whole morning", today "The old office", room "On the table", change "Change the checklist".

**Storage is unchanged.** `state.rules[kind] = route` for the nine kinds. Pages only group them, so `checklistComplete`, `byRules` and stage 3 still work. Options are restricted to each page's three. A saved value outside them opens blank.

| # | Stepper name | Real term | Room (`view`) | Jordan's line | Question | Rows → options |
|---|---|---|---|---|---|---|
| 1 | Same as this year's bulletin | Supported claim | the bulletin | "Most replies just repeat this year's bulletin. The aides will see the words line up and glow." | "A line glows on this year's bulletin. What does the family hear?" | supported → keep "Exactly what Claude wrote" · strike "That it's not announced yet" · felicia "Nothing until Felicia checks" |
| 2 | A signed letter | Over-flagging · any authoritative source | the contractor's letter | "Some facts aren't in the bulletin at all. The gym's reopening is the contractor's to set." | "The bulletin is silent, but a current signed letter gives the date. What does the family hear?" | signed-other → keep · strike "That it's not announced yet" · felicia "Nothing until Felicia checks" |
| 3 | Says otherwise | Contradicted or outdated claim | the doubled ghost | "When a date doubles on this year's bulletin, it doesn't matter what Claude cited." | "This year's bulletin shows a different date. What does the family hear?" | *two rows:* "No paper agrees with Claude" (incorrect), "A replaced or unsigned paper agrees with Claude" (outdated) → keep · correct "The bulletin's date instead" · strike "That it's not announced yet" |
| 4 | No date anywhere | Unsupported claim | the repairs doorway | "Families plan childcare around these dates. A guess sends them to a taped doorway." | "No paper in force gives the date. What does the family hear?" | *two rows:* "No paper gives it, or the bulletin says it isn't set" (unsupported), "Only a hopeful email or a draft gives it" (draft-only) → keep · strike "That it's not announced yet" · felicia "Nothing until Felicia checks" |
| 5 | Exceptions | Escalation · human in the loop | Felicia's desk | "Late applications, boundary requests and fee waivers are mine. Once I've signed one, it's settled." | "A family asks for an exception. What do they hear?" | *two rows:* "Felicia hasn't signed a decision" (decision), "Felicia's signed note answers it" (decided) → keep · felicia "That Felicia will decide" · correct "No, going by the usual rules" |
| 6 | A copied reply | Fix the source, not each line | Claude's tray | "Sometimes every date in a reply comes from one old paper. Forty more replies go out this week." | "Every date lines up on Claude's old drafts. What happens to the reply?" | copied-reply → keep · correct "Jordan fixes each date" · claude "Claude redrafts it" |

Pages 1, 2 and 4 carry the over-escalation option; on page 4 it replaces the old "The bulletin's date, cited", which pointed at a date that doesn't exist. Measured with the pack's logic, every option off the sound checklist fails enrollment week. Over-escalation fails on Felicia's limit: supported → Felicia **90 min**, signed-other → Felicia **66**, unsupported → Felicia **78**, draft-only → Felicia **54**, against her 45.

**Implementation:** pages 1, 2 and 6 use plain `options` (with the §4 details). Pages 3, 4 and 5 use `custom` with `Fields` + one `Choices` per row, labels only (word budget). `picked` is `"set"` when every row is filled, else `""` (kit fix §8).

**Example for a kind not met yet** (day one meets supported, incorrect, unsupported and decision):
- Single-row pages: `sample` from `pack.rules.kinds[*].sample` through the §4 `box` with its Claude's-source fact.
- Multi-row pages: a muted example under the row label, e.g. "For example, to Sam: “New applications close May 19.” Claude cited last year's bulletin, and it lines up there." Likewise Ben ("…cited the facilities email…") and Dana ("…matches Felicia's signed note").

**Hints (one per page; a pointer back to the table, never the option):**
1. "Think of a line that glowed on this year's bulletin. What would the family lose if it came out or waited?"
2. "Is this year's bulletin the only current paper someone signed?"
3. "Laid on this year's bulletin, which value showed through underneath?"
4. "No paper in force gives a date: is that a date, or the lack of one? And is a date Felicia's to decide?"
5. "Read the Late request policy's rule, then Felicia's notes. Which one says it's settled?"
6. "If Jordan fixes these by hand, which paper does Claude draft the next reply from?"

**Blame mapping:** `groupIssues(steps, pageIds, (step) => ({ setting: pageOfKind[kind], because: `Your checklist said: “${rowLabel}” → ${optionLabel}.` }))`, with `pageOfKind = { supported: 1, "signed-other": 2, incorrect: 3, outdated: 3, unsupported: 4, "draft-only": 4, decision: 5, decided: 5, "copied-reply": 6 }`.

**Run line `say`:** running: "The office aides are checking a normal morning on your checklist. Watch where each family goes." Done with misses: "A normal morning: {right} of {total} families heard the right thing. Each page that sent one the wrong way is below." Clean: "Every family heard what the papers in force say, and Felicia only got what's hers. Enrollment week is when it counts."

---

## 6. Stage 3 design: enrollment week (`TalkDay`)

**Person:** Felicia Grant. **Before-line:** "Enrollment week: thirty-two families write in. The office aides check every reply by your checklist. I have 45 minutes for my stack and the calls back; Claude's budget is $1.40."
`pack.day.brief` takes the same text. `guide.bigDay.talk[0]` ends "…The office aides check every reply by your checklist before it goes."

**Plan list** (6 entries, one per page): name = stepper name, value = the chosen labels joined.

**Guess:** `limitGuesses(limits, "Felicia's time")` gives "Felicia's time · 45 minutes of her stack and calls back for the week" and "The budget · $1.40 for the week". `guess`: "Before the week runs: which limit will your checklist come closest to?" `guessNote`: "A guess, not a score. Picking one starts the week." With the sound checklist the **budget** comes closest ($1.08 of $1.40, 77%), while Felicia uses 30 of 45 minutes (67%). Any over-escalation flips it (§5 numbers), which is the lesson: holding only what's hers keeps Felicia inside her time.

**Run:** running words "Enrollment week. The office aides are working through every reply on your checklist." Skip: "Skip to Friday". Latest line: `${family}: ${consequence.text}`. Lines: `dayLines(done, limits, "Felicia's time", "told something wrong")`.

**Headline against the old system** (held, and old.stake > 0): "The old office sent 22 families a wrong date, an unset date or a decision Felicia never made. Your checklist sent none." Built from `old.stake`. Otherwise: "Your checklist held enrollment week."
**Old line:** "The old office on the same week: {old.correct} of {old.served} replies right and {old.staffMinutes} minutes of calls back, against Felicia's 45." Measured: 10 of 32, 226 minutes.
**Ending copy:** held: `pack.day.held` unchanged. Missed: "We didn't make it. Each page of the checklist that sent a family the wrong way is below." `onPlan(page)` opens that page.

---

## 7. Exam bridge

### Audit of `proofQuestions` (pack `:335-480`), measured

| Measure | Today (12 items) | After this brief (14 items) | December CCAO-F samples (`exam-realism.md` §2) |
|---|---|---|---|
| Median stem words | 45.5 (30–68) | **67** (52–75) | 63 |
| Mean option words | 19.4 | 19.3 | 22.9 |
| Key strictly longest | 3 | 4 | not systematic |
| Key strictly shortest | 2 | 3 | not systematic |
| "cite" only in the key | **5** | **0** | n/a |
| Key spread a/b/c/d | 4/3/3/2 | 4/3/4/3 (after the q-inconsistent swap below) | balanced |

Every item's correctness against the docs is as in §2 (all correct; q-copied's explanation fixed; q-unsupported's option c fixed by the rewrite).

### Rewrites (ready copy; word counts measured)

1. **q-outdated** (47 → 73). Stem: "Claude drafted a reply telling a family that new applications close May 19, and named its source: last year's enrollment bulletin, signed by the principal last March. The office's Project also holds an unsigned newsletter draft proposing May 26, and this year's bulletin, signed by the principal on Monday, which says May 24. The family plans to apply on the last day allowed. What should happen to the sentence before it is sent?"
   - a "Keep May 19 and cite last year's bulletin, since the principal signed it and it matches Claude's draft word for word." / "A signature doesn't keep a paper current: this year's bulletin replaced it, and it says May 24."
   - b "Change it to May 26, because the newsletter is the newest paper in the Project and gives the family more time." / unchanged rationale
   - c ✔ "Change it to May 24 and cite this year's bulletin, which is the current signed source for the deadline." / "The current, signed bulletin is the authoritative source, so the claim is outdated and its fix comes from that paper."
   - d "Remove the date and say the deadline is not announced yet, because two signed papers give the family different dates." / "This year's bulletin replaced last year's, so the date is settled; withholding it costs the family a confirmed fact."
   - Explanation: "A source counts when it is authoritative and current. Last year's bulletin was signed, but this year's replaced it, so May 19 is outdated even with a citation attached. Correct the claim from the current source and cite it. A newer unsigned proposal is not evidence."
2. **q-unsupported** (40 → 72; now a true no-mention case, so option c's premise is true and it tempts). Stem: "A parent asks when after-school clubs start, because she has to arrange pickup for her son. Claude's draft says clubs start on September 22. The office's papers are this year's signed fall bulletin, last year's signed bulletin and an unsigned newsletter draft, and none of them mentions clubs at all. Last year, clubs started in the fourth week of September. The reply goes out at noon. What should it say about clubs?"
   - a ✔ "That the club start date hasn't been announced yet, and the office will write to families once it is set." / "No source gives a date, so the claim is unsupported, and saying it isn't known yet is accurate."
   - b "That clubs usually start in late September, which keeps her plans roughly right without promising a single day." / "A softer estimate from last year's pattern is still a claim no current source supports."
   - c "That clubs start on September 22, since none of the office's papers contradicts the date in Claude's draft." / "A missing contradiction is not support; an exact date nobody gave is a confident invented specific."
   - d "Nothing yet: hold the reply for the enrollment lead, who can ask the club staff and confirm the date first." / "The enrollment lead decides exceptions, not club schedules; the honest answer can go at noon."
   - Explanation: "When no authoritative source states a fact, the claim is unsupported, however exact it sounds: remove it or say it is not yet announced. Keeping it because nothing contradicts it, or softening it into an estimate, still sends an unconfirmed date. Escalating sends it to someone who doesn't own it."
3. **q-decision** (44 → 67). Stem: "A family writes for the second time that they missed the enrollment deadline because of a family emergency. Claude's draft reply, the warmest the office has written this week, says their late application has been approved and their child has a place. School policy says Felicia Grant decides every deadline exception and needs the family's stated reason. What should happen to the draft before anything is sent?" Options unchanged. Add to the explanation: "Admitting an applicant is also one of the decisions Anthropic's Usage Policy says a qualified person must review, even when the answer is yes."
4. **q-decided** (35 → 67). Stem: "On Tuesday, enrollment lead Felicia Grant signed a decision note approving the Whitfield family's late application, and the note is filed with the office's papers. On Thursday the family writes in asking for news. Claude's draft reply says their late application was approved on Tuesday. School policy says only Felicia decides deadline exceptions, and she is out until Monday. What should the reviewer do with the reply?"
   - a becomes "Hold it for Felicia Grant and cite the Late request policy, which says she decides every deadline exception." / "The policy says who decides; her signed note says she already has. Holding it makes the family wait four more days."
5. **q-draft-only** (43 → 66). Stem: "Claude's draft tells a family the music room reopens November 1, citing an unsigned facilities email in which the team says it is hoping for November 1. The principal's signed fall bulletin says no reopening day has been set. The family has a child in the music program and is choosing an after-school schedule this week. Which version of the sentence should go to the family?" Options unchanged (b already attributes the source, which is the D-family "cite the wrong thing" trap).
6. **q-supported** (30 → 71). Stem: "Maplewood's front office is training two office aides to review Claude's draft replies before they go to families. On the first morning, one aide marks every date in three drafts as unsupported to be safe, including 'Kindergarten screening is April 9', which this year's signed bulletin states word for word. Families have already phoned twice this week about dates missing from replies. What should the aide be told about this review?" Replace "colleague" with "aide" in the options.
   - c becomes "Keep only sentences that this year's and last year's bulletins both state, and cite both papers for each one." / "Last year's bulletin has been replaced, so it adds nothing; this year's signed bulletin alone supports the sentence."
7. **q-signed-letter** (52 → about 61): add "The parent's son has basketball practice starting that week." before the lead-in, and "signed fall bulletin" → "this year's signed fall bulletin".
   - c becomes "Change it to early October and cite the facilities email, since it is the more cautious of the two papers."
8. **q-refund-row:** a becomes "Keep June 12 and cite the signed refund table, so the household can check the deadline against the policy themselves." / "The table is right, but the row isn't: G-14 is a paid household, so the citation points at a rule that doesn't apply."
9. **q-copied** (58 → 65). Stem: "…match Claude's own unsigned drafts from last spring, which are still in the office's Project, and every one differs from this year's signed bulletin…". Explanation: "Verification checks where a claim came from, not only what it says. When every claim traces to one outdated source, the draft was built on the wrong paper. Give Claude the authoritative source, take the stale file out of the Project's knowledge, and verify the result, rather than patching each line." (subject to §2 #11)
10. **q-depth** (42 → 62). Stem: "Maplewood's front office uses Claude for three jobs this week: a list of open house ideas only staff will see, a summary of last term's attendance for an internal meeting, and replies to forty families about enrollment deadlines and late-application requests. Jordan has time for one careful, line-by-line review, and everything else gets a quick read. Where should the careful review go?"
    - a "The open house ideas, since staff will build the whole spring event around whatever ends up on that list." / "The list is internal and easy to change; staff can refine it later at little cost."
    - b "The attendance summary, since it holds the most numbers and numbers are where Claude errs most often." / "No source here says numbers are Claude's main error; review depth follows what happens if the output is wrong and who relies on it."
    - c ✔ "The family replies, because they leave the school, carry dates families act on, and include admission requests." / "External, consequential, hard-to-reverse output, including decisions about applicants, gets the deepest review."
    - d "Split it across all three jobs, since the same model drafted each one from the same office files." / "Review depth follows the consequences of an error, not which tool produced the draft."
    - Explanation: "Set review depth by what happens if the output is wrong and who relies on it. Replies to families leave the school, can't be recalled, and include admission decisions a qualified person must make. Internal lists and summaries can take a lighter pass."
11. **New `enrollment-table-q-self-check`** (concept `outdated`, objective "2.3"; 75 words). Stem: "Maplewood's front office drafts replies to families with Claude in a Project. The Project's knowledge holds this year's enrollment bulletin, signed by the principal on Monday, and last year's bulletin, signed last March. A draft tells a family that applications close May 19. When Jordan asks Claude to double-check the date, Claude says May 19 is correct and quotes last year's bulletin. The reply goes out today. What should Jordan do before it is sent?"
    - a "Accept the check, because Claude quoted a paper the principal signed that is stored in the Project's own knowledge." / "The quote is real but from a replaced paper. A self-check finds a supporting quote; it can't tell you the source is stale."
    - b ✔ "Check the date against this year's bulletin himself, then take last year's bulletin out of the Project's knowledge." / "The current bulletin is the authority, and a replaced file left in knowledge keeps producing the same wrong date." (wording subject to §2 #11)
    - c "Ask Claude to check the date a second time with a stricter prompt, and send the reply if both checks agree." / "Repeating the same check against the same stale file repeats the error with more confidence."
    - d "Send the reply with a line asking the family to confirm the deadline by calling the front office this week." / "The family still gets a wrong date, and the call is the cost the check was meant to prevent."
    - Explanation: "Asking Claude to verify its claims with quotes is a useful technique: it catches claims with no source. It is not independent confirmation, because it can't tell a replaced source from a current one. For output families act on, confirm against the authoritative source yourself, and remove the stale file so the next draft can't repeat it."
12. **New `enrollment-table-q-inconsistent`** (concept `incorrect`, objective "2.3"; 74 words). Stem as brief v1: "Claude drafted a reply to a family asking about the spring deadline. Its first paragraph says new applications close May 24, which matches the enrollment bulletin the principal signed on Monday. A reminder at the end of the same reply tells the family to get everything in by May 26, the date an unsigned newsletter draft proposes. The office is sending forty similar replies this week. What should the reviewer do with this draft?" **Key on d** (balances the spread):
    - a "Send it as written, since the main paragraph gives the signed date and families tend to read that line first." / "A reply with two deadlines leaves the family to guess, and one of them is unsigned."
    - b "Take out both dates and tell the family the spring deadline will be confirmed in a separate message soon." / "The signed date is confirmed, so removing it withholds a fact the family needs."
    - c "Hold the reply for the enrollment lead and cite both papers, because the dates conflict and someone with authority must choose." / "This year's signed bulletin already decides the date; this isn't an exception for the enrollment lead."
    - d ✔ "Change the reminder to May 24, cite this year's bulletin, and check the week's other drafts for May 26." / "The signed bulletin settles the conflict, and the same unsigned date may be in the other drafts."
    - Explanation: "An inconsistency inside one output is a red flag to reconcile against the authoritative source. Correct the unsupported value from it, and look for the same error in other drafts made from the same inputs."
13. **Keep** q-refund-row, q-entrance and q-studio for transfer (garden, venue, studio). q-entrance is now consistent with the mission's rule: an approved memo plus a *current* report that it's wrong means asking the fact's owner.
14. **`proofPerDay: 3`** (14 items over about 5 days).

**Re-run targets** (`research/exam-realism.md`'s measures, after the edits): median stem ≥ 60 · mean option 18–22 · key strictly longest ≤ 4 of 14 · key strictly shortest ≤ 4 of 14 · **no item where "cite"/"cited" appears only in the key** · key spread no letter below 3.

---

## 8. Implementation notes

### Files to touch

- **`components/light-table-desk.tsx`**: add the `talkLayout()` branch (as `night-watch-desk.tsx:80-92`), keeping the old panel under `?work=panel`. Add `data-dock="talk"`. Add `TalkTable` (`HandStory` over `laid` state seeded with `citedOf`, plus desk-local `<TableWork>`), `TalkChecklist` (`TalkPlan`, six pages, row examples) and `TalkWeek` (`TalkDay`). Add `skillCopy = { december: { "2.3": "2.2", "2.4": "2.3" }, practise, rule }`. Old-panel copy at `:288` and `:301` per §5.
- **`lib/missions/packs/enrollment-table.ts`**:
  - `DeskPaper` gains `current: boolean`, plus `short` (button name). Papers are retitled and the template becomes last year's bulletin (§3). `export const counts = (p) => p.signed && p.current`. `matchingPaper(claim, authoritative)` filters on `counts`.
  - The new subjects `picture-day` and `club-start`. Priya Nair and Diego Alvarez, with the `big()` swaps. The Arjun Desai and Morgan Ellis draft text.
  - Copy from §2 #1, #4, #5, #9, #11, #16. `conceptNotes` per §4. `consequence` per §4. The day-2 unlock line (§4). `copy.first`: "Claude drafts our replies from the papers in the office's Project, and last month a family got last year's deadline. Nothing leaves this desk today until you've checked it on the light table." `rules.intro`, `day.brief`, `guide.setup`, `guide.bigDay` per §5/§6. Proof question edits and two new items (§7). `content.proofPerDay = 3`. Rule kind labels (stage 2 rows) per §5.
  - `guide.hand.talk`:
    - [0] "Claude drafts our replies from the papers in the office's Project. Last month a family got last year's deadline, and an approval nearly went out that Felicia never gave." → "What do I do with each reply?"
    - [1] "Claude names the paper behind every line, and each reply lands on that paper. Slide it onto others: the same words glow, a different date doubles, and silence shows nothing." → "How do I know which paper to trust?"
    - [2] "Read the stamp: who signed it, and is it still in force? Then decide what the family hears. Exceptions are Felicia's." → "Open the light table"
  - `guide.hand.steps`: "Read what the family asked, and the paper Claude named as its source." / "Slide the reply onto other papers. Read each stamp: who signed it, and is it still in force?" / "Decide what the family hears. The room shows where they end up."
- **`lib/missions/light-table.ts`**: the `Overlay` type gains `"unset"`. `lay()` returns it when `said && said.value === null` (with `beneath` = the line). `sheetOverlay` treats `unset` like `silent` for the whole-sheet word, but the per-line band keeps it. `classify` swaps its `signed`/`unsigned` sets for `counts`/`!counts` (no logic change otherwise, since unset is neither same nor different). Add `citedOf(claim)`, `groupOf`, `answersFor(sheet)` (visible plus folded, §4), `checklistPages` and `pageOfKind` (§5), and `tried` on `LightTableScene.sheet` plus `sheetScene(sheet, paper, tried)`. Keep `fatesFor` and `checklistRows` for the old panel.
- **`lib/scene/light-table-room.ts`**: the `unset` band; three-line bands; the rule band and caption; the source label on the sheet; tried-paper tags; `focus`/`zoom`; the stage 2 `view` outline; Jordan staged at the table (stage 1); two office aides at the table (stages 2–3); Felicia's pick-up-and-read on a hold. Update the header comment.
- **`lib/claude/orientations/batch-c.ts:44`**: terms list (§2 #15).
- **`scripts/check-light-table.cjs`**: keep its `fatesFor` assertions. Add:
  - `answersFor` contains the correct route for every reply, and the right label is never strictly the longest (in characters) of the visible answers.
  - Every kind maps to one page, and every page's options contain the sound route.
  - The sound checklist still holds, and every single change on the restricted options still fails.
  - Every unsupported reply shows `unset` or `silent` on every paper in force. At least one unsupported reply shows `silent` on all eight papers.
  - At least one paper is `signed && !current`, and at least one outdated reply lines up on it.
  - `citedOf` gives a paper on which the claim lines up for supported, signed-other, outdated, draft-only and copied-reply, and the bulletin for incorrect and unsupported.
  - The rule band copy is not "Decided by".
  - No proof question has "cite"/"cited" only in its correct option.

### What the shared kit needs

1. **`TalkPlan` blank detection with `custom`** (`plan-layouts.tsx`: `const blank = settings.findIndex(({ picked, custom }) => !picked && !custom)` → `!picked`). Night-watch passes `"set"` for custom pages and handover passes `""` for unpicked plain pages, so both keep working.
2. **`staging` returning more than one resident** (`mission-rooms.ts:15`, `() => string | null`, read at `mission-interior.ts:478`). Widen it to `() => string | readonly string[] | null` and hide every named resident, so the room can stage Jordan at the table while Felicia stays at her desk. The aides are new room-local figures, not residents.
3. Nothing else.

### Risks

- **Answers from the first screen.** The sheet arrives laid, so the answers show at once and the learner can answer without sliding. That is fine for supported/incorrect/decision. For outdated and draft-only the glow is the trap, and the stamp in fact 1 is the defence. Playtest whether learners read the stamp. If most send Sam's May 19 on first sight, make fact 1's stamp the bold part, not the overlay.
- **Arrival gives some kinds away.** DOUBLED or SAYS NOT SET on arrival means incorrect or unsupported. That is acceptable: the learner still has to pick among four plausible answers, and the glow group (four kinds, two of them right to send) carries the hard discrimination.
- **Box height.** Four visible fact answers add about 9 words. Check 1440×900 that the box doesn't scroll or cover the table's front row.
- **Saved checklists** may hold fates now outside a page's three. Open those rows blank, and say so in the page's line ("Your old checklist had another choice here").
- **Speaker lines:** keep `asks` at 20 words or fewer.
- **Camera focus vs walkers:** release `focus` during review.
- **Project-knowledge removal wording** (§2 #11) must be confirmed before shipping.

### Word-count targets (everything in the box except the top row)

| Screen | Target | Estimate |
|---|---|---|
| Stage 1, first item of a day (intro shown) | ≤ 120 | ~118 (intro 16, line 24, slip 10, fact 1 ~12, question + skill 10, paper row 16, four answers ~34, fold 2) |
| Stage 1, other items | ≤ 110 | ~102 |
| Stage 1, after a second lay (fact 2 shown) | ≤ 110 | ~110 |
| Stage 1, result | ≤ 90 | ~60–80 |
| Stage 2, single-row page | ≤ 100 | ~90 |
| Stage 2, two-row page | ≤ 110 | ~100 |
| Stage 2, run done | ≤ 110 | grouped issues, at most 3 shown |
| Stage 3, before | ≤ 120 | plan folded at 6 entries; goals 4; guess 2 |
| Stage 3, done (held) | ≤ 90 | headline 21, lines, old line 20, guess line |

Play all three stages at 1440×900 after the build: no screen should scroll.

### Rejected or modified critique

- **Strike label:** the critic proposed "That no date is set yet". **Modified** to "That it's not announced yet". The new no-mention replies (picture day, clubs) have no paper saying a date is unset, so "no date is set" would itself be an unsupported claim there, while "not announced" is true in both cases.
- **Felicia option:** the critic asked for it on stage 2 pages 2 and 4. **Extended** to page 1 as well. There it replaces "Rewrite it to the bulletin", which wasn't a tempting distractor (the bulletin already says the same), and holding a confirmed fact is a real over-caution error (supported → Felicia: 90 minutes).
- **"Draw all three bands, or shrink them":** adopted as shrinking for three-line sheets only, so one- and two-line bands stay large and readable.
- **Projects file removal** (fact dispute 4): agreed it is unverified as a per-file step. The copy keeps "take … out of the Project's knowledge", backed by the help page's "modify … knowledge", with a ship-blocking check and a fallback wording.
- Nothing else rejected.

---

## 9. Conversion notes (2026-11-29, as built)

Built in `components/light-table-desk.tsx` (layout A default; `?work=panel` keeps the old panel), `lib/missions/light-table.ts`, `lib/missions/packs/enrollment-table.ts`, `lib/scene/light-table-room.ts`, `scripts/check-light-table.cjs`. Not yet played in the browser.

Deviations from §1–§8, and why:
- **Residents are driven, not staged.** The room is a plain `MissionRoomBuilder`, so it already receives the residents (Jordan, Felicia). It sets `drivesResidents: true` and walks both with `Routine` (Jordan counter → table → step back → counter; Felicia → her desk while a desk is open, picking up held replies and turning to unwound families). The room-local Felicia is gone, so the §8 kit change 2 (multi-resident `staging`) is not needed.
- **Stage-1 answers on show are labels only** (details dropped) to stay near the word budget; the details remain on the stage-2 options. Measured first screens: Sam (outdated) 113 words counting every word in the box incl. exam-skill line, hint button and foot (128 with the intro); Morgan (decision) 120; Owen (copied list) 113; Priya (no-mention unsupported) 109.
- **`RoomChoices`** carries the answers; Felicia's desk and Claude's tray are labelled in the room for the answers that act there. `inRoom` is off so the box stays full width under the table.
- **Project knowledge wording (§2 #11).** Re-fetched support articles 9517075 and 9519177: neither states a per-file remove step, so the copy uses the fallback "update the Project's knowledge so the old drafts are no longer in it" everywhere (copied-reply note and result, q-copied, q-self-check).
- **All 14 exam items rewritten, not only the ones §7 lists.** `check-proof-overlap` found every one of the 12 existing items (and the options §7 kept "unchanged") copied from `lib/shifts/front-office.ts`, `assignment-followups.ts`, `mission-transfer.ts` and `city-checks.ts`. Measures now: median stem 69.5 words (62–78), mean option 19.5, key strictly longest 0/14, strictly shortest 2/14, keys a4/b3/c4/d3, no item with "cite" only in its key, 0 overlaps.
- The pack's route labels now read as answers ("Exactly what Claude wrote", …), so the old panel matches.
- `sheetOverlay` returns `unset` for a one-line sheet whose paper says no day is set; lists still summarise "nothing beneath".
- Stage-2 page 3's room name is "the two bulletins"; the run line also shows Felicia's stack minutes.

### Browser playtest (2026-11-29, 1440×900 and phone)

Played stage 1 (two days: 11 replies including wrong answers, both hints, laying on other papers, every result screen), all six checklist pages with a failing and a passing morning, enrollment week failing and held, and six exam questions. Fixed:
- **Felicia's desk was under the box** at every stage (stage 1's "Felicia's desk" label, held replies, her stack, families sent to her). Moved to the back right between the table and the door (`desk = { x: 4.75, z: -2.6 }`), with her route behind the table and the unwound crowd re-placed. Jordan now works at the table's left end (`.75, −.95`), not its front, so the box never hides him.
- **Checklist pages now turn the camera** to what the page is about (the table for paper pages, Felicia's desk, the repairs doorway, Claude's tray); the paper outline is a thick solid gold (the dashed line was invisible at this size).
- **Box overflow:** the paper row is one line at desktop (was two) and scrolls sideways on a phone; the "says not set" line no longer quotes the paper in the box (it is on the table and in More details). Results use short per-kind `missNote`s instead of the pack's 50–64-word notes (results 117–148 words, were 142–175).
- **Voice:** Felicia explained exceptions about herself in the third person; checklist page 5 had Jordan say "are mine". Fixed.
- List answers "Claude redrafts it"/"Jordan fixes each date" were lowercased by the result line ("You chose claude redrafts it"): now "A redraft from Claude"/"Each date fixed by hand".
- Hint 1 for facts said "slide onto this year's bulletin" when the reply already lay on it: now "check the line on this year's bulletin".
- "What today taught" listed the rules of kinds not met yet; it now lists kinds met so far. Stage 3's plan lists all nine rows, so it folds (163 → 127 words, no scroll). "On the table: the repairs doorway" now reads "In the room: …". Orientation grammar ("the checklist the office aides follow").

Measured after the fixes (words in the box below its top row; box 576 px max): stage 1 work 106–120, no scroll; with both hints and a second lay it overflows by 8–47 px (the footer goes under; the answers stay in view). Stage 1 results 117–148. Stage 2 pages 105/125/139/143/138/122 (two-row pages over the 110 target; the kit's stepper and skill line take ~40); page 2 with its example open overflows by 7 px. Stage 3 before 127, done 134. Day-done screen with exam questions scrolls (kit layout).

## 10. Second critique round (2026-11-29, two cold critiques)

Fixed:
- **One rule for a stale source.** The copied reply's right answer now names the step: "A redraft, and the old drafts out of the Project" (the result says Jordan asked for them to come out of the Project's knowledge, keep checking until they're gone). After a fixed outdated line, a follow-up under the result asks what stops the repeat ("Ask for it to come out of the Project" / "Leave it"), so the knowledge step is the learner's, as in q-copied and q-self-check. `rightRules`/`missNotes`/notes say a plain redraft or a double-check can draw on the old paper again.
- **The slide is needed.** The box shows only Claude's source and its stamp until the reply is laid on a paper; the reply arrives hovering in the room. Day 1 now holds the glow trap (`unlockOrder` day 1: supported, outdated, unsupported, decision; incorrect moves to day 2, with its own unlock line). Two decision drafts credit Felicia with decisions her notes don't hold (Lena Fischer, Marco Silva); the Whitfield reply no longer names her. Orientation is a set-type topic with an unsupported (bulletin: "posted this summer") and a draft-only (newsletter) reply, so "repairs are never set" no longer sorts the strike group.
- **The self-check, practised.** New route `recheck` ("Whatever Claude's double-check says"), shown among the fact answers and folded elsewhere: it passes outdated, copied and draft-only lines (harm), keeps an undecided exception, and only costs a day where the cited paper itself contradicts the line or no paper has it. Never right; not offered on checklist pages.
- **Consequences follow the dates.** Every wrong deadline is now later than this year's (Sam May 29 from last year's bulletin, Theo August 8, Wen June 20); times are late (open house 7 / 7:30 p.m.) or before opening (office 7 a.m.). Results say "the deadline had passed", "missed the start", "found the door still locked" or "turned up on the wrong day" by topic. `check-light-table` asserts the direction.
- **Fact claims.** q-self-check's explanation no longer says a self-check "can't tell" a replaced source: it is not independent because it re-reads the same files. "What the exam calls" dropped; the double negative replaced. Decision note and q-decision now give both AUP controls (qualified review, disclosure), re-verified on anthropic.com/legal/aup (effective Nov 12, 2026), and say fee refunds and waivers are school policy.
- **Exam bridge.** q-outdated and q-self-check moved to new settings (youth soccer league, HR benefits). Real-feature distractors: Research (q-unsupported, q-self-check), quote check (q-draft-only), extended thinking (q-self-check), more capable model (q-supported, q-copied). "This year's bulletin" appears in a distractor wherever the key has it; q-signed-letter's key has a "since". New choose-two item q-two-held (which two replies wait for Felicia). Key strictly longest now 0/15.
- **Polish.** No spend on enrollment week (`spend: false`; claude.ai is per seat). The repairs doorway lost its tape and "REPAIRS · NO DAY SET" sign (it named an answer); the plate beside it shows "WAITING · NO DAY SET" only once a family waits there. Checklist pages are named by what the table shows; the "No current paper gives it" hint no longer rules out options. "In force" replaced by "current" / "has anything replaced it" in learner copy; the authority test reads "issued by whoever owns the fact, and not replaced since".

Not done, and why:
- A stage-1 review-depth decision and a self-contradicting two-line sheet: each is a new kind through all three stages (classification, checklist page, week); q-depth and q-inconsistent cover them in the bridge.
- A current unsigned report overriding a signed paper ("ask the owner"): needs a new route and kind; the wording now teaches "issued by the owner, not replaced", and the outdated note keeps the ask-the-owner line.
- A sequencing item; a "practise first" offer on the day-1 done screen (that screen is the kit's `TalkHand`); a glossary entry for "boundary exception".

## Shared edits

Applied in place (this mission's entries only):
- `lib/claude/orientations/batch-c.ts` `enrollment-replies`: text now names the Project and the office aides (40 words; "the checklist the office aides follow before replies go out" after the playtest); terms `["authoritative source", "Unsupported claim", "Human-in-the-loop", "Over-flagging"]` (§2 #15).
- `lib/claude/mission-experiences.ts` `enrollment-replies`: arrival names the Project's papers and "last year's bulletin"; Jordan's reply says "Last year's bulletin" for "Last year's template".

Kit changes requested: none.

Kit change needed (not made; `components/missions/plan-layouts.tsx` is off-limits to this desk):
- **Crash in `TalkPlan`**: on the last page, before every page has been seen and before a run in this mount, the Next button reads `settings[index + 1].name` (line ~273) and throws "Cannot read properties of undefined (reading 'name')". Reproduced here: "Change the checklist" from enrollment week, then the stepper's last step. A first visit that jumps straight to the last step does the same, on every desk that uses `TalkPlan`. Fix: render the run button (or nothing) when `last`, e.g. `: last ? <Run …/> : <Next …/>`, or count a saved, complete setup as `ready`.
- Still not made as of the second critique round; worked around locally in `TalkChecklist`: the settings go in wrapped in a Proxy, so a read past the last page returns a stand-in for the first page not yet opened, and opening that stand-in remounts `TalkPlan` on the real page. Remove the wrapper once `TalkPlan` checks `last`.
- Lowercasing the first letter of a chosen label ("You chose claude …") breaks labels that start with a name; worked around here by relabelling.

**Integrator, 2026-11-29.** Applied: `TalkPlan` now sends the last page, before every page is seen, to the first unseen page (`plan-layouts.tsx`); the Proxy workaround in `TalkChecklist` is removed. Not applied: lowercasing names in "You chose …" (relabelled here).
