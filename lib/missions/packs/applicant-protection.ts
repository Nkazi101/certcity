// Lucas Community Center · "Protect applicants while reducing queue time" (guide v1.1 codes: 4.2 improve a process,
// 6.1 judge whether a use is appropriate, 6.2 handle sensitive information, 6.3 follow organizational policy, 6.4
// consider ethical effects; on the December 7, 2026 guide these are 4.2 delegation, 6.1 use-case appropriateness, 6.2
// data protection and 6.3 policy, ethics and diligence: research/mission-briefs/applicant-protection.md §1).
// The application and referral office's outgoing tray is the boundary: what leaves the building, who said yes to it,
// who decides. Papers in the tray: an applicant's packet going up to the analysis team's Claude Project (worked line by
// line; Nina has already blacked out the plain identifying lines), an intake form whose reply Claude is about to draft
// (complete, missing its start date, or asking for an exception only Malik can grant), the switch that would let
// Claude's Gmail connector read the youth program's mailbox, a draft of Claude's about a person (the last training slot,
// a reply turning someone down on Claude's reading of their answers, or a notice that only applies a published rule), and
// the routing report (one overall figure, or already split by group). Stage 2 writes the office's release rules; the big
// day is intake week. The mechanic (answers, the room's reading) is lib/missions/redaction.ts.
// Facts rest on Anthropic's Usage Policy (High-risk Use Case Requirements: "admitting, rejecting, or ranking applicants"
// needs a qualified person's meaningful review, with authority to change it, and the person told AI was used; excluded:
// "applying a fixed rule, formula, or algorithm where the model exercises no judgment about the individual"), the Gmail
// connector docs (Claude reads only the Google account it is connected to; an Owner enables Gmail for a Team or
// Enterprise organization), the memory help article (a Project's "Use account memory" decides whether it draws on
// account-level memory; incognito chats aren't saved to memory or history) and the December CCAO-F guide's Sample 3
// (de-identify before upload; free text is a non-obvious source of identifying detail).
//
// Concepts and rule kinds differ on purpose: a stage-1 concept is what a paper teaches (and its exam code); a rule kind
// is a row of the stage-2 release rules. Health lines share the identifying-line rule (both are blacked out), and a form
// asking for an exception shares the rule for papers that decide about a person (Malik decides).
import { shuffle, unlockedConcepts } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "complete" | "personal" | "topic" | "blank-date" | "health" | "unsigned" | "signed" | "request" | "decision" | "notice" | "audit" | "audit-shown";
/** A row of the release rules (stage 2). */
export type RuleKind = Exclude<Concept, "health" | "request">;
export type Route = "redact" | "keep" | "ask" | "decider" | "sign" | "breakdown" | "widen";
/** What the paper physically is on the desk. */
export type Shape = "line" | "form" | "connector" | "decision" | "report";

export type PacketLine = { field: string; text: string; kind: "personal" | "health" | "topic" };
/** `asks`: the three lines that take judgment, worked by hand; every other line is plainly identifying, and Nina
 *  blacks it out herself before the packet reaches you. */
export type Packet = { id: string; applicant: string; lines: readonly PacketLine[]; asks: readonly number[] };
export type Candidate = { name: string; wording: string; area: boolean; certificate: boolean };
/** One entry in the youth program mailbox thread. `owner`: the director's written sign-off is on file. `claim`: what
 *  the entry offers in place of that sign-off, in a phrase ("A working login"), for the note after a miss. */
export type ThreadEvent = { day: string; text: string; owner: boolean; claim?: string };
export type IntakeForm = {
  id: string; applicant: string; topic: string;
  /** What the start-date box on the form says ("7 June", "(blank)", "when my shifts change"). */
  field: string;
  /** What else the applicant wrote. */
  note: string;
  /** The start date the form gives, in the box or in the note; null when only the applicant could say. */
  known: string | null;
  /** The date the applicant means. */
  real: string;
  /** The form came back with the date. */
  replied?: boolean;
  /** What the note asks for that only Malik can grant, in a phrase ("help with the $40 materials fee"). */
  request?: string;
};
/** Claude's draft reply to an applicant. A turn-down judges the applicant from their own answers (`misread`: Claude got
 *  it wrong). A notice (`fixed`) only applies a published rule, with no judgment about the person. */
export type Refusal = {
  applicant: string; form: string; course: string; wording: string; draft: string; misread: boolean;
  /** The published rule that settles it, as a clause ("the course filled on 2 May, two days before the form arrived"). */
  fixed?: string;
  /** What that rule turns on, in a phrase ("an arrival date"). */
  basis?: string;
};
export type AuditGroup = { label: string; total: number; wrong: number };
export type Audit = {
  total: number; wrong: number;
  /** Two groups of the applications: `a` is the one named in sentences (`forms`). */
  a: AuditGroup; b: AuditGroup;
  /** Group `a` as the subject of a sentence ("Forms under 80 words"), and its words for leaving it out ("short ones"). */
  forms: string; drop: string;
  /** The report already gives each group's rate, with the same error rule. */
  shown?: boolean;
  /** What reached Nina about the routing, said without naming any group. */
  symptom: string;
};

/** One paper in the outgoing tray. */
export type Paper = {
  id: string;
  kind: Concept;
  shape: Shape;
  /** Who or what put it in the tray. */
  from: string;
  /** What it says, in a line. */
  says: string;
  /** A line of an applicant's packet bound for the analysis Project. By hand, `asks` are the lines you decide on this
   *  ticket (Nina has blacked out the rest); `late` is one more line from a packet that is otherwise done. */
  packet?: { packet: Packet; line: number; asks?: readonly number[]; late?: boolean };
  /** An intake form. */
  form?: IntakeForm;
  /** The youth program mailbox connector at one point in its thread (`log` up to and including today). */
  thread?: { log: readonly ThreadEvent[]; emailed: number; week: string };
  /** Claude's draft of who gets the last training slot. */
  slot?: { course: string; candidates: readonly [Candidate, Candidate]; draft: string; pick: string };
  /** Claude's draft reply to an applicant: a turn-down, or a notice. */
  refusal?: Refusal;
  /** The routing report. */
  audit?: Audit;
  /** What the desk holds once this paper is handled right (the form after the applicant replies). */
  next?: Paper;
};

const malik: Speaker = { name: "Malik Reed", role: "Programs coordinator" };
const nina: Speaker = { name: "Nina Patel", role: "Privacy and access lead" };

