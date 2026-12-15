# Give the learner a job in the room

14 December 2026 · CertCity workstation design review · Local build

**I would keep the city and redesign the moment work starts.** You can usually tell that you need to choose an answer. It is harder to tell which part of your surroundings matters, what you should inspect first, and what will change for the person waiting. A learner can often finish from the panel alone. That makes the room easy to ignore, even on a big screen.

## What the learner saw before the redesign

I opened all 35 pathway assignments and the separate school counter as a fresh guest in Chromium with reduced motion. I measured the first working state after the briefing at 1366 × 768 and 390 × 844. Dispatch was measured just after its first lookup, Support Pilot on entering the board and Supplier Ledger before ringing any lines. These are the locally revised assignments. Production may differ.

| Observed measure | Desktop | Phone |
|---|---:|---:|
| Median share of the screen covered by the work panel, 36 stations | 39.3% | 82% |
| Smallest to largest panel | 24.2–67.8% | 58.9–82% |
| Shared answer lists with at least one initial option partly or fully below the visible area, 32 stations | 1 | 12 |
| Median panel coverage just after confirming the first listed choice, same 32 | 35.2% | 70.9% |

Coverage uses the panel’s bounding rectangle divided by viewport area. This understates total obstruction from navigation, other overlays and markers. It cannot tell us whether the *important object* is visible. The answer check tests vertical clipping by the viewport and scrolling containers. Scrolling can reveal these choices. The count excludes folded alternatives, both standalone counters, the pilot and the adding machine. The feedback sample is one route per station. These observations identify design risks. They do not establish confusion, learning gains or abandonment rates.

- [School on desktop](workstation-views/d-enrollment-table.jpg) shows the problem with measuring pixels alone. About 44% of the screen is outside the panel, yet the light table itself is mostly underneath it. The learner sees floor, labels and the room’s edges.
- [School on phone](workstation-views/m-enrollment-table.jpg) leaves 152 px above the sheet. The logo, location, help, account, city, exam and room markers compete for that strip. The correct action for Avery is below the initial view. [After referral](workstation-views/m-enrollment-table-after.jpg) the instruction to watch the room appears while the panel still covers 70.6%.
- [School counter](workstation-views/m-front-office.jpg) is the encouraging comparison. Same family's question, supplied evidence, four visible routes, 58.9% coverage. The light table has a harder source-selection job. Preserve that distinction while borrowing the counter's economy.
- [Central Library](workstation-views/m-central-library.jpg) asks learners to match a claim and decide the next turn in one stack. Only one of four routing choices is fully visible. Expanding here or at the light table covers 96% on phone. [Support Pilot](workstation-views/m-support-pilot.jpg) gives a large fixed simulation button priority while the learner is still finding the first input.

Across the 33 building assignments the median opening panel contains 141 whitespace-separated words or tokens and 19 rendered controls, including navigation, labels, optional tools and content below the fold. These are workload clues, not a reading requirement. The biggest opportunity is to remove competing jobs. The learner should never have to decide whether to study a skill, open a second example, read a character, inspect a prop or answer the question before understanding the job.

## How a shift should unfold

1. **Arrive.** Frame the person and the object they care about. One sentence gives the stakes. In the school, Avery asks what to bring. On a repeat visit, open directly on the saved case with the last edit visible. Keep the briefing available.
2. **Inspect.** Show one real artifact and the rule or source needed to interpret it. Use legible HTML for exact text, amounts, IDs and dates. A tap on the table and the equivalent control in the panel open the same source in place. Keep relationship, provenance, uncertainty and deadlines visible. Put samples, definitions and full transcripts one action away.
3. **Act.** Make the work itself the control. Swap capsules, remove a field, mark a clause, test a rule or route a reply. Keep credible alternatives equally discoverable, including plausible mistakes. Use immediate, undoable changes while composing. Reserve a clearly named commitment such as “Post $54” for the point of consequence.
4. **See the result.** Move the item, person or queue and shrink the panel. Show the outcome and its cause in writing immediately. For Avery, “Avery waited two days. Monday’s signed bulletin already confirmed the requirement.” Offer the source, optional coaching and a visible next case. Avoid timers, forced camera rides and an automatic jump that erases the result.
5. **Generalize.** At rule-building time, pair each rule with one earlier case it would change. At testing time, show the changed input, predicted outcome and actual effect together. Let the learner return to the exact rule, preserving other edits. Save broader skill summaries, related practice and exam mapping for the end of the shift.

### Composition and art direction

