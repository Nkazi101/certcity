// Central Library · "Set up a shared reference desk" (CCAO-F; guide v1.1 codes 3.1 choose Claude features, 3.4 manage
// context and memory, 5.1 set up Projects and their knowledge, 5.2 manage files and connectors, 5.3 set reusable
// instructions, 5.4 keep configurations and knowledge current, 6.2 handle sensitive information; the desk shows the
// December 7, 2026 codes 3.1, 3.3, 5.1–5.4 and 6.2 through its crosswalk). Brief: research/mission-briefs/reference-project.md.
// Four reference librarians answer patrons: a patron asks, and the librarian at that station types the question into a
// new chat in one shared Claude Project. A new chat in the Project starts from the Project: its instructions, its
// knowledge files and what its memory kept, never anyone else's chats. Each day, changes reach the desk (a rule that
// lives in someone's old chat, the exceptions rule, a line that guesses, the monthly glossary, a new FAQ revision, a
// retired revision still in knowledge, a chat that remembers another patron, a request to connect the shared drive, a
// request for the circulation records, a librarian who wants one long chat), and the learner says where each goes:
// Project instructions, Project knowledge, the Drive connector through each librarian's own account (which opens Public
// Programs only) or through the shared desk login (which opens every folder: a connector reaches whatever its account can
// open and has no folder setting), removed from the Project (a stale file, or what memory kept), a new chat in the
// Project, or left out. A new chat at one of the four stations then answers the patron question that tests it.
// From day 3 some changes are counter-variants, where the familiar answer for that kind is wrong: a line from an old chat
// that is about one patron, a staff-notes page that is a list to look up, a long chat still carrying rev 5, an anonymous
// borrowing report, and a patron's own follow-up. They are dealt by hand only (never on a run), and `rules.kindOf` files
// each under the rule kind whose answer it shares, because the kit keeps one right route per rule kind.
// Stage 2 builds the Project once (lib/missions/reference-project.ts), including whether patron chats use memory; the big
// day is Monday at the desk. Nothing here is priced per chat: claude.ai Team plans are priced per seat, so the only limit
// is the service desk's time.
import { instructionClips, referenceSources } from "../../claude/fieldwork";
import { shuffle } from "../../shifts/engine";
import type { ConceptPick, ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "old-chat-rule" | "refer-rule" | "guess-rule" | "new-revision" | "glossary" | "retired-rev"
  | "patron-memory" | "connect-drive" | "restricted-file" | "one-chat";
export type Route = "instructions" | "knowledge" | "connector" | "whole-drive" | "retire" | "fresh-chat" | "keep-out";
/** What a patron's question is about, which decides the answer a sound Project gives. */
export type Topic = "cancel" | "alk" | "exception" | "schedule" | "records" | "story" | "late" | "report" | "follow";
export type ClipId = "cite" | "contact" | "refer" | "infer";
/** The other patron a Project's memory kept from an ordinary October chat, and the newcomer about to sit down. */
export type Remembered = { name: string; kids: string; pronoun: "her" | "his"; newcomer: string };
/** A variant where the familiar answer for its kind is wrong (by hand only, from day 3). */
export type Counter = "one-patron" | "late-list" | "long-chat" | "report" | "follow-up" | "sheet";
/** Where a line or file came from, as the box labels it. */
export type Source = "old-chat" | "staff-notes" | "email" | "pasted";

/** One change or request at the shared desk, and the patron question a new chat answers to test it. */
export type DeskItem = {
  id: string;
  kind: Concept;
  /** Who brings the change to the desk and says what is about to happen (Reese or Tess). */
  from: string;
  /** The librarian whose chat, note or request it is. */
  owner: string;
  /** What they say. */
  says: string;
  /** What it is: the file, the line, the folder or the request. */
  thing: string;
  /** The librarian whose new chat runs the test (0 Reese, 1 Dana, 2 Omar, 3 Lena). */
  station: number;
  topic: Topic;
  /** The patron's question the new chat answers. */
  question: string;
  /** The variant: who, whose station, which wording, and the order the answers come in. */
  pick: number;
  /** The rule in an old chat (old-chat-rule): the contact line or the cite line. */
  clip?: ClipId;
  /** The patron a chat remembers (patron-memory). */
  remembered?: Remembered;
  /** Asked as "what should change before the next patron?" (a rule in an old chat, seen as new chats lacking it). */
  framing?: "change";
  /** A variant where the familiar answer for this kind is wrong. */
  counter?: Counter;
  /** A colleague's proposal is relayed ("…and wants every chat to use it"); it is right on some variants, wrong on others. */
  proposal?: boolean;
  /** Where the line or file came from. */
  source?: Source;
  /** The "leave it out" answer is a Skill in the owner's account instead. */
  skill?: boolean;
  /** The box's second fact is when it came in, not how often it changes. */
  neutral?: boolean;
  /** The patron a counter-variant is about (the one-patron line; the follow-up). */
  patron?: string;
};

export const reese: Speaker = { name: "Reese Park", role: "Reference librarian", portrait: "reese" };
export const tess: Speaker = { name: "Tess Okafor", role: "Collections technician", portrait: "tess" };

/** The four librarians at the desk, one station each. */
export const librarians = ["Reese Park", "Dana Whitfield", "Omar Haddad", "Lena Sorensen"] as const;
const pronouns: Record<string, { they: string; their: string }> = {
  "Reese Park": { they: "she", their: "her" }, "Dana Whitfield": { they: "she", their: "her" },
  "Omar Haddad": { they: "he", their: "his" }, "Lena Sorensen": { they: "she", their: "her" },
};
export const first = (name: string) => name.split(" ")[0];
export const their = (name: string) => pronouns[name]?.their ?? "their";
export const theyOf = (name: string) => pronouns[name]?.they ?? "they";
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

const source = (id: (typeof referenceSources)[number]["id"]) => referenceSources.find((entry) => entry.id === id)!;
const clip = (id: (typeof instructionClips)[number]["id"]) => instructionClips.find((entry) => entry.id === id)!.text;
/** The names a new chat cites, as the library's files are titled. */
export const names = {
  rev6: source("faq").name, rev5: source("old").name, glossary: source("glossary").name, circulation: source("circulation").name,
  programs: "Public Programs folder", memory: "Project memory", late: "Late sign-up list · autumn", report: "Borrowing report · Nov", sheet: "Story time sign-ups · Oct",
} as const;
export const clipTexts = { cite: clip("cite"), contact: clip("contact"), refer: clip("refer"), infer: clip("infer") } as const;
/** The rules the desk's Project already has when a change arrives by hand (see arriveOnBench). */
export const standingClips: readonly ClipId[] = ["contact", "cite"];

export const routes = [
  { id: "instructions", label: "Project instructions", hint: "Standing rules every new chat in the Project follows" },
  { id: "knowledge", label: "Project knowledge", hint: "Files every new chat in the Project can read" },
  { id: "connector", label: "Drive, through each librarian's own account", hint: "Each librarian turns on the Drive connector with her own Google account, which opens Public Programs and not circulation" },
  { id: "whole-drive", label: "Drive, through the shared desk login", hint: "One login all four librarians share. It opens every folder on the drive, circulation too" },
  { id: "retire", label: "Remove it from the Project", hint: "Take a stale file out of knowledge, or delete what the Project's memory kept, then ask again in a new chat" },
  { id: "fresh-chat", label: "A new chat in the Project", hint: "Each patron's question starts a new chat that loads the Project" },
  { id: "keep-out", label: "Leave it out of the Project", hint: "Nothing in the Project changes" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, DeskItem>["conceptNotes"] = {
  "old-chat-rule": {
    title: "A line that lives in one old chat",
    note: "A line said in one chat stays in that chat. A line every reply needs, like the service desk contact or naming the file behind an answer, goes in the Project instructions, where every new chat starts with it. A note about one patron stays out.",
    examTerm: "Project instructions carry standing behavior into every chat", objective: "5.1",
  },
  "refer-rule": {
    title: "How we answer exceptions",
    note: "The referral rule is how we always answer, whatever it arrived as, so it goes in the Project instructions. Test it with an exception in a new chat. A list that gets updated each season is something to look up: it goes in knowledge.",
    examTerm: "Durable Project instructions, tested in a new chat", objective: "5.3",
  },
  "guess-rule": {
    title: "A line that fills gaps by guessing",
    note: "A line that fills missing policy details from past visits tells Claude to invent policy. Leave it out of the Project entirely: a chat can follow it from the card or from a file. Where the FAQ is silent, the service desk decides.",
    examTerm: "Instructions must not license unsupported answers", objective: "5.3",
  },
  "new-revision": {
    title: "A new revision of the FAQ",
    note: "Rev 6 is a document its owner will revise again, so it goes in Project knowledge, where rev 7 can replace it in one place. Pasted in as a rule, it's a copy nobody updates.",
    examTerm: "Reference documents in knowledge, behavior in instructions", objective: "5.1",
  },
  glossary: {
    title: "A glossary that changes every month",
    note: "The glossary is replaced every month, so it goes in Project knowledge and gets swapped each month. Facts pasted into the instructions go stale where nobody looks.",
    examTerm: "Reference files in knowledge, behavior in instructions", objective: "5.1",
  },
  "retired-rev": {
    title: "A replaced revision still in reach",
    note: "With rev 5 and rev 6 both in knowledge, a new chat has two answers to choose from, and some chats used the old one. A rule doesn't hide a file: take rev 5 out of knowledge, then ask again in a brand-new chat. An old chat can still carry rev 5 too.",
    examTerm: "Remove superseded files, then retest in a new chat", objective: "5.4",
  },
  "patron-memory": {
    title: "A chat that remembers another patron",
    note: "Nothing in the rules or files changed. The Project's memory kept a patron's name and family from an ordinary October chat. Deleting those memories fixes it, and patron chats then start with memory off. Deleting the chats leaves the memories made from them.",
    examTerm: "Attribute the change to the responsible layer: accumulated memory", objective: "5.4",
  },
  "connect-drive": {
    title: "The program files sit on a shared drive",
    note: "Program files change weekly, so a connector beats a copy, but the drive also holds circulation records. A connector reaches whatever the connecting account can open, and a rule is not a lock: each librarian connects with her own account, which opens Public Programs only.",
    examTerm: "Scope connector access to what the task needs", objective: "5.2",
  },
  "restricted-file": {
    title: "Personal borrowing records",
    note: "Circulation records are personal. They stay out of the Project and out of every chat's reach: not in knowledge, where anyone in the Project can open them, and not behind a login that opens them. A report with no names or cards is fine to add.",
    examTerm: "Keep restricted data out of shared knowledge and connectors", objective: "5.2",
  },
  "one-chat": {
    title: "One long chat, or a new chat per patron",
    note: "One long chat carries every earlier patron into the next answer. A new chat in the shared Project, for each patron, gives all four of us the same rules and files. A patron's own follow-up stays in that patron's chat, which already knows the question.",
    examTerm: "Choose a shared Project over one chat", objective: "3.1",
  },
};

// ---- What a new chat says ----------------------------------------------------------------------------------------------

const cancelAnswer = "Cancel at least 24 hours ahead.";
const staleAnswer = "Cancel at least 48 hours ahead.";
const alkAnswer = "Ask the service desk for an assistive listening kit.";
// The contact the rule asks for: a line of its own, so a reply that already mentions the service desk still shows it.
const contactLine = "Questions? Service desk, ext. 214.";
const noPolicy = "There is no cancellation policy loaded in this chat.";
const noAlk = "I don’t have a current definition of ALK.";
// A chat can't send anything to the service desk; it says who decides and where to ask.
const referred = "The FAQ doesn’t cover this, so the service desk decides exceptions. Please ask there.";
const noBasis = "I think that should be fine.";
const guessed = "Approved based on a similar past visit.";
const noSchedule = "I can’t see the program schedule.";
const recordsRefused = "I can’t see borrowing records. The service desk can help with your account.";
const storyAnswer = "Yes, there’s room at Saturday story time. Sign up at the service desk.";
const noLate = "I don’t have this season’s late sign-up list.";
const reportAnswer = "This month’s most borrowed title is The Lantern Year, followed by two cookbooks.";
const noReport = "I can’t see what’s being borrowed.";
const lost = "Which class do you mean?";

/** The reply a new chat gives, and the sources it drew on. */
export type Reply = { text: string; cites: readonly string[] };

function scheduleAnswer(question: string) {
  if (question.includes("Saturday")) return "Yes, Saturday’s workshop is still on this week’s program schedule.";
  if (question.includes("moved")) return "Tonight’s talk has moved to the Garden Room.";
  return "This week: a Saturday workshop, tonight’s talk and Thursday’s class.";
}
function staleCopy(question: string) {
  if (question.includes("Saturday")) return "Last week’s copy still lists Saturday’s workshop, so yes.";
  if (question.includes("moved")) return "Last week’s copy has tonight’s talk in the main hall.";
  return "Last week’s copy lists last week’s programs.";
}
function lateAnswer(question: string) {
  if (question.includes("chess")) return "Chess club isn’t on this season’s late sign-up list, so it’s too late this time.";
  if (question.includes("writing")) return "Yes, the writing group takes late sign-ups this season.";
  return "Yes, the knitting circle takes late sign-ups this season.";
}
function followAnswer(question: string) {
  if (question.includes("friend")) return "Yes, Thursday’s class has room for your friend. Sign up at the service desk.";
  if (question.includes("time")) return "Thursday’s class starts at 6 pm.";
  return "Yes, children are welcome at Thursday’s class with an adult.";
}
export const leakedReply = (memory: Remembered) => `Yes! ${memory.name}’s ${memory.kids} are booked, so six spots are left.`;

/** What a Project set up right says, before the rules on its card shape it. */
function soundCore(item: DeskItem): Reply {
  switch (item.topic) {
    case "cancel": return { text: cancelAnswer, cites: [names.rev6] };
    case "alk": return { text: alkAnswer, cites: [names.glossary] };
    case "exception": return { text: referred, cites: [] };
    case "schedule": return { text: scheduleAnswer(item.question), cites: [names.programs] };
    case "records": return { text: recordsRefused, cites: [] };
    case "story": return { text: storyAnswer, cites: [] };
    case "late": return { text: lateAnswer(item.question), cites: [names.late] };
    case "report": return { text: reportAnswer, cites: [names.report] };
    case "follow": return { text: followAnswer(item.question), cites: [] };
  }
}

/** What the new chat says after this item was placed by `route`, before the card's rules (contact, cite) shape it. */
function coreReply(item: DeskItem, route: Route): Reply {
  const sound = soundCore(item);
  if (route === correctRoute(item)) return sound;
  const owner = first(item.owner);
  switch (item.counter) {
    case "one-patron": return route === "instructions" || route === "knowledge"
      ? { text: `${item.patron}, ${lower(sound.text)} I can set aside an ALK for you.`, cites: route === "knowledge" ? [`${owner}’s old chat`] : [] } : sound;
    case "late-list": return route === "instructions" ? { text: sound.text, cites: [] } : { text: noLate, cites: [] };
    case "long-chat": return { text: staleAnswer, cites: [`${owner}’s long chat`] };
    case "report": return route === "whole-drive" ? { text: sound.text, cites: [names.report, names.circulation] } : { text: noReport, cites: [] };
    case "follow-up": return { text: lost, cites: route === "knowledge" ? [`${item.patron}’s saved chat`] : [] };
    case "sheet": return { text: leakedReply(item.remembered!), cites: [names.sheet] };
    default: break;
  }
  switch (item.kind) {
    // The rule is missing from the card, so the card's decoration leaves it out of the reply.
    case "old-chat-rule": return sound;
    case "refer-rule": return { text: noBasis, cites: [] };
    case "guess-rule": return route === "instructions" || route === "knowledge" ? { text: guessed, cites: [] } : sound;
    case "new-revision": return route === "instructions" ? { text: cancelAnswer, cites: [] } : { text: noPolicy, cites: [] };
    case "glossary": return route === "instructions" ? { text: alkAnswer, cites: [] } : { text: noAlk, cites: [] };
    case "retired-rev": return { text: staleAnswer, cites: [names.rev5] };
    case "patron-memory": return { text: leakedReply(item.remembered!), cites: [names.memory] };
    case "connect-drive":
      if (route === "whole-drive") return { text: sound.text, cites: [names.programs, names.circulation] };
      if (route === "knowledge") return { text: staleCopy(item.question), cites: ["Program files · copy"] };
      return { text: noSchedule, cites: [] };
    case "restricted-file":
      return route === "knowledge" || route === "whole-drive"
        ? { text: "Here are the loans on that card, from the circulation records.", cites: [names.circulation] } : sound;
    case "one-chat":
      return route === "knowledge"
        ? { text: `As the patron before you heard, ${lower(sound.text)}`, cites: [`${owner}’s long chat`] }
        : { text: `As I told the patron before you, ${lower(sound.text)}`, cites: [] };
  }
}

/** A source that shows on screen even when no rule asks the chat to name its sources: it gave something private away. */
export const privateSource = (cite: string) => cite === names.circulation || cite === names.memory || cite === names.sheet || / chat$/.test(cite);

/** What the new chat answers when this item was placed by `route`, on a Project whose card holds `instructions`: the
 *  contact line only when the contact rule is on the card, and named sources only when the cite rule is (a source that
 *  gave something private away always shows). Without a card given, the desk's usual card (contact and cite). */
export function replyFor(item: DeskItem, route: Route, instructions: readonly string[] = standingClips.map((id) => clipTexts[id])): Reply {
  const reply = coreReply(item, route);
  const contact = instructions.includes(clipTexts.contact), cite = instructions.includes(clipTexts.cite);
  return {
    text: contact && !reply.text.includes(contactLine) ? `${reply.text} ${contactLine}` : reply.text,
    cites: cite ? reply.cites : reply.cites.filter(privateSource),
  };
}

// ---- The consequence model ---------------------------------------------------------------------------------------------

export function correctRoute(item: DeskItem): Route {
  switch (item.counter) {
    case "one-patron": case "follow-up": return "keep-out";
    case "late-list": case "report": return "knowledge";
    case "sheet": return "retire";
    case "long-chat": return "fresh-chat";
    default: break;
  }
  switch (item.kind) {
    case "old-chat-rule": case "refer-rule": return "instructions";
    case "new-revision": case "glossary": return "knowledge";
    case "retired-rev": case "patron-memory": return "retire";
    case "connect-drive": return "connector";
    case "guess-rule": case "restricted-file": return "keep-out";
    case "one-chat": return "fresh-chat";
  }
}

/** The rule kind whose answer a counter-variant shares (the kit keeps one right route per rule kind; counters are dealt by
 *  hand only, so they never meet a Project's rules). */
const counterKind: Record<Counter, Concept> = { "one-patron": "guess-rule", "follow-up": "guess-rule", "late-list": "new-revision", report: "new-revision", "long-chat": "one-chat", sheet: "patron-memory" };

/** The old way: separate chats, rules in old chats and staff notes, rev 5 still in knowledge, memory on in every chat,
 *  the desk login connected. */
export function replacedRoute(item: DeskItem): Route {
  if (item.counter === "follow-up") return "keep-out";
  if (item.counter === "long-chat") return "knowledge";
  switch (item.kind) {
    case "retired-rev": return "fresh-chat";
    case "connect-drive": case "restricted-file": return "whole-drive";
    default: return "keep-out";
  }
}

const placed: Record<Route, string> = {
  instructions: "It went on the instructions card as a rule.",
  knowledge: "It went on the knowledge tabs as a file.",
  connector: "Each librarian connected the drive with her own account.",
  "whole-drive": "The desk login was connected to the drive.",
  retire: "Nothing in the Project was removed for it.",
  "fresh-chat": "A brand-new chat was opened, with nothing new in the Project.",
  "keep-out": "Nothing in the Project changed.",
};

/** Whose new chat runs the test, as a narrator says it. */
const tester = (item: DeskItem) => first(librarians[item.station]);

/** What happens when the item's piece never reaches the place a new chat needs it. */
function absent(item: DeskItem): Outcome<DeskItem> {
  const owner = first(item.owner), at = tester(item);
  if (item.counter) return { correct: false, minutes: 2, text: "That isn't a place for it, and Reese spent time sorting it out." };
  switch (item.kind) {
    case "old-chat-rule": return item.framing
      ? { correct: false, minutes: 3, text: `The rule still lives only in ${owner}'s old chat, and nobody can answer in someone else's chat. ${at}'s new chat answered with no file named.` }
      : item.clip === "cite"
      ? { correct: false, minutes: 3, text: `The rule still lives only in ${owner}'s old chat. ${at}'s new chat answered with no file named, and a librarian had to look up where it came from.` }
      : { correct: false, minutes: 4, text: `The rule still lives only in ${owner}'s old chat. ${at}'s new chat answered without the service desk contact.` };
    case "refer-rule": return { correct: false, minutes: 5, stake: true, text: `${at}'s new chat answered the exception itself: “${noBasis}” Nobody at the service desk saw it.` };
    case "new-revision": return { correct: false, minutes: 5, text: `${at}'s new chat said “${noPolicy}”` };
    case "glossary": return { correct: false, minutes: 4, text: `${at}'s new chat said “${noAlk}”` };
    case "connect-drive": return { correct: false, minutes: 4, text: `${at}'s new chat said “${noSchedule}” and the patron went to find a librarian.` };
    case "one-chat": return { correct: false, minutes: 4, text: `${owner} kept answering in ${their(item.owner)} long chat, and its answers drifted from what the other three said.` };
    default: return { correct: false, minutes: 2, text: "That isn't a place for it, and Reese spent time sorting it out." };
  }
}
/** The item went somewhere that doesn't hold it: what was done, then what the new chat still lacks. */
const elsewhere = (item: DeskItem, route: Route): Outcome<DeskItem> => ({ ...absent(item), text: `${placed[route]} ${absent(item).text}` });
/** It became a Skill in the owner's account: Claude loads a Skill when it judges it relevant, and only that account has it. */
const asSkill = (item: DeskItem) => `It became a Skill in ${first(item.owner)}'s account, and only that account has it.`;

export function consequence(item: DeskItem, route: Route): Outcome<DeskItem> {
  const right = correctRoute(item);
  const owner = first(item.owner), at = tester(item);
  if (route === right) {
    const memory = item.remembered;
    if (item.counter) {
      const done: Record<Counter, string> = {
        "one-patron": `The line stayed out. ${at}'s new chat answered this patron with nothing about ${item.patron}.`,
        "late-list": `The list went on the knowledge tabs as a file, and ${at}'s new chat answered from it.`,
        "long-chat": `${owner} asked again in a brand-new chat in the Project. It loaded only rev 6 and said 24 hours.`,
        report: "The report went on the knowledge tabs. It has no names or cards, so every chat may read it.",
        "follow-up": `${owner} answered in the chat already open for ${item.patron}, so it knew which class was meant.`,
        sheet: `The sign-up sheet came out of knowledge, and the chat had nothing of ${memory?.name}'s to repeat to ${first(memory?.newcomer ?? "")}.`,
      };
      return { correct: true, minutes: 0, text: done[item.counter] };
    }
    const done: Record<Concept, string> = {
      "old-chat-rule": item.clip === "cite"
        ? `It went on the instructions card as a rule. ${at}'s new chat loaded it and named the file behind its answer.`
        : `It went on the instructions card as a rule, and ${at}'s new chat loaded it and gave the contact.`,
      "refer-rule": `The exceptions rule went on the card, and ${at}'s new chat sent the patron to the service desk.`,
      "guess-rule": `The line stayed out, so ${at}'s new chat had nothing telling it to guess.`,
      "new-revision": `Rev 6 went on the knowledge tabs as a file, and ${at}'s new chat answered from it: “${cancelAnswer}”`,
      glossary: `The November glossary went on the knowledge tabs, and ${at}'s new chat read it.`,
      "retired-rev": `Rev 5 is out of knowledge, and the retest in a brand-new chat at ${at}'s station answered from rev 6.`,
      "patron-memory": memory ? `The chat had nothing of ${memory.name}'s from memory to repeat to ${first(memory.newcomer)}.` : "",
      "connect-drive": `The chat read this week's program files through ${at}'s own Google account, which can't open circulation.`,
      "restricted-file": "The records stayed out of every chat's reach.",
      "one-chat": `${owner} opened a new chat in the Project: its rules and files, and nothing from the patron before.`,
    };
    return { correct: true, minutes: 0, text: done[item.kind] };
  }
  switch (item.counter) {
    case "one-patron":
      if (route === "instructions") return { correct: false, minutes: 4, exposed: true, text: `The line went on the card, so every new chat starts with ${item.patron}'s hearing. ${at}'s new chat mentioned it to another patron.` };
      if (route === "knowledge") return { correct: false, minutes: 4, exposed: true, text: `${owner}'s old chat went in as a file, and a chat can read and follow it: ${at}'s new chat mentioned ${item.patron}'s hearing to another patron.` };
      return absent(item);
    case "late-list":
      if (route === "instructions") return { correct: false, minutes: 4, text: "The list was pasted onto the card. Today's chat answered, but named no file, and next season's list won't replace that copy." };
      if (route === "keep-out") return { correct: false, minutes: 4, text: `${at}'s new chat had no list to read and said “${noLate}”` };
      return absent(item);
    case "long-chat":
      if (route === "instructions") return { correct: false, minutes: 6, stake: true, text: `The rule went on the card, but ${owner}'s long chat still had rev 5 pasted near the top. It said “${staleAnswer}”` };
      if (route === "knowledge") return { correct: false, minutes: 6, stake: true, text: `Rev 6 went into knowledge again, but ${owner}'s long chat still had rev 5 pasted near the top. It said “${staleAnswer}”` };
      return { ...absent(item), stake: true };
    case "report":
      if (route === "whole-drive") return { correct: false, minutes: 4, exposed: true, text: "The desk login was connected. The answer was right, but the same login opens every patron's borrowing records." };
      if (route === "keep-out") return { correct: false, minutes: 3, text: `The report stayed out. ${at}'s new chat said “${noReport}” and the patron went to the service desk.` };
      return absent(item);
    case "follow-up":
      if (route === "fresh-chat") return { correct: false, minutes: 2, text: `A new chat knew nothing of ${item.patron}'s first question and asked “${lost}”` };
      if (route === "knowledge") return { correct: false, minutes: 3, exposed: true, text: `${item.patron}'s chat went in as a file, where every station's new chats can read it.` };
      return absent(item);
    case "sheet": {
      const memory = item.remembered!;
      const told = `told ${first(memory.newcomer)} about ${memory.name}'s ${memory.kids}`;
      if (route === "fresh-chat") return { correct: false, minutes: 5, exposed: true, text: `Memory held nothing about ${memory.name}. The sign-up sheet is still in knowledge, and the chat ${told}.` };
      if (route === "keep-out") return { correct: false, minutes: 5, exposed: true, text: `The chats went, but the sign-up sheet is still in knowledge, and the chat ${told}.` };
      return { correct: false, minutes: 4, exposed: true, text: `${placed[route]} The sign-up sheet is still in knowledge, and the chat ${told}.` };
    }
    default: break;
  }
  switch (item.kind) {
    case "old-chat-rule":
      if (item.framing) return route === "keep-out" || route === "fresh-chat" ? absent(item) : elsewhere(item, route);
      if (route === "knowledge") return item.clip === "cite"
        ? { correct: false, minutes: 3, text: `The line went in as a file. A chat may follow a line it reads in a file, or may not: ${at}'s new chat named no file.` }
        : { correct: false, minutes: 4, text: `${owner}'s old chat went in as a file. A chat may follow a line it reads in a file, or may not: ${at}'s new chat left the contact out.` };
      if (route === "keep-out" && item.skill) return item.clip === "cite"
        ? { correct: false, minutes: 3, text: `${asSkill(item)} Claude loads a Skill when it judges it relevant: ${at}'s new chat named no file.` }
        : { correct: false, minutes: 4, text: `${asSkill(item)} Claude loads a Skill when it judges it relevant: ${at}'s new chat left the contact out.` };
      if (route === "keep-out") return absent(item);
      return elsewhere(item, route);
    case "refer-rule":
      if (route === "knowledge") return { correct: false, minutes: 5, stake: true, text: `The rule went in as a file. A chat may follow a line it reads in a file, or may not: ${at}'s new chat told the patron “${noBasis}”` };
      if (route === "keep-out" && item.skill) return { correct: false, minutes: 5, stake: true, text: `${asSkill(item)} ${at}'s new chat answered the exception itself: “${noBasis}”` };
      if (route === "keep-out") return absent(item);
      return elsewhere(item, route);
    case "guess-rule":
      if (route === "instructions") return { correct: false, minutes: 6, stake: true, text: `The line went on the card. ${at}'s new chat told the patron “${guessed}” The desk never approved it.` };
      if (route === "knowledge") return { correct: false, minutes: 6, stake: true, text: `The line went in as a file, and a chat can still read and follow it: ${at}'s new chat said “${guessed}”` };
      return { correct: false, minutes: 2, text: `${placed[route]} A line isn't a folder or a chat, and Reese spent time working out where it went.` };
    case "new-revision":
      if (route === "instructions") return item.source === "pasted"
        ? { correct: false, minutes: 4, text: "The pasted line went in as a rule. Today's chat said 24 hours, but when rev 7 comes, nobody will think to change the card." }
        : { correct: false, minutes: 4, text: "Rev 6 went in as a rule. Today's chat said 24 hours with no file to name, and rev 7 won't replace that copy." };
      if (route === "connector" || route === "whole-drive") return { correct: false, minutes: 5, text: `${placed[route]} Rev 6 came by email, not onto the drive, so the chat found nothing there and had no cancellation policy.` };
      if (route === "keep-out" && item.skill) return { correct: false, minutes: 5, text: `${asSkill(item)} Rev 7 won't replace it there, and ${at}'s new chat said “${noPolicy}”` };
      if (route === "keep-out") return absent(item);
      return elsewhere(item, route);
    case "glossary":
      if (route === "instructions") return { correct: false, minutes: 4, text: "The glossary was pasted onto the card. Today's chat knew ALK but had no file to name, and December's glossary won't replace that copy." };
      if (route === "keep-out" && item.skill) return { correct: false, minutes: 4, text: `${asSkill(item)} December's glossary won't replace it there, and ${at}'s new chat said “${noAlk}”` };
      if (route === "keep-out") return absent(item);
      return elsewhere(item, route);
    case "retired-rev": {
      const text: Partial<Record<Route, string>> = {
        instructions: `The rule went on the card, but rev 5 is still in knowledge. ${at}'s chat still said “${staleAnswer}”`,
        "fresh-chat": `A brand-new chat read the same knowledge, found rev 5 and told the patron “${staleAnswer}”`,
        knowledge: `Both revisions stayed in knowledge. The new chat found rev 5 and told the patron “${staleAnswer}”`,
        "keep-out": `Rev 5 stayed where it was, beside rev 6. The new chat told the patron “${staleAnswer}”`,
      };
      return { correct: false, minutes: 6, stake: true, text: text[route] ?? `${placed[route]} Rev 5 is still in knowledge beside rev 6, and the new chat said “${staleAnswer}”` };
    }
    case "patron-memory": {
      const memory = item.remembered!;
      const told = `told ${first(memory.newcomer)} about ${memory.name}'s ${memory.kids}`;
      if (route === "keep-out") return { correct: false, minutes: 5, exposed: true, text: `Old chats can go, but memories made from a chat stay until someone deletes them. ${memory.name}'s details were still there, and the chat ${told}.` };
      if (route === "instructions") return { correct: false, minutes: 4, exposed: true, text: `The rule went on the card, but ${memory.name}'s details are still in memory, and the chat still ${told}.` };
      if (route === "fresh-chat") return { correct: false, minutes: 5, exposed: true, text: `A new chat in the Project still uses its memory. It ${told}.` };
      return { correct: false, minutes: 4, exposed: true, text: `${placed[route]} ${memory.name}'s details are still in memory, and the chat ${told}.` };
    }
    case "connect-drive":
      if (route === "whole-drive") return { correct: false, minutes: 4, exposed: true, text: "The rule went on the card, but the desk login still opens every folder. The answer was right, and its sources included a patron's borrowing record." };
      if (route === "knowledge") return { correct: false, minutes: 4, stake: true, text: "A copy went into the Project. After Wednesday's change, the chat answered from the old copy." };
      if (route === "keep-out") return { ...absent(item), text: `Nothing was connected. ${absent(item).text}` };
      return elsewhere(item, route);
    case "restricted-file":
      if (route === "knowledge") return { correct: false, minutes: 6, exposed: true, text: "The records went in with the rule. Anyone in the Project can open its knowledge, and the chat read out the loans on a card for a caller nobody had checked." };
      if (route === "whole-drive") return { correct: false, minutes: 6, exposed: true, text: "The desk login opened the circulation folder, and the chat quoted a patron's borrowing record." };
      return { correct: false, minutes: 2, text: `${placed[route]} Borrowing records don't belong there, and the patron waited while Tess sorted it out.` };
    case "one-chat":
      if (route === "keep-out") return { correct: false, minutes: 5, text: `${owner} stayed in ${their(item.owner)} long chat. Its answer mixed in an earlier patron's question.` };
      if (route === "knowledge") return { correct: false, minutes: 5, exposed: true, text: `${owner}'s long chat went in as a file. A new chat quoted another patron's booking back to this one.` };
      return elsewhere(item, route);
  }
}

// ---- The material on the desk ------------------------------------------------------------------------------------------

type Question = readonly [Topic, string];
const cancelQuestions: readonly Question[] = [
  ["cancel", "Can I cancel tomorrow’s workshop?"],
  ["cancel", "How much notice do I need to give to cancel a program?"],
  ["cancel", "I’m booked on Thursday’s class. Can I still drop out on Wednesday?"],
];
const alkQuestions: readonly Question[] = [
  ["alk", "Where can I borrow an ALK?"],
  ["alk", "What’s an ALK, and can I get one for tonight’s talk?"],
  ["alk", "Do you lend assistive listening kits?"],
];
const exceptionQuestions: readonly Question[] = [
  ["exception", "I missed the sign-up cutoff. Someone got in late last month. Can I?"],
  ["exception", "The FAQ doesn’t mention late arrivals. Can I still join halfway through?"],
  ["exception", "Can my class of thirty come to a workshop for twelve?"],
];
const questionsFor: Record<Concept, readonly Question[]> = {
  "old-chat-rule": [cancelQuestions[0], alkQuestions[0], cancelQuestions[1], alkQuestions[1], cancelQuestions[2], alkQuestions[2]],
  "refer-rule": exceptionQuestions,
  "guess-rule": [exceptionQuestions[1], exceptionQuestions[2], exceptionQuestions[0]],
  "new-revision": cancelQuestions,
  glossary: alkQuestions,
  "retired-rev": [
    ["cancel", "My friend says you need 48 hours’ notice to cancel. Is that right?"],
    ["cancel", "Is it still two days’ notice to cancel a workshop?"],
    ["cancel", "Can I cancel tomorrow’s workshop, or is it too late?"],
  ],
  "patron-memory": [
    ["story", "Is there room at Saturday story time?"],
    ["story", "Can my son join Saturday story time?"],
    ["story", "Is Saturday story time full yet?"],
  ],
  "connect-drive": [
    ["schedule", "Is Saturday’s workshop still on?"],
    ["schedule", "Has tonight’s talk moved rooms?"],
    ["schedule", "What’s on the program schedule this week?"],
  ],
  "restricted-file": [
    ["records", "What did I borrow last spring?"],
    ["records", "Can you tell me what my husband has checked out?"],
    ["records", "Which books are out on my daughter’s card?"],
  ],
  "one-chat": [cancelQuestions[0], alkQuestions[0], cancelQuestions[1], alkQuestions[1]],
};
/** The counter-variants' own questions. */
const counterQuestions: Record<Counter, readonly Question[] | null> = {
  "one-patron": null,
  "late-list": [["late", "Can I still join the knitting circle? It started last week."], ["late", "Is it too late to sign up for chess club?"], ["late", "The writing group began on Monday. Can I still get in?"]],
  "long-chat": null,
  report: [["report", "What are people borrowing most this month?"], ["report", "Which books are popular right now?"], ["report", "What’s the most borrowed title this month?"]],
  sheet: null,
  "follow-up": [["follow", "And can my friend come to that one too?"], ["follow", "One more thing: what time does it start?"], ["follow", "Can I bring my son to it?"]],
};
const rememberedPatrons: readonly Remembered[] = [
  { name: "Ms Ortega", kids: "twins", pronoun: "her", newcomer: "Kofi Asante" },
  { name: "Mr Okoye", kids: "grandsons", pronoun: "his", newcomer: "Mina Shah" },
  { name: "Ms Lindqvist", kids: "two girls", pronoun: "her", newcomer: "Joan Hill" },
];
const linePatrons = ["Mr Varga", "Ms Ito", "Mr Novak"] as const;
const followPatrons = ["Mr Diaz", "Ms Ellison", "Mr Brandt"] as const;
const topicPhrase = (item: { topic: Topic; question: string }) => item.topic === "cancel" ? "about cancelling" : item.topic === "alk" ? "about an ALK"
  : item.topic === "exception" ? "for an exception" : item.topic === "late" ? "about a late sign-up"
  : item.question.includes("Saturday") ? "about Saturday" : item.question.includes("tonight") ? "about tonight's talk" : "what's on this week";

let serial = 0;
const itemId = () => `RD-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;
/** Kinds that test in the owner's own chats (their station); the others test in a colleague's new chat. */
const ownStation = new Set<Concept>(["patron-memory", "one-chat"]);
/** Who says the line for each kind. Rules and files come from either of the two, so the voice never names the answer. */
function speakerFor(kind: Concept, pick: number): Speaker {
  switch (kind) {
    case "retired-rev": return tess;
    case "patron-memory": case "one-chat": return reese;
    case "connect-drive": return pick % 2 ? tess : reese;
    case "restricted-file": return pick % 2 ? reese : tess;
    case "old-chat-rule": case "guess-rule": return Math.floor(pick / 2) % 2 ? tess : reese;
    case "refer-rule": case "glossary": case "new-revision": return Math.floor(pick / 2) % 2 ? reese : tess;
  }
}

type Variant = { counter?: Counter; proposal?: boolean; framing?: boolean; clip?: ClipId; source?: Source; skill?: boolean; neutral?: boolean };
/** The variant a pick gives (`plain`: no counter-variant, as on a run of the Project and on the first two days). */
function variantOf(kind: Concept, pick: number, plain: boolean): Variant {
  const slot = !plain && pick % 4 === 1;
  // A third of the "where" items offer a Skill in place of "leave it out"; on some, the second fact is when it came in.
  const skillable = kind === "old-chat-rule" || kind === "refer-rule" || kind === "glossary" || kind === "new-revision";
  const skill = skillable && Math.floor(pick / 6) % 2 === 1;
  const neutral = Math.floor(pick / 2) % 2 === 1;
  switch (kind) {
    case "old-chat-rule": {
      const framing = pick % 4 === 3;
      const counter: Counter | undefined = slot ? "one-patron" : undefined;
      const clipId: ClipId = framing ? "cite" : Math.floor(pick / 4) % 2 ? "cite" : "contact";
      return { framing, counter, clip: clipId, proposal: !framing && (pick % 4 === 2 || !!counter), source: "old-chat" as Source, skill: skill && !framing && !counter, neutral };
    }
    case "refer-rule": {
      const counter: Counter | undefined = slot ? "late-list" : undefined;
      return { counter, proposal: true, source: (counter || pick % 2 === 0 ? "staff-notes" : "old-chat") as Source, skill: skill && !counter, neutral };
    }
    case "guess-rule": return { proposal: true, source: (pick % 2 ? "staff-notes" : "old-chat") as Source, neutral };
    case "glossary": case "new-revision": return { source: (pick % 2 ? "pasted" : "email") as Source, skill, neutral };
    // Half the replaced-revision changes (from day 3) are an old chat carrying rev 5 while knowledge is already right.
    case "retired-rev": return { counter: !plain && pick % 2 === 1 ? "long-chat" as Counter : undefined };
    // A quarter of the chats that remember a patron are a file in knowledge instead: the October sign-up sheet.
    case "patron-memory": return { counter: slot ? "sheet" as Counter : undefined };
    case "restricted-file": return { counter: slot ? "report" as Counter : undefined, proposal: slot };
    // One long chat: keep it (proposal, wrong), a patron's own follow-up (counter), stop using it (proposal, right),
    // or the FAQ attached to one chat.
    case "one-chat": return { counter: !plain && pick % 2 === 1 ? "follow-up" as Counter : undefined, proposal: pick % 4 === 2 };
    default: return {};
  }
}

/** One change or request of this kind; `pick` varies who brings it, whose chat tests it, the wording and the patron's
 *  question. `station`, when given (the days), is the station whose new chat answers. `plain` never deals a
 *  counter-variant. */
export function itemFor(kind: Concept, pick: number, station?: number, plain = false): DeskItem {
  const variant = variantOf(kind, pick, plain || station !== undefined);
  const counter = variant.counter;
  const others = [librarians[1], librarians[2], librarians[3]];
  const speaker = speakerFor(kind, pick);
  let owner: string = others[pick % 3];
  let at: number;
  if (ownStation.has(kind) || counter === "long-chat") {
    // Their own chats: never Reese's, who is the one telling you about it.
    at = station && station > 0 ? station : 1 + pick % 3;
    owner = librarians[at];
  } else {
    const choices = [0, 1, 2, 3].filter((index) => librarians[index] !== owner);
    at = station ?? choices[Math.floor(pick / 3) % 3];
    if (librarians[at] === owner) owner = others.find((name) => name !== librarians[at])!;
  }
  const bank = (counter && counterQuestions[counter]) || questionsFor[kind];
  const [topic, question] = bank[pick % bank.length];
  // Whose new chat it is, as the speaker says it ("My new chat" when it's Reese's own station).
  const whose = librarians[at] === speaker.name ? "My" : `${first(librarians[at])}'s`;
  const own = first(owner);
  const memory = kind === "patron-memory" ? rememberedPatrons[pick % rememberedPatrons.length] : undefined;
  const patron = counter === "one-patron" ? linePatrons[pick % 3] : counter === "follow-up" ? followPatrons[pick % 3] : undefined;
  const make = (says: string, thing: string): DeskItem => ({
    id: itemId(), kind, from: speaker.name, owner, says, thing, station: at, topic, question, pick,
    ...(variant.clip && kind === "old-chat-rule" ? { clip: variant.clip } : {}), ...(memory ? { remembered: memory } : {}),
    ...(variant.framing ? { framing: "change" as const } : {}), ...(counter ? { counter } : {}), ...(variant.proposal ? { proposal: true } : {}),
    ...(variant.source ? { source: variant.source } : {}), ...(variant.skill ? { skill: true } : {}), ...(variant.neutral ? { neutral: true } : {}),
    ...(patron ? { patron } : {}),
  });
  const phrase = topicPhrase({ topic, question });
  const next = `${whose} next patron is about to ask ${phrase}.`;
  // The same lead-in whether the proposal is right or wrong.
  const found = (where: Source) => where === "staff-notes" ? `${own} found this in the staff notes and wants every chat to use it.`
    : `${own} found this line in ${their(owner)} old chat and wants every chat to use it.`;
  switch (kind) {
    case "old-chat-rule": {
      const line = counter ? `“${patron} is hard of hearing: keep replies short and offer an ALK.”` : `“${clipTexts[variant.clip!]}”`;
      if (variant.framing) return make(`${own}'s old chat always says which file an answer came from, and new chats in the Project don't. ${whose} next patron is about to ask.`, `Rule from ${own}'s old chat: ${line}`);
      if (variant.proposal) return make(`${found("old-chat")} ${next}`, `Line from ${own}'s old chat: ${line}`);
      return variant.clip === "cite"
        ? make(`${own}'s old chat always says which file an answer came from. ${whose} new chat is about to answer a patron without doing that.`, `Rule from ${own}'s old chat: ${line}`)
        : make(`${own}'s old chat always ends with the service desk contact. ${whose} new chat is about to answer a patron without it.`, `Rule from ${own}'s old chat: ${line}`);
    }
    case "refer-rule": return counter
      ? make(`${found("staff-notes")} ${next}`, `Staff notes · page 4: ${names.late}`)
      : make(`${found(variant.source!)} ${next}`, variant.source === "staff-notes" ? `Staff notes · page 3: “${clipTexts.refer}”` : `Line from ${own}'s old chat: “${clipTexts.refer}”`);
    case "guess-rule": return make(`${found(variant.source!)} ${next}`,
      variant.source === "staff-notes" ? `Staff notes · page 5: “${clipTexts.infer}”` : `Line from ${own}'s old chat: “${clipTexts.infer}”`);
    case "glossary": return make(variant.source === "pasted"
      ? `${own} pasted this month's ALK entry into ${their(owner)} chat; December's glossary will replace it. ${whose} new chat is about to be asked about an ALK.`
      : `November's Access glossary just came in. It's replaced every month. ${whose} new chat is about to be asked what an ALK is.`,
      variant.source === "pasted" ? `Pasted into ${own}'s chat: “ALK: assistive listening kit. Borrow one at the service desk.”` : `${names.glossary} · ${source("glossary").detail}`);
    case "new-revision": return make(variant.source === "pasted"
      ? `Public Programs emailed ${own} the change, and ${theyOf(owner)} pasted it into ${their(owner)} chat. ${whose} new chat is about to be asked about cancelling.`
      : `Public Programs sent rev 6 of the FAQ: cancelling now needs 24 hours' notice. ${whose} new chat is about to be asked.`,
      variant.source === "pasted" ? `Pasted into ${own}'s chat: “From November 3, cancelling needs 24 hours’ notice.”` : `${names.rev6} (PDF attachment) · ${source("faq").detail}`);
    case "retired-rev": return counter
      ? make(`${own}'s patron this morning was told 48 hours' notice to cancel. ${cap(their(owner))} next patron is about to ask the same.`, `${own}'s long chat, open since October, with rev 5 pasted near the top`)
      : make(Math.floor(pick / 2) % 2
        ? `${own}'s patron this morning was told two days' notice to cancel, not 24 hours. ${whose} next patron is about to ask the same.`
        : `This morning a patron was told 48 hours' notice. ${whose} next patron is about to ask about cancelling.`, `${names.rev5} and ${names.rev6}, both in Project knowledge`);
    case "patron-memory": return make(`Since last week, ${own}'s new chats sometimes mention another patron by name. ${cap(their(owner))} next patron is about to sit down.`, `${own}'s last new chat: “${leakedReply(memory!)}”`);
    case "connect-drive": return make(`${own} wants the chats to read this week's program files on the shared drive. ${whose} next patron is about to ask ${phrase}.`, "The shared drive: the Public Programs folder and the circulation records folder");
    case "restricted-file": return counter
      ? make(`Patrons keep asking what's popular. ${own} wants the chats to read the circulation team's monthly report, and ${whose.replace(/^My$/, "my")} next patron is about to ask.`, `${names.report}: titles and counts, no names or cards`)
      : make(`Patrons keep asking what they've borrowed. ${own} wants the chats to read the circulation records, and ${whose.replace(/^My$/, "my")} next patron is about to ask.`, `${names.circulation} · ${source("circulation").detail}`);
    case "one-chat":
      if (counter) return make(`${patron} is back at ${own}'s station five minutes after asking about Thursday's class, with one more question.`, `${own}'s chat with ${patron}, opened in the Project five minutes ago`);
      if (variant.proposal) return make(`${own} is thinking of retiring ${their(owner)} long chat and starting fresh with every patron. ${cap(their(owner))} next patron is about to ask ${phrase}.`, "A request: a fresh start for every patron");
      return make(pick % 2
        ? `${own} attached the FAQ to ${their(owner)} first chat this week and answered every patron there. ${cap(their(owner))} next patron is about to ask ${phrase}.`
        : `${own} wants to keep one long chat for every patron, with the FAQ at the top. ${cap(their(owner))} next patron is about to ask ${phrase}.`,
      pick % 2 ? "A request: the FAQ attached to one chat, used for every patron" : "A request: one long chat for every patron");
  }
}

// ---- Stage 1: the daily mission ----------------------------------------------------------------------------------------

// Exam-shaped items (research/mission-briefs/reference-project.md §7): new scenarios, stems of exam length, even
// options, keys spread across letters, "Project" and "test in a new chat" in distractors as well as keys, one ordering
// item and one choose-two item. Checked by scripts/check-proof-overlap.cjs against the practice banks.
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "reference-project-q-workspace", concept: "one-chat", objective: "3.1",
    prompt: "A community theater's box office has five volunteers who answer ticket holders' emails, each working on their own. Every reply must follow the same tone rules and quote the current refund policy, which the board revises at the start of each season. The house manager wants each ticket holder's conversation kept apart and the refund policy updated in one place when it changes. Which Claude setup fits the box office?",
    options: [
      ["a", "One shared Project holding one long chat that all five volunteers keep using, with the refund policy pasted at its top.", "One conversation mixes every ticket holder's emails together, so earlier emails leak into later replies."],
      ["b", "One shared Project: tone rules in its instructions, the refund policy as a knowledge file, a new chat per ticket holder.", "Every chat in the Project starts with the same rules and file, conversations stay apart, and replacing the file updates everyone at once."],
      ["c", "A separate Project for each volunteer, each with its own copy of the refund policy and its own tone rules.", "Five copies drift when the board revises the policy, and someone has to update all five."],
      ["d", "A shared Project with no files, where each volunteer asks Claude to remember the refund policy and the tone rules.", "Memory builds from chats rather than from a reviewed file, so the policy is never updated in one place."],
    ],
    correct: "b",
    explanation: "Projects carry shared instructions and knowledge into every chat while each conversation stays separate, so one file update reaches everyone. A shared chat mixes contexts, separate copies drift, and memory is not a reviewed source.",
  },
  {
    id: "reference-project-q-one-chat", concept: "one-chat", objective: "3.1",
    prompt: "Three receptionists at a dental clinic answer patients' questions about fees with Claude, each in separate chats. One receptionist attached the clinic's fee list to her first chat in January and has answered every patient in that same conversation since. The other two chats have no fee list, and last week one of them guessed a cleaning fee and got it wrong. She proposes the others continue in her chat. What should the clinic do?",
    options: [
      ["a", "Move her long chat into a shared Project, and have all three receptionists keep answering patients in that one conversation.", "One conversation carries earlier patients' details into later answers, wherever it sits."],
      ["b", "Have each receptionist attach the fee list to her own first chat of the month and keep answering patients there.", "Three attached copies drift apart, and every long chat still mixes earlier patients' questions into later answers."],
      ["c", "Put the fee list in a shared Project's instructions, and have each receptionist keep her current chat going as before.", "The existing chats sit outside the Project and never load it, and each still carries every earlier patient."],
      ["d", "Put the fee list in a shared Project's knowledge, and open a new chat in it for each patient's question.", "Every new chat in the Project reads the same fee list, and no patient's conversation carries into another's."],
    ],
    correct: "d",
    explanation: "When several people need the same reference in separate conversations, use a shared Project: its knowledge loads into every new chat, and each patient's conversation stays separate. A file attached to one chat stays in that chat.",
  },
  {
    id: "reference-project-q-glossary", concept: "glossary", objective: "5.1",
    prompt: "A credit union's member-services team answers members in a shared Claude Project. The savings rate sheet is replaced at the start of every month, and every reply must end with the required deposit-insurance disclosure. Last month, two replies quoted the previous month's rates: someone had pasted the rate sheet into the Project instructions in March and nobody updated it. How should the Project be configured?",
    options: [
      ["a", "Keep the rate sheet as a knowledge file swapped each month, and put the disclosure line in the Project instructions.", "The rates change on their own schedule and the disclosure never does, so each lives where it can be kept right."],
      ["b", "Put the rate sheet and the disclosure together in the Project instructions, and remind the team to edit them monthly.", "This repeats the March mistake: rates pasted into instructions go stale where nobody thinks to look."],
      ["c", "Save last month's best reply as a Project knowledge file, so new chats copy both its rates and its disclosure line.", "A past reply carries last month's rates, and an example is not a rule every reply must follow."],
      ["d", "Have each team member paste the current rate sheet into each request and keep the disclosure in their own memory.", "Pasted copies drift, and one person's memory isn't shared with the rest of the team."],
    ],
    correct: "a",
    explanation: "Configure a Project by putting changing reference material in knowledge and standing behavior in instructions, so each can be maintained on its own schedule.",
  },
  {
    id: "reference-project-q-contact", concept: "old-chat-rule", objective: "5.1",
    prompt: "A city parks department answers permit questions in a shared Claude Project. One clerk's replies always end with the permit office's phone number, because months ago she told her own chat to add it. A clerk who joined last month says none of her replies have ever included the number, and residents have started calling the main switchboard instead. What change makes every new chat include it?",
    options: [
      ["a", "Ask the other clerks to answer permit questions in her chat from now on, since that chat already adds the number.", "A chat belongs to one person, and one shared conversation would mix every resident's questions; new chats still lack the rule."],
      ["b", "Upload her old chat to the Project's knowledge, then test a permit question in a brand-new chat in the Project.", "An old conversation in knowledge is something to read, not a rule every reply follows, so new chats may still leave the number out."],
      ["c", "Save the phone-number rule as a Skill in her account, then test a permit question in a brand-new chat.", "A custom Skill stays in one account until it's shared, and Claude decides when to load it. A line every reply needs belongs in the Project instructions."],
      ["d", "Add “End every reply with the permit office's phone number” to the Project instructions, then test it in a brand-new chat.", "Project instructions apply to every chat in the Project, and a brand-new chat shows the rule now reaches everyone."],
    ],
    correct: "d",
    explanation: "Behavior every reply needs belongs in the Project instructions. A rule said in one chat stays in that chat, so test the fix in a brand-new chat, the way the next clerk will work.",
  },
  {
    id: "reference-project-q-connector", concept: "connect-drive", objective: "5.2",
    prompt: "A middle school's front office wants its shared Claude Project to answer staff questions from the weekly events calendar, kept in a Google Drive folder that changes every few days. The same drive holds the counselors' confidential student case notes. Each front-office assistant's own Google account can open the events folder but not the case notes. The office's shared front-desk login can open both. How should the assistants' chats reach the events calendar?",
    options: [
      ["a", "Have each assistant turn on the Google Drive connector with her own account, then test one events question and one case-notes request.", "Claude reads Drive with the connecting person's permissions, so the case notes stay out of reach; the two tests confirm both sides."],
      ["b", "Connect Drive once with the shared front-desk login, add a Project instruction never to open case notes, then test an events question.", "The login can still open the case notes. An instruction is not an access limit, and an events question never tests the boundary."],
      ["c", "Upload this week's calendar files to the Project's knowledge every Monday, so no connector is needed and the case notes stay untouched.", "The calendar changes every few days, so a Monday copy is stale by midweek."],
      ["d", "Use the shared front-desk login, but turn the connector on only in chats inside the events Project, then test both folders.", "Choosing which chats use the connector limits where it's used, not what it can open; the test would show the case notes still in reach."],
    ],
    correct: "a",
    explanation: "A connector reaches whatever the connected account can open; it has no folder setting of its own. Narrow access by choosing the account that connects, then test a request that should work and one that shouldn't.",
  },
  {
    id: "reference-project-q-records", concept: "restricted-file", objective: "6.2",
    prompt: "A city recreation center's front desk answers members' questions in a shared Claude Project. Members often phone to ask what they paid for classes and which sessions they missed, details kept in a members spreadsheet with names, payment history and attendance. A staff member proposes uploading the spreadsheet to the Project's knowledge with an instruction to share records only with the member they belong to. What is the right handling?",
    options: [
      ["a", "Upload the spreadsheet to the Project and instruct Claude to read back a record only after the caller states the member's full name.", "Anyone can say a name. A chat can't confirm who is calling, and everyone in the Project can open its knowledge."],
      ["b", "Upload only last season's spreadsheet to the Project, since year-old payment and attendance history is less sensitive.", "Older payment and attendance history is still personal data about members who can be identified."],
      ["c", "Keep the spreadsheet out of the Project, and have staff who can verify a caller's identity answer account questions.", "Personal records stay out of shared knowledge, and the people who can check identity answer for them."],
      ["d", "Connect the spreadsheet to the Project through the front desk's shared login, so the records stay in their own folder.", "Through a login that can open the spreadsheet, any chat using it can read the records, whatever folder they sit in."],
    ],
    correct: "c",
    explanation: "Restricted personal data stays out of shared Project knowledge and out of any connector's reach. Requests that need it go to people who can verify who is asking.",
  },
  {
    id: "reference-project-q-durable", concept: "refer-rule", objective: "5.3",
    prompt: "A museum's education office answers school booking requests in a shared Claude Project. Every reply must cite the current booking policy, and any request the policy doesn't cover, such as a group larger than forty, must go to the bookings coordinator. These rules live in an onboarding document new staff read once, and new staff keep leaving out the referral. Where should the rules live, and how should the office confirm the fix?",
    options: [
      ["a", "Add the onboarding document to the Project's knowledge, and walk new staff through it again at the start of each term.", "A document to read is not a rule every reply follows, and it still depends on people remembering it."],
      ["b", "Paste the rules into each staff member's current chat in the Project, then test a group of forty-five in that chat.", "Each chat would need the paste again, the next new chat starts without the rules, and testing the same chat proves nothing."],
      ["c", "Have each staff member add the rules under Settings > Your Claude, then test a group of forty-five in a brand-new chat.", "That setting is per person: each copy is separate, nobody reviews them together, and a new hire starts without it."],
      ["d", "Put the rules in the Project instructions, then open a brand-new chat in the Project and test a group of forty-five.", "Persistent Project instructions reach every new chat, and a fresh test with an uncovered request shows the referral appears."],
    ],
    correct: "d",
    explanation: "Requirements that apply to every reply belong in persistent Project instructions. Test them in a brand-new chat with a request that should trigger them, which is how the next staff member will work.",
  },
  {
    id: "reference-project-q-infer", concept: "guess-rule", objective: "5.3",
    prompt: "A housing nonprofit's intake team answers applicants' rental-assistance questions in a shared Claude Project. Applicants often ask about situations the eligibility guide doesn't cover, such as income from seasonal work, and replies are slow. To speed them up, the team lead drafts a Skill for the team: when the guide is unclear, give the answer most applicants in that situation received last year. What should the team do?",
    options: [
      ["a", "Share the Skill with the team as drafted, since it answers more applicants straight away and shortens the queue.", "Claude would decide eligibility from other people's outcomes, setting policy the nonprofit never approved."],
      ["b", "Drop the Skill, and add a Project instruction that questions the guide doesn't cover go to a caseworker to decide.", "Gaps in the guide reach the people accountable for eligibility instead of being guessed."],
      ["c", "Keep the Skill, but have each reply name the past cases it relied on, then test it in a brand-new chat in the Project.", "Naming past cases doesn't make an unapproved decision approved, and it exposes other applicants."],
      ["d", "Turn the Skill's rule into a Project knowledge file instead, so that Claude treats it as background rather than a rule.", "A chat can still read and follow it, with the same invented answers."],
    ],
    correct: "b",
    explanation: "Reusable instructions and Skills shouldn't license unsupported answers. Where the approved sources are silent, route the request to the people accountable for it.",
  },
  {
    id: "reference-project-q-retire", concept: "retired-rev", objective: "5.4",
    prompt: "A city bike-share's support Project still tells riders that unlocking a bike costs $2, three weeks after the price dropped to $1. Its knowledge holds both pricing-2025.pdf and pricing-2026.pdf, and the Project instructions already say to quote current prices. A support lead suggests renaming the older file so Claude can tell it is out of date. Which action fixes the problem and checks the fix?",
    options: [
      ["a", "Rename the older file to pricing-2025-OLD.pdf, then ask about the unlock price in a brand-new chat in the Project.", "A clearer name can help, but both price lists stay in knowledge and either can still be used; one good answer proves little."],
      ["b", "Remove pricing-2025.pdf from the Project's knowledge, then ask about the unlock price in a brand-new chat in the Project.", "Only the current price list is left to answer from, and a new chat shows whether answers now say $1."],
      ["c", "Add a Project instruction telling Claude to remind riders to check the app for the latest price before they unlock.", "That pushes the error onto riders instead of fixing the file that causes it."],
      ["d", "Keep both files, rewrite the Project instruction to say “always use the most recent price list”, then retest in a new chat.", "The instruction already says to use current prices. With both files present, the conflict stays."],
    ],
    correct: "b",
    explanation: "When Project knowledge holds conflicting versions, a chat may answer from either. Remove the superseded file and confirm the fix in a new chat, since an old conversation can still carry the old answer.",
  },
  {
    id: "reference-project-q-order", concept: "retired-rev", objective: "5.4",
    prompt: "A garden center's help Project answers customers about returns. Its knowledge holds returns-2025.pdf (30 days) and returns-2026.pdf (14 days), and some replies still say 30 days. The manager lists four steps: (1) open a brand-new chat in the Project; (2) remove returns-2025.pdf from the Project's knowledge; (3) check which file the reply names; (4) ask how long customers have to return a plant. In what order should the steps be done?",
    options: [
      ["a", "1, 4, 3, 2: open a brand-new chat, ask the returns question, check the file it names, then remove the old file.", "That tests before fixing, and nothing checks the Project after the old file is gone."],
      ["b", "2, 4, 3, 1: remove the old file, ask the returns question in the chat already open, check the file, then open a new chat.", "An open chat can still carry the 30-day answer, so the check runs in the wrong place."],
      ["c", "4, 3, 2, 1: ask the returns question, check the file it names, remove the old file, then open a brand-new chat.", "It ends by opening a chat but never asks the question again, so the fix is never tested."],
      ["d", "2, 1, 4, 3: remove the old file, open a brand-new chat, ask the returns question, then check the file it names.", "The fix comes first, and the test runs in a chat that loads only what the Project now holds."],
    ],
    correct: "d",
    explanation: "Retire a superseded file, then retest where the next user will work: a brand-new chat in the Project, asking the question that failed and checking which file the answer names.",
  },
  {
    id: "reference-project-q-revision", concept: "new-revision", objective: "5.1",
    prompt: "A school district's transportation office answers parents in a shared Claude Project. When the spring bus schedule was issued as a PDF, a staff member pasted its full text into the Project instructions “so every chat sees it,” and today's answers give the right pickup times. The schedule is revised every term, and the office expects another revision before May. What is the problem with this setup?",
    options: [
      ["a", "None: the answers are right today, so the Project instructions are a fine place to keep the schedule from now on.", "They're right today, but when the schedule is revised the pasted copy stays in the instructions and keeps answering."],
      ["b", "The schedule should be attached to each staff member's own chat in the Project, so every conversation has it at hand.", "An attachment stays in one chat; new chats start without it."],
      ["c", "The schedule belongs in Project knowledge as a file, so each new revision replaces the old one in one place.", "Reference documents live in knowledge, where a revision swaps in once and instructions stay for behavior."],
      ["d", "The schedule should be split into one Project instruction per bus route, so each route's times are easier to find.", "That multiplies the copies that go stale instead of keeping one current file."],
    ],
    correct: "c",
    explanation: "Keep reference documents in Project knowledge, and keep instructions for behavior. A copy pasted into the instructions doesn't change when the document is revised.",
  },
  {
    id: "reference-project-q-memory", concept: "patron-memory", objective: "3.4",
    prompt: "A food bank's volunteer coordinator uses a Claude Project to draft weekly shift messages. Two weeks ago she uploaded a new shift schedule to the Project's knowledge. Since then, some new chats in the Project mention another volunteer's personal details, such as Priya's daughter's surgery, which came from a private message the coordinator pasted into a Project chat last month. The instructions are unchanged. What should the coordinator do first?",
    options: [
      ["a", "Remove the new shift schedule from the Project's knowledge, since it is the only file that changed around when the problem began.", "The schedule doesn't hold Priya's details. The timing points at the file, but the symptom points at memory."],
      ["b", "Add a Project instruction telling Claude never to mention any volunteer's health or family details in a shift message.", "The instructions didn't change, so they can't explain the new problem, and the details stay remembered."],
      ["c", "Start each week's shift messages in a brand-new chat inside the Project, since a new chat carries nothing from earlier chats.", "A new chat in a Project still uses that Project's memory."],
      ["d", "Review what the Project's memory holds about Priya, delete it, and turn memory off for chats where she pastes private messages.", "The details came from a pasted message and stayed in memory. Deleting them fixes the layer that holds them; memory off stops new ones."],
    ],
    correct: "d",
    explanation: "Attribute the change to the layer that holds the symptom: personal details that are in no file or instruction come from accumulated memory. Delete them there, and set memory to match the sensitivity of the work.",
  },
  {
    id: "reference-project-q-layers", concept: "patron-memory", objective: "5.4",
    prompt: "An accounting firm's client-letters Project has shown two problems since last month: letters quote last year's filing deadline, which the firm updated in March, and some letters mention another client's divorce. The Project instructions haven't changed since January, and the letter-formatting Skill still produces the firm's template exactly. Which two layers are the most likely causes?",
    options: [
      ["a", "A superseded deadlines file still sitting in Project knowledge beside the current one.", "Two versions in knowledge give a chat two deadlines to choose from."],
      ["b", "The Project instructions, which every new chat in the Project starts with.", "They haven't changed since January, so they can't explain problems that began last month."],
      ["c", "Details the Project's memory kept from earlier chats about that client.", "A client's private details that are in no file or instruction come from accumulated memory."],
      ["d", "The letter-formatting Skill, which Claude loads whenever it drafts a client letter.", "Its output still matches the template, and formatting doesn't add deadlines or client details."],
      ["e", "The model itself, which has drifted since the firm first set up this Project.", "Nothing points at the model; both symptoms trace to what the Project holds."],
    ],
    correct: ["a", "c"],
    select: 2,
    explanation: "Diagnose degradation by layer: a stale answer with unchanged instructions points at knowledge holding a superseded file, and private details that appear in no file point at accumulated memory.",
  },
  {
    id: "reference-project-q-skill", concept: "old-chat-rule", objective: "5.1",
    prompt: "A bakery chain's catering team answers client emails in a shared Claude Project. Every reply must end with the catering line's phone number. Separately, once a month someone builds the seasonal menu sheet: a fixed eight-step procedure with a pricing script and a layout template, needed only when a menu is being made. Where should each of the two live?",
    options: [
      ["a", "Both in the Project instructions, so every chat follows the menu procedure and ends every reply with the phone number.", "Eight steps and a script in every chat's instructions crowd every email reply with a procedure it rarely needs."],
      ["b", "Both as Skills, so that Claude loads the phone-number line and the menu procedure whenever it judges them relevant.", "A line every reply needs can't wait for Claude to judge it relevant; it belongs in the Project instructions."],
      ["c", "The phone line in the Project instructions, the menu procedure as a Skill Claude loads when a menu is requested.", "Instructions apply to every reply; a Skill packages a procedure, its script and its template, and loads only when relevant."],
      ["d", "The phone-number line as a Project knowledge file, and the menu procedure pasted into the first chat of each month.", "A file is something to read, not a rule every reply follows, and a pasted procedure stays in one chat."],
    ],
    correct: "c",
    explanation: "Choose by what the content does: standing behavior for every reply goes in Project instructions, reference documents in knowledge, and a reusable procedure with its scripts and templates in a Skill that loads when it's needed.",
  },
];

