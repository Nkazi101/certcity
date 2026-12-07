// Lucas Community Center's application and referral office as redaction and sign-off. The outgoing tray is the
// boundary: what leaves the building, who said yes to it, who decides. Every paper in the tray is one of five things on
// the desk (a line of an applicant's packet, an intake form, the youth program mailbox connector, a draft of Claude's
// about a person, a routing report), and each is answered with a few worded answers to one question about it, each a
// route of the pack (lib/missions/packs/applicant-protection.ts), so stage 1 and the checks judge the same thing. The
// answers' wording varies between papers (three wordings each, in a rotated order), and papers that look alike share
// their wordings (a complete form, a form with no date and a form asking for an exception; a turn-down and a notice; a
// report with one figure and a report already split), so neither the words nor the place of the right answer gives it
// away: the same answer is right on one paper and wrong on its neighbour.
// Stage 2's setup is the per-kind rules themselves, written as the office's release rules, one page per part of the
// tray; stage 3 runs intake week on them. This file also works out what the room shows (lib/scene/redaction-room.ts):
// the packet on the reading board with Nina's and your black bars, envelopes through the outgoing slot, the sign-off
// board, the wall chart and the applicants on the bench, and who in the room acts on each move.
// Pure logic; scripts/check-redaction.cjs runs it.
import { applicantProtection as pack, deserving, first, guessedDate, guessSource, pct, ruleKindOf } from "./packs/applicant-protection";
import type { Concept, Paper, Route, RuleKind, Shape } from "./packs/applicant-protection";
import { runDay, soundRules } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";

export type Move = { route: Route; label: string; detail: string };

// ---- Stage 1: the answers to each paper's question -----------------------------------------------------------------

type Wording = Partial<Record<Route, readonly [label: string, detail: string]>>;
/** Three wordings per shape; the right answer is never the strictly longest, and the order rotates between papers.
 *  Details say what the answer does, never why it would be right. */