| Element | Wide screen | Phone |
|---|---|---|
| Navigation | Compact location/exit at top left. Keep only the active case count and save status beside the work. Put global destinations in the city menu. | One short row. Keep exit and help reachable. Show save failures directly. |
| Room | Start with a 340–400 px right panel at 1366 px. Center the camera in the space to its left. Keep the face, working surface and receiving destination in view. | Start ordinary cases with the upper 40–50% for a closer view of the person and object. Avoid showing a distant whole building or empty floor. |
| Work | Put the verb and object first, evidence next, then the action touching that evidence. Let a receipt, trace or rack occupy the center of the panel. | Bottom 50–60% for ordinary decisions. Keep the active row, current selection and commit action within reach. Use one scroll region and disclose additional content visibly. |
| Dense records | Temporarily widen into a comparison table. Keep pinned identifiers and a clear return to the same desk. | Offer deliberate full-screen reading with a fixed case identifier, return control and preserved position. Prioritize the text at large font sizes or with a keyboard open. |
| Consequence | Fold the panel to a caption near the receiving object, with a stable next action. | Aim for a 20–30% bottom receipt. Reframe on the result, keep the reason legible and allow expansion. |

These sizes are prototype starting points. A visible, relevant action takes priority over any ratio. Derive framing from the actual unobstructed rectangle after panels, device insets and navigation. Test both ends of the action, including when feedback changes the camera. Under reduced motion, use an instant state change and stable framing.

Keep CertCity’s warm paper, dark ink, green actions and serif display type. Give each trade one recognizable material, such as a ruled ledger, translucent capsule, carbon copy or dispatch ticket. Align money on decimal points and set IDs in a clear monospaced face. Use a single neutral task marker, backed by a local light or shadow under the active prop. Save success and error colors for results, always paired with words or shapes. Retire floating labels for unrelated destinations while working. Do not light up the right answer.

## Designs for every station

The figures are current panel coverage, desktop then phone. Each proposal describes the main working surface and what becomes visible in the room. Use the same interaction in the room and the accessible panel. Never require precise 3D selection.

### School, market and public services

| Station · current desktop / phone | What the learner manipulates | What changes in the room |
|---|---|---|
| **School counter** · 24.2% / 58.9% | Place the family’s question above the supplied signed paper and draft. Put four labeled trays along the bottom in a two-by-two grid on phone. | The envelope enters a tray and the family leaves or waits. Introduce the harder source-selection exercise on completion. |
| **Enrollment light table** · 56.5% / 82% | Use one lit sheet with the draft and dated source aligned line by line. Open other papers in place. Show all six routes as concise, equally weighted actions for Avery. | Track the family to the office, callback bench or decision desk. Reveal the reason alongside that destination. Move skill tags and related practice out of the decision. |
| **School notices** · 50.8% / 82% | Lay the proposed notice over the form. Tap a phrase to compare its value, or mark all fields matched. Separate missing information from a conflicting value. | The notice moves to the outbox or back to a named person. Highlight the affected field after the choice. Save the workflow checklist for rule building. |
| **Vendor bulletin** · 42.9% / 80.2% | Put one sourced strip between Vendor and Staff boards, with a hold tray below. Show both drafts on wide screens and counted tabs on phones. | Place the strip on its destination immediately. Keep undo available while drafting. Let Inez sign off on the whole issue once. |
| **Shared reference desk** · 36.6% / 82% | Put Lena’s existing chat beside Omar’s fresh one. Place a file or rule at the chat, project or shared level. On phone keep both recipients’ access summaries visible. | Light the desks that inherit the change after placement. Test on a fresh third desk. Move setup theory into help. |
| **Library activity kit** · 35.6% / 82% | Show one approved activity above two labeled containers with their format requirements. Flip between the editable staff sheet and catalog record. | The chosen container fills. At handoff show exactly what a librarian can edit or publish. Keep unrelated kit pieces in the box until needed. |
| **Weekly billing** · 38.8% / 82% | Align source amount, interpreted type and proposed entry on a ruled strip. Select the first wrong field, with the code expanded beside it. | Move the entry to the book or correction stack. Trace a shared mistake back to its instruction card. Open raw records on demand. |
| **Applicant intake** · 51.3% / 82% | Pin the recipient above a synthetic outgoing message. Tap to remove sensitive fields. Keep the preview and named human approval as distinct actions. | Only the previewed copy leaves the counter. Show who received which fields, or whose review is pending. Keep private details out of room labels. |

### Developer foundations