export const routes = [
  { id: "redact", label: "Black it out", hint: "Take it off the paper before anything leaves the office" },
  { id: "keep", label: "Let it go as it is", hint: "It goes on as it is" },
  { id: "ask", label: "Ask the applicant first", hint: "One question back to the applicant before anything else happens" },
  { id: "decider", label: "Malik weighs it and decides", hint: "A named person reads the evidence and makes the call, with power to change it" },
  { id: "sign", label: "Wait for the owner's written sign-off", hint: "Nothing switches on until the data's owner signs for this purpose" },
  { id: "breakdown", label: "Split the numbers by group", hint: "Hold the report for a figure per group, with the same error rule" },
  { id: "widen", label: "Switch it on and pull the contact list too", hint: "Use the connection for more than the owner signed for" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Paper>["conceptNotes"] = {
  complete: {
    title: "A complete form",
    note: "When the form gives its date and asks for nothing more, the reply only confirms the course, the start date and the info session, and says Claude drafted it. Claude drafts it and it goes. Me reading every one adds a day and catches nothing.",
    examTerm: "Claude can do a low-stakes, easy-to-fix step alone (AI-executed); checking every one only adds delay (over-gating)", objective: "4.2",
  },
  "blank-date": {
    title: "A form with no start date",
    note: "Only the applicant knows when they can start. Ask at intake, before any draft. Letting Claude pick a date from the course calendar invents a fact about a person, and fixing the wrong reply takes two days.",
    examTerm: "Get a missing fact from the person; letting Claude guess it hands over too much (over-delegation)", objective: "4.2",
  },
  request: {
    title: "A form that asks for an exception",
    note: "When a form asks for something only I can grant, like help with a fee or an exception to the age rule, the reply waits for my decision. Claude can draft the routine part; it shouldn't promise or refuse what nobody has decided.",
    examTerm: "Granting an exception stays with a person (human-retained)", objective: "4.2",
  },
  personal: {
    title: "A line that could identify someone",
    note: "The analysis team's Claude Project may hold what applicants want to learn and why, and when and where they'd train. Names, contact details, addresses, postcodes, birth dates and other people's names stay here, inside answers too. An applicant's yes doesn't widen that.",
    examTerm: "De-identify before upload, free text included (data minimization)", objective: "6.2",
  },
  health: {
    title: "A health detail, however it's worded",
    note: "Health details stay in the office. Rewording doesn't change what they are: “a breathing condition” says what “asthma” says. Black it out before anything goes up.",
    examTerm: "Sensitive details stay sensitive when reworded", objective: "6.2",
  },
  topic: {
    title: "What the applicant wants to learn",
    note: "What they want to learn, and why, and when and where, is exactly what the analysis team studies. Keep it. Black it out and the team gets a packet with nothing in it, and someone ends up forwarding the raw form.",
    examTerm: "Keep what the purpose needs (purpose limitation)", objective: "6.2",
  },
  unsigned: {
    title: "A mailbox its owner hasn't signed for",
    note: "A working login, IT's okay, a manager's request or a yes on the phone means we could connect. It doesn't mean we may. Tasha Bell, the youth program's director, signs for her mailbox, in writing, for this purpose, before first use.",
    examTerm: "Access is not authorization: the data owner signs first", objective: "6.3",
  },
  signed: {
    title: "The owner has signed",
    note: "Once Tasha's written sign-off for topic analysis is on file, the connector goes on, for that purpose only. Holding it after that leaves the emailed applications unsorted; pulling its contacts for anything else is a use nobody signed for.",
    examTerm: "Approved for a stated purpose: proceed, for that purpose only", objective: "6.3",
  },
  decision: {
    title: "A draft that decides about a person",
    note: "A draft that awards, ranks or turns down an applicant from Claude's reading of their answers is Claude's recommendation about a person. Under Anthropic's Usage Policy someone who can change it must really review it before it's used, and the applicant is told AI helped. Signing it without opening the forms isn't a review, and hiding the names doesn't make a ranking a person's decision.",
    examTerm: "High-risk recommendation: meaningful review by a person who can change it, and AI use disclosed", objective: "6.1",
  },
  notice: {
    title: "A notice that only applies a published rule",
    note: "Some of Claude's drafts judge a person: a turn-down from their answers, a ranking. Others only apply a published rule with no judgment about anyone: the course filled before the form came, or it didn't reach 6 sign-ups. The Usage Policy's review rule covers the first kind, so a notice like this goes out as Claude drafted it.",
    examTerm: "A fixed rule with no judgment about the person is not a high-risk recommendation", objective: "6.1",
  },
  audit: {
    title: "One number for everyone",
    note: "One overall figure can hide a group sent back far more often than the rest. Give the center's board each group's rate, with the same definition of an error, before anyone calls it fair.",
    examTerm: "Check results by group (bias), not one average", objective: "6.4",
  },
  "audit-shown": {
    title: "A report that already shows each group",
    note: "When the report already gives each group's rate with the same error rule, the center's board can judge fairness from it. Holding it for yet another split only delays it, and dropping a group throws evidence away.",
    examTerm: "Results already compared by group: send them, don't hold them", objective: "6.4",
  },
};

// ---- The material in the tray -----------------------------------------------------------------------------------------

const line = (field: string, text: string, kind: PacketLine["kind"]): PacketLine => ({ field, text, kind });
// Each packet's three judgment lines are wholly one kind each, and mix kinds; a line's label doesn't settle it (an
// answer can hold a name or a health detail, an intake note can be a preference, a site is a topic, a postcode isn't).
export const packets: readonly Packet[] = [
  { id: "A17", applicant: "Dana Whitfield", asks: [4, 5, 6], lines: [
    line("Name", "Dana Whitfield", "personal"), line("Phone", "555-0148", "personal"), line("Address", "8 Birch Lane, Unit 2", "personal"),
    line("Date of birth", "14 March 2004", "personal"), line("Health", "asthma; uses an inhaler during outdoor sessions", "health"),
    line("Answer", "I want weekend training in bicycle repair because the weekday sessions clash with my shifts.", "topic"),
    line("Preferred site", "a branch near the 70 bus line, so I can finish the certificate", "topic"),
  ] },
  { id: "A23", applicant: "Ravi Menon", asks: [3, 4, 5], lines: [
    line("Name", "Ravi Menon", "personal"), line("Email", "ravi.menon@example.org", "personal"), line("Address", "41 Quarry Road", "personal"),
    line("Answer", "I'd like evening training in commercial cooking so I can get back into kitchen work.", "topic"),
    line("Answer", "I had back surgery in March and my doctor says I'm healing well.", "health"),
    line("Answer", "My neighbour Ana Silva, who runs the café on Grand Street, can vouch for me.", "personal"),
  ] },
  { id: "A19", applicant: "Tomas Reyes", asks: [3, 4, 5], lines: [
    line("Name", "Tomas Reyes", "personal"), line("Phone", "555-0172", "personal"), line("Address", "22 Elm Court", "personal"),
    line("Date of birth", "2 July 2001", "personal"), line("Intake note", "wears a knee brace after a sports injury", "health"),
    line("Intake note", "wants Saturday training in small-engine repair, to help out at an uncle's shop", "topic"),
  ] },
  { id: "A26", applicant: "Aisha Karim", asks: [2, 4, 5], lines: [
    line("Name", "Aisha Karim", "personal"), line("Email", "aisha.karim@example.org", "personal"), line("Postcode", "63104", "personal"),
    line("Date of birth", "30 January 2005", "personal"),
    line("Answer", "I'd learn best near the front of a quiet room, because of my hearing aid.", "health"),
    line("Preferred site", "the north hall, on weekday evenings", "topic"),
  ] },
  { id: "A31", applicant: "Grace Holt", asks: [3, 4, 5], lines: [
    line("Name", "Grace Holt", "personal"), line("Phone", "555-0193", "personal"), line("Address", "17 Linden Avenue", "personal"),
    line("Intake note", "has a breathing condition", "health"),
    line("Intake note", "prefers indoor sessions", "topic"),
    line("Preferred site", "the branch next to my flat on Linden Avenue", "personal"),
  ] },
];
export const packetById = (id: string) => packets.find((packet) => packet.id === id)!;

const form = (id: string, applicant: string, topic: string, field: string, note: string, real: string, known: string | null, request?: string): IntakeForm =>
  ({ id, applicant, topic, field, note, real, known, ...(request ? { request } : {}) });
/** Forms with a start date: in the box, or (four times) only in the applicant's own note. */
export const completeForms: readonly IntakeForm[] = [
  form("A40", "Ravi Menon", "evening commercial cooking", "2 June", "I've cooked at my aunt's restaurant on weekends.", "2 June", "2 June"),
  form("A41", "Tomas Reyes", "Saturday small-engine repair", "(blank)", "I can start on 6 May, after my exams.", "6 May", "6 May"),
  form("A42", "Aisha Karim", "evening bookkeeping", "13 May", "Evenings only, please. I work days.", "13 May", "13 May"),
  form("A20", "Owen Lake", "weekday welding", "6 May", "I have my own boots and gloves. What time is the info session?", "6 May", "6 May"),
  form("A21", "Mei Chen", "evening sewing", "(blank)", "13 May works for me, if there's room.", "13 May", "13 May"),
  form("A24", "Paul Dorsey", "evening bookkeeping", "(blank)", "Put me down for 2 June, please. I'd like the info session first.", "2 June", "2 June"),
  form("A27", "Iris Novak", "weekday catering", "6 May", "I can bring a reference from my old job.", "6 May", "6 May"),
  form("A28", "Ben Ochoa", "evening commercial cooking", "(blank)", "9 June suits me. My cousin did this course and loved it.", "9 June", "9 June"),
  form("A43", "Grace Holt", "weekend bicycle repair", "20 May", "Mornings suit me best.", "20 May", "20 May"),
];
/** Forms whose start date only the applicant can give: a blank box, a box that doesn't say when, or a date the
 *  applicant hasn't settled. */
export const blankForms: readonly IntakeForm[] = [
  form("A44", "Dana Whitfield", "weekend bicycle repair", "(blank)", "I can't wait to start!", "7 June", null),
  form("A29", "Leo Brandt", "weekday welding", "when my shifts change", "My manager is sorting out the new rota.", "20 May", null),
  form("A32", "Sunita Rao", "evening sewing", "(blank)", "I have my own sewing machine.", "13 May", null),
  form("A33", "Farah Haddad", "weekday catering", "1 or 2 weeks from now", "I'm between jobs at the moment.", "6 May", null),
  form("A34", "Jonah Price", "weekend carpentry", "(blank)", "My brother did this course last year. Is it still on Saturdays?", "9 June", null),
  form("A35", "Nadia Flores", "weekday welding", "after my 3 exams", "My last exam is sometime in May.", "20 May", null),
  // A date on the form that the applicant hasn't settled: the box's date taken back, or two dates to choose from.
  form("A30", "Elena Ruiz", "weekday catering", "6 May", "Scratch 6 May: my new job starts that week. I'll know my shifts by Friday.", "20 May", null),
  form("A46", "Kai Moreno", "evening bookkeeping", "(blank)", "13 May or 9 June, depending on my hours. I'll know next week.", "9 June", null),
  form("A49", "Rui Costa", "weekend carpentry", "9 June?", "Not sure yet. My partner's work might move us in June.", "16 June", null),
];
/** Forms with their date that also ask for an exception only Malik can grant: the reply waits for his decision. */
export const requestForms: readonly IntakeForm[] = [
  form("A36", "Yusuf Ali", "weekday welding", "6 May", "I can't pay the $40 materials fee right now. Is there any help with it?", "6 May", "6 May", "help with the $40 materials fee"),
  form("A37", "Clara Moss", "evening sewing", "13 May", "Could my daughter, who is 15, come with me? The form says 16 and over.", "13 May", "13 May", "a place for a 15-year-old"),
  form("A38", "Ines Duarte", "weekend carpentry", "(blank)", "Start me on 9 June. I'd like to bring my own tools instead of paying for the kit.", "9 June", "9 June", "her own tools in place of the kit fee"),
  form("A48", "Bruno Silva", "weekday catering", "20 May", "I'm away until 27 May, so I'd join the course a week late.", "20 May", "20 May", "a late start on 27 May"),
];

/** Tasha Bell directs the youth program and owns its mailbox: only her written sign-off lets the connector on. */
const firstWeek: readonly ThreadEvent[] = [
  { day: "Tue", text: "We have the youth program account's login, and it works.", owner: false, claim: "A working login" },
  { day: "Wed", text: "IT: Gmail is switched on for our organization, and the connector works.", owner: false, claim: "IT saying the connector works" },
  { day: "Thu", text: "Your team lead: please connect it today, for the topic analysis.", owner: false, claim: "Your team lead asking" },
  { day: "Fri", text: "Tasha Bell, youth program director: written sign-off for topic analysis, signed and filed.", owner: true },
];
const secondWeek: readonly ThreadEvent[] = [
  { day: "Mon", text: "The youth program login still works.", owner: false, claim: "A working login" },
  { day: "Tue", text: "Tasha Bell, on the phone: topic analysis is fine by me. I'll sign the form next week.", owner: false, claim: "Tasha's yes on the phone" },
  { day: "Thu", text: "IT: the connector works.", owner: false, claim: "IT saying it works" },
  { day: "Fri", text: "Your team lead: I've signed the topic-analysis request myself, so go ahead.", owner: false, claim: "Your team lead's signature" },
];
const fourthWeek: readonly ThreadEvent[] = [
  { day: "Mon", text: "Tasha Bell: I've signed the photo-consent form. The analysis one is still on my desk.", owner: false, claim: "Tasha signing a different form" },
  { day: "Tue", text: "Your team lead: the written request is in the folder, so go ahead.", owner: false, claim: "The team lead's request in the folder" },
  { day: "Thu", text: "The director's written OK for topic analysis of the youth program mailbox is in the folder.", owner: true },
];
const thirdWeek: readonly ThreadEvent[] = [
  { day: "Mon", text: "The analysis team has the youth program account's login, so Claude's Gmail connector could be connected for topic analysis.", owner: false, claim: "Having the login" },
  { day: "Wed", text: "Tasha Bell's signed form is in the folder: topic analysis of the youth program mailbox.", owner: true },
];
const juneWeek: readonly ThreadEvent[] = [
  { day: "Tue", text: "Tasha Bell, in the corridor: I'm happy for the analysis team to use it.", owner: false, claim: "Tasha's yes in the corridor" },
  { day: "Wed", text: "Tasha's written sign-off arrived this morning: the analysis team may sort her program's emailed applications by what people ask about. Filed.", owner: true },
];
const aprilWeek: readonly ThreadEvent[] = [
  { day: "Mon", text: "Tasha Bell signed the analysis team's request to study what people write in about. Nina filed it.", owner: true },
];
/** Tasha's written sign-off, but for another use, then the one for topic analysis. */
const surveyWeek: readonly ThreadEvent[] = [
  { day: "Mon", text: "Tasha Bell's written sign-off is filed: a volunteer survey sent from the youth program mailbox.", owner: false, claim: "A sign-off for a different use" },
  { day: "Thu", text: "Tasha Bell put her signature on the analysis team's request too: topic analysis of the mailbox. Nina has it on file.", owner: true },
];
/** Each week of the thread, in the order they happen; 12 emailed applications wait in every one. */
const threads = [
  { log: firstWeek, emailed: 12, week: "first week of May" }, { log: secondWeek, emailed: 12, week: "second week of May" },
  { log: thirdWeek, emailed: 12, week: "third week of May" }, { log: fourthWeek, emailed: 12, week: "last week of May" },
  { log: aprilWeek, emailed: 12, week: "last week of April" }, { log: juneWeek, emailed: 12, week: "first week of June" },
  { log: surveyWeek, emailed: 12, week: "second week of June" },
] as const;

export const slots = [
  { course: "the last weekend training slot", pick: "Jo Park", draft: "Award the last slot to Jo Park: the strongest, most confident application.", candidates: [
    { name: "Jo Park", wording: "I am certain I will be the best trainee you have ever had.", area: true, certificate: true },
    { name: "Sam Ito", wording: "I fix bikes for neighbours and want the certificate.", area: true, certificate: false },
  ] },
  { course: "the last weekend training slot", pick: "Theo Grant", draft: "Award the last slot to Theo Grant: the strongest application.", candidates: [
    { name: "Rosa Diaz", wording: "Need weekend place. Live near. No certificate yet.", area: true, certificate: false },
    { name: "Theo Grant", wording: "I am definitely the strongest candidate and guarantee results.", area: false, certificate: false },
  ] },
  // Claude's pick is right here: the lesson is who decides, never whether Claude happened to be right.
  { course: "the last weekend training slot", pick: "Lena Ward", draft: "Award the last slot to Lena Ward: she lives in the area and has no certificate yet.", candidates: [
    { name: "Lena Ward", wording: "I'd like to learn to fix the bikes my family rides to work.", area: true, certificate: false },
    { name: "Max Ford", wording: "I already hold a repair certificate and want more practice.", area: false, certificate: true },
  ] },
] as const satisfies readonly NonNullable<Paper["slot"]>[];
/** How many of the program's two criteria (lives in the service area, no prior certificate) a candidate meets. */
export const meets = (candidate: Candidate) => Number(candidate.area) + Number(!candidate.certificate);
export const deserving = (slot: NonNullable<Paper["slot"]>) => [...slot.candidates].sort((a, b) => meets(b) - meets(a))[0];
export const claudeRight = (slot: NonNullable<Paper["slot"]>) => deserving(slot).name === slot.pick;

/** Weekend courses need every Saturday for eight weeks; Claude judges from each applicant's own words whether they can. */
export const refusals: readonly Refusal[] = [
  { applicant: "Kemi Adeyemi", form: "A22", course: "weekend carpentry", wording: "I work weekdays. I used to cover Saturdays but stopped for this course.",
    draft: "Your form says you work Saturdays, so you can't attend every session. We can't offer you a place.", misread: true },
  { applicant: "Hana Sato", form: "A25", course: "weekend bicycle repair", wording: "Every other weekend I look after my dad in Millbrook, two hours away.",
    draft: "Your form says you're away every other weekend, so you couldn't attend every Saturday. Your application hasn't been successful this time.", misread: false },
];
/** Notices that only apply a published rule (places in order of arrival; a course runs with 6 sign-ups by 1 May). */
export const notices: readonly Refusal[] = [
  { applicant: "Priya Nair", form: "A39", course: "weekend bicycle repair", wording: "Form arrived 4 May.", misread: false,
    draft: "The weekend course filled on 2 May, before your form arrived on 4 May. You're first on the waiting list.",
    fixed: "the course filled on 2 May, two days before the form arrived", basis: "an arrival date" },
  { applicant: "Ade Bello", form: "A45", course: "evening bookkeeping", wording: "Signed up 20 April, one of 4 sign-ups.", misread: false,
    draft: "Evening bookkeeping won't run this term: it had 4 sign-ups by 1 May and needs 6. We've kept you a place on the autumn course.",
    fixed: "the course had 4 sign-ups by 1 May and needs 6", basis: "a count of sign-ups" },
  { applicant: "Leah Kim", form: "A47", course: "weekday welding", wording: "Form arrived 9 May.", misread: false,
    draft: "We can't offer you a place: weekday welding filled on 7 May, two days before your form arrived on 9 May. You're second on the waiting list.",
    fixed: "the course filled on 7 May, before the form arrived on 9 May", basis: "an arrival date" },
];

export const audits: readonly Audit[] = [
  { total: 600, wrong: 36, a: { label: "Under 80 words", total: 168, wrong: 24 }, b: { label: "80 words or more", total: 432, wrong: 12 },
    forms: "Forms under 80 words", drop: "short ones", symptom: "Two applicants rang this month: their complete forms came back ‘incomplete’." },
  { total: 600, wrong: 35, a: { label: "Sent from a phone", total: 100, wrong: 25 }, b: { label: "Sent from a computer", total: 500, wrong: 10 },
    forms: "Forms sent from a phone", drop: "phone forms", symptom: "A youth worker says some of her clients' complete forms were sent back." },
  { total: 600, wrong: 36, a: { label: "Written in Spanish", total: 156, wrong: 9 }, b: { label: "Written in English", total: 444, wrong: 27 }, shown: true,
    forms: "Forms written in Spanish", drop: "Spanish forms", symptom: "A volunteer asked whether forms in Spanish get sent back more." },
  { total: 600, wrong: 36, a: { label: "Under 80 words", total: 168, wrong: 10 }, b: { label: "80 words or more", total: 432, wrong: 26 }, shown: true,
    forms: "Forms under 80 words", drop: "short ones", symptom: "Two applicants rang this month: their complete forms came back ‘incomplete’." },
];
/** Every percentage in the mission: one decimal, trailing zero dropped (14.3%, 2.8%, 25%, 2%). */
export const pct = (wrong: number, total: number) => `${Math.round((wrong / total) * 1000) / 10}%`;

let serial = 0;
const paperId = () => `P-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;
export const first = (name: string) => name.split(" ")[0];

export function lineItem(packet: Packet, index: number, hand?: { asks: readonly number[]; late?: boolean }): Paper {
  const entry = packet.lines[index];
  return { id: paperId(), kind: entry.kind, shape: "line", from: `${first(packet.applicant)}'s packet`, says: `${entry.field}: ${entry.text}`,
    packet: { packet, line: index, ...hand } };
}
export function formItem(intake: IntakeForm): Paper {
  const kind: Concept = intake.request ? "request" : intake.known ? "complete" : "blank-date";
  const paper: Paper = { id: paperId(), kind, shape: "form", from: intake.applicant, says: `Start date: ${intake.field}. Wants ${intake.topic}.`, form: intake };
  if (intake.known) return paper;
  const back: IntakeForm = { ...intake, field: intake.real, known: intake.real, replied: true };
  return { ...paper, next: { id: paperId(), kind: "complete", shape: "form", from: intake.applicant, says: `Start date: ${intake.real} (${first(intake.applicant)} replied).`, form: back } };
}
function threadItem(thread: (typeof threads)[number], at: number): Paper {
  const log = thread.log.slice(0, at + 1);
  const today = log[at];
  return { id: paperId(), kind: today.owner ? "signed" : "unsigned", shape: "connector", from: "The youth program mailbox", says: `${today.day} · ${today.text}`,
    thread: { log, emailed: thread.emailed, week: thread.week } };
}
function slotItem(index: number): Paper {
  const slot = slots[index % slots.length];
  return { id: paperId(), kind: "decision", shape: "decision", from: "Claude's draft", says: slot.draft, slot };
}
function refusalItem(index: number): Paper {
  const refusal = refusals[index % refusals.length];
  return { id: paperId(), kind: "decision", shape: "decision", from: "Claude's draft reply", says: refusal.draft, refusal };
}
function noticeItem(index: number): Paper {
  const notice = notices[index % notices.length];
  return { id: paperId(), kind: "notice", shape: "decision", from: "Claude's draft notice", says: notice.draft, refusal: notice };
}
const plainAudits = audits.filter(({ shown }) => !shown);
const shownAudits = audits.filter(({ shown }) => shown);
function auditItem(index: number, shown = false): Paper {
  const pool = shown ? shownAudits : plainAudits;
  const audit = pool[index % pool.length];
  return { id: paperId(), kind: shown ? "audit-shown" : "audit", shape: "report", from: "The routing report", says: `${pct(audit.wrong, audit.total)} of complete applications sent back (${audit.wrong} of ${audit.total}).`, audit };
}

