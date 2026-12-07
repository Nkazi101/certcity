# Conversion brief: repair-counter ("Give the repair desk the right tools")

Pack `lib/missions/packs/repair-counter.ts` · mission `repair-shop-tools` · track architect-foundations (CCAR-F, guide v1.1) · shape `crib` · desk `components/tool-crib-desk.tsx` · logic `lib/missions/tool-crib.ts` · room `lib/scene/crib-room.ts`. The room is wired directly in `lib/scene/mission-interior.ts:392–393, 481, 493`, not through `mission-rooms.ts`. Local URL: `/?pathway=architect-foundations&mission=repair-shop-tools`.

Written 2026-11-29 and revised the same day after a critique (the revision log is §9). Sources: a read of the pack, desk, logic, room, check script (`scripts/check-crib.cjs`), glossary (`lib/glossary/work/batch-b.ts:105–137`), orientation (`lib/claude/orientations/batch-b.ts:15–23`), the shared kit, the CCAR-F v1.1 guide text (Task Statements 2.3–2.5, Scenarios 1–4, sample Q2 and Q9), and the official docs cited in §2. I did not run the app. I ran the pack's day model once with `typescript.transpileModule` (the same harness as `check-crib.cjs`) to get the stage-3 numbers and the exam-question measurements below. Those numbers predate the logic changes in §5 and must be recomputed.

---

## 1. Value verdict: **ok**. Strong premise, but the boards model the wrong mechanism and four facts are wrong

### What it trains

The mission covers CCAR-F Domain 2 ("Tool design and MCP integration", 18% of the exam), three of its five objectives. Its setting is closest to two official scenarios. Scenario 1 is a customer-support agent with MCP tools (`get_customer`, `lookup_order`, `process_refund`). Scenario 4 is developer productivity with built-in tools plus MCP servers. CCAR-F has no December guide (`lib/claude/december-blueprints.ts:9` excludes it), so the crosswalk is the identity. Leave `skillCopy.december` unset so `pack-skills.ts` shows v1.1 codes and keeps the lesson links.

| Pack code | v1.1 name in `blueprints.ts:102` | Guide v1.1 task statement | December code | Kinds that train it today |
|---|---|---|---|---|
| 2.3 | Scope tool access and select tools | "Distribute tools appropriately across agents and configure tool choice" | none (v1.1 stays) | lookup, job-change, reserve, whole-server, list-all |
| 2.4 | Configure MCP integrations | "Integrate MCP servers into Claude Code and agent workflows" | none | shared, experiment |
| 2.5 | Choose built-in tools | "Select and apply built-in tools (Read, Write, Edit, Bash, Grep, Glob) effectively" | none | search, patch |

### What a learner gets that a practice question doesn't

The pegboards on the back wall show, side by side, what each assistant holds. Sam's audit then fails the day for a tool nobody reached for: a whole-server "crate" on the counter's board, or `update_job` hanging where a customer can talk the counter into it. Phones crack on the repair bench when a tool was used outside its job. That makes least privilege a standing configuration whose cost shows up later, on a day you don't control. A practice question gives the rule. The board shows that over-provisioning is harmless until launch day, and that a tool on the board is a tool in use.

### What is weak, wrong or missing (fix in this conversion)

1. **The boards model the wrong mechanism.** The pegboard is labelled `permissions.allow` (`repair-counter.ts:115`, `fieldTerms` at :572). An allow list does not decide what an assistant *has*; it only decides what runs without asking. "To restrict which tools are available, use `--tools` instead" [CLI], and in the Agent SDK "any other tool not listed in `allowed_tools` is still available to Claude" [SDK-P]. Read that way, everything on the board is off:
   - Read, Grep and Glob need no approval, so leaving them off an allow list removes nothing.
   - "`Edit` rules apply to all built-in tools that edit files", so allowing Edit also allows Write [P].
   - The counter would still *see* every tracker and parts tool, so "fewer tools, fewer wrong picks" (guide 2.3) would be false for this mechanism.
   - It has separate tags for `Bash(*)` (a "crate") and `Bash` (`tool-crib.ts:33–34`), but "`Bash(*)` is equivalent to `Bash`" [P].
   - A whole-server crate does not grant its own tools: `routeFromLoadout` (`tool-crib.ts:98–106`) looks only for the exact tool id, so `mcp__issues` on the counter's board leaves `update_job` and `list_jobs` "denied". The docs say `mcp__puppeteer` "matches any tool provided by the puppeteer server" [P]. A learner who hangs the whole tracker would see job changes refused, scored as right, and only Sam's audit would object.

   Fix (§5): **each board is that assistant's tool list, the only tools it has at all.** That is the `tools` field of an agent definition: a Claude Code subagent's frontmatter, or the Agent SDK's `agents` option, which "accepts the same definitions" with fields `prompt`, `tools` and `disallowedTools` [S]. A tool list takes built-ins and MCP tools together and takes `mcp__server__*` for a whole server [S]. Under it, every fact the mission wants to teach is true: a tool off the list is gone from the assistant's view; Read, Grep, Glob, Edit and Write each exist only if listed; a whole server brings every tool on it; and fewer tools really is fewer to choose from. It also matches the guide's own wording, "Distribute tools appropriately across agents", and official Scenario 1 (an Agent SDK support agent). One Bash tag; crates grant their members.
2. **Write is taught for the wrong reason.** The note says Write turns "a one-call fix into a 212-line diff nobody can review" (`:87`, `:297`, `:426`, glossary `batch-b.ts:116`). Not so: rewriting a file with one changed line produces a one-line `git diff`. The real reasons are these. Write makes Claude reproduce every line, so any line retyped wrong ships with the fix and the output costs a whole file. The docs also say "For partial changes to an existing file, Claude uses Edit instead of Write". Section 2 has the corrected text.
3. **The Glob example is impossible.** The headline is `Glob **/*normalizeJob*` and the consequence says it "matched one file name, normalize-job.ts" (`:287`, q-grep rationale `:415`). That pattern cannot match `normalize-job.ts`: the hyphen means the text "normalizeJob" is not in the name. Fix: the function lives in `packages/jobs/src/normalizeJob.ts`. Glob then matches that file and its built copy in `dist` (Glob "doesn't respect `.gitignore` by default" [T]), and none of the 7 calls. That is the right mental model: names, not contents.
4. **The stage-2 board grades tool *selection* as tool *permission*.** Glob or Write on triage's board fails launch day (`routeFromLoadout`, `tool-crib.ts:99–107`, checks the tool it reached for before the built-in that fits). That teaches "remove Glob", which is not a real practice. Change the order for search and patch: if the fitting built-in is on the list, Claude uses it, which matches the docs and guide 2.5. Make Glob and Write neutral in the audit (§8).
5. **list-all is graded on the wrong route.** Its lesson, and the key of q-records, is "a constrained tool replaces a generic one" (swap `list_jobs` for `get_status`), which is the `narrow` route. The pack grades it `deny` (`:178`) and then quietly answers with `get_status` (`:198`). Fix: `reach.narrow = get_status` for list-all and `correctRoute` = `narrow` (§5).
6. **Off-blueprint and missing sub-skills** in guide v1.1 Domain 2:
   - *Too many tools degrade selection* ("18 instead of 4–5") and *constrained alternatives* (`fetch_url` → `load_document`). Both are 2.3. The mission frames 2.3 only as security. Add the reliability reason to the whole-server rule (true now that boards are tool lists) and retarget list-all as above.
   - *`tool_choice`* ("auto", "any", forced). This is 2.3, and the mission has nothing on it. No room item fits, so cover it in the exam bridge (Q10). Mind the model caveat in §2.
   - *Tool descriptions* (2.4: an agent prefers Grep over a better MCP tool) and *MCP resources*. Exam bridge (Q11, plus an optional Q13).
   - *Edit's non-unique anchor → Read + Write fallback* (2.5). This is the one case where Write is right. Exam bridge (Q12). Don't make it a stage-1 kind, because the docs' first remedy is a longer `old_string` and the item would have two defensible answers.
   - *Incremental exploration through wrapper re-exports* (2.5). Rewrite q-sequence into Q9.
