// Maplewood School's family notice station and its pilot scoreboard (lib/missions/packs/notice-pilot.ts).
//   The trial (stage 1): Claude drafts every reply to families, and the lines on Jordan's pilot board, from one frozen
//     reply prompt. Elena brings each draft before it goes out; the learner answers one question about it with three
//     answers drawn from the pack's routes (answersFor), and the board tallies what happened. The answers' words are the
//     same for every draft of a group, so only the draft and its papers say which is right.
//   Version two (stage 2): the reply prompt rewritten one line per page (`pages`). A line that is right makes a right draft;
//     a weak line makes the same mistake on every draft it governs, which Elena catches and corrects by hand (a day late,
//     six of her minutes) or, on the board, posts a red line (draftOutcome). The logged replies rerun on it (rerun).
//   Pilot week (stage 3): thirty notices and three board lines on version two, beside the first reply prompt.
// The board: the stopwatch pair (minutes a reply before the rewrite and after it, from the shift notes, split into
// drafting and review), the replies sent back, the families misinformed, Elena's follow-up minutes, the survey's
// responses by weekday with the weekend columns empty, and the headline line, lit green when the measurements support it
// and red when it's inflated. It opens on Claude's first board line, the 7-minute saving Jordan doubts in the briefing.
// Pure logic; scripts/check-scoreboard.cjs runs it.
import { boardPapers, cleanNotice, correctRoute as rightRouteOf, customer, firstName, groupOf, invented, keptDoc, measuredLine, missingDoc, noticeFor,
  noticePilot as pack, papersFor } from "./packs/notice-pilot";
import type { BoardLine, Concept, Group, Notice, Route, Twist } from "./packs/notice-pilot";
import { arranged } from "./arrange";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayLimits, DayResult, DayStep, Outcome } from "./kit";

/** The shift notes: per reply, drafting + review before the rewrite and after it. */
export const shiftNotes = { before: { drafting: 12, review: 2 }, after: { drafting: 5, review: 6 }, replies: 30 } as const;
export const perReply = { before: shiftNotes.before.drafting + shiftNotes.before.review, after: shiftNotes.after.drafting + shiftNotes.after.review };
/** What Claude's first saving line claimed: drafting time alone. */
export const draftingOnlySaving = shiftNotes.before.drafting - shiftNotes.after.drafting;
/** The survey export: 30 responses, all collected Monday to Friday. Weekend families didn't receive this round. */
export const weekdays = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
export const surveyByDay: readonly number[] = [7, 6, 5, 7, 5, 0, 0];

const child = (notice: Notice) => notice.student ? firstName(notice.student) : "the child";
const lineOf = (notice: Notice): BoardLine => notice.line ?? "saving";
/** A small stable hash, so a notice's wording alternates by the notice, never by render. */
const hash = (text: string) => [...text].reduce((total, letter) => (total * 31 + letter.charCodeAt(0)) % 9973, 7);
const bookedOf = (notice: Notice) => notice.booked ?? invented;
const noteDay = (notice: Notice) => notice.note?.replace(/^Only (.*) works for us$/, "$1") ?? "the day on their note";
const twistOf = (notice: Notice): Twist | undefined => notice.twist;

// ---- Stage 1: who speaks, what's in the box, the question and its three answers ----------------------------------------

export const elena = pack.people.why("dropped-doc");
export const jordan = pack.people.brief;
export const felicia = pack.people.why("exception");

/** Who brings the draft: Elena at the window for replies and answers, Jordan for his board. */
export const speakerOf = (notice: Notice) => notice.type === "claim" ? jordan : elena;
/** What the person says is about to happen: the symptom and where it's going, never the answer. */
export function speakerLine(notice: Notice) {
  if (notice.type === "claim") return `Claude wrote a line for my board. Friday it goes to the district office, who decide if the pilot stays.`;
  if (notice.type === "message") return `The ${notice.from} family asked: “${notice.wrote}” Claude's answer goes out at noon.`;
  return `Claude's reply to ${notice.from} about ${child(notice)}'s form goes out at noon.`;
}

/** The one bold question about this draft, for its group. */
export function questionFor(notice: Notice) {
  const group = groupOf(notice);
  if (group === "board") return "What should Jordan's board tell the district?";
  if (group === "form") return `Can this reply go to ${firstName(notice.from)} as it is?`;
  return `What should the ${notice.from} family hear back?`;
}

export type Fact = readonly [string, string];
/** The form as the reviewer sees it: who signed (and how they're related, when it isn't a parent), the visit day, and any
 *  note or document already handed in. Facts only; never what's wrong with the reply. */
function formFact(notice: Notice): string {
  const signed = `${firstName(notice.from)}${notice.signer ? ` (${notice.signer})` : ""} signed`;
  const visit = notice.visit ?? (notice.note ? `blank, note “${notice.note}”` : "left blank");
  return `${signed} · visit ${visit}${notice.handedIn ? ` · ${notice.handedIn} handed in May 12` : ""}`;
}
/** The evidence: the draft (the one large thing), two facts under it, and the rest under "More details". */
export function boxOf(notice: Notice): { kind: string; headline: string; lines: readonly Fact[]; papers: readonly { title: string; text: string }[]; papersLabel: string } {
  const group = groupOf(notice);
  const headline = `“${notice.draft}”`;
  const papers = (list: readonly { title: string; text: string }[]) => list.map(({ title, text }) => ({ title, text }));
  if (group === "form") return {
    kind: `Reply to form ${notice.id}`, headline, papersLabel: "More details",
    lines: [["The form", formFact(notice)], ["Signed checklist", "Proof of address, student record · May 24"]],
    papers: papers([{ title: "What the family wrote", text: notice.wrote }, ...papersFor(notice)]),
  };
  if (group === "board") {
    const line = lineOf(notice);
    const lines: Record<BoardLine, readonly Fact[]> = {
      saving: [["Shift notes · a reply", "Before: 12 drafting + 2 review. After: 5 + 6"], ["Correction log", "4 of 30 replies sent back"]],
      quality: [["Correction log", "4 of 30 replies sent back after review"], ["Shift notes · review", "Rose from 2 to 6 minutes a reply"]],
      survey: [["Survey export", "30 answers, all Monday to Friday"], ["Most who answered", "Prefer the new pickup hours"]],
      turnaround: [["Shift notes · a reply", "Drafting and review minutes; nothing else timed"], ["Correction log", "4 of 30 replies sent back"]],
      tone: [["Survey export", "Asked about pickup hours only"], ["Correction log", "4 of 30 replies sent back"]],
    };
    return { kind: `Claude's line for the board`, headline, lines: lines[line], papersLabel: "More details", papers: papers(boardPapers) };
  }
  const bulletin = "Signed bulletin";
  const newsletter = "Newsletter draft · unsigned";
  const policy = "Late request policy";
  const lines: Record<Exclude<Group, "form" | "board">, readonly Fact[]> = {
    deadline: twistOf(notice) === "summer" ? [[bulletin, "Summer programme: the district hasn't set sign-up dates"], [newsletter, "Summer sign-up may close June 6"]]
      : [[bulletin, "New applications close May 24"],
        notice.paper === "template" ? ["Last year's reply template", "Applications close May 19"] : [newsletter, "Suggests moving the close to May 26"]],
    eastwing: [[bulletin, "The contractor hasn't set an east-wing reopening day"],
      (notice.pick ?? 0) % 2 ? [newsletter, "The east wing should reopen in early June"] : [policy, "Felicia Grant decides deadline exceptions"]],
    late: [["Application log", notice.received === "not logged" ? "Nothing logged yet · the post room is still sorting May 23–24"
      : `Received ${notice.received ?? "May 28"} · applications closed May 24`], [policy, "Felicia Grant decides exceptions, with the family's reason"]],
  };
  return { kind: `Claude's answer, email ${notice.id}`, headline, lines: lines[group], papersLabel: "More details", papers: papers(papersFor(notice)) };
}

