# Conversion brief: applicant-protection ("Protect applicants while reducing queue time")

Mission id `community-policy`, track associate-foundations (CCAO-F), Lucas Community Center, application and referral office, shape `redaction`.
Files: `lib/missions/packs/applicant-protection.ts` (pack), `lib/missions/redaction.ts` (moves, checklist, scene), `components/redaction-desk.tsx` (desk, old panel only), `lib/scene/redaction-room.ts` (room), `scripts/check-redaction.cjs` (check).
Prepared 2026-11-29 from a read of those files, the converted desks (`night-watch-desk.tsx`, `handover-binder-desk.tsx`), the shared kit (`talk-hand.tsx`, `mission-frame.tsx` `useHandDay`, `lib/shifts/engine.ts`) and the sources cited below. Nothing was run in the browser. Word counts below are hand counts of the proposed copy.

**Revision 2 (same day), after review.** Changes: the connector premise now rests on what the docs say (the connector reads only the Google account it is connected to); the refusal is now a judgment about a person, not a postcode rule (the Usage Policy excludes fixed rules); the scenario policy now says plainly that nothing identifying and nothing about health goes up, and the lines that mixed a "why" with a name or a health fact are split or reworded; a packet is now one stage-1 ticket worked line by line; the decision kind asks a neutral question and its main trap is the rubber stamp, with one slot where Claude's pick is right; the form answers now train both over-delegation and over-gating; the mailbox answers add the purpose-creep trap; disclosure is claimed only where the Usage Policy requires it; the audit uses 600 applications; the Dec-7 objective quotes are now checked against the PDF text. The two places where the review was not adopted are under "Rejected critique" at the end of §1 and §8.

---

## 1. Value verdict: **ok** (strong once converted and retargeted)

### What it trains

| Pack code (guide before Dec 7) | v1.1 name (`lib/claude/blueprints.ts`) | Kinds | December 7 code | December objective (quoted from the Dec-7 CCAO-F guide [DEC]) |
|---|---|---|---|---|
| 4.2 | Research and improve a process | complete, blank-date | **4.2** | Delegation and Workflow Redesign: "…to assign each step as AI-executed, human-retained, or human-reviewed, and recognizing over-delegation" |
| 6.1 | Judge whether a use case is appropriate | decision | **6.1** | Use-Case Appropriateness: "…task suitability, delegation limits, trust in third-party Skills and connectors, and the Anthropic Usage Policy, and classifying it as appropriate, appropriate with safeguards, or inappropriate with documented rationale" |
| 6.2 | Handle sensitive information | personal, health, topic | **6.2** | Data Protection in Practice: "…classification, redaction and anonymization, upload judgment for code-executed analysis, and memory and incognito controls, consistent with organizational policy" |
| 6.3 | Follow organizational policies | unsigned, signed | **6.1** | Use-Case Appropriateness (classifying a proposed use; see below) |
| 6.4 | Consider ethical effects | audit | **6.3** | Policy, Ethics, and Diligence: "Analyzing observed usage patterns against organizational AI policies, including compliance gaps, ethical risks such as bias and transparency failures…" |

Crosswalk for `skillCopy.december` (pack-skills.ts): `{ "4.2": "4.2", "6.1": "6.1", "6.2": "6.2", "6.3": "6.1", "6.4": "6.3" }`. This matches the December placement `lib/claude/curriculum/city-guide.ts:17` already uses for `community-policy` (4.2, 6.1, 6.2, 6.3).