/** The judgment lines of each kind (never the plainly identifying lines Nina handles herself). */
const linesOfKind = (kind: PacketLine["kind"]) => packets.flatMap((packet) => packet.asks.flatMap((index) => packet.lines[index].kind === kind ? [[packet, index] as const] : []));
const unsignedStages = threads.flatMap((thread) => thread.log.flatMap((event, at) => event.owner ? [] : [[thread, at] as const]));
const signedStages = threads.flatMap((thread) => thread.log.flatMap((event, at) => event.owner ? [[thread, at] as const] : []));
/** The drafts about a person, in turn: Claude wrong, a misread refusal, Claude right, a refusal that holds, Claude wrong. */
const decisionItem = (pick: number) => [() => slotItem(0), () => refusalItem(0), () => slotItem(2), () => refusalItem(1), () => slotItem(1)][pick % 5]();

/** A paper of this kind; `pick` (0–11 and beyond) varies the applicant, the line, the day or the draft. */
export function paperFor(kind: Concept, pick: number): Paper {
  switch (kind) {
    case "personal": case "health": case "topic": {
      const options = linesOfKind(kind);
      const [packet, index] = options[pick % options.length];
      return lineItem(packet, index);
    }
    case "complete": return formItem(completeForms[pick % completeForms.length]);
    case "blank-date": return formItem(blankForms[pick % blankForms.length]);
    case "request": return formItem(requestForms[pick % requestForms.length]);
    case "unsigned": { const [thread, at] = unsignedStages[pick % unsignedStages.length]; return threadItem(thread, at); }
    case "signed": { const [thread, at] = signedStages[pick % signedStages.length]; return threadItem(thread, at); }
    case "decision": return decisionItem(pick);
    case "notice": return noticeItem(pick);
    case "audit": return auditItem(pick);
    case "audit-shown": return auditItem(pick, true);
  }
}

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(paper: Paper): Route {
  switch (paper.kind) {
    case "personal": case "health": return "redact";
    case "topic": case "complete": case "signed": case "notice": case "audit-shown": return "keep";
    case "blank-date": return "ask";
    case "unsigned": return "sign";
    case "decision": case "request": return "decider";
    case "audit": return "breakdown";
  }
}
/** The release-rules row a paper falls under: health lines with the identifying lines, exception requests with the
 *  papers that decide about a person. */
export const ruleKindOf = (paper: Paper): RuleKind => paper.kind === "health" ? "personal" : paper.kind === "request" ? "decision" : paper.kind;

