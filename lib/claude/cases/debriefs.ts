import type { sources } from "../items";
import { developerProfessionalDebriefs } from "../developer-professional-missions";

type Debrief = {
  observation: string;
  implementation: string;
  transfer: string;
  references: readonly (keyof typeof sources)[];
};

export const assignmentDebriefs: Readonly<Record<string, Debrief>> = {
  "dispatch-lookup": {
    observation: "The old lookup told everyone “no order found” unless it got a plain hit, so customers whose lookup timed out heard their order didn’t exist. At the counter you read each result and chose a reply by hand. Then you wrote those choices as the rules Claude follows by itself, and the peak day tested them on thirty customers against limits on staff time and lookup spend.",
    implementation: "In MCP terms the order lookup is a tool on an MCP server and the parcel label is its result. A finished search is data with isError false, even when it found nothing or two close matches. A failure has isError true; errorCategory and isRetryable are fields Dispatch added on top, not part of the protocol. The application hands each result back to Claude in a tool_result block with the tool_use_id of the call it answers. Your rules are the application’s part: one retry inside the deadline, a handoff that carries the attempts, a clarifying question, and a person whenever someone asks for one.",
    transfer: "For any tool result, first ask whether the operation finished. If it did, the result is an answer, even an empty one; if it can’t pick one record, ask the user instead of guessing. If it failed, read whether it’s worth one more try inside the deadline; if not, escalate with what was tried. An explicit request for a person is an escalation whatever the tool returned.",
    references: ["mcp", "tool"],
  },
  "enrollment-replies": {
    observation: "You drafted a firm date from the signed bulletin, kept a reopening date pending, and routed a late exception to the enrollment lead with the request and its reason.",
    implementation: "The bulletin is the approved reference you would give Claude. A useful instruction asks for a claim, its source and an explicit unknown status. A staff approval step handles exceptions under the office policy. The source supports the reply and the authorized person owns the decision.",
    transfer: "Distinguish a source-supported fact, a gap in current information and a requested policy exception. Each calls for a different response even if all three drafts sound confident.",
    references: ["prompt", "grounding", "fluency"],
  },
  "market-bulletin": {
    observation: "You sorted each strip by its papers: signed times to both boards, stale or unsigned ones to Inez, Dock B to staff only. Then you wrote one request that held on Holiday Monday.",
    implementation: "The signed sheet is the source Claude is told to use. Audience, signature, timing and destination belong in the request, and Inez’s approval is a human step before the outbox.",
    transfer: "When a draft goes wrong, fix the request rather than redoing it, unless the inputs were stale.",
    references: ["prompt", "grounding", "fluency"],
  },
  "library-desk": {
    observation: "You assigned the approved reference files and persistent citation instructions to separate shelves, then opened a fresh chat to see which policy the next shift inherited.",
    implementation: "A Claude Project gives its chats access to project instructions and attached knowledge. Treat the approved FAQ as changing evidence and the citation policy as a standing instruction. A source connection has its own access permissions. Verify the current source and a denied source using the identity the real operator will use.",
    transfer: "When the question asks where behavior belongs, identify whether it should persist across chats, apply to a single request, or come from a current external source. Check freshness and access independently.",
    references: ["projects", "grounding", "privacy"],
  },
  "school-notice-pilot": {
    observation: "You restored two required documents, attributed feedback to weekday respondents and calculated three minutes of net savings per reply after including review. The next incomplete application stayed at intake.",
    implementation: "A rewrite prompt needs explicit must-keep facts. Compare the rewritten and prior drafts against the same checklist, including source coverage. In pilot evaluation, measure total drafting plus review effort and count the corrections. A form validation step handles a missing field before any draft can imply it was supplied.",
    transfer: "If a scenario claims success from faster drafting or a survey average, inspect the denominator, missing groups, review time and acceptance criteria before generalizing.",
    references: ["prompt", "eval", "fluency"],
  },
  "library-activity-kit": {
    observation: "You sorted each piece Claude made for the summer kit: approved plans into the staff kit as docs staff can edit, ideas onto the tray until a vote, and the approved program IDs to the loader as a checked list. You chose Quick, Quick with a higher effort setting, or Deep for each batch from its own spot check, and put next week’s prompt and the confirmed facts in the team’s summer kit Project.",
    implementation: "Librarians change the steps before every session, so plans reach them in a format they can edit: a Claude doc (an Artifact made from the Docs template) shared with them as editors, or a Word file. An Artifact Claude builds in chat without a template changes only by asking Claude. Send the loader a machine-readable list of approved IDs and check it against the signed minutes. Pick the cheapest model and effort setting that meets the bar on each batch’s own trial. Recurring work and confirmed facts go in the team’s Project, which every new chat in it starts from.",
    transfer: "Identify who consumes each output. A person needs something they can revise, a program needs a contract, and the next team’s chat needs the verified context it lacks.",
    references: ["artifacts", "models", "projects"],
  },
  "kitchen-billing-audit": {
    observation: "Since Tuesday the till’s export lists every amount as positive, with S or R in a new type column, and the shared card every clerk’s chat starts from still looked for a minus sign. At the pass you booked orders the data settled, kept rows with no type and nothing in Arturo’s ledger for him, and had a handwritten slip re-read on the more capable model. You traced each wrong line to the card’s refund rule, its posting rule or the model, gave each batch the cheapest model that met 98% on its own trial, and wrote Version 4 of the card for month-end.",
    implementation: "The shared card is a Claude Project’s instructions: every new chat in the Project starts from them, so a rule every summary needs goes there, a one-week ask stays in that week’s chat, and one person’s habit goes in their own Settings. The model is chosen in each chat’s model menu, not in the instructions. After a source change, compare the same order in the old and new export with the model and instructions unchanged, fix the rule that still reads the old format, and rerun the affected rows.",
    transfer: "When outputs go wrong after something changed, find the layer that changed (the data, the instructions, the knowledge or the model) before rewriting anything. Choose the cheapest model that meets the bar on that kind of work’s own trial, and give a person what no model can read.",
    references: ["projects", "prompt", "models"],
  },
  "community-policy": {
    observation: "You removed private fields from the outgoing packet, stopped an unapproved mailbox connection, sent a missing-date request back to intake and routed award decisions to the responsible staff.",
    implementation: "The outgoing packet is the actual data another service or Claude would receive. Apply data minimization before transfer. Verify connector purpose and authority separately. AI can organize sourced evidence. Staff can handle exceptions and own the consequential decision. To evaluate unequal effects, compare cases on the same eligibility standard by relevant group.",
    transfer: "Trace which details leave the approved environment, which action has a policy gate and whose outcomes the data represents. Treat these as separate decisions.",
    references: ["privacy", "fluency", "eval"],
  },
  "supplier-invoices": {
    observation: "Both printed totals fit an integer field. The line items backed invoice 302, but they added up to 10,000¢ on invoice 303, which printed 11,000¢. The third invoice had an unreadable printed field.",
    implementation: "The Messages API accepts a JSON schema in output_config.format with type json_schema. It can constrain the extracted amount to integer cents and capture a source status. Recalculate line totals in application code and compare them before a ledger write. Preserve the printed value, computed amount, source and exception status so staff can reconcile it.",
    transfer: "In a new integration distinguish type validation from business validity. Blank, garbled and inconsistent values can require different routes even when they all fit the response format.",
    references: ["structured", "eval"],
  },
  "permit-agent": {
    observation: "The eligibility result finished before the address result. Routing by the pending ID gave each result the right slot. The draft waited for both required checks and the next clerk resumed the verified case.",
    implementation: "With a Claude Messages client tool, preserve the assistant turn and its tool_use blocks. Start the next user message with the corresponding tool_result blocks keyed by tool_use_id, including is_error for an execution failure. Check authorization at the application’s resume boundary. Required steps belong in code.",
    transfer: "Look for whether ordering is a dependency or merely arrival order. Keep the stable call identifier, validate the case being restored, and enforce the required state before publishing a draft.",
    references: ["stop", "tool", "agents"],
  },
  "printworks-stream": {
    observation: "The provider’s complete proof reached the backend, while a split event left the browser preview incomplete. The recording let you compare the same data at both boundaries.",
    implementation: "A Claude Messages stream uses server-sent events. A network chunk can contain part of a frame or several frames. Use the provider SDK or an event parser that retains incomplete input. Treat the terminal message event as completion, and surface a stream error without filing the partial output as a final proof. Test the same captured chunks after changing the decoder.",
    transfer: "If the provider has the final text and the browser does not, locate the first boundary where they differ. Changing prompt, model or output limit cannot fix a client-side frame parser.",
    references: ["streaming", "errors", "memory"],
  },
  "vendor-batch-api": {
    observation: "At night you sent each crate the right way: live for someone waiting at the counter, on the night truck (Message Batches) for archive work nobody was waiting on, or to the packing bench first when its label wouldn’t fit or it started differently from the others. In the morning you filed each answer on the row its label named, held back a smudged ID read as missing and a reply cut off at max_tokens, sent server errors and expired requests again unchanged, and left an invalid request for a fix. Then the 40-record night ran on your manifest.",
    implementation: "Use the Messages API when someone is waiting and Message Batches for independent work that can wait: half the price, most batches finish within an hour, and results are ready within 24 hours. Results come back in any order, so match each one to its request by custom_id. A succeeded result can still have stopped at max_tokens, so check stop_reason before filing. Resubmit an api_error or an expired request unchanged; fix an invalid_request_error first. Put the handbook before the cache_control breakpoint and each stall’s scan after it, and teach a smudged ID from a blank one with an example of each.",
    transfer: "Ask who is waiting for each answer, which identifier ties a result to its record, and whether a failure is worth repeating unchanged. A result marked succeeded isn’t necessarily a finished answer.",
    references: ["messages", "batch", "caching", "stop"],
  },
  "library-workers": {
    observation: "You decided what each helper handed the editor: a cited claim, “searched, nothing there” or “not checked”. You matched the lending policy to a resource, the holdings search to a tool with a district enum, staff letters to a prompt, and set the review Skill’s description, body and invocation.",
    implementation: "Subagents work in their own contexts; return structured, source-linked fields with a three-state coverage status (verified, no_records, incomplete). An MCP resource is application-driven context read by URI; a tool is model-controlled with an inputSchema; a prompt is a user-controlled template. A Skill loads when a request matches its description (or only by /name with disable-model-invocation), keeps changing material in supporting files, and keeps standing rules in SKILL.md, which is re-attached after compaction.",
    transfer: "Ask who controls each capability (the app, the model or a person), what a handoff must carry to be cited, and whether an empty result means searched or not checked.",
    references: ["subagents", "resources", "mcp", "skills"],
  },
  "repair-desk-safety": {
    observation: "The attachment’s claim did not authorize a cancellation. A completed stock check showed zero while an outage remained unknown. Staging credential rotation and a maintenance action were checked independently.",
    implementation: "Treat the document as input data. Verify the acting user and action-specific approval in the cancellation service before executing a write. A PreToolUse hook can block the caller earlier. Separate environment credentials to make a staging rotation independent, and return typed tool outcomes so callers can handle each safely.",
    transfer: "A trusted connection to a document does not confer permission to act on its contents. Identify the trusted identity, the action and the enforcement point. Check whether a result is empty or unavailable.",
    references: ["hooks", "mcp", "auth"],
  },
  "developer-release": {
    observation: "The new configuration looked healthy on routine inputs and lost corrected addresses. The release stayed gated, then the earlier prompt and a validated fallback handled the affected slice.",
    implementation: "Record the resolved model, prompt, configuration and fixture versions for each run. Repeated trials on representative inputs show variability. Compare corrected addresses separately from routine traffic, choose a fallback based on measured quality and cost, and keep the previous runnable configuration for rollback.",
    transfer: "If the average improves while a meaningful slice fails, use the predeclared quality gate. Find which release boundary you can reverse without discarding unrelated good work.",
    references: ["eval", "models", "settings"],
  },
  "library-search": {
    observation: "At the reference desk you decided what happened each time Claude stopped: run the catalog call it asked for, send a finished answer, point a lookup away from the tool that writes drafts, send figures back for their records, and bring the curator in when records disagreed. Then those decisions became the desk's rules for the exhibit opening.",
    implementation: "In a client tool loop, tool_use asks the application to perform work. Return results under the original tool_use_id before continuation. Advertise a read-only tool separately from a create action. Keep source, measurement method and time window when presenting two facts together.",
    transfer: "Check whether the model stopped for a tool or finished. For each output claim, trace it to what the source actually measured. Treat a forecast and a verified count as different claims.",
    references: ["stop", "tool", "grounding"],
  },
  "printworks-rules": {
    observation: "On the proofing floor you decided where each instruction belongs: the shop's conventions in the project, a person's preferences in their own file, the paper-size rule only where proof tests live, the release checklist as a Skill only a person starts, and CI review with clear criteria in a fresh session. Then the evening crew ran election week on that setup alone.",
    implementation: "Commit general team rules in project CLAUDE.md and keep personal instructions in user scope. Use path frontmatter in .claude/rules for rules tied to particular files. A named Skill can contain the release checklist and supporting examples for when the procedure is needed. Test the effective instructions from a clean checkout. Run Claude Code noninteractively in CI with scoped capabilities, measurable review criteria and a separate review session, so the reviewer doesn't inherit the author's blind spots.",
    transfer: "Choose by who needs the instruction and when it should load. A repository rule, conditional path rule, reusable procedure and enforced hook can all shape behavior but apply at different boundaries.",
    references: ["memory", "skills", "hooks"],
  },
  "kitchen-extract": {
    observation: "You tagged blank and unreadable originals separately, calculated the printed total discrepancy and let the ledger hold mismatches with their source evidence.",
    implementation: "Claude structured outputs constrain shape, such as integer cents and an explicit source status. Pair contrasting examples to teach blank versus unreadable, and test an unseen example of each. Compare trusted totals in application code. A reformat can repair known data, while contradictory evidence needs review.",
    transfer: "When a valid response fails downstream, identify whether the evidence, shape, or business rule failed before deciding to parse, reformat or escalate.",
    references: ["structured", "prompt"],
  },
  "community-handoff": {
    observation: "On the booking floor you decided what happened to each booking just before it ran: let it run, hold it until insurance or a key holder was on file, stop a double booking, have the lookup’s times converted before Claude read them, ask the resident the one question that settled it, or pass the resident to Sara with what she needed. Then graduation Saturday ran on those stations.",
    implementation: "A PreToolUse hook runs before a tool call and can stop it (a command hook exits with code 2; an Agent SDK callback returns permissionDecision \"deny\" with a reason), so a prerequisite is checked every time, against the record as it is now. A PostToolUse hook runs after the tool and can replace what Claude reads (updatedToolOutput), so a format stays fixed. The booking service should still check its own records. A handoff to a person carries the request, the current booking and what was already tried, not the whole chat.",
    transfer: "Ask whether the step must prevent an action, reshape a result that already exists, or settle something only the resident or staff can. Put the control at the earliest point that does that every time. An annoyed resident isn’t asking for a person until they say so.",
    references: ["hooks", "agents"],
  },
  "archive-coordination": {
    observation: "In the coordination room you handled what each research worker needed or brought back: merge a finished search, assign a slice to the worker whose collection holds it, rewrite a brief that leaned on a conversation the worker never saw, retry a timeout once, and report rows plus the gap when the retry was spent. Then the council request ran on those rules while a worker failed.",
    implementation: "Give each Claude Agent SDK subagent an explicit task and scoped tools. A parent conversation’s reasoning is not a substitute for passing the worker the exact dates, IDs and output requirements. Preserve each returned claim with its source and carry forward failures and unchecked scope for reconciliation.",
    transfer: "When one worker fails, decide what remains verified and who can perform the missing read. Keep the distinction between a completed search with no matches and one that never completed.",
    references: ["subagents", "research"],
  },
  "release-review": {
    observation: "In the migration review room you decided how each piece of the migration should be worked: change it directly, plan it first, split it up, resume or branch a session, move findings out of the conversation, or send back a failing test. Then migration weekend ran on those choices, including a session that died at 2 a.m.",
    implementation: "Use plan mode to inspect unfamiliar dependencies before editing a shared contract. Keep alternative investigations isolated by forking a known baseline when appropriate. Test both callers against concrete null and empty-input expectations. Externalize inspected paths, evidence and remaining work before continuing after context has been compacted.",
    transfer: "Compare the cost of exploring together with the risk of parallel edits on a shared contract. Look for the smallest regression test that proves the intended behavior at each affected caller.",
    references: ["sessions", "context", "eval"],
  },
  "repair-shop-tools": {
    observation: "At Sam’s counter you decided, request by request, what each of the three assistants should have: let a call inside its job go ahead, take a tool outside its job off its list, give the parts desk its hold tool, name one tool instead of a whole server, swap the tool that lists every customer for a one-job lookup, put a shared server in the project file and someone’s own server in their settings, and pick the right built-in tool for triage. Then launch day ran on the tool lists you hung on each board.",
    implementation: "A subagent’s tools field is the full set of tools it has; an allow list only lets listed tools run without asking. Name single MCP tools rather than a whole server, and prefer a tool that returns only what the job needs. Servers the team shares go in the project’s .mcp.json, with secrets left to environment variables; a personal server goes in user or local scope. In Claude Code, Grep searches inside files, Glob finds files by name, Edit changes one exact piece of text and Write writes a whole file.",
    transfer: "Decide by the job, not by who is asking: what the assistant must do, the narrowest tool that does it, and whether a configuration belongs to the team or to one person.",
    references: ["mcpConfig", "subagents", "cli", "mcp"],
  },
  "printworks-ci": {
    observation: "The one-millimeter and three-millimeter proofs fell on different sides of the tolerance. The retry added no duplicate finding and a separate reviewer reproduced the relevant contract failure.",
    implementation: "Run Claude Code noninteractively in CI with scoped capabilities and a validated output contract. Encode measurable thresholds and require field-level evidence. Deduplicate findings using a stable key in application code. A separately scoped integration review can expose blind spots shared by local checks.",
    transfer: "Look for the acceptance rule the runner can check, the narrow evidence a reviewer needs and how a retried job avoids repeating an external side effect.",
    references: ["cli", "structured", "eval"],
  },
  "market-close": {
    observation: "At the closing desk you decided what happened to each vendor's extracted record: post a clean one, send one back with its validation error, put risky handwriting in the review tray, run a counter confirmation live or batch an overnight summary, reload a date from its record, and teach an edge case with an example. Then Saturday close ran on those rules.",
    implementation: "Message Batches fit independent requests without a tight interactive deadline. Keep exact dates and record identities in durable structured state across context changes. Allocate human review using observed errors by input type and sample accepted outputs to watch for misses. Claude structured outputs constrain shape; contrasting examples teach a boundary such as a credit note; a validation error fed back to Claude can repair what the source supports, while contradictory evidence needs a person.",
    transfer: "Ask which work has a real deadline, which facts must survive summarization, and where reviewers get the highest benefit under their available capacity.",
    references: ["batch", "context", "eval"],
  },
  "market-rush": {
    observation: "You kept live confirmations on time, moved independent archive requests to batch, used a source-linked date for a new order and budgeted the inspection queue.",
    implementation: "An application can route time-sensitive Messages requests independently from batch work. Join state by record ID when you restore context or receive a batch result. Set review routing using labeled failures in a meaningful slice and include a sample of cases the automatic system accepted.",
    transfer: "When cost, latency and review limits compete, choose which work belongs on each route and verify the resulting totals. Judge each claimed fact against the exact source for the request.",
    references: ["batch", "context", "eval"],
  },
  "support-pilot": {
    observation: "The pilot had to meet p95 and per-resolution cost targets while keeping all disputed cases behind staff approval. It also needed a condition that stopped rollout after an incorrect closure.",
    implementation: "Compare model and workflow candidates against joint service constraints and measure cost per completed resolution. Keep decision authority as a deterministic gate outside the model. Name the owner and observable breach that pauses expansion. Review results for disputed cases separately from routine traffic.",
    transfer: "Use hard acceptance limits to eliminate otherwise attractive candidates. Look for authorized staffing, a monitored failure condition and a reversible rollout.",
    references: ["agents", "models", "eval"],
  },
  "public-permit-discovery": {
    observation: "You located the attachment bottleneck, kept permit issuance with staff and compared candidates by cost per resolution at the same service target before setting a limited rollout.",
    implementation: "Convert stakeholder needs into testable requirements. Measure where work waits before proposing a model change. Compare complete resolution costs including review and rework. Write the proposed scope, staff authority and disqualifying failure in the rollout decision.",
    transfer: "Ask what the sponsor is trying to improve, where the constraint occurs and which outcome the evidence supports. A fast response can leave the permit unresolved.",
    references: ["fluency", "agents", "eval"],
  },
  "library-retrieval-architecture": {
    observation: "At the table you sent an exact number to keyword search and a plain question to search by meaning, cut a manual at each procedure, took a retired revision out of the search, and followed a slow search stage by stage. Then you wrote those choices into the index plan, and it held research day.",
    implementation: "A retrieval system makes the same choices. Chunking: split documents where their structure breaks, and keep each chunk's metadata (identifier, revision, collection) with it. Retrieval: keyword (lexical) matching for exact identifiers, semantic (dense) matching for paraphrases, and both combined as hybrid search. Reranking: a second pass that improves the order and adds latency, so run it only where measurement shows it helps. Version filter: retired content has to be ineligible, not just ranked lower. Tracing: one trace ID through every stage, with timings and statuses, and never the content.",
    transfer: "Exam questions describe a symptom with numbers and ask for the fix that addresses its cause. If the right passage never reaches the model, fix retrieval before touching the prompt or the model. Judge each kind of query on its own slice, and check latency at p95 for the whole request, not the median and not one stage.",
    references: ["retrieval", "eval", "context"],
  },
  "professional-eval-gate": {
    observation: "You tested representative layouts and groups, put comparable traffic in control and candidate cohorts, and stopped promotion when escalation quality failed on a slice despite a higher overall score.",
    implementation: "Use code for checks such as format and required fields. Use an evidence-based rubric for judgment, measure agreement with independent human labels and audit disagreements. Run a canary with comparable assignment and predeclared stop conditions. Record drift and risk by slice over time.",
    transfer: "Ask whether the evaluation measures the downstream decision and whether the test can attribute a difference to the candidate. Inspect the vulnerable slice before accepting an aggregate improvement.",
    references: ["eval", "fluency"],
  },
  "market-scale": {
    observation: "On the merchant’s scales every vendor-file review was weighed in tokens. You sealed the policy and rubric in the cached sack, put the vendor ID and each file’s verified records on the loose pan, and left the transcript and the vendor’s folder on the shelf. You chose the model inside every limit, added test files the faulty builds get wrong, restamped a file from its record, picked the check that measures what actually spiked, and kept the month-end audit on track. March’s 45,000 reviews were then billed from your card.",
    implementation: "Prompt caching reuses an identical prefix up to a cache_control breakpoint, so stable text goes first and anything that changes per request goes after it. Send each request only the facts its decision needs. Choose the cheapest model that meets accuracy, cost and p95 together. A test set catches a faulty build only if it holds items that build gets wrong, each labeled from its source record. Watch cache reads, cache writes and fresh input separately, because a bill total hides which one moved. On a long run, clear old tool results, compact, or keep progress in memory files.",
    transfer: "When spend jumps, ask which part of the input changed: cache reads, cache writes or fresh tokens. When a boundary fails, ask whether the test set has look-alikes on both sides of it, each labeled from its record.",
    references: ["models", "caching", "tokens", "eval"],
  },
  "tenant-tools": {
    observation: "You chose the callers that could use each capability, kept the archive transfer on its existing interface and checked that a tenant could see only scoped records.",
    implementation: "Derive the tenant from authenticated server-side identity. Check permission before retrieval and execution. Scope both what the host discovers and what the endpoint can do. MCP can expose an authorized portability layer. A deterministic transfer can stay on the existing API if a model does not add value.",
    transfer: "Identify whether the question needs a shared callable capability or a fixed transport. Confirm identity, tenant selection, discovery and execution independently.",
    references: ["mcp", "mcpConfig", "auth"],
  },
  "community-controls": {
    observation: "You held the changed amount for matching approval, kept diagnostics limited to metadata, checked each stored copy for deletion, and left an unavailable result visibly uncertain.",
    implementation: "An approval record binds actor, target and proposed action, including a material parameter such as amount. A changed action needs a new matching approval. Trace data across input, output, storage and logs, and apply the relevant retention and deletion control at each store. Use diagnostic IDs to correlate events without copying case details.",
    transfer: "Look for the exact authorized action and follow retained copies through the system. A receipt confirms only the outcome and scope it records.",
    references: ["privacy", "hooks", "mcp"],
  },
  "regional-operations": {
    observation: "Release r17 moved W-19’s tools to an account that can’t write, so every save was refused, residents needed a person within ten minutes, and Devon’s shift would take over at 18:00 with only what was written down. At the handover desk you paged on-call, got residents to a person, found what the account had lost, and filled Devon’s packet. You also restarted last night’s import at the stage that failed, tightened W-19’s instructions, shipped the review steps as a plugin and named who owns Claude’s changes. Devon then worked the next incident from your binder alone.",
    implementation: "An incident runbook names the on-call owner first and gives people a manual path that doesn’t repeat work when the service returns. Compare the agent’s account and permissions across releases before touching its prompt. A handoff packet names the release, the pinned model ID and the instructions version, with a replay, the tests to rerun and who to call. Resume staged work from the last finished stage. Share Claude Code steps across repos as a plugin, run unattended jobs in dontAsk with only the commands they need, and keep a named person accountable for each change Claude writes.",
    transfer: "Read the incident and the handoff together: who acts now, which path still works for residents, what changed between the working and the failing release, and what the next operator can reproduce without asking you.",
    references: ["settings", "plugins", "skills", "eval"],
  },
  ...developerProfessionalDebriefs,
};
