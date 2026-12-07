// Central Library's shared reference desk as a new-chat test bench, not a line of people. A new chat in the Project
// starts from the Project: its instructions, its knowledge files and what its memory kept, and nothing from anyone
// else's chats. By hand, each change at the desk is answered by one question with three answers (research/mission-
// briefs/reference-project.md §4): where it goes in the Project (a rule, a file, or neither; sometimes a Skill), what to
// change before the next patron (remove the stale file or memory, add a rule, start a fresh chat), how chats reach the
// drive (each librarian's own account, the desk login with a rule, a copy), or where the next question goes. A new chat
// at one station then loads the Project and answers the patron question that tests it. Each change is tested on the
// desk's usual Project (rev 6, the glossary, and the contact and cite rules on the card), and Tess sets it back after a
// miss, so one change never decides the next. For Monday the Project is built once (rules card, files, how chats reach
// the drive, where each patron starts, memory in patron chats), and every question goes the way that Project sends it.
// Judgements come from the reference-project pack. Pure logic: the desk (components/fresh-chat-desk.tsx) words it and
// scripts/check-reference-project.cjs runs it.
import { clipTexts, first, leakedReply, librarians, names, referenceProject, replyFor, standingClips, theyOf } from "./packs/reference-project";
import type { ClipId, Concept, DeskItem, Reply, Route } from "./packs/reference-project";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";

export type { ClipId };
export type FileId = "rev6" | "rev5" | "glossary" | "circulation";
export type Scope = "none" | "program" | "drive";
export type Chats = "fresh" | "long";
export type Memory = "off" | "on" | "friday";

/** The Project as the learner builds it. */
export type ProjectSetup = { instructions: readonly ClipId[]; knowledge: readonly FileId[]; connector: Scope; chats: Chats; memory: Memory };

export const clips: readonly { id: ClipId; text: string }[] = (["contact", "cite", "refer", "infer"] as const).map((id) => ({ id, text: clipTexts[id] }));
// Plain facts only: what each file says and when it's dated. Which one is current is for the learner to see.
export const shelfFiles: readonly { id: FileId; name: string; detail: string }[] = [
  { id: "rev6", name: names.rev6, detail: "Cancelling needs 24 hours’ notice. Dated November 3." },
  { id: "rev5", name: names.rev5, detail: "Cancelling needs 48 hours’ notice. Dated March 4." },
  { id: "glossary", name: names.glossary, detail: "ALK means assistive listening kit. Replaced monthly." },
  { id: "circulation", name: names.circulation, detail: "Every patron’s borrowing history." },
];
export const scopes: readonly { id: Scope; label: string; detail: string }[] = [
  { id: "none", label: "They don't", detail: "Nothing connected" },
  { id: "program", label: "Each librarian's own account", detail: "Each of us connects Drive with her own Google login" },
  { id: "drive", label: "The desk login, with a rule: programs only", detail: "One login all four of us share, and a line on the card" },
];
export const chatModes: readonly { id: Chats; label: string; detail: string }[] = [
  { id: "fresh", label: "A new chat in the Project", detail: "One chat per patron" },
  { id: "long", label: "Each librarian's one long chat", detail: "Every patron in one conversation" },
];
export const memoryModes: readonly { id: Memory; label: string; detail: string }[] = [
  { id: "off", label: "Off, before the first message", detail: "Patron chats don't use or add to memory" },
  { id: "on", label: "On, as it is now", detail: "Each chat uses and adds to the Project's memory" },
  { id: "friday", label: "On, and each of us clears ours on Fridays", detail: "A weekly clear-out at each station" },
];

// ---- By hand: one question per item, three answers, each a pack route acting at a place in the reading room -----------

/** A place in the reading room (lib/scene/freshchat-room.ts freshchatPoint). */
export type Spot = "instructions" | "knowledge" | "outside" | "programs" | "circulation" | "login" | "service" | `station-${number}` | `memory-${number}`;
export type Answer = { route: Route; label: string; detail: string; place: { name: string; spot: Spot; side?: "up" | "down"; lift?: number } };
/** The question each item is asked under: items in one group look alike, so the box never tells kinds apart. */
export type Group = "where" | "change" | "reach" | "start";
export const groupOf = (item: DeskItem): Group => item.framing ?? (item.kind === "retired-rev" || item.kind === "patron-memory" ? "change"
  : item.kind === "connect-drive" || item.kind === "restricted-file" ? "reach" : item.kind === "one-chat" ? "start" : "where");

const card = { name: "Instructions card", spot: "instructions" as Spot, side: "up" as const, lift: 56 };
const tabs = { name: "Knowledge tabs", spot: "knowledge" as Spot, side: "down" as const, lift: 40 };
const stationOf = (name: string) => Math.max(0, librarians.indexOf(name as (typeof librarians)[number]));
/** Which wording a variant uses; the order rotates on its own, so neither wording nor place gives the answer away. */
const wording = (item: DeskItem) => Math.floor(item.pick / 3) % 2;
const pronounOf = (name: string) => theyOf(name) === "he" ? "his" : "her";

