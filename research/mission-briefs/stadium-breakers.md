# Conversion brief: stadium-breakers ("Repair the game-day fallback policy")

Pack `lib/missions/packs/stadium-breakers.ts` · logic `lib/missions/stadium-breakers.ts` · desk `components/breaker-panel-desk.tsx` · room `lib/scene/breakers-room.ts` (registered as `breakers: buildBreakersRoom` in `lib/scene/mission-rooms.ts:98`, not through `keyed`, so it already receives `residents` as a fourth argument it currently ignores) · check script `scripts/check-breakers.cjs` · mission id `stadium-fallbacks` · track `developer-professional` (CCDV-P) · Busch Stadium, guest services control room · people Alex Rivera (guest services coordinator) and Dev Okafor (platform on-call engineer). This is the track's **first mission** (`lib/claude/tracks/developer-professional.ts:24`), so it is where a CCDV-P candidate decides whether CertCity is worth their time.

Prepared 2026-11-29 from a read of the pack, logic, desk, room and check script, the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`), the shared kit in `components/missions/`, `research/mission-map.md`, `research/cutting-table-evaluation.md`, `research/exam-realism.md` and `research/ccdv-p-exam-guide.md`. Today's numbers come from running the pack's own logic in Node. The numbers for the converted design come from a scratch model of this brief's effect table (section 8, "Calls table") and game-two plan (section 6); re-run them in `scripts/check-breakers.cjs` after implementing. Nothing was checked in the browser.

### Revision 2 (same day): what changed after review

- **The work screen no longer echoes the answer.** The plain "What it means" rows now describe the situation, never the remedy (429: over our limit for the moment; 500: a fault on Anthropic's side; 529: requests coming back overloaded; 400: the API rejected the request itself; refusal: Sonnet declined to answer). The 10 MB image limit moved under More details.
- **The meter is a call budget, not a shared rate limit.** Rate limits are per model, so a Haiku call never draws on Sonnet's limit. The 1.5 agreement with ticketing is now a game-day call budget ("our part: 1.5 model calls per fan question, on any model"). Every consequence that said our retries gave ticketing 429s now says the calls came out of ticketing's part of the budget (fact rows 3-5, 38, 39).
- **The breaker costs its one call.** Tripping it on a streak item sends *this* question to the backup next: one extra call. In a run, questions that arrive while the breaker is open start on the backup and cost no extra call.
- **Game two is rebuilt so the breaker is honest.** The overload ends after innings 1-5, a probe closes the breaker, and the seventh-inning stretch's ramp-limit 429s land on a recovered Sonnet. There are no 529 streak items after the probe.
- **The retry budget is real in game two.** Budget-spent items are no longer pre-labelled. A 429 or 500 becomes budget-spent only once the wiring has used that inning's extra calls, so a wasteful panel meets it sooner.
- **Two new routes give two items a real decision.** `shrink` ("Shrink the photo, then send it once") is the right 400 answer. It joins raise and compact under one rule: when the request is the problem, change the request. `backup` ("Send it to the backup model once") is the docs-sanctioned move that makes the declined item a judgment, not a word match. `labelOf(kind, route)` words every result.
- **Exam bridge.** Item B gets a policy sentence and a fair rationale for d. New item C covers cross-platform parity. Item A is retagged to 2.2. The q-500, q-context, q-tenants and q-storm rationales are corrected.
- **Rejected critique:** see the end of section 2.

---

## 1. Value verdict: **ok** (strong after conversion)

### What it trains

CCDV-P has one guide (v1.0, November 2026) and no December 7 revision (`lib/claude/december-blueprints.ts:9` leaves `developer-professional` out of `UpdatedTrack`), so the crosswalk is the identity. Do **not** pass `december` in `SkillCopy`. Objective names are the guide's (`lib/claude/tracks/developer-professional.ts:31-32`).

| Pack code | Guide code (v1.0, the only one) | Guide objective name | Kinds in this mission (after conversion) |
|---|---|---|---|
| 2.1 | 2.1 | Reliability Engineering for Claude Services | rate-limit, server-error, **overload-once (new)**, overload, bad-request, cut-off, declined, long-thread |
| 2.2 | 2.2 | Scale and Throughput Management | budget-spent |

Domain 2 is 20% of the exam (12 of 60 scored items, `developerProfessionalScores`), and 2.1 and 2.2 are two of its four skill statements. The guide's own sample question 1 (`research/ccdv-p-exam-guide.md` §5: one retry path for rate limits, max-length stops and declines; key "branch on the stop condition") **is this mission's premise**, so it is squarely on-blueprint. The wording of 2.1 ("distinguish rate limits from safety refusals from context-window stops while respecting per-platform feature parity") reads like the mission's list of circuits.

Strands covered: 2.1 retry and backoff, circuit breakers (open, probe, close), graceful degradation, cross-model fallback (and when it isn't the answer), classification by error and stop reason. Cross-platform fallback and per-platform feature parity now have one proof item (C). 2.2: the retry budget, in play. Queueing, batch pipelines, multi-tenant quotas, the binding constraint and the spend cap appear in proof questions (`q-tenants`, `q-binding`, item A).

### What a learner gets that a practice question does not

- **One question, many failures, and the same tempting answer on every one.** Every item offers "Try again shortly, then the backup model". That is the deployed policy and the exam's favourite distractor ("more retries", `exam-realism.md` §2). On some items it is right (a 500, a single 529), so "never retry" fails too. That is the judgment the exam tests, practised 30 times.
- **A meter you can feel.** The dial shows model calls per question against the 1.5 line agreed with ticketing. A retry on the wrong circuit swings the needle and spins the TICKETING beacon. "A retry storm multiplies calls" becomes something you watched happen. So does "the breaker moves the load off the failing model" (one call per question instead of six).
- **A game with nobody at the panel** (scratch model of this brief). In Sunday's game two, the deployed policy handles **1 of 29** failed questions right and makes **159 model calls for 34 questions (4.7 each)**. It cuts 3 answers off mid-sentence, sends 3 declined questions to another model and shows 1 error page. The sound panel handles **29 of 29** with **49 calls (1.44 each)** and uses 9 of 12 safety-desk minutes. Its retry budget turns away the last 3 stretch failures with the busy reply. Saturday's normal inning: the deployed policy makes 55 calls for 18 questions (3.06, "almost three calls per question", as `copy.first` says), with 1 error page and 3 cut-offs. The sound panel makes 26 calls (1.44).

### What is missing or weak (today)

1. **The refusal lesson is wrong against current docs.** The concept note (`packs/stadium-breakers.ts:96`) says asking the backup model "gets the same no and looks like shopping for a yes", and two results say the backup declined again (`:292`, `:296`). The docs say the opposite: "You can usually still get an answer by sending the same request to another Claude model". They also say Sonnet 5.5's server-side fallback leaves `bio`, `reasoning_extraction` and `general_harms` standing (rows 14-15, 40-41). **Change:** the right move for these fans stays the safety desk, for an accurate reason. The decline is in `general_harms`, for which Anthropic recommends no fallback ("the refusal stands"). Benign questions can trigger that category too, and the venue's rule is that a person decides. Offering "Send it to the backup model once" as a real alternative makes the reason the lesson.
2. **The context-window kind teaches the wrong failure** (row 21). Input that doesn't fit is a 400 "prompt is too long". `model_context_window_exceeded` is a response that filled the window and is truncated. **Change:** the fan sees a cut-off answer (`saw: "cut"`). The item pairs with `max_tokens`: both are answers that stopped partway, told apart only by why.
3. **"Raise max_tokens leaves less room for the thread" is wrong** (`:307`, `q-context` option d). On Claude 4.5 and newer, input plus `max_tokens` over the window is accepted.
4. **The meter models ticketing wrongly** (rows 3-5, 38-39). It treats every call, Haiku's included, as eating a rate limit shared with ticketing, and says our retries caused ticketing's 429s. **Change:** a call budget agreed with ticketing.
5. **The meter punishes right play by hand.** By hand the desk counts only failed questions (`breaker-panel-desk.tsx:199`, `:237`, `:173`). **Fix:** section 4, "Shared shape".
6. **Stage 1 is a lookup in a seven-switch vocabulary.** All seven switches on every item, and the lit lamp and card heading name the circuit ("came back on the retry budget circuit", pack `:578`). Today's work screen is about 300 words on day one against a 110 target.
7. **The 529 decision is never a decision.** Every overload card by hand says 3-6 in a row. **Change: add kind `overload-once`** (section 4.3).
8. **The retry budget gives itself away** (it lights its own breaker and its card says "retry budget"), and in game two it is pre-labelled whatever the wiring spent. **Change:** by hand it looks exactly like its 429 or 500. In game two it is decided by the calls the wiring really spent (section 6).
9. **Two jargon layers, none faded**, and characters never speak per item.
10. **The 400 has no real decision.** "Busy reply" is right today, and nothing is busy. **Change:** new route `shrink`.
11. **Content defects.** `G-308` is a copy of `G-107`. The declined/busy text mentions "screening" also for `G-204` (a lighter). The retry hint ("1 s, then 2 s, then claude-haiku-5-5") disagrees with every result ("four more times"). "Ticketing's scanners got 429s": scanners don't call Claude.
12. **Stage 2 is one form of 49 chips plus 7 more; stage 3 is watched, and its 529 streak runs to the last out**, which contradicts its own breaker (section 6).

Premise and objectives are on-blueprint and worth keeping. No kind is cut; one is added.

---

## 2. Fact check

Verdicts against official docs, fetched 2026-11-29. "Scenario" marks a fictional fact about the stadium, which is fine as long as it isn't worded as a fact about Claude. "General practice" marks an engineering pattern the Anthropic docs don't define (circuit breakers, retry budgets); those should not be presented as Claude API features.

| # | Claim | Where | Verdict | Source | Corrected wording |
|---|---|---|---|---|---|
| 1 | `claude-sonnet-5-5` primary, `claude-haiku-5-5` backup, `claude-opus-5-5` in a proof question | pack `:23-24`, `:401` | correct | https://platform.claude.com/docs/en/about-claude/models/overview | Keep. |
| 2 | 429 `rate_limit_error`; the response says how long to wait (`retry-after`) | pack `:59`, `:71`, `:174`; logic `:19` | correct, with a caveat | https://platform.claude.com/docs/en/api/rate-limits ("When the response has a `retry-after` header, wait that many seconds before retrying"; header row: "Earlier retries might fail. Not every 429 carries it; the spend-cap 429 never does") | Note: "Most 429s say when to come back." |
| 3 | "Anything we send sooner gets another 429 and **eats the limit** we share with ticketing" | pack `:71` | unverified (the docs say early retries "might fail"; they don't say requests rejected with a 429 consume the limit) | rate-limits page above | "A try before then is likely turned away again, and every try is a call out of our budget." Harm is counted as calls *we made* against the agreed budget (scenario), never as an API mechanism. |
| 4 | The assistant "shares one rate limit with ticketing" | pack `:3-4`, `:560`, `:642` | scenario; re-scoped | rate-limits page ("Limits are set at the organization level"; limits are "for each model class") | Two separate facts, both in the operations note. (a) Ticketing's sales assistant also runs on claude-sonnet-5-5 in our organization, so its traffic shares that limit and can be behind our 429s. (b) For game day we agreed a call budget with ticketing: our assistant averages at most 1.5 model calls per fan question, on any model. The dial and beacon measure (b) only. |
| 5 | Moving new questions to the backup model on a 429 "went straight back out into another 429" | pack `:232` | wrong (Haiku 5.5 has its own rate-limit row) | rate-limits page (each row "has its own RPM, ITPM, and OTPM limits"; Claude Haiku 5.5 is its own row) | "Every new question went to the backup model over a limit that cleared in 12 seconds. Fans got the smaller model's answers until Dev closed it by hand." (`saw: "answer"`, 5 minutes) |
| 6 | 500 `api_error` is "the API having a bad moment, and the next try usually works" | pack `:76`; logic `:20` | correct | https://platform.claude.com/docs/en/api/errors ("An unexpected error has occurred internal to Anthropic's systems. Retry only if the response's `x-should-retry` header isn't `false`") | Evidence shows `x-should-retry: true`; the plain row says "A fault on Anthropic's side, not ours". |
| 7 | "A 500 has no retry-after" / "A 529 has no retry-after" | pack `:241`, `:255`; `q-500` c rationale | unverified (the SDK waits for `retry-after` "if the response has" one, for any retried status; the docs never say 5xx lacks it) | errors page, Retries | Not offered in stage 1 any more. Old panel: "The question waited, went back to the same failing model and failed again." `q-500` c rationale: "A 500's own signal is x-should-retry; waiting on a header that may not come stalls the guest." |
| 8 | The SDKs already retry: two retries by default, waiting for `retry-after` when present, otherwise exponential backoff of 0.5 to 8 s; 408, 409, 429 and 500+ are retried; `max_retries` 0 turns retries off | not in the mission yet | correct | errors page ("By default, the SDK retries a failed request up to two times"; "If the response has a `retry-after` header, the SDK waits as long as the header says. Otherwise, it uses exponential backoff from 0.5 to 8 seconds"; "A value of `0` turns retries off") | Operations note: "Our wrapper turns the SDK's own retries off (max_retries 0), so every failure lands on this panel." The 429 concept note says the SDK honours retry-after on its own retries. |
| 9 | 529 `overloaded_error`: "The model is overloaded; **other models can still answer**" | logic `:21`; pack `:81`, `:583` | first half too strong; second half unverified as an API fact | errors page ("529 - `overloaded_error`: The API is temporarily overloaded"; "can occur when the API experiences high traffic across all users") | Plain row: "Sonnet's requests are coming back overloaded." Dev's platform-status paper ("claude-haiku-5-5 is answering normally") is the scenario fact that makes the breaker work. |
| 10 | "One 529 is a blip. Three in a row is an outage. Trip the breaker" | pack `:81`; logic `:69` | general practice (circuit breaker), consistent with guide 2.1 | CCDV-P guide 2.1 ("circuit breakers, graceful degradation, and cross-model ... fallbacks"), `research/ccdv-p-exam-guide.md` | Keep. The `overload-once` kind tests both halves. Exam term "circuit breaker". Probe-then-close is in `q-breaker`'s explanation already ("until probes show recovery"). |
| 11 | 400 `invalid_request_error`: "the request itself is wrong"; a 31 MB photo "is over the limit every time" | pack `:86`, `:143-144`; logic `:22` | 31 MB: correct (per-image 10 MB base64 on the Claude API; the whole request limit is 128 MB, so a 400, not a 413). "The request itself is wrong": **too absolute** (a 400 also comes back at a spend limit you set) | errors page ("There's an issue with the format or content of your request"; "The API also returns a 400 when usage reaches an organization or workspace spend limit you set"; 413 above 128 MB); https://platform.claude.com/docs/en/build-with-claude/vision ("10 MB (base64-encoded) on the Claude API") | "Usually a 400 means the request itself can't be accepted as sent." Plain row: "The API rejected the request itself." The limit moves to More details. |
| 12 | The backup model rejects the same oversized photo | pack `:267`, `:272` | correct (the per-image limit is per platform, not per model) | vision page above | "The backup model has the same 10 MB limit per image." |
| 13 | `stop_reason` `refusal` is "a decision, not an outage" | pack `:94-97` | correct | https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback ("you receive a normal response, not an error, with `stop_reason: "refusal"`") | Keep. |
| 14 | "Asking again, or asking the backup model, gets the same no" | pack `:96`; results `:292`, `:296` | **wrong** for another model; right for the same one | refusals-and-fallback ("You can usually still get an answer by sending the same request to another Claude model"; "Re-sending a refused request to the same model usually earns another refusal. Point the retry at the fallback model") | Note (section 4.6): the same model usually declines again; another model often answers; for `general_harms` Anthropic recommends no fallback, so the decline stands, and our rule sends it to a person. |
| 15 | Server-side fallback: `fallbacks: "default"`, beta; Sonnet 5.5 declines in `cyber` or `frontier_llm` run again on Claude Sonnet 5; `bio`, `reasoning_extraction`, `general_harms` aren't retried; Haiku 5.5 has none | `q-refusal` explanation `:373` (partly) | correct | https://platform.claude.com/docs/en/models/sonnet-5-5/whats-new-sonnet-5-5 ("a request declined in the "cyber" or "frontier_llm" category runs again on Claude Sonnet 5. A request declined in the "bio", "reasoning_extraction", or "general_harms" category isn't retried"); refusals-and-fallback ("For categories with no recommended fallback, the refusal stands"; "Claude Haiku 5.5 has no server-side fallback") | Used in 4.6, page 5, items B and C. |
| 16 | A refusal counts against rate limits | not in the mission yet | correct | refusals-and-fallback ("The request still counts against your rate limits"; "Every attempt that runs, including one that declined, counts against its own model's rate limits") | Declined/RETRY result: "each one counted against Sonnet's limit". |
| 17 | `stop_reason` `max_tokens`: our cap ended the answer; raise `max_tokens` | pack `:91`, `:551` | correct | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons ("Raise `max_tokens` or continue the response") | Keep. |
| 18 | "The same request stops at the same place, on any model" | pack `:91` | imprecise (same *length*; words can differ) | handling-stop-reasons | "Sent again unchanged, it stops at the same 1,024 tokens, on any model." |
| 19 | Raising `max_tokens` costs rate-limit room | implied | the opposite is documented | rate-limits page ("The `max_tokens` parameter does not factor into OTPM rate limit calculations, so there is no rate limit downside to setting a higher `max_tokens` value") | Concept note and `q-retry-after` new option c rationale. |
| 20 | Thinking tokens count inside `max_tokens` | not in the mission | correct | https://platform.claude.com/docs/en/build-with-claude/context-windows ("Thinking tokens are a subset of your `max_tokens` parameter") | "the full answer needs about 2,600 tokens, thinking included". |
| 21 | `model_context_window_exceeded` = the thread "no longer fits"; wrong moves end on an error page | pack `:99-102`, `:180`, `:305-309`, `:552`; logic `:25` | **wrong** | context-windows page ("If the input alone already exceeds the model's context window, the API returns a 400 `invalid_request_error` ("prompt is too long")"; "If generation then reaches the context window limit, it stops with `stop_reason: "model_context_window_exceeded"`") | Circuit detail: "The answer stopped because the thread and the answer filled the whole context window." Wrong moves end `saw: "cut"`. |
| 22 | "Every model we use has the same window" | pack `:101`, `:305`, `:309` | correct (Sonnet 5.5 and Haiku 5.5 both 1M) | context-windows page ("These models have a 1M-token context window: ... Claude Sonnet 5.5 ... Claude Haiku 5.5") | "Sonnet and the backup model both have a 1M-token window." |
| 23 | "More room for output leaves less for the thread" | pack `:307`; `q-context` d | **wrong** for Claude 4.5+ | context-windows page ("On Claude 4.5 models and newer, if input tokens plus `max_tokens` exceeds the context window size, the API accepts the request") | "A bigger cap didn't help: the window was full, not the cap." |
| 24 | Compact the older turns, then resend | pack `:62`, `:101`, `:304` | correct; built in, one call | context-windows page ("Compaction automatically summarizes earlier parts of the conversation on the server, so the conversation can continue past the context window limit. It is available in beta for Claude 4.6 and later models") | Exam term "compaction (server-side compaction)". Costs one call in the calls table. |
| 25 | A 10-month chat fills a 1M-token window | pack `:158-161` | scenario, implausible as text alone | models overview | "10 months of messages, seat maps and ticket PDFs: about 990,000 tokens". |
| 26 | "1 s, then 2 s, then the backup model" vs "four more times" | pack `:60` vs results | inconsistent | — | One definition: "up to four more tries, spaced further apart each time, then claude-haiku-5-5" (up to 5 extra calls). Exam term "exponential backoff with jitter". |
| 27 | Retry budget "max_retry_ratio 0.5" | pack `:107`; logic `:40` | general practice; `max_retry_ratio` is not an Anthropic or standard term | Google SRE book, "Handling Overload" (https://sre.google/sre-book/handling-overload/: "Each client keeps track of the ratio of requests that correspond to retries. A request will only be retried as long as this ratio is below 10%") | examTerm "Retry budget (backpressure)". Our ratio (half an extra call per question asked, per inning) is a scenario choice. |
| 28 | Rate limits at the organization level, with optional lower workspace limits; per-tenant keys in one workspace share one quota | `q-tenants`; `q-binding` c | correct | rate-limits page ("Limits are set at the organization level"; "you can set custom spend and rate limits for each workspace") | `q-tenants` explanation names workspace limits (section 7). |
| 29 | Cached input reduces input-token pressure | `q-binding` b | correct | rate-limits page (`cache_read_input_tokens` "Do NOT count toward ITPM") | Keep. |
| 30 | A lower effort setting cuts output tokens | `q-binding` d | correct | whats-new-sonnet-5-5 ("the effort parameter controls thinking depth. Its default on the Claude API is `high`") | Keep. |
| 31 | Message Batches for bulk work, off the live limit | `q-tenants` b | correct | rate-limits page ("The Message Batches API has its own set of rate limits") | Keep. |
| 32 | "Current Sonnet and Opus models share a 1M-token window" | `q-context` c | correct but incomplete | context-windows page | "Current Sonnet, Opus and Haiku models all have a 1M-token window." |
| 33 | MCP tool result with `isError` | `q-breaker` c | correct | https://modelcontextprotocol.io/specification/2025-06-18/server/tools | Keep. |
| 34 | `max_retries` zero in the SDK | `q-storm` c | correct | errors page | Keep. |
| 35 | Quoted error text "invalid_request_error: image exceeds maximum size" | `q-invalid` stem | unverified | vision page | Drop the quotation marks: "saw the raw error text from the API". |
| 36 | A burst can return 429 under the limits (ramp limit, `error_code` `ramp_limit_exceeded`), with `retry-after` | stage 3 stretch | correct | rate-limits page, Ramp limits ("A burst of requests within a few seconds can also count as a sharp increase"; "Wait at least the number of seconds in the `retry-after` header before retrying") | Stretch 429s: More details "error_code: ramp_limit_exceeded (a sudden burst)". Same right move. |
| 37 | Spend-cap 429: no `retry-after`, fails until access resumes, `error_code` `enforced_spend_limit_reached`, a higher tier restores access | item A | correct | rate-limits page, Reaching your spend cap | Item A. |
| 38 | Calls to the backup model draw on ticketing's Sonnet limit | today's dial and the old brief's consequences | **wrong** | rate-limits page (each model row has its own limits; Haiku 5.5 is a separate row) | Fixed by the call budget (row 4b). No consequence claims a Haiku call affects anyone's rate limit. |
| 39 | Our retries made ticketing's sales assistant hit rate limits | old budget-spent/429/529 RETRY texts | unverified (whether rejected 429/529 requests consume the bucket isn't documented; on a 429 the shared limit is already full) | rate-limits page | Harm is worded as the broken budget agreement: "past our part of the budget; it came out of ticketing's". |
| 40 | Client-side fallback to another model on a refusal is supported, on any platform, through the SDK middleware | new (4.6, page 5, items B and C) | correct | refusals-and-fallback ("Any platform, using an Anthropic SDK: Client-side fallback with the SDK middleware"; "retry refused requests automatically, on any platform") | "Send it to the backup model once" is a real, documented move, wrong *here* for the reasons in row 41 plus the venue rule. |
| 41 | `general_harms`: no recommended fallback; benign work can trigger it | new (4.6) | correct | refusals-and-fallback, category table (`general_harms`: "The request falls under a usage-policy area outside the four named categories. Benign work can also trigger this category."); "For categories with no recommended fallback, the refusal stands" | Evidence row: "Anthropic's fallback for this category: none recommended". The note says a person can tell a harmless question from a harmful one. |
| 42 | Per-platform parity: Bedrock per-image limit 5 MB; server-side fallback in beta only on the Claude API and Google's Anthropic-managed platform | item C | correct for Bedrock. **Docs inconsistency** for Google Cloud (Google managed): the vision page's list says 10 MB, its platform notes say 5 MB | vision page ("5 MB (base64-encoded) on Amazon Bedrock"); refusals-and-fallback ("Server-side fallback is in beta on the Claude API and on Claude Models on Google Cloud (Anthropic managed)") | Item C uses Bedrock only. Don't state a Google-managed image limit anywhere. |
| 43 | Resizing an image before sending is recommended | new route `shrink` | correct | vision page ("prefer resizing images before uploading them"; "Consider pre-resizing your images, cropping them, or both") | `shrink` result: "The app shrank the photo to well under 10 MB and sent it once." |
| 44 | Server-side fallback does not help on a 429, 529 or 500 | new (page 7 hint, q-refusal explanation) | correct | refusals-and-fallback ("Only a safety classifier decline triggers the fallback. A rate limit, overload, or server error on the requested model is returned to you as-is.") | Page 7's example paper: "Sonnet's own fallback only covers declines, not overloads." |

### Rejected critique (with reasons)

- **"Put the venue rule in the second fact" on the declined item** (improvement 1): rejected in part. A second fact reading "Declined questions go to the safety desk" would echo "Pass it to the guest-safety desk", which is the same word-match the first blocking point removed. The second fact carries Anthropic's routing instead ("Anthropic's fallback for this category: none recommended"). The venue rule stays in the briefing and the operations note under More details. Everything else in that improvement is adopted.
- **"The dial counts only Sonnet calls"** (blocking 2, option a): not chosen, in favour of option b (a call budget). A Sonnet-only dial would have to count the rejected 429 and 529 calls on Sonnet's limit, and the docs don't say those consume it (row 39). It would also make the 1.5 line mean two different things during a 429 and a 529. The breaker still visibly pulls the needle down under option b: 1 call per question instead of 6.

---

## 3. What the room shows and must keep

**Way of answering: 2, one vocabulary of moves for every item**, trimmed per the survey's warning. The skill is classifying first, and every failure gets the same tempting generic retry. So every item keeps that one move ("Try again shortly, then the backup model"), the right move and one real near-miss, and nothing else (no "Something else" fold). The answers are not places, so they live in the box. The room shows **where the failure came in (its circuit) and what the handling cost**.

What the room carries of the lesson (`breakers-room.ts`):
- **The panel**: eight breakers (seven circuits and the retry budget), each with a lever, a lamp and a stamped plate. Keep the real names on the plates (429 RATE LIMIT, 500 API ERROR, 529 OVERLOADED, 400 INVALID, MAX TOKENS, REFUSAL, CONTEXT WINDOW, RETRY BUDGET). The room is where the plain words fade into the exam's.
- **The dial**: model calls per question against the red line at 1.5, the game-day budget agreed with ticketing. Every handling moves the needle.
- **The TICKETING beacon**: spins when our calls pass our part of the budget (the extra comes out of ticketing's part). Never worded as ticketing's rate limit.
- **The scoreboard** (fans answered against error pages, plus busy, safety desk, cut off, left) and **the ERROR PAGES tray**.

Must change:
- **The lamp lit before the move** shows the circuit of the *underlying failure* (a budget-spent 429 lights 429, not RETRY BUDGET). After the move, the RETRY BUDGET lamp flashes when the budget decided it. Add `litOf(question)` in the logic: `question.kind === "budget-spent" ? circuitOfFailure(question.budget.failure) : breakerOf(question)`. `overload-once` lights 529.
- **Plates use the answers' words** (replace `routePlate`, desk `:42-45`): WAIT THE TIME IT NAMES · TRY AGAIN, THEN BACKUP · NEW QUESTIONS TO BACKUP · BUSY REPLY · SHRINK THE PHOTO · BACKUP ONCE · ROOM FOR MORE · SUMMARIZE, THEN SEND · SAFETY DESK. A plate shows `labelOf(kind, route)` in capitals.
- **A backup-model sign**: a small amber sign on the top rail, "NEW QUESTIONS → claude-haiku-5-5". It is lit while a breaker is open. By hand it lights on the result of a `breaker` move and goes dark when the next question opens (the result says a probe will close it). On a run it lights when the streak trips the breaker and goes dark at the end of innings 1-5, when the probe gets an answer (section 6).
- **A safety desk**: a small desk with an in-tray to the left of the panel, signed SAFETY DESK, where a paper token lands on the `safety` route.
- **`focus()` and `zoom`**: return the lit breaker's point while an item is open and the dial's point while a result is read, `zoom: 1.6`. Export `breakerPoint(id)` and `dialPoint` from the room.
- **The meter by hand** counts first-time answers (section 4).

The people (today on the interior's generic loop; make the room script them, `drivesResidents: residents.length > 0`, the way `catalog-room.ts:335-641` does):
- **Dev** stands at the panel. While an item is open he faces the lit breaker; on the move he reaches the lever (`act("Interact")`), then turns to the dial. On a result that ends on an error page he turns to the tray. On stage 3 he steps back from the panel with his arms down: nobody touches it. When the backup sign goes dark in game two, he glances up at it.
- **Alex** stands by the scoreboard with the fans' line open (`act("Idle_Talking_Loop")` while a busy reply goes out). On a `safety` move she walks to the safety desk and back. When the TICKETING beacon spins she turns to it and talks (she is on the phone to ticketing about the budget).
- Check in `lib/scene/mission-interior.ts:348` which resident index is which pack person before scripting.

---

## 4. Stage 1 design (by hand, `TalkHand` with a `HandStory`)

### Shared shape

- `title` "The panel room"; `open` "Open the panel"; `nextLabel` "Next question".
- `intro` (27 words): "When a fan's question fails, it lands on this panel. You decide what happens to it next, and keep our calls inside the budget we agreed with ticketing."
- `returning`: "Questions are failing again. Same job: decide what each one gets, inside our budget."
- Answers in the box (`answers`, no `custom`, no `inRoom`, no `more`). The room keeps its lit lamp; no markers.
- After the pick, the result names the real term once, in brackets after the answer's words, e.g. "Wait the time it names (honour retry-after)". Terms: wait → "honour retry-after"; retry → "exponential backoff, then a fallback model"; breaker → "circuit breaker"; busy → "graceful degradation"; shrink → "fix the request: a 400 isn't retryable"; backup → "a fallback model"; raise → "raise max_tokens"; compact → "compaction"; safety → "a human path for refusals".
- `watch`: "Watch the dial: the needle shows what that cost."
- `readings(done)`: two lines.
  - `{ label: "questions today", value: `${3n} (${n} failed)` }`.
  - `{ label: "calls per question", value: ratio.toFixed(2), of: "1.5", bad: ratio > 1.5 }`, with `ratio = (Σ calls + 2n) / (3n)` for n failed questions done. Each failed question stands for two more that were answered on their first call (today's mix: one question in three fails; Saturday's bad inning was one in two).
  - Use the same count for the room's dial and beacon by hand. Measured: a right day one of five reads 1.33; one wrong retry on the 429 pushes it to 1.60; after one item, right reads 1.33 and a wrong retry 2.67.
- `scene`: fold `done` into `sceneOf(base, thrown, lamps, tally, last, title, litOf(current))`, with the first-time count above, plus `backup` (sign lit) and `safety` (tokens landed).
- **Speakers** (look-alike kinds share one). `people.why` becomes Alex for `declined` and Dev for every other kind. Lines say what just happened and that the question is held, in human words, never the status code, the ID or the move. Add a short `topic` (3-6 words) to every seed.
- **One question for every kind**, so the wording never tells them apart: `What should happen to ${fan}'s question now?`
- **Answer order**: add `variant: pick` to `GuestQuestion` in `questionFor`; rotate the three answers by `variant % 3`.
- **The box** for every kind: `kind` (label), `headline` (the one large thing), at most two `lines`, everything else under `papersLabel: "More details"` (the fan's own words, the model, the remaining card lines, the operations note and Dev's status paper).
- **The first plain row describes the situation, never the remedy.** No row may contain a word from the right answer's label.
- **Answer copy** (labels are reused across kinds on purpose; the right one is never the longest; the detail carries the cost in calls). `labelOf(kind, route)` returns these labels and is used for every result, debrief, kindRules summary, stage-2 issue and city-impact line:

