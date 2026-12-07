# Evaluation: "Modernize the archive search" (library-retrieval-architecture)

Prepared 2026-11-28. One full play-through as a first-time learner at 1440×900 in layout A (`?work=talk`), plus the default link and a phone width (375×812). The exam comparison uses `research/exam-realism.md`. The findings were then fixed the same day; see the status section first.

## Status after the fixes (2026-11-28, same day)

Every finding below was acted on. Re-measured at 1440×900 from the default link (no `?work=` parameter):

| What | Before | After |
|---|---|---|
| Default link | Old side panel, 309 words, two screens of scrolling | Layout A |
| Work step after the first move | 197–224 words, scrolled 65–90 px, answers cut off | Ask and result are separate screens: 115–160 words, no scrolling |
| Last result of a day | Never shown | Shown, then "See how the day went" |
| Stage 2 | Six-part form, 1,686 px in 696 px, tiles and monospace | One setting at a time in A's box: 107–136 words, no scrolling; real terms with the room's name beside them |
| Stage 3 | No decisions; flat ending | A prediction before the run; ends on "The old search handed out 16 wrong or retired procedures today. Yours handed out none." |
| Exam questions | 2 a day; stems 42 words, options 11.8; right answer longest in 8 of 10 | 3 a day; stems 67 words, options 19.6; right answer longest in 0 of 10; readable back afterwards |
| Skill codes | Guide v1.1 only | Follow the learner's guide: v1.1, or December (3.3, 3.4, 3.5, 4.5) |
| Phone (375 px) | Clipped, answers below the fold | Nothing clipped; results fit; first answers in view |

Also fixed: the unfair feedback on the revision notice, the lower-cased name, "Went wrong 0" beside "5 of 8 handled right", "0/4" beside ticked stages, "Come back tomorrow" beside the plan button, the manual's give-away answer length, and the debrief (plain words, no striped cards).