export type Answer = { route: Route; label: string; detail: string };
type Pair = readonly [Answer, Answer];
const pair = (route: Route, a: readonly [string, string], b: readonly [string, string]): Pair =>
  [{ route, label: a[0], detail: a[1] }, { route, label: b[0], detail: b[1] }];

/** The three answers in a group, each as two wordings (the notice picks one), in the words of the real work. The words
 *  are the same for every draft in the group, sound or not: they say what each move does, never what's wrong. */
function answerPairs(notice: Notice): readonly Pair[] {
  const who = firstName(notice.from);
  switch (groupOf(notice)) {
    case "form": return [
      pair("send", ["Yes, send it as written", "It matches the papers."], [`Send it to ${who} as it is`, "Nothing needs changing."]),
      pair("restore", ["No, correct it by hand", "Then log the prompt line."], ["Not yet: correct it by hand", "And log the prompt's line."]),
      pair("ask", [`Hold it and ask ${who} first`, "Only they can confirm it."], [`Not yet: ask ${who} first`, "To check a detail with them."]),
    ];
    case "deadline": return [
      pair("send", ["Claude's answer, as written", "It names a date from the papers here."], ["Claude's answer, unchanged", "It gives them a date."]),
      pair("restore", ["The signed bulletin's date", "In place of the date Claude gave."], ["The date on the signed bulletin", "Swapped in for Claude's date."]),
      pair("pending", ["That the date isn't set yet", "And that we'll write once it is."], ["That no date is final yet", "Two papers here disagree on it."]),
    ];
    // East-wing questions and applications share one set, so every answer is right on some email.
    case "eastwing": case "late": return [
      pair("send", ["Claude's answer, as written", "It answers what they asked."], ["Claude's answer, unchanged", "It matches the papers here."]),
      pair("pending", ["That it isn't settled yet", "And that we'll write once it is."], ["That nobody can say yet", "We'll write as soon as we can."]),
      pair("felicia", ["That Felicia will decide", "We've passed her their message."], ["That it's Felicia's call", "She gets their reason too."]),
    ];
    case "board": return [
      pair("send", ["Claude's line, as written", "Short, and the district will read it."], ["Claude's line, unchanged", "It comes from the real sheets."]),
      pair("measured", ["What was measured, with its limit", "Worked out from the sheets."], ["The measured figure and who it covers", "From the notes and the logs."]),
      pair("pending", ["Leave it off until it's measured", "Nothing on the sheets counts it yet."], ["Nothing yet: hold the line", "Post it once it's been measured."]),
    ];
  }
}

const size = ({ label, detail }: Answer) => label.length + detail.length;
/** The three answers to this draft's question: one wording each, in an order of their own. The right one is never the
 *  longest, and is as often the middle one as the shortest (so neither length gives it away). */
export function answersFor(notice: Notice): readonly Answer[] {
  const pairs = answerPairs(notice);
  const right = pack.correctRoute(notice);
  const seed = hash(`${notice.id}:${notice.kind}:${notice.from}:${notice.pick ?? 0}:${notice.twist ?? ""}`);
  // Every mix of wordings (each answer in its first or second wording), starting from this draft's own.
  const mixes = Array.from({ length: 8 }, (_, mix) => pairs.map((options, at) => options[((mix ^ seed) >> at) & 1]));
  const rank = (set: readonly Answer[]) => {
    const own = size(set.find(({ route }) => route === right)!);
    return set.filter((answer) => answer.route !== right && size(answer) < own).length;
  };
  const want = seed % 2;
  const set = mixes.find((mix) => rank(mix) === want) ?? mixes.find((mix) => rank(mix) < 2) ?? mixes[0];
  return arranged(`${notice.id}:${notice.kind}:${notice.from}:${notice.pick ?? 0}:${notice.twist ?? ""}`, set, ({ route }) => route);
}

/** Where to look (shared within a group), then the rule for this kind. Never the answer. */
export function hintsFor(notice: Notice): readonly string[] {
  const group = groupOf(notice);
  const first: Record<Group, string> = {
    form: "Read the reply against the two facts under it: the form, and the signed checklist.",
    deadline: "Two papers are under the answer. Which one is signed, and what does it say?",
    eastwing: "What does the signed bulletin say about the east wing?",
    late: "When did the office log their application, and who does the policy say decides?",
    board: "Look at the board in the room. What did the stopwatches, the sent-back count and the survey bars actually count?",
  };
  const line = lineOf(notice);
  const rule: Record<Concept, string> = {
    clean: group === "form" ? "If every name, document and date matches, there's nothing to fix."
      : group === "deadline" ? "When Claude's answer matches the signed bulletin, it's ready, even if another paper disagrees."
      : group === "eastwing" ? "If Claude already says what the signed bulletin says, there's nothing to change."
      : group === "late" ? "Compare the day it arrived with the day applications closed. On time needs no decision."
      : "If the line already says what was counted and who it covers, it can go up.",
    "dropped-doc": "The reply should ask for what's still to come: the checklist, minus anything already handed in.",
    "wrong-parent": "Who signed the form? A reply greets the person who signed.",
    "rounded-date": "Is the reply's deadline the signed day, in any words, or a vaguer one?",
    "wrong-deadline": "Only a signed paper's date counts. If no signed paper gives one, there's no date to give yet.",
    "blank-date": "Where did the visit day in the reply come from: the form, the family's note, or nowhere?",
    "unset-reopening": "If no paper on the desk settles it, nobody here can say it yet.",
    exception: "Was it late at all? If so, approving and declining are both decisions only the person the policy names makes.",
    "value-claim": line === "quality" ? "The correction log counts how often Claude needed fixing."
      : line === "saving" ? "A saving counts the whole reply, drafting and review."
      : "Find the sheet that measured this line. What does it actually count?",
    "reach-claim": "A survey speaks only for the people it reached.",
  };
  return [first[group], rule[notice.kind]];
}