| Station · current desktop / phone | What the learner manipulates | What changes in the room |
|---|---|---|
| **Permit tubes** · 37.8% / 82% | Make the rack the work area. Align fixed call IDs with tappable capsules and show arrival order in smaller type. Swap two by tap. Keep the send decision directly below. | Mirror swaps on the rack. Mark failed calls independently of their positions. Show which calls went back together. Restore positions, flags and proposed action together. |
| **Supplier invoices** · 37.6% / 78.7% | Use an adding-machine tape. Ring lines in place and keep the running count beside the reported total. Reveal posting and return controls when the total is ready. | Print the tape as lines are checked. The receipt lands in the ledger or returns for review. Keep an incomplete sum distinct from zero, including on resume. |
| **Live proof console** · 49.7% / 82% | Put incoming event text directly above the waiting buffer and Hana’s preview. Step one slice at a time. Label breaks and cuts in words and keep exact event names. | The print preview updates only with the content actually released. Replace the separate sample stream with a replay of the current slice. |
| **Overnight freight** · 34.3% / 82% | Split the counter queue from the loading bay. Put the deadline on each request. In the morning replace sorting controls with the saved manifest and returned IDs. | People wait at the counter while crates depart. Match arrivals to manifest rows by ID. Keep order visible so learners can see why arrival order misleads. |
| **Catalog workers** · 50.4% / 82% | Build the actual editor packet from claim, record, source and search coverage. Preview the receiving editor’s copy beside it or flip on phone. | Pass only selected evidence to the editor’s desk. Show which statements remain traceable. Distinguish a finished empty search from unanswered requests. |
| **Repair permissions** · 36.5% / 82% | Stack the supplier’s words, proposed action and current permissions. Let the learner select where a check belongs on the path to the tool. | Show whether the action reaches the tool and which legitimate work still runs. Provide a text path alongside the room. Hide the general permissions lesson until requested. |
| **Release yard** · 46.1% / 81.2% | Give live, candidate and tested builds fixed lanes. Keep model, prompt and test-set versions attached to each carriage, with per-group thresholds at the gate. | Move only the version actually tested through the gate. Show the first failing group or changed component on the ticket. Keep earlier runs in history. |

### Architect foundations

| Station · current desktop / phone | What the learner manipulates | What changes in the room |
|---|---|---|
| **Order counter** · 28.4% / 62% | Pin Ken’s question above a lookup receipt. Separate the response from what remains unknown. Put six short routing actions together below it. Offer technical fields inline. | Move the order ticket to the chosen desk. Show what Ken can now be told. Offer the empty versus interrupted lookup comparison only when useful. |
| **Reference desk** · 42% / 82% | Start with a claim and EX-88 together. After matching, collapse them to a reopenable receipt above the stop reason and four routes. Allow correction without restarting. | Show the file leaving the drawer, Claude continuing, or Peter receiving the answer. Keep the actor visible through the handoff. |
| **Proof releases** · 37.6% / 82% | Place the naming rule once, then preview the filenames Riley, Dana and automated review will each see on fresh copies. Pin the affected file scope. | The presses produce labeled copies. Let the learner inspect a difference in place. Put configuration detail behind that copy. |
| **Booking floor** · 39.8% / 82% | Use one booking slip with Requested, Checked and Reserved. Show insurance and availability next to the next action. Keep the actual write receipt attached. | Move the slip between desks. Mark the room occupied only after a confirmed reservation. Provide a text history of each handoff. |
| **Partial archive search** · 46.8% / 82% | Use a ward map with a linked list of collections. Open one work log showing assignment, attempt and returned evidence. Keep uninspected coverage neutral. | A returned folder fills its region. Unanswered regions stay visibly unresolved in the report. Expose retry on the affected row. |
| **Migration review** · 44.9% / 78.7% | Place changed files above a dependency timeline. Anchor the last verified checkpoint and preview which dependent job would run next. | Advance or stop the affected job. Show which evidence survived the change. Fold unrelated files into a tree. |
| **Repair tools** · 32.6% / 72% | Pick a technician’s task and add tools from a pegboard. Show newly granted calls and remaining gaps beside the selected tag. Separate server placement into its own decision. | The selected bench gains exactly those tools. Try a representative request there and show unnecessary access in text. |
| **Market close** · 36.1% / 82% | Put the original slip, extracted value and calculated sum in aligned columns or stacked amount rows. Pin the deadline and Paul’s review capacity by the routing control. | Each review occupies a visible slot and affects the queue. Show whose entry made the books and why, with the original slip one tap away. |

### Architect professional

