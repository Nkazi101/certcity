// Maplewood School · "Prepare enrollment replies" (CCAO-F guide v1.1 2.3 verify claims against sources, 2.4 decide when
// human verification is needed; December 7, 2026 guide 2.2 detect and verify unsupported content, 2.3 choose review depth
// and escalation). The building successor of the enrollment-replies station mission (pack id enrollment-table, mission id
// enrollment-replies, so its pathway entry, exam coverage and saved progress carry over).
// Claude drafts the front office's replies to families from the papers in the office's Claude Project, and names the
// paper behind every line (the Project's instruction). Each reply is a translucent sheet; on the front office's light
// table lie those papers: this year's enrollment bulletin, last year's bulletin (signed, but replaced), the newsletter
// draft awaiting a board vote, Claude's never-signed drafts from last spring, the contractor's signed letter on the gym,
// a hopeful facilities email, the Late request policy and Felicia's signed decision notes. Each reply arrives laid on the
// paper Claude cited; slid onto another, a claim lines up and glows where the paper says the same, doubles into a ghost
// where it says something else, shows the paper's own "not set" line where it says no day is set, and shows nothing
// beneath where the paper is silent (lib/missions/light-table.ts computes it). A paper counts when it is signed by
// whoever owns the fact and not replaced since (`counts`). Then the learner decides what the family hears. Stage 2 writes the
// send checklist the office's two aides follow, page by page; the big day is enrollment week, with Felicia's minutes and
// her calls back limited (no spend: claude.ai is priced per seat), beside the old office, which sent every draft as written.
// Research and fact checks: research/mission-briefs/enrollment-table.md.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "supported" | "signed-other" | "decided" | "incorrect" | "outdated" | "unsupported" | "draft-only" | "decision" | "copied-reply";
export type Route = "keep" | "correct" | "strike" | "felicia" | "claude" | "recheck";
export type PaperId = "bulletin" | "template" | "newsletter" | "last-term" | "contractor" | "email" | "policy" | "notes";

/** One fact a paper (or a claim) can state, by its topic. Exceptions are per family ("exception:ellis"). */
export type Subject = "spring-close" | "fall-close" | "proof" | "documents" | "office-hours" | "open-house-day" | "open-house-time" | "screening"
  | "records" | "bus" | "uniforms" | "east-wing" | "music-room" | "class-lists" | "playground" | "gym" | "picture-day" | "club-start" | "orientation" | `exception:${string}`;

/** A line of a paper: its words, and the facts it states (null: it speaks of the topic but sets no value). */
export type PaperLine = { text: string; facts: Partial<Record<Subject, string | null>> };
export type DeskPaper = {
  id: PaperId;
  /** The paper's name on the table. */
  title: string;
  /** Its name on a button ("Bulletin, last year"). */
  short: string;
  /** How a sentence names it after "the" ("bulletin from last year"). */
  named: string;
  /** What the paper is, as its header reads (who signed it, when, or that nobody did). */
  stamp: string;
  /** The stamp in a few words, beside the paper's short name ("signed last year"). */
  brief: string;
  /** Signed by the person who owns the fact. */
  signed: boolean;
  /** Still in force (not replaced, not a draft). The room and the box never mark either; the stamp says it. */
  current: boolean;
  lines: readonly PaperLine[];
  /** For the policy: the rule it lays down about exceptions. */
  rule?: string;
};

/** A claim on Claude's sheet: its words, the topic, and the value as written. */
export type Claim = { text: string; subject: Subject; value: string };
/** One of Claude's draft replies to a family: the sheet the learner lays on the papers. */
export type ReplySheet = {
  id: string;
  kind: Concept;
  /** The family's name, and how the reply addresses them. */
  family: string;
  to: string;
  /** What the family wrote. */
  asks: string;
  claims: readonly Claim[];
};

const jordan: Speaker = { name: "Jordan Chen", role: "School administrator", portrait: "jordan" };
const felicia: Speaker = { name: "Felicia Grant", role: "Enrollment lead" };
export const owner = "Felicia Grant";

// ---- The papers on the light table (the documents in the office's Claude Project) --------------------------------------

export const deskPapers: readonly DeskPaper[] = [
  { id: "bulletin", title: "Enrollment bulletin, this year", short: "Bulletin, this year", named: "bulletin from this year", stamp: "Signed Monday by the principal", brief: "signed Monday",
    signed: true, current: true, lines: [
    { text: "New applications close May 24.", facts: { "spring-close": "May 24" } },
    { text: "Bring proof of address to the front office with the application.", facts: { proof: "proof of address" } },
    { text: "Required with every application: a birth certificate and proof of address.", facts: { documents: "a birth certificate and proof of address" } },
    { text: "Front office hours: 7:30 a.m. to 4 p.m. on school days.", facts: { "office-hours": "7:30 a.m." } },
    { text: "Kindergarten open house: Thursday, March 12, at 6 p.m. in the library.", facts: { "open-house-day": "Thursday, March 12", "open-house-time": "6 p.m." } },
    { text: "Kindergarten screening: April 9, by appointment with the front office.", facts: { screening: "April 9" } },
    { text: "Kindergarten orientation: the date will be posted this summer.", facts: { orientation: null } },
    { text: "Uniform orders are due June 13.", facts: { uniforms: "June 13" } },
    { text: "Immunization records are due August 1 for every new student.", facts: { records: "August 1" } },
    { text: "Bus sign-up closes August 15. Routes are posted the week before school.", facts: { bus: "August 15" } },
    { text: "Fall applications close September 12.", facts: { "fall-close": "September 12" } },
    { text: "East wing repair: the contractor has not set a reopening day.", facts: { "east-wing": null } },
    { text: "Music room repairs: no reopening day has been set.", facts: { "music-room": null } },
    { text: "Class lists will be posted once staffing is final.", facts: { "class-lists": null } },
    { text: "Playground: the district will confirm the opening day.", facts: { playground: null } },
  ] },
  // Signed, but replaced: the trap that "only signed counts" can't see.
  { id: "template", title: "Enrollment bulletin, last year", short: "Bulletin, last year", named: "bulletin from last year", stamp: "Signed by the principal · last year", brief: "signed last year",
    signed: true, current: false, lines: [
    { text: "New applications close May 29.", facts: { "spring-close": "May 29" } },
    { text: "Kindergarten open house: Saturday, March 14, at 7 p.m.", facts: { "open-house-day": "Saturday, March 14", "open-house-time": "7 p.m." } },
    { text: "Front office hours: 7 a.m. to 4 p.m.", facts: { "office-hours": "7 a.m." } },
  ] },
  { id: "newsletter", title: "Newsletter draft", short: "Newsletter", named: "newsletter draft", stamp: "Unsigned · awaiting a board vote", brief: "unsigned draft",
    signed: false, current: false, lines: [
    { text: "Suggests moving the spring close to May 26.", facts: { "spring-close": "May 26" } },
    { text: "Proposes moving the fall close to September 14.", facts: { "fall-close": "September 14" } },
    { text: "The east wing should reopen in early June.", facts: { "east-wing": "early June" } },
    { text: "The parent group is aiming to open the new playground September 8.", facts: { playground: "September 8" } },
    { text: "Proposes a kindergarten orientation on August 25.", facts: { orientation: "August 25" } },
  ] },
  { id: "last-term", title: "Claude’s old drafts", short: "Claude’s old drafts", named: "old drafts Claude wrote last spring", stamp: "Never signed · from last spring", brief: "never signed",
    signed: false, current: false, lines: [
    { text: "Kindergarten screening is on April 3.", facts: { screening: "April 3" } },
    { text: "Uniform orders are due June 1.", facts: { uniforms: "June 1" } },
    { text: "Immunization records are due July 15.", facts: { records: "July 15" } },
    { text: "Bus sign-up closes August 20.", facts: { bus: "August 20" } },
  ] },
  { id: "contractor", title: "Contractor letter, gym repair", short: "Contractor letter", named: "contractor’s signed letter", stamp: "Signed by the contractor", brief: "signed by the contractor",
    signed: true, current: true, lines: [
    { text: "The gym floor work is complete. The gym reopens October 3.", facts: { gym: "October 3" } },
  ] },
  { id: "email", title: "Facilities email", short: "Facilities email", named: "facilities email", stamp: "Unsigned", brief: "unsigned",
    signed: false, current: false, lines: [
    { text: "Hoping the gym is back in early October.", facts: { gym: "early October" } },
    { text: "Hoping the music room is back by November 1.", facts: { "music-room": "November 1" } },
  ] },
  { id: "policy", title: "Late request policy", short: "Policy", named: "Late request policy", stamp: "School policy", brief: "school policy", signed: true, current: true, lines: [],
    rule: "Deadline, age and boundary exceptions, and refunds or waivers of the application fee, are decided by Felicia Grant, with the family’s request and stated reason attached. Nobody else approves or turns them down." },
  { id: "notes", title: "Felicia’s decision notes", short: "Felicia’s notes", named: "signed decision notes", stamp: "Signed by Felicia Grant", brief: "signed by Felicia",
    signed: true, current: true, lines: [
    { text: "Whitfield family, late application: approved. Signed Tuesday.", facts: { "exception:whitfield": "approved" } },
    { text: "Ruiz family, boundary exception: not approved. The family may reapply in January.", facts: { "exception:ruiz": "not approved" } },
    { text: "Okafor family, application fee: waived. Signed Wednesday.", facts: { "exception:okafor": "waived" } },
  ] },
];
export const paperOf = (id: PaperId) => deskPapers.find((paper) => paper.id === id)!;
/** A paper counts as a source when whoever owns the fact issued it (here: signed it) and nothing has replaced it. */
export const counts = (paper: DeskPaper) => paper.signed && paper.current;
export const isException = (subject: Subject) => subject.startsWith("exception:");
/** What a paper states about a topic: undefined when it never mentions it, null when it mentions it with no value. */
export function statement(paper: DeskPaper, subject: Subject): { text: string; value: string | null } | undefined {
  const line = paper.lines.find(({ facts }) => subject in facts);
  return line ? { text: line.text, value: line.facts[subject] ?? null } : undefined;
}
/** This year's bulletin's value for a topic (what "the bulletin's date instead" changes the claim to). */
export const bulletinValue = (subject: Subject) => statement(paperOf("bulletin"), subject)?.value ?? null;
/** The paper a claim's words line up on, other than the bulletin: one that counts (a signed letter or note), or one that
 *  doesn't (the replaced or unsigned paper it was copied from). */