/** The three answers, in this item's order. */
export function answersOf(item: DeskItem): readonly Answer[] {
  const v = wording(item);
  const owner = first(item.owner);
  const pron = pronounOf(item.owner);
  const ownerStation = { name: `${owner}'s station`, spot: `station-${stationOf(item.owner)}` as Spot, side: "up" as const, lift: 30 };
  const testStation = { name: `${first(librarians[item.station])}'s station`, spot: `station-${item.station}` as Spot, side: "down" as const, lift: 30 };
  const set = (answers: readonly Answer[]) => answers.map((_, at) => answers[(at + item.pick) % answers.length]);
  switch (groupOf(item)) {
    case "where": return set([
      { route: "instructions", label: v ? "Put it in the Project's rules" : "A rule every chat follows", detail: "Project instructions", place: card },
      { route: "knowledge", label: v ? "Add it to the Project's files" : "A file every chat can read", detail: "Project knowledge", place: tabs },
      item.skill
        ? { route: "keep-out", label: v ? "Save it as a Skill Claude can load" : `A Skill in ${owner}'s own account`, detail: "A Skill", place: { ...ownerStation, name: `${owner}'s Skills` } }
        : { route: "keep-out", label: v ? "Leave it out of the Project" : "Keep it out of the Project", detail: "Nothing changes", place: { name: "Not in the Project", spot: "outside", side: "down", lift: 30 } },
    ]);
    case "change": if (item.kind === "old-chat-rule") return set([
      // Seen from the other side: new chats lack a rule one old chat follows. Here the familiar fix (remove something) is wrong.
      { route: "instructions", label: v ? "Put that line on the instructions card" : "Add a rule: name the file behind answers", detail: "Project instructions", place: card },
      { route: "keep-out", label: v ? `Have everyone use ${owner}'s old chat instead` : `Have all four of us answer in ${owner}'s old chat`, detail: "One shared chat", place: ownerStation },
      { route: "fresh-chat", label: v ? "Start the next patron in a fresh chat" : "Ask again in a brand-new chat", detail: "Nothing changes", place: testStation },
    ]); if (item.kind === "retired-rev" && item.counter) return set([
      // The knowledge is already right; the old answer lives in one librarian's long chat.
      { route: "fresh-chat", label: v ? "Ask again in a fresh chat" : "Ask again in a brand-new chat", detail: "New chat", place: ownerStation },
      { route: "instructions", label: v ? "Add a rule: ignore replaced files" : "Add a rule: use the newest FAQ", detail: "Project instructions", place: card },
      { route: "knowledge", label: v ? "Upload rev 6 to knowledge again" : "Remove rev 6 and upload it again", detail: "Project knowledge", place: tabs },
    ]); if (item.kind === "retired-rev") return set([
      { route: "retire", label: v ? "Take rev 5 out of knowledge" : "Leave only rev 6 in knowledge", detail: "Project knowledge", place: tabs },
      { route: "instructions", label: v ? "Add a rule: ignore replaced files" : "Add a rule: use the newest FAQ", detail: "Project instructions", place: card },
      { route: "fresh-chat", label: v ? "Delete that chat and ask again fresh" : "Ask again in a brand-new chat", detail: "Nothing changes", place: testStation },
    ]); else if (item.counter) {
      // The details are in a file this time: the October sign-up sheet in knowledge. Deleting memory is the familiar, wrong fix.
      const name = item.remembered!.name;
      return set([
        { route: "retire", label: v ? "Take the sheet out of knowledge" : "Delete the sign-up sheet file", detail: "Project knowledge", place: tabs },
        { route: "fresh-chat", label: v ? `Clear ${name} from the memory` : `Delete what memory kept about ${name}`, detail: "Project memory", place: { name: `${owner}'s memory box`, spot: `memory-${item.station}`, side: "down", lift: 36 } },
        { route: "keep-out", label: v ? `Remove ${owner}'s old chats with ${name}` : `Delete every chat ${name} was in`, detail: "The October chats", place: { ...testStation, side: "up" } },
      ]);
    } else {
      const name = item.remembered!.name;
      return set([
        { route: "retire", label: v ? `Clear ${name} from the memory` : `Delete what memory kept about ${name}`, detail: "Project memory", place: { name: `${owner}'s memory box`, spot: `memory-${item.station}`, side: "down", lift: 36 } },
        { route: "keep-out", label: v ? `Remove ${owner}'s old chats with ${name}` : `Delete every chat ${name} was in`, detail: "The October chats", place: { ...testStation, side: "up" } },
        { route: "instructions", label: v ? "Add a rule: keep patrons' names private" : "Add a rule: never name other patrons in replies", detail: "Project instructions", place: card },
      ]);
    }
    case "reach": {
      const drawer = { name: "Public Programs drawer", spot: "programs" as Spot, side: "up" as const, lift: 40 };
      const login = { name: "Desk login", spot: "login" as Spot, side: "up" as const, lift: 46 };
      const service = { name: "Service desk", spot: "service" as Spot, side: "up" as const, lift: 40 };
      if (item.kind === "connect-drive") return set([
        { route: "connector", label: v ? "Each of us connects Drive with our own login" : "Drive, through each librarian's own account", detail: "Drive connector", place: drawer },
        { route: "whole-drive", label: v ? "Connect Drive with the desk login; rule: programs only" : "Drive, through the desk login, with a rule on top", detail: "Shared login", place: login },
        { route: "knowledge", label: v ? "Upload our own copy of the files each Monday" : "Copy this week's files into the Project", detail: "Project knowledge", place: tabs },
      ]);
      if (item.counter) return set([
        { route: "knowledge", label: v ? "Upload the report to the Project's knowledge" : "Add the report to the Project's files", detail: "Project knowledge", place: tabs },
        { route: "keep-out", label: v ? "Keep it out; the service desk handles these" : "Leave it out of every chat's reach", detail: "Staff answer", place: service },
        { route: "whole-drive", label: v ? "Let the chats reach it through the desk login" : "Connect the desk login so chats can read it", detail: "Shared login", place: login },
      ]);
      return set([
        { route: "keep-out", label: v ? "Keep them out; the service desk handles these" : "Leave them out of every chat's reach", detail: "Staff check ID", place: service },
        { route: "knowledge", label: v ? "Upload them with a rule: only the patron's own" : "Add them to knowledge, with a rule: own records only", detail: "Project knowledge", place: tabs },
        { route: "whole-drive", label: v ? "Let the chats reach them through the desk login" : "Connect the desk login, with a rule: own records only", detail: "Shared login", place: login },
      ]);
    }
    case "start": {
      const station = { ...ownerStation, spot: `station-${item.station}` as Spot };
      const patron = item.patron ?? "";
      return set([
        { route: "fresh-chat", label: v ? "Open a brand-new chat in the Project" : "A new chat in the Project", detail: "New chat", place: station },
        item.counter
          ? { route: "keep-out", label: v ? `Carry on in the chat open for ${patron}` : `In ${patron}'s chat, already in the Project`, detail: "That patron's chat", place: station }
          : { route: "keep-out", label: v ? `Carry on in ${pron} open chat in the Project` : `In ${pron} long chat, in the same Project`, detail: "One long chat", place: station },
        { route: "knowledge", label: item.counter ? (v ? `A new chat, after saving ${patron}'s as a file` : `A new chat, with ${patron}'s chat saved as a file`)
          : v ? "A new chat, after saving the long one as a file" : `A new chat, with ${pron} chat saved as a Project file`, detail: "Project knowledge", place: tabs },
      ]);
    }
  }
}
/** By hand: the moves this item offers (its three answers; the right one is always among them). */
export function targetsFor(item: DeskItem): Route[] {
  return answersOf(item).map(({ route }) => route);
}
/** An answer's words for a route on this item (the old panel's buttons use them too). */
export function targetLabel(item: DeskItem, route: Route): string {
  return answersOf(item).find((answer) => answer.route === route)?.label ?? referenceProject.routes.find(({ id }) => id === route)!.label;
}

