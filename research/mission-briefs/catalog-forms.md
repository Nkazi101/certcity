# Conversion brief: catalog-forms ("Scope workers and their catalog connectors")

Mission id `library-workers`, track developer-foundations (CCDV-F), shape `forms`. Desk `components/forms-desk.tsx`, pack `lib/missions/packs/catalog-forms.ts`, logic `lib/missions/catalog-forms.ts`, room `lib/scene/forms-room.ts` (registered as `forms` in `lib/scene/mission-rooms.ts`; the room kind is `archive`, so the residents are Reese Park at (1.14, 1.34) and Ben Carter at (4.84, 1.28), from `lib/claude/mission-experiences.ts`).

Prepared 2026-11-29 from a read of the files above, the reference desks (`night-watch-desk.tsx`, `handover-binder-desk.tsx`, `catalog-desk.tsx`) and the shared kit. Nothing here was checked in the browser. The stage 2 and 3 numbers come from running the pack's own logic (`playSpec`) on the sound spec and on last quarter's spec, using the transpile approach in `scripts/check-forms.cjs`.

**Revision 2 (same day), after a critic's review.** Changes: the policy, search and procedure evidence now describes the situation instead of repeating the right answer's words (§4). The update item says when the Skill got its steps, so the wrong answer is wrong at that moment (§4). Procedure and update now use plain answers; RoomChoices only for policy and search. Results on spec-driven days now come from the setting that caused them, not from the route alone (§5, §8). Facts 4, 8, 10, 12, 13 and 19 are corrected, and rows 27 to 30 are new. In particular, the brief no longer says Claude can't read resources (§2). Report answers and results are reworked: the log answer is now a real temptation, the 8,000-token packet has a stated reason, and tokens are given in pages. The exam keys are rebalanced to 2/3/3/3 (§7).

---

## 1. Value verdict: **ok** (strong once converted)

### What it trains

| Pack code (guide v1.1) | v1.1 objective name | December 7 code | December objective name | Kinds |
|---|---|---|---|---|
| 1.3 | Use agent patterns and frameworks | **1.3** | Diagnose agent patterns (subagent isolation family) | unfinished, empty, failed |
| 6.1 | Engineer context | **6.1** | Manage long-running context ("push reading-heavy work into subagents") | finding |
| 8.2 | Develop MCP servers | **8.2** | Develop and integrate MCP servers ("actions as tools, readable context as resources, reusable workflows as prompts") | policy, search |
| 8.3 | Choose an agent extension | **8.3** | Select a capability mechanism | procedure, update |

The crosswalk is the identity map, but it must still be passed as `SkillCopy.december = { "1.3": "1.3", "6.1": "6.1", "8.2": "8.2", "8.3": "8.3" }`. Without it `skillKit` omits the lesson links for a dated track (`lessonCode` returns undefined when `dated && !copy.december`).

Secondary December objectives the same items touch (shown only in concept notes or exam items, since `SkillCopy.december` maps one code to one code):
- failed: Dec 2.4 "Build resilient integrations" (a 503 is a temporary failure, so you retry rather than report "nothing found"), and Dec 8.1 "Design tools and response contracts" (a failure comes back as an error, not an empty result).
- finding: Dec 6.4 "Ground answers and cite sources".
- procedure and update (how a Skill is described, who can start it, its supporting files): Dec 3.2 "Customize and distribute extensions". The pack can't carry a 3.2 code, because v1.1 CCDV-F domain 3 has only 3.1. Leave the mapping at 8.3 → 8.3 and name 3.2 in the update kind's `examTerm` ("Skill supporting files (Dec guide 3.2)").

The objectives are on the blueprint and carry weight: CCDV-F December domains 1 (17%), 6 (15%) and 8 (10%).

### What a learner gets that a practice question can't give
- **The packet gauge.** A helper's log visibly floods the editor's 8,000-token packet, and a cited entry barely moves it. Exam items about "return structured findings, not transcripts" only describe this.
- **The draft board.** Getting a status wrong becomes a sentence in the report that isn't true ("PHOTOGRAPHS: NO RECORDS ✕"). "No records" versus "not checked" becomes a fact about the world, not a label.
- **Stage 2's form, with the Eastside trap.** A district enum that's too narrow passes the normal morning (its one search is Eastside) and fails five searches on the big day. Stage 3 checks the learner's own setting against a day they haven't seen, which a single exam item cannot do.
- **The Skill binder.** It shows "NOT LOADED" for a vague description or a Skill only staff can start, and a red ✕ on the photograph step when the steps were copied into SKILL.md.

### What is weak today (each with the fix in this brief)
1. **The decisions read off the card.** The event line says "failed · archive API returned 503" or "finished · 0 matching records", so the status is printed on the card. The real skill is spotting a helper whose last words say "nothing found" when its calls failed. **Fix:** each report shows the helper's last words as the headline and its search calls as a fact. A failed helper's last words read "Done. 0 records returned." (§4). The same rule now applies to every kind: the evidence describes the situation, and no fact line repeats the right answer's words (§4, "Word-match check").
2. **Two lessons share one move list.** Reports offer four "packet moves", everything else four "mounts", and the learner is never told why. **Fix:** a question per kind of item, with answers drawn from that item's routes (§4). Day one covers reports only (§8).
3. **The policy premise is misleading (it teaches MCP wrongly).** "The reader app opens policy://lending … and showed Ines the lending policy" casts MCP as a way to show a document to a person. Per the MCP spec, resources "provide context to language models", and the host application decides how to use them. **Fix:** the reader app (an MCP client) brings the policy into Claude's context at the start of a chat. Claude then answers a loan question from the current policy (§2, §4).
4. **Jargon before meaning.** "Worker", "editor", "accession", "coverage", "stamp", "mount", "rack", "tokens" and "503" are never tied to real terms or plain meaning. **Fix:** plain words first, the real term after (helper → subagent; editor → the Claude writing the report; record number → accession; "searched / not checked" → the `coverage` enum; "14,200 tokens (about 20 pages)").
5. **Stage 2 is eleven radio parts on one scroll, starting blank, and two of them are trivia.** One is the tool name with a space, the other a missing `"type": "object"`. Neither is met at the table, and both are obvious once read. **Fix:** cut both and run eight pages, one setting each, starting from last quarter's setup (§5).
6. **The exam items are short and give the key away.** The median stem is 59 words, options average 16.8 words, and the right option is strictly the longest in 7 of 11. Keys are skewed a:6, b:3, c:1, d:1 (§7).
7. **The people don't act.** Reese and Ben run the generic work loop (§3).

No kind should be cut. The update kind earns its place: supporting files versus copied steps is a real exam distinction, for two reasons the docs give. One copy to maintain, and supporting files cost no context until read (§2 rows 12, 28).

---

## 2. Fact check

Verdicts against official docs. "Correct" means the claim matches the source as written.