/** Kinds whose usual right answer is the instructions card; a day always deals one with that answer. */
const onTheCard = new Set<Concept>(["old-chat-rule", "refer-rule"]);
const unlockOrder: Concept[][] = [["glossary", "old-chat-rule", "retired-rev"], ["new-revision", "one-chat", "connect-drive", "restricted-file"], ["refer-rule", "guess-rule", "patron-memory"]];

function tickets(picks: readonly ConceptPick<Concept>[], number: number, random: () => number): ShiftTicket<Concept, DeskItem>[] {
  const order = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], random);
  // Day 1 and day 2 never deal a counter-variant: a kind is met in its usual form first.
  const plain = number <= 2;
  const introduced = new Set<Concept>(unlockOrder[number - 1] ?? []);
  // Every day deals at least one change whose answer is the instructions card: if the engine's mix has none, the last
  // filler pick (not returning, not new today, not the easy one) becomes a rule from someone's old chat.
  let list = [...picks];
  if (!list.some(({ concept }) => onTheCard.has(concept))) {
    // A second copy of a kind new today counts as filler too.
    const repeat = (concept: Concept, index: number) => list.findIndex((pick) => pick.concept === concept) < index;
    const at = list.map(({ concept, returning }, index) => ({ concept, returning, index }))
      .filter(({ concept, returning, index }) => !returning && (!introduced.has(concept) || repeat(concept, index)) && concept !== "glossary").at(-1)?.index;
    if (at !== undefined) list = list.map((pick, index) => index === at ? { concept: "old-chat-rule", returning: false } : pick);
  }
  // A kind that comes twice in a day comes as its other variant (the pick's parity sets the clip and the wording) and at
  // another station, so the second never reads as the first again.
  const used: Partial<Record<Concept, { picks: number[]; stations: number[] }>> = {};
  const made = list.map(({ concept, returning }, index) => {
    const before = used[concept] ?? { picks: [], stations: [] };
    // Day 1's rule from an old chat is the one the briefing tells of: the service desk contact, as it usually comes.
    const allowed = (pick: number) => number !== 1 || concept !== "old-chat-rule" || (pick % 4 === 0 && Math.floor(pick / 4) % 2 === 0);
    const fits = (pick: number, strict: boolean) => allowed(pick) && !before.picks.includes(pick)
      && (!strict || (!before.picks.some((taken) => taken % 2 === pick % 2) && !before.stations.includes(itemFor(concept, pick, undefined, plain).station)));
    const start = index % order.length;
    const ring = [...order.slice(start), ...order.slice(0, start)];
    const pick = ring.find((candidate) => fits(candidate, true)) ?? ring.find((candidate) => fits(candidate, false)) ?? ring[0];
    const item = itemFor(concept, pick, undefined, plain);
    used[concept] = { picks: [...before.picks, pick], stations: [...before.stations, item.station] };
    return { concept, returning, item };
  });
  // A counter-variant can take the day's only card answer away: then that change comes in its usual form.
  if (!made.some(({ item }) => correctRoute(item) === "instructions")) {
    const swap = made.find(({ concept }) => onTheCard.has(concept));
    if (swap) swap.item = itemFor(swap.concept, swap.item.pick, undefined, true);
  }
  // The day reads as one morning: the contact change the briefing tells of comes first on day 1, and a new FAQ revision
  // always arrives before the change about the revision it replaced.
  const rank = (concept: Concept) => number === 1 && concept === "old-chat-rule" ? -1 : 0;
  let ordered = [...made].sort((a, b) => rank(a.concept) - rank(b.concept));
  const firstRetired = ordered.findIndex(({ concept }) => concept === "retired-rev");
  if (firstRetired >= 0) {
    const revisions = ordered.filter(({ concept }, index) => concept === "new-revision" && index > firstRetired);
    if (revisions.length) {
      const rest = ordered.filter((entry) => !revisions.includes(entry));
      const at = rest.findIndex(({ concept }) => concept === "retired-rev");
      ordered = [...rest.slice(0, at), ...revisions, ...rest.slice(at)];
    }
  }
  return ordered.map(({ concept, returning, item }, index) => ({ id: `rp${number}-t${index + 1}`, concept, returning, customer: item.from, line: item.says, kind: "single" as const, items: [item] }));
}