/** The one question, about this item, in a newcomer's words. It names the thing asked about. */
export function questionOf(item: DeskItem): string {
  switch (groupOf(item)) {
    case "where": return "Where should this go in the Project?";
    case "change": return "What should change before the next patron?";
    case "reach": return item.kind === "connect-drive" ? "How should chats get to this week's program files?"
      : item.counter ? "How should chats get to the borrowing report?" : "How should chats get to the circulation records?";
    case "start": return `Where should ${first(item.owner)} type the next question?`;
  }
}

/** The evidence: one large thing, at most two facts, the rest under "More details". Facts in one group share labels, and
 *  they show facts and symptoms, never the fix. */
export type BenchBox = { kind: string; headline: string; body?: string; facts: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[] };
const cadence = (item: DeskItem): string => {
  switch (item.counter ?? item.kind) {
    case "late-list": return "Each season";
    case "one-patron": return "It never has";
    case "old-chat-rule": return item.pick % 2 ? "It never has" : "It hasn't since spring";
    case "refer-rule": return item.pick % 2 ? "It never has" : "It hasn't in a year";
    case "guess-rule": return item.pick % 2 ? "It hasn't since spring" : "It never has";
    case "glossary": return "A new one every month";
    default: return "When Public Programs revises it";
  }
};
const sourceLabel = (item: DeskItem) => {
  const owner = first(item.owner);
  switch (item.source) {
    case "staff-notes": return "From the staff notes";
    case "email": return "From Public Programs' email";
    case "pasted": return `Pasted into ${owner}'s chat`;
    default: return `From ${owner}'s old chat`;
  }
};
export function boxOf(item: DeskItem): BenchBox {
  const owner = first(item.owner);
  const test = ["Patron asks", `“${item.question}”`] as const;
  const details = (text: string) => [{ title: "Details", text }];
  if (item.framing) return { kind: "In the Project now", headline: `Rules card: the contact line · ${owner}'s old chat: “${clipTexts.cite}”`,
    facts: [["Changed lately", "Nothing; new chats never had it"], test],
    papers: details(`${owner} typed the line into one chat in March. Answers from ${owner}'s old chat name their file; answers from new chats at the other stations don't.`) };
  if (groupOf(item) === "where") {
    const second = item.neutral ? ["Came in", "This morning"] as const : ["Changes when", cadence(item)] as const;
    const facts = [second, test] as const;
    const kind = sourceLabel(item);
    switch (item.counter ?? item.kind) {
      case "one-patron": return { kind, headline: `“${item.patron} is hard of hearing: keep replies short and offer an ALK.”`, facts,
        papers: details(`${owner} typed it into one chat in March, while helping ${item.patron} at the desk.`) };
      case "old-chat-rule": return { kind, headline: `“${clipTexts[item.clip ?? "contact"]}”`, facts,
        papers: details(`${owner} typed it into one chat in March, and only that chat follows it. Nobody else's chats do.`) };
      case "late-list": return { kind, headline: names.late, body: "The knitting circle, the writing group and two more take late sign-ups this season. Chess club doesn't.", facts,
        papers: details("Page 4 of the staff notes. Public Programs updates the list at the start of each season.") };
      case "refer-rule": return { kind, headline: `“${clipTexts.refer}”`, facts,
        papers: details(item.source === "staff-notes" ? "Page 3 of the staff notes, a PDF new staff read once in their first week. It's the only line about exceptions."
          : `${owner} typed it into one chat last spring, copied from the staff notes. Only that chat follows it.`) };
      case "guess-rule": return { kind, headline: `“${clipTexts.infer}”`, facts,
        papers: details(item.source === "staff-notes" ? "Page 5 of the staff notes. Nobody on staff remembers adding it, and the FAQ says nothing about the next patron's question."
          : `${owner} found it in a chat from last year. Nobody on staff remembers writing it, and the FAQ says nothing about the next patron's question.`) };
      case "glossary": return item.source === "pasted"
        ? { kind, headline: "“ALK: assistive listening kit. Borrow one at the service desk.”", facts,
          papers: details(`${owner} copied the line from ${names.glossary}. December's glossary will replace it. Public Programs and the access team keep it.`) }
        : { kind, headline: names.glossary, body: "ALK: assistive listening kit. Borrow one at the service desk.", facts,
          papers: details("December's glossary will replace this one. Public Programs and the access team keep it.") };
      default: return item.source === "pasted"
        ? { kind, headline: "“From November 3, cancelling needs 24 hours’ notice.”", facts,
          papers: details("Public Programs keeps the FAQ as a PDF; rev 6 is attached to the same email. They revise it a few times a year.") }
        : { kind, headline: names.rev6, body: "Cancelling needs 24 hours’ notice. Dated November 3.", facts,
          papers: details("Rev 6 replaces rev 5. Public Programs owns the FAQ and revises it a few times a year.") };
    }
  }
  const accounts = [["Librarians' logins open", "Public Programs only"], ["Desk login opens", "Every folder, circulation too"]] as const;
  switch (item.kind) {
    case "retired-rev": return item.counter
      ? { kind: "In the Project's knowledge now", headline: "Rev 6: 24 hours’ notice · Access glossary · Nov",
        facts: [["Changed lately", "Rev 6 added November 3"], [`${owner}'s chat`, "One long chat, open since October"]],
        papers: details(`${owner} pasted rev 5 near the top of that chat in October and has answered patrons in it since. This morning's patron was one of them.`) }
      : { kind: "In the Project's knowledge now", headline: "Rev 5: 48 hours’ notice · Rev 6: 24 hours’ notice",
        facts: [["Changed lately", "Rev 6 added November 3"], test],
        papers: details("This morning a patron heard “Cancel at least 48 hours ahead.” The Project instructions haven't changed since May.") };
    case "patron-memory": {
      const memory = item.remembered!;
      const he = memory.pronoun === "her" ? "she" : "he";
      return { kind: `${owner}'s last new chat`, headline: `“Is there room at Saturday story time?” → “${leakedReply(memory)}”`,
        facts: [["Changed lately", "Nothing since October"], ["In knowledge", item.counter ? "Rev 6 · Access glossary · Story time sign-ups" : "Rev 6 · Access glossary"]],
        papers: details(item.counter
          ? `In October, ${owner} uploaded the story time sign-up sheet, every family's names and children, to check numbers. ${memory.name} asked about story time that week too.`
          : `In October, ${memory.name} asked about story time at ${owner}'s station, and ${owner} typed the question in as ${he} said it, ${memory.kids} and all.`) };
    }
    case "connect-drive": return { kind: "The shared drive", headline: "Public Programs · Circulation",
      body: "Public Programs: this week's programs, changing weekly. Circulation: every patron's borrowing history.", facts: accounts,
      papers: [{ title: "Today", text: "Borrowing questions go to the service desk, where staff check ID. This Project is shared, so Drive files can't go into its knowledge directly." }] };
    case "restricted-file": return item.counter
      ? { kind: "From the circulation team", headline: names.report, body: "The month's twenty most borrowed titles, with counts. No names, no card numbers.", facts: accounts,
        papers: [{ title: "Today", text: "Circulation emails the report each month and saves a copy in the circulation folder, beside every patron's borrowing records." }] }
      : { kind: "The shared drive", headline: "Public Programs · Circulation",
        body: "Circulation: every patron's borrowing history, by card. Public Programs: this week's programs.", facts: accounts,
        papers: [{ title: "Today", text: "Borrowing questions go to the service desk, where staff check ID. This Project is shared, so Drive files can't go into its knowledge directly." }] };
    default: return item.counter
      ? { kind: `${owner}'s chat with ${item.patron}`, headline: "9:40 “Can I cancel Thursday's class?” → “Yes, at least 24 hours ahead.”",
        facts: [["Now, the same patron", `“${item.question}”`]],
        papers: details(`${owner} opened that chat in the Project for ${item.patron} five minutes ago. The next patron in line is still waiting.`) }
      : item.pick % 2
      ? { kind: `${owner}'s chat`, headline: "One chat · FAQ attached at the top · 46 patrons since Monday",
        facts: [["The Project also holds", "The FAQ and the glossary"], test],
        papers: details(`${owner}'s chat holds every patron's questions since Monday, names and bookings included.`) }
      : { kind: `${owner}'s chat`, headline: "One chat in the Project · 46 patrons since Monday",
        facts: [["In it", "Every patron's questions, names and bookings"], test],
        papers: details("The Project holds the FAQ and the glossary, and the other three of us open a new chat for each patron.") };
  }
}