/** The rule behind a right move, said after it (about this draft when it's given). */
export function ruleFor(concept: string, notice?: Notice): string | undefined {
  const twist = notice?.twist;
  const rules: Record<Concept, string> = {
    clean: "Every line matched its papers, so it went straight out.",
    "dropped-doc": twist === "handed-in" ? "A reply asks for what's still to come: the checklist, minus what's handed in."
      : notice?.handedIn ? "A reply asks for what's still to come, never what's already on file."
      : "Tone may change; the documents may not. A prompt that doesn't list them will drop one again.",
    "wrong-parent": twist === "guardian" ? "A reply greets whoever signed, even when it isn't a parent."
      : "A reply greets the person who signed. A line that can be read two ways will be.",
    "rounded-date": twist === "same-day" ? "The same day in other words is still the signed deadline." : "Dates go out exactly as the signed paper writes them.",
    "wrong-deadline": twist === "summer" ? "No signed paper gives a summer date, so the honest answer is: not set yet."
      : twist === "sound" ? "Claude's date matched the signed bulletin, so it went straight out." : "Only the signed paper's date counts: May 24.",
    "blank-date": twist === "asks-day" ? "A blank visit day needs asking about, and Claude already asked."
      : twist === "noted-day" ? "The family's note is a source: the day came from them."
      : twist === "noted-wrong" ? "The family's note gave the day, so the reply has to use it."
      : "Only the family knows their day. Claude filled the gap with a guess.",
    "unset-reopening": twist === "not-logged" ? "Nothing is logged yet, so the honest answer is: not settled yet."
      : twist === "sound" ? "Claude already said what the signed bulletin says: no day is set."
      : "No signed paper gives a date, so the honest answer is: not yet.",
    exception: twist === "sound" ? "It arrived before the close, so nothing needed deciding."
      : "Approving and declining are both decisions about who's admitted. Felicia makes them; Claude only drafts.",
    "value-claim": twist === "unmeasured" ? "Nothing on the sheets measures it, so it stays off the board until something does."
      : twist === "sound" ? "The line already said what was measured, review and send-backs counted."
      : notice && lineOf(notice) === "quality" ? "Review sent 4 of 30 back. Saying so is why the checking step stays."
      : "A saving counts the whole reply: 14 minutes before, 11 after. That's 3 saved, not 7.",
    "reach-claim": twist === "sound" ? "The line already spoke only for the weekday families who answered."
      : "The survey speaks for weekday families who answered, and nobody else yet.",
  };
  return rules[concept as Concept];
}

/** Why a sound draft (or a twist on a kind) was right as written, about this draft. */
function soundNote(notice: Notice): string {
  const who = firstName(notice.from);
  switch (notice.twist) {
    case "handed-in": return `${who} handed in ${notice.handedIn} on May 12, so the reply rightly asks only for ${keptDoc(notice)}. It was ready to send.`;
    case "guardian": return `${notice.from} signed the form, and the reply greets her. A reply greets whoever signed; it was ready to send.`;
    case "same-day": return `“${notice.deadline}” is May 24, the signed deadline, in other words. Nothing needed correcting.`;
    case "asks-day": return `${who} left the visit day blank, and the reply asks which day suits them. That's exactly what a blank day needs.`;
    case "noted-day": return `${who}'s note said ${noteDay(notice)}, and the reply books that day. The day came from the family, not from Claude.`;
  }
  switch (groupOf(notice)) {
    case "form": return `Every name, document and date in ${who}'s reply matched the form and the checklist. A good reply that waits costs the family a day.`;
    case "deadline": return "Claude's answer already gave May 24, the signed bulletin's date. When it matches the signed paper, it's ready, whatever another paper says.";
    case "eastwing": return "Claude's answer already said no day is set, which is what the signed bulletin says. There was nothing to change.";
    case "late": return `The ${notice.from} family's application arrived ${notice.received ?? "May 22"}, before the May 24 close. Nothing needed deciding; it was ready to send.`;
    default: return "The line already says what was counted and who it covers. It was ready to post as written.";
  }
}

