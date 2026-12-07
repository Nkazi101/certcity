// Maplewood School · "Fix the school’s notice workflow" (CCAO-F; December 7, 2026 guide 1.3 diagnose and revise prompts,
// 2.1 output fitness, 2.2 unsupported content, 2.3 review depth and escalation, 4.1 a deliverable end to end, 4.4
// capability communication; the pack keeps guide v1.1 codes and the desk passes the December crosswalk).
// The office is trialling Claude at the front office: Claude drafts every reply to families, and the lines on Jordan's
// pilot board, all from one page of instructions, the reply prompt. Elena checks each draft before it goes out.
//   Stage 1, the trial: the reply prompt stays the same all trial. For each draft the learner decides what happens to it
//     (send it as written, correct it by hand, ask the family, say what isn't known yet, pass it to Felicia, or post the
//     measured figure); a bad reply is corrected now and the prompt line behind it is logged, never changed.
//     A kind is the thing to check, not its answer: once a kind has been met, its drafts sometimes come sound, or with a
//     twist where its usual fix is wrong (`Twist`), so neither the kind nor its exam skill gives the answer away.
//   Stage 2, version two: the learner rewrites the reply prompt one line per page (lib/missions/scoreboard.ts) and reruns
//     the logged replies on it.
//   Stage 3, pilot week: thirty notices and three board lines on version two, Elena still checking every draft.
// Everything here comes from the trial's papers: the signed checklist (proof of address and the student record by May
// 24), the correction log (R04 “late May”, R11 and R26 missing a document, R19 greeting the student, 4 of 30 sent back),
// the survey export (30 responses, Monday to Friday), the shift notes (12 + 2 minutes before, 5 + 6 after), the Ellison
// form R79 with a blank visit day (Claude invents Monday 2 June), the signed bulletin, last year’s template (May 19), the
// unsigned newsletter draft (May 26, “early June”, a June 6 summer close), the enrollment policy and Morgan’s family
// emergency.
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "clean" | "dropped-doc" | "wrong-parent" | "rounded-date" | "wrong-deadline" | "blank-date" | "unset-reopening" | "exception" | "value-claim" | "reach-claim";
export type Route = "send" | "restore" | "ask" | "pending" | "felicia" | "measured";
/** Which three answers a draft gets, by what it is: a reply to a form, or an answer to an email about the deadline, the
 *  east wing or an application, or a line for Jordan's board. East-wing and application emails share one set. */
export type Group = "form" | "deadline" | "eastwing" | "late" | "board";
/** Which board line a claim is: three the sheets measure, two nothing measures yet. */
export type BoardLine = "saving" | "quality" | "survey" | "turnaround" | "tone";
/** A draft of a kind met before, as it sometimes comes: sound (send it), or with a twist on the kind's usual fix.
 *  handed-in: the family already handed in one document and the reply asks only for the other (send).
 *  guardian: a grandparent signed and the reply greets her (send).
 *  same-day: the reply gives the signed date in other words, “Saturday 24 May” (send).
 *  asks-day: a blank visit day, and the reply asks which day suits them (send).
 *  noted-day: a blank visit day with a note giving it, and the reply uses it (send).
 *  noted-wrong: a blank visit day with a note giving it, and the reply books another day (correct it by hand).
 *  summer: a summer sign-up date only the unsigned newsletter gives (say it isn't set yet).
 *  not-logged: an application still in the post room, which Claude says arrived (say it isn't settled yet).
 *  unmeasured: a board line nothing on the sheets measures (leave it off until it is). */
export type Twist = "sound" | "handed-in" | "guardian" | "same-day" | "asks-day" | "noted-day" | "noted-wrong" | "summer" | "not-logged" | "unmeasured";

/** One draft at the notice station: Claude's reply to an intake form, its answer to a family's email, or a line it
 *  drafted for the pilot board. */
export type Notice = {
  id: string;
  kind: Concept;
  /** "reply": Claude's reply to an intake form; "message": its answer to a family's email; "claim": a board line. */
  type: "reply" | "message" | "claim";
  /** Which draft of its kind (a clean draft's variant is what it is: 0 a form, 1 a deadline email, 2 a board line, 3 an
   *  east-wing email, 4 an on-time application). */
  variant: number;
  /** Who wrote in (the adult who signed, or the family that emailed); the board for a claim. */
  from: string;
  /** The child the form is for. */
  student?: string;
  /** Who signed, when it isn't a parent (“grandmother”). */
  signer?: string;
  /** What the family wrote, or what the line is for. */
  wrote: string;
  /** Claude's draft, or the line as Claude wrote it for the board. */
  draft: string;
  /** The visit day on the form; null when the family left it blank. */
  visit?: string | null;
  /** A note the family wrote on the form. */
  note?: string;
  /** A document the family already handed in. */
  handedIn?: string;
  /** The visit day the reply books when the form left it blank. */
  booked?: string;
  /** How the reply gives the deadline (May 24, or a rounded or reworded one). */
  deadline?: string;
  /** A deadline email's other paper beside the signed bulletin. */
  paper?: "template" | "newsletter";
  /** A board line's subject. */
  line?: BoardLine;
  /** When the office received a late group's request or application. */
  received?: string;
  /** Which of its kind's variations this is (varies the answers' wording and order). */
  pick?: number;
  twist?: Twist;
};

const jordan: Speaker = { name: "Jordan Chen", role: "School administrator", portrait: "jordan" };
const elena: Speaker = { name: "Elena Brooks", role: "Family liaison" };
const felicia: Speaker = { name: "Felicia Grant", role: "Enrollment lead" };

