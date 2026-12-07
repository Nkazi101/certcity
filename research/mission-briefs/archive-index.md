# Conversion brief: archive-index ("Modernize the archive search")

Pack `lib/missions/packs/archive-index.ts` · mission `library-retrieval-architecture` · track architect-professional (CCAR-P; December 7 guide exists) · shape `catalog` · desk `components/catalog-desk.tsx` (bespoke; it predates `TalkHand` and drives `TalkWork`/`TalkPlan`/`TalkDay` directly) · logic `lib/missions/archive-index.ts` · room `lib/scene/catalog-room.ts` · local URL `/?pathway=architect-professional&mission=library-retrieval-architecture`.

Written 2026-11-29, revised the same day after a critic's review (section 0). I read the pack, desk, logic, room, the shared kit, `lib/shifts/engine.ts` and `research/cutting-table-evaluation.md`, and checked the facts against the official docs cited below. I did not open the app. I ran the pack's day model with `typescript.transpileModule` (the same loader `scripts/check-catalog.cjs` uses), including patched copies for the new research day (scratch only; no source file was edited). The numbers in sections 6 and 7 come from those runs.

This desk is already converted, and it is the reference the other desks copy. The brief is an audit: concrete defects with fixes, fact errors in the world's own data, and the exam bridge toward the December guide.

---

## 0. Revision 2: what the critic found and what changed

All six blocking problems were checked against the source and accepted. Each fix is folded into the sections below; this table is the index.

| Critic point | Verdict after checking | Where it is fixed |
|---|---|---|
| B1. Stage 1 teaches "route each query to one search", and pairs "both" with "rerank" so running both looks wasteful | **Accepted.** In the sound plan, hybrid with no rerank is 61 + 32 = 93 ms; only the rerank ever cost time | §4 query slips: diagnostic question, rerank cost pinned on the rerank alone, new mixed slip whose right answer is "Both, merged" |
| B2. Per-item lines claim one search breaks or meets a p95 | **Accepted** (I fixed F16 and then repeated the error) | §4, §5, §6: every per-item line rewritten as a distribution claim; stage-1/2 meters stop showing a p95 over 3–7 searches (new F27) |
| B3. "Rerank 56 ms on a flagged short list" is a contrivance, and Q-flagged depends on it | **Accepted.** Re-ran research day with the full 112 ms and flagged questions rare | §6: 1 hard question in 20 queries; `rerankFlagged` removed; new numbers below |
| B4. "Compose 32 ms" inside an end-to-end p95 is implausible if compose = Claude answering | **Accepted.** The latency guide defines latency as the model processing the prompt *and generating output* (RL) | §2 F26: the 160 ms target is scoped to the search; "compose" means packing the passages for Claude |
| B5. Exam-order claim wrong: `proofFor` ties break alphabetically, so day one would serve q-contextual, q-hybrid, q-live-data | **Accepted.** Confirmed at `lib/shifts/engine.ts:166–176` | §7: new items tagged `architecture` (priority 6); q-median retagged `flagged`; q-hybrid retagged `mixed`; day-by-day order recomputed |
| B6. "What should Mei do first?" makes containment defensible | **Accepted** | §4 wrong answer: the question becomes "What will show why R1 answered?" |

Improvements adopted: answer words no longer echo the evidence (notice, manual, stopwatch); a true lure for search by meaning; "Hard to find?" replaces "Close matches: No: routine"; rules fade to the December guide's own words; two new exam items for the core of December 3.3 (latency binding) and 3.4 (the signal that would have changed first); Q-median rebuilt; a stage-2 "Approach" page so the cached-prompt rule is a decision; Q11's page/token ratio; Q-sections stem; the wrong-answer chip; F3 softened to "can miss".