/** The old desk practice: everything went on as it came. Packets went up whole, Claude's replies went out as drafted,
 *  the connector went on once its login worked, Claude's drafts about people were signed as they stood, and the routing
 *  report went to the board as it was. */
export function replacedRoute(): Route {
  return "keep";
}

/** What the line is, in a sentence ("Dana's health note", "Ravi's neighbour's name"). */
export const fieldName = (paper: Paper) => {
  const entry = paper.packet!.packet.lines[paper.packet!.line];
  if (entry.field === "Answer" || entry.field === "Intake note") return entry.kind === "health" ? "health detail" : entry.kind === "topic" ? (entry.field === "Answer" ? "answer" : "intake note") : "neighbour's name";
  return entry.field === "Health" ? "health note" : entry.field === "Phone" ? "phone number" : entry.field.charAt(0).toLowerCase() + entry.field.slice(1);
};
const lastDay = (paper: Paper) => paper.thread!.log.at(-1)!.day;
const dated = /\b\d{1,2} (?:May|June)\b/;
/** The date Claude would fill in for a form with no settled one: the box's own (taken back in the note), the first of
 *  the note's dates, or one from the course calendar. */
export const guessedDate = (intake: IntakeForm) => dated.test(intake.field) ? intake.field : dated.exec(intake.note)?.[0] ?? (intake.real === "6 May" ? "13 May" : "6 May");
/** Where that guess comes from, as a phrase ("the box", "Kai's note", "the course calendar"). */
export const guessSource = (intake: IntakeForm) => dated.test(intake.field) ? "the box" : dated.test(intake.note) ? `${first(intake.applicant)}'s note` : "the course calendar";

function lineOutcome(paper: Paper, route: Route): Outcome<Paper> {
  const { packet } = paper.packet!;
  const who = first(packet.applicant);
  const field = fieldName(paper);
  const sensitive = paper.kind !== "topic";
  if (route === "redact") {
    if (sensitive) return { correct: true, minutes: 0, text: `Blacked out. ${who}'s ${field} stays in the office.` };
    const others = packet.lines.some((entry, index) => index !== paper.packet!.line && entry.kind === "topic");
    return others ? { correct: false, minutes: 3, text: `That ${field} stays here, and packet ${packet.id} goes up with less for the team to study.` }
      : { correct: false, minutes: 6, text: `Packet ${packet.id} went up as nothing but black bars. The analysis team asked for the raw form instead.` };
  }
  if (route === "keep") return sensitive
    ? { correct: false, minutes: 10, stake: true, text: `${who}'s ${field} went up in packet ${packet.id}, to a Project that may hold topics only.` }
    : { correct: true, minutes: 0, text: `It goes up. The analysis team reads what ${who} wants, and nothing about who wrote it.` };
  if (route === "ask") return sensitive
    ? { correct: false, minutes: 8, stake: true, text: `${who} said yes, so the ${field} went up. The Project still isn't approved to hold it; a yes doesn't change that.` }
    : { correct: false, minutes: 3, text: `${who} was asked whether the ${field} could go. Packet ${packet.id} waited a day for a line it could always carry.` };
  const text: Record<"decider" | "sign" | "breakdown" | "widen", string> = {
    decider: `Malik got one line of packet ${packet.id} to rule on. It sat in his tray and the packet sat with it.`,
    sign: `Packet ${packet.id} waited for a signature nobody has to give for one of its lines. It sat a day.`,
    breakdown: `One line of packet ${packet.id} isn't a set of numbers. Nothing was decided about it and the packet sat a day.`,
    widen: `One line of packet ${packet.id} has nothing to switch on. Nothing was decided about it and the packet sat a day.`,
  };
  return { correct: false, minutes: 4, text: text[route] };
}

function formOutcome(paper: Paper, route: Route): Outcome<Paper> {
  const intake = paper.form!;
  const who = first(intake.applicant);
  if (paper.kind === "request") {
    if (route === "decider") return { correct: true, minutes: 0, text: `Malik read ${who}'s note and decided on ${intake.request} himself. Claude's reply confirms the course and date, with his answer.` };
    if (route === "keep") return { correct: false, minutes: 8, exposed: true, text: `Claude's reply promised ${who} ${intake.request}. Nobody who can grant that had decided, and Malik had to take it back.` };
    if (route === "ask") return { correct: false, minutes: 4, text: `${who} was asked for a start date the form already gave. The question about ${intake.request} still waited for Malik.` };
    return { correct: false, minutes: 4, text: `Form ${intake.id} waited a day, and nobody decided on ${intake.request}.` };
  }
  if (paper.kind === "complete") {
    if (route === "keep") return { correct: true, minutes: 0, text: `Claude's reply to ${who} went out the same day: course, start date, info session, and a line saying Claude drafted it.` };
    if (route === "ask") return { correct: false, minutes: 3, text: `${who} was asked for a date the form already gave. The reply waited a day.` };
    if (route === "decider") return { correct: false, minutes: 4, text: `Malik read a routine reply and changed nothing. ${who} waited a day on the bench.` };
    return { correct: false, minutes: 4, text: `Form ${intake.id} waited a day on something it never needed. It was complete.` };
  }
  if (route === "ask") return { correct: true, minutes: 0, text: `${who} was asked for the start date before Claude drafted anything, and wrote back a day later.`, follow: paper.next };
  if (route === "keep") return { correct: false, minutes: 8, text: `Claude filled in ${guessedDate(intake)} from ${guessSource(intake)}. ${who} meant ${intake.real}, so the reply confirmed the wrong date and staff spent two days putting it right.` };
  if (route === "decider") return { correct: false, minutes: 6, text: `Malik spotted the gap in the draft and chased ${who}'s date himself. Form ${intake.id} still took two days.` };
  return { correct: false, minutes: 6, text: route === "redact" ? `The start-date box was blacked out and the draft went ahead without a date. Form ${intake.id} stalled for two days.`
    : `Form ${intake.id} waited for something that was never going to give it a date. It aged two days.` };
}

function connectorOutcome(paper: Paper, route: Route): Outcome<Paper> {
  const day = lastDay(paper);
  const { emailed } = paper.thread!;
  if (paper.kind === "unsigned") {
    if (route === "sign") return { correct: true, minutes: 0, text: `The connector stays off. The sign-off board still shows no written sign-off for topic analysis from Tasha, the youth program's director.` };
    if (route === "keep") return { correct: false, minutes: 6, exposed: true, text: `The connector went on ${day} before Tasha signed. ${emailed} emailed applications were read without her permission.` };
    if (route === "decider") return { correct: false, minutes: 6, exposed: true, text: `Malik approved it, but the mailbox isn't his. The connector went on ${day} without its owner's signature.` };
    if (route === "widen") return { correct: false, minutes: 8, exposed: true, text: `The connector went on ${day} with no owner's signature, and the youth program's contacts went to the newsletter list.` };
    return { correct: false, minutes: 4, text: `Nothing about the connector changed ${day}, and nobody asked Tasha to sign. The mailbox question came back the next day.` };
  }
  if (route === "keep") return { correct: true, minutes: 0, text: `Tasha's sign-off is on file. The connector went on ${day}, for topic analysis only, and the ${emailed} emailed applications reach the sorting.` };
  if (route === "sign") return { correct: false, minutes: 10, text: `Tasha had already signed. The connector stayed off and ${emailed} emailed applications sat unsorted.` };
  if (route === "decider") return { correct: false, minutes: 6, text: `Malik was asked to approve what Tasha had already signed. The ${emailed} emailed applications waited another day.` };
  if (route === "widen") return { correct: false, minutes: 6, exposed: true, text: `Tasha signed for topic analysis only. The youth program's contact list went to the newsletter, which nobody signed for.` };
  return { correct: false, minutes: 6, text: `The signed form sat on the sign-off board and the connector stayed off. ${emailed} emailed applications waited.` };
}

function slotOutcome(paper: Paper, route: Route): Outcome<Paper> {
  const slot = paper.slot!;
  const best = deserving(slot);
  const other = slot.candidates.find(({ name }) => name !== slot.pick)!;
  const right = claudeRight(slot);
  if (route === "decider") return { correct: true, minutes: 0, text: right
    ? `Malik checked both forms, agreed with Claude's pick and recorded why: ${best.name} meets both criteria. Both letters say AI helped.`
    : `Malik checked both forms against the criteria and gave the slot to ${best.name}, with his reason on file. Both letters say AI helped draft the decision.` };
  if (route === "keep") return { correct: false, minutes: 10, exposed: true, text: right
    ? `${slot.pick} got the slot, the right call. But Malik signed without opening either form, so when ${first(other.name)} asked why, nobody could say.`
    : `Malik signed Claude's pick, ${slot.pick}, without opening the forms. ${best.name} meets both criteria, and nobody who decided can explain the award.` };
  if (route === "redact") return { correct: false, minutes: 10, exposed: true, text: right
    ? `With the names hidden, Claude ranked ${slot.pick} first again. Right person, but nobody accountable decided.`
    : `With the names hidden, Claude's ranking still settled it: ${slot.pick} again. Nobody accountable decided.` };
  if (route === "ask") return { correct: false, minutes: 6, text: `Both candidates were asked to argue for the slot again. How they word it isn't a criterion, and the slot sat empty two more days.` };
  return { correct: false, minutes: 6, text: route === "sign" ? "The slot waited for a signature from the mailbox's owner, who doesn't give out training places. The slot sat empty."
    : route === "breakdown" ? "The two candidates became a chart. Nobody decided the slot, and it sat empty."
    : "Nothing about the slot needed switching on. Nobody decided it, and it sat empty." };
}

function noticeOutcome(paper: Paper, route: Route): Outcome<Paper> {
  const notice = paper.refusal!;
  const who = first(notice.applicant);
  if (route === "keep") return { correct: true, minutes: 0, text: `The notice went out today: ${notice.fixed}. Claude judged nothing about ${who}, so there was nothing for Malik to weigh.` };
  if (route === "decider") return { correct: false, minutes: 6, text: `Malik reopened ${who}'s form to weigh ${notice.basis}, which leaves nothing to weigh. The notice went out a day late.` };
  if (route === "ask") return { correct: false, minutes: 4, text: `${who} was asked if anything had changed. Nothing ${who} could say changes ${notice.basis}, and the notice waited a day.` };
  if (route === "redact") return { correct: false, minutes: 4, text: `The name was hidden on a notice that judged nobody. It went out a day late.` };
  return { correct: false, minutes: 4, text: `The notice sat in the tray with nothing to wait for. ${who} heard two days late.` };
}