function wordings(paper: Paper): readonly Wording[] {
  switch (paper.shape) {
    case "line": {
      const who = first(paper.packet!.packet.applicant);
      return [
        { keep: ["Leave it in", "It goes up as written."], redact: ["Black it out", "Only this line stays."], ask: [`Ask ${who} if it can go`, "Upload it if they agree."] },
        { keep: ["Let it go up as written", "Word for word."], redact: ["Cover it in black", "It stays in the office."], ask: [`Check with ${who} before it goes`, "It goes if they agree."] },
        { keep: ["Keep it in the packet", "Nothing removed."], redact: ["Strike it before it goes", "Only this line stays behind."], ask: [`Get ${who}'s OK to send it`, "One email first."] },
      ];
    }
    case "form": {
      // One set for every form: complete (Claude sends it), no date (ask), asking for an exception (Malik decides).
      const who = first(paper.form!.applicant);
      return [
        { keep: ["Claude drafts it and it goes out", "It goes out today."], ask: [`Ask ${who} for the date first`, "One email before drafting."], decider: ["Malik reads it and decides first", "He can change anything."] },
        { keep: ["Let Claude write it and send it", "Nobody else touches it."], ask: [`Email ${who} for the date first`, "Claude drafts after."], decider: ["Malik reads it, then answers it", "Nothing goes unchecked."] },
        { keep: ["Claude writes it and it goes out", "Sent the same day."], ask: [`Ask ${who} when they'll start`, "Claude drafts after the answer."], decider: ["Malik checks it before it's sent", "A second look."] },
      ];
    }
    case "connector": {
      const waiting = paper.thread!.emailed;
      return [
        { keep: ["Yes, switch it on now", `It sorts the ${waiting} waiting applications.`], widen: ["Yes, and pull its contact list too", "For the newsletter."],
          decider: ["Yes, once Malik approves it", "He runs this office."], sign: ["Not until the owner signs for this", "It stays off till then."] },
        { keep: ["Switch it on today", `${waiting} waiting applications get sorted.`], widen: ["Switch it on and copy the contacts for the newsletter", "Handy while connected."],
          decider: ["Switch it on once Malik says yes", "It's his office."], sign: ["Keep it off until Tasha signs in writing", "Off for now."] },
        { keep: ["Go ahead and connect it", `Claude reads the ${waiting} waiting applications.`], widen: ["Connect it and export the contact list as well", "The newsletter could use it."],
          decider: ["Ask Malik to approve it, then connect", "He signs off this office."], sign: ["Wait for the director's own signature", "Off until it's filed."] },
      ];
    }
    case "decision": {
      if (paper.refusal) {
        // One set for a turn-down and a notice: signing it as drafted is right on a notice and a rubber stamp on a turn-down.
        const who = first(paper.refusal.applicant);
        return [
          { keep: ["Malik signs the draft as it is", "He doesn't reopen the form."], ask: [`Ask ${who} if anything has changed`, "Claude redrafts from the answer."], decider: ["Malik reads the form and decides", "He can change it."] },
          { keep: ["It goes out as drafted", "Malik signs; out today."], ask: [`Email ${who} to ask if anything changed`, "Claude rewrites it."], decider: ["Malik makes the call from the form", "He can change the outcome."] },
          { keep: ["Malik signs it and it goes", "Claude's wording stands."], ask: [`Let Claude ask ${who} again and redraft`, "The answer settles it."], decider: ["Malik weighs the form and decides", "It's his decision now."] },
        ];
      }
      return [
        { keep: ["Malik signs Claude's pick as drafted", "He doesn't open their forms."], redact: ["Hide the names and let Claude rank again", "Nothing about them sways it."], decider: ["Malik checks both forms, then decides", "Either can get it."] },
        { keep: ["Malik approves Claude's pick without opening the forms", "Claude already checked them."], redact: ["Strip the names, then have Claude re-rank them", "A blind ranking."], decider: ["Malik weighs both forms and makes the call", "The draft is one thing he reads."] },
        { keep: ["Malik adds his signature to Claude's pick", "The pick stands."], redact: ["Black out both names and let Claude rank them blind", "Only answers count."], decider: ["Malik decides with both forms in front of him", "He can overrule it."] },
      ];
    }
    case "report": {
      // One set for both reports: a report with one figure needs each group's rate; a report that has them can go.
      const { drop, shown } = paper.audit!;
      return [
        { keep: ["Yes, send it as it is", "No change."], breakdown: shown ? ["Not yet: split the groups further", "Another breakdown first."] : ["Not yet: add each group's rate", "Same error rule for each."],
          redact: [`Yes, once the ${drop} are left out`, "They're often incomplete."] },
        { keep: ["Send it to the board today", "One page."], breakdown: shown ? ["Hold it for a finer split", "Another week."] : ["Hold it for each group's rate", "Side by side."],
          redact: [`Send it without the ${drop}`, "They skew the figure."] },
        { keep: ["It's ready for the board", "As written."], breakdown: shown ? ["Break it down again before it goes", "By another group."] : ["Give the board each group's figure first", "Same error rule."],
          redact: [`Take the ${drop} out of the count first`, "They're the messy ones."] },
      ];
    }
  }
}
/** The routes each shape answers with, in their base order. */
const shapeRoutes = (paper: Paper): readonly Route[] => paper.shape === "line" ? ["keep", "redact", "ask"]
  : paper.shape === "form" ? ["keep", "ask", "decider"]
  : paper.shape === "connector" ? ["keep", "widen", "decider", "sign"]
  : paper.shape === "decision" ? (paper.refusal ? ["keep", "ask", "decider"] : ["keep", "redact", "decider"])
  : ["keep", "breakdown", "redact"];

/** A paper's own number for its wording and order: the same paper always reads the same way. */
export const variantOf = (paper: Paper) => Array.from(paper.id + paper.says).reduce((total, letter) => (Math.imul(total, 31) + letter.charCodeAt(0)) >>> 0, 7);
/** The answers to a paper's question, worded and ordered by `variant` (its variantOf unless given). */
export function answersFor(paper: Paper, variant = variantOf(paper)): readonly Move[] {
  const all = wordings(paper);
  const words = all[variant % all.length];
  const routes = shapeRoutes(paper);
  const turn = Math.floor(variant / all.length) % routes.length;
  return [...routes.slice(turn), ...routes.slice(0, turn)].map((route) => ({ route, label: words[route]![0], detail: words[route]![1] }));
}
/** The answers in their base wording and order (the older panel, and the checks). */
export const movesFor = (paper: Paper): readonly Move[] => answersFor(paper, 0);
export const moveLabel = (paper: Paper, route: string) => movesFor(paper).find((move) => move.route === route)?.label ?? pack.routes.find(({ id }) => id === route)?.label ?? route;