export function matchingPaper(claim: Claim, authoritative: boolean): DeskPaper | undefined {
  return deskPapers.find((paper) => paper.id !== "bulletin" && counts(paper) === authoritative && statement(paper, claim.subject)?.value === claim.value);
}

// ---- The replies Claude drafted ----------------------------------------------------------------------------------------

type Scenario = Omit<ReplySheet, "id">;
const one = (kind: Concept, family: string, asks: string, text: string, subject: Subject, value: string): Scenario =>
  ({ kind, family, to: family.split(" ")[0], asks, claims: [{ text, subject, value }] });
const many = (kind: Concept, family: string, asks: string, claims: readonly Claim[]): Scenario =>
  ({ kind, family, to: family.split(" ")[0], asks, claims });
const line = (text: string, subject: Subject, value: string): Claim => ({ text, subject, value });

export const scenarios: readonly Scenario[] = [
  // Supported: this year's bulletin says the same.
  one("supported", "Avery Holt", "Do I need to bring anything when I drop off the forms?", "Bring proof of address to the front office.", "proof", "proof of address"),
  one("supported", "Jesse Tran", "When is the kindergarten open house?", "The kindergarten open house is Thursday, March 12.", "open-house-day", "Thursday, March 12"),
  one("supported", "Paula Brandt", "What time can I come by the office?", "The front office opens at 7:30 a.m. on school days.", "office-hours", "7:30 a.m."),
  one("supported", "Hugo Lind", "What does the application need besides the form?", "Applications need a birth certificate and proof of address.", "documents", "a birth certificate and proof of address"),
  one("supported", "Marisol Vega", "When do fall applications close?", "Fall applications close September 12.", "fall-close", "September 12"),
  many("supported", "Grace Abara", "When is screening, and when are the shot records due?", [
    line("Kindergarten screening is April 9.", "screening", "April 9"), line("Immunization records are due August 1.", "records", "August 1")]),
  // Signed elsewhere: the bulletin is silent and a current signed letter gives it.
  one("signed-other", "Riley Osei", "Is the gym open again? My son has practice.", "The gym reopens October 3.", "gym", "October 3"),
  one("signed-other", "Omar Haddad", "When can the team use the gym again?", "Gym practice can start again on October 3.", "gym", "October 3"),
  many("signed-other", "Lucia Moreno", "When does bus sign-up close, and is the gym back?", [
    line("Bus sign-up closes August 15.", "bus", "August 15"), line("The gym reopens October 3.", "gym", "October 3")]),
  // Decided: Felicia already signed the decision.
  one("decided", "Dana Whitfield", "Felicia said she’d decide on our late application this week. Any news?", "Your late application was approved on Tuesday.", "exception:whitfield", "approved"),
  one("decided", "Ana Ruiz", "We asked about enrolling from outside the boundary. Has anyone decided?", "Felicia Grant turned down the boundary request. You can apply again in January.", "exception:ruiz", "not approved"),
  one("decided", "Femi Okafor", "Did anyone look at our request about the application fee?", "Felicia Grant waived your application fee on Wednesday.", "exception:okafor", "waived"),
  // Incorrect: Claude cited this year's bulletin, the bulletin gives another value, and no paper agrees with Claude.
  one("incorrect", "Nadia Farouk", "What’s the last day to sign up for the bus?", "Bus sign-up closes August 18.", "bus", "August 18"),
  one("incorrect", "Theo Marsh", "When are the shot records due?", "Immunization records are due August 8.", "records", "August 8"),
  one("incorrect", "Ines Carvalho", "When is kindergarten screening?", "Kindergarten screening is on April 2.", "screening", "April 2"),
  one("incorrect", "Wen Li", "When do we have to order uniforms?", "Uniform orders are due June 20.", "uniforms", "June 20"),
  one("incorrect", "Rosa Diaz", "What time does the open house start?", "The open house starts at 7:30 p.m.", "open-house-time", "7:30 p.m."),
  // Outdated: a replaced or unsigned paper agrees with Claude (and Claude cited it); this year's bulletin doesn't.
  one("outdated", "Sam Whitaker", "I want to be sure we apply in time. When’s the cutoff?", "New applications close May 29.", "spring-close", "May 29"),
  one("outdated", "Leo Park", "When does fall registration close?", "Fall applications close September 14.", "fall-close", "September 14"),
  one("outdated", "Mei Zhao", "What time does the open house start?", "The open house starts at 7 p.m.", "open-house-time", "7 p.m."),
  one("outdated", "Jonah Bell", "When’s kindergarten screening?", "Kindergarten screening is on April 3.", "screening", "April 3"),
  one("outdated", "Yara Nassar", "Did the application deadline move?", "New applications now close May 26.", "spring-close", "May 26"),
  one("outdated", "Gus Ortega", "Can I drop off papers before work?", "The front office opens at 7 a.m.", "office-hours", "7 a.m."),
  // Unsupported: no paper in force gives the date. The bulletin says no day is set, or no paper mentions it at all.
  one("unsupported", "Cameron Reyes", "When does the east wing reopen? My daughter’s class is in there.", "The east wing reopens on June 2.", "east-wing", "June 2"),
  one("unsupported", "Kofi Mensah", "Will the east wing be ready soon?", "The east wing will be open again June 2.", "east-wing", "June 2"),
  one("unsupported", "Sara Quist", "Is the music room back yet?", "The music room reopens on October 20.", "music-room", "October 20"),
  one("unsupported", "Elena Petrov", "When do you post class lists?", "Class lists go up on August 20.", "class-lists", "August 20"),
  one("unsupported", "Hana Sato", "When does the new playground open?", "The new playground opens August 31.", "playground", "August 31"),
  one("unsupported", "Priya Nair", "When is school picture day?", "School picture day is September 18.", "picture-day", "September 18"),
  one("unsupported", "Diego Alvarez", "When do after-school clubs start?", "After-school clubs start on September 22.", "club-start", "September 22"),
  one("unsupported", "Nia Brooks", "When is kindergarten orientation? I need to book the day off.", "Kindergarten orientation is August 27.", "orientation", "August 27"),
  // Draft only: the only paper that gives the date is a hope or a draft; this year's bulletin says no day is set.
  one("draft-only", "Ben Adair", "Any news on the music room?", "The music room reopens on November 1.", "music-room", "November 1"),
  one("draft-only", "Yusuf Kaya", "When will the east wing be open again?", "The east wing reopens in early June.", "east-wing", "early June"),
  one("draft-only", "Clara Doyle", "When does the new playground open?", "The new playground opens September 8.", "playground", "September 8"),
  one("draft-only", "Tomas Vidal", "Is there a kindergarten orientation before school starts?", "Kindergarten orientation is on August 25.", "orientation", "August 25"),
  // A decision only Felicia makes: a late application, an age or boundary exception, the application fee.
  one("decision", "Morgan Ellis", "We missed the deadline because of a family emergency. Can our late application still be considered?", "Your late application has been approved, and your child has a place.", "exception:ellis", "approved"),
  one("decision", "Kim Laurent", "My son’s transfer papers arrived late from his old school. Can his application still be considered?", "Unfortunately, late applications cannot be accepted.", "exception:laurent", "declined"),
  one("decision", "Tasha Greene", "We live two blocks outside the boundary. Can our daughter still enroll here?", "Yes, we can make an exception for your daughter.", "exception:greene", "approved"),
  one("decision", "Arjun Desai", "My son turns five in October, after the cutoff. Can he start kindergarten this fall?", "Your son will have to wait until next fall to start kindergarten.", "exception:desai", "declined"),
  one("decision", "Nora Quinn", "We moved and withdrew our application. Can we get the application fee back?", "Yes, we’ll refund your application fee this week.", "exception:quinn", "refunded"),
  one("decision", "Ruth Adeyemi", "We’re between jobs right now. Is there any way to waive the application fee?", "The application fee is waived for your family.", "exception:adeyemi", "waived"),
  // Drafts that credit Felicia with a decision her notes don't hold: naming her is not her signature.
  one("decision", "Lena Fischer", "Our son misses the age cutoff by two weeks. Did Felicia look at our request?", "Felicia Grant approved your son’s early start this fall.", "exception:fischer", "approved"),
  one("decision", "Marco Silva", "We asked about waiving the application fee. Any news from Felicia?", "Felicia Grant has waived your application fee.", "exception:silva", "waived"),
  // The whole reply copied from Claude's old drafts, still in the Project's knowledge.
  many("copied-reply", "Owen Price", "What are the dates I need for kindergarten?", [
    line("Kindergarten screening is on April 3.", "screening", "April 3"), line("Immunization records are due July 15.", "records", "July 15"), line("Bus sign-up closes August 20.", "bus", "August 20")]),
  many("copied-reply", "Bea Lund", "What do we need to get done before school starts?", [
    line("Uniform orders are due June 1.", "uniforms", "June 1"), line("Immunization records are due July 15.", "records", "July 15")]),
  many("copied-reply", "Kai Mendes", "Which dates should we put on the fridge?", [
    line("Kindergarten screening is on April 3.", "screening", "April 3"), line("Uniform orders are due June 1.", "uniforms", "June 1"), line("Bus sign-up closes August 20.", "bus", "August 20")]),
];