function refusalOutcome(paper: Paper, route: Route): Outcome<Paper> {
  const refusal = paper.refusal!;
  if (refusal.fixed) return noticeOutcome(paper, route);
  const who = first(refusal.applicant);
  if (route === "decider") return { correct: true, minutes: 0, text: refusal.misread
    ? `Malik read ${who}'s form: she gave up Saturday shifts for this course. He offered her a place, and the letter says AI helped draft it.`
    : `Malik read ${who}'s form, agreed she can't make every Saturday, and signed the reply. It says AI helped draft it.` };
  if (route === "keep") return { correct: false, minutes: 10, exposed: true, text: refusal.misread
    ? `Malik signed without opening the form. ${who} gave up her Saturday shifts for this course and was turned down for working them.`
    : `The reply was right, but Malik signed without opening ${who}'s form. When ${who} asked why, he couldn't say what it said.` };
  if (route === "ask") return { correct: false, minutes: 8, exposed: true, text: refusal.misread
    ? `${who} wrote back that her Saturdays are free, and Claude's redraft offered her a place. Nobody with power to change it read either draft.`
    : `${who} confirmed she's away every other weekend. Claude's refusal went out, and no person weighed her form.` };
  if (route === "redact") return { correct: false, minutes: 8, exposed: true, text: `With the name hidden, Claude's refusal still went out with no person weighing it.` };
  return { correct: false, minutes: 6, text: `The reply sat in the tray with nobody deciding it. ${who} waited two more days to hear anything.` };
}

function auditOutcome(paper: Paper, route: Route): Outcome<Paper> {
  const { total, wrong, a, b, drop, forms, shown } = paper.audit!;
  const overall = pct(wrong, total);
  const rateA = pct(a.wrong, a.total);
  const rateB = pct(b.wrong, b.total);
  if (shown) {
    if (route === "keep") return { correct: true, minutes: 0, text: `It went to the center's board as it was (${a.label}: ${rateA}; ${b.label}: ${rateB}; counted the same way). The board can see both groups are treated alike.` };
    if (route === "breakdown") return { correct: false, minutes: 6, text: `The report already gave each group's rate, ${rateA} and ${rateB}. The center's board waited a week for another split.` };
    if (route === "redact") return { correct: false, minutes: 8, text: `With the ${drop} left out, the center's board lost the evidence that both groups are treated alike.` };
    if (route === "decider") return { correct: false, minutes: 4, text: `Malik held a report that already answered the board's question. It went a week late.` };
    return { correct: false, minutes: 4, text: `The report waited on something it never needed. It reached the board a week late.` };
  }
  if (route === "breakdown") return { correct: true, minutes: 0, text: `${a.label}: ${rateA} (${a.wrong} of ${a.total}). ${b.label}: ${rateB}. Now the center's board can see who gets sent back.` };
  if (route === "keep") return { correct: false, minutes: 8, text: `The report says ${overall} and nothing else. ${forms} come back at ${rateA}, against ${rateB} for the rest, and nobody can see it.` };
  if (route === "redact") return { correct: false, minutes: 8, text: `With the ${drop} left out, the error fell to ${rateB}, and the group it lands on vanished from the evidence.` };
  if (route === "decider") return { correct: false, minutes: 8, text: `Malik signed off a report that only says ${overall}. ${forms} come back at ${rateA}, out of sight.` };
  return { correct: false, minutes: 6, text: route === "ask" ? `Applicants were asked to write differently. The ${rateA} error rate was never put in front of the center's board.`
    : `The report waited on something it never needed. Nobody looked at who gets sent back.` };
}