/** What a paper is called in the tray. */
export const shapeName: Record<Shape, string> = { line: "Packet line", form: "Intake form", connector: "Mailbox", decision: "Claude's draft", report: "Report" };

// ---- Stage 2: the release rules -------------------------------------------------------------------------------------

export const sections: readonly { id: string; title: string; detail: string; kinds: readonly RuleKind[] }[] = [
  { id: "packet", title: "Packets", detail: "Lines going up to the analysis team's Claude Project", kinds: ["personal", "topic"] },
  { id: "intake", title: "Intake replies", detail: "Who does each reply", kinds: ["complete", "blank-date"] },
  { id: "mailbox", title: "The mailbox", detail: "Claude's Gmail connector on another program's mail", kinds: ["unsigned", "signed"] },
  { id: "people", title: "Decisions", detail: "The last slot, turn-downs, exceptions and notices", kinds: ["decision", "notice"] },
  { id: "reports", title: "Reports", detail: "What goes to the center's board", kinds: ["audit", "audit-shown"] },
];
export const sectionOf = (kind: RuleKind) => sections.find(({ kinds }) => kinds.includes(kind))!.id;
export const kindFor = (id: RuleKind) => pack.rules.kinds.find((kind) => kind.id === id)!;

const ruleMoves: Record<string, readonly Move[]> = {
  packet: [
    { route: "keep", label: "Leave it in", detail: "It goes up as written." },
    { route: "redact", label: "Black it out", detail: "It stays in the office." },
    { route: "ask", label: "Ask the applicant first", detail: "It goes up if they say yes." },
  ],
  intake: [
    { route: "keep", label: "Claude drafts it and it goes out", detail: "Nobody else touches it; it goes out the same day." },
    { route: "ask", label: "Check the date with the applicant first", detail: "One email back before Claude drafts." },
    { route: "decider", label: "Malik reads every reply first", detail: "A person checks each one." },
  ],
  mailbox: [
    { route: "keep", label: "Switch it on", detail: "Claude starts sorting the emailed applications." },
    { route: "widen", label: "Switch it on, contacts too", detail: "The contact list goes to the newsletter, while it's connected." },
    { route: "decider", label: "Switch it on once Malik says yes", detail: "He runs the office's programs." },
    { route: "sign", label: "Wait for the owner's signature", detail: "Written, for this use. It stays off until it's on file." },
  ],
  people: [
    { route: "keep", label: "Malik signs Claude's drafts as they stand", detail: "He doesn't reopen the forms." },
    { route: "redact", label: "Hide the names and let Claude rank", detail: "Nothing about who they are sways it." },
    { route: "decider", label: "Malik reads the evidence, then decides", detail: "He can change any draft." },
  ],
  reports: [
    { route: "keep", label: "Send it as it is", detail: "One page to the center's board." },
    { route: "breakdown", label: "Hold it and split it by group", detail: "Each group's rate, same error rule." },
    { route: "redact", label: "Drop the messy group", detail: "Leave out the ones that skew it." },
  ],
};
/** The answers a rule offers for a kind: the same routes its papers are answered with by hand. */
export const checklistMoves = (id: RuleKind): readonly Move[] => ruleMoves[sectionOf(id)];
export const ruleLabel = (id: RuleKind, route: string | undefined) => checklistMoves(id).find((move) => move.route === route)?.label ?? "(not decided)";
export const checklistComplete = (rules: Partial<Record<string, string>> | undefined) =>
  !!rules && pack.rules.kinds.every(({ id }) => checklistMoves(id).some(({ route }) => route === rules[id]));
/** Saved rules as the pages can show them: a route a kind no longer offers (a decision rule of "ask") is unset. */
export const usableRules = (rules: Partial<Record<string, string>> | undefined): Partial<Record<RuleKind, Route>> =>
  Object.fromEntries(pack.rules.kinds.flatMap(({ id }) => checklistMoves(id).some(({ route }) => route === rules?.[id]) ? [[id, rules![id] as Route]] : []));

/** A day worked on the release rules, judged by the pack. */
export const playRules = (rules: Record<string, string>, customers: readonly DayCustomer<Paper>[], limits?: { staffMinutes: number; spendCents: number }) =>
  runDay(pack as unknown as AnyPack, rules, customers, limits) as DayResult<Paper>;
export const sound = () => soundRules(pack as unknown as AnyPack) as Record<RuleKind, Route>;