| # | Claim (where) | Verdict | Source | Corrected wording / note |
|---|---|---|---|---|
| 1 | Resource: "read-only content an app opens by URI" (pack `conceptNotes.policy` L85; logic `movesFor` L28; route hint L64) | Correct | https://modelcontextprotocol.io/specification/2025-11-25/server/resources ("application-driven", `resources/read` by `uri`) | Keep, but the concept note should lead with what it's for: "context the host app brings into Claude's context" (row 3). |
| 2 | "A tool is for Claude to decide to call, and a prompt is a template a person picks" (L85) | Correct | https://modelcontextprotocol.io/specification/2025-11-25/server/tools ("model-controlled"); https://modelcontextprotocol.io/specification/2025-11-25/server/prompts ("user-controlled … for example, as slash commands") | Keep. |
| 3 | Premise: "The reader app opened policy://lending … and showed {reader} the lending policy" (L224); "The reader app opens one fixed document" (consumersPaper L491); card "consumer: the reader app" (L473) | **Misleading** | Resources spec: resources "share data that provides context to language models"; "host applications determining how to incorporate context based on their needs" | Reframe: "The reader app brings policy://lending into Claude's context when a chat begins." Right result: "The reader app put policy://lending into Claude's context when {reader}'s chat began, so Claude answered from the current policy." |
| 4 | "A fixed address can't take a district" (conceptNotes.search L90) | **Misleading** | Resources spec, "Resource Templates" (parameterized URIs, RFC 6570), and its list of ways a host may use resources, including "automatic context inclusion, based on heuristics or the AI model's selection"; https://code.claude.com/docs/en/mcp, "Use MCP resources" ("Claude Code automatically provides tools to list and read MCP resources when servers support them") | **Revised (rev. 2).** Never say Claude can't read a resource. Wording: "A resource is context, and the host app decides how it reaches Claude. A search whose inputs Claude chooses on each call (which district, which title) is what a tool is for: its inputSchema names those inputs." |
| 5 | Tool = "a name, a description and an inputSchema that declares the district" (L90; L65; logic L29) | Correct | Tools spec, Tool data type | Keep. |
| 6 | `inputSchema` must have `"type": "object"` ("Left out" option fails; logic L92–95, `toolTakes`) | Correct | https://modelcontextprotocol.io/specification/2025-11-25/schema (Tool.inputSchema `type: "object"`); Tools spec ("MUST be a valid JSON Schema object") | Correct, but trivia. Cut from stage 2 (§5). |
| 7 | "search holdings" (with a space) is an invalid tool name (logic L88–91) | Correct in effect | Tools spec, "Tool Names" ("SHOULD NOT contain spaces"); https://platform.claude.com/docs/en/agents-and-tools/tool-use/implement-tool-use (Claude API name regex `^[a-zA-Z0-9_-]{1,128}$`) | The MCP spec says SHOULD NOT; it's the Claude API that rejects the name. Trivia, so cut from stage 2. |
| 8 | `enum: ["Eastside"]` makes other districts fail (logic L100–103; proof q-input-schema b) | Correct | Tools spec: the inputSchema defines the expected parameters; Security ("Servers MUST validate all tool inputs"); Error Handling (input validation errors come back with `isError: true`) | **Revised (rev. 2).** The usual path is that Claude, reading the schema, only ever sends Eastside. Server refusal is the fallback. Result wording: "Claude could only ask search_holdings about Eastside, so {reader}'s {district} question went unanswered." |
| 9 | "Claude sees each Skill's description and loads its body when a request matches" (L95, L390; logic L31) | Correct | https://code.claude.com/docs/en/skills ("Description in context, full skill loads when invoked"); https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview (Level 1 metadata "Always (at startup)"; "The `description` is what Claude matches your request against") | Keep. |
| 10 | `disable-model-invocation: true` = "Only a person, by name" (logic L117; q-skill-trigger) | Correct | code.claude.com/docs/en/skills, invocation table: "You can invoke: Yes · Claude can invoke: Not on its own · Description not in context, full skill loads when invoked" | **Revised (rev. 2).** Every wording must keep "a person can still start it with /collection-review". Never write "the skill never loads" without "unless someone types /name". The pack's "stops Claude from loading it at all" (q-skill-trigger rationale) is right as written. |
| 11 | Skill at `.claude/skills/collection-review/SKILL.md` shared by three desks (L382; logic L105) | Correct for Claude Code | code.claude.com/docs/en/skills (project skills in `.claude/skills/<name>/SKILL.md`); agent-skills overview, "Sharing scope" (Claude Code: personal or project-based) | In "More details", say the three desks work in one shared project folder. |
| 12 | "A Skill whose body points at the file picks that up at every desk" (L110; L402) | Correct, with the reason stated precisely | Agent Skills overview: Level 3 resources "As needed · None until accessed · Reference files load into context when read", "Claude accesses these files only when referenced"; code.claude.com/docs/en/skills: "Claude Code does not re-read the skill file on later turns" | **Revised (rev. 2).** Don't claim file watching. Wording: "checklist.md is read when each review runs, so a review started after 11:00 reads today's six steps." (Claude Code's live change detection covers skill directories, but a loaded skill isn't re-read on later turns. The mission doesn't depend on either.) |
| 13 | "The description is for deciding when to use the skill; steps there sit in every session's context" (q-skill-pointer c, L398) | Correct | code.claude.com/docs/en/skills ("the combined `description` and `when_to_use` text is truncated at 1,536 characters in the skill listing"); agent-skills overview (`description` "Maximum 1,024 characters" in the API frontmatter) | **Revised (rev. 2).** Name the surface whenever a number is quoted. Claude Code: listing cut off at 1,536 characters. Claude API: description limit 1,024 characters. All of this mission's items are set in Claude Code. |
| 14 | "The worker read in its own context; the editor only sees what it hands back" (L75; L306) | Correct | https://code.claude.com/docs/en/sub-agents ("Each subagent runs in its own context window"; "returns only the summary") | Keep. In Claude Code a subagent returns only its summary, so "hand the editor its whole log" only exists in a coordinator the developer wrote. The finding item says so in More details: "Our coordinator code decides what goes into the editor's packet." |
| 15 | Accumulated stale output degrades performance "well inside the window" (q-history b explanation, L313) | Correct | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents ("finite resource with diminishing marginal returns", "context rot") | Keep. Also the stage 1 finding result (row 30). |
| 16 | "190,000 tokens is well within the model's context window" (q-history option b, L313) | Correct for current models, a trap for older ones | https://platform.claude.com/docs/en/about-claude/models/overview (current models 1M; Haiku 4.5, Sonnet 4.5 and Opus 4.5 are 200K) | Say "well under the model's 1M-token context window" so it doesn't read as false on a 200K model. |
| 17 | "enable compaction at 150,000 tokens" (q-worker-history b, L289) | Correct | https://platform.claude.com/docs/en/build-with-claude/compaction-threshold (default trigger 150,000 input tokens, minimum 50,000, beta `compact-2026-01-12`) | Keep. |
| 18 | Resources are "application-controlled context addressed by URI … tools are model-controlled … prompts are user-invoked" (q-primitives a, L360, L366) | Correct | MCP resources, tools and prompts specs | Keep. |
| 19 | "fixed resource URIs do not" supply parameters (q-primitives c rationale, L362) | **Misleading** | Resources spec, Resource Templates; code.claude.com/docs/en/mcp (Claude Code reads resources with a tool) | **Revised (rev. 2).** "A search over title, author and branch needs inputs Claude chooses on each call. A fixed URI returns the same content every time; a tool is the primitive meant for the model to call with arguments it picks." |
| 20 | "a resource is static context the client must choose to load" (q-skill-or-mcp d rationale, L411) | **Inaccurate** ("static") | Resources spec (subscriptions, `notifications/resources/updated`) | "A resource is context the host app decides how to bring in; nothing in it tells Claude when to follow the checklist as a procedure, which a Skill's description does." |
| 21 | "Package the checklist as a Skill … all three clients can use" (q-skill-or-mcp b, L409) | Correct, with one omission | Agent Skills overview, "Custom Skills do not sync across surfaces"; "Claude API: No network access" | Key text: "…as a Skill installed in each client…". Add to the rationale for a: "a Skill on the API has no network access, so it can't do the live lookup itself." |
| 22 | "The archive API came back 503 and the worker never searched … I can re-run it" (L105; failures data L141–142) | Correct (HTTP semantics, not a Claude API claim) | RFC 9110 §15.6.4, 503 Service Unavailable (temporary): https://www.rfc-editor.org/rfc/rfc9110#name-503-service-unavailable | Keep, and add in plain words: "503 means the archive was down for a while: try again later." Never imply it's Claude's API (Claude's overload is 529). |
| 23 | Packet holds 8,000 tokens; transcripts 2,100–14,200 tokens (L48, data) | Fictional, consistent | n/a | **Revised (rev. 2).** Give the 8,000 a stated reason in the packet paper: "Our coordinator sets the drafting step to read at most 8,000 tokens, to keep it fast and cheap." Show tokens with pages the first time: pages = max(1, round(tokens / 700)), so 14,200 tokens is about 20 pages. That matches `copy.first`'s "twenty pages". |
| 24 | Prompt template: "a template card a person picks from a menu" (logic L30) | Correct | Prompts spec | Keep. |
| 25 | `resources: [{ uri, name }]`, `tools: [{ name, description, inputSchema }]` (logic L79–86) | Correct (simplified) | Resources and tools specs (Resource needs `uri` and `name`; Tool needs `name` and `inputSchema`) | `tools: [{ name: "get_lending_policy" }]` (L80) lacks an inputSchema. Write `{ name: "get_lending_policy", inputSchema: { type: "object" } }`. |
| 26 | "Staff got a search template, but Claude can't run a search mid-conversation" (L266) | Correct | Prompts spec (user-controlled) | Reword to match the answer: "The search became a template only staff can pick, so Claude had nothing to call. {reader} waited for a callback." |
| 27 | (rev. 2, guard) Any wording that Claude cannot read a resource | Would be **false** | code.claude.com/docs/en/mcp: "Claude Code automatically provides tools to list and read MCP resources when servers support them"; resources are also @-mentionable and fetched "as attachments when referenced"; the permission is `ReadMcpResourceTool` | Teach the difference as who it's designed for: resources are application-driven context; tools are the model-controlled primitive with arguments. Check q-input-schema d's rationale ("Claude can't send a title search to a fixed address mid-conversation"): replace it with "A fixed address per district returns the same content every time; it can't take the title Claude is looking for, which a tool's arguments can." |
| 28 | (rev. 2, new teaching) Supporting files keep SKILL.md short and cost nothing until read | Correct | Agent Skills overview, Level 3 "None until accessed", "Files don't consume context until accessed"; code.claude.com/docs/en/skills, "Add supporting files" ("keeps `SKILL.md` focused on the essentials … Large reference docs … don't need to load into context every time the skill runs"; tip: keep SKILL.md under 500 lines) | Add to the update concept note, the update rule and q-skill-pointer. The freshness reason ("one copy") is true but not specific to Skills; exam items on supporting files usually turn on context cost. |
| 29 | (rev. 2) A tool is model-controlled: whether and how often it runs is up to Claude | Correct | Tools spec ("model-controlled … the language model can discover and invoke tools automatically") | Basis for the policy → tool result, worded the same in stage 1 and q-primitives: Claude called get_lending_policy on several turns, re-reading all 14 pages each time. |
| 30 | (rev. 2) Bulk log degrades the next step even when it fits | Correct | effective-context-engineering article (context rot); sub-agents ("the verbose output stays in the subagent's context while only the relevant summary returns") | The finding → log result says the line is buried ("one line in 14,200 tokens of log"), not "never reached". |