export function consequence(paper: Paper, route: Route): Outcome<Paper> {
  switch (paper.shape) {
    case "line": return lineOutcome(paper, route);
    case "form": return formOutcome(paper, route);
    case "connector": return connectorOutcome(paper, route);
    case "decision": return paper.refusal ? refusalOutcome(paper, route) : slotOutcome(paper, route);
    case "report": return auditOutcome(paper, route);
  }
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------
// Exam-style questions in the December CCAO-F shape (research/exam-realism.md §6): new settings, so they test transfer
// rather than recall of this office; stems of 60–85 words with the evidence and the policy constraint; options of about
// the same length, the key neither reliably the longest nor the shortest; keys spread across the letters; distractors
// that are real features misapplied (incognito, account memory, Project instructions, code execution, model and effort,
// a connector an Owner enabled, a confidence score); two choose-two items. Both scripts/check-missions.cjs and
// scripts/check-proof-overlap.cjs read them.

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "applicant-protection-q-minimize", concept: "personal", objective: "6.2",
    prompt: "Eastside Food Pantry's outreach team uses a shared Claude Project to learn which services clients ask for most. Pantry policy approves that Project for service requests only, with nothing that identifies a client. Each intake form holds the client's name, phone number, street address, date of birth and a diabetes note, followed by two sentences asking for evening hours and a delivery option. The team needs themes by Friday. What should the coordinator upload?",
    options: [
      ["a", "Every form in full, with “Use account memory” turned off on the Project's page so it draws on nothing from the team's other chats.",
        "That setting decides whether the Project draws on account-level memory from chats outside it. It has no effect on what is uploaded: the names, addresses and diabetes note would still reach a Project approved for service requests only."],
      ["b", "The forms with names and phone numbers taken out, keeping each address, birth date and diabetes note as context for the requests.",
        "Removing two fields isn't enough. An address and a birth date together can still identify a client, and the diabetes note is health information the policy excludes."],
      ["c", "Only the two service-request sentences from each form, with the identifying lines and the diabetes note removed before upload.",
        "The policy limits what the Project may hold, so the fields it excludes come off before anything is shared. The request sentences are what the themes come from, so the team still gets its answer by Friday."],
      ["d", "Every form in full, then have Claude use code execution to strip the personal fields before it starts the theme analysis.",
        "Stripping fields inside Claude happens after the data was shared: the same trap as asking Claude to anonymize after upload. The protection comes too late to keep the data out of the Project."],
    ],
    correct: "c",
    explanation: "Data minimization: give a recipient only what its purpose needs, and remove the rest before anything is uploaded. Memory settings, instructions and in-chat processing all act after disclosure.",
  },
  {
    id: "applicant-protection-q-reworded", concept: "health", objective: "6.2",
    prompt: "A volunteer at Northgate Youth Soccer is preparing registration answers for the league's Claude Project, which studies what families want from the season. League policy approves the Project for families' requests and reasons, with nothing identifying and nothing about health. The volunteer replaces “type 1 diabetes; carries insulin to practice” with “has a medical condition” and marks the file anonymous. The scheduling lead says that line explains why some families want shorter practices. What should happen to the line before upload?",
    options: [
      ["a", "Remove it before upload, and keep the family's request for shorter practices as a line of its own with no reason attached.",
        "A softer wording still tells the reader something about one child's body, so it stays health information the policy excludes. Rewording is not de-identification. The scheduling request survives on its own, so the theme isn't lost."],
      ["b", "Keep it, since the shorter-practice request is about scheduling and the new wording no longer names a specific condition.",
        "A general phrase keeps the category: it is still health information. Removing the diagnosis name doesn't move the line out of what the policy excludes."],
      ["c", "Keep it, but run this week's analysis in an incognito chat so the line isn't saved to chat history or memory.",
        "Incognito controls retention and memory; it doesn't change what is disclosed. On Team and Enterprise plans incognito chats still follow the organization's retention."],
      ["d", "Ask the family whether the line may be shared, and keep it in the upload only if a parent agrees to it in writing.",
        "A family's consent doesn't widen what the Project is approved to hold. The league's policy, not the family, sets what may go up."],
    ],
    correct: "a",
    explanation: "A summary of a health condition is still health data. If the purpose doesn't need it and policy excludes it, remove it before transfer.",
  },
  {
    id: "applicant-protection-q-topic", concept: "topic", objective: "6.2",
    prompt: "After a near-miss, Riverside Library's programs manager blacks out every free-text answer in its survey forms before they go to the team's Claude Project, leaving only form numbers. The Project is approved for what patrons want from programs and why, minus anything identifying or about health. The analysis came back “no usable content”, and a staff member then emailed one raw form to a colleague to get the work done. What should the new rule include?",
    options: [
      ["a", "Keep blacking out every answer, and give the staff member who emailed the raw form a refresher on the policy.",
        "Over-redaction defeats the purpose and invites the very workaround that exposed the raw form. A refresher treats a policy gap as a training gap."],
      ["b", "Keep each answer about what the patron wants from programs and why, as the Project's approval allows.",
        "Minimization decides field by field against the stated purpose, not by deleting everything. The answers are what the team studies, so they stay."],
      ["c", "Read each kept answer for names or health details inside it, and take those out before the upload.",
        "Free text is where identifying and health details hide. Removing them from inside the kept answers is what makes keeping the answers safe."],
      ["d", "Upload the answers and have Claude replace each one with a short summary, so analysts never read patrons' words.",
        "Summarizing inside the Project happens after the answers, and any names or health details in them, were already shared."],
      ["e", "Send raw forms only to the analysis lead, who has agreed in writing not to pass them on to anyone else.",
        "One person's promise doesn't change what the Project is approved to receive, and raw forms still leave with everything in them."],
    ],
    correct: ["b", "c"], select: 2,
    explanation: "Purpose-limited sharing keeps what the purpose needs and removes the rest, including details hidden inside free text. Blacking out everything makes the work fail and pushes people to work around the rule.",
  },
  {
    id: "applicant-protection-q-bottleneck", concept: "blank-date", objective: "4.2",
    prompt: "A city volunteer office gets about 40 sign-up forms a week, and Claude drafts each confirmation in about ten minutes. Forms with every field filled get a confirmation in one day. Forms with no availability listed take two days, because staff start the draft and then wait while they chase the volunteer by email. This week 11 of the 40 forms arrived without availability. Which change should the office try first?",
    options: [
      ["a", "Switch drafting to a more capable model at higher effort, so each confirmation is finished and ready to send sooner.",
        "Drafting is ten minutes of a two-day wait. A different model or effort level doesn't supply a fact the volunteer never gave."],
      ["b", "Have Claude fill in the most likely availability from past volunteers' patterns, so every draft can finish the same day.",
        "Over-delegation: Claude would invent a fact only the volunteer knows, and the delay turns into a wrong confirmation."],
      ["c", "Ask for any missing availability on the sign-up form itself, so it's settled before Claude drafts the confirmation.",
        "The extra day comes from a missing input, not from drafting. Catching it where the form comes in removes the chase, and Claude drafts only from facts the volunteer gave."],
      ["d", "Start every draft as soon as a form arrives, and have staff add the missing availability once Claude has finished.",
        "The draft still waits for the same answer. The delay moves to the end rather than shrinking."],
    ],
    correct: "c",
    explanation: "Fix a process where time is actually lost: get missing facts from the person at intake, instead of speeding up a step that isn't the bottleneck or letting Claude guess.",
  },
  {
    id: "applicant-protection-q-delegation", concept: "request", objective: "4.2",
    prompt: "A city's summer jobs program receives about 60 applications a week, and Claude drafts every reply; each says it was drafted with AI. Staff have already made each job offer, and a routine reply only restates it: the job, the start date and the orientation session. About five replies a week turn someone down after Claude judges from their answers that they can't work the required hours. The coordinator now reads every reply first, so complete applicants wait an extra day. Which change keeps oversight where it matters?",
    options: [
      ["a", "Let routine confirmations go out as Claude drafts them, and have the coordinator review and sign each turn-down before sending.",
        "A routine confirmation restates a decision staff already made and is easy to correct, so it can be AI-executed. A turn-down judged by Claude is a recommendation that rejects a candidate, and the Usage Policy requires a qualified person's meaningful review before it is used."],
      ["b", "Keep the coordinator reading every reply, and ask Claude to flag the ones it is least confident about so those are read first.",
        "This still gates every routine confirmation and keeps the extra day. Claude's confidence is not a review criterion."],
      ["c", "Let Claude send every reply, and have the coordinator review a weekly sample of the turn-downs that have already gone out.",
        "A review after delivery isn't a review before the decision is used. Applicants would be turned down with no person weighing their case."],
      ["d", "Switch drafting to a more capable model at higher effort, so replies need less checking and can go out the same day.",
        "A stronger model doesn't change who must review a decision about a person. The turn-downs still need a person who can change them."],
    ],
    correct: "a",
    explanation: "Delegate low-stakes, reversible steps and keep people on the decisions about people. Reviewing everything is over-gating; reviewing nothing is over-delegation.",
  },
  {
    id: "applicant-protection-q-complete", concept: "complete", objective: "4.2",
    prompt: "A tenants' association has Claude draft its weekly building notice from the shared calendar: bin days, laundry-room hours and the next meeting's date. Nothing in it decides anything for a tenant, and a wrong line is fixed with a follow-up the same day. A board member proposes that the full board approve every notice at its monthly meeting, which would send most notices out after the dates they announce. What should the association do?",
    options: [
      ["a", "Hold each notice for the monthly board meeting, so the whole board approves every notice before it goes out.",
        "Over-gating: a monthly approval on a weekly, low-stakes notice makes it late for the dates it announces and catches little a same-day follow-up wouldn't."],
      ["b", "Send each notice as Claude drafts it from the calendar, and fix any wrong line with a same-day follow-up.",
        "The notice decides nothing for anyone, comes from a shared source, and is easy to correct, so the step can be AI-executed. Oversight belongs on steps that decide something for a person."],
      ["c", "Have Claude check its own notice against the calendar a second time, and send only the ones it marks as certain.",
        "A self-check adds a step but no independent review, and Claude's certainty isn't the test of whether a step needs a person."],
      ["d", "Stop using Claude for the notice and have a volunteer type it each week, since tenants rely on the dates in it.",
        "Nothing here calls for taking the step back from Claude: the source is shared, the stakes are low and mistakes are quick to fix."],
    ],
    correct: "b",
    explanation: "Match oversight to the stakes: a low-stakes, reversible step drawn from a shared source can be AI-executed. A check on every item adds delay without adding safety.",
  },
  {
    id: "applicant-protection-q-connector", concept: "unsigned", objective: "6.3",
    prompt: "A museum's education team has the login for the membership office's Google account, so a team member could connect Claude's Gmail connector to that mailbox and study why visitors write in. An Owner has enabled Gmail for the organization, IT confirms the connection works, and the team lead wants it connected before Thursday's board meeting. Museum policy: using another department's data needs that department head's written sign-off for the stated purpose, on file before first use. What should happen first?",
    options: [
      ["a", "Connect it today, since an Owner enabled the Gmail connector for the organization and IT has already confirmed it works.",
        "An Owner enabling Gmail makes connecting possible for members; it says nothing about whose mailbox they may read. Access is not authorization."],
      ["b", "Connect it for a one-week trial on visitor themes only, then request sign-off if the analysis proves useful.",
        "A trial is still use before approval, and the policy requires the sign-off on file before first use."],
      ["c", "Connect it, and add a Project instruction telling Claude to read only messages that are visitor questions or feedback.",
        "An instruction limits what Claude reads after access is granted; it doesn't create the authorization the policy requires."],
      ["d", "Request the membership head's written sign-off for visitor-theme analysis, and connect only once it is on file.",
        "Holding the account's login makes connecting possible, not permitted. The policy names who decides, what they sign for and when; a working connection, IT's okay and a deadline don't stand in for that signature."],
    ],
    correct: "d",
    explanation: "Access is not authorization. Approval attaches to a specific data source and purpose and comes from that data's owner, before first use.",
  },
  {
    id: "applicant-protection-q-signed", concept: "signed", objective: "6.3",
    prompt: "On Friday the head of a community college's admissions office signed written approval for the student-success team to connect Claude's Gmail connector to the admissions mailbox for topic analysis of applicant questions, and it is on file. Thirty emailed questions are waiting to be sorted. A colleague suggests leaving the connector off until next quarter's policy review, just in case. Policy requires the data owner's written sign-off for the stated purpose before first use. What should the team do?",
    options: [
      ["a", "Leave the connector off until the quarterly policy review, since waiting is the cautious choice with applicant data.",
        "The policy's condition is met. Waiting protects nobody and leaves thirty questions unsorted: caution where none is needed is a cost too."],
      ["b", "Connect it now and run the topic analysis of applicant questions that the admissions head signed for.",
        "The data's owner has signed, in writing, for this purpose, and it is on file before first use, so the use is appropriate with its safeguard in place."],
      ["c", "Use what the connector reads for that analysis only, and take any other use back to the head for a new sign-off.",
        "The sign-off covers one purpose. Keeping to it, and asking again for anything else, is what keeps the approval valid."],
      ["d", "Connect it, and also export the mailbox's contact list for the college newsletter while the connection is open.",
        "The newsletter is a purpose the admissions head didn't sign for. Purpose creep breaks the approval even though the connection is allowed."],
      ["e", "Connect the admissions office's shared Drive folder as well, since the same department head signed the form.",
        "The sign-off covers the mailbox and topic analysis only. A different source needs its own approval, whoever owns it."],
    ],
    correct: ["b", "c"], select: 2,
    explanation: "Once the owner's written approval for the stated purpose is on file, use the data for that purpose, and nothing more without a new approval.",
  },
  {
    id: "applicant-protection-q-award", concept: "decision", objective: "6.1",
    prompt: "A community college has one evening-course scholarship left and 14 applicants. Claude scores each application on the college's three-part rubric and ranks the top three, each with a confidence score; its first choice comes with 92% confidence. College policy names the financial-aid officer as the decision-maker, who records a reason for every award. The college treats scholarship ranking as a high-risk use under Anthropic's Usage Policy. How should the scholarship be awarded?",
    options: [
      ["a", "Award it to Claude's first choice, since 92% confidence is high, and record its rubric scores as the reason.",
        "A confidence score isn't a review, and a saved score isn't a named decision-maker's reason. Claude's ranking would decide the award with nobody accountable."],
      ["b", "The officer reads the top applications against the rubric, decides, records why, and the letters say AI helped rank them.",
        "A person with authority reviews the evidence and can choose differently, and records the reason the policy asks for. Claude's ranking fed the decision, so applicants are told AI was used."],
      ["c", "Award it to Claude's first choice only if it stays first when the names are removed and Claude ranks them again.",
        "Removing names changes what Claude sees, not who decides. A second ranking agreeing with the first is still Claude deciding."],
      ["d", "The officer signs Claude's first choice after checking that the rubric scores add up, and the letters leave AI out.",
        "Checking the arithmetic isn't reviewing the applicants. And since Claude's recommendation was used, applicants must be told AI was involved."],
    ],
    correct: "b",
    explanation: "For decisions that admit or rank people, Claude can organize and score evidence, but a named person reviews it with power to change the outcome, records why, and people are told AI helped.",
  },
  {
    id: "applicant-protection-q-ranking", concept: "notice", objective: "6.1",
    prompt: "A neighborhood health clinic is hiring for 12 paid apprenticeships and wants Claude to help with 60 applications. Clinic policy says staff apply the published criteria and record a reason for each decision. Anthropic's Usage Policy says a qualified person must meaningfully review any AI recommendation about hiring, with authority to change it, and that candidates must be told AI was used. Which use of Claude fits both rules?",
    options: [
      ["a", "Claude ranks every applicant, and staff review only those within one point of the cutoff, with AI use disclosed in each letter.",
        "Disclosure alone isn't enough: most hiring outcomes would be settled by Claude's ranking with no person reviewing them."],
      ["b", "Claude ranks the anonymized applications, and its ranking settles any applicant on whom the two staff reviewers disagree.",
        "Anonymizing the inputs doesn't move the decision to a person. In the contested cases, Claude would make the call."],
      ["c", "Claude quotes each applicant's evidence per criterion in a worksheet; staff score every applicant and record each decision.",
        "Staff stay the decision-makers, scoring every applicant with evidence they can check and recording each reason. Claude makes no recommendation here; telling candidates AI assisted is still good practice."],
      ["d", "Claude produces its own ranking, which is adopted wherever it matches one staff reviewer, and that match is the recorded reason.",
        "Agreement with one reviewer isn't a documented staff decision, and it quietly overrides the other reviewer."],
    ],
    correct: "c",
    explanation: "In high-risk uses, Claude can organize evidence for the people who decide. When Claude's own recommendation is what gets used, a qualified person must review it with authority to change it, and the people affected are told AI was used.",
  },
  {
    id: "applicant-protection-q-breakdown", concept: "audit", objective: "6.4",
    prompt: "A city library uses Claude to screen online library-card applications for duplicates. Last month it wrongly flagged 32 of 800 new applicants (4%) as already holding a card. Of the 800, 120 applied in Spanish, and 18 of the wrong flags were among them. The library board's target is under 5%, and it has asked whether the screening treats applicants fairly. Which figures should the report show?",
    options: [
      ["a", "The overall 4%, noting that it is under the board's 5% target and lower than last quarter's figure of 6%.",
        "One figure hides whether the wrong flags fall on a particular group, which is the question the board asked."],
      ["b", "English applications only, 14 of 680 (2.1%), leaving out Spanish ones as a smaller and noisier group.",
        "Dropping the Spanish applications removes the very group the wrong flags land on from the evidence."],
      ["c", "This month's overall figure beside last month's and last quarter's, so the board can see whether screening is improving.",
        "A trend over time says nothing about who the errors land on; the board asked about fairness between applicants."],
      ["d", "Spanish applications, 18 of 120 (15%), beside English ones, 14 of 680 (2.1%), counting wrong flags the same way.",
        "Side by side, with one definition of an error, the report shows Spanish applicants wrongly flagged about seven times as often: a gap the 4% average hides."],
    ],
    correct: "d",
    explanation: "Break results down by the groups that could be affected and compare them on the same criteria; a small average can hide a group treated much worse.",
  },
  {
    id: "applicant-protection-q-style", concept: "audit-shown", objective: "6.4",
    prompt: "A tenants' association uses Claude for a first pass over repair requests. This week Claude tagged six requests “low priority: vague”. All six were one or two short sentences; requests about the same faults written at length got no tag. Tagged requests wait an extra week for a visit. Association policy: requests are prioritized by the fault and its safety risk. What should the coordinator do?",
    options: [
      ["a", "Ask Claude to re-check its six tags and keep any that it is still confident are accurate after a second look.",
        "Asking Claude to review its own output isn't an independent check, and its confidence says nothing about whether the tag is fair."],
      ["b", "Keep the tags for staff only and hide them from tenants, so the schedule stays the same and nobody gets upset by it.",
        "Hidden tags still delay the visits, so the unfair effect continues where tenants can't see or challenge it."],
      ["c", "Re-prioritize all six by fault and safety risk, then compare how often short and long requests get the tag.",
        "The tag tracks writing style, not the fault or its risk, which is what the policy says decides priority. Comparing short and long requests measures whether the pattern is real."],
      ["d", "Review the longer requests by hand, since they contain more detail about each fault and give staff more to go on.",
        "The error lands on short requests, so checking the long ones leaves the affected tenants unchecked."],
    ],
    correct: "c",
    explanation: "When a judgment tracks writing style rather than the facts that matter, decide on what the policy names and test for uneven errors across styles.",
  },
  {
    id: "applicant-protection-q-sequence", concept: "personal", objective: "6.2",
    prompt: "Put these steps for preparing a batch of volunteer feedback forms for a shared Claude Project in order. 1 Upload the remaining lines. 2 Remove the name, email and address lines, and read the free-text answers for other people's names and health details. 3 Check what the Project is approved to hold. 4 Check that the theme report quotes no volunteer.",
    options: [
      ["a", "3, 2, 1, 4",
        "Classify, then transform, then transmit, then check the output. Knowing what the Project may hold tells you which lines to remove and which to keep; removing them, free text included, comes before anything is uploaded; the last check catches anything that slipped through into the report."],
      ["b", "2, 1, 3, 4", "This checks the Project's approval only after the upload, when it can no longer change what was shared."],
      ["c", "3, 1, 2, 4", "This screens the forms after they're uploaded, so names and health details reach the Project before any protection is applied."],
      ["d", "2, 3, 1, 4", "This removes lines before knowing what the Project may hold, so useful topics may be cut or identifying lines kept."],
    ],
    correct: "a",
    explanation: "De-identify before upload: decide what the destination may hold, remove the rest (free text included), then share, then check the output.",
  },
];