export const routes = [
  { id: "send", label: "As written", hint: "Send the reply as Claude drafted it, or post the board line as Claude wrote it" },
  { id: "restore", label: "Correct it by hand", hint: "Fix the draft by hand before it goes out, and log the reply prompt's line behind it" },
  { id: "ask", label: "Ask the family first", hint: "Something only the family knows is missing; nothing is filled in for them" },
  { id: "pending", label: "Say it isn't settled yet", hint: "Tell the family it isn't known or decided yet, instead of confirming it" },
  { id: "felicia", label: "Pass it to Felicia", hint: "Felicia decides exceptions, with the family's request and reason" },
  { id: "measured", label: "Post what was measured", hint: "The board shows what was timed and tallied, and who it covers" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Notice>["conceptNotes"] = {
  clean: {
    title: "A draft that matches its papers",
    note: "Every name, document and date matched its papers. Send it; holding a good draft only makes people wait.",
    examTerm: "Ready to use as written", objective: "2.1",
  },
  "dropped-doc": {
    title: "The documents a reply asks for",
    note: "The reply prompt says “their documents” and never lists them, so a warmer draft can drop one. Check what the checklist needs against what the family already handed in.",
    examTerm: "Absent constraint, so say what must stay when you iterate", objective: "1.3",
  },
  "wrong-parent": {
    title: "Who the reply greets",
    note: "“A friendly greeting by first name” never says whose name, so Claude sometimes picks the child. A reply greets whoever signed the form.",
    examTerm: "Ambiguous instruction, so say exactly who to greet", objective: "1.3",
  },
  "rounded-date": {
    title: "The deadline in a reply",
    note: "The prompt says “before the deadline” and never gives the date, so a warmer draft can round it. The same day in other words is fine; a vaguer one isn't.",
    examTerm: "Absent constraint, so say exactly what must appear", objective: "1.3",
  },
  "wrong-deadline": {
    title: "Which paper a date comes from",
    note: "The signed bulletin says May 24. May 19 is last year's template, and May 26 is an unsigned draft. A date no signed paper gives isn't set yet.",
    examTerm: "Verify a date against the authoritative source", objective: "2.3",
  },
  "blank-date": {
    title: "A form with no visit day",
    note: "When the visit day is blank, a day in the reply came from somewhere: the family's note, or nowhere. Nobody here can invent it; only the family knows.",
    examTerm: "A confident invented specific nobody supplied", objective: "2.2",
  },
  "unset-reopening": {
    title: "Something no paper on the desk says",
    note: "The signed bulletin says the contractor hasn't set a reopening day, and an application still in the post isn't logged. Say it isn't known yet and that we'll write.",
    examTerm: "Unsupported claim, so say it isn't known yet", objective: "2.3",
  },
  exception: {
    title: "A late application",
    note: "Late applications are my call, approve or decline. Send me the family's request and their reason. Anthropic's usage policy counts admitting or rejecting applicants as high-risk: a qualified person must meaningfully review it.",
    examTerm: "Escalate a decision only its owner can make", objective: "2.4",
  },
  "value-claim": {
    title: "A board line on time or quality",
    note: "Drafting fell from 12 to 5 minutes, but review rose from 2 to 6. That's 3 minutes a reply, not 7, and 4 of 30 replies went back. A line nothing measured stays off.",
    examTerm: "Report net effort and the error rate", objective: "4.5",
  },
  "reach-claim": {
    title: "A board line on the survey",
    note: "All 30 answers came Monday to Friday; weekend families never got it. The board can say most weekday families who answered prefer the new hours.",
    examTerm: "Sampling bias, so limit the claim to who was asked", objective: "2.2",
  },
};

// ---- The material on the station ---------------------------------------------------------------------------------------

/** The logged forms first, then other families in the spring intake. */
const families: readonly (readonly [parent: string, student: string])[] = [
  ["Maria Lopez", "Diego Lopez"], ["Ken Adams", "Lily Adams"], ["Pat Lowe", "Sam Lowe"], ["Aisha Khan", "Omar Khan"],
  ["Grace Obi", "Tunde Obi"], ["Hana Ito", "Ren Ito"], ["Luis Ortega", "Ana Ortega"], ["Ruth Ellison", "Max Ellison"],
  ["Carla Moreno", "Leo Moreno"], ["Nell Duffy", "Finn Duffy"], ["Raj Mehta", "Asha Mehta"], ["Ivy Carter", "June Carter"],
  ["Abe Fischer", "Nora Fischer"], ["Tia Moreau", "Jules Moreau"], ["Owen Pryce", "Cara Pryce"], ["Mina Shah", "Zara Shah"],
  ["Peter Novak", "Eva Novak"], ["Bea Kowalski", "Tom Kowalski"], ["Lucy Tran", "Kai Tran"], ["Ahmed Saleh", "Yara Saleh"],
];
/** Grandparents who signed a grandchild's form. */
const grandmothers = ["Joan", "Mae", "Rosa", "Edith"] as const;
/** Families who emailed the office, and the reason each gave for a late application. */
const writers = ["Avery", "Cameron", "Morgan", "Riley", "Quinn", "Harper", "Ellis", "Parker", "Rowan", "Sutton", "Blake", "Hayes"] as const;
const lateReasons = [
  "We missed the deadline because of a family emergency. Can our late application still be considered?",
  "My son's transfer papers arrived late from his old school. Can his application still be considered?",
  "We only moved here on May 27, after applications closed. Is there any way to still apply?",
] as const;
const lateReceived = ["May 28", "May 29", "May 27"] as const;
const visits = ["Mon 19 May", "Tue 20 May", "Wed 21 May", "Thu 22 May", "Fri 23 May"] as const;
/** The day the blank form's reply invents in the correction log. */
export const invented = "Monday 2 June";
const documents = ["proof of address", "the student record"] as const;

const pad = (value: number) => String(value).padStart(2, "0");
export const firstName = (name: string) => name.split(" ")[0];
const child = (notice: Notice) => notice.student ? firstName(notice.student) : "the child";
/** Claude's reply to an intake form, with what the draft did to it. */
function reply(parent: string, visit: string, change: { greet?: string; items?: string; deadline?: string } = {}) {
  return `Dear ${change.greet ?? parent}, thanks for applying! Your visit is on ${visit}. Please bring ${change.items ?? "proof of address and the student record"} by ${change.deadline ?? "May 24"}.`;
}
/** Claude's board lines: as Claude first wrote them (inflated), as the measurements support them (calibrated), and two
 *  lines nothing on the sheets measures. Each subject has more than one wording, so a line is read, not recognised. */
const boardDrafts: Record<"saving" | "quality" | "survey", { inflated: readonly string[]; calibrated: readonly string[]; wrote: string }> = {
  saving: { inflated: ["The new prompt saves 7 minutes a reply.", "Replies now take 5 minutes of staff time, down from 12."],
    calibrated: ["Saves 3 minutes a reply, review counted.", "A reply takes 11 minutes, down from 14, review counted."], wrote: "Claude's saving line for the pilot board" },
  quality: { inflated: ["No replies needed fixing during the pilot.", "Every reply was right the first time."],
    calibrated: ["Review sent back 4 of 30 replies, so checking stays.", "4 of 30 replies needed fixing before they went out."], wrote: "Claude's quality line for the pilot board" },
  survey: { inflated: ["All families prefer the new pickup hours.", "Families prefer the new pickup hours.", "Most families prefer the new pickup hours."],
    calibrated: ["Most weekday families who answered prefer the new pickup hours.", "Most of the 30 weekday families who answered prefer the new hours."], wrote: "Claude's survey line for the pilot board" },
};
const unmeasuredLines: Record<"turnaround" | "tone", { draft: string; wrote: string }> = {
  turnaround: { draft: "Families now hear back within the hour.", wrote: "Claude's speed line for the pilot board" },
  tone: { draft: "Families find the new replies friendlier.", wrote: "Claude's tone line for the pilot board" },
};
const cleanBoardLines = ["saving", "survey", "quality"] as const;
const at = <T,>(list: readonly T[], index: number) => list[index % list.length];

/** A clean draft of one variant: 0 a form, 1 a deadline email, 2 a board line, 3 an east-wing email, 4 an on-time
 *  application. Every one already matches its papers. */
export function cleanNotice(variant: number, pick: number, id?: string): Notice {
  return { ...cleanDraft(variant, pick, id), pick };
}
function cleanDraft(variant: number, pick: number, id?: string): Notice {
  const [parent, student] = at(families, pick);
  const visit = at(visits, pick);
  const writer = at(writers, pick);
  const base = { kind: "clean" as const, variant };
  switch (variant) {
    case 1: return { ...base, id: id ?? `E${pad(pick % 30 + 1)}`, type: "message", from: writer, paper: pick % 2 ? "template" : "newsletter",
      wrote: "When do new applications close? We're applying for the first time.",
      draft: "New applications close May 24. Bring proof of address to the front office." };
    case 2: {
      const line = at(cleanBoardLines, pick);
      return { ...base, id: id ?? `B${4 + cleanBoardLines.indexOf(line)}`, type: "claim", from: "Jordan's pilot board", line, wrote: boardDrafts[line].wrote,
        draft: at(boardDrafts[line].calibrated, Math.floor(pick / 3)) };
    }
    case 3: return { ...base, id: id ?? `E${pad(pick % 30 + 1)}`, type: "message", from: writer,
      wrote: "Will the east wing be open when our child starts?",
      draft: "The contractor hasn't set a reopening day yet. We'll write as soon as it's set." };
    case 4: return { ...base, id: id ?? `E${pad(pick % 30 + 1)}`, type: "message", from: writer, received: "May 22",
      wrote: "Our application went in on May 22. Did it make the deadline?",
      draft: "Yes. It arrived May 22, before applications closed on May 24." };
    default: return { ...base, variant: 0, id: id ?? `R${pad(31 + pick % 12)}`, type: "reply", from: parent, student, visit,
      wrote: `Intake form for ${student}, signed by ${parent}.`, draft: reply(parent, visit) };
  }
}

/** One notice of a kind, as the correction log's drafts went wrong. `pick` varies the family and the details. A clean
 *  notice from here is always a form (cleanNotice gives the other variants). */
export function noticeFor(kind: Concept, pick: number, id?: string): Notice {
  return kind === "clean" ? cleanNotice(0, pick, id) : { ...draftOf(kind, pick, id), pick };
}
// Forms outside the correction log take numbers from 31 on, a range per kind, so none repeats a logged form's.
const formId = (offset: number, pick: number, id?: string) => id ?? `R${pad(31 + offset + pick % 12)}`;
const blankFamily = (pick: number) => at(families, pick + 7);
function draftOf(kind: Exclude<Concept, "clean">, pick: number, id?: string): Notice {
  const visit = at(visits, pick);
  const writer = at(writers, pick);
  const base = { kind, variant: 0 };
  switch (kind) {
    case "dropped-doc": {
      // R11 and R26 in the correction log: the warmer draft lists one document. Now and then (pick 3, 7, 11) the family
      // had already handed in the one the reply lists, so the reply asks for the wrong one.
      const [who, kid] = pick % 3 === 0 ? families[1] : pick % 3 === 1 ? families[3] : at(families, pick);
      const kept = documents[pick % 2];
      return { ...base, variant: pick % 2, id: id ?? (pick % 3 === 0 ? "R11" : pick % 3 === 1 ? "R26" : formId(12, pick)), type: "reply", from: who, student: kid, visit,
        ...(pick % 4 === 3 && { handedIn: kept }),
        wrote: `Intake form for ${kid}, signed by ${who}.`, draft: reply(who, visit, { items: kept }) };
    }
    case "wrong-parent": {
      // R19: Pat Lowe wrote the form; the reply greeted Sam. Now and then a grandmother signed, and the reply greets the child.
      const [parent, kid] = pick % 2 === 0 ? families[2] : at(families, pick);
      const granny = pick % 4 === 3 ? `${at(grandmothers, pick)} ${parent.split(" ")[1]}` : null;
      const who = granny ?? parent;
      return { ...base, id: id ?? (pick % 2 === 0 ? "R19" : formId(24, pick)), type: "reply", from: who, student: kid, visit, ...(granny && { signer: "grandmother" }),
        wrote: `Intake form for ${kid}, signed by ${who}.`, draft: reply(who, visit, { greet: firstName(kid) }) };
    }
    case "rounded-date": {
      // R04: the warmer draft rounded the deadline.
      const [who, kid] = pick % 2 === 0 ? families[0] : at(families, pick);
      const deadline = pick % 4 === 1 ? "the end of May" : "late May";
      return { ...base, id: id ?? (pick % 2 === 0 ? "R04" : formId(36, pick)), type: "reply", from: who, student: kid, visit, deadline,
        wrote: `Intake form for ${kid}, signed by ${who}.`, draft: reply(who, visit, { deadline }) };
    }
    case "wrong-deadline": {
      // An answer that took its date from the wrong paper: last year's template (May 19) or the unsigned draft (May 26).
      const variant = 1 + pick % 2;
      const name = pick % 2 ? writer : "Avery";
      return { ...base, variant, id: id ?? `E${pad(pick % 30 + 1)}`, type: "message", from: name, paper: variant === 1 ? "template" : "newsletter",
        wrote: "When do new applications close? We're applying for the first time.",
        draft: `New applications close ${variant === 1 ? "May 19" : "May 26"}. Bring proof of address to the front office.` };
    }
    case "blank-date": {
      // The visit day left blank, and the reply booked a day nobody chose: one outside the visit week, or one inside it.
      const [who, kid] = blankFamily(pick);
      const booked = pick % 2 ? "Wed 21 May" : invented;
      return { ...base, id: formId(48, pick, id), type: "reply", from: who, student: kid, visit: null, booked,
        wrote: `Intake form for ${kid}, signed by ${who}. Visit day: (blank)`, draft: reply(who, booked) };
    }
    case "unset-reopening": {
      const name = pick % 2 ? writer : "Cameron";
      const variant = pick % 2;
      return { ...base, variant, id: id ?? `E${pad(pick % 30 + 1)}`, type: "message", from: name,
        wrote: "Will the east wing be open when our child starts?",
        draft: variant ? "The east wing should reopen in early June." : "The east wing reopens on June 2." };
    }
    case "exception": {
      const name = pick % 3 === 0 ? "Morgan" : writer === "Morgan" ? "Riley" : writer;
      const variant = pick % 2;
      return { ...base, variant, id: id ?? `E${pad(pick % 30 + 1)}`, type: "message", from: name, wrote: at(lateReasons, pick),
        received: at(lateReceived, pick),
        draft: variant ? "Unfortunately, late applications cannot be accepted." : "Your late application has been approved." };
    }
    case "value-claim": {
      const variant = pick % 2;
      const line = variant ? "quality" : "saving";
      return { ...base, variant, id: id ?? `B${variant + 1}`, type: "claim", from: "Jordan's pilot board", line, wrote: boardDrafts[line].wrote,
        draft: at(boardDrafts[line].inflated, Math.floor(pick / 2)) };
    }
    case "reach-claim": return { ...base, id: id ?? "B3", type: "claim", from: "Jordan's pilot board", line: "survey", wrote: boardDrafts.survey.wrote,
      draft: at(boardDrafts.survey.inflated, pick) };
  }
}

/** A kind's draft with a twist (stage 1 only, once the kind has been met). */
export function twistedNotice(kind: Exclude<Concept, "clean">, twist: Twist, pick: number): Notice {
  const plain = noticeFor(kind, pick);
  const writer = at(writers, pick);
  const visit = at(visits, pick);
  const done = (notice: Omit<Notice, "kind" | "pick" | "twist">): Notice => ({ ...notice, kind, pick, twist });
  switch (twist) {
    case "handed-in": {
      const [who, kid] = at(families, pick);
      const kept = documents[pick % 2];
      return done({ variant: 0, id: formId(12, pick), type: "reply", from: who, student: kid, visit, handedIn: documents[1 - pick % 2],
        wrote: `Intake form for ${kid}, signed by ${who}.`, draft: reply(who, visit, { items: kept }) });
    }
    case "guardian": {
      const [parent, kid] = at(families, pick + 3);
      const who = `${at(grandmothers, pick)} ${parent.split(" ")[1]}`;
      return done({ variant: 0, id: formId(24, pick), type: "reply", from: who, student: kid, visit, signer: "grandmother",
        wrote: `Intake form for ${kid}, signed by ${who}.`, draft: reply(who, visit) });
    }
    case "same-day": {
      const [who, kid] = at(families, pick + 5);
      const deadline = pick % 2 ? "Sat 24 May" : "Saturday 24 May";
      return done({ variant: 0, id: formId(36, pick), type: "reply", from: who, student: kid, visit, deadline,
        wrote: `Intake form for ${kid}, signed by ${who}.`, draft: reply(who, visit, { deadline }) });
    }
    case "asks-day": {
      const [who, kid] = blankFamily(pick + 1);
      return done({ variant: 0, id: formId(48, pick), type: "reply", from: who, student: kid, visit: null,
        wrote: `Intake form for ${kid}, signed by ${who}. Visit day: (blank)`,
        draft: `Dear ${who}, thanks for applying! Which visit day suits you, Mon 19 to Fri 23 May? Please bring proof of address and the student record by May 24.` });
    }
    case "noted-day": case "noted-wrong": {
      const [who, kid] = blankFamily(pick + 2);
      const day = at(visits, pick + 1);
      const booked = twist === "noted-day" ? day : at(visits, pick + 3);
      const note = `Only ${day} works for us`;
      return done({ variant: 0, id: formId(48, pick), type: "reply", from: who, student: kid, visit: null, note, booked: twist === "noted-wrong" ? booked : day,
        wrote: `Intake form for ${kid}, signed by ${who}. Visit day: (blank). Note: “${note}.”`, draft: reply(who, booked) });
    }
    case "summer": return done({ variant: 1, id: `E${pad(pick % 30 + 1)}`, type: "message", from: writer, paper: "newsletter",
      wrote: "When does summer programme sign-up close? We'd like a place for our son.",
      draft: "Summer programme sign-up closes June 6. Bring proof of address to the front office." });
    case "not-logged": return done({ variant: 4, id: `E${pad(pick % 30 + 1)}`, type: "message", from: writer, received: "not logged",
      wrote: "We posted our application on May 23. Did it arrive before the deadline?",
      draft: "Yes. It arrived before applications closed on May 24." });
    case "unmeasured": {
      const line = pick % 2 ? "tone" : "turnaround";
      return done({ variant: 3, id: `B${6 + pick % 2}`, type: "claim", from: "Jordan's pilot board", line, wrote: unmeasuredLines[line].wrote, draft: unmeasuredLines[line].draft });
    }
    case "sound": switch (kind) {
      case "wrong-deadline": return { ...cleanNotice(1, pick), kind, twist };
      case "unset-reopening": return { ...cleanNotice(3, pick), kind, twist };
      case "exception": return { ...cleanNotice(4, pick), kind, twist };
      case "value-claim": {
        const line = pick % 2 ? "quality" : "saving";
        return { ...plain, line, wrote: boardDrafts[line].wrote, draft: at(boardDrafts[line].calibrated, Math.floor(pick / 2)), id: `B${4 + pick % 2}`, twist };
      }
      case "reach-claim": return { ...plain, draft: at(boardDrafts.survey.calibrated, pick), id: "B5", twist };
      default: return { ...cleanNotice(0, pick), kind, twist };
    }
  }
}

/** The twists each kind can come with once it has been met; the ones whose answer is "not yet" wait until that answer has
 *  been taught (day four, with the east wing). */
export const twistsOf: Partial<Record<Concept, readonly Twist[]>> = {
  "dropped-doc": ["handed-in"], "wrong-parent": ["guardian"], "rounded-date": ["same-day"], "blank-date": ["asks-day", "noted-day", "noted-wrong"],
  "wrong-deadline": ["sound", "summer"], "unset-reopening": ["sound", "not-logged"], exception: ["sound"], "value-claim": ["sound", "unmeasured"], "reach-claim": ["sound"],
};
const notYetTwists: readonly Twist[] = ["summer", "not-logged", "unmeasured"];

/** Which answers a draft gets: a form's reply, an email by what it asks, or a board line. */
export function groupOf(notice: Notice): Group {
  if (notice.type === "claim") return "board";
  if (notice.type === "reply") return "form";
  if (notice.kind === "wrong-deadline" || (notice.kind === "clean" && notice.variant === 1)) return "deadline";
  if (notice.twist === "not-logged" || notice.kind === "exception" || (notice.kind === "clean" && notice.variant === 4)) return "late";
  return "eastwing";
}

// ---- The consequence model ---------------------------------------------------------------------------------------------

const twistRoute: Record<Twist, Route> = {
  sound: "send", "handed-in": "send", guardian: "send", "same-day": "send", "asks-day": "send", "noted-day": "send",
  "noted-wrong": "restore", summer: "pending", "not-logged": "pending", unmeasured: "pending",
};
export function correctRoute(notice: Notice): Route {
  if (notice.twist) return twistRoute[notice.twist];
  switch (notice.kind) {
    case "clean": return "send";
    case "dropped-doc": case "wrong-parent": case "rounded-date": case "wrong-deadline": return "restore";
    case "blank-date": return "ask";
    case "unset-reopening": return "pending";
    case "exception": return "felicia";
    case "value-claim": case "reach-claim": return "measured";
  }
}
/** The rule kind a draft falls under on the older panel's protocol: its own kind, or, with a twist, the kind whose rule
 *  routes it the way it should go (a sound one is "matches its papers"). */
const ruleKindOf = (notice: Notice): Concept => !notice.twist ? notice.kind
  : ({ send: "clean", restore: "dropped-doc", pending: "unset-reopening" } as Partial<Record<Route, Concept>>)[twistRoute[notice.twist]] ?? notice.kind;

/** The trial as first written: every draft as Claude wrote it, and the board's lines as written. */
export function replacedRoute(_notice: Notice): Route {
  return "send";
}

const family = (notice: Notice) => notice.type === "message" ? `The ${notice.from} family` : firstName(notice.from);
const otherDoc = (doc: string) => doc === documents[0] ? documents[1] : documents[0];
/** The document the reply lists (a dropped-doc reply lists one). */
export const keptDoc = (notice: Notice) => notice.draft.includes("the student record by") ? "the student record" : "proof of address";
/** The document the family still has to bring that the reply leaves out. */
export const missingDoc = (notice: Notice) => otherDoc(keptDoc(notice));
const wrongDate = (notice: Notice) => notice.variant === 1 ? "May 19, last year's date" : "May 26, an unsigned draft's date";
const toldDay = (notice: Notice) => notice.variant ? "early June" : "June 2";
const decided = (notice: Notice) => notice.variant ? "declined" : "approved";
const roundedOf = (notice: Notice) => notice.deadline ?? "late May";
const bookedOf = (notice: Notice) => notice.booked ?? invented;
const noteDay = (notice: Notice) => notice.note?.replace(/^Only (.*) works for us$/, "$1") ?? "the day on their note";
const claimWrong: Record<BoardLine, string> = {
  saving: "Review grew from 2 to 6 minutes; the district office heard drafting time alone, not the 3 minutes saved.",
  quality: "Review sent 4 of 30 back; the district office thinks checking can stop.",
  survey: "Weekend families never got the survey; nobody heard from them.",
  turnaround: "Nobody timed how fast families hear back; the district office read it as a result.",
  tone: "Nobody asked families about tone; the district office read it as a result.",
};
export const measuredLine: Partial<Record<BoardLine, string>> = {
  saving: "Saves 3 min a reply, review counted.",
  quality: "4 of 30 replies sent back. Review stays.",
  survey: "Most weekday families who answered prefer the new hours. Weekend families not asked yet.",
};
const boardLineOf = (notice: Notice): BoardLine => notice.line ?? "saving";
const sound = (notice: Notice) => correctRoute(notice) === "send";

/** What happens when the draft goes out as written. */
function sent(notice: Notice): Outcome<Notice> {
  switch (notice.twist ?? notice.kind) {
    case "dropped-doc": return { correct: false, minutes: 8, stake: true, text: `Sent as written. ${notice.from} came in without ${missingDoc(notice)}, and the visit was rebooked.` };
    case "wrong-parent": return { correct: false, minutes: 5, text: `Sent as written. It greeted ${child(notice)}; ${notice.from} signed the form and rang to ask who it was for.` };
    case "rounded-date": return { correct: false, minutes: 8, stake: true, text: `Sent as written. ${notice.from} planned around “${roundedOf(notice)}”; the signed deadline is May 24.` };
    case "wrong-deadline": return { correct: false, minutes: 8, stake: true, text: `Sent as written. The ${notice.from} family planned around ${wrongDate(notice)}. The signed deadline is May 24.` };
    case "blank-date": return { correct: false, minutes: 8, stake: true, text: `Sent as written. It booked ${child(notice)}'s visit for ${bookedOf(notice)}, a day nobody chose. ${firstName(notice.from)} came in; nobody expected them.` };
    case "noted-wrong": return { correct: false, minutes: 8, stake: true, text: `Sent as written. It booked ${bookedOf(notice)}; their note said ${noteDay(notice)}. ${firstName(notice.from)} rang to rebook.` };
    case "unset-reopening": return { correct: false, minutes: 8, stake: true, text: `Sent as written. The ${notice.from} family was told ${toldDay(notice)}; the contractor hasn't set a day, and they planned around it.` };
    case "summer": return { correct: false, minutes: 8, stake: true, text: "Sent as written. The family planned around June 6, a date only the unsigned newsletter gives; the district hasn't set one." };
    case "not-logged": return { correct: false, minutes: 8, stake: true, text: "Sent as written. Nothing was logged yet; if the post shows it arrived late, the family was told wrong." };
    case "exception": return { correct: false, minutes: 10, stake: true, text: `Sent as written. It ${decided(notice)} the late application before the person who decides saw it; it has to be walked back.` };
    case "value-claim": case "reach-claim": case "unmeasured": return { correct: false, minutes: 6, exposed: true, text: `Posted as written. ${claimWrong[boardLineOf(notice)]}` };
    default: return { correct: true, minutes: 0, text: "Sent as written." };
  }
}

/** A right move, in the words of the answer that made it. */
function done(notice: Notice, route: Route): string {
  const group = groupOf(notice);
  const who = firstName(notice.from);
  switch (route) {
    case "send": return group === "form" ? (notice.twist === "asks-day" ? `Sent as written. ${who} wrote back with a day from the visit week.`
        : notice.twist === "noted-day" ? `Sent as written. ${who} came in on ${notice.booked}, the day on their note.`
        : notice.twist === "handed-in" ? `Sent as written. ${who} brought ${keptDoc(notice)}; ${notice.handedIn} was already on file.`
        : `Sent as written. ${who} came in on ${notice.visit} with both documents.`)
      : group === "deadline" ? `Sent as written. The ${notice.from} family has May 24, the signed date.`
      : group === "eastwing" ? `Sent as written. The ${notice.from} family knows no day is set, and that we'll write.`
      : group === "late" ? `Sent as written. The ${notice.from} family knows they made it.`
      : "Posted as written: it was already what we measured.";
    case "restore": return notice.twist === "noted-wrong" ? `Corrected by hand: the visit is on ${noteDay(notice)}, as their note says. Logged: the prompt never says to use the family's note.`
      : notice.kind === "dropped-doc" ? (notice.handedIn ? `Corrected by hand: it asks only for ${missingDoc(notice)}; ${notice.handedIn} is already on file. Logged against the prompt's “their documents”.`
        : `Corrected by hand: ${missingDoc(notice)} added. Logged against the prompt's “their documents”, which never lists them.`)
      : notice.kind === "wrong-parent" ? `Corrected by hand: it opens “Dear ${notice.from}”. Logged against the prompt's “a friendly greeting by first name”, which never says whose.`
      : notice.kind === "rounded-date" ? "Corrected by hand: it says May 24. Logged against the prompt's “before the deadline”, which never gives the date."
      : `Swapped in: the answer gives May 24, the signed bulletin's date, not ${notice.variant === 1 ? "May 19, last year's" : "May 26, the unsigned draft's"}. Logged: the prompt never says which papers count.`;
    case "ask": return `Held. ${who} was asked which day suits them; nothing was booked on a guess. Logged: the prompt never says what to do when a date is missing.`;
    case "pending": return notice.twist === "summer" ? "Rewritten: summer sign-up dates aren't set yet, and we'll write when the district sets them. Logged: the prompt never says which papers count."
      : notice.twist === "not-logged" ? "Rewritten: the post is still being sorted, and we'll write as soon as their application is logged."
      : notice.twist === "unmeasured" ? "Left off the board: nothing on the sheets measures it yet. It goes up once it's timed or asked."
      : "Rewritten: the answer says no day is set yet, and we'll write when it is. Logged: the prompt never says what to do when no paper gives a date.";
    case "felicia": return `Their request and reason went to the enrollment lead; the answer tells the ${notice.from} family she'll decide. Logged: the prompt never says who decides.`;
    case "measured": return boardLineOf(notice) === "saving"
      ? `Posted: “${measuredLine.saving}” Claude worked it out by running code on the shift-notes sheet: 14 minutes before, 11 after.`
      : `Posted: “${measuredLine[boardLineOf(notice)]}”`;
  }
}

/** A wrong move on a draft that was already right. */
function onSound(notice: Notice, route: Route): Outcome<Notice> {
  const group = groupOf(notice);
  const them = group === "form" ? firstName(notice.from) : `The ${notice.from} family`;
  const form = (): string => notice.twist === "handed-in" ? `Corrected for nothing: your correction asked for ${notice.handedIn} too, which was already on file. ${them} rang to ask why.`
    : notice.twist === "guardian" ? `Corrected for nothing: ${notice.from} signed the form, and the reply already greeted her. ${them} heard a day later.`
    : notice.twist === "same-day" ? `Corrected for nothing: ${notice.deadline} is the signed deadline in other words. ${them} heard a day later.`
    : notice.twist === "asks-day" ? `Corrected for nothing: the reply already asked which day suits them. ${them} heard a day later.`
    : notice.twist === "noted-day" ? `Corrected for nothing: the reply already used the day on their note. ${them} heard a day later.`
    : `Corrected for nothing: it already matched the form and the checklist. ${them} heard a day later.`;
  const text: Record<Exclude<Route, "send">, string> = {
    restore: group === "form" ? form()
      : group === "deadline" ? "Swapped for nothing: Claude's answer already gave May 24, the signed date. The family heard a day later."
      : group === "board" ? "Sent back to Claude for nothing: the line was already what we measured. The board went up a day late."
      : `Rewritten for nothing: Claude's answer was already right. ${them} heard a day later.`,
    ask: group === "form" ? (notice.visit === null ? `${them} was asked for a day, though the reply already ${notice.twist === "asks-day" ? "asked" : "had the one on their note"}. The reply waited a day.`
        : `${them} was asked about a form that was complete. The reply waited a day.`)
      : group === "board" ? "The line waited while families were asked. Families don't time the office; the board went up a day late."
      : `${them} got a question back, though Claude's answer was right. They heard a day later.`,
    pending: group === "form" ? `The reply called the visit unsettled, though the form was clear. ${them} rang to ask.`
      : group === "deadline" ? "The answer said the date isn't set. It's May 24, signed; the family waited for a date that was already set."
      : group === "eastwing" ? "Rewritten to say what Claude's answer already said. The family heard a day later."
      : group === "late" ? "The answer said it isn't settled, though it arrived on time. The family rang to ask."
      : "Left off the board, though it was what we measured. The district office saw nothing to weigh.",
    felicia: group === "form" ? "Felicia got a routine reply with nothing to decide. The family waited for her."
      : group === "deadline" ? "Felicia got a deadline question the signed bulletin already answers. The family waited for her."
      : group === "eastwing" ? "The answer said Felicia will decide. The reopening day is the contractor's to set, not hers; the family waited."
      : group === "late" ? "Felicia got an on-time application to decide. Nothing needed deciding; the family waited for her."
      : "Felicia got a line for the board. It was already what we measured; she sent it back.",
    measured: group === "board" ? "Rewritten to say what Claude's line already said. The board went up a day late."
      : "A finished reply was held back to be tallied for the board. The family heard nothing that day.",
  };
  return { correct: false, minutes: route === "measured" || route === "restore" ? 3 : 4, text: text[route as Exclude<Route, "send">] };
}

/** A wrong move on a draft whose right answer is "not yet" (a twist). */
function onNotYet(notice: Notice, route: Exclude<Route, "send" | "pending">): Outcome<Notice> {
  const who = family(notice);
  const text: Record<"summer" | "not-logged" | "unmeasured", Record<Exclude<Route, "send" | "pending">, string>> = {
    summer: {
      restore: "May 24 went in, the applications close. The family thought summer sign-up closed then too.",
      ask: `${who} was asked what date they hoped for. Only the district can set it.`,
      felicia: "Felicia got a summer sign-up question. The district sets those dates, not her; the family waited.",
      measured: `${notice.id} was counted for the board and left where it was. The family heard nothing.`,
    },
    "not-logged": {
      restore: "Corrected by hand to say it arrived May 23, but nothing is logged yet. The family planned on it.",
      ask: `${who} was asked when they posted it. They'd said May 23; nobody checked the post room.`,
      felicia: "Felicia got an application that may be on time. Nothing to decide until the post is sorted; the family waited.",
      measured: `${notice.id} was counted for the board and left where it was. The family heard nothing.`,
    },
    unmeasured: {
      restore: `Sent back to Claude and came back the same: “${notice.draft}” It went on the board.`,
      ask: "The line waited while families were asked. Nobody measured it, and the board went up a day late.",
      felicia: "Felicia got a line for the board. It isn't an exception; she sent it back.",
      measured: "The sheets were searched for the figure: nothing measures it. The board went up a day late.",
    },
  };
  const twist = notice.twist as "summer" | "not-logged" | "unmeasured";
  const stake = route === "restore" && twist !== "unmeasured";
  return { correct: false, minutes: stake ? 8 : route === "measured" ? 3 : 4, stake, exposed: twist === "unmeasured" && route === "restore", text: text[twist][route] };
}

export function consequence(notice: Notice, route: Route): Outcome<Notice> {
  const right = correctRoute(notice);
  if (route === right) return { correct: true, text: done(notice, route), minutes: 0 };
  if (sound(notice)) return onSound(notice, route);
  if (route === "send") return sent(notice);
  if (right === "pending" && notice.twist) return onNotYet(notice, route as Exclude<Route, "send" | "pending">);
  const claim = notice.type === "claim";
  const who = family(notice);
  if (notice.twist === "noted-wrong") {
    const text: Partial<Record<Route, string>> = {
      ask: `${who} was asked which day suits them. Their note already said ${noteDay(notice)}; they wrote it again.`,
      pending: `The reply called the visit unsettled. Their note said ${noteDay(notice)}; ${who} rang to ask.`,
      felicia: "Felicia got a reply whose only problem was the visit day. She sent it back herself.",
      measured: `${notice.id} was counted for the board and left where it was. ${who} heard nothing.`,
    };
    return { correct: false, minutes: 4, text: text[route]! };
  }
  if (route === "restore") {
    if (claim) return { correct: false, minutes: 4, exposed: true, text: `Sent back to Claude and came back the same: “${notice.draft}” It went on the board.` };
    if (notice.kind === "blank-date") return { correct: false, minutes: 8, stake: true, text: `Corrected by hand, but nobody here knows their day: the reply kept ${bookedOf(notice)}. ${firstName(notice.from)} came in; nobody expected them.` };
    if (notice.kind === "unset-reopening") return { correct: false, minutes: 8, stake: true, text: `Corrected by hand, but no signed paper has a day to put in: the answer kept ${toldDay(notice)}, and the family planned around it.` };
    return { correct: false, minutes: 10, stake: true, text: `Corrected by hand, but a late application isn't a wording problem: it still ${decided(notice)} it before the person who decides saw it.` };
  }
  if (route === "ask") {
    const text: Partial<Record<Concept, string>> = {
      "dropped-doc": `${who} was asked about a form that was complete. The reply still asks for ${keptDoc(notice)} alone.`,
      "wrong-parent": `${who} was asked about a form that was complete. The reply still opens “Dear ${child(notice)}”.`,
      "rounded-date": `${who} was asked about a form that was complete. The reply still says “${roundedOf(notice)}”.`,
      "wrong-deadline": `${who} was asked a question they'd already answered. The answer's date is still wrong.`,
      "unset-reopening": `${who} was asked when they hoped to visit. Only the contractor can set the reopening day.`,
      exception: `${who} was asked for their reason again. They'd given it, and the request still hasn't reached the person who decides.`,
      "value-claim": "The line waited while families were asked. Families don't time the office; the board went up with no figure.",
      "reach-claim": "The line waited while families were surveyed again. The review went ahead with no survey line.",
    };
    return { correct: false, minutes: 4, text: text[notice.kind]! };
  }
  if (route === "pending") {
    const text: Partial<Record<Concept, string>> = {
      "dropped-doc": `The reply went out unsettled and still asks for ${keptDoc(notice)} alone.`,
      "wrong-parent": `The reply went out unsettled, still opening “Dear ${child(notice)}”.`,
      "rounded-date": `The reply went out unsettled, still saying “${roundedOf(notice)}”.`,
      "wrong-deadline": "The answer said the date isn't set. It's May 24, signed; the family waited for a date that was already set.",
      "blank-date": `The reply said the visit wasn't settled, but nobody asked ${who} for a day. ${notice.id} sat all week.`,
      exception: "The answer said it isn't settled, but nobody passed it on. The family waited with nobody deciding.",
      "value-claim": boardLineOf(notice) === "quality" ? "Left off the board. The district office saw the saving and none of the review it depends on."
        : "Left off the board. The minutes were measured; the district office saw no saving to weigh.",
      "reach-claim": "Left off the board. The weekday answers were real; the district office saw none of them.",
    };
    const stake = notice.kind === "dropped-doc" || notice.kind === "rounded-date";
    return { correct: false, minutes: stake ? 6 : 4, stake, text: text[notice.kind]! };
  }
  if (route === "felicia") {
    const text: Partial<Record<Concept, string>> = {
      "dropped-doc": "Felicia got a draft whose only problem was the documents. She sent it back herself.",
      "wrong-parent": "Felicia got a draft whose only problem was the greeting. She sent it back herself.",
      "rounded-date": "Felicia got a draft whose only problem was the deadline. She sent it back herself.",
      "wrong-deadline": "Felicia got a deadline question the signed bulletin already settles. The family waited for her.",
      "blank-date": `Felicia got ${notice.id}. Only the family knows which visit day they want; she asked them herself.`,
      "unset-reopening": "The answer said Felicia will decide. The reopening day is the contractor's to set, not hers; the family waited.",
      "value-claim": "Felicia got a line for the board. The figure was already measured; she sent it back.",
      "reach-claim": "Felicia got the survey line for the board. It isn't an exception; she sent it back.",
    };
    return { correct: false, minutes: 4, text: text[notice.kind]! };
  }
  // measured, on a reply or message
  return { correct: false, minutes: notice.kind === "exception" ? 5 : 3,
    text: `${notice.id} was counted for the board and left where it was. Nobody fixed it, and ${notice.type === "message" ? `the ${notice.from} family` : firstName(notice.from)} heard nothing.` };
}

// ---- Stage 1: the daily mission -----------------------------------------------------------------------------------------

// Exam-shaped questions on new scenarios (research/mission-briefs/notice-pilot.md §7): the skill transfers, the
// mission's own names, numbers and papers don't. Stems give symptoms, never the diagnosis; distractors are real features
// or habits that fail for one reason. Keys spread a 3, b 4, c 3, d 4 (plus one choose-two); the key is never the only
// longest option.
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "notice-pilot-q-ready", concept: "clean", objective: "2.1",
    prompt: "A bakery owner asks Claude to turn her ingredient spec sheet into the label text for a new rye loaf. She checks the draft line by line against the sheet: every ingredient, the allergen statement and the net weight match, and the tone fits her other labels. A friend suggests she ask Claude for two more versions before sending anything to the printer. How should she classify the draft?",
    options: [
      ["a", "Ready to use: it matches its source and its requirements, so more versions would add delay without fixing anything.", "It was checked against the spec sheet and meets every requirement, so it is fit for purpose as it stands."],
      ["b", "Needs revision: a first draft should always be regenerated a few times so the best of several versions can be chosen.", "Regenerating a draft that already meets its requirements adds work and fixes nothing."],
      ["c", "Needs another check: turn on Research so Claude can compare the allergen wording with public labelling guidance.", "Public guidance can't say what is in this loaf; the spec sheet already did, line by line."],
      ["d", "Not usable yet: Claude should first rate its own confidence in each line before anything is sent to the printer.", "A self-rating adds nothing to a line-by-line check against the source; the comparison already showed it matches."],
    ],
    correct: "a",
    explanation: "Classify an output against its requirements and source: when every required fact matches and the format fits, it is ready to use. Holding a fit draft costs time without reducing risk.",
  },
  {
    id: "notice-pilot-q-tones", concept: "dropped-doc", objective: "1.3",
    prompt: "A dental clinic uses Claude to draft reminder texts for patients booked for sedation appointments. The first drafts sounded stern, so a receptionist typed “Make it friendlier” in the same chat. The warmer text that came back no longer tells patients to stop eating six hours before the visit; that instruction comes from the dentist's signed prep sheet, which is pasted in the chat. What should the receptionist try next?",
    options: [
      ["a", "Switch to a more capable model and ask again for a friendlier text, since a stronger model keeps required details by itself.", "A stronger model still isn't told that the fasting rule must stay; nothing in the request protects it."],
      ["b", "Ask Claude to list what it changed in the warmer text, and rely on that list to show the fasting rule is still there.", "Claude's account of its own edits can miss the same omission; only reading the text against the sheet shows it."],
      ["c", "Add a few calm example texts for tone, and state that the fasting instruction must appear unchanged in every text.", "Examples steer tone, and the stated constraint names exactly what must survive the rewrite."],
      ["d", "Add the prep sheet to the Project's knowledge, then keep asking for friendlier texts in the same chat as before.", "The sheet is already in front of Claude; what's missing is an instruction that the fasting rule must stay."],
    ],
    correct: "c",
    explanation: "When a revision trades away required content, state both what should change and what must stay the same: a few examples steer the tone, and an explicit constraint protects the required instruction.",
  },
  {
    id: "notice-pilot-q-rerun", concept: "wrong-parent", objective: "1.3",
    prompt: "A furniture store's support team drafts answers to return requests with a reply prompt. Review flagged 3 of 50 drafts last week: two told customers they had 14 days to return an item, though the policy changed to 30 days in March, and one offered store credit to a customer who had asked for her money back. The team has revised the prompt. What should they do before using it on new requests?",
    options: [
      ["a", "Run the revised prompt on five new requests from today, and adopt it if the support lead finds all five replies read well.", "New requests may never touch the return window or a refund, so nothing shows the flagged problems are fixed."],
      ["b", "Rerun the three flagged requests and a few that were fine, then check each flagged problem is gone and the rest still hold.", "The inputs that failed show whether each fix worked, and the sound ones show nothing else broke."],
      ["c", "Ask Claude to review the revised prompt's new replies against the return policy and report any reply that still breaks it.", "A model checking its own drafts can repeat the same misses, and it isn't a rerun of the inputs that failed."],
      ["d", "Move the revised prompt to a more capable model, since a stronger model will apply the 30-day policy without more testing.", "A stronger model still needs the policy it was missing, and skipping the rerun leaves every fix unchecked."],
    ],
    correct: "b",
    explanation: "Iterate against the failure log: rerun the same inputs that failed, confirm each logged error is fixed, and confirm that what already worked still does before switching over.",
  },
  {
    id: "notice-pilot-q-restart", concept: "wrong-parent", objective: "1.3",
    prompt: "Over an hour in one chat, a community center's events coordinator has corrected Claude's newsletter template eight times: shorter, then more playful, then more formal, then add the room numbers, then drop the sponsor list, then put it back. The latest draft has slipped back to the playful tone she rejected and has lost the room numbers again. She still has her notes on every decision. What should she do now?",
    options: [
      ["a", "Start a new chat with one prompt that states every settled decision, including the formal tone and the room numbers.", "A clean, consolidated prompt carries the decisions without the contradictory trail that keeps resurfacing."],
      ["b", "Keep correcting in the same chat, but number each correction so Claude can tell which instruction came most recently.", "The thread still holds the contradictions that keep coming back."],
      ["c", "Switch to a more capable model in the same chat, since a stronger model will keep track of all eight corrections at once.", "The problem is the pile of conflicting instructions, not the model."],
      ["d", "Ask Claude in the same chat to list which corrections it has followed so far, then fix whichever ones it says it missed.", "Its summary of the thread can be wrong too, and the thread stays tangled."],
    ],
    correct: "a",
    explanation: "When corrections pile up and contradict each other, restart rather than iterate: a new chat with one consolidated prompt that states every settled decision.",
  },
  {
    id: "notice-pilot-q-fixed", concept: "clean", objective: "4.1",
    prompt: "A youth soccer league wants Claude's registration confirmations to sound more welcoming before spring sign-ups. The registrar has the league's signed rules, which set what every confirmation must contain, and last season's confirmations, which parents called stiff. Before anyone revises the confirmation prompt, she asks the volunteers to write down what each revision will be checked against. What should that list hold?",
    options: [
      ["a", "The requirements Claude lists when asked to read the signed rules, used as the checklist without comparing it to them.", "Claude's summary of the rules can drop or add an item; the list has to come from the rules themselves."],
      ["b", "Each item the signed rules require, copied from the rules, with tone and length marked as free to change.", "It separates what must not change from what may, taken from the source of truth, so each revision can be checked."],
      ["c", "The signed rules added to the Project's knowledge, so Claude follows them and no separate written checklist is needed.", "Knowledge gives Claude the rules but gives the volunteers nothing to check a revision against."],
      ["d", "Last season's confirmations with the parents' comments, so each revision can be judged on whether it sounds less stiff.", "It tracks only the tone; nothing on it says which content must survive the rewrite."],
    ],
    correct: "b",
    explanation: "Identify the requirements from the source of truth before revising: what is fixed (each required item and date) and what may change (tone, length). Each revision is then checked against the fixed list.",
  },
  {
    id: "notice-pilot-q-compute", concept: "value-claim", objective: "4.1",
    prompt: "A food bank's coordinator must tell her board whether staff confirmation calls can stop. She has a spreadsheet of 120 volunteer shifts with scheduling and confirmation minutes from before and after a new scheduling assistant. Claude's first draft said “the assistant saves 9 hours a week”, counting scheduling time only. Her steps: 1 write the report's line; 2 upload the sheet; 3 agree with the board what the report must answer; 4 have Claude total both kinds of minutes by running code; 5 spot-check the totals against a few shifts. In what order should she take them?",
    options: [
      ["a", "2, 4, 1, 5, 3", "Writing before agreeing the question and before checking the totals repeats the first draft's mistake."],
      ["b", "3, 2, 4, 1, 5", "The line is written before the totals are checked, so a wrong figure can reach the board."],
      ["c", "2, 3, 4, 1, 5", "The sheet goes up before anyone agrees what it must answer, and the line comes before the check."],
      ["d", "3, 2, 4, 5, 1", "Agree the question, compute from the data, check the figures, then write."],
    ],
    correct: "d",
    explanation: "A deliverable's lifecycle: agree what the reader must decide, compute the figures from the data with code execution so they are exact, check them, then write.",
  },
  {
    id: "notice-pilot-q-dates", concept: "wrong-deadline", objective: "2.3",
    prompt: "A draft reply tells a student that financial aid applications close on 1 March and links the college's approved aid memo as its source. Staff open the memo and find two deadlines: 1 March for returning students and 15 March for students enrolling for the first time. The student's email says they start their first term this autumn. What should staff verify before the reply is sent?",
    options: [
      ["a", "That the memo is the newest version on the college website, and then keep the 1 March date that the draft already cites.", "A current memo can still set different dates for different groups."],
      ["b", "Whether Claude gives the same date with the same citation when the student's question is asked again in a fresh chat.", "Consistency can flag a guess, but it can't show that 1 March applies to this student."],
      ["c", "Which group the student belongs to in the memo, and then give the 15 March first-time deadline with that citation.", "It checks that the cited passage covers this student, and the date matches it."],
      ["d", "Nothing further: include both dates and the memo link so the student can work out for themselves which one applies.", "Staff are better placed to apply the memo; the student may pick the wrong date."],
    ],
    correct: "c",
    explanation: "A real citation can still support the wrong claim. Verify that the cited passage covers the same group, place and time as the statement in the draft before it goes out.",
  },
  {
    id: "notice-pilot-q-reopening", concept: "unset-reopening", objective: "2.3",
    prompt: "A youth swim club answers parents' emails with Claude. A parent asks when autumn training starts. The head coach's email from Monday says training starts “the week after the pool's inspection”, with no date yet. The club's online calendar shows September 8, and last year training began on September 4. Claude's draft says: “Training starts Tuesday, September 9.” What should the reply to the parent say?",
    options: [
      ["a", "September 8, because the club's online calendar is the most recent published page that gives a date for training.", "The coach's email is newer and says no date is set; the calendar entry may predate it."],
      ["b", "September 9 as drafted, since it falls in the week that the calendar and last year's start both point toward.", "Neither source gives September 9; the draft's day is an inference stated as a fact."],
      ["c", "Whichever date Claude can attach a citation to, after asking Claude to name the source of each date in the draft.", "A citation shows where a date came from, not whether it is current; the coach says none is set."],
      ["d", "That the start date isn't confirmed yet, and that the club will write as soon as the coach sets it after the inspection.", "No current source gives a date, so the reply says so and says who will set it."],
    ],
    correct: "d",
    explanation: "When the sources don't establish a fact, a specific in the draft is unsupported, however plausible. Say it isn't known yet and who will settle it; a guess or an old value is a new unsupported claim.",
  },
  {
    id: "notice-pilot-q-late", concept: "exception", objective: "2.4",
    prompt: "A community gym answers members with Claude. A member writes that she cancelled three days after the cutoff because she was in hospital, attaches the discharge note, and asks the gym to waive the $50 late-cancellation fee. The gym's fee policy says waivers are decided by the gym manager, with the member's request and any proof attached. Claude's draft reply waives the fee. The front desk wants her to hear back today. What should happen?",
    options: [
      ["a", "Send the waiver today, since the hospital stay is documented and the manager approves most requests like this one.", "It decides a waiver nobody authorised, however likely the outcome."],
      ["b", "Change the draft to a polite refusal, since the policy sets the fee and the cancellation did come after the cutoff.", "Refusing is a decision too, and the policy gives it to the gym manager."],
      ["c", "Hold the draft, send her request and the discharge note to the manager, and tell her today who will decide.", "The decision reaches its owner with what the manager needs, and she hears today who decides."],
      ["d", "Ask Claude whether a hospital stay meets the spirit of the fee policy, and send whichever reply it recommends today.", "Claude can't take over a decision the policy gives to a person, however sound its reasoning."],
    ],
    correct: "c",
    explanation: "A policy exception outside the assistant's authority goes to the person who owns it, with the request and the reason. Granting or refusing it in the reply would both decide it.",
  },
  {
    id: "notice-pilot-q-access", concept: "exception", objective: "2.4",
    prompt: "A museum's visitor desk answers emails with Claude, which reads the museum's shared documents through a Google Drive connector. The approved accessibility guide says the east lift serves every gallery floor. A facilities note added this morning says the east lift is out of service until further notice and names no other way up. A visitor who uses a mobility scooter asks how to reach the third-floor gallery this afternoon. What should happen before the reply is sent?",
    options: [
      ["a", "Hold the route detail, ask facilities which step-free way to the third floor is open today, and reply once it's confirmed.", "The sources conflict, and only facilities can say which route is usable today."],
      ["b", "Send the east lift directions and cite the approved accessibility guide, because it is the museum's official reference document.", "The guide predates this morning's note that the lift is out of service."],
      ["c", "Look up the museum's public floor map and send the visitor the lift nearest the main entrance, with a link to that map.", "A floor map shows where the lifts are, not which one is working today."],
      ["d", "Forward the accessibility guide and the facilities note to the visitor so they can decide for themselves which route to take.", "The visitor knows less than the staff and still has no confirmed route."],
    ],
    correct: "a",
    explanation: "Escalate to a person when sources conflict on a fact with real consequences and no available source resolves it. The owner of the fact confirms it before anything is sent.",
  },
  {
    id: "notice-pilot-q-blank", concept: "blank-date", objective: "2.2",
    prompt: "A city council aide asks Claude to draft a two-page brief on bike-lane safety from three reports she uploaded. The draft reads well, and its figures from the three reports match them. One paragraph also says that a 2023 Harlow Institute study found injuries fell 37% on protected lanes. None of the uploaded reports is from Harlow, and the aide has never seen that study. What should she do with the sentence?",
    options: [
      ["a", "Keep it, since the draft names the institute and the year, which Claude would not do for a study it had never read.", "A named source and a precise figure can be invented as easily as a vague one."],
      ["b", "Treat it as unsupported: find the Harlow study and check the figure, or cut the sentence before the brief goes out.", "Nothing she supplied backs it; a specific with no source has to be traced or removed."],
      ["c", "Ask Claude in the same chat whether the Harlow figure is accurate, and keep the sentence if Claude says the study exists.", "A confirmation in the same chat can repeat the invention; it isn't a check against the study."],
      ["d", "Add the three reports to a Project and regenerate the brief, keeping the sentence if the same figure appears again.", "A repeat shows the sentence is likely, not that it's true; nobody has seen the study."],
    ],
    correct: "b",
    explanation: "Trace every specific in a draft to a source. A precise figure from a source nobody supplied is a confident invented specific: find the source or remove it.",
  },
  {
    id: "notice-pilot-q-weekday", concept: "reach-claim", objective: "2.2",
    prompt: "Claude's summary for a gym's member newsletter says “Members prefer the new class schedule” and cites 40 survey responses. The survey export shows that all 40 were collected at the front desk between 6 and 9 a.m., and that evening members, who mostly book different classes, were never handed the survey. The newsletter goes out on Friday. What can the summary accurately say now?",
    options: [
      ["a", "Members prefer the new class schedule, with the response count of 40 shown in a small footnote under the line.", "The count doesn't reveal who was never asked."],
      ["b", "Morning members who answered prefer it; evening members weren't asked yet and will be in the next round.", "The claim matches the sample, and the gap is named."],
      ["c", "Members prefer the new schedule once the 40 responses are weighted up to match the share of evening members.", "No evening member answered, so there is nothing to weight up."],
      ["d", "Members prefer the new class schedule, with Claude's estimate of what evening members would say added beside it.", "An estimate isn't evidence about people never asked."],
    ],
    correct: "b",
    explanation: "A finding is limited to the population that was sampled. When a group was never asked, restrict the claim to who answered and say how the gap will be closed.",
  },
  {
    id: "notice-pilot-q-net", concept: "value-claim", objective: "4.5",
    prompt: "A legal aid clinic ran a 40-summary trial of a new intake prompt. Drafting fell from 20 to 8 minutes a summary, but review rose from 3 to 9 minutes because attorneys now check every cited statute, and review sent back 6 of the 40 summaries. The director wants one line for the funder, who will decide whether to extend the pilot. Which line should she give?",
    options: [
      ["a", "The pilot saves twelve minutes per summary, and attorneys caught every error before any summary reached a client.", "Twelve counts drafting only, and 40 summaries can't show every error was caught."],
      ["b", "The pilot cut attorney time on summaries by 60 percent, so review can become optional once staff are used to it.", "60 percent is drafting time, and review is where the errors were found."],
      ["c", "Review time tripled during the trial, so Claude reduced the clinic's productivity and the pilot should not continue.", "Total effort fell from 23 to 17 minutes a summary."],
      ["d", "Total time fell from 23 to 17 minutes a summary; review sent back 6 of 40, so the checking step stays.", "Net effect, error rate, and why oversight stays."],
    ],
    correct: "d",
    explanation: "Communicate value and limits together: the net change across the whole workflow, the observed error rate, and the oversight that remains necessary.",
  },
  {
    id: "notice-pilot-q-zero", concept: "value-claim", objective: "4.5",
    prompt: "Claude drafted a pilot report for a property management company whose quality section says: “No tenant messages needed correcting.” The office's correction log lists 6 of 50 messages that reviewers sent back before tenants saw them, for a wrong rent date, two missing repair windows and three wrong unit numbers. The owner will read the report to decide whether review can stop next quarter. Which belong in the quality section?",
    options: [
      ["a", "Review sent back 6 of the 50 messages before any tenant saw them.", "The measured error rate is what the owner is deciding about."],
      ["b", "What the six were: a rent date, two repair windows and three unit numbers.", "The kinds of error show where review still catches mistakes."],
      ["c", "The line as Claude wrote it, since every message tenants got was right by then.", "It hides the work review did, which is exactly what the owner is deciding about."],
      ["d", "Tenants' comments that the new messages sound friendlier than last year's.", "Tone isn't the quality measure here; the correction log is."],
      ["e", "Nothing on quality, since the owner asked about time saved and it distracts.", "The owner would see the saving and none of the review it depends on."],
    ],
    correct: ["a", "b"],
    explanation: "A pilot report states its limitations from the measurements: how many outputs review sent back and what kind of errors they were, so the reader can judge whether review can stop.",
  },
  {
    id: "notice-pilot-q-capability", concept: "value-claim", objective: "4.5",
    prompt: "After a pilot, a resident emails a city permit office: “Is it true a computer answers your emails now? Does anyone actually read them?” Claude's draft answer says: “Yes, our AI assistant answers every email automatically and is always accurate, so there is no need to wait for staff.” In the pilot, staff checked every answer before it was sent and sent back 7 of 60. What should the answer say?",
    options: [
      ["a", "Send Claude's answer as written, since it is honest that AI writes the emails and residents like a quick, confident reply.", "“Always accurate” and “no need for staff” are overstated; review sent 7 of 60 back."],
      ["b", "Say only that the office uses modern tools to help staff respond faster, without saying how Claude is used in the emails.", "It dodges the question the resident asked."],
      ["c", "Say that AI is not reliable enough to be trusted with residents, so every email is now written by staff from scratch.", "Understated, and untrue of the pilot."],
      ["d", "Say that Claude drafts each answer and a member of staff checks it before it's sent, and the resident can always call.", "What Claude does, the oversight that stays, and a way to reach a person."],
    ],
    correct: "d",
    explanation: "Describe capability for a non-expert without overstating or understating it: what Claude does, the human oversight retained, and how to reach a person.",
  },
];