Not found in the docs and not claimed by the mission: nothing. Every technical claim above has a source.

---

## 3. What the room shows and must keep

**Way of answering.** Way 2 in the synthesis (one vocabulary, a labelled choice). It becomes a question per kind with three direct answers. For **policy and search**, the answers act at **places in the room**: the cabinet's three windows. Those use `RoomChoices` (labels in the room, answers in the box). **Reports, procedure and update use plain answers.** The consequence of a report plays out on the rail, the gauge and the draft board. Procedure and update would otherwise put two answers on one place (the binder), which doesn't help anyone choose. There the binder shows the result instead.

**What the room carries of the lesson (keep all of it):**
- **The envelope on the rail** (forms-room L178–183, L286–298). A cited entry is a thin card; a log is four times thicker (`scale.z = 4`). Colour: grey NO_RECORDS, amber INCOMPLETE, red glow on harm.
- **The packet gauge** (L90–118). It fills against the red 8,000 ring, turns red, spills paper and pulses. This is the 6.1 lesson in one object.
- **The editor's draft board** (L120–124, L193–208). Each line is stamped ✓ CITED, GAP, SEARCHED or ✕ (red strike-through).
- **The catalog cabinet** (L126–158). RESOURCE is a glass case with the policy, TOOL a service window with the `search_holdings` form (the district written in; SENT or REJECTED), PROMPT a rack of template cards. Lamps go green when mounted and red when someone was turned away.
- **The reader at the glass case** (L159–166) appears on a policy item. She glows red if turned away.
- **The Skill binder on the lectern** (L168–176, L230–248). It lists the steps (5 or 6), shows NOT LOADED, or puts a red ✕ on PHOTOGRAPH CONDITION when stale.
- **The worker desk lamps** (L78) go red when a desk's report was mishandled.
- **The Eastside trap** in stage 2 and 3 (§5).

**What is missing and has to be built:**
1. **Points for `RoomChoices`.** Export `formsPoint(id: "resource" | "tool" | "prompt" | "binder" | "gauge" | "draft" | "desk0" | "desk1" | "desk2", height?)` from `forms-room.ts`, built from `windowX`, `face`, `lectern`, `gaugeAt`, `boardAt` and `deskX` (same pattern as `watchPoint`). Stage 1 uses only resource, tool and prompt. The rest are for camera focus and Reese's routine.
2. **Camera.** Return `focus()` and `zoom` from `buildFormsRoom`. Focus goes to the envelope while it rides, then the landing; on a catalog move, the window acted on; on a review, the lectern; with no move yet, the cabinet's centre (policy, search) or the lectern (procedure, update). Suggested zoom 1.6.
3. **An arrival state.** Add `FormsScene.arriving: { kind: Concept; desk: number } | null`, folded from `current` before the answer. For a report, the desk lamp glows amber and the paper in its typewriter lifts. For a policy item, the reader stands at the glass case before the answer (today she appears only after it). For a search item, the district is written on the tool form in grey. For a review, the binder opens: a blank page for procedure; for update, the binder's five pages beside a "checklist.md · 6" slip on Reese's desk.
4. **The people act the work** (`drivesResidents: true`, using `Routine` from `lib/scene/routine.ts` the way `catalog-room.ts` L335–360 does):
   - **Reese** (resident 0) works at the editor's desk. Rest stop: (3.0, 0.45), facing the landing (2.55, −0.2). After a report lands, she walks to the landing, picks up the envelope (`hold`), and walks to the draft board stop (4.1, −0.95, facing the board) while the line is written. If the gauge spills, she crouches at the spill (1.3, −0.7). On an INCOMPLETE result she walks to that worker desk (deskX[i], −1.7) and taps the typewriter (re-run), then returns. On a review item she walks to the lectern (6.15, −0.55).
   - **Ben** (resident 1) works at the cabinet. Rest stop: (−0.85, 2.45), facing the cabinet's face. On a catalog move he walks to the window acted on (windowX[id], 2.35) and slides the card in. If that window turned someone away, he turns toward the reader and shakes his head ("talk" activity).
   - Check every route at 1440×900 against the cabinet (x −2.2..0.5, z 1.27..1.82), the gauge (1.8, −1.05) and the rail posts. Keep both of them off the RoomChoices labels.
5. **Fix the scene fold for catalog kinds** (`formsScene` in the logic file L255–261). Today any `text` route on a non-report lights the PROMPT rack. For procedure and update, `text` means "a Skill only staff can start" or "steps kept in SKILL.md", so it must not light the prompt rack: skip the window assignment and let the binder alone show it (`run: "none"` / `"stale"`, already folded). `resource` on procedure or update still lights the resource window red (the checklist sat there unopened), which is a real consequence.

---

## 4. Stage 1 design (`floorStory`-style `HandStory<FormItem>` in the desk)

**Shell.** `TalkHand` with `inRoom: true` for every item (the box goes bottom-left, the room stays whole; the gauge and the cabinet are the consequence). `custom` returns `RoomChoices` for policy and search, and `null` for every other kind, so `TalkWork` falls back to `answers` (`model.custom ?? <Moves/>`, work-layouts L221). Answers are ordered with `arranged(item.id, …)` so the right one moves around.

**Word-match check (rev. 2, applies to every kind).** No fact line, speaker line or headline may share a distinctive phrase with the right answer's label or detail. The evidence states the situation (who needs it, what changes, what the helper's calls did). The answers state the mechanism. Run this as a test over the generated items: for each item, list 3-word phrases common to (speaker + facts) and the right answer, and fail on any match other than names (district, title, worker, `checklist.md`).

**Plain units.** Wherever tokens appear in stage 1, show pages too: `{tokens} tokens (about {pages} pages)`, pages = max(1, round(tokens / 700)). The first item of each day shows the unit in full; later items may drop the pages.

**Story-level copy.**
- `title`: "The drafting table"
- `open`: "Open today's table"
- `intro` (above the first item only, 25 words): "Search helpers each check one collection. The editor is the Claude writing the report, and it sees only what you send it."
- `returning`: build it in the desk from the day's newly unlocked kinds (TalkHand ignores `copy.unlock`). Day 2: "Readers and desks need things from Ben's catalog server today: the lending policy, holdings searches, and the quarterly review." Day 3: "The archive started failing this morning, and I changed the review checklist at 11:00."
- `watch`: "Watch the room: it shows where that landed."
- `nextLabel`: "Next piece"
- `next`: "Write the spec"
- `readings`: `[{ label: "Editor's packet", value: tokens, of: "8,000", bad: tokens > 8000 }]`, plus "{n} lost or unchecked", bad, when n > 0.

### Kind: finding (speaker Reese)
- **Line:** "{worker} finished the {collection} and is about to hand its work to the editor. The editor will only see what {worker} hands over." (24 words)
- **Box:** kind "{worker}'s finding"; headline `“{claim}.”`; facts: ["Where it's written", `{source}`], ["Its full log", `{logTokens} tokens (about {pages} pages)`]. **More details:** "Record number (accession): {accession}. Finished {time}. Helpers are Claude sessions (subagents), each searching in its own context. Our coordinator code decides what goes into the editor's packet; the drafting step reads at most 8,000 tokens, to keep it fast and cheap." plus the packet paper.
- **Question:** "What should {worker} hand the editor?"
- **Answers:**
  - `verified`: "The claim, its record number and its source" / "A few lines the editor can cite."
  - `text`: "Its whole log, so the editor can check every step" / "About {pages} pages of it."
  - `incomplete`: "Nothing yet: have Reese check the source first" / "The section waits for her."
- **Hints:** 1. "Compare the size of the log with the one line the report needs from it." 2. "The editor can only cite what it can find. Hand on the finding with its source, not the reading behind it."
- **Rule after a right move:** "Hand on the finding and where it came from, not the reading that found it. Even when a log fits, it buries the line that matters."
- **Consequences (replace in `rightText`/`reportMiss`):**
  - right: "The editor got three lines: the claim, {accession} and {source}. The report cites it."
  - text: "The packet took {logTokens} tokens of log for one checked line. {accession} was buried in it, and the draft cited nothing for it." (burying, not cut-off: row 30)
  - incomplete: "The report lists the {collection} as not checked, and Reese spent six minutes re-checking what {worker} had already found."

### Kinds: empty, unfinished, failed (look alike: one question, one answer set; speaker Reese)
- **Line (same for all three):** "{worker} was searching the {collection}, and the editor is about to write that section. What we send now is all it will know." (25 words)
- **Box:** kind "{worker}'s last word"; headline and facts per kind (new pack fields `lastWord`, `calls`, `finished` on `Report`):