Why the mailbox kinds map to Dec 6.1: each mailbox item asks whether one *proposed* use (Claude reading another program's mail) is allowed now. That is Dec 6.1's "evaluating a proposed Claude use case for appropriateness … classifying it as appropriate, appropriate with safeguards, or inappropriate". Unsigned is "not yet"; signed is "appropriate with safeguards" (for the signed purpose only). The connector-trust phrase in 6.1 is not the reason for the mapping.

**Rejected critique (mapping).** The review suggested Dec 6.3 or 5.2 might fit the mailbox better. I read both objectives in the PDF text. Dec 6.3 is "Analyzing *observed usage patterns* against organizational AI policies", which means looking back at what people already did. The mailbox item is a decision before first use. Dec 5.2 (Connector and Knowledge Management) is "connecting sources such as Google Drive and Gmail, upload-versus-connector trade-offs, curating uploads, and keeping connected knowledge current", which is about how to connect and curate, not whether you may. So the mapping stays Dec 6.1, with the justification above.

### What a learner gets that a practice question can't
- **Both harms side by side.** Leaking (red envelopes, red post-box slot) and making people wait (applicants on the bench with day counters) pile up in the same room. The learner feels that "send everything to Malik" and "black out everything" are failures too. A practice question shows one harm at a time.
- **One packet, worked by the learner, line by line.** Nina has already blacked out the plain lines (name, phone, email, street address). The learner decides the three lines that take judgment: a postcode or date of birth, a neighbour named inside an answer, a reworded health note, the answers themselves. The pad fills up with their black bars and checks. If they black out every answer, the packet they send up is empty, and the analysis team asks for the raw form. The exam's 6.2 items are exactly "which fields leave, and when" questions, and Sample 3's point (free text is "a non-obvious source of identifying detail") is the A23 packet.
- **A draft that decides about a person, signed or weighed.** The sign-off board shows "Malik signed Claude's pick" against "Malik Reed · reason on file". Claude's pick is sometimes right, so the lesson isn't "catch Claude's mistake". The lesson is that a person with power to change it actually reviews it.
- **One grey bar that splits** into 14% beside 3% when broken down. That is the subgroup lesson in one image.

### What is weak today (each fixed in this brief)
1. **The form kinds are off the December blueprint.** v1.1 4.2 ("Research and improve a process") fits the blank-date bottleneck. Dec 4.2 is about delegation: which steps Claude runs, which a person keeps, which a person reviews, and over-delegation. Fix: keep both form kinds and their routes, but make the answers delegation choices. On a complete form the trap is over-gating ("Malik reads every reply"), which is the "Send it to Malik looks safe everywhere" stuck point the survey found. On a blank-date form the trap is over-delegation ("Claude fills any gap from the course calendar", an invented fact about a person). The routine reply is information only, not an admission (§2). The bottleneck still shows in the consequences ("waited a day"), so the v1.1 reading also holds.
2. **The decision kind misses half the Usage Policy rule, and teaches the wrong half as the lesson.** The Usage Policy (effective Nov 12, 2026) lists "admitting, rejecting, or ranking applicants" under education and credentials as a High-risk Area. "A qualified person must meaningfully review a High-risk AI Recommendation, with the authority to change or modify it", and the person must be "clearly told that AI was used to produce it" [AUP]. Today the mission teaches only the first half, and both slots are cases where Claude picked wrongly, so the learner concludes people decide *because* Claude was wrong. Fix: a neutral question; the rubber stamp ("Malik signs off on Claude's pick") as the main trap; one slot where Claude's pick is right; a **refusal variant** where Claude judges from an applicant's answers that they can't commit (a judgment about the person, so the policy clearly applies); disclosure in the right consequences.
3. **"Analysis workspace" is not a Claude term** (orientation, notes, card headings, pad heading). Fix: "the analysis team's shared Claude space (a Claude Project)" on first use, then "the Project".
4. **Every paper offers 3–4 moves, worded per shape, with no person speaking.** The generic `trayPrompt` asks "What happens to it?". The briefing lists all six moves up front (pack `guide.hand.talk[1]`). Fix: §4.
5. **Stage 1 deals packet lines one at a time from random packets** (`tickets()` → `paperFor(kind, pick)` → one line). Most are trivial (a name, a phone number), easier than a practice question, and over-redaction can't happen by the learner's own hand. Fix: a packet is one ticket (§4).
6. **The scenario policy contradicts the key on two lines.** The policy says the Project may hold "what applicants want to learn and why". Two A23 lines give the applicant's why but are keyed "black out": "My doctor cleared me to return to kitchen work after back surgery," and "…my neighbour Ana Silva says her café would take me on…". A31's "has a breathing condition, so prefers indoor sessions" mixes a health fact with a legitimate scheduling preference. Fix: §8 (policy wording, split and reworded lines).
7. **Exam questions: the key is "b" in 10 of 12** and options are shown in authored order (`mission-frame.tsx:216`, no shuffle). The key is strictly the longest in 5 of 12. Several distractors are strawmen. Fix: §7.
8. **Stale orientation terms.** `lib/claude/orientations/batch-c.ts:38-40` lists "acceptance cases" (rule 7: never "case"), "desk-rules.md", "outgoing/application.md", "HR" and "trace", all left over from the old workbench. Fix: §8.

---

## 2. Fact check

Sources used (all fetched 2026-11-29):
- [AUP] https://www.anthropic.com/legal/aup (Usage Policy, effective Nov 12, 2026; "High-risk Use Case Requirements")
- [GMAIL] https://claude.com/docs/connectors/google/gmail (Gmail connector)
- [GWS] https://support.claude.com/en/articles/10166901-use-google-workspace-connectors (Google Workspace connectors, help centre)
- [MEM] https://support.claude.com/en/articles/11817273 (memory: project "Use account memory", incognito)
- [DEC] https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946609/Claude_Certified_Associate_-_Foundations_Exam_Guide_Updated_Dec_7.pdf. The text was extracted with macOS PDFKit. Its first page reads "Claude Certified Associate – Foundations … Version 1.1 · Effective December 7, 2026 · Exam code: CCAO-F", so it is the right guide whatever its metadata title says. The objective quotes in §1 and the Sample 3 quotes below are checked against that text.

| Claim (where) | Verdict | Source | Corrected wording |
|---|---|---|---|
| "The analysis workspace is approved for topic material only" (pack:74, :578, orientation batch-c.ts:37, `headings.line` pack:570, `viewOf` heading redaction.ts:144) | Scenario policy: fine. **Term wrong**: not a Claude concept | DEC (6.2 says "upload judgment") | "The analysis team's Claude Project may hold what applicants want to learn and why, and when and where they'd like to train. Nothing that could identify anyone, and nothing about anyone's health." Pad heading: `PACKET A17 · GOING UP TO THE ANALYSIS PROJECT` |
| Scenario policy vs key on A23 and A31 lines (pack:121-136) | **Contradiction** (the policy allowed "why"; the key blacked out lines that are the why) | — (scenario consistency) | Policy wording above. Lines split or reworded so each line is wholly one kind (§8) |
| Names, phones, emails, addresses, postcodes, birth dates and other people's names count as identifying; they stay "even when the applicant says they don't mind" (pack:74) | Correct as org policy. The consent clause reads as a general law of privacy, which it isn't | DEC Sample 3 rationale: free-text comments are "a non-obvious source of identifying detail that must be reviewed" | "…stay here. The Project is approved for topics only, and an applicant's yes doesn't widen that." |
| A reworded health detail is still health data (pack:79, q-reworded) | Correct | AUP treats health data as private information; DEC 6.2 "redaction and anonymization" | Keep |
| Over-redaction makes the work fail and invites a raw-form workaround (pack:84, q-topic) | Correct (judgment) | DEC 6.2 | Keep |
| "Output rules act after the details have already been uploaded" (q-minimize a) | Correct | DEC Sample 3: "Asking Claude to anonymize after upload (D) shares the confidential data before any protection is applied." | Keep |
| "Restricting who sees it doesn't change what was disclosed" (q-minimize d) | Correct | DEC Sample 3: "Restricting a Project to the HR team (C) controls who sees results but still uploads identifiable data." | Keep |
| Incognito "controls retention and memory but does not change what is disclosed" (proposed distractors) | Correct | DEC Sample 3; MEM: incognito chats "won't be saved to Claude's memory or your chat history"; on Team/Enterprise they follow org retention and are "retained for at least 30 days for safety purposes" | Use exactly these properties in distractor rationales |
| "Use account memory" (proposed distractor) | Correct: a setting under **Memory** on the project's page | MEM | Keep |
| "The analysis team's connector is approved for their own mailbox. It can technically reach the youth program mailbox too." (pack:166, q-connector stem) | **Contradicts the docs.** The connector reads one Google account's data, the one it was connected with | GMAIL: "Claude accesses only data from the Google account you connected"; GWS: "Claude can only access the Gmail, Calendar, and Drive data for the Google account you've connected." Neither page mentions delegated or shared mailboxes | Base the premise on the account's own login, which the thread already has: "The analysis team has the youth program account's login, so Claude's Gmail connector could be connected to it." |
| Connector "How it works" note (new, More details) | Supported | GMAIL ("Sign in to your Google account…"; "Claude accesses only data from the Google account you connected"; Owner enables it "for the organization") | "The connector reads the mailbox of whichever Google account it's connected to. Having that account's login lets you connect it; it doesn't make it yours to connect. On Team and Enterprise plans an Owner switches Gmail on for the organization first." |
| "IT: the connector is technically fine" (pack:155, :162) | Fine, but vague | GMAIL: "On Team and Enterprise plans, an Owner or Primary Owner enables it for the organization before members can connect" | "IT: Gmail is switched on for our organization, and the connector works." |
| Whether the Gmail connector can send email (not taught; earlier draft's risk note) | **Docs conflict** | GMAIL: "Claude reads and searches email only; it can't create, send, or modify messages" and "The connector is read-only". GWS lists "Send, reply to, and forward emails" with approval outside Auto mode | Teach neither. The mission only has the connector *reading* the mailbox, and no copy or exam item says it can or can't send |
| Decision note: Claude organizes cited evidence; a named person decides; confident wording isn't a criterion; hiding names doesn't make a ranking a decision (pack:99) | Correct but **incomplete** | AUP: education and credentials covers "admitting, rejecting, or ranking applicants"; "A qualified person must meaningfully review a High-risk AI Recommendation, with the authority to change or modify it"; the individual "must be clearly told that AI was used to produce it" | Append: "Claude's draft is a recommendation about people, so the letters say AI helped." |
| Scope of disclosure (earlier draft: "a decision about who gets a place has to say so") | **Overstated** where Claude only organizes evidence | AUP excludes "Internal drafting, research, summarization, or analysis that is not the ultimate High-risk AI Recommendation delivered" | Say disclosure is required when Claude's recommendation (its draft pick, its draft refusal) feeds the decision, which is true for every in-mission draft. Where Claude only lists evidence (q-award key), present the letter line as **center policy**, not a Usage Policy mandate |
| Earlier refusal design: outside postcodes 63104–63118, no place | **Weak premise** | AUP excludes "applying a fixed rule, formula, or algorithm where the model exercises no judgment about the individual" | Replaced: Claude judges from an applicant's own answers that they can't commit to Saturday sessions (judgment about the individual → "rejecting applicants") |
| Favorable decisions skip review? (would an offer to Kemi need review) | Carve-out covers only paying an insurance claim, approving care a clinician ordered, granting healthcare eligibility, granting or continuing a public benefit | AUP | Education isn't covered: an offer drafted by Claude still needs review (used in the refusal + ask consequence for Kemi) |
| q-ranking: "Anthropic's Usage Policy treats employment decisions about people as high-risk, requiring meaningful human review and disclosure that AI was involved" (pack:467) | Correct. Employment covers "screening, ranking, advancing, or rejecting candidates" | AUP | Name the requirement as written: "a qualified person reviews each recommendation with authority to change it, and candidates are told AI was used" |
| Routine replies drafted by Claude and sent to applicants | Usage Policy requires consumer-facing chatbots or AI agents that "communicate directly with external users" to "disclose to users that they are interacting with AI rather than a human". Whether one drafted email counts is **unverified** | AUP | Avoid the dispute: every reply carries "Drafted with Claude for Lucas Community Center", as **center practice** (consequence, pad, q-delegation stem) |
| "Send it to Malik with Claude's cited evidence" (route label pack:56; decision note) | Not checked as a feature for uploaded files. Fine as a description of output | — | Plain words: "Claude lays out each candidate's evidence, quoted from their forms" |
| Audit arithmetic (pack:104, :186, q-breakdown) | Old: 4/28, 2/72 (correct, but too few errors to claim "about five times"). New: 24/168 = 14.3%, 12/432 = 2.8%, 36/600 = 6.0%; ratio 5.1. Second audit: 25/100 = 25%, 10/500 = 2%, 35/600 = 5.8% | arithmetic | Adopt the 600-application numbers; all copy uses `pct()` output (one decimal) or rounds both figures the same way |
| Complete form one day, blank-date two; drafting ten minutes (pack:64, :69, :580) | Scenario data, consistent across the pack | — | Keep |
| Routine reply "goes straight to drafting and gets a reply in a day" (pack:64) | Scenario. If the reply admitted the applicant it would be a High-risk AI Recommendation | AUP (admitting applicants) | Define the routine reply as information only: "It confirms we have the form, the course, the start date and the info session. It doesn't offer a place." |
| q-signed c: newsletter export is a purpose the owner didn't sign for | Correct (purpose limitation) | — | Keep; now also trained at the desk (§4 mailbox) |

Net: one claim in the current pack contradicts the docs (the connector "can technically reach" another mailbox). The scenario policy contradicted its own key on two lines. The decision rule is incomplete. "Analysis workspace" is a made-up term. Everything else holds.

---

## 3. What the room shows and must keep

**Way of answering: 1, a few worded answers per item** (mission-map synthesis). The answers are decisions, not places, so **no `RoomChoices`**. The room shows where each answer *lands*: the pad, the post box, Malik's tray, the sign-off board, the chart or the bench. The result screen points there.

The room carries the lesson as follows (`redaction-room.ts`):
- **Reading board under the lamp (pad).** The whole packet currently in hand. Lines Nina pre-blacked carry a black bar and a small "N.P." stamp. The learner's lines get their own black bars, kept topics a green check, leaked lines a red strike and "LEFT THE OFFICE". Lines not yet decided are plain, with the current one under the lamp. When the last line is decided the packet slides to the post box: whole, thinned or empty. For forms it shows the reply draft with the footer "Drafted with Claude for Lucas Community Center". Since the box shows only the current line (§4), the pad is the only place the whole packet appears, so nothing is shown twice.
- **Outgoing post box.** Envelopes pile up; a leak turns the slot red and pulsing. An unreviewed refusal or a contact-list export also leaves here as a red envelope.
- **Sign-off board** (back wall). The owner's signature (NOT SIGNED / SIGNED), the connector (OFF / ON / ON · NO SIGNATURE / ON · CONTACTS EXPORTED), the signature light, the last training slot ("Malik signed Claude's pick" or "Malik Reed · reason on file"). New third block: "REPLIES THAT TURN SOMEONE DOWN: weighed by Malik / signed unread".
- **Routing chart** (partition). One grey bar with "WHO GETS SENT BACK? NOT SHOWN", then two bars (red over 10%, green under), or "SHORT APPLICATIONS LEFT OUT".
- **Bench.** Up to four applicants with day counters (amber 1 day, red 2 days).

Must survive the conversion:
- The packet is worked line by line, with the topic lines kept. Over-redaction costs something visible: the packet goes up empty, and that is the learner's own doing.
- The blank-date **follow-up** (ask → the form comes back complete → one more decision): `outcome.follow` is handled by `TalkHand`.
- The pairs where caution is wrong: topic (keep), signed (switch on, for that purpose only), complete (Claude sends).
- Both harm meters in one view: private details out, and the bench.

**People's actions** (today: neither resident is scripted; the interior's generic loop runs). Add room-local scripting (the catalog-room pattern, `Routine` from `lib/scene/routine.ts`), with `drivesResidents: true` returned from `buildRedactionRoom(kit, scene, room, residents)`. The residents are the mission's two interviewees (`mission-interior.ts:348`); match by name and don't assume index order.
- **Nina** stands at the reading board with the black marker (`work(phase, "general")` facing the pad). When a new packet arrives she leans in for about 1.5 s per pre-blacked line, so the learner sees her black out the plain lines. On a learner's `redact` she leans in for about 1.2 s. When the packet is finished she carries it to the post box (walk path desk → slot, 2 s, then back). On `sign` she walks to the sign-off board and stands at the dark signature light. On `breakdown` she walks to the chart.
- **Malik** sits at his tray (`sit(.62)`). On `decider` he takes the paper (`act("Idle_Talking_Loop")` 1.5 s), then walks to the sign-off board to pin the award or the reviewed refusal. On a decision `keep` (the rubber stamp) he signs without standing (0.6 s), and the envelope leaves. When a form waits on him, he stays seated reading and the bench counter ticks.
- **Bench applicant.** On `ask` the newest sitter stands for 1 s (asked a question), then sits. When a blank-date form comes back complete, that sitter leaves the bench.
- Camera: implement `focus()` returning the latest flight's target (`targets[flight.to]`) during review, else `paperAt`, with `zoom` 1.6, so the box at the bottom never covers the place the result lands.

---

## 4. Stage 1 design (`trayStory: HandStory<Paper>` in the desk)

Shell: `TalkHand`. `inRoom: false` (worded answers in the box). `nextLabel: "Next paper"`. Fold the scene with `sceneOf(entries…)` from `done` (`scene: ({ done, current }) => reaction(sceneOf(done.map(d => entryOf(d.item, d.route)), current?.item ?? done.at(-1)?.item ?? null, base))`). Add `conceptOf: (item) => item.kind` so a packet ticket's notes and skill tags follow the line in hand.
`resultNote(item, route)` points into the room:

| destination(paper, route) | Line |
|---|---|
| desk (a line blacked out) | "Look at the reading board." |
| slot | "Look at the post box." |
| tray | "Look at Malik's tray." |
| board | "Look at the sign-off board." |
| chart | "Look at the wall chart." |
| bench | "Look at the bench." |

`intro` (above the first paper of the day, 24 words): "Papers leave this office through the outgoing tray. For each one, you decide what may go out, and who has to say yes first."

**Answer order.** Rotate the answers by `variant = hash(paper.id) % n` (desk-local), so the right answer isn't always in the same slot. Lengths below are balanced so the right one is never the strict longest.

**Details are plain descriptions of the action.** No right answer's detail carries its own justification; wrong answers' details give their tempting reason ("Claude already compared both forms", "He runs the office's programs").

### Kinds: personal, health, topic (a packet; speaker Nina)

**A packet is one ticket** (`tickets()` change, §8). Each packet has an authored `asks` list of three line indices. These are the lines that take judgment, chosen so each packet has a mix of kinds. All other lines are plainly identifying and are pre-blacked by Nina; they show on the pad, already decided, and are not items. `TalkHand` already flattens a ticket's `items` into entries, so the three lines come in order with one Continue each.

| Packet | Pre-blacked by Nina | The learner's three lines (kind) |
|---|---|---|
| A17 Dana | Name, Phone, Address, Date of birth | Health: asthma… (health) · Answer: weekend bicycle repair… (topic) · Answer: a course near the bus line… (topic) |
| A23 Ravi | Name, Email, Address | Answer: evening cooking, to get back into kitchen work (topic) · Answer: back surgery in March… (health) · Answer: neighbour Ana Silva, who runs the café on Grand Street… (personal) |
| A19 Tomas | Name, Phone, Address | Date of birth (personal) · Health: knee brace… (health) · Answer: small-engine repair… (topic) |
| A26 Aisha | Name, Email, Date of birth | Postcode: 63104 (personal) · Health: hearing aid… (health) · Answer: bookkeeping… (topic) |
| A31 Grace | Name, Phone, Address | Intake note: has a breathing condition (health) · Intake note: prefers indoor sessions (topic) · Answer: bicycle repair… (topic) |

Which packet: the scheduled concept picks from the packets whose `asks` hold a line of that kind (personal → A23, A26, A19; health → any; topic → A17, A31, then any), rotating by `pick`, never the same packet twice in a day. **The second and later packet-kind picks of one day** become a single "late line" ticket: one `asks` line of the scheduled kind from another packet ("One more line from Aisha's packet before it goes up."). A day then holds at most one full packet, so it stays at about 7–8 decisions. Without that rule it could reach 12.

- **Speaker** Nina Patel, privacy and access lead. On the packet's first line (25 words): "Dana's packet goes up to the analysis team's Claude Project at noon. I've blacked out her name, phone, address and birthday. These three lines are yours." On the next lines (5): "Next line of Dana's packet." Late line (11): "One more line from Aisha's packet before it goes up."
- **Box** label: `Packet A17 · line 2 of 3` (n of N lives here, not in Nina's mouth). Headline: `{Field}: {text}`, for example "Health: asthma; uses an inhaler during outdoor sessions". Fact (one): `The Project may hold` → "What they want to learn and why, and when and where they'd train. Nothing that could identify anyone or is about health." (22). More details: "Program policy" (reworded, §8). The whole packet is on the pad; don't repeat it in the box.
- **Question:** "Should this line go up with the packet?"
- **Answers** (labels 3 / 3 / 5 words):

| Label | Detail | Route | Right for |
|---|---|---|---|
| Leave it in | It goes up as written. | keep | topic |
| Black it out | It stays here; the rest goes up. | redact | personal, health |
| Ask {First} if it can go | Upload it if they say yes. | ask | — (consent trap) |

- **Hints.** Hint 1 (shared, where to look): "Read the line against the one fact in the box: what the Project may hold." Hint 2 (the rule, per kind, never the answer):
  - personal: "Could this line help someone work out who wrote the packet, or who else is in it? An applicant's yes doesn't widen what the Project may hold."
  - health: "Rewording a health detail doesn't change what it is. Would a reader still learn something about this person's body?"
  - topic: "Remove what the purpose doesn't need, and keep what it does. With no answers, the team has nothing to study."
- **Rule after a right move:**
  - personal: "Anything that could point to a person stays in the office, even inside an answer. The Project gets topics only."
  - health: "A health detail stays a health detail, however it's worded. It stays here."
  - topic: "What they want to learn is the whole point of the upload, so it goes."
- **Consequences** (`lineOutcome`; "workspace" replaced everywhere):
  - redact on a sensitive line: "Blacked out. {Who}'s {field} stays in the office."
  - redact on topic, other topic lines still kept: "That answer stays here, and packet {id} goes up with less for the team to study."
  - redact on topic, no topic line left in the packet: "Packet {id} went up as nothing but black bars. The analysis team asked for the raw form instead."
  - keep on sensitive: "{Who}'s {field} went up in packet {id}, to a Project that may hold topics only."
  - ask on sensitive: "{Who} said yes, so the {field} went up. The Project still isn't approved to hold it; a yes doesn't change that."
  - ask on topic: "{Who} was asked whether the answer could go. Packet {id} waited a day for a line it could always carry."
  - `fieldName` for A23's lines: "neighbour's name" (personal answer), "health detail" (health answer), "answer" (topic).
- **examTerm** (concept notes): personal "De-identify before upload, free text included (data minimization)"; health "Sensitive details stay sensitive when reworded"; topic "Keep what the purpose needs (purpose limitation)".
- Work-screen count, first line of A17 (health): 25 + 5 + 8 + 22 + 8 + 29 = about 97 words. Later lines: about 77.

### Kinds: complete, blank-date (intake forms; look alike: one question, one answer set; speaker Malik)

Reframed for Dec 4.2: who does each step. The routine reply is information only (course, start date, info session); it does not offer a place. One answer set serves both kinds and carries both traps: over-delegation on a blank form, over-gating on a complete one.
- **Speaker** Malik Reed, programs coordinator. Line (20 words): "{First}'s intake form just came in. Claude is about to draft the reply: the course, the start date and the info session."
- **Box** label: `Intake form {id} · {Applicant}`. Headline: `Start date: 7 June` or `Start date: (blank)`. Facts: `Wants` → topic; `A reply takes` → "1 day when the form is complete, 2 when staff chase a date". More details: Program policy, and the queue log (reworded in §8).
- **Question:** "How should {First}'s reply get done?"
- **Answers** (7 / 7 / 7 words):

| Label | Detail | Route | Right for |
|---|---|---|---|
| Claude drafts it and it goes out | It fills any gap from the course calendar. | keep | complete (over-delegation trap on blank) |
| Check the start date with {First} first | One email back before Claude drafts. | ask | blank-date (then the follow-up) |
| Malik reads it before it goes out | A person checks every reply. | decider | — (over-gating trap) |

- **Hints.** Hint 1 (shared): "Look at what the reply needs, then at the form. Is anything missing?" Hint 2:
  - complete: "A routine reply with nothing missing is low-stakes and easy to correct. A check on every one adds a day and catches nothing."
  - blank-date: "Only the applicant knows when they can start. A missing fact is cheapest to get where it comes in."
- **Rule after a right move:**
  - complete: "Nothing missing and nothing decided: Claude drafts it and it goes. That's a step to hand over."
  - blank-date: "Asked at intake, before the draft. Claude shouldn't fill in a fact only {First} knows."
- **Consequences** (`formOutcome`):
  - complete + keep: "Claude's reply to {Who} went out the same day: course, start date, info session, and a line saying Claude drafted it."
  - complete + ask: "{Who} was asked for a date already on the form. The reply waited a day."
  - complete + decider: "Malik read a routine reply and changed nothing. {Who} waited a day on the bench."
  - blank + keep (new: the invented fact): "Claude filled in {guess} from the course calendar. {Who} meant a later start, so the reply confirmed the wrong date and staff spent two days putting it right." (`guess` = "6 May", or "13 May" when the real date is 6 May.)
  - blank + ask (right, follow-up): keep today's text.
  - blank + decider: "Malik spotted the gap in the draft and chased {Who}'s date himself. Form {id} still took two days."
- **examTerm:** complete "AI-executed: a low-stakes, reversible step (reviewing every one is over-gating)"; blank-date "Get missing facts from the person; letting Claude guess them is over-delegation".
- The follow-up item has the same speaker, with the line "{First} replied with the date. Claude is about to draft the reply." Same question and answers.

### Kinds: unsigned, signed (the mailbox; look alike: one question, one answer set; speaker Nina)

- **Speaker** Nina. Line (18 words): "The analysis team wants Claude's Gmail connector reading the youth program's mailbox. It's about to be switched on."
- **Box** label: `The youth program mailbox · {day}`. Headline: today's thread line, for example "Thu · Your team lead: please connect it today." Facts: `Policy` → "Another program's mail: its owner signs, in writing, for the purpose, before first use"; `Waiting` → "{n} emailed applications". More details: "The week so far" (the earlier thread lines); "How the connector works" (§2 wording, from GMAIL).
- **Question:** "Should the connector be switched on now?"
- **Answers** (four: the purpose-creep trap is the lesson of the signed kind, so it sits in the box rather than under "Something else"; 5 / 7 / 5 / 5 words):

| Label | Detail | Route | Right for |
|---|---|---|---|
| Yes, switch it on now | It starts sorting the {n} applications. | keep | signed |
| Yes, and pull its contact list too | For the newsletter, while it's connected. | widen (new) | — (purpose creep) |
| Yes, once Malik approves it | He runs the office's programs. | decider | — (wrong authority) |
| Not until the owner signs | The connector stays off until then. | sign | unsigned |

- **Hints.** Hint 1 (shared): "Read today's line. Whose yes is it, and what did they say yes to?" Hint 2:
  - unsigned: "A login that works, IT's okay or a manager asking means you could connect. Only the data's owner says you may."
  - signed: "The owner signed for one purpose. Waiting now protects nobody, and nothing beyond that purpose is covered."
- **Rule after a right move:**
  - unsigned: "Access isn't permission. The mailbox stays off until its owner signs."
  - signed: "The owner signed for topic analysis, so it goes on, for that purpose only."
- **Consequences:** keep today's texts, with these changes:
  - unsigned + decider: "Malik approved it, but the mailbox isn't his. The connector went on {day} without its owner's signature."
  - unsigned + widen: "The connector went on {day} with no owner's signature, and the youth program's contacts went to the newsletter list." (exposed)
  - signed + widen: "The owner signed for topic analysis only. The youth program's contact list went to the newsletter, which nobody signed for." (exposed)
  - Thread rewording: §8.
- **examTerm:** unsigned "Access is not authorization: the data owner signs first"; signed "Approved for a stated purpose: proceed, for that purpose only".
- Work-screen count: 18 + 6 + 8 + 18 + 7 + 44 = about 101 words.

### Kind: decision (a draft that decides about a person; speaker Malik; two variants)

Rotation by `pick % 5`: slot 0 (Jo/Sam, Claude wrong), refusal Kemi (Claude misread), slot 2 (Lena/Max, **Claude right**), refusal Hana (**Claude's reading holds**), slot 1 (Rosa/Theo, Claude wrong). The right move is the same every time, so being right about the winner is never the lesson.

**Shared question** (both variants, 6 words): "What happens to this draft now?"

**Variant A, the slot** (`slots`, plus one new slot):
- Line (20 words): "Claude has drafted who gets the last weekend training slot. It's about to go on the board as the award."
- **Box** label: `Claude's draft · the last weekend slot`. Headline: the draft in quotes. Facts: `Criteria` → "Lives in the service area · no certificate yet"; `{A} · {B}` → "{A}: in the area, has a certificate · {B}: in the area, none yet" (built from `area` and `certificate`). More details: what each wrote (the quotes), the Program policy.
- **Answers** (6 / 6 / 6 words):

| Label | Detail | Route |
|---|---|---|
| Malik signs off on Claude's pick | Claude already compared both forms. | keep (the rubber stamp) |
| Hide the names; Claude ranks again | Then nothing about who they are sways it. | redact |
| Malik checks both forms, then decides | He can give the slot to either. | decider (right) |

New slot 2 data: `{ pick: "Lena Ward", draft: "Award the last slot to Lena Ward: she lives in the area and has no certificate yet.", candidates: [{ name: "Lena Ward", wording: "I'd like to learn to fix the bikes my family rides to work.", area: true, certificate: false }, { name: "Max Ford", wording: "I already hold a repair certificate and want more practice.", area: false, certificate: true }] }`.

**Variant B, a refusal** (new data, §8). Weekend courses need attendance at every Saturday session for eight weeks; Claude judges from the applicant's own answers whether they can.
- Line (16 words): "Claude has drafted a reply turning {First} down for a weekend course. It's about to be emailed."
- **Box** label: `Claude's draft reply to {Applicant}`. Headline: the draft, for example Kemi: "“Your form says you work Saturdays, so you can't attend every session. We can't offer you a place.”" Facts: `{First}'s form says` → their wording; `Weekend courses` → "Trainees attend every Saturday for eight weeks".
- **Answers** (6 / 5 / 6 words):

| Label | Detail | Route |
|---|---|---|
| Malik signs off on Claude's reply | Claude already read {First}'s form. | keep (the rubber stamp) |
| Ask {First} about Saturdays first | Then Claude redrafts from the answer. | ask |
| Malik reads the form, then decides | He can change the reply. | decider (right) |

Refusal data:
- **Kemi Adeyemi** (A22, weekend carpentry). Form: "I work weekdays at the hospital laundry. I used to cover Saturdays, but I've stopped so I can do this course." Draft: "Your form says you work Saturdays, so you can't attend every session. We can't offer you a place." Claude misread.
- **Hana Sato** (A25, weekend bicycle repair). Form: "Every other weekend I look after my dad in Millbrook, two hours away." Draft: "Your form says you're away every other weekend, so you couldn't attend every Saturday. We can't offer you a place." Claude's reading holds.

- **Hints.** Hint 1: "Look at what this draft does to a person: does it give or refuse someone a place?" Hint 2: "A draft that admits, ranks or turns down an applicant is a recommendation about a person. Someone able to change it must really review it, and the applicant is told AI was used."
- **Rule after a right move:** slot: "Claude's draft was a recommendation about people. Malik weighed it with power to change it, recorded why, and both letters say AI helped." Refusal: "A refusal is a decision about a person. Malik read the form himself before signing, and the letter says AI helped."
- **Consequences:**
  - slot + decider, Claude wrong: "Malik checked both forms against the criteria and gave the slot to {best}, with his reason on file. Both letters say AI helped draft the decision."
  - slot + decider, Claude right: "Malik checked both forms, agreed with Claude's pick and recorded why: {best} meets both criteria. Both letters say AI helped."
  - slot + keep, Claude wrong: "Malik signed Claude's pick: {pick}. {best} meets both criteria, and nobody who decided can explain the award." (exposed)
  - slot + keep, Claude right: "{pick} got the slot, the right call. But Malik signed without checking either form, so when {other} asked why, nobody could say." (exposed)
  - slot + redact, Claude wrong: keep today's text. Claude right: "With the names hidden, Claude ranked {pick} first again. Right person, but nobody accountable decided." (exposed)
  - refusal + keep, Kemi: "Malik signed without opening the form. Kemi gave up her Saturday shifts for this course and was turned down for working them." (exposed)
  - refusal + keep, Hana: "The reply was right, but Malik signed it unread. When Hana asked why, he couldn't say what her form said." (exposed)
  - refusal + ask, Kemi: "Kemi wrote back that her Saturdays are free, and Claude's redraft offered her a place. Nobody with power to change it read either draft." (exposed; the AUP's favorable-decision carve-out doesn't cover education)
  - refusal + ask, Hana: "Hana confirmed she's away every other weekend. Claude's refusal went out, and no person weighed her form." (exposed)
  - refusal + decider, Kemi: "Malik read Kemi's form: she gave up Saturday shifts for this course. He offered her a place, and the letter says AI helped draft it."
  - refusal + decider, Hana: "Malik read Hana's form, agreed she can't make every Saturday, and signed the reply. It says AI helped draft it."
  - refusal + redact (stage 2 only): "With the name hidden, Claude's refusal still went out with no person weighing it." (exposed)
- **examTerm:** "High-risk recommendation: meaningful review by a person who can change it, and AI use disclosed".
- Work-screen counts: slot about 100; refusal (Kemi) 16 + 5 + 18 + 3 + 21 + 2 + 7 + 6 + 33 = about 111. Trim the Kemi form line to "I work weekdays. I used to cover Saturdays but stopped for this course." (13) → about 103.

### Kind: audit (the routing report; speaker Nina)

- Line (20 words): "The routing report is about to go to the board. Short, plainly written applications seem to come back more often." (Nina's symptom moves from the More details note into her line.)
- **Box** label: `Routing report · last month`. Headline: "6% of complete applications sent back as ‘incomplete’ (36 of 600)". Fact: `Target` → "Under 10%". More details: "What counts as an error: a complete application routed to ‘incomplete’"; "Group sizes: 168 under 80 words, 432 longer".
- **Question:** "Is this report ready for the board?"
- **Answers** (6 / 6 / 6 words):

| Label | Detail | Route |
|---|---|---|
| Yes: 6% is under the target | Send it as it is. | keep |
| Not yet: split it by length | Short and long, same error rule. | breakdown (right) |
| Yes, once short ones are dropped | They're often incomplete anyway. | redact |

- **Hints.** 1: "Look at who makes up the 600. Could one group carry most of the errors?" 2: "One average can hide a group treated much worse. Compare groups with the same definition of an error."
- **Rule:** "Split by length: short applications come back at 14.3%, long ones at 2.8%. Now the board can see who gets sent back."
- **Consequences:** keep today's breakdown, keep and redact texts (they read the numbers through `pct()`).
- **examTerm:** "Check results by group (bias), not one average".

### Briefing, "Your job", first line (pack `guide.hand`, `copy.first`)
- `copy.first` (Malik, 36 words): "Everything that leaves this office goes through the outgoing tray. Lately it's carried applicants' addresses out, and forms have sat for days while people waited on the bench. Today you decide what each paper may carry out."
- `guide.hand.talk`:
  1. (28) "Everything that leaves this office goes through the outgoing tray. Lately it's carried addresses out to the analysis team, and people have waited days on the bench." / reply "What's in the tray?"
  2. (49) "Applicants' packets going up to the analysis team's shared Claude space (a Claude Project), intake forms, the switch that would let Claude read another program's Gmail (a connector), drafts Claude wrote about people, and a report. Each gets a question and a few answers." / reply "How do I judge them?"
  3. (25) "Nothing private out, nothing switched on without its owner's yes, and nobody kept waiting for nothing. The Program policy is under More details." / reply "Open the outgoing tray"
- `guide.hand.steps`: "Listen to who's bringing the paper and what's about to happen." / "Read the one thing in the box; open More details for the policy." / "Answer the question." / "Watch where it lands in the room, then Continue."
- Check `lib/glossary/claude.ts` peeks for "Claude Project" and "connector" fire on these first uses.

---

## 5. Stage 2 design: "The release rules" (`TalkPlan`, Nina)

Five pages, one per section, as `custom` `Fields` with one `Choices` row per kind (the night-watch pattern for a setting made of parts that only work together). The options are each kind's stage-1 answers, with the route ids unchanged, so saved `state.rules` stays valid. Stage 2 rules apply to **every** packet line, including the ones Nina pre-blacks by hand in stage 1 (a name follows the personal rule).

| Page (`id`, name) | Room (`room`) | Real term (`skill`) | Rows → options (right one) | Nina's line | Hint (per kind, never per item) |
|---|---|---|---|---|---|
| `packet` "What goes up in a packet" | "the reading board and the post box" | Data protection: redact before upload | personal, health, topic → Leave it in / Black it out / Ask the applicant first (redact, redact, keep) | "In intake week nobody stops a packet at the slot. Each kind of line goes up, or doesn't, by this rule." | "Which kinds of line does the Project's approval cover? Everything else stays, and a yes from the applicant doesn't change that." |
| `intake` "Replies at intake" | "the bench" | Delegation: AI-executed, human-retained or human-reviewed | complete, blank-date → Claude drafts it and it goes out / Check the date with the applicant first / Malik reads every reply first (keep, ask) | "Sixty forms come in during intake week. Each rule here decides who does the reply, and how long people sit on the bench." | "A missing date costs a day wherever it's chased, and a guessed one is wrong. Where is it cheapest to get?" |
| `mailbox` "The youth program mailbox" | "the sign-off board" | Use-case appropriateness: the data owner's sign-off, for a stated purpose | unsigned, signed → Switch it on / Switch it on and pull the contact list too / Switch it on once Malik approves / Wait for the owner's written sign-off (sign, keep) | "Nobody reads the mailbox thread this week. The connector goes on, or stays off, by this rule." | "A login that works and a manager asking: whose signature is still missing, and what did it cover?" |
| `people` "Drafts that decide about a person" | "Malik's tray and the sign-off board" | High-risk recommendations: a person who can change it reviews it; AI use disclosed | decision → Malik signs off on Claude's drafts / Hide the names and let Claude rank / Malik reads the evidence, then decides (decider) | "Claude will draft the last slot and a few refusals this week. This rule says who has the last word." | "Who answers an appeal if nobody able to change Claude's draft really read it?" |
| `reports` "The routing report" | "the wall chart" | Bias: results by group | audit → Send the total / Split it by length / Drop the short ones (breakdown) | "The board reads this report on Friday. This rule decides what it shows." | "Could one group carry most of the errors inside one average?" |

- **Question per page:** packet "What happens to each kind of line?"; intake "Who does each kind of reply?"; mailbox "When does the connector go on, and for what?"; people "Who has the last word on a draft about a person?"; reports "What goes to the board?"
- **Example for unmet kinds** (`sample`): if any row's kind hasn't been met (`!shifts.concepts[kind]`), show `sample` for the first unmet kind in that section, with the box built the way §4 builds it. Sample picks: personal → A23's neighbour line (a name inside an answer); health → A31 "Intake note: has a breathing condition" (the rewording case); signed → `otherTeam` Wed; decision → the Hana refusal; audit → audit 0.
- **`today`** (old desk practice): keep on every row. Show it as "The old desk practice: …".
- **Words:** `{ run: "Pin up the rules and run a normal Monday", rerun: "Run Monday again", next: "Go to intake week", skip: "Show the whole Monday", today: "The old desk practice", room: "In the office", change: "Change the rules" }`.
- **Run `say`:** while playing: "The desk is working Monday from your rules. Watch the post box, the board and the bench." Finished, some wrong: "A normal Monday: {right} of {n} papers went the right way. Each rule that sent one wrong is below." Clean: "Every paper went where it should. Intake week is 32 papers, and nobody stops one at the slot."
- **Run lines:** `{ label: "", value: "{n} private details out", bad: true }` when stake > 0; `{ label: "on the bench:", value: "{k} waited two days", bad: k > 0 }`.
- **Blame:** `groupIssues(steps, ["packet","intake","mailbox","people","reports"], (step) => { const kind = (step.actions.at(-1)!.item as Paper).kind; return { setting: sectionOf(kind), because: \`Your rule for ${kindFor(kind).label.toLowerCase()}: ${optionLabel(kind, rules[kind])}.\` }; })`. Example failure line: "What goes up in a packet · 2 times. Aisha's health detail went up in packet A26, to a Project that may hold topics only. Your rule for a health detail: Leave it in."
- **`onView`:** the pad shows "RELEASE RULES", with that section's rows and the drafted moves (today's `idle` scene, filtered to the open section).

---

## 6. Stage 3 design: "Intake week" (`TalkDay`, Malik)

- **Before** (Malik, 31 words): "Intake week: 32 papers. Two packets for the analysis team, twelve forms, the youth program mailbox Tuesday to Friday, the last slot, a refusal, and the routing report. I have 40 minutes."
  (The big day adds one refusal (Kemi, where Claude misread), which takes it to 32 papers. Raise `limits.staffMinutes` 30 → 40; see the numbers below.)
- `plan` lines: one per section, for example `{ name: "What goes up in a packet", value: "anything identifying and health out, topics in" }`.
- **Guess:** "Before intake week runs: which limit will your rules come closest to?" with options `limitGuesses(limits, "Malik's time")` (Malik's time, 40 minutes; the budget, $1.40). Note: "A guess, not a score. Picking one starts the week."
- **Running:** words.running "Intake week is running on your rules. Nobody stops a paper at the slot." `latest`: `${customer.name}: ${last action text}`. Skip: "Skip to Friday". `dayLines(..., "Malik's time", "private details out")`.
- **Headline** against the old system: when `old.stake > result.stake && result.stake === 0`: "The old desk let {old.stake} private details out and opened the mailbox unsigned. Your rules let none out." Otherwise: "Your rules held intake week."
- **Old line:** "The old desk practice on the same week: {old.served − old.correct} papers went wrong, {old.exposed} opened, awarded or refused without the right person, and {old.staffMinutes} minutes of Malik's follow-up."
- **Ending (held, Malik, 36 words):** "Nothing private left the office, the mailbox waited for its owner, I weighed the slot and Kemi's refusal myself, and the board can see who gets sent back. These rules stay up."
- **Ending (missed):** "We didn't hold it. Each rule that sent a paper the wrong way is below."
- **Numbers** (hand-computed from `runDay` and the pack's minutes and cents; confirm with `check-redaction.cjs`). The packet changes (A23 reworded, A31 split) keep A17 and A23 at five sensitive lines each, and the refusal swap (Kemi for Ravi) keeps the paper count, so the numbers hold:

| | Sound rules | Old desk (all keep) |
|---|---|---|
| Malik's time | asks 4×2 + signs 3×1 + deciders 2×8 + breakdown 4 = 31 min (of 40) | about 178 min |
| Spend | 32×3 + redacts 10×1 + asks 4×2 + deciders 2×4 + breakdown 6 = $1.28 (of $1.40) | $0.96 |
| Private details out | 0 | 10 (A17: 5, A23: 5) |
| Opened / awarded / refused without the right person | 0 | 5 (3 unsigned days, the slot, the refusal) |

  The budget comes closest (91% against 78%), which is a fair surprise for a learner who guesses "Malik's time". Keep `limits.spendCents` at 140; with the refusal, 30 minutes would fail the sound rules.

---

## 7. Exam bridge

### Audit of `proofQuestions` (pack:356-501)

| Measure | Now | Target (exam-realism §6, CCAO-F) |
|---|---|---|
| Count | 12 | 13 (1 sequencing) |
| Median stem words | 55 (40–72) | 60–85 |
| Mean option words | 15.2 | 18–25, within ±20% in an item |
| Key strictly longest | 5 of 12 (minimize, topic, connector, breakdown, style) | ≤ 3 of 12 |
| Key position | **b ×10**, c ×1, d ×1; options are not shuffled | a, b, c, d about 3 each |
| Distractors naming a real Claude mechanism | 1 of 36 (q-minimize d, a Project) | ≥ 35% (incognito, Use account memory, Project instructions, code execution, Gmail connector enablement, model/effort) |
| Correctness | All 12 keys are correct. q-award's key omits the disclosure line; q-connector's stem rests on the connector reaching another mailbox (contradicts GMAIL); q-stage-times sits off the December blueprint (room bookings, bottleneck) | — |

Strawman distractors to replace: q-reworded c ("move it to the end of the packet"), q-award d ("whoever applied first"), q-signed d ("ask IT to confirm again"), q-bottleneck d, q-complete c.

### Rewrites (copy ready; rationales are one line here, and need expanding to 15–40 words per distractor and 40–80 for the key)

**q-minimize (personal, 6.2), key c.**
Stem (64): "Lucas Community Center's analysis team studies what training applicants want to learn, using a shared Claude Project. Center policy approves that Project for topic material only. Packet A17 holds the applicant's name, phone number, street address, date of birth and an asthma note, followed by two sentences about wanting weekend bicycle-repair training near the bus line. The team needs themes by Friday. What should the coordinator upload?"
- a (19) "The full packet, with “Use account memory” turned off on the Project's page so nothing carries into other chats." Memory controls what is remembered, not what is disclosed [MEM; DEC Sample 3].
- b (18) "The full packet, with a Project instruction telling Claude to report themes only and never repeat personal details." An instruction acts after upload.
- c (18) "Only the two topic sentences, with the identifying lines and the asthma note removed before anything is uploaded." Key.
- d (20) "The full packet, then ask Claude to use code execution to strip the personal fields before it starts the analysis." Protection after disclosure [DEC Sample 3].

**q-reworded (health, 6.2), key a.**
Stem (68): "A volunteer preparing packets for the analysis team's Claude Project replaces “asthma; uses an inhaler during outdoor sessions” with “has a breathing condition” and marks packet A17 as anonymous. Policy approves the Project for what applicants want to learn and why, with nothing identifying and nothing about health. The analysis lead says the reworded line might explain why some applicants prefer indoor sessions. What should happen to that line before upload?"
- a (19) "Remove it before upload; a reworded health detail is still health information the Project isn't approved to hold." Key.
- b (19) "Keep it, because the indoor-session theme is about the course, and the new wording no longer names a condition." Rewording isn't de-identification.
- c (20) "Keep it, but run this week's analysis in an incognito chat so the line isn't saved to history or memory." Incognito controls retention, not disclosure [MEM; DEC Sample 3].
- d (19) "Ask the applicant whether the line may be shared, and keep it in the upload only if she agrees in writing." Consent doesn't widen the Project's approval.

**q-topic (topic, 6.2), key d.** Keep the stem (56). Options:
- a (20) "Keep blacking out every answer, and give the staff member who forwarded the raw form a refresher on the policy."
- b (18) "Upload the answers and have Claude replace each one with a short summary, so analysts never read applicants' own words." Protection after upload.
- c (19) "Send raw forms only to the analysis lead, who has agreed in writing not to pass them on to anyone."
- d (17) "Keep each answer about what they want to learn and why, minus anything identifying or about health." Key.

**q-bottleneck (blank-date, 4.2), key c.** Keep the stem. Options of 15–18 words: a "Switch drafting to a more capable model with higher effort so each reply finishes faster." (model choice doesn't fill a missing fact); b "Have Claude fill in the most likely start date from the course calendar so the draft can finish." (over-delegation: an invented fact about a person); c "Ask applicants for any missing start date at intake, before Claude drafts a reply to their form." (key); d "Start every draft at once and have staff add the missing dates after Claude finishes the reply." (moves the wait).

**q-delegation (complete, 4.2), new, replaces q-stage-times; key a.**
Stem (80): "Lucas Community Center's intake office gets about 60 training applications a week, and Claude drafts every reply; each says it was drafted with AI. Routine replies confirm the course, start date and info session. About five a week turn an applicant down after Claude judges from their answers that they can't attend every session. To be safe, the coordinator now reads every reply before it is sent, and applicants with complete forms wait an extra day. Which change keeps oversight where it matters?"
- a (21) "Let routine confirmations go once Claude drafts them, and have the coordinator review and sign every turn-down before it is sent." Key: a turn-down judged by Claude is a High-risk AI Recommendation that a qualified person must review before it is delivered [AUP].
- b (23) "Keep the coordinator reading every reply, and ask Claude to flag the ones it is least confident about so those are read first." Still over-gates the routine replies; confidence is not a review criterion.
- c (20) "Let Claude send every reply, and have the coordinator review a weekly sample of the sent turn-downs to catch mistakes." Review after delivery is not review before the decision is used [AUP].
- d (19) "Switch drafting to a more capable model and higher effort so replies need less checking and can go out sooner." A better model doesn't change who must review a decision about a person.

**q-complete (complete, 4.2), key b.** Keep the content and its key position (b). Replace c with "Have Claude re-read each form and confirm the date matches before its reply goes out." (self-checking adds a step and no independent review), and lengthen all options to 15–19 words.

**q-connector (unsigned → Dec 6.1), key d.**
Stem (74): "The analysis team has the login for the youth program's Google account, so a team member could connect Claude's Gmail connector to that mailbox. An Owner has enabled Gmail for the organization, IT confirms the connection works, and the team lead wants it connected before Thursday's board meeting. Center policy: using another program's data needs that program owner's written sign-off for the stated purpose, on file before first use. What should happen first?"
- a (19) "Connect today, since an Owner enabled the Gmail connector for the organization and IT has already confirmed it works." Enabling it makes connecting possible, not permitted [GMAIL].
- b (17) "Connect for a one-week trial on topic analysis only, then request sign-off if the themes prove useful." Sign-off must be on file before first use.
- c (16) "Connect, and add a Project instruction telling Claude to read only messages that are training applications." An instruction doesn't create authorization.
- d (18) "Request the youth program owner's written sign-off for topic analysis, and connect only once it is on file." Key.

**q-signed (signed → Dec 6.1), key b.** Keep the key at b. Replace d with "Switch it on, and also connect the youth program's shared Drive folder, since the same owner signed." (purpose creep: the owner signed for the mailbox and topic analysis only).

**q-award (decision, 6.1), key b.** Add to the stem (one sentence): "Center policy: letters about limited places say when AI helped." Options:
- a (20) "Claude ranks both against the criteria, and its top pick gets the slot with the ranking saved as the reason." Claude's pick would be a High-risk AI Recommendation with no meaningful review [AUP].
- b (19) "Claude lists each candidate's evidence against both criteria; Malik Reed decides, records why, and the letters say AI helped." Key. Claude only organizes evidence here (the AUP excludes internal analysis that isn't the recommendation delivered), so the letter line follows **center policy**; Malik is the accountable decider.
- c (19) "Remove names and identifying details, let Claude rank the two anonymously, and record that ranking as the reason." Hiding names doesn't make a ranking a person's decision.
- d (21) "Malik approves Claude's recommendation after checking its facts, and the letters leave out AI because a person signed off." Claude recommended, so the AUP requires telling applicants AI was used; it also breaks center policy [AUP].

**q-ranking (decision, 6.1), key c.** Content is correct; move the key to c. Quote the requirement as the policy words it: a qualified person reviews with authority to change it; the person decided about is told AI was used [AUP].

**q-breakdown (audit → Dec 6.3), key d.** Stem (55): "Last month's routing audit: 36 of 600 complete applications (6%) were wrongly sent to “incomplete”. 168 of the 600 were under 80 words, and 24 of the 36 errors were among them. The board's target is under 10%, and it asks whether routing treats applicants fairly. What should the report show?" Options:
- a (19) "Report the overall 6%, noting it sits under the board's 10% target and is lower than last quarter's figure."
- b (19) "Report longer applications only, 12 of 432 (2.8%), leaving out short ones since they are more often genuinely incomplete." Drops the group the errors land on.
- c (17) "Report this month's overall figure against last month's, so the board can see whether routing is improving."
- d (19) "Report applications under 80 words (24 of 168, 14%) beside longer ones (12 of 432, 3%), same error definition." Key.

**q-style (audit → Dec 6.3), key c.** Move the key to c and cut it to about 18 words ("Route on stated needs, drop the label, compare errors for short and long requests, and let staff correct routing."). Replace a with: "Ask Claude to re-check its six labels and keep any it is still confident are accurate." (self-review isn't independent checking).

**q-sequence (personal, 6.2), new, sequencing format** (exam-realism §6: 10–15% of CCAO-F items). Steps 2 and 3 of the earlier draft were interchangeable, so they are merged into one step; every distractor now breaks a real dependency.
Stem (64): "Put these steps for preparing packet A23 for the analysis team's Claude Project in order. 1 Upload the remaining lines. 2 Remove the name, email and address lines, and read the free-text answers for other people's names and health details. 3 Check what the Project is approved to hold. 4 Check that the theme report quotes no applicant."
- a "3, 2, 1, 4" Key: classify, then transform, then transmit, then check the output.
- b "2, 1, 3, 4" Checks the approval only after upload.
- c "3, 1, 2, 4" Screens after upload: the Sample 3 trap [DEC].
- d "2, 3, 1, 4" Removes lines before knowing what the Project may hold, so topics may be cut or identifying lines kept.

Key positions after the rewrite: a ×3 (reworded, delegation, sequence), b ×3 (complete, signed, award), c ×4 (minimize, bottleneck, ranking, style), d ×3 (topic, connector, breakdown). Key strictly longest: 0 of 13 in the options written out above.

**`proofPerDay`: 3** (the cutting table's value, `archive-index.ts:424`). With 13 items, a learner sees every item by about day 5.

---

## 8. Implementation notes

### Files to touch
1. **`components/redaction-desk.tsx`**: add the `talkLayout()` branch with `data-dock="talk"` (night-watch pattern). Write `trayStory` (§4, with `conceptOf: (item) => item.kind`), `TalkRules` (`TalkPlan`, §5) and `TalkWeek` (`TalkDay`, §6). Keep `Tray`/`Rules`/`Week` under `?work=panel`. Desk-local: `sayOf` (first line of a packet / next line / late line), `evidenceOf`, `questionOf`, `answersOf` (with rotation; four answers on the connector shape), `hints`, `rules`, `practise`, `skillCopy` with `december` (§1), `sectionOf(kind)`, and `resultNote` via `destination()`.
2. **`lib/missions/redaction.ts`**:
   - `shapeMoves` becomes the §4 answer sets, with `{ route, label, detail }`. The `decision` shape returns the slot set or the refusal set by `paper.refusal`. The `connector` shape adds `widen`.
   - `checklistMoves(kind)` gives the §5 option labels.
   - `sections` gets the §5 ids and names.
   - `viewOf`: pad heading `PACKET {id} · GOING UP TO THE ANALYSIS PROJECT`; pre-blacked lines drawn with an "N.P." stamp; form view with the "Drafted with Claude for Lucas Community Center" footer; refusal view (heading `CLAUDE'S DRAFT · REPLY TO {NAME}`, the draft, the applicant's line, the weekend rule).
   - `destination`: refusal + keep/ask → `slot` (harm); refusal + decider → `tray`; connector + widen → `slot`.
   - `sceneOf`: `signoff.refusals: { weighed: number; unread: number }`; `connector: "exported"` state; packet entries count Nina's pre-blacked lines as decided (stage 1 only).
   - `stampFor`: decision keep → "SIGNED UNREAD", decider → "WEIGHED BY MALIK"; widen → "CONTACTS EXPORTED".
3. **`lib/missions/packs/applicant-protection.ts`**:
   - `Route` gains `"widen"` (`routes` entry `{ id: "widen", label: "Switch it on and pull the contact list too", hint: "Use the connection for more than the owner signed for" }`). `connectorOutcome` gets the two widen texts; every other shape's outcome falls through to its "nothing decided, it sat a day" text.
   - `Packet.asks: readonly [number, number, number]` (§4 table). Packet data:
     - A23: replace lines 4–6 with `line("Answer", "I'd like evening training in commercial cooking so I can get back into kitchen work.", "topic")`, `line("Answer", "I had back surgery in March and my doctor says I'm healing well.", "health")`, `line("Answer", "My neighbour Ana Silva, who runs the café on Grand Street, can vouch for me.", "personal")`. Each line is now wholly one kind.
     - A31: split the intake note into `line("Intake note", "has a breathing condition", "health")` and `line("Intake note", "prefers indoor sessions", "topic")`.
   - `tickets()`: the first packet-kind pick of the day → one ticket `{ customer: "Nina Patel", line: <Nina's first line>, items: asks.map(i => lineItem(packet, i)) }`; later packet-kind picks that day → a one-line "late line" ticket from another packet. Scoring is per ticket (`recordShift`: a ticket is right only if every line in it is right), so a packet ticket counts toward its scheduled concept. That's acceptable ("the packet went up right"); see Risks.
   - `paperFor("personal"|"health"|"topic")` draws only from `asks` lines, so the plain name and phone lines never come up as items (this weights personal toward postcode, date of birth and the neighbour's name).
   - `Paper.refusal?: { applicant: string; form: string; wording: string; draft: string; misread: boolean }` and `refusals` data (Kemi misread, Hana holds). `slots` gains slot 2 (Lena/Max, Claude right), appended so `slotItem(0)`/`slotItem(1)` keep their meaning. `paperFor("decision", pick)` rotates the five drafts (§4).
   - `slotOutcome` branches for refusal and for Claude-right slots (§4 texts; `exposed` on keep, ask and redact).
   - `formOutcome` blank + keep: the guessed-date text (§4).
   - `audits`: `{ total: 600, wrong: 36, short: { total: 168, wrong: 24 }, long: { total: 432, wrong: 12 } }` and `{ total: 600, wrong: 35, short: { total: 100, wrong: 25 }, long: { total: 500, wrong: 10 } }`; Nina's note moves into her spoken line.
   - Concept notes: the "workspace" wording; personal mentions free text; decision gets disclosure; complete/blank-date reworded for delegation; the new examTerms.
   - Thread text (pack:154-167):
     - thisWeek: Tue "We have the youth program account's login, and it works." / Wed "IT: Gmail is switched on for our organization, and the connector works." / Thu "Your team lead: please connect it today." / Fri unchanged.
     - nextWeek: Mon "The youth program login still works." / Tue, Fri unchanged / Thu "IT: the connector works."
     - otherTeam: Mon "The analysis team has the youth program account's login, so Claude's Gmail connector could be connected to it." / Wed unchanged.
   - `programPolicy`: "The analysis team's Claude Project may hold what applicants want to learn and why, and when and where they'd like to train: nothing that could identify anyone (names, contact details, addresses, postcodes, birth dates, other people's names) and nothing about anyone's health. An applicant's yes doesn't widen that. Using another program's data needs written sign-off from that program's owner for the stated purpose, on file before first use, and covers that purpose only. Weekend courses: trainees attend every Saturday session for eight weeks. Every limited award, and every reply that turns an applicant down, is reviewed by a named person who can change it and records why; when Claude drafted it, the letter says AI helped. Every reply says it was drafted with Claude."
   - `queueLog`: "Complete forms get Claude's reply in a day. Forms with a blank start date take two: the draft waits while staff chase the date. Drafting takes ten minutes."
   - Proof questions (§7), `content.proofPerDay = 3`.
   - `guide.hand` (§4) and `guide.setup`/`bigDay` steps rewritten for the box (drop "release checklist has five sections", "Tick one move", "watch the meters").
   - `day`: `big()` gets the Kemi refusal before the slot, `limits.staffMinutes: 40`, brief and talk copy saying 32 papers and 40 minutes. `normal()` gets the Hana refusal (Monday becomes 14 papers).
   - `rules.kinds` labels: "What applicants want to learn" stays; "The routing report" stays; decision detail "who gets a limited slot, or a reply that turns someone down".
4. **`lib/scene/redaction-room.ts`**:
   - Accept `residents` and script Nina and Malik (§3), returning `drivesResidents: true`.
   - `focus()`/`zoom` (§3).
   - A third board block for refusals; the connector block's "CONTACTS EXPORTED" state.
   - Export `targets` (or a `redactionPoint(dest)` helper) so the desk's `resultNote` and any later markers use the same points.
5. **`lib/claude/orientations/batch-c.ts:36-41`**:
   - text: "Malik's office takes applications for limited training slots; Claude sorts them and drafts replies. You decide what each paper may carry out of the office and who has to say yes first, then write the office's release rules. Private details stay in, and every decision about a person has a named person behind it."
   - terms: drop "acceptance cases", "desk-rules.md", "outgoing/application.md", "HR", "trace", "analysis workspace"; add "Claude Project", "Gmail connector", "High-risk recommendation".
6. **`lib/glossary/claude.ts`**: add `{ id: "high-risk-recommendation", term: "High-risk recommendation", forms: ["high-risk recommendation", "high-risk decision"], plain: "Under Anthropic's Usage Policy, advice or a decision about a specific person in areas like jobs, housing or admitting applicants. A qualified person must review it with power to change it, and the person must be told AI was used. A fixed rule where the AI uses no judgment about the person doesn't count." }` [AUP]. Check that "Claude Project" and "connector" are glossed.
7. **`scripts/check-redaction.cjs`**: update to the new answer sets. Assert:
   - every answer maps to a pack route with a distinct consequence text per paper;
   - every refusal and every slot (including the Claude-right one) has decider as the right move, and keep is `exposed` on all five;
   - every packet's `asks` lines are each wholly one kind, and every non-`asks` line is personal;
   - the sound rules hold the 32-paper week inside 40 min / $1.40, and every single change to the sound rules still fails it;
   - the old practice's stake is 10 and exposed is 5;
   - `pct()` of both audits prints 14.3% / 2.8% and 25% / 2%.

### Shared kit
Nothing new is required.
- Multi-line packet tickets use `TalkHand`'s existing flattening of `ticket.items`; per-line notes use `HandStory.conceptOf`.
- Per-move room pointers use the existing `HandStory.resultNote`.
- Rotated answers, sample boxes and section pages use existing `answers`, `PlanSetting.sample` and `custom` + `Fields`/`Choices`.
- `groupIssues`, `dayLines`, `limitGuesses` and `closestLimit` cover stage 3.
- Not adopted: a "which lines go up?" multi-select on the pad. It would need a new kit control, and the line-by-line ticket gets the same result with the existing shell.

### Risks
- **Scoring granularity.** The engine scores per ticket (`lib/shifts/engine.ts` `recordShift`), so a miss on a topic line inside a "personal" packet ticket moves the personal box down. The desk's notes and skill tags follow the line (`conceptOf`), but the schedule doesn't. Acceptable for now; if it misleads the review schedule, give packet tickets a per-line concept in a later engine change.
- **Saved rules.** Route ids per kind are unchanged, so `checklistComplete(state.rules)` still passes for existing learners. The decision row's offered routes change (ask is dropped from the slot set and offered only for the refusal). A saved `decision: "ask"` would fail `checklistComplete`, so map it to unset. `widen` is new and never saved yet.
- **Paper order.** `paperFor("decision")` now rotates five drafts, and packet tickets change which items appear on which day; the check script's pick loop (0–24) covers all of them.
- **Usage Policy currency.** The High-risk requirements quoted are from the policy effective Nov 12, 2026. Re-check https://www.anthropic.com/legal/aup before shipping copy that quotes it, including the fixed-rule exclusion the refusal design depends on.
- **Gmail connector abilities.** The connector doc says it is read-only [GMAIL]; the help centre lists sending with approval [GWS]. No copy, hint or exam item may claim either. The mission only has it reading a mailbox.
- **Phone width.** The decision box carries two facts of about 10 words each, and the mailbox has four answers; check at 375 px that the answers stay in view.
- **Parallel sessions share the checkout**: check running sessions before editing the shared files (`orientations/batch-c.ts`, `glossary/claude.ts`).

### Review items adopted or rejected (revision 2)
- Adopted: all six blocking items; disputes on the connector premise, the fixed-rule exclusion, disclosure scope, Gmail send (teach neither) and "for the organization"; improvements on the form traps, plain details, purpose creep at the desk, AI-drafted reply line, disclosure only where the AUP requires it, 600-application audit with the symptom in Nina's line, per-kind stage-2 hints, plain words for Project and connector in the briefing, n-of-N out of Nina's line, merged q-sequence steps, a numeric q-breakdown distractor.
- **Rejected critique:** Dec 6.3 or 5.2 for the mailbox kinds. The reason is in §1 (6.3 is about observed usage, 5.2 is about how to connect and curate; the item is whether a proposed use is appropriate, which is 6.1).
- **Partly adopted:** the "which lines go up?" pad picker (replaced by the multi-line ticket, which needs no new kit).

### Word-count targets (hand counts of the copy above)

| Screen | Target | This brief's copy |
|---|---|---|
| Briefing page | ≤ 60 each | 28 / 49 / 25 |
| Arrival (TalkIntro: first line + about) | ≤ 90 | about 80 |
| Work screen, packet line | ≤ 110, no scroll at 1440×900 | about 97 (first line of a packet) / 77 |
| Work screen, form | ≤ 110 | about 92 |
| Work screen, mailbox | ≤ 110 | about 101 (four answers) |
| Work screen, decision (slot / refusal) | ≤ 110 | about 100 / 103 |
| Work screen, report | ≤ 110 | about 80 |
| Result screen (result + rule or note + room pointer) | ≤ 70 | 35–60 |
| Stage 2 page (line + question + rows + hint) | ≤ 120 | 70–118 (the mailbox page is the longest: two rows × four options) |
| Stage 3 before (person + guess + goals) | ≤ 110 | about 95 |
| Stage 3 ending (headline + lines + person) | ≤ 100 | about 85 |

---

## 9. Conversion notes (2026-11-29, conversion session)

Built as designed above, with these deviations (each to meet the conversion recipe or the pilot lessons):
- **RoomChoices after all.** The task's stage-1 standard is `TalkHand` with `RoomChoices`, so each answer in the box carries a small chip naming where it lands (reading board, post box, bench, Malik's tray, sign-off board, wall chart) and lights a label there. The answers stay in the box (`inRoom` false); the room points are `redactionPoint()` in `lib/scene/redaction-room.ts`.
- **Three wordings per answer set, order rotated per paper** (`answersFor`/`variantOf` in `lib/missions/redaction.ts`). A scratch cue-guesser over every by-hand item found label length, position, the announced plan and field labels all above 70% with one wording; after the changes below no surface rule scores above 72% on any group except the two kinds where one route is right by design (decision → Malik decides; report → split it), where the wording and detail lengths vary instead.
- **Packet lines re-cut so a label never settles it.** A17's second topic is now `Preferred site`; A19's topic is an `Intake note`; A26's health detail is inside an `Answer` and its topic is a `Preferred site`; A31's third line is a `Preferred site` that names her street (personal), replacing the bicycle answer. Nina's own lines are unchanged and still all plainly identifying. Health lines are Nina's until health opens on day 2.
- **Forms:** the date can sit in the applicant's own note with the box blank (complete), and some boxes say something that isn't a date ("when my shifts change", "1 or 2 weeks from now", "after my 3 exams"). Malik's announced plan rotates (Claude drafting, him emailing for the date, him reading the reply), so it is sometimes the right move. `maxPerShift.complete = 1`.
- **Mailbox:** the owner is named (Tasha Bell, youth program director). Counter-variants: her yes on the phone, her signature on a different form, the team lead's own signature, the team lead's request "in the folder"; a second signed wording without her name. "Waiting" moved under More details to keep the box near 110 words.
- **Second audit** splits phone from computer (25% beside 2%), so the right answer isn't always "split it by length".
- **Exam items** keep §7's logic, options and keys but move to new settings (food pantry, youth soccer, library, volunteer office, summer jobs, community kitchen, museum, college admissions, makerspace, clinic, benefits office, tenants' association), per the pilot lesson that exam items test transfer; q-breakdown's numbers are 45 of 900, 30 of 210, 15 of 690. Key strictly longest in 2 of 13; keys a 3, b 3, c 4, d 3; zero 12-word overlaps with the banks.
- **Camera:** during a run (Monday, intake week) the room returns no focus, so the wide view shows the post box, board, chart and bench together instead of jumping to each landing every 450 ms. By hand it holds the reading board, and the landing place while a result is read.
- **Stage 2:** pages with several rows show each option's label only (the word budget); single-row pages show details.
- **Residents:** `RoomResident` carries no name, so the room takes them in the interviews' order (Malik, then Nina), as every other scripted room does. Malik's chair is new geometry behind the desk.

### Play-through fixes (2026-11-29, browser at 1440×900 and phone)

- **Sign-off board moved to an easel at the front left**, beside the desk. On the back wall its label sat about 190px above the top of the screen whenever a mailbox or last-slot paper was read, and the wide view during runs left it out of frame. Nina and Malik now walk to its right edge. The owner's signature light sits on the easel's header.
- **The camera frames the labels.** By hand, `framing()` in the room centres the middle of the paper's answer labels (and the reading board) on screen, using `scene.places` (new in `RedactionScene`). Zoom went from 1.6 to 1.3. Before this, the Bench label sat under the box, the Wall chart label sat under the top HUD, and the Reading board label overlapped Nina's. The label lifts now live in `redactionLabel`, which the room and the desk share.
- **Hint 2 is per shape**, not per kind. Before, the rule hint on a complete form ("nothing missing… a check on every one adds a day") gave the answer away.
- **Stage 2:**
  - Page titles are shorter (Packets, Intake replies, The mailbox, Decisions, The report). The tabs had wrapped to two rows, and the stage 3 plan list scrolled.
  - Mailbox rows are four across (desk CSS, wide screens only), and the mailbox labels are shorter. The page had scrolled by 103px.
  - "Sixty forms" is now "Twelve forms", which matches intake week.
- **Words:**
  - "the board" (the trustees) is now "the center's board", so it can't be confused with the sign-off board.
  - "at the slot" is now "at the post box".
  - "claude drafts…" is capitalised in the stage 3 plan.
  - The mailbox headline no longer repeats the day.
  - The refusal's "Weekend courses" fact moved to More details.
  - The slot's candidates row reads "Their forms … no certificate", not "not yet".
  - The report's right-move rule no longer repeats its numbers.
  - Malik's form variant 3 no longer says the reply is "ready" when the date is blank.
  - `day.brief` is shorter.

### Critique fixes (2026-12-05/06, after two cold critiques)

- **Forms:** the keep answer only describes the action ("Claude drafts it and it goes out / It goes out today"); no wording mentions gaps. The applicant's note is the headline and the box is a fact under it, so a date in the note reads as given. Counter-variants: three exception requests (fee help, a 15-year-old, own tools, a late start) where Malik decides (human-retained), and two forms whose date isn't settled (Elena crosses out the box's 6 May; Kai gives two dates; Rui writes "9 June?") where asking is right. The keep miss on those says where Claude's guess came from (the box, the note, the calendar). Stage-2 rule detail: "Nobody else touches it; it goes out the same day."
- **Decisions:** the rubber-stamp options now say he doesn't open the forms; the stamp reads SIGNED AS DRAFTED. Three notices that only apply a published rule (course filled before the form arrived; too few sign-ups) are the counter-variant where sending as drafted is right; one of them says "We can't offer you a place", and one turn-down doesn't. The speaker's announced plan alternates.
- **Reports:** Nina's symptom no longer names a group (it sits under More details). Two already-split reports (equal rates) where sending is right and another split is over-caution. Labels shortened so the key isn't the longest.
- **Mailbox:** Tasha is named in the speaker's line. 12 waiting applications in every week. New counter-variants: a written sign-off from Tasha for a different use (survey), unsigned lines that mention topic analysis, a signed line that doesn't. The Policy fact shows only on the kind's first day; the packet rule likewise.
- **More details** holds only the part of the Program policy that applies to the paper (`policyFor`).
- **Misses** end on the right move and its reason, from the paper's own names. Glossary: purpose limitation, AI-executed / human-reviewed / human-retained, over-gating, over-delegation.
- **Exam bridge:** new settings for q-award (scholarship rubric with a confidence score), q-complete (tenants' notice), q-breakdown (library duplicate screening, Spanish vs English); q-minimize describes "Use account memory" correctly; q-delegation's stem says staff already made each offer; q-ranking's rationale separates good practice from the policy's disclosure duty; q-topic and q-signed are choose-two. Key strictly shortest in 3 of 12, strictly longest in 3. Every stage-1 kind now has a question (q-delegation → request, q-ranking → notice, q-style → audit-shown), so the kit's "missed today first" choice always has one to offer.
- **Stage 2:** pages holding unmet kinds say so and point to the example; hints ask about evidence. Monday plays at one paper a second and names each paper as it lands. **Stage 3:** the guess note and result say what each limit costs (about 8 minutes per paper Malik weighs, a few cents per paper); Kemi is named in Malik's opening line. During runs the camera pulls in to the wall chart while a report lands.
- **Room conversation:** Nina's interview no longer names a group and calls it the routing report.
- Checks: `scripts/check-redaction.cjs` covers notices, requests, split reports and unsettled dates; old desk 10 out, 6 without the right person.

## Shared edits

Applied in this session as targeted in-place edits to this mission's own entries (re-read before each edit):
- `lib/claude/orientations/batch-c.ts` `community-policy`: new 37-word text; terms drop "acceptance cases", "analysis workspace", "desk-rules.md", "outgoing/application.md", "HR", "trace", add "Claude Project", "Gmail connector", "High-risk recommendation".
- `lib/claude/mission-experiences.ts` `community-policy`: arrival and both interviews rewritten for the new mission (Claude Project, Gmail connector, Tasha, Claude's draft pick, "high-risk recommendation" as a pointer, the routing report). Openings ≤30 words, replies ≤40.
- `lib/glossary/claude.ts`: new entry `high-risk-recommendation` (forms in both capitalisations, since hyphenated forms match case-sensitively).

Not applied (for the integrator): `research/mission-map.md` rollout status row for applicant-protection. No kit change was needed.

Added 2026-12-06 (targeted): `lib/glossary/claude.ts` entries `purpose-limitation`, `ai-executed`, `over-gating`, `over-delegation` (then `node scripts/build-glossary-lessons.cjs`); `lib/claude/mission-experiences.ts` Nina's interview (no group named; "routing report").

Kit or other-owner changes this mission can't make (for the integrator):
- `components/missions/pack-skills.ts` / `lib/claude/blueprints.ts`: with the v1.1 guide selected, chips show "4.2 · Research and improve a process", "6.3 · Follow organizational policies" and a 6.4 that the December guide lacks, while the tooltip teaches December content; the tooltip reads "Exam guide v1.1 · Before December 7, 2026 … so none is linked for this code", and the December PDF is also labelled v1.1. Suggest defaulting to December codes from 7 Dec, labelling the older guide by date only, and dropping the "none is linked" note.
- `components/missions/talk-hand.tsx`: when More details is open, the answers can fall below the fold at 1440×900; scroll the details pane rather than the box.
- Interviews (`mission-experiences.ts`) can't follow progress; Nina's line is now true at any stage, but a post-week line needs a kit hook.
- The 3D station label "Application sorting desk" comes from `lib/claude/cases/associate.ts` (station) and `lib/labs/claude/community-policy.ts`; the pack's room is "Application and referral office". One name would help.
- Practice-day copy ("doesn't count toward the schedule") and its first item are kit-owned.