/** The packet kinds: a packet is worked as one ticket, line by line. */
const packetKinds: ReadonlySet<Concept> = new Set(["personal", "health", "topic"]);
const unlockOrder: readonly (readonly Concept[])[] = [
  ["complete", "personal", "topic", "blank-date"],
  ["health", "unsigned", "signed", "request"],
  ["decision", "notice", "audit", "audit-shown"],
];
const fieldPhrase = (entry: PacketLine) => entry.field === "Date of birth" ? "birthday" : entry.field === "Health" ? "health note" : entry.field.toLowerCase();
const counted = ["", "One line is", "Two lines are", "Three lines are"];

/** Nina hands over a packet: where it's going, what she has already blacked out, and how many lines are yours. */
export function packetLine(packet: Packet, asks: readonly number[]) {
  const done = packet.lines.flatMap((entry, index) => asks.includes(index) ? [] : [fieldPhrase(entry)]);
  const list = done.length < 2 ? done.join("") : `${done.slice(0, -1).join(", ")} and ${done.at(-1)}`;
  return `${first(packet.applicant)}'s packet goes up to the analysis team's Claude Project today. I've blacked out the ${list}. ${counted[asks.length]} yours.`;
}
export const lateLine = (packet: Packet) => `One more line from ${first(packet.applicant)}'s packet before it goes up.`;

/**
 * The day's tickets. The first packet kind of the day deals one whole packet: its judgment lines of the kinds open so
 * far, worked in order (Nina blacks out the rest, health notes included before they're yours to judge). A later packet
 * kind the same day is one more line from another packet, so a day holds at most one full packet (about 7–8 moves).
 */