| Kind | Headline | "Search calls" | "Finished" |
|---|---|---|---|
| empty (SHIP-3 / CEM-1 / TAX-6) | “Done. 0 matching records.” | 12 of 12 answered / 6 of 6 answered / 9 of 9 answered | 10:15 / 13:58 / 11:05 |
| unfinished (MAP-4 / DEED-2 / PLAN-2) | (no word since 09:02) / (… 13:40) / (… 11:30) | 4 sent, none back / 2 sent, none back / 3 sent, none back | not yet: the editor writes at 09:30 / 14:10 / 12:00 |
| failed (PHOTO-7 / ORAL-1) | “Done. 0 records returned.” | 3 of 3 failed: the archive was down (503) | 10:20, gave up / 12:40, gave up |

  **More details:** "Its log: {logTokens} tokens (about {pages} pages)." For failed only, add: "503 means the archive was down for a while; it says nothing about what the {collection} hold." Plus the packet paper.
- **Question:** "What should the report say about the {collection}?"
- **Answers (same three for all three kinds):**
  - `no-records`: "Searched: nothing there" / "The report says so plainly."
  - `incomplete`: "Not checked: show the gap" / "The report shows a gap; Reese re-runs it later."
  - `text`: "Send its log and let the editor judge" / "About {pages} pages; the editor reads it all."
  (rev. 2: the log answer no longer calls itself wrong. It is a real temptation, because "let the reader of the evidence decide" is the misconception the exam tests. It is never right here, for a reason the result shows mechanically.)
- **Hints (per kind, same first hint for all three so they stay alike):** 1. "Read the search calls, not just the last word. Did its searches get answers?" 2. empty: "A search that finished and found nothing is a real result." unfinished: "No word back isn't 'nothing found'. A gap has to show as a gap." failed: "A failed call isn't an empty search. The archive never answered, so nothing was searched."
- **Rules after a right move:** empty: "Finished and found nothing: say it was searched." unfinished: "No word back means not checked: show the gap and run it again." failed: "A failed search is a gap, not a result: show it and retry once the archive is back."
- **Consequences (replace):**
  - empty → no-records ✓: "The report says the {collection} were searched and held nothing. That's what {worker} found."
  - empty → incomplete: "The report calls the {collection} not checked, and Reese re-ran a search that had already finished empty."
  - empty → text: "The editor dug '0 matching records' out of {logTokens} tokens of log and got it right, but that one line cost {logTokens} of the 8,000 the drafting step reads." (a miss on cost, no stake, 2 minutes)
  - unfinished → incomplete ✓: "The report shows the {collection} as not checked yet, and Reese re-ran {worker}."
  - unfinished → no-records: "The report says the {collection} were searched and held nothing. {worker} never finished, so nobody knows what they hold."
  - unfinished → text: "{worker}'s log stops mid-search. The editor took the last results in it as the answer and wrote the {collection} up as checked."
  - failed → incomplete ✓: "The report shows the {collection} as not checked: the archive was down. Reese re-ran {worker} once it was back."
  - failed → no-records: "The report says the {collection} were searched and held nothing. {worker} never got an answer: the archive was down."
  - failed → text: "The editor read the log's last line, 'Done. 0 records returned.', and wrote that the {collection} hold nothing." (the real failure: a misleading final message)
- After the result, `examTerm` fades in the real words: `coverage: no_records` / `incomplete` (existing tag line).

### Kinds: policy and search (look alike: one question shape, one answer set; speaker Ben; RoomChoices)
- **Line:** policy: "{reader} is about to start a chat in the reader app. Claude will need the lending policy from her very first message." (21 words). search: "{reader} is chatting with Claude in the reader app. Claude is about to look for the {title} in {district}." (19 words)
- **Box (rev. 2: situation, not mechanism):**
  - policy: kind "What every chat needs"; headline "The lending policy · 14 pages"; facts: ["Who needs it", "every reader: the same text for all"], ["How often it changes", "twice a year"].
  - search: kind "What {reader} asked"; headline `“{line}”`; facts: ["Changes with each question", "the district and the title"], ["Holdings", "change daily across 4 districts"].
  - **More details:** the consumers paper, rewritten: "The reader app is an MCP client: it connects to Ben's catalog server and decides how the server's documents reach Claude's context. Claude can also call the server's functions with inputs it picks."
- **Question:** policy: "How should the catalog server offer the lending policy?" search: "How should the catalog server offer this search?"
- **Answers (same three for both; each a place on the cabinet; rev. 2 wording, so no line repeats a fact):**
  - `resource`: "Publish it at a fixed address" / "The app reads it into Claude's context." / place "Resource window" `formsPoint("resource")`, side up, lift 40
  - `tool`: "Make it a function Claude calls" / "Claude picks when, and what to send." / place "Tool window" `formsPoint("tool")`, side down, lift 44
  - `text`: "Make it a template staff pick" / "A person chooses it from a menu." / place "Template rack" `formsPoint("prompt")`, side up, lift 56
  - Flag: policy, "{reader} is here" at the reader's spot (windowX.resource, face + .85); search, none.
- **Hints:** policy: 1. "Does anything change from one reader to the next? When is it needed?" 2. "In MCP, the host app decides how a resource reaches Claude's context, Claude decides when to call a tool, and a person picks a prompt." search: 1. "What changes from one question to the next, and who knows it when the question comes in?" 2. Same rule as policy.
- **Rules after a right move:** policy: "Context every chat needs, the same for everyone, is a resource: the app brings it into Claude's context." search: "A lookup whose inputs Claude chooses on each call is a tool, and its inputSchema names those inputs."
- **Consequences (replace):**
  - policy → resource ✓: "The reader app put policy://lending into Claude's context when {reader}'s chat began, so Claude answered from the current policy."
  - policy → tool: "The policy sat behind a function Claude decides when to call. In {reader}'s chat it called it on six turns, re-reading all 14 pages each time." (row 29; the same failure q-primitives describes)
  - policy → text: "The policy became a template someone must pick from a menu. Nobody did, so Claude answered {reader} without it."
  - search → tool ✓: "Claude called search_holdings with district {district}: {hits} the {title}."
  - search → resource: "The holdings sat at one fixed address that returns the same list every time. {reader}'s question about {district} went unanswered."
  - search → text: "The search became a template only staff can pick, so Claude had nothing to call. {reader} waited for a callback."
  - Stamped routes no longer appear for these kinds (drop the `stamped` branches from stage 1; keep them for safety).
- **Word count (rev. 2 estimate).** Policy: speaker 21, kind and headline 9, facts 11, flag 3, question 9, answers 40, room labels 6. That's about 99, under 110. Search: about 100. The policy box carries the flag, so check at 1440×900 that the box doesn't scroll in its `inRoom` position.