**Rejected critique:** none in full. One partial: for the wrong answer the critic offered two fixes (re-ask the question, or add "Collections pulled R1 by hand an hour ago"). I took the first only. The added fact would make "pull R1" plainly useless and leave a two-way choice. Instead, "Pull R1" leaves the answer set and becomes something Mei does anyway while she investigates (it's named in the right result). Its slot goes to a diagnostic distractor ("Ask the assistant which rule it used"), so all three answers address the new question.

One rule I now apply throughout: **"Exam term:" is used only for words that appear in a December objective name or its preview** (`december-blueprints.ts`, `claude-lessons.ts`), or in Anthropic's own retrieval guidance (CR). Anything else is labelled "Also called:" (for example, a metadata filter).

---

## 1. Value verdict: strong

**What it trains.** CCAR-P Domain 3 (Integration, the heaviest domain in both guides: 19% in v1.1, 21% in December) plus one Domain 4 objective. The desk already maps codes to the December guide (`catalog-desk.tsx:342`, `decemberCode`). What was never done is checking what the December objectives ask for that the mission doesn't teach. That is the gap below.

| Pack code (v1.1) | v1.1 name (`blueprints.ts:118–119`) | December code | December name (`december-blueprints.ts:47–48`) | Kinds and questions |
|---|---|---|---|---|
| 3.3 | Trade accuracy against latency | 3.3 | Relieve the binding performance constraint | flagged; Q-flagged, Q-median, new Q14 |
| 3.4 | Monitor integrations at scale | 3.4 | Identify instrumentation gaps | latency; Q-trace, Q-payloads, new Q15 |
| 3.5 | Chunk and index sources | 3.5 | Select a retrieval architecture | manual, notice, stage-2 Approach page; Q-sections, Q-retired, new Q11, Q12 |
| 3.6 | Match retrieval to queries | 3.5 (merged) | Select a retrieval architecture | exact-id, plain, new mixed; Q-hybrid, Q-paraphrase, new Q13 |
| 4.4 | Isolate system failures | 4.5 | Isolate root causes from traces | wrong-result; Q-stale, Q-isolate |

Keep `decemberCode` exactly as it is. One mismatch lives outside the desk. `lib/claude/curriculum/city-guide.ts:31` maps this mission to December **2.2** (Diagnose and revise system prompts), and nothing in the mission trains 2.2. Its only link is a distractor in two exam questions ("add a line to the system prompt"). Remove `"2.2"`.

**What a learner gets that a practice question doesn't.**
- The learner sees Q-381 come back red for Q-318 and the semantic bank's drawer slide open. Near-identical identifiers fooling dense search becomes something they saw happen.
- A mixed slip (a code plus a question in plain words) opens both drawer banks at once, and the two cards come back merged. Hybrid search is something they did, not something they were told.
- The stopwatch board turns one grey total with three "?" rows into FIND / RERANK / PACK bars against the 160 ms line. "Time each stage" becomes the obvious move.
- A retired revision left live sticks out of a drawer with a red tab until it is binned.
- Stage 2 lets the learner write the plan, watch a normal morning fail on their own setting, and fix it.
- Stage 3 puts the old search beside theirs. It was faster (p95 76 ms) and handed out 14 wrong or retired procedures. And the learner sees that a 205 ms hard question doesn't break a p95 line when such questions are rare. Most candidates get that wrong.

**What's weak or missing (fix in this pass):**
1. **The premise contradicts the December 3.5 rule.** The world shows 5 procedures in 3 manuals (45 pages). Anthropic's guidance is that a knowledge base under about 200,000 tokens (about 500 pages) can go straight into the prompt with prompt caching, no retrieval pipeline needed (CR). Fix: state the archive's real size ("310 manuals, about 12,000 pages, and more come back from revision every week"). Make it a decision on a new stage-2 Approach page (§5), and add Q11.
2. **Two December 3.5 ideas are never met:** contextual retrieval and tool search for live, structured data. Fade the manual's concept note to contextual retrieval (§4) and add Q12, Q13.
3. **Stage 1 rewards routing each query to a single search** (B1). That's the wrong answer on Q-hybrid, which is distractor b. Fix in §4.
4. **The fixture contradicts its own consequences** (§2, F1–F3).
5. **Rule 2 breach.** "Something else" offers the other seven moves on every item (`work-layouts.tsx:218`, fed by `groupsFor` at `catalog-desk.tsx:504`). The wrong answer brought back has four answers, one of them silly ("Check the total time").
6. **Stage 2 asks about reranking before the learner has met a flagged question** (day one unlocks `exact-id, plain, manual, notice, latency`, pack 418). `TalkPlan` supports `sample`; the desk never passes it.
7. **The story breaks in stages 2 and 3.** A sound plan filters to active revisions, yet "a wrong answer brought back" says R1 "was never marked retired". Retell it as an import fault (§4).
8. **p95 is used as if it applied to one search** (F16, F27). It's a statistic over many searches. The stage-1 and stage-2 meters compute it over 3–7 searches, where it is just the slowest one.
9. **The latency target's boundary is undefined** (F26).
10. **The 56 ms flagged rerank is invented to make the sums work** (B3). Hard questions should be rare instead. That's honest, and it teaches the sharper lesson: a p95 leaves room for 5 slow searches in 100, so spend them on the hard ones.

---

## 2. Fact check

Sources: CR = https://www.anthropic.com/news/contextual-retrieval · EMB = https://platform.claude.com/docs/en/build-with-claude/embeddings · ERR = https://platform.claude.com/docs/en/api/errors · PC = https://platform.claude.com/docs/en/build-with-claude/prompt-caching · RL = https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency · MO = https://platform.claude.com/docs/en/about-claude/models/overview · SRE = https://sre.google/sre-book/service-level-objectives/ · OTEL = https://opentelemetry.io/docs/concepts/signals/traces/

| # | Claim | Where | Verdict | Source | Fix |
|---|---|---|---|---|---|
| F1 | "No card has the words in the question, so the lexical drawer returned nothing" (flagged → lexical) | pack 249; fixture pack 22, 122–124 | **wrong on our own data** | CR (BM25 matches exact words) | Q-318's body is "Move unfolded maps on a rigid support", and every hard query contains "unfolded" and "move"/"moving". Change the body (pack 22) to **"Use a rigid board, and two people for anything wider than a desk."** |
| F2 | "No card has the words in “A ledger is moving to the county office. What do I record?”" | pack 118, 244 | **wrong on our own data** | CR | "record" matches G-116's body. Change the query to **"A ledger is going to the county office. What do I write down?"** |
| F3 | "The semantic drawer found nothing close to G-116. A number has no meaning to match." | pack 240; `cardLabel` "nothing found" | **wrong** (dense search always returns its nearest neighbours) and **overclaimed** (CR: embeddings "can miss crucial exact matches", not "always") | EMB (`np.argmax(similarities)`); CR | **"Search by meaning brought back the cards nearest G-116, and none of them was G-116. A code carries little meaning, so search by meaning can bring back a near neighbour instead. The researcher came to the desk."** Room label for this case: "wrong card". Concept note: "Q-318 and Q-381 look almost the same to search by meaning." |
| F4 | Embeddings can miss exact identifiers; keyword search (BM25) finds them | pack 77, 239; desk hints 192–193 | correct | CR (TS-999 example) | none |
| F5 | Hybrid = keyword and dense candidates combined into one list | logic 113; Q-hybrid | correct | CR ("Combine and deduplicate results… using rank fusion techniques") | Add "(rank fusion)" to the hybrid option's detail and the mixed slip's rule |
| F6 | Reranking improves the order and adds latency | pack 60, 87 | correct | CR ("inevitably adds a small amount of latency"; with reranking, top-20 failures 5.7% → 1.9%) | none |
| F7 | Reranking "about 110 ms", or 56 ms "on a flagged question's short list" | desk 197, 212, 226, 297, 643; pack 29, 233, 543; Q-flagged | **contrived** (B3): CR gives no figure, and reranks a fixed top-N (they used top 150), so a hard question has no shorter list | CR | Delete `timing.rerankFlagged`. The rerank is 112 ms everywhere. Answers and hints say "adds time"; the number appears in the Stage times paper and results. Label the stage times as this archive's own measurements, never as facts about rerankers |
| F8 | Chunk by structure and keep the header metadata on each chunk | pack 66–69; Q-sections | correct | CR (chunks lose context: "revenue grew by 3%" with no company named) | Fade the manual's note to contextual retrieval (§4) |
| F9 | "Even-sized cards, the usual default in search tools" | logic 28; desk 273 | unverified ("usual") | — | **"Even-sized cards, a common default"** |
| F10 | "Search by meaning… What most modern search uses" | logic 33; desk 296 | unverified marketing | — | Replace with a true lure: **"Understands what you mean, not just the letters."** (true of embeddings; EMB: "capture… semantic context") |
| F11 | A trace passes "through cut, index, rerank and compose" for one search | pack 61; logic 36 | **wrong** (cutting happens at indexing, not per query) | OTEL | For a reading: **"find, rerank and pack"**. For the wrong answer, walking back through "drawer, filter, cutting" is right (that passage's path did include indexing) |
| F12 | "index 61 ms, rerank 112, compose 32" | pack 217 | wording | — | **"find 61 ms, rerank 112, pack 32"** (the board says FIND; rename the third bar PACK, §3) |
| F13 | One trace ID with per-stage duration and status | pack 91–93; Q-trace d | correct | OTEL (spans share `trace_id`, carry timestamps and status) | none |
| F14 | "the provider's request ID" | Q-trace d | correct | ERR (every response has a `request-id` header; `request_id` in error bodies) | none |
| F15 | Median and mean hide the tail; report the percentile the target names | Q-median | correct | SRE ("A simple average can obscure these tail latencies") | none |
| F16 | "p95 under 160 ms on every query" | pack 515, 584, 601, 605, 630, 633; desk 809, 830, 840, 858, 887 | **wrong as worded** | SRE (percentiles describe a distribution) | **"p95 under 160 ms across the day's searches"**, once in plain words: **"95 of every 100 searches under 160 ms"** |
| F17 | Q-median stem's numbers | pack 332 | **inconsistent** with the fixture | — | Rewritten (§7) as another library on its own stack |
| F18 | "Reranking orders by relevance, not status" | Q-retired b | correct | CR (a reranker scores relevance to the query) | none |
| F19 | Retired content must be ineligible (status field + filter), not deleted or down-ranked | pack 71–74; Q-retired | sound design; Anthropic docs are silent on version filters | **unverified** in Anthropic docs | Label its term "Also called: a metadata filter", not "Exam term" |
| F20 | "Don't swap the model; it answered from what it was given" | pack 97; Q-stale | correct; matches December 4.5 preview ("missing evidence means retrieval") | `claude-lessons.ts` 4.5 | none |
| F21 | Small stable corpus → whole thing in a cached prompt | Q11, stage-2 Approach page | correct | CR (under 200,000 tokens, about 500 pages; caching cuts latency more than 2× and cost up to 90%); PC (5-minute default lifetime, refreshed free on each use; 1-hour option at 2× base input price for writes) | Q11 uses CR's ratio (about 400 tokens a page): **"about 100 pages, roughly 40,000 tokens"** |
| F22 | Contextual retrieval: prepend chunk-specific context (usually 50–100 tokens) before embedding and BM25 | Q12, manual note | correct | CR | EMB also lists contextualized chunk embeddings (`voyage-context-4`) for the same problem, so no distractor may call that approach wrong. None does |
| F23 | Anthropic offers no embedding model; Voyage AI makes embedders and rerankers | not claimed now | correct | EMB ("Anthropic does not offer its own embedding model") | If a note names a vendor, say "for example Voyage AI"; never "Claude's embeddings" |
| F24 | "Keep it as one card" result says the card had no revision on it | pack 224 via route `bare` | **wrong result for the move** | — | New `moveText`: **"Kept as one card, every answer was all 14 pages of the Map conservation manual, and the researcher had to dig for the procedure."** |
| F25 | Wrong answer in stages 2–3: "R1… was never marked retired" | pack 218, 547 | **false under a sound plan** | — | Retold as an import fault (§4) |
| F26 | "Compose 32 ms" inside a "160 ms p95, measured end to end" | limits paper (pack 515); Q-flagged; Q-median; Q-trace | **implausible and unverified** if "compose" means Claude writing: RL defines latency as the model processing the prompt and generating the output, tracks time to first token separately, and publishes no ms figures | RL | Scope the target. Search limits paper: **"Search p95 under 160 ms, from the query to the passages handed to Claude. Claude's answer is timed separately."** Stage times: **"Packing (putting the passages and their headers into Claude's prompt): 32 ms."** Q-median: "the search's service boundary" |
| F27 | The stage-1 "p95 so far" meter (desk 474–481) and stage-2 run line (desk 704, 714) compute p95 over 3–7 searches | desk | **misleading**: by nearest rank, a p95 over fewer than 20 values is the maximum. Once hard questions rerank at 112 ms, one right answer turns the meter red | SRE | In stages 1 and 2, show **"Routine searches over 160 ms: N"** in place of p95. Show p95 only on research day (20 queries) |
| F28 | 12,000 pages can't go in one prompt | new Approach page | correct: about 4.8M tokens by CR's ratio, against a 1M-token context window on every current model | CR; MO ("Context window: 1M tokens") | Say "about 4.8 million tokens; the largest prompt Claude takes is 1 million" |
| F29 | Prompt caching improves time to first token on a long, unchanging prefix | new Q14 | correct | PC ("You generally see improved time-to-first-token for long documents"); CR (> 2× latency reduction) | none |
| F30 | Lowering `max_tokens` doesn't shorten the wait for the first word | new Q14 distractor | follows from the definitions (TTFT is measured to the first token; `max_tokens` caps output length) | RL | Docs don't state it in one sentence: rationale says "caps the end of the answer" only |
| F31 | Faster tiers and streaming reduce latency | Q14 reasoning | correct | RL (choose the right model, e.g. Claude Haiku 5.5; stream responses) | Q14's stem says answers already stream, so caching is the single best first change, with no tie |

The December objective wording is quoted from `lib/glossary/claude-lessons.ts:884–930` (our paraphrase of the guide). I could not extract the guide PDF's text to check it word for word, so treat those previews as **unverified against the PDF**. The objective *names* come from `december-blueprints.ts`, which was transcribed from the guide.

All stage times (61, 112, 32 ms) and the 71% → 96% lift are this world's own fixture, not measurements anyone published. The pack must never present them as facts about rerankers or embedders.

---

## 3. What the room shows and must keep

**Way of answering.** Way 1 in the mission map: a labelled choice, three worded answers per item. It's the reference for way 1, so the answers stay buttons in the box. Don't convert it to `RoomChoices`: the answer is a decision about the item, not a place. Optional: `place` markers on the query answers (lexical bank, semantic bank, both banks), only if the labels fit at 1440×900 without covering Mei's desk.

**What the room carries of the lesson (keep all of it):**
- Drawers open on the bank that answered (`banks`, `spot`); on the new mixed slip and on "Both, merged" both banks open together and two cards drop onto the tray. A red card is held over the tray with its label: "Q-381 R1" for Q-318, "M-027 R1 live", "no revision", "all 14 pages", "wrong card".
- The stale red tab sticks out of a semantic drawer while a retired revision is live (`stale`). Keep it lit until a bin or a sound plan clears it.
- The stopwatch board: linked shows bars against the line; unlinked shows one grey bar with "?" on every row. Two changes. Rename the third bar **PACK** (F26). When a flagged question is reranked, its 205 ms bar is drawn in the neutral "allowed" colour with a small tag **"hard question · fits in p95"**, not red. Otherwise the room calls the right answer wrong (B3).
- The mat: section cards with orange header tabs, bare strips, or one whole block flagged red.
- The tray keeps the last eight answers as green, amber (slow) and red. A routine search that was reranked stays amber.

**The people's actions (already scripted in `catalog-room.ts` 308–420):** researchers walk in with a slip and wait. Nolan picks up the archive's own things (manuals, notices, readings) and cuts, bins or reads the board. Mei works at her desk while a search or trace runs. The wrong answer brought back is in group `reading`, so Nolan picks it up and no researcher walks in. Keep the room; make Nolan the speaker and label the queue chip **"Nolan · a wrong answer Ahmed brought back"** (the researcher name from the ticket's `order`), with the same speaker on the result screen. Optional: on `retire`, Mei walks to the bin, since she runs the index.

**What must survive:** the per-item consequence in the room, the stage-2 run where cards fly to the banks, the side-by-side with the old search, and the world layout D (`?work=world`, `places`). D still needs `groupsFor`, so drop "Something else" in layout A only.

---

## 4. Stage 1 design, per kind

Shared changes:
- In layout A, pass `groups: []` (keep `groupsFor(piece)` for `world`). Each kind gets exactly three `answers`.
- Box: `kind` = the box label, `headline` = the one large thing, `lines` = at most two facts, `papersLabel: "More details"`. Query slips also get a "Difficulty check" paper: **"Difficulty check: a tested signal that flags a question when its best matches are close together. About 4 in every 100 questions get flagged."** (no "exam term": the phrase isn't in the guide).
- Consequences use the answers' words ("Keyword search…", "Search by meaning…", "the rerank"), with the room's name in brackets the first time only: "(the lexical drawer)".
- The rule after a right move ends on the December guide's own words where they exist ("Exam term:"), otherwise "Also called:".
- **Meter (F27):** the stage-1 table meter shows "Routine searches over 160 ms: N" instead of "p95 so far".

### Query slips: exact number, plain words, hard question, and new: a code with a question

**Speaker:** the researcher (`arrival` → researcher name, role "Researcher"); the room walks them in.
- exact-id: **"The search is about to look up the number on my reading list. I need exactly that procedure."**
- plain: **"The search is about to run my question. I typed it the way I'd say it."**
- flagged: **"The search is about to run my question. People here say this one is hard to find."**
- mixed: **"The search is about to run what I typed. I need both answers on one screen."**

**Evidence:** box label **"What the search receives"**; headline the query in quotes; one fact: **["Hard to find?", "No"]**, or for flagged **["Hard to find?", "Yes, the difficulty check flagged it"]**. Under More details: Search limits, Stage times, Difficulty check.

**Question (all query slips):** **"Which search will find the right card?"** This is a question about the item, not about routing. Each right result then says which half of a hybrid search did the work.

**Answers.** Two sets of three, chosen by kind. Order comes from `arranged`. Details run 7–9 words.

exact-id, plain, flagged:
| Label | Detail | Route |
|---|---|---|
| Keyword search | Finds cards with exactly these words or codes. | `lexical` |
| Search by meaning | Understands what you mean, not just the letters. | `semantic` |
| Both, then a rerank | A second pass reorders what both find. Slower. | `rerank` |

mixed:
| Label | Detail | Route |
|---|---|---|
| Keyword search | Finds cards with exactly these words or codes. | `lexical` |
| Search by meaning | Understands what you mean, not just the letters. | `semantic` |
| Both, merged | Each search's best cards, in one list. | `hybrid` (new) |

The mixed set leaves out the rerank (it would also find both cards, only slower: the routine-rerank lesson again). The routine set leaves out "Both, merged". On an exact number it would also be right, which would give two right answers. The plan page then makes hybrid the standing answer.

**The new mixed kind** (concept `mixed`, unlocked on day three: `unlockOrder: [[…day one…], ["flagged", "wrong-result"], ["mixed"]]`; kind label "A code and a question together"):
- Queries (no keyword overlap with the second card, checked against the fixture): **“Q-318, and how do I lend a ledger to another office?”** (Q-318 + G-116) · **“G-116, and can a newspaper reuse an old photo?”** (G-116 + M-079).
- Right (`hybrid`): **"Keyword search caught Q-318; search by meaning caught G-116 · Register transfer. Merged, both came back in one list, in 93 ms."** Room: both banks open, two green cards.
- `lexical`: **"Keyword search found Q-318, but no card says “lend a ledger”, so the second answer never came. The researcher came to the desk."**
- `semantic`: **"Search by meaning found G-116, but for Q-318 it brought back Q-381 · Oversize map storage, a near neighbour. Half of it was wrong."** (stake)
- Rule: **"Run both searches every time and merge them: each catches what the other misses. Exam terms: hybrid search, keyword (BM25) plus embeddings, merged by rank fusion."**
- Hints: "There are two requests in this slip. Which part could each search catch?" / "Keyword search catches codes; search by meaning catches people's own words. This slip has both."
- Plan routing (`routeFromPlan`): `match: hybrid` → `hybrid` (or `rerank` when `rerank: all`); `dense` → `semantic`; `lexical` → `lexical`. `correctRoute` = `hybrid`. Pack `routes` gains `{ id: "hybrid", label: "Both, merged", hint: "Keyword and meaning, one list" }`.

**Hints (other query kinds):**
- exact-id: "Look at what the search receives. Is it words with a meaning, or a code that is either printed on a card or not?" / "Search by meaning can treat look-alike codes as near neighbours. Keyword search matches the exact characters."
- plain: "Compare the person's words with how a procedure would be titled. Would those same words be printed on the card?" / "Keyword search only finds cards that contain the words typed. Search by meaning doesn't need the wording to line up."
- flagged: "Read “Hard to find?” in the box, then open the difficulty check under More details." / "A rerank adds time to every search it touches. It pays where the first pass is unsure, and hard questions are rare."

**Rule after a right move:**
- exact-id: **"A code is either on the card or it isn't, so keyword search catches it. Exam terms: lexical retrieval (BM25), one half of hybrid search."**
- plain: **"People ask in their own words, so match the meaning. Exam terms: semantic (dense) retrieval with embeddings, the other half of hybrid search."**
- flagged: **"Hard questions are rare, and a p95 leaves room for 5 slow searches in 100. Spend them where the rerank changes the answer. Here accuracy on hard questions is the binding constraint, and latency is what it costs. Exam term: relieve the binding performance constraint."**

**Consequence rewording (pack `consequence`):**
- exact-id right: **"Keyword search (the lexical drawer) matched Q-318 exactly: Q-318 R3 · Oversize map handling. That's the half of a hybrid search that catches codes."**
- exact-id → semantic with twin: **"Search by meaning brought back Q-381 R1 · Oversize map storage for Q-318. To it the two numbers look almost the same, and the researcher got the wrong procedure."**
- exact-id → semantic without twin: F3's text.
- exact-id / plain → rerank (B1 and B2): **"Both searches found it in 93 ms. The rerank added 112 ms and changed nothing. Do this on every routine question and 95 of every 100 searches take 205 ms: the p95 line breaks."** (`slow` at pack 189 goes; the line no longer blames "both")
- plain right: **"Search by meaning (the semantic drawer) matched the idea: M-079 R5 · Reproduction permission. That's the half of a hybrid search that catches people's own words."**
- plain → lexical: "No card has the words in “…”, so keyword search found nothing. The researcher came to the desk."
- flagged right: **"Both searches found handling and storage; the rerank put Q-318 R3 · Oversize map handling first. It took 205 ms, and that's fine: about 4 in 100 questions are this hard, inside the 5 slow ones a p95 allows."**
- flagged → semantic: "Search by meaning put Q-381 R1 · Oversize map storage first. The researcher read how to store a large sheet, not how to move it."
- flagged → lexical: keep (true once F1 is fixed), with "keyword search" in place of "the lexical drawer".

### A manual back from revision

**Speaker:** Nolan. **"The Map conservation manual is back from revision, 14 pages. I'm about to put it into the search."** (template `The ${name} is back from revision, ${pages} pages. I'm about to put it into the search.`)

**Evidence:** label **"Page 1 of the manual"**; headline the first procedure's header: **"Q-318 · R3 · Map conservation: Oversize map handling"**. One fact: **["In it", "2 procedures"]** (`sections.length`). The constraint "every answer must say its revision and collection" stays in More details (Search limits) and the briefing, not on the work screen: it was the word the right answer echoed. Under More details: How the manual is laid out, Search limits.

**Question:** **"How should this manual go into the search?"** (keep)

**Answers:**
| Label | Detail | Route |
|---|---|---|
| Cut it at each procedure | One card per procedure, from its first line. | `section` |
| Cut it every 300 words | Even-sized cards, a common default. | `bare` (strip) |
| Keep it as one card | Nothing is split, so nothing loses its context. | `bare` (whole) |

**Hints:** "Look at the headline: where does each procedure start? What would a card lose if a cut fell in the middle of one?" / "An answer has to say which revision it came from (see Search limits), so every card needs that written on it."

**Rule:** **"Cut where each procedure starts and ends, and keep its header on every card. Exam term: chunking that keeps context; where there are no headers to cut on, contextual retrieval adds it back."**

**Concept note (pack 67), fade addition:** "…buries the procedure under the rest. When a document has no headers to cut on, Anthropic's answer is contextual retrieval: add a short note (usually 50–100 tokens) naming the document and section to each chunk before indexing."

**Consequences:** strip keeps pack 224, with "Cut every 300 words, a card answered…" in front. Whole uses F24's `moveText`.

### A revision notice

**Speaker:** Mei. **"Collections just retired M-027 R1, and they keep every old revision for audits. I'm about to update the search, and both are in it."**

**Evidence:** label **"Revision notice"**; headline **"M-027 R1 “Book in person.” Retired in January."** One fact: **["Current", "R2 “Use the public calendar and confirm with the desk.”"]**. Under More details: Search limits, Mei's note.

**Question:** **"What should happen to R1?"**

**Answers:**
| Label | Detail | Route |
|---|---|---|
| Take it out of the search | The archive still holds it; it can't answer. | `retire` |
| Keep both, with R2 marked current | Researchers can see which one is newer. | `section` |
| Delete it from the archive | Gone for good, so it can never answer. | `bare` (new action `delete`) |

Each answer now mentions where R1 ends up, so the words don't give the key away. The learner has to weigh Mei's "they keep every old revision for audits". "Delete" is Q-retired's distractor a and the commonest novice instinct. The rerank distractor moves to Q-retired b, where it already lives.

- Right: **"M-027 R1 is out of the search and still in the archive, in the retired drawer. Only R2 answers now."**
- Keep both: **"R2 is marked current, but nothing stops R1 answering. A researcher asked to reserve a seat and was told “Book in person.”"**
- Delete (new `moveText`): **"R1 is gone from the search, and gone from the record collections must keep. An auditor asked for it that afternoon, and Mei had to restore it from a backup."** (6 min, no stake)

**Hints:** "Both revisions are in the search. What is a researcher told while R1 can still answer?" / "Marking or ranking the new one makes the old one rarer, not impossible. And collections still need the old one."

**Rule:** **"A retired revision must be unable to answer, not just ranked lower, and it stays on record. Also called: a metadata filter on revision status."** (F19: not an exam term)

### A slow stopwatch reading

**Speaker:** Mei. **"Searches like these pushed this morning's p95 to 205 ms, over our 160 line. I'm about to dig in, and all I have is totals."**

**Evidence:** label **"This morning's stopwatch"**; headline **"p95: 205 ms"**. One fact: **["Among the slowest", "“G-116”, “Publication rights”"]**. The room's grey bar with its "?" rows carries the missing stages; no "By stage: not recorded" line (the right answer echoed it). Under More details: Search limits, Logging policy, Stage times. The piece text (pack 156) becomes **"This morning's p95 was 205 ms against the 160 ms line."**

**Question:** **"How do you find out where the time went?"** (keep)

**Answers:**
| Label | Detail | Route |
|---|---|---|
| Time each stage under one ID | Find, rerank and pack, each with its time. | `trace` (`linked`) |
| Alert when the daily average passes 160 | One number to watch, all day. | `bare` (new action `average`) |
| Log everything, word for word | The question, the pages found, the answer. | `bare` (`payloads`) |

New `moveText` for `average` on a reading: **"The daily average stayed under 160 ms, so the alert never rang, while the slowest searches kept the p95 over. And it's still one number, with no stage on it."** On any other kind, same as `total`. `payloads` keeps its text plus the logging-policy line.

**Right result (pack 217):** **"One trace ID across the stages: find 61 ms, rerank 112, pack 32. The reranker was running on routine questions, and that's what pushed the p95 over."**

**Hints:** keep (desk 202–203).

**Rule:** **"With one ID through every stage, the slow stage shows itself. Exam term: an instrumentation gap. Time each stage, and alert on the p95, not the average."**

### A wrong answer brought back (story retold)

New story, consistent with every stage: last week a new import script brought the Public services collection in, and it dropped the revision field. So R1's card reached the filter with nothing to read. Mei's note for this kind (pack 546) becomes **"Last week the Public services collection was imported again by a new script."** The notice kind keeps its own note.

**Speaker:** Nolan (chip "Nolan · a wrong answer Ahmed brought back"). **"Ahmed searched “Reserve a seat” and was told to book in person, which stopped in January. Mei's about to start on it."**

**Evidence:** label **"The answer Ahmed got"**; headline **"“Book in person.”"** One fact: **["Searched", "“Reserve a seat”"]**. Under More details: Logging policy, Mei's note, Search limits.

**Question (B6):** **"What will show why R1 answered?"**

**Answers:**
| Label | Detail | Route |
|---|---|---|
| Walk back from the answer, stage by stage | Answer, drawer, filter, cutting: where did R1 get in? | `trace` (`linked`) |
| Ask the assistant which rule it used | It wrote the answer, so it should know. | `bare` (new action `ask`) |
| Move the assistant to a bigger model | A stronger model would spot an old rule. | `bare` (new action `model`) |

- Right (pack 218): **"Walking back from “Book in person”: the drawer handed over R1's card, and the filter let it through because the card had no revision on it. Last week's import left it off. Mei pulled R1 out by hand meanwhile; the import is next."**
- `ask` (new `moveText`): **"The assistant said it followed M-027's booking rule, the text it was handed. That tells you what it read, not which stage let R1 in."** It's a real misconception: a model's account of itself is not a trace.
- `model` (new `moveText`): **"The bigger model said “Book in person” too: it answered from the R1 text it was handed. Nothing showed which stage let R1 in."** This is distractor D6 (model swap) from `exam-realism.md`.
- On any other kind, `ask` and `model`: "Nothing changed on the table. The researcher came back to the desk."
- Concept note (pack 97): "…walk back from the bad answer and see where the old one got in: here, an import that dropped the revision field the filter reads."

**Hints:** "The answer came from somewhere. Do you know yet which stage let R1 through?" / "Start from the bad answer and go back one stage at a time. The first stage that's wrong is the one to fix."

**Rule:** **"Walk back from the bad answer to the first stage that went wrong. A passage that should never have arrived points at retrieval, not the model. Exam term: isolate root causes from traces."** The result screen's second line teaches the forward check too: "To confirm a fix, send a passage you know is current forward through the same stages."

### Openers and guide copy (stale vocabulary)

- Returning line (desk 530, 538): **"Things are waiting at the table. Each time, someone tells you what's about to happen, and you decide what the search does."**
- `copy.unlock` (pack 560–563): the keys are stale and the desk never reads them. Rekey them to `flagged` ("New today: the difficulty check has started flagging the rare hard question."), `wrong-result` ("New today: a researcher has brought back an answer that's out of date.") and `mixed` ("New today: slips with a code and a question together."). Show them in the returning line on the day that `introduces` them.
- `guide.hand.talk[1]` (pack 604): **"Everything that reaches the search crosses this table first: manuals, revision notices, researchers' questions, slow readings, wrong answers. The archive holds 310 manuals, about 12,000 pages, so the search has to find the right card. You decide what it does with each."**
- `guide.hand.steps` (pack 608–611): "Someone at the table says what's about to happen." / "Read the box: the large line is what matters; More details has the rest." / "Answer the question. A hint is free." / "Read what happened, and watch the room: drawers, cards and the stopwatch."
- `goal` and line copy (pack 601, 605): "…with 95 of every 100 searches under 160 ms."

---

## 5. Stage 2 design (the index plan)

Keep the six settings, one per page, with their real names first and the room's names beside them (`settings`, logic 101–131). Add one page in front.

| Page | Plain + real term + room | Options | Example (sample) if unmet |
|---|---|---|---|
| **New: Approach** | "Does this archive need a search index at all?" · retrieval architecture · the cabinet | **Build the index** (detail: "Cut, file and search the manuals") / **Send the whole archive in a cached prompt** (detail: "No index: Claude reads everything, every time") | — |
| Chunking | "How should a manual be split?" · chunking · the cutting rule | At each procedure / Every 300 words / Every page / The whole manual | — |
| Metadata | "What should each chunk carry?" · metadata · the card header | Accession number, revision and collection / The title only | — |
| Retrieval | "How should a query find its chunks?" · retrieval · the drawers | Semantic only / Keyword only / **Hybrid: both, merged (rank fusion)** | `pieceFor("mixed", 0)` if mixed is unmet (a learner who plans after day one) |
| Reranking | "When should the reranker run?" · reranking · the reranker | On every query / On hard questions only / Never | **`sample` = the box of `pieceFor("flagged", 0)`** when `shifts.concepts.flagged` has no record. Its fact reads "Hard to find? Yes, the difficulty check flagged it"; Mei's line is prefixed "You haven't met one of these yet: " |
| Version filter | "Which revisions may answer?" · version filter · the revisions rule | Active revisions only / Every indexed revision | — |
| Tracing | "What should be recorded for each search?" · tracing · the stopwatch | The total time / Everything, word for word / Each stage under one trace ID | — |

**Approach page.** Its line: **"The archive holds 310 manuals, about 12,000 pages: about 4.8 million tokens. The largest prompt Claude takes is 1 million. For a small, stable handbook the cached prompt is the right call."** (F21, F28). Consequence of "cached prompt" on the normal-morning run: **"The archive doesn't fit in one prompt: 4.8 million tokens against 1 million. No researcher got an answer."** Every thing fails, with `planNote` "Your plan sends the whole archive in the prompt." Rule on a right pick: "Index a large corpus; put a small, stable one in a cached prompt. Exam term: select a retrieval architecture." Implementation: `Plan.approach: "index" | "prompt"`, `soundPlan.approach = "index"`, `oldPlan.approach = "index"`. `parsePlan` defaults a missing `approach` to `"index"` so saved plans (`certcity.shift.v1.archive-index-plan`) still read. `routeFromPlan`: `prompt` → `bare` for every kind.

**Reranking page lines.** The line (desk 643) becomes **"The reranker is the most accurate part of the search and the slowest: it adds 112 ms wherever it runs. The line is 95 of every 100 searches under 160 ms."** The hint (desk 212) becomes **"Add it up: finding 61 ms, packing 32, reranking 112, against 160. Hard questions are about 4 in 100. How many slow searches does a p95 leave room for?"** The option detail "at about 110 ms each" becomes "adds 112 ms to each".

**Blame mapping:** `settingOf` (desk 649–657) is correct; add `approach`. Only the words in `planNote` (logic 151–171) change: "Your plan uses keyword search only (the lexical drawer)." / "Your plan uses semantic search only (the semantic drawer)." / "Your plan reranks every query, routine ones included." / "Your plan records the total time only, so nothing showed which stage let R1 in."

**Run meter (F27):** the normal morning has 3–4 searches, one of them hard. Its result line shows **"Routine searches over 160 ms: N"**, not p95. A sound plan must not show red because the one hard question took 205 ms.

---

## 6. Stage 3 design (research day)

**Research day changes (B3):** 1 hard question among 20 queries. On 20 values the nearest-rank p95 is the 19th, so exactly one slow search fits. The new `big()` plan (pack 453–455), simulated:

```
"exact-id", "plain", "flagged", "manual", "plain", "exact-id", "latency", "plain", "notice", "exact-id",
"wrong-result", "plain", "exact-id", "exact-id", "plain", "manual", "latency", "exact-id", "plain", "wrong-result", "plain",
"exact-id", "notice", "plain", "exact-id", "exact-id", "plain", "manual", "wrong-result", "plain"
```
(9 exact-id, 10 plain, 1 flagged = 20 queries; 3 manuals, 2 readings, 2 notices, 3 wrong answers.) If the mixed kind lands, swap two `plain` for `mixed` (still 20 queries) and re-run. Expect the old search's wrong count to rise by up to two.

Measured with `rerankFlagged` removed (112 ms everywhere):

| Plan | Handled right | Wrong or retired handed out | p95 | Mei's time | Spend |
|---|---|---|---|---|---|
| Sound plan | 30 of 30 | 0 | 93 of 160 ms (the hard question took 205) | 38 of 50 min | $0.68 of $0.90 |
| Old search | 10 of 30 | 14 | 76 ms | 136 min | $0.60 |
| Rerank every query | 11 of 30 | 0 | 205 ms | 95 min | $1.25 |
| Rerank never | 29 of 30 | 1 (Q-381 for the hard question) | 93 ms | 44 min | $0.65 |

Every single change to the sound plan still fails research day (all 12 checked), so `scripts/check-catalog.cjs`'s invariants hold. Add one assert: flagged queries ≤ 5% of research-day queries.

- **Guess (new; the closest-limit guess no longer teaches anything):** **"Before it runs: your plan reranks hard questions, and each takes 205 ms. Will the day's p95 stay under 160?"** Answers: **"Yes: a few slow searches fit inside a p95"** / **"No: any search over 160 ms breaks it"** / **"No: the rerank slows every search"**. The right id comes from the result: p95 ≤ 160 → the first; `rerank: all` → the third; otherwise the second. The second is the misconception this mission exists to fix. Result text: "p95 93 ms. The hard question took 205 ms; it was 1 of 20, inside the 5 in 100 a p95 allows."
- **Run line** (`words.running`): **"The archive is open. Thirty things are coming to the search, one of them a hard question, and it runs on your plan."**
- **Headline** (keep the form): "The old search handed out 14 wrong or retired procedures today. Yours handed out none." The old line stays: "…p95 76 ms… It was faster, and wrong."
- **Briefing** (pack 584): **"Research day. Thirty things will reach the search: mostly researchers' queries, one of them hard, three manuals back from revision, two revision notices and the stopwatch's readings. 95 of every 100 searches must come in under 160 ms. Mei can give 50 minutes, and the day's budget is $0.90. The search runs on your index plan."**
- **Ending:** `day.held` stays. `day.missed` becomes "We didn't make it. Each thing that went wrong below names the setting that sent it there." Replace every "on every query" goal label (desk 809, 830, 840, 858, 887) with "p95 under 160 ms across the day's searches".

---

## 7. Exam bridge

**Audit of the 10 existing `proofQuestions`** (pack 269–390). Stem median 67 words (59–75). Options average 19.6 words and are even within each item. The correct option is strictly longest in 0 of 10. All are 4-option single-answer with plausible, mechanism-naming distractors.

| Item | Concept tag (new) · code (v1.1 → Dec) | Change |
|---|---|---|
| q-sections | manual · 3.5 → 3.5 | Reword the stem (below) |
| q-retired | notice · 3.5 → 3.5 | Keep |
| q-hybrid | **mixed** (was exact-id) · 3.6 → 3.5 | Add "(rank fusion)" after "hybrid search" in d. If mixed doesn't land, keep `exact-id` |
| q-paraphrase | plain · 3.6 → 3.5 | Keep |
| q-flagged | flagged · 3.3 → 3.3 | **Rewrite** (no 56 ms; rarity in the stem; search-scoped target) |
| q-median | **flagged** (was plain) · 3.3 → 3.3 | **Rewrite** |
| q-trace | latency · 3.4 → 3.4 | "composing the answer" → "packing the passages for Claude"; option c → "Count the tokens in each prompt handed to Claude and track the count over time, as an indicator of how long requests take." (rationale: "Tokens speak to packing and Claude's time only; slow retrieval stays invisible.") |
| q-payloads | latency · 3.4 → 3.4 | Keep |
| q-stale | wrong-result · 4.4 → 4.5 | Key c → "Walk back from the captured prompt through retrieval, the revision filter and ingestion, and find where R1 got in." (19 words, under option b's 20; the guide's backward direction) |
| q-isolate | wrong-result · 4.4 → 4.5 | Keep |

**q-sections stem:** "A museum archive indexes its procedure manuals for a Claude research assistant in fixed 300-word chunks. In 40 test questions about oversize maps, answers quoted the right steps, but in 29 of them nothing showed which revision they came from: each procedure's header, which carries its revision and collection, sat in a different chunk from its steps. Collections staff must be able to cite the revision on every answer. Which change to indexing fixes the cause?" (75 words)

**q-flagged (rewritten), correct b.**
Prompt (76 words): "The archive search must keep p95 latency under 160 ms, timed from the query to the passages handed to Claude. Finding candidates takes 61 ms, packing them for Claude 32 ms, and reranking adds 112 ms. Hard questions, which a tested difficulty signal flags, are 4% of traffic. On them, reranking lifts the right chunk into first place from 71% to 96%; on the rest it changes nothing measurable. Which design should the team trial first?"
- a "Rerank every query for consistency, and report median latency to the sponsor, since the typical search stays under the target." (20) · "Every query then takes 205 ms, so p95 fails however the median looks."
- b "Rerank only the queries the signal flags, and check answer quality and p95 separately for flagged and routine queries." (19) · "Flagged queries take 205 ms, but at 4 in 100 they fit inside the 5 slow searches a p95 allows; routine ones stay at 93 ms."
- c keep: "Remove reranking entirely to protect the latency target, and report p95 alone as the measure of the search's health." (19)
- d "Rerank every query, and win the time back by moving Claude's answers to a smaller, faster model tier." (18) · "Claude's answer is timed outside the search's 160 ms, so a faster model doesn't shorten the search."
- Explanation: "Spend the expensive stage where measurement shows it helps; a percentile target leaves room for a rare slow slice. Verify quality and tail latency on each slice."

**q-median (rewritten), concept `flagged`, correct c.**
Prompt (74 words): "A branch library runs its own search stack and switched its reranker on for every query last month. Its report to the sponsor reads: “Median latency 118 ms, well under our 160 ms target.” The target is p95 at the search's service boundary. The reranker was added for hard questions, about 4 in 100, and on routine questions it changes no answer. Researchers say most searches now feel slower. What should the report have shown?"
- a "Overall p95 across all queries, since the target is a single service-level number and one figure is easiest to track." (21) · "It shows whether the line holds, but not that routine queries pay for a rerank that only helps the hard 4%."
- b "The same median, with a note that the typical search meets the target and the complaints concern rare cases." (19) · "The target names p95; the median hides the tail."
- c "p95 at the search's boundary, overall and for hard and routine queries separately, each against the target." (17) · "The target's own percentile, plus the split that shows routine queries paying for nothing."
- d "The reranker's own processing time from its vendor dashboard, since reranking is the only stage that was changed." (18) · "One stage's time isn't the service boundary the target names."
- Explanation: "Report the percentile the requirement names, at the boundary it names, split by the slices the design treats differently."

**Five new items.** All five are tagged with the general concept **`architecture`**. `ProofQuestion.concept` accepts any string, and `proofFor` ranks unknown concepts at priority 6, after today's skills. Stems run 62–75 words, options 17–23, and the correct option is never strictly longest.

- **Q11 `archive-index-q-small-corpus`**, objective `3.5`, correct **a**.
  Prompt: "A county records office wants a Claude assistant that answers staff questions from its procedures handbook. The handbook is about 100 pages, roughly 40,000 tokens, changes twice a year, and gets around 300 questions a working day. A vendor proposes chunking it, embedding the chunks in a vector database and adding a reranker. The office wants accurate answers with the least to build and run. Which design fits best?"
  a "Put the whole handbook in the prompt and mark it for prompt caching, so repeated questions reuse the cached prefix." (19) · "Under about 200,000 tokens the whole corpus fits; caching makes the repeated prefix cheap and fast."
  b "Chunk it at each procedure with metadata, index it for hybrid search, and rerank only the questions a signal flags as hard." (22) · "A sound pipeline, but for 100 pages it adds cost and moving parts with no gain over the full text."
  c "Fine-tune a model on the handbook's text so the procedures are built into it and no retrieval step is needed at all." (22) · "Costly to redo twice a year, with no way to cite the current text."
  d "Index it for semantic search only, since a short handbook has few exact identifiers that keyword matching would help with." (20) · "It keeps the pipeline and still loses exact lookups."
  Explanation: "Match the architecture to the corpus: a small, stable corpus goes into a cached prompt; retrieval pays when the corpus is too large to send."

- **Q12 `archive-index-q-contextual`**, objective `3.5`, correct **c**.
  Prompt: "An archive's search embeds 400-word chunks of its policy manuals. Many chunks say things like “Staff must approve this within five days” without naming the policy, and 31 of 200 test questions fail to find the right chunk in the top 20. The manuals have no consistent headers to cut on, and the team cannot rewrite them. Which change most directly addresses why these chunks are missed?"
  a "Double the chunk size to 800 words, so more of each policy's surrounding text lands inside every chunk that comes back." (21) · "Bigger chunks dilute the match and still often omit the policy name."
  b "Retrieve the top 100 chunks instead of the top 20, and pass them all to Claude so the right passage is in there somewhere." (24) · "More to read, and the missed chunks still score low."
  c "Before indexing, add a short generated note to each chunk naming its document and section, for both embeddings and keyword search." (21) · "The chunk now carries the context it lost when it was cut."
  d "Add a system prompt line telling Claude to say which policy a passage belongs to whenever the passage itself does not name it." (23) · "Claude can't recover context the chunk never contained."
  Explanation: "When chunks lose their context, put it back before indexing (contextual retrieval) rather than asking the model to guess it later." (Contextualized chunk embeddings, EMB, are another valid route; no option argues against them.)

- **Q13 `archive-index-q-live-data`**, objective `3.6` (Dec 3.5), correct **d**.
  Prompt: "Researchers now also ask the archive assistant whether a reading-room seat is free on a given day. Bookings live in the booking system's database and change every few minutes. The team's plan is to export bookings nightly into the same search index as the procedures, so one retrieval path serves every question. Answers about seats must be right at the moment they are given. Which design should the team choose?"
  a "Export the bookings into the index every hour instead of nightly, so seat answers are never more than an hour out of date." (23) · "An hour-old seat is still a wrong answer."
  b "Put the day's full booking table in the system prompt each morning and cache it, so every seat question is answered instantly." (22) · "Stale by mid-morning, and each refresh invalidates the cached prefix."
  c "Index the bookings with keyword search only, because dates and seat numbers are exact identifiers that lexical matching handles best." (20) · "The right matcher for identifiers, on data that is already out of date."
  d "Give Claude a read-only tool that queries the booking system when a seat question arrives, and keep the index for procedures." (21) · "Live, structured data is read where it lives, at the moment it is asked."
  Explanation: "Index stable documents; query live, structured data through a tool when it is asked."

- **Q14 `archive-index-q-binding`** (December 3.3 core: latency binds), objective `3.3`, correct **d**.
  Prompt (72 words): "A county archive's Claude assistant answers 96% of a 200-question test set correctly, above its 92% target. Its other target, p95 time to the first word of an answer under 2 seconds, is failing at 3.4 seconds. Every request sends the same 30,000-token block of instructions and collection guides before the researcher's question and passages, and answers already stream. Which change should the team make first?"
  a "Add a reranker over the retrieved passages, so the assistant's answers improve further before any latency work begins." (18) · "Accuracy already clears its target; latency is the constraint that binds, and a reranker adds to it."
  b "Lower `max_tokens` so every answer is cut shorter, since shorter answers finish sooner and reach researchers faster." (17) · "A cap shortens the end of the answer, not the wait for its first word."
  c "Retrieve 40 passages instead of 20 per question, so the assistant rarely has to answer from incomplete evidence." (18) · "More input to process makes the first word later, for no accuracy the team needs."
  d "Mark the unchanging 30,000-token block for prompt caching, then re-check both targets on the test set." (16) · "The repeated prefix is processed once and reused, which cuts time to the first word."
  Explanation: "Read which constraint binds from the data. Here accuracy is met and latency fails, so pick the change that moves latency most at least cost to accuracy: caching the repeated prefix." (PC, CR, RL)

- **Q15 `archive-index-q-leading-signal`** (December 3.4 core), objective `3.4`, correct **a**.
  Prompt (62 words): "Last week a new import script reloaded the archive's Public services collection and silently left the revision field off every chunk. The active-revisions filter had nothing to read, so retired procedures answered for six days until a researcher complained. Search error rates and latency were normal the whole time. Which signal, instrumented now, would have changed before any researcher noticed?"
  a "On each ingestion run, count chunks that arrive without a revision field, and alert when the count is above zero." (20) · "It changes the moment the import breaks, at the stage where the fault occurs."
  b "Alert when the search's error rate rises above 1% of requests, since a broken import should cause failures downstream." (19) · "Nothing failed: chunks without a revision were indexed and served normally."
  c "Alert when mean search latency moves more than 20% from last week's level, so any change to the index is caught." (20) · "Missing metadata doesn't change speed, and a mean hides the tail anyway."
  d "Log every query and the passages it retrieved, word for word, so reviewers can spot retired text being served." (19) · "It breaks the logging policy and finds the fault only after someone reads the logs."
  Explanation: "Ask what would have changed before users noticed, and instrument that signal where it occurs, with an alert on it, not only on errors."

**Key letters after the changes:** 15 items: a 3, b 4, c 4, d 4.

**Exam order, recomputed** from `proofFor` (`lib/shifts/engine.ts:166–176`: missed concept 0, introduced 2, today's 4, general 6, other 8; +20 once answered; ties alphabetical by id; `proofPerDay: 3`), on a clean run:
- Day 1 (introduces exact-id, plain, manual, notice, latency): q-paraphrase, q-payloads, q-retired.
- Day 2 (introduces flagged, wrong-result): q-flagged, q-isolate, q-median. The rerank/p95 items now arrive on the day the learner first meets a hard question.
- Day 3 (introduces mixed): q-hybrid, then two of today's unanswered (q-sections, q-stale or q-trace, by today's tickets).
- Day 4: any of q-sections / q-stale / q-trace still unanswered (priority 4 if its kind is on the table, else 8), then the general items: q-binding, q-contextual.
- Day 5: q-leading-signal, q-live-data, q-small-corpus.

All 15 are seen by day 5. A missed plain-words slip now gets q-paraphrase first (plain has one item). No December-gap item comes before the skill it builds on.

Not possible with the current engine: "choose two" items (`ProofQuestion.correct` is one key). Don't build it for this desk.

---

## 8. Implementation notes

**Files to touch:**
- `lib/missions/packs/archive-index.ts`:
  - `Concept` adds `"mixed"`; `Route` adds `"hybrid"`; `routes` adds hybrid; `correctRoute`, `replacedRoute` (`mixed` → `semantic`), `consequence` cases for mixed; `pieceFor("mixed")` with the two queries; `kindLabels`, `headings`, `cardLines`, `concepts`, `unlockOrder` (third group), `rules.kinds` entry with sample.
  - `timing`: delete `rerankFlagged`; Stage times paper text (543): "Finding cards: 44 ms with one search, 61 with both. Reranking: 112 ms. Packing (putting the passages and their headers into Claude's prompt): 32 ms. Times are this archive's own measurements."
  - Q-318 body (22), plain query 3 (118), latency piece text (156), remove `slow` (189).
  - Consequence texts (213–259) per §4; concept notes for flagged (87: "…On every query it costs 112 ms, and 95 of every 100 searches would cross the 160."), manual and wrong-result (67, 97).
  - Mei's note per kind (546–547).
  - `limitsPaper` (515) per F26, plus the archive size and "every answer must say which revision and collection it came from".
  - Briefing, goals and lines (584, 601, 605, 630, 633); `copy.unlock`; `guide.hand.talk/steps`; `day.missed`.
  - `big()` research day plan (453–455) per §6.
  - Proof questions: q-sections stem, q-flagged, q-median (retag `flagged`), q-trace, q-stale key, q-hybrid (retag `mixed`, "(rank fusion)"); add Q11–Q15 tagged `architecture`.
- `lib/missions/archive-index.ts`:
  - Actions: `{ id: "average", verb: "trace", route: "bare", … }`, `{ id: "model", verb: "trace", route: "bare", … }`, `{ id: "ask", verb: "trace", route: "bare", … }`, `{ id: "delete", verb: "index", route: "bare", … }`, `{ id: "hybrid", verb: "query", route: "hybrid", label: "Both, merged", detail: "Each search's best cards, in one list" }`.
  - `moveText` cases for `average`, `model`, `ask`, `delete`, `whole`. `moveText` returns early for any non-trace verb today, so the `whole` and `delete` cases must go before that guard.
  - `watchOf`: rerank is always `timing.rerank`; `hybrid` route → both, no rerank (93 ms).
  - `fateOf`/`spotOf`/`cardLabel` for mixed (`hybrid` right; `lexical` → "nothing" with label "half missing"; `semantic` → "twin"); exact-id without twin → label "wrong card".
  - `Plan.approach` and the Approach setting; `parsePlan` default; `routeFromPlan` for `approach` and `mixed`; `planNote` wording.
  - `linked` detail (36): "find, rerank and pack". Remove "What most modern search uses" (33) and "the usual default" (28).
- `components/catalog-desk.tsx`:
  - `lineFor`/`speakerOf` (160–185): new lines; wrong answer spoken by Nolan, chip label per §3.
  - A desk-local `evidenceOf(piece)` building `model.item` (label, headline, ≤2 facts, `papersLabel: "More details"`, plus the Difficulty check paper), replacing the `card.lines` passthrough (499–502).
  - `decisionOf` (253–261); `answerMoves` (269–299) per §4: three answers per kind, the mixed set separate.
  - `groups: layout === "world" ? groupsFor(piece) : []` (504).
  - `hintsFor`, `rightRule`, `settingLines.rerank`, `settingHints.rerank`.
  - `sample` on the reranking page (flagged unmet) and retrieval page (mixed unmet).
  - Meters (474–481, 704–714): "Routine searches over 160 ms" in stages 1–2 (F27).
  - Stage 3 guess (808–829) per §6; goal labels (809, 830, 840, 858, 887).
  - The returning line (530, 538).
- `lib/scene/catalog-room.ts`: rename the third board bar to PACK; draw a reranked flagged bar in the "allowed" colour with the tag "hard question · fits in p95"; open both banks and drop two cards on a `hybrid` route. Optional: Mei walks to the bin on `retire`.
- `lib/claude/curriculum/city-guide.ts:31`: drop `"2.2"`.
- `scripts/check-catalog.cjs`: it asserts every hand action is offered on every thing, which the per-kind answer sets now contradict for layout A. Keep the assertion over `actionsFor` (layout D still offers every move) and add one over the layout-A answer sets: three per kind, exactly one right. Add: flagged ≤ 5% of research-day queries; the sound plan's p95 ≤ 160 with the hard question at 205; `approach: "prompt"` fails research day. Re-run.

**Shared kit:** nothing new is required. `WorkModel.item.papersLabel`, `answers`, `PlanSetting.sample` and `DayWords.running` all exist. Prefer a desk-local `evidenceOf` over porting to `HandStory`: this desk also serves layout D and the comparison layouts, and porting would be a redesign.

**Risks:**
- The mixed kind is the largest change (a concept, a route, room behaviour, a research-day swap). It can ship after the rest; until it does, keep q-hybrid tagged `exact-id`. The stage-1 result lines ("that's the half of a hybrid search…") already stop the routing lesson.
- Changing Q-318's body changes what every Q-318 result quotes. Only the title appears in results, so the risk is low.
- The research-day change moves the stage-3 headline numbers (16 → 14 wrong for the old search; p95 149 → 93). Grep the copy for "16" and "149".
- Saved plans: `approach` is new; `parsePlan` must default it, or every saved plan is rejected.
- p95 on a small sample: anywhere else in the desk that prints `p95Of` over fewer than 20 searches must change too (F27).
- The "Hard to find?" fact makes "flagged" visible from the box. That's intended: the signal is the evidence.

**Word-count targets** (counted from the person's name down, top row excluded; no scroll at 1440×900):
| Screen | Target | Estimate with the copy above |
|---|---|---|
| Stage 1 arrival (TalkIntro) | ≤120 | ~105 |
| Stage 1 work, query slip (any of four) | ≤110 | ~80 |
| Stage 1 work, manual / notice / reading / wrong answer | ≤110 | 85–100 |
| Stage 1 result (Review) | ≤90 | 55–85 (flagged right is the longest: trim the rule's exam clause to one line if over) |
| Stage 2 Approach page | ≤110 | ~75 |
| Stage 2 setting page | ≤110 | 85–105 (reranking with sample ~110: trim Mei's line if over) |
| Stage 2 run result | ≤110 | ~70 + issues |
| Stage 3 before (guess) | ≤110 | ~100 |
| Stage 3 done | ≤120 | ~105 |

---

## 9. Revision 3 (2026-11-29): what the finishing pass built, and where it departs from the spec

Most of sections 2 to 7 were already in the source when this pass began (Approach page, F1 to F31 copy, the five new exam items, the crosswalk, PACK and the hard-question tag on the board). This pass added the rest:

- **The mixed kind** (concept `mixed`, day three, "A code and a question together"): three queries (Q-318 + G-116, G-116 + M-079, M-079 + G-116), none sharing a word with its second card. Right route `hybrid`; consequences, notes, hints, rule, clue, sample on the Retrieval page, plan routing, room labels ("Q-318 R3 + G-116 R3", "half missing"). Research day swaps two `plain` for `mixed` (still 20 queries, 1 hard). q-hybrid is retagged `mixed`.
- **The room:** on a two-part slip that both searches answer, a card comes back from each bank (`CatalogScene.latest.pair`); the watch line says so.
- **Measured research day now:** sound plan 30 of 30, 0 handed out, p95 93 ms, 36 of 50 min, $0.71 of $0.90. Old search 8 of 30, 16 wrong or retired handed out, p95 76 ms, 150 min. Rerank every query: 11 of 30, p95 205 ms. Rerank never: 29 of 30, 1 handed out. All 12 single changes still fail.

Deviations, and why:
1. **Seven routes, not eight.** `scripts/check-missions.cjs` caps a pack at 7 routes. `trace` is folded into `section`, which now means "handled with its labels on" (a card with its header, or a search with each stage timed under one ID), against `bare`, "left without them". The talk layout never shows route labels; only the old panels do. Moves that would now collide (cutting a reading, timing a manual) route to `bare` and say what they did through `moveText`. Research-day staff time moves from 38 to 36 minutes because traced readings now cost the `section` rate (4 minutes).
2. **"Both, merged" is sometimes offered on a flagged question, where it is wrong.** With the brief's sets, "pick Both, merged when it's offered" scored 100%. Now half the flagged variants ask search by meaning / both merged / both then a rerank (merging keeps search by meaning's close call: Q-381 first), and half the mixed variants offer the rerank instead of search by meaning. "Both, merged" is right on 12 of the 18 slips that offer it. World layout D offers it on mixed and flagged slips only, so it is never a second right answer.
3. **One question for every slip:** "Which search will find what this slip asks for?" (not "…the right card?"), since a mixed slip asks for two.
4. **Answer words re-cut** so the right answer is never the longest or shortest by label or by label and detail together (the manual and wrong-answer sets failed this). Mei's notice line no longer says "update the search", which echoed the right answer.
5. Mei's arrival interview (`mission-experiences.ts`) said R1 was "retired but never taken out", against the import-fault story; it now says R1 "still answers from one collection, though it was retired in January."
6. New glossary entries: hybrid search, rank fusion, BM25, embeddings, contextual retrieval (EMB: Anthropic offers no embedding model; CR: 50–100 token context notes).

## 10. Revision 4 (2026-12-05): played in the browser, fixes

Played all three stages at 1440×900 (two days by hand, one practice day, exam questions, every plan page, a failing and a sound normal morning, research day) and stages 1–2 at phone size. Fixed:
- **Same thing twice in a day.** Two Map conservation manuals came back to back. `tickets()` now steps to the next variant when a kind repeats (manual, notice accession, code, query or slip text).
- **Watch lines pointed at the wrong place.** A manual or notice said "the card landing on the tray" (nothing lands there); they now point at the mat and drawers. A kept notice and a wrong-answer miss point at the red tab; the right walk-back points at the board.
- **Red tab after "Delete it".** A deleted revision can't answer, so the stale tab no longer lights for it.
- **Result screens repeated themselves.** Routine-rerank misses said "adds 112 ms and changes nothing" twice; plain and mixed notes re-quoted the query a third time; rules after a right move trimmed to one or two sentences plus the exam term (the "send a passage forward" clause is gone from the wrong-answer rule).
- **Copy:** "Some of today's went wrong" → "Some of today's things…"; "Check your index plan would…" → "Check that your index plan handles…"; "its header was on the card before" → "the cut left its header on the card before it"; "told “Book in person.”, retired in…" punctuation; "like the last one" dropped from a manual line (wrong on a practice day); "Next: Nolan" vs "Next: Nolan Price" made one name.
- **Research day:** Nolan's opener cut to two sentences; the old-search line no longer repeats the headline's count; the held note is one sentence.
- **Plan pages:** shorter Mei lines (chunking, retrieval, reranking) and option details, so retrieval and reranking no longer scroll on a phone. Room: on a plan page the person whose part of the room it is goes there (Nolan to the cabinet or the mat, Mei to the board or the bin), so they are in view and working the setting instead of hidden behind the box.

Measured after the fixes (1440×900, words from the speaker down, top row excluded; no box or page scroll anywhere on desktop): stage-1 work 93–110 (notice 122–125), stage-1 results 129–154, plan pages 89–118 (the step row adds about 9), normal-morning result 48–80, research day before 143, done 135.

Still open (shared kit, not this desk): the TalkWork review keeps the speaker line and the evidence box above the result, so results sit 130–150 words against the 90 target; on a phone the 4-option Chunking page scrolls inside the box by about 40 px.

## 11. Revision 5 (2026-12-06): two cold critiques

Built:
- **The usual move is wrong somewhere in every table and reading kind.** Manuals: a 4-page reading-room handbook with no headers (right: add a context note to each piece, route `bare`). Notices: two revisions still in force somewhere (M-079 R4 at the branch libraries, G-116 R2 between branches); right is keep both, each marked with what it covers (route `section`, its own rules kind `scoped` so check-missions' one-route-per-kind rule holds). Readings: half already carry a trace ID, so the missing piece is a p95 alert. Wrong answers: three causes (import, filter, prompt), each with its own trace facts and stage answer. `check-catalog` now asserts each of these kinds has a variant where the usual move is wrong.
- **Manuals sized to their sections** (14/6, 22/9, 9/4, 4/3 pages/procedures), checked by `check-catalog`.
- **Mei's proposals vary** and her notice line is neutral, so her words no longer give the answer away.
- **Sums shown, not only stated:** stage paper 93/205 ms, difficulty lift 96 vs 71, rerank miss "(finding 61 + packing 32)", trace paper per cause.
- **Words mapped before work:** briefing says what a card and a slip are; "(that's the p95)"; the day brief says what the other ten things are.
- **End of day says what was missed** ("Missed: reranked a routine slip; …").
- **Exam items:** six rewritten off the room's surface (payments runbooks, symptoms, cloud support, …), median/trimmed-mean distractors fixed, small-corpus rationale cites the 1M window, a new choose-two item on withdrawn versions.
- **Room:** the result label is held over the place the move landed (drawers, bin, board) while the person is at the counter; table items now show it when right too (the watch line points at it).

Not done: an 8-in-100 flagged counter-variant (needs a second right route for `flagged`, blocked by the one-route-per-kind rule); counters for exact-id and mixed (the code-vs-words distinction is the lesson itself); an agentic-search Approach option and a live-data kind (scope).

## Shared edits

- `scripts/check-missions.cjs` requires every item of a rules kind to share one right route; a flagged slip where hybrid is right would need that relaxed (or a new kind, which the 10-kind cap leaves room for only once).
- TalkPlan has no "start from how it runs today" pre-fill on a replay; the plan opens on the saved choices.
- The debrief CTA, guide-version label and the skill tag above the options live in the shared talk kit.

Earlier: none needed. `city-guide.ts` already lists this mission as `3.3, 3.4, 3.5, 4.5` (2.2 removed in batch 0). If the route cap in `check-missions.cjs` is ever raised to 8, `trace` could be split back out of `section`; nothing else depends on it.