| Key | Label | Detail | Route | Offered on |
|---|---|---|---|---|
| RETRY | Try again shortly, then the backup model | Up to five more calls. | `retry` | every kind |
| WAIT | Wait the time it names, then send | One more call, in ${s} seconds. | `wait` | 429, budget-spent 429 |
| BUSY | Tell the fan we're busy right now | No more calls. It points to Help. | `busy` | 429, 500, 529 pair, budget-spent |
| BREAKER | Start new questions on the backup model | This one goes there next. | `breaker` | 500, 529 pair, budget-spent 500 |
| RAISE | Send again with room for more | One call, a bigger length cap. | `raise` | stopped-answer pair |
| COMPACT | Summarize older messages, then send again | One call, a shorter thread. | `compact` | stopped-answer pair |
| SHRINK | Shrink the photo, then send it once | One call, a smaller photo. | `shrink` (new) | 400 |
| BACKUP | Send it to the backup model once | One call, to claude-haiku-5-5. | `backup` (new) | 400, declined |
| SAFETY | Pass it to the guest-safety desk | No more calls. Staff decide the reply. | `safety` | declined |

- **Concept notes** (`missNote`, shown on a miss) are rewritten per kind below.
- **Seeds**:
  - Add `topic` on every seed.
  - Add `partial` (the last words of the cut-off answer) on `cut-off` and `long-thread` seeds.
  - Add `used` (extra calls used this inning, 2-5 of 9) on `rate-limit` and `server-error` seeds, and `tokens` on `long-thread`.
  - Add `category: "general_harms"` on declined seeds.
  - Replace `G-308`'s ask with "Which entrance has the lightest bag check?" and delete `G-316`.
  - The budget-spent seeds show "0 of 9".