### Kind: procedure (speaker Reese; plain answers)
- **Line:** "A librarian at the {desk} desk just typed this to the desk's Claude. It's about to decide what steps to follow." (21 words)
- **Box (rev. 2):** kind "What the librarian typed"; headline `“{line}”` (for example “Begin this quarter's maps review.”); facts: ["Slash commands", "nobody here types them"], ["The steps", "checklist.md, kept by Reese"]. **More details:** "All three desks work in one shared project folder; Skills live in .claude/skills/." plus the checklist paper.
- **Question:** "How should the review reach this desk's Claude?"
- **Answers:**
  - `skill`: "A Skill Claude loads when a request fits" / "Its description names quarterly reviews." (13 words)
  - `text`: "A Skill that starts only when named" / "Someone types /collection-review to begin it." (13)
  - `resource`: "A document on Ben's catalog server" / "At a fixed address, beside the lending policy." (14)
- **Hints:** 1. "Look at how librarians start a review. What do they actually type?" 2. "Claude loads a Skill on its own when a request fits its description. A Skill set to start only by name waits for someone to type /name."
- **Rule after a right move:** "A Skill whose description says when to use it loads by itself when a request fits."
- **Consequences:**
  - skill ✓: "The {desk} desk's Claude matched the request to collection-review, loaded it, and ran checklist.md's five steps."
  - text: "collection-review only starts when someone types /collection-review. Nobody here does, so the {desk} desk's Claude made up its own review."
  - resource: "The steps sat on Ben's catalog server, and nothing told the {desk} desk's Claude to use them. It made up its own review."
- **Word count:** about 90.

### Kind: update (speaker Reese; plain answers)
- **Line:** "I added a photograph step to checklist.md at 11:00. The {desk} desk is about to start its review." (18 words)
- **Box (rev. 2: says when the Skill got its steps, so the decision is decidable now):** kind "The review Skill"; headline "collection-review · steps copied into SKILL.md at 08:00"; facts: ["checklist.md", "6 steps since 11:00; Reese edits it every quarter"], ["Started by", "Claude, when a review request fits"]. **More details:** the 08:00 SKILL.md body (five steps) and the 11:00 checklist paper (six steps), side by side.
- **Question:** "How should collection-review hold its steps from now on?"
- **Answers (each describes the arrangement, not a one-off fix):**
  - `skill`: "Read checklist.md each time it runs" / "Reese's edits reach every desk." (11 words)
  - `text`: "Keep the steps in SKILL.md itself" / "Claude has them the moment it loads." (13) A real temptation: inline steps load at once, so the Skill feels self-contained.
  - `resource`: "Put checklist.md on Ben's catalog server" / "At a fixed address, beside the lending policy." (14)
- **Hints:** 1. "Compare when the Skill got its steps with when checklist.md last changed." 2. "Keep long or changing material in a Skill's supporting files: one copy to edit, and it costs nothing until Claude reads it."
- **Rule after a right move:** "Point SKILL.md at its supporting files: one copy to edit, and it loads only when Claude reads it."
- **Consequences:**
  - skill ✓: "The {desk} desk's Claude loaded collection-review, read checklist.md and ran all six steps, the new photograph step too."
  - text: "SKILL.md still held the five steps copied in before 11:00. The photograph step Reese added never ran at the {desk} desk." (Holds for stage 1's 08:00 copy and for stage 2's `pasted` from last quarter.)
  - resource: "The steps moved to a catalog address the Skill never mentions. The {desk} desk's Claude made up its own review."
- **Word count:** about 92.

(Procedure and update are no longer a look-alike pair: one is about how the Skill starts, the other about where it keeps its steps. Each is a real decision on its own evidence, and that's better than a shared question that one fact line has to tell apart.)

### Briefing and "Your job" (pack `guide.hand`, `copy.first`)
- `copy.first`: "This morning the editor got twenty pages of helper logs and lost the one record anyone had checked. The report also said the maps were covered. They weren't."
- `guide.hand.talk`:
  1. (Reese) "This morning the editor got twenty pages of helper logs and lost the one record anyone had checked. The report also said the maps were covered." → "Who are the helpers?"
  2. "Each helper is a Claude session that searches one collection on its own: a subagent. The editor is the Claude writing the report. It knows only what helpers send it." → "And Ben's part?"
  3. "Ben runs the catalog server. The reader app and each desk's Claude ask it for things, and each needs a different kind of answer." → "What's a good day?"
  4. "Every finding reaches the editor with its source, every gap shows as a gap, and every reader and desk gets something it can use." → "Open today's table"
- `guide.hand.goal`: "Decide what each helper hands the editor, and how the catalog server offers what readers and desks need."
- `guide.hand.steps`: "Read what's about to happen." · "Look at the evidence: a helper's last word and its calls, or who needs what." · "Answer the question. The room shows where it lands."

---

## 5. Stage 2 design: "The spec" (`TalkPlan`, Ben)

Start from **last quarter's setup** (`oldSpec`), with `today` markers (as the night watch does), not blank. Cut `toolName` and `schemaType`. Run eight pages, one setting each. The search form's two parts share one page, built from `Fields` + two `Choices`.

| # | Name (plain) | Real term · room name | Ben's line | Question | Options (label / detail; today marked) | Hint |
|---|---|---|---|---|---|---|
| 1 | What a helper hands over | subagent output schema · the envelope on the rail | "On a research day the helpers write their own reports. This file decides what they hand the editor." | "When a helper finds something, what should it hand the editor?" | `cited` "The claim, its record number, source and time" / "claim, accession, source, checked_at" · `transcript` "Its whole log" / "transcript: string" (today) · `summary` "A short summary in its own words" / "summary: string" · `cited-transcript` "The claim fields and the whole log" / "both". Drop `answer` (same failure as summary). | "Remember REG-9: one checked line in about 20 pages of log." |
| 2 | What a helper's status can say | `coverage` enum · envelope colour, the draft board | "Every helper reports a status, finding or not. This is the list it picks from." | "What can a helper say about how its search went?" | `three` "Found it · searched, nothing there · not checked" / "enum [verified, no_records, incomplete]" · `two` "Found it · nothing there" / "enum [verified, no_records]" (today) · `verified-incomplete` "Found it · not checked" / "enum [verified, incomplete]" · `boolean` "Checked: yes or no" / "checked: boolean". Drop `none`. | "Think of SHIP-3, MAP-4 and PHOTO-7. How many different things happened?" Sample when `failed` or `empty` hasn't been met: `itemFor("failed", 0)`. |
| 3 | The lending policy | MCP primitive · the cabinet's windows | (rev. 2) "Every reader's chat needs the lending policy from the first message. It's the same 14 pages for everyone." | "How should the catalog server list the lending policy?" | `resource` "A document at a fixed address (resource)" · `tool` "A function Claude calls (tool)" · `prompt` "A template staff pick (prompt)" (today) | "Did the policy change from one reader to the next at the table?" Sample if `policy` not met. |
| 4 | The holdings search | MCP primitive · the cabinet's windows | (rev. 2) "Readers ask about different districts and titles all day." | "How should the catalog server list the holdings search?" | `tool` "A function Claude calls (tool)" · `resource` "A document at a fixed address (resource)" (today) · `prompt` "A template staff pick (prompt)" | "What changed from one question to the next, and who knew it?" Sample if `search` not met. |
| 5 | The search's form | `inputSchema` (`properties`, `required`, `enum`) · the form in the tool window | "Most questions this week were about Eastside." | "What should the search ask Claude to fill in?" | Choices "What it asks for": `district-query` "The district and the title, both required" · `query` "One line of free text". Choices "Which districts it accepts": `any` "Any district" / `type: "string"` · `eastside` "Eastside only" / `enum: ["Eastside"]`. Today: district-query, any. | (rev. 2) Built from the searches the learner met: "Who asked about {met non-Eastside districts} at the table?" If they met none, the page shows a sample, `itemFor("search", 0)` (Northgate), and the hint reads "Look at the sample: which district is it?" |
| 6 | How the Skill describes itself | SKILL.md `description` · the binder's title | "Each desk's Claude sees this one line and decides whether to load the review." | "What should the Skill's description say?" | `when` "What it does and when to use it" / the existing code line · `vague` "Its topic" / "Collections procedure and checklist." · `rows` "The data it holds" / "Catalog rows for the collections table." (today) | "What do librarians actually type when a review starts?" |
| 7 | Where the Skill's steps live | supporting file · the binder's pages | "Reese edits checklist.md every quarter." | "Where should the Skill find the review steps?" | `pointer` "Read checklist.md in its folder" · `pasted` "Its own copy of the steps" (today) | "What happened at 11:00 when the checklist changed?" Sample if `update` not met. |
| 8 | Who can start the Skill | `disable-model-invocation` · the binder lamp | "Librarians start reviews by typing a sentence, not a command." | "Who should be able to start the review Skill?" | `model` "Claude, when a request fits" / "(default)" (today) · `manual` "Only a person, typing /collection-review" / "disable-model-invocation: true" | "Did anyone at the table type a slash command?" |

Make sure the first search a learner meets in stage 1 isn't Eastside. In `tickets`, the first `search` pick (not returning) comes from indexes 0, 2 or 3 of `searches`. The page 5 hint then has a real memory to point at.

**Run words** (`words`): run "Run a normal morning", rerun "Run the morning again", next "Go to the three desks", skip "Show the whole morning", today "Last quarter", room "In the room", change "Change the spec". Run `say`: running "The helpers and the catalog server are on your spec now. Watch the rail and the cabinet."; issues "A normal morning: {right} of {total} right. Each problem names the setting that caused it."; clean "Every piece came out right. The three-desk day has thirteen helpers, four districts and my checklist change."

**Cause, blame and result text: one function (rev. 2).** A route alone no longer decides what a result says on a spec-driven day, because `routeFromSpec` reaches the same route from different settings. Add `specCause(item, spec): { setting: SpecPart; because: string; text?: string } | null` to the logic file. `settingAtFault` is this function's `setting` and `because`. When `text` is present, it replaces the pack's stage 1 result text for that piece (mechanism in §8). Causes, with the learner-words `because` and the replacement `text`:

| Item, route | Spec cause | Setting | `because` | Replacement `text` |
|---|---|---|---|---|
| finding → text | `packet: "transcript"` | 1 | "Your helpers hand over their whole log." | none (stage 1 text fits) |
| finding → text | `packet: "summary"` | 1 | "Your helpers hand over a summary: no record number reached the editor." | "{worker} handed over a summary in its own words. No record number reached the editor, so the report cites nothing for it." |
| finding → text | `packet: "cited-transcript"` | 1 | "Your helpers send the claim fields with the whole log attached." | "The claim fields arrived inside {logTokens} tokens of log. The packet was mostly log, and the draft cited nothing for {accession}." |
| empty / unfinished / failed, wrong | `coverage` | 2 | "Your status can only say {option label}, so the {collection} came out as {draft line}." | none (stage 1 texts name the status, not the cause) |
| policy, wrong | `policy` | 3 | "The policy is listed as {option label}." | none |
| search → resource / text | `search !== "tool"` | 4 | "The search is listed as {option label}." | none |
| search → resource | `fields: "query"` | 5 | "The form asks for one line of text, so the district got lost in it." | "search_holdings only took one line of text. The district went in as words, and {reader} got every district's holdings, not {district}'s." |
| search → resource | `district: "eastside"` | 5 | "The form only accepts Eastside." | "Claude could only ask search_holdings about Eastside, so {reader}'s {district} question went unanswered." |
| procedure / update → resource | `description: "vague"` or `"rows"` | 6 | "The Skill's description says {option label}, not when to use it." | "The Skill's description said '{code}'. Nothing in it said quarterly review, so the {desk} desk's Claude never loaded it and made up its own." |
| procedure / update → text | `invocation: "manual"` | 8 | "Only a person can start the Skill, and nobody here types /collection-review." | "collection-review only starts when someone types /collection-review. Nobody at the {desk} desk does, so its Claude made up its own review." |
| update → text | `body: "pasted"` | 7 | "The Skill keeps its own copy of the steps." | none (stage 1 text fits: "copied in before 11:00") |

Order of checks for procedure and update: description first, then invocation, then body (the same order as `routeFromSpec`).

**Boards.** None has to stay a board. Page 5 is the only multi-part page.

Measured on the pack's own logic: sound spec, normal morning 9/9, 240 tokens; last quarter's spec, normal morning 1/9, 3 lost, 14,320 tokens, 55 min. The Eastside-only form passes the morning (9/9) and fails the big day (5 searches refused, 53 of 40 minutes).

---

## 6. Stage 3 design: "Three desks" (`TalkDay`, Reese)

- **Before (person line):** "Research Thursday at all three desks: thirteen helpers, readers in four districts, six reviews, and my checklist change at 11:00. Your spec runs it; nobody shapes anything by hand." (30 words) Goals from `goalLabels`; plan = the eight settings (folds, since there are more than six).
- **Guess:** "Before the day runs: which limit will your spec come closest to?" Guess note: "A guess, not a score. Picking one opens the desks." Options: `limitGuesses(limits, "Reese's re-runs")` plus extra `{ id: "packet", label: "The editor's packet", detail: "8,000 tokens the editor reads" }`, passed to `closestLimit` as `{ id: "packet", share: tokens / 8000, text: "The editor's packet came closest: {tokens} of 8,000 tokens." }`. With the sound spec the packet holds 920 and spend is closest (133/160 against 28/40 minutes), so guessing "the packet" teaches that cited fields keep it nearly empty.
- **Running line:** words.running "All three desks are working on your spec. Watch the rail, the gauge and the cabinet." Latest: "{time} · {who}: {consequence text}" (the cause-aware text from §5). Skip: "Skip to closing time".
- **Headline against the old setup** (when `old.stake > result.stake && result.stake === 0`): "Last quarter's setup lost or overstated {old.stake} claims and sent the editor {oldTokens} tokens. Yours lost none and sent {tokens}." Measured: 10 claims, 55,220 tokens against none and 920. Otherwise: "Your spec held the three desks."
- **Old line:** "Last quarter's setup on the same day: {old.served − old.correct} of {old.served} pieces wrong, {old.staffMinutes} minutes of re-runs, {formatCents(old.spendCents)}." Measured: 26 of 29, 174 min, $1.70. (Re-measure after the §4 cost changes: empty → text is now 2 minutes, no stake.)
- **Ending:** `day.held` "Every finding reached the editor with its source, every gap showed as a gap, and every reader and desk got what it could use." `day.missed` "We didn't hold it. Each problem below names the part of the spec that caused it."
- Issues use the same `specCause` as stage 2. `onPlan(setting)` opens that page.

---

## 7. Exam bridge

**Audit of `proofQuestions`** (11 items, `proofPerDay` unset, so 2 a day; options are shown in written order, not shuffled, so key letters matter):

| Item | Stem words | Option words a/b/c/d | Key | Key strictly longest | Correct against docs |
|---|---|---|---|---|---|
| q-worker-history | 70 | 23/22/24/21 | a | no | yes |
| q-packet | 60 | 12/9/16/10 | c | yes | yes |
| q-history | 63 | 21/20/22/23 | d | yes | yes (make option b say "1M-token window", fact 16) |
| q-stalled | 59 | 25/13/14/15 | a | yes | yes |
| q-failed | 36 | 12/22/14/15 | b | yes | yes |
| q-empty | 49 | 11/7/8/10 | b | no (shortest) | yes |
| q-primitives | 66 | 24/21/20/22 | a | yes | yes; fix the option c rationale (fact 19) |
| q-input-schema | 59 | 16/13/17/13 | a | no | yes; fix the option d rationale (fact 27) |
| q-skill-trigger | 41 | 26/12/11/12 | a | yes | yes |
| q-skill-pointer | 50 | 19/14/15/9 | a | yes | yes; current d ("delete checklist.md, the steps are in SKILL.md") is arguably defensible, so replace it |
| q-skill-or-mcp | 67 | 22/22/21/23 | b | no | key needs "installed in each client"; fix the option d rationale (facts 20, 21) |

Median stem 59 words (target 55–85), mean option 16.8 words (target 18–28), key strictly longest 7 of 11, keys a:6 b:3 c:1 d:1. Named-term density is fair. Distractors are mostly real mechanisms (D1 prompt rules, D4 bigger limits, D9 fail-silent), except q-empty and q-packet, whose short options read as strawmen.

**Rewrite plan:**
1. Set `proofPerDay: 3`.
2. **Keys (rev. 2), target 2/3/3/3:**

| Item | New key | How |
|---|---|---|
| q-worker-history | a | unchanged |
| q-primitives | a | unchanged |
| q-stalled | b | swap a ↔ b |
| q-empty | b | unchanged (rewritten below) |
| q-skill-or-mcp | b | unchanged |
| q-packet | c | unchanged |
| q-input-schema | c | swap a ↔ c |
| q-skill-trigger | c | rewritten below |
| q-history | d | unchanged |
| q-failed | d | rewritten below |
| q-skill-pointer | d | rewritten below |

   Result: a:2, b:3, c:3, d:3. Keep every option within ±20% of the item's mean length, with the key never strictly longest and never the shortest.
3. Rewrite the short or tilted items (q-packet, q-stalled, q-failed, q-empty, q-skill-trigger, q-skill-pointer) to 60–80-word stems that show evidence (a trace, usage, a status line) and options of 18–25 words. Four are written out below. q-packet and q-stalled follow the same shape. q-packet: add "the coordinator then raised the budget to 24,000 and the draft still cited nothing". q-stalled: give each distractor about 20 words, such as "wait with a 30-minute timeout, then record no_records".
4. Apply the fact fixes (16, 19, 20, 21, 27).
5. Strip the mission's own names (REG-9, MAP-4, Reese) from stems. Exam items use generic roles ("the map worker", "the collections lead"), and the transfer test is recognising the pattern in new clothes.

**q-failed (rewritten; concept failed; objective 1.3; key d):**
> A research coordinator sends six collection workers, each a subagent with its own context, and drafts from their reports. The photographs worker's three calls to the archive API all returned HTTP 503, and its final message reads "No matching photographs found." The report schema's coverage field accepts verified, no_records and incomplete. Today's draft states that the photograph collection holds nothing about the 1921 survey. What change best prevents this?
- a) "Add a system prompt line telling the drafting step to treat collections without findings cautiously and to soften any claims about missing material." (23) D1
- b) "Raise the archive client's timeout and retry count so the worker keeps trying, then report no_records if the archive still does not answer." (23) D4: after the retries run out it still reports the failure as an empty result.
- c) "Leave collections whose workers returned no findings out of the draft, so the report only discusses collections that produced cited evidence." (21) D9
- d) "Have the worker report coverage incomplete with the failed call attached, so the draft lists the photographs as unchecked and the coordinator retries." **(key, 23)**

