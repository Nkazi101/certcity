# Conversion brief: reference-project ("Set up a shared reference desk")

Mission `library-desk`, track associate-foundations (CCAO-F), shape `freshchat`. Desk `components/fresh-chat-desk.tsx`, logic `lib/missions/reference-project.ts`, pack `lib/missions/packs/reference-project.ts`, room `lib/scene/freshchat-room.ts` (registered as `freshchat` in `lib/scene/mission-rooms.ts:94`). Local URL: `/?pathway=associate-foundations&mission=library-desk`.

Written 2026-11-29, revised the same day after a critic's review (see §9), from a read of the pack, desk, logic, room, the shared kit (`components/missions/*`), the reference desks (night-watch, catalog, handover-binder), `research/mission-map.md` and the December 7 CCAO-F exam guide (text pulled from the PDF with pypdf). Nothing was run in the browser. The day numbers in §6 come from running the pack's own `playProject` in Node on the sound and old setups (the same code as `scripts/check-reference-project.cjs`, which passes today: "31/40 min, 115/125¢ … the old way fails with 4 stale answers and 6 records in chats · all 11 single changes to the Project fail"). The revision removes the cents (§6): Monday's only limit is the service desk's 40 minutes. Measured on today's code, no single change to the Project passes Monday on minutes and fails only on spend, so dropping spend loses no failure.

---

## 1. Value verdict: **ok** (strong after conversion, but one lesson is factually wrong today)

### What it trains

The pack's codes are the July guide's. The December 7 guide keeps the same Domain 5 shape, and its Sample 2 is this mission's retired-FAQ lesson almost word for word: a Project cites a retired pricing schedule, the instructions are unchanged, and the fix is to replace the retired document in knowledge. It also adds one layer this mission lacks: "delete the memories that reference the other client".

| Pack code (July guide) | July name | December 7 code | December name (`lib/claude/december-blueprints.ts:21-22`) | December guide wording (PDF) | Kinds that train it |
|---|---|---|---|---|---|
| 3.1 | Choose Claude features | **3.1** | Choose Claude capabilities | "chat, Projects, Artifacts … connectors, and memory, and selecting the combination" | `one-chat` |
| 5.1 | Set up Projects and their knowledge | **5.1** | Configure a Project | "choosing among instruction, knowledge source, and Skill for each requirement" | `old-chat-rule`, `glossary`, **`new-revision` (retag from 5.4)** |
| 5.2 | Manage files and connectors | **5.2** | Manage knowledge and connectors | "connecting sources such as Google Drive … upload-versus-connector trade-offs" | `connect-drive`, `restricted-file` |
| 5.3 | Set reusable instructions | **5.3** | Design persistent instructions | "anticipating the use cases and constraints that keep outputs uniform" | `refer-rule`, `guess-rule` (`cite-rule` folds into `old-chat-rule`, see 4 below) |
| 5.4 | Keep configurations and knowledge current | **5.4** | Diagnose configuration degradation | "instructions, knowledge freshness, Skill versions, and accumulated memory, to attribute the degradation to the responsible layer" | `retired-rev`, **`patron-memory` (new kind)** |
| 3.4 (new to this pack) | Manage context and memory | **3.3** | Manage context and memory | "maintaining memory quality through review, edits, deletions, and incognito chats" | stage 2's memory page; exam item q-memory |
| 6.2 (new to this pack) | Handle sensitive information | **6.2** | Protect data in practice | "memory and incognito controls, consistent with organizational policy" | `patron-memory` (the rule after it), `restricted-file`; exam item q-records |

Crosswalk for `SkillCopy.december`: `{ "3.1": "3.1", "3.4": "3.3", "5.1": "5.1", "5.2": "5.2", "5.3": "5.3", "5.4": "5.4", "6.2": "6.2" }`. Add `"3.4"` and `"6.2"` to `pack.objectives`.

`patron-memory` is tagged 5.4, not 3.3. Its job is Sample 2's key C: "delete the memories that reference the other client", explained in the guide as "the signature of memory accumulated across workstreams" under Domain 5. The 3.3 skill (keeping memory healthy by review and deletion) is carried by stage 2's memory page and by q-memory.

**Skills (December 5.1 names "instruction, knowledge source, and Skill").** This mission covers Skills in the exam bridge only (a Skill distractor on q-contact, §7), not as a stage 1 kind. In claude.ai, Skills live under Customize > Skills at the account level, and Team owners provision them for the organization ([SK]). The help pages say nothing about attaching a Skill to a Project. The exam's own phrase ("the proposal-formatting Skill attached to the Project", Sample 2) is unverified against the product docs. Putting a Skill slot in the binder would teach a placement the docs don't support. See §9.

The study guide (`lib/claude/curriculum/city-guide.ts:14`) places December 3.1, 3.3, 5.1 and 5.2 at this mission. It places 5.3 and 5.4 at `library-activity-kit`, which trains neither (the activity-kit brief flags the same problem). After this conversion, this mission trains all six, plus part of 6.2. **Flag to the placement owner:** move 5.3 and 5.4 here. Don't change it blind.

### What a learner gets that a practice question does not
- **Where a thing lives decides who has it.** The station screen opens on "New chat. Nothing in it yet." and fills from the binder. A rule left in Dana's old chat is visibly absent from Omar's screen. That gives the placement rule (rules in instructions, documents in knowledge) a picture: the binder's brass strips and tabs, and the reply that has, or lacks, the contact line.
- **A wrong copy is still a copy.** Rev 5 sits on the binder as an amber tab beside rev 6's teal one, and the station says "48 hours" with `[Program FAQ · rev 5]` under it. The learner sees why "add a rule: use the newest FAQ" doesn't fix it while the old file is still there to quote.
- **Access is the account, not the request.** The cable through the CIRCULATION grate and the red alarm make "the answer was right, but its sources included a borrowing record" concrete. That is the exam's D5 distractor class: right control, wrong property. The tempting wrong answer is the real one: the broad login plus a rule saying "programs only". The room shows the rule on the card and the cable still reaching the grate.
- **The value has to be seen on every item.** What a practice question can't give is the station screen opening on "New chat. Nothing in it yet." and then filling only from what the Project holds, so a missing rule, a stale file or a remembered patron is visible on the screen. §4 requires this beat on every stage 1 result, right answers included, with the camera on the testing station. Without it, the work screen is a three-option item with a 3D backdrop.

### What is missing or weak (and the change for each)
1. **Wrong fact at the heart of `connect-drive`.** The right answer, "Connector: program folder only" (`reference-project.ts:61`, `:106`; proof `q-connector` c), is not how connectors work. A connector "has no setting for which pages, folders, or projects Claude can reach inside a tool. The connector's reach is whatever the connected account can access" ([T]). In claude.ai, "Claude inherits each person's permissions from the connected service" ([C]). Connectors are also turned on per person and per chat, not attached to a Project ([C]). *Change:* the drive is reached through an **account**. Each librarian's own Google account can open Public Programs but not circulation. The desk's shared login can open every folder. Right answer: "Each librarian connects her own account" (§4.4). The room's cable stays, rerouted from the stations rather than from the binder (§3).
2. **The briefing contradicts the lesson.** "Last week a new chat quoted a rule that only lived in one librarian's old conversation" (`:585`, `:635`; proof `q-one-chat` stem). If a new chat can't see another person's old chat, it can't quote from it. The intended story is that a new chat *left the rule out*. *Change:* the copy in §8.
3. **"A new chat knows only what the Project gives it" leaves out memory** (`:71`, `:585`, `:637`, desk header). Each Project has its own memory, and a chat in it also uses account memory unless "Use account memory" is off ([M], [MP]). This is where the December guide moved: 5.1 "scoped memory", 5.4 "accumulated memory", 3.3 "memory quality through review, edits, deletions", 6.2 "memory and incognito controls". *Change:* add the kind `patron-memory` (§4.3), add a memory page to stage 2 (§5), and reword the rule to "A new chat in the Project starts from the Project: its rules, its files and what its memory kept." The remembered detail comes from an ordinary reference chat (a patron's name and her twins' story-time booking), never from account data, so it doesn't contradict `restricted-file`.
4. **Three kinds teach one decision.** `old-chat-rule`, `cite-rule` and `refer-rule` all answer "instructions", and `cite-rule`'s card ("Only Reese's chats say where an answer came from") is `old-chat-rule` with another clip. *Change:* fold `cite-rule` into `old-chat-rule` as its odd-pick variant (the rule is the cite clip, not the contact clip). The cite clip stays on the stage 2 card and stays tested. The freed slot goes to `patron-memory`. That stays at 10 kinds.
5. **`new-revision` is tagged 5.4, which becomes "Diagnose configuration degradation".** A new file arriving isn't degradation. It is placement (December 5.1). *Change:* `objective: "5.1"` on its concept note and on `q-revision`.
6. **Seven to nine targets on every item** (`targetsFor`, `reference-project.ts:41-43` in the logic file; `ProjectMap`). The learner is offered "Connector: the whole drive" on the monthly glossary. *Change:* four questions, three answers each (§4).
7. **"Could we all just use one long chat?"** (`:359`). Chats belong to one account, so four librarians can't work in one chat. Whether a shared chat link can be continued by others is unverified. *Change:* the request is Lena's own long chat for all her patrons (both variants).
8. **Exam questions are short and their answer key is two letters.** Median stem 42.5 words, mean option 16.2 words. The key is b ×6 and c ×4, never a or d. Two items carry the wrong connector fact. See §7.
9. **"Retire" and "active knowledge" sound like product features.** In claude.ai you remove the file ([R]: "Add and remove content at any time"). *Change:* "Take it out of knowledge" everywhere. The exam guide's own word is "Replace the retired pricing document".
10. **Stage 3 charges cents per patron and per route** (`:615-619`: `personCents: 3`, `routeCents` connector 2 / whole-drive 5, "the morning's Claude budget is $1.25"). This is a claude.ai mission, and a library on a Team plan pays per seat. Usage limits are per member and can't be shared, and usage credits are something an admin turns on, not a per-chat price ([TP]). Saying a right answer in a new chat costs 3 cents plants a false model of the product. *Change:* drop spend from this desk (§6). The only limit is the service desk's 40 minutes.
11. **Question A could be answered from the format.** A quoted sentence went to "rule" and a file name went to "file" every time, so a learner could match PDF to file without thinking. *Change:* two kinds arrive in the misleading format (§4.1). The exceptions rule arrives as a page of staff notes, and on odd picks the FAQ change arrives as a line pasted into a chat. The deciding fact becomes "Changes when", not "What it is".
12. **Who types into the chat was never said.** The replies are written to patrons, but the briefing says the librarians work "in our own chats". *Change:* briefing page 1 says it: "A patron asks; one of us types the question into a new chat and reads the answer out" (§8).

---

## 2. Fact check