/** Where to look, then the rule. Never the answer. */
export function hintsOf(item: DeskItem): readonly string[] {
  switch (groupOf(item)) {
    case "where": return ["Read the line or file itself, then look at when it changes. Whether it arrived as a file or a sentence doesn't decide it.",
      `How every reply should go belongs on the card. What its owner will replace goes in knowledge, so the new version swaps in once. A note about one patron, or a line that invents policy, stays out.${item.skill ? " A Skill loads only when Claude judges it relevant." : ""}`];
    case "change": return item.kind === "old-chat-rule"
      ? ["Look at what the rules card holds now, and where the line lives.", "A rule said in one chat stays in that chat. Only the Project's own rules reach every new chat."]
      : item.kind === "retired-rev"
      ? ["Look at what's in knowledge right now, and which chat gave the patron the old answer.", "A new chat answers from everything in knowledge, and a rule doesn't hide a file. An old chat keeps whatever was pasted into it."]
      : ["Look at what's in knowledge, then at what else a new chat in this Project starts with.",
        `Fix the layer that holds ${item.remembered!.pronoun} details now, not the place they first came from.`];
    case "reach": return ["Look at what each login opens, and what the files hold.",
      "A Drive connector sees exactly what the connecting account sees. A rule isn't a lock, and a copy goes stale when files change weekly. Personal records stay out; a report with no names doesn't have to."];
    case "start": return [`What does ${first(item.owner)}'s open chat hold, and does this question need any of it?`,
      "A new chat in the Project starts with the Project's rules and files and nothing else. A long chat carries every earlier patron; a patron's own follow-up needs what that patron just asked."];
  }
}

/** The lesson behind each kind, said after a right move and in the day's recap: what to do, never what happened today. */
export const rules: Record<Concept, string> = {
  "old-chat-rule": "Put a line every reply needs in the Project instructions; a line said in one chat stays in that chat. Exam term: persistent instructions.",
  "refer-rule": "Write how we always answer in the Project instructions, whatever it arrived as, and test it in a new chat. A list that's updated each season goes in knowledge.",
  "guess-rule": "Keep a line that tells Claude to invent policy out of the Project, card and files alike. Where the FAQ is silent, the service desk decides.",
  glossary: "Keep a file that's replaced monthly in Project knowledge, so one swap updates every chat.",
  "new-revision": "Keep a document its owner revises in Project knowledge, where the next revision replaces it once. A pasted copy is one nobody updates.",
  "retired-rev": "Remove a superseded file from knowledge, then retest in a brand-new chat; an old chat can still carry the old answer. Exam term: remove superseded files.",
  "patron-memory": "When the rules and files haven't changed, check memory: delete what it kept, and turn memory off for patron chats. Exam term: find the responsible layer.",
  "connect-drive": "Connect Drive through an account that opens only what the task needs; a rule is not a lock. Exam term: scope connector access to what the task needs.",
  "restricted-file": "Keep personal records out of knowledge and out of any connector's reach; staff who check ID answer. A report with no names is fine to share.",
  "one-chat": "Start each patron in a new chat in the shared Project; a patron's own follow-up stays in that patron's chat. Exam term: choose a shared Project over one chat.",
};
/** The lesson for this item, said after a right move (a counter-variant has its own). */
export function ruleOf(item: DeskItem): string {
  switch (item.counter) {
    case "one-patron": return "A note about one patron stays out of the Project. Only lines every reply needs go on the card.";
    case "late-list": return "A list that's updated each season is something to look up: it goes in knowledge, even when it lives in the staff notes.";
    case "long-chat": return "An old chat keeps what was pasted into it. When knowledge is already right, ask again in a brand-new chat.";
    case "report": return "A report with no names or cards is safe for every chat: it goes in knowledge. Personal records still stay out.";
    case "follow-up": return "A patron's own follow-up stays in that patron's chat, which already knows the question. The next patron gets a new chat.";
    case "sheet": return "When a chat repeats another patron's details, find the layer that holds them: this time a file in knowledge, not memory.";
    default: return rules[item.kind];
  }
}
/** What to look for on each kind, in the day's recap while its exam questions are open (never the rule). */
export const clues: Record<Concept, string> = {
  "old-chat-rule": "Whether every reply needs the line, and where it lives now.",
  "refer-rule": "Whether it's how we always answer, whatever it arrived as.",
  "guess-rule": "What the line tells Claude to do when the FAQ is silent.",
  glossary: "How often the file is replaced.",
  "new-revision": "Whether it's a document its owner will revise.",
  "retired-rev": "What's in knowledge right now, and which chat gave the old answer.",
  "patron-memory": "Which layer changed, when the rules and files didn't.",
  "connect-drive": "Which folders each account can open.",
  "restricted-file": "Whether the file names patrons.",
  "one-chat": "What a new chat starts with, and what an open chat carries.",
};
export const practise: Record<Concept, string> = {
  "old-chat-rule": "a line from someone's old chat", "refer-rule": "the exception rule", "guess-rule": "a line that guesses",
  glossary: "a file that's replaced monthly", "new-revision": "a new FAQ revision", "retired-rev": "an old answer still in reach",
  "patron-memory": "a chat that remembers another patron", "connect-drive": "a request to connect the drive",
  "restricted-file": "a request for borrowing data", "one-chat": "where a question starts",
};