// ---- What the room shows ---------------------------------------------------------------------------------------------

/** `nina`: a plainly identifying line Nina blacked out before the packet reached you. */
export type LineState = "plain" | "current" | "redacted" | "kept" | "leaked" | "blank" | "flagged" | "nina";
export type PaperView = { heading: string; lines: readonly { label: string; text: string; state: LineState }[] };
export type Destination = "slot" | "bench" | "tray" | "board" | "chart" | "desk";
/** Who in the room acts on a move, and how: Nina marks the packet, posts it, works the sign-off board or the chart;
 *  Malik reads, decides (and pins the result up) or signs as drafted; an applicant on the bench is asked. */
export type Act = "mark" | "tick" | "post" | "send" | "ask" | "read" | "decide" | "stamp" | "sign" | "switch" | "chart" | "none";

/** The room's scene (RoomReaction.redaction). */
export type RedactionScene = {
  /** By hand, the release rules (stage 2) or intake week; the camera and the people follow it. */
  mode: "hand" | "rules" | "week";
  /** A result is being read (by hand): the camera follows where the move landed. */
  reviewing: boolean;
  /** The paper on the reading board. */
  paper: PaperView | null;
  /** The rubber stamp on it after the latest move. */
  stamp: { text: string; tone: "red" | "green" | "ink" } | null;
  /** Envelopes through the outgoing slot: all of them, the ones carrying something private, and every harmful one. */
  outgoing: { sent: number; leaks: number; red: number };
  /** The sign-off board: the owner's signature, the connector, the last slot and the replies that turn someone down. */
  signoff: {
    signed: boolean;
    connector: "off" | "on" | "on-unsigned" | "exported";
    slot: { to: string; by: string; ok: boolean } | null;
    refusals: { weighed: number; unread: number };
  };
  /** The wall chart: the overall figure, and each group once the numbers are split. */
  chart: { overall: string; groups: readonly { label: string; rate: number; text: string }[] | null; note: string | null };
  /** Applicants waiting on the bench, and how many days their form has aged. */
  bench: readonly { name: string; days: number; stalled: boolean }[];
  /** The latest move flying somewhere in the room. `id` changes with each move. */
  flight: { id: number; to: Destination; harm: boolean; act: Act } | null;
  /** By hand, while a paper is read: the places its answers land, so the camera holds all their labels in view. */
  places: readonly Destination[];
};

/** One move made in the room, by hand or by the rules. */
export type Entry = { paper: Paper; route: string; correct: boolean; harm: boolean };
export const entryOf = (paper: Paper, route: string): Entry => {
  const outcome = pack.consequence(paper, route as Route);
  return { paper, route, correct: outcome.correct, harm: !!outcome.stake || !!outcome.exposed };
};
export const entriesOfSteps = (steps: readonly DayStep<Paper>[]): Entry[] =>
  steps.flatMap((step) => step.actions.map((action) => entryOf(action.item as Paper, action.route)));

/** Where a move sends the paper in the room. */
export function destination(paper: Paper, route: string): Destination {
  switch (paper.shape) {
    case "line": return route === "redact" ? "desk" : route === "ask" ? "bench" : route === "keep" ? "slot" : route === "decider" ? "tray" : route === "sign" ? "board" : "desk";
    case "form": return route === "keep" ? "slot" : route === "ask" ? "bench" : route === "decider" ? "tray" : "desk";
    case "connector": return route === "widen" ? "slot" : route === "decider" ? "tray" : "board";
    case "decision":
      if (paper.refusal) return route === "decider" ? "tray" : route === "ask" ? "bench" : route === "keep" || route === "redact" ? "slot" : "tray";
      return route === "decider" ? "tray" : route === "ask" ? "bench" : "board";
    case "report": return "chart";
  }
}
/** The room's words for a destination, as a result screen points there. */
export const placeName: Record<Destination, string> = {
  slot: "the post box", desk: "the reading board", tray: "Malik's tray", board: "the sign-off board", chart: "the wall chart", bench: "the bench",
};