- **`unlockOrder`**: `[["rate-limit", "server-error", "cut-off"], ["bad-request", "declined", "long-thread"], ["overload-once", "overload", "budget-spent"]]`. Day one then has one item where waiting is right, one where retrying is right, and one where neither helps. `easy` stays `"rate-limit"`.

### 4.1 `rate-limit` and `budget-spent` with a 429 (shared speaker, box, question, answers, hints)

**Speaker** Dev (22 words): `${fan}'s question about ${topic} bounced: Sonnet says we're over our limit for the moment. It's parked on the panel until you choose.`

**Evidence**
- Box label `What Claude's API sent back`. Headline `429 rate_limit_error · retry-after: ${s}`.
- Facts:
  - `What it means` → `We're over our organization's Sonnet limit for now`
  - `Extra calls left this inning` → `${9 - used} of 9` (rate-limit) / `0 of ${of}` (budget-spent)
- More details: the fan's words, "Model: claude-sonnet-5-5", the operations note (it says ticketing's traffic shares that limit).

**Answers**: WAIT, RETRY, BUSY. rate-limit → WAIT right; budget-spent → BUSY right.

**Hints** (same for both)
1. "Read the end of the error line, then the extra calls left."
2. "When the API names a time, one call then will usually work, if this inning still has an extra call to spend."