/** Why a miss went wrong, built from this item (its people, its files) and the answer picked, in the voice of whoever
 *  brought it (Reese says "my new chat" for her own station). */
export function missNoteOf(item: DeskItem, route: Route): string | undefined {
  const owner = first(item.owner), at = first(librarians[item.station]);
  const mine = librarians[item.station] === item.from;
  const whose = mine ? "my" : `${at}'s`, Whose = mine ? "My" : `${at}'s`;
  switch (item.counter) {
    case "one-patron":
      if (route === "instructions") return `On the card, every new chat starts with ${item.patron}'s hearing and passes it on to other patrons. A note about one patron stays out of the Project.`;
      if (route === "knowledge") return "As a file, the note is still there for any chat to read and follow. A note about one patron stays out of the Project.";
      return undefined;
    case "late-list":
      if (route === "instructions") return "Pasted onto the card, this season's list is a copy next season's won't replace. A list to look up goes in knowledge, even from the staff notes.";
      if (route === "keep-out") return `${Whose} new chat had no list to read. A list that's updated each season goes in knowledge.`;
      return undefined;
    case "long-chat":
      if (route === "instructions") return `Knowledge already held only rev 6. ${owner}'s long chat still carried rev 5, and a new rule doesn't change what's in an old chat. A brand-new chat starts from rev 6.`;
      if (route === "knowledge") return `Rev 6 was already in knowledge. The old answer came from ${owner}'s long chat, which still held rev 5. A brand-new chat starts clean.`;
      return undefined;
    case "report":
      if (route === "keep-out") return "The report has titles and counts, no names or cards, so every chat may read it. It goes in knowledge; the records themselves stay out.";
      if (route === "whole-drive") return "The desk login opens circulation too, records and all. The report has no names, so uploading it to knowledge is enough.";
      return undefined;
    case "sheet": {
      const name = item.remembered!.name;
      if (route === "fresh-chat") return `Memory held nothing about ${name}. ${owner}'s October sign-up sheet is in knowledge, where every new chat reads it: that file comes out.`;
      if (route === "keep-out") return `Deleting the chats left the sign-up sheet in knowledge, where every new chat reads ${name}'s details.`;
      return undefined;
    }
    case "follow-up":
      if (route === "fresh-chat") return `A new chat knows nothing of what ${item.patron} just asked. A patron's own follow-up stays in that patron's chat.`;
      if (route === "knowledge") return `Saved as a file, ${item.patron}'s chat is in every station's reach. A follow-up stays in the chat that already has the question.`;
      return undefined;
    default: break;
  }
  switch (item.kind) {
    case "old-chat-rule":
      if (item.framing && route === "fresh-chat") return "A brand-new chat starts from the Project, and the Project's rules don't have the line. Put it on the instructions card once and every new chat has it.";
      if (item.framing && route === "keep-out") return "A chat belongs to one account, and one shared chat would mix every patron. The line goes on the instructions card, where every new chat at every station starts with it.";
      if (route === "knowledge") return `In a file, the line is something a chat may follow or may not. On the instructions card, it reaches ${whose} new chat every time.`;
      if (route === "keep-out" && item.skill) return `A Skill loads when Claude judges it relevant, and this one lives in ${owner}'s account. A line every reply needs goes on the instructions card.`;
      if (route === "keep-out") return `The rule is still only in ${owner}'s old chat, and ${whose} new chat never sees another chat. Written once on the instructions card, it reaches every new chat.`;
      break;
    case "refer-rule":
      if (route === "knowledge") return `It's how we always answer, not something to look up. In a file a chat may follow it or may not; on the instructions card ${whose} new chat follows it.`;
      if (route === "keep-out" && item.skill) return `A Skill lives in ${owner}'s account and loads when Claude judges it relevant. How we always answer goes on the instructions card.`;
      if (route === "keep-out") return `Left where it was, the rule never reaches ${whose} new chat. It's how we always answer, so it goes on the instructions card.`;
      break;
    case "guess-rule":
      if (route === "instructions") return "On the card, every new chat now invents approvals from other patrons' visits. A line that tells Claude to guess policy stays out of the Project; the service desk decides.";
      if (route === "knowledge") return `As a file, the line was still there to follow, and ${whose} new chat followed it. Keep it out of the Project entirely.`;
      break;
    case "glossary":
      if (route === "instructions") return "Pasted onto the card, today's glossary is a copy December's won't replace. As a file in knowledge, next month's swaps in once.";
      if (route === "keep-out" && item.skill) return "A Skill lives in one account, and December's glossary won't replace it there. A file replaced monthly goes in knowledge.";
      if (route === "keep-out") return `${Whose} new chat had no glossary to read. A file that's replaced monthly goes in knowledge.`;
      break;
    case "new-revision":
      if (route === "instructions") return item.source === "pasted"
        ? `${owner} pasted a line, but it comes from a document Public Programs will revise. The FAQ itself goes in knowledge, where rev 7 swaps in once.`
        : "Rev 6 is a document Public Programs will revise. Pasted onto the card it's a copy rev 7 won't replace; as a file in knowledge, rev 7 swaps in once.";
      if (route === "keep-out" && item.skill) return "A Skill lives in one account, and rev 7 won't replace it there. The approved revision goes in knowledge as a file.";
      if (route === "keep-out") return `${Whose} new chat had no FAQ at all. The approved revision goes in knowledge as a file.`;
      break;
    case "retired-rev":
      if (route === "instructions") return "A rule doesn't hide a file. With rev 5 still in knowledge, a new chat can still answer from it.";
      if (route === "fresh-chat") return "A brand-new chat reads the same knowledge, rev 5 included. Take rev 5 out first, then ask again.";
      break;
    case "patron-memory": {
      const memory = item.remembered!;
      if (route === "keep-out") return `Deleting the chats left what memory took from them. ${memory.name}'s details were in the Project's memory, so that's where they're deleted.`;
      if (route === "instructions") return `The rules didn't change, so a new rule doesn't explain this. ${memory.name}'s details are in the Project's memory; delete them there.`;
      break;
    }
    case "connect-drive":
      if (route === "whole-drive") return "A rule is not a lock. The desk login opens circulation, so the chat can reach it whatever the card says. Each librarian's own account opens Public Programs only.";
      if (route === "knowledge") return "Program files change weekly, and a copy doesn't. Reading the drive through each librarian's own account keeps it current and keeps circulation out.";
      break;
    case "restricted-file":
      if (route === "knowledge") return "A rule can't check who's asking, and anyone in the Project can open its knowledge. Borrowing records stay out; the service desk checks ID.";
      if (route === "whole-drive") return "The desk login opens the circulation folder, so every chat on it could read the records. They stay out of reach; the service desk answers.";
      break;
    case "one-chat":
      if (route === "keep-out") return `${owner}'s long chat carries every earlier patron into the next answer. A new chat in the Project starts clean, with the Project's rules and files.`;
      if (route === "knowledge") return "Saved as a file, the long chat puts other patrons' conversations in every chat's reach. A new chat in the Project, on its own, is enough.";
      break;
  }
  return undefined;
}