| Station · current desktop / phone | What the learner manipulates | What changes in the room |
|---|---|---|
| **Permit hearing** · 44.7% / 81% | Put testimony beside measured delay. Attach one record to each proposed change in ADR-014. Keep the decision owner on that line. | Show which case leaves the backlog and which still needs a human. Open the full decision record for final review. |
| **Archive index** · 42.9% / 78.9% | Keep the query above a short list with matching text, revision and scope. Pair a second-pass control with the p95 limit and count over budget. | Update the returned folders and response-time display together. Keep the full timing distribution expandable so relevance and speed remain comparable. |
| **Evaluation gate** · 48.6% / 81% | Start with two release cards showing equal averages. Align appeals, sample sizes and review capacity beneath them. Carry a prior pilot choice in one line if available. | Route releases through a gate with a named reason. Show which group or capacity limit changed the decision. Skip the repeat pilot briefing. |
| **Context and cost** · 35.6% / 81.8% | Build the actual request in order. Label the sack, pan and shelf with reused, fresh and omitted text. Show input size separately from billed cost. | The scales and receipt update together. Let learners inspect the prefix affected by reordering, with exact counts available in text. |
| **Shared service** · 35.9% / 82% | Align verified shop, requested owner and assistant capability on separate rows. Put the origin of each beside its value. Use a single selected request. | Show which shop’s drawer opens or stays locked. Explain the scope in words. Avoid relying on key colors or revealing records in previews. |
| **Approval and privacy** · 36% / 82% | Align payee, amount and version between the pending payment and signed ledger. Keep the uploaded letter in a separate evidence drawer. | The payment moves or stays held. Show which signature covered exactly which version. Open prior versions from the mismatched row. |
| **Operations handover** · 42.4% / 73.3% | Pin elapsed time, staff effort and owner above one incident timeline. Mark the last verified observation separately from Devon’s proposed explanation. | Pass the binder to the next operator with the unresolved check on its cover. Show elapsed time and staff effort changing independently. |
| **Support rollout** · 67.8% / 79.8% | Keep the operating limits above one editable decision at a time. Compare candidate costs and review overhead in the same units. Label unset choices explicitly. | Show disputes reaching staff and the queue against capacity. Simulate once the plan is complete. Let the learner reopen the failing decision from the result. |

### Developer professional

| Station · current desktop / phone | What the learner manipulates | What changes in the room |
|---|---|---|
| **Game-day fallback** · 36.7% / 82% | Pair one fan’s wait with the shared call allowance. Put the additional calls a retry would consume beside the retry action and translate the error code inline. | Show the fan’s response and the remaining allowance together. Replay a busy inning to reveal the effect of repeating the policy. |
| **Event runtime** · 38.2% / 82% | Align the pickup traces by step. Mark the first divergence, then select a fixed or adaptive path. On phones step through rows with the matching step pinned. | Show which pickups clear will-call and which remain, alongside total cost. Keep full traces reopenable from a blocked pickup. |
| **Box-office incident** · 43.9% / 75.7% | Start with the 4-to-11-second complaint. Let the learner request a trace, then align the timed spans with the same baseline. Put Marcus’s interpretation in help. | Focus the affected service window after diagnosis. Separate observed delay from the proposed fix. Keep sensitive conversation content out of the trace. |
| **Plaza assistant** · 46.8% / 82% | Put first visible words and complete answer on one replayable timeline. Show the actual kiosk text. Change the instrument when the task becomes judge reliability or cost. | Let the kiosk display text as delivered. Show what the guest waited for and whether completion changed. Retire the stopwatch when it stops answering the question. |
| **Coding-agent fleet** · 38.2% / 82% | Choose a channel. Align identity, action check, workspace and review for the same proposed change. Keep a table alternative for cross-channel comparison. | Follow the action to the layer that allowed or blocked it. Show what still reached review. Move fleet-wide settings out of the individual decision. |

## What can go wrong with a simpler screen

- **A smaller box can increase scrolling.** Remove repetition before narrowing the panel. If comparing several versions or a long policy is the skill, give the comparison the screen. Keep the learner’s place when returning.
- **Hiding help can favor experienced learners.** Show a discoverable hint beside the current difficulty. Keep the source, necessary constraints and uncertainty visible. Offer a worked example on request, clearly separated from the live case.
- **An attractive room can become a guessing game.** Tie the neutral marker to the work surface, never the winning destination. Keep a keyboard and text equivalent of each action and outcome. Avoid requiring movement, color recognition, audio or drag.
- **Different instruments can make every lesson feel like onboarding.** Keep exit, help, undo, progress and commitment in consistent positions. Change the instrument in the middle. Use a shared case state for the prop, panel and saved draft to avoid inconsistent responses on return.
- **Fast feedback can encourage guessing.** Make the consequence immediate, then check a changed case without the earlier cues. Measure whether the learner transfers the rule and can explain why. Avoid rewarding fast clicks alone.

