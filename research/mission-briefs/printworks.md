# Conversion brief: printworks (Washington Avenue Printworks, "Standardize proof releases")

Pack `lib/missions/packs/printworks.ts` · logic `lib/missions/file-shelf.ts` · desk `components/file-shelf-desk.tsx` (+ `file-shelf-desk.module.css`) · room `lib/scene/shelf-room.ts` (wired directly in `lib/scene/mission-interior.ts:396-397` and `:481`, not through `lib/scene/mission-rooms.ts`) · desk switch `components/certcity.tsx:1113` · check script `scripts/check-shelf.cjs` · mission id `printworks-rules` (replaces `printworks-rules` and `printworks-ci`) · track `architect-foundations` (CCAR-F, guide v1.1) · people Riley James (owner), Lee Morgan (prepress), Noel Park (build engineer), Dana (evening shift lead). The room's two residents are Riley and Lee (interview order in `lib/claude/mission-experiences.ts:36-41`).

Prepared 2026-11-29. Sources: a read of the pack, logic, desk, room and interior wiring; the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`) and the shared kit in `components/missions/`; `research/mission-map.md`, `research/cutting-table-evaluation.md`, `research/exam-realism.md`; `lib/claude/blueprints.ts`, `lib/claude/december-blueprints.ts`; and the CCAR-F guide v1.1 text (extracted from the PDF linked at `blueprints.ts:98`). Day numbers come from running the pack's own `runDay` in Node. Nothing was checked in the browser. **Revised the same day after a critic's review; see section 9 for what changed and what was not taken.**

---

## 1. Value verdict: **ok** today, **strong** after this conversion

### What it trains

CCAR-F has no December 7 guide. It stays on guide v1.1 (`december-blueprints.ts:9`, `:69`), so the desk passes **no** `SkillCopy.december` and shows v1.1 codes. Lesson links follow v1.1 directly.

| Pack code | v1.1 objective name (`blueprints.ts:103-104`) | Guide v1.1 task statement | December code | Kinds | Fit |
|---|---|---|---|---|---|
| 3.1 | Scope project instructions | "Configure CLAUDE.md files with appropriate hierarchy, scoping, and modular organization" | none (CCAR-F stays on v1.1) | convention, preference | exact. The guide's own skill line is "a new team member not receiving instructions because they're in user-level rather than project-level configuration" |
| 3.2 | Create shared commands and Skills | "Create and configure custom slash commands and skills" | none | release, auto-release | good: project Skill and the CLAUDE.md-vs-Skill choice. `disable-model-invocation` is from the docs, not the guide (see "missing" below) |
| 3.3 | Apply path-specific rules | "Apply path-specific rules for conditional convention loading" | none | paper, new-suite | exact. Guide sample Q6 is the same idea ("test files spread throughout the codebase", `**/*.test.tsx`) |
| 3.6 | Run Claude Code in CI | "Integrate Claude Code into CI/CD pipelines" | none | hung | exact for the `-p` half (guide sample Q10). The "edit the commit" variant is least privilege, which the guide puts under 2.3 |
| 4.1 | Specify review criteria | "Design prompts with explicit criteria to improve precision and reduce false positives" | none | drift | exact |
| 4.6 | Design independent review passes | "Design multi-instance and multi-pass review architectures" | none | self-review | exact for the independent instance. Multi-pass (per-file plus integration) is trained only by the exam item `q-boundary` |

Coverage: 4 of the 6 Domain 3 tasks (20% of the exam) plus 2 of Domain 4's. This is the CCAR-F mission for two of the guide's six scenarios: **Scenario 2, Code Generation with Claude Code** ("custom slash commands, CLAUDE.md configurations") and **Scenario 5, Claude Code for Continuous Integration**. Name them in the exam items (section 7).

### What a learner gets that a practice question does not

- **Scope shows up as light.** Every place an instruction can live has a lamp. Each lamp sits over a place that loads it: Riley's day press, Dana's evening press, the billing desk and the CI kiosk. "User scope" stops being a definition when the evening press stays dark under a rule that only lives on Riley's laptop.
- **The handover makes the cost real.** On election week Riley clocks out, his press is covered and his drawer reads "GONE HOME WITH RILEY". Measured on today's pack: the sound shelf gets **30 of 30** jobs right (32 of 50 crew minutes, $2.04 of $2.50). The old setup gets **2 of 30** right, reprints **15** proofs and costs **160** crew minutes. A practice question can say "personal files don't reach teammates". Here the learner watches the reprint bin fill the night that person goes home.
- **Pairs that cut both ways.** Riley's terse-answers line must stay personal (moving it hurts Dana, who reads the summary). The naming rule must move. The paper rule must leave the always-loaded file, and its glob must cover packages that don't exist yet. A learner who files "everything to the project" fails half the floor.

### What is missing or weak

1. **Every card offers all six compartments.** Stage 1's question is "Which compartment on the shelf does it go in?" (`file-shelf-desk.tsx:228`), with six places on every card (`ShelfGrid`, `:60`). That breaks rules 2 and 8. Three of the six are plainly irrelevant on most cards, and the learner was never taught the list. **Change:** one question about the card, three direct answers drawn from the card's own misconceptions, and the places labelled in the room (section 4).
2. **Two cards have no real decision.** On `new-suite` the right compartment is the Rules folder, which is where the rule already is (`printworks.ts:147`: "A rule listing today's folders"). The lesson is the glob, which no compartment expresses. On `hung` and `self-review` the right compartment is the same "Review booth". So the desk teaches that a hang, an editing reviewer and a self-reviewing session all have one fix ("a fresh claude -p run with read-only tools"). It conflates `-p` (3.6) with a fresh session (4.6). **Change:** split the `fresh` route into `print` (how the job starts and what it may call) and `fresh` (who reviews). Give `new-suite` three glob answers. That needs fourteen small routes, each offered on one kind only (section 4, "New routes").
3. **The exam's real distractors are absent.** Each one is a real feature that fails on one property. They are `CLAUDE.local.md` and per-person copies for a team rule (the pack's own `q-scope` a and b), a subdirectory CLAUDE.md for files spread across packages (guide Q6 D, guide 3.3 skill line), `user-invocable: false` for "stop Claude starting it" (`q-manual` a), a skill holding a file-type convention (guide Q6 C), a user-scoped Skill for a team procedure (guide Q4 B), "only report high-confidence findings" (guide 4.1, named as a failure), one fixed threshold across components (pack `q-transfer`), pre-approving only read tools instead of restricting them (CLI reference), self-review instructions (guide 4.6), and a second pass from the same session (guide 4.6). Each becomes an answer on the card it belongs to.
4. **Fact errors in what the room and routes say** (section 2). The Skills cabinet says it loads "when someone starts it by name" and the route says "only a person starts it" (`file-shelf.ts:26`, `printworks.ts:44`). Both contradict the docs and the pack's own `auto-release` lesson: Claude starts a skill by itself unless it is marked manual-only. The hung note says `--allowedTools` keeps the review from changing the commit (`printworks.ts:87`). The CLI reference says `--allowedTools` only pre-approves, and that `--tools` restricts.
5. **Jargon before orientation.** The first line (`copy.first`, `printworks.ts:531`) says "clean checkout" with no explanation. Room signs say "CLEAN CHECKOUT" (`shelf-room.ts:47`). The briefing names six compartments before the learner has seen one card (`printworks.ts:581`). "CI", "proof" and "paths:" are never introduced in plain words.
6. **No person per card, no hints, no rule after a right move, no Continue.** The result is stacked above the next card (`file-shelf-desk.tsx:225`). The `Reach` panel (`:47`) repeats what the lamps show, so it appears twice.
7. **Guide items the mission never touches.** These are `/memory` (3.1), `@import` (3.1), `.claude/commands/` (3.2 knowledge; guide sample Q4 asks exactly this), `context: fork` and `argument-hint` (3.2), prior findings on a re-run (3.6), and multi-pass review (4.6). Don't add kinds; the mission already has nine. Instead, `/context all` (what loaded) goes into the `convention` evidence; `/memory` stays in the exam items, worded to the docs (section 7). Subdirectory CLAUDE.md becomes the `paper` distractor. `.claude/commands/` goes into the `release` right rule. `@import` becomes a distractor in the `q-skill` rewrite. The rest become exam items (section 7).
8. **Goal label.** The kit's generic goal reads "Every crew member got the right reply" (`kit.ts:200`). No reply is involved. Override it in the desk (section 6).
9. **Answer-key cue in the exam items.** The keys run `b c a d b c a d b c a d` in pack order, and the right option is strictly the longest in 8 of 12 (section 7).

---

## 2. Fact check

Verdicts against official documentation fetched 2026-11-29. "Scenario" means a story fact, not a technical claim. "Guide" means the CCAR-F v1.1 guide (PDF at `blueprints.ts:98`).

| Claim | Where | Verdict | Source | Corrected wording |
|---|---|---|---|---|
| Project CLAUDE.md is "Committed with the code; every checkout loads it at launch" | `printworks.ts:41`, `:52`, `:265`; `file-shelf.ts:23` | **correct**. Scope table: project `./CLAUDE.md` or `./.claude/CLAUDE.md`, "Team members via source control"; "files in the directory hierarchy above the working directory are loaded at launch". One caveat: `claude -p --bare` skips CLAUDE.md | https://code.claude.com/docs/en/memory ; https://code.claude.com/docs/en/headless#start-faster-with-bare-mode | Keep. In the CI kiosk's More details: "The CI job loads it too, unless it runs with --bare." |
| `~/.claude/CLAUDE.md` "loads only on their machine" | `printworks.ts:42`, `:52`, `:57`; `file-shelf.ts:24` | **correct**. "Personal preferences for all projects", "Only you (all projects)". Guide 3.1: "not shared with teammates via version control" | memory page; guide 3.1 | Keep. Add "in every project they open", which is what makes it the right home for Riley's terse line. |
| `CLAUDE.local.md` "is for one person's local notes and is gitignored" | `printworks.ts:287` (q-scope a rationale) | **imprecise**. The docs say "add to `.gitignore`"; it is not gitignored automatically. Purpose: "Personal project-specific preferences" | memory page, scope table and "private per-project preferences" | "That file is one person's notes for this project. The docs say to keep it out of git, so a fresh clone never has it." |
| A path-specific rule "loads only for matching files" / "only when Claude opens a matching file" | `printworks.ts:43`, `:62`; q-leftover a | **correct**. "A path-scoped rule loads when Claude uses the Read, Write, or Edit tool on a matching file" | https://code.claude.com/docs/en/memory#path-specific-rules | Say "when Claude reads or edits a matching file". |
| Rules folder loads "only while a file matching its paths: is open" | `file-shelf.ts:25` | **imprecise**. A rule loads when a matching file is read or edited and then stays in the session. Nothing about "while open" | memory page | `when: "once Claude reads or edits a file that matches its paths:"` |
| A rule with no `paths:` loads in every session | q-paths d, q-leftover a/d | **correct**. "Rules without `paths` frontmatter are loaded at launch with the same priority as `.claude/CLAUDE.md`" | memory page | Keep. |
| `**/proof*.test.ts` matches `packages/*/tests/proof.test.ts`, `proof-layout.test.ts` and `proof-seating.test.ts`, and not `invoice.test.ts` | `printworks.ts:67`, `:100-103`, q-paths | **correct** (glob semantics; the docs' table shows `**/*.ts` as "anywhere under the base directory") | memory page, glob table | Keep. |
| "Globs match file paths, not imports" | q-paths b rationale | **correct** | memory page ("scope the rule to matching files") | Keep. |
| Project Skill at `.claude/skills/release-proofs/SKILL.md`, run as `/release-proofs`, approved example linked beside it | `printworks.ts:72`, q-skill b | **correct**. Project skills live at `.claude/skills/<skill-name>/SKILL.md`; "invoke one directly with `/skill-name`"; "Reference supporting files from `SKILL.md`" | https://code.claude.com/docs/en/skills | Keep. Add to the right rule: "(The older `.claude/commands/release-proofs.md` makes the same /release-proofs.)" Docs: "Your existing `.claude/commands/` files keep working". Guide sample Q4 keys on `.claude/commands/`. |
| Skill route: "the steps, the example, and only a person starts it" | `printworks.ts:44` | **wrong** for a default skill. "Claude uses skills when relevant, or you can invoke one directly with `/skill-name`" | skills page | `hint: "/release-proofs in .claude/skills: anyone's copy can start it by name, and so can Claude unless it's marked manual-only"` |
| Skills cabinet loads "when someone starts it by name, like /release-proofs" | `file-shelf.ts:26` | **wrong** (same reason). By default the description is in context in every session and Claude may load the skill itself | skills page, invocation table ("(default) … Description in context, full skill loads when invoked") | `when: "its steps load when someone types /release-proofs, or when Claude decides it fits"` |
| `disable-model-invocation: true` makes it manual-only; `/release-proofs` still works | `printworks.ts:77`, `:269`, q-manual c | **correct**. "Set to `true` to prevent Claude from automatically loading this skill. Use for workflows you want to trigger manually with `/name`." Best practices: "For a workflow with side effects, like actually cutting that release, add `disable-model-invocation: true`" | skills page; https://code.claude.com/docs/en/best-practices | Keep. |
| `user-invocable: false` "leaves the Skill to Claude and hides it from operators" | q-manual a rationale | **correct**. "Claude Code hides it from the `/` menu and doesn't run it when you type `/name`"; Claude can still invoke it | skills page | Keep. This becomes a stage 1 answer (`hidden`). |
| A line in CLAUDE.md can't stop the skill starting itself | `printworks.ts:228`, q-manual b | **correct in substance**. Best practices: instructions in CLAUDE.md are "Non-deterministic … there's no *guarantee*", while "which skills only you can start" is in the enforced column | best-practices page | Keep. |
| Release checklist pasted into CLAUDE.md "loads in every session, billing too" | `printworks.ts:207`, q-skill a | **correct**. Best practices: "A long release procedure sitting in a skill doesn't weigh on your unrelated bug fix the way it would in `CLAUDE.md`." | best-practices page | Keep. |
| (new answer) Riley's own Skill in `~/.claude/skills/` isn't on Dana's copy | proposed `release`/`personal` answer | **correct**. Skills table: Personal `~/.claude/skills/<skill-name>/SKILL.md` loads in "All your projects on this machine"; Project `.claude/skills/<skill-name>/SKILL.md`: "Commit it so your team gets it too". Guide 3.2 draws the same line for `.claude/commands/` vs `~/.claude/commands/` | https://code.claude.com/docs/en/skills | Use as written in section 4.3. |
| (moved to the exam bridge) linking `~/notes/release-checklist.md` from CLAUDE.md fails on another machine | `q-skill` plan | **correct**. `@` imports allow absolute and relative paths; a home-directory path resolves only where that file exists | memory page, "Import additional files" | Use in the `q-skill` rewrite (section 7). |
| `claude -p` runs non-interactively; without it, the CI job waits for input | `printworks.ts:87`, `:158`, q-headless | **correct**. "Add the `-p` (or `--print`) flag to any `claude` command to run it non-interactively." Guide sample Q10: the job "hangs indefinitely. Logs indicate Claude Code is waiting for interactive input", and the answer is `-p`. The 60-minute figure is scenario | https://code.claude.com/docs/en/headless ; guide Q10 | Keep. |
| "pre-approve read-only tools with --allowedTools, so it … can't change the commit" | `printworks.ts:87`, `:88` (examTerm), `:365` (q-headless explanation), `:46`, `:272` | **wrong**. `--allowedTools`: "Tools that execute without prompting … To restrict which tools are available, use `--tools` instead." In `-p` Manual mode a call that needs approval is denied unless something approves it, and a `permissions.allow` rule in the project's settings is such a thing. `--disallowedTools "Edit"` "removes Edit" | https://code.claude.com/docs/en/cli-reference ; headless page, "Auto-approve tools" | Note: "Run the review with `claude -p` and give it only reading tools: `--tools "Read,Grep,Glob"`. `--allowedTools` only skips the approval prompt; it doesn't take tools away." examTerm: "Claude Code in CI: `claude -p`; `--tools` limits which built-in tools the run has". |
| `--allowedTools "Read,Grep,Glob,Edit"` let the review edit the commit | `printworks.ts:157-158` | **correct**: listing Edit pre-approves it. "Nobody approved the edit" means no person did | headless page | `seen: "The ${component} review edited a file in the commit it was reviewing. The script had pre-approved Edit."` |
| `--tools` "decides which tools exist in the run" | first draft's hung B rule | **overstated**. CLI reference: `--tools` "Restrict which built-in tools Claude can use … The flag doesn't affect MCP tools; to deny those too, use `--disallowedTools "mcp__*"`" | https://code.claude.com/docs/en/cli-reference | Say "which built-in tools the run has" (rule, concept note, examTerm, q-headless b rationale). |
| Leaving Edit off `--allowedTools` stops a `-p` review editing only if nothing else approves Edit | hung B card, `allowlist` answer, q-headless | **correct, with a condition the card must state**. Headless: "In a Manual mode `claude -p` run, a call that needs approval is denied unless something approves it … With Claude Code v2.1.302 or later, `claude -p` runs start in Manual mode when nothing sets a permission mode"; `permissions.allow` rules also approve | https://code.claude.com/docs/en/headless#auto-approve-tools | hung B's evidence states "The shop's settings approve Edit without asking". Without it, `allowlist` would be a right answer. |
| `/memory` "is how you see which files a machine loads" | first draft's convention More details, q-scope explanation | **imprecise against the docs**. `/memory` "lists your CLAUDE.md, CLAUDE.local.md, and other memory file locations across user and project scopes. The list includes user and project CLAUDE.md entries for files that don't exist yet." To confirm what loaded: "run `/context all` … and check the list under **Memory files**". Guide v1.1 3.1 says "/memory command to verify which memory files are loaded", so guide and docs diverge | https://code.claude.com/docs/en/memory#view-and-edit-with-%2Fmemory ; same page, "Troubleshoot" | Mission uses `/context all` for "what loaded". q-scope explanation: "`/memory` lists the instruction files for this machine and opens them; `/context all` shows which ones loaded." No item hinges on `/memory` vs `/context`. |
| A CLAUDE.md in a subfolder loads when Claude works on a file in that folder | proposed `paper`/`subdir` answer | **correct**. "Claude Code loads each one once Claude reads, writes, or edits another file in that subdirectory" | memory page, "How CLAUDE.md files load" | Use as written in 4.2. |
| A path-scoped rule shapes the content of a brand-new file's first Write | first draft's new-suite card | **unverified**. Docs: a path-scoped rule "loads when Claude uses the Read, Write, or Edit tool on a matching file"; silent on whether it is in context before that first Write's content is composed | memory page, "Path-specific rules" | Card changed to an edit of an existing proof test (4.2). |
| `claude "query"` starts an interactive session; turning off permission prompts doesn't make it exit | hung A `noprompt` answer | **correct**. CLI table: `claude "query"` "Start interactive session with initial prompt"; `claude -p "query"` "Query via SDK, then exit". `dontAsk` "denies every call that would otherwise prompt" but changes nothing about the session staying open | cli-reference; headless page, permission modes | Use as written in 4.6. |
| CI and `--bare` | kiosk, CI cards | **docs note**. "In CI or other scripted environments, add `--bare`"; it skips "hooks, skills, custom commands, subagents, installed plugins, MCP servers, auto memory, and CLAUDE.md"; "will become the default for `-p` in a future release". Guide 3.6 assumes CI loads CLAUDE.md | https://code.claude.com/docs/en/headless#start-faster-with-bare-mode | Kiosk command has no `--bare`; CI More details carry the caveat (4.6). |
| Criteria passed to the review with `--append-system-prompt-file` | drift More details | **correct**. "Load additional system prompt text from a file and append to the default prompt" | cli-reference | Use as written in 4.5. |
| An instruction in CLAUDE.md stops Claude starting a release "every time" | first draft's auto-release `project` consequence | **overstated**. Best practices put CLAUDE.md instructions in the non-deterministic column ("there's no *guarantee*"); skill invocation control is enforced | https://code.claude.com/docs/en/best-practices | Consequence says "It held most days; on Thursday's rush Claude started it anyway". |
| `disable-model-invocation: true` → "You can invoke: Yes · Claude can invoke: Not on its own"; `user-invocable: false` → "You: No · Claude: Yes"; default → both | auto-release answers | **correct** | skills page, "Control who invokes a skill" | Keep. |
| Read, Grep, Glob as the read-only set | q-headless a, routes | **correct, with a caveat**: "On macOS, Linux, and WSL, the default set leaves out `Glob` and `Grep`". Naming them in `--tools` includes them | cli-reference, `--tools` row | Keep `--tools "Read,Grep,Glob"`. |
| "CI has no terminal: any prompt waits until the job is cancelled" | `printworks.ts:494` (runner paper) | **imprecise**. Under `-p`, a permission prompt is denied, not waited on (unless a permission host such as `--permission-prompt-tool` is set). It is the interactive mode that waits | headless page, "Turn off permission prompts in unattended runs" | "CI has no terminal and nobody to press a key. Reviews must not modify the commit." |
| `--output-format json --json-schema` puts validated output in `structured_output`; `.result` holds the text | q-output b/d, explanation | **correct**. "The response includes … the structured output in the `structured_output` field"; "If a run ends without valid structured output … the response has no `structured_output` field" | headless page, "Get structured output" | Add to the explanation: "Check that `structured_output` is present before posting." |
| `--continue` "picks up the latest session … still inherits the authoring context" | q-headless d | **imprecise**. `--continue` loads "the most recent conversation in the current directory"; whether that is the author's depends on the runner | cli-reference | Drop the option (rewrite in section 7). |
| Resuming the authoring session makes a weaker reviewer; use a fresh one with both sides | `printworks.ts:92`, `:162-163`, q-independent, q-boundary | **correct**. Guide 3.6: "the same Claude session that generated code is less effective at reviewing its own changes compared to an independent review instance". Guide 4.6: "Independent review instances … are more effective … than self-review instructions". Best practices: "A fresh reviewer does help, because it hasn't seen your reasoning" | guide 3.6, 4.6; best-practices page | Keep. |
| Two runs of the same resumed review share a blind spot | q-independent b; proposed `twice` answer | **correct**. Guide 4.6: "Self-review limitations: a model retains reasoning context from generation, making it less likely to question its own decisions in the same session". Guide Q12 D is a different argument (consensus across passes "would actually suppress detection of real bugs" caught intermittently); don't cite it for the shared-context point | guide 4.6 | Keep; rationale cites 4.6. |
| Asking the authoring session to "review as a strict critic" doesn't make it independent | proposed `strict` answer | **correct**. Guide 4.6: independent review instances "are more effective at catching subtle issues than self-review instructions or extended thinking" | guide 4.6 | Use as written in 4.6. |
| Vague or confidence-based criteria don't fix false flags; state a measurable limit | `printworks.ts:82`, q-criteria a/c/d | **correct**. Guide 4.1: "general instructions like 'be conservative' or 'only report high-confidence findings' fail to improve precision compared to specific categorical criteria" | guide 4.1 | Keep. The proposed `confidence` answer uses the guide's own words. |
| Half the type-to-trim margin; S-2 at 1.8 mm is over the sticker's 1.5 mm | `printworks.ts:116-121`, q-transfer | **correct** arithmetic; the press rule is scenario | — | Keep. |
| Shelf compartment `fresh`: "a separate claude -p run in CI" | `file-shelf.ts:28`; `shelf-room.ts:32` ("fresh claude -p") | **misleading** (conflates `-p` with a fresh session; see section 1, item 2) | — | Rename the place "CI job" with the file `ci/review.sh` (section 3). |
| Station `ci`: "claude runs on every change, with no one at a terminal" | `file-shelf.ts:18` | **correct** | headless page | "the automatic review that runs Claude on every change, with nobody at a keyboard" |
| Glossary `allowed-tools`: "Anything not on it either waits for a person or is refused" | `lib/glossary/claude.ts:67` | **incomplete**: it doesn't say the list doesn't restrict | cli-reference | Add: "It doesn't take tools away; `--tools` does that." Add a glossary entry `--tools`: "Limits which built-in tools a Claude Code run has at all. A tool that isn't listed can't be called." |
| Glossary `no-terminal`: "anything waiting for a keypress waits forever" | `lib/glossary/work/batch-b.ts:139` | **fine** as plain language | — | Keep. |
| Orientation: "You set up the instructions each shift's copy of that code loads" | `lib/claude/orientations/batch-a.ts:15` | **correct** | — | Add terms `--tools`, `@import`, `/memory`, "fresh copy of the code". |
| Paper sizes, bleed, approvals, order numbers | throughout | scenario | — | Keep. |

---

## 3. What the room shows and must keep

**The mission's way of answering.** Way 3 in the survey: a place. The answer is where a fix lives, and the place decides where it reaches. After conversion the answers live in the box as three direct answers (`RoomChoices`). Each answer's place is labelled on the shelf or on the floor. While an answer is under the pointer or focused, its **place label** lights (what `RoomChoices` does today); the lamps stay dark. After the move the lamps show where it did reach, and the sheet comes off the press. The survey's "preview before commit" (`mission-map.md`, printworks "Keep") moves to stage 2, where the lamps follow the draft: in stage 1 a lamp preview showed which answer lights the evening press before the learner had reasoned at all, and gave nothing that transfers to the exam (revised after review).

**One model the room teaches:** the shelf is the shop's shared code (the repository), and everything on it reaches every fresh copy. Riley's drawer and the note on his press are his own computer. Each lamp hangs over a place that loads instructions.

| Place (room) | What it is (real term) | Lamps it reaches | Answers that act there |
|---|---|---|---|
| Shelf cell **PROJECT CLAUDE.md** ("committed binder") | `./CLAUDE.md` in the repo | day, evening, billing, CI | `project` |
| Shelf cell **RILEY'S DRAWER** ("~/.claude/CLAUDE.md") | user scope (his own file, and on `release` his own Skill in `~/.claude/skills/`) | day | `personal` |
| **New:** a note taped on the day press, **"RILEY'S COPY · CLAUDE.local.md"** | local scope, kept out of git | day | `local` |
| **New:** a note taped on the evening press, **"DANA'S OWN FILE · ~/.claude/CLAUDE.md"** | user scope on Dana's computer (a per-person copy) | day, evening | `copies` |
| **New:** a slip on the shelf's left end, **"IN EACH TESTS FOLDER · packages/*/tests/CLAUDE.md"** | subdirectory CLAUDE.md files | day, evening (only while a file in one of those folders is read or edited); billing dark | `subdir` |
| Shelf cell **RULES FOLDER** ("paths: tagged") | `.claude/rules/proofs.md` | day, evening (when a proof test is read or edited) | `rule`, `folders`; `broad` also lights billing |
| Shelf cell **SKILLS CABINET** ("/release-proofs") | `.claude/skills/release-proofs/SKILL.md` | day, evening | `skill`, `hidden` |
| Shelf cell **REVIEW CRITERIA** ("CI clipboard") | `ci/criteria.md`, passed to the review with `--append-system-prompt-file` | CI | `criteria`, `confidence`, `fixed` |
| Shelf cell, renamed from REVIEW BOOTH to **CI JOB · ci/review.sh** | the CI command line | CI | `print`, `timeout`, `noprompt`, `allowlist`, `fresh`, `strict`, `twice` |
| **Reprint bin** | the stake | — | red sheets pile up |
| **CI kiosk** screen (**new canvas**) | what the review run did | — | shows the job's command and a status (below) |

**Must survive the conversion:**
- The lamps, the beams and the colours (`shelf-room.ts:70-90`, `:160-170`); the card count per cell; the gold outline on the latest cell.
- The sheet flight from the station, green, amber or red, into the bin (`:94-101`, `:140-148`).
- The night: the day press cover, the drawer reading "GONE HOME WITH RILEY", the day lamp out. Add: the CLAUDE.local.md note on the day press goes dark with it.
- Both-directions pairs: a right "leave it in Riley's own file" counts as much as a right "commit it".

**Add (room, `shelf-room.ts`):**
- **CI kiosk screen.** A `CanvasTexture` on the kiosk's face (`kioskAt`, `:16`, the accent box at `:56`). It shows two lines: the command for the current CI card, then a status after the move. Statuses:
  - `WAITING FOR A KEYPRESS · 60:00` (red)
  - `DONE IN 4 MIN · 0 FILES CHANGED` (green)
  - `WAITING FOR A KEYPRESS · 3:00:00` (red, `timeout`)
  - `EDITED src/poster/layout.ts` (red)
  - `PASSED · 8 NITS` (red, `strict`)
  - `HELD · F-31 order.qty vs order.quantity` (green)
  - `PASSED` (red, for a missed mismatch)

  `ShelfScene` gains `kiosk?: { command: string; status: string; tone: "good" | "bad" | null }`. The command line never includes `--bare`; the kiosk's More details (in the box, not on the screen) say: "This job runs without --bare, so it loads the shop's CLAUDE.md. The docs suggest --bare for CI, which skips CLAUDE.md and Skills."
- **Points for markers.** Export `shelfPoint(place: ShelfPlace): readonly [number, number, number]` for `RoomChoices`. Shelf cells are a 3×2 grid on the face at `shelfAt` (`:15`):
  - column x: 1.15, 1.95, 2.75
  - row y: 2.98 for the top row, 2.33 for the bottom row
  - z: -4.70

  The note on the day press is at `(-0.94, 1.55, -2.10)`; the note on the evening press at `(2.85, 1.55, -2.10)` (`eveningX`, `shelf-room.ts:14`); the tests-folder slip at `(0.55, 2.33, -4.70)`, left of the bottom row; the kiosk at `(5.3, 1.9, 0.6)`. Top-row labels go `side: "up"`, bottom-row labels `side: "down"`. Both new notes go dark at night with their press.
- **Preview (stage 2 only).** `ShelfScene` gains `preview: Station[] | null`. The lamps glow at half intensity for a preview (`state.preview`) and at full for `lit`. Stage 1 never sets it.
- **Camera.** Register the room in `missionRooms` (Implementation notes) and return:
  - `focus()`: the shelf centre `(1.95, 2.65, -4.74)` while a card is in front of the learner, then the station where the sheet comes off while the result is read
  - `zoom: 1.5`

**People act out the work (rule 6).** Today nobody in the room moves for the mission (the interior's generic loop at `mission-interior.ts:512`). Convert:
- Move the room into the `missionRooms` registry so it receives `residents` (`residents[0]` = Riley, `residents[1]` = Lee) and returns `drivesResidents: true`.
- Build two more figures in the room, Dana and Noel, the way `catalog-room.ts:323` builds visitors: `makePerson(...)` with `dressedFromPortrait(undefined, "Dana")`. Use `Routine` (`lib/scene/routine.ts`) for walks.
- Home spots:
  - Riley: at the day press, facing the shelf
  - Lee: at the billing desk side table, facing the evening press
  - Dana: at the evening press
  - Noel: at the CI kiosk
- **While a card is in front of the learner** (`ShelfScene.current = { station, speaker }`), the speaker stands at the card's station (`stationOf`) and acts the symptom:
  - Dana at the evening press: `work(…, "pack")`, lifting a sheet
  - Lee at the billing desk: `work(…, "type")`
  - Noel at the kiosk: `work(…, "type")`
  - Riley on `preference`: at his press, `act("Idle_Talking_Loop")`

  Riley walks to the shelf and waits there, turned to the learner.
- **After the move:**
  - Riley slides the card into the chosen cell, or tapes the note on his press for `local`: `act("Interact")` for 1.2 s at that spot. The lamps light.
  - The sheet comes off at the station. Good: the speaker lifts it (`act("PickUp_Table")`). Amber: the speaker `work(…, "pack")` for 2 s (fixing it by hand). Red: the speaker walks it to the bin (`binAt`) and drops it in.
- **Stage 2 run and stage 3:** Dana and the crew work the evening press, and Noel works the kiosk. Each step's sheet is walked to the bin when red.
- **Stage 3 handover (the clock-out beat):** Riley walks from his press to the door (the interior's door spot) and leaves. Then the cover drops and his lamp goes out. That replaces the 1.4 s wait in `file-shelf-desk.tsx:430`.

---

## 4. Stage 1 design (`TalkHand` with a `HandStory<Need>`, `inRoom: true`)

### Shared shape

- **Briefing** (`guide.hand.talk`, replaces `printworks.ts:579-583`). Three pages, each under 45 words:
  1. Riley: "I'm Riley, and this is my print shop. Claude Code helps us write the code that lays out our proofs: the test prints a customer signs off before the big press run." Reply: "Where does Claude get its rules?"
  2. Riley: "From instruction files it reads when it starts. Files in the shop's shared code reach every copy of it; files on one computer reach only that computer. The day press runs on my laptop. Dana's evening crew has its own computer and a fresh copy of the code." Reply: "And my part?"
  3. Riley: "When something's about to go wrong on the floor, you decide where the fix belongs. The lamps show where a fix reached: both presses, the billing desk, the automatic review. On election week I go home, and only the shared code stays." Reply: "Show me the first one"
- **`HandStory.intro`**: "Each card is something about to go wrong. Decide where its fix belongs."
- **Your job** (`guide.hand.goal`): "Put each fix where it reaches the people who need it, and nobody else."
  - Steps: "Hear what's about to go wrong, and read the one thing in the box." / "Pick the fix. The room marks where it lives." / "See where it reached and what came off the press, then Continue."
- **Opener lines:** `copy.first` is "Both crews are on the floor and something's already off. One card at a time." `returning` is "More cards from the floor. Each fix needs a home."
- **Speakers:** one per kind, so names and roles are known. `crew` (`printworks.ts:429-439`) is reduced for stage 1:
  - convention, release, auto-release: Dana (Evening shift lead)
  - preference: Riley
  - paper, new-suite: Lee (Prepress operator)
  - drift, hung, self-review: Noel (Build engineer)

  The other names stay in stage 2 and 3 run lines. Nobody else is named in a stage 1 line ("Theo" is gone from the preference card).
- **`resultNote(item, route)`**: `Reaches: ${reachWords(route)}.` Examples: "Reaches: Riley's press only." "Reaches: both presses, the billing desk and the CI review." This replaces the `Reach` panel, so the lamps' meaning is in words on every result.
- **`watch`**: "Watch the lamps and the sheet: they show where it reached." **`nextLabel`**: none.
- **No lamp preview in stage 1** (revised after review). Pointing at an answer lights only its *place* label (what `RoomChoices` already does). The lamps stay dark until the pick, then show where the fix reached. A lamp preview on hover told the learner which answer lights the evening press without any thinking, and nothing like it exists on the exam. The preview moves to stage 2, where comparing reach on purpose is the work (section 5). That also drops the `onLit` kit change.
- **Answer order rotates the right answer through all three slots.** `answersFor(need)` returns `[right, wrong1, wrong2]` in the order of the tables below; the desk rotates that list left by `(need.pick + kindIndex) % 3`, where `kindIndex` is the kind's position in `rules.kinds` (`printworks.ts:544`). Adding `kindIndex` matters: day 1 deals each kind's first card at the same `pick`, so `pick % 3` alone would put every day-1 right answer in the same slot. `Need` stores `pick` (add the field in `needFor`). Neither `TalkHand` nor `RoomChoices` shuffles, so this is the only thing that moves it.
- **Words used everywhere** (concreteness fading; the real term comes after, in the detail and the rule):
  - "the shop's CLAUDE.md" → project CLAUDE.md
  - "Riley's own file" → `~/.claude/CLAUDE.md`, user scope
  - "Riley's copy" → `CLAUDE.local.md`, local
  - "a rules file" → `.claude/rules` with `paths:`
  - "a shop Skill" → project Skill
  - "the review's criteria" → explicit review criteria
  - "print mode" → `claude -p`
  - "a new session" → independent review instance
  - "drift" is glossed on first sight: "how far the print sits from where it should (drift)"; "the gap between the text and the paper's edge (type-to-trim margin)"

  Consequence texts must use these words (rewrites below).
- **`readings`**: reprints so far, `{ value: "N reprinted", bad: true }` when N > 0.
- **`scene`**: fold `done` into `filed` counts by place. Set `latest` to the last route's place, `lit` to its reach, and `sheet` to the last outcome. `current` is the card's station and speaker. No `preview` in stage 1.

### Where CLAUDE.md wins and loses (balance check, revised)

The first draft offered "put it in CLAUDE.md" on all nine cards and it was right only once, which teaches "the CLAUDE.md answer is a trap". That is a bad habit for the exam: guide 3.6 calls CLAUDE.md "the mechanism for providing project context (testing standards, fixture conventions, review criteria) to CI-invoked Claude Code", and guide 3.2 makes it the home for always-loaded universal standards. After this revision:

| Kind | Project CLAUDE.md offered? | Outcome |
|---|---|---|
| convention | yes | **right** |
| preference | yes | wrong (one person's taste) |
| paper | **no** (replaced by a tests-folder CLAUDE.md, guide Q6's own distractor) | — |
| new-suite | no | — |
| release | yes | wrong (on-demand steps; best-practices page says so) |
| auto-release | yes | wrong (an instruction isn't a switch) |
| drift | no; the three answers are three criteria lines in the same file, and More details says the criteria could equally live in CLAUDE.md | neutral |
| hung A | **no** (replaced by two CI-flag misconceptions) | — |
| hung B | yes | wrong (an instruction isn't a tool limit) |
| self-review | **no** (replaced by "ask for a harsher review", guide 4.6's named failure) | — |

Five offers, one right, and every loss is a reason the guide itself names. Each loss's consequence says what CLAUDE.md *is* for, so the learner keeps the positive rule (see the consequence rewrites).

### New routes (pack)

Each is offered on one kind only, so it needs one `wrongFor` entry and nothing else. Reach and place go in `file-shelf.ts`.

| Route | Offered on | Place | Reach | Label in `routes` |
|---|---|---|---|---|
| `local` | convention, preference | Riley's copy (note on day press) | day | "Keep it in CLAUDE.local.md" |
| `copies` | convention | **New:** a note on the evening press, "DANA'S OWN FILE" | day, evening | "Copy it into each person's own file" |
| `subdir` | paper | **New:** a slip on the shelf's left end, "packages/*/tests/CLAUDE.md" | day, evening (only while a file in one of those folders is read or edited) | "A CLAUDE.md in each tests folder" |
| `folders` | new-suite | Rules folder | day, evening | "List each package's tests folder" |
| `broad` | new-suite | Rules folder | day, evening, billing | "Every file in any tests folder" |
| `hidden` | auto-release | Skills cabinet | day, evening | "Turn off the /release-proofs command" |
| `confidence` | drift | Review criteria | CI | "Flag only what it's sure about" |
| `fixed` | drift | Review criteria | CI | "Hold anything over 2 mm" |
| `print` | hung | CI job | CI | "Run the review in print mode, reading tools only" |
| `timeout` | hung (variant A) | CI job | CI | "Give the job more time" |
| `noprompt` | hung (variant A) | CI job | CI | "Turn off its permission prompts" |
| `allowlist` | hung (variant B; stage 2) | CI job | CI | "Pre-approve only the reading tools" |
| `strict` | self-review | CI job | CI | "Keep resuming; ask for a harsher review" |
| `twice` | self-review | CI job | CI | "Run the same review twice" |

`personal` changes meaning on `release` only: it is now "Riley's own Skill in `~/.claude/skills/`" (guide 3.2's user-scoped command, guide sample Q4 B), reach day. `fresh` is now offered and right only on `self-review`.

`correctRoute`: `hung` → `print` (was `fresh`); the rest are unchanged. `replacedRoute` changes:
- `auto-release` → `project` (the old setup asks in CLAUDE.md; see 4.4)
- `new-suite` → `folders` (the evidence already says the rule lists today's folders)

`day.routeCents`: add `print: 12`, so spend stays where it is ($2.04 on the sound shelf). The new wrong routes cost what the route they sit beside costs (`copies`/`subdir` as `personal`/`rule`; the CI ones as `print`).

### Answer copy lives in `lib/missions/file-shelf.ts`

Export `answersFor(need: Need): readonly { route: Route; label: string; detail: string; place: ShelfPlace }[]` (right answer first, before rotation) with the copy below, so `scripts/check-shelf.cjs` can assert, over `pick` 0..11 for every kind:
- every offered (kind, variant, route) has a consequence
- the right route is offered
- the right label is never strictly the longest by words
- **position spread:** after the desk's rotation, no slot holds the right answer on more than 50% of all cards, and every kind puts it in at least two different slots
- **hints don't hand over the answer:** no hint (1 or 2) shares a run of 4 or more consecutive words (case-folded, punctuation stripped) with the right answer's label or detail
- `replacedRoute` is offered in stage 2's set for that kind, or the kind has a `today` line (section 5)

### 4.1 Whose file: `convention`, `preference`

**convention**
- **Speaker** Dana. Line template: `I'm about to release order ${order}. On my copy Claude names the proof “-final”; Riley's crew names it “-v${rev}”. Riley says the rule's in his own file.` Example (order 4471): 28 words.
- **Evidence.**
  - Box label: "Where the naming rule lives today".
  - Headline: `Riley's ~/.claude/CLAUDE.md: “Name proofs <order>-<product>-v<rev>.pdf. Never ‘final’.”`
  - Facts: ["Riley's crew saved", `${j.good}`], ["Dana's crew saved", `${j.order}-${j.product}-final.pdf`].
  - More details: "Dana's computer has a fresh copy of the shop's shared code (a clean checkout) and nothing from Riley's laptop." / "On Dana's copy, /context all lists what loaded: the shop's ./CLAUDE.md, with no naming line in it." / the runbook paper.