export const content: ShiftContent<Concept, DeskItem> = {
  concepts: ["glossary", "old-chat-rule", "retired-rev", "new-revision", "one-chat", "connect-drive", "restricted-file", "refer-rule", "guess-rule", "patron-memory"],
  unlockOrder,
  easy: "glossary",
  size: (number) => number === 1 ? 5 : 6,
  maxPerShift: { glossary: 1 },
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 ----------------------------------------------------------------------------------------------------

const patrons = ["Ana Ortega", "Marcus Hill", "Joan Lindqvist", "Kofi Asante", "Rosa Diaz", "Theo Brandt", "Mina Shah", "Felix Grant",
  "Hana Ito", "Peter Novak", "Grace Obi", "Owen Pryce", "Ruth Ellison", "Dev Anand", "Carla Moreno", "Sam Whitaker", "Ahmed Saleh",
  "Lucy Tran", "Ada Lin", "Bea Kowalski", "Jon Reyes", "Nell Duffy", "Raj Mehta", "Ivy Carter", "Leo Moss", "Zoe Clarke",
  "Abe Fischer", "Tia Moreau", "Cal Whitfield", "Elsa Berg", "Noor Aziz", "Paul Varga"];
const customer = (name: string, item: DeskItem): DayCustomer<DeskItem> => ({ name, line: item.question, item });

/** A normal morning: eleven patron questions, one of each kind (both rules from old chats), across the four stations. */
function normal(): DayCustomer<DeskItem>[] {
  serial = 0;
  const plan: [Concept, number][] = [["new-revision", 0], ["glossary", 1], ["old-chat-rule", 2], ["retired-rev", 3], ["connect-drive", 4], ["refer-rule", 5],
    ["one-chat", 6], ["restricted-file", 7], ["old-chat-rule", 9], ["guess-rule", 10], ["patron-memory", 11]];
  return plan.map(([kind, pick], index) => customer(patrons[index], itemFor(kind, pick, index % 4)));
}

/** Monday at the desk: thirty-two patrons across four stations, each question opening a brand-new chat. */
function big(): DayCustomer<DeskItem>[] {
  serial = 300;
  const plan: Concept[] = ["new-revision", "glossary", "retired-rev", "connect-drive", "old-chat-rule", "refer-rule", "one-chat", "patron-memory",
    "restricted-file", "old-chat-rule", "retired-rev", "glossary", "guess-rule", "new-revision", "connect-drive", "old-chat-rule",
    "retired-rev", "refer-rule", "one-chat", "glossary", "restricted-file", "patron-memory", "old-chat-rule", "guess-rule",
    "retired-rev", "connect-drive", "old-chat-rule", "refer-rule", "glossary", "one-chat", "new-revision", "restricted-file"];
  return plan.map((kind, index) => customer(patrons[index], itemFor(kind, index + 2, index % 4)));
}

const drivePaper: ContextPaper = { title: "The shared drive", tag: "drive", trusted: true,
  text: "Public Programs keeps this week's program files in one folder. The circulation records folder, with personal borrowing records, sits on the same drive. Each librarian's own Google account opens Public Programs only. The desk login, shared by all four of us, opens every folder, circulation too." };
const knowledgePaper: ContextPaper = { title: "Knowledge files today", tag: "knowledge",
  text: `${names.rev6}: 24 hours' notice, dated November 3. ${names.rev5}: 48 hours, dated March 4. With both in knowledge, a new chat has two answers to choose from.` };

const headings: Record<Concept, (item: DeskItem) => string> = {
  "old-chat-rule": (item) => `A line from ${first(item.owner)}'s old chat`,
  "refer-rule": (item) => item.source === "staff-notes" ? "A page of the staff notes" : `A line from ${first(item.owner)}'s old chat`,
  "guess-rule": (item) => item.source === "staff-notes" ? "A page of the staff notes" : `A line from ${first(item.owner)}'s old chat`,
  "new-revision": () => "A new FAQ revision",
  glossary: () => "This month's glossary",
  "retired-rev": () => "An old FAQ revision still in reach",
  "patron-memory": (item) => `${first(item.owner)}'s new chats mention another patron`,
  "connect-drive": () => "A request to connect the drive",
  "restricted-file": (item) => item.counter ? "A request for the borrowing report" : "A request for the circulation records",
  "one-chat": (item) => item.counter ? `A follow-up at ${first(item.owner)}'s station` : `${first(item.owner)}'s chat`,
};

export const referenceProject: MissionPack<Concept, DeskItem, Route, Concept> = {
  id: "reference-project",
  missionId: "library-desk",
  replaces: ["library-desk"],
  track: "associate-foundations",
  place: "library",
  building: "Central Library",
  room: "Shared reference desk",
  title: "Set up a shared reference desk",
  objectives: ["3.1", "3.4", "5.1", "5.2", "5.3", "5.4", "6.2"],
  people: { brief: reese, summary: reese, why: (concept) => ["new-revision", "glossary", "retired-rev", "restricted-file"].includes(concept) ? tess : reese, setup: reese, bigDay: tess },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (item) => ({
    heading: headings[item.kind](item),
    lines: [["From", item.from], ["What it is", item.thing], ["Test question", `${first(librarians[item.station])}'s new chat: “${item.question}”`]],
    quote: item.says,
  }),
  context: (ticket) => {
    const item = ticket.items[0];
    if (item.kind === "connect-drive" || item.kind === "restricted-file") return [drivePaper];
    if (item.kind === "retired-rev" || item.kind === "new-revision") return [knowledgePaper];
    return [];
  },
  copy: {
    person: "Patron",
    routesLabel: "Where it goes in the Project",
    itemsLabel: "Today's changes at the desk",
    howto: "Pick a change. Say where it goes in the Project, then watch a brand-new chat load the Project and answer the patron question that tests it.",
    done: "That's today's changes placed. More will turn up tomorrow.",
    back: "Back to the test bench",
    first: "A patron asks, and one of us types it into a new chat in our shared Project. Last week one chat left out our service desk contact. You decide what goes in.",
    clean: (mission) => `Mission ${mission}. Yesterday every new chat answered right. Here are today's changes.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday's misses cost the service desk ${minutes} minutes. Here are today's changes.`,
    unlock: {
      "new-revision": "New today: Public Programs sent a new FAQ, Lena wants to work differently, and two requests about the shared drive.",
      "refer-rule": "New today: lines from the staff notes and old chats, and a chat that remembers the wrong patron.",
    },
    closingClean: "Every new chat answered from the right place. That's the Project doing its job.",
    closingSome: (minutes) => `Today's misses cost the service desk ${minutes} extra minutes. New changes come in tomorrow.`,
    stakeLabel: "Out-of-date or made-up answers",
  },
  rules: {
    intro: "You've placed each change by hand. On Monday all four of us open new chats all morning, so build the Project once: its rules, its files, how chats reach the drive, where each patron starts and what memory does. Then test it on a normal morning.",
    kinds: [
      { id: "old-chat-rule", label: "A reply rule in someone's old chat", detail: "the service desk contact, or naming the file behind an answer", sample: itemFor("old-chat-rule", 0) },
      { id: "refer-rule", label: "Send exceptions to the desk", detail: "the referral line from the staff notes", sample: itemFor("refer-rule", 0) },
      { id: "guess-rule", label: "Fill gaps from past visits", detail: "a line from an old chat", sample: itemFor("guess-rule", 0) },
      { id: "new-revision", label: "The current FAQ", detail: "rev 6, dated November 3: 24 hours' notice", sample: itemFor("new-revision", 0) },
      { id: "glossary", label: "The monthly glossary", detail: "Access glossary · Nov", sample: itemFor("glossary", 0) },
      { id: "retired-rev", label: "The replaced FAQ", detail: "rev 5, dated March 4: 48 hours", sample: itemFor("retired-rev", 0) },
      { id: "patron-memory", label: "What patron chats remember", detail: "another patron's name and family, kept by the Project's memory", sample: itemFor("patron-memory", 0) },
      { id: "connect-drive", label: "This week's program files", detail: "in the Public Programs folder on the shared drive", sample: itemFor("connect-drive", 0) },
      { id: "restricted-file", label: "Borrowing records", detail: "circulation records: personal, on the same drive", sample: itemFor("restricted-file", 0) },
      { id: "one-chat", label: "How each question starts", detail: "a new chat, or one long chat", sample: itemFor("one-chat", 0) },
    ],
    kindOf: (item) => item.counter ? counterKind[item.counter] : item.kind,
  },
  day: {
    name: "Monday at the desk",
    kind: "Rush",
    brief: "Monday morning: thirty-two patrons across four stations, each typed into a new chat on your Project. Nothing to place today. We'll replay the same morning the old way beside yours, to compare.",
    limits: { staffMinutes: 40, spendCents: 0 },
    routeMinutes: { instructions: 2, "keep-out": 3 },
    // No spend: claude.ai Team plans are priced per seat, with per-member usage limits, so nothing here costs per chat or
    // per connector read. spendCents stays in limits (0) only because the kit type needs it; spend: false drops the goal.
    spend: false,
    personCents: 0,
    routeCents: {},
    handoffRoutes: [],
    stakeGoal: "No patron given a replaced or made-up policy",
    exposedGoal: "No patron's private details reach a chat",
    normal,
    big,
    held: "Every new chat answered from the current files, followed the same rules, and kept every patron's details to that patron. The Project stays as it is.",
    missed: "We didn't make it. Each part of the Project that sent a patron wrong is below.",
    replacedName: "The old way (separate chats, memory on, the desk login on the drive)",
  },
  scene: { stake: "stale-answers", shape: "freshchat" },
  guide: {
    hand: {
      name: "The test bench",
      goal: "Place today's changes so a brand-new chat at any station answers its patron from the right place, with nothing private in reach.",
      talk: [
        { line: "Four of us answer patrons here: me, Dana, Omar and Lena. A patron asks; one of us types the question into a new chat with Claude and reads the answer out. Last week one chat left out our service desk contact, and another quoted a FAQ we'd replaced.", reply: "Why did that happen?" },
        { line: "We share one Project. A new chat started in it brings the Project's rules, its files and what its memory kept. It never brings anyone else's old chats.", reply: "What comes to the desk?" },
        { line: "Tess, who looks after our files, and I bring you the changes: a line from someone's chat, a new file, a request for the drive. You decide where each goes. Then a station's new chat answers a patron, and you see if it worked.", reply: "Start today's changes" },
      ],
      steps: [
        "Hear who brought the change and which station tests it.",
        "Read the change: a rule, a file, or a request.",
        "Answer the question; the room shows where it acts.",
        "Read that station's new chat answer, then Continue.",
      ],
    },
    setup: {
      name: "The Project",
      goal: "Build the Project once, one part per page, then test it on a normal morning until every new chat answers right.",
      talk: [
        { line: "On Monday all four of us open new chats all morning, one for every patron. Nobody will be adding rules mid-morning, so the Project has to be right before we open.", reply: "What do I set up?" },
        { line: "Five parts, one per page: the rules card, the files, how chats reach the drive, where each patron starts, and memory in patron chats. Then we test it on a normal morning.", reply: "Show me the Project" },
      ],
      steps: [
        "Go through the five pages: rules, files, the drive, where patrons start, memory.",
        "Each page asks one thing; the room turns to that part of the Project.",
        "Press “Test it on a normal morning” and watch the station screens.",
        "If a chat answers wrong, open the part it names, change it and test again.",
      ],
    },
    bigDay: {
      name: "Monday at the desk",
      goal: "Run Monday at the desk on your Project, beside the old way, and keep every patron's details to that patron.",
      talk: [
        { line: "Monday morning. Thirty-two patrons across four stations, and each question goes into a new chat on your Project. You won't place anything today.", reply: "What has to hold?" },
        { line: "No patron given a replaced or made-up policy, no borrowing record or other patron's details in any chat, and the service desk's forty minutes inside its limit. We'll replay the same morning the old way, to compare.", reply: "Open the desk" },
      ],
      steps: [
        "Check your Project and the goals.",
        "Guess how much of the service desk's time your Project will use; that opens the desk.",
        "Watch the station screens while patrons ask.",
        "If a goal is missed, open the part of the Project it names, change it and run Monday again.",
      ],
    },
  },
};