**q-empty (rewritten; concept empty; objective 1.3; key b):**
> After last quarter's draft called an unfinished map search "no records", a teammate proposes that every worker without a finding report coverage incomplete. This morning the shipping worker searched all 4,300 records and finished with 0 matches; the photographs worker's archive calls returned 503 and it never searched. Each incomplete report sends a librarian to re-run that worker, about five minutes each. How should the two workers report?
- a) "Both as incomplete, because a report that claims nothing can never overstate what was checked, and two re-runs cost only ten minutes." (22)
- b) "Shipping as no_records because its search finished with nothing found, and photographs as incomplete because it never searched, with the 503 attached." **(key, 22)**
- c) "Both as no_records with their transcripts attached, so the drafting step can read each log and tell an empty search from a failed one." (24)
- d) "Shipping as verified with its claim fields left null, and photographs as incomplete, since the shipping worker did finish checking everything." (21)

**q-skill-trigger (rewritten; concept procedure; objective 8.3, also Dec 3.2; key c):**
> Three library desks share `.claude/skills/collection-review/SKILL.md` in one repository. Its frontmatter has `description: Collections procedure and checklist.` and `disable-model-invocation: true`. When a librarian types "Start the quarterly review of the reference collection", Claude Code runs a generic review of its own, and the session shows the skill was never loaded. Staff don't want to memorise a slash command. What change makes Claude load the skill for these requests?
- a) "Keep the frontmatter and add a CLAUDE.md line in each desk's checkout telling Claude to always follow the collection-review skill for reviews." (22) D1. Rationale: "With disable-model-invocation set, Claude can't load the skill on its own and its description isn't in context. Only a person typing /collection-review starts it, which staff don't want to do."
- b) "Rename the skill folder to quarterly-review so its name matches the words librarians use, and leave both frontmatter fields exactly as they are." (24) D5. Rationale: "The flag still leaves the skill for a person to start by name, and the vague description gives Claude nothing to match."
- c) "Remove disable-model-invocation and rewrite the description to say it runs the quarterly collection review, for use when a desk starts one." **(key, 21)** Rationale: "Claude matches requests against a skill's description. disable-model-invocation: true leaves the skill for a person to start with /collection-review; Claude won't load it on its own."
- d) "Keep disable-model-invocation for safety and move the full checklist into the description, so Claude sees every step before deciding to load it." (23) D5. Rationale: "The flag keeps the description out of Claude's context. In Claude Code's skill listing, the description (with when_to_use) is also cut off at 1,536 characters."