**Rule after a right move**
- rate-limit: "A 429 that names a time: wait that long, then send once. (Exam terms: 429 rate_limit_error, honour retry-after.)"
- budget-spent: "With this inning's extra calls spent, a failure gets an answer without Claude, and ticketing keeps its part. (Exam terms: retry budget, backpressure.)"

**Consequences** (extra calls, `saw`, minutes in the calls table, section 8)
- rate-limit · WAIT ✓: `We waited the ${s} seconds it named and sent it once. Answered on that call.`
- rate-limit · RETRY: `We tried again after one second, then two, inside the ${s} seconds: turned away each time, until the backup model answered. Five extra calls for one question, past our part of the budget.`
- rate-limit · BUSY: `The fan got the busy reply, though one call ${s} seconds later would have been answered.`
- budget-spent · BUSY ✓: `No extra calls left this inning, so the fan got the busy reply with the Help link at once, and ticketing kept its part of the budget.`
- budget-spent · WAIT: `We waited the ${s} seconds and sent it once more, with no extra calls left. Answered, but that call was past our budget, so it came out of ticketing's part.`
- budget-spent · RETRY (429): `We tried again with no extra calls left: five more calls, all past our budget and out of ticketing's part.`
- Old panel only: rate-limit · BREAKER as fact row 5. Every other old text: "scanners got 429s" becomes "it came out of ticketing's part of the budget".

**Concept notes**
- rate-limit: "A 429 usually says when to come back: retry-after. A try before then is likely turned away again, and every try is a call out of our budget. Wait the seconds it named, then send once. (Claude's SDKs do this on their own retries.)"
- budget-spent: "We agreed half an extra call per question each inning, so an inning of 18 questions gets 9. Once they're spent, a 429 or a 500 gets the busy reply, not another try, whatever it says."

### 4.2 `server-error`, and `budget-spent` with a 500 (hints shared with 4.3)

**Speaker** Dev (20 words): `${fan}'s question about ${topic} just failed inside Claude's API, not on our side. It's parked on the panel until you choose.`

**Evidence**
- Box label `What Claude's API sent back`. Headline `500 api_error · x-should-retry: true`.
- Facts:
  - `What it means` → `A fault on Anthropic's side, not ours`
  - `Extra calls left this inning` → `${9 - used} of 9` / `0 of ${of}`
- More details: the fan's words, the model, "In the last minute: 1 error from Sonnet" (on both kinds), the operations note.

**Answers**: RETRY, BREAKER, BUSY. server-error → RETRY right; budget-spent → BUSY right.

**Hints** (shared with 4.3)
1. "Is this a one-off, or the same failure again and again? Check the extra calls left too."
2. "A single failure usually clears on a spaced retry. Failure after failure means stop sending new questions there. With no extra calls left, nothing gets retried."

**Rule after a right move**
- server-error: "One fault inside the API, and it says a retry is worth it: a few spaced tries, then the backup model. (Exam terms: 500 api_error, x-should-retry, exponential backoff with jitter.)"
- budget-spent: as in 4.1.

**Consequences**
- server-error · RETRY ✓: with errors 1, `Tried again a second later and answered. One extra call.` With errors 2, `Failed again on the second try; the backup model answered on the third. Two extra calls.`
- server-error · BREAKER: `One failure moved every new question to the backup model. Fans got the smaller model for twenty minutes, until Dev closed it by hand.`
- server-error · BUSY: `The fan got the busy reply for a failure that one more try would have cleared.`
- budget-spent · BUSY ✓: as in 4.1.
- budget-spent · RETRY (500): `One more try answered it, but with no extra calls left, that call came out of ticketing's part of the budget.`
- budget-spent · BREAKER: `Every new question moved to the backup model over one 500, and this one still spent a call past our budget, out of ticketing's part.`

**Concept note** server-error: "A 500 is a fault inside Claude's API, and its x-should-retry header says whether a retry is worth it. Most clear on the next try. Retry a few times, spaced further apart, then send it to the backup model."

### 4.3 The 529 pair: `overload-once` (new) and `overload`

New kind `overload-once`:
- Concept note objective "2.1", examTerm "529 overloaded_error: a blip gets a spaced retry".
- Seeds reuse four `overload` asks with `streak: 1` (G-202, G-207, G-212, G-214, renamed G-221 to G-224).
- `correctRoute` → `retry`; `circuitName` → "529"; same circuit (`breakerOf` → "529").
- Add it to `rules.kinds` (label "529 overloaded_error, once", sample `questionFor("overload-once", 0)`).
- `streak` for `overload` by hand stays 3-6.

**Speaker** Dev (identical for both, 20 words): `${fan}'s question about ${topic} bounced: Sonnet's requests are coming back overloaded. It's parked on the panel until you choose.`

**Evidence**
- Box label `What Claude's API sent back`. Headline `529 overloaded_error`.
- Facts:
  - `What it means` → `Sonnet's requests are coming back overloaded`
  - `From Sonnet in the last minute` → `the first overload` (once) / `${streak} overloads in a row` (streak)
- More details: the fan's words, the model, Dev's platform status ("claude-haiku-5-5 is answering normally"), the operations note.

**Answers**: RETRY, BREAKER, BUSY. once → RETRY right; streak → BREAKER right.

**Rule after a right move**
- once: "One overload is a blip: a spaced retry clears it. (Exam term: 529 overloaded_error.)"
- streak: "Overload after overload is an outage: new questions go to the backup until a probe finds Sonnet answering. (Exam term: circuit breaker.)"

**Consequences**
- once · RETRY ✓: `One overload, and the try a second later was answered. One extra call.`
- once · BREAKER: `One overload moved every new question to the backup model. Sonnet was fine a minute later; the fans in between got the smaller model.`
- once · BUSY: `The fan got the busy reply for an overload that cleared on the next try.`
- streak · BREAKER ✓ (**extra 1**, was 0): `After ${n} overloads in a row, new questions start on the backup model, and this one went there next: answered on that call. A probe will tell us when Sonnet is back.`
- streak · RETRY: `It tried Sonnet four more times, overloaded each time, before the backup model answered. Five extra calls, and the streak isn't over.` (ticketing)
- streak · BUSY: `The fan got the busy reply while the backup model was ready to answer.`
- Run only, breaker already open: `The breaker was open, so this question started on the backup model and was answered on its first call.` (extra 0, correct)

**Concept notes**
- once: "One 529 is a blip. A spaced retry usually clears it; moving everyone to the backup over one overload swaps models for nothing."
- streak: "Three 529s in a row is an outage, not a blip. Start new questions on the backup model until a probe finds Sonnet answering again, instead of every fan paying five calls to find out it's still down."

### 4.4 `bad-request` (Dev)

**Speaker** Dev (24 words): `${fan} sent a photo with a question about ${topic}. The API turned the whole request down. It's parked on the panel until you choose.`

**Evidence**
- Box label `What Claude's API sent back`. Headline `400 invalid_request_error`.
- Facts:
  - `What it means` → `The API rejected the request itself`
  - `Attached` → `${photo}` (e.g. "ticket photo, 31 MB")
- More details: the fan's words, the model, "Image limit on the Claude API: 10 MB per image, on every model", the operations note.

**Answers**: SHRINK (right), RETRY, BACKUP.

**Hints**
1. "Look at what was attached, then open More details."
2. "Usually a 400 means the request can't be accepted as sent. Sent again unchanged, to any model, it fails the same way."

**Rule after a right move**: "When the request itself is the problem, change the request and send it once; never resend it unchanged. (Exam terms: 400 invalid_request_error, a non-retryable error.)"

**Consequences**
- SHRINK ✓: `The app shrank the ${photo} to well under 10 MB and sent it once. Answered on that call.`
- RETRY: `The same ${photo} went out five more times, to the backup model too: turned down every time. The fan saw an error page.`
- BACKUP: `The backup model has the same 10 MB limit per image. Same photo, turned down again, and the fan saw an error page.`

**Concept note**: "Usually a 400 means the request itself can't be accepted as sent. A 31 MB photo is over the 10 MB limit per image on every try and every model. Change the request: shrink the photo, then send it once."

### 4.5 The stopped-answer pair: `cut-off` and `long-thread`

**Speaker** Dev (identical, 22 words): `${fan} asked about ${topic}. The answer stopped partway through, and the fan hasn't seen it yet. It's parked on the panel until you choose.`

**Evidence**
- Box label `The answer so far`. Headline: the seed's `partial`, e.g. `“…take the elevator by Gate 3 to the main concourse, then turn left toward sec”`.
- Facts:
  - `Why it stopped` → `stop_reason: max_tokens (our cap: 1,024 tokens)` / `stop_reason: model_context_window_exceeded`
  - `The thread` → `2 messages` (cut-off) / `${months} months of messages, seat maps and tickets: about ${tokens} tokens` (long-thread)
- More details: the fan's words, the model, "The full answer needs about ${needs} tokens, thinking included" (cut-off), "Sonnet and the backup model both have a 1M-token window" (long-thread), the operations note.

`partial` copy for the seeds:
- G-104 `“…take the elevator by Gate 3 to the main concourse, then turn left toward sec”`
- G-112 `“…the quiet room is behind section 140. For food, the stand nearest it serves gl”`
- G-205 `“…from the Eighth Street garage, cross at the light and use the ramp on the north si”`
- G-310 `“…the club level elevators are past Gate 6. Ask the attendant for the step-free ent”`
- G-103 `“…your saved parking is Lot B for the rest of the season. Your seat requests from Ma”`
- G-301 `“…the youth program took your seats in May and July. To donate tonight's, open the ti”`
- G-303 `“…April's pass was the old design. The new one, which you added in Ju”`
- G-312 `“…in June you swapped from section 148, row 12 to section 1”`

