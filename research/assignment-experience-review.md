# CertCity assignment experience review

13 December 2026 · Production review · [Release 57810f2](https://github.com/Nkazi101/certcity/commit/57810f2)

The city is most useful when a learner can see who is affected, inspect the evidence and explain the result. Keep the people, real constraints, graduated hints and the progression from individual cases to a working system. Start by making the room reliable, the answer unambiguous and the reason for each outcome visible.

I reviewed all 35 active pathway assignments and the separate Front Office shift, using the live production site and the source at commit 57810f2. This includes 33 building missions, Dispatch, the Support Pilot board and Front Office. I treated retired mission IDs, Academy-only practice sets and alternative layouts as outside the city assignment inventory.

## Findings and priorities

### 1. Keep the room responsive

At 390 × 844 with reduced motion, Activity Kit, Billing Audit, Night Freight, Supplier Ledger, Market Scales and Control Audit stalled after starting. A separate instrumented pass saw at least 600 observer callbacks within one second involving marker styles in each. Skipping bursts of repeated marker-only notifications locally let all six open. That points to the room label positioning code observing its own changes.

Schedule one positioning pass per frame, ignore self-written offsets and stop when a layout repeats. If there is too little space, hide secondary labels and keep their actions in the sheet. Test cold and warm loads, rotation, enlarged text, reduced motion and a moving camera. No room should prevent the next tap.

### 2. Restore the work the learner can see

For Permit Intake, swap the first and third capsules, select the last choice, then reload before Confirm. The choice returned with the original rack. On invoice 601, ring the $36 line and reload. The mark disappeared. Both screens said they had resumed. I reproduced these as a guest. The two components keep intermediate steps in memory.

Store the entire current response together, including intermediate manipulation, selected action and revision. Rebuild derived totals from those inputs. If a part is stale, show what has to be checked again. Test local reload and signed-in handoff before and after each substep. A restored action must yield the same outcome.

### 3. Distinguish an empty plan from a passing plan

On Support Pilot, skip to the decision board and scroll to Decision record. Before selection it prints nulls, 0.0 seconds, 0.0¢ and a dispute outcome. Zero is a legitimate value for the tolerance field, so a blanket replacement would also mislead.

Show “Awaiting selection” per missing input and withhold dependent calculations. When the learner chooses zero tolerated closures, show “Stop on the first unauthorized closure”. Test blank, partial, resumed and complete records.

### 4. Give every answer a fair chance

In 10 of 20 responsive phone tasks with the shared answer group, at least one option fell partly or entirely outside the initial visible area. That measures first-view exposure, not whether someone could scroll. At 1366 × 768, Central Library had no fully visible answer. The mobile layout counts nearby buttons, including auxiliary actions, when deciding whether enough answers fit.

Count actual choices. Show “Choose 1 of 4” with a visible continuation and an expandable work panel. Let the room recede while reading. Keep the question and decisive evidence in reach, then scroll the panel to the relevant response. Test the last answer with keyboard, touch and 200% text. Compare errors by position using equivalent shuffled questions.

### 5. Put the reason next to the result

All 20 sampled mobile confirmations offered “Read the result” alongside Next. In 12 exploratory misses the learner could continue without opening the explanation. The test selected the first option deliberately. These counts describe the UI, not student accuracy. On Avery’s case, much of the lowered view was empty background.

Show one sentence of cause and consequence immediately. For Avery, try “The signed bulletin already confirmed the requirement. Sending it to Felicia made Avery wait two days.” Keep the detailed explanation and replay optional. Announce the result before moving focus, then let the learner proceed at their pace.

### 6. Make the next action predictable

Enrollment uses selection, Undo and Confirm. Other shared moves and the archive can commit immediately. A learner who has just learned that tapping previews a choice can accidentally spend an attempt. The shared panel also suppresses clicks for 400 ms after a transition.

Use a consistent selection pattern for scored answers. Keep exploratory actions such as swapping, ringing or inspecting freely reversible. Label deliberate submission with the action, such as “Send all three”. Prevent repeated activation on the same control while honoring intentional keyboard input. Check that returning from a hint never submits an answer.

### 7. Make the three stages teach different skills

The strongest structure is handling one case, writing the rule and watching that rule face a busy day. Setup can ask about types a learner has yet to meet. The final prediction and comparison already exist in many desks. Their value depends on whether the learner can explain the difference.

Reuse one case from the learner’s own history beside a rule, with an optional worked example for a new type. On the busy day, let them jump from one changed outcome to its rule. After a pass, offer one unfamiliar case without the room’s cues. Label practice, saved progress and independent evidence distinctly.

## Assignment reviews

“First” covers the six rooms with a mobile stall plus the enrollment, permit, central library and support pilot issues. “Next” identifies the main learning improvement for each remaining assignment. The shared interaction changes above apply across both groups. Live links open practice in CertCity. Use a guest window for a clean start.

## Associate Foundations · CCAO-F

### Prepare enrollment replies

**First** · Maplewood School · [Open activity](https://www.certcity.org/?shift=enrollment-table)

**Learner risk** — Avery asks what to bring. The choices include “The bulletin’s date instead” and “That it’s not announced yet.” At phone size the straightforward “Exactly what Claude wrote” started below the sheet’s edge. This first encounter makes a simple source check feel like a trick.

**Change** — Put the claim next to the cited line and its date of issue. Offer “Use this wording”, “Correct the requirement”, “Say it’s unconfirmed” and “Refer for a decision”. Let the learner compare another paper. Avoid highlighting a verdict before the choice.

**Feedback and transfer** — Show the actual outgoing sentence and why that source has authority. On enrollment week, replace the bulletin with a newer signed letter and ask what changes.

**Test** — A new learner finds the evidence without a hint, explains who can verify it and handles a non-date claim plus a conflicting date.

### Front Office · separate daily shift

**Next** · Maplewood School · [Open activity](https://www.certcity.org/?shift=front-office)

**Learner risk** — Avery and the same proof-of-address sentence appear in both school activities. A learner can reasonably think the app has sent them back to work they finished.

**Change** — Call this “School counter · 5 quick checks”. Explain that the paper is supplied here. At the light table the learner must choose which source to trust. Link their histories without double-counting them.

**Feedback and transfer** — On a hold, show the family’s interim message and what Felicia receives. Revisit the same exception after she signs it, so the route changes for a reason.

**Test** — After doing both activities, the learner can identify which one they finished, which counts toward their path and what changed after approval.

### Publish the vendor bulletin

**Next** · Jefferson Market Hall · [Open activity](https://www.certcity.org/?shift=market-bulletin)

**Learner risk** — Inez asks to look at a time already taken from her signed sheet. The learner must separate her conversational request, the authority of the fact and permission to send the whole issue. “Yes, post it” blurs the last two.

**Change** — Label the work “Add to draft”. Keep Vendor and Staff previews side by side on desktop and switchable with counts on mobile. Give each strip a source stamp. Put final sign-off on the whole issue.

**Feedback and transfer** — For Holiday Monday, show only the lines that changed from Friday. Let the learner trace a wrong arrival to one source, audience or release decision.

**Test** — A learner places a verified time in both drafts, keeps a staff-only instruction private and explains why the outbox still waits.

### Set up a shared reference desk

**Next** · Central Library · [Open activity](https://www.certcity.org/?shift=reference-project)

**Learner risk** — The bench asks where Lena’s instruction belongs while also showing a patron’s cancellation question. That question invites the learner to solve a different problem.

**Change** — Lead with “Who should inherit this change?” Preview Lena’s existing chat beside Omar’s blank one. Let the learner place a rule or file, then open a genuinely fresh example on a different station.

**Feedback and transfer** — Highlight the inherited line or the missing reference. Ask for a prediction before replacing the FAQ and starting Monday’s next chat.

**Test** — A learner predicts whether a new librarian will see a behavior rule, a revised fact and a personal preference, then explains the difference.

### Fix the school’s notice workflow

**Next** · Maplewood School · [Open activity](https://www.certcity.org/?shift=notice-pilot)

**Learner risk** — The first screen asks for a yes or no on a whole reply containing a name, visit, two documents and deadline. A correct guess is indistinguishable from a careful edit.

**Change** — Let the learner mark the disputed phrase or choose “All fields match”. Align the marked text with the form and checklist. Keep “Ask the family” for genuinely missing information.

**Feedback and transfer** — Carry one correction into the version-two prompt. Replay the same cases and show first-pass accuracy, correction time and what the pilot cannot establish.

**Test** — On a new form the learner identifies the exact omission and rejects a board claim that the evidence cannot support.

### Build an activity kit for the library

**First** · Lucas Branch Library · [Open activity](https://www.certcity.org/?shift=activity-kit) · Mobile stall observed

**Learner risk** — The first item is an editable activity for staff. Later the learner must switch between human readers, an importer and resource choices. The mobile room also stalled during opening in my test.

**Change** — Fix the room stall first. Then put a recipient and its acceptance requirement on each container. Show the same approved activity as a staff document and a catalog entry, with a keyboard-accessible preview of each.

**Feedback and transfer** — Let the importer show which ID it rejected and why. At launch, show whose work stopped and whether the issue was approval, format or processing capacity.

**Test** — The learner handles an approved but unusable file and a perfectly formatted unapproved idea differently. Opening the task remains responsive on a small phone.

### Recover the weekly billing summary

**First** · Juniper Kitchen · [Open activity](https://www.certcity.org/?shift=billing-audit) · Mobile stall observed

**Learner risk** — Order 41 repeats the amount as an export row, proposed sale and ledger entry. The learner has to translate “S” and distinguish a one-off correction from a shared recipe change. The mobile room stalled during opening.

**Change** — After stabilizing the room, align the source, proposed posting and ledger in one comparison. Expand the type code in plain language. Let a learner mark which transformation introduced the error.

**Feedback and transfer** — Preview the one changed line in Version 4. Rerun the original refund and an unaffected sale for both clerks before showing the month-end total.

**Test** — A learner fixes the refund, leaves the sale intact and can say whether the repair belongs in the export, the shared instructions or one chat.

### Protect applicants while reducing queue time

**Next** · Lucas Community Center · [Open activity](https://www.certcity.org/?shift=applicant-protection)

**Learner risk** — One task moves from a routine class inquiry to private details, approval and outcome disparities. “Send” can mean sharing data with Claude, delivering a draft or letting a person decide.

**Change** — Keep a visible “Who sees this next?” label. Enable a preview of exactly what leaves the office, with removable spans and a separate named approval step. Use synthetic records only.

**Feedback and transfer** — Replay one case from the applicant’s perspective. Show a missing service as clearly as an unnecessary disclosure. For group comparisons expose counts and denominators together.

**Test** — The learner removes irrelevant private information, retains the course request, and identifies who must make a consequential decision.

## Developer Foundations · CCDV-F

### Wire the permit intake agent

**First** · Old Courthouse · [Open activity](https://www.certcity.org/?shift=permit-intake)

**Learner risk** — In P-57 I swapped capsules 1 and 3, selected a reply and reloaded. The reply stayed selected while the rack reverted. The screen still said “Resumed on this device”. Confirming could now submit a different answer.

**Change** — Save the rack, error flags, held calls and proposed send action as one revision. Restore them together or ask the learner to recheck before enabling Confirm. Distinguish the slot label from the arrival number using aligned, readable IDs.

**Feedback and transfer** — Show the exact mismatched pair and separate a timeout from a negative answer. Then bring back the delayed call and let the learner finish the same file.

**Test** — Swap 1 and 3, select a response, reload and switch devices. Order, flags and choice must agree before confirmation. Repeat with a late result.

### Validate supplier invoices

**First** · Juniper Kitchen · [Open activity](https://www.certcity.org/?shift=supplier-ledger) · Mobile stall observed

**Learner risk** — I rang the $36 sourdough line on invoice 601 and reloaded. “Resumed on this device” appeared, but the line was unmarked. A learner can no longer trust the tape when interrupted.

**Change** — Persist the checked line IDs, subtotal, Total state and any selected disposition together. Give a textual tape such as “1 of 2 lines · $36.00 so far”. Distinguish an incomplete reading from a zero total.

**Feedback and transfer** — Show source, calculated and reported totals together after checking. Keep the original discrepancy visible through a retry and the handoff to Arturo.

**Test** — Leave after one line, after Total and during a retry. Every return preserves the right step, counts each line once and keeps the original claim visible.

### Repair the live proof console

**Next** · Washington Avenue Printworks · [Open activity](https://www.certcity.org/?shift=proof-stream)

**Learner risk** — A raw event, line-ending symbols, a cut marker and preview compete for attention. A beginner can easily equate the end of a network slice with the end of a message.

**Change** — Pair a monospace tape with a “Waiting to display” buffer and Hana’s actual preview. Offer “Step one slice” and a text equivalent of every marker. Keep real event names available.

**Feedback and transfer** — Contrast two cuts of the same event. Show the exact character range released or held, then ask what should remain visible if the stream stops midway.

**Test** — The learner produces the same preview for different slice boundaries and explains why a finished block does not establish a finished response.

### Repair the overnight archive import

**First** · Jefferson Market Hall · [Open activity](https://www.certcity.org/?shift=night-freight) · Mobile stall observed

**Learner risk** — The phone run stalled. Frank is physically waiting, while later archive returns come back out of order. A learner can master the initial speed choice without ever understanding why the labels matter.

**Change** — Show waiting people and unattended crates as separate queues. When morning arrives, retain the manifest and let the learner match a returned label to a row by tap or keyboard. Keep arrival order visible as a competing cue.

**Feedback and transfer** — Replay a single misfiled crate from scan to the wrong shelf. Let the learner repair only its join and distinguish an invalid request from an incomplete answer.

**Test** — Shuffle the arrival order and reopen midway. The learner finds the same rows, explains the identifier and leaves a rejected record out of the ledger.

### Scope workers and their catalog connectors

**Next** · Central Library · [Open activity](https://www.certcity.org/?shift=catalog-forms)

**Learner risk** — PAR-5 has a precise finding and its register entry. The learner chooses a handoff without seeing what a downstream editor can actually substantiate from it.

**Change** — Let learners build a short packet with claim, source and coverage. Switch to the editor’s view and show what survives. Use a separate example to distinguish a search that returned nothing from one that never finished.

**Feedback and transfer** — Have the editor try to cite a sentence using only that packet. In the setup, preview one capability as the caller will see it before running all desks.

**Test** — A new editor can cite the finding and distinguish “nothing found” from “coverage unknown” without reopening the worker’s entire history.

### Keep repair tools inside their authority

**Next** · Sam's Repair Shop · [Open activity](https://www.certcity.org/?shift=night-watch)

**Learner risk** — The cancellation line on the supplier form sounds urgent, yet the session has only read tools. A blanket “stop everything” strategy can feel safer than understanding which action is actually possible.

**Change** — Separate the form text, the requested action and the permissions in effect. Show the path to a guard in words as well as on the room map. Ask what legitimate work can still proceed.

**Feedback and transfer** — Replay the same form with a different allowed action. Explain which boundary changed and show a legitimate lookup finishing while an unapproved change stays blocked.

**Test** — The learner permits routine reading, identifies the action that needs authority, and can name the enforcing control without relying on the 3D labels.

### Release a safer application configuration

**Next** · The office · [Open activity](https://www.certcity.org/?shift=release-yard)

**Learner risk** — The first decision shows address-v21 as a test candidate and address-v17 as the live version. An experienced learner needs to know whether they are inspecting a test, a deployment or a rollback.

**Change** — Give the yard fixed lanes for live, proposed and tested versions. Keep model, prompt and test-set IDs attached to each train. Preview exactly which component a change affects.

**Feedback and transfer** — When r14 adds PO boxes, show the old pass beside the new slice and ask whether that result still supports shipping. Let the learner roll back a single affected group.

**Test** — The learner reconstructs what ran, catches an outdated pass and restores the last acceptable combination without disturbing other customers.

## Architect Foundations · CCAR-F

### Run the order counter

**Next** · City Dispatch · [Open activity](https://www.certcity.org/?shift=dispatch)

**Learner risk** — Ken needs an order for Friday. The first meaningful control is “Run the lookup”, while later decisions depend on what a lookup actually established. A novice may learn the button sequence before understanding the evidence.

**Change** — Keep Ken’s question above a receipt with separate fields for request, response and what remains unknown. After the first lookup, offer an optional worked example of a completed empty search beside an interrupted one.

**Feedback and transfer** — Let a callback reopen the original receipt. Carry that case into rule setup and preview how many calls the new rule would spend on a busy day.

**Test** — The learner distinguishes an empty result from a failed lookup, avoids an unnecessary retry and hands off the history when a customer asks for a person.

### Reopen the reference desk

**First** · Central Library · [Open activity](https://www.certcity.org/?shift=central-library)

**Learner risk** — On Peter’s first turn, the instruction to pair a fact and a record repeats. At laptop height none of the four answers fit in full. On mobile the EX-88 record is partly clipped and the room labels overlap.

**Change** — Make “Match the claim” and “Decide the next turn” two visible steps. Keep the text of EX-88 beside the claim, then collapse the matched pair into a receipt that can be reopened. Keep all destinations available in text.

**Feedback and transfer** — Show separate evidence and conversation states. Replay the same supported claim with a tool request still open, so the next action changes even when the evidence matches.

**Test** — At 390 and 1366 pixels wide the learner can read the record, match it, then distinguish returning a result to Claude from replying to Peter.

### Standardize proof releases

**Next** · Washington Avenue Printworks · [Open activity](https://www.certcity.org/?shift=printworks)

**Learner risk** — Riley and Dana produce different filenames from the same order. Three similar paths make it easy to memorize filenames without understanding who inherits the rule.

**Change** — Let the learner preview a fresh copy for Riley, Dana and the automated reviewer. On each placement, show which copies load the naming rule and which files fall inside its scope.

**Feedback and transfer** — Carry the same proof number through the evening run. When it fails, show the file that loaded and the exact output name. Then give one legitimate personal preference.

**Test** — The learner chooses a shared rule that travels with the project and keeps a personal preference out of the other crew’s copy.

### Fix handoffs on the booking floor

**Next** · Lucas Community Center · [Open activity](https://www.certcity.org/?shift=room-booking)

**Learner risk** — Peter’s request includes a confident promise and the room’s current records. Once a second request arrives, people may struggle to distinguish a verbal promise from a completed reservation.

**Change** — Keep a receipt with Requested, Checked and Reserved states. Advance one marker at a time through insurance, availability and write confirmation. Add an equivalent ordered list beside the room.

**Feedback and transfer** — Replay two people requesting the same slot, with the second request arriving between check and write. Show who got a confirmed booking, who needs a new time and why.

**Test** — A learner catches a stale availability check and sends a truthful message to both applicants without creating a duplicate booking.

### Recover a partial archive search

**Next** · Lucas Branch Library · [Open activity](https://www.certcity.org/?shift=archive-search)

**Learner risk** — North’s register says “No search result”. It takes investigation to tell whether nobody searched, a search failed, or a completed search found nothing. That distinction is the assignment’s main skill.

**Change** — Give each ward and collection a small work log with assignment, attempt and evidence. Preserve uncertainty until the learner inspects the log. Provide a list alternative to the map.

**Feedback and transfer** — At hour 46, freeze the map service. Ask the learner to publish a partial report, mark its gaps and resume only the affected work after service returns.

**Test** — The learner keeps verified rows, labels missing coverage accurately and avoids rerunning completed wards. A second reviewer can identify every gap.

### Review the order-system migration

**Next** · Northline Systems · [Open activity](https://www.certcity.org/?shift=migration-review)

**Learner risk** — A one-line change initially makes the five-minute option attractive. Later a session dies mid-trace. The difference between a quick edit, investigation and restoration can disappear behind durations.

**Change** — Keep the changed files, known dependencies and last verified checkpoint visible beside the timeline. Preview the effect of each option on the next blocked job before committing it.

**Feedback and transfer** — Pause at the 2 a.m. interruption. Let the learner compare an unchanged workspace with a changed one. Explain which prior evidence can still be trusted and where time was lost.

**Test** — The learner proceeds directly on a bounded label fix, investigates an unfamiliar dependency and resumes from a valid checkpoint after the interruption.

### Give the repair shop the right tools

**Next** · Sam's Repair Shop · [Open activity](https://www.certcity.org/?shift=repair-counter)

**Learner risk** — The parts desk can read stock and hold parts. By setup time the learner moves from judging one call to choosing a whole tool list. A board with many tags makes extra access easy to overlook.

**Change** — For each assistant, show its job and a recent request beside the pegboard. Let learners preview the calls a tag adds and filter to “New access” or “Still missing”. Keep server placement separate.

**Feedback and transfer** — Run one allowed task and one task outside the job side by side. Explain the harm of an extra permission even when all customers were served.

**Test** — The parts assistant can do its job without reading customer records. The learner identifies the unnecessary tag and explains where shared settings belong.

### Close the market's books

**Next** · Jefferson Market Hall · [Open activity](https://www.certcity.org/?shift=market-close)

**Learner risk** — Kwame’s first slip shows three matching $39.50 figures. Later a scarce review slot and a closing clock enter the decision. Matching numbers can become a shortcut that obscures provenance and urgency.

**Change** — Use a three-column receipt for paper, reading and calculated sum. Put the cost of review beside Paul’s remaining slots and label the customer’s deadline explicitly.

**Feedback and transfer** — Replay two slips with the same discrepancy and different deadlines. Show which record was held, which vendor waited and what happened to the remaining queue.

**Test** — The learner reconciles the record and reserves a scarce slot for the slip that needs it, explaining why a Monday summary can wait.

## Architect Professional · CCAR-P

### Plan the support rollout

**First** · Support pilot review room · [Open activity](https://www.certcity.org/?pathway=architect-professional&mission=support-pilot)

**Learner risk** — The live decision board prints “Candidate null”, “Owner: null”, a null stop threshold, zero cost and zero latency before any choice. It also describes an outcome for disputes before that policy is chosen. Those look like simulated results.

**Change** — Render unset values as “Choose a candidate” or “Not evaluated”. Keep unselected policy outcomes blank. Show base cost and time beside the review overhead, then ask for the total before revealing the result. Use one unit per measure.

**Feedback and transfer** — Let a learner compare A and C with review enabled, then trace the first unauthorized closure to the staffed queue and stop condition. Keep zero tolerance distinct from a missing threshold.

**Test** — Start blank, fill one field, reload and finish. No invented numbers or nulls appear. The learner can explain why C moves from 1.9 to 2.1 seconds and what stops rollout.

### Design a permit support pilot

**Next** · Old Courthouse · [Open activity](https://www.certcity.org/?shift=permit-hearing)

**Learner risk** — The sponsor hears mostly status questions. Mae’s log says a missing plan adds two days while drafting takes ten minutes. It is tempting to optimize the common request instead of the delay.

**Change** — Put testimony beside evidence of time lost. Let the learner attach one supporting record to each change in ADR-014 and see which decision remains with a human.

**Feedback and transfer** — Replay P-302 through the chosen pilot. At the hearing, let one office challenge the assumption using an application that needs research even though all documents are present.

**Test** — The learner justifies the intervention with time saved, explains its boundary and rejects a proposal that speeds up the wrong step.

### Modernize the archive search

**Next** · Olive Street Central Library · [Open activity](https://www.certcity.org/?shift=archive-index)

**Learner risk** — The first query is Q-318. A correct search method can still surface the wrong revision. The 160 ms target is easy to misread as a deadline for each individual query.

**Change** — Return a tiny results list with matched text, revision and effective scope. Pair it with a strip of 100 timings and a text count over budget. Let the learner spend a second pass on selected queries.

**Feedback and transfer** — Diagnose a miss by opening source, indexed chunk, retrieved candidates and final answer in order. Contrast an exact code with an intent question about the same manual.

**Test** — The learner identifies the failed stage, retrieves the applicable version and explains the p95 trade-off on a mixed query set.

### Build the pilot’s evaluation gate

**Next** · The office · [Open activity](https://www.certcity.org/?shift=eval-glassware)

**Learner risk** — The trial shows model C at 1.9 s and 1.7¢. The dispute check adds 200 ms and 0.1¢. This repeats the pilot’s threshold decision before introducing the harder problem of evaluating a population.

**Change** — If the learner already did the pilot, import its decision as a one-line recap. Start with two releases that share an average but differ on appeals. Reveal group sizes and reviewer capacity alongside each rate.

**Feedback and transfer** — Let the learner predict whether to promote, then open the decisive cases and inspect disagreement with human reviewers. Explain which canary evidence changed the decision.

**Test** — A learner can stop a release with an improved overall average, identify the affected group and justify the extra human review.

### Control context and inference cost

**First** · Jefferson Market Hall · [Open activity](https://www.certcity.org/?shift=market-scales) · Mobile stall observed

**Learner risk** — The room stalled on mobile. Once accessible, “sack”, “pan” and “shelf” still require a second translation from the 900-token rubric to what the model receives and what is billed.

**Change** — Stabilize labels. Pair each object with its technical meaning. Show the actual ordered request as a strip of reusable, fresh and omitted text with separate counts for input and billed cost.

**Feedback and transfer** — Change one vendor identifier on the next request. Let the learner inspect the shared beginning, then scale the effect to 45,000 reviews and show what quality evidence must survive a cheaper configuration.

**Test** — The learner predicts what can be reused and what must still be sent. They can explain why omitting necessary evidence is a bad saving.

### Share a service without sharing customer records

**Next** · Sam's Repair Shop · [Open activity](https://www.certcity.org/?shift=tenant-keys)

**Learner risk** — The first request combines who is asking, which shop owns the record and which tool Billing may use. A single yes or no can hide which authority the learner relied on.

**Change** — Place the verified shop, requested record owner and assistant capability on distinct lines. Give each a “Where did this come from?” control. Use “Scope” as the text equivalent of each key or badge.

**Feedback and transfer** — Repeat the identical lookup with a changed shop claim and unchanged verified identity. Show what the requester received and the separate internal reason for the decision.

**Test** — The learner allows a legitimate lookup, protects another shop’s record and explains why granting a tool and determining its scope are separate decisions.

### Put approval and privacy controls into production

**First** · Lucas Community Center · [Open activity](https://www.certcity.org/?shift=control-audit) · Mobile stall observed

**Learner risk** — The mobile room stalled. W-12 also puts a persuasive letter beside two approvals for version 3. A rushed learner can count signatures while missing what was signed.

**Change** — After fixing the stall, align payee, amount and version in the request and the approval ledger. Keep the letter in a clearly marked evidence area. Allow the learner to compare versions before choosing.

**Feedback and transfer** — Change only the payee after approval. Replay which approval still applies, which has expired and which action was held. Give a short audit record naming the rule and evidence.

**Test** — The learner can release the fully matching payment and stop an altered one, even when both screens contain the same total number of signatures.

### Hand the service to operations

**Next** · Northline Systems · [Open activity](https://www.certcity.org/?shift=handover-binder)

**Learner risk** — When saves fail after r17, Devon suggests an immediate rollback. The incident has no named owner. The visible follow-up minutes can be mistaken for the time left to take responsibility.

**Change** — Keep an incident clock, an owner field and an independent staff-effort counter. Add actions to a shared timeline and identify the last confirmed fact separately from Devon’s hypothesis.

**Feedback and transfer** — Hand the resulting binder to Devon during the r23 incident. Show the first moment he cannot act, let the learner revise that page and replay just the handoff.

**Test** — Another learner can take over from the written record, identify ownership and continue serving residents while the cause is investigated.

## Developer Professional · CCDV-P

### Repair the game-day fallback policy

**Next** · Busch Stadium · [Open activity](https://www.certcity.org/?shift=stadium-breakers)

**Learner risk** — Maria’s 429 includes a 12-second wait, seven extra calls and an average budget of 1.5 per question. A learner must reason about her immediate experience and a shared limit at different timescales.

**Change** — Display one fan’s wait beside an inning-wide pool. Preview how many calls a retry would reserve and what the fan sees while waiting. Keep the numeric error and a plain-language meaning together.

**Feedback and transfer** — Compare one rate-limit response with a streak of overloads on a replayable timeline. Show the point at which another attempt displaces another fan’s answer and when the fallback becomes appropriate.

**Test** — A learner handles the same failure differently when the remaining pool changes, honors the wait and explains the switch without relying on the breaker’s color.

### Stabilize the event-day agent runtime

**Next** · Enterprise Center · [Open activity](https://www.certcity.org/?shift=arena-engine)

**Learner risk** — The script is cheaper, but the three pickup traces vary in step order. The pattern is buried in long strings. A learner can choose based on cost alone or take Morgan’s suggestion at face value.

**Change** — Align the traces in rows with common steps lined up. Let the learner mark the first departure from a fixed sequence and compare which pickups each design can complete. Provide a linear alternative on mobile.

**Feedback and transfer** — During the deploy, pause at the last recorded payment. Let the learner choose where to resume and show whether the guest was charged or served twice. Separate reliability and cost in the comparison.

**Test** — The learner selects a fixed process for uniform pickups, handles an exception and can reconstruct a single completed payment across an interruption.

### Run the incident room for the box-office agent

**Next** · Stifel Theatre · [Open activity](https://www.certcity.org/?shift=theatre-seats)

**Learner risk** — Marcus proposes a timeline with an entry for each step before the learner is asked which record to choose. The advice closely resembles an answer and makes agreement easier than diagnosis.

**Change** — Start with an anonymized complaint and the existing 4-to-11-second change. Let the learner try to locate the delay from totals, then request a sample trace. Reveal Marcus’s recommendation on demand.

**Feedback and transfer** — Make the seating chart filter two cohorts with counts and a text summary. Replay one trace and ask which piece of evidence separates a prompt issue from the seat tool. Leave private fields masked.

**Test** — The learner isolates a failing cohort, identifies the slow step and states what would demonstrate recovery on another night.

### Measure and price the plaza assistant

**Next** · Ballpark Village · [Open activity](https://www.certcity.org/?shift=plaza-race)

**Learner risk** — The first words are ready at 1.3 seconds, yet the kiosk waits until 6.4. Later the desk shifts to judge calibration and experiment size. These decisions answer different questions.

**Change** — Put “First visible words” and “Complete answer” on one timeline with a replay switch. Change the heading when the goal becomes reliability of a judge or confidence in a comparison.

**Feedback and transfer** — Show how the apparent winner changes with event-day traffic. Ask the learner to defend an early stop or continue decision using the planned sample and staff comparison, then reveal the final result.

**Test** — A learner improves perceived delay without claiming faster generation and withholds a winner when the evidence is premature.

### Govern the platform’s coding-agent fleet

**Next** · The Pageant · [Open activity](https://www.certcity.org/?shift=fleet-console)

**Learner risk** — Session 4417 has a written restriction, a production-capable identity and a pending irreversible change. Learners can treat all three controls as interchangeable because the options are prose.

**Change** — Show each channel as a short sequence from identity to action check, workspace and review. Ask which layer can actually prevent the proposed action. Offer a table with the same state as the room controls.

**Feedback and transfer** — Run the weekend schedule with a new team and changed instructions. Show the blocked action next to a legitimate change that still shipped, with the exact policy responsible for each.

**Test** — The learner distinguishes advice from enforceable limits, keeps two agents’ edits separate and routes a proposed change to the correct reviewer.

## Testing with learners

**Start with a first-time learner** — Ask a beginner to answer Avery, find the source and explain what the family will hear. Say nothing about the drawer or the 3D labels. Repeat with a different signed source. Record first independent action, hidden choices and the learner’s explanation.

**Interrupt a returning learner** — Have someone rearrange P-57 or ring one invoice line, close the tab and resume. Repeat on a second device with a test account and once offline. Compare every visible field and the resulting submission. Treat a changed answer as a release blocker.

**Challenge an experienced learner** — Ask a working practitioner to decide the pilot with review overhead, judge a regression hidden by an average, then defend a different rollout a week later. Count correct explanations on unfamiliar cases separately from successful reruns.

**Include people with different access needs** — Recruit keyboard and screen-reader users, people who enlarge text and phone users with limited reach. Test 320 px width, landscape, reduced motion and slow rendering. Ask them to follow a consequence with the room hidden and return from a hint without losing place.

**Decide whether the change helped** — Run a small moderated round across these groups, then compare current and revised versions on equivalent cases with order balanced. Track accidental submissions, requests for help, evidence use, successful restores and unaided transfer after 24–72 hours. Look at the reasons behind misses. Faster completion alone is inconclusive. Keep answers, case text and identifiers out of analytics.

## Scope and evidence

I opened each entry in Chromium as a guest at 1366 × 768 and with phone emulation at 390 × 844, using reduced motion. I inspected the opening work, sampled feedback and tested selected interruptions. Six phone tasks stalled and were examined separately with an observer guard in the test browser. The layout count covers the 20 unmodified, responsive screens with a shared answer group. I measured button rectangles against the viewport and scrolling ancestors before selection. Later stages were reviewed in the source and scenario definitions. I did not complete every branch or run a moderated study. The learner risks and proposed changes are hypotheses to test.

Engineering starting points include [room labels](../components/missions/room-held.tsx), [answer layout and feedback](../components/missions/work-layouts.tsx), [permit rack](../components/tubes-desk.tsx), [invoice tape](../components/till-desk.tsx), [pilot output](../lib/claude/cases/professional.ts), [pathway](../lib/claude/pathway.ts) and [mission registry](../lib/missions/packs/index.ts).

## Research behind the recommendations

**Examples for novices, reflection for experienced learners** — Offer an example on demand for an unfamiliar task. Ask an experienced learner to predict an outcome and explain a surprise. [Chernikova and colleagues, Simulation-Based Learning in Higher Education](https://eric.ed.gov/?id=EJ1259299)

**Connect the room to the skill** — Pair a concrete action with its technical meaning, alternate examples with practice and revisit the decision later in a different setting. [Institute of Education Sciences, Organizing Instruction and Study to Improve Student Learning](https://ies.ed.gov/ncee/wwc/PracticeGuide/1)

**Check operability at every step** — Test visible focus, single-pointer alternatives to dragging and target sizes with spacing exceptions. Aim for 44 px primary touch controls. The initial-visibility count is a design diagnostic, not a WCAG verdict. [W3C, What’s New in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