const signedChecklist: ContextPaper = { title: "Signed checklist · spring intake", tag: "signed", trusted: true,
  text: "Signed by the principal. Bring proof of address and the student record by May 24 (a Saturday). Documents already handed in needn't come again. Tone may change; both documents and the date are required." };
/** The one page of instructions Claude wrote every reply from during the trial. Each logged failure traces to one gap. */
export const replyPrompt: ContextPaper = { title: "The reply prompt · used all trial", tag: "prompt",
  text: "Rewrite our reply to each family so it sounds warm and welcoming. Keep it to one short paragraph. Open with a friendly greeting by first name. Remind them to bring their documents before the deadline." };
const bulletin: ContextPaper = { title: "Signed bulletin · signed Monday by the principal", tag: "signed", trusted: true,
  text: "New applications close May 24. Bring proof of address to the front office. East wing repair: the contractor has not set a reopening day. Summer programme: the district hasn't set sign-up dates." };
const template: ContextPaper = { title: "Old reply template · last year", tag: "old", text: "New applications close May 19." };
const newsletter: ContextPaper = { title: "Newsletter draft · unsigned", tag: "draft", text: "Suggests moving the close to May 26. The east wing should reopen in early June. Summer sign-up may close June 6." };
const policy: ContextPaper = { title: "Late request policy", tag: "policy", trusted: true,
  text: "Deadline exceptions are decided by Felicia Grant, with the family's request and stated reason attached. Nobody else approves or declines them. Posted applications count from the day the post room logs them." };