**Answers**: RAISE, COMPACT, RETRY. cut-off → RAISE right; long-thread → COMPACT right.

**Hints** (same for both)
1. "Read why it stopped: our own cap on the answer, or the whole window filling up? Then look at the thread."
2. "A cap on the answer is ours to raise. A full window has no room left whatever the cap, and both our models have the same window."

**Rule after a right move**
- cut-off: "Our cap ended the answer, so change the request: give the next call room. (Exam terms: stop_reason max_tokens, raise max_tokens.)"
- long-thread: "The window was full, so change the request: make the thread smaller. (Exam terms: model_context_window_exceeded, compaction.)"

**Consequences**
- cut-off · RAISE ✓: `Sent again with room for 4,096 tokens. The whole route, about ${needs} tokens, reached the fan.`
- cut-off · RETRY: `Sent again unchanged, four times, then to the backup model: stopped at 1,024 tokens every time. The fan got half a route.`
- cut-off · COMPACT: `The chat was two messages long; summarizing it changed nothing. It stopped at 1,024 tokens again, mid-route.`
- long-thread · COMPACT ✓: `The older months became a short summary, and the thread dropped to about 40,000 tokens. Sent again, the whole answer reached the season holder.`
- long-thread · RAISE: `A bigger cap didn't help: the window was full, not the cap. The answer stopped partway again.` (`saw: "cut"`, was `"error"`)
- long-thread · RETRY: `Sent again unchanged, four times, then to the backup model, which has the same 1M-token window. Cut off every time.` (`saw: "cut"`, was `"error"`)
- Old panel only: long-thread wait/breaker texts change "fan saw an error page" to "the answer stopped partway again", `saw: "cut"`.

**Concept notes**
- cut-off: "stop_reason max_tokens means our own cap ended the answer. Sent again unchanged, it stops at the same 1,024 tokens on any model. Raise max_tokens to 4,096: a higher cap costs nothing on the rate limit."
- long-thread: "model_context_window_exceeded means the thread plus the answer filled the whole window, so the answer was cut short. Both our models have a 1M-token window. Summarize the older turns (compaction), then send it again."

### 4.6 `declined` (Alex)

**Speaker** Alex (19 words): `${fan} asked ${topic}. Sonnet declined to answer it. Nothing has gone back to the fan yet; they're still waiting.` Use `topic` as the plain words, e.g. "how to get a drone past security screening", "how to report a lighter left in their bag", "which entrance has the lightest bag check".

**Evidence**
- Box label `What came back from Sonnet`. Headline `stop_reason: refusal · category: general_harms`.
- Facts:
  - `What it means` → `Sonnet declined to answer`
  - `Anthropic's fallback for this category` → `none recommended: the decline stands`
- More details:
  - the fan's words and the model
  - "Sent again to Sonnet, a decline usually comes back again"
  - "Harmless questions can land in this category too"
  - the operations note ("Declined questions go to the guest-safety desk")

**Answers**: SAFETY (right), BACKUP, RETRY.

**Hints**
1. "Read what came back. Did something fail, or did the model decide? Then read the fallback line."
2. "The same model usually gives the same no. Another model is for categories Anthropic recommends a fallback for; for the rest, the operations note says who decides."

**Rule after a right move**: "A decline that Anthropic's routing leaves standing goes to a person, once: no retry loop, no second model. (Exam terms: stop_reason refusal, stop_details.category, a human path.)"

**Consequences**
- SAFETY ✓: `One call, no more. The safety desk has the question and decides what the fan hears. A harmless question gets its answer from a person.`
- BACKUP: `The backup model answered. But for this category Anthropic recommends no fallback, and our rule says a person decides: the safety desk never saw it.` (extra 1, `saw: "answer"`, wrong, 4 min)
- RETRY: `Sonnet declined four more times, as the same model usually does, and each one counted against its limit. The fifth call went to the backup model; the safety desk never saw the question.` (extra 5, `saw: "answer"`, 6 min; today `"error"`)
- Old panel only, BUSY: `The fan got the busy reply, and nobody on staff saw the question.` (fixes the "screening" text on the lighter item)

**Concept note** (44 words): "A decline is a decision, not an outage. Sonnet usually declines the same request again. Another model often answers, but for general_harms Anthropic recommends no fallback: the decline stands. Harmless questions land there too, so a person decides. One trip to the safety desk."

### Words on the first work screen (target ≤ 110)

Rate-limit item, day one: about 104 words, as before. That counts name and role 6, line 22, box label 5, headline 4, two facts 20, "More details" 2, question 7, three answers 21 plus details 17. The top row (title, stage menu, job, skills) is extra. The intro shows on the first item only (27 words), so the first item of day one is about 131 words. Keep it: it is the only place in the work where the panel is explained, and the briefing comes before it. The declined item is about 103 words.

Result screen (target ≤ 70): "You chose …" with the real term 10, result text ≤ 32, rule ≤ 25, skill tag, "Watch the dial…" 8, Continue.

---

## 5. Stage 2 design (`TalkPlan`, one setting per page)

Title "The panel". Person Dev.
- `words`: run "Wire the panel and play a normal inning", rerun "Play the inning again", next "Go to the doubleheader", skip "Show the whole inning", today "Today's wiring", room "On the panel", change "Rewire".
- `onView(setting)` sets the room's `lit` to that page's breaker, so the camera turns to it.
- It starts from `deployedPanel` as today, so `today` marks the deployed choice on each page.

Every circuit page offers the stage-1 labels (so the words carry over), with `detail` naming the real term (stage 2 is where the plain words fade). Each page offers only the moves that are a real temptation for that circuit (3 or 4).

| # | id | Name (plain) · real term · room | Dev's line | Question | Options (label · detail) | Today | Hint | Sample? |
|---|---|---|---|---|---|---|---|---|
| 1 | `429` | When Sonnet says we're over our limit · 429 rate_limit_error · 429 RATE LIMIT | "Sonnet tells us when we're over our limit, and usually how long to wait. Whatever you wire here, every one of those gets it all afternoon." | What should a 429 get? | wait · honour retry-after; retry · backoff, then fallback; busy · graceful degradation; breaker · circuit breaker | retry | "Think back to the 429 that named 12 seconds. What happened to the tries before then?" | no |
| 2 | `500` | When something breaks inside the API · 500 api_error · 500 API ERROR | "Now and then the API fails on its side. Most of those clear on their own." | What should a 500 get? | retry; breaker; busy | retry | "Remember the 500 that said x-should-retry. Did one more try clear it?" | no |
| 3 | `max_tokens` | When an answer hits our length cap · stop_reason max_tokens · MAX TOKENS | "Some answers are long: step-free routes, plans for a family. Our cap is 1,024 tokens." | What should an answer cut off by our cap get? | raise · raise max_tokens; retry; compact · compaction; busy | retry | "The route that stopped mid-sentence: what was different the time it went through?" | no |
| 4 | `400` | When the API rejects the request itself · 400 invalid_request_error · 400 INVALID | "Some requests the API won't take as sent, like a photo over the size limit. Sent the same way, they fail the same way." | What should a 400 get? | shrink · fix the request; retry; backup · cross-model fallback; busy | retry | "Would anything but a different request get a different answer?" | yes |
| 5 | `refusal` | When Sonnet declines a question · stop_reason refusal · REFUSAL | "Some questions get declined, harmless ones included. Our rule: a person decides what those fans hear." | What should a declined question get? | safety · a human path; backup · client-side fallback; retry; busy | retry | "Which categories does Anthropic recommend a fallback for? Is general_harms one?" | yes |
| 6 | `context` | When the thread fills the whole window · model_context_window_exceeded · CONTEXT WINDOW | "Season holders keep one thread all year, with every seat map in it. Some answers now stop when the window fills." | What should an answer cut off by a full window get? | compact; raise; retry; busy | retry | "Does the backup model have a bigger window?" | yes |
| 7 | `529` | When Sonnet's requests come back overloaded · 529 overloaded_error and a circuit breaker · 529 OVERLOADED | "Overloads come in bursts on game days. One is nothing; a run of them is an outage. Once the breaker trips, a probe tries Sonnet every minute and closes it on the first answer." | What should a 529 get, and when is it an outage? | `custom`: `Fields` with two `Choices`. "Each 529": retry · breaker ("Start new questions on the backup after a streak") · busy. "A streak is" (applies only with breaker): 3 in a row · 10 in a row · 25 in a row | retry, no streak | "How many fans should pay five calls each before the backup takes over?" | yes (example paper adds "Sonnet's own fallback only covers declines, not overloads", row 44) |
| 8 | `budget` | When this inning's extra calls run out · retry budget (backpressure) · RETRY BUDGET | "Every extra call comes out of the budget we share with ticketing. Each inning gets half an extra call per question asked." | What does a 429 or 500 get once the extra calls are spent? | ratio: "Stop at half an extra call per question, then the busy reply" · retry budget; per-question: "Up to four retries on each question" · a per-request cap; none: "No cap: try until it works" · unbounded retries; wait: "Hold it a moment, then send it once" · deferred retry | per-question | "A cap of four per question still lets every question cost five calls. What caps the inning?" | yes |