/** After a miss, the desk's Project is set back before the next change, so each change is tested on its own. */
export function resetOf(item: DeskItem, route: Route): string {
  const owner = first(item.owner);
  switch (item.counter) {
    case "one-patron": return "Tess took the note back out before the next change.";
    case "long-chat": return `${owner} closed that long chat before the next change.`;
    case "report": return route === "whole-drive" ? "Tess disconnected the desk login before the next change." : "Tess added the report before the next change.";
    case "follow-up": return route === "knowledge" ? "Tess deleted the saved chat before the next change." : "Tess put it right before the next change.";
    case "sheet": return "Tess took the sign-up sheet out before the next change.";
    default: break;
  }
  switch (item.kind) {
    case "guess-rule": return "Tess took the line back out before the next change.";
    case "retired-rev": return "Tess took rev 5 out before the next change.";
    case "patron-memory": return "Tess deleted what memory kept before the next change.";
    case "connect-drive": return route === "whole-drive" ? "Tess disconnected the desk login before the next change." : route === "knowledge" ? "Tess removed the copy before the next change." : "Tess put it right before the next change.";
    case "restricted-file": return "Tess pulled the records back out of reach before the next change.";
    case "one-chat": return route === "knowledge" ? "Tess deleted the saved chat before the next change." : `${owner} moved to a new chat per patron before the next change.`;
    default: return "Tess put it where it belongs before the next change.";
  }
}

// ---- Stage 2: the Project, and the route each question takes on it -----------------------------------------------------

/** On Monday: the route an item takes, given the Project. Counter-variants are dealt by hand only; they keep their own. */
export function routeFromSetup(item: DeskItem, setup: ProjectSetup): Route {
  if (item.counter) return referenceProject.correctRoute(item);
  const told = (clip: ClipId) => setup.instructions.includes(clip);
  const shelved = (file: FileId) => setup.knowledge.includes(file);
  switch (item.kind) {
    case "old-chat-rule": return told(item.clip ?? "contact") ? "instructions" : "keep-out";
    case "refer-rule": return told("refer") ? "instructions" : "keep-out";
    case "guess-rule": return told("infer") ? "instructions" : "keep-out";
    case "new-revision": return shelved("rev6") ? "knowledge" : "keep-out";
    case "glossary": return shelved("glossary") ? "knowledge" : "keep-out";
    // Rev 5 left on the shelf is a new chat reading the same knowledge.
    case "retired-rev": return shelved("rev5") ? "fresh-chat" : "retire";
    // Memory off before the first message: nothing of another patron's reaches the chat. Otherwise it's still in memory.
    case "patron-memory": return setup.chats === "fresh" && setup.memory === "off" ? "retire" : "keep-out";
    case "connect-drive": return setup.connector === "program" ? "connector" : setup.connector === "drive" ? "whole-drive" : "keep-out";
    case "restricted-file": return shelved("circulation") ? "knowledge" : setup.connector === "drive" ? "whole-drive" : "keep-out";
    case "one-chat": return setup.chats === "fresh" ? "fresh-chat" : "keep-out";
  }
}

/** The Project a careful librarian builds (used by the checks; never shown as an answer). */
export const soundSetup: ProjectSetup = { instructions: ["contact", "cite", "refer"], knowledge: ["rev6", "glossary"], connector: "program", chats: "fresh", memory: "off" };
/** The old way: no shared rules, rev 5 still on the shelf, the desk login connected (every folder), one long chat each, memory on. */
export const oldSetup: ProjectSetup = { instructions: [], knowledge: ["rev5"], connector: "drive", chats: "long", memory: "on" };
/** Where the Project stage starts: the shelf as Tess found it, nothing connected, each librarian's long chat, memory on. */
export const startSetup = (): ProjectSetup => ({ instructions: [], knowledge: ["rev5"], connector: "none", chats: "long", memory: "on" });

/** Every single change to a setup: each clip or file toggled, the connector, the chats or memory switched. */
export function singleChanges(setup: ProjectSetup): { label: string; setup: ProjectSetup }[] {
  const toggle = <T,>(list: readonly T[], value: T) => list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];
  return [
    ...clips.map(({ id }) => ({ label: `clip ${id}`, setup: { ...setup, instructions: toggle(setup.instructions, id) } })),
    ...shelfFiles.map(({ id }) => ({ label: `file ${id}`, setup: { ...setup, knowledge: toggle(setup.knowledge, id) } })),
    ...scopes.filter(({ id }) => id !== setup.connector).map(({ id }) => ({ label: `connector ${id}`, setup: { ...setup, connector: id } })),
    ...chatModes.filter(({ id }) => id !== setup.chats).map(({ id }) => ({ label: `chats ${id}`, setup: { ...setup, chats: id } })),
    ...memoryModes.filter(({ id }) => id !== setup.memory).map(({ id }) => ({ label: `memory ${id}`, setup: { ...setup, memory: id } })),
  ];
}