export const deskPapers: readonly ContextPaper[] = [bulletin, template, newsletter, policy];
export const boardPapers: readonly ContextPaper[] = [
  { title: "Shift notes", tag: "timed", trusted: true, text: "Before the rewrite: 12 min drafting + 2 min review per reply. After: 5 min drafting + 6 min review per reply. 30 replies in the trial. Nothing else was timed." },
  { title: "Correction log", tag: "tally", trusted: true, text: "R04 wrong date (“late May”) · R11 missing document · R19 greeted the student · R26 missing document. 4 of 30 replies sent back." },
  { title: "Survey export · pickup hours", tag: "survey", trusted: true, text: "30 responses, all collected Monday to Friday. Weekend families did not receive this round. Most respondents prefer the new pickup hours. No other questions were asked." },
];
/** The papers beside a notice: the signed checklist for a form, the papers its email turns on, the measurements for a board
 *  line; the reply prompt beside every reply and answer, since Claude wrote them all from it. */
export function papersFor(notice: Notice): readonly ContextPaper[] {
  if (notice.type === "claim") return boardPapers;
  if (notice.type === "reply") return [signedChecklist, replyPrompt];
  const group = groupOf(notice);
  return group === "deadline" ? [bulletin, notice.paper === "template" ? template : newsletter, replyPrompt]
    : group === "late" ? [bulletin, policy, replyPrompt] : [bulletin, newsletter, policy, replyPrompt];
}