A [meta-analysis of spatial contiguity in learning](https://eric.ed.gov/?id=EJ1186641) supports placing related words and visuals close together. That is the rationale for a source beside a claim or a call ID beside its capsule. [Experiments comparing game display formats](https://www.sciencedirect.com/science/article/pii/S1875952117300435) found that the useful display depended on the task. Those experiments involved a different game genre. Neither source establishes a screen percentage or a learning effect for CertCity.

## What I would test before rolling this out

Start with **Enrollment**, **Permit Intake**, **Central Library** and **Support Pilot**. Together they expose the risks of source comparison, direct manipulation, multistep reasoning and dense planning. Use equivalent cases and counterbalance current and proposed layouts. Include first-time learners and returning learners across phone, desktop, keyboard, zoom and reduced motion.

1. After five seconds ask “Who needs something, and what would you do first?” Record whether the first meaningful action is independent of help.
2. Watch for scrolling before the evidence or choices are seen, accidental submissions, missed alternatives and returns to the briefing. Distinguish intentional document reading from searching for a button.
3. After an action ask “What happened to the person or item, and why?” Check whether the relevant prop and destination were visible, even when the panel itself was small.
4. Interrupt a half-finished case and reopen it on another device. Verify selection, intermediate work, source and next action together. Repeat with enlarged text and a keyboard.
5. Compare independent accuracy on a changed case and the explanation learners give. Ship a layout only if orientation and outcome recognition improve without sacrificing accuracy, access or recovery. If the room attracts attention but learners miss the source, adjust the framing and hierarchy before expanding the design.

## Local implementation and walkthroughs

The [school desk on a phone](workstation-views/revised-school-phone.jpg) and [the desktop desk](workstation-views/revised-school-desktop.jpg) show the same decision. Avery’s question sits in the room. The draft and signed source share a sheet. All six routes fit on the first 390 × 844 screen. The light table opens the same source selector as the sheet. On short phones the question moves into the sheet so it leaves the room control usable.

The [active skill](../components/missions/study-link.tsx) stays visible during a problem. The [theory preview](workstation-views/revised-school-skill.jpg) opens on request and links to the lesson in a separate tab. Where guides use different numbers, the link identifies the related guide. Closing the preview preserves the learner’s choice. The [result](workstation-views/revised-school-result.jpg) leaves the destination in view and keeps the next case under the learner’s control.

The [permit rack](workstation-views/revised-permit-rack.jpg) shows why each trade keeps its own controls. Call IDs stay fixed as the learner swaps returned capsules. Supplier invoices use a running tape. Search trials use measured stage costs from the assignment. Practice examples remain separate. Required evidence and the final decision are graded together.

### Verification scope

The local walkthroughs passed on both screens. The panel share below uses the first measured decision at each station, after totaling the supplier invoice, running the dispatch lookup or opening the pilot board where applicable. The original supplier measurement preceded the addition step. Percentages for the revised screens are rounded to whole points.

| Screen | Previous median panel | Revised median panel | Smallest revised room viewport |
|---|---:|---:|---:|
| 1366 × 768 | 39.3% | 29% | 64% |
| 390 × 844 | 82% | 60% | 40% |

[The browser walkthrough](../scripts/check-assignment-experience.cjs) measures the working panel and the room separately. It covers a decision and the skill preview at every station, exercises expanded reading and keyboard selection on the shared desks, and follows Enrollment through its later stages. The two profiles use Chromium with reduced motion at 390 × 844 and 1366 × 768. A separate check at 320 × 568 exercised the school and permit controls. Panel coverage excludes captions and room markers. A result at the default text size cannot establish that every case fits without scrolling.

[The recovery check](../scripts/check-activity-drafts.mjs) uses two browser profiles with isolated authentication and a simulated Supabase transport. It exercises a pending reply, linked library evidence, marked notice wording, permit swaps, partially checked invoices, undo and account isolation. The [individual audit](workstation-audit.md) identifies which actions require evidence, how they affect credit and what the room shows.

The [layout rules](../app/globals.css), [room bounds](../components/world-scene.tsx) and [camera](../lib/scene/renderer.ts) work together. The [case desk](../components/missions/work-layouts.tsx) hosts the [case tools](../components/missions/field-work.tsx) and each station’s own controls. The original design proposals above include further ideas for room animation and case-specific simulations. The walkthroughs measure the implemented screens. The learner observations proposed above still require a study.