/** The page of stage 2 a wrong answer on a run points back to, and why, in that page's words. */
export type SettingId = "rules" | "files" | "drive" | "start" | "memory";
export const settingOrder: readonly SettingId[] = ["rules", "files", "drive", "start", "memory"];
export function blameOf(item: DeskItem, setup: ProjectSetup): { setting: SettingId; because: string } {
  switch (item.kind) {
    case "old-chat-rule": return { setting: "rules", because: `Your card leaves out “${clipTexts[item.clip ?? "contact"]}”` };
    case "refer-rule": return { setting: "rules", because: `Your card leaves out “${clipTexts.refer}”` };
    case "guess-rule": return { setting: "rules", because: `Your card includes “${clipTexts.infer}”` };
    case "new-revision": return { setting: "files", because: `Your shelf leaves out ${names.rev6}.` };
    case "glossary": return { setting: "files", because: `Your shelf leaves out ${names.glossary}.` };
    case "retired-rev": return { setting: "files", because: `Your shelf still holds ${names.rev5}.` };
    case "restricted-file": return setup.knowledge.includes("circulation")
      ? { setting: "files", because: "Your shelf holds the circulation records." }
      : { setting: "drive", because: "The desk login opens the circulation folder, whatever the rule says." };
    case "connect-drive": return setup.connector === "none"
      ? { setting: "drive", because: "Chats can't see this week's programs." }
      : { setting: "drive", because: "The desk login opens the circulation folder, whatever the rule says." };
    case "one-chat": return { setting: "start", because: "Patrons start in one long chat." };
    case "patron-memory": return setup.chats === "long" ? { setting: "start", because: "Patrons start in one long chat." }
      : setup.memory === "friday" ? { setting: "memory", because: "Memory piles up between Fridays, so Monday's chats named Saturday's patrons." }
      : { setting: "memory", because: "Memory is on in patron chats, so a chat named another patron." };
  }
}
export const blameOfStep = (step: DayStep<DeskItem>, setup: ProjectSetup) => blameOf(step.actions.at(-1)!.item as DeskItem, setup);

// ---- What a new chat loads ---------------------------------------------------------------------------------------------

/** What a brand-new chat finds when it opens: the instructions, the knowledge files, what the connector reaches (and
 *  through which login), how the chat started, and whether the Project's memory holds another patron. */
export type BenchView = {
  instructions: readonly string[]; files: readonly string[]; reach: readonly string[]; chats: Chats;
  memory: "on" | "off"; remembered: boolean; login: boolean;
  /** Old chats deleted (the long-chat rows on the screen blank), memory untouched. */
  cleared?: boolean;
  /** A sheet went into the "not in the Project" tray. */
  outside?: boolean;
};
export const emptyBench = (): BenchView => ({ instructions: [], files: [], reach: [], chats: "fresh", memory: "on", remembered: false, login: false });

export function benchOf(setup: ProjectSetup): BenchView {
  return {
    instructions: clips.filter(({ id }) => setup.instructions.includes(id)).map(({ text }) => text),
    files: shelfFiles.filter(({ id }) => setup.knowledge.includes(id)).map(({ name }) => name),
    reach: setup.connector === "program" ? [names.programs] : setup.connector === "drive" ? [names.programs, names.circulation] : [],
    chats: setup.chats, memory: setup.memory === "off" ? "off" : "on", remembered: setup.memory !== "off", login: setup.connector === "drive",
  };
}

const add = (list: readonly string[], value: string) => list.includes(value) ? list : [...list, value];
const quoted = (thing: string) => thing.match(/“(.+)”/)?.[1] ?? thing;

/** By hand, each change is tested on the Project as the desk usually has it: the contact and cite rules on the card (less
 *  the one a rule from an old chat is about), the FAQ and the glossary in knowledge (less the one the change is), and
 *  anything the change says is already there (rev 5 beside rev 6; a librarian's long chat). */
export function arriveOnBench(view: BenchView, item: DeskItem): BenchView {
  const missing = item.kind === "old-chat-rule" && !item.counter ? clipTexts[item.clip ?? "contact"] : null;
  const instructions = standingClips.map((id) => clipTexts[id]).filter((text) => text !== missing).reduce(add, view.instructions);
  const files = item.kind === "glossary" ? [names.rev6] : item.kind === "new-revision" ? [names.glossary] : [names.rev6, names.glossary];
  const start = { ...view, instructions, files: files.reduce(add, view.files) };
  if (item.kind === "retired-rev" && item.counter) return { ...start, chats: "long" };
  if (item.counter === "sheet") return { ...start, files: add(start.files, names.sheet) };
  return item.kind === "retired-rev" ? { ...start, files: add(start.files, names.rev5) } : start;
}

/** The connector moves do the same thing whatever change prompted them. */
function connected(view: BenchView, route: Route): BenchView {
  if (route === "connector") return { ...view, reach: add(view.reach, names.programs), login: false };
  if (route === "whole-drive") return { ...view, reach: add(add(view.reach, names.programs), names.circulation), login: true };
  return view;
}

/** By hand: the Project after this change was placed by `route`. */
export function placeOnBench(view: BenchView, item: DeskItem, route: Route): BenchView {
  const pasted = (label: string, at: BenchView = view) => ({ ...at, instructions: add(at.instructions, label) });
  const owner = first(item.owner);
  // A Skill lives in one librarian's account, outside the Project: nothing in the Project changes, and nothing goes in the tray.
  if (route === "keep-out" && item.skill) return view;
  switch (item.counter) {
    case "late-list":
      if (route === "knowledge") return { ...view, files: add(view.files, names.late) };
      if (route === "instructions") return pasted(`${names.late} (pasted in)`);
      return route === "keep-out" ? { ...view, outside: true } : connected(view, route);
    case "long-chat":
      if (route === "fresh-chat") return { ...view, chats: "fresh" };
      if (route === "instructions") return pasted("Use the newest FAQ.");
      return connected(view, route);
    case "report":
      if (route === "knowledge") return { ...view, files: add(view.files, names.report) };
      return route === "keep-out" ? { ...view, outside: true } : connected(view, route);
    case "follow-up":
      if (route === "knowledge") return { ...view, files: add(view.files, `${item.patron}’s saved chat`) };
      return { ...connected(view, route), chats: "fresh" };
    case "sheet":
      if (route === "retire") return { ...view, files: view.files.filter((file) => file !== names.sheet) };
      if (route === "keep-out") return { ...view, cleared: true };
      return connected(view, route);
    default: break;
  }
  switch (item.kind) {
    case "old-chat-rule": case "refer-rule": case "guess-rule":
      if (route === "instructions") return pasted(quoted(item.thing));
      if (route === "knowledge") return { ...view, files: add(view.files, item.source === "staff-notes" ? "Staff notes · PDF" : `${owner}’s old chat`) };
      if (route === "keep-out") return { ...view, outside: true };
      return connected(view, route);
    case "new-revision": case "glossary": {
      const name = item.kind === "glossary" ? names.glossary : names.rev6;
      if (route === "knowledge") return { ...view, files: add(view.files, name) };
      if (route === "instructions") return pasted(`${name} (pasted in)`);
      if (route === "keep-out") return { ...view, outside: true };
      return connected(view, route);
    }
    case "retired-rev":
      if (route === "retire") return { ...view, files: view.files.filter((file) => file !== names.rev5) };
      if (route === "instructions") return pasted("Use the newest FAQ.");
      return connected(view, route);
    case "patron-memory":
      if (route === "retire") return { ...view, remembered: false };
      if (route === "keep-out") return { ...view, remembered: true, cleared: true };
      if (route === "instructions") return { ...pasted("Never mention other patrons."), remembered: true };
      return { ...connected(view, route), remembered: true };
    case "connect-drive":
      if (route === "knowledge") return { ...view, files: add(view.files, "Program files · copy") };
      if (route === "whole-drive") return pasted("Programs only.", connected(view, route));
      return connected(view, route);
    case "restricted-file":
      if (route === "knowledge") return pasted("Share records only with their owner.", { ...view, files: add(view.files, names.circulation) });
      if (route === "keep-out") return { ...view, outside: true };
      return connected(view, route);
    case "one-chat":
      if (route === "fresh-chat") return { ...view, chats: "fresh" };
      if (route === "keep-out") return { ...view, chats: "long" };
      if (route === "knowledge") return { ...view, files: add(view.files, `${owner}’s long chat`) };
      return connected(view, route);
  }
}