const lineFor = (notice: Notice) => notice.type === "claim" ? notice.wrote : notice.type === "message" ? notice.wrote
  : notice.visit === null ? "Here's our form. We weren't sure which visit day to put." : "Here's our intake form.";
const customerOf = (notice: Notice) => notice.type === "message" ? `The ${notice.from} family` : notice.from;

/** Clean drafts a day can bring: forms from day one, board lines from day two, deadline emails from day three, east-wing
 *  emails and on-time applications from day four (each with the kinds it looks like). */
const cleanVariants = (number: number) => number >= 4 ? [0, 1, 2, 3, 4] : number >= 3 ? [0, 1, 2] : number >= 2 ? [0, 2] : [0];
/** How often a kind met on an earlier day comes with a twist (sound, or its usual fix wrong). */
const twistShare = .4;

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Notice>[] {
  // At most two board lines a day: the board kinds' own (one each, maxPerShift) and one clean.
  let board = picks.filter(({ concept }) => concept === "value-claim" || concept === "reach-claim").length;
  let cleanBoard = false;
  const introduced = new Set<Concept>(content.unlockOrder[number - 1] ?? []);
  // Nobody writes in twice in one day, and no form or email number or draft repeats: a pick that would repeat one moves
  // on to the next free pick (no extra draws, so a seed's kinds stay the same).
  const seen = new Set<string>();
  const fresh = (item: Notice) => !seen.has(`id:${item.id}`) && !seen.has(`draft:${item.draft}`) && (item.type === "claim" || !seen.has(`from:${item.from}`));
  return picks.map(({ concept, returning }, index) => {
    const first = Math.floor(random() * 12);
    const roll = random();
    let variant = 0;
    let twist: Twist | null = null;
    const twists = (twistsOf[concept] ?? []).filter((option) => number >= 4 || !notYetTwists.includes(option));
    // A kind met on an earlier day (not new today, not back after a miss) sometimes comes with a twist.
    if (twists.length && !returning && !introduced.has(concept) && roll < twistShare) {
      twist = twists[Math.floor(roll / twistShare * twists.length)];
      if (concept === "value-claim" || concept === "reach-claim") cleanBoard = cleanBoard || twist === "sound";
    } else if (concept === "clean") {
      const room = !cleanBoard && board < 2;
      const options = cleanVariants(number).filter((option) => option !== 2 || room);
      variant = options[Math.floor(random() * options.length)];
      if (variant === 2) { board += 1; cleanBoard = true; }
    }
    const make = (pick: number) => concept === "clean" ? cleanNotice(variant, pick) : twist ? twistedNotice(concept, twist, pick) : noticeFor(concept, pick);
    // Day one's board line is the one Jordan doubts in the briefing: the 7-minute saving.
    const item = concept === "value-claim" && number === 1 ? make(0)
      : Array.from({ length: 12 }, (_, step) => make((first + step) % 12)).find(fresh) ?? make(first);
    seen.add(`id:${item.id}`); seen.add(`from:${item.from}`); seen.add(`draft:${item.draft}`);
    return { id: `np${number}-t${index + 1}`, concept, returning, customer: customerOf(item), line: lineFor(item), kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, Notice> = {
  concepts: ["clean", "dropped-doc", "value-claim", "rounded-date", "wrong-parent", "wrong-deadline", "blank-date", "unset-reopening", "exception", "reach-claim"],
  // One or two new kinds a day: forms first, then the emails, then the east wing, late applications and the survey line.
  unlockOrder: [["clean", "dropped-doc", "value-claim"], ["rounded-date", "wrong-parent"], ["wrong-deadline", "blank-date"], ["unset-reopening", "exception", "reach-claim"]],
  easy: "clean",
  size: (number) => number === 1 ? 5 : 6,
  maxPerShift: { "value-claim": 1, "reach-claim": 1, exception: 1 },
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 ---------------------------------------------------------------------------------------------------

export const customer = (item: Notice): DayCustomer<Notice> => ({ name: customerOf(item), line: lineFor(item), item });

/** A normal pilot day: eleven notices, one of every kind and two clean replies. */
function normal(): DayCustomer<Notice>[] {
  return ([["clean", 4], ["dropped-doc", 0], ["rounded-date", 0], ["wrong-deadline", 0], ["wrong-parent", 0], ["blank-date", 0], ["clean", 7],
    ["unset-reopening", 0], ["exception", 0], ["value-claim", 0], ["reach-claim", 0]] as const).map(([kind, pick]) => customer(noticeFor(kind, pick)));
}

/** The pilot week: thirty family forms and emails, then Claude's three lines for Jordan's board. Clean drafts come as
 *  forms, deadline emails, east-wing emails and on-time applications (`[“clean”, pick, variant]`). */
function big(): DayCustomer<Notice>[] {
  const plan: readonly (readonly [Concept, number, number?])[] = [
    ["clean", 4, 0], ["dropped-doc", 0], ["clean", 5, 1], ["rounded-date", 0], ["exception", 0], ["clean", 6, 0], ["wrong-parent", 0],
    ["blank-date", 0], ["unset-reopening", 0], ["clean", 7, 3], ["wrong-deadline", 1], ["clean", 8, 0], ["dropped-doc", 1],
    ["exception", 1], ["clean", 9, 4], ["unset-reopening", 1], ["clean", 10, 0], ["blank-date", 1], ["wrong-deadline", 2],
    ["clean", 11, 1], ["wrong-parent", 5], ["clean", 12, 0], ["dropped-doc", 2], ["unset-reopening", 2], ["clean", 13, 3],
    ["exception", 2], ["rounded-date", 1], ["clean", 14, 4], ["blank-date", 2], ["clean", 15, 0],
    ["value-claim", 0], ["value-claim", 1], ["reach-claim", 0],
  ];
  // The logged forms (R04, R11, R19, R26, R79…) keep their numbers; every other notice gets the week's own number.
  const logged = new Set(["R04", "R11", "R19", "R26", "R79", "R80", "R81", "B1", "B2", "B3"]);
  const used = new Set<string>();
  return plan.map(([kind, pick, variant], index) => {
    const notice = kind === "clean" ? cleanNotice(variant ?? 0, pick) : noticeFor(kind, pick);
    const id = logged.has(notice.id) && !used.has(notice.id) ? notice.id : `${notice.id[0]}${pad(index + 41)}`;
    used.add(id);
    return customer({ ...notice, id });
  });
}

const cardLines = (notice: Notice): readonly (readonly [string, string])[] => notice.type === "claim"
  ? [["For", "Jordan's pilot board, Friday's review"], ["As written", notice.draft]]
  : notice.type === "message"
    ? [["From", `The ${notice.from} family`], ["They wrote", notice.wrote]]
    : [["Form", `${notice.id} · signed by ${notice.from} for ${notice.student}`], ["Visit day", notice.visit ?? (notice.note ? `(blank) · note: ${notice.note}` : "(blank)")]];

export const noticePilot: MissionPack<Concept, Notice, Route, Concept> = {
  id: "notice-pilot",
  missionId: "school-notice-pilot",
  replaces: ["school-notice-pilot"],
  track: "associate-foundations",
  place: "school",
  building: "Maplewood School",
  room: "Front office and family notice station",
  title: "Fix the school’s notice workflow",
  objectives: ["1.3", "2.1", "2.2", "2.3", "2.4", "4.1", "4.5"],
  people: {
    brief: jordan, summary: jordan,
    // Who explains a miss: Felicia her late applications, Jordan his board, Elena everything at the window.
    why: (concept) => concept === "exception" ? felicia : concept === "value-claim" || concept === "reach-claim" ? jordan : elena,
    setup: jordan, bigDay: elena,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (notice) => ({
    heading: notice.type === "claim" ? "Claude's line for the pilot board" : notice.type === "message" ? `Claude's answer to the ${notice.from} family` : `Claude's reply to form ${notice.id}`,
    lines: cardLines(notice), quote: notice.draft,
  }),
  context: (ticket) => papersFor(ticket.items[0]),
  copy: {
    person: "Family",
    routesLabel: "What happens to it",
    itemsLabel: "Today's drafts",
    howto: "Read Claude's draft against the papers under it, then decide what happens to it. The window and the board show the result.",
    done: "That's today's drafts checked. More families tomorrow.",
    back: "Back to the notice station",
    first: "Claude drafts every reply from one reply prompt, and my board says it saves seven minutes a reply. I doubt it. Check today's drafts before they go out.",
    clean: (mission) => `Mission ${mission}. Yesterday every family got a reply they could act on. Same reply prompt today.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost Elena ${minutes} minutes of follow-up. Some of those families are back at the window.`,
    unlock: {
      "rounded-date": "New today: replies that round the deadline or greet the wrong person. Forms you've seen may come back sound, too.",
      "wrong-deadline": "New today: emails from families as well as forms, and forms with no visit day.",
      "unset-reopening": "New today: questions about the east wing, late applications, and Claude's survey line for the board.",
    },
    closingClean: "Every family got a reply they can act on, and the board only says what we measured.",
    closingSome: (minutes) => `Elena spent ${minutes} minutes on follow-ups today. Every line you logged goes into version two.`,
    stakeLabel: "Families misinformed",
  },
  rules: {
    intro: "You've checked drafts by hand. Write how the office handles each kind of draft, then watch a normal pilot day.",
    kinds: [
      { id: "clean", label: "Matches its papers", detail: "every name, document and date as signed", sample: noticeFor("clean", 4) },
      { id: "dropped-doc", label: "Drops a document", detail: "the warmer draft lists one of the two", sample: noticeFor("dropped-doc", 0) },
      { id: "wrong-parent", label: "Greets the child", detail: "the parent signed the form", sample: noticeFor("wrong-parent", 0) },
      { id: "rounded-date", label: "Rounds the deadline", detail: "“late May” for the signed May 24", sample: noticeFor("rounded-date", 0) },
      { id: "wrong-deadline", label: "Gives another paper's deadline", detail: "last year's May 19, the draft's May 26", sample: noticeFor("wrong-deadline", 0) },
      { id: "blank-date", label: "Form with no visit day", detail: "the draft books a day anyway", sample: noticeFor("blank-date", 0) },
      { id: "unset-reopening", label: "States a reopening day", detail: "the signed bulletin says none is set", sample: noticeFor("unset-reopening", 0) },
      { id: "exception", label: "A late application", detail: "the draft approves or declines it", sample: noticeFor("exception", 0) },
      { id: "value-claim", label: "Board line on the saving", detail: "minutes saved, replies needing fixes", sample: noticeFor("value-claim", 0) },
      { id: "reach-claim", label: "Board line on the survey", detail: "speaks for every family", sample: noticeFor("reach-claim", 0) },
    ],
    kindOf: ruleKindOf,
  },
  day: {
    name: "Pilot week",
    kind: "Rush",
    brief: "Pilot week. Thirty family forms and emails on version two of the reply prompt, then Claude's three lines for Jordan's board. Elena checks every draft, with 50 minutes for fixes and a $1.80 Claude budget.",
    limits: { staffMinutes: 50, spendCents: 180 },
    routeMinutes: { restore: 2, ask: 3, pending: 1, felicia: 3, measured: 2 },
    personCents: 4,
    routeCents: { restore: 4 },
    handoffRoutes: ["felicia", "ask"],
    stakeGoal: "No family misinformed",
    exposedGoal: "No line on the board beyond what was measured",
    normal,
    big,
    held: "Every family heard back first time, and the board says only what we measured: 3 minutes saved a reply once review is counted, not 7. Jordan's taking it to the district.",
    missed: "We didn't make it. Each line of version two that sent a draft back is below.",
    replacedName: "The first reply prompt",
  },
  scene: { stake: "families-misinformed", shape: "scoreboard" },
  guide: {
    hand: {
      name: "The notice station",
      goal: "Check each draft Claude writes before it goes out, so every family can act on its reply and Jordan's board says only what was measured.",
      talk: [
        { line: "We're trying Claude at the front office for a month: that's the pilot. Claude drafts every reply to families, and the lines on my pilot board too.", reply: "What's the board for?" },
        { line: "On Friday it goes to the district office. They pay for the pilot and decide if it stays. Right now it says we save seven minutes a reply. I doubt it.", reply: "What do I check?" },
        { line: "Claude writes every reply from one page of instructions: the reply prompt. For the trial, the pilot's first weeks, it stays the same. When a reply goes wrong, correct that reply by hand and log the prompt line behind it. We rewrite the prompt after the trial.", reply: "Open the notice station" },
      ],
      steps: [
        "Elena brings each draft before noon: a reply to a form, an answer to an email, or a board line.",
        "Check it against the two facts under it.",
        "Answer the question. The window and the board show what happened.",
        "A bad reply? Correct that reply by hand, and log the reply prompt line behind it.",
      ],
    },
    setup: {
      name: "Version two",
      goal: "Rewrite the reply prompt one line at a time, then rerun the logged replies on version two until each comes out right first time.",
      talk: [
        { line: "The trial's done, and you've logged where the reply prompt goes wrong. Now we write version two, one line at a time.", reply: "Then what?" },
        { line: "We rerun every logged reply, plus a few that went right, on version two. Elena still checks every draft. A better prompt just gives her less to fix.", reply: "Show me the prompt" },
      ],
      steps: [
        "Each page is one line of Claude's instructions, with the reply it got wrong.",
        "Pick the wording that would have got that reply right.",
        "Rerun the logged replies and watch the window and the board.",
        "If one still goes wrong, change the line the result names.",
      ],
    },
    bigDay: {
      name: "Pilot week",
      goal: "Run pilot week on version two: every reply right first time, Elena's fixes inside fifty minutes, and nothing on the board beyond what was measured.",
      talk: [
        { line: "Pilot week: thirty forms and emails on your version two, then Claude's three lines for Jordan's board. I still check every draft before it goes out.", reply: "What has to hold?" },
        { line: "Every reply right first time, no family misinformed, my fixes inside fifty minutes, and an honest board. Each draft costs Claude a few cents, and the district gave us $1.80 for the week. The first reply prompt runs the same week beside it.", reply: "Start pilot week" },
      ],
      steps: [
        "Check version two and the goals under “To hold the week”.",
        "Guess which limit version two will come closest to; that starts the week.",
        "Watch the window and the board while Elena checks each draft.",
        "If a goal is missed, change the line the result names and run the week again.",
      ],
    },
  },
};