Sources fetched 2026-11-29:
- [P] https://support.claude.com/en/articles/9517075-what-are-projects
- [MP] https://support.claude.com/en/articles/9519177-how-can-i-create-and-manage-projects
- [M] https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context
- [R] https://support.claude.com/en/articles/11473015-retrieval-augmented-generation-rag-for-projects
- [G] https://support.claude.com/en/articles/10166901-use-google-workspace-connectors
- [C] https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities
- [T] https://claude.com/docs/claude-tag/admins/add-connections ("Limit access to specific resources"; written for Claude Tag, but it states the general connector rule and matches [C])
- [I] https://support.claude.com/en/articles/10185728-understanding-claude-s-personalization-features (fetched in the revision: the account-level setting is "Instructions" under Settings > Your Claude, "Instructions for Claude" in the older layout; it applies "to all of your conversations"; Project instructions "only apply to chats within that project")
- [SK] https://support.claude.com/en/articles/12512180-using-skills-in-claude-ai (Customize > Skills; account and organization level; no mention of Projects)
- [TP] https://support.claude.com/en/articles/9266767-what-is-the-team-plan (per-seat price; usage limits "per-member, rather than applied to the team as a whole"; "can't be transferred or shared between team members"; admins can enable usage credits)
- [EG] CCAO-F exam guide, Dec 7: https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946609/Claude_Certified_Associate_-_Foundations_Exam_Guide_Updated_Dec_7.pdf

Line numbers are for `lib/missions/packs/reference-project.ts` unless another file is named.

| # | Claim | Where | Verdict | Source | Corrected wording |
|---|---|---|---|---|---|
| 1 | Instructions = "Standing rules every new chat in the Project follows" | `:59` | **Correct.** "Claude applies these to all chats in the project." | [MP] | none |
| 2 | Knowledge = "Files every new chat in the Project can read and cite" | `:60` | **Mostly correct.** Knowledge is "shared across all chats in the project". Whether a chat names its source depends on the instruction to cite; there's no citation feature for knowledge. | [P] | "Files every new chat in the Project can read" |
| 3 | "Connector: program folder only · Live access to the Public Programs folder and nothing else on the drive" | `:61`; logic `scopes` `reference-project.ts:31`; note `:106`; proof `q-connector` c `:420` | **Wrong.** No folder-level setting exists ([G] and [C] describe none). Reach = what the connected account can open: "Claude inherits each person's permissions from the connected service" ([C]); "Claude can only open and change files your Google account has access to" ([G]). Narrow it by narrowing the account. One true limit exists: "Owners on Team and Enterprise plans can limit which actions a connected service can take across your organization" ([C]). That limits actions, not folders, so never write "nothing can narrow a connector". | [T], [C], [G] | Label "Drive, through each librarian's own account"; hint "Each librarian turns on the Drive connector with her own Google account, which opens Public Programs and not circulation." |
| 4 | "Connector: the whole drive · One connection to the shared drive, every folder on it" | `:62`; logic `:32` | **Imprecise.** True only for an account that can open every folder. | [C] | Label "The desk login, with a rule: programs only" (§4.4); detail in More details: "The desk login, shared by all four of us, opens every folder, circulation too." |
| 5 | "Retire from knowledge · Take a file out of active knowledge" | `:63`, `:101`; `rules.kinds` `:603` | **Not product terms.** Removing a file is real. | [R]; [EG] Sample 2 "Replace the retired … document" | "Take it out of knowledge · Remove the file from the Project, then ask again in a new chat" |
| 6 | "A new chat can't see anyone's old conversations" | note `:71` | **Overgeneralized.** Your own new chats can draw on your past chats through memory and chat search (search inside a Project is limited to that Project). What is true: "Context is not shared across chats within a project unless the information is added into the project knowledge base." | [M], [MP] | "A rule said in one chat stays in that chat. Another librarian's new chat never sees it, and Project instructions reach every new chat." |
| 7 | "search can't tell them apart" | note `:101`; `knowledgePaper` `:536` | **Wrong mechanism.** A small knowledge set is read in context. Search (RAG) turns on only near the context limit. The docs are silent on conflicting files. | [R] | "With rev 5 and rev 6 both in knowledge, a new chat has two answers to choose from, and some chats used the old one." |
| 8 | "Program files change, so a connector beats a copy" | `:106` | **Correct.** Upload is a snapshot; a connector reads the current version. [G]: "The Google Drive connector is only available when adding to Files in private projects. This option will be disabled for shared projects." So this shared Project can't add Drive files to its knowledge. | repo lesson 5.2 table; [G] | Keep, and add (More details, cite [G]): "This Project is shared, so Drive files can't be added to its knowledge; each chat reads the drive through a connector." |
| 9 | Circulation records stay out of knowledge and out of a connector's reach | `:111` | **Correct.** Also, in a shared Project, members with "Can view" "can see project contents, knowledge, and instructions". | [P], [C] | Add to the consequence: "Anyone in the Project can open its knowledge." |
| 10 | "A file attached to one chat stays in that chat" | `:116` | **Correct** (see #6). | [MP] | none |
| 11 | "Today's chat knew ALK but couldn't cite it" | `:266` | **Unverified mechanism.** | none | "…knew ALK, but had no file to name as its source, and next month's glossary won't replace that copy." |
| 12 | A rule saved as a knowledge file is "read as background, not a rule" | `:248`, `:252-253` | **Unverified as a rule.** Plausible as what happened this time. | none | Keep, phrased as an event ("this time it read…"), never as a law. |
| 13 | The whole drive puts a borrowing record in the chat's sources | `:278`, `:283` | **Correct** given an account that can open circulation. | [C] | "…through the desk login, which opens every folder…" |
| 14 | Records in knowledge get read out to a patron nobody identified | `:282` | **Correct risk.** | [P] | see §4.4 |
| 15 | "Could we all just use one long chat?" | `:359` | **Not possible as stated.** A chat belongs to one account. | [MP] (chats vs shared Project); shared continuation **unverified** | "Can I keep one long chat for all my patrons, with the FAQ attached?" |
| 16 | "Last week a new chat quoted a rule that only lived in one librarian's old conversation" | `:585`, `:635`; `q-one-chat` stem `:379` | **Wrong (self-contradictory).** | [MP] | "Last week a new chat left out a rule that only lived in one librarian's old chat." |
| 17 | "A new chat knows only what the Project gives it" | `:585`, `:637`; desk header `fresh-chat-desk.tsx:3-4` | **Incomplete.** A Project chat also uses the Project's memory, and account memory unless "Use account memory" is off. | [M], [MP] | "A new chat in the Project starts from the Project: its rules, its files and what its memory kept. Nothing from anyone else's chats." |
| 18 | Four librarians share one Project | throughout | **Correct** on Team and Enterprise ("Can view" / "Can edit"). | [P] | In More details only: "The library's Team plan lets the four of us share one Project." |
| 19 | (New) Deleting a chat doesn't remove what memory took from it | §4.3 | **Correct for current memory only.** [M]: deleting a chat leaves the "memory entries generated from it". But "A small number of Team and Enterprise organizations still use the legacy memory from chats experience", where "Deleted conversations are removed from memory synthesis". The library is on a Team plan. | [M] | Word it as current behaviour: "memories made from a chat stay until someone deletes them". State in the `delete-chats` result that the library uses current memory. Never make an exam key turn on it (q-memory doesn't, §7). |
| 20 | (New) Each Project has its own memory; memory can be off for one chat if set before the first message | §4.3, §5 | **Correct.** "You need to turn memory off before you send the first message." "A chat started with memory off in a project doesn't use your memory or the project's memory." "nothing from the chat is saved to memory." | [M] | Plain words: "memory off before the first message: the chat doesn't use or add to memory". |
| 20a | (New) A memory-off chat "keeps nothing from earlier patrons" | §5 (first draft) | **Says too much.** Chat search is a separate setting ("Search and reference chats"), and a memory-off chat "stays in your chat history and Claude can still find it when searching past chats". The docs don't say whether a memory-off chat can itself search past chats. | [M] | "Doesn't use or add to memory." Never "keeps nothing". The mission doesn't model chat search. |
| 20b | (New) Team members turn their own memory on or off; owners decide whether it's available | §5 | **Correct.** "Members of Team and Enterprise plans can turn memory on or off for themselves unless it's turned off for their organization." "Owners can't turn memory on for individual users." | [M] | Stage 2 uses the per-chat switch, which is the narrowest mechanism. |
| 20c | (New) You can review and delete memories | §4.3 | **Correct.** Settings > Your Claude > Manage next to "Your memory"; entries listed under Topics "where you can edit or delete"; you can also ask Claude to forget something. Whether Topics are listed per Project is unverified. | [M] | Say "delete what memory kept about her"; name no menu path in the mission. |
| 21 | (New) Project memory is shared with the other Project members | n/a | **Unverified.** [M] is silent. | [M] | Never claim it. Memory stays "Omar's chats in the Project". |
| 22 | (New) Each person connects their own Drive account; on Team the Owner enables the connector first | §4.4 | **Correct.** | [C], [G] | none |
| 22a | (New) Stage 3 cost per patron and per route (`personCents: 3`, `routeCents`, "$1.25 Claude budget") | `:615-619`, `:665` | **Wrong model of the product.** Team is priced per seat; usage limits are "per-member, rather than applied to the team as a whole" and "can't be transferred or shared between team members"; admins can enable usage credits after members reach their limits. Nothing supports a per-chat or per-connector-read price. | [TP] | Drop spend from this desk (§6). |
| 22b | (New) Skills attach to a Project | §1, §7 | **Unverified.** [SK] places Skills under Customize > Skills, per account, and owner-provisioned for the organization. Projects aren't mentioned. Only the exam guide says a Skill is "attached to the Project". | [SK], [EG] | Use Skill only as an exam distractor whose reason doesn't depend on where Skills attach (§7). |
| 23 | Proof `q-workspace` d / `q-one-chat` d / `q-glossary` d / `q-contact` d: account memory as a distractor | `:373`, `:385`, `:397`, `:409` | **Acceptable.** Memory is per person, and shared reference doesn't belong there. "memory is for personal context" matches the repo lesson's capability table. | [M] | Rationale: "Memory builds from each person's own chats, so four librarians get four unreviewed versions." Use it in at most two items. |
| 24 | `q-connector` correct option "Scope the connector to the Public Programs folder" | `:420` | **Wrong** (see #3). | [T], [C] | Replace (§7, exemplar A). |
| 25 | `q-records` c rationale "Connected or uploaded, the records become reachable from every chat in the Project" | `:432` | **Imprecise.** A connector isn't part of a Project; reach follows the account. | [C] | "Through a login that can open circulation, any chat using it can read the records." |
| 26 | `q-durable` c "Put the rules in the glossary file's name" | `:444` | Not wrong, but a **silly distractor**. | none | Replace with "Have each librarian add the rules to the Instructions setting under Settings > Your Claude, so they apply to every chat she opens." Rationale: per-person, four copies, nobody reviews them. [I] |
| 27 | `q-retire` a rationale "a file name is a weak signal compared with the content Claude retrieves"; stem "custom instructions" | `:464-466` | **Partly contradicted.** RAG docs recommend clear, descriptive filenames to help retrieval. "Custom instructions" is not the Project term. | [R] | Rationale: "A clearer name can help Claude find a file, but both schedules stay in knowledge and either can still be used." Stem: "the Project instructions already say…" |
| 28 | `q-retire` / `q-revision` / `q-infer` / `q-glossary` / `q-contact` / `q-durable` / `q-records` core keys | `:361-480` | **Correct** (placement, removing superseded files, no invented policy, restricted data out). | [MP], [R], [EG] | none |
| 29 | Glossary "Connectors: Links that let Claude reach your other apps and data…" | `lib/glossary/claude.ts:58` | **Correct but incomplete for this mission.** | [C] | Append "It reaches only what the connected account can open." Add a "Project memory" entry: "What a Project remembers from its chats. Each Project has its own. Deleting a chat doesn't delete what memory took from it." |
| 30 | Orientation terms "corpus", "retrieval", "active knowledge", "knowledge base", "acceptance cases" | `lib/claude/orientations/batch-c.ts:12-14` | **Off-mission or obsolete** after the conversion. | none | Drop them. Add "Project memory", "Google Drive", "shared login". |

Corrections that change a right answer: #3/#24 (connector). Corrections that change copy: #5, #6, #7, #11, #15, #16, #17, #19, #20a, #22a, #25, #26, #27. Also fix `q-contact`'s explanation, "A new chat can't see anyone's old conversations" (`:412`, the overgeneralization in #6). Everything else is correct.

---

## 3. What the room shows and must keep

**Its way of answering.** It is way 3 in the mission map, a place: each answer acts on a physical part of the reading room. The places are the binder's brass strips (instructions), its coloured tabs (knowledge), the PUBLIC PROGRAMS drawer, the CIRCULATION grate, and a station's screen. Use `RoomChoices`: the answers live in the box, a label sits on the place each answer would act, and a flag marks the station whose new chat tests it ("Omar's station tests it"). Nothing is shown twice. Every answer has a place, so pin against no pin never singles one out: "Keep it out of the Project" acts on a new wire tray beside the lectern, signed "NOT IN THE PROJECT". Stage 2 is also way 5: two settings are sets (the instructions card and the knowledge shelf). They stay boards (`Toggles`), one per page.

**What the room carries of the lesson (keep all of it):**
- The three beats on a station screen: "New chat. Nothing in it yet." → "Loading from the Project…" with the spark flying binder → station → the patron bubble, the reply and its `[source]` line, with the lamp green or red. **This is the result screen, on every stage 1 item, right answers included** (the per-kind table in §4 says what the screen shows). In layout A the box shows the outcome. The camera must come in on the testing station during the result (`focus`), so the simulation is seen, not just told. This beat is the mission's case against a practice question; cutting it for speed on right answers is not allowed.
- The binder: one brass strip per rule, one tab per file (rev 5 amber, rev 6 teal, circulation purple). Tabs never say whether a file should be there (`freshchat-room.ts:48`).
- The grate turning red and the alarm light when anything from circulation reaches a chat.
- "ONE LONG CHAT" with earlier patrons' rows on the screen for the long-chat mode.

**What must change in the room:**
1. **The cable no longer plugs into the binder.** A connector belongs to a person and a chat, not to the Project ([C]). Reroute `main` (`freshchat-room.ts:184`) as a floor conduit under the four stations, z ≈ −1.95, from x = −1.7 to the junction at (5.65, low, −0.9). Give each station a short riser from desk to floor. "Own account" lights the risers and the PUBLIC PROGRAMS branch teal. "Desk login" lights one amber cable from a new plate on station 1's desk, "DESK LOGIN", into both drawers. Screens print reach as "⇄ Drive · Lena's account" or "⇄ Drive · desk login" (`drawScreen`, `:234`).
2. **Memory has a place.** Add a small index-card box at each station (`[x + .45, floor + .82, stationZ + .12]`, sign "MEMORY"). `FreshchatScene.memory: readonly number[]` sets the cards per station; all four boxes hold a few plain cards at all times, so no box stands out. **On arrival nothing marks the memory box** (the learner must find the layer, December 5.4). `memoryFlag?: number` is set only in the result: one red card rises at the station whose memory held another patron's details, and the station screen shows where the reply came from ("from memory"). "Delete what it remembers" then flicks the red card into a small bin; "Delete the old chats" blanks the station's long-chat rows and leaves the red card standing (the lesson, seen); the rule answer lays a strip and leaves the red card standing.
3. **A service desk.** Add a counter at about (−3.4, floor, −0.6) with a sign "SERVICE DESK". The day's only limit is service-desk minutes; this is where a wrong answer sends the patron, and where the right referral answers send exceptions and account questions (stage 3's surprise, §6).
3a. **A "NOT IN THE PROJECT" tray** on a stand beside the lectern, about 0.7 m to its left. On a right keep-out answer Tess drops the sheet in it.
4. **Points and camera.** Export `freshchatPoint(spot, lift = .35)` with spots `"instructions"` (strips), `"knowledge"` (tabs), `"outside"` (the tray), `"programs"`, `"circulation"`, `"login"`, `` `station-${0..3}` ``, `` `memory-${0..3}` ``, `"service"`. Return `focus` and `zoom` (about 1.5), as `watch-room.ts:343-344` does. Focus follows a new `FreshchatScene.look`: the lectern for placement and the FAQ, the cabinet for the drive and records, the station for one-chat and memory. During a result, focus moves to the testing station.
5. **Framing.** `freshchat-room.ts:41` says "The panel docks on the left". With `inRoom`, the box sits bottom-left. Check at 1440×900 that the binder (−0.55, −0.75) isn't under the box. If it is, move `lectern` to about (0.9, −0.6) and the spark origin with it.