- **Question:** "Where should the naming rule live?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| "In the shop's committed CLAUDE.md" | "Every copy of the code loads it at start." | `project` ✓ | Project CLAUDE.md |
| "Copied into each person's own file" | "Everyone's ~/.claude/CLAUDE.md gets the line." | `copies` | Dana's own file |
| "In CLAUDE.local.md beside the code" | "Only Riley's copy of this project loads it." | `local` | Riley's copy |

  Words 5/6/5. Riley's own file (the status quo) is no longer offered: the card already shows it failing, so it was a non-answer. "Copy it to each person" is the guide's real distractor (pack `q-scope` b).
- **Hints.** 1 "Look at where the rule lives. Whose computer is that file on, and is it on Dana's?" 2 "A rule the whole shop follows belongs with what the shop shares, so nobody has to keep their own version in step."
- **Rule after a right move:** "The shop's rules go in the CLAUDE.md committed with the code: every copy loads it. (Exam term: project scope.)"
- **Consequences:**
  - right (`project`): "Committed to the shop's CLAUDE.md. Dana's copy loads it when Claude starts, same as Riley's."
  - `copies` (new): "Each person's own file had it, but nothing in the shared code did. Riley changed the rule last week, Dana's line didn't change, and ${o} was reprinted." (6 min, stake)
  - `local` (new): "CLAUDE.local.md is Riley's own note for this project, kept out of git. Dana's copy never had it, and ${o} was reprinted as “final”." (6 min, stake)

