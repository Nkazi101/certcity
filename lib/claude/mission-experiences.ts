import type { Mission } from "./missions";
import { developerProfessionalExperiences } from "./developer-professional-missions";

export type RoomKind = "archive" | "printshop" | "kitchen" | "community" | "office" | "workshop" | "market" | "school" | "courthouse" | "dispatch";

export type MissionInterview = {
  id: string;
  name: string;
  role: string;
  portrait?: string;
  opening: string;
  question: string;
  reply: string;
};

export type MissionExperience = {
  kind: RoomKind;
  room: string;
  arrival: string;
  interviews: readonly [MissionInterview, MissionInterview];
};

const interview = (id: string, name: string, role: string, opening: string, question: string, reply: string, portrait?: string): MissionInterview => ({
  id, name, role, opening, question, reply, ...(portrait ? { portrait } : {}),
});

/** Authored entry and discovery beats for each city assignment. The replies expose only facts in that mission's case. */
export const missionExperiences: Record<string, MissionExperience> = {
  "library-search": {
    kind: "archive", room: "Local history reading room", arrival: "Claude’s turn for the ferry photo waits at the reference desk; the exhibit wall’s caption frames stand empty, with the attendance records and Tess’s drafts tray beside them.",
    interviews: [
      interview("nolan", "Nolan Price", "Archivist", "Visitors at the reference desk keep getting answers nobody checked. One heard “I’ll check the catalog” and then nothing at all.", "What happens when Claude stops at the desk?", "Sometimes it’s finished, sometimes it’s waiting on a search, and the words look the same either way. And Tess keeps finding draft entries in her tray that nobody asked for.", "nolan"),
      interview("tess", "Tess Okafor", "Exhibitions technician", "The attendance panel on the exhibit wall says 98 for Saturday. None of our attendance records holds that number.", "Which records count Saturday’s visitors?", "The gate scanner counts ticket holders; the door tally and the new door counter both count everyone at the gallery door, and those two don’t agree. Visitors check our captions against the archive."),
    ],
  },
  "printworks-rules": {
    kind: "printshop", room: "Proofing floor", arrival: "The shop’s shelf holds the evening crew’s fresh copy of the shop’s code beside Riley’s instruction file, his checklist notes, Lee’s prepress note and the shop runbook.",
    interviews: [
      interview("riley", "Riley James", "Print shop owner", "Dana’s evening crew works from a fresh copy of the shop’s code, and they keep asking how to name proofs and where the release checklist is. On my laptop it all just works.", "Where do the naming rule and the release checklist live right now?", "Both are on my laptop: the naming rule in my own CLAUDE.md, the checklist in my notes folder. A release sends the proof straight to the press, so I’m nervous about who kicks one off.", "riley"),
      interview("lee", "Lee Morgan", "Prepress operator", "The paper-size rule keeps loading while Dana fixes invoice rounding in billing. It was written for proof tests.", "Which files is the paper-size rule meant for?", "Proof tests, nothing else; billing has no business with paper. Every print package grows its own proof suite, and more packages land next month. My prepress note has the details, and where I put the approved example."),
    ],
  },
  "kitchen-extract": {
    kind: "kitchen", room: "Receiving counter and ledger station", arrival: "The receiving counter holds three supplier invoices beside the ledger terminal: one clean total, one mismatch, and one unreadable amount.",
    interviews: [
      interview("lina", "Lina Ortiz", "Restaurant owner", "Invoice 303 passed the JSON check, but its printed total is $10 more than the lines add up to. My bookkeeper needs to see both figures.", "What does the original invoice show?", "The lines come to 10,000 cents; the printed total says 11,000. Nothing flagged it, and the ledger took the printed figure, so that’s all my bookkeeper ever saw.", "lina"),
      interview("ana", "Ana Ruiz", "Receiving clerk", "I pulled invoice 304 and another one with a blank total. There’s a mark on 304. I can’t tell what it says, but I can tell the supplier wrote something.", "What happens to those two right now?", "They come through looking exactly the same, so the bookkeeper can’t tell a smudge from a supplier who never filled the total in. And when the totals disagree, the bookkeeper never gets to see both."),
    ],
  },
  "community-handoff": {
    kind: "community", room: "Booking floor", arrival: "Residents’ booking chats come in at the kiosk and run down the floor, past each check, to the wall calendar. Sara’s desk sits at the far end, under a stack of printed chats.",
    interviews: [
      interview("malik", "Malik Reed", "Programs coordinator", "Last Saturday two groups turned up for the Hall at the same hour, and a family who asked for 2 pm was booked for 4.", "Where did those two bookings go wrong?", "Claude said the Hall was free, but someone else booked it while that chat was still going. The wrong hour came from the calendar lookup, which sometimes sends its times back as long numbers. Every booking passes the checks along the floor on its way to the wall calendar."),
      interview("sara", "Sara Bell", "Front desk lead", "I get handed whole chat printouts and scroll for ten minutes to find what the resident wants. And one fee waiver held up a booking for a day.", "What reaches your desk right now?", "Anything Claude won’t finish, with the full chat and no summary. Waivers are mine to grant, but that room was free and every paper was on file. It all lands at the far end of the floor."),
    ],
  },
  "archive-coordination": {
    kind: "archive", room: "Research coordination room", arrival: "The Harbor streets exhibit’s first-round worker traces lie open on the map table beside the editor’s requirements, Mina’s map note and the collection access policy; the report is due today.",
    interviews: [
      interview("reese", "Reese Park", "Reference librarian", "The editor is waiting on the Harbor streets report, and last month she nearly printed “no records” for wards nobody searched.", "Where does the map search stand after the first round?", "The register searcher finished. The map searcher got partway, and what it sent back was just “Found 5 sheets. Some wards could not be searched.” Which wards, and why, is only in the first-round traces."),
      interview("mina", "Mina Cho", "Map archivist", "The register can’t stand in for the maps, whatever the street names say. And I don’t want a map searcher anywhere near the register’s private rolls.", "What do the access rules say about the two collections?", "The collection access policy covers who touches the private rolls. From my side: the map server’s been flaky for Quarry all week, and South was farmland until about 1915."),
    ],
  },
  "release-review": {
    kind: "office", room: "Migration review room", arrival: "Tonight’s task wall hangs under the clock, one rack per Claude Code session: import on the left, reconcile in the middle, billing on the right. Last shift’s handoff note says only “Nearly there”.",
    interviews: [
      interview("priya", "Priya Shah", "Engineering lead", "The label fix is ready to ship. The identifier change passed the one test we had and then broke the nightly import.", "What do we know about who calls normalizeRef?", "More than we thought. The saved 54a baseline found a second route, into a ledger database nobody had documented. And the bug reports describe two different ways a bad reference went wrong."),
      interview("omar", "Omar Wells", "Release engineer", "Last shift tried both repair ideas in one session, with the label fix folded in. Now that session is about to compact.", "What will the next operator have to work from?", "Just the handoff note. Once the session compacts, that’s all whoever picks it up will read, and right now it says “Nearly there” and not much else. Everything we actually learned is in the saved baseline."),
    ],
  },
  "repair-shop-tools": {
    kind: "workshop", room: "Service counter and tool wall", arrival: "Three boards hang on the back wall, one tool list per assistant: the front counter, the parts desk and triage. The team shelf at the back holds the shared project file; Gail’s drawer sits under the triage end of the bench, and the repair bench waits for today’s phones.",
    interviews: [
      interview("sam", "Sam Okafor", "Repair shop owner", "Last week the front counter marked a repair done because a customer asked. Changing a job is a supervisor’s call, not the counter’s.", "What is each assistant meant to do?", "The front counter tells customers where their repair stands and what’s in stock. The parts desk holds parts for booked repairs. Triage fixes small bugs in our code overnight, with nobody watching. Each board on the back wall is everything that assistant holds."),
      interview("gail", "Gail Turner", "Runs the shop's systems", "The repair tracker works on my laptop and nowhere else. Ana’s new counter computer came up without it, and my own database login ended up in the shared project file.", "Where does each server’s setting live right now?", "The tracker is only in my own settings, on my laptop. Everyone has their own tracker token and their own parts login. And gail-lab is half-built; it only runs on my machine. My drawer’s under the triage end of the bench; the team shelf is at the back."),
    ],
  },
  "printworks-ci": {
    kind: "printshop", room: "Release gate and proof lab", arrival: "The release runner’s console sits beside the runner environment notes, the press rule for every component, the comment publisher contract and the list of changed components.",
    interviews: [
      interview("riley", "Riley James", "Print shop owner", "Last night’s review hung on a keypress. When it finally ran, it flagged an offset the press allows and let the renderer mismatch through.", "What happened on last night’s poster release?", "The job sat waiting for a keypress until someone cancelled it. Then it complained about drift the press is fine with. The renderer and the order formatter both changed, and each looked fine on its own.", "riley"),
      interview("noel", "Noel Park", "Build engineer", "The publisher can’t read prose, and the retried commit posted the same finding twice. The review also picked up the session that wrote the change.", "What does the publisher accept, and what does a retry see?", "The publisher only takes findings in its own shape; the Comment publisher contract has the exact fields. On a retry, the pipeline puts back the findings it already posted on that commit. The Runner environment notes cover the rest."),
    ],
  },
  "market-close": {
    kind: "market", room: "Vendor intake and closing desk", arrival: "The market hall's live counter and archive-import queue share a wall display; closing staff have limited review capacity.",
    interviews: [
      interview("inez", "Inez Vega", "Market manager", "I’ve got a vendor at the window waiting on a confirmation, and thirty season summaries for the market committee.", "Which of tonight’s work can’t wait?", "A vendor is standing at the window right now, waiting. The season summaries are a different animal: most aren’t wanted before Monday. It’s all on the Service clock."),
      interview("paul", "Paul Kim", "Vendor coordinator", "Two of tonight’s vendors share a surname, and after last week I don’t trust any summary to keep their delivery dates straight.", "What went wrong with the dates last week?", "Both are Ortegas, delivering Tuesday and Thursday. Last week the summary got squeezed down and the two dates swapped places. The real ones are on the Signed dockets."),
    ],
  },
  "market-rush": {
    kind: "market", room: "Market hall rush desk", arrival: "The vendor check-in line and batch terminal are both live. The wall clock shows the counter deadline and review queue capacity.",
    interviews: [
      interview("inez", "Inez Vega", "Market manager", "The counter line’s out the door, everyone wants a pickup date, and the overnight file is sitting there with hundreds of records.", "What’s competing for the budget tonight?", "The vendors at the counter are standing there until they get a date. The archive records have nobody waiting on them, just a morning deadline. And we’re on a tight budget tonight; it’s on the Queues card."),
      interview("lia", "Lia Martin", "Produce vendor", "I signed for a Thursday pickup, and now there’s a note going around with a different day on it.", "What do the papers say?", "My signed docket, D77, says Thursday. Last week’s draft note says Tuesday, and nobody ever signed it."),
    ],
  },
  "market-bulletin": {
    kind: "market", room: "Composing bench", arrival: "The Signed hours sheet · Friday, the Form tray, the Dock B note and Last season’s bulletin are spread across Inez’s desk beside the bulletin tool.",
    interviews: [
      interview("inez", "Inez Vega", "Market manager", "The Friday draft tells vendors the wrong opening time. I signed the hours sheet myself on Tuesday, so I don’t know where it found that one.", "Which papers carry the market’s times?", "My signed sheet for Friday is right here. Last season’s bulletin is in the same pile with its old times, and a few vendor forms ask for changes I haven’t signed yet.", "inez"),
      interview("marta", "Marta Singh", "Vendor liaison", "I field the vendors’ questions. Last month the public notice sent two of them to the dock, and I heard about it all week.", "What’s in the form tray and the dock note this week?", "Mostly repeats in the tray, but a couple of forms still aren’t signed. The Dock B note is what burned us last month. And the outbox worries me; it’s on the Bulletin tool card."),
    ],
  },
  "library-desk": {
    kind: "archive", room: "Shared reference desk", arrival: "A new chat at the desk left out a rule that only lives in one librarian's old chat.",
    interviews: [
      interview("reese", "Reese Park", "Reference librarian", "Last week a new chat left out a rule that only ever lived in one librarian’s old chat. Four of us answer from the same FAQ.", "What do the four of you work from?", "The same FAQ, and an Access glossary that changes every month. Our answer rules are scattered across old chats and the staff notes. And the Project memory kept a patron’s details it shouldn’t have.") ,
      interview("tess", "Tess Okafor", "Collections technician", "Our public programs folder shares a drive with circulation records nobody outside should see, and the desk login opens both. An old cancellation policy keeps turning up too.", "What’s in the policy files right now?", "Both cancellation policies are still among the knowledge files: the one we retired in March and the current one dated November 3. They don’t agree on notice, and a new chat can use either."),
    ],
  },
  "school-notice-pilot": {
    kind: "school", room: "Front office and family notice station", arrival: "The Signed checklist · spring intake, the Correction log, the Survey export, the Shift notes and the rerun forms are spread across the front office counter.",
    interviews: [
      interview("jordan", "Jordan Chen", "School administrator", "The friendly rewrite dropped a document from the checklist, and the pilot board says we saved seven minutes a reply. I don’t trust either.", "What did the correction log catch?", "Review sent a few back. A reply rounded the deadline to “late May,” a couple dropped a document, and another greeted the student when the parent had written. It’s all in the Correction log, beside the signed checklist.", "jordan"),
      interview("elena", "Elena Brooks", "Family liaison", "I read the warm replies before they go out. They lean on the pickup survey a lot, and one form came in with no visit date at all.", "What do the survey, the shift notes and the new form show?", "The survey reads like everyone answered, but I don’t think our weekend families ever got it. Drafting’s faster now, but the Shift notes show review taking a lot of it back. And F31 came in with no visit date."),
    ],
  },
  "library-activity-kit": {
    kind: "archive", room: "Children's program preparation room", arrival: "The summer kit draft mixes approved programs with ideas the board hasn't signed off, and the catalog import needs clean program IDs.",
    interviews: [
      interview("reese", "Reese Park", "Reference librarian", "Last year an idea nobody voted on ended up in the catalog. This summer I want fresh ideas without that happening again.", "What did the board actually approve?", "Two programs, at the June 4 meeting; it’s all in the signed minutes. Rooftop astronomy came from the youth team after that, and it hasn’t been to a vote.") ,
      interview("maya", "Maya Lewis", "Youth librarian", "I’m the one who retypes the activity instructions every summer. The catalog loader is a whole other story.", "Who ends up using what we make?", "Librarians adapt the instructions every summer. The catalog loader isn’t a person, and it’s fussy; the Catalog contract spells it out. And next week’s team works on their own accounts: they only see what’s in the summer kit Project."),
    ],
  },
  "kitchen-billing-audit": {
    kind: "kitchen", room: "Kitchen pass", arrival: "Since Tuesday the till’s weekly export marks a refund with a type letter instead of a minus sign, and lines of the billing summary come to the pass wrong. Above the pass hangs the shared card every clerk’s new chat loads.",
    interviews: [
      interview("lina", "Lina Ortiz", "Restaurant owner", "This week’s refunds are going into the books as sales. The till changed its export on Tuesday, and I’m still paying for the most capable model on every batch.", "What changed between the two exports?", "Last week a refund had a minus sign. This week the amount is plain and there’s a letter beside it. The till’s changelog is on the pass, and my trial of the two models is by the coin jar.", "lina"),
      interview("arturo", "Arturo Silva", "Bookkeeper", "Bea and Theo each type their own format every shift, and neither matches my ledger. When Bea fixed a rule in her own chat, Theo’s next new chat never saw it.", "What do you check before a line goes in the books?", "What the export row says against my ledger. Some rows come through blank where the letter should be; only the till receipt in my drawer says what those were."),
    ],
  },
  "community-policy": {
    kind: "community", room: "Application and referral office", arrival: "Training places are limited, forms missing a date wait twice as long, and packets still go up to the analysis team’s Claude Project with addresses in them.",
    interviews: [
      interview("malik", "Malik Reed", "Programs coordinator", "Forms with no start date sit an extra day, Claude has drafted who gets my last training slot, and I’ve been signing its replies faster than I can read them.", "Where is the week going wrong at the desk?", "Missing dates take twice as long; it’s in the queue log. Jo Park and Sam Ito both want the last slot, and Claude’s draft already picks one. Nina calls a draft like that a high-risk recommendation."),
      interview("nina", "Nina Patel", "Privacy and access lead", "Packets keep going up to the analysis team with addresses in them, and the team wants Claude’s Gmail connector on the youth program’s mailbox. Tasha Bell runs that program.", "What do the Program policy, the mailbox thread and the routing report say?", "The policy says what a packet may carry and who signs for a mailbox. Tasha’s answer lands in the mailbox thread. And two applicants rang: their complete forms came back ‘incomplete’. The routing report is in the tray."),
    ],
  },
  "permit-agent": {
    kind: "courthouse", room: "Permit intake counter", arrival: "P-42’s lookups are back at the tube desk beside the Counter procedure, and the shared console at the service counter still shows conversation S-118.",
    interviews: [
      interview("darius", "Darius Wells", "Permit clerk", "Rosa Lind was told her P-42 intake was complete, and her application never passed. I also don’t know whose history the counter console reopened this morning.", "What does the counter allow, and what was left open on the shared console?", "By the Counter procedure, Rosa should never have had that acknowledgment. The shared console still had S-118 open: a parking renewal for a different resident entirely. Rosa’s own record is in the FILES cabinet."),
      interview("imani", "Imani Cole", "Application engineer", "P-42 said ‘I’ll check the address, eligibility, and fee’ and then stalled. The three lookups didn’t finish in the order Claude asked for them.", "What did Claude ask for, and what came back?", "Claude asked for all three together. They came back jumbled: the fee timed out, eligibility said no, and the address lookup landed last. The rack at the tube desk shows where each one ended up."),
    ],
  },
  "printworks-stream": {
    kind: "printshop", room: "Proof console test bench", arrival: "The provider event stream, authenticated browser socket, and failing proof preview are open side by side.",
    interviews: [
      interview("riley", "Riley James", "Print shop owner", "Customers watch their proofs come up live in the preview, and on long ones a line sometimes comes out with words missing. That’s a proof I can’t send.", "What goes wrong in the preview?", "The capture shows Claude sent the whole proof every time. Somewhere between the wire and the customer’s preview, words drop out, and only now and then, partway through a line. Every recording we caught is in the provider capture." ,"riley"),
      interview("noel", "Noel Park", "Frontend engineer", "I look after the console that reads Claude’s stream and feeds the previews. Whatever we change, I don’t want our Claude key anywhere near a customer’s machine.", "What does the browser have to work with today?", "Customers are already signed in to our backend over a live socket, and the provider key stays on the backend. The proof-test rule lives in my own rules folder (~/.claude/rules/), on my laptop only, though it’s meant for every package’s proof tests, on every laptop and in CI."),
    ],
  },
  "vendor-batch-api": {
    kind: "market", room: "Loading dock", arrival: "The night truck backs up to the loading dock at ten. In the morning the answers ride the conveyor back to the archive shelves, in no particular order.",
    interviews: [
      interview("inez", "Inez Vega", "Market manager", "Some of these archive scans have a vendor ID nobody can read, and some have none at all. My staff follow those two up in completely different ways.", "How do staff follow up on a scan without a clear vendor ID?", "If the vendor wrote something we can’t make out, we match it against the stall register. If the box was left empty, someone phones the stall. Tonight’s orders have both kinds; Reading the scans shows how to tell them apart."),
      interview("dev", "Dev Shah", "Integration engineer", "Last night’s import filed answers on the wrong rows, and filed half a record because it said succeeded. The handbook never came out of the cache either.", "What came back from last night’s truck, and what happens to it after?", "Answers came back out of order. A few came back with none, one of them refused two nights running over a big photo. The importer’s rule and the dock rules show the rest."),
    ],
  },
  "library-workers": {
    kind: "archive", room: "Catalog research and connector lab", arrival: "Helpers' reports ride the rail to the editor's desk, and Ben's catalog cabinet stands at the front, beside the drafting table.",
    interviews: [
      interview("reese", "Reese Park", "Reference librarian", "This morning the editor lost the one record anyone had checked, somewhere in twenty pages of helper notes. And the report says the maps were covered. They weren't.", "What did the helpers hand in this morning?", "The register helper found who donated the flood map, and named the record. The map helper started, then went quiet. The editor got everything both of them read. Each report comes across the drafting table."),
      interview("ben", "Ben Carter", "MCP administrator", "Readers, staff and every desk's Claude come to my catalog server, and they each want something different from it.", "Who wants what from the catalog server?", "Every reader's chat needs the lending policy. Claude looks up holdings by district while it talks to a reader. Staff send the same letters every week. And three desks run the quarterly review from Reese's checklist, which she keeps changing."),
    ],
  },
  "repair-desk-safety": {
    kind: "workshop", room: "Parts intake and tool-permission bench", arrival: "Supplier form SF-88 lies on the bench beside the Approval ledger and today’s desk log, with Gail’s notes on the repair server, the desk sessions and the deployment pinned above.",
    interviews: [
      interview("sam", "Sam Okafor", "Repair shop owner", "Jobs were cancelled this morning that never came past me, and staff saw ‘out of stock’ while a supplier was down.", "Which cancellations did the ledger actually approve today?", "I approved two cancellations this morning, and that’s all the Approval ledger holds. Today’s desk log shows more jobs gone than that. And Supplier form SF-88 says ‘APPROVED’ in capitals. I never wrote that."),
      interview("gail", "Gail Turner", "Runs the shop's systems", "Somebody’s cleanup at 10:01 wiped files outside this project. And I’m rotating the staging key today, with the old shared key still live.", "What do your notes say about the cleanup, the repair server and the keys?", "Billing lost a build folder at 10:01, and nobody on billing ran anything. It’s in Today’s desk log. My repair-tools notes and the Deployment notes are pinned above. That committed env file worries me most."),
    ],
  },
  "developer-release": {
    kind: "office", room: "Application release room", arrival: "This week’s registry, Simon’s routing trial and the release contract sit beside the rail yard on the table, where each new release of the address prompt comes through as a little train.",
    interviews: [
      interview("priya", "Priya Shah", "Engineering lead", "Every new version of the address prompt comes through this yard. The last one looked fine in a notebook demo, then sent customers who corrected their address to the wrong place.", "What did the notebook demo actually run on?", "The notebook’s defaults, one run each. The Registry this week shows what changes on Wednesday, and the review reruns everything Thursday. The Release contract says what a release has to hold.", "priya"),
      interview("simon", "Simon Wu", "Platform engineer", "Sending every message to Opus runs the day over the routing budget. The standard model copes with routine messages. Corrections, not so much.", "What did your routing trial measure?", "I ran the standard model and Opus over routine messages and corrections, and priced them. It’s all in my Routing trial, with a day’s traffic and the budget. The numbers are close enough that I can’t eyeball it.", "simon"),
    ],
  },
  "public-permit-discovery": {
    kind: "courthouse", room: "Permit service planning room", arrival: "The council is hearing the permit pilot: Mae’s journey log, Lena’s cost sheet, the policy and support owners’ requirements and Ruth’s draft decision record sit on the bench.",
    interviews: [
      interview("darius", "Darius Wells", "Policy and support owner", "Whatever the pilot does, issuing a permit is still a licensed decision. And applicants can’t see notes we haven’t published.", "What do the policy and support owners require of any pilot?", "A named, licensed reviewer issues every permit. Applicants see what the office has released, nothing more; review notes stay inside. Applicant records stay inside the city’s AWS. And disputed applications failed the holdout last time: below 90% in any week, they come off the pilot."),
      interview("mae", "Mae Thompson", "Permit services manager", "Everyone upstairs is talking about a chatbot. What I see every day is applications stuck in the hold tray, waiting on one missing attachment.", "Where does the time actually go?", "Drafting a reply takes me about 10 minutes. An incomplete application sits in the hold tray 2 extra days waiting for its attachment. Our written workflow blames the drafting. The hold tray disagrees."),
    ],
  },
  "library-retrieval-architecture": {
    kind: "archive", room: "Archive search engineering room", arrival: "A search for an exact accession number returns the wrong procedure, and nobody can tell which stage failed.",
    interviews: [
      interview("nolan", "Nolan Price", "Archivist", "Researchers keep coming back to my desk because the archive search sent them to the wrong procedure, and I can’t tell them why.", "Which searches go wrong?", "Both kinds go wrong, exact accession numbers and questions in plain words. What comes back has lost its collection and revision, so I can’t tell which version I’m reading. When it’s slow, all we get is the total time.", "nolan"),
      interview("mei", "Mei Chen", "Search engineer", "Most of my week goes on search complaints. The worst are researchers quoting a procedure we already retired.", "Where is the retired material coming from?", "An old revision of the booking procedure still answers from one collection, though it was retired in January. Exact numbers and plain questions can both pull it up, and nothing on the result says it’s retired."),
    ],
  },
  "professional-eval-gate": {
    kind: "office", room: "Evaluation and rollout room", arrival: "Frank’s labelled test items, the Reviewer desk note, Priya’s signed promotion rules and last week’s canary feed are pinned to the evaluation board beside last month’s release dashboard.",
    interviews: [
      interview("priya", "Priya Shah", "Engineering lead", "Handle time dropped, so last month’s gate said ship. Underneath that, appeals got worse and small organizations started getting turned away.", "What did last month’s dashboard measure, and what do the promotion rules require?", "A single blended score, half of it speed. It climbed while two safety failures slipped through; my note’s on Last month’s release dashboard. The Promotion rules I signed are beside it, and the Reviewer desk is tight this cycle."),
      interview("frank", "Frank Okafor", "Quality lead", "My labelled test items show where pilot-v2 got worse. Some of it is slippery, though: an item that failed can pass when I rerun it.", "What’s in your test items?", "Routine requests, appeals, the new supplier forms, small-organization applications and handoff notes, each failing its own ways. It’s all in Our test items. Last month’s gate barely looked past the routine ones."),
    ],
  },
  "market-scale": {
    kind: "market", room: "Market platform and cost-control room", arrival: "Inez’s signed limits, Cal’s candidate runs, the vendor files and two recorded builds are spread across the merchant’s scales beside the request builder’s placeholder list.",
    interviews: [
      interview("inez", "Inez Vega", "Market manager", "Our vendor review bill jumped right after someone moved the vendor ID to the top of the prompt. And file 15’s signed waiver keeps getting filed as missing.", "What limits did you sign, and what do the vendor files show for these waivers?", "Accuracy, cost per request and speed, all three at once. They’re on my Signed limits sheet. Several blank-field files look alike at first glance, file 15 among them, and only the waiver’s status tells them apart."),
      interview("cal", "Cal Nguyen", "Platform analyst", "Spend jumped fourfold with build 53, and CI let it straight through. March, our busiest month, is next.", "What do your candidate runs and the recorded builds show?", "I ran each model on a cached prompt; accuracy and speed are in my Candidate runs. Builds 52 and 53 both pass CI’s latency check, yet 53 costs four times as much. The Recorded builds have the full usage."),
    ],
  },
  "tenant-tools": {
    kind: "workshop", room: "Key room", arrival: "Sam’s assistant jobs, the shop isolation rule, Gail’s sign-in notes and the 19-tool shared catalog hang around the key bench, beside the rack of the assistants’ keys.",
    interviews: [
      interview("sam", "Sam Okafor", "Repair shop owner", "Last week a customer changed one field in a request and got another shop’s repair back. Every request to our shared lookup comes past the key bench now.", "What are the assistants supposed to be able to do?", "I wrote up each assistant’s job in plain words, in the Assistant jobs. Triage was meant to look up a shop’s own repairs, and certainly not payroll. The nightly parts files changed hands in March too; it’s on the Operations map."),
      interview("gail", "Gail Turner", "Runs the shop's systems", "The keys on that rack started out opening all 19 tools in the shared catalog, staff pay included. Whatever gets cut, I check against its job.", "How does the lookup know which shop is calling?", "A request can name its shop in a few different places, and they don’t always agree. It’s all in my Sign-in notes. Last week’s mix-up got in through there somewhere."),
    ],
  },
  "community-controls": {
    kind: "community", room: "Privacy, approval, and service-control office", arrival: "The approval ledger and the assistant’s pending writes sit beside the Data and approval policy; Nina’s retention map and the lookup results are pinned above the desk.",
    interviews: [
      interview("malik", "Malik Reed", "Programs coordinator", "The assistant has four grant writes queued. I’m not sure the sign-offs in the ledger cover what it actually wants to pay.", "Do the sign-offs in the ledger match the writes waiting to run?", "Not all of them, I think. Some of the Pending writes from the assistant don’t line up with the Approval ledger. And the pharmacy voucher says the director approved it, which I can’t find anywhere."),
      interview("nina", "Nina Patel", "Privacy and access lead", "Record 12’s text turned up in a diagnostic export, and a supplier timeout told a resident there was no capacity. I want every copy accounted for.", "Where does record data end up, and what did the lookups return?", "More places than the database; Files API uploads too, all on my Retention map. A deletion request for record 12 is open. Both supplier searches are in the Lookup results to replay, and residents heard the same thing from each."),
    ],
  },
  "regional-operations": {
    kind: "office", room: "Service handoff and incident room", arrival: "Priya’s team leaves tonight. The handover desk holds the binder with its coloured tabs, the pager and the import tray; a red ten-minute clock hangs by the residents’ door.",
    interviews: [
      interview("priya", "Priya Shah", "Engineering lead, leaving tonight", "I’m off this project tonight. Since r17 went out at 14:00, W-19, the Claude agent that saves residents’ requests, hasn’t saved a thing. Devon takes over at 18:00.", "What do we actually know about why saves fail?", "Reading works; every save comes back “permission denied”. Nobody touched the saving code, but r17 changed more than one thing about W-19. The red clock by the door is the residents’ ten minutes.", "priya"),
      interview("devon", "Devon Hill", "Takes over at 18:00", "I take over at 18:00 with only what’s written down. I need to know who’s in charge when it breaks, and how last night’s import gets going again.", "Where do the import and the reviewers’ reports stand?", "The import got halfway overnight: one stage finished, the next stopped with rows half-written. Our Claude review helpers filed three reports I haven’t sorted, and our review steps exist in two copies that don’t match."),
    ],
  },
  "enrollment-replies": {
    kind: "school", room: "Front office light table", arrival: "Claude’s draft replies to three families sit on the light table beside the papers in the office’s Project: this year’s signed bulletin, last year’s bulletin, an unsigned newsletter draft, the Late request policy and Morgan’s message.",
    interviews: [
      interview("jordan", "Jordan Chen", "School administrator", "We sent a family last year’s deadline. Claude has drafted three more replies, and none of them leaves this desk until it’s checked.", "Which dates are confirmed today?", "Three papers on my desk have dates, and they don’t agree on when applications close. Last year’s bulletin, a newsletter draft waiting on the board, and the bulletin the principal signed Monday. I’ve stopped trusting my memory.", "jordan"),
      interview("felicia", "Felicia Grant", "Enrollment lead", "Late applications are my call, and families usually have a real reason. I’d rather hear it before anyone writes back.", "What do you need before you decide a late application?", "The family’s own request, with their reason, the way the Late request policy says. Morgan’s message is here: a family emergency. I haven’t decided anything yet, so I hope nobody’s told them otherwise."),
    ],
  },
  "supplier-invoices": {
    kind: "kitchen", room: "Bookkeeping counter", arrival: "Today’s readings of the suppliers’ emailed invoice scans wait at the printer beside the adding machine. The paper copies are filed in the back, and some suppliers’ totals are smudged.",
    interviews: [
      interview("lina", "Lina Ortiz", "Restaurant owner", "Last month the old importer let Dairy Row’s invoice 303 into the ledger. Its printed total was ten dollars more than its items, and nothing flagged it.", "What should the ledger never lose?", "What the supplier actually printed. Last month a smudged total got swapped for a number nobody printed, and afterwards we couldn’t tell what the supplier wrote. The rest is in the Ledger procedure.", "lina"),
      interview("arturo", "Arturo Silva", "Bookkeeper", "Claude’s reading of 303 fit the form perfectly, every amount in whole cents. The old importer posted it without adding anything up.", "What comes in today, and how does the importer decide?", "A fresh batch from all our suppliers: most add up, some won’t, and the odd total is a smudge. Today every reading goes through the adding machine first. How the importer reads Claude is in my notes.", "arturo"),
    ],
  },
  "support-pilot": {
    kind: "office", room: "Support pilot review room", arrival: "Two model candidates, the disputed-ticket policy, latency traces, and per-resolution cost figures are ready for the rollout decision.",
    interviews: [
      interview("priya", "Priya Shah", "Engineering lead", "Everyone upstairs wants Candidate B, the most capable model we tested. This service has hard limits on speed and cost, though.", "What qualifies a candidate for this pilot?", "B topped the accuracy run, and I get why people like it. Our speed and cost limits are written up in Operating limits, and they don’t bend for a good score.", "priya"),
      interview("deshawn", "DeShawn Price", "Support manager", "Forty of the pilot’s test tickets are disputes, and every one of them is a customer who’s already unhappy with us.", "What does your team need for disputed tickets?", "Our rule is that no dispute closes without a recorded decision from someone on my team. Last quarter an audit turned up three closures that should never have happened."),
    ],
  },
  ...developerProfessionalExperiences,
  // The engine room (components/engine-desk.tsx): the event runs from noon, and two policies changed this morning, with
  // what search found in the Retrieval log.
  "venue-agent-runtime": {
    ...developerProfessionalExperiences["venue-agent-runtime"],
    arrival: "Orchestrator traces, a restart log and the prompt release history are pinned beside today’s event schedule.",
    interviews: [
      developerProfessionalExperiences["venue-agent-runtime"].interviews[0],
      interview("priyanka", "Priyanka Rao", "Platform engineer", "I’ve been living in the traces. The agent spends a lot doing the same thing over and over, and long sessions get heavy.", "What do the traces show about how the agent works?", "Will-call runs look almost identical every time, and they cost far more than they should. By hour three the context is mostly old seat-map results. Two policies changed this morning, too; the Retrieval log shows what search found."),
    ],
  },
};

export function experienceFor(mission: Pick<Mission, "id">) {
  return missionExperiences[mission.id];
}