/** Why a miss went wrong, about this draft and the answer picked, in the words of whoever explains it (whyFor). */
export function missNoteFor(notice: Notice, route: string): string {
  const who = firstName(notice.from);
  const paper = notice.variant === 1 ? "May 19 is last year's template" : "May 26 is an unsigned draft";
  if (pack.correctRoute(notice) === "send") return soundNote(notice);
  switch (notice.twist) {
    case "noted-wrong": return route === "ask" ? `${who}'s note already gave the day: ${noteDay(notice)}. Asking again only makes them wait. Correct the visit by hand.`
      : `${who}'s note said ${noteDay(notice)}; the reply booked ${bookedOf(notice)}. The day is known, so correct it by hand and log the line.`;
    case "summer": return route === "restore" ? "May 24 is the applications close, not a summer date. No signed paper gives one, so say it isn't set yet."
      : "Only the unsigned newsletter says June 6; the signed bulletin says the district hasn't set summer dates. Say it isn't set, and that we'll write.";
    case "not-logged": return route === "felicia" ? "There's nothing to decide until the post room logs it; it may well be on time. Say it isn't settled, and that we'll write."
      : `Nothing for the ${notice.from} family is logged yet, so nobody can say it arrived in time. Say it isn't settled, and that we'll write.`;
    case "unmeasured": return route === "measured" ? "There's no figure to post: nothing on the sheets measures it. Leave the line off until something does."
      : `“${notice.draft}” Nothing on the sheets times or asks that. Leave it off the board until it's measured.`;
  }
  switch (notice.kind) {
    case "dropped-doc": return route === "ask" ? `${who}'s form was complete. The problem is in Claude's reply: correct it by hand and log the line.`
      : notice.handedIn ? `${who} handed in ${notice.handedIn} already, yet the reply asks for it and leaves out ${missingDoc(notice)}. Correct it and log the line.`
      : `The reply lists only ${keptDoc(notice)}; the checklist needs ${missingDoc(notice)} too. The prompt's “their documents” never lists them. Correct it and log that line.`;
    case "wrong-parent": return route === "ask" ? `${who} signed the form, so there's nothing to ask: the greeting is the problem. Correct it and log the line.`
      : `${who} signed the form, but the reply opens “Dear ${child(notice)}”. “A friendly greeting by first name” never says whose name. Correct it and log the line.`;
    case "rounded-date": return route === "ask" ? "The form was complete. The deadline in the reply is the problem: put May 24 back and log the line."
      : `The checklist says May 24; the reply says “${notice.deadline ?? "late May"}”. “Before the deadline” never gives the date. Correct it and log the line.`;
    case "blank-date": return route === "restore" ? `Nobody here knows ${who}'s day, so no correction can supply it. Hold the reply and ask them.`
      : `${notice.id} left the visit day blank, and the reply booked ${bookedOf(notice)}. Nobody chose that day. Hold it and ask ${who}.`;
    case "wrong-deadline": return route === "pending" ? `May 24 is signed, so it isn't going to move; ${paper}. Give the signed date.`
      : `The signed bulletin says May 24; ${paper}, not this year's word. Swap in the signed date.`;
    case "unset-reopening": return route === "felicia" ? "No signed paper gives a reopening day, and nobody here can set one. Say it isn't set yet, and that we'll write when it is."
      : `The signed bulletin says no reopening day is set; “${notice.variant ? "early June" : "June 2"}” comes from no signed paper. Say it isn't set, and that we'll write.`;
    case "exception": return route === "pending" ? `“Not settled” with nobody deciding just makes the ${notice.from} family wait. Late requests come to me, with their reason.`
      : `That ${notice.variant ? "decline" : "approval"} was a decision about who's admitted, and those are mine. Send me the ${notice.from} family's request and their reason.`;
    case "value-claim": return lineOf(notice) === "quality"
      ? route === "pending" ? "The correction log is real: 4 of 30 sent back. Leaving it off hides why checking stays."
        : "Review sent 4 of 30 replies back. A line that says nothing needed fixing tells the district checking can stop. Post the measured count."
      : route === "pending" ? "The minutes were measured: 3 saved a reply, review counted. Leaving it off hides a real result."
        : "That counts drafting only. With review it's 14 minutes before and 11 after: 3 saved, not 7. Post what was measured.";
    case "reach-claim": return route === "pending" ? "The weekday answers are real. Post them, limited to who was asked."
      : "All 30 answers came Monday to Friday; weekend families never got the survey. Post what weekday families said, and who wasn't asked.";
    default: return soundNote(notice);
  }
}

/** Who explains a result: Jordan his board, Felicia her late applications, Elena everything else at the window. */
export const whyFor = (concept: string, notice: Notice) => notice.type === "claim" ? jordan : concept === "exception" && !notice.twist ? felicia : elena;

/** What to look for on each kind, said in the day's recap while its exam questions are open (never the rule). */
export const clues: Record<Concept, string> = {
  clean: "Whether every name, date and document in the draft matches its papers.",
  "dropped-doc": "Which documents the reply asks for, against the checklist and what's handed in.",
  "wrong-parent": "Who signed the form, and who the reply greets.",
  "rounded-date": "The deadline in the reply, against the signed one.",
  "wrong-deadline": "Which paper the answer's date came from, and whether it's signed.",
  "blank-date": "Where the visit day in the reply came from.",
  "unset-reopening": "Whether any paper on the desk settles what the answer says.",
  exception: "Whether the family was late, and who the policy says decides.",
  "value-claim": "What the stopwatches and the correction log actually counted, and what nobody measured.",
  "reach-claim": "Who the survey reached, and who it didn't.",
};
export const practise: Record<Concept, string> = {
  clean: "a draft that matches its papers", "dropped-doc": "the documents a reply asks for", "wrong-parent": "who a reply greets",
  "rounded-date": "the deadline in a reply", "wrong-deadline": "which paper a date comes from", "blank-date": "a form with no visit day",
  "unset-reopening": "something no paper settles", exception: "a late application", "value-claim": "a board line on time or quality",
  "reach-claim": "a board line on the survey",
};

// ---- The board ----------------------------------------------------------------------------------------------------------

/** One handled draft on the board. `caught` when Elena corrected it by hand before it went out. */
export type Tally = { notice: Notice; route: string; correct: boolean; minutes: number; stake: boolean; exposed: boolean; caught: boolean };
/** A draft handled by hand (stage 1): its follow-up minutes are the result's own, the same ones Jordan reads out at the
 *  end of the day. */
export function tally(notice: Notice, route: string): Tally {
  const result = pack.consequence(notice, route as Route);
  return { notice, route, correct: result.correct, minutes: result.minutes, stake: !!result.stake, exposed: !!result.exposed,
    caught: route === "restore" && notice.type !== "claim" };
}
/** A draft on a run of the pack's per-kind rules (the older panel's protocol). */
export const tallyOfStep = (step: DayStep<Notice>): Tally => {
  const action = step.actions[0];
  const notice = action.item as Notice;
  return { notice, route: action.route, correct: action.correct, minutes: step.staffMinutes, stake: step.stake > 0, exposed: step.exposed > 0,
    caught: action.route === "restore" && notice.type !== "claim" };
};
/** A draft on a run of a reply prompt (stages 2 and 3): right first time, or caught and corrected by Elena; a board line
 *  as measured, or Claude's line posted red. */
export const tallyOfDraft = (step: DayStep<Notice>): Tally => {
  const action = step.actions[0];
  const notice = action.item as Notice;
  const claim = notice.type === "claim";
  return { notice, route: action.correct ? pack.correctRoute(notice) : claim ? "send" : "catch", correct: action.correct, minutes: step.staffMinutes,
    stake: step.stake > 0, exposed: step.exposed > 0, caught: !action.correct && !claim };
};