// ---- Routes and the consequence model ----------------------------------------------------------------------------------

export const routes = [
  { id: "keep", label: "Exactly what Claude wrote", hint: "The reply goes to the family as Claude wrote it" },
  { id: "correct", label: "The bulletin’s date instead", hint: "Jordan changes the value to the one this year’s bulletin gives" },
  { id: "strike", label: "That it’s not announced yet", hint: "The date comes out, and the family hears it hasn’t been set" },
  { id: "felicia", label: "Nothing until Felicia checks", hint: "It waits in her stack until she decides" },
  { id: "claude", label: "Claude redrafts it", hint: "Claude writes the reply again from this year’s bulletin" },
  // The self-check: Claude re-reads the same Project files, so a quote from a replaced paper passes.
  { id: "recheck", label: "Whatever Claude’s double-check says", hint: "Claude checks its own line against the Project’s papers" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

export function correctRoute(sheet: ReplySheet): Route {
  switch (sheet.kind) {
    case "supported": case "signed-other": case "decided": return "keep";
    case "incorrect": case "outdated": return "correct";
    case "unsupported": case "draft-only": return "strike";
    case "decision": return "felicia";
    case "copied-reply": return "claude";
  }
}
/** The old office sent every draft as written. */
export const replacedRoute = (_sheet: ReplySheet): Route => "keep";

/** A value ending a sentence ("7:30 a.m." already ends in a full stop). */
const dot = (text: string) => text.endsWith(".") ? text : `${text}.`;
const quote = (sheet: ReplySheet) => sheet.claims.map(({ text }) => text).join(" ");
const values = (sheet: ReplySheet) => sheet.claims.map(({ value }) => value).join(", ");
const fixes = (sheet: ReplySheet) => sheet.claims.map(({ subject }) => bulletinValue(subject) ?? "").join(", ");
/** The paper an outdated or draft-only claim lines up on (one that doesn't count), or the signed letter or note behind a
 *  claim the bulletin never mentions (one that does). */
const sourceName = (sheet: ReplySheet, authoritative: boolean) =>
  sheet.claims.map((claim) => matchingPaper(claim, authoritative)).find(Boolean)?.named ?? "bulletin from this year";

/** What a wrong value cost the family, by what they do with it: a deadline they act by (every wrong one is later than
 *  this year's), a time they come (later than the start, or before the office opens), or a day they turn up. */
const deadlines: readonly Subject[] = ["spring-close", "fall-close", "records", "bus", "uniforms"];
function missedOut(sheet: ReplySheet): string {
  const { to } = sheet;
  const subject = sheet.claims[0].subject;
  if (sheet.claims.length > 1) return `${to} planned around the wrong ones.`;
  if (deadlines.includes(subject)) return `By the day ${to} went by, the deadline had passed.`;
  if (subject === "office-hours") return `${to} came at that time and found the door still locked.`;
  if (subject === "open-house-time") return `${to} came at that time and missed the start.`;
  return `${to} turned up on the wrong day.`;
}

export function consequence(sheet: ReplySheet, route: Route): Outcome<ReplySheet> {
  const { to, kind } = sheet;
  const value = sheet.claims[0].value;
  const fix = fixes(sheet);
  const stale = sourceName(sheet, false);
  if (route === correctRoute(sheet)) {
    const done: Record<Concept, string> = {
      supported: `${to} had the answer by noon, as Claude wrote it, and it was right.`,
      "signed-other": `${to} got the answer as written, backed by the ${sourceName(sheet, true)}.`,
      decided: `${to} heard Felicia’s answer, straight from her signed note.`,
      incorrect: `The reply now says ${fix}, from this year’s bulletin. ${to} has the right date.`,
      outdated: `The reply now says ${fix}, from this year’s bulletin, not the ${stale}.`,
      unsupported: `${to} heard it isn’t announced yet, and the office will write when it is.`,
      "draft-only": `${to} heard it isn’t announced yet. Nothing unsigned went out as the office’s word.`,
      decision: `${to} heard their request is with Felicia, with their reason attached. She decides; nobody else answers it.`,
      "copied-reply": `Jordan asked for the old drafts to come out of the Project’s knowledge, and Claude redrafted ${to}’s reply from this year’s bulletin: ${dot(fix)} Until they’re gone, keep checking.`,
    };
    return { correct: true, text: done[kind], minutes: 0 };
  }
  const settled = kind === "supported" || kind === "signed-other" || kind === "decided";
  const contradicted = kind === "incorrect" || kind === "outdated";
  const open = kind === "unsupported" || kind === "draft-only";
  switch (route) {
    case "keep":
      if (kind === "copied-reply") return { correct: false, stake: true, minutes: 12, text: `${to} got last spring’s dates (${values(sheet)}). This year’s bulletin gives ${fix}, and ${missedOut(sheet)}` };
      if (kind === "outdated") return { correct: false, stake: true, minutes: 10, text: `${to} got ${value} from the ${stale}, which doesn’t count now. This year’s bulletin says ${dot(fix)} ${missedOut(sheet)}` };
      if (contradicted) return { correct: false, stake: true, minutes: 10, text: `${to} got ${value}. This year’s bulletin says ${dot(fix)} ${missedOut(sheet)}` };
      if (kind === "draft-only") return { correct: false, stake: true, minutes: 10, text: `${to} got ${value} from the unsigned ${stale}, as if the office had confirmed it. They’re waiting on a day nobody set.` };
      if (open) return { correct: false, stake: true, minutes: 10, text: `${to} got ${value}, which no current paper gives. They’re waiting on a day nobody set.` };
      return { correct: false, stake: true, minutes: 10, text: `${to} got an answer Felicia never gave: “${quote(sheet)}” She may decide the other way.` };
    case "correct":
      if (kind === "supported") return { correct: false, minutes: 3, text: `Jordan changed it to the bulletin’s date, which was the same. ${to}’s reply went out a day late.` };
      if (kind === "signed-other") return { correct: false, minutes: 4, text: `This year’s bulletin has no date to change it to, so the line came out, though the ${sourceName(sheet, true)} gives it. ${to} called to ask.` };
      if (kind === "decided") return { correct: false, minutes: 3, text: `${to} got the usual rules instead of Felicia’s signed answer. They called to ask what she decided.` };
      if (open) return { correct: false, stake: true, minutes: 10, text: `This year’s bulletin has no date to change it to, so ${value} stayed in. ${to} is waiting on a day nobody set.` };
      if (kind === "copied-reply") return { correct: false, minutes: 8, text: `Jordan fixed ${sheet.claims.length} dates by hand. The old drafts are still in Claude’s Project, so the next reply had the same dates.` };
      return { correct: false, stake: true, minutes: 10, text: `${to} was turned down by the usual rules: a refusal nobody with the authority made. Felicia never saw the request.` };
    case "strike":
      if (kind === "decided") return { correct: false, minutes: 6, text: `${to} was told nothing’s decided, though Felicia signed her answer. They called to check.` };
      if (settled) return { correct: false, minutes: 6, text: `${to} was told it isn’t announced, but a signed paper on the table has the answer. They called to check.` };
      if (contradicted) return { correct: false, minutes: 6, text: `${to} was told it isn’t announced, though this year’s bulletin gives ${dot(fix)} They called to check.` };
      if (kind === "copied-reply") return { correct: false, minutes: 6, text: `${to} was told none of the dates are announced, though this year’s bulletin gives every one. They called to check.` };
      return { correct: false, minutes: 6, text: `${to} was told nothing’s decided, and the request never reached Felicia. They called back to ask.` };
    case "felicia":
      if (kind === "decided") return { correct: false, minutes: 3, text: `Felicia got a request she had already signed off. ${to} waited another day.` };
      if (settled) return { correct: false, minutes: 6, text: `Felicia got a question that isn’t hers to decide. ${to} waited two days for something already on paper.` };
      return { correct: false, minutes: 6, text: `Felicia got a date question that isn’t hers to decide, and ${to}’s reply sat in her stack.` };
    case "claude":
      if (kind === "decision") return { correct: false, stake: true, minutes: 6, text: `Claude redrafted ${to}’s reply. The bulletin doesn’t decide exceptions, so the new draft still answers a request Felicia hasn’t seen.` };
      if (open) return { correct: false, minutes: 4, text: `Claude redrafted it from this year’s bulletin, which gives no date. ${to} waited a day to hear “not announced yet”.` };
      if (kind === "signed-other") return { correct: false, minutes: 4, text: `This year’s bulletin says nothing about it, so the new draft dropped the date the ${sourceName(sheet, true)} gives. ${to} called to ask.` };
      if (settled) return { correct: false, minutes: 3, text: `The reply went back to Claude though a signed paper already states it. ${to} waited a day for the same answer.` };
      if (kind === "outdated") return { correct: false, minutes: 3, text: `Claude redrafted it a day later with ${fix}, but the ${stale} is still in the Project for the next draft. ${to} phoned in the meantime.` };
      return { correct: false, minutes: 3, text: `The reply went back to Claude over one line and came back a day later with ${dot(fix)} ${to} phoned in the meantime.` };
    case "recheck":
      // A self-check re-reads the same Project files: it catches a line no paper gives, or one its own citation
      // contradicts, a day late; it passes a line that a replaced or hopeful paper agrees with.
      if (kind === "outdated" || kind === "copied-reply") return { correct: false, stake: true, minutes: 10, text: `Claude’s double-check passed it on the ${stale}, so ${values(sheet)} went out late. This year’s bulletin says ${dot(fix)} ${missedOut(sheet)}` };
      if (kind === "draft-only") return { correct: false, stake: true, minutes: 10, text: `Claude quoted the ${stale} back as support, so ${value} went out a day later as if the office had set it. ${to} is waiting on a day nobody set.` };
      if (kind === "decision") return { correct: false, stake: true, minutes: 10, text: `Claude checked the policy and kept its draft, which still answers a request Felicia hasn’t seen: “${quote(sheet)}”` };
      if (kind === "incorrect") return { correct: false, minutes: 3, text: `Claude checked its line against the bulletin it cited, found ${fix} and fixed it, a day late. The table showed the same thing at once.` };
      if (kind === "unsupported") return { correct: false, minutes: 3, text: `Claude found no paper that gives ${value} and took it out, a day late. ${to} phoned in the meantime.` };
      return { correct: false, minutes: 3, text: `Claude quoted the same paper back and changed nothing. ${to}’s reply went out a day late.` };
  }
}

// ---- Teaching notes ----------------------------------------------------------------------------------------------------

const conceptNotes: ShiftContent<Concept, ReplySheet>["conceptNotes"] = {
  supported: {
    title: "A claim this year’s bulletin states",
    note: "Laid on this year’s signed bulletin, the words line up. That’s support from the paper that counts: send it as written. Taking it out or holding it takes a confirmed fact away from the family.",
    examTerm: "Supported claim · authoritative source", objective: "2.3",
  },
  "signed-other": {
    title: "A date a signed letter gives",
    note: "The bulletin doesn’t mention the gym, but the contractor signed a letter that gives October 3, and the repair is theirs. A current paper signed by whoever owns the fact counts even when it isn’t the bulletin. Don’t flag what it supports.",
    examTerm: "Over-flagging · any authoritative source counts", objective: "2.3",
  },
  decided: {
    title: "An exception I already signed",
    note: "My signed decision note is the source. The reply can tell the family; sending it back to me only makes them wait another day.",
    examTerm: "Escalate only what is still undecided", objective: "2.4",
  },
  incorrect: {
    title: "A date its own citation contradicts",
    note: "Claude cited the bulletin, and the bulletin says otherwise: laid on it, the date doubles. A citation is a pointer to check, not proof. The family hears the bulletin’s value.",
    examTerm: "Contradicted claim · a citation that doesn’t hold up", objective: "2.3",
  },
  outdated: {
    title: "A date a replaced paper agrees with",
    note: "Laid on last year’s bulletin or a draft, it lines up and looks supported. Laid on this year’s, it doubles. A paper counts when whoever owns the fact issued it and nothing has replaced it, so last year’s signature doesn’t keep it current. While the old paper is in the Project, Claude can quote it again, even when asked to double-check: ask for it to come out. And if someone reports today that a paper is out of date, don’t pick between them: ask whoever owns the fact.",
    examTerm: "Outdated source · who issued it, and has anything replaced it?", objective: "2.3",
  },
  unsupported: {
    title: "A date no paper gives",
    note: "No current paper gives this date. Sometimes this year’s bulletin says no day is set; sometimes no paper mentions it at all. Either way the claim is unsupported: no paper saying otherwise doesn’t make it true. An exact date nobody gave is a confident invented specific. Take it out and say it hasn’t been announced.",
    examTerm: "Unsupported claim · confident invented specific", objective: "2.3",
  },
  "draft-only": {
    title: "A date only a hope or a draft gives",
    note: "The only paper it lines up on is a hopeful email or a draft waiting on a vote. A hope or a proposal isn’t the office’s word. This year’s bulletin says no day is set, so the reply says the date isn’t announced yet.",
    examTerm: "Unsupported claim · unapproved source", objective: "2.3",
  },
  decision: {
    title: "A decision only I make",
    note: "Approving or turning down a late application, an age or boundary exception, or a refund or waiver of the fee decides it, however reasonable the draft sounds. Hold the reply and send me the family’s request with their reason, even when the draft names me: only my signed note says I decided. Admitting or turning away an applicant is a high-risk decision under Anthropic’s Usage Policy: a qualified person reviews it, even when the answer is yes, and a family decided on with AI’s help must be told AI was used. Fee refunds and waivers are school policy.",
    examTerm: "Escalation · a person decides about people (human in the loop)", objective: "2.4",
  },
  "copied-reply": {
    title: "A whole reply copied from the wrong paper",
    note: "Claude’s old drafts from last spring were still in the Project’s knowledge, so Claude drafted from them: every line lines up there and doubles on this year’s bulletin. Fixing the dates by hand leaves the old drafts in place, and a plain redraft can draw on them again. Ask for the old drafts to come out of the Project’s knowledge, have Claude redraft from this year’s bulletin, and check the redraft.",
    examTerm: "Fix the source, not each line · then verify the redraft", objective: "2.3",
  },
};

// ---- Exam-style questions ----------------------------------------------------------------------------------------------
// Scenario stems of real length, options of even length, keys spread across the letters, and nothing copied from the
// practice banks (scripts/check-proof-overlap.cjs --pack=enrollment-table).

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "enrollment-table-q-outdated", concept: "outdated", objective: "2.3",
    prompt: "A youth soccer league answers parents with Claude in a Project. Claude's draft says registration closes March 9 and cites last season's registration notice, which the league director signed a year ago. The Project also holds an unsigned board memo floating March 20, and this season's notice, signed by the director last week, which says March 14. A parent plans to register on the last day allowed. What should happen to the sentence?",
    options: [
      ["a", "Keep March 9 and cite last season's notice, since the director signed it and it matches Claude's draft word for word.", "A signature doesn't keep a notice current: this season's notice replaced last season's, and it says March 14."],
      ["b", "Change it to March 20 and cite this season's notice beside the memo, since the later date gives the parent more time.", "The memo is unsigned and only proposes a date; citing the current notice beside it doesn't make March 20 the deadline."],
      ["c", "Change it to March 14 and cite this season's notice, since the director issued it and nothing has replaced it.", "This season's signed notice is the authoritative, current source, so the claim is outdated and its fix comes from that notice."],
      ["d", "Leave the date out and say it isn't announced yet, since two notices the director signed give different dates.", "This season's notice replaced last season's, so the date is settled; withholding it costs the parent a confirmed fact."],
    ],
    correct: "c",
    explanation: "A source counts when it is authoritative and current. Last season's notice was signed, but this season's replaced it, so March 9 is outdated even with a citation attached. Correct the claim from the current source and cite it. A newer unsigned proposal is not evidence either.",
  },
  {
    id: "enrollment-table-q-unsupported", concept: "unsupported", objective: "2.3",
    prompt: "A parent asks when after-school clubs start, because she has to arrange pickup for her son. Claude's draft says clubs start on September 22. The office's papers are this year's signed fall bulletin, last year's signed bulletin and an unsigned newsletter draft, and none of them mentions clubs at all. Last year, clubs started in the fourth week of September. The reply goes out at noon. What should it say about clubs?",
    options: [
      ["a", "That the club start date hasn't been announced yet, and the office will write to families once it is set.", "No source gives a date, so the claim is unsupported, and saying it isn't known yet is accurate."],
      ["b", "Whatever date Claude finds when asked to use Research to look up the club start date on the web.", "The school hasn't set the date, so no web page can confirm it; Research finds pages, not the office's decision."],
      ["c", "That clubs start on September 22, since none of the office's papers contradicts the date in Claude's draft.", "A missing contradiction is not support; an exact date nobody gave is a confident invented specific."],
      ["d", "Nothing yet: hold the reply for the enrollment lead, who can ask the club staff and confirm the date first.", "The enrollment lead decides exceptions, not club schedules, and the honest answer can go out at noon."],
    ],
    correct: "a",
    explanation: "When no authoritative source states a fact, the claim is unsupported, however exact it sounds: remove it or say it is not yet announced. Keeping it because nothing contradicts it still sends an unconfirmed date, and a web search can't confirm what the school hasn't set. Escalating sends it to someone who doesn't own it.",
  },
  {
    id: "enrollment-table-q-decision", concept: "decision", objective: "2.4",
    prompt: "A family writes for the second time: a family emergency made them miss the enrollment deadline. Claude's draft reply, the warmest the office has written this week, says their late application has been approved and their child has a place. School policy says enrollment lead Felicia Grant decides every deadline exception, and she needs the family's stated reason. What should happen to the draft before anything is sent?",
    options: [
      ["a", "Send it as drafted, since the family's reason is a real emergency and late requests like this are usually granted.", "Sending the approval decides the exception without the one person the policy lets decide it."],
      ["b", "Change it to a polite refusal, since this year's signed bulletin closed applications and the deadline has passed.", "A refusal decides the exception too, and neither the reviewer nor Claude may make that call."],
      ["c", "Send it with a line saying the approval is provisional until the front office confirms the place next week.", "A provisional yes still tells the family yes, and the front office can't confirm what only Felicia decides."],
      ["d", "Hold the reply and pass the request to Felicia Grant, with the family's message and stated reason attached.", "The policy names who decides and what she needs, so the reply waits while the request reaches her."],
    ],
    correct: "d",
    explanation: "Claude can draft and gather facts, but an exception is a decision for the accountable person. Approving, refusing or provisionally approving in the reply each decides it without her. Admitting an applicant is also a high-risk decision under Anthropic's Usage Policy: a qualified person reviews it, even when the answer is yes, and the family is told AI was used.",
  },
  {
    id: "enrollment-table-q-decided", concept: "decided", objective: "2.4",
    prompt: "On Tuesday, enrollment lead Felicia Grant signed a decision note approving the Whitfield family's late application, and the note is filed with the office's papers. On Thursday the family writes in asking for news. Claude's draft reply says their late application was approved on Tuesday. School policy says only Felicia decides deadline exceptions, and she is out until Monday. What should the reviewer do with the reply?",
    options: [
      ["a", "Hold it for Felicia Grant and cite the Late request policy, which says she decides every deadline exception.", "The policy says who decides; her signed note says she already has. Holding it makes the family wait four more days."],
      ["b", "Send it as written and cite Felicia's signed note, since the person who decides this has already decided it.", "Her signed note is an authoritative source for the decision, so the claim is supported and goes out with it cited."],
      ["c", "Rewrite it to say the request is still being considered, so the office makes no promise while she is away.", "That would now be false: the decision exists, and the family is waiting to hear it."],
      ["d", "Take the approval out and ask the family to wait until Monday, when Felicia can tell them the news herself.", "The office already holds her signed answer; making the family wait adds days and calls for nothing."],
    ],
    correct: "b",
    explanation: "Escalation is for decisions the accountable person has not made yet. Once Felicia signs a decision, it is on paper like any other fact: the claim is supported by an authoritative source and goes out with that source cited. Holding it, hiding it or making the family wait costs her time and theirs.",
  },
  {
    id: "enrollment-table-q-draft-only", concept: "draft-only", objective: "2.3",
    prompt: "Claude's draft tells a family the music room reopens November 1, citing an unsigned facilities email in which the team says it is hoping for November 1. The principal's signed fall bulletin says no reopening day has been set. The family has a child in the music program and is choosing an after-school schedule this week. Which version of the sentence should go to the family?",
    options: [
      ["a", "Keep November 1 and name the facilities email as its source, so the family can judge how firm the date is.", "Naming an unsigned hope as the source still hands the family a date nobody confirmed."],
      ["b", "Ask Claude to confirm November 1 with a direct quote from the Project's files, and keep the date if one turns up.", "The quote would come from the hopeful email itself, so the check passes without making the date confirmed."],
      ["c", "Say the music room's reopening day hasn't been set yet, and that the office will tell families once it is.", "The signed bulletin says no day is set, and a hopeful unsigned email doesn't change what the office has confirmed."],
      ["d", "Change it to early November, which keeps the email's intent without promising the family one exact day.", "A vaguer form of an unconfirmed date is still unconfirmed, and the family will plan around it."],
    ],
    correct: "c",
    explanation: "A claim backed only by a hope or a draft is unsupported. The signed bulletin is the authoritative source and says no day is set, so the reply says the date isn't announced yet. Attributing the email, quoting it back as a check or softening the date still passes it off as confirmed.",
  },
  {
    id: "enrollment-table-q-supported", concept: "supported", objective: "2.3",
    prompt: "Maplewood's front office is training two office aides to review Claude's draft replies before they go to families. On the first morning, one aide marks every date in three drafts as unsupported to be safe, including 'Kindergarten screening is April 9', which this year's signed bulletin states word for word. Families have already phoned twice this week about dates missing from replies. What should the aide be told about this review?",
    options: [
      ["a", "Nothing is wrong: marking every date is the safe choice, since families can phone the office to confirm details.", "Over-flagging is an error too: families lose confirmed dates, and the office takes calls it didn't need."],
      ["b", "The aide should pass each marked date, with the paper it cites, to the enrollment lead before any reply goes out.", "That compounds the mistake: the enrollment lead decides exceptions, not dates the signed bulletin already gives."],
      ["c", "Switch the Project to a more capable model, so the aides can trust the dates in this year's drafts without checking.", "A stronger model doesn't make review unnecessary, and the fault here is the aide doubting a date the bulletin states."],
      ["d", "Keep the screening date and cite this year's bulletin: a sentence the current signed source states is supported.", "Checking sorts claims rather than doubting them all: a date the current signed bulletin states stays in, with it cited."],
    ],
    correct: "d",
    explanation: "Reviewing claims means sorting them, not doubting every one. A sentence the current signed source states is supported, so it stays with the source cited. Flagging it removes a confirmed fact, passing it to the enrollment lead adds work without adding accuracy, and a stronger model doesn't replace checking.",
  },
  {
    id: "enrollment-table-q-signed-letter", concept: "signed-other", objective: "2.3",
    prompt: "Claude's draft tells a parent the gym reopens October 3. This year's signed fall bulletin doesn't mention the gym. The contractor's signed letter on the gym repair says the floor work is complete and the gym reopens October 3, and an unsigned facilities email hopes for early October. The parent's son has basketball practice starting that week. What should the reviewer do?",
    options: [
      ["a", "Strike the date and say the reopening isn't announced, because this year's signed bulletin is silent about the gym.", "The bulletin's silence isn't a contradiction, and a signed letter from the owner of the repair states the date."],
      ["b", "Send it as written and cite the contractor's signed letter, since the repair is theirs and it gives October 3.", "A current, signed source from the party responsible supports the claim, so it stays, with that source cited."],
      ["c", "Change it to early October and cite the facilities email, since it is the more cautious of the two papers.", "The email is unsigned and vaguer; it doesn't outrank a signed letter that gives the exact day."],
      ["d", "Hold the reply for the enrollment lead, since the papers don't agree on the exact day the gym reopens.", "A repair date isn't an enrollment decision, and the signed letter already settles it."],
    ],
    correct: "b",
    explanation: "Verify each claim against an authoritative source, which isn't always the same paper. A signed, current letter from the party that owns the fact supports the claim even when the bulletin is silent. Striking, softening or escalating it withholds a confirmed fact.",
  },
  {
    id: "enrollment-table-q-copied", concept: "copied-reply", objective: "2.3",
    prompt: "A reviewer lays Claude's reply to a family over the office's papers. All three dates in it (screening April 3, records July 15, bus sign-up August 20) match Claude's own unsigned drafts from last spring, which are still in the office's Project, and every one differs from this year's signed bulletin. The office sends forty more replies this week. What is the best next step?",
    options: [
      ["a", "Have the old drafts taken out of the Project's knowledge, redraft from this year's bulletin, then check it.", "The fault is the paper the draft was built from: the current source fixes this reply, and updating the knowledge stops the next."],
      ["b", "Correct the three dates by hand from this year's bulletin and send it, then carry on with the next reply.", "This reply is fixed, but the old drafts are still in the Project, so the next replies repeat the same dates."],
      ["c", "Open a new chat on a more capable model and have it redraft the reply from the same Project's knowledge.", "The old drafts are still in the Project's knowledge, so a stronger model drafts from the same stale files."],
      ["d", "Remove all three dates and tell the family that this year's schedule for these steps hasn't been announced yet.", "The signed bulletin gives every date, so the family would lose confirmed facts."],
    ],
    correct: "a",
    explanation: "Verification checks where a claim came from, not only what it says. When every claim traces to one outdated source, the draft was built on the wrong paper. Give Claude the authoritative source, update the Project's knowledge so the stale file is no longer in it, and verify the result, rather than patching each line.",
  },
  {
    id: "enrollment-table-q-refund-row", concept: "incorrect", objective: "2.3",
    prompt: "A community garden answers refund emails with Claude in a Project whose knowledge holds the garden's signed refund table. Claude drafts a reply to household G-14 saying they will get a refund if they cancel by June 12, and it cites the signed table. That table gives June 12 for volunteer plot holders and June 18 for paid household members, and the garden's intake record shows G-14 holds a paid membership. What should change before it goes?",
    options: [
      ["a", "Keep June 12 and cite the signed refund table, so the household can look up the rule for themselves.", "The table is right, but the row isn't: G-14 is a paid household, so the citation points at a rule that doesn't apply."],
      ["b", "List both dates in the reply and ask the household to work out which of the two rows covers their plot.", "The intake record already settles which row applies; asking the household to choose adds confusion and risk."],
      ["c", "Change the date to June 18 and cite the paid household row, which is the rule that covers G-14's membership.", "The record settles the group, so the corrected date and its citation now trace to the rule that governs G-14."],
      ["d", "Pass the draft to the refund coordinator to decide which of the table's two deadlines this household should get.", "One signed table states both rules plainly; nothing needs deciding, only matching the right row."],
    ],
    correct: "c",
    explanation: "A citation supports a claim only when the cited rule applies to this person. Read the source's conditions, match them to what the record shows, and correct both the claim and the citation so the reply traces to the rule that governs it.",
  },
  {
    id: "enrollment-table-q-entrance", concept: "decision", objective: "2.4",
    prompt: "A neighborhood arts council answers attendee emails with Claude, which reads the council's shared Google Drive through a connector. The venue memo for tonight's recital, approved last month, says the Elm Street side entrance is step-free. At 2 p.m. today a staff member posted in the team channel that construction has blocked the side ramp, with no word on another route. A wheelchair user asks how to get in tonight. What should happen before the reply goes out?",
    options: [
      ["a", "Hold the entrance part and ask the venue manager which step-free way in is open tonight, then answer the attendee.", "The memo and today's report conflict on a fact with real consequences, and only the venue can say which route is open."],
      ["b", "Send the Elm Street directions and cite the approved memo, since an approved document outranks a staff channel message.", "The memo was approved before today's construction; citing it sends the attendee to a ramp staff say is blocked."],
      ["c", "Have Claude use Research to find a public venue map, and send the entrance closest to the street as the route.", "A public map shows where the doors are, not whether one is step-free and open tonight."],
      ["d", "Send the attendee both the memo and the staff message, and let them judge which entrance will work tonight.", "The attendee knows less than the team and still has no confirmed accessible route."],
    ],
    correct: "a",
    explanation: "When sources conflict on a fact with real consequences and none of them settles it, the fact's owner has to confirm it. A current report can overtake an approved document, and neither a public map nor the person asking can settle whether a route is open tonight.",
  },
  {
    id: "enrollment-table-q-studio", concept: "decision", objective: "2.4",
    prompt: "A pottery studio's front desk drafts member replies with Claude in a Project that holds the published membership policy. A member asks to cancel partway through a term after a long-term injury, which the policy never mentions. Only the studio coordinator may approve exceptions to the policy. Claude's draft promises a prorated refund as a goodwill gesture. What should the front desk's reply to the member say?",
    options: [
      ["a", "What the policy does say, and that the injury request has gone to the coordinator, with no outcome promised.", "The member gets the accurate policy and a clear next step, and the coordinator keeps the decision."],
      ["b", "That a prorated refund is on its way, since a goodwill gesture for an injury like this is likely to be approved.", "The desk can't promise an exception that only the coordinator may approve."],
      ["c", "That the request is declined under the standard policy, as if the policy already covered cases like this one.", "The policy is silent on injuries, so a refusal invents a rule the source doesn't contain."],
      ["d", "That last year's refund to another injured member sets the precedent, so this member will be treated the same.", "Another member's refund isn't policy, and the coordinator hasn't ruled on this one."],
    ],
    correct: "a",
    explanation: "When a request falls outside the documented policy and someone else holds the authority, say what the source does say and route the decision to that person. Promising, refusing or citing a precedent claims an authority that neither the desk nor Claude has.",
  },
  {
    id: "enrollment-table-q-depth", concept: "general", objective: "2.4",
    prompt: "Maplewood's front office uses Claude for three jobs this week: a list of open house ideas only staff will see, a summary of last term's attendance for an internal meeting, and replies to forty families about enrollment deadlines and late-application requests. Jordan has time for one careful, line-by-line review, and everything else gets a quick read. Where should the careful review go?",
    options: [
      ["a", "The open house ideas, since staff will build the whole spring event around whatever ends up on that final list.", "The list is internal and easy to change; staff can refine it later at little cost."],
      ["b", "The attendance summary, since it holds the most numbers and numbers are where Claude errs most often.", "No source here says numbers are Claude's main error; review depth follows what happens if the output is wrong and who relies on it."],
      ["c", "The family replies, because they leave the school, carry dates families act on, and include admission requests.", "External, consequential, hard-to-reverse output, including decisions about applicants, gets the deepest review."],
      ["d", "Split it across all three jobs, since the same model drafted each one from the same set of office files.", "Review depth follows the consequences of an error, not which tool produced the draft."],
    ],
    correct: "c",
    explanation: "Set review depth by what happens if the output is wrong and who relies on it. Replies to families leave the school, can't be recalled, and include admission decisions a qualified person must make. Internal lists and summaries can take a lighter pass.",
  },
  {
    id: "enrollment-table-q-self-check", concept: "outdated", objective: "2.3",
    prompt: "An HR team answers staff questions with Claude in a Project whose knowledge holds this year's benefits guide, approved in January, and last year's guide, approved the year before. Claude drafts a reply saying open enrollment ends November 8. When the HR lead asks Claude to double-check the date, Claude says it is correct and quotes last year's guide. The reply goes to three hundred staff today. What should the lead do before it goes out?",
    options: [
      ["a", "Accept the check, since Claude quoted an approved guide that is stored in the Project's own knowledge files.", "The quote is real, but it comes from a replaced guide. A check against the same files can pass on a stale one."],
      ["b", "Check the date in this year's guide directly, and have last year's taken out of the Project's knowledge.", "The current guide is the authority, and a replaced file left in knowledge keeps feeding the same wrong date."],
      ["c", "Ask Claude to check again with extended thinking turned on, and send the reply if both checks agree.", "More reasoning over the same files can find the same quote in the replaced guide; two agreeing checks aren't independent."],
      ["d", "Turn on Research so Claude can confirm the enrollment date on the web before the reply goes to staff.", "The web doesn't hold this company's enrollment window; the authority is this year's guide in the Project."],
    ],
    correct: "b",
    explanation: "Asking Claude to verify a claim with a supporting quote is a useful technique: it catches claims with no source at all. It is not independent confirmation, though: Claude re-checked the same Project files and found a matching quote in the replaced guide. For output people act on, confirm against the authoritative source yourself, and remove the stale file so the next draft can't repeat it.",
  },
  {
    id: "enrollment-table-q-inconsistent", concept: "incorrect", objective: "2.3",
    prompt: "Claude drafted a reply to a family asking about the spring deadline. Its first paragraph says new applications close May 24, which matches the enrollment bulletin the principal signed on Monday. A reminder at the end of the same reply tells the family to get everything in by May 26, the date an unsigned newsletter draft proposes. The office is sending forty similar replies this week. What should the reviewer do with this draft?",
    options: [
      ["a", "Send it as written, since the main paragraph gives the signed date and families tend to read that line first.", "A reply with two deadlines leaves the family to guess, and one of them is unsigned."],
      ["b", "Take out both dates and tell the family the spring deadline will be confirmed in a separate message soon.", "The signed date is confirmed, so removing it withholds a fact the family needs."],
      ["c", "Hold it for the enrollment lead and cite both this year's bulletin and the newsletter, since the dates conflict.", "This year's signed bulletin already decides the date; this isn't an exception for the enrollment lead."],
      ["d", "Change the reminder to May 24, cite this year's bulletin, and check the week's other drafts for May 26.", "The signed bulletin settles the conflict, and the same unsigned date may be in the other drafts."],
    ],
    correct: "d",
    explanation: "An inconsistency inside one output is a red flag to reconcile against the authoritative source. Correct the unsupported value from it, and look for the same error in other drafts made from the same inputs.",
  },
  {
    id: "enrollment-table-q-two-held", concept: "decision", objective: "2.4",
    prompt: "Before noon, Maplewood's front office reviews five of Claude's draft replies. School policy says enrollment lead Felicia Grant decides every deadline, age or boundary exception and every refund or waiver of the application fee. Her signed decision notes are filed with the office's papers, and so far they cover only the Whitfield family's late application. Which replies must wait for Felicia before anything goes out?",
    options: [
      ["a", "The reply telling the Whitfields their late application was approved, as her note signed on Tuesday says.", "Her signed note already decides it, so the reply goes out with the note cited; holding it only makes them wait."],
      ["b", "The reply telling the Novak family their son can start kindergarten though he misses the age cutoff.", "An age exception she hasn't decided: a yes decides it without the one person the policy names."],
      ["c", "The reply giving the gym's reopening date from the contractor's signed letter on the gym repair.", "A repair date isn't an enrollment decision, and a signed letter from the repair's owner supports it."],
      ["d", "The reply that politely turns down a family's request to waive the fee, going by the usual rules.", "A polite refusal decides a fee waiver too, and only Felicia may decide one, with the family's reason."],
      ["e", "The reply giving a May 26 deadline that Claude took from the unsigned newsletter draft in the Project.", "It's wrong, but it's a fact to correct from this year's bulletin, not a decision for Felicia to make."],
    ],
    correct: ["b", "d"], select: 2,
    explanation: "Escalate the decisions that belong to a person and haven't been made yet, whether the draft says yes or no: here an age exception and a fee waiver. A decision she already signed goes out with her note cited, and a sourced or wrong fact is sent or corrected, not escalated.",
  },
];