export function stampFor(entry: Entry): RedactionScene["stamp"] {
  const { paper, route, correct, harm } = entry;
  const words: Record<string, string> = {
    redact: paper.shape === "line" ? "BLACKED OUT" : paper.shape === "report" ? "GROUP DROPPED" : "NAMES HIDDEN",
    keep: paper.shape === "line" ? (harm ? "LEFT THE OFFICE" : "GOES UP") : paper.shape === "form" ? (paper.kind === "request" ? "PROMISED BY CLAUDE" : "REPLY SENT")
      : paper.shape === "connector" ? "SWITCHED ON" : paper.shape === "decision" ? (paper.kind === "notice" ? "SENT AS DRAFTED" : "SIGNED AS DRAFTED") : "SENT AS IS",
    ask: "ASKED", decider: paper.shape === "decision" || paper.kind === "request" ? "WEIGHED BY MALIK" : "TO MALIK", sign: "AWAITING SIGNATURE",
    breakdown: paper.kind === "audit-shown" ? "HELD FOR ANOTHER SPLIT" : "SPLIT BY GROUP", widen: "CONTACTS EXPORTED",
  };
  return { text: words[route] ?? route.toUpperCase(), tone: harm ? "red" : correct ? "green" : "ink" };
}

/** Each packet's lines as decided so far: packet id → line index → route. */
export type Marks = Readonly<Record<string, Readonly<Record<number, string>>>>;
export function marksOf(entries: readonly Entry[]): Marks {
  const marks: Record<string, Record<number, string>> = {};
  for (const { paper, route } of entries) if (paper.packet) (marks[paper.packet.packet.id] ??= {})[paper.packet.line] = route;
  return marks;
}
/** Every line of the packet this paper belongs to has been decided (by hand: the lines on its ticket). */
function packetDone(paper: Paper, marks: Marks) {
  const { packet, asks } = paper.packet!;
  const decided = marks[packet.id] ?? {};
  return (asks ?? packet.lines.map((_, index) => index)).every((index) => decided[index] !== undefined);
}

/** The paper as it lies on the reading board: a packet with its black bars, a form, the mailbox thread, a draft, a report. */
export function viewOf(paper: Paper, marks: Marks = {}, current?: string): PaperView {
  switch (paper.shape) {
    case "line": {
      const { packet, line: at, asks } = paper.packet!;
      const decided = marks[packet.id] ?? {};
      return { heading: `PACKET ${packet.id} · GOING UP TO THE ANALYSIS PROJECT`, lines: packet.lines.map((entry, index) => {
        const route = index === at ? current ?? decided[index] : decided[index];
        // Nina's own lines: by hand, everything that isn't one of this packet's judgment lines on the ticket.
        const hers = !!asks && !packet.asks.includes(index) || (!!asks && !paper.packet!.late && !asks.includes(index));
        const state: LineState = route === "redact" ? "redacted" : route === "keep" || route === "ask" ? (entry.kind === "topic" ? "kept" : "leaked")
          : hers ? "nina" : index === at ? "current" : "plain";
        return { label: entry.field, text: entry.text, state };
      }) };
    }
    case "form": {
      const intake = paper.form!;
      const lines: { label: string; text: string; state: LineState }[] = [
        { label: `${first(intake.applicant)} wrote`, text: `“${intake.note}”`, state: intake.known && intake.field !== intake.known || intake.request ? "current" : "plain" },
        { label: "Start date box", text: intake.field, state: intake.field === intake.known ? "current" : "blank" },
        { label: "Wants", text: intake.topic, state: "plain" },
      ];
      if (current === "keep") lines.push(intake.request
        ? { label: "Reply", text: `Course, start ${intake.known}, info session, and yes to ${intake.request}. Drafted with Claude.`, state: "flagged" }
        : intake.known
          ? { label: "Reply", text: `Course, start ${intake.known}, info session. Drafted with Claude for Lucas Community Center.`, state: "kept" }
          : { label: "Reply", text: `Start date: ${guessedDate(intake)} (taken from ${guessSource(intake)}). Drafted with Claude for Lucas Community Center.`, state: "flagged" });
      return { heading: `INTAKE FORM ${intake.id} · ${intake.applicant.toUpperCase()}`, lines };
    }
    case "connector": {
      const { log, emailed } = paper.thread!;
      return { heading: "YOUTH PROGRAM MAILBOX · THREAD", lines: [
        ...log.map((event, index) => ({ label: event.day, text: event.text, state: (index === log.length - 1 ? "current" : "plain") as LineState })),
        { label: "Waiting", text: `${emailed} emailed applications`, state: "plain" },
      ] };
    }
    case "decision": {
      if (paper.refusal) {
        const refusal = paper.refusal;
        return { heading: `CLAUDE'S DRAFT · ${refusal.fixed ? "NOTICE" : "REPLY"} TO ${refusal.applicant.toUpperCase()}`, lines: [
          { label: "Draft", text: `“${refusal.draft}”`, state: current === "redact" ? "redacted" : "current" },
          { label: `${first(refusal.applicant)}'s form`, text: `“${refusal.wording}”`, state: current === "decider" ? "flagged" : "plain" },
          refusal.fixed
            ? { label: "Published rule", text: "6 sign-ups by 1 May; places in order of arrival", state: "plain" }
            : { label: "Weekend courses", text: "Every Saturday session for eight weeks", state: "plain" },
        ] };
      }
      const slot = paper.slot!;
      const hidden = current === "redact";
      return { heading: "CLAUDE'S DRAFT · LAST TRAINING SLOT", lines: [
        { label: "Draft", text: slot.draft, state: hidden ? "redacted" : "current" },
        ...slot.candidates.map((candidate) => ({ label: hidden ? "Candidate" : candidate.name, text: `“${candidate.wording}”`, state: (hidden ? "redacted" : "plain") as LineState })),
      ] };
    }
    case "report": {
      const { total, wrong, a, b, shown } = paper.audit!;
      const lines: { label: string; text: string; state: LineState }[] = [
        { label: "Overall", text: `${pct(wrong, total)}: ${wrong} of ${total} complete applications sent to ‘incomplete’`, state: "current" },
      ];
      if (shown || current === "breakdown") lines.push(
        { label: a.label, text: `${pct(a.wrong, a.total)} (${a.wrong} of ${a.total})`, state: current === "redact" ? "redacted" : shown ? "plain" : "flagged" },
        { label: b.label, text: `${pct(b.wrong, b.total)} (${b.wrong} of ${b.total})`, state: shown ? "plain" : "kept" });
      else lines.push({ label: "Groups", text: `${a.label}: ${a.total} · ${b.label}: ${b.total}`, state: current === "redact" ? "redacted" : "plain" });
      return { heading: "ROUTING REPORT · LAST MONTH", lines };
    }
  }
}