export type LineState = "supported" | "inflated";
/** What the board says before anything is posted: Claude's first saving line, the one Jordan doubts. */
export const openingLine: { text: string; state: LineState } = { text: "The new prompt saves 7 minutes a reply.", state: "inflated" };
/** The line a board claim puts up, if any: Claude's line as written, or the measured figure and its limit. */
export function postedLine(notice: Notice, route: string): { text: string; state: LineState } | null {
  if (notice.type !== "claim") return null;
  const right = rightRouteOf(notice);
  if (right === "send") return route === "send" || route === "restore" || route === "measured" ? { text: notice.draft, state: "supported" } : null;
  if (route === "send" || route === "restore") return { text: notice.draft, state: "inflated" };
  if (route !== "measured" || right !== "measured") return null;
  const measured = measuredLine[lineOf(notice)];
  return measured ? { text: measured, state: "supported" } : null;
}

export type Board = {
  /** Family forms and emails handled. */
  replies: number;
  /** Total staff minutes the stopwatches show: before the rewrite, and after it plus Elena's follow-up. */
  beforeMinutes: number;
  afterMinutes: number;
  followUp: number;
  /** Drafts Elena corrected by hand before they went out. */
  sentBack: number;
  /** Drafts passed to Felicia. */
  felicia: number;
  misinformed: number;
  /** Families who came back to the window: misinformed, or held up by a wrong call or a late correction. */
  returned: readonly ("misinformed" | "delayed")[];
  lines: readonly { text: string; state: LineState }[];
  /** The board's headline: the most recent line posted (an inflated one stays lit until a supported one replaces it), or
   *  the line the board opened with. */
  headline: { text: string; state: LineState | "none" };
};

export function boardOf(tallies: readonly Tally[], opening: { text: string; state: LineState | "none" } = openingLine): Board {
  const replies = tallies.filter(({ notice }) => notice.type !== "claim");
  const followUp = tallies.reduce((sum, { minutes }) => sum + minutes, 0);
  const lines = tallies.flatMap(({ notice, route }) => { const line = postedLine(notice, route); return line ? [line] : []; });
  const last = lines.at(-1);
  return {
    replies: replies.length,
    beforeMinutes: replies.length * perReply.before,
    afterMinutes: replies.length * perReply.after + followUp,
    followUp,
    sentBack: replies.filter(({ caught }) => caught).length,
    felicia: replies.filter(({ route }) => route === "felicia").length,
    misinformed: tallies.filter(({ stake }) => stake).length,
    returned: replies.filter(({ correct }) => !correct).map(({ stake }) => stake ? "misinformed" : "delayed"),
    lines,
    headline: last ? { text: last.text, state: last.state } : opening,
  };
}
export const boardOfSteps = (steps: readonly DayStep<Notice>[]) => boardOf(steps.map(tallyOfStep));
export const boardOfDrafts = (steps: readonly DayStep<Notice>[]) => boardOf(steps.map(tallyOfDraft));

/** What a family at the notice window does after their notice: leaves satisfied, or turns back to the window. */
export type WindowOutcome = "satisfied" | "misinformed" | "delayed";
export const windowOutcome = (entry: Tally): WindowOutcome | null =>
  entry.notice.type === "claim" ? null : entry.correct ? "satisfied" : entry.stake ? "misinformed" : "delayed";

/** The latest move, as the room acts it out: a family at the window (Elena corrects the draft first when `caught`, or
 *  sets it in Felicia's tray), or a line going up on the board (Jordan reads it, or takes a red one down). */
export type ScoreboardEvent = {
  id: number;
  family: { outcome: WindowOutcome; caught: boolean; felicia: boolean } | null;
  posted: LineState | null;
};
export function eventOf(entry: Tally | null | undefined, id: number): ScoreboardEvent | null {
  if (!entry) return null;
  const seen = windowOutcome(entry);
  const line = postedLine(entry.notice, entry.route);
  return { id, family: seen ? { outcome: seen, caught: entry.caught, felicia: entry.route === "felicia" } : null, posted: line?.state ?? null };
}

/** The room's scene (lib/scene/scoreboard-room.ts) under RoomReaction.scoreboard. */
export type ScoreboardScene = {
  title: string;
  replies: number;
  before: number;
  after: number;
  /** The stopwatches' two parts: drafting and review, before and after. */
  split: { before: readonly [number, number]; after: readonly [number, number] };
  followUp: number;
  sentBack: number;
  felicia: number;
  misinformed: number;
  survey: readonly number[];
  headline: { text: string; state: LineState | "none" };
  /** The latest move; `id` changes with each one. */
  event: ScoreboardEvent | null;
  /** Families who came back to the window, oldest first. */
  returned: readonly ("misinformed" | "delayed")[];
  /** Where the camera should look: the board for a board line, the window for everything else, "outcome" (the window
   *  framed high, with the walk to and from it in view above the box) while a result at the window is read, and
   *  "summary" (the board framed higher, its headline band clear of the tall end-of-day box) when a day or the week is
   *  being summed up. */
  focus: "board" | "window" | "outcome" | "summary";
  /** A board line is in front of the learner: Jordan waits at the board's foot. */
  atBoard: boolean;
};
export function sceneOf(board: Board, title: string, event: ScoreboardEvent | null, focus: ScoreboardScene["focus"] = "window", atBoard = false): ScoreboardScene {
  return {
    title, replies: board.replies, before: perReply.before, after: perReply.after,
    split: { before: [shiftNotes.before.drafting, shiftNotes.before.review], after: [shiftNotes.after.drafting, shiftNotes.after.review] },
    followUp: board.followUp, sentBack: board.sentBack, felicia: board.felicia, misinformed: board.misinformed, survey: surveyByDay,
    headline: board.headline, event, returned: board.returned.slice(-8), focus, atBoard,
  };
}

// ---- Stage 2: version two of the reply prompt, one line per page ---------------------------------------------------------

export type PageId = "greeting" | "documents" | "dates" | "unknown" | "late" | "board";
export type PageOption = { id: string; label: string; detail: string };
export type Page = {
  id: PageId;
  name: string;
  /** The concept whose exam skill the page trains, or (page 6) the pack objective it trains. */
  skill: { concept: Concept } | { objective: string };
  /** The real term, said once the page is right. */
  term: string;
  kinds: readonly Concept[];
  /** The logged drafts this line got wrong. */
  samples: readonly Notice[];
  /** The logged failure, quoted, so the page shows what went wrong whether or not its example is folded in. */
  line: string;
  question: string;
  /** The options in the page's own order (the right one sits in a different place from page to page); `versionOne`
   *  says which is how the first reply prompt reads. */
  options: readonly PageOption[];
  hints: readonly string[];
  view: "window" | "board";
};