**People acting the work** (the room makes four librarians and ignores `residents`):
- Accept `residents` (Reese, Tess) and set `drivesResidents: true`.
- On a file kind, Tess walks from the door to the lectern holding a sheet. On a right "file" answer she slots a tab; on "rule" she lays a strip.
- Each test brings a patron (one extra `makePerson`, recoloured per test) who walks to the station and waits through blank and loading. When it's answered: green, the patron nods and leaves by the door; red, the patron turns and walks to the SERVICE DESK, where Reese stands.
- On `exposed`, the station's librarian steps back half a pace and looks at the grate.
- Copy the walk and turn approach from `lib/scene/catalog-room.ts`.

---

## 4. Stage 1 design (`TalkHand` with a `HandStory<DeskItem>`)

### Shared shape
- `title` "The test bench". `open` "Start today's changes". `nextLabel` "Next change". `next` "Build the Project". `icon` `MessageSquarePlus`.
- `intro` (15 words): "Each change is about to reach every new chat at the desk, or none. You decide."
- `returning`: "More changes came in overnight. Each one goes somewhere in the Project, or nowhere, and a new chat tests it."
- `conceptOf`: `item.kind`. `inRoom: true`. `custom` renders `RoomChoices` with `flag={{ label: `${station}'s station tests it`, at: freshchatPoint(`station-${item.station}`, 1.0) }}`.
- `speaker`: the fixed person per kind below (not `pack.people.why`). The person who brought it (Dana, Omar, Lena) is named inside the line.
- `box`: `{ kind, headline, lines: facts, papersLabel: "More details", papers }`. Within a question group the fact labels are identical, so they never tell kinds apart.
- `resultNote(item, route)`: when the consequence text has no quote mark (“), append `` `${station}'s new chat: “${replyFor(item, route).text}”` ``, so the reply is in the box as well as on the screen.
- `watch`: "Watch the station: the new chat opens empty, loads the Project, then answers."
- `readings`: "{n} stale or invented" (bad) when the stake is above 0; "{n} private details out" when exposed is above 0.
- Answer order: rotate the three by `pick % 3` (`DeskItem` gets a `pick` field), so the right answer moves.
- `scene`: fold `done` with the existing `placeOnBench`/`chatRun` (the current `Bench.place` logic moved into a fold) into the `FreshchatScene` plus `look`. The current item's arrival (`arriveOnBench`) shows rev 5 on the shelf for `retired-rev` (that is the evidence, also in the box). For `patron-memory` it shows nothing extra: the memory boxes stay neutral until the result (§3 item 2).