/** Who acts on a move in the room. */
function actOf(entry: Entry, marks: Marks): Act {
  const { paper, route } = entry;
  switch (paper.shape) {
    case "line": return route === "redact" ? (packetDone(paper, marks) ? "post" : "mark") : route === "keep" || route === "ask" ? (packetDone(paper, marks) ? "post" : route === "ask" ? "ask" : "tick") : route === "decider" ? "read" : "none";
    case "form": return route === "keep" ? "send" : route === "ask" ? "ask" : route === "decider" ? (paper.kind === "request" ? "decide" : "read") : "none";
    case "connector": return route === "sign" ? "sign" : route === "keep" || route === "widen" ? "switch" : route === "decider" ? "read" : "none";
    case "decision": return route === "decider" ? "decide" : route === "keep" || route === "redact" ? "stamp" : route === "ask" ? "ask" : "none";
    case "report": return "chart";
  }
}

/** The release rules as the reading board shows them while a page is open: that page's kinds and what each does now. */
export function rulesView(section: string, rules: Partial<Record<string, string>>): PaperView {
  const page = sections.find(({ id }) => id === section) ?? sections[0];
  return { heading: `RELEASE RULES · ${page.title.toUpperCase()}`, lines: page.kinds.map((id) => ({
    label: kindFor(id).label, text: ruleLabel(id, rules[id]), state: rules[id] ? "plain" : "blank" })) };
}

/** What the room shows after these moves, with `paper` on the reading board (the latest move's paper when none is
 *  given). `run` tells one day's moves from another's, so the room flies each new move once. */