**preference**
- **Speaker** Riley. Line: "Lee likes my ‘keep it terse’ line and is about to copy it into the shop's file for everyone. I just like Claude short with me." (27 words; no scope words, so it doesn't echo an answer's detail)
- **Evidence.**
  - Box label: "Riley's line, as it is today".
  - Headline: `~/.claude/CLAUDE.md: “Keep explanations terse; skip the summary at the end.”`
  - Facts: ["Riley's sessions", "short answers, no summary"], ["Dana's sessions", "she reads the summary before every release"].
  - More details: "Riley also uses Claude in two other projects of his own."
- **Question:** "Where should Riley's line live?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| "In Riley's own ~/.claude/CLAUDE.md" | "Only his computer loads it, in all his projects." | `personal` ✓ | Riley's drawer |
| "In the shop's committed CLAUDE.md" | "Every copy of the code loads it at start." | `project` | Project CLAUDE.md |
| "In CLAUDE.local.md beside the code" | "Only Riley's copy of this project loads it." | `local` | Riley's copy |

  Words 5/5/5.
- **Hints.** 1 "Who asked for short answers, and who relies on the summary?" 2 "One person's taste stays with that person, wherever they use Claude."
- **Rule after a right move:** "A preference for all of Riley's projects lives in his own ~/.claude/CLAUDE.md. (Exam term: user scope.)"
- **Consequences:**
  - right (`personal`): keep `:266`.
  - `project`: keep `:200`, plus: "The shop's CLAUDE.md is for what the whole shop agrees on."
  - `local` (new): "Short answers in the shop's code only. Riley's other projects went back to long summaries; nobody else changed." (2 min, no stake)