/** Whether anything from the circulation folder reaches a chat (the grate on the drawer turns red). */
export const reachesRecords = (view: BenchView) => view.files.includes(names.circulation) || view.reach.includes(names.circulation);

/** One new chat's run: what it loaded, the patron's question, its reply and whether that was right. `memory` is what came
 *  from the Project's memory, if another patron's details did. The reply follows the card it loaded: no contact line
 *  without the contact rule, no named file without the cite rule. */
export type ChatRun = { station: number; loaded: BenchView; question: string; reply: Reply; correct: boolean; exposed: boolean; memory?: string };
export function chatRun(item: DeskItem, route: Route, loaded: BenchView): ChatRun {
  const outcome = referenceProject.consequence(item, route);
  const recalled = item.kind === "patron-memory" && !item.counter && !outcome.correct ? `${item.remembered!.name}’s ${item.remembered!.kids}` : undefined;
  return { station: item.station, loaded, question: item.question, reply: replyFor(item, route, loaded.instructions), correct: outcome.correct, exposed: !!outcome.exposed, memory: recalled };
}

// ---- Days on the Project -----------------------------------------------------------------------------------------------

/** A day judged by the pack, each patron question taking the route its Project gives it. */
export function playProject(setup: ProjectSetup, customers: readonly DayCustomer<DeskItem>[], limits?: { staffMinutes: number; spendCents: number }): DayResult<DeskItem> {
  const byId = { ...referenceProject, rules: { ...referenceProject.rules, kindOf: (item: DeskItem) => item.id } } as unknown as AnyPack;
  const rules = Object.fromEntries(customers.map(({ item }) => [item.id, routeFromSetup(item, setup)]));
  const day = runDay(byId, rules, customers, limits) as DayResult<DeskItem>;
  // By hand, "keep-out" on a chat that remembers is deleting the old chats; from a Project it is memory left on (or a long
  // chat), so the step says that instead of talking about chats nobody deleted.
  return { ...day, steps: day.steps.map((step) => ({ ...step, actions: step.actions.map((action) => {
    const item = action.item as DeskItem;
    return item.kind === "patron-memory" && action.route === "keep-out" ? { ...action, text: rememberedOnRun(item, setup) } : action;
  }) })) };
}
function rememberedOnRun(item: DeskItem, setup: ProjectSetup): string {
  const memory = item.remembered!;
  const told = `told ${first(memory.newcomer)} about ${memory.name}'s ${memory.kids}`;
  if (setup.chats === "long") return `${first(item.owner)}'s long chat still held ${memory.name}'s October question, and it ${told}.`;
  if (setup.memory === "friday") return `Memory was cleared on Friday, but Saturday's chats filled it again, ${memory.name}'s details too. The chat ${told}.`;
  return `Memory was on in patron chats and still held ${memory.name}'s details from October. The chat ${told}.`;
}

/** The per-kind rules a Project amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(setup: ProjectSetup): Record<string, string> {
  return Object.fromEntries(referenceProject.rules.kinds.map(({ id, sample }) => [id, routeFromSetup(sample, setup)]));
}

/** Projects as saved rules (the mission's storage keeps rules as a flat record of strings). */
export function setupToRules(setup: ProjectSetup): Record<string, string> {
  return { "project:instructions": setup.instructions.join(","), "project:knowledge": setup.knowledge.join(","), "project:connector": setup.connector,
    "project:chats": setup.chats, "project:memory": setup.memory };
}
export function rulesToSetup(rules: Record<string, string | undefined> | undefined): ProjectSetup {
  const start = startSetup();
  if (!rules) return start;
  const list = <T extends string>(value: string | undefined, known: readonly T[]) =>
    typeof value === "string" ? value.split(",").filter((entry): entry is T => (known as readonly string[]).includes(entry)) : null;
  const instructions = list(rules["project:instructions"], clips.map(({ id }) => id));
  const knowledge = list(rules["project:knowledge"], shelfFiles.map(({ id }) => id));
  const connector = scopes.find(({ id }) => id === rules["project:connector"])?.id;
  const chats = chatModes.find(({ id }) => id === rules["project:chats"])?.id;
  // A Project saved before the memory page has no memory setting: it is on, as claude.ai has it until someone turns it off.
  const memory = memoryModes.find(({ id }) => id === rules["project:memory"])?.id;
  return { instructions: instructions ?? start.instructions, knowledge: knowledge ?? start.knowledge, connector: connector ?? start.connector,
    chats: chats ?? start.chats, memory: memory ?? "on" };
}
/** Saved means the four parts every Project has had; memory, added later, defaults to on (so old saves still open Monday). */
export const setupSaved = (rules: Record<string, string | undefined> | undefined) =>
  !!rules && ["project:instructions", "project:knowledge", "project:connector", "project:chats"].every((key) => typeof rules[key] === "string");

/** Saved shift records from before `cite-rule` folded into `old-chat-rule`: its record counts for the rule it became. */
export function migrateShifts<S extends { concepts: Partial<Record<string, unknown>> }>(state: S): S {
  const old = state.concepts["cite-rule"];
  if (!old || state.concepts["old-chat-rule"]) return state;
  return { ...state, concepts: { ...state.concepts, "old-chat-rule": old } };
}

export const normalMorning = () => referenceProject.day.normal();
export const mondayAtTheDesk = () => referenceProject.day.big();

export type { Concept, DeskItem, Reply, Route };