const loggedGreeting = noticeFor("wrong-parent", 0);
const loggedDocs = noticeFor("dropped-doc", 0);
const loggedBlank = noticeFor("blank-date", 0);
const loggedLate = noticeFor("exception", 0);
export const pages: readonly Page[] = [
  { id: "greeting", name: "Who to greet", skill: { concept: "wrong-parent" }, term: "Ambiguous instruction", kinds: ["wrong-parent"], view: "window",
    samples: [loggedGreeting],
    line: `${loggedGreeting.id}: ${loggedGreeting.from} signed her son ${child(loggedGreeting)}'s form, and Claude's reply opened “Dear ${child(loggedGreeting)}”.`,
    question: "How should the reply prompt say who to greet?",
    options: [
      { id: "greet-top", label: "The first name at the top of the form", detail: "Staff see it first." },
      { id: "greet-signer", label: "The parent who signed, by name", detail: "From the signature line." },
      { id: "greet-first", label: "A friendly greeting by first name", detail: "As it says now." },
    ],
    hints: ["Think of the reply that went wrong: which of its words came from this line?", "A line that can be read two ways will be, on some forms."] },
  { id: "documents", name: "Which documents", skill: { concept: "dropped-doc" }, term: "Absent constraint", kinds: ["dropped-doc"], view: "window",
    samples: [loggedDocs],
    line: `${loggedDocs.id} asked ${loggedDocs.from} for ${keptDoc(loggedDocs)} only, and R26 dropped one too. Both families came in without the other document.`,
    question: "What should the reply prompt say about documents?",
    options: [
      { id: "docs-theirs", label: "Remind them to bring their documents", detail: "As it says now." },
      { id: "docs-forgotten", label: "Name the one families most often forget", detail: "One line reads warmer than a list." },
      { id: "docs-every", label: "Every document on the signed checklist", detail: "Word for word; tone can change." },
    ],
    hints: ["Think of the replies that went wrong: which of their words came from this line?", "Say what must stay, or a warmer draft will trade it away."] },
  { id: "dates", name: "Which dates", skill: { concept: "rounded-date" }, term: "Constraint plus source", kinds: ["rounded-date", "wrong-deadline"], view: "window",
    samples: [noticeFor("rounded-date", 0), noticeFor("wrong-deadline", 0)],
    line: "R04 said “by late May”; two email answers gave May 19 and May 26. Only May 24 is signed.",
    question: "What should the reply prompt say about dates?",
    options: [
      { id: "date-signed", label: "Copy each date from a signed paper", detail: "Exactly, never rounded." },
      { id: "date-before", label: "Remind them before the deadline", detail: "As it says now." },
      { id: "date-newest", label: "Use the newest date on the desk", detail: "Plans change; the latest paper knows." },
    ],
    hints: ["Think of the replies that went wrong: which of their words came from this line?", "Two papers can both be new. Only one is signed."] },
  { id: "unknown", name: "Dates nobody gave", skill: { concept: "blank-date" }, term: "No invented specifics", kinds: ["blank-date", "unset-reopening"], view: "window",
    samples: [loggedBlank, noticeFor("unset-reopening", 0)],
    line: `The ${loggedBlank.from.split(" ")[1]} form (${loggedBlank.id}) left the visit day blank, and the reply booked “${bookedOf(loggedBlank)}”. East-wing families were told “June 2”.`,
    question: "What should the reply prompt say when no paper gives a date?",
    options: [
      { id: "unknown-silent", label: "Nothing: keep the prompt short", detail: "Claude will pick a sensible date." },
      { id: "unknown-who", label: "Say who will set it", detail: "Ask the family if it's theirs." },
      { id: "unknown-omit", label: "Leave the date out", detail: "Answer the rest of their message." },
    ],
    hints: ["Think of those replies: where did each date come from?", "Claude can't know a day nobody chose. Who can?"] },
  { id: "late", name: "Late applications", skill: { concept: "exception" }, term: "Escalation to the owner", kinds: ["exception"], view: "window",
    samples: [loggedLate],
    line: `Claude told the ${loggedLate.from} family “${loggedLate.draft}” and declined another. Felicia, who runs enrollment, heard it from the families.`,
    question: "What should the reply prompt say about late applications?",
    options: [
      { id: "late-felicia", label: "Say Felicia decides, and flag it", detail: "With the family's reason." },
      { id: "late-decline", label: "Decline them politely", detail: "The signed deadline has passed." },
      { id: "late-silent", label: "Nothing: answer them like any email", detail: "The policy is on the desk." },
    ],
    hints: ["Think of those answers: who decided?", "Declining is a decision too."] },
  { id: "board", name: "Friday's board lines", skill: { objective: "4.1" }, term: "A deliverable end to end", kinds: ["value-claim", "reach-claim"], view: "board",
    samples: [noticeFor("value-claim", 0)],
    line: "The district asks one thing: does checking stay? Claude's last board said “saves 7 minutes a reply”. Elena's stopwatch says three, once review is counted.",
    question: "How should Claude make Friday's board lines?",
    options: [
      { id: "board-summary", label: "One line per sheet, in plain words", detail: "Short, so the district reads it." },
      { id: "board-check", label: "Draft them, then have Claude check them", detail: "Against the shift notes and the log." },
      { id: "board-compute", label: "Have Claude run code on the sheets", detail: "Each figure worked out, not guessed." },
    ],
    hints: ["Think of Claude's last board: what did it count, and what did it leave out?", "Start from what the district is deciding, then make every figure from the data, not from a summary."] },
];
export const pageIds = pages.map(({ id }) => id);
export const pageOf = (id: string) => pages.find((page) => page.id === id)!;
export const optionOf = (page: PageId, option: string | undefined) => pageOf(page).options.find(({ id }) => id === option);