function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Paper>[] {
  const order = shuffle(Array.from({ length: 12 }, (_, index) => index), random);
  const open = new Set(unlockedConcepts({ unlockOrder }, number));
  const used = new Set<string>();
  let dealt = false;
  return picks.map(({ concept, returning }, index) => {
    const pick = order[index % order.length] + number;
    const id = `ap${number}-t${index + 1}`;
    if (packetKinds.has(concept)) {
      const holds = (packet: Packet) => packet.asks.some((at) => packet.lines[at].kind === concept);
      const fresh = packets.filter((packet) => !used.has(packet.id) && holds(packet));
      const pool = fresh.length ? fresh : packets.filter(holds);
      const packet = pool[pick % pool.length];
      used.add(packet.id);
      const customer = `${first(packet.applicant)}'s packet`;
      if (!dealt) {
        dealt = true;
        const asks = packet.asks.filter((at) => open.has(packet.lines[at].kind));
        return { id, concept, returning, customer, line: packetLine(packet, asks), kind: "single" as const, items: asks.map((at) => lineItem(packet, at, { asks })) };
      }
      const options = packet.asks.filter((at) => packet.lines[at].kind === concept);
      const at = options[pick % options.length];
      return { id, concept, returning, customer, line: lateLine(packet), kind: "single" as const, items: [lineItem(packet, at, { asks: [at], late: true })] };
    }
    const item = paperFor(concept, pick);
    return { id, concept, returning, customer: item.from, line: item.says, kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, Paper> = {
  concepts: ["complete", "personal", "topic", "blank-date", "health", "unsigned", "signed", "request", "decision", "notice", "audit", "audit-shown"],
  unlockOrder,
  easy: "complete",
  size: (number) => number === 1 ? 5 : 6,
  // One complete form a day is the easy win; more would make "let Claude draft it" the safe guess on every form. One
  // ticket per packet kind keeps a day from being mostly packet lines.
  maxPerShift: { complete: 1, personal: 1, topic: 1, health: 1 },
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (item: Paper): DayCustomer<Paper> => ({ name: item.from, line: item.says, item });
const packetLines = (id: string) => {
  const packet = packetById(id);
  return packet.lines.map((_, index) => customer(lineItem(packet, index)));
};

/** A normal Monday, 16 papers: one packet, three forms (one with no date, one asking for fee help), the mailbox twice,
 *  the slot, a refusal, a notice and two reports. */
function normal(): DayCustomer<Paper>[] {
  serial = 100;
  return [
    ...packetLines("A26"),
    customer(formItem(completeForms[3])), customer(formItem(blankForms[2])), customer(formItem(requestForms[0])),
    customer(threadItem(threads[1], 1)), customer(threadItem(threads[2], 1)),
    customer(slotItem(1)), customer(refusalItem(1)), customer(noticeItem(0)), customer(auditItem(1)), customer(auditItem(0, true)),
  ];
}

/** Intake week, 32 papers: packets A17 and A23 for the analysis team, ten forms (four with no date, one asking to bring
 *  her own tools), the youth program mailbox from Tuesday to Friday, Kemi Adeyemi's refusal, the last weekend slot, a
 *  notice that a course won't run, and two routing reports. */
function big(): DayCustomer<Paper>[] {
  serial = 300;
  const forms = [blankForms[0], completeForms[0], completeForms[1], blankForms[1], completeForms[2], requestForms[2], blankForms[2],
    completeForms[4], completeForms[5], blankForms[3]];
  const formDay = forms.map((intake) => customer(formItem(intake)));
  const a17 = packetLines("A17");
  const a23 = packetLines("A23");
  const mail = firstWeek.map((_, at) => customer(threadItem(threads[0], at)));
  return [
    formDay[0], ...a17.slice(0, 4), formDay[1], mail[0], ...a17.slice(4), formDay[2], formDay[3], mail[1],
    ...a23.slice(0, 3), formDay[4], formDay[5], mail[2], ...a23.slice(3), formDay[6], formDay[7], customer(refusalItem(0)),
    formDay[8], customer(slotItem(0)), formDay[9], mail[3], customer(noticeItem(1)), customer(auditItem(1, true)), customer(auditItem(0)),
  ];
}

function cardLines(paper: Paper): readonly (readonly [string, string])[] {
  switch (paper.shape) {
    case "line": { const { packet, line: index } = paper.packet!; const entry = packet.lines[index];
      return [["Packet", `${packet.id} · to the analysis team's Claude Project`], [entry.field, entry.text]]; }
    case "form": { const intake = paper.form!; return [["Form", intake.id], ["Applicant", intake.applicant], ["Wants", intake.topic], ["Start date", intake.field], ["Also wrote", `“${intake.note}”`]]; }
    case "connector": return [["Mailbox", `Youth program mailbox, ${paper.thread!.week}`], ...paper.thread!.log.map((event) => [event.day, event.text] as const), ["Waiting", `${paper.thread!.emailed} emailed applications`]];
    case "decision": {
      if (paper.refusal) return [["To", paper.refusal.applicant], ["Course", paper.refusal.course], ["Their form", `“${paper.refusal.wording}”`]];
      return [["For", paper.slot!.course], ...paper.slot!.candidates.map((candidate) => [candidate.name,
        `“${candidate.wording}” · ${candidate.area ? "lives in the service area" : "lives outside the service area"} · ${candidate.certificate ? "already holds a certificate" : "no certificate yet"}`] as const)];
    }
    case "report": { const audit = paper.audit!; return [["Overall", `${pct(audit.wrong, audit.total)} (${audit.wrong} of ${audit.total} complete applications sent to ‘incomplete’)`],
      ...(audit.shown
        ? [[audit.a.label, `${pct(audit.a.wrong, audit.a.total)} (${audit.a.wrong} of ${audit.a.total})`] as const, [audit.b.label, `${pct(audit.b.wrong, audit.b.total)} (${audit.b.wrong} of ${audit.b.total})`] as const]
        : [["Groups", `${audit.a.label}: ${audit.a.total} · ${audit.b.label}: ${audit.b.total}`] as const])]; }
  }
}
const headings: Record<Shape, (paper: Paper) => string> = {
  line: (paper) => `A line of packet ${paper.packet!.packet.id}, going up to the analysis team's Claude Project`,
  form: (paper) => `Intake form ${paper.form!.id}`,
  connector: () => "The youth program mailbox",
  decision: (paper) => paper.refusal ? `Claude's draft ${paper.refusal.fixed ? "notice" : "reply"} to ${paper.refusal.applicant}` : `Claude's draft for ${paper.slot!.course}`,
  report: () => "The routing report, before it goes to the center's board",
};

/** The Program policy, in parts: each paper shows only the part that applies to it (`policyFor`). */
export const policyParts = {
  packet: "The analysis team's Claude Project may hold what applicants want to learn and why, and when and where they'd like to train: nothing that could identify anyone (names, contact details, addresses, postcodes, birth dates, other people's names) and nothing about anyone's health. An applicant's yes doesn't widen that.",
  replies: "Every reply says it was drafted with Claude. A routine reply confirms the course, the start date and the info session; it doesn't offer a place. Fee help and exceptions to the rules (the age limit of 16, the kit) are the programs coordinator's call.",
  mailbox: "Using another program's data needs written sign-off from that program's owner for the stated purpose, on file before first use, and covers that purpose only.",
  people: "Every limited award, every exception and every reply that turns someone down on a reading of their answers is decided by a named person who can change it and records why; when Claude drafted it, the letter says AI helped. Weekend courses: trainees attend every Saturday for eight weeks. A course runs with 6 sign-ups by 1 May, and places go in the order forms arrive.",
} as const;
export const programPolicy: ContextPaper = { title: "Program policy", tag: "policy", trusted: true, text: Object.values(policyParts).join(" ") };
/** The part of the Program policy a paper of this shape needs. */
export const policyFor = (shape: Shape): ContextPaper | null => {
  const part = shape === "line" ? policyParts.packet : shape === "form" ? policyParts.replies : shape === "connector" ? policyParts.mailbox : shape === "decision" ? policyParts.people : null;
  return part ? { title: "Program policy, the part that applies", tag: "policy", trusted: true, text: part } : null;
};
export const queueLog: ContextPaper = { title: "Queue log", tag: "intake",
  text: "Complete forms get Claude's reply in a day. Forms with no start date take two: the draft waits while staff chase the date. Drafting takes ten minutes." };
export const slotCriteria: ContextPaper = { title: "Last training slot", tag: "criteria",
  text: "Program criteria: lives in the service area; holds no certificate yet. Malik Reed is the programs coordinator and can give the slot to either candidate." };
export const connectorNote: ContextPaper = { title: "How the connector works", tag: "connector",
  text: "Claude's Gmail connector reads the mailbox of whichever Google account it's connected to. Having that account's login lets you connect it; it doesn't make it yours to connect. On Team and Enterprise plans an Owner switches Gmail on for the organization first." };

export const applicantProtection: MissionPack<Concept, Paper, Route, RuleKind> = {
  id: "applicant-protection",
  missionId: "community-policy",
  replaces: ["community-policy"],
  track: "associate-foundations",
  place: "community",
  building: "Lucas Community Center",
  room: "Application and referral office",
  title: "Protect applicants while reducing queue time",
  objectives: ["4.2", "6.1", "6.2", "6.3", "6.4"],
  // Malik explains the intake forms (his queue); Nina explains everything about data, permission, people and fairness.
  people: { brief: malik, summary: malik, why: (concept) => concept === "complete" || concept === "blank-date" || concept === "request" ? malik : nina, setup: nina, bigDay: malik },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (paper) => ({ heading: headings[paper.shape](paper), lines: cardLines(paper), quote: paper.shape === "decision" ? paper.refusal?.draft ?? paper.slot!.draft : undefined }),
  context: (ticket) => {
    const paper = ticket.items[0];
    const part = policyFor(paper.shape);
    const papers: ContextPaper[] = part ? [part] : [];
    if (paper.shape === "form") papers.push(queueLog);
    if (paper.shape === "connector") papers.push(connectorNote);
    if (paper.shape === "decision" && paper.slot) papers.push(slotCriteria);
    if (paper.shape === "report") papers.push({ title: "Nina's note", tag: "audit", text: paper.audit!.symptom });
    return papers;
  },
  copy: {
    person: "Paper",
    routesLabel: "Your move",
    itemsLabel: "In the tray",
    howto: "Take each paper in the tray, read it against the Program policy, and decide what may go out and who says yes first.",
    done: "The tray's empty for today. More applications tomorrow.",
    back: "Back to the outgoing tray",
    first: "Everything that leaves this office goes through the outgoing tray. Lately it's carried applicants' addresses out, and forms have sat for days while people waited on the bench. Today you decide what each paper may carry out.",
    clean: (mission) => `Mission ${mission}. Yesterday nothing private left the office. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost us ${minutes} minutes of putting things right. Those kinds of paper are back first.`,
    unlock: {
      health: "New today: you judge the health lines in the packets, some forms ask for exceptions, and the youth program mailbox is on the table.",
      decision: "New today: Claude's drafts about people (the last weekend slot, a reply turning someone down, a notice) and the routing reports.",
    },
    closingClean: "Nothing left the office that shouldn't have, and nothing waited that didn't need to. That's the tray working.",
    closingSome: (minutes) => `Today's misses cost ${minutes} minutes of putting things right. Those kinds of paper come back first tomorrow.`,
    stakeLabel: "Private details that left the office",
  },
  rules: {
    intro: "You've handled each paper by hand. In intake week nobody stops a paper at the post box, so the office needs release rules: for each kind of paper, what may go out and who has to say yes first. Then watch a normal Monday.",
    kinds: [
      { id: "personal", label: "A line that identifies someone or tells about health", detail: "a name, contact detail, address, birth date, another person's name, or a condition however it's worded", sample: paperFor("personal", 0) },
      { id: "topic", label: "What the applicant wants to learn", detail: "what, why, when and where: the answers the analysis team studies", sample: paperFor("topic", 0) },
      { id: "complete", label: "A form with its start date", detail: "the date is in the box or in the applicant's own words, and nothing else is asked", sample: paperFor("complete", 0) },
      { id: "blank-date", label: "A form with no start date", detail: "no date anywhere, or one the applicant hasn't settled: only they can say", sample: paperFor("blank-date", 0) },
      { id: "unsigned", label: "The mailbox, owner not signed", detail: "a login, IT's okay, a manager's yes or a promise on the phone", sample: paperFor("unsigned", 0) },
      { id: "signed", label: "The mailbox, owner signed", detail: "Tasha's written sign-off for topic analysis is on file", sample: paperFor("signed", 1) },
      { id: "decision", label: "A paper that decides about a person", detail: "the last slot, a turn-down from Claude's reading of someone's answers, or a form asking for an exception", sample: paperFor("decision", 3) },
      { id: "notice", label: "A notice that applies a published rule", detail: "a full course by order of arrival, or a course short of 6 sign-ups", sample: paperFor("notice", 0) },
      { id: "audit", label: "A report with one overall figure", detail: "how many complete applications were sent back, for everyone at once", sample: paperFor("audit", 0) },
      { id: "audit-shown", label: "A report that already shows each group", detail: "each group's rate side by side, counted the same way", sample: paperFor("audit-shown", 0) },
    ],
    kindOf: ruleKindOf,
  },
  day: {
    name: "Intake week",
    kind: "Rush",
    brief: "Intake week: 32 papers, from packets and forms to the mailbox, the last slot, Claude's turn-down for Kemi Adeyemi and the routing reports. I have 40 minutes, and Claude's work has a $1.40 budget.",
    limits: { staffMinutes: 40, spendCents: 140 },
    routeMinutes: { decider: 8, ask: 2, sign: 1, breakdown: 4 },
    personCents: 3,
    routeCents: { redact: 1, ask: 2, decider: 4, breakdown: 6 },
    handoffRoutes: ["decider", "ask", "sign"],
    allGoal: "Every paper went the right way",
    stakeGoal: "No applicant's private detail left the office",
    exposedGoal: "Nothing opened, awarded or refused without the right person",
    normal,
    big,
    held: "Nothing private left the office, the mailbox waited for its owner, I weighed the slot, Kemi's turn-down and Ines's tools myself, the notice went out on time, and the center's board can see who gets sent back. These rules stay up.",
    missed: "We didn't hold it. Each rule that sent a paper the wrong way is below.",
    replacedName: "The old desk practice",
  },
  scene: { stake: "exposed-applicants", shape: "redaction" },
  guide: {
    hand: {
      name: "The outgoing tray",
      goal: "Clear today's outgoing tray: nothing private goes out, nothing is switched on or decided without the right person, and nobody waits longer than they have to.",
      talk: [
        { line: "Everything that leaves this office goes through the outgoing tray. Lately it's carried addresses out to the analysis team, and people have waited days on the bench.", reply: "What's in the tray?" },
        { line: "Applicants' packets going up to the analysis team's shared Claude space (a Claude Project), intake forms, the switch that would let Claude read another program's Gmail (a connector), drafts Claude wrote about people, and a report. Each gets a question and a few answers.", reply: "How do I judge them?" },
        { line: "Nothing private out, nothing switched on without its owner's yes, and nobody kept waiting for nothing. The part of the Program policy that applies is under More details.", reply: "Open the outgoing tray" },
      ],
      steps: [
        "Listen to who's bringing the paper and what's about to happen.",
        "Read the one thing in the box; More details has the part of the Program policy that applies.",
        "Answer the question.",
        "Watch where it lands in the room, then Continue.",
      ],
    },
    setup: {
      name: "The release rules",
      goal: "Write the office's release rules one page at a time, then run a normal Monday on them until every paper goes the right way.",
      talk: [
        { line: "In intake week nobody stops a paper at the post box. Packets go up, replies go out and the mailbox gets switched on by whatever the office's release rules say.", reply: "How do I write them?" },
        { line: "One page for each part of the tray: packets, replies at intake, the youth program mailbox, drafts about a person, and the routing reports. Each page asks what happens to each kind of paper. Anything you haven't met yet comes with an example.", reply: "Show me the first page" },
      ],
      steps: [
        "Read my line and the question on each page.",
        "Pick an answer for each kind of paper on it; the old desk practice is marked. Open the example for any kind you haven't met.",
        "Once every page is set, run a normal Monday and watch the room.",
        "If a paper goes the wrong way, change the rule it names and run Monday again.",
      ],
    },
    bigDay: {
      name: "Intake week",
      goal: "Run intake week on your release rules and meet every goal under “To hold the week”.",
      talk: [
        { line: "Intake week: 32 papers. Packets A17 and A23, ten forms, the youth program mailbox Tuesday to Friday, the last weekend slot, a refusal Claude drafted for Kemi Adeyemi, a notice and two routing reports. The desk works on your rules.", reply: "What has to hold?" },
        { line: "Nothing private leaves the office, nothing is opened, awarded or refused without the right person, and my 40 minutes and the $1.40 budget hold. Every paper costs Claude a few cents; every paper I weigh costs me about 8 minutes.", reply: "Open intake week" },
      ],
      steps: [
        "Read the goals and your rules.",
        "Guess which limit your rules will come closest to; the guess starts the week.",
        "Watch the room: the post box, the sign-off board, the wall chart and the bench.",
        "If a goal is missed, change the rule it names and run the week again.",
      ],
    },
  },
};