- Delete the convention and preference `rule`/`skill`/`criteria`/`fresh` entries and convention's `personal` entry (no longer offered on stage 1; stage 2 keeps `personal` as convention's `today` line, see section 5, so keep the `:193` text for the old-setup run).

### 4.2 The paper rule: `paper`, `new-suite` (two questions)

**paper**
- **Speaker** Lee. Line template: `Dana's ${c.task}, and Claude's about to add a paper-size check to that code again. That rule was written for proof tests.` Example: "Dana's fixing the rounding in invoice totals, and Claude's about to add a paper-size check to that code again. That rule was written for proof tests." (27 words)
- **Evidence.**
  - Box label: "Where the paper-size rule lives today".
  - Headline: "The shop's CLAUDE.md: “Every proof must use the stock named in the order.”"
  - Facts: ["Being edited", `${c.file}`], ["The rule is for", "proof tests: files named proof*.test.ts, in several packages"].
  - More details: Lee's note; "Proof tests sit in packages/posters/tests and packages/programs/tests today. Tickets and labels packages arrive next month."
- **Question:** "Where should the paper-size rule live?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| "A rules file for proof tests" | ".claude/rules/proofs.md, with paths: set to them." | `rule` ✓ | Rules folder |
| "A CLAUDE.md in each package's tests folder" | "It loads when Claude works in that folder." | `subdir` | Tests-folder slip |
| "Inside the release Skill's steps" | "It's part of the release checks anyway." | `skill` | Skills cabinet |

  Words 6/8/5. The `subdir` answer is guide sample Q6 D and the 3.3 skill line ("path-specific rules over subdirectory CLAUDE.md files when conventions must apply to files spread across the codebase"). It also brings directory-level CLAUDE.md (guide 3.1) into the mission.
- **Hints.** 1 "Which files is the rule about, and which file is open right now?" 2 "Today's spot loads in every session. The fix should follow one kind of file wherever it sits, even in folders that don't exist yet."
- **Rule after a right move:** "A rules file with paths: loads when Claude reads or edits a matching file, in any folder, and stays out of billing work."
- **Consequences:**
  - `subdir` (new): "Billing stayed clean. But the labels folder's barcode test got the paper check too, and next month's tickets package had no copy: its first proof went out on the wrong stock. Reprinted." (5 min, stake)
  - `skill`: keep `:216`.
  - Delete `personal`, `criteria`, `fresh`. Keep `project` (`:214`, reworded: "Still in the shop's CLAUDE.md, so it loads in every session. Claude added a page-size check to the billing code again.") for the old-setup run.

**new-suite** (revised: an edit to an existing file, not a first write)
- **Speaker** Lee. Line template: `The new ${pkg} package has its own proof tests. Claude's about to change ${base(test)}, and the paper-size rule hasn't loaded.` Example: "The new tickets package has its own proof tests. Claude's about to change proof-seating.test.ts, and the paper-size rule hasn't loaded." (21 words)
- **Evidence.**
  - Box label: ".claude/rules/proofs.md".
  - Headline: "paths: packages/posters/tests/**, packages/programs/tests/**".
  - Facts: ["About to change", `${test}`], ["Coming next month", `a ${other} package, with its own proof tests`] (`pkg` is tickets or labels by `pick`; `other` is the other one).
- **Question:** "Which files should the rule load for?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| "Any file named proof*.test.ts" | "paths: **/proof*.test.ts" | `rule` ✓ | Rules folder |
| "Each package's tests folder, listed" | "Add packages/${pkg}/tests/** to the list." | `folders` | Rules folder |
| "Every file in any tests folder" | "paths: **/tests/**" | `broad` | Rules folder |

  Words 4/5/6. All three share one place, so the room shows one label (see the `RoomChoices` change).
- **Hints.** 1 "Compare the file Claude's about to change with the folders the rule lists." 2 "Next month's package won't be on any list yet, and billing's tests must stay out. Look for a pattern only proof tests share."
- **Rule after a right move:** "A glob on the file's name (**/proof*.test.ts) covers proof tests in any package, new ones too."
- **Consequences:**
  - right (reword `:267`): "The rule loaded as soon as Claude opened ${test}. Proof tests in any package get it, next month's too."
  - `folders` (new): "The ${pkg} tests got the rule. Next month the ${other} package landed, nobody added its folder, and its first proof went out on the wrong stock. Reprinted." (5 min, stake)
  - `broad` (new): "Proof tests get it, and so does billing's invoice.test.ts: Claude added a page-size check to the invoice tests. Lee took it out." (4 min, no stake)
  - Delete the other `new-suite` entries.

Why the change: the docs say a path-scoped rule "loads when Claude uses the Read, Write, or Edit tool on a matching file". They don't say whether a rule triggered by a brand-new file's first Write is in context before that content is written, so "the new suite got the rule the first time" was unverified. An edit to an existing file comes after a read, so the rule is reliably there.

### 4.3 The release checklist: `release`

- **Speaker** Dana. Line template: `I'm about to release ${order} from memory again. Riley's checklist isn't on my copy, and last time I skipped the bleed check.` (23 words)
- **Evidence.**
  - Box label: "Riley's release checklist".
  - Headline: "~/notes/release-checklist.md, on Riley's laptop".
  - Facts: ["The steps", "paper size · 3 mm bleed · approval recorded · compare with the approved example"], ["On Dana's copy", "no checklist, no /release-proofs"].
  - More details: the checklist paper.
- **Question:** "Where should the checklist live?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| "A shop Skill, started by name" | "/release-proofs runs the steps, example beside it." | `skill` ✓ | Skills cabinet |
| "Pasted into the shop's CLAUDE.md file" | "Every session has the steps from the start." | `project` | Project CLAUDE.md |
| "Riley's own Skill, in ~/.claude/skills" | "/release-proofs, set up on his laptop." | `personal` | Riley's drawer |

  Words 5/6/5. The `personal` answer is guide 3.2 ("project-scoped commands in `.claude/commands/` ... vs user-scoped commands in `~/.claude/commands/`") and guide sample Q4 B. `@import` leaves stage 1; it goes into the exam bridge (section 7, q-skill plan).