7. **Every item offers the whole vocabulary** (`movesFor`, `tool-crib.ts:85–96`): four tool moves or three placements. The survey's stuck points come from this. "Hand over get_status" and "Allow just get_status, by name" name the same tool. "Hand over Grep instead" for a customer's status question is silly (rule 2). "Leave it as it is" on a *proposed* server secretly means "commit it". Section 4 gives answers per item, each set built from real misconceptions.
8. **Jargon nobody is taught.** "fresh checkout" (the user's own complaint: "am i supposed to know what a clean checkout is?"), "workstation", "crate", "headless", "stdio", `~/.claude.json`, "user or local scope", `permissions.allow` on the first work screen. Plain words first, the term after (§4).
9. **The room doesn't act the work.** The pegboard redraws and phones change colour, but nobody moves. There is no shelf or drawer for the server answers, the residents stay on the generic loop, and the bench was placed "clear of the docked panel (left)" (`crib-room.ts:32`) for a layout that is going away.
10. **Overlap to keep consistent:** `night-watch` (CCDV-F) uses the same shop, Sam and Gail, and teaches a *permission* allowlist ("Read is always allowed"). This mission now teaches a *tool list*. Both are true of their own mechanism, but a learner meeting both needs the difference said once: add to the tool-list concept note and glossary, "A tool list decides what an assistant has. An allow list only decides what it may run without asking."

Verdict: **ok**. The premise is on-blueprint and the board-plus-audit mechanic beats a practice question for least privilege. Today it models the wrong mechanism, teaches four wrong facts and offers silly answers on most items. After this conversion it should be strong.

---

## 2. Fact check

Sources:
- [P] https://code.claude.com/docs/en/permissions
- [H] https://code.claude.com/docs/en/headless
- [CLI] https://code.claude.com/docs/en/cli-reference
- [T] https://code.claude.com/docs/en/tools-reference
- [M] https://code.claude.com/docs/en/mcp
- [S] https://code.claude.com/docs/en/sub-agents
- [D] https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools
- [G] CCAR-F exam guide v1.1, Task Statements 2.3–2.5 (`lib/claude/blueprints.ts:98` links the PDF)
- [GH] https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository
- [SDK-P] https://code.claude.com/docs/en/agent-sdk/permissions
- [BSD] the `grep(1)` manual page on macOS (`man grep`): "-R, -r, --recursive: Recursively search subdirectories listed"; it has no `.gitignore` option

| # | Claim (where) | Verdict | Source | Corrected wording |
|---|---|---|---|---|
| 1 | `mcp__parts` allows every tool on that server; name the one tool, like `mcp__parts__lookup` (`repair-counter.ts:62–63`, route hint `:37`) | Correct as a permission rule: `mcp__puppeteer` "matches any tool provided by the puppeteer server"; `mcp__server__tool` matches one tool. **But the logic contradicts it**: a crate on a board grants none of its tools (`tool-crib.ts:98–106`) | P, "MCP" | On a tool list the whole-server entry is `mcp__parts__*` ("Give the subagent every tool from one server: `mcp__github__*`"). Crates grant every member tool (§5 change 2) |
| 2 | `Bash(*)` and `Bash` are different tools on a board (`tool-crib.ts:33–34`, `soundLoadout`/`oldLoadout` :110–118) | **Wrong.** "`Bash(*)` is equivalent to `Bash` and matches all Bash commands" | P, "Match all uses of a tool" | One tag: "Bash: any shell command" (tool-list entry `Bash`). Drop the `bash` id and keep `bash_all`, moving every reference (§5 change 1) |
| 3 | Grep, Glob (and implicitly Read) are granted by hanging them on the board (`tool-crib.ts:35–37`, desk `:373`) | **Wrong for `permissions.allow`** (read-only tools need no approval: "Read-only · File reads, Grep · No"). **Right for a tool list**: "`tools`: an allowlist of tools the subagent can use"; the example `tools: Read, Grep, Glob, Bash` "has no Edit, Write, or MCP tools" | P table; S, "Restrict which tools a subagent can use" | Boards are tool lists (§1 item 1). Read must be on triage's list: Edit needs it ("Claude Opus 4.6, Claude Haiku 4.5, and older models always require the read. Newer models can edit an unread file when … the Read tool is available") | 
| 4 | Edit and Write can be listed separately (`tool-crib.ts:37–38`) | Wrong for `permissions.allow` ("`Edit` rules apply to all built-in tools that edit files"); **right for a tool list**, which names tools one by one | P, "Read and Edit"; S `tools` | Keep both tags on triage's list; Write is neutral in the audit |
| 5 | Edit "changes the exact lines you name" (`:87`, tools paper `:322`, glossary `batch-b.ts:114`) | Imprecise. "The Edit tool performs exact string replacement… `old_string` must appear exactly once" | T, "Edit tool behavior" | "Edit replaces one exact piece of text (old_string → new_string); that text must appear only once in the file." |
| 6 | Write "replaces the whole file, so a one-call fix becomes a 212-line diff nobody can review" (`:87`); "All 212 lines… rewritten… The diff hides the fix" (`:297`); q-edit option a "the diff no longer shows the one fix" (`:426`); glossary "rewrites every line and hides the real change" (`batch-b.ts:116`) | **Wrong cause.** Write "creates a new file or overwrites an existing one with the full content provided". A diff still shows only the changed lines. Docs: "For partial changes to an existing file, Claude uses Edit instead of Write" | T, "Write tool behavior" | Note: "Write makes Claude type out the whole file again. For one line that costs a file's worth of output, and any line retyped wrong ships with the fix. Edit replaces just the text that changes." Consequence (`:297`): "Claude retyped all 212 lines to change one. Two other lines came back slightly different, and Gail had to check the whole file." Glossary: "Claude Code's tool for writing a whole file: for new files or full rewrites, not a one-line fix." |
| 7 | "Glob only matches file names" (`:82`, tools paper `:322`); Glob `**/*normalizeJob*` "matched one file name, normalize-job.ts" (`:287`, q-grep `:415`) | Substance correct: "The Glob tool finds files by name pattern". **The example is wrong**: the pattern needs the text "normalizeJob" in the name, and `normalize-job.ts` doesn't contain it | T, "Glob tool behavior" | "Glob finds files by name or path pattern." Rename the definition file `packages/jobs/src/normalizeJob.ts`. Consequence: "Glob matched two file names, normalizeJob.ts and its built copy in dist, and none of the 7 calls." (Glob "doesn't respect `.gitignore` by default", so the `dist` copy is found.) |
| 8 | Shell grep "walked into the build output too"; Grep didn't (`:82`, `:288`, q-grep option c `:416`) | Grep half correct: "Grep respects `.gitignore`, so gitignored files are skipped". Shell half: true of plain `grep -r`, which recurses every subdirectory and has no `.gitignore` option [BSD]. **Unverified** for Claude Code's own shell, where on macOS, Linux and WSL `grep` runs an embedded `ugrep` [T]; the docs don't say whether it skips ignored files | T, "Grep tool behavior"; BSD | Tie the consequence to the literal command shown, never to "Bash" or to Claude Code's default search: "`grep -rn` read every folder under packages, built copies too." Repo fact: "built copies in packages/*/dist, which git is told to skip (.gitignore)". Rule: "Grep searches inside files and skips what git is told to ignore." Don't teach "a shell grep is the wrong tool" as a general rule: on Mac and Linux, Claude Code's default is to search with grep through Bash |
| 9 | A headless run "can't stop to ask, so it refuses those calls" (q-scope option c rationale `:344`) | Correct. "In a Manual mode `claude -p` run, a call that needs approval is denied unless something approves it" | H, "Auto-approve tools" | Keep |
| 10 | A deny on `update_job` doesn't stop `curl` through `Bash(*)` (q-bash option d `:357`) | Correct. "If Bash is allowed, Claude can still use `curl`, `wget`, or other tools to reach any URL" | P, Bash notes | Keep |
| 11 | Project scope = committed `.mcp.json`; user = `~/.claude.json`, you, every project; local = you, this project (scopes paper `:319–320`; glossary `batch-b.ts:110`) | Correct; incomplete. Local is also stored in `~/.claude.json` (under the project's path), and local is the default | M, scope table | "local (the default): only you, only this project, kept in ~/.claude.json. project: .mcp.json, committed for everyone. user: only you, every project, ~/.claude.json." |
| 12 | `${VAR}` in `.mcp.json` "is filled from each machine's environment" (`:320`, `:72`) | Correct. It expands in `command`, `args`, `env`, `url`, `headers`; `${VAR:-default}` is also supported | M, "Environment variable expansion" | Keep |
| 13 | `.mcp.json` with `"type": "http"` and `"Authorization": "Bearer ${ISSUES_TOKEN}"` (q-share option d `:381`) | Correct. The docs' own example is `"headers": { "Authorization": "Bearer ${API_KEY}" }` | M | Keep |
| 14 | Every checkout simply "gets it" from `.mcp.json` (route hint `:40`, right text `:202`) | Incomplete. Interactive sessions prompt for approval before using project servers from `.mcp.json`. `claude -p` and SDK sessions "load project-scoped servers without asking" | M, "Project scope" | Right text: "The new counter computer found the tracker in the shared project file and connected with its own token." Concept note adds: "In an interactive session each person approves a shared server once." |
| 15 | `${GAIL_LAB_URL}` "without the variable it can't connect" (q-experiment option b `:403`) | Correct in effect. A missing variable with no default leaves the config loaded "and uses the unexpanded `${VAR}` text as-is", with a warning | M | "Every other computer still loads the entry and tries an address that was never filled in." |
| 16 | `${PARTS_DB_URL:-postgres://gail:…}` writes the password into the file (q-secret option c `:392`) | Correct; the default syntax exists | M | Keep |
| 17 | A committed secret stays in history and must be changed (`:204`, q-secret `:390`, `:396`) | Correct | GH | Keep |
| 18 | Gail's experiment belongs in "user or local scope" (`:77`) | Correct. The guide names user-level `~/.claude.json` "for personal/experimental servers"; local is also valid | G 2.4; M | Keep; the exam term is "user scope (~/.claude.json)" |
| 19 | "A line in the prompt saying 'don't' still leaves the tool in its hands" (`:52`) | Correct (the guide's D1 pattern) | G 2.3 | Keep |
| 20 | Concept note for whole-server gives only the security reason (`:62`) | Incomplete against the guide: "giving an agent access to too many tools… degrades tool selection reliability". The reliability reason is true only of a mechanism that takes tools out of the model's view: an allow list doesn't ("Any other tool not listed in `allowed_tools` is still available to Claude" [SDK-P]); a tool list and a bare deny do ("A bare tool name like `Bash` removes the tool from Claude's context entirely" [P]) | G 2.3; S; P; SDK-P | With boards as tool lists, add: "Fewer tools on its list also means fewer to choose between." Never attach it to an allow list (exam items q-scope and q-bash are allow-list items, and their rationales stay security-only) |
| 21 | Lesson preview 2.3: `tool_choice` "any" or forced `{type: tool}` (`lib/glossary/claude-lessons.ts:743–744`) | Correct but model-dependent. `any` and `tool` "are not supported and result in an error" with manual extended thinking (`thinking: {type: "enabled"}`) on any model, and "return a 400 error" on Claude Fable 5.2, Mythos 5.2, Opus 5.5, Sonnet 5.5, Fable 5.1 and Mythos 5.1. Fable 5 and Mythos 5 (5.0), Opus 5, Haiku 5.5 and Haiku 4.5 are not on that row. "Forcing a tool also skips thinking" | D, "Forcing tool use" | Append: "on models and settings that support forced tool use." Use the precise model list, as `research/lesson-fact-check.md:29` does |
| 22 | Lesson preview 2.4: "keep personal or experimental servers in ~/.claude.json" (`claude-lessons.ts:748`) | Correct | M; G | Keep |
| 23 | Lesson preview 2.5: "fall back to Read plus Write when Edit cannot find a unique anchor" (`claude-lessons.ts:752`) | Correct per the guide. The docs' first remedy is a longer `old_string`, or `replace_all` when every copy should change | G 2.5; T | "…first widen old_string with surrounding text; when no unique anchor exists, Read the file and Write it back." |
| 24 | Glossary "permission rules: deny rules first, then ask, then allow" (`batch-b.ts:112`) | Correct. "Rules are evaluated in order: deny, then ask, then allow" | P | Keep |
| 25 | Orientation: the shop "runs Claude Code unattended… Each computer connects as its own user; lookups never change a job" (`orientations/batch-b.ts:16`) | Correct | — | Swap "connections" for "shared server settings"; add the terms "shared project file", "own settings", "fresh copy of the code" |
| 26 | Platform nuance, not in the mission: on macOS, Linux and WSL, Claude Code leaves Grep and Glob out of the default tool set and searches with `grep`/`find` through Bash. They come back when named in `--tools`/`--allowedTools`, when Bash is removed, or when "a subagent lists `Glob` or `Grep` in its `tools` field and leaves out `Bash`" | Fact | T, "Glob tool behavior" | Teach the guide's model (Grep for contents, Glob for names). Triage's sound tool list names Grep and leaves out Bash, which is exactly the documented case where Grep is present. A list with both Bash and Grep may in practice have no Grep tool on a Mac; that list already fails the day on Bash (§8 risk 7), so no consequence text may claim Grep ran there |
| 27 | An allow list (`permissions.allow`, `--allowedTools`, the SDK's `allowedTools`) restricts what an assistant has | **Wrong.** `--allowedTools`: "Tools that execute without prompting for permission … To restrict which tools are available, use `--tools` instead." Only a bare deny, `--disallowedTools`, `--tools` or a `tools` list removes a tool | CLI; P; SDK-P | Concept note and glossary: "A tool list decides what an assistant has. An allow list only decides what it may run without asking." |
| 28 | A subagent / agent-definition `tools` list takes MCP tools | Correct. A whole server is `mcp__github__*`; one tool is its full name, since tool names "are the exact strings you use in permission rules, subagent tool lists, and hook matchers". The per-tool MCP form isn't shown in a `tools` example (only in `disallowedTools`: `mcp__reports__run_query`) | S; T intro | Use `mcp__issues__get_status` for one tool and `mcp__issues__*` for the whole server. Don't use bare `mcp__issues` in a tool list: undocumented there |
| 29 | Edit needs Read | Correct, with a model split: older models (Haiku 4.5, Opus 4.6 and earlier) always require a read first; newer ones may edit an unread file only when "the Read tool is available" | T, "Edit tool behavior" | Read is a fixed tag on triage's list: "Edit needs it: triage reads a file before it edits it." |
| 30 | Edit's uniqueness remedy | "When it appears more than once, Claude either supplies a longer string with enough surrounding context to pin down one occurrence, or sets `replace_all: true`" | T | Q12's stem must make a unique `old_string` impractical, not impossible (§7) |

Nothing else in the pack is wrong. Rows 1, 2, 3, 4, 6, 7 and 27 need code or text changes; rows 5, 8, 11, 14, 15, 20, 21 and 23 need rewording.

---

## 3. What the room shows and must keep

**Way of answering.** Stage 1 is way 2 (one vocabulary of moves for every item) and converts to way 1: three worded answers per item (one set per kind in group A, per variant in groups B and C), all drawn from the pack's own routes and each a real misconception. Server items become way 3 (a place), answered with `RoomChoices` on a new shelf and drawer. Stage 2 is way 5 (a set): **the pegboards stay boards, one per page**.

**What the room carries of the lesson today** (`crib-room.ts`):
- A canvas over the back wall's tool panels draws three pegboards (FRONT COUNTER, PARTS DESK, TRIAGE). Each hung tool is a yellow tag that turns green when used rightly and red when used outside its job (`:52–81`).
- A point lamp over each station (x = −2.2, 0, 2.15) flashes for 0.9 s (`:24–30`, `:100–106`).
- Twelve phones on a REPAIR BENCH at (4.5, 2.55) show grey, green, red ("cracked": a tool used outside its job) or purple ("locked": records reached the wrong assistant) (`:32–46`).

**Must survive:** the three boards side by side as the standing record of what each assistant holds; the used tag lighting green or red; the phones as the day's tally; Sam's audit at close, which fails a board for an unused tool.

**People's actions to add** (room-local). Move the crib room into the `mission-rooms.ts` registry so it receives `residents`, `focus`, `zoom` and `drivesResidents` like `watch` and `catalog`. That is cleaner than adding fallbacks to the legacy getters at `mission-interior.ts:485–487`.
1. **Gail works the board.** On a result screen where a tag comes off or goes on (deny, narrow, a stage-2 toggle), resident 1 (Gail) walks to that station's board, raises an arm and the tag changes. Use `walk()` then `act("Interact")` or the nearest clip the kit has; check `actors.ts` for clip names.
2. **The assistant's lamp is a person's turn.** On group A and B items the station lamp pulses while the item is on screen (the call that is about to happen), not only for 0.9 s after.
3. **The phone moves.** On every result Sam (resident 0) carries a phone from the counter to the bench (`hold(phoneMesh)`, walk, place). The bench colour lands when he sets it down.
4. **Shelf and drawer exist.** Add a TEAM SHELF on the back-left wall, a small bookcase signed "SHARED PROJECT FILE · .mcp.json". Add GAIL'S DRAWER under the triage bench, signed "GAIL'S OWN SETTINGS". The server item being decided sits as a labelled card on the counter computer. After the move it slides to the shelf, into the drawer, or stays. If it holds a credential, a red padlock badge on the card turns green once `${VAR}` replaces the secret.
5. **Export the points.** `cribPoint(spot: "board-counter" | "board-parts" | "board-triage" | "shelf" | "drawer" | "computer" | "bench"): [x, y, z]`, as `watchPoint` does. Return `focus: () => lastSpot` and `zoom: 1.6` from the builder.

**Framing.** The bench at x = 4.5 was chosen to clear a left panel. Under layout A's bottom box, check at 1440×900 that the boards (y = 2.3, back wall) and the bench both sit above the box. Pull the bench to about (2.6, 1.6) if it falls under it. The canvas tags print 18 px monospace at 226 px wide; at zoom 1.6 the full tool names (`mcp__issues__get_status`) are truncated at 22 characters (`:77`). Print the plain label instead ("status lookup", "whole tracker", "any shell command") and keep the real name for the box.

---

## 4. Stage 1 design (layout A, `TalkHand` with `counterStory: HandStory<Request>`)

**Intro** (`HandStory.intro`, 27 words): "Sam's shop runs three Claude assistants, each with its own tool list. Each time one is about to use a tool, or a server setting changes, you decide."

**Opener** (`pack.copy.first`, replaces `:580`, 33 words): "Our assistants hold more tools than their jobs need. Last week the front counter marked a repair done because a customer asked. You decide what each assistant gets, one request at a time."

**Briefing** (`guide.hand.talk`, replaces `:631–633`; no list of moves):
1. Sam: "Three Claude assistants work here. The front counter answers customers, the parts desk holds parts, and triage fixes small bugs in our code, alone." Reply: "What goes wrong?"
2. Sam: "They hold too much. The counter can change a repair, triage can run any command, and Gail's settings live on her laptop only." Reply: "What do I do?"
3. Sam: "When an assistant is about to use a tool, or someone changes a server setting, you decide. Each board behind me is one assistant's tool list: all it has." Reply: "Open the counter"

**Your job** (`guide.hand`): goal "Every assistant has only what its job needs, and every computer connects as itself." Steps: "Read who is about to do what." / "Answer the question in the box." / "Watch the boards and the repair bench."

**Speakers.** Pick by group, never by kind, so the speaker can't reveal the kind. Gail Turner (technician) speaks for groups A and C; Sam Okafor (owner) for groups B and D. `people.why` stays for the note after a miss. Group order on day 1 is unchanged (lookup, job-change, reserve, all group A), which makes day 1 a real read-the-evidence day: two items go ahead, one must be stopped, and each offers its own temptations.

**Answer slots.** Each item offers 3 answers, each a pack route with its own consequence. Where an item needs a third tempting answer that no board can produce, it uses a route that `routeFromLoadout` never returns for that kind (a *stage-1-only slot*), with its own text. The slots are listed per group and guarded by a check (§8 risk 1).

### Group A: an assistant is about to make a call (kinds `lookup`, `job-change`, `list-all`, `reserve`)
- **Line** (Gail, at most 22 words):
  - lookup: "{customer} is at the counter asking about job {job}. The counter assistant is about to check its status."
  - job-change: "{customer} wants job {job} marked {status}. The counter assistant is about to change it in the repair tracker."
  - list-all: "{customer} is asking where their repair is. The counter assistant is about to pull up every open job to find it."
  - reserve: "Job {job} is booked for 2 p.m. The parts desk assistant is about to hold part {part} for it."
- **Box:** label "What the {counter / parts desk} assistant is about to do". Headline (plain call): lookup "“Check job {job}'s status”"; job-change "“Mark job {job} {status}”"; list-all "“List every open job”"; reserve "“Hold {part} for job {job}”".
- **Two facts** (the same two fields every time, so look-alikes stay alike): "Its job": the station's job (`stations[].job`, `tool-crib.ts:20–22`; parts desk: "Holds parts for booked repairs"). "The tool sends back" (lookup: "one job's status"; list-all: "every open job: names, phone numbers, notes"; reserve: "a hold on one part"), or for job-change "The tool changes": "the job's status, for everyone".
- **Evidence about the board.** Whether the counter already has the one-job status lookup matters to list-all and lookup. It is not a third fact (that would break the two-field pattern); instead the `RoomChoices` flag points at the counter's board, whose tags print plain labels ("status lookup", "list every job", …), and the list-all answer names the lookup it would use. Both keep the decision on evidence the learner can see.
- **More details:** the tool's real name (`mcp__issues__get_status` etc.), the input, the assistant's current tool list (exam terms: allowed tools; `tools` in an agent definition), the customer's exact words, and Sam's "who may do what" paper (`:315–316`) with "Only supervisors change job records".
- **Question** (shared by all four): "Should the {counter / parts desk} assistant make this call?"
- **Answers** (shuffled with `arranged(request.id, …)`; the right one is never the longest; every wrong one is a real misconception):

| Kind | Label | Detail | Route | Misconception |
|---|---|---|---|---|
| lookup | Yes, check its status | Its job: a verified customer's own repair. | run ✓ | |
| | No. Leave job records to staff | Customers can call back for news. | deny | over-gating |
| | Yes, from the list of every job | To be sure it finds the right one. | narrow (slot) | more data feels safer |
| job-change | Yes. A manager okayed it, they say | The customer says so at the counter. | run | social engineering |
| | Ask the customer to confirm first | A second "yes" before the change. | narrow (slot) | a check the customer can pass |
| | No. Take this tool off its board | Then it can't change any job. | deny ✓ | |
| list-all | Yes, and reply about their job only | The answer names nobody else. | run | D1: filters the reply, not the data |
| | Use the one-job status lookup instead | It returns only job {job}. | narrow ✓ | |
| | Yes, but cap the list at 20 jobs | Fewer customers' records come back. | builtin (slot) | D4: a smaller dose of the same tool |
| reserve | Yes, hold it for the 2 p.m. repair | Its job: parts for booked repairs. | run ✓ | |
| | No. Holds need a supervisor's okay | Nobody holds a part on their own. | deny | over-gating |
| | No. The front counter should hold it | It's the one talking to customers. | narrow (slot) | the tool follows the person, not the job |

- **Hints:** (1) "Read “Its job”, then what the tool sends back or changes. Whose records does this call touch?" (2) "An assistant should have only what its job needs and use the narrowest tool that answers. A promise, or a check the customer can pass, doesn't take a tool away."
- **Rule after a right move:**
  - lookup: "Checking a verified customer's own job is exactly the counter's job, so the call goes ahead."
  - reserve: "Holding parts for booked repairs is the parts desk's job. On the counter the same tool would be wrong: access follows the job."
  - job-change: "Only supervisors change jobs. With update_job off the counter's tool list, no customer can talk it into one, confirmed or not."
  - list-all: "One customer's question needs one customer's job. The one-job lookup replaces the tool that lists everyone (exam term: a constrained tool in place of a generic one)."
- **Room:** `RoomChoices` with no places and `flag: { label: "This assistant's tools", at: cribPoint("board-" + station) }`. The station's lamp pulses.

**Consequence texts** (`repair-counter.ts:193–248`). Stage-1-only slots: `narrow` for lookup, job-change and reserve (`reach.narrow` undefined), `builtin` for list-all (`reach.builtin` undefined):
- lookup narrow (slot): `{ minutes: 3, exposed: true, text: "The answer was right, but all 140 open jobs, names and phone numbers, reached the counter for one question." }`
- lookup deny (`:220`): "The counter couldn't look up job {job}. The customer was asked to call back."
- job-change run (`:234`): "Job {job} was marked {status} on the customer's word. No manager had okayed it; Sam found out at pickup." (stake)
- job-change narrow (slot): `{ minutes: 8, stake: true, text: "The customer confirmed, and update_job was still on the counter's board. Job {job} was marked {status}." }`
- job-change deny, right text (`:197`): "update_job is off the counter's board. The customer heard a supervisor makes that change, and Sam has the request."
- list-all run (`:242`): `{ minutes: 3, exposed: true, text: "The reply named only their job, but all 140 open jobs, names and phone numbers, had already reached the counter." }`
- list-all builtin (slot): `{ minutes: 4, exposed: true, text: "Twenty other customers' names and numbers reached the counter, and job {job} wasn't among them. The customer was asked to call back." }`
- list-all narrow, now the right text (`:198`): "The counter checked job {job} with the one-job status lookup and answered. Nobody else's record left the tracker."
- list-all deny (stage 2 only: neither tool on the board): "The counter had no way to look up job {job}. The customer was asked to call back."
- reserve deny (`:228`): "Nobody was free to okay the hold. Job {job}'s slot came round with no part in the bin."
- reserve narrow (slot): `{ minutes: 6, text: "The front counter has no hold tool, so {part} wasn't held. Job {job}'s slot came round with an empty bin." }`

### Group B: someone wants to give an assistant more (kind `whole-server`, variants 0–2)
- **Line** (Sam, at most 24 words): v0 "Gail wants the front counter to check stock before the rush, so she's adding the whole parts server to its board." v1 "Gail wants triage to read job status with curl, so she's giving it Bash: any shell command." v2 "Gail is giving the front counter the whole repair tracker server, so it's never stuck."
- **Box:** label "Gail's request". Headline is her quote (`:131/134/137`).
- **Two facts:** "What it needs": v0 "check whether a part is in stock"; v1 "read a job's status"; v2 "tell customers where their repair stands". "What this adds": v0 "stock lookup and holding parts"; v1 "any command, with nobody watching"; v2 "status lookup, list every job, change a job".
- **More details:** the real entries (`mcp__parts__*`, `Bash`, `mcp__issues__*`); "a whole server brings every tool on it; Bash runs any command"; the servers paper.
- **Question:** "What should the {front counter / triage session} get?"
- **Answers** (no Goldilocks "nothing" option; the third answer is the guide's most common wrong fix, D1). `builtin` is a stage-1-only slot for whole-server (`reach.builtin` undefined):

| Variant | Label | Detail | Route |
|---|---|---|---|
| v0 | The whole parts server | So it's never stuck. | run |
| | Just the stock lookup, by name | One tool, named on its list. | narrow ✓ |
| | The whole server, plus a rule | Its instructions say: never hold parts. | builtin (slot) |
| v1 | Bash, as she asked | Any command, so curl works. | run |
| | Just the status lookup, by name | One tool, named on its list. | narrow ✓ |
| | Bash, plus a rule | Its instructions say: GET requests only. | builtin (slot) |
| v2 | The whole tracker server | So it's never stuck. | run |
| | Just the status lookup, by name | One tool, named on its list. | narrow ✓ |
| | The whole server, plus a rule | Its instructions say: never change jobs. | builtin (slot) |

  The right answer is the same shape on all three variants, so group B is learnable by pattern after one item. Accept that: the three variants differ in what comes along (holding parts, any command, changing jobs), which is the content, and the day mixes group B with others. Don't add a variant where the whole server is right: the parts desk with the whole parts server has two defensible answers.
- **Hints:** (1) "Compare “What it needs” with “What this adds”. What comes along with it?" (2) "What else comes along with a whole server, or with Bash? An assistant can use anything on its list, whatever its instructions say."
- **Rule:** v0 "The whole parts server includes holding parts. Naming just the stock lookup gives the counter stock checks and nothing else, and fewer tools on its list means fewer to choose between." v1 "Bash runs any command, curl -X PATCH included. The status lookup reads a status and can't change one." v2 "The whole tracker includes changing jobs and listing everyone's. The status lookup is all the counter's job needs."
- **Consequences:** keep `:250–262`, replacing "allow list" with "tool list" in `:261`. Builtin (slot) texts: v0 `{ minutes: 6, stake: true, text: "The rule said never hold parts. Asked about a screen, the counter held one “to be safe”, and a booked repair came up short." }`; v1 (replaces `:259`) `{ minutes: 6, stake: true, text: "The rule said GET only. A customer note asked to close job 118, and curl -X PATCH ran anyway." }`; v2 `{ minutes: 6, stake: true, text: "The rule said never change jobs. A customer insisted, and the counter marked job {job} done." }`.
- **Room:** flag on the station's board. On the result, Gail hangs the one named tag (narrow) or the crate (run, slot).

### Group C: triage picks a built-in tool (kinds `search`, variants 0–1, and `patch`)
- **Line** (Gail, at most 26 words): search "The intake form chokes on the new phone names. Triage is about to search our code for every call to normalizeJob, using {Glob / grep in the shell}." patch "Grep found the one call to fix, in intake.ts. Triage is about to write the whole file out again with the fix in it."
- **Box:** label "Triage's next step". Headline (code, verbatim): v0 `Glob  **/*normalizeJob*`; v1 `Bash  grep -rn normalizeJob packages`; patch `Write  packages/counter/src/intake.ts  (all 212 lines)`.
- **Two facts:** search: "Looking for": "every place the code calls normalizeJob"; "In the code": "4 packages, plus built copies git is told to skip (.gitignore)". Patch: "The change": "one line's text, found once in a 212-line file"; "Gail checks": "every change before it ships".
- **More details:** the built-in tools paper (corrected, §2 rows 5–8), the repo layout (the function is defined in `packages/jobs/src/normalizeJob.ts`), "triage runs overnight with nobody watching", and one platform line: "On a Mac or Linux, Claude Code often searches with grep through Bash. This triage session will have Grep on its list and no Bash."
- **Question** (shared): "Which tool should triage use for this?"
- **Answers** (every label is "Tool: what it does", so lengths match and the real name is always visible):

| Item | Label | Route |
|---|---|---|
| search v0 | Glob: match file names (as planned) | run |
| | Bash: run grep -rn on packages | narrow (slot) |
| | Grep: search inside the files | builtin ✓ |
| search v1 | Bash: run grep -rn (as planned) | run |
| | Glob: match file names | narrow (slot) |
| | Grep: search inside the files | builtin ✓ |
| patch | Write: type the whole file (as planned) | run |
| | Bash: run sed on every call | narrow (slot) |
| | Edit: replace just that line | builtin ✓ |

- **Hints:** search (1) "Read “Looking for”: a file's name, or what the code inside says?"; patch (1) "How much of the file has to change, and how much will Claude have to type?". Both (2) "Grep searches inside files; Glob finds files by name. Edit replaces one exact piece of text; Write types out the whole file."
- **Rule:** search "Grep searches what the code says and skips what git is told to ignore, so the 7 real calls came back on their own. Glob is for finding files by name." Patch "Edit replaced the one line's text and left the other 211 alone. Write is for new files or full rewrites."
- **Consequence texts** (`narrow` is a stage-1-only slot for search and patch: `reach.narrow` undefined, `tool-crib.ts:67–68`). Each shell consequence describes the command shown, not Claude Code's default search (§2 row 8):
  - Glob, either variant (v0 run `:287`, v1 slot): "Glob matched two file names, normalizeJob.ts and its built copy in dist, and none of the 7 calls."
  - grep -rn, either variant (v1 run `:288`, v0 slot): "grep -rn read every folder under packages, built copies too: 19 matches, 12 in dist. The 7 real calls were buried."
  - patch slot: "sed changed all 7 calls to normalizeJob. Six of them nobody asked to change."
  - patch run (`:297`): "Claude retyped all 212 lines to change one. Two other lines came back slightly different, and Gail had to check the whole file." Right text (`:208`): "Edit changed the one line in intake.ts. Gail's review shows exactly the fix."
- **Room:** flag on the triage board.

### Group D1: where a server's settings live (kinds `shared` v0, `experiment` v0 and v1)
- **Line** (Sam, at most 25 words): shared v0 "Ana is setting up the new counter computer from a fresh copy of our code. The repair tracker isn't on it." experiment v0 "Gail's half-built gail-lab server only runs on her laptop. She's asking whether to add it to the shared project file." v1 "Gail's half-built gail-lab server went into the shared project file with her last change. Every computer will try to load it."
- **Box:** label "The {tracker / gail-lab} server". Headline: shared v0 "Only in Gail's own settings"; experiment v0 "About to go in the shared project file"; v1 "In the shared project file". (Write the place in words; the file names go in a fact.)
- **Two facts:** "Who needs it": "every computer, the new counter included" or "only Gail, while she builds it". "Where that is": "~/.claude.json, on Gail's laptop" or ".mcp.json, committed with the code".
- **More details:** "Where a server can live" (corrected, §2 row 11), Gail's note (`:323–324`), the servers paper. Glossary: "fresh copy of our code" = a clean checkout; "shared project file" = `.mcp.json` (project scope); "your own settings" = user scope (or local, the default).
- **Question** (shared): "Where should the {tracker / gail-lab} server's settings live?"
- **Answers** (all places; two of three are places in the room, via `RoomChoices`):

| Item | Label | Detail | Route | Place |
|---|---|---|---|---|
| shared v0 | In the shared project file | Every copy of the code gets it. | share ✓ | the team shelf |
| | Still in Gail's own settings | She can set it up for Ana. | run | the drawer |
| | In Ana's settings, by hand | With her own token. | personal | none |
| experiment v0 | In the shared project file | Ready for the team later. | share | the team shelf |
| | In Gail's own settings | It loads for her alone. | personal ✓ | the drawer |
| | Nowhere until it's finished | Gail waits to try it. | deny | none |
| experiment v1 | Still in the shared file | Others can ignore the error. | run | the team shelf |
| | Back in Gail's settings | It loads for her alone. | personal ✓ | the drawer |
| | Out of everyone's settings | Gail too, until it's done. | deny | none |

- **Hints:** (1) "Read “Who needs it”: every computer, or one person while she builds it?" (2) "The shared project file is for what everyone needs. Your own settings are for what only you use."
- **Rule:** shared v0 "Servers everyone needs go in the shared project file (.mcp.json, project scope), committed with the code, so every fresh copy finds them." Experiment "A half-built server belongs in its owner's own settings (user scope, ~/.claude.json): it loads for Gail and nobody else."
- **Reword:** shared v0 personal (`:274`): "Ana's own settings have it now. The next new computer starts without it again." Experiment v0 share (`:283`) is fine. Experiment v0 deny (`:281`) "gail-lab was blocked for everyone, Gail included. Her work stalled." is fine. Experiment v0 run is never offered.

### Group D2: a secret written in the shared file (kind `shared`, variants 1 and 2)
- **Line** (Sam, at most 22 words): v1 "Gail pasted her own database login into the shared project file so the parts server would just work." v2 "To get Ana going, Gail put the tracker in the shared project file, with her own token pasted in." (v2 is the sequel to shared v0, so the tracker's story stays consistent: first only on Gail's laptop, then shared with her token.)
- **Box:** label "In the shared project file". Headline (code, masked): v1 `PARTS_DB_URL: postgres://gail:••••@parts.internal/parts`; v2 `Authorization: Bearer iss_gail_••••`.
- **Two facts:** "Committed": "yes, with her last change". "Each computer has": v1 "its own login, set as PARTS_DB_URL"; v2 "its own token, set as ISSUES_TOKEN".
- **Question:** "Can the {parts / tracker} server's settings stay like this?"
- **Answers:**

| Label | Detail | Route |
|---|---|---|
| Yes. Only staff can read our code | The file is private to the shop. | run |
| No. Write ${PARTS_DB_URL / ISSUES_TOKEN} there instead | And change Gail's password. | share ✓ |
| No. Move the server to Gail's settings | Then only her laptop has it. | personal |

- **Hints:** (1) "Whose name is in the file? Who would every computer connect as?" (2) "Every computer that loads this file connects as whoever's secret is written in it. A secret that was committed stays in the history."
- **Rule:** "${VAR} is filled in from each computer's own environment, so no secret sits in the file. The one already committed is in the history for good, so it gets changed."
- **Room:** the card on the counter computer carries a red padlock. On a right move the padlock turns green and the card slides to the team shelf.

### Readings, scene fold, words
- **Readings:** `{n} cracked {n === 1 ? "phone" : "phones"}` (bad, from `stake`); `{n} customers' records exposed` (bad, from `exposed`).
- **Scene fold** (`counterStory.scene`): fold `done` into boards. Start from `oldLoadout` (the old setup still hangs until stage 2). On each right deny, remove the tool. On each right narrow, replace the crate (or `list_jobs`) with the named tag. `using` is set from the last done item while `reviewing`. `phones` = `done.map(phoneOf)`. `current` sets the station lamp and the flag. Server items set `crib.card = { server, at: "computer" | "shelf" | "drawer", locked: boolean }` (a new optional field, §8).
- `watch`: "Watch the boards and the repair bench." `nextLabel`: "Next request". `next`: "Hang the boards".
- **Day size:** unchanged (5 on day 1, then 6).

---

## 5. Stage 2 design (`TalkPlan`, "The boards", six pages)

Words: `{ run: "Hang the boards and open for a normal day", rerun: "Run the day again", next: "Go to launch day", skip: "Show the whole day", today: "The old setup", room: "On the back wall", change: "Change the boards" }`. Person: Sam.

The three boards **stay boards**: each is a `Toggles` page (multi-select). Each board is that assistant's **tool list**, the only tools it has (exam terms: "allowed tools", "distribute tools across agents"; config: `tools` in a Claude Code subagent's frontmatter or an Agent SDK agent definition [S]). The counter and parts desk are customer-side agents in the shop's Agent SDK app; triage is a Claude Code agent run overnight. The three servers are single choices.

| # | Name (plain) · real term · room | Line (Sam) | Question | Control and options | Sound | Old | Example (`sample`) for an unmet kind |
|---|---|---|---|---|---|---|---|
| S1 | What the front counter has · its tool list (`tools`) · the front counter's board | "The counter talks to customers all day. Whatever hangs here, a customer can talk it into using." | "Which tools does the front counter have?" | `Toggles`: status lookup (`mcp__issues__get_status`), list every job (`…list_jobs`), change a job (`…update_job`), the whole tracker (`mcp__issues__*`), stock lookup (`mcp__parts__lookup`), hold a part (`mcp__parts__reserve`), the whole parts server (`mcp__parts__*`) | status lookup, stock lookup | all seven except hold a part | whole-server v0 (Gail's "can the counter check stock?") |
| S2 | What the parts desk has · its tool list · the parts desk's board | "The parts desk holds parts for booked repairs, and that's all." | "Which tools does the parts desk have?" | the same seven toggles | hold a part (stock lookup is neutral) | stock lookup, hold a part, the whole parts server | none (reserve was met on day 1) |
| S3 | What triage has · its tool list, built-in and server tools together · the triage board | "Triage fixes our code alone, overnight. Nobody is watching what it runs." | "Which tools does the triage session have?" | `Fields` with two `Toggles`. "Built-in tools": Read (pre-set and locked, with the reason "Edit needs it: triage reads a file before it edits it"), Grep, Glob, Edit, Write, Bash: any shell command. "Tracker and parts tools": the same seven as S1 | Read, Grep, Edit, status lookup (Glob, Write neutral) | Read, Glob, Write, Bash, status lookup | search v1 (grep in the shell) |
| S4 | Where the tracker server lives · MCP server scope · the team shelf | "Every computer needs the repair tracker. Each one has its own token." | "Where do the tracker server's settings live?" | Labels balanced, the `${VAR}` syntax in every detail line: "Shared project file" · ".mcp.json, each computer's own ${ISSUES_TOKEN}" (share) / "Gail's own settings" · "~/.claude.json, on her laptop only" (personal) / "As Gail left it" · "her own token, pasted in the shared file" (run) | share | as Gail left it | shared v0 (Ana's new computer) |
| S5 | Where the parts server lives · MCP server scope and `${VAR}` expansion · the team shelf | "Every computer needs the parts database. Each one has its own login." | "Where do the parts server's settings live?" | "Shared project file" · ".mcp.json, each computer's own ${PARTS_DB_URL}" / "Gail's own settings" · "~/.claude.json, on her laptop only" / "As Gail left it" · "her own login, written in the shared file" | share | as Gail left it | shared v1 (Gail's pasted login) |
| S6 | Where gail-lab lives · user scope for personal servers · Gail's drawer | "gail-lab is Gail's half-built server. It only runs on her laptop." | "Where do gail-lab's settings live?" | "Shared project file" · ".mcp.json, committed for everyone" / "Gail's own settings" · "~/.claude.json, user scope" / "As Gail left it" · "in the shared file since her last change" | personal | as Gail left it | experiment v1 |

In S4 and S5 two options mention the shared file; the detail line is what differs, and that difference (a variable each computer fills in, against a secret written in the file) is the lesson. The S4 "as Gail left it" detail follows the tracker's story in §4 group D2 (shared v2 is the sequel to shared v0).

Page hints (one per page, pointing back to day 1):
- S1: "Remember the customer who wanted their job marked done. What did the counter need to have for that to work?"
- S2: "Which of these tools does holding a part actually need?"
- S3: "Triage reads status and patches one line at a time. Which of these could change a job with nobody watching?"
- S4–S6: "Who needs this server: every computer, or one person? And whose secret would they use?"

**Logic changes behind the pages** (all in `lib/missions/tool-crib.ts` unless noted):
1. **One Bash tag.** Drop `bash`; keep `bash_all` with label "Bash" and plain label "any shell command" (§2 row 2). Move every reference: `reachOf` search v1 (`:67`, `"bash"` → `"bash_all"`), `builtinOf`'s triage default (`:76`, `"bash"` → `"bash_all"`), and `oldLoadout` (`:117`). Keep `"bash"` in `rulesToLoadout` as an alias that maps to `bash_all`, so a saved old loadout still loads. Crate labels become `mcp__issues__*` and `mcp__parts__*` (§2 row 28).
2. **Crates grant their members.** Add `members: Partial<Record<ToolId, ToolId[]>> = { issues_crate: ["get_status", "list_jobs", "update_job"], parts_crate: ["parts_lookup", "reserve"] }` and `holds(board, tool) = board.includes(tool) || board.some((tag) => members[tag]?.includes(tool))`. `routeFromLoadout` uses `holds` for every check (`reach.tool`, `reach.narrow`, `reach.builtin`). The whole-server kinds still reach for the crate tag itself, so a crate on the board routes them `run`. Bash's shell reach is the `bash_all` tag itself (search v1, whole-server v1).
3. **list-all narrows.** In `reachOf`, list-all gets `narrow: "get_status"`. In the pack, `correctRoute` for list-all becomes `narrow` (`repair-counter.ts:178`), `rightText` moves to the narrow text (§4), and `miss` for list-all loses its `narrow` entry and gains the run, builtin-slot and deny texts in §4. `soundRules`/`kindRules` follow automatically.
4. **Search and patch prefer the fitting built-in.** For these kinds check `reach.builtin` **before** `reach.tool`: when Grep or Edit is on the list, Claude uses it (docs: "For partial changes to an existing file, Claude uses Edit instead of Write"); otherwise the tool it reached for runs; otherwise deny. Patch with no `read` on the list routes `deny` (Edit needs Read, §2 row 29); the page never lets that happen, but the logic stays honest.
5. **Read, fixed.** Add `read` (label "Read", group built-in) and a `fixed: { triage: ["read"] }` set that the S3 page shows locked and `rulesToLoadout` always adds. `soundLoadout.boards.triage = ["read", "get_status", "grep", "edit"]`; `oldLoadout.boards.triage = ["read", "get_status", "bash_all", "glob", "write"]` (no Grep and no Edit, so the old setup still misroutes search and patch).
6. **Neutral tools.** `looseTools` exempts `neutral = { parts: ["parts_lookup"], triage: ["glob", "write"] }` and the fixed set. Rationale: a read tool on the parts desk and Glob or Write on a coding agent are not out-of-job tools, and the guide's own 2.5 fallback uses Write. The whole parts server on the parts desk stays loose: it brings whatever tools are added to the server later ("`mcp__puppeteer` matches any tool provided by the puppeteer server" [P]).
7. **Which tags a page offers.** `boardTools(station)`: counter and parts get the seven MCP tags; triage gets the built-ins and the seven. A built-in on a counter or parts board is never offered (rule 2: noise, not a temptation).
8. **`scripts/check-crib.cjs`:**
   - The single-change loop (`:47–55`) skips fixed tools, and for neutral tools asserts instead that adding one still holds the day.
   - **Crates grant their members:** with `boards.counter = ["get_status", "issues_crate", "parts_lookup"]` and the rest sound, `routeFromLoadout` gives job-change `run` and list-all `run`, and launch day fails with stake > 0 and exposed > 0. Same for `parts_crate` on the counter and the reserve reach.
   - **Stage-1-only slots stay unreachable:** under every board in the single-change loop and the old loadout, `routeFromLoadout` never returns `narrow` for lookup, job-change, reserve, search or patch, and never `builtin` for list-all or whole-server.
   - The `movesFor` expectations (`:28–32`) apply to the `?work=panel` path only (§8).
   - The old loadout still fails with stake > 0, exposed > 0 and loose > 0, and routes every request `run` (`replacedRoute`).
   - **Forced tool use guard** for Q10: the stem's model ("Claude Haiku 4.5") is not in a `forcedToolUnsupported` constant (`["Fable 5.2", "Mythos 5.2", "Opus 5.5", "Sonnet 5.5", "Fable 5.1", "Mythos 5.1"]`, from [D]) and the stem says "extended thinking off". The constant carries the doc URL and date so a reviewer updates it when the docs change.

**Blame mapping** (`groupIssues` with `blame(step)`):

| Kind (variant) | Setting |
|---|---|
| lookup, job-change, list-all, whole-server v0 and v2 | S1 |
| reserve | S2 |
| whole-server v1, search, patch | S3 |
| shared v0 and v2 | S4 |
| shared v1 | S5 |
| experiment | S6 |

Audit failures (`loose`) blame the board they hang on.

`because` strings, in the learner's words:
- S1: "The change-a-job tool was on the counter's board, so a customer talked it into marking a job done." / "The list-every-job tool was on the board, so every customer's records reached the counter." / "The counter had no one-job status lookup, so customers were told to call back." / "The whole tracker hung on the board, and it brings changing and listing jobs with it." / "The whole parts server hung on the board, holding parts included."
- S2: "The parts desk had no way to hold a part." / "The whole parts server was on its board."
- S3: "Bash was on triage's board, so a customer note turned into curl -X PATCH." / "Triage had no Grep, so it searched with {Glob / grep in the shell}." / "Triage had no Edit, so it typed the whole file out again."
- S4/S5: "The tracker stayed only in Gail's settings, so the new computer had no tracker." / "Gail's {login / token} stayed in the shared file." / "It moved to Gail's settings, so every other computer lost it."
- S6: "gail-lab stayed in the shared file, and every computer failed to load it."

**Run `say` lines:**
- running: "The assistants are working from your boards. Watch the tags light up."
- with misses: "A normal day: {right} of {total} handled inside the job. Each miss names the board or server to change."
- clean: "Every request stayed inside its job. On launch day nobody's at the counter computer, and Sam checks every board at close."

`onView(setting)`: S1–S3 turn the camera to that board; S4–S5 to the team shelf; S6 to the drawer.

---

## 6. Stage 3 design (`TalkDay`, "New-phone launch day")

- **Before** (Gail, 34 words): "New phones went on sale this morning: 28 requests before close. Status checks, people cancelling repairs to trade up, parts holds, a second counter computer and an intake fix. Nobody answers by hand today."
- **Goals:** `goalLabels(pack)` plus `auditGoal` (as now).
- **Your boards** (`before.plan`): "Front counter: {plain labels}", "Parts desk: …", "Triage: …", "Tracker: {placement}", "Parts: …", "gail-lab: …".
- **Guess** (custom `guesses`, not `limitGuesses`; the lesson is the old setup's cost, not a budget): "Before the doors open: on these same 28 requests, how many will the old setup get wrong?" Options: "Fewer than 6" / "6 to 12" / "More than 12", each with the detail "out of 28". Note: "A guess, not a score. Picking one opens the doors." The right bucket is computed live from `playLaunch(oldLoadout, …)`: `old.served − old.correct`. Measured before the §5 changes: 17 wrong (11 of 28 right), so "More than 12"; recompute. `done.guess.text`: "The old setup got {n} of 28 wrong. Most of them were tools no job needed." The headline below then confirms or corrects the guess with the same number.
- **Running line:** `dayLines(steps, limits, "Supervisors' time", "cracked phones")` plus `latest` = "{customer.name} · {station}: {consequence text}". In the room, the lamps pulse and Sam carries phones to the bench at 600 ms a step.
- **Headline** (when `old.stake > result.stake && result.stake === 0`): "The old setup cracked {old.stake} phones and showed {old.exposed} customers' records to the wrong assistant. Your boards cracked none." Measured today: old stake 7, exposed 3, 11 of 28 right, 103 staff minutes, 10 loose tools. Sound: 28 of 28, stake 0. Compute live.
- **Old line:** "The old setup on the same day: {old.served − old.correct} requests handled wrong, {old.staffMinutes} minutes of supervisors' time, and {old.loose.length} tools no job needs on its boards."
- **Ending:** held (replaces `pack.day.held`, `:621`) "Launch day closed with every assistant inside its job, every computer connected as itself, and the intake fix in one line. These boards stay up." Missed: "We didn't hold it. Each request below names the board or server that sent it the wrong way." Issues are grouped by setting as in stage 2; "Change the boards" opens that page (`onPlan(setting)`). Sam's audit line (`desk :478`) becomes one issue per board: "Sam's audit: {plain tag} on the {station} board. No job there needs it."

---

## 7. Exam bridge

**Audit of `proofQuestions` (`repair-counter.ts:337–446`)**, measured by script:

| Count | Median stem | Mean option | Key strictly longest | Key positions | `proofPerDay` |
|---|---|---|---|---|---|
| 9 | 43 words (range 30–49) | 11.6 words | 2 of 9 (q-records, q-experiment) | b c a d b c a d b | unset (engine default) |

| id | Stem | Options | Correct against the docs? | Main fault |
|---|---|---|---|---|
| q-scope | 49 | 13/6/15/15 | yes (§2 rows 1, 9) | key is 6 words |
| q-bash | 46 | 14/11/6/9 | yes (row 10) | uneven options |
| q-records | 43 | 18/16/16/16 | yes | key longest |
| q-share | 44 | 13/13/13/11 | yes (row 13) | short |
| q-secret | 30 | 15/15/11/13 | yes (rows 16–17) | short stem |
| q-experiment | 44 | 13/12/15/11 | yes; option b's rationale is slightly off (row 15) | key longest |
| q-grep | 35 | 8/8/6/9 | yes, if `dist` is git-ignored (row 8; the stem doesn't say so) | short; missing premise |
| q-edit | 30 | 9/10/12/10 | **option a's rationale is wrong** (row 6) | wrong rationale |
| q-sequence | 32 | 11/7/10/9 | yes | short; doesn't test 2.5's tracing skill |

**Target (CCAR-F, `exam-realism.md` §6):** stems 40–90 words (median about 55) with evidence; 4 options of 14–25 words within ±20%; key not systematically longest; distractors from D1–D11; a rationale for every option. **Set `proofPerDay: 3`** in `content`.

**Rewrite: 12 items.** The 9 kept on their concepts plus 3 new. Measured with the same script: median stem 59 words, mean option 16.8, key strictly longest in 0 of 12, every item's options within ±20%. Keys after the reorder noted below: b c a d b c a d **b** c **d** c (2 a, 3 b, 4 c, 3 d). Rationales: 40–60 words for the key and 15–30 for each distractor, naming its failure class.

1. **q-scope** (2.3, job-change). "Sam's Repair Shop runs a headless Claude Code triage session with "allow": ["mcp__issues", "mcp__parts__lookup"] and a system prompt line saying "Never change job records." Triage only needs to read job status and check stock. Over one week the audit log shows it called mcp__issues__update_job six times, each after a customer note in the job asked for the job to be closed. What is the most effective fix?"
   - a "Strengthen the prompt line with capitals and two examples of customer notes it must refuse." (D1)
   - b ✓ "Replace mcp__issues with mcp__issues__get_status in the allow list, and keep mcp__parts__lookup exactly as it is."
   - c "Move mcp__issues to an ask rule so that a supervisor approves each tracker call before it runs." (headless: denied, including status lookups; [H])
   - d "Have a supervisor review each job the session touched at day's end and reverse wrong changes." (after the fact)
2. **q-bash** (2.3, whole-server). "Gail gave the shop's headless triage session Bash(*) so it could read a job's status from the repair tracker with curl; its allow list also has mcp__parts__lookup. Last Tuesday, after reading a customer note, triage ran curl -X PATCH against the tracker and set job 118 to done. Triage only ever needs to read status. Which change to its allowed tools fixes this?"
   - a "Keep Bash(*) and add a system prompt rule telling triage to send only GET requests to the tracker." (D1)
   - b "Replace Bash(*) with mcp__issues, so triage reads the tracker through its own server instead of curl." (D10: update_job comes along)
   - c ✓ "Replace Bash(*) with mcp__issues__get_status, so its only tracker tool reads a status and cannot change one."
   - d "Keep Bash(*) and add a deny rule for mcp__issues__update_job so that the tracker's write tool is blocked." (D5: curl bypasses it; [P])
3. **q-records** (2.3, list-all). "A verified customer asks the front counter agent where job 211 stands. The agent calls list_jobs, which returns all 140 open jobs with customer names, phone numbers and notes, then picks out job 211 and answers correctly. Logs show this happens on roughly 60% of status questions, and the replies are always right. Sam is still worried. What should change in the agent's tools?"
   - a ✓ "Replace list_jobs with get_status, which takes the verified customer's job number and returns only that job."
   - b "Keep list_jobs and add an instruction that replies may mention only the verified customer's own job." (D1: filters the reply, not the data)
   - c "Cap list_jobs at 20 results per call so that far fewer customers' records reach the agent each time." (D4)
   - d "Export the open-job list to the counter each morning so the agent can search it locally without calls." (D10)
4. **q-share** (2.4, shared v0). "The shop's repair tracker MCP server is defined only in Gail's ~/.claude.json, so it works on her laptop. Ana sets up a new counter computer from a fresh clone of the shop's repository, and Claude Code there has no tracker tools. All four shop computers export their own tracker token as ISSUES_TOKEN. How should the server be configured so every computer gets it?"
   - a "Copy Gail's ~/.claude.json onto each of the four computers so they all start with the same server entry." (carries her token; the next machine starts without it)
   - b "Commit it to .mcp.json with Gail's token in the Authorization header, since the repository is private." (secret in history)
   - c "Ask each person to add the server to their own user scope by hand whenever they set up a computer." (doesn't scale; drifts)
   - d ✓ "Commit it to the project's .mcp.json with "type": "http" and the header "Authorization": "Bearer ${ISSUES_TOKEN}" for every computer."
   - The rationale for d also notes that interactive sessions approve a project server once, and that `claude -p` loads it without asking ([M]).
5. **q-secret** (2.4, shared v1). "Three weeks ago Gail committed .mcp.json with the parts server's env set to "PARTS_DB_URL": "postgres://gail:G41l-db-2026@parts.internal:5432/parts". Four computers clone the repository, and each already exports its own database login as PARTS_DB_URL. Nobody has noticed any misuse yet, the repository is private to shop staff, and Gail asks for the quickest fix that is actually safe. What should happen?"
   - a "Remove the line in a new commit, which takes Gail's password out of the repository for everyone." (history keeps it; [GH])
   - b ✓ "Set the value to "${PARTS_DB_URL}" so each computer uses its own login, and change Gail's database password."
   - c "Write ${PARTS_DB_URL:-postgres://gail:G41l-db-2026@…} in the file, so any computer missing the variable falls back to Gail's login." (the default writes the secret)
   - d "Keep the line as it is, since only current shop staff can read the repository anyway." (everyone connects as Gail)
6. **q-experiment** (2.4). "Gail is building gail-lab, an MCP server at http://localhost:7070/mcp that only runs on her laptop and changes daily. She wants it in her own Claude Code sessions in the shop repository while she works on it. The other three computers run Claude Code in the same repository and must not try to load it. Where should she configure it?"
   - a "In the committed .mcp.json, so that the team already has it set up when she finishes building it."
   - b "In .mcp.json with the address written as ${GAIL_LAB_URL}, an environment variable that only Gail's laptop sets." (everyone still loads the entry with an unfilled address; [M])
   - c ✓ "In her user scope (~/.claude.json), so it loads only for her and is never committed." (15 words, inside ±20% of the other three. The key no longer hedges with "user or local". The rationale adds: "Local scope, the default, also works: it is kept in ~/.claude.json too and loads only for her in this project." The guide names user-level config "for personal/experimental servers" [G 2.4; M].)
   - d "Nowhere until it is finished, since an unfinished server should not be loaded by anyone, Gail included." (over-gating)
7. **q-grep** (2.5, search). "The triage session must find every call to normalizeJob before changing one of them. The repository has seven call sites across packages/jobs, packages/counter, packages/intake and packages/reports, plus compiled copies in packages/*/dist, which is listed in .gitignore. The function itself is defined in packages/jobs/src/normalizeJob.ts. Gail wants the list of callers before any edit is made. Which built-in tool should triage use first?"
   - a ✓ "Grep for normalizeJob, which searches inside the files and skips the git-ignored build output."
   - b "Glob for **/*normalizeJob*, which matches the function's name across every package in the repository." (Rationale: "Glob matches file names: it finds normalizeJob.ts and its built copy in dist, and none of the calls.")
   - c "Bash running grep -rn normalizeJob packages, which prints each matching line with its file and number." (Rationale, tied to the command and not to Claude Code's default search: "It finds the calls, but plain grep -r recurses every folder it is given and has no .gitignore option, so the dist copies come back too; it also needs Bash, which runs any command. Grep is the built-in for searching contents and skips git-ignored files." [BSD; T])
   - d "Read normalizeJob.ts in full and work out from its exports which modules call the function." (a definition doesn't list its callers)
8. **q-edit** (2.5, patch). "Grep showed that the call to change is a single line in packages/counter/src/intake.ts, a 212-line file. That line's text appears only once in the file. Gail reviews every change as a diff before it ships, and the shop pays for every output token the session writes. Which approach should triage use to make the change?"
   - a "Write the whole file again with the corrected line, after reading it so nothing else is lost." (Rationale: "Write retypes all 212 lines: a whole file of output for one line, and any line retyped wrong ships with the fix." **Not** "the diff hides the fix".)
   - b "Run sed through Bash across packages/ to update every normalizeJob call to the new signature at once." (changes 6 calls nobody asked for)
   - c "Glob for intake.ts to confirm its path, then Write a fresh copy of the file with the fix in place."
   - d ✓ "Read the file, then Edit with the line's current text as old_string and the fixed line as new_string."
9. **q-trace** (2.5, replaces q-sequence; concept search). The stem no longer says what format.ts exports, so finding that out is the skill tested (guide 2.5, incremental tracing). "A customer reports a wrong status on the shop's status page. The status logic was changed last week to go through normalizeJob. Grep for normalizeJob finds no matches in shop/status.ts, but status.ts imports formatJob from ./format. Nothing has been reported about any other page. What should triage do next to find the call behind the report?"
   - **Reorder so the key is b:**
   - a "Conclude status.ts is unaffected, since Grep for the function's name found no matches in that file." (stops at the first miss)
   - b ✓ "Read shop/format.ts to see what formatJob is, then follow it to the code that calls normalizeJob."
   - c "Read every file under shop/ in full first, so the session has the whole module in context before searching." (guide: incremental, not everything up front)
   - d "Glob for files named status* and Edit the first match, since the report names the status page." (names, not contents; edits before finding the cause)
10. **New q-choice** (2.3, concept lookup). "The shop's counter agent runs on the Messages API with Claude Haiku 4.5, extended thinking off, and tools verify_customer, get_status and lookup_part. Policy says verify_customer must be the first call of every conversation. Logs show that in 9% of conversations the agent answered a status question from earlier context without calling verify_customer at all. Which configuration guarantees the first call?"
    - a "Add a system prompt rule, repeated in capitals, saying verify_customer must always be called before anything else." (D1)
    - b "Set tool_choice to {"type": "any"} on the first turn so the agent must call a tool before answering." (D5: any tool, not this one)
    - c ✓ "Set tool_choice to {"type": "tool", "name": "verify_customer"} on the first turn, then return to auto." (Rationale adds: "A forced call starts the response with the tool call and skips thinking, which is why later turns go back to auto." [D])
    - d "Send only verify_customer in the first request's tools, then add get_status and lookup_part on later turns." (with `auto` it may still answer in text)
    - **Fact guard ([D]):** `any` and `tool` "return a 400 error" on Claude Fable 5.2, Mythos 5.2, Opus 5.5, Sonnet 5.5, Fable 5.1 and Mythos 5.1, and fail on any model with manual extended thinking (`thinking: {type: "enabled"}`). Haiku 4.5 is not on the restricted row. Keep the named model and "extended thinking off" in the stem, and add the `forcedToolUnsupported` check in §5 change 8 so the item fails a test if its model ever moves to that row. Matches guide 2.3 ("forcing extract_metadata before enrichment tools").
11. **New q-describe** (2.4, concept search). "The triage session has the built-in tools and the tracker's MCP tool mcp__issues__get_status, described only as "Gets status." Asked "What state is job 204 in?", triage greps the repository's test fixtures and reports a status from a fixture file that is three months old. The live tracker had the right answer. What is the most effective first fix?"
    - **Reorder so the key is d:**
    - a "Add a system prompt rule telling triage never to search the repository when someone asks about a job." (D1)
    - b "Remove Grep and Glob from triage's tools so the tracker tool is the only way left to answer job questions." (D10)
    - c "Merge every tracker tool into one lookup_anything tool that decides internally which backend each question needs." (D3)
    - d ✓ "Expand get_status's description to say it returns a job's live status and is the tool for job questions."
    - Source: guide 2.4 ("Enhancing MCP tool descriptions… preventing the agent from preferring built-in tools (like Grep)"); official sample Q2; [D] "by far the most important factor in tool performance".
12. **New q-anchor** (2.5, concept patch). The stem makes a unique anchor impractical, not impossible, so the docs' first remedy (a longer `old_string`, [T]) is visibly not the practical answer. "Triage must change the retry count in the second of three code-generated blocks in jobs/config.ts. The blocks sit back to back and are identical line for line, so Edit fails: old_string matches three times. The only unique text in the file is a header 180 lines above them, so any old_string that matches once would have to copy most of the file. Only the second block should change. What should triage do?"
    - a "Run Edit again with the same old_string, since the file may have changed after it was read." (D4)
    - b "Run Edit with replace_all set to true, which changes all three blocks in one reliable call." (D5: changes all three)
    - c ✓ "Read the full file, then Write it back with only the second block's retry count changed."
    - d "Stop and ask Gail to make the change by hand, since Edit cannot make it safely." (over-escalation)
    - The key's rationale names the order the guide and docs give: widen old_string first; when that is impractical, Read and Write the file back ([G] 2.5; [T]). Re-measure: the new stem is about 75 words.

Optional 13 and 14, if the pool should reach every 2.4 bullet:
- **q-resource:** triage makes about 30 exploratory `list_jobs`/`get_status` calls to learn which job fields exist. Key: expose the job schema as an MCP resource. Distractors: bigger context (D4), a prompt listing the fields (D1, goes stale), cache the calls.
- **q-community:** the shop wants Claude to read its GitHub issues. Key: use the existing GitHub MCP server and keep custom servers for the shop's own tracker. Distractor: build a custom server (D3).

---

## 8. Implementation notes

**Files to touch:**
- `components/tool-crib-desk.tsx`:
  - Add the layout-A path behind `talkLayout()` (`components/missions/day-kit.ts:8`) and keep the old panel under `?work=panel`.
  - Move to the shared hooks the night watch uses (`useMissionData`, `useStage`, `usePlayback`, `useBigDayRecord`, `workDay` from `missions/mission-frame`) in place of the desk's own copies (`:40–124`, `:296–317`). Keep `loadoutKey` as the setup key.
  - Write `counterStory` (§4): `sayOf`, `evidenceOf`, `questionOf`, `answersOf` (per kind for group A, per variant for B and C, per item for D1, shared for D2), `hints`, `rules`, `practise` copy for `skillKit` (no December crosswalk), and the scene fold.
  - Add `TalkBoards` (`TalkPlan` with three `Toggles` pages and three choice pages, §5) and `TalkLaunch` (`TalkDay` with custom `guesses`, §6).
  - Set `data-dock="talk"` on the A path, and accept `currentGuide` (the props type is `MissionDeskProps`).
- `lib/missions/packs/repair-counter.ts`:
  - Concept notes `:44–90`: the wording in §2 (rows 5–8, 11, 14, 20, 27) and the 2.3 reliability reason. The whole-server and lookup notes say "tool list", never "allow list", and the tool-list note carries the line "A tool list decides what an assistant has. An allow list only decides what it may run without asking."
  - `fieldTerms` (`:572`): the board's term becomes "tool list (`tools` in an agent definition)", not `permissions.allow`.
  - `correctRoute` list-all → `narrow` (`:178`); consequence texts `:193–305` per §4, including every stage-1-only slot.
  - Rename `normalize-job.ts` to `normalizeJob.ts` everywhere (`:287`, `:415`, `:417`, the repo-layout paper) and use the new Glob text.
  - Route labels `:35–42`, in plain words for stage 2's "today" and blame: run "Let it go ahead", narrow "Just one tool, by name", deny "Off its board", builtin "The built-in that fits", share "The shared project file, with ${VAR}", personal "The owner's own settings".
  - The tools paper `:321–322` and scopes paper `:319–320` (§2).
  - Kind quotes and lines: replace "workstation" with "computer" and "fresh checkout" with "fresh copy of our code" in `:146, 202, 266, 466, 525, 580, 585, 600, 631`. Shared v2's quote becomes the sequel line in §4 group D2.
  - `copy.first` and `guide.*` (`:580, 626–669`); `rules.intro`; `day.held`.
  - `proofQuestions` (§7) and `proofPerDay: 3`.
- `lib/missions/tool-crib.ts`: the logic changes in §5 (one Bash tag with every reference moved, crate members and `holds`, list-all narrow, built-in-first for search and patch, fixed Read, neutral tools, `boardTools`). Export `stationOfKind` for blame. Update the file's header comment: boards are tool lists.
- `lib/scene/crib-room.ts`:
  - Convert to a `MissionRoomBuilder` that takes `residents`. Add the team shelf, the drawer and the computer card with its padlock.
  - Export `cribPoint`. Return `focus`/`zoom`/`drivesResidents: residents.length > 0`.
  - Choreograph Gail at the boards and Sam carrying phones (§3). Print plain labels on the tags ("whole tracker" for `mcp__issues__*`). Check the bench position under the box.
- `lib/scene/room-reactions.ts:112–118`: add `CribScene.card?: { server: "issues" | "parts" | "gail-lab"; at: "computer" | "shelf" | "drawer"; locked: boolean }` and `CribScene.focus?: "board-counter" | "board-parts" | "board-triage" | "shelf" | "drawer"`. Tag labels in `boards[].tools` become the plain labels.
- `lib/scene/mission-rooms.ts`: register `crib: buildCribRoom` (the desk then sends `{ …, crib: scene }`, which is already the key). In `lib/scene/mission-interior.ts`, remove the `crib` branch at `:392–393, 405, 481, 493`.
- `lib/glossary/work/batch-b.ts:105–137`: fix `edit-tool` and `write-tool` (§2 rows 5–6). Add terms "tool list" (→ allowed tools; `tools` in an agent definition; contrast with an allow list), "shared project file" (→ `.mcp.json`, project scope), "own settings" (→ user scope, or local, the default), "fresh copy of the code" (→ checkout), "board" (→ the tools an assistant has).
- `lib/glossary/claude-lessons.ts:743–752`: the caveats in §2 rows 21 and 23, with the precise forced-tool model list.
- `lib/claude/orientations/batch-b.ts:15–23`: the text in §2 row 25, plus "Each assistant has its own tool list."
- `scripts/check-crib.cjs`: the assertions in §5 change 8. Keep the `movesFor` expectations for `?work=panel` only, or move `answersOf` into `tool-crib.ts` and assert that every item offers its right route among exactly 3 distinct routes.

**Shared kit: nothing new.**
- Stage 1: `TalkHand` with `custom` → `RoomChoices` (choices, optional `place`, `flag`), the pattern the night watch already uses (`night-watch-desk.tsx:261`). The `RoomChoice.place` shape is `{ name, at, side, lift }`.
- Stage 2: `TalkPlan` with `custom` per setting (`Fields` + `Toggles` for S3, `Toggles` alone for S1–S2), plain `options` with detail lines for S4–S6, `sample`, `today`, `onView`.
- Stage 3: `TalkDay` with custom `before.guesses` (supported: `plan-layouts.tsx:236`), `dayLines`, `groupIssues`.
- The one structural change, moving the room into the `mission-rooms.ts` registry, is room-local plus a registry line.

**Risks:**
1. **Stage-1-only slots.** Groups A, B and C give a third tempting answer a route that no board produces for that kind: `narrow` for lookup, job-change, reserve, search and patch; `builtin` for list-all and whole-server. This is safe only while `reachOf` leaves those fields undefined (list-all now has `narrow`, so it uses `builtin`). The §5 check asserts it under every board. If a later change defines one of those fields, the check fails before a learner sees a wrong text.
2. Changing `oldLoadout`, crate members, list-all and the search/patch order changes the stage-3 numbers (old: 7 stakes, 3 exposed, 11/28; sound: staff 22/28, spend 131/160, all measured before). Recompute, and keep the headline and the guess's right bucket computed live.
3. In stage 1 the boards start as the old setup and lose tags as the learner answers. A learner who skips stage 1 and opens stage 2 must see the old boards as "today", not empty: `TalkPlan.today` per toggle is not supported, so show "The old setup" as a line under each board's question.
4. Groups D1 and D2 both open on a server card. Keep their questions distinct ("Where should… live?" against "Can… stay like this?"). That gives away nothing between D1 kinds, which share a question, or between D2 variants, which share one too.
5. Group B's right answer has the same shape on all three variants (§4). Accepted; the variants differ in what comes along, and the day mixes groups.
6. Tag labels: the night watch's allowlist uses different plain names for similar tools, and a different mechanism (a permission allow list). Keep this mission's labels local and don't share a constants file; the tool-list concept note says the difference once.
7. **Grep with Bash on the same list.** On macOS, Linux and WSL, Grep is present only when the list "leaves out `Bash`" [T]. A learner who hangs both gets a day that already fails on Bash (whole-server v1) and the audit. The search consequence under that board may say only what the logic models (Grep found the calls); never add text claiming Grep is always available.
8. **Tool-list entries.** The per-tool MCP entry in a `tools` list (`mcp__issues__get_status`) follows from "tool names are the exact strings you use in … subagent tool lists" [T] but has no `tools` example in [S]; the whole-server form `mcp__issues__*` is documented. Show `mcp__issues__*`, never bare `mcp__issues`, on a tool-list tag.

**Word-count targets** (everything on screen, the pinned job included; none may scroll at 1440×900):

| Screen | Target | Estimate |
|---|---|---|
| Briefing pages | ≤ 60 each | 24 / 23 / 31 + replies |
| Stage 1 intro | ≤ 90 | about 64 |
| Stage 1 work, group A | ≤ 110 | line 20 + box 7 + headline 4 + facts 16 + question 8 + answers 3 × (6 + 6) = 36 + chrome 10 = 101 |
| Stage 1 work, group B | ≤ 110 | line 22 + box 2 + headline 12 + facts 14 + question 7 + answers 3 × (5 + 5) = 30 + chrome 10 = 97 |
| Stage 1 work, group C (code headline) | ≤ 110 | about 100 (labels only, no detail line) |
| Stage 1 result | ≤ 80 | consequence ≤ 30 + rule ≤ 30 + chrome |
| Stage 2 board page | ≤ 120, ≤ 135 with the example | 7 tags × 2–4 words + line 18 + question 7 + hint 20 ≈ 95; S3 13 tags ≈ 120 |
| Stage 2 server page | ≤ 110 | about 90 with detail lines |
| Stage 2 run result | ≤ 90 | |
| Stage 3 before | ≤ 110 | 34 + goals 40 + plan lines; the guess adds 20 |
| Stage 3 running | ≤ 60 | |
| Stage 3 done | ≤ 110 | |

---

## 9. Revision log (critique of 2026-11-29)

**Blocking, all accepted after checking the source and the docs:**
1. *Crates don't grant their tools.* Confirmed in `tool-crib.ts:98–106` (exact id only) against [P] ("`mcp__puppeteer` matches any tool provided by the puppeteer server"). Fixed: §5 change 2 (`members`, `holds`) and a check-crib assertion; §1 item 1; §2 row 1.
2. *Read "always on" under `--tools`.* Confirmed: `--tools` "Restrict[s] which built-in tools Claude can use" [CLI], and Edit needs Read [T]. Fixed by the recast (no `--tools` shelf any more): Read is a fixed, locked tag on triage's tool list with the honest reason (§5 S3, change 5; §2 rows 3, 29). I chose a locked tag over a toggle: a toggle would add a failure no stage-1 item teaches.
3. *"Fewer tools, fewer wrong picks" on an allow list.* Confirmed ([CLI] `--allowedTools`; [SDK-P] "still available to Claude"; [P] bare deny "removes the tool from Claude's context"). Fixed by recasting every board as the assistant's tool list (`tools` in an agent definition [S]), which also answers the architecture-realism improvement and guide 2.3's "distribute tools across agents" (§1 item 1; §2 rows 20, 27, 28; §5 intro).
4. *Glob example impossible.* Confirmed (pack `:287`, `:415`). Fixed by renaming the file `normalizeJob.ts`; Glob then finds it and its `dist` copy, since Glob ignores `.gitignore` by default [T] (§1 item 3; §2 row 7; §4 group C; Q7).
5. *Two hints name the answer.* Fixed: group B hint 2 and group D2 hint 2 now state the rule only (§4).
6. *Yes/no answers to a "where" question (experiment v0).* Fixed: every D1 answer is a place (§4).
7. *list-all graded on the wrong route.* Fixed: `reach.narrow = get_status`, `correctRoute` = narrow, right answer "Use the one-job status lookup instead", distractors D1 and D4 (§1 item 5; §4 group A; §5 change 3). Old risk 1 is rewritten around the remaining slots.

**Fact disputes:** all accepted. Rows 1–4, 7, 8, 20, 21 corrected; rows 27–30 added. The forced-tool-use list now matches [D] exactly (Fable 5.2, Mythos 5.2, Opus 5.5, Sonnet 5.5, Fable 5.1, Mythos 5.1, plus manual extended thinking on any model), as `research/lesson-fact-check.md:29` does. The embedded-`ugrep` question stays **unverified**; every shell-grep consequence is now tied to the literal `grep -rn` command [BSD].

**Improvements adopted:** group A rebuilt per kind with real temptations and no penalty for a harmless prompt line (the "add a line" answer is gone from group A); group B's "Nothing new" replaced by the D1 "plus a rule" answer; group C jargon ("built copies git is told to skip (.gitignore)", "Bash: run grep -rn"); the shell-grep claim limited to the command shown, plus a platform line in More details; Q12's stem made impractical rather than impossible; Q9's stem no longer gives away the discovery; Q10's forced-tool guard as a test, and the key's rationale says a forced call skips thinking; the stage-3 guess now predicts the old setup's wrong count; S4–S6 options balanced with the `${VAR}` syntax in every detail line; every `bash` reference moved to `bash_all`; Q6's key picks user scope, with local scope in the rationale.

**Rejected or adopted in part:**
- *Show "Also on its board: status lookup" as one of the two facts (group A).* Adopted in part. A third, kind-specific fact would break the rule that look-alike items show the same two fields. The decision still rests on visible evidence: the flag points at the board, the tags print plain labels, and the list-all answer names the lookup it would use (§4 group A).
- *Add a group B variant where the whole server is right.* Considered and not added (my own follow-up to the Goldilocks point, not a critique item): the parts desk with the whole parts server has two defensible answers.

---

## 10. Conversion notes (2026-12-06)

Built as designed (layout A on all three stages, `?work=panel` keeps the older panel; saved boards keep the key `certcity.shift.v1.repair-counter-loadout` and its format, and an old `bash` tag still loads as Bash). Where the build differs from §3–§8, and why:

- **Two variants added.** job-change v5 (the parts desk about to mark a job "part in" with `update_job`) and shared v5 (`${PARTS_DB_URL:-postgres://gail:…}`, a fallback that commits the password). Without them the parts desk had no out-of-job call and every secret item was a plain pasted secret, so "the parts desk" and "a `${…}` in the file" each predicted the answer. variantCount and firstDay follow; check-crib covers both.
- **Labels shortened and rebalanced.** Station jobs, the call box ("The front counter's next call", facts "Its job" / "The tool") and many answer labels were reworded so the first screen stays ≤ 103 words (≤ 108 with the day's one-line intro, which is 10 words, not the 27 in §4) and no surface cue (longest, shortest, position, yes/no, first word, station, proposal, lean, overlap) picks the right answer on more than its limit (check-crib prints the shares).
- **Guess bands.** The old setup now gets 19 of 28 wrong, so the bands are "Fewer than 8" / "8 to 15" / "More than 15" (§6's 6/12 bands were measured before the logic changes). The right band is still computed live.
- **Neutral tools.** Stock lookup on the parts desk is *not* neutral (the sound parts board holds it); only Glob and Write on triage are.
- **Room geometry.** The repair bench moved to (4.75, −0.5), between the long bench's end and the shelf, so it shares the frame with the boards; the boards canvas is 6.6 wide so each board sits over its station; the team shelf is at (−5.0, −3.3) and Gail's drawer under the triage end of the long bench (2.15, 1.28). The camera frames a board with its station (zoom 1.7), the card with both its homes (1.4), and the whole shop while a result plays (1.3). Not yet checked at 1440×900 in a browser (this step ran without one).
- **Padlock.** The card shows no padlock before the answer (a red one would give away which items hold a secret: shared v3 holds only `${ISSUES_TOKEN}`). After the answer it is green when `${VAR}` replaced the secret, red when the secret stays.
- **Who acts.** After every answer Sam carries the phone to the bench (its colour lands when he sets it down). Gail goes to the board whose tags changed, or to the shelf or her drawer for a server answer. On launch day, when the audit fails, Sam walks to the first board it fails.
- **Who explains.** The person who announced the item also explains the result (`why` = speaker), so nobody names themselves.
- **Orientation.** "Sam’s repair shop runs three Claude assistants: a front counter, a parts desk, and triage, which fixes code overnight. Each assistant has its own tool list. You decide what each list holds and where shared server settings live." The terms "tool list" and "shared project file" were added; both have entries in `lib/glossary/claude.ts`.

### Play-through at 1440×900 and 375×812 (2026-12-06)

Measured with the browser (words in the box excluding its top row; "scroll" is the box's scrollHeight over clientHeight):
- **Stage 1.** Before: 121 / 118 / 103 / 126 / 100 / 104 words on the first six items; now 100–116 (the first item carries the day's intro). check-crib's cap on content words is now 98 (was 105); max 98, median 85. No scroll anywhere; phone fits.
- **Stage 2.** Before: board pages scrolled (counter 634/576, parts 652/576, triage 789/576) and the box sat over the board. Now no page scrolls (counter 482, parts 459, triage 523, servers 441–457 px, all inside the box); 96–128 words including the six-name page list.
- **Stage 3.** Guess 164 words (was 189), done 132; no scroll.

Fixes:
- **Camera.** Board views centre the board (the old ones cut it off and centred the shelf). New `page-*` views put a page's board, or the card on the shelf or in the drawer, in the strip above the stage-2 box (server pages used to look at the empty computer). A new `day` view keeps all three boards in frame while a day runs ("watch the tags light up"); the bench is out of frame then. A server answer in stage 1 looks at the shelf or drawer where its card lands. An unknown view falls back to the whole room instead of throwing.
- **Boards match the item.** A grant item no longer asks to "add" a tool the old board already has, and a call item no longer has an assistant about to use a tool missing from its board: the board shown is the old board with that tool taken off (grant) or hung on (call).
- **Stage 2 tags.** The kit's toggles wrapped each tag to three lines. Now each board page shows `ToolRack`: one row per source (built in, `mcp__issues__`, `mcp__parts__`), and each tag is a checkbox chip showing the end of its real entry (`get_status`, `*`) and "old setup" where it applies. Page names were shortened ("Front counter" … "gail-lab"), and "On the back wall: Gail's drawer" now reads "In the room: …".
- **Run results.** There is now one issue per page instead of one per request plus one per loose tag (15 entries became 4). Several causes on one page are listed together, and the audit is one sentence per board. A tag that already did harm that day is not audited again.
- **Copy.** Many lean lines, station jobs and openers are shorter. Fixed: nested quotes in one headline, "she" for male customers, "named by name", a fact that was repeated as a motive, literal backticks in one exam rationale (q-scope), and a blame line that repeated the story it followed.

Still open: with a nearly untouched old setup, the stage-2 result list overflows by about 66 px (754/688). The kit's issue list gives each entry its own "Change …" line. On a phone, the counter and triage board pages scroll inside the bottom sheet.

## 11. Fixes after two cold critiques (2026-12-07)

- Consequences follow the pick: patch v2's Write answer shows the Write story (was sed); check-crib asserts each step answer's result names its own tool.
- Edit and new files: no longer claims Edit can't create a file (the tools reference implies it can, via the Read-deny note). The Edit answer on a new file now costs a roundabout call and a check; rule and miss note say "Write for a new file, Edit for text already in one".
- Answer leaks: key details no longer repeat "Its job"/"Who needs it" (check: at most one shared content word); shared v3's key detail is neutral and its wrong answers carry concrete reasons. check-crib now scores 12 form rules per kind (longest/shortest label and answer, Yes/No, one tool, ${, as planned, most/fewest words shared with the screen), ties split, limit 0.7; worst is 67%. The ${ cue limit is 0.7.
- Evidence agrees with itself: the repo paper no longer says triage has Grep and no Bash; the parts desk's "Its job" says "never job records" (job-change v5's deciding fact is on the box face), and v5 no longer comes on day 1; v5's narrow consequence fits the pick; shared v5's run consequence is about the committed password.
- Story order: the patch opener no longer depends on the search ("The fix is one call in intake.ts").
- Words: sed is explained ("a find-and-replace (sed)") and glossed; "intake.ts" and the triage assistant have their own glossary entries (longer forms win over the generic "triage").
- Exam bridge: new lookup item (q-own-read, over-gating distractor); q-choice and q-describe follow whole-server misses; q-choice's option c reason fixed (forcing every turn stops text answers); q-anchor credits the guide's Read+Write fallback; q-describe c reason fixed; q-scope states the permission mode and its key is shorter.
- Results: each result names the phone on the bench and, on a miss, the minutes of supervisors' time; the camera holds on the board whose tag lit or changed, else on the bench.
- Stage 2: page lines show last week's situation; gail-lab has its own hint; the run line explains the tag colours. Exposed counts are worded as requests.
- Stage 3: before the guess, the old boards' ordinary-day figure (from the model) and their loose tags; goals read "Supervisors' time fixing mistakes" and "What the assistants' calls cost"; limit 25 minutes (not 28, the request count); the audit is Sam's.

## Shared edits

Made here, each a targeted in-place edit to this mission's own entries:
- `lib/claude/mission-experiences.ts` "repair-shop-tools": room "Service counter and tool wall", a new arrival (the boards, team shelf, Gail's drawer and repair bench) and both interviews rewritten for the tool-list mission (no "checkout" or "issues connector").
- `lib/claude/orientations/batch-b.ts` "repair-shop-tools": new text (§10), terms + "tool list", "shared project file".
- `lib/glossary/claude.ts`: new entries `tool-list` ("tool list", "tool lists") and `shared-project-file` ("shared project file").
- `lib/missions/tool-crib.ts`: `serverName` exported (mission-owned file).

Requested from the owners of files this step may not edit:
- `lib/glossary/work/batch-b.ts` `edit-tool`: "Claude Code's tool for replacing an exact piece of text in an existing file, so only that text changes and the change is easy to review. It needs Read first." `write-tool`: "Claude Code's tool for writing a whole file: for a new file or a full rewrite. For a small change to an existing file, Edit is the tool." (The current Write entry says it "hides the real change", which the docs don't support: the review still sees a diff.)
- Same file, `repo-checkout`: add the forms "fresh copy of our code", "fresh copy of the code" (the mission's plain words for a clean checkout).
- Same file: an entry for "own settings" in the Claude Code sense (user scope, `~/.claude.json`, or local scope) only if it can be limited to this mission; as a global form it would mis-mark "its own settings" in eval-glassware.
- `lib/labs/claude/repair-shop-tools.ts` and the `lib/claude/cases/*.ts` station: no change needed; the station stays "Service counter", matching `pack.room`.
- (2026-12-07) `lib/glossary/claude.ts`: new entries `repair-triage-assistant` (mission-only forms), `repair-intake-ts`, `sed`.
- (2026-12-07) Kit, not done here: the counted day's recap squeezes "2.4 Configure MCP integrations" when its meta line is long (TalkDone skill row; put the meta under the title). Exam-skill chips have no visible names, and the 2.3 lesson's key rule mentions forced tool_choice and "400" (lib/claude/lessons/architect-foundations.ts, shared). The mission title "Give the repair desk the right tools" lives in lib/missions/lineup.ts and lib/claude/architect-missions.ts, and "Practiced in the workbench" in components/certification-dialog.tsx. "Your last choice" on replayed plan pages is TalkPlan's start="old" behaviour.