Not done, or not verified:
- The debrief is still a pop-up (it is the pathway's shared dialog, used by every mission).
- Stages 2 and 3 were not checked at phone width; stage 1 and the end of the day were.
- On a phone, a manual's answers start low in the sheet (its details box is tall).
- The camera returning to the table when the next person arrives is built but was not separately captured.
- Coverage is unchanged: this mission trains 5 of the exam's 38 objectives.
- The other 32 desks still use the old panel.

## Verdict (before the fixes)

The mission teaches five retrieval ideas by consequence, and stage 2 (set the plan, run it, see your own setting fail, fix it) gives something a practice question cannot. It does not yet deliver "exam-ready from the app alone" for these skills, and it does not yet feel like one product. The best work is behind a prototype link.

## What was measured

| What | Result |
|---|---|
| Default link, first work screen | Old side panel: 309 words, all ten moves listed, 1,132 px of content in a 652 px area. The question asks "Which kind of search…" and the choices are Cut / File / Look it up / Trace. |
| Layout A, first work screen | 121 words, no scrolling, box is 50% of the screen height. Passes the §4b acceptance check. |
| Layout A, every later item | 197–224 words, box is 62% of the height and scrolls 65–90 px; the answers are cut at the bottom edge. Fails the acceptance check. Cause: the last result is stacked above the next request. |
| Last item of a day | Its result is never shown; the screen jumps to the end of the day. |
| End of day | 315 words. Two exam-style questions. After answering, the right column is empty and a missed question cannot be reviewed. |
| Stage 2 (index plan) | Different layout (left panel). 313 words, 1,686 px of content in 696 px. Monospace uppercase heading, dark stat tiles, striped red cards, full-width button. |
| Stage 3 (research day) | No decisions: 30 items play back. In this run it passed first time because stage 2's morning had already passed. |
| Technical debrief | 562-word modal, three striped cards, expert register ("correlate retrieval and generation traces", "fixture p95"). |
| Phone (375 px), layout A | Top row and text clipped on the right; answers 273 px below the fold. |
| Mission's exam questions (pack) | 10 questions, 2 shown per day. Stem median 42 words, options 11.8 words on average. The correct option is strictly the longest in 8 of 10. |
| Real CCAR-P, Dec-7 samples | Stem median 82 words, options 24.2 words; judgment items with plausible distractors; candidates report "choose 2 of 5" and yes/no grids (`exam-realism.md` §2–3). |
| Coverage | 5 of CCAR-P's 38 objectives. |
| Skill codes | From guide v1.1 ("Before December 7, 2026"). The lesson mapping already renumbers 3.6 → 3.5 and 4.4 → 4.5 for the December guide. |

## Findings

### Value: does the learner get what we promise?
1. **Learning by consequence works.** Every wrong move showed a specific result (Q-381 handed out for Q-318) and the rule behind it. Stage 2's loop names the learner's own setting as the cause ("Your plan reranks every query, exact numbers included").
2. **The bridge to the exam is thin.** Work decisions are one idea, three short options. The real exam asks 80-word trade-off items. Only two exam-style questions appear in a day, they are about half the real length, and answer length gives eight of ten away. Transfer from practice to a differently shaped test is real but weaker when the responses differ (Pan & Rickard 2018).
3. **Vocabulary does not carry over.** The work says "search by meaning" and "semantic drawer"; the exam question says "dense search" and "labelled slice"; the debrief says "correlate retrieval and generation traces". Stage 2 is still metaphor-first ("Where the scissors go in a manual", "Drawers: SEMANTIC only", "Stopwatch"). Concreteness fading says to start concrete and then fade explicitly to the abstract form (Fyfe et al. 2014); whether concrete examples help transfer depends on how well they map (Kaminski et al. 2008; Trninic et al. 2020). The mission goes concrete, concrete, then a wall of jargon.
4. **Stage 3 is watched, not worked.** The learner makes no decision in the mission's climax. Passive activity is the weakest mode in ICAP (Chi & Wylie 2014; later evidence is mixed), and it is the stage with the least to do.
5. **Skill codes will go stale on December 7.**

### UI and UX
6. **Layout A is not what visitors get.** The default is the old panel, without the direct answers, the exam-skill strip, the end-of-day screen or the stage menu.
7. **Three layouts in one mission.** Bottom box (stage 1), left panel with older styles (stages 2–3), modal (debrief). Stages 2–3 and the debrief break our own rules: numbers as tiles (rule 4), monospace and uppercase labels (§4b), a long read in a modal (rule 7).
8. **Result and next request collide.** Nothing gives the result a moment; our rule 8 is answer, check, feedback in place, continue. Feedback works when it is specific and in small units (Shute 2008); here it competes with the next person talking.
9. **Layout A hides the place the work happens.** From the second item the box and the camera leave the cutting table under the box. The old left panel leaves the room two-thirds of the screen, and stage 2's run (cards flying to drawers while results list) is the best use of the room in the mission.
10. **The ending is flat.** "The index plan stays as it is." The strongest payoff (old search: 22 wrong; yours: 0) is a small monospace table.

### Content defects found while playing
- Revision notice: choosing "Keep both, each labelled with its revision" returns "cut and filed like any section", and Nolan says it "needs the revision on every card", which is what was chosen.
- "Background: search limits, mei's note" (name lower-cased).
- Stage 2: "5 of 8 handled right" beside a tile reading "Went wrong 0" and "3 things went the wrong way".
- "Progress 0/4" while two stages are ticked.
- End of day: Nolan says "Come back tomorrow" while the button says "Write the index plan".
- Debrief recap says the learner saw reranking improve an ambiguous result; day one has no flagged question.
- Manual: the right answer is the longest and most specific option.

## What is good
- The room: lit, detailed, people who walk, sit and react.
- Layout A's first screen: calm type, one question, three answers with their cost.
- The briefing: about 210 words over three short pages, with a plain "where you are".
- Stage 2's configure, run, fix loop and the side-by-side with the old search.
- The exam-style questions' content: real distractor patterns (ordering tricks, prompt instruction in place of a filter).

## Suggested order
1. Fix A's work step: result, then Continue; show the last result; phone width; the content defects.
2. Make A the default and bring stages 2–3 and the debrief onto the same anatomy.
3. Fade the metaphor in stage 2 to the real terms.
4. Strengthen the exam bridge: more and longer exam-style questions, even answer lengths, December codes.
5. Give stage 3 a decision (predict before the run) and a real ending.

## Sources
- Pan & Rickard 2018, Transfer of test-enhanced learning, Psychological Bulletin: https://sc-pan.github.io/pdf/PR_2018.pdf
- Fyfe, McNeil, Son & Goldstone 2014, Concreteness fading, Educational Psychology Review: https://www.doi.org/10.1007/S10648-014-9249-3
- Kaminski, Sloutsky & Heckler 2008 (summary): https://news.osu.edu/concrete-examples-dont-help-students-learn-math-study-finds---042108/
- Trninic, Kapur & Sinha 2020: https://edrl.berkeley.edu/wp-content/uploads/2020/08/Trninic-2020-CogSci.pdf
- Chi & Wylie 2014, ICAP: https://chilab.asu.edu/sites/default/files/lcl/chiwylie2014icap_2.pdf
- Shute 2008, Focus on formative feedback: https://myweb.fsu.edu/vshute/pdf/shute%202008_b.pdf