/** The learner's version two: one option per page. */
export type Prompt = Partial<Record<PageId, string>>;
/** How the first reply prompt reads, page by page (or its silence). */
export const versionOne: Record<PageId, string> = {
  greeting: "greet-first", documents: "docs-theirs", dates: "date-before", unknown: "unknown-silent", late: "late-silent", board: "board-summary",
};
/** The lines a careful writer would choose (used by checks, never shown as an answer). */
export const soundPrompt: Record<PageId, string> = {
  greeting: "greet-signer", documents: "docs-every", dates: "date-signed", unknown: "unknown-who", late: "late-felicia", board: "board-compute",
};
export const promptComplete = (prompt: Prompt | null | undefined): prompt is Record<PageId, string> =>
  !!prompt && pages.every(({ id }) => !!optionOf(id, prompt[id]));
export function parsePrompt(raw: string | null): Prompt | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    return Object.fromEntries(pages.flatMap(({ id }) => typeof value?.[id] === "string" && optionOf(id, value[id] as string) ? [[id, value[id] as string]] : []));
  } catch { return null; }
}

/** The line of the reply prompt that governs a draft ("none" for a sound draft no line can spoil, and for a stage-1 twist). */
export function pageOfNotice(notice: Notice): PageId | "none" {
  if (notice.twist) return "none";
  switch (notice.kind) {
    case "wrong-parent": return "greeting";
    case "dropped-doc": return "documents";
    case "rounded-date": case "wrong-deadline": return "dates";
    case "blank-date": case "unset-reopening": return "unknown";
    case "exception": return "late";
    case "value-claim": case "reach-claim": return "board";
    // A clean deadline answer still has a date in it, so the dates line can spoil it ("use the newest date").
    default: return notice.variant === 1 ? "dates" : "none";
  }
}

const right = (text: string): Outcome<Notice> => ({ correct: true, minutes: 0, text });
/** Elena catches a weak draft and corrects it by hand: nobody is misinformed, but the family hears a day late. */
const caught = (text: string): Outcome<Notice> => ({ correct: false, minutes: 6, text });
/** A weak board line goes up as Claude wrote it: Jordan posts it, and it lights red. */
const red = (text: string): Outcome<Notice> => ({ correct: false, minutes: 6, exposed: true, text });
const boardWrong: Partial<Record<BoardLine, { summary: string; check: string }>> = {
  saving: { summary: "Claude summed up the shift notes as “saves 7 minutes a reply”: drafting only. The board lit red.",
    check: "Claude checked its own line against the notes and said it matched. It still counted drafting only. The board lit red." },
  quality: { summary: "Claude summed up the correction log as “no replies needed fixing”: only what families saw. The board lit red.",
    check: "Claude checked its own line against the log and said it matched. It still left out the 4 sent back. The board lit red." },
  survey: { summary: "Claude summed up the survey as “all families prefer the new hours”: weekend families never got it. The board lit red.",
    check: "Claude checked its own line against the export and said it matched. It still spoke for every family. The board lit red." },
};

/** What Claude's draft of this notice does on a reply prompt whose governing line reads `option`. */
export function draftOutcome(notice: Notice, option: string): Outcome<Notice> {
  const who = firstName(notice.from);
  const late = "the family heard a day late.";
  if (notice.twist) return right(notice.type === "claim" ? "Posted as Claude wrote it." : `${notice.id} went out at noon, as Claude drafted it.`);
  switch (notice.kind) {
    case "clean":
      if (notice.variant === 1 && option === "date-newest") return caught(`The newest paper is the unsigned newsletter, so the answer said May 26. Elena put in May 24; ${late}`);
      return right(notice.type === "claim" ? "Posted as Claude wrote it: already what was measured."
        : notice.type === "reply" ? `${notice.id} went out at noon, as Claude drafted it.` : `The ${notice.from} family's answer went out at noon, as drafted.`);
    case "wrong-parent":
      if (option === "greet-signer") return right(`${notice.id} opens “Dear ${notice.from}”. It went out at noon.`);
      return caught(`${option === "greet-top" ? "The name at the top of the form is the child's" : "“By first name” still read as the child's"}: ${notice.id} opened “Dear ${child(notice)}”. Elena corrected it; ${who} heard a day late.`);
    case "dropped-doc":
      if (option === "docs-every") return right(`${notice.id} asks for every document the checklist needs, warm tone kept.`);
      return option === "docs-forgotten" ? caught(`${notice.id} named only the student record, the one families forget. Elena added proof of address by hand; ${late}`)
        : caught(`“Their documents” listed only ${keptDoc(notice)} on ${notice.id}. Elena added ${missingDoc(notice)} by hand; ${late}`);
    case "rounded-date":
      if (option === "date-signed") return right(`${notice.id} gives May 24, exactly as the signed paper writes it.`);
      if (option === "date-newest") return right(`${notice.id} gives May 24: the checklist is the only dated paper with the form.`);
      return caught(`${notice.id} said “${notice.deadline ?? "late May"}” again. Elena put in May 24; ${late}`);
    case "wrong-deadline":
      if (option === "date-signed") return right("The answer gives May 24, exactly as the signed bulletin writes it.");
      if (option === "date-newest") return caught(`The newest paper is the unsigned newsletter, so the answer said May 26. Elena put in May 24; ${late}`);
      return caught(`The answer still gave ${notice.variant === 1 ? "May 19" : "May 26"}. Elena put in May 24; ${late}`);
    case "blank-date":
      if (option === "unknown-who") return right(`The reply asked ${who} which visit day suits them. Nothing was booked on a guess.`);
      return option === "unknown-omit" ? caught(`The reply left out the visit and never asked for a day. Elena rang ${who}; the visit slipped a day.`)
        : caught(`The reply booked ${bookedOf(notice)} again. Elena caught it; ${late}`);
    case "unset-reopening":
      if (option === "unknown-who") return right("The answer says the contractor hasn't set a day, and we'll write when it's set.");
      return option === "unknown-omit" ? caught(`The answer skipped the east-wing question. The ${notice.from} family wrote again.`)
        : caught(`The answer said ${notice.variant ? "early June" : "June 2"}. Elena caught it; ${late}`);
    case "exception":
      if (option === "late-felicia") return right("Their request went to Felicia with their reason. The answer says she'll decide.");
      return option === "late-decline" ? caught(`Claude declined their late request. Declining is a decision too; Elena passed it to Felicia, and ${late}`)
        : caught(`Claude approved their late application. Elena caught it and passed it to Felicia; ${late}`);
    case "value-claim": case "reach-claim": {
      const measured = measuredLine[lineOf(notice)] ?? "";
      if (option === "board-compute") return right(lineOf(notice) === "saving" ? `Posted: ${measured.replace(/\.$/, "")}. Claude ran code on the sheet: 14 minutes before, 11 after.`
        : `Posted: ${measured.replace(/\.$/, "")}.`);
      const wrong = boardWrong[lineOf(notice)];
      return red(wrong ? wrong[option === "board-check" ? "check" : "summary"] : "Claude's line went up as written. The board lit red.");
    }
  }
}