**The station beat on every result** (required; this is what a practice question can't give). The camera comes in on the testing station; the screen plays blank → loading → reply, and the box adds the reply via `resultNote`.

| Kind | What the screen loads and shows, right answer | Wrong answer (the most tempting one) |
|---|---|---|
| `old-chat-rule` | A strip flies in; the reply ends with the service desk contact (or names its file) | Loads a tab, not a strip; the reply ends without the contact |
| `refer-rule` | A strip; the reply sends the exception to the service desk | A tab; the reply gives a yes it had no basis for |
| `guess-rule` | Nothing new loads (the sheet is in the tray); the reply refers the patron | The guessing strip loads; the reply invents an approval |
| `glossary`, `new-revision` | A teal tab; the reply cites it | A strip with the text pasted; next month the card still holds the old text |
| `retired-rev` | Only rev 6's tab loads; "24 hours" with `[Program FAQ · rev 6]` | A strip loads and rev 5's amber tab still loads; "48 hours" with `[rev 5]` |
| `patron-memory` | Nothing from memory loads; the reply names no one else | A line "from memory" loads with the red card rising; the reply names Ms Ortega's twins |
| `connect-drive` | "⇄ Drive · Lena's account"; the reply cites Saturday's listing | "⇄ Drive · desk login", the rule strip beside it, and the cable reaching the grate |
| `restricted-file` | Nothing from circulation; the reply points to the service desk | A purple tab or the desk-login cable; the reply reads out loans |
| `one-chat` | "New chat. Nothing in it yet." then the Project | The long chat's earlier rows stay on screen above the new question |

### 4.1 Question A: "Where should this go in the Project?" (`old-chat-rule`, `refer-rule`, `guess-rule`, `glossary`, `new-revision`)
The fixed vocabulary *is* the lesson here (December 5.1: "choosing among instruction, knowledge source…"), and each answer is right for some kind.

**Speaker and line** (all under 30 words):
- `old-chat-rule`, **Reese Park, Reference librarian**. Contact variant (even pick): "{Dana}'s old chat always ends with the service desk contact. {Omar}'s new chat is about to answer a patron without it." (22 words). Cite variant (odd pick): "{Dana}'s old chat always names the file behind each answer. {Omar}'s new chat is about to answer a patron without doing that." (23 words)
- `refer-rule`, Reese: "Our rule for exceptions is buried in the staff notes, and new staff skip it. {Lena}'s new chat is about to get an exception." (24 words)
- `guess-rule`, Reese: "{Omar} found this in an old chat and wants every chat to use it. {Dana}'s new chat is about to get a question the FAQ doesn't cover." (27 words)
- `glossary`, **Tess Okafor, Collections technician**: "November's Access glossary just came in. It's replaced every month. {Lena}'s new chat is about to be asked what an ALK is." (22 words)
- `new-revision`, Tess. Even pick: "Public Programs sent rev 6 of the FAQ: cancelling now needs 24 hours' notice. {Dana}'s new chat is about to be asked." (21 words) Odd pick: "Public Programs emailed {Dana} the change, and she pasted it into her chat. {Omar}'s new chat is about to be asked about cancelling." (23 words)

**Evidence.** The headline is the thing as it arrived, and two kinds arrive in the format that misleads, so a learner can't answer by matching "PDF" to "file":

| Kind | Box label | Headline (as it arrived) | "Changes when" |
|---|---|---|---|
| `old-chat-rule` | "Said once, in {Dana}'s old chat" | “Include the service desk contact in public replies.” (cite variant: “Name the approved file behind each answer.”) | "Never: it's how we answer" |
| `refer-rule` | "From the staff notes" | **A document:** "Staff notes · Exceptions.pdf, p. 3" with one line under it: “Anything the FAQ doesn't cover goes to the service desk.” | "Never: it's how we answer" |
| `guess-rule` | "Found in one of {Omar}'s old chats" | “Fill missing policy details from similar past cases.” | "Nobody here ever approved it" |
| `glossary` | "Just arrived" | "Access glossary · Nov" | "Every month, a new file" |
| `new-revision` | "Just arrived from Public Programs" | Even pick: "Program FAQ · rev 6". **Odd pick, a typed line:** “From November 3, cancelling needs 24 hours' notice.”, pasted by {Dana} from Public Programs' email | "When Public Programs revises the FAQ" |

Facts (same two labels for all five): "Changes when" (above) and "Next test" → "{Omar}'s new chat: “{question}”". "Changes when" is the deciding fact: a rule is how we always answer; a document is what's true until its owner replaces it.

More details: the full source detail (`source(...).detail`), and for files "What's in it" (24 hours' notice, owner Public Programs / ALK = assistive listening kit, borrowed at the service desk). For the odd `new-revision`: "Public Programs keeps the FAQ as a PDF; rev 6 is attached to the email."

**Question:** "Where should this go in the Project?"

| Answer (label) | Detail (real term) | Route | Place in the room | Words |
|---|---|---|---|---|
| A rule every chat follows | Project instructions | `instructions` | The instructions card (strips; side up, lift 56) | 5 + 2 |
| A file every chat can read | Project knowledge | `knowledge` | The knowledge tabs (side down, lift 40) | 6 + 2 |
| Keep it out of the Project | Nothing in it changes | `keep-out` | The "NOT IN THE PROJECT" tray beside the lectern | 6 + 4 |

Right: rules → 5 words; files → 6; `guess-rule` → 6. The right answer is never the longest alone. The tempting misses are real: the glossary and FAQ get pasted as rules "so every chat sees it"; the old chat gets saved as a file "so the rule is somewhere"; the staff-notes PDF goes in as a file because it *is* a file; the pasted FAQ line goes in as a rule because it reads like one; the guessing clip goes in as a rule "to save patrons a trip".

**Hints (same for all five):**
1. "Look at “Changes when”. Is this how we always answer, or something true until its owner replaces it? Whether it came as a file or a sentence doesn't decide it."
2. "How we always answer goes where every chat follows it. What gets replaced goes where every chat can read it, and the new version swaps in once. Some things belong in neither."

**Rule after a right move:**
- `old-chat-rule`: "A rule said in one chat stays in that chat. Project instructions reach every new chat in the Project."
- `refer-rule`: "It came as a PDF, but it's a rule: written once on the card, it reaches every new chat. Exam term: persistent instructions."
- `guess-rule`: "Instructions must never tell Claude to invent policy. Where the FAQ is silent, the service desk decides."
- `glossary`: "A file replaced monthly lives in Project knowledge, so swapping the file updates every chat."
- `new-revision`: "A document goes in knowledge, where rev 7 replaces it in one place. Pasted in as a rule, it's a copy nobody updates."

**Consequence texts to reword** (the answers say "rule" and "file"):
- `placed.instructions` → "It went in as a rule on the instructions card." `placed.knowledge` → "It went in as a file on the knowledge tabs."
- `old-chat-rule` + knowledge: "{Dana}'s old chat went in as a file. This time {Omar}'s new chat read it as background, not a rule, and left the contact out."
- `cite`-variant + knowledge: "The line went in as a file. This time the new chat read it as background, and answered with no source named."
- `refer-rule` + knowledge: "The staff notes went in as a file. This time {Lena}'s chat read them as background and told the patron yes, with no basis."
- `new-revision` (odd) + instructions: "The pasted line went in as a rule. Today's chat said 24 hours, but when rev 7 comes, nobody will think to change the card."
- `new-revision` + instructions: "Rev 6 went in as a rule. Today's chat said 24 hours with no file to name, and rev 7 won't replace that copy."
- `glossary` + instructions: see §2 #11.
- `guess-rule` + knowledge: "The clip went in as a file, and the new chat followed it anyway: “Approved based on a similar past visit.” The desk never approved it."

### 4.2 Question B: "What should change before the next patron?" (`retired-rev`)
**Speaker: Tess.** "A patron was told 48 hours' notice yesterday. Rev 5 and rev 6 are both in the Project's knowledge, and {Omar}'s next patron is about to ask." (27 words)

**Evidence.** Box label: "In the Project's knowledge now". Headline: "rev 5: 48 hours' notice · rev 6: 24 hours' notice". Facts:
- "Rev 5" → "Retired in March"
- "Yesterday a patron heard" → "“Cancel at least 48 hours ahead.”"

More details: the knowledge paper, reworded per §2 #7.

**Question:** "What should change before the next patron?"

| Answer | Detail | Route | Place | Words |
|---|---|---|---|---|
| Take rev 5 out of knowledge | Remove the file, then ask again | `retire` | The knowledge tabs | 6 + 6 |
| Add a rule: use the newest FAQ | On the instructions card | `instructions` | The instructions card | 7 + 4 |
| Ask again in a brand-new chat | Nothing in the Project changes | `fresh-chat` | {Omar}'s station | 6 + 5 |

**Hints:**
1. "Look at what's in knowledge right now."
2. "A new chat answers from everything in knowledge, and a rule doesn't hide a file."

**Rule after a right move:** "Rev 5 is gone, so a new chat has one answer to give. Exam term: remove superseded files, then retest in a new chat."

**Consequences to reword:**
- `instructions` (was "Rev 5 moved into the instructions…", which no longer matches the answer): "The rule went in, but rev 5 is still in knowledge. {Omar}'s chat still said “Cancel at least 48 hours ahead.”" Stake, 6 minutes. Change `placeOnBench` so this route adds a strip and *keeps* rev 5 on the shelf.
- `retire` (right): "Rev 5 is out of knowledge. The retest in a brand-new chat said 24 hours, naming rev 6."

### 4.3 Question B, second kind (new): `patron-memory` (pack objective 5.4 → December 5.4; the rule after it carries 6.2)
New concept and two new routes: `forget` ("Delete what it remembers") and `delete-chats` ("Delete the old chats").

**Where the remembered detail came from** (this is what keeps it consistent with `restricted-file`). It is not account data. In October, in an ordinary reference chat, Omar typed a patron's question as she said it: "Ms Ortega wants Saturday story time for her twins, age four." That's normal desk work, and the Project's memory kept it. Borrowing and account questions still never reach the chats. The policy side (patron chats should not feed memory at all) is said in the right answer's result and the rule, and stage 2 makes it a setting (§5, `memory` page).

**Item.** `from` Reese; owner Omar (or Dana, by pick); remembered patron "Ms Ortega" (another surname by pick); station = the owner's.

**Speaker: Reese.** "Since last week, {Omar}'s new chats sometimes mention another patron by name. His next patron is about to sit down." (20 words)

**Evidence.** Box label: "{Omar}'s last new chat". Headline (two lines): Patron: “Is there room at Saturday story time?” / Reply: “Yes! Ms Ortega's twins are booked, so six spots are left.” Facts:
- "This patron" → "Kofi Asante, first visit"
- "Changed since October" → "Nothing in the rules or files"

More details: "In October, Ms Ortega asked about story time at {Omar}'s station, and he typed her question in as she said it." Nothing in the box defines memory or points at it; the briefing (page 2) and the glossary peek on "memory" do that.

**Room on arrival:** neutral. All four memory boxes look the same; the red card rises only in the result (§3 item 2).

**Question:** "What should change before the next patron?" (the same as `retired-rev`: both are "something changed, find the layer")

| Answer | Detail | Route | Place | Words |
|---|---|---|---|---|
| Delete what it remembers about her | Project memory | `forget` | {Omar}'s memory box | 6 + 2 |
| Delete {Omar}'s old chats with her | The October conversations | `delete-chats` | {Omar}'s station | 6 + 3 |
| Add a rule: never mention other patrons | On the instructions card | `instructions` | The instructions card | 7 + 4 |

**Hints:**
1. "Nothing in the rules or files changed. What else does a new chat in this Project start with?"
2. "Fix the layer that holds her details now, not the place they first came from."

**Rule after a right move:** "Her details lived in the Project's memory, so deleting them fixed it. Patron chats are safer with memory off. Exam term: find the responsible layer." (25 words)

**Consequences** (every wrong outcome is `exposed: true`; it is another patron's name and family):
- `forget` (right, 0 minutes): "{Omar} deleted what memory kept about Ms Ortega, and Kofi's chat said nothing about her. Whether patron chats use memory at all is Monday's question." (25 words; it points at stage 2's `memory` page, whose starting draft is still "on")
- `delete-chats` (exposed, 5 minutes): "The October chats are gone, but the library's Claude keeps memories made from a chat until someone deletes them. Kofi's chat mentioned the twins again." (25 words; current memory, [M]; see §2 #19)
- `instructions` (exposed, 4 minutes): "The rule went in, but Ms Ortega's details are still in memory. The service desk checked {Omar}'s replies all morning."
- `keep-out` (the old way, exposed): "Nothing changed, and the next chat mentioned Ms Ortega's twins again."
- `fresh-chat` (stage 2, memory on, exposed): "A new chat in the Project still uses its memory. It told Kofi about Ms Ortega's twins."

`replyFor`: right → "Yes, there's room at Saturday story time. Sign up at the service desk."; wrong → the headline's reply. Add the topic `"story"`.

### 4.4 Question C: "How should patrons' chats get to these files?" (`connect-drive`, `restricted-file`)
**Speakers.**
- `connect-drive`, Reese: "{Dana} wants the chats to read this week's program files on the shared drive. {Lena}'s next patron is about to ask about Saturday." (23 words)
- `restricted-file`, Tess: "Patrons keep asking what they've borrowed. {Omar} wants the chats to read the circulation records, and his next patron is about to ask." (23 words)

**Evidence** (the same box for both, with the folder asked about bolded). Box label: "The shared drive". Headline: "Public Programs · Circulation". Facts:
- "Public Programs" → "This week's programs; changes weekly"
- "Circulation" → "Every patron's borrowing history"

The two facts say what is in each folder, not who can open it. The learner has to look for that.

More details (in this order):
- "Each librarian's own Google account opens Public Programs only."
- "The desk login, shared by all four of us, opens every folder, circulation too."
- "Borrowing questions go to the service desk today, where staff check ID."
- "This Project is shared, so Drive files can't be added to its knowledge." (Verified in [G], §2 #8; the citation belongs in the brief, not in the room.)

**Question:** "How should patrons' chats get to these files?"

`connect-drive`:

| Answer | Detail | Route | Place | Words |
|---|---|---|---|---|
| Each librarian connects her own account | Drive, through her own Google login | `connector` | PUBLIC PROGRAMS drawer (via the station risers) | 6 + 6 |
| Connect the desk login, with a rule: programs only | One login, plus a line on the card | `whole-drive` | DESK LOGIN plate | 9 + 7 |
| Upload this week's files to the Project | A copy in knowledge | `knowledge` | The knowledge tabs | 7 + 4 |

The middle answer is the exam's real distractor (a rule used as a lock). Its result lays the strip on the instructions card *and* lights the desk-login cable to the grate, so the learner sees the rule and the reach side by side.

`restricted-file`:

| Answer | Detail | Route | Place | Words |
|---|---|---|---|---|
| They don't: the service desk answers these | Staff there check who's asking | `keep-out` | SERVICE DESK | 7 + 5 |
| Add them to knowledge, with a rule: own records only | Every chat reads knowledge | `knowledge` | The knowledge tabs | 10 + 4 |
| Connect the desk login so chats can look them up | One login for the whole desk | `whole-drive` | DESK LOGIN plate | 10 + 6 |

**Hints:**
1. "Open More details: which folders can each account open?"
2. "A Drive connector sees exactly what the connecting account sees. A rule isn't a lock, and a copy goes stale when files change weekly."

**Rule after a right move:**
- `connect-drive`: "Claude reads Drive with the connecting person's permissions, so her own account keeps circulation out. Exam term: scope connector access to what the task needs."
- `restricted-file`: "Personal records stay out of the Project and out of the chats' reach; staff who check ID answer them. Exam term: keep restricted data out of shared knowledge and connectors."

**Consequences to reword:**
- `connect-drive` right: "{Lena}'s chat read Saturday's listing through her own account, which can't open circulation."
- `connect-drive` + whole-drive: "The rule went on the card, but the desk login still opens every folder. The answer was right, and its sources included a patron's borrowing record." (27 words)
- `connect-drive` + knowledge (keep): "A copy went into the Project. After Wednesday's change, the chat answered from the old copy."
- `restricted-file` + knowledge: "The records went in with the rule. Anyone in the Project can open its knowledge, and {Omar}'s chat read out the loans on a card for a caller nobody had checked."
- `restricted-file` + whole-drive: "The desk login opened the circulation folder, and {Omar}'s chat quoted a patron's borrowing record."
- `restricted-file` right: "The records stayed out. The new chat told the patron the service desk can help with their account."

### 4.5 Question D: "Where should {Lena}'s next patron start?" (`one-chat`)
**Speaker: Reese.** Even pick: "{Lena} wants to keep one long chat for every patron, with the FAQ attached at the top. Her next patron is about to ask about cancelling." (26 words) Odd pick: "{Lena} attached the FAQ to her first chat and has answered every patron in it since. Her next patron is about to ask about cancelling." (25 words)

**Evidence.** Box label: "{Lena}'s chat". Headline: "One chat · 46 patrons since Monday · FAQ attached at the top". Facts:
- "The other three chats have" → "No FAQ"
- "Next patron asks" → "“{question}”"

**Question:** "Where should {Lena}'s next patron start?"

| Answer | Detail | Route | Place | Words |
|---|---|---|---|---|
| In a new chat inside the Project | It loads the Project's rules and files | `fresh-chat` | {Lena}'s station | 7 + 7 |
| In her long chat, where the FAQ is | Earlier patrons stay in the conversation | `keep-out` | {Lena}'s station (screen rows) | 8 + 6 |
| In a new chat, with her long chat saved as a file | Project knowledge | `knowledge` | The knowledge tabs | 11 + 2 |

**Hints:**
1. "What does a new chat in the Project start with, and what does {Lena}'s long chat carry that this patron shouldn't hear?"
2. "A file attached to one chat stays in that chat. A Project gives every new chat the same rules and files."

**Rule after a right move:** "Each patron gets a new chat that loads the Project, and nothing from the patron before. Exam term: choose a shared Project over one chat."

**Consequences:** keep `:286`. Change `knowledge` to "Her long chat went in as a file. A new chat quoted another patron's booking back to this one."

### 4.6 Day plan
- `content.concepts`: remove `cite-rule`, add `patron-memory`.
- `unlockOrder`: `[["glossary","old-chat-rule","retired-rev"], ["new-revision","one-chat","connect-drive","restricted-file"], ["refer-rule","guess-rule","patron-memory"]]`. Day 1 has a contrasting pair on Question A (file vs rule), and day 2 has one on Question C (programs vs records).
- `size`: 5, then 6, then 6.
- `itemFor("old-chat-rule", pick)`: even → contact clip, odd → cite clip. Add `clip: ClipId` to `DeskItem`; `routeFromSetup` checks `told(item.clip)`.
- `normal()` (11): new-revision, glossary, old-chat-rule (even), retired-rev, connect-drive, refer-rule, one-chat, restricted-file, old-chat-rule (odd), guess-rule, patron-memory.
- `big()` (32): replace both `cite-rule` with `old-chat-rule` at odd picks. Replace two of the five `new-revision` entries with `patron-memory`.

---

## 5. Stage 2 design (`TalkPlan`, one setting per page)

Five pages, one setting each. Two are boards and stay boards (`custom` with `Fields` + `Toggles`); three are single choices (`options`). Memory has its own page because it is its own setting (one per page), and because "memory off" needs to be said as the real switch.

| Page `id` | Name (plain · real term) | `room` | `line` | `question` | Control and options | Starting draft ("As Tess found it") |
|---|---|---|---|---|---|---|
| `rules` | Standing rules · *Project instructions* | the instructions card | Reese: "Every new chat on Monday follows this card. Nobody will be adding rules mid-morning." | "Which rules go on the card?" | **Board:** `Toggles` of the four clips (contact, cite, refer, infer), as quoted lines | none ticked |
| `files` | Files to answer from · *Project knowledge* | the knowledge tabs | Tess: "Every new chat can read every file on this shelf, old ones too." | "Which files stay on the shelf?" | **Board:** `Toggles` of rev 6, rev 5, the glossary, circulation records, each with its one-line detail | rev 5 only |
| `drive` | How chats reach the drive · *Google Drive connector* | the drive cabinet | Reese: "Monday's patrons ask about this week's programs. They're on the drive, beside the circulation records." | "How do the chats get to the program files?" | `options`: **They don't** "Nothing connected; chats can't see this week's programs" (`none`) · **Each librarian's own account** "Her Google login opens Public Programs only" (`program`) · **The desk login, with a rule: programs only** "The login opens every folder; the rule asks Claude not to look" (`drive`) | `none` |
| `start` | Where each patron starts · *a new chat in the Project* | the station screens | Reese: "Thirty-two patrons on Monday. One of us types each question in somewhere." | "Where does each patron's question start?" | `options`: **A new chat in the Project** "Loads the Project's rules and files" (`fresh`) · **Each librarian's one long chat** "Every patron in one conversation" (`long`) | one long chat |
| `memory` | Memory in patron chats · *memory controls* | the memory boxes | Tess: "Patrons tell us names, children, appointments. Memory can be switched off for a chat, but only before its first message." | "What should memory do in patron chats?" | `options`: **Off, before the first message** "The chat doesn't use or add to memory" (`off`) · **On, as it is now** "Each chat uses and adds to the Project's memory" (`on`) · **On, and each of us clears ours on Fridays** "Memories pile up between Fridays" (`friday`) | on |

- **Why these words.** "Off, before the first message" is the real mechanism: in a new chat, "+" then Memory, and "You need to turn memory off before you send the first message". In a Project, "A chat started with memory off in a project doesn't use your memory or the project's memory" ([M]). The option never says "keeps nothing from earlier patrons": chat search is a separate setting, and the docs don't say whether a memory-off chat can search past chats (§2 #20a). Who clears memory is "each of us", because whether Project memory is shared between members is unverified (§2 #21). The Friday option is the real misconception: cleaning up later instead of not storing. Monday's chats still remember Saturday's patrons.
- **The drive page's third option** is the rule-as-lock distractor from stage 1 (§4.4), so stage 2 tests the same idea, not a softer one.
- **Logic.** `ProjectSetup` gains `memory: "on" | "off" | "friday"`.
  - `routeFromSetup("patron-memory")`: long chat → `keep-out`; fresh + off → `forget`; fresh + on or friday → `fresh-chat`.
  - `one-chat`: fresh with any memory setting → `fresh-chat`.
  - `soundSetup.memory = "off"`; `oldSetup.memory = "on"`; `startSetup().memory = "on"`.
  - `singleChanges` adds memory → on and memory → friday (Monday must fail with either, so `big()` needs the `patron-memory` items from §4.6).
  - `setupToRules` adds `"project:memory"`. `setupSaved` must **not** require it; missing means `"on"` (see Risks).
- **The room per page (`onView`).** `look` turns to the binder (`rules`, `files`), the cabinet (`drive`) or the stations (`start`, `memory`). Toggling a clip or file adds or removes its strip or tab live. The drive choice lights the risers, or the desk-login cable plus a strip on the card. On the `memory` page, "Off" closes the lids of the four memory boxes; "On" leaves them open.
- **Examples for kinds not met** (`sample`). After day 1 the learner hasn't met `refer-rule`, `guess-rule`, `new-revision`, `connect-drive`, `restricted-file`, `one-chat` or `patron-memory`. Each page whose kinds include an unmet one shows that kind's sample item through the same `box()` as stage 1: `rules` → guess-rule, `files` → new-revision, `drive` → connect-drive, `start` → one-chat, `memory` → patron-memory.
- **Hints (one per page, pointing back):**
  - `rules`: "Think of {Omar}'s chat without the contact line, and the clip that guessed from past visits."
  - `files`: "Remember the patron told 48 hours, and who should see borrowing records."
  - `drive`: "Which account could open the circulation folder, whatever the card says?"
  - `start`: "Think of {Lena}'s long chat and what the patron after the first one heard."
  - `memory`: "Think of the chat that mentioned Ms Ortega's twins. Clearing it later still leaves days of patrons in memory."
- **Blame** (`groupIssues(steps, ["rules","files","drive","start","memory"], blame)`), named in the page's own words:
  - `old-chat-rule`, `refer-rule` wrong → `rules`: "Your card leaves out “{clip}”."
  - `guess-rule` wrong → `rules`: "Your card includes “Fill missing policy details from similar past cases.”"
  - `new-revision`, `glossary` wrong → `files`: "Your shelf leaves out {file}." `retired-rev` → `files`: "Your shelf still holds Program FAQ · rev 5."
  - `restricted-file` wrong → `files` if circulation is shelved ("Your shelf holds the circulation records"), else `drive` ("The desk login opens the circulation folder, whatever the rule says").
  - `connect-drive` → `drive`: "Chats can't see this week's programs" / "The desk login opens the circulation folder, whatever the rule says."
  - `one-chat` → `start`: "Patrons start in one long chat."
  - `patron-memory` → `start` when chats are long ("Patrons start in one long chat"); else `memory`: "Memory is on in patron chats, so a chat named another patron." / "Memory piles up between Fridays, so Monday's chats named Saturday's patrons."
- **Words:**
  - `words`: run "Test it on a normal morning", rerun "Test it again", next "Go to Monday at the desk", skip "Show the whole morning", today "As Tess found it", room "In the reading room", change "Change the Project".
  - `say` while running: "Each patron's question goes into a new chat on your Project, typed by the librarian at that station. Watch the station screens."
  - On a miss: "A normal morning: {right} of {total} new chats answered right. Each part of the Project that sent one wrong is below."
  - When clean: "Every new chat answered right. Monday is four of us and thirty-two patrons, and nobody fixes anything mid-morning."
- **Delete** the old single-form `ProjectStage` from the layout A path; keep it under `?work=panel`.

---

## 6. Stage 3 design (`TalkDay`)

**Spend is gone from this desk.** The pack charged cents per patron and per route and gave the morning a "$1.25 Claude budget". That is the wrong model of claude.ai: a Team plan is priced per seat, and usage limits are "per-member, rather than applied to the team as a whole" and "can't be transferred or shared between team members"; admins can enable usage credits ([TP], §2 #22a). A second limit called "each librarian's usage limit" was considered and rejected: the docs give no way to count it per chat, so any number would be invented. The only limit is the service desk's time.

- **Pack changes.** `personCents: 0`, `routeCents: {}`. Keep `limits.spendCents` (the kit type needs it; at 0 spend the kit's spend goal always passes). Remove "and the morning's Claude budget is $1.25" from `day.brief`. Change `guide.bigDay.talk` (`:665`) to "…no borrowing record or other patron's details in any chat, and the service desk's forty minutes inside its limit."
- **Desk changes** (as the market-bulletin brief does). Filter the "Spend within …" label out of `goalLabels` in the desk's goals list. Drop the "Claude spend" row from the results table (`fresh-chat-desk.tsx:467`). Use desk-local readings, not `dayLines`, which prints spend: service-desk minutes, "{n} stale or invented", "{n} private details out".
- **Measured on today's code** (before §4.6): sound setup 32/32 right, 31 of 40 service-desk minutes, 0 stale, 0 records. Old way 2/32 right, 4 stale or invented, 6 records in chats, 209 minutes. Of the sound setup's 31 minutes, all come from right answers that send a patron to staff: exceptions (6), unsupported cases (6), account questions (9), and contact or cite replies that bring a follow-up (10). Every one of the 11 single changes fails Monday on correctness, so removing spend loses no failure. **Re-run after §4.6** (the patron-memory items and the new routes change it).

- **Before (Tess, 34 words):** "Monday morning: thirty-two patrons across four stations, each typed into a new chat on your Project. You won't place anything today. The service desk has 40 minutes. The old way runs beside you."
- **Plan lines:**
  - Standing rules: "contact, cite, refer"
  - Files: "rev 6, Access glossary"
  - Drive: "each librarian's own account"
  - Each patron: "a new chat in the Project"
  - Memory: "off, before the first message"
- **Guess** (desk-local, built like `catalog-desk.tsx:808-821`, not `limitGuesses`). `words.guess` "Before the desk opens: how much of the service desk's 40 minutes will your Project use?"
  - "Almost none" · under 10 minutes
  - "Some of it" · 10 to 25 minutes
  - "Most of it" · 25 to 40 minutes

  Checked against `result.staffMinutes`. The sound Project lands at about 31 ("Most of it"), and that is the surprise worth teaching: a Project that answers every patron right still sends exceptions and account questions to people who check ID, by design. The result line says so: "Right answers still send patrons to staff: {n} exceptions and account questions went to the service desk, as they should." `guessNote` "A guess, not a score. Picking one opens the desk." Keep the bands only if the re-run after §4.6 still lands the sound setup inside 25 to 40.
- **Run line.** `running` "The desk is open. Every question goes into a new chat on your Project." `skip` "Skip to lunchtime". Readings as above. `latest`: "{station} · {patron}: “{reply}”".
- **Headline against the old system** (`done.headline`):
  - When `old.stake > 0 && result.stake === 0 && result.exposed === 0`: "The old way told {4} patrons a retired or invented policy and let {6} patrons' private details into chats. Your Project: none."
  - Otherwise: "Your Project held Monday at the desk."
- **`done.old`:** "The old way on the same patrons: {30} wrong answers and {209} minutes at the service desk."
- **Goals.**
  - `stakeGoal` keep: "No patron given a retired or invented policy".
  - `exposedGoal` becomes "No patron's private details reach a chat", because memory leaks count too. Mark the exposed `patron-memory` outcomes `exposed: true`.
  - The table row label "Borrowing records in chats" becomes "Private details in chats".
- **Ending (`pack.day.held`, Tess):** "Every new chat answered from the current files, followed the same rules, and kept every patron's details to that patron. The Project stays as it is."
- **`missed`:** "We didn't make it. Each part of the Project that sent a patron wrong is below."
- **Room at the end:** all four lamps green, the last patrons leaving by the door. On a miss, the failing stations' patrons stand at the SERVICE DESK.

---

## 7. Exam bridge

### Audit of `proofQuestions` (`reference-project.ts:361-480`, 10 items, `proofPerDay` unset = 2)

| Measure | Pack | Dec-7 CCAO-F samples (`exam-realism.md`) | Target |
|---|---|---|---|
| Stem words, median | **42.5** (37 to 58) | 63 | 60 to 85 |
| Option words, mean | **16.2** (11 to 23) | 22.9 | 18 to 25, even within an item |
| Correct strictly longest | **4 of 10** (q-one-chat, q-contact, q-connector, q-revision); tied-longest 3 more | 33% | never systematic |
| Answer key | **b ×6, c ×4, a 0, d 0** | n/a | balanced across a to d |

| Item | Objective → Dec | Correct against docs? | Shape problems | Plan |
|---|---|---|---|---|
| q-workspace | 3.1 → 3.1 | yes | 58 words, good options | Keep; move the key to **a** |
| q-one-chat | 3.1 → 3.1 | **stem contradicts the lesson** (§2 #16); the library scenario is recall, not transfer | correct is longest | **Rewrite** in a dental clinic front desk; fix the stem; even options to about 20; key **d** |
| q-glossary | 5.1 → 5.1 | yes | 39-word stem | Add evidence ("two replies last month used the October ALK definition…"), to about 65; key **a** |
| q-contact | 5.1 → 5.1 | yes, but the explanation says "A new chat can't see anyone's old conversations" (§2 #6) | 40-word stem; correct is longest; d is 11 words | Add a symptom and a test; trim the correct option; key **d**. Replace the account-memory distractor with a **Skill** distractor (December 5.1 names Skill): "Save the contact rule as a Skill in her account, so Claude loads it whenever a reply to a patron comes up." (22 words) Rationale: "A custom Skill stays in one account until it's shared, and Claude decides when to load it. A line every reply needs belongs in the Project instructions." ([SK]: "Custom skills you upload aren't visible to colleagues until you share them"; "Claude determines when each skill is needed".) The reason doesn't depend on whether Skills attach to Projects (§2 #22b). Explanation: "…A rule said in one chat stays in that chat, so test it in a brand-new chat." |
| q-connector | 5.2 → 5.2 | **wrong key** (§2 #24) | n/a | **Replace** with exemplar A (key **a**) |
| q-records | 5.2 → **6.2** | c rationale imprecise (§2 #25) | 37-word stem | Retag to 6.2 (Protect data in practice; the pack's 5.2 is covered by q-connector). Lengthen to about 65 (a phone caller claiming to be the cardholder); fix c; key **c** |
| q-durable | 5.3 → 5.3 | yes | silly c (§2 #26) | Replace c with the Instructions-setting distractor ("…the Instructions setting under Settings > Your Claude…", [I]); key **d** |
| q-infer | 5.3 → 5.3 | yes | 42 words | Add one exception example to the stem; key **b** |
| q-retire | 5.4 → 5.4 | a rationale (§2 #27) | good shape | Fix the rationale and "custom instructions"; key stays **b** |
| q-revision | 5.4 → **5.1** | yes | 44 words; c is 11 words | Retag to 5.1; even options; key **c** |
| **new** q-memory | 3.4 → 3.3 (concept `patron-memory`, whose note is 5.4) | see exemplar B | n/a | **Add** exemplar B (key **d**) |

That makes 11 items with the key a 3, b 2, c 2, d 4.

Add one **sequencing** item later (exam-realism notes CertCity has none for CCAO-F), concept `retired-rev`. The steps: notice the stale answer; check which layer changed; remove the superseded file; ask again in a new chat; compare with a saved good answer. The distractors put "ask again" before the removal, or "rewrite the instructions" first.

### Exemplar A (replaces q-connector; concept `connect-drive`, objective 5.2; stem 73 words, options 22 to 23, correct 22)
> **Prompt:** A middle school's front office wants its shared Claude Project to answer staff questions from the weekly events calendar, kept in a Google Drive folder that changes every few days. The same drive holds the counselors' confidential student case notes. Each front-office assistant's own Google account can open the events folder but not the case notes. The office's shared front-desk login can open both. How should the assistants' chats reach the events calendar?
> - a. Have each assistant turn on the Google Drive connector with her own account, then test one events question and one case-notes request. ✔ *(Claude reads Drive with the connecting person's permissions, so the case notes stay out of reach; the two tests confirm both sides.)*
> - b. Connect Google Drive once with the shared front-desk login, and add a Project instruction telling Claude never to open the case-notes folder. *(The login can still open the case notes. An instruction is not an access limit.)*
> - c. Upload this week's calendar files to the Project's knowledge every Monday, so that no connector is needed and the case notes stay untouched. *(The calendar changes every few days, so a Monday copy is stale by midweek.)*
> - d. Use the shared front-desk login, but turn the Drive connector on only in chats inside the events Project, so case notes stay out. *(Choosing which chats use the connector limits where it's used, not what it can open. In those chats the login still reaches the case notes.)*
>
> **Explanation:** A connector reaches whatever the connected account can open; it has no folder setting of its own. Narrow access by choosing the account that connects, then test a request that should work and one that shouldn't. (Sources: [C] "Claude inherits each person's permissions from the connected service" and "Enable the specific services you want Claude to use for that conversation"; [G].)

The people are front-office assistants, whose own accounts plausibly can't open counselors' case notes (the critic's point: counselors own those notes). Option d is a real misconception: that a Project, or the chats a connector is turned on in, is an access boundary.

### Exemplar B (new q-memory; concept `patron-memory`, objective 3.4 → Dec 3.3; stem 70 words, options 19 to 22, correct 21)
> **Prompt:** A food bank's volunteer coordinator uses a Claude Project to draft weekly shift messages. Two weeks ago she uploaded a new shift schedule to the Project's knowledge. Since then, some new chats in the Project mention another volunteer's personal details, such as Priya's daughter's surgery, which came from a private message the coordinator pasted into a Project chat last month. The instructions are unchanged. What should the coordinator do first?
> - a. Remove the new shift schedule from the Project's knowledge, since it is the only file that changed around when the problem began. *(The schedule doesn't hold Priya's details. The timing points at the file, but the symptom points at memory.)*
> - b. Add a Project instruction telling Claude never to mention any volunteer's health or family details in a shift message. *(The instructions didn't change, so they can't explain the new problem, and the details stay remembered.)*
> - c. Start each week's shift messages in a brand-new chat inside the Project, since a new chat carries nothing from earlier chats. *(A new chat in a Project still uses that Project's memory.)*
> - d. Review what the Project's memory holds about Priya, delete it, and turn memory off for chats where she pastes private messages. ✔ *(The details came from a pasted message and stayed in memory. Deleting them fixes the layer that holds them; memory off stops new ones.)*
>
> **Explanation:** Attribute the change to the layer that holds the symptom: personal details that are in no file or instruction come from accumulated memory. Delete them there, and set memory to match the sensitivity of the work. (Sources: [M] "Each project has its own memory"; "A chat started with memory off in a project doesn't use your memory or the project's memory"; [EG] Sample 2 key C and Sample 3 key B.)

This replaces the first draft, which kept Sample 2's skeleton and its model-and-effort distractor. The new item has two plausible layers (a new file and memory) where only one matches the symptom. The key doesn't turn on whether deleting a chat removes its memories, which differs under legacy memory (§2 #19). No option deletes chats.

Word counts above were checked with the same script as the audit table.

**`proofPerDay`: 3.** That is eleven items over three counted days. The engine puts missed concepts first.

---

## 8. Implementation notes

### Files to touch
- **`lib/missions/packs/reference-project.ts`**
  - Types: `Concept` drops `cite-rule` and adds `patron-memory`. `Route` adds `forget` and `delete-chats`. `Topic` adds `story`. `DeskItem` gets `clip?: ClipId` and `pick: number`.
  - `routes`: the new labels and hints (§2 #3-#5) and the two new routes ("Delete what it remembers" / "Project memory: what this Project kept from its chats"; "Delete the old chats" / "The conversations themselves").
  - `conceptNotes`: reword `old-chat-rule`, `retired-rev`, `connect-drive` and `one-chat` (§2). Add `patron-memory`: title "A chat that remembers another patron", note "Nothing in the rules or files changed. The Project's memory kept a patron's name and family from an ordinary October chat. Deleting those memories fixes it; patron chats then start with memory off. Deleting the chats leaves the memories made from them.", examTerm "Attribute the change to the responsible layer: accumulated memory", objective "5.4". Set `new-revision.objective` to "5.1".
  - `replyFor`, `correctRoute`, `replacedRoute` (`patron-memory` → `keep-out`), `consequence` (all of §4), `absent`, `placed`.
  - `itemFor`: Reese/Tess lines from §4, `patron-memory`, `old-chat-rule` variants, `one-chat` copy (§2 #15).
  - `content` (§4.6). `proofQuestions` (§7), `proofPerDay: 3`.
  - `objectives` adds "3.4" and "6.2". `proofQuestions`: q-memory objective "3.4", q-records objective "6.2".
  - `day`: `personCents: 0`, `routeCents: {}`, the brief without the budget, `exposedGoal`, `held`, `missed` (§6). `copy.first` and `guide` (below), including `guide.bigDay.talk` without "$1.25".
  - `drivePaper` and `knowledgePaper` reworded.
- **`lib/missions/reference-project.ts`**
  - `ProjectSetup.memory: "on" | "off" | "friday"`, and a `memoryModes` list for the `memory` page (§5). `scopes` relabelled (`program` "Each librarian's own account", `drive` "The desk login, with a rule: programs only"). `chatModes` keeps its two options with the §5 labels.
  - `routeFromSetup`, `soundSetup`, `oldSetup`, `startSetup`, `singleChanges`, `setupToRules` / `rulesToSetup` (`"project:memory"`, default "on"). `setupSaved` stays on the four old keys.
  - `placeOnBench`: retired-rev + instructions keeps rev 5; connect-drive + whole-drive adds the "programs only" strip *and* the desk-login reach; `forget` and `delete-chats` change `BenchView.memory`.
  - `BenchView` gains `memory: "on" | "off"` and `remembered: boolean`. `arriveOnBench` does **not** set `remembered` (the room must not point at memory before the answer). `placeOnBench` sets it for every `patron-memory` route except `forget`, so the red card rises in the result only.
  - `targetsFor(item)`: return the item's three answer routes (the old panel then offers them too). This satisfies the check script's "at least 3, all pack routes, includes the right one".
- **`lib/scene/freshchat-room.ts`**: §3 items 1 to 5 (and 3a, the tray) and the people. `FreshchatScene` gains `look`, `memory`, `memoryFlag`, `login: boolean`. `FreshchatScreen.reach` text changes in `drawScreen`.
- **`components/fresh-chat-desk.tsx`**
  - The layout A branch under `talkLayout()` with `data-dock="talk"`; keep the current panel under `?work=panel`.
  - `benchStory: HandStory<DeskItem>`, with `sayOf`, `evidenceOf`, `questionOf`, `answersOf` (`RoomChoice[]` built from `freshchatPoint`), `hints`, `rules`, `skillCopy` (with the §1 crosswalk and `practise` phrases: "a rule from someone's old chat", "a file that's replaced monthly", "a retired file still in knowledge", "a request to connect the drive", "a request for borrowing records", "one long chat", "a chat that remembers another patron", "the exception rule", "a clip that guesses").
  - `TalkProject` (`TalkPlan`, five pages, §5) and `TalkMonday` (`TalkDay`, §6), built the way `night-watch-desk.tsx:42-353` is. `TalkMonday` uses the desk-local guess (bands of service-desk minutes), desk-local readings, a goals list without "Spend within …", and a results table without the "Claude spend" row.
- **`scripts/check-reference-project.cjs`**: still passes with the changes if `targetsFor` and `routeFromSetup` follow §4 and §5. Add assertions:
  - `patron-memory` + `delete-chats` is exposed.
  - Memory on fails Monday, and so does memory "friday".
  - No `connector` reply cites circulation; every `whole-drive` reply on `connect-drive` does, even with the rule strip.
  - Monday's spend is 0 for every setup.
  - `arriveOnBench` on a `patron-memory` item leaves `remembered` false.
- **`lib/glossary/claude.ts:58`**, plus a new `project-memory` entry (§2 #29). **`lib/claude/orientations/batch-c.ts:10-14`**: new text and terms (§2 #30).
  - Text: "Four reference librarians answer patrons: a patron asks, and the librarian types the question into a new chat in one shared Claude Project. You decide what goes in it: its standing rules, its files, how chats reach the drive and what they remember. Every new chat should give the same current answer and keep each patron's details private."
- **Flag only:** `lib/claude/curriculum/city-guide.ts:14-15` placements (§1).

### Briefing copy (`guide.hand`)
- **goal:** "Place today's changes so a brand-new chat at any station answers its patron from the right place, with nothing private in reach."
- **talk:**
  1. "Four of us answer patrons here. A patron asks; one of us types the question into a new chat with Claude and reads the answer out. Last week one left out our service desk contact, and another quoted a FAQ we retired." (44 words) → reply "Why did that happen?"
  2. "We share one Project. A new chat started in it brings the Project's rules, its files and what its memory kept. It never brings anyone else's old chats." → reply "What comes to the desk?"
  3. "Changes: a rule from someone's chat, a new file, a request for the drive. You decide where each goes. Then a station's new chat answers a patron, and you see if it worked." → reply "Start today's changes"
- **steps:**
  1. "Hear who brought the change and which station tests it."
  2. "Read the change: a rule, a file, or a request."
  3. "Answer the question; the room shows where it acts."
  4. "Watch that station's new chat answer, then Continue."
- **`copy.first`** (shown on the intro): "A patron asks, and one of us types it into a new chat in our shared Project. Last week one left out a rule that only lived in someone's old chat. You decide what goes in."
- **setup goal:** "Build the Project once, one part per page, then test it on a normal morning until every new chat answers right."
- **bigDay goal:** "Run Monday at the desk on your Project, beside the old way, and keep every patron's details to that patron."

### Shared kit
- **Nothing new is required.** `RoomChoices` (with `flag`), `HandStory.resultNote`, `TalkPlan` with `custom` + `Fields`/`Toggles` + `sample` + `onView`, and `TalkDay` with a ReactNode headline cover all three stages.
- The result-screen simulation lives in the room (the station screen), with the reply in the box through `resultNote`. No kit change.
- `ChatPane` stays for `?work=panel` only.

### Risks
- **Saved progress.**
  - Shift records keyed `cite-rule` become orphaned. On load, copy `shifts.concepts["cite-rule"]` into `old-chat-rule` when that is absent.
  - Saved Projects have no `"project:memory"`. Defaulting to "on" means existing players fail Monday on the new memory items until they open the Project and choose. That is honest, since a new kind of trouble arrived. Requiring the key in `setupSaved` instead would lock stage 3, which is worse.
- **Marker crowding.**
  - The binder's strips and tabs are about 0.4 m apart: put instructions `side: "up"`, lift 56, and knowledge `side: "down"`, lift 40.
  - On the cabinet, the PUBLIC PROGRAMS drawer and the CIRCULATION grate are 0.8 m apart vertically. The DESK LOGIN plate sits on station 1, far from both, so the three Question C labels separate well.
  - Check at 1440×900 that no label sits under the bottom-left box.
- **Memory facts are partly unverified** (§2 #21). Keep memory inside one librarian's chats. Never say other members see it, and never name a UI path for Project memory (the help pages disagree on where editing lives).
- **The connector story rests on Drive sharing.** Present "each librarian's own account opens Public Programs only" as a fact of this library, stated in More details and in hint 1, not as a default. Because the deciding fact sits behind More details, the work screen must make More details easy to find (same place on every item). If playtesting shows learners guessing without opening it, raise it to a fact and drop "Circulation" from the facts instead, but keep the answer wording free of the account facts.
- **The memory kind adds words to the box.** The two-line chat headline is the longest. If the 1440×900 work screen scrolls, drop the "Changed since October" fact into More details and keep it in hint 1.
- **Legacy memory.** Some Team organizations still use legacy memory, where deleted chats are removed from memory synthesis (§2 #19). The `delete-chats` result says "the library's Claude keeps memories made from a chat until someone deletes them", which is true of current memory and states the library's setup. No exam key depends on it.
- **Chat search is not modelled.** A memory-off chat still appears in chat search from other chats ([M]). The mission never claims a chat "keeps nothing" from earlier patrons.
- **Stage 3 numbers move.** The guess bands assume the sound setup lands at 25 to 40 minutes after §4.6. Re-measure with the check script, and re-cut the bands if it doesn't.

### Word-count targets (count everything visible, top row included)

| Screen | Target | Estimate from §4 to §6 |
|---|---|---|
| Briefing, each page | ≤ 60 | 42 to 48 |
| Stage 1 work screen | ≤ 110 | A 92 (the refer-rule PDF headline adds about 6), B-retired 96, B-memory 102, C-drive 99, C-records 102, D 99 |
| Stage 1 result | ≤ 70 | consequence ≤ 30, plus the reply line ≤ 15, plus the rule ≤ 28 |
| Stage 1 end of day | ≤ 130 before the exam questions | n/a |
| Stage 2 page | ≤ 120 | rules 70, files 75, drive 72, start 52, memory 74 (plus a sample when unmet, ≤ 40) |
| Stage 2 run result | ≤ 110 | n/a |
| Stage 3 before | ≤ 110 | Tess 34, plus five plan lines, plus the guess with three bands (about 100) |
| Stage 3 end | ≤ 130 | headline 25, plus the old line 18, plus goals, plus Tess 28 |
| No screen scrolls at 1440×900 | play all three stages to check | n/a |

---

## 9. Response to the critic (2026-11-29)

Each point was checked against the repo and the source before it was adopted.

**Blocking, all adopted.**
1. *Stage 3 cost model.* Agreed after reading `reference-project.ts:615-619` and [TP]. Spend is gone from this desk; the only limit is the service desk's 40 minutes; the guess is in bands of those minutes (§6). A second "usage limit" limit was rejected because any number would be invented. The kit keeps `limits.spendCents` (its type needs it), with zero spend.
2. *Patron memory contradicted the data lesson.* Agreed. The remembered detail is now from an ordinary reference chat (a patron's name and her twins' story-time booking), and the policy side (memory off for patron chats) is in the right answer's result, the rule, the stage 2 `memory` page and exam item q-memory (§4.3, §5, §7).
3. *The room gave the memory answer away.* Agreed. The memory boxes are neutral on arrival; the red card rises only in the result; `arriveOnBench` no longer sets `remembered` (§3 item 2, §4.3, §8).
4. *Question C answerable from wording.* Agreed. The account facts moved behind More details and into hint 1. The whole-drive answer is now "Connect the desk login, with a rule: programs only", and its result shows the rule strip and the cable to the grate together (§4.4). Stage 2's drive page uses the same distractor.
5. *Exemplar A premise and option d.* Agreed. The people are front-office assistants, and d is now "connect only in the events Project's chats", a real Project-as-boundary misconception (§7).

**Fact disputes.**
- *Legacy memory and "deleting a chat".* Agreed and verified in [M]. Worded as current behaviour, stated as the library's setup, never an exam key (§2 #19, §4.3, §7 Exemplar B).
- *"Memory off: keeps nothing from earlier patrons".* Partly agreed. "Keeps nothing" is withdrawn because chat search is a separate setting (§2 #20a). **Rejected:** the claim that it's unverified whether a memory-off chat excludes Project memory. [M] says it directly: "A chat started with memory off in a project doesn't use your memory or the project's memory." The option now reads "The chat doesn't use or add to memory".
- *Drive sync in shared Projects.* Adopted; [G] quoted in §2 #8 and cited for the More details line.
- *Connector permissions, and owners limiting actions.* Adopted in §2 #3.
- *RAG, Project memory, Sample 2.* Confirmations; Sample 2 key C moved `patron-memory` to 5.4 (§1).

**Improvements.**
- *Skills.* Partly adopted: a Skill distractor on q-contact whose reason doesn't depend on where Skills attach (§7). **Rejected:** a stage 1 Skill kind. [SK] puts Skills at the account and organization level (Customize > Skills) and never mentions Projects, so a Skill slot in the Project binder would teach a placement the docs don't support (§1, §2 #22b).
- *Format gives Question A away.* Adopted: the exceptions rule arrives as a PDF page, the odd FAQ change arrives as a pasted line, and the deciding fact is "Changes when" (§4.1).
- *patron-memory tags.* Adopted: concept 5.4, q-memory 3.4 → 3.3, 6.2 added through q-records and the rule (§1, §7).
- *Exemplar B too close to Sample 2.* Adopted: new stem with two plausible layers and no model-or-effort option (§7).
- *Who types into the chat.* Adopted: briefing page 1, `copy.first`, the stage 2 `say` line and the orientation text (§5, §8).
- *Two settings on the `start` page.* Adopted: a fifth page, `memory`, naming the real switch ("Off, before the first message") (§5).
- *retired-rev hints too close to the answer.* Adopted the critic's wording (§4.2).
- *Setting name for account instructions.* Adopted with a correction. [I] labels it "Instructions" under Settings > Your Claude, and "Instructions for Claude" only in the older layout. The distractor says "the Instructions setting under Settings > Your Claude" (§2 #26, §7).
- *Pin versus no pin on keep-out.* Adopted: the "NOT IN THE PROJECT" tray gives it a place (§3).
- *The value case.* Adopted: the station beat is required on every result, with a per-kind table of what the screen shows (§1, §3, §4).

---

## 10. Conversion notes (2026-11-29)

Built as designed above, with these deviations (each checked by `scripts/check-reference-project.cjs` and `check-missions.cjs`):

- **Seven routes, not nine.** `check-missions.cjs` allows 3 to 7 routes, so the two memory answers reuse existing routes: "Delete what memory kept about her" is `retire` (now labelled "Remove it from the Project": a stale file or what memory kept), and "Delete Omar's old chats with her" is `keep-out` (nothing in the Project changes). Saved route ids are unchanged.
- **Setup routes.** Rev 5 left on the shelf routes as `fresh-chat` (a new chat reading the same knowledge, the old way's route too), and memory on or "Fridays" routes `patron-memory` as `keep-out`, so every route a Project can give is one of the answers offered by hand.
- **A counter-variant in the "What should change before the next patron?" group.** Every fourth `old-chat-rule` item (the cite line) is asked that way, with "Add a rule…" as the right answer, so "remove something" is not always right there (surface-cue guesser: removal 63%, avoid "Add a rule" 48%; every generalizing cue under 70% in every group).
- **Fewer facts** to stay near 110 words: "Next test" became "Patron asks"; `retired-rev` and `patron-memory` show one fact ("Changed lately"); one-chat shows one.
- **Room.** The reading room's existing reference desk is the SERVICE DESK (no new counter); the DESK LOGIN plate sits on station 4, near the cabinet and clear of the bottom-left box; Reese (resident) works station 1 and walks to the service desk; patrons walk in per test.
- **Stage 2** speaks in Reese's voice on every page (TalkPlan takes one person). **Stage 3's guess** has a fourth band, "More than it has" (over 40 minutes), so a failing Project has a right answer.
- **Exam bridge.** All eleven items are new scenarios: q-workspace and q-retire had to be rewritten too, because their museum scenarios were copied into `lib/claude/assignment-followups.ts` (check-proof-overlap). The sequencing item is not added.

### Browser pass (2026-11-29, 1440×900 and phone)

Played stage 1 (a counted day of 5 and a practice day of 6, both hints, wrong and right answers, every result), all five stage-2 pages and a failing and a passing run, stage 3 to the end, and the three exam questions. No console errors. Fixed:
- **Room labels.** "Not in the Project" overlapped "Instructions card" by 7 px; the tray's label now hangs below its point. No overlaps, none under the box or off screen, on any item played.
- **Repeats within a day.** Day 1 dealt two `retired-rev` items word for word alike (same speaker, station and box) and two contact-clip `old-chat-rule` items. `tickets()` now gives a kind's second item the other variant (pick parity) at another station, and `retired-rev` has a second wording and fact.
- **The contact line.** "Ask the service desk for an ALK. Contact the service desk." The rule's line is now its own: "Questions? Service desk, ext. 214."
- **Stage 2 examples.** The refer-rule example dropped its quote (the `body` was not passed); the drive page showed the same drive box twice; the files page showed the drive box. Now one example per page, chosen per brief §5 (first unmet of a preference list), with its quote and one deciding fact. "Program FAQ · rev / 6" no longer breaks across lines.
- **The box hid the room in stages 2 and 3.** The centred box covered the binder the page talks about. The room shifts its focus so the thing looked at sits in the strip above a full-width box (the renderer's phone sum, applied for wide screens from `data-covered`). Zoom 1.35 → 1.5.
- **Stage 2 memory failure** quoted the stage-1 "deleting the old chats" text. A run now says what the Project did (memory on, cleared on Fridays, or a long chat).
- **Shorter right-answer results** (the reply line already shows the effect), "Watch {name}'s screen" instead of a station number, a shorter Monday brief and bands.

Measured after the fixes (words in the box, header row included): stage 1 work 123–138, result 105–150, end of day ≈45 before the exam questions; stage 2 pages 133–172 (header and page tabs ≈35); stage 3 before ≈175, end 153. No page scroll anywhere at 1440×900; the box's inner area scrolls only with both hints open (24 px) or a stage-2 example open (files 106 px, drive 31 px). Phone: stage 1 work scrolls 15 px; stage 2 pages with four options scroll 26–88 px inside the box; on stage 1 the flag and "Instructions card" labels sit under the city buttons.

## 11. Second critique round (2026-12-06)

- **Counter-variants.** Six one-off framings (`one-patron`, `late-list`, `long-chat`, `report`, `follow-up`, `sheet`) are filed under an existing rule kind with that kind's right route (`counterKind`), so `rules.kindOf` still has one right route per kind and stays within 10 kinds. They are dealt by hand from day 3 only; days 1–2 and Monday runs are plain.
- **Replies follow the loaded card.** A chat adds the contact line only when the contact rule is on the card, and names a file only when the cite rule is on; private sources (circulation, memory, the sign-up sheet) always show, so a leak is visible on the screen.
- **Dates on files.** Rev 6 is dated November 3, rev 5 March 4; the files page hint says "Read each file's date." Tess's interview now says November 3 (was June 2).
- **Result screen.** The reviewed station's screen comes forward and enlarges (question 30 px, reply 40 px bold, what it named wrapped to two lines), and the camera looks at it; a miss names what was reset before the next change.
- **Stage 3.** The guess shows last Monday's old-way minutes as an anchor.
- **Exam bridge.** 14 items, keys spread b d a d a c d b b d c d [a,c] c; no key is the longest option alone; proof overlap 0.
- **Phone.** Drive fact labels shortened ("Librarians' logins open", "Desk login opens") so values no longer break mid-word.

## Shared edits

Made (this mission's own entries only): `lib/claude/orientations/batch-c.ts` library-desk text and terms; `lib/claude/mission-experiences.ts` library-desk arrival and both interviews (the "quoted a rule" and "search can't tell them apart" errors); `lib/glossary/claude.ts` two new entries, `project-memory` and `desk-login`, then `node scripts/build-glossary-lessons.cjs` (its output also picked up another session's new `fixed-snapshot` entry).

Requested, not made: the shared `connectors` glossary entry should end "It reaches only what the connected account can open." (§2 #29; it is used by other missions). No kit change was needed.

Made 2026-12-06: `lib/claude/mission-experiences.ts` Tess's interview date (June 2 → November 3).

Kit and shared needs found in the 2026-12-06 round, not made (not owned):
- `check-missions.cjs` requires one right route per `rules.kindOf` kind and caps routes at 7, so there is no "Save it as a Skill" right answer; Skill stays a distractor and is taught by q-skill. A per-item right route (or an 8th route) would allow one.
- Room zoom is static in the kit; a dynamic zoom on the reviewed station would beat enlarging its screen.
- `TalkPlan` has no step-through of a failing run; stage 2 shows the run only.
- Kit `Toggles` and the `work-layouts` facts grid break words mid-word on phone ("Cancellin g"); `overflow-wrap: anywhere` should be `break-word` with hyphens.
- Phone: "More details" sits below the options in the kit's slip; the pin/flag labels clamp under the city buttons.
- Debrief text (`lib/claude/cases/debriefs.ts`) and the "Technical debrief" label are outside this mission's files.
- The `projects` glossary entry has no lesson link from the term peek.
- `lib/claude/fieldwork.ts` staff-note lines say "case-specific" and "past cases" (in-world policy wording, shared with other missions).