**q-skill-pointer (rewritten; concept update; objective 8.3, also Dec 3.2; key d):**
> A team's `collection-review` skill in Claude Code has its five review steps pasted into the SKILL.md body, with checklist.md, which the collections lead edits every quarter, in the same folder. This quarter the lead added a sixth step, "Photograph items that have condition notes", to checklist.md. Today all three desks ran five steps. The skill is also growing: the lead plans to add a 40-page condition guide. What should the SKILL.md body do?
- a) "Keep the pasted steps and add a hook that compares SKILL.md with checklist.md at every session start and warns when they differ." (22) Rationale: "It detects drift but keeps two copies, and pasting the 40-page guide too would load it every time the skill runs."
- b) "Keep every step and the new condition guide pasted into SKILL.md, so all of it is in context the moment the skill loads." (23) Rationale: "Everything in SKILL.md loads each time the skill runs. Long reference material belongs in supporting files that cost nothing until read, and the pasted steps still drift."
- c) "Move the review steps into the skill's description so Claude sees them before it decides whether to load the skill." (20) Rationale: "The description is for deciding when to use the skill. Steps there sit in every session's context, and Claude Code cuts the listing off at 1,536 characters."
- d) "Replace the pasted steps with an instruction to follow checklist.md in the skill's folder, and link the condition guide for when it's needed." **(key, 23)** Rationale: "Supporting files load only when Claude reads them, and there's one maintained copy, so each quarter's change reaches every desk."
- Explanation: "A Skill is a folder: SKILL.md plus supporting files. Keep SKILL.md short and point at the files, which cost no context until read and stay the one copy people maintain."

New items worth adding (one each, same shape): a trace where a subagent's summary hides a tool error (`isError: true` in the tool result, "no results" in the summary), for Dec 1.3 / 8.1; and a policy-as-resource item framed as "the client loads it into context at session start", replacing nothing.

---

## 8. Implementation notes

**Files to touch:**
- `components/forms-desk.tsx`: add the layout-A branch, as `night-watch-desk.tsx` L80–92 does (`talkLayout()`, `data-dock="talk"`, a `StageNav`). Then add the stage 1 story (`sayOf`, `evidenceOf`, `questionOf`, `answersOf`, `hints`, `rules`, `practise` as in §4), `TalkSpec` (stage 2, §5) and `TalkThreeDesks` (stage 3, §6). Keep the old `Table`/`SpecStage`/`ThreeDesks` behind `?work=panel`. Pass `skillCopy = { december: { "1.3": "1.3", "6.1": "6.1", "8.2": "8.2", "8.3": "8.3" }, practise, rule }`. Build the story inside the component (with `useMemo` over `shifts`) so `returning` can name the newly unlocked kinds. `custom` returns `RoomChoices` only for policy and search. Track the districts of searches the learner met (from `shifts`) for the page 5 hint.
- `components/forms-desk.module.css`: the `[data-dock="talk"]` rules, copied from `night-watch-desk.module.css`.
- `lib/missions/packs/catalog-forms.ts`:
  - On `Report`, add `lastWord`, `calls` and `finished`, filled in for every worker (table in §4).
  - Replace the `rightText`, `reportMiss` and `serverMiss` texts with §4's. Empty → text becomes a cost miss (2 minutes, no stake).
  - Reframe the policy premise (conceptNote L85, card L473, `consumersPaper` L491, kinds detail L544). Rewrite `conceptNotes.search` per fact 4. Rewrite `conceptNotes.update` with both reasons (one copy; no context cost until read, fact 28). Give `packetPaper` the stated reason for 8,000 (fact 23).
  - Change `unlockOrder` to `[["finding", "unfinished", "empty"], ["policy", "search", "procedure"], ["failed", "update"]]`: day one becomes reports only (one vocabulary, plus the look-alike contrast), and stage 2 gets samples for the unmet catalog pages. Re-key `copy.unlock` to `policy` and `failed`.
  - In `tickets`, the first non-returning `search` uses a non-Eastside entry (§5).
  - Rewrite `copy.first`, `guide.hand`, `guide.setup` (eight pages, start from last quarter) and `guide.bigDay`; set `day.held` and `day.missed` to §6's text.
  - Set `proofPerDay: 3`, make §7's rewrites and key swaps, and fix the rationales in facts 19, 20, 21 and 27.
  - Add "(Dec guide 3.2)" to the update kind's `examTerm`.
- `lib/missions/catalog-forms.ts`:
  - Remove `toolName` and `schemaType` from `Spec`, `specFiles`, `soundSpec`, `oldSpec` and `toolTakes` (stored rules keep working: `rulesToSpec` drops unknown keys).
  - Drop the `answer` and `none` options.
  - Add `specCause(item, spec)` (§5 table); `settingAtFault` reads it.
  - **Cause-aware results (rev. 2).** Give `playForms` an optional `spec` and override `consequence` in the wrapper pack it already builds (`byId`). The kit doesn't change:
    ```ts
    consequence: (item, route) => {
      const out = catalogForms.consequence(item, route);
      const cause = spec && !out.correct ? specCause(item, spec) : null;
      return cause?.text ? { ...out, text: cause.text } : out;
    }
    ```
    `playSpec(spec)` passes `spec` through. `workDay` computes `old` with the generic `runDay(pack, replacedRules(pack), …)`, which uses the stage 1 texts. The desk should compute its own old run with `playSpec(oldSpec)`, so last quarter's results name last quarter's settings (for example, the "rows" description). The routes match `replacedRoute` kind for kind.
  - In `formsScene`, stop lighting the prompt window for procedure and update `text`, and add `arriving`.
  - Make `movesFor` per kind as in §4 (the check script asserts the right move is on offer and there are at least 3 moves).