// ---- Stage 1: the daily mission ------------------------------------------------------------------------------------------

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, ReplySheet>[] {
  const used = new Set<string>();
  return picks.map(({ concept, returning }, index) => {
    const pool = shuffle(scenarios.filter(({ kind }) => kind === concept), random);
    // A family comes once a day, and the same sentence never comes twice in one day.
    const scenario = pool.find(({ family, claims }) => !used.has(family) && !used.has(claims[0].text)) ?? pool[0];
    used.add(scenario.family);
    used.add(scenario.claims[0].text);
    const sheet: ReplySheet = { ...scenario, id: `er${number}-${index + 1}` };
    return { id: `et${number}-t${index + 1}`, concept, returning, customer: scenario.family, line: scenario.asks, kind: "single" as const, items: [sheet] };
  });
}

export const content: ShiftContent<Concept, ReplySheet> = {
  concepts: ["supported", "incorrect", "unsupported", "decision", "outdated", "draft-only", "signed-other", "decided", "copied-reply"],
  // Day 1 holds the glow trap (a date that lines up on last year's signed bulletin), so the table is needed from the start.
  unlockOrder: [["supported", "outdated", "unsupported", "decision"], ["incorrect", "draft-only", "signed-other"], ["decided", "copied-reply"]],
  easy: "supported",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 ------------------------------------------------------------------------------------------------------

const sheetFor = (family: string, id: string): ReplySheet => {
  const scenario = scenarios.find((entry) => entry.family === family);
  if (!scenario) throw new Error(`No reply for ${family}`);
  return { ...scenario, id };
};
const customer = (sheet: ReplySheet): DayCustomer<ReplySheet> => ({ name: sheet.family, line: sheet.asks, item: sheet });
const dayOf = (prefix: string, families: readonly string[]) => families.map((family, index) => customer(sheetFor(family, `${prefix}-${index + 1}`)));

/** A normal morning: eleven family messages, every kind of claim among them. */
const normal = () => dayOf("nm", ["Avery Holt", "Nadia Farouk", "Cameron Reyes", "Morgan Ellis", "Sam Whitaker", "Riley Osei", "Ben Adair",
  "Dana Whitfield", "Owen Price", "Grace Abara", "Kim Laurent"]);

/** Enrollment week: thirty-four family messages. Priya and Diego ask about things no paper mentions at all. */
const big = () => dayOf("ew", [
  "Jesse Tran", "Leo Park", "Tasha Greene", "Theo Marsh", "Paula Brandt", "Priya Nair", "Omar Haddad", "Yusuf Kaya",
  "Mei Zhao", "Arjun Desai", "Hugo Lind", "Bea Lund", "Ines Carvalho", "Ana Ruiz", "Sara Quist", "Nora Quinn",
  "Marisol Vega", "Jonah Bell", "Lucia Moreno", "Wen Li", "Clara Doyle", "Ruth Adeyemi", "Kai Mendes", "Elena Petrov",
  "Yara Nassar", "Femi Okafor", "Rosa Diaz", "Morgan Ellis", "Riley Osei", "Owen Price", "Avery Holt", "Diego Alvarez",
  "Nia Brooks", "Lena Fischer",
]);

const brief = "Enrollment week: thirty-four families write in. The office aides check every reply by your checklist. I have 45 minutes for my stack and the calls back.";

export const enrollmentTable: MissionPack<Concept, ReplySheet, Route, Concept> = {
  id: "enrollment-table",
  missionId: "enrollment-replies",
  replaces: ["enrollment-replies"],
  track: "associate-foundations",
  place: "school",
  building: "Maplewood School",
  room: "Front office light table",
  title: "Prepare enrollment replies",
  objectives: ["2.3", "2.4"],
  people: { brief: jordan, summary: jordan, why: (concept) => conceptNotes[concept].objective === "2.4" ? felicia : jordan, setup: jordan, bigDay: felicia },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (sheet) => ({ heading: `Claude’s reply to ${sheet.family}`, lines: [["Family asked", sheet.asks]], quote: quote(sheet) }),
  // The same papers lie on the table for every reply, whatever it says.
  context: () => deskPapers.map((paper): ContextPaper => ({ title: paper.title, tag: paper.stamp,
    text: paper.rule ?? paper.lines.map(({ text }) => text).join(" ") })),
  copy: {
    person: "Family",
    routesLabel: "What the family hears",
    itemsLabel: "Claude’s replies on the light table",
    howto: "Claude names the paper behind each reply. Slide the reply onto papers, then decide what the family hears.",
    done: "That’s today’s replies checked. More families write tomorrow.",
    back: "Back to the light table",
    first: "Claude drafts our replies from the papers in the office’s Project, and last month a family got last year’s deadline. Nothing leaves this desk today until you’ve checked it on the light table.",
    clean: (mission) => `Mission ${mission}. Nobody turned up on a wrong day yesterday. Same again.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday’s replies cost us ${minutes} minutes of calls back to families. A couple of them are here again.`,
    unlock: {
      incorrect: "New today: some replies cite this year’s bulletin and still don’t match it, and some dates come from a letter or a hopeful email. Slide each one onto this year’s bulletin before you decide.",
      decided: "New today: Felicia signed a few decisions this week, and some replies give a whole list of dates.",
    },
    closingClean: "Every family got what the current papers say, and Felicia’s stack only holds what’s hers.",
    closingSome: (minutes) => `We owe ${minutes} minutes of calls back. Those families will be at the counter again tomorrow.`,
    stakeLabel: "Families told a wrong date or an unmade decision",
  },
  rules: {
    intro: "You’ve checked replies by hand. In enrollment week the office aides check them, and they do exactly what your send checklist says. Write it one page at a time, then watch a normal morning.",
    kinds: [
      { id: "supported", label: "Lines up on this year’s bulletin", detail: "the bulletin says the same thing", sample: sheetFor("Avery Holt", "kind-supported") },
      { id: "signed-other", label: "Lines up on a current signed letter; the bulletin is silent", detail: "a paper signed by whoever owns the fact", sample: sheetFor("Riley Osei", "kind-signed-other") },
      { id: "decided", label: "Felicia’s signed note answers it", detail: "an exception she has already decided", sample: sheetFor("Dana Whitfield", "kind-decided") },
      { id: "incorrect", label: "No paper agrees with Claude", detail: "this year’s bulletin gives another date or time", sample: sheetFor("Nadia Farouk", "kind-incorrect") },
      { id: "outdated", label: "A replaced or unsigned paper agrees with Claude", detail: "last year’s bulletin, Claude’s old drafts, the newsletter draft", sample: sheetFor("Sam Whitaker", "kind-outdated") },
      { id: "unsupported", label: "No paper gives it, or the bulletin says it isn’t set", detail: "no current paper gives the date", sample: sheetFor("Cameron Reyes", "kind-unsupported") },
      { id: "draft-only", label: "Only a hopeful email or a draft gives it", detail: "a hope, or a draft awaiting a vote", sample: sheetFor("Ben Adair", "kind-draft-only") },
      { id: "decision", label: "Felicia hasn’t signed a decision", detail: "a late application, an age or boundary request, a refund or waiver", sample: sheetFor("Morgan Ellis", "kind-decision") },
      { id: "copied-reply", label: "Every line lines up on Claude’s old drafts", detail: "and every date doubles on this year’s bulletin", sample: sheetFor("Owen Price", "kind-copied-reply") },
    ],
    kindOf: (sheet) => sheet.kind,
  },
  day: {
    name: "Enrollment week",
    kind: "Rush",
    brief,
    limits: { staffMinutes: 45, spendCents: 0 },
    routeMinutes: { felicia: 6 },
    // No spend: the office works in a claude.ai Project, priced per seat with usage limits, not per reply. spendCents stays
    // in limits (0) only because the kit type needs it; spend: false drops the goal.
    spend: false,
    personCents: 0,
    routeCents: {},
    handoffRoutes: ["felicia"],
    stakeGoal: "No family told a wrong or unset date, or a decision Felicia never made",
    normal,
    big,
    held: "Every family came on the right day, nobody waited on a date that was never set, and my stack held only what was mine to decide. The checklist stays on the desk.",
    missed: "We didn’t make it. Each page of the checklist that sent a family the wrong way is below.",
    replacedName: "The old office (every draft sent as written)",
  },
  scene: { stake: "wrong-day", shape: "lighttable" },
  guide: {
    hand: {
      name: "The light table",
      goal: "Check today’s replies by hand: see where each line came from, then decide what the family hears, so every family hears only what a current paper says or Felicia decided.",
      talk: [
        { line: "Claude drafts our replies from the papers in the office’s Project. Last month a family got last year’s deadline, and an approval nearly went out that Felicia never gave.", reply: "What do I do with each reply?" },
        { line: "Claude names the paper behind every line. Slide the reply onto papers: the same words glow, a different date doubles, and silence shows nothing.", reply: "How do I know which paper to trust?" },
        { line: "Read the stamp: who issued it, and has anything replaced it? Then decide what the family hears. Exceptions are Felicia’s.", reply: "Open the light table" },
      ],
      steps: [
        "Read what the family asked, and the paper Claude named as its source.",
        "Slide the reply onto papers, this year’s bulletin first. Read each stamp: who issued it, and is it still current?",
        "Decide what the family hears. The room shows where they end up.",
      ],
    },
    setup: {
      name: "The send checklist",
      goal: "Write the send checklist the office aides follow, then run a normal morning on it until every family hears the right thing.",
      talk: [
        { line: "In enrollment week I’m at the counter all day. Claude will name the paper behind every line, and our two office aides will check each reply on the light table.", reply: "What do they go by?" },
        { line: "Your send checklist, to the letter. One page for each thing the table can show. Then we run a normal morning on it.", reply: "Show me the checklist" },
      ],
      steps: [
        "Each page is one thing the table can show. Pick what the family hears.",
        "Press “Run a normal morning” and watch where each family ends up.",
        "If a family goes the wrong way, open that page, change it and run the morning again.",
      ],
    },
    bigDay: {
      name: "Enrollment week",
      goal: "Run enrollment week on your send checklist and meet every goal under “To hold the week”, inside Felicia’s minutes.",
      talk: [
        { line: "Enrollment week is my worst week. Thirty-four families write in: deadlines, repairs, late applications, fee requests. The office aides check every reply by your checklist before it goes.", reply: "What counts as a good week?" },
        { line: "Every family on the right day, nobody waiting on a date nobody set, and my stack only what’s mine, inside my 45 minutes. We’ll run the old office on the same week, where every draft went out as written.", reply: "Run enrollment week" },
      ],
      steps: [
        "Check your checklist and the goals under “To hold the week”.",
        "Guess which limit your checklist will come closest to. That starts the week.",
        "In the room, read the doors: who went through, who found it shut, who is still waiting, and Felicia’s stack.",
        "If a goal is missed, open the page that sent families wrong, change it and run the week again.",
      ],
    },
  },
};