- **Hints.** 1 "Is this something Claude needs all the time, or steps someone runs at release time?" 2 "Release-time steps should wait until they're called, and be there for every crew, not one laptop."
- **Rule after a right move:** "A procedure people run by name is a Skill committed in .claude/skills/: any copy can type /release-proofs. (The older .claude/commands/release-proofs.md does the same.)"
- **Consequences:**
  - right: keep `:270`.
  - `project`: keep `:207`, plus: "CLAUDE.md suits what every session needs; this is needed once per release."
  - `personal` (new text): "/release-proofs works on Riley's laptop only. Dana typed it on her copy, got nothing, released ${o} from memory and skipped the bleed check. Reprinted." (6 min, stake)
  - Keep the old `:208` text (notes on Riley's laptop) as the old-setup consequence (section 5, `today` line). Delete `rule`, `criteria`, `fresh`.

### 4.4 Who may start a release: `auto-release`

- **Speaker** Dana. Line template: `I asked Claude if ${order} was ready, and it's started the release on its own. I've paused it. Nobody typed /release-proofs.` (22 words)
- **Evidence.**
  - Box label: "The release Skill's file".
  - Headline: ".claude/skills/release-proofs/SKILL.md · description: “Release a finished proof once the checks pass.”"
  - Facts: ["Dana asked", `“Is the proof for ${order} ready?”`], ["The shop's CLAUDE.md says", "“Never release unless asked.”"].
  - The `now` becomes: "SKILL.md has no setting about who may start it. The shop's CLAUDE.md says “Never release unless asked.”" That is the old setup, now `project`.
- **Question:** "Which change stops this happening again?"
- **Answers** (revised: the two frontmatter answers are parallel switches, so the wording doesn't solve it):

| Label | Detail | Route | Place |
|---|---|---|---|
| "Turn off Claude's own use of it" | "disable-model-invocation: true in SKILL.md" | `skill` ✓ | Skills cabinet |
| "Turn off the /release-proofs command" | "user-invocable: false in SKILL.md" | `hidden` | Skills cabinet |
| "Say it more firmly in CLAUDE.md" | "“NEVER start a release unless asked.”" | `project` | Project CLAUDE.md |

  Words 6/4/6.
- **Hints.** 1 "There are two ways a Skill starts: someone types its name, or Claude decides a question matches its description. Which one happened?" 2 "Something with real effects needs a setting in the Skill itself. A line in a file is a request Claude usually follows."
- **Rule after a right move:** "With disable-model-invocation: true, Claude can't start the Skill on its own; typing /release-proofs still works."
- **Consequences:**
  - right: keep `:269`.
  - `project` (reword `:228`, honest about likelihood): "It held most days. On Thursday's rush Claude started the release anyway, and ${o} went to the press unasked. A line in CLAUDE.md is guidance, not a switch. Reprinted." (6 min, stake)
  - `hidden` (new): "Now nobody can type /release-proofs, and Claude can still start it on its own: that setting turns off the command, not Claude. ${o} was reprinted." (6 min, stake)
  - Delete the other entries.

### 4.5 The review's criteria: `drift` (revised: three lines in the same file)

- **Speaker** Noel. Line template: `The review's about to hold ${ok.id} again for ${ok.mm} mm of drift. The press would print it fine. Half of what it holds is like this.` (28 words; no limit in his line)
- **Evidence.**
  - Box label: "The review's criteria today".
  - Headline: "“Flag any misaligned proofs. Point out anything else that looks wrong.”"
  - Facts: [`${ok.id}`, `${ok.mm} mm off where it should be (drift) · held`], ["The press allows", `drift up to half the text-to-edge gap (${margin} mm on a ${component})`].
  - More details: "Review criteria can live in the shop's CLAUDE.md, which the CI run loads too, or in a file the review is handed. This shop keeps them in ci/criteria.md, passed with --append-system-prompt-file, so the presses never load them." / "Components: poster 4 mm gap, sticker sheet 3 mm, street banner 10 mm."
- **Question:** "What should the review's criteria say?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| "Use each spec's own limit" | "Half its gap; report the measured offset." | `criteria` ✓ | Review criteria |
| "Hold anything over 2 mm" | "One clear number for every proof." | `fixed` | Review criteria |
| "Flag only what it's sure about" | "“Only report high-confidence findings.”" | `confidence` | Review criteria |

  Words 5/5/6. All three live in one place, so the room shows one label. The choice is vague vs measurable vs measurable-but-wrong, never "which file". `fixed` is pack `q-transfer`'s misconception, now inside the mission, and the rotating components make it fail for real (below).
- **Hints.** 1 "What number does the press rule give for this component?" 2 "A limit has to come from each component's spec, not one number for all, and the review should show what it measured."
- **Rule after a right move:** "Explicit criteria name the limit from each spec (half its gap) and the evidence to report, so allowed proofs pass. (Exam term: explicit review criteria.)"
- **Consequences:**
  - right: keep `need.done`.
  - `fixed` (new, by component): poster "P-1 passed and P-2 was held: right today. On Thursday's sticker sheet (3 mm gap, limit 1.5) S-2 drifted 1.8 mm, passed the 2 mm line, and was reprinted." (5 min, stake) · sticker "S-1 and S-2 both passed. S-2's 1.8 mm is over the sticker's 1.5 mm limit; it went to the press and was reprinted." (5 min, stake) · banner "B-1 at 4 mm was held, though the banner allows 5. Dana spent the night on the phone about it." (4 min, no stake)
  - `confidence` (new): "The review was very sure about ${ok.id}'s ${ok.mm} mm and held it again. Being sure isn't a limit." (4 min, no stake)
  - Keep `project` (`:235`, reworded: "The criteria still say ‘flag any misaligned proofs’. ${ok.id} was held overnight.") for the old-setup run. Delete `personal`, `rule`, `skill`, `fresh`.

### 4.6 The CI review job: `hung`, `self-review` (answers are about this run)

A fact for every CI card's More details (and the kiosk's): "The job runs `claude -p` without `--bare`, so it loads the shop's CLAUDE.md. The docs suggest `--bare` for CI; it skips CLAUDE.md and Skills, so criteria would then be passed by flag." The kiosk's command never shows `--bare`.

**hung, variant A** (`pick` even: no `-p`)
- **Speaker** Noel. Line: "Tonight's review is about to start the way it did last night, when it waited an hour for a keypress until someone cancelled it." (25 words)
- **Evidence.** Box label "ci/review.sh, how the CI review starts". Headline `claude "Review the proof changes"`. Facts ["Last night", "waited 60 min for a keypress, then cancelled"], ["The CI runner", "no keyboard and nobody to press a key"]. Kiosk before the move: `claude "Review the proof changes"` / `WAITING FOR A KEYPRESS`.
- **Question:** "How should the review job start?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| "Start it in print mode: claude -p" | "It answers once, prints and exits." | `print` ✓ | CI job |
| "Give the job three hours, not one" | "Slow reviews get time to finish." | `timeout` | CI job |
| "Turn off its permission prompts" | "--permission-mode dontAsk: nothing asks for approval." | `noprompt` | CI job |

  Words 6/7/5.
- **Hints.** 1 "Look at how the job starts. Who is there to answer if Claude waits for input?" 2 "Nobody in CI can type a reply. Use the mode made for scripts, which ends by itself."
- **Rule after a right move:** "claude -p (print mode) runs the prompt once and exits: nothing waits for a keypress."
- **Consequences:** right "The review ran in print mode, finished in 4 minutes and posted its findings." Kiosk `DONE IN 4 MIN · 0 FILES CHANGED`. · `timeout` (new) "It waited three hours instead of one. Nobody in CI can type, so it was cancelled at 3:00." (6 min, no stake) Kiosk `WAITING FOR A KEYPRESS · 3:00:00`. · `noprompt` (new) "No permission prompts now, but it was still a live chat: it answered, then waited for the next message until it was cancelled." (6 min, no stake)

**hung, variant B** (`pick` odd: Edit approved)
- **Speaker** Noel. Line: "The review's about to run with permission to edit files. Last night it changed a file in the very commit it was judging." (23 words)
- **Evidence.** Box label "ci/review.sh, how the CI review starts". Headline `claude -p "Review the proof changes" --allowedTools "Read,Grep,Glob,Edit"`. Facts ["Last night", "edited src/poster/layout.ts in the commit under review"], ["The shop's settings", "approve Edit without asking (.claude/settings.json)"]. The second fact is required: without something else approving Edit, leaving Edit off `--allowedTools` would itself stop the edit in a Manual-mode `-p` run, and the `allowlist` answer would be right.
- **Question:** "How should the review job start?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| "Give it only reading tools" | `claude -p --tools "Read,Grep,Glob"` | `print` ✓ | CI job |
| "Pre-approve only Read, Grep and Glob" | `--allowedTools "Read,Grep,Glob"` | `allowlist` | CI job |
| "Add ‘never edit during review’ to CLAUDE.md" | "The CI run loads that file too." | `project` | Project CLAUDE.md |

  Words 5/6/7.
- **Hints.** 1 "Which tools can the review still reach, and what already approves Edit?" 2 "Approving a tool and having it are separate switches. A reviewer shouldn't have anything that writes."
- **Rule after a right move:** "--tools sets which built-in tools the run has. --allowedTools only skips the approval prompt, and the shop's settings approve Edit anyway."
- **Consequences:** right "The review ran with only Read, Grep and Glob. It read the commit and couldn't change it." Kiosk `DONE IN 4 MIN · 0 FILES CHANGED`. · `allowlist` (new) "Edit was off the list, but the shop's settings still approve it. The review changed src/poster/layout.ts again." (6 min, no stake) Kiosk `EDITED src/poster/layout.ts`. · `project`: keep `:244`, plus "CLAUDE.md can tell the review what to check; it can't take a tool away."

**self-review**
- **Speaker** Noel. Line template: `The review's about to pass the ${component} release. The code that draws the ${component} and the code that writes the order both changed, and each looked fine alone.` (28 words; plain names, the field names stay in the box)
- **Evidence.** Box label "ci/review.sh, who does the reviewing". Headline `claude -p --resume "$AUTHOR_SESSION" "Review your changes"`. Facts ["--resume $AUTHOR_SESSION", "picks up the session that wrote the change"], ["Between the two files", `${snippet}`]. More details: the changed-components paper; "docs/order-contract.md defines the order field."
- **Question:** "Who should do the reviewing?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| "A new session with both files and the contract" | "It never saw how the change was written." | `fresh` ✓ | CI job |
| "Keep resuming, but ask for a much harsher review" | "“Review as a strict critic. Assume there are bugs.”" | `strict` | CI job |
| "Run the resumed review twice; post what both find" | "Two looks instead of one." | `twice` | CI job |

  Words 9/9/9. `strict` is guide 4.6's named failure ("independent review instances ... are more effective ... than self-review instructions"). `twice` follows guide 4.6 ("a model retains reasoning context from generation"); guide sample Q12 D is a related but different argument (consensus suppresses intermittently caught bugs), so don't cite Q12 for it.
- **Hints.** 1 "Who is doing the reviewing, and what does it already believe about this change?" 2 "A reviewer that wrote the change tends to agree with itself. Stronger wording or a second look from the same place doesn't fix that."
- **Rule after a right move:** "A new session, without the author's reasoning and handed both files plus the contract, catches the mismatch. (Exam term: an independent review instance.)"
- **Consequences:** right keep `need.done`, kiosk `HELD · ${mismatch.id} ${snippet}`. · `strict` (new) "Asked to be harsh, it found eight style nits and still trusted its own field names. ${snippet} went to the press. Reprinted." (6 min, stake) Kiosk `PASSED · 8 NITS`. · `twice` (new) "Both runs carried the author's reasoning and agreed: no problem. ${snippet} went to the press. Reprinted." (6 min, stake) Kiosk `PASSED`. · Keep `project` (`:252`) for the old-setup run.
- Delete the other `hung` and `self-review` entries; `fresh` on `hung` is no longer offered.

### Concept notes to reword (they are the miss note, `TalkHand` falls back to them)

- `hung`, note: "CI has nobody at a keyboard. Start the review with claude -p so it runs and exits, and give it only reading tools with --tools so it can't change what it's judging. --allowedTools only pre-approves." examTerm: "Claude Code in CI: claude -p; --tools limits which built-in tools the run has".
- `release`, add: "A Skill in Riley's ~/.claude/skills works only on Riley's computer."
- `auto-release`, add: "Turning off the command (user-invocable: false) does the opposite: only Claude could start it."
- `convention`, add: "CLAUDE.local.md is personal too: the docs say to keep it out of git."
- `paper`, add: "A CLAUDE.md in a tests folder loads for every file in that folder, and only folders that have one."
- `drift`, add: "One fixed number fits one component; take the limit from each spec."
- `pack.fieldTerms` (`:523`): replace `--allowedTools` with `--tools`; add `CLAUDE.local.md`.

---

## 5. Stage 2 design (`TalkPlan`, one file per page)

The nine kinds become **five pages, one per place on the shelf**. Each page holds the one or two choices that live in that file (`Fields` + `Choices`, as the night watch's door and safe pages do). `rulesComplete` and `runDay` stay as they are: each `Choices` writes `draft[kind] = route`.

**Each choice offers that kind's stage 1 answer set** (for `hung`, variant B's set, which is the one that covers both variants). The old setup is shown one of two ways:
- if `replacedRoute` is in the set, that option is marked "today" (preference → `personal`; new-suite → `folders`; auto-release → `project`; hung → `project`);
- otherwise a one-line `Today:` note sits under the choice's name, and that old route is still what the old-setup run uses (convention "Today: Riley's own ~/.claude/CLAUDE.md"; paper "Today: the shop's CLAUDE.md"; release "Today: a notes file on Riley's laptop"; drift "Today: ‘Flag any misaligned proofs.’"; self-review "Today: resumes the session that wrote the change").

**Options show labels only** (no detail line). The learner met the details on the floor, and with two choices of three options plus a line, a question, today marks and a sample, label-plus-detail would run to about 140 words on pages 2, 3 and 5 and scroll at 1440×900. Labels only puts those pages at about 85–100 words. Where a stage 1 label leans on its detail, the stage 2 label carries the real term itself (below). Count each page in the browser before calling it done; if a page is still over 120, split it into one page per file choice.

`onView(page)` tells the room which place to frame: `focus` goes to that cell or the kiosk. **This is where the lamp preview lives now:** the lamps glow at half intensity with the current draft's reach for that page's choices, and change as the learner flips an option. Comparing reach on purpose is the stage 2 task, so the preview helps here instead of giving an answer away.

| # | Page name (plain) · real term · room name | Choices on it (kind: option labels; ✓ = right) | Line | Question |
|---|---|---|---|---|
| 1 | "Whose file it's in" · CLAUDE.md scopes (project, user, local) · "the top of the shelf and Riley's drawer" | **The naming rule** (convention): "The shop's committed CLAUDE.md" ✓ / "Copied into each person's own file" / "CLAUDE.local.md on Riley's laptop". **Riley's terse line** (preference): "The shop's committed CLAUDE.md" / "Riley's own ~/.claude/CLAUDE.md" ✓ (today) / "CLAUDE.local.md on Riley's laptop" | Riley: "Election week I take my laptop home. Whatever's only on it goes with me." | "Where does each line live?" |
| 2 | "The paper-size rule" · path-specific rules (`.claude/rules`, `paths:`) · "the rules folder" | **Where it lives** (paper): "A rules file with paths:" ✓ / "A CLAUDE.md in each tests folder" / "The release Skill's steps". **Which files it loads for** (new-suite): "**/proof*.test.ts" ✓ / "Each package's tests folder, listed" (today) / "**/tests/**" | Riley: "Two new print packages land this month, and billing's busy." | "Where does the paper rule live, and which files does it load for?" |
| 3 | "The release checklist" · project Skill (`SKILL.md`, `disable-model-invocation`) · "the Skills cabinet" | **Where it lives** (release): "A shop Skill, /release-proofs" ✓ / "Pasted into the shop's CLAUDE.md" / "Riley's own Skill in ~/.claude/skills". **Who may start a release** (auto-release): "Turn off Claude's own use (disable-model-invocation)" ✓ / "Turn off the command (user-invocable: false)" / "Say it firmly in CLAUDE.md" (today) | Riley: "A release sends the proof straight to the press." | "Where do the release steps live, and who may start one?" |
| 4 | "What the review checks" · explicit review criteria · "the criteria clipboard" | **The drift limit** (drift): "Each spec's own limit: half its gap" ✓ / "Hold anything over 2 mm" / "Flag only what it's sure about" | Noel: "Thirty jobs means thirty reviews. Every false hold costs Dana a phone call." | "What do the review's criteria say about drift?" |
| 5 | "The CI review job" · `claude -p`, `--tools`, independent review · "the CI job, ci/review.sh" | **How it starts** (hung): "claude -p --tools Read,Grep,Glob" ✓ / "claude -p --allowedTools Read,Grep,Glob" / "‘Never wait or edit’ in CLAUDE.md" (today). **Who reviews** (self-review): "A new session with both files and the contract" ✓ / "Resume the author's session; ask for harshness" / "Run the resumed review twice" | Noel: "Nobody's at the kiosk on election week." | "How does the review start, and who does it?" |

Notes:
- **Stage 2 consequences across variants.** The `hung` choice is judged on both variants in the run, so every option needs a consequence on both: `print` right on both; `allowlist` on A is amber ("It finished on its own, but the shop's settings still approve Edit. Noel checked the commit by hand." 3 min, no stake) and on B as in 4.6; `project` keeps `:244` on both. `timeout` and `noprompt` are stage 1 only (variant A). `check-shelf.cjs` asserts a consequence for every (kind, variant, stage-2 option).
- **Page 5 shows the composed command.** Below the two choices is one mono line that follows the draft, for example `claude -p --tools "Read,Grep,Glob" "Review against docs/order-contract.md: …"` or `claude -p --resume "$AUTHOR_SESSION" …`. It is built desk-locally from the two picks. It never shows `--bare` (section 4.6). It is the strongest stage 2 bridge to guide Q10.
- **Examples for kinds the learner hasn't met** (`PlanSetting.sample`). Day 1 deals only `convention`, `preference` and `release` (`unlockOrder`, `printworks.ts:451`). For each page, `sample` is the first unmet kind's stage 1 box (`evidenceOf(needFor(kind, 0))`), cut to the label and headline. A second unmet kind on the same page gets a one-line example in its `Choices` label. For example:
  - page 2: "Which files it loads for (example: the new tickets package's proof tests didn't get the rule)"
  - page 5: "Who reviews (example: the review resumes the session that wrote the change)"
- **Hints (one per page, pointing back to the day by hand):**
  1. "Think of Dana's proof saved as ‘final’: whose computer was the rule on?"
  2. "A rule for proof tests shouldn't follow Dana into billing, and next month's package shouldn't miss it."
  3. "Who should be able to send a proof to the press: anyone typing a name, or Claude deciding it fits?"
  4. "Which one limit would hold S-2's 1.8 mm on a sticker sheet and pass B-1's 4 mm on a banner?" (Revised: the old hint, about P-1 and P-2, pointed at a fixed 2 mm, which is now a distractor.)
  5. "Who can press a key in CI, and what still approves Edit? And what does a reviewer that wrote the change think of it?"
- **Blame mapping** (`groupIssues` with `blame(step)`):
  - `setting` = the page of the step's kind: convention, preference → `scope`; paper, new-suite → `paper`; release, auto-release → `release`; drift → `criteria`; hung, self-review → `ci`.
  - `because` = `${choiceName}: ${labelOfChosenAnswer}`. Examples: "The naming rule: Copied into each person's own file". "How it starts: claude -p --allowedTools Read,Grep,Glob". For a kind whose old route is a `Today:` note, the old-setup run's `because` uses that note ("The naming rule: today, Riley's own ~/.claude/CLAUDE.md").
  - The issue's `what` is the consequence text, already in the answers' words. The "Change …" button reads "Change whose file it's in", and so on.
- **Run line** (normal evening, 9 jobs). Riley's say:
  - running: "Dana's crew is working from the shared code. Watch the lamps and the bin."
  - when it went wrong: "A normal evening: ${right} of 9 jobs went out right. Each one that didn't names the file to change."
  - when it held: "Every job went out the way it would on my shift. Election week is when it counts, and I won't be here."

  Measured today: sound 9/9, 8 min, $0.66; old 1/9, 4 reprints, 46 min.
- **Words** (`PlanWords`): run "Hand the shared code to a normal evening"; rerun "Run the evening again"; next "Go to election week"; skip "Show the whole evening"; today "The old setup"; room "On the shelf"; change "Change the files".
- **The shelf stays a board, once.** After the last page and before the run, show the shelf summary in the box. It is a 3×2 text grid of the six cells, each listing what's filed there in plain words ("Project CLAUDE.md: the naming rule"). It is read-only, and each cell is a link back to its page. The room's shelf face shows the same counts, so the summary is the textual twin for keyboard and phone users, not a second control. If that pushes the page past the word target, drop it; the room already shows it.

---

## 6. Stage 3 design (`TalkDay`)

- **Before.**
  - Dana's line (`person.line`): "Election week. Riley goes home at five, and his laptop goes with him. My crew runs 30 proof jobs on the shared code alone, with the automatic review on every change." (32 words)
  - Goals: override `goalLabels` desk-locally, so "Every crew member got the right reply" becomes "Every job went out right". Do the same mapping on `done.goals[].label`.
  - `plan` (Your files): "Naming rule: the shop's CLAUDE.md" · "Riley's terse line: Riley's own file" · "Paper rule: rules file, **/proof*.test.ts" · "Release: shop Skill, Claude can't start it" · "Drift: each spec's own limit" · "CI review: print mode, reading tools, a new session". Build these from the drafts' answer labels, shortened.
- **Guess** (custom options; revised so it can be got wrong). The first draft asked how many jobs the old setup would get right, after the question itself said the habits lived on Riley's laptop and stage 2 had already shown the old setup at 1 of 9: "Hardly any" was obvious. The new prediction asks *which part* of the old setup costs most once Riley leaves. That takes thought: the scope and release habits lean on Riley's laptop, which is gone tonight; the paper and CI ones fail on any night; and the deal decides the sizes.
  - `words.guess`: "Before the night: if the old setup ran tonight, which part would send the most proofs to the reprint bin?"
  - Options (one per stage 2 page group; drift joins the CI review, since both are the review):
    - `scope`: "Whose file" / "rules on Riley's laptop"
    - `paper`: "The paper rule" / "loads in every session"
    - `release`: "The release" / "steps and who starts one"
    - `ci`: "The CI review" / "how it starts, what it checks, who reviews"
  - `guessNote`: "A guess, not a score. Picking one starts the night."
  - Check: run the old setup on tonight's deal, count `stake` steps by group (blame mapping, section 5), and take the largest. On a tie, either tied group counts as right and the result names both.
  - Result text: right `"Right: ${group} sent ${n} of the old setup's ${total} reprints."`; otherwise `"It was ${group}: ${n} of the old setup's ${total} reprints. You guessed ${guessed}, which sent ${m}."` The headline (below) still compares the whole old setup against the learner's.
- **Handover beat.** After the guess: Riley walks out (room), the cover drops, and the drawer goes dark. During the walk, one line from Dana: "Five o'clock. Riley's gone, and his drawer went with him." Then the run starts.
- **Run line** (`running`): `dayLines(steps, limits, "Crew time", "reprinted")` plus `latest`, in the form `${time} · ${name} · ${job}: ${result}`. Example: "9:40 · Dana · Order 5208 · yard sign labels: named 5208-labels-v2.pdf, every check ran." Times: 5:00 pm plus 12 minutes per job.
- **Headline.**
  - When the old setup reprinted more and yours none: `The old setup reprinted ${old.stake} proofs on election night. Yours reprinted none.`
  - Otherwise: "Your shared code held election week."

  Today's numbers: 15 against 0. Re-measure after the route changes. `new-suite`'s old route becomes `folders`, a reprint, so expect about 19.
- **`old` line:** `The old setup on the same night: ${old.served - old.correct} of ${old.served} jobs went wrong, ${old.stake} proofs reprinted, ${old.staffMinutes} minutes of fixing up.`
- **Ending** (Dana):
  - held: "Every election proof went out named, checked and released the same way, and the review held only what mattered. The shared code stays as it is."
  - missed: "Not yet. Each job that went wrong names the file that sent it there."
  - `issues` use the stage 2 blame mapping; `onPlan(setting)` opens that page.
- **Words** (`DayWords`): running "Riley's gone home. The evening crew has only the shared code."; skip "Skip to morning"; again "Run the week again"; goals "To hold the week"; plan "Your files"; change "Change the files".

---

## 7. Exam bridge

### Audit of `proofQuestions` (`printworks.ts:282-427`)

Measured with a word count over the pack (backticks stripped):

| Measure | printworks | CCAR-F v1.1 official samples (`exam-realism.md` §2) | Target |
|---|---|---|---|
| Items | 12 (2 shown per day: `proofPerDay` unset, `engine.ts:175`) | 12 | 14 |
| Stem words, median | **42.5** (31–55) | 46 (IQR 39–77) | 55–80 |
| Option words, mean | **11.4** | 17.6 | 15–22, within ±20% per item |
| Right option strictly longest | **8 of 12** | 58% (a flaw of the samples) | ≤ 3 of 14 |
| Key positions | **b c a d b c a d b c a d** (a fixed cycle in pack order) | — | balanced, no cycle |
| Explanations naming every distractor's failure | rationale per option: yes, 12 of 12 | yes | keep |

Per item (correctness against the docs, section 2):

| id | Obj. | Stem | Options (key*) | Verdict |
|---|---|---|---|---|
| q-scope | 3.1 | 36 | a12 b15* c10 d12 | **fix**: rationale a says "is gitignored" (docs: "add to `.gitignore`"). Rewrite below |
| q-personal | 3.1 | 47 | a16 b13 c17* d11 | correct; right is longest |
| q-paths | 3.3 | 42 | a1* b3 c1 d13 | correct; options too short and uneven |
| q-leftover | 3.3 | 31 | a10 b12 c9 d14* | correct; good root-cause item; right is longest |
| q-skill | 3.2 | 41 | a12 b18* c8 d7 | correct; right is longest |
| q-manual | 3.2 | 48 | a7 b9 c7* d8 | correct; strong (real frontmatter distractors) |
| q-headless | 3.6 | 38 | a20* b12 c8 d12 | **fix**: the key relies on `--allowedTools` to restrict tools (CLI reference: use `--tools`); option d's "inherits the authoring context" is imprecise. Rewrite below |
| q-output | 3.6 | 43 | a13 b10 c11 d12* | correct; add the "check `structured_output` is present" clause |
| q-criteria | 4.1 | 52 | a11 b23* c11 d13 | correct; right is twice the length of the others |
| q-transfer | 4.1 | 55 | a13 b13 c16* d12 | correct; right is longest |
| q-independent | 4.6 | 49 | a13* b14 c10 d8 | correct |
| q-boundary | 4.6 | 40 | a13 b10 c9 d16* | correct; right is longest |

### Rewrites to copy into the pack as written

**printworks-q-scope** (3.1, key **c**)
- Prompt (68 words): "A print shop's developers use Claude Code on one shared repository. Months ago the owner put the proof naming convention (`<order>-<product>-v<rev>.pdf`, never “final”) in `~/.claude/CLAUDE.md` on his laptop. The evening crew works from a fresh clone, and 9 of its last 12 releases used a different name. Running `/context all` on an evening machine lists the project `CLAUDE.md` under Memory files, and it has no naming line. Where should the convention go?"
- Options:
  - a "In `CLAUDE.local.md` at the repository root, so the convention sits beside the code that every crew checks out." (19) Rationale: "`CLAUDE.local.md` holds one person's notes for this project, and the docs say to keep it out of git, so a fresh clone still won't have it."
  - b "In each crew member's own `~/.claude/CLAUDE.md`, copied from the owner's file when someone joins the evening crew." (18) Rationale: "Copies on each machine drift apart and never reach the next fresh clone; user scope isn't shared through version control."
  - c "In the project `CLAUDE.md`, committed to the repository, so every clone loads it when a session starts." (17) * Rationale: "Team conventions belong in the committed project file, which every teammate's sessions load at launch."
  - d "In a `.claude/rules/` file whose `paths:` list matches the proof test files, so it loads during proof work." (18) Rationale: "The convention applies to every release, not only while a proof test is being read or edited."
- Explanation: "User-level instructions in `~/.claude/CLAUDE.md` load only for their owner, and `CLAUDE.local.md` stays out of version control. A convention every shift follows goes in the committed project CLAUDE.md. `/memory` lists a machine's instruction files and opens them; `/context all` shows which ones loaded." (Guide v1.1 3.1 says "/memory command to verify which memory files are loaded"; the docs give that job to `/context all`. Don't make the key hinge on the difference.)

**printworks-q-headless** (3.6, key **b**)
- Prompt (66 words): "A shop's CI step reviews each commit with `claude \"Review the proof changes\"`, and the repository's settings pre-approve the Edit tool. Last night the job waited 60 minutes for input until it was cancelled; the night before, the review rewrote a layout file in the very commit it was judging. Reviews must finish unattended and must never modify the commit. Which change to the CI command meets both requirements?"
- Options:
  - a "Keep the interactive command, raise the job's timeout to three hours, and list `Read,Grep,Glob` in `--allowedTools`." (17) Rationale: "Nobody presses a key in CI; a longer timeout only waits longer, and `--allowedTools` doesn't remove Edit."
  - b "Run `claude -p` and pass `--tools \"Read,Grep,Glob\"`, so the review exits on its own and has no editing tool." (19) * Rationale: "Print mode runs the prompt and exits; `--tools` limits which built-in tools the run has (MCP tools aren't affected)."
  - c "Run `claude -p` with `--allowedTools \"Read,Grep,Glob\"`, relying on that list to keep every other tool out of the run." (20) Rationale: "`--allowedTools` only pre-approves the tools it lists. The CLI reference says to use `--tools` to restrict, and the repository's settings still approve Edit."
  - d "Run `claude -p` and add “Never modify files during review” to the project `CLAUDE.md` that each CI session loads." (19) Rationale: "An instruction is a request the model usually follows, not a limit; the Edit tool is still there and pre-approved."
- Explanation: "`claude -p` runs non-interactively, so nothing waits for a keypress. To make a reviewer read-only, take the editing tools out of the run with `--tools` (or `--disallowedTools \"Edit,Write\"`); `--allowedTools` only skips the approval prompt."

**New: printworks-q-prior** (3.6, concept `hung`, key **a**; tagged `hung`, the CI-run card, so a learner who missed the self-review card isn't handed a duplicate-comments item as remediation)
- Prompt (64 words): "A CI job reviews each pull request with `claude -p --output-format json --json-schema` and posts the findings as inline comments. When a developer pushes a fix, the job re-runs on the new commit and posts every finding again, including 6 the developer already resolved. The team has started muting the bot. What change most directly stops the repeated comments while still catching new problems?"
- Options:
  - a "Give the re-run the findings already posted here and ask for only new or unresolved issues." (17) * Rationale: "With prior findings in context, the review can skip what's resolved or already posted (guide 3.6)."
  - b "Raise the threshold in the review criteria so that only blocker-level findings are posted on any re-run of the job." (20) Rationale: "That hides real lower-severity issues and still reposts the blockers."
  - c "Ask the model for a confidence score on every finding and post only those above 0.9 when the job re-runs." (20) Rationale: "Confidence doesn't say whether a finding was already posted or fixed."
  - d "Drop `--json-schema` and return plain `--output-format json`, so the comment publisher can merge similar findings itself." (16) Rationale: "Losing the schema makes the findings harder to match, not easier."
- Explanation: "When a review re-runs after new commits, include its earlier findings in context and ask for only new or still-open issues; that is how the guide's CI task avoids duplicate comments."

**New: printworks-q-fork** (3.2, concept `auto-release`, key **d**; tagged `auto-release`, the card about Skill frontmatter, which is where `context: fork` sits)
- Prompt (61 words): "A team's `/inventory` Skill, committed in `.claude/skills/inventory/SKILL.md`, scans every package and prints several thousand lines of dependency notes. Developers run it by name in the middle of other work, and afterwards their sessions answer from inventory noise instead of the task at hand. They still want to type `/inventory` whenever they need it. Which change to the Skill's frontmatter fits best?"
- Options:
  - a "Set `disable-model-invocation: true`, so the Skill runs only when a developer types `/inventory` by name." (16) Rationale: "They already start it by name; the noise still lands in the main conversation."
  - b "Set `user-invocable: false`, so the Skill no longer clutters the menu and Claude loads it only when relevant." (18) Rationale: "That stops developers typing `/inventory` at all."
  - c "Add `allowed-tools: Read Grep` so the Skill can only read files while it builds the dependency notes." (17) Rationale: "Tool permissions don't change where the output goes."
  - d "Set `context: fork`, so the Skill runs in its own subagent and only its result returns to the session." (18) * Rationale: "A forked Skill keeps its verbose work out of the main conversation."
- Explanation: "`context: fork` runs a Skill in an isolated subagent, so verbose output doesn't pollute the main session; it still runs by name."

### Plan for the other ten (lengthen stems with evidence, even out options, break the key cycle)

- **q-personal** (key → **a**). Add the evidence: "the evening lead's last 5 releases each opened with her reading the summary." Shorten c and grow the others to 15–18 words.
- **q-paths** (key → **d**). Make each option "glob + what it covers" at 14–18 words, for example "`packages/posters/tests/**` and `packages/programs/tests/**`, the two folders that hold proof tests today". The key becomes "`**/proof*.test.ts`, which matches proof tests by file name in any package, present or future".
- **q-leftover** (key → **b**). Add evidence from `/context all`: "lists `./CLAUDE.md` under Memory files in all 3 sessions". Grow a and c to about 14 words.
- **q-skill** (key → **c**). Shorten b to "A project Skill in `.claude/skills/release-proofs/` with the steps in SKILL.md and the approved example beside it" (17). Make a and d 15–17 words. Make one distractor the `@import` that left stage 1: "Add `@~/notes/release-checklist.md` to the project `CLAUDE.md` so every session can read the checklist" (it resolves only on the owner's machine). Don't offer `.claude/commands/` as a distractor: it is also correct.
- **q-manual** (key → **a**). Lengthen the stem with the description text and "twice this week". Keep all four frontmatter distractors.
- **q-output** (key → **c**). Add to the key "and check that `structured_output` is present before posting". Lengthen the others to match.
- **q-criteria** (key → **d**). Cut the key to about 18 words. Grow a, c and d to 16–18 words. The guide's own failure phrase stays in c ("only report high-confidence findings").
- **q-transfer** (key → **a**). Even out to 15–17 words.
- **q-independent** (key → **b**). Add the guide Scenario 5 frame ("a CI pipeline that reviews generated code before merge"). Fine otherwise.
- **q-boundary** (key → **c**). Shorten d to about 16 words and grow a to c to match. This is the only multi-pass item; keep it.

Recommended **`proofPerDay: 3`**. With 14 items, `proofFor` (`engine.ts:175`) already picks missed concepts first. Frame stems on the guide's Scenario 2 or Scenario 5 wording ("You are integrating Claude Code into your CI/CD pipeline…"). After editing, run `scratchpad`-style metrics again, or add an assertion to `scripts/check-shelf.cjs`: the key is never strictly longest on more than 3 items, and no key cycle.

---

## 8. Implementation notes

### Files to touch

- **`components/file-shelf-desk.tsx`.** Add the `talkLayout()` branch, as `night-watch-desk.tsx:79-92` does:
  - `data-dock="talk"` on the section
  - `TalkHand<Need>` with `floorStory`, a `TalkPlan` stage (`TalkShelf`) and a `TalkDay` stage (`TalkElection`)
  - `StageNav` from the existing tabs

  Keep the old `Floor` / `Stock` / `Election` behind `?work=panel`. Accept `currentGuide` from props (passed at `certcity.tsx:1103`) for `skillKit` (no December crosswalk). Desk-local pieces: `sayOf`, `evidenceOf`, `questionOf`, `hints`, `rules`, `practise`, page definitions, the blame mapping, the composed CI command line, the goal-label override, the custom guess and the **answer rotation** (`(need.pick + kindIndex) % 3`, section 4). `floorStory` needs no hover state (no stage 1 lamp preview). Stage 2's `onView` and `Choices` changes set `scene.preview` from the draft.
- **`lib/missions/packs/printworks.ts`.** Everything in section 4:
  - new routes, `correctRoute` (`hung` → `print`) and `replacedRoute` (auto-release → `project`, new-suite → `folders`)
  - `wrongFor` entries per offered route (delete the unoffered ones)
  - reworded consequences and concept notes; `day.routeCents.print = 12`
  - `copy.first` and `returning`, `guide.hand/setup/bigDay`, `day.brief` without "clean checkout"
  - `rules.kinds` labels in plain words; `fieldTerms`
  - the exam items in section 7; `content.proofPerDay = 3`
  - `needFor`: store `pick` on `Need`; `pkg` and `other` for new-suite ("tickets"/"labels"), with the card's file an existing proof test in `pkg`; plain names for the self-review pair ("the code that draws the sticker sheet", "the code that writes the order") beside the existing `a`/`b`; the `hung` variant B `seen` wording and its settings fact ("The shop's settings approve Edit without asking"); the auto-release `now` text
  - `replacedRoute` keeps `personal` for convention and release and `project` for paper, drift and self-review (those show as `Today:` notes in stage 2, section 5); keep their old consequence texts for the old-setup run
- **`lib/missions/file-shelf.ts`:**
  - `ShelfPlace` type and `places` (the six cells plus `riley-copy`, `dana-file` and `tests-folders`)
  - `reachOf(route)` replaces `compartments[].loads` for the new routes
  - `answersFor(need)` with the section 4 copy
  - `pageOf(kind)` and the page list for stage 2
  - corrected `when` and `detail` strings (section 2)
  - `stationOf` unchanged
- **`lib/scene/shelf-room.ts`:**
  - rename cell 6 to "CI JOB" / "ci/review.sh"; signs "EVENING CREW · FRESH COPY OF THE CODE" (`:47`)
  - the CLAUDE.local.md note on the day press and the "Dana's own file" note on the evening press (a small paper box and a canvas label each; dark at night with their press), and the tests-folder slip at the shelf's left end
  - the kiosk screen canvas
  - export `shelfPoint`; `focus`, `zoom: 1.5`
  - the preview glow (stage 2 only); the four people and their beats (section 3)
  - the builder signature `(kit, scene, room, residents)`, returning `MissionRoom`
- **`lib/scene/room-reactions.ts`** (`ShelfScene`, `:77`): add `preview`, `kiosk`, `current: { station; speaker } | null` and `handover: boolean` (Riley walking out).
- **`lib/scene/mission-rooms.ts` / `lib/scene/mission-interior.ts`.** Register `shelf: buildShelfRoom` in `missionRooms`, reading `state?.shelf`. Remove the direct `fileShelf` wiring (`mission-interior.ts:396-397`, its term in the `reactions` condition at `:399`, the `setRoomReaction` chain at `:481` and `update` at `:497`). That is how the room gets residents, `focus`, `zoom` and `drivesResidents`. Update the header comments that list "shelf" among the directly wired mechanics (`mission-rooms.ts:3`, `desks.ts:2`).
- **`scripts/check-shelf.cjs`.** Replace "one compartment per route" with "every route has a place". Add:
  - every (kind, variant, route) offered in stage 1 or stage 2 has a consequence
  - the right route is offered on every card
  - `replacedRoute` is in stage 2's set, or the kind has a `Today:` note
  - the right label is never strictly longest
  - **right-answer position**: after rotation, over `pick` 0..11 for every kind, no slot holds the right answer more than 50% of the time overall, and each kind uses at least two slots
  - **hints**: no hint shares a run of 4 or more consecutive words (lower-cased, punctuation stripped) with the right answer's label or detail
  - **CLAUDE.md balance**: the `project` route is offered on at most 5 of the 9 kinds and is right on at least one
  - the reach claims for `broad` (lights billing), `subdir` (no billing), `local` (day only, dark at night) and `copies` (day and evening, no CI)

  Keep the election assertions.
- **`lib/glossary/claude.ts`.** Amend `allowed-tools` (`:67`); add `--tools` ("Limits which built-in tools a Claude Code run has. MCP tools aren't affected."), "clean checkout" ("a fresh copy of the shared code, with nothing from anyone's own computer"), `CLAUDE.local.md`, "drift" ("how far the print sits from where it should") and "type-to-trim margin" ("the gap between the text and the paper's edge").
- **`lib/claude/orientations/batch-a.ts:14-21`.** Add terms `--tools`, `/context all`, "fresh copy".

### Shared kit: what's needed that doesn't exist

1. **`RoomChoices`: one label per place name.** Today each choice with a `place` renders its own label (`:104-107`). `new-suite`, `drift` and `self-review` have all three answers in one place, and `hung` two or three in the CI job, so labels would sit on top of each other. Group by `place.name`; light the label when any choice of that name is lit. When every answer shares one place, show that label once and open (it says where the fix acts; nothing to compare). Nothing on the night watch shares a place, so it is unaffected.

(The first draft's `onLit` prop is dropped: with no lamp preview in stage 1, nothing outside `RoomChoices` needs the hovered key.)

Nothing else. `TalkPlan` already takes `custom` (Fields/Choices), `sample`, `today`, `onView` and `focus`. `TalkDay` takes custom `guesses` and the desk computes `guess`. `resultNote` exists on `HandStory`.

### Risks

- **Touch has no hover.** Stage 1 no longer depends on hover: the reach is said on every result (`resultNote`) and shown by the lamps after the move. Stage 2's preview follows the selected option, so it works on touch too. Don't add a confirm step: the night watch removed it for good reason.
- **Marker crowding on the shelf.** Five of the seven places sit within 1.6 m on one wall, and the camera at 1440×900 must keep the box clear of the shelf. Check each kind's three labels at 1440×900 with the box at the bottom left (`inRoom: true`), as the night watch needed. Offset the top-row labels up and the bottom-row labels down; the riley-copy note is far from the wall.
- **Numbers change.** The new old-setup routes for `new-suite` and `auto-release` change the old setup's totals; re-measure before writing the headline and before checking the stage 3 guess bands. The sound shelf's spend must stay under $2.50 once `print` costs 12¢; it is $2.04 now, and it should stay the same.
- **Stored stage 2 rules.** A learner who already filed `hung → fresh` now has a wrong rule. That is acceptable: the run blames the CI job page. No migration is needed, because `rulesComplete` still holds.
- **Moving the room to the registry.** Moving it changes when `setRoomReaction` fires; check that the old panel (`?work=panel`) still drives the room the same way.
- **Guide vs docs on `allowed-tools`.** Guide 3.2 says skill `allowed-tools` restricts tools; the docs say it pre-approves. Don't write an item that hinges on it either way.

### Word-count targets (count everything visible, the top row included)

| Screen | Target | Notes |
|---|---|---|
| Briefing pages | ≤ 45 words each | three pages |
| Stage 1 work screen | ≤ 110 | speaker line ≤ 30, evidence ≤ 30 (label, headline, two facts), question ≤ 9, answers 3 × (label ≤ 9 + detail ≤ 9) |
| Stage 1 result | ≤ 90 | result text ≤ 30, "Reaches: …" ≤ 12, rule or why ≤ 25, Continue |
| End of day | ≤ 120 before the exam questions | |
| Stage 2 page | ≤ 120 | two `Choices` at three label-only options each, `Today:` notes and the sample count; split the page if over |
| Stage 2 run, done | ≤ 130 with issues | |
| Stage 3 before | ≤ 110 | Dana ≤ 35, goals, plan list, guess |
| Stage 3 end | ≤ 100 | headline, old line, goals, Dana |

No screen should scroll at 1440×900.

---

## 9. Revision after review (2026-11-29)

Every doc claim below was re-checked against the live pages: memory, headless, cli-reference, skills and best-practices on code.claude.com.

### Blocking problems: all fixed

| Problem | Fix | Where |
|---|---|---|
| The right answer was always listed first, and swapping 2 and 3 never moved it | Rotate by `(pick + kindIndex) % 3` across all three slots. `check-shelf.cjs` asserts no slot holds it over 50% of the time and that each kind uses at least two slots | §4 shared shape, §8 |
| "Put it in CLAUDE.md" was offered on 9 of 9 cards and right on 1, which teaches that it's a trap | Removed from paper (now a subdirectory CLAUDE.md), hung A (now timeout and permission prompts), self-review (now "ask for a harsher review") and drift (three criteria lines in one file; More details says the criteria may live in CLAUDE.md). Now offered on 5, right on 1, and each loss names what CLAUDE.md *is* for. `check-shelf` asserts the balance | §4 balance table, 4.1–4.6 |
| Hint 2 repeated the right answer's own words | Every hint 2 is rewritten as the principle, with no wording shared with the right label or detail. `check-shelf` asserts no shared run of 4+ words | §4.1–4.6, §8 |
| `fresh` on hung A/B answered a problem the card doesn't show | Gone from hung. Hung A: `timeout`, `noprompt`. Hung B: `allowlist` ("Pre-approve only Read, Grep and Glob"), with the evidence fact "The shop's settings approve Edit without asking", without which that answer would be right (headless, Auto-approve tools) | §4.6 |
| New-suite relied on a rule shaping a brand-new file's first Write (unverified) | The card is now an edit to an existing proof test in the new package. The consequence reads "loaded as soon as Claude opened ${test}" | §4.2 |

### Fact disputes: all accepted after checking

- `/memory` vs `/context all`: the docs' wording is adopted (§2 row; q-scope stem and explanation). The guide/docs divergence is noted, and no item hinges on it.
- `--tools` covers built-in tools only: the rule, concept note, examTerm, glossary and q-headless rationale now say "built-in".
- `--allowedTools` omission stops Edit only if nothing else approves it: stated on the hung B card and in §2.
- Path-scoped rule on a brand-new file: marked unverified in §2, and the card is changed to avoid it.
- `twice` rationale: now cites guide 4.6, not Q12.
- The other verified points (skill invocation table, `context: fork`, `--disallowedTools`, `structured_output`, CLAUDE.local.md wording) were already in the brief and are kept.

### Improvements adopted

- Drift: the limit is out of Noel's line. "Hold anything over 2 mm" is a distractor, and it fails for real on the sticker and banner components (consequences per component). Stage 2's hint 4 no longer points at 2 mm.
- Paper: "A CLAUDE.md in each package's tests folder" (guide Q6 D; brings in directory-level CLAUDE.md).
- Convention: the status-quo `personal` answer is replaced with "Copied into each person's own file" (`q-scope` b).
- Preference: Riley's line no longer echoes the right detail, and "Theo" is gone. The "other projects" fact moved to More details.
- Auto-release: two parallel frontmatter answers ("Turn off Claude's own use of it" / "Turn off the /release-proofs command"). The question no longer mirrors the right label.
- Hover preview: the lamps stay dark until the pick in stage 1. Only the place label lights. The preview moves to stage 2. This also drops the `onLit` kit change.
- Briefing: Riley's laptop runs the day press, and Dana's crew has its own computer, so no crew shares one laptop.
- Plain glosses for drift, type-to-trim margin, renderer/formatter (now "the code that draws…/writes the order"), `--resume $AUTHOR_SESSION`.
- Stage 3 guess: now "which part of the old setup sends most proofs to the bin". The learner can get it wrong.
- Stage 2 word count: options show labels only. The estimate is 85–100 words per page, with a split if a page measures over 120.
- Exam concept tags: q-prior → `hung`, q-fork → `auto-release`.
- Release `personal` answer: now Riley's own Skill in `~/.claude/skills/` (guide 3.2, Q4 B). `@import` moves to the q-skill rewrite.
- Auto-release `project` consequence: "It held most days; on Thursday's rush Claude started it anyway" (best practices: no guarantee).
- `--bare`: the kiosk command never shows it, and the CI More details carry the docs' caveat.

### Rejected critique (or taken only in part)

- **Hung A: "Pipe the prompt in on stdin"** is not used. The docs don't say what piping into an interactive `claude` without `-p` does, so its consequence would be unverified. `noprompt` (`--permission-mode dontAsk`) is used instead. It is a real misconception (that the wait is a permission prompt), and the docs support its consequence: `claude "query"` starts an interactive session.
- **Preference status quo stays right.** Riley's line already lives in his own file, and leaving it there is the right answer. That is the both-directions pair the room is built on (§1), so it is kept. The risk the critic named on `convention` (a status-quo answer that is plainly wrong) is removed there. A single card where the status quo is right doesn't create a pattern.
- **Drift fact still states the press rule.** The learner needs the spec's limit to judge, so the second fact keeps "drift up to half the text-to-edge gap". The right label echoes it in part ("each spec's own limit"). The decision is no longer number-matching, because the tempting `fixed` answer matches the poster card's number exactly and only fails on other components.


---

## 10. Conversion notes (2026-11-29, conversion session)

What was built differs from the brief in these places, and why:
- **Seven homes, not twenty routes.** `scripts/check-missions.cjs` allows 3 to 7 pack routes, so `pack.routes` lists seven homes (`project`, `personal`, `rule`, `skill`, `criteria`, `fresh` and the new `print`). The other answers (`local`, `copies`, `subdir`, `folders`, `broad`, `hidden`, `confidence`, `fixed`, `timeout`, `noprompt`, `allowlist`, `strict`, `twice`, plus the old-setup answers `notes`, `vague`, `resume`) are routes the pack judges (`Route = Home | Variant`) but doesn't list. Every home has a consequence on every kind (a generic "it never touched the problem" one where it isn't offered), as the kit's checks require.
- **Stage 2 saves its answers whole** under `certcity.shift.v1.printworks-files` (as the night watch does); the mission's rules keep only the seven homes (`homeRules`, which never saves a wrong answer as the right home). A learner from before the conversion keeps their saved homes: election week stays open on them, and stage 2 asks again only for a line whose saved home isn't one of its answers.
- **Three old-setup answers were added** so the old run says what the old shop did: release `notes` (Riley's notes folder; `personal` now means his own Skill), drift `vague` ("Flag any misaligned proofs") and self-review `resume`. Measured: the sound files hold election week at 30/30, 32 of 50 minutes, $2.04; the old setup gets 2 of 30 right, reprints 18 (release 8, whose-file 4, paper 3, CI 3) and costs 157 minutes.
- **Exam items are new scenarios** (a mobile-app team, a data team, a game studio, a payments service…), not the print shop: the pilot's lesson that exam items must transfer overrides §7's copy for q-scope and the plan items. q-prior and q-fork are as written, except q-fork a, reworded to clear a 13-word overlap with `lib/claude/assessment/recovery-architect.ts`. Keys `c a b d a c c b a d c b a d`; the key is never strictly the longest.
- **Surface cues broken in copy:** three voices per kind (one only says what's happening, one announces the right fix, one a wrong one) and two wordings per answer. No surface rule (position, length, echo of the line, "shop"/"CLAUDE.md" in the label) scores over 49% overall or 70% on any kind.
- **Explainers** (`people.why`): Lee for the naming rule and the paper rule, Dana for Riley's preference, Riley for the release Skill, Noel for the CI review. No note, rule or miss note names its own explainer (`check-shelf.cjs` asserts it).
- **Orientation terms not added.** `check-orientation.cjs` audits a term only where it appears in the pathway mission's own text (lab, casework, experience), where `--tools` and `/context all` don't occur, so adding them would fail the check.

## 11. Browser pass (2026-11-29, 1440×900 and phone)

Played stage 1 (two real days and practice days: every kind, wrong answers, both hints), every stage 2 page and a run with a wrong drift limit, stage 3 to the end, and the day's exam questions. Fixed:
- **The room's own props were invisible.** The shelf's face sat in the plane of its frame and flickered into it (z-fighting); the kiosk screen (5 mm proud) and the press notes never showed. The face, slip and screen now stand 5–13 cm proud. The press notes were also hidden under each press's feed tray from the room camera: they now stand on a clip above the tray (`notesY`/`notesZ`), and the answer labels point at them.
- **The kiosk reads from across the room:** its screen fills red, green or amber by the run's tone with the status in large type; `watch` says "its screen turns green or red".
- **CI cards frame the shelf's CI cell and the kiosk together** (new focus `ci-card`); before, the kiosk Noel works at was off to the side.
- **Election week's first screen scrolled** (201 words; the guess buttons sat below the fold). Your files are listed in two or three words each (`shortLabel`), Dana's line is shorter, and the stake goal reads "No proof reprinted". Now 162 words, no scroll.
- **Stage 1 with both hints open scrolled** on three kinds. File names moved from the evidence headline into its label (the quote stays large), a few answer details and the paper hint 2 were shortened. Every kind now fits with both hints open.
- Shorter `examTerm`s (the result's "here:" line), the CI page's self-review labels and today note, and backticks removed from exam rationales (the kit shows rationales as plain text).

Still over the §8 word targets (the kit's own chrome counted): stage 1 work screens 113–136, results 105–136, stage 2 pages 107–135, stage 3 before 162, end 126.

## 12. Revision after two cold critiques (2026-12-06)

- **Voices no longer give the answer away.** Each kind has three speakers: voice 0 describes, voice 1 proposes a tempting wrong fix, voice 2 gives the motive without the key nouns. "I'd", "I'll" and reported speech appear on both right and wrong lines. When Noel or Lee proposed the miss and then explains it, the miss note starts by owning it (`owned()`).
- **Counter-variants are twists.** `check-missions` asserts one right route per kind, so a card can't swap its right home. Instead a twist looks like one kind and is judged as another (`twistKind`, `twistsOf`, `twistFor`): ten twists, e.g. an `@~/` import (convention), a label-only naming line (paper), Riley's stock note and house style (convention, not personal or Skill), millimetres everywhere (convention, not paper), barcode paths (whole package), `context: fork`, categorical criteria, `--json-schema`, and a cross-file pass. They appear from day 2 on about 35% of cards, only for unlocked kinds, and never change a returning pick's kind. Their wrong answers use variant routes (`import`, `byname`, `manual`, `limit`, `addp`, `perfile`) with their own consequences and miss notes.
- **Evidence shows facts, not rules.** `evidenceOf` moved to `file-shelf.ts`. It no longer quotes the rule that decides the card (drift shows the spec's margin, not "half the gap"; paper shows what Claude was about to do).
- **Surface cues measured and broken.** `check-shelf.cjs` now plays 228 cards (12 per kind, 12 per twist). It fails if any simple rule finds the right answer on more than 70% of a kind's cards (85% for a single twist). The rules are longest or shortest label, most or fewest words shared with the speaker, and most or fewest shared with the evidence. The strongest rule now scores 75%, on the shortest label for a single twist. The right answer sits 76/76/76 across the three places.
- **Room:** the kiosk's screen faces the room camera (yaw .78, the renderer's mission angle; it read edge-on before). Noel works beside the kiosk, not in front of it. Press signs name the crew and the copy. The lamp where the latest fix reached flares.
- **Stage 1 and 2 copy:** a tests-folder CLAUDE.md now also reaches billing's tests folder (the reach and the lamps agree). The CI page's line names who's at the kiosk and that the shop's settings approve Edit. On a CI card the result line reads the kiosk status, and stage 2 shows each job's event line while playing. Rows for kinds missed in the latest shift start blank (recheck).
- **Exam bridge:** removed q-transfer, q-headless and q-independent. Added second-tier `printworks-q-x-*` items (hang, fixtures, context, plus the renamed manual and prior), which sort after each kind's first question.

## Shared edits

Applied in place (this mission's entries only):
- `lib/claude/mission-experiences.ts` (`printworks-rules`): arrival and Riley's opening say "fresh copy of the shop's code" instead of "clean checkout".
- `lib/glossary/claude.ts`: `claude -p` gains the form "print mode"; new entries `--tools`, `/context all` and `/memory`. `lib/glossary/claude-lessons.ts` regenerated with `node scripts/build-glossary-lessons.cjs`.

2026-12-06: no shared file needed changing for this revision. Requests for the kit (`lib/missions/kit.ts`, `components/missions/*`), which I did not edit:
- **TalkHand shows the exam-skill tag before the pick.** That names the kind and gives the card away. I hide it locally with `.desk[data-dock="talk"] :global([data-world-work]) :global([class*="askSkill"])` in `file-shelf-desk.module.css`, the same workaround breaker-panel-desk uses. The kit should offer a switch that shows the skill only after the move.
- **DayRecap's "What today taught" counts card picks only.** Exam answers given the same day don't count.
- **JobPeek's "Hear the briefing" label** should read "Hear the briefing again" once the briefing has been heard.
- **The Progress card says "1 of 4" without a unit** and has no link to the next mission.
- **`proofFor` picks by priority, then id.** It should pick one question per concept, so a kind with two items can't take two of the three slots. I work around this with id tiers (`printworks-q-x-`).
- **`check-missions` allows one right route per kind.** Real counter-variants, where the same kind has a different home, would need the check to accept a per-item route.
- **On phones, evidence rows stack label over value only at the kit's breakpoint.** Long file paths wrap mid-word.