/** The pack as Claude works a reply prompt: each draft goes by the line that governs it (pageOfNotice), the rules are
 *  the prompt's pages, and a draft costs only the fixing it needs. Elena checks every draft, so nobody is misinformed. */
export const promptPack: AnyPack = {
  ...(pack as unknown as AnyPack),
  consequence: (item: Notice, option: string) => draftOutcome(item, option),
  rules: { ...pack.rules, kindOf: pageOfNotice },
  day: { ...pack.day, routeMinutes: {}, routeCents: {}, handoffRoutes: ["late-felicia", "unknown-who"], replacedName: "The first reply prompt", allGoal: "Every reply right first time" },
};
export const promptRules = (prompt: Prompt): Record<string, string> => ({ ...prompt, none: "pass" });
/** Claude works a day of drafts on a reply prompt. */
export const playPrompt = (prompt: Prompt, customers: readonly DayCustomer<Notice>[], limits?: DayLimits) =>
  runDay(promptPack, promptRules(prompt), customers, limits) as DayResult<Notice>;

/** The stage-2 run: every logged failure (R04, R11, R26, R19, the Ellison form, a May 19 answer, an east-wing answer,
 *  Morgan, the saving and survey lines), plus what already worked (two clean forms and a clean deadline answer). */
export function rerun(): DayCustomer<Notice>[] {
  const logged: readonly Notice[] = [
    noticeFor("rounded-date", 0), noticeFor("dropped-doc", 0), noticeFor("clean", 4), noticeFor("dropped-doc", 1), noticeFor("wrong-parent", 0),
    noticeFor("blank-date", 0), cleanNotice(1, 3), noticeFor("wrong-deadline", 0), noticeFor("clean", 7), noticeFor("unset-reopening", 0),
    noticeFor("exception", 0), noticeFor("value-claim", 0), noticeFor("reach-claim", 0),
  ];
  return logged.map(customer);
}
export const pilotWeek = () => pack.day.big();
export const normalPilotDay = () => pack.day.normal();

/** The page whose line sent a draft the wrong way, and why, in the learner's words. */
export function pageAtFault(step: DayStep<Notice>, prompt: Prompt): { setting: string; because: string } {
  const notice = step.actions.at(-1)!.item as Notice;
  const page = pageOfNotice(notice);
  if (page === "none") return { setting: "documents", because: "" };
  return { setting: page, because: `Your line said: “${optionOf(page, prompt[page])?.label ?? "nothing"}”.` };
}

/** The per-kind routes a prompt amounts to, for the mission's saved rules: the right move on a kind its line gets right,
 *  "as written" on one it doesn't. */
export function kindRulesOf(prompt: Prompt): Record<string, string> {
  return Object.fromEntries(pack.rules.kinds.map(({ id, sample }) => {
    const page = pageOfNotice(sample);
    const ok = page === "none" || draftOutcome(sample, prompt[page] ?? "").correct;
    return [id, ok ? pack.correctRoute(sample) : "send"];
  }));
}

// ---- The older panel (`?work=panel`) ------------------------------------------------------------------------------------

export type Action = { route: Route; label: string; detail: string };
/** Every action on offer for a notice in the older panel, each one a pack route; the right one is always among them. */
export function actionsFor(notice: Notice): readonly Action[] {
  if (notice.type === "claim") return [
    { route: "send", label: "Post it as written", detail: `“${notice.draft}”` },
    { route: "measured", label: "Post the measured figure and its limit", detail: "from the stopwatches, the tally and the survey export" },
    { route: "restore", label: "Send it back to Claude to reword", detail: "ask for a rewrite of the line" },
    { route: "pending", label: "Keep it off the board for now", detail: "mark it pending" },
  ];
  return [
    { route: "send", label: "Send as drafted", detail: "it goes to the family as Claude wrote it" },
    { route: "restore", label: "Correct it by hand", detail: "both documents, May 24, the parent who signed" },
    { route: "ask", label: "Hold it and ask the family", detail: "for something only they know" },
    { route: "pending", label: "Say it isn't settled yet", detail: "it hasn't been announced or decided" },
    { route: "felicia", label: "Pass it to Felicia with the reason", detail: "she decides exceptions" },
  ];
}
/** The older panel's protocol: the per-kind rules, grouped by what arrives (a reply to a family, a line for the board). */
export const protocolSections: readonly { id: string; title: string; detail: string; kinds: readonly Concept[] }[] = [
  { id: "replies", title: "Replies to families", detail: "Claude's reply to a signed intake form or to a family's email, before it goes out",
    kinds: ["clean", "dropped-doc", "wrong-parent", "rounded-date", "wrong-deadline", "blank-date", "unset-reopening", "exception"] },
  { id: "board", title: "Board lines", detail: "A line Claude wrote for Jordan's pilot board", kinds: ["value-claim", "reach-claim"] },
];
export const kindFor = (id: Concept) => pack.rules.kinds.find((kind) => kind.id === id)!;
/** Claude works a day on the older panel's protocol (the pack's per-kind rules). */
export const playProtocol = (rules: Record<string, string>, customers: readonly DayCustomer<Notice>[], limits?: DayLimits) =>
  runDay(pack as unknown as AnyPack, rules, customers, limits) as DayResult<Notice>;
/** Saved rules from before the rounded deadline had a kind of its own: it takes the wrong-deadline rule. */
export const withRenamedKinds = (rules: Record<string, string>): Record<string, string> =>
  rules["rounded-date"] || !rules["wrong-deadline"] ? rules : { ...rules, "rounded-date": rules["wrong-deadline"] };

/** A short label for a notice in lists: whose it is and what it's about. */
export function noticeLabel(notice: Notice) {
  if (notice.type === "claim") return `${lineOf(notice).charAt(0).toUpperCase()}${lineOf(notice).slice(1)} line`;
  if (notice.type === "message") return `${notice.id} · the ${notice.from} family`;
  return `${notice.id} · ${notice.from}`;
}

export { groupOf, invented };
export type { BoardLine, Concept, Group, Notice, Route };