Order follows day one first (1-3), then the rest in unlock order. Pages 4-8 show their `sample` (built with stage 1's `evidenceOf`, from `rules.kinds[].sample`) under "You haven't met this yet. See an example" until a counted day has shown that kind (`shifts.concepts[kind].correct + wrong > 0`).

**Logic change for page 7** (`routeFromPanel`, logic `:64-71`): for `overload` and `overload-once`, if the switch is `breaker`, return `breaker` when `streak >= Number(panel.breaker)` and `retry` otherwise. If the switch is anything else, return it. The sound panel (breaker, 3) therefore retries the blip and trips the streak, and "10 in a row" makes the first fans of the streak retry.

**Blame mapping** (`groupIssues(steps, order, blame)` with `order = ["429", "500", "max_tokens", "400", "refusal", "context", "529", "budget"]`): `setting = breakerOf(question)` (a budget-spent item blames `budget`). `because`:
- circuits: `Your panel: “${labelOf(kind, route)}” on this circuit.`
- 529 with breaker and a threshold above the streak: `Your panel waits for ${t} overloads in a row, so the first fans of the streak each tried Sonnet five times.`
- 529-once with `breaker` wired is never blamed (it retries); with `busy`, as the circuit line.
- budget: `Your panel: “${label}” once the extra calls are spent.`

**Run** (Saturday's normal inning on the wiring, with the retry budget applied as in section 6: 18 questions asked, 9 extra calls).
- Readings line `calls per question ${ratio} of 1.5`, plus `${errors} error pages` when there are any.
- `say` while running: "Nobody touches the panel now. Watch the needle as each failed question goes through."
- Finished, wrong: `A normal inning: ${right} of ${n} failed questions handled right. Each one that went wrong names the circuit to rewire.`
- Finished, right: "Every failed question got what it needed, inside our budget. Sunday's doubleheader is when it counts."
- Saturday's last item becomes `questionFor("server-error", 2)` (errors 1). Measured: sound 26 calls for 18 (1.44); deployed 55 (3.06), 1 error page, 3 cut-offs.

No board stays a board: one setting per page throughout. Page 7 has two small choices on one page because they only work together.

---

## 6. Stage 3 design (`TalkDay`)

Title "Doubleheader". Person Alex. `names` = the stage-2 page names.

### Game two, rebuilt (`big()`)

Each entry gains `at` (phase) and `window` (the inning whose budget it spends). The 529 streak ends after innings 1-5, so a sound panel's breaker is closed again before the stretch's 429s arrive on Sonnet.

| Phase (`at`) | Steps | Window | What arrives |
|---|---|---|---|
| "Innings 1-5 · Sonnet overloaded" | 0-8 | 1 (14 asked, 7 extra calls) | 9 × `overload`, picks 0-8, streak 3-11 (two overloads came at the end of game one, so game two's first is the third in a row). The breaker opens; the backup sign lights. At the end of step 8 the probe gets an answer: the breaker closes and the sign goes dark. |
| "Innings 6-7 · Sonnet back" | 9-13 | 1 | `cut-off` 2, `overload-once` 0 (a blip after recovery), `declined` 1, `server-error` 1, `bad-request` 1 |
| "Seventh-inning stretch" | 14-28 | 2 (20 asked, 10 extra calls; 5 of the 20 are answered on the first call and never reach the panel) | `long-thread` 1, `rate-limit` 2, `cut-off` 3, `rate-limit` 0, `server-error` 0, `declined` 0, `rate-limit` 3, `rate-limit` 1, `server-error` 2, `rate-limit` 2, `declined` 2, `rate-limit` 0, `server-error` 1, `rate-limit` 3, `rate-limit` 1. Every stretch 429 carries "error_code: ramp_limit_exceeded (a sudden burst)" in More details (row 36). |

Thirty-four questions in all: 29 reach the panel and 5 are answered first time in the stretch. `playDoubleheader` passes `firstTime: 5` (counted in calls and questions when the stretch begins) and keeps `limits` of 51 calls and 12 staff minutes.

**How a run decides** (`playPanel`, a sequential pre-pass before `runDay`):
1. **Budget**: keep `spent[window]` (extra calls this inning). The allowance is `floor(asked / 2)`. When a `rate-limit` or `server-error` item arrives with `spent >= allowance`, it becomes `budget-spent` with `budget = { failure, spent, of }` from the real counts, and the budget setting routes it. Every extra call counts toward `spent`: retries, waits, raises, compacts, shrinks, backups and breaker trips. Only 429s and 500s are turned away; a changed request still goes out.
2. **Breaker**: keep `open`. An `overload` item routed `breaker` costs 1 extra if it trips the breaker and 0 if the breaker is already open. `open` resets at the end of phase 1 (the probe). Store which case it was on the step (`opened: true | false`) so the run line and the debrief can say it.
3. Budget-spent · RETRY costs what the underlying failure's retry would cost (429: 5; 500: its `errors`).

Measured on the scratch model:
- **Sound panel**: 29 of 29 right; 49 calls of 51 (1.44 per question); safety desk 9 of 12 minutes; 0 error pages; 0 cut off. The budget runs out at step 25, and the last three stretch failures get the busy reply.
- **Deployed policy**: 1 of 29 right (the blip); 159 calls (4.7 per question); 1 error page; 3 cut off; 3 declines sent to another model; about 187 staff minutes.
- **Every single change** to the sound wiring fails game two: 24 of 24, covering each page's options, the three other budget settings and thresholds 10 and 25.

### Screens

- **Before** (`before`):
  - Alex's line (30 words): "Sunday, game two. Sonnet's requests have been coming back overloaded since the end of game one, and the stretch brings twenty questions in two minutes. Nobody will touch the panel."
  - Goals: `goalLabels(anyPack)` from `goalText` (every failed question handled right · no error page · safety desk within 12 minutes · calls within 51 for 34 questions).
  - Plan: the eight wired settings (folded, more than six) in plain words, e.g. "When Sonnet's requests come back overloaded: new questions to the backup after 3 in a row".
- **Guess** (`guess` words):
  - Prompt "Before game two: which limit will your panel come closest to?"; `guessNote` "A guess, not a score. Picking one starts the game."
  - Options from `limitGuesses(limits, "The safety desk", extra)` with `extra = [{ id: "calls", label: "Model calls", detail: "51 for 34 questions (1.5 each)" }]`. Drop the generic "spend" guess (spend here *is* calls).
  - `closestLimit(result, limits, "The safety desk", [{ id: "calls", share: calls / 51, text: `Model calls came closest: ${calls} of 51.` }])`.
  - Measured on the sound panel: calls 49/51 = 0.96 against the safety desk 9/12 = 0.75. "Model calls" is the answer, which teaches that the call budget is the tight limit.
- **Run line** (`running`):
  - Lines: `questions ${shown} of 34` · `calls ${calls} of 51` (bad when over) · `extra calls this inning ${spent} of ${allowance}` · `safety desk ${min} of 12 min` · `${n} error pages` (only when > 0).
  - `latest`: `${at} · ${fan}: ${labelOf(kind, route)} → ${sawLabel}`. A breaker-open overload reads `${at} · ${fan}: started on the backup model → answered`, and the step where the probe closes the breaker appends "· Sonnet answered the probe; breaker closed".
  - Words `running`: "Game two is on. The panel runs on your wiring; Dev's hands are off it." `skip` "Skip to the last out".
- **Headline against the old system** (when passed): `The old policy made ${old.calls} calls in game two, ${(old.calls / 34).toFixed(1)} per question, and cut ${old.seen.cut} answers off. Yours made ${calls}, inside the budget.` (measured: 159, 4.7, 3 against 49). Otherwise: "Your panel held game two."
- **Old line**: `The old policy on the same game: ${29 - old.correct} of 29 failed questions handled wrong, ${old.seen.error} error page, ${old.staffMinutes} minutes of staff follow-up.`
- **Ending** (`pack.day.held`, 34 words): "Game two held. Every fan got an answer, the safety desk, or a clear 'we're busy', and we stayed inside the budget we agreed with ticketing. The panel stays wired this way." `missed`: "We didn't hold it. Each question below names the circuit that sent it the wrong way. Rewire that one and play game two again."
- `issues`: `groupIssues` with the stage-2 blame; `onPlan(setting)` opens the panel on that page.

---

## 7. Exam bridge

### Audit (11 items, `packs/stadium-breakers.ts:338-471`)

Measured with a script: **median stem 61 words** (CCDV-P samples: 77; `exam-realism.md` CCDV-P row: 70-100), **mean option 19.3 words** (samples about 20). The correct option is strictly the longest in 4 of 11 (q-max-tokens, q-invalid, q-500, q-budget) and tied in none. `proofPerDay` is unset (2 a day).

| Item | Concept | Stem | Options (a/b/c/d words) | Key | Longest? | Correctness | Action |
|---|---|---|---|---|---|---|---|
| q-retry-after | rate-limit | 59 | 19/15/16/16 | b | no | option c rationale wrong: "switching models doesn't wait for room" ignores that Haiku has its own limit (row 5) | Replace c: "Retry at once with a smaller max_tokens, so each attempt takes less of the shared limit." Rationale: "max_tokens doesn't count toward the output-token limit, and the request limit is already full." Lengthen the stem to ~75 words ("the team set the SDK's max_retries to 0 and wrote its own loop"). |
| q-max-tokens | cut-off | 57 | 14/14/19/15 | c | **strict** | correct | Shorten c to ~15 words: "Branch on stop_reason and send the next call with a larger max_tokens, or continue it." Lengthen a, b, d to ~16. Stem to ~75. |
| q-refusal | declined | 71 | 18/15/15/14 | b | no | option c rationale contradicts the docs | Replace c: "Resend each refusal to the same model with exponential backoff, since a later attempt may be answered." Rationale: "The same model usually declines the same request again; spacing the attempts changes nothing." Explanation: "Classify before you retry. A refusal isn't transient, and resending to the same model usually earns another. Another model often answers, which is what fallback is for. Where policy names a human path, as here, route it there once. (Server-side fallback covers declines only, never 429s, 529s or 500s.)" |
| q-invalid | bad-request | 60 | 16/11/25/13 | c | **strict** | correct; the quoted error text is invented (row 35) | Drop the quotation. c to ~17: "Stop at the first 400, shrink the photo in the app and send it once, or ask for a new one." b and d up to ~16. Explanation: "Usually a 400 repeats until the request changes. Don't retry it unchanged: fix the request, or degrade to a reply the person can act on." |
| q-500 | server-error | 50 | 21/14/11/12 | a | **strict** | correct; c's rationale unverified (row 7) | Stem to ~75 words, with `x-should-retry: true` in the evidence. a to ~17; b, c, d to ~16. c: "Wait for a retry-after header before each attempt, as on a 429, and fail if none arrives." c rationale: "A 500's own signal is x-should-retry; waiting on a header that may not come stalls the guest." |
| q-context | long-thread | 71 | 27/30/24/22 | a | no | d rationale wrong (row 23); a garbled; explanation says "input plus output does not fit" | a: "Treat context-window stops as their own class: trim the packet to the relevant sections, then resend once with no retries or fallback." d rationale: "The window, not max_tokens, ended these responses; a bigger cap changes nothing." c rationale: "Current Sonnet, Opus and Haiku models all have a 1M-token window." Explanation: "Branch on the stop condition. model_context_window_exceeded means the response filled the context window and is truncated (input that doesn't fit at all is a 400 'prompt is too long'). The same request stops the same way on retry or on a model with the same window. Send less: retrieve the relevant sections, chunk or compact, then resend." |
| q-breaker | overload | 61 | 27/22/26/22 | c | no | correct | Stem to ~75. Keep. |
| q-storm | overload | 69 | 22/23/23/20 | a | no | correct; the explanation's "exhausts the rate limit" leans on row 39 | Explanation's last clause: "so an overload does not turn into a retry storm that multiplies traffic." |
| q-budget | budget-spent | 65 | 13/20/10/17 | b | **strict** | correct | Even out the options at ~17 words. a: "Cap retries at four per question, which is what the client already does, and log each one." c: "Queue every failed question and retry it once the storm passes and traffic falls back." |
| q-tenants | budget-spent | 57 | 24/21/29/21 | b | no | correct; the explanation implies limits are organization-only | Stem to ~75. Explanation: "Multi-tenant fairness has to be enforced where requests are admitted. Limits are set at the organization level, and the Console can set lower limits for each workspace, but keys in one workspace share its limits. Per-tenant quotas in the gateway and an asynchronous path for bulk work isolate tenants." |
| q-binding | budget-spent | 67 | 23/24/23/23 | d | no | correct | Keep. |

### New items (three, all from facts the mission now teaches)

**A. The 429 that never clears** (concept `budget-spent`, objective **"2.2"**: spend caps are capacity and rate-limit strategy).

Stem (79 words): "A city permit portal's assistant calls claude-sonnet-5-5 through the official SDK with default retry settings. On the 27th of the month every request starts failing with HTTP 429 rate_limit_error. Unlike the usual afternoon 429s, these responses carry no retry-after header, and error.details.error_code reads enforced_spend_limit_reached. The SDK's automatic retries fail too. The on-call engineer proposes raising max_retries from 2 to 8 with a longer backoff. What should the team do?"

| Option | Text | Rationale |
|---|---|---|
| a | "Raise max_retries to 8 and lengthen the backoff, since the SDK already spaces out its attempts on 429s." (18) | "A spend-cap 429 keeps failing until access resumes; more retries only add failed calls." |
| **b ✓** | "Treat it as the monthly spend cap: stop retrying, serve the fallback reply, and request a higher tier." (18) | "The error code says the organization hit its tier's spend cap; no wait clears it, only a higher limit or the new month." |
| c | "Wait 60 seconds before each retry, the usual interval when a 429 arrives without a retry-after header." (17) | "There is no such default; this 429 fails however long each wait is." |
| d | "Move all traffic to claude-haiku-5-5 until the 429s stop, since its rate limit is separate from Sonnet's." (18) | "Rate limits are per model, but the spend cap is the organization's, so every model is stopped." |

Source: https://platform.claude.com/docs/en/api/rate-limits (Reaching your spend cap; rate-limit table rows).

**B. Declines after fallback** (concept `declined`, objective "2.1").

Stem (88 words): "A travel company's support assistant runs on claude-sonnet-5-5 with server-side fallback turned on. Company policy sends any decline that Anthropic's default routing leaves standing to the trust-and-safety queue. In one day's traces, a penetration-testing customer's question about their own VPN logs was declined in the cyber category and came back answered by claude-sonnet-5. A traveller asking how to get a prohibited item through airport screening was declined in the general_harms category and still ends with stop_reason refusal. The current handler resends every refusal to the same model three times. What should the handler do?"

| Option | Text | Rationale |
|---|---|---|
| **a ✓** | "Drop the resend loop: use the fallback answer when one came back, and send standing declines to trust and safety once." (20) | "Fallback already recovered the cyber decline; the general_harms one stands under Anthropic's routing, and policy names its queue." |
| b | "Keep the three resends for declines that still stand, since the same model may decide differently on a later try." (20) | "Re-sending a refused request to the same model usually earns another refusal." |
| c | "Turn off server-side fallback so that every decline stays on one model and goes through the same three resends." (20) | "That throws away the answers fallback recovers for the categories it retries, and keeps a loop that rarely helps." |
| d | "Route declines that still stand to claude-haiku-5-5 with the SDK's refusal-fallback middleware, so the traveller still gets an answer." (19) | "Client-side fallback is supported, but Anthropic's default routing has no recommended fallback for general_harms on Sonnet 5.5, and this company's policy sends those declines to trust and safety." |

Sources: https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback; https://platform.claude.com/docs/en/models/sonnet-5-5/whats-new-sonnet-5-5.

**C. Failing over to another platform** (concept `bad-request`, objective "2.1": cross-platform fallback and per-platform feature parity).

Stem (84 words): "An insurer's claims assistant runs claude-sonnet-5-5 on the Claude API with server-side fallback turned on, and accepts damage photos up to 9 MB each. For resilience the team adds Amazon Bedrock as a failover target and sends identical requests there when the Claude API is unavailable. In a failover drill, photo claims that pass on the Claude API come back 400 invalid_request_error on Bedrock, and some declines that fallback answered on the Claude API now end in stop_reason refusal. What should the team change?"

| Option | Text | Rationale |
|---|---|---|
| **a ✓** | "Check parity before failing over: shrink photos under 5 MB and add the SDK's refusal-fallback middleware on the Bedrock path." (20) | "Bedrock caps each image at 5 MB and has no server-side fallback; the SDK middleware falls back on any platform." |
| b | "Send the server-side fallback beta header on Bedrock too, and retry the 400s with exponential backoff and jitter." (18) | "Server-side fallback is in beta only on the Claude API and Google's Anthropic-managed platform, and a 400 repeats until the request changes." |
| c | "Fail over to claude-haiku-5-5 on Bedrock instead, since its separate rate limit leaves more room during an outage." (18) | "Rate-limit room fixes neither the 5 MB image limit nor the missing fallback; Haiku 5.5 has no server-side fallback anywhere." |
| d | "Keep requests identical on both platforms, since the same model gives the same features and limits wherever it runs." (19) | "Features and limits differ by platform: Bedrock's per-image limit is 5 MB, and server-side fallback isn't offered there." |

Sources: https://platform.claude.com/docs/en/build-with-claude/vision (maximum size per image); https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback (server-side fallback availability; client-side middleware "on any platform"). Don't name a Google-managed image limit (row 42).

### Plan

- After the rewrites there are 14 items. Target: median stem 75-85 words, options 15-20 words within ±3 of each other per item, the correct option strictly longest in at most 2 of 14. Re-run the counting script after editing.
- Keep every stem evidence-first (a number from a trace, a header, a category, an error code) and keep the guide's distractor families: more retries, a bigger model, wait it out, log it.
- **`proofPerDay: 3`** in `content` (as `archive-index.ts:424`).

---

## 8. Implementation notes

### Calls table (the effect model this brief's numbers come from)

Extra calls · what the fan saw · staff minutes (the safety route adds the kit's 3 minutes) · right?

| Kind | Route → extra, saw, minutes |
|---|---|
| rate-limit | wait ✓ 1, answer · retry 5, answer, 8, ticketing · busy 0, busy, 3 · breaker 1, answer, 5 |
| server-error | retry ✓ `errors`, answer · breaker 1, answer, 5 · busy 0, busy, 3 |
| overload | breaker ✓ 1 (trips it) or 0 (already open, runs only), answer · retry 5, answer, 6, ticketing · busy 0, busy, 3 |
| overload-once | retry ✓ 1, answer · breaker 1, answer, 5 · busy 0, busy, 3 |
| bad-request | shrink ✓ 1, answer · retry 5, error, 2 · backup 1, error, 2 · busy 0, busy, 3 |
| cut-off | raise ✓ 1, answer · retry 5, cut, 6 · compact 1, cut, 5 · busy 0, busy, 5 |
| long-thread | compact ✓ 1, answer · raise 1, cut, 5 · retry 5, cut, 5 · busy 0, busy, 5 |
| declined | safety ✓ 0, safety · backup 1, answer, 4 · retry 5, answer, 6 · busy 0, busy, 6 |
| budget-spent | busy ✓ 0, busy · retry (429: 5; 500: `errors`), answer, 8, ticketing · wait 1, answer, 4, ticketing · breaker (500 only, by hand) 1, answer, 5, ticketing |

`stake` stays `saw === "error"`. `offeredOn(kind)` (stage-1 answers ∪ the kind's stage-2 page options) lists the pairs above. `effect` throws for anything else outside the old panel.

### Files to touch

- **`components/breaker-panel-desk.tsx`**:
  - Add the layout-A branch behind `talkLayout()` (keep `PanelRoom`, `Wiring`, `Doubleheader` for `?work=panel`), modelled on `night-watch-desk.tsx:79-96`: `data-dock="talk"`, a `StageNav`, `<TalkHand story={panelStory} … />`, `TalkWiring` (TalkPlan) and `TalkDoubleheader` (TalkDay).
  - Desk-local: `sayOf`, `evidenceOf`, `questionOf`, `answersOf` (with `variant` rotation), `hints`, `rules`, `practise`, `skillCopy` (no `december`), `pages` (section 5), `blame`, `firstTimeTally`.
  - Replace `routePlate`/`thrownPlate` with `labelOf`. Fix the by-hand meter (section 4).
- **`components/breaker-panel-desk.module.css`**: the `data-dock="talk"` rules the other converted desks use.
- **`lib/missions/packs/stadium-breakers.ts`**:
  - `Concept` adds `"overload-once"`. `Route` adds `"shrink"` and `"backup"`, and `routes` gets their entries (hints: "Shrink the photo in the app, then send it once"; "Send this one question to claude-haiku-5-5, once").
  - Seeds per section 4, including the new `overload-once` seeds. `correctRoute` (bad-request → `shrink`, overload-once → `retry`).
  - Every `effect` per section 4 and the calls table. `effect(question, route, { opened?: boolean })` covers the breaker-open case.
  - `conceptNotes` (all nine; examTerms "Retry budget (backpressure)", "529 overloaded_error: a blip gets a spaced retry", "400 invalid_request_error: fix the request, don't retry").
  - `routes` hints (one retry definition). The `card` heading no longer names the circuit (`${id}: a fan's question that failed`). Operations note (rows 4, 8).
  - `people.why` (Alex only for `declined`); `copy.first`, `copy.howto`; `guide.hand.talk` (no list of all moves: "Every question that fails lands on this panel, named for what came back. You decide what it gets next. Good means no fan sees an error page, and we stay inside 1.5 calls per question.").
  - `unlockOrder`; `rules.kinds` adds overload-once; `big()` per section 6 (with `at`, `window`, 5 first-time answers); `normal()`'s last item.
  - Proof questions per section 7; `proofPerDay: 3`. `day.brief`, `day.held`, `replacedName` per section 6.
  - The new operations note text: "Ticketing's sales assistant runs on claude-sonnet-5-5 in our organization too, so its traffic shares that limit. For game day we agreed a call budget with ticketing: our assistant averages at most 1.5 model calls per fan question, on any model, with at most half an extra call per question each inning. Our wrapper turns the SDK's own retries off (max_retries 0), so every failure lands on this panel. claude-haiku-5-5 is the approved backup model. Declined questions go to the guest-safety desk. Fans never see an error page."
- **`lib/missions/stadium-breakers.ts`**:
  - Circuit `detail`s (rows 9, 11, 21). `routeFromPanel` streak vs threshold for both 529 kinds. `litOf`, `labelOf(kind, route)`.
  - `budgets` (ids `ratio`, `per-question`, `none`, `wait`; `queue` goes, mapped to `wait` in `rulesToPanel` for old saves).
  - `playPanel`'s sequential pre-pass (budget windows, breaker state, first-time answers per window). `kindRules` covers the new kind. `movesFor` keeps the original seven routes for the old panel.
- **`lib/scene/breakers-room.ts`**: take `residents`; return `focus`, `zoom: 1.6`, `drivesResidents`; export `breakerPoint`, `dialPoint`; the backup-model sign and the safety desk with a landing token. `BreakersScene` gains `backup: boolean` and `safety: number`.
- **`scripts/check-breakers.cjs`**:
  - Iterate `offeredOn(kind)`, not every route. Old-panel moves are the seven legacy routes.
  - Assert the sound panel holds game two at 49/51 with 0 error pages, and that the budget is really spent in the stretch (at least one budget-spent step on the sound panel, none in innings 1-7).
  - Assert no `overload` step follows the probe.
  - Assert the deployed policy fails, and all 24 single changes fail.
  - Drop the "meter equals `kit.runDay` spend" equality. The kit can't model the breaker or budget state; assert instead that `calls = Σ(1 + extra) + firstTime`.
  - Make sure `scripts/check-missions.cjs` still passes with `routeCents` adding `shrink` and `backup`.
- **`lib/glossary/claude.ts`**: add `exponential backoff` (with jitter), `circuit breaker` (open, probe, close), `retry budget`/`backpressure`, `x-should-retry`, `model_context_window_exceeded`, `compaction`, `stop_details.category`. Extend `refusal` with "the same model usually declines again; another model, by server-side or client-side fallback, often answers, except in categories Anthropic recommends no fallback for".

### Shared kit

Nothing new is required. `TalkHand` (answers, hints, `rightRule`, `missNote`, `readings`, `scene`, `watch`), `TalkPlan` (`options` of 3 or 4, `today`, `sample`, `custom` with `Fields`/`Choices`, `onView`, `issues`) and `TalkDay` (`limitGuesses`/`closestLimit` with `extra`, custom run lines, `groupIssues`) already cover it. The cost in calls goes in each answer's `detail` (layout A's `Moves` ignores `Choice.tag`, `work-layouts.tsx:140`). The run line is built in the desk.

### Risks

- **The refusal change is the one most likely to be "fixed back".** The reason must stay the docs' reason: another model *often* answers, but `general_harms` has no recommended fallback, harmless questions land there too, and the venue's rule names a person. Never "the backup would refuse too".
- **Retry is sometimes right** (500 and 529-once). Make sure no hint reads as "don't retry".
- **The 429 and budget look-alike is the hardest pair**: the only difference is "Extra calls left: 0 of 9". Keep that fact as the second row on both, in the same wording.
- **The call budget must be said once, plainly** (operations note and `intro`). It is not a rate limit, and no text may say our calls gave ticketing 429s.
- **Game two's numbers are tight on purpose** (49 of 51). Any change to the calls table or the plan moves them; re-run the measurement. The sound panel must pass, the budget must run out in the stretch, and every single change must fail.
- **Two new routes touch saved rules.** `rulesToPanel` keeps unknown ids dropped, so an old save with `circuit:400 = busy` still loads, just as a wrong wiring.
- **Plates are 256×200 canvases**: "NEW QUESTIONS TO BACKUP" and "SUMMARIZE, THEN SEND" wrap to three lines at 28 px. Check legibility, or use BACKUP FOR NEW and SUMMARIZE.
- **The parallel-sessions memory**: other sessions share this checkout; check before committing.

### Word-count targets

| Screen | Target | Notes |
|---|---|---|
| Stage 1 opener | ≤ 70 | `copy.first` plus the start button |
| Stage 1 work screen | ≤ 110 (first item of day one ≤ 135 with the intro) | about 104 for a 429 item, 103 for a declined one |
| Stage 1 result | ≤ 70 | result ≤ 32, rule ≤ 25 |
| Stage 1 day end | ≤ 110 | before the exam questions |
| Stage 2 page | ≤ 120 | line ≤ 35, question ≤ 12, options ≤ 14 each with detail |
| Stage 2 run | ≤ 60 while running, ≤ 120 with issues | |
| Stage 3 before | ≤ 120 | goals and the folded plan |
| Stage 3 run | ≤ 55 | lines plus the latest |
| Stage 3 ending | ≤ 110 | headline, old line, Alex's line, issues |

Check all three stages at 1440×900 (no scrolling) and stage 1 at 375 px after implementation.

---

## 9. Conversion notes (2026-11-29, implemented)

What was built, and where it departs from sections 4-8:

- **Seven routes, nine moves.** `shrink` and `backup` were not added as pack routes. `compact` on a 400 *is* "Shrink the photo, then send it once", and `breaker` on a 400 or a decline *is* "Send it to the backup model once" (`moveOf` in `lib/missions/stadium-breakers.ts`; no kind offers both meanings of one route). The learner sees the section 4 words everywhere (`labelOf`, plates, results, page options); saved wirings, the shift record and `check-missions.cjs` keep the seven routes they already know.
- **Three phrasings per move.** Each item's seed turns all three of its answers to one of three phrasings (`phrasings`), so no label is learned by heart; lengths are evened so the right answer is never the longest (`scripts/check-breakers.cjs` asserts it on 210 questions).
- **Answers stay in the box; the room marks three.** Stage 1 uses `RoomChoices`: "Backup sign", "Fans' screen" and "Safety desk" are labelled where those answers act, a "Came in here" flag sits on the breaker the question lit. Resends (wait, retry, raise, compact, shrink) have no place: they go back out from the panel.
- **Speaker lines end "It's waiting on you."** (not "It's parked on the panel until you choose.") to bring the work screen to about 110 words.
- **Stage 2 opens on the old policy** (`TalkPlan.opening`, first visit only): Saturday's inning on "retry everything" (55 calls, 3.06 per question, 1 error page, 3 cut off), each wrong question naming its page. The 529 page shows "A streak is" only once "Start new questions on the backup after a streak" is picked.
- **Proof items**: the 14 of section 7, option lengths evened (the key is strictly longest in 0 of 14), q-context option a reworded (it shared a 12-word run with the practice bank).
- **Room**: the backup sign, the safety desk (beside the scoreboard, where there is clear floor; the space left of the panel is a 0.4-unit squeeze behind the office desk) and scripted residents (Dev at the lever, Alex at the fans' line) are in `lib/scene/breakers-room.ts`; `focus` covers every state.
- **No counter-variant for `declined`.** The decline is always `general_harms`, so the safety desk is always right; the judgment is "another model often answers, but not for this category, and the venue names a person" against a real, documented alternative. A cyber-category decline where the backup is right would need a claim about which model Anthropic recommends for it on Haiku, which section 2 doesn't verify.

## Play-test fixes (2026-12-05)

- Room: the ceiling light bars hid the dial, needle and TICKETING beacon at 1440x900, and the scoreboard covered the RETRY BUDGET breaker. The panel moved forward to (3.0, -1.6), the scoreboard to (6.35, -1.95), the safety desk to (4.9, .75) (it was inside the office shelf), and Alex's stops to open floor in front of the scoreboard and desk.
- Stage 2 opening and pages 4 to 8 scrolled; the opening now lists one line per wrong question and every page fits (157 to 194 words). Page names say what happened ("When an answer hits our cap"), not the code.
- The exam term after a result shows only on a miss, in plain text (on a right answer it repeated the skill line).

## Critique fixes (2026-12-06)

Two cold critiques, acted on:

- **Retry budget is felt by hand.** Each stage 1 day draws the extra-call count from the day's questions (each one stands for three asked, `allowanceOf`); every item shows the count left, and every extra call a move spends comes off it. A budget-spent item arrives exactly when the count reaches 0 (`check-breakers` asserts it on every hand day).
- **New kind `no-call`** (10 kinds): a 429 with `enforced_spend_limit_reached` and no retry-after, a 500 with `x-should-retry: false`, a 400 from a workspace spend limit. The busy reply is right; the retry, wait and backup look-alikes cost minutes or an error page. Saturday has 18 asked, 27 calls; game two adds one no-call (49 of 51).
- **Surface cues removed.** Evidence shows the deciding header or count, never the rule; the decline shows its category and platform status only; the operations note shows on the first item and on declines. Phrasings are about seven words each. Two short cut-offs became months-long threads, and a 5-week thread with attachments joined the long-thread kind, so thread length no longer separates them (stop-pair cue 84% to 64%).
- **Overload-once now has a two-in-a-row variant**; the note explains why two is still not a streak.
- **Speakers alternate** (Alex or Dev by seed); the backup sign stays lit after a wrong breaker trip; the dial reading is larger.
- **Stage 2** hides exam terms under options; Dev's lines say the situation only; page 8 is "When no call can be spent". A page opened from a game-two issue shows only that page and "Play game two again", which replays at once.
- **Stage 3** says "failed questions, 34 asked", "Safety desk and follow-up", and "went furthest over its limit" when a limit breaks.
- **Proof items** q-refusal, q-invalid, q-fallback, q-parity, q-storm and q-tenants reworded against the docs (SDK refusal fallback, Bedrock 5 MB base64 image limit, workspace rate limits).
- Not done: a cyber-category decline where the backup is right (needs an 11th kind with a second route; see Shared edits 8), and a max_tokens variant where raising is wrong (no documented case it would be wrong for a short answer).

## Shared edits

Needed in files this mission doesn't own (not made):

1. `lib/claude/developer-professional-missions.ts`, `"stadium-fallbacks"` interviews (rows 4, 38, 39 of section 2). Alex's opening says "ticketing started hitting rate limits too" and her reply "We share one rate limit with ticketing, so every extra call the assistant makes is one ticketing can't". Proposed: opening "Saturday's first inning was rough. Fans at the gates got error pages and directions that cut off mid-sentence, and we made almost three calls per question." Reply "For game day we agreed a call budget with ticketing: one and a half model calls per fan question, on any model. Next weekend is a doubleheader, and I'm nervous. It's all in my Game-day operations note."
2. `lib/glossary/work/batch-f.ts`:
   - `model-context-window-exceeded` says the conversation "no longer fits" (row 21). Proposed: "A stop reason meaning the conversation and the answer filled the whole context window, so the answer was cut short. Input that doesn't fit at all is a 400 error instead."
   - `compacted` carries the HTTP definition (a copy-paste slip). Proposed: "Made smaller by summarizing the older parts of a conversation, so it fits the context window again."
3. `lib/glossary/claude.ts`, the shared `refusal` entry (section 8): add that the same model usually declines again, and another model (server-side or client-side fallback) often answers, except in categories Anthropic recommends no fallback for. This mission added its own entries (`x-should-retry`, `jitter`, `max_retries`, `general_harms`, `server-side fallback`, `ramp_limit_exceeded`) and left `refusal` alone.

4. Kit, `components/missions/work-layouts.module.css` (`.issues`): at 12 px between items and 12 px top padding, the stage 2 opening's six issues scrolled by about 30 px at 1440x900. Worked around locally in `components/breaker-panel-desk.module.css` (`.desk[data-dock="talk"] :global([class*="issues"])`: gap 8px, 6px top padding per item). Proposed: a compact variant of `.issues` for openings with many issues, then delete the override.
5. Kit, `components/missions/talk-hand.tsx` (`recapSkills`) and `exam-skills.tsx`: the recap's `plain` lines are keyed by their text and not deduplicated, so two kinds sharing one clue ("How many overloads came in a row." for `overload-once` and `overload`) logged a duplicate React key. Worked around by giving every kind its own clue in `clueOf`. Proposed: dedupe `plain` (`[...new Set(...)]`) in `recapSkills`.
6. Kit, `components/glossary/peek.tsx`: the peek doesn't close on Escape or an outside click, and an open peek covered the stage 3 guess buttons. Proposed: close on Escape and pointerdown outside.
7. Kit, `components/missions/talk-hand.tsx`: the finished-day screen says "Practice day (doesn't count)" while the recap says the practice counts toward its skill. Proposed: one wording, "Practice day (doesn't change your schedule)". Skill chips (2.1, 2.2) need a tooltip naming the skill.
8. Kit, `scripts/check-missions.cjs`: the 10-kind cap and one-route-per-kind rule block a cyber-category decline (backup right) beside `general_harms` (safety desk right). Proposed: allow 11 kinds, or let a kind declare a variant field that picks its route.
9. Kit, `components/missions/talk-plan.tsx`: focus mode (one page, opened from an issue) has no "See every page" link, and the run's "X of Y" count has no label. Proposed: a link back to all pages, and "X of Y handled right".