- `lib/scene/forms-room.ts`: export `formsPoint`; return `focus` and `zoom`; add arrival visuals (including the update item's "checklist.md · 6" slip); script Reese and Ben with `Routine` and `drivesResidents: residents.length > 0` (§3). The builder must accept `residents` (signature `(kit, scene, room, residents)`).
- `scripts/check-forms.cjs`: update for the trimmed spec. "Every single change to the sound spec fails the three-desk day" still holds for every remaining option (checked by reasoning against `routeFromSpec`; re-run it). Add two checks. (1) The word-match check (§4). (2) For every single-setting change to the sound spec, every wrong piece's result text comes from `specCause` when the table gives one, and no result text mentions a mechanism the spec didn't use (for example, no "copied in" text when `invocation` is the fault).

**Shared kit:** nothing new is required.
- `RoomChoices` covers policy and search; every other kind returns `null` from `custom` and uses `answers`.
- `inRoom: true` is fine for every item.
- `TalkPlan`'s `custom` (page 5), `sample`, `today` and `words`, and `TalkDay`'s `closestLimit` extra, already exist.
- Optional, not needed: `HandStory.inRoom` as a function per item, if reports should keep the exam-skill strip that `inRoom` hides (work-layouts L247).

**Risks:**
- (rev. 2) A route doesn't carry its cause. `text` means a log (finding and reports), a prompt template (policy, search), a Skill only staff can start (procedure) or steps kept in SKILL.md (update). `resource` on a review can mean "on Ben's server" (stage 1) or "a description nothing matches" (spec day). Stage 1 texts are written per kind. Spec-day texts come from `specCause`. Any new route-to-text code must go through one of those two, never through the route alone. The room's prompt-rack flash must not fire for procedure and update.
- (rev. 2) Debriefs, completion and city impact save `kindRules(spec)` (per-kind routes). Anything that later renders a result from those rules with `pack.consequence` gets the stage 1 text, not the cause. Check those surfaces show the setting name rather than a result sentence.
- Changing `unlockOrder` shifts what returning learners see on their next day (unlock is by shift number). That's acceptable: no stored state depends on group membership.
- Reese and Ben walking near the cabinet and gauge: check routes for clipping and keep them off the RoomChoices labels.
- Making a failed helper's last word misleading ("Done. 0 records returned.") is the point, but the hint must point at the calls line, or the item will read as a trick.
- Empty → text now "gets it right at a cost". Make sure the result screen marks it as a miss in words ("right words, wrong cost"), so it doesn't read as a contradiction.

**Word targets** (count everything in the box, including facts and answer details):
- Stage 1 work screen: at most 110 (speaker about 22, label and headline about 14, two facts about 16, question about 10, three answers about 40). Rev. 2 estimates: finding about 100, reports about 95, policy about 99 (with flag and room labels), search about 100, procedure about 90, update about 92. No scrolling at 1440×900; check the policy box in its `inRoom` position.
- Stage 1 result screen: at most 80.
- Stage 2 page: at most 110 including options; page 5 (two choice groups) at most 120.
- Stage 3 before: at most 120. Running: at most 60. Ending: at most 90.
- Today's first work screen, estimated from the copy (not measured): about 220 words, counting the guide card, the pile, a six-field card with the packet paper, the prompt and four moves with details.

---

## 9. Critique log (rev. 2)

Every blocking point, fact dispute and improvement from the critic was checked against the source and adopted. Two choices between options the critic offered:
- **Update item:** I took "say the Skill already exists and when it got its steps" (08:00, copied in), not "ask about the next change". It keeps the result in the room today (the binder's ✕ on the photograph step). It also matches stage 2's `pasted`, where the copy is last quarter's. The question still says "from now on", so the answers describe an arrangement, not a one-off fix.
- **Two Skill answers on one place:** I took "plain answers for procedure and update" over giving them two places in the room. Neither the binder's lamp nor a drawer would show a learner the difference before they choose.

**Rejected critique:** none.

---

## 10. Built (2026-12-06): deviations from this brief

- **Ten kinds, not eight.** Added `uncited` (a confident claim no record backs; Dec guide 6.4) and `template` (staff letters a librarian starts; a prompt). They give every MCP primitive a right answer at the table, and 6.4 a kind of its own.
- **Nine spec pages.** `notice` (staff letters: prompt / tool / resource) joined the listing pages so the template rack has a setting. A spec saved before it existed opens with last quarter's line for it (`rulesToSpec`); the retired `packet: answer` and `coverage: none` map to `summary` and `boolean`, which fail the same way.
- **Catalog look-alikes are policy, search and template**, all answered at the cabinet's three windows (`RoomChoices` places: glass case, service window, template rack). The reader stands between the glass case and the service window, not at the case, so the arrival doesn't point at the answer.
- **Every kind has a counter seed** (rev. 3): unread-source (finding: its source's call failed → not checked), secondhand, partial, just-in-time, recovered, per-reader, menu, every-chat, weeding, rule-as-step (update: a rule for every step → SKILL.md) and reference (standing: 30 pages two steps need → a supporting file). Served by hand only once the kind it is taught under has been met (`lessonKind`); `rules.kindOf` routes it to its deciding kind.
- **`update` maps to Dec 3.2** through `decemberByConcept` (the brief said 8.3 only): keeping a Skill's changing steps in its supporting files falls under the December guide's 3.2, "Customize and distribute extensions" (Claude Code).
- **Day settings:** `personCents` 3; the big day is 38 pieces (sixteen helpers, four districts, three letters, eight reviews, three after the 11:00 change). Limits 45 min and $1.70 (rev. 3; at 40 min and $1.60 the sound spec tied both at 87.5%). The sound spec holds it at 35/45 min and 145/170¢ with a 1,040-token packet; last quarter's setup gets 35 of 38 wrong.
- **Room:** Reese's rest spot moved to (3.3, −0.95), behind the editor's desk (the brief's (3.0, .45) is inside it). On a spec page the three listing pages turn the camera to the whole cabinet, not one window, so the view doesn't name the answer.
- **Proof questions** were rewritten in the library's own setting where they had followed `lib/claude/developer.ts` items closely (check-proof-overlap: 0 shared runs of 12+ words).
- **Stage 1 intro** is 15 words, shown on the first piece only; with the longest first-day screen (a finding, 94 words) that is 109.
- **Browser play-through fixes (2026-12-06).** Day one handed out the answers: all five pieces carried a proposal that was right, three of them in the speaker's own words. Proposals are now right on about a third of the plain seeds (34% of all pitched seeds; each voice 33–38%), and when the speaker's own proposal is wrong the other resident explains the result. Stage 2 pages 1–7 scrolled at 1440×900 by 3–65 px: code lines are shorter (`tools: [get_lending_policy]` and the like), the status options lost their redundant "two values" details, the three-value label is "Found it · nothing there · not checked", and the cards size to their content. The status page with "found it · not checked" now sends a finished empty search to "not checked" (it said "checked"). Page hints no longer name helpers the learner may not have met (REG-9, PHOTO-7); the packet page shows a finding as its example, not an uncited claim. After a "not checked" answer the camera frames the helper's desk and the board, so Reese's re-run is in view. The day's first goal reads "Every piece took the right shape".

## 11. Critique log (rev. 3, two cold critiques, 2026-12-07)

Fixed in the mission: the exam-skill tag, counters, lesson link and clue follow `lessonKind` (the deciding kind; weeding is taught under procedure, whose examTerm and rule now name both invocation modes); routes split so each label means one thing (the debrief no longer pairs a letter with "the whole log"); catalog evidence says when it is needed and what differs, never who controls it; per-kind and per-look length/position cues ≤70% and evidence first-word cues asserted in `check-forms.cjs`; counter seeds for finding and update; results rest on documented behaviour (policy as a tool is skipped in 3 of 20 chats; per-reader loans go stale when loaded up front; a server copy is a second copy to keep in step); the search form's right option is an enum of all four districts; proposals are set apart as a quoted suggestion or "my first thought", Ben only speaks on catalog pieces, the miss note names a followed suggestion and every miss ends on "Right move: …" with "Cleanup: N min." so per-item minutes add up to the recap; stage 2 room tags on the listing pages read "the cabinet's windows"; all 16 exam items set outside the library (check fails on mission names, whole words), q-prompt-pick rewritten (a person-word distractor, a key with no person), q-skill-or-mcp replaced by q-skill-or-server (server-side licence vs a one-repo project Skill), q-grounding is a request-construction item (document blocks, citations, "not covered"); key strictly longest on 3 of 16, stem-overlap cue 3 of 16; the window labels stay over the cabinet while a catalog result is read ("· your answer", "· the right one"; the result carries a `data-room-answers` marker, since room labels are hidden without one); the draft board's newest line is highlighted and larger, and a "not checked" result zooms to 1.9.

Not changed, with reasons: the debrief's prose (`lib/claude/cases/debriefs.ts`) and the "Your rules" list layout are outside this mission's files (see Shared edits); a weeding row in "Your rules" would not match any learner setting (the list is one row per kind). "Your last choice" on a replay is the kit's `start="old"` behaviour. The v1.1→December chip flip seen once was an HMR remount (`currentGuide` starts false in certcity.tsx until its effect runs); after the reload it stayed on December codes. A transition line between kinds was not added: each speaker line opens on its own situation and the speaker changes with the kind.

## Shared edits

- `lib/claude/mission-experiences.ts` (`library-workers` only): arrival line and both interviews rewritten in plain speech (helpers, the editor, the drafting table, Ben's catalog cabinet); no log or accession dumps, no answers.
- `lib/labs/claude/library-workers.ts:205` and `lib/claude/cases/developer.ts:253`: station name "Library worktable" → "Drafting table" (check-labs requires the shown name to equal the lab's).
- No kit change was needed. Local workarounds only, in `components/forms-desk.module.css`: the plan's issue rows in the talk dock (`[class*="issues"]`) are tighter and put each "Change …" link beside its line, so last quarter's six-page opening fits at 1440×900; the spec's option cards (`[class*="options"]` with three or more radios) size their columns to content and use 5px vertical padding, so pages with four options and a replay's two tags fit without scrolling.
- Not edited: batch-d orientation, `lib/glossary/claude.ts`, `lib/scene/portrait-looks.ts`, lessons (check-orientation and check-glossary pass as they are).
- Requested (not edited; `lib/claude/cases/debriefs.ts` is not this mission's file): rewrite the `library-workers` debrief from the mission as played. Observation: "You decided what each helper handed the editor: a cited claim, “searched, nothing there” or “not checked”. You matched the lending policy to a resource, the holdings search to a tool with a district enum, staff letters to a prompt, and set the review Skill's description, body and invocation." Implementation: "Subagents work in their own contexts; return structured, source-linked fields with a three-state coverage status (verified, no_records, incomplete). An MCP resource is application-driven context read by URI; a tool is model-controlled with an inputSchema; a prompt is a user-controlled template. A Skill loads when a request matches its description (or only by /name with disable-model-invocation), keeps changing material in supporting files, and keeps standing rules in SKILL.md, which is re-attached after compaction." Transfer: "Ask who controls each capability (the app, the model or a person), what a handoff must carry to be cited, and whether an empty result means searched or not checked."
- Requested (kit, `TalkPlan` with `start="old"`): hide the "Your last choice" tag until the learner has picked on that page or the run has finished, so a replay tests recall.