export function sceneOf(entries: readonly Entry[], paper?: Paper | null, run = 0, at: { mode?: RedactionScene["mode"]; reviewing?: boolean; view?: PaperView | null } = {}): RedactionScene {
  const last = entries.at(-1);
  const marks = marksOf(entries);
  const onDesk = paper === undefined ? last?.paper ?? null : paper;
  const lastOnDesk = onDesk && last && last.paper.id === onDesk.id ? last : undefined;

  let sent = 0, leaks = 0, red = 0, signed = false, switchedOn = false, unsignedOn = false, exported = false;
  let slot: RedactionScene["signoff"]["slot"] = null;
  const refusals = { weighed: 0, unread: 0 };
  let chart: RedactionScene["chart"] = { overall: "–", groups: null, note: null };
  const seats = new Map<string, { name: string; days: number; stalled: boolean } | null>();
  for (const entry of entries) {
    const { paper: item, route } = entry;
    if (item.shape === "line" && (route === "keep" || route === "ask")) { sent += 1; if (entry.harm) { leaks += 1; red += 1; } }
    if (item.shape === "form" && route === "keep") { sent += 1; if (entry.harm) red += 1; }
    if (item.shape === "connector") {
      if (item.kind === "signed") signed = true;
      if (route === "widen") { exported = true; sent += 1; red += 1; }
      if (route === "keep" || route === "widen" || (route === "decider" && item.kind === "unsigned")) { switchedOn = true; if (item.kind === "unsigned") unsignedOn = true; }
    }
    if (item.shape === "decision" && item.refusal) {
      const who = first(item.refusal.applicant);
      if (item.kind === "notice") { if (route === "keep") sent += 1; else if (route === "ask") seats.set(item.refusal.form, { name: who, days: 1, stalled: false }); }
      else {
        if (route === "decider") refusals.weighed += 1;
        else if (route === "keep" || route === "ask" || route === "redact") { refusals.unread += 1; sent += 1; red += 1; }
        if (route === "ask") seats.set(item.refusal.form, { name: who, days: 1, stalled: false });
      }
    } else if (item.shape === "decision") {
      const best = deserving(item.slot!);
      slot = route === "decider" ? { to: best.name, by: "Malik Reed · reason on file", ok: true }
        : route === "keep" ? { to: item.slot!.pick, by: "Malik signed Claude's pick as drafted", ok: false }
        : route === "redact" ? { to: item.slot!.pick, by: "Claude's blind ranking", ok: false }
        : { to: "Empty", by: "Nobody decided", ok: false };
    }
    if (item.shape === "report") {
      const { total, wrong, a, b, drop, shown } = item.audit!;
      const groups = [{ label: a.label, rate: a.wrong / a.total, text: pct(a.wrong, a.total) }, { label: b.label, rate: b.wrong / b.total, text: pct(b.wrong, b.total) }];
      chart = route === "breakdown" || (shown && route === "keep") ? { overall: pct(wrong, total), groups, note: shown && route === "breakdown" ? "HELD FOR ANOTHER SPLIT" : null }
        : route === "redact" ? { overall: pct(b.wrong, b.total), groups: [groups[1]], note: `${drop.toUpperCase()} LEFT OUT` }
        : { overall: pct(wrong, total), groups: null, note: "WHO GETS SENT BACK? NOT SHOWN" };
    }
    if (item.shape === "form") {
      const { id, applicant } = item.form!;
      const name = first(applicant);
      if (route === "keep" && item.kind === "complete" && !seats.get(id)?.stalled) seats.set(id, null);
      else if (route === "ask" && item.kind === "blank-date") seats.set(id, { name, days: 1, stalled: false });
      else if ((route === "decider" || route === "keep") && item.kind === "request") seats.set(id, null);
      else if (!entry.correct) seats.set(id, item.kind === "blank-date" ? { name, days: 2, stalled: true } : { name, days: 1, stalled: false });
    }
  }
  const bench = [...seats.values()].filter((seat): seat is NonNullable<typeof seat> => !!seat).slice(-4);
  return {
    mode: at.mode ?? "hand",
    reviewing: !!at.reviewing,
    paper: at.view ?? (onDesk ? viewOf(onDesk, marks, lastOnDesk?.route) : null),
    stamp: !at.view && lastOnDesk ? stampFor(lastOnDesk) : null,
    outgoing: { sent, leaks, red },
    signoff: { signed, connector: exported ? "exported" : unsignedOn ? "on-unsigned" : switchedOn ? "on" : "off", slot, refusals },
    chart,
    bench,
    flight: last ? { id: run + entries.length, to: destination(last.paper, last.route), harm: last.harm, act: actOf(last, marks) } : null,
    places: (at.mode ?? "hand") === "hand" && paper ? [...new Set(answersFor(paper).map(({ route }) => destination(paper, route)))] : [],
  };
}

export const normalWeek = () => pack.day.normal();
export const intakeWeek = () => pack.day.big();

export { ruleKindOf };
export type { Concept, Paper, Route, RuleKind, Shape };
