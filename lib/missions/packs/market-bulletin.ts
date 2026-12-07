// Jefferson Market Hall · "Publish the vendor bulletin" (CCAO-F; brief research/mission-briefs/market-bulletin.md).
// Guide v1.1 codes here, crosswalked to the December 7, 2026 guide by the desk: 1.1 task-specific prompts, 1.2 breaking
// work into steps, 1.3 diagnosing a draft before revising the prompt, 2.1 checking accuracy, 2.3 verifying against the
// approved source, 2.5 adapting output for each reader, 4.4 keeping the sign-off when Claude joins the work (and 5.4,
// a stale file in a Project's knowledge, on one exam item).
// Each Friday Claude drafts two bulletins from the papers on Inez's desk: a vendor edition and a staff edition, posted on
// the VENDORS and STAFF boards. Strips reach the composing bench (a time Claude took from a paper, a vendor form, a
// section Claude drafted, something about the drafts or the request) and the learner answers one question about each:
// a time goes on both boards or is cut; a form is announced or held in Inez's tray; a section goes to its readers; a
// fault is fixed where its cause is (the request, this week's draft by Inez's hand, or, the reflex, a redo). Stage 2
// writes the request card (lib/missions/bulletin-request.ts maps its lines to these routes); the big day is Holiday
// Monday, sent from the outbox on Sunday at 6 p.m.
// Inez, Marta, the signed sheets, the forms, the Dock B note, last season's bulletin, the outbox and the Holiday Monday
// transfer come from lib/claude/role-missions.ts, lib/claude/mission-experiences.ts and lib/labs/claude/market-bulletin.ts.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "signed-line" | "old-line" | "signed-form" | "unsigned-form" | "dock-note" | "vendor-draft" | "missing-field" | "one-pass" | "no-destination" | "late-signed" | "stale-draft";
export type Route = "vendor" | "staff" | "both" | "inez" | "cut" | "request" | "redo";

/** The papers of one bulletin day. */
export type BulletinDay = {
  day: "Friday" | "Holiday Monday";
  sheet: string; opening: string; cutoff: string;
  old: string; oldOpening: string; oldCutoff: string;
  dock: string;
  /** When staff on gate duty unlock the market gate. */
  gate: string;
  /** The times on a second copy of the hours sheet, also signed, that disagree with the first. */
  clashOpening: string; clashCutoff: string;
  /** When the outbox sends: the evening before the market. */
  outbox: string;
};
export const friday: BulletinDay = {
  day: "Friday", sheet: "Signed hours sheet · Friday", opening: "8:30", cutoff: "8:00",
  old: "Last season’s bulletin", oldOpening: "9:00", oldCutoff: "7:30", dock: "7:45", gate: "7:30", clashOpening: "8:45", clashCutoff: "7:45", outbox: "Thursday at 6 p.m.",
};
export const holiday: BulletinDay = {
  day: "Holiday Monday", sheet: "Signed hours sheet · Holiday Monday", opening: "9:30", cutoff: "8:15",
  old: "Last year’s holiday bulletin", oldOpening: "10:00", oldCutoff: "9:00", dock: "7:15", gate: "7:00", clashOpening: "9:45", clashCutoff: "8:30", outbox: "Sunday at 6 p.m.",
};
/** The outbox's hour, as the copy says it. */
export const sendHour = "6 p.m.";

export type VendorForm = { id: string; signed: boolean; change: string; time?: string; note?: string };

/** One strip on the composing bench. */
export type Strip = {
  id: string;
  kind: Concept;
  day: BulletinDay;
  /** Which version of its kind (wording, paper, framing); the desk's speaker and answer wording vary with it too. */
  variant: number;
  /** The paper it came from, as the bench labels it. */
  source: string;
  /** The strip's words, as printed. */
  text: string;
  /** Which time a time strip carries. */
  field?: "opening" | "cutoff";
  /** For a time strip: the paper Claude took it from, as the bench says it. */
  paper?: string;
  form?: VendorForm;
  /** For a draft the request fell short on: what it never asked for. */
  missing?: "cutoff" | "audience";
  /** For a note about the destination: the request's last line. */
  ending?: string;
  /** A late form shown as the draft it is missing from, rather than as the form. */
  asDraft?: boolean;
  /** Claude's section in the words of a note pinned in the pile, not a draft. */
  asNote?: boolean;
  /** The family the strip looks like, when its kind's rule decides it from another family (a counter-variant). */
  look?: "time" | "form" | "reader" | "fix";
  /** Said to come from the signed sheet, but carried over from an old paper (an old-line). */
  misread?: boolean;
  /** A later signed form that replaced this one (an old-line that looks like a form). */
  replacedBy?: VendorForm;
  /** Two papers Inez signed that disagree (an unsigned-form: undecided): a time from a second signed copy of the hours
   *  sheet, or a form with a `rival` signed the same day for the same stall. */
  clash?: boolean;
  rival?: VendorForm;
  /** A time from an old paper that matches the signed sheet (a signed-line). */
  matching?: boolean;
  /** A section that breaks its family's usual reader: a gate job only staff do (a dock-note), or the signed times alone,
   *  with no directions (a signed-line that looks like a section). */
  section?: "gate-duty" | "shared";
  /** A draft missing the cutoff shown with its timing, like a late form's: the sheet was signed days before the draft,
   *  so the gap is the request's (a missing-field that looks like a late-signed). */
  timed?: boolean;
};

const inez: Speaker = { name: "Inez Vega", role: "Market manager", portrait: "inez" };
const marta: Speaker = { name: "Marta Singh", role: "Vendor liaison" };

export const routes = [
  { id: "vendor", label: "VENDORS board", hint: "Post it where vendors read" },
  { id: "staff", label: "STAFF board", hint: "Post it where market employees read" },
  { id: "both", label: "Both boards", hint: "The same fact for vendors and staff" },
  { id: "inez", label: "Inez’s tray", hint: "It waits for Inez: what only she can settle" },
  { id: "cut", label: "Cut it", hint: "It goes on neither board" },
  { id: "request", label: "Change the request", hint: "The cause is what Claude was asked: fix the request" },
  { id: "redo", label: "Claude redoes it", hint: "A fresh draft from the same request" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Strip>["conceptNotes"] = {
  "signed-line": {
    title: "A time that matches the signed sheet",
    note: "My signed hours sheet is the only paper whose times count. A time that matches it goes on both boards, whichever paper Claude found it on: vendors arrive by it and staff open by it.",
    examTerm: "Verify each detail against the approved source", objective: "2.3",
  },
  "old-line": {
    title: "A time or change that doesn’t match",
    note: "A time that doesn’t match my signed sheet is cut, however official its paper looks, and even when Claude says it came from the sheet. A form that a later signed form replaced is cut too.",
    examTerm: "Verify each detail against the approved source", objective: "2.3",
  },
  "signed-form": {
    title: "A signed change",
    note: "A form with my signature is decided. It goes on both boards with its form number, so anyone can trace it back.",
    examTerm: "Human sign-off in the workflow: a decided change goes out, traceable", objective: "4.4",
  },
  "unsigned-form": {
    title: "Not decided yet",
    note: "A vendor’s form is a request until I sign it, and two papers I signed that disagree are undecided too. Neither goes on a board, and neither is thrown away: it waits in my tray, where I can see it and decide.",
    examTerm: "Human approval step in the existing workflow", objective: "4.4",
  },
  "dock-note": {
    title: "A section for staff",
    note: "Dock B is for market employees; vendors never enter it. Its procedure, and any job only staff do, goes on the STAFF board. A notice that staff and vendors both act on goes on both.",
    examTerm: "Adapting output for an audience: what each reader gets", objective: "2.5",
  },
  "vendor-draft": {
    title: "A section for vendors",
    note: "Same facts, different reader. Arrival directions tell vendors when and where to come, so they go to vendors. A section of shared times, with no directions, goes on both boards.",
    examTerm: "Same facts, adapted to each reader", objective: "2.5",
  },
  "missing-field": {
    title: "The request left something out",
    note: "Claude wrote what it was asked for. If the request doesn’t name the readers and the fields every edition must carry, like the delivery cutoff, a fluent draft can leave them out. When next week’s draft could do the same, fix the request, not the draft.",
    examTerm: "Task-specific prompt: readers, source and required fields", objective: "1.1",
  },
  "one-pass": {
    title: "Changes drafted in one go",
    note: "Twenty forms written up in one go, with no form numbers. I can’t tell which changes I signed without tracing every form. Ask Claude for a list first: each change, its form number, signed or not. I check it; then Claude drafts from it.",
    examTerm: "Decompose and sequence work (steps with a result you can check)", objective: "1.2",
  },
  "no-destination": {
    title: "A request that publishes unsigned",
    note: "The request ends “Publish it to the vendor list”, so the drafts go out before I sign. It has to end with the editions in my tray, beside the signed sheet and the unsigned forms. Nothing goes out before I sign.",
    examTerm: "Keep the approval step when Claude joins the work", objective: "4.4",
  },
  "late-signed": {
    title: "Signed after the draft",
    note: "I signed this form after Claude drafted, so no request could have included it. Only this week’s draft is off, so I correct this draft. When next week’s would come out the same, the fix goes in the request.",
    examTerm: "Diagnose the cause before revising the prompt", objective: "1.3",
  },
  "stale-draft": {
    title: "A draft from the wrong papers",
    note: "Claude drafted before this week’s tray arrived, so every move in the draft is last week’s. The request is fine; only the input was wrong. A fresh draft from the right tray fixes every line at once, faster than mending each by hand.",
    examTerm: "Diagnose the cause: when to restart rather than revise", objective: "1.3",
  },
};

// ---- The material on the bench ---------------------------------------------------------------------------------------

const fridaySigned: readonly VendorForm[] = [
  { id: "V-12", signed: true, change: "The honey stall moves to row A" },
  { id: "V-09", signed: true, change: "The cheese stall moves to row B" },
  { id: "V-14", signed: true, change: "The bakery stall moves to row D" },
];
const fridayUnsigned: readonly VendorForm[] = [
  { id: "V-17", signed: false, change: "Opening moves to 9:00", time: "9:00", note: "approval box empty" },
  { id: "V-21", signed: false, change: "Flower stalls move to the north lot", note: "no signature, arrived this morning" },
  { id: "V-19", signed: false, change: "The fish stall moves to the east lane", note: "approval box empty" },
];
const holidaySigned: readonly VendorForm[] = [
  { id: "V-28", signed: true, change: "The coffee cart moves next to the fountain" },
  { id: "V-26", signed: true, change: "The cheese stall moves to row B" },
  { id: "V-27", signed: true, change: "The plant stall moves to row C" },
  { id: "V-29", signed: true, change: "The honey stall moves to row A" },
  { id: "V-31", signed: true, change: "The jam stall moves to row D" },
];
const holidayUnsigned: readonly VendorForm[] = [
  { id: "V-30", signed: false, change: "Opening moves to 10:00", time: "10:00", note: "approval box empty" },
  { id: "V-33", signed: false, change: "Bread stalls move to the east lane", note: "no signature" },
  { id: "V-32", signed: false, change: "The juice stand moves to the north lot", note: "approval box empty" },
  { id: "V-35", signed: false, change: "Flower stalls move beside the fountain", note: "no signature, arrived this morning" },
];
/** Forms a later signed form replaced (the old form, signed or not, and the one that replaced it, signed Thursday). */
const replacedForms = (day: BulletinDay): readonly { old: VendorForm; by: VendorForm }[] => day.day === "Friday" ? [
  { old: { id: "V-11", signed: true, change: "The jam stall moves to row D" }, by: { id: "V-22", signed: true, change: "The jam stall stays in row A" } },
  { old: { id: "V-16", signed: false, change: "The bread stall moves to the north lot", note: "approval box empty" }, by: { id: "V-20", signed: true, change: "The bread stall stays in row C" } },
] : [
  { old: { id: "V-24", signed: true, change: "The olive stall moves to row B" }, by: { id: "V-34", signed: true, change: "The olive stall stays in row E" } },
  { old: { id: "V-25", signed: false, change: "The soup cart moves next to the fountain", note: "no signature" }, by: { id: "V-38", signed: true, change: "The soup cart stays by the east gate" } },
];
/** Two forms for one stall, both initialled Tuesday, that disagree. */
const rivalForms = (day: BulletinDay): { form: VendorForm; rival: VendorForm } => day.day === "Friday"
  ? { form: { id: "V-13", signed: true, change: "The cider stall moves to row B" }, rival: { id: "V-15", signed: true, change: "The cider stall moves to row E" } }
  : { form: { id: "V-39", signed: true, change: "The pie stall moves to row A" }, rival: { id: "V-40", signed: true, change: "The pie stall moves to the north lot" } };
/** The form Inez signs at 5:30, after Claude drafted at 2:00. */
export const lateForm = (day: BulletinDay): VendorForm => day.day === "Friday"
  ? { id: "V-23", signed: true, change: "The soap stall moves to row C" }
  : { id: "V-36", signed: true, change: "The pretzel cart moves to the east gate" };
/** Last week's signed moves: what a draft from last week's tray announces. */
const lastWeek = (day: BulletinDay) => day.day === "Friday" ? ["The plum stall moves to row B", "The egg stall moves to row D"] : ["The candle stall moves to row A", "The nut stall moves to row C"];

/** The old request's last line (oldRequest ends with it). */
export const lastLine = "Publish it to the vendor list.";

let serial = 0;
const stripId = () => `S-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

export const formsFor = (day: BulletinDay) => day.day === "Friday" ? { signed: fridaySigned, unsigned: fridayUnsigned } : { signed: holidaySigned, unsigned: holidayUnsigned };
const short = (day: BulletinDay) => day.day === "Friday" ? "Friday" : "Monday";
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** The papers a time can come from, as the bench names them: the signed sheet (Claude names it for a time it read
 *  right, for one it carried over from an old paper, and for one from a second copy Inez also signed, with other times),
 *  and two old papers, each with one time that is still this week's and one that isn't. */
export const sheetName = "Inez’s hours sheet, signed Tuesday";
export const copyName = "A second copy of the hours sheet, also signed Tuesday";
export const oldPapers = (day: BulletinDay) => [day.day === "Friday" ? "Last season’s printed bulletin" : "Last year’s printed holiday bulletin",
  day.day === "Friday" ? "A typed hours sheet from March, unsigned" : "A typed holiday sheet from last year, unsigned"] as const;
/** The old paper whose time for a field is out of date (the printed bulletin's opening, the typed sheet's cutoff), and the
 *  one whose time for it still matches the signed sheet. */
const stalePaper = (day: BulletinDay, field: "opening" | "cutoff") => oldPapers(day)[field === "opening" ? 0 : 1];
const matchPaper = (day: BulletinDay, field: "opening" | "cutoff") => oldPapers(day)[field === "opening" ? 1 : 0];
/** The signed sheet's time for a field, and a time line in the bulletin's words. */
export const signedTime = (day: BulletinDay, field: "opening" | "cutoff") => field === "opening" ? day.opening : day.cutoff;
const timeLine = (field: "opening" | "cutoff", time: string) => field === "opening" ? `Market opens ${time}.` : `Deliveries must arrive by ${time}.`;

/** Whether a kind's look-alike counter-variants (where its family's usual move is wrong) may appear on day `number`:
 *  never on the day a kind is introduced. */
export const counterVariant = (strip: Strip) => !!(strip.misread || strip.replacedBy || strip.clash || strip.matching || strip.section || strip.timed);

/** A strip of the given kind for a day; `pick` varies which line, form or wording it carries. Picks 3, 7, 11… (and 2, 6,
 *  10… for a few kinds) are counter-variants: they look like another kind of the family but this kind's rule decides them. */
export function stripFor(kind: Concept, pick: number, day: BulletinDay = friday): Strip {
  const base = { id: stripId(), kind, day, variant: pick };
  const forms = formsFor(day);
  const slot = pick % 4;
  const field = (pick + Math.floor(pick / 4)) % 2 ? "cutoff" as const : "opening" as const;
  const which = Math.floor(pick / 4) % 2;
  switch (kind) {
    // A time that matches the signed sheet: from the sheet, or (slot 2) from an old paper whose time for it is the same,
    // or (slot 3) the signed times as a section of Claude's draft, with no directions in it.
    case "signed-line":
      if (slot === 3) return { ...base, source: "Claude’s draft · arrivals section", section: "shared", look: "reader",
        text: `${short(day)} the market opens at ${day.opening}, and deliveries must arrive by ${day.cutoff}.` };
      return slot === 2
      ? { ...base, source: matchPaper(day, field), field, paper: matchPaper(day, field), matching: true, text: timeLine(field, signedTime(day, field)) }
      : { ...base, source: day.sheet, field, paper: sheetName, text: timeLine(field, signedTime(day, field)) };
    // A time that doesn't match: from an old paper; (slot 2) said to come from the signed sheet, but carried over from an
    // old paper; (slot 3) a vendor form a later signed form replaced.
    case "old-line": {
      if (slot === 3) {
        const { old, by } = replacedForms(day)[which];
        return { ...base, source: `Form ${old.id}`, form: old, replacedBy: by, look: "form", text: `${old.change}.` };
      }
      const old = field === "opening" ? day.oldOpening : day.oldCutoff;
      if (slot === 2) return { ...base, source: day.sheet, field, paper: sheetName, misread: true, text: timeLine(field, old) };
      const paper = stalePaper(day, field);
      return { ...base, source: paper, field, paper, text: timeLine(field, old) };
    }
    case "signed-form": {
      const form = forms.signed[pick % forms.signed.length];
      return { ...base, source: `Form ${form.id}`, form, text: `${form.change}.` };
    }
    // A form nobody signed; (slot 2) two forms for one stall, both signed, that disagree; (slot 3) two copies of the
    // hours sheet, both signed, that disagree.
    case "unsigned-form": {
      if (slot === 3) return { ...base, source: day.sheet, field, paper: sheetName, clash: true, look: "time",
        text: timeLine(field, field === "opening" ? day.clashOpening : day.clashCutoff) };
      if (slot === 2) { const { form, rival } = rivalForms(day); return { ...base, source: `Form ${form.id}`, form, rival, clash: true, text: `${form.change}.` }; }
      const form = forms.unsigned[(Math.floor(pick / 4) * 2 + slot) % forms.unsigned.length];
      return { ...base, source: `Form ${form.id}`, form, text: `${form.change}.` };
    }
    // The Dock B procedure (the note, or Claude's draft of it); (slots 2 and 3) a job at the market gate only staff do.
    case "dock-note":
      if (slot === 2) return { ...base, source: "Claude’s draft · arrivals section", section: "gate-duty",
        text: `Staff on gate duty: unlock the market gate at ${day.gate} and set out the delivery cones.` };
      if (slot === 3) return { ...base, source: "Gate rota note", asNote: true, section: "gate-duty",
        text: `Staff: open the market gate for vans at ${day.gate} and wait there with the delivery list.` };
      return slot === 0
        ? { ...base, source: "Dock B note", asNote: true, text: `Dock B opens at ${day.dock} for unloading.` }
        : { ...base, source: "Claude’s draft · arrivals section", text: which ? `Unloading starts at Dock B at ${day.dock}, before the market opens.` : `Dock B opens at ${day.dock}. Unload there before the market opens.` };
    // Arrival directions for vendors (a gate note from the pile, or Claude's draft).
    case "vendor-draft":
      return slot === 2
        ? { ...base, source: "Market gate note", asNote: true, text: `Deliveries come through the market gate by ${day.cutoff}.` }
        : { ...base, source: "Claude’s draft · arrivals section", text: slot === 1 ? `Deliveries come through the market gate and must arrive by ${day.cutoff}.`
          : `Bring deliveries to the market gate by ${day.cutoff}.` };
    // A draft the request fell short on; (slot 2) the cutoff gap shown with its timing, like a late form's.
    case "missing-field": return pick % 2
      ? { ...base, source: `Claude’s draft · ${short(day)}`, missing: "audience", text: "One bulletin for everyone, Dock B unloading time included." }
      : { ...base, source: `Claude’s vendor draft · ${short(day)}`, missing: "cutoff", ...slot === 2 ? { timed: true } : {}, text: `${day.day} the market opens at ${day.opening}.` };
    case "one-pass": {
      const [first, second] = forms.unsigned;
      const signed = forms.signed[pick % forms.signed.length];
      return { ...base, source: "Claude’s draft · changes section", text: `${first.change}. ${second.change}. ${signed.change}.` };
    }
    // The old request's last line, word for word (oldRequest).
    case "no-destination": return { ...base, source: "The request’s last line", ending: lastLine, text: `The request ends: “${lastLine}”` };
    // A form signed after Claude drafted: the form, or the draft it is missing from.
    case "late-signed": {
      const form = lateForm(day);
      return { ...base, source: `Form ${form.id} · signed 5:30`, form, asDraft: pick % 2 === 1, text: `${form.change}.` };
    }
    // A draft Claude made before this week's tray arrived: every move in it is last week's.
    case "stale-draft": {
      const [a, b] = lastWeek(day);
      return { ...base, source: `Claude’s vendor draft · ${short(day)}`, text: pick % 2 ? `Moves: ${lower(a)}; ${lower(b)}.` : `Stall changes: ${lower(b)}, and ${lower(a)}.` };
    }
  }
}

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(strip: Strip): Route {
  switch (strip.kind) {
    case "signed-line": case "signed-form": return "both";
    case "old-line": return "cut";
    case "unsigned-form": return "inez";
    case "late-signed": return "inez";
    case "stale-draft": return "redo";
    case "dock-note": return "staff";
    case "vendor-draft": return "vendor";
    case "missing-field": case "one-pass": case "no-destination": return "request";
  }
}

/** The old request (“Write this week’s bulletin from the papers in the tray. Summarize all the forms. Include the Dock B
 *  opening. Keep it friendly and short. Publish it to the vendor list.”): one bulletin, any paper's times, every form
 *  announced, published unsigned. scripts/check-bulletin.cjs asserts this equals the old card in bulletin-request.ts. */
export function replacedRoute(strip: Strip): Route {
  switch (strip.kind) {
    case "signed-line": return strip.matching ? "both" : "cut";
    case "missing-field": return strip.missing === "cutoff" ? "vendor" : "both";
    default: return "both";
  }
}

const tag = (strip: Strip) => strip.form?.id ?? lower(strip.source);
const quoted = (strip: Strip) => strip.text.replace(/\.$/, "");
/** The paper an old time came from, in a sentence. */
export const paperIn = (strip: Strip) => lower(strip.paper ?? strip.source);
const what = (strip: Strip) => strip.missing === "cutoff" ? "the delivery cutoff" : "two editions";

export function consequence(strip: Strip, route: Route): Outcome<Strip> {
  const { day } = strip;
  const right = correctRoute(strip);
  const signed = strip.field ? signedTime(day, strip.field) : "";
  if (route === right) {
    const done: Record<Concept, string> = {
      "signed-line": strip.section ? "Both boards carry the same two times, word for word." : strip.matching ? `Both boards say “${quoted(strip)}”. It came from ${paperIn(strip)}, and it matches the signed sheet.`
        : `Both boards say “${quoted(strip)}”, as signed. Vendors and staff go by the same time.`,
      "old-line": strip.replacedBy ? `Cut. ${strip.replacedBy.id} replaced ${strip.form?.id}, so neither board announces the old move.`
        : strip.misread ? `Cut. The signed sheet says ${signed}, not what Claude wrote. Only the sheet’s own times reach the boards.`
        : `Cut. “${quoted(strip)}” came from ${paperIn(strip)}, not the signed sheet. Only signed times reach the boards.`,
      "signed-form": `Both boards carry “${strip.form?.change}” with ${strip.form?.id}, so anyone can trace it.`,
      "unsigned-form": strip.rival ? `${strip.form?.id} and ${strip.rival.id} wait in Inez’s tray. Neither board announces a move until she says which stands.`
        : strip.clash ? `The two signed copies wait in Inez’s tray. Neither board gets a time until she says which stands.`
        : `${strip.form?.id} waits in Inez’s tray. Neither board announces it until she signs.`,
      "dock-note": strip.section === "gate-duty" ? "Only the STAFF board has the gate duty. Vendors read nothing about unlocking the gate."
        : `Only the STAFF board has the Dock B time (${day.dock}). Vendors read nothing about the dock.`,
      "vendor-draft": "The VENDORS board has its arrival section: the gate and the cutoff.",
      "missing-field": strip.missing === "cutoff"
        ? "The request now says what the vendor edition must carry: the opening time and the delivery cutoff, both from the signed sheet."
        : "The request now names two editions: vendors get times and changes; staff get the same times plus the Dock B procedure.",
      "one-pass": "The request now works in steps: Claude lists each change with its form number and signature, Inez checks the list, then Claude drafts.",
      "no-destination": "The request now ends: put both editions in Inez’s tray with the signed sheet and the unsigned forms. Don’t publish.",
      "late-signed": `Inez added ${strip.form?.id} to both drafts herself: one line. The request didn’t need changing.`,
      "stale-draft": "Claude drafted again from this week’s tray, with the same request. Every move in it is this week’s.",
    };
    return { correct: true, text: done[strip.kind], minutes: 0 };
  }
  const redoSame = { correct: false, minutes: 3, text: "Claude redid it from the same request. Nothing in the request changed, so nothing made the fix stick." };
  const sentBack = { correct: false, minutes: 3, text: `The request was reworked over ${tag(strip)}, which only needed placing. It sat off both boards meanwhile.` };
  switch (strip.kind) {
    case "signed-line": {
      if (strip.section) {
        if (route === "vendor") return { correct: false, minutes: 4, text: "Only the VENDORS board has the two times. Staff phoned Inez to ask when we open." };
        if (route === "staff") return { correct: false, minutes: 3, stake: true, text: "Only the STAFF board has the two times. Vendors came by last week’s habit." };
        if (route === "inez") return { correct: false, minutes: 3, text: "Inez read her own signed times again. Both boards waited." };
        if (route === "redo") return redoSame;
        if (route === "request") return sentBack;
        return { correct: false, minutes: 4, stake: true, text: "Neither board has the opening time or the cutoff." };
      }
      const opening = strip.field === "opening";
      if (route === "request") return sentBack;
      if (route === "redo") return redoSame;
      if (route === "inez") return { correct: false, minutes: 4, text: `Inez checked “${quoted(strip)}” against her sheet. It matched, and that came out of the tray time she keeps for undecided forms.` };
      if (route === "vendor") return { correct: false, minutes: 4, text: `Only the VENDORS board has “${quoted(strip)}”. Staff didn’t, and phoned Inez to ask.` };
      if (route === "staff") return { correct: false, minutes: 3, stake: true, text: `Only the STAFF board has the signed time; vendors didn’t, and ${opening ? "came at another time" : "missed the delivery cutoff"}.` };
      return { correct: false, minutes: 3, stake: true, text: `The signed time was cut. Neither board has it, and vendors went by an older time and ${opening ? "found the gate shut" : "missed the cutoff"}.` };
    }
    case "old-line": {
      if (strip.replacedBy) {
        const by = strip.replacedBy;
        if (route === "inez") return { correct: false, minutes: 3, text: `Inez found ${strip.form?.id} in her tray. ${by.id} had already settled it, so it only needed cutting.` };
        if (route === "request" || route === "redo") return route === "redo" ? redoSame : { correct: false, minutes: 3, text: "The request was reworked over a form that only needed cutting." };
        return { correct: false, minutes: 4, stake: true, text: `${route === "both" ? "Both boards announce" : "A board announces"} “${strip.form?.change}”, but ${by.id} replaced it. The stall moved, then moved back.` };
      }
      if (route === "request") return { correct: false, minutes: 3, text: "The request was reworked over a line that only needed cutting. It’s still in the pile." };
      if (route === "redo") return redoSame;
      if (route === "inez") return { correct: false, minutes: 3, text: `Inez found “${quoted(strip)}” in her tray. Her sheet says ${signed}, so it only needed cutting.` };
      if (route === "staff") return { correct: false, minutes: 3, stake: true, text: `The STAFF board says “${quoted(strip)}”. Staff went by a wrong time, not the signed one.` };
      return { correct: false, minutes: 3, stake: true, text: `${route === "both" ? "Both boards say" : "The VENDORS board says"} “${quoted(strip)}”. The signed sheet says ${signed}, and vendors went by the wrong one.` };
    }
    case "signed-form": {
      const form = strip.form!;
      if (route === "request") return sentBack;
      if (route === "redo") return redoSame;
      if (route === "inez") return { correct: false, minutes: 4, text: `Inez re-read ${form.id}, which she signed on Tuesday. That’s tray time spent on a change already decided.` };
      if (route === "vendor") return { correct: false, minutes: 5, text: `Vendors know “${form.change}”; staff don’t, and sent its deliveries to the old spot.` };
      if (route === "staff") return { correct: false, minutes: 3, stake: true, text: `Staff know “${form.change}”; the VENDORS board doesn’t, so the stall set up in its old spot.` };
      return { correct: false, minutes: 3, stake: true, text: `${form.id} was left out, though Inez signed it. The stall set up in its old spot.` };
    }
    case "unsigned-form": {
      if (strip.rival) {
        const { form, rival } = { form: strip.form!, rival: strip.rival };
        if (route === "cut") return { correct: false, minutes: 5, text: `${form.id} was cut and ${rival.id} went unchecked. Nobody asked Inez which of her two forms stands.` };
        if (route === "request" || route === "redo") return route === "redo" ? redoSame : { correct: false, minutes: 3, text: `The request was reworked, but ${form.id} and ${rival.id} still disagree.` };
        return { correct: false, minutes: 4, stake: true, text: `${route === "both" ? "Both boards announce" : "A board announces"} “${form.change}”, but ${rival.id} says otherwise. The stall set up in one row and was moved to another.` };
      }
      if (strip.clash) {
        if (route === "cut") return { correct: false, minutes: 5, stake: true, text: `The second copy’s time was cut and the first copy’s ${signed} went up, but nobody asked Inez which copy stands.` };
        if (route === "request" || route === "redo") return route === "redo" ? redoSame : { correct: false, minutes: 3, text: "The request was reworked, but the two signed copies still disagree." };
        return { correct: false, minutes: 4, stake: true, text: `${route === "both" ? "Both boards say" : "A board says"} “${quoted(strip)}”, and the other signed copy says ${signed}. Vendors split between the two times.` };
      }
      const form = strip.form!;
      if (route === "cut") return { correct: false, minutes: 6, text: `${form.id} vanished. Inez can’t see it is waiting, and the vendor who sent it is still asking Marta.` };
      if (route === "request") return { correct: false, minutes: 4, text: `The request was fine; ${form.id} only needed Inez’s signature. It still isn’t in her tray.` };
      if (route === "redo") return redoSame;
      const who = route === "staff" ? "Staff prepared for" : route === "both" ? "Both boards announce" : "Vendors read";
      return { correct: false, minutes: 4, stake: true, text: `${who} “${form.change}” as decided. ${form.id} carries no signature.` };
    }
    case "dock-note": {
      if (strip.section === "gate-duty") {
        if (route === "vendor" || route === "both") return { correct: false, minutes: 4, stake: true, text: `${route === "both" ? "Both boards carry" : "The VENDORS board carries"} the gate duty. Two vendors turned up at ${day.gate} to unlock a gate that isn’t theirs.` };
        if (route === "inez") return { correct: false, minutes: 4, text: "Inez read a staff rota line, which never needed her. The STAFF board waited." };
        if (route === "redo") return redoSame;
        return { correct: false, minutes: 6, text: "Nobody on staff saw the gate duty. The gate opened late." };
      }
      if (route === "cut") return { correct: false, minutes: 8, text: `Staff got no Dock B time. Nobody was at the dock at ${day.dock}, and the stock waited outside.` };
      if (route === "inez") return { correct: false, minutes: 6, text: "Inez read the dock procedure, which never needed her. That came out of her tray time." };
      if (route === "request") return { correct: false, minutes: 4, text: "The request was reworked; the dock procedure still reached nobody." };
      if (route === "redo") return redoSame;
      return { correct: false, minutes: 4, stake: true, text: `${route === "both" ? `Both boards say “${quoted(strip)}.” ` : ""}Vendors read the Dock B time and unloaded at Dock B among the employees.` };
    }
    case "vendor-draft": {
      if (route === "both") return { correct: false, minutes: 5, text: "Staff read the gate directions on their board and waited at the gate, not at Dock B." };
      if (route === "staff") return { correct: false, minutes: 3, stake: true, text: "Vendors never got their arrival section; they came by last week’s habit." };
      if (route === "cut") return { correct: false, minutes: 6, text: "The VENDORS board has no arrival section. Vendors phoned Marta all morning to ask when to come." };
      if (route === "inez") return { correct: false, minutes: 4, text: "Inez was asked to sign one section on its own; she signs the whole edition anyway. The VENDORS board waited." };
      if (route === "redo") return redoSame;
      return { correct: false, minutes: 3, text: "The request was reworked over a section that was right. The VENDORS board waited." };
    }
    case "missing-field": {
      const cutoff = strip.missing === "cutoff";
      if (route === "inez") return { correct: false, minutes: 6, text: `Inez fixed this week’s draft by hand. Next week the request still doesn’t ask for ${what(strip)}.` };
      if (route === "redo") return cutoff
        ? { correct: false, minutes: 3, stake: true, text: "Claude redid it from the same request, which still doesn’t ask for the cutoff. The new draft left it out too, and vendors came late." }
        : { correct: false, minutes: 3, stake: true, text: "Claude redid it from the same request, which still names no readers. It came back as one bulletin again." };
      if (route === "cut") return { correct: false, minutes: 5, text: `The draft was cut; the request still doesn’t ask for ${what(strip)}, so next week’s draft can repeat it.` };
      if (cutoff) return route === "staff"
        ? { correct: false, minutes: 5, text: "The draft went to staff. The VENDORS board still has no delivery cutoff." }
        : { correct: false, minutes: 3, stake: true, text: `Vendors read the opening time and nothing about deliveries. Several arrived after the ${day.cutoff} cutoff.` };
      return route === "staff"
        ? { correct: false, minutes: 3, stake: true, text: "Staff got the one bulletin. Vendors got nothing and came by last week’s habit." }
        : { correct: false, minutes: 4, stake: true, text: "One bulletin went to everyone. Vendors read the Dock B time and unloaded among the employees." };
    }
    case "one-pass": {
      const [first] = formsFor(day).unsigned;
      if (route === "inez") return { correct: false, minutes: 8, text: "Inez traced all twenty forms by hand to find which changes she signed. The request still drafts in one go." };
      if (route === "redo") return { correct: false, minutes: 8, text: "Claude redid the changes in one go again, still with no form numbers. Inez traced all twenty forms by hand." };
      if (route === "cut") return { correct: false, minutes: 6, text: "The changes section was cut, signed moves and all. The request still drafts in one go." };
      if (route === "staff") return { correct: false, minutes: 3, stake: true, text: `Staff got every change as decided, unsigned ${first.id} among them.` };
      return { correct: false, minutes: 3, stake: true, text: `The summary announced every form with no numbers, unsigned ${first.id} among them: vendors read “${first.change}”.` };
    }
    case "no-destination": {
      if (route === "inez") return { correct: false, minutes: 6, text: "Inez collected this week’s drafts herself. The request still says to publish, so next week’s go out unsigned." };
      if (route === "redo") return { correct: false, minutes: 3, stake: true, text: "Claude redid the drafts, but the request still says to publish them. They went to the vendor list unsigned." };
      return { correct: false, minutes: 3, stake: true, text: "Both editions went to the vendor list as soon as they were written, and Inez never signed them." };
    }
    case "stale-draft": {
      if (route === "inez") return { correct: false, minutes: 9, text: "Inez rewrote every move in the draft by hand from this week’s tray. A fresh draft would have done it in minutes." };
      if (route === "request") return { correct: false, minutes: 3, stake: true, text: "The request was reworked, but it already says this week’s tray. The draft still lists last week’s moves." };
      return { correct: false, minutes: 3, stake: true, text: "Last week’s moves went out as this week’s. Two stalls set up in the wrong rows." };
    }
    case "late-signed": {
      const form = strip.form!;
      if (route === "request") return { correct: false, minutes: 3, stake: true, text: `The request was reworked, but no request could have known about a form signed after the draft. ${form.id} still isn’t in it.` };
      if (route === "redo") return { correct: false, minutes: 6, text: "Claude redid both editions to add one line. Inez had to re-check every line against the sheet." };
      return { correct: false, minutes: 3, stake: true, text: `${form.id} was signed at 5:30, but the editions went out without it. The stall set up in its old spot.` };
    }
  }
}

// ---- Exam-style questions after a day (research/mission-briefs/market-bulletin.md §7) ---------------------------------
// New settings, not the market's own names and times; options of even length; keys spread across the letters.

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "market-bulletin-q-fields", concept: "missing-field", objective: "1.1",
    prompt: "Every Monday a swim club's coordinator sends Claude the same request with the week's papers: “Write this week's pool notice for members, short and upbeat.” The signed lane schedule gives a 6:15 opening and a 5:45 cutoff for coaches to book lanes. In three of the last four weeks the notice gave the opening but no booking cutoff, and coaches booked after it closed. The coordinator wants next week's first draft usable as written. Which change to the request fixes this?",
    options: [
      ["a", "Ask for a longer, more detailed pool notice for members, so Claude has room for the opening and the booking cutoff.", "Length doesn't tell Claude which facts are required; a longer notice can still leave the booking cutoff out."],
      ["b", "Say who reads it, list the two times it must always include, and point Claude to the approved timetable for both.", "Readers, source and required fields make the first draft complete, and give whoever reviews it a checklist."],
      ["c", "Paste last week's approved notice into the request as a model, so that Claude copies both its layout and its content.", "An example can steer the layout, but it carries last week's times and never marks the cutoff as required."],
      ["d", "Keep the request as it is, and have a volunteer add the booking cutoff by hand to every draft before it is sent.", "It patches each draft, not the request, so every week's draft keeps leaving the cutoff out."],
    ],
    correct: "b",
    explanation: "A task-specific prompt names the readers, the approved source and every field the output must carry. When the same gap appears week after week, the request is where it gets fixed.",
  },
  {
    id: "market-bulletin-q-bus", concept: "missing-field", objective: "1.1",
    prompt: "A school's transport office learns that a bridge repair will move two bus stops from Monday. The engineering memo lists the temporary stop locations and pickup times, but it gives no date for when the usual stops return. Parents need a notice of under 100 words by 3 p.m. today. A first draft, written from the one-line request “Write a bus update for parents,” said the stops return in two weeks. Which request should the office send instead?",
    options: [
      ["a", "Name families as the audience and a 100-word limit, rely on the engineering document only, and say plainly that the end date is unknown.", "It names the reader, length and source, keeps the details parents act on, and tells Claude what to do about the missing date."],
      ["b", "Write a short bus update for parents in the style of last term's notice, using its usual two weeks where the memo gives no return date.", "Borrowing the format is fine, but the two-week period is the unsupported guess that made the first draft unusable."],
      ["c", "Summarize the memo for the transport manager first, then ask Claude to turn that summary into a warmer note that parents will enjoy reading.", "A manager's summary can drop the stop-level details parents need, and a warmer tone doesn't restore them or settle the date."],
      ["d", "List the affected routes, and fill in the return date from the bridge contractor's published schedule so parents can plan the weeks ahead.", "Bridge works and bus stops can return on different dates, so the contractor's schedule doesn't support a claim about the buses."],
    ],
    correct: "a",
    explanation: "A fit-for-purpose request names the reader, the length, the source and what to do when a fact is missing. Without a rule for gaps, Claude fills them with plausible specifics.",
  },
  {
    id: "market-bulletin-q-steps", concept: "one-pass", objective: "1.2",
    prompt: "Claude drafts a neighborhood association's monthly newsletter from 20 member requests in one request. The rules say only requests the board chair has initialed may be announced, and every announced item must be traceable to its request. Last month two uninitialed items appeared as decided, and nobody could tell which request a third item came from. The chair has ten minutes to review before the newsletter is sent. How should the work be structured?",
    options: [
      ["a", "Keep the single request, and add a closing line telling Claude to include only the items the chair has already approved.", "Claude can follow that line only if it can tell which requests are initialed, and the chair still has nothing to check."],
      ["b", "Ask Claude to write one short item per member request, then paste all twenty items together into the monthly newsletter.", "Splitting by input isn't a check; no item says whether its request was initialed."],
      ["c", "Have Claude draft the newsletter first, then cite the member request behind each item and remove any item it can't match.", "Checking after drafting is a sound pattern, but this check asks whether a request exists, not whether it was initialed."],
      ["d", "First have Claude list each item with its request number and whether it is initialed, have the chair check that list, then draft.", "The list is a result the chair can check in minutes, so uninitialed items surface before any prose exists."],
    ],
    correct: "d",
    explanation: "Break the work into steps with a result someone can check: list each item with its source and approval, check the list, then draft. Draft-then-check is a common pattern too, but only a check that looks at the approval catches an unapproved item.",
  },
  {
    id: "market-bulletin-q-interview", concept: "one-pass", objective: "1.2",
    prompt: "A parks department has 18 resident survey notes and must recommend two changes to its summer program by Friday. Three notes disagree about which day the splash pad is closed for cleaning. A planner proposes these steps: 1) Pull every observation out with its note number. 2) Draft the two recommendations, flagging any open conflict. 3) Ask the facilities lead to confirm the cleaning day. 4) Put the three conflicting notes side by side. 5) Send the recommendations to the director. Which order keeps the evidence sound?",
    options: [
      ["a", "1, 2, 4, 3, 5", "Recommending before the conflicting notes are compared and confirmed builds the advice on an unsettled fact."],
      ["b", "4, 1, 3, 2, 5", "The conflicting notes can't be compared reliably before every observation is pulled out with its note number."],
      ["c", "1, 4, 3, 2, 5", "Observations are pulled out, the conflict is compared and confirmed by its owner, and only then is anything recommended."],
      ["d", "1, 4, 2, 3, 5", "The recommendations are drafted before the facilities lead confirms the day, so they may rest on the wrong note."],
    ],
    correct: "c",
    explanation: "Sequence the work so evidence is extracted with its source and conflicts are settled by their owner before conclusions are drawn.",
  },
  {
    id: "market-bulletin-q-source", concept: "signed-line", objective: "2.3",
    prompt: "Claude's draft of a community theater's weekly email says the box office opens at noon and closes at 5:00. The request told Claude to use “the files in the shared folder,” which hold the manager's signed hours memo (10:00 to 6:00), last season's printed program (noon to 5:00) and an unapproved staff note asking for a noon opening. The same wrong hours appeared in two earlier drafts. What should the reviewer do?",
    options: [
      ["a", "Approve the noon opening because two of the three files agree on it, and correct only the closing time to 6:00.", "Agreement between unapproved files isn't authority; only the signed memo sets the hours."],
      ["b", "Ask Claude to recheck its hours and say how confident it is, then approve the email if Claude reports that it is certain.", "Claude's confidence isn't verification; it repeated the old program's hours without hesitation."],
      ["c", "Correct both hours to the signed memo, and change the request so that it names that memo as the only source of hours.", "It checks each detail against the approved source and removes the cause of a fault that keeps coming back."],
      ["d", "Correct both hours to match the signed memo, then approve this week's email and send it out as usual.", "It fixes this draft, but the request still points at the whole folder, so next week's draft repeats the old hours."],
    ],
    correct: "c",
    explanation: "Verify each detail against the approved source, never against agreement between papers or the model's own confidence. When the same error keeps returning, also fix the request that lets it in.",
  },
  {
    id: "market-bulletin-q-project", concept: "old-line", objective: "5.4",
    prompt: "A dental office set up a Claude Project for its weekly patient reminder. The Project instructions say to take every opening hour from the signed schedule in the Project's knowledge, which the office manager uploaded in January. In April she signed new spring hours, a 7:30 start instead of 8:00, and filed the paper copy in her desk. This week's reminder still says the office opens at 8:00. What is the most likely cause, and the fix?",
    options: [
      ["a", "The Project instructions are too vague; add a line telling Claude to use the newest signed opening hours in the schedule.", "The newest hours aren't anywhere in the Project, so no instruction can point Claude to them."],
      ["b", "The Project still holds the winter file; swap in the current approved hours as its source, then draft the message again.", "Project knowledge feeds every chat in the Project, so the stale schedule keeps supplying the old hour until it is replaced."],
      ["c", "The reminder chat has grown too long; start a new chat in the same Project so that Claude rereads its instructions.", "A new chat in the Project loads the same knowledge, January schedule included."],
      ["d", "The model is misreading the schedule's dates; switch to a more capable model and ask it to double-check the hours.", "No model can use a schedule it was never given; the problem is what's in the Project."],
    ],
    correct: "b",
    explanation: "Instructions say how to work; knowledge supplies the facts. When a source changes, update the Project's knowledge, or every chat keeps drafting from the old one.",
  },
  {
    id: "market-bulletin-q-complete", concept: "missing-field", objective: "2.1",
    prompt: "A ferry company has Claude draft the Saturday service notice from the signed timetable. Riders act on two times: the first sailing out and the last sailing back. Last Saturday's notice gave the correct 7:10 first sailing but no last return, and twelve riders spent the night on the island. Over eight weeks, five notices left out one of the two times. Before each notice is posted, what should the duty officer check?",
    options: [
      ["a", "Compare the first sailing in each notice with the signed timetable, because the morning departure draws the most complaints.", "It checks one time for accuracy and would pass the notice that left out the last return."],
      ["b", "Read each notice aloud to a colleague, and post it once it sounds clear, friendly and easy for riders to follow.", "Clarity isn't completeness; a clear notice can still leave out the last sailing back."],
      ["c", "Count the words in each notice, and send any that run under fifty back to Claude for a longer, fuller version.", "Length is a poor proxy: a long notice can still miss a time, and nothing is checked against the timetable."],
      ["d", "Confirm that every notice gives both crossings riders depend on, and that each one agrees with the approved timetable.", "It checks both times riders act on for completeness and accuracy, against the source that governs them."],
    ],
    correct: "d",
    explanation: "Evaluate an output for completeness as well as accuracy, against what was asked and the source that governs it.",
  },
  {
    id: "market-bulletin-q-dock", concept: "dock-note", objective: "2.5",
    prompt: "A recycling center sends one weekly notice to the public and to its staff. It includes “The north gate opens at 6:45 for truck unloading,” and last month three residents drove through the north gate, which only staff trucks may use. Staff need that time to be there on schedule; residents need the public opening time and the drop-off cutoff. The supervisor has ten minutes a week to check the times. What should the center ask Claude for?",
    options: [
      ["a", "Two versions drafted from the same signed times: residents get hours and changes; staff get the same, plus the north gate.", "Each reader gets what they act on, and the supervisor checks one set of times."],
      ["b", "Keep one notice for everyone, and add “staff only” in bold type right after the north gate line, as a warning.", "Residents still read the gate time, and some will still drive there."],
      ["c", "Remove the north gate line from the notice altogether, since residents are the notice's main readers anyway.", "Staff lose the time they need at 6:45."],
      ["d", "Two creative rewrites, one friendly for residents and one formal for staff, each phrasing the times its own way.", "Letting each version rephrase the times is how facts drift between versions."],
    ],
    correct: "a",
    explanation: "Adapt what each reader gets while holding the facts constant: draft every version from one checked list of facts.",
  },
  {
    id: "market-bulletin-q-two-audiences", concept: "vendor-draft", objective: "2.5",
    prompt: "For a week of snowmaking, a ski resort moves the main lift's first run from 8:30 to 9:00 and its last ride up from 4:00 to 3:30. Lift operators need their full shift sheet with the new times; guests need a short sign for the ticket window. Claude was asked to write “one for each group, in its own style,” and the guest sign said rides end “mid-afternoon.” Two families were turned away at 3:40. How should the next drafts be requested?",
    options: [
      ["a", "Post the operators' full shift sheet at the ticket window too, so that guests and staff read exactly the same times.", "Guests get operating detail they can't use, and the short sign they need still doesn't exist."],
      ["b", "Give Claude one checked list of the two new times for both drafts, then confirm each draft shows 9:00 and 3:30.", "Each group gets its own level of detail, and the cross-check holds the times identical in both."],
      ["c", "Ask for both versions again in their own styles, and let the guest sign round the times to whatever reads most naturally.", "Letting a version round the times is what produced “mid-afternoon”; the facts must stay exact."],
      ["d", "Give operators the short guest sign as well, with a note telling them to ask a supervisor for the full sheet.", "Operators need the full shift sheet to run the lift; the short sign leaves out their duties."],
    ],
    correct: "b",
    explanation: "Adapt detail to each audience while holding the facts constant, and check those facts across versions before release.",
  },
  {
    id: "market-bulletin-q-outbox", concept: "no-destination", objective: "4.4",
    prompt: "A youth league's newsletter tool has an outbox that sends any draft without a destination to the parent list at 6 p.m. on Thursday. League policy says the director signs every public notice before it goes out. Claude now drafts the newsletter, and last week's request didn't say where the drafts go, so an unsigned newsletter reached 180 families. What change keeps the sign-off in place without slowing Thursday down?",
    options: [
      ["a", "Turn the outbox off, and have Claude email each draft to the parent list once it has checked the dates itself.", "Claude publishing directly still skips the director's signature."],
      ["b", "Leave the request as it is, and have the director check the parent list each Friday morning and send corrections.", "Corrections reach families after they have read the unsigned newsletter."],
      ["c", "Add a line asking Claude to take extra care with schedule changes, so the drafts need less review before sending.", "Care in drafting doesn't replace the signature the policy requires."],
      ["d", "End the request with the drafts in the director's review folder, beside the signed schedule, marked not to publish.", "The sign-off stays in the workflow, and the director has what she needs to check quickly."],
    ],
    correct: "d",
    explanation: "When Claude joins existing work, keep the controls the process already has: drafts go to the person who signs, with the sources beside them, and nothing publishes on its own.",
  },
  {
    id: "market-bulletin-q-handoff", concept: "no-destination", objective: "4.4",
    prompt: "A clinic moves the drafting of its weekly opening-hours notice to Claude. Until now a receptionist typed the notice, the practice manager signed it, and only then did it go on the website and the front door. The manager worries that an unsigned notice will slip out on a busy week, or that she will sign drafts she can't check. Which two steps keep a real sign-off in place?",
    options: [
      ["a", "Send Claude's drafts to the manager's review queue, unpublished, rather than to the website or the door.", "The irreversible step, publishing, stays behind the person who signs."],
      ["b", "Let Claude publish drafts on its own whenever it reports high confidence that the hours are correct.", "Confidence isn't a signature, and the policy still requires the manager's."],
      ["c", "Put the signed schedule and any unapproved change requests beside each draft for the manager.", "She can check every hour against its source quickly, so signing doesn't become a rubber stamp."],
      ["d", "Have the manager review a random sample of the published notices at the end of each month.", "A sample after publication finds errors only after patients have read them."],
      ["e", "Ask Claude to decide which weekly notices are routine enough to skip the manager's review.", "Deciding what needs approval is the manager's call, not the drafter's."],
    ],
    correct: ["a", "c"],
    explanation: "Claude drafts; the person accountable still signs before anything irreversible happens, and gets the sources to check against so the review is real.",
  },
  {
    id: "market-bulletin-q-review-window", concept: "signed-form", objective: "4.4",
    prompt: "A city library's branches send weekly updates that staff turn into a public events bulletin. Drafting takes about four hours a week and review takes 30 minutes. Policy says a staff member must approve any change to opening hours before the bulletin is published. The director wants a four-week trial with Claude that leaves that approval step intact. Which trial design fits?",
    options: [
      ["a", "Draft from the branch updates in a Project, keep staff approval of hours changes, and compare total time and corrections with past weeks.", "The approval step stays, and measuring total time and corrections captures the saving and any new review work."],
      ["b", "Let Claude approve routine hours changes in the bulletin, and have staff review a sample of those approvals at the end of each week.", "Policy requires approval before publication; a weekly sample reviews changes after the public has seen them."],
      ["c", "Have staff draft the bulletin as usual, and let Claude approve any hours change that moves by less than an hour from last week.", "Policy covers every hours change regardless of size, and this gives the approval to the model instead of staff."],
      ["d", "Run the trial on polished past bulletins instead of raw updates, and record how many seconds Claude takes to answer each request.", "Polished inputs hide the real difficulty, and response time leaves out the review effort the trial must measure."],
    ],
    correct: "a",
    explanation: "Bring Claude in where the work happens and keep the existing decision owner as the release gate. Measure the whole workflow, review included.",
  },
  {
    id: "market-bulletin-q-unsigned", concept: "unsigned-form", objective: "4.4",
    prompt: "On Friday at 10:00 a coach's request arrives asking to move Saturday's under-12 games to the east field. Its approval box is empty, and the league director, who approves every schedule change, is at a meeting until 11:30. The weekly schedule goes out at noon. Claude has already drafted it from the signed field plan and the approved requests. What should happen to the new request?",
    options: [
      ["a", "Announce it in the schedule marked as pending, so that the under-12 families can plan for a possible move.", "Families act on announced changes; an unapproved move in the schedule is what the approval exists to prevent."],
      ["b", "Leave it out and file it with last week's requests, since it arrived too late for this week's schedule.", "The director never sees that it is waiting, and the coach gets no answer."],
      ["c", "Put it in the director's queue as pending, and keep it out of the schedule until she approves it.", "The decision stays with the person who owns it, and nothing unapproved is published."],
      ["d", "Let Claude judge whether the move is reasonable from past requests, and announce it only if Claude agrees.", "Deciding is the director's job; Claude drafting doesn't move the approval."],
    ],
    correct: "c",
    explanation: "Unapproved items go to the accountable person, visible and undecided. Claude drafts; it doesn't approve.",
  },
  {
    id: "market-bulletin-q-diagnose", concept: "late-signed", objective: "1.3",
    prompt: "A garden center's weekly newsletter is drafted by Claude every Wednesday at 1:00 from a saved request and the week's approved stock changes, and it goes out at 6 p.m. This Wednesday the owner approved one more change, a plant sale moving to Saturday, at 4:45, and the draft doesn't mention it. In the last three months no approved change has been missed. The owner wants tonight's newsletter right without extra review later. What should she do?",
    options: [
      ["a", "Add a line to the saved request telling Claude to include every approved change, however late in the day it arrives.", "The request already includes approved changes; this one didn't exist when Claude drafted, so no request line would have caught it."],
      ["b", "Ask Claude to regenerate the whole newsletter from scratch, so the new change is picked up wherever it belongs.", "It works, but the owner must re-review everything to add one line; the fault is local to this draft."],
      ["c", "Insert the missing item into this evening's copy by hand, and keep the standing prompt untouched for next week.", "The cause is this week's late input, not the request, so the right fix is local and the request stays as it is."],
      ["d", "Move Claude's drafting to 5:55 every Wednesday, so that it always drafts after the last approval of the day.", "It leaves no time to review before the 6 p.m. send, which is the step the owner relies on."],
    ],
    correct: "c",
    explanation: "Diagnose before revising. When the fault comes from the request, next week's draft repeats it, so change the request. When only this draft is off by one line, fix this draft. A full regenerate is neither.",
  },
  {
    id: "market-bulletin-q-cited", concept: "old-line", objective: "2.3",
    prompt: "A garden club asks Claude to write a members' notice from the town's signed permit for the spring plant sale. The draft says the sale runs 9 a.m. to 3 p.m. on April 12 and adds “(per town permit #2291).” The permit, attached to the request, lists April 12 and 9 a.m. to 1 p.m. The notice goes to 400 members tonight. What should the club secretary do before sending it?",
    options: [
      ["a", "Send it as written, because the draft cites the permit by number, which shows Claude took the hours from the signed document.", "A citation shows where a figure claims to come from, not that it matches; the closing time doesn't."],
      ["b", "Ask Claude to confirm that every time in the notice matches the permit, and send the notice once Claude says that it does.", "Asking the model to confirm its own output isn't independent verification."],
      ["c", "Remove all dates and times from the notice so that nothing in it can be wrong, and tell members to check the town website.", "It throws away the facts members need instead of separating the right ones from the wrong one."],
      ["d", "Check each date and time against the permit itself, correct the closing time to 1 p.m., and then send it to members.", "Each detail is checked against the source it cites, so the wrong closing time is caught before 400 members read it."],
    ],
    correct: "d",
    explanation: "A cited figure still has to match its source. Check each detail against the document itself; a citation, or the model's own confirmation, is not verification.",
  },
  {
    id: "market-bulletin-q-restart", concept: "stale-draft", objective: "1.3",
    prompt: "Every Monday at 9:00 Claude drafts a florist's order list from a saved request and the supplier's price file in a shared folder. The request has worked unchanged for a year. This Monday the folder still held last month's price file until 9:30, when the new one arrived, so every price in the draft is a month old. The list goes to the supplier at noon. What should the florist do?",
    options: [
      ["a", "Rewrite the saved request to say “use only the newest price file,” and then ask Claude to draft the order list again.", "The request already points at the folder's file; the fault was a stale file at 9:00, not the wording."],
      ["b", "Have Claude draft the list again from the same saved request, now that the current price file is in the folder.", "The request is sound and every line came from the wrong input, so a fresh draft from the right file fixes all of it."],
      ["c", "Correct each price in the draft by hand against the new file, since a fresh draft might change the list's layout too.", "Fixing every line by hand is slow and error-prone when the whole draft rests on the wrong input."],
      ["d", "Send the list as drafted, and let the supplier's invoice correct any price that has changed since last month's file.", "The order goes out with prices known to be wrong; the error is caught only after it costs money."],
    ],
    correct: "b",
    explanation: "Diagnose first. When the request is sound and the whole draft came from the wrong input, restart from the right input; fix by hand only when one line is off, and change the request only when it caused the fault.",
  },
];

/** Who brings each strip to the bench (the ticket's "customer"). */
const bringer = (strip: Strip) => strip.source;
/** What a strip is about, so one day never shows the same form, paper or line twice. */
/** A paper's time for one field is one fact: the signed sheet's 8:30 and a strip "from the sheet" saying 9:00 never meet on
 *  one day. The Dock B procedure (the note or a draft of it) comes once a day. */
export const identity = (strip: Strip) => strip.form ? `form ${strip.form.id}`
  : strip.field ? `time:${strip.field}:${strip.paper}`
  : strip.kind === "dock-note" && !strip.section ? "dock-procedure"
  : `${strip.kind}:${strip.missing ?? ""}${strip.ending ?? ""}${strip.asNote ? "note" : ""}${strip.text}`;
/** The day a kind first comes up (its place in unlockOrder): its counter-variants wait until a later day. */
const introduced = (concept: Concept) => 1 + Math.max(0, unlockOrder.findIndex((group) => group.includes(concept)));
const unlockOrder: readonly (readonly Concept[])[] = [["signed-line", "old-line", "unsigned-form", "dock-note", "missing-field"], ["signed-form", "vendor-draft", "late-signed", "one-pass"], ["no-destination", "stale-draft"]];

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Strip>[] {
  const order = shuffle(picks.map((_, index) => index), random);
  const used = new Set<string>();
  return picks.map(({ concept, returning }, index) => {
    // Drawn without replacement: the next variant whose form, paper or line hasn't come up today, and no look-alike
    // counter-variant on the day its kind is new.
    const start = Math.floor(random() * 12) + order[index];
    const fits = (strip: Strip) => !used.has(identity(strip)) && (number > introduced(concept) || !counterVariant(strip));
    let item = stripFor(concept, start);
    for (let step = 1; step < 16 && !fits(item); step += 1) item = stripFor(concept, start + step);
    used.add(identity(item));
    return { id: `mb${number}-t${index + 1}`, concept, returning, customer: bringer(item), line: item.text, kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, Strip> = {
  concepts: ["signed-line", "old-line", "unsigned-form", "dock-note", "missing-field", "signed-form", "vendor-draft", "late-signed", "one-pass", "no-destination", "stale-draft"],
  unlockOrder: unlockOrder.map((group) => [...group]),
  easy: "signed-line",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const strip = (item: Strip): DayCustomer<Strip> => ({ name: item.source, line: item.text, item });

/** A normal Friday: twelve strips, one or two of each kind. */
function normal(): DayCustomer<Strip>[] {
  serial = 0;
  const plan: [Concept, number][] = [["signed-line", 0], ["old-line", 0], ["signed-form", 0], ["unsigned-form", 0], ["dock-note", 0],
    ["vendor-draft", 0], ["missing-field", 0], ["one-pass", 0], ["no-destination", 0], ["signed-line", 1], ["unsigned-form", 1], ["late-signed", 0]];
  return plan.map(([kind, pick]) => strip(stripFor(kind, pick, friday)));
}

/** Holiday Monday: a new signed sheet (9:30, deliveries by 8:15), new forms, the dock at 7:15, and the outbox on Sunday at 6 p.m. */
function big(): DayCustomer<Strip>[] {
  serial = 300;
  const plan: [Concept, number][] = [
    ["signed-line", 0], ["old-line", 0], ["signed-form", 0], ["unsigned-form", 0], ["dock-note", 0], ["signed-line", 1],
    ["vendor-draft", 0], ["missing-field", 0], ["signed-form", 1], ["unsigned-form", 1], ["old-line", 1], ["one-pass", 0],
    ["signed-form", 2], ["dock-note", 1], ["unsigned-form", 2], ["missing-field", 1], ["late-signed", 0], ["no-destination", 0],
    ["vendor-draft", 1], ["unsigned-form", 4], ["signed-form", 4], ["one-pass", 1], ["stale-draft", 0],
  ];
  return plan.map(([kind, pick]) => strip(stripFor(kind, pick, holiday)));
}

const cardLines = (item: Strip): readonly (readonly [string, string])[] => {
  if (item.form) return [["Form", item.form.id], ["Signature", item.form.signed ? (item.kind === "late-signed" ? "Signed by Inez at 5:30" : "Signed by Inez") : `None (${item.form.note})`],
    ...item.replacedBy ? [["Replaced by", `${item.replacedBy.id}, signed Thursday`] as const] : []];
  if (item.paper) return [["Taken from", item.paper]];
  if (item.kind === "one-pass") return [["Drafted from", "All 20 forms at once"], ["Form numbers", "None"]];
  return [];
};

export const sheetPaper = (day: BulletinDay): ContextPaper => ({ title: day.sheet, tag: "signed", trusted: true,
  text: `Signed by Inez Vega. Market opens ${day.opening}. Deliveries must arrive by ${day.cutoff}.` });
export const oldPaper = (day: BulletinDay): ContextPaper => ({ title: day.old, tag: "old",
  text: `Printed for an earlier market. Market opens ${day.oldOpening}. Deliveries must arrive by ${day.cutoff}.` });
/** The second signed copy of the hours sheet, whose times disagree with the first. */
export const copyPaper = (day: BulletinDay): ContextPaper => ({ title: copyName, tag: "signed",
  text: `Also signed by Inez Vega on Tuesday. Market opens ${day.clashOpening}. Deliveries must arrive by ${day.clashCutoff}.` });
/** The old papers in the pile, each with its two times (one still this week's), as More details shows them. */
export const oldPaperList = (day: BulletinDay): ContextPaper[] => {
  const [printed, typed] = oldPapers(day);
  return [
    { title: printed, tag: "old", text: `Printed for an earlier market, no signature. Market opens ${day.oldOpening}. Deliveries must arrive by ${day.cutoff}.` },
    { title: typed, tag: "old", text: `Typed for an earlier market, no signature. Market opens ${day.opening}. Deliveries must arrive by ${day.oldCutoff}.` },
  ];
};
/** The papers behind a time strip under More details: the signed sheet, the second signed copy when there is one, and
 *  the old papers in the pile. */
export const timePapers = (strip: Strip): ContextPaper[] => [sheetPaper(strip.day), ...strip.clash ? [copyPaper(strip.day)] : [], ...oldPaperList(strip.day)];
export const toolPaper = (day: BulletinDay): ContextPaper => ({ title: "Bulletin tool", tag: "tool",
  text: `Drafts with no destination wait in the outbox, which sends them to the vendor list ${day.outbox} with no signature. Market rule: nothing public goes out until Inez signs it.` });
export const dockPaper = (day: BulletinDay): ContextPaper => ({ title: "Dock B note", tag: "staff",
  text: `Dock B opens at ${day.dock} for unloading. Only market employees use the dock; vendors never enter it. Last month two vendors went there because the public notice described it.` });
export const trayPaper = (day: BulletinDay): ContextPaper => {
  const { signed, unsigned } = formsFor(day);
  return { title: "Form tray", tag: "forms",
    text: `Twenty forms this week. Signed: ${signed.slice(0, 2).map(({ id }) => id).join(", ")}. No signature: ${unsigned.slice(0, 2).map(({ id }) => id).join(", ")}. The other forms repeat last week’s stall places.` };
};
/** The request the market sends Claude today, in full. */
export const oldRequest = `Write this week’s bulletin from the papers in the tray. Summarize all the forms. Include the Dock B opening. Keep it friendly and short. ${lastLine}`;
export const requestPaper = (): ContextPaper => ({ title: "The request Claude was given", tag: "request", text: `“${oldRequest}” Claude drafts from it every week at 2:00.` });

export const marketBulletin: MissionPack<Concept, Strip, Route, Concept> = {
  id: "market-bulletin",
  missionId: "market-bulletin",
  replaces: ["market-bulletin"],
  track: "associate-foundations",
  place: "market-hall",
  building: "Jefferson Market Hall",
  room: "Composing bench",
  title: "Publish the vendor bulletin",
  objectives: ["1.1", "1.2", "1.3", "2.1", "2.3", "2.5", "4.4", "5.4"],
  people: { brief: inez, summary: inez, why: (concept) => concept === "dock-note" || concept === "vendor-draft" ? marta : inez, setup: inez, bigDay: marta },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (item) => ({ heading: item.source, lines: cardLines(item), quote: item.text }),
  context: (ticket) => {
    const item = ticket.items[0];
    const papers: ContextPaper[] = [sheetPaper(item.day)];
    if (item.field) papers.push(...timePapers(item).slice(1));
    if (item.kind === "signed-form" || item.kind === "unsigned-form" || item.kind === "one-pass" || item.kind === "late-signed") papers.push(trayPaper(item.day));
    if (item.kind === "dock-note" || item.kind === "vendor-draft" || item.missing === "audience") papers.push(dockPaper(item.day));
    if (item.kind === "no-destination" || item.kind === "unsigned-form") papers.push(toolPaper(item.day));
    return papers;
  },
  copy: {
    person: "Strip",
    routesLabel: "What happens to it",
    itemsLabel: "On the composing bench",
    howto: "Read the strip and answer the question under it: does a time go on the boards, is a form announced or held for Inez, who reads a section, and where does a fault get fixed?",
    done: "That’s today’s bulletin composed. More strips tomorrow.",
    back: "Back to the composing bench",
    first: "Claude drafts our Friday bulletin in two editions: one for vendors, one for staff. Lately vendors have come at the wrong time, and to Dock B. Today you compose it by hand, one strip at a time.",
    clean: (mission) => `Mission ${mission}. Every vendor came to the right gate at the right time yesterday. Same again.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday’s bulletin cost us ${minutes} minutes of tray time and phone calls. Marta is still answering them.`,
    unlock: {
      "signed-form": "New today: forms I have signed, sections Claude wrote for vendors, and one form I signed after Claude had already drafted.",
      "no-destination": "New today: how the request ends, and a draft Claude made from the wrong papers.",
    },
    closingClean: "Every strip went where it belongs. Vendors at the gate on time, staff at the dock.",
    closingSome: (minutes) => `Your misses cost us ${minutes} minutes of tray time, calls and fixes. Tomorrow will tell us if it stuck.`,
    stakeLabel: "Misses that sent people wrong or went out unsigned",
  },
  rules: {
    intro: "You’ve composed by hand. On Holiday Monday Claude composes on its own, from the request card. Write the card: what each edition carries, which paper is the truth, what happens to unsigned forms, the steps, and where the drafts go. Then watch a normal Friday.",
    kinds: [
      { id: "signed-line", label: "A time that matches the signed sheet", detail: "the opening time or the delivery cutoff, as Inez signed it", sample: stripFor("signed-line", 0) },
      { id: "old-line", label: "A time that doesn’t match", detail: "a time the signed sheet doesn’t carry, or a replaced form", sample: stripFor("old-line", 0) },
      { id: "signed-form", label: "A signed form", detail: "a stall change Inez has signed", sample: stripFor("signed-form", 0) },
      { id: "unsigned-form", label: "Not decided yet", detail: "a form nobody has signed, or signed papers that disagree", sample: stripFor("unsigned-form", 0) },
      { id: "dock-note", label: "A section for staff", detail: "the Dock B procedure and other staff jobs", sample: stripFor("dock-note", 0) },
      { id: "vendor-draft", label: "A section for vendors", detail: "arrival directions written to vendors", sample: stripFor("vendor-draft", 0) },
      { id: "missing-field", label: "A draft missing a field", detail: "the delivery cutoff, or who reads the bulletin", sample: stripFor("missing-field", 0) },
      { id: "one-pass", label: "Changes drafted in one go", detail: "every form at once, no form numbers", sample: stripFor("one-pass", 0) },
      { id: "no-destination", label: "Where the drafts go", detail: "the request publishes before Inez signs", sample: stripFor("no-destination", 0) },
      { id: "late-signed", label: "A form signed after the drafts", detail: "Inez signed it after Claude drafted", sample: stripFor("late-signed", 0) },
      { id: "stale-draft", label: "A draft from the wrong papers", detail: "Claude drafted before this week’s tray arrived", sample: stripFor("stale-draft", 0) },
    ],
    kindOf: (item) => item.kind,
  },
  day: {
    name: "Holiday Monday",
    kind: "Rush",
    brief: "Holiday Monday: a new signed sheet (opens 9:30, deliveries by 8:15), new forms, and Dock B opens at 7:15. Claude composes 23 strips from your card, and the outbox sends Sunday at 6 p.m.",
    limits: { staffMinutes: 24, spendCents: 120 },
    routeMinutes: { inez: 4 },
    personCents: 4,
    routeCents: { request: 2 },
    handoffRoutes: ["inez"],
    allGoal: "Every strip went where it belongs",
    stakeGoal: "No vendor sent to the wrong time or place, and nothing out unsigned",
    // claude.ai plans have usage limits, not a price per strip: no spend to judge on this desk.
    spend: false,
    normal,
    big,
    held: "Vendors came to the gate on time, staff were at Dock B at 7:15, and nothing went out before I signed. Claude keeps this request.",
    missed: "We didn’t make it. Each line below names the part of your card that sent a strip the wrong way.",
    replacedName: "The old request",
  },
  scene: { stake: "wrong-arrivals", shape: "editions" },
  guide: {
    hand: {
      name: "The composing bench",
      goal: "Compose today’s bulletin by hand: answer one question about every strip, so vendors arrive at the right gate on time and nothing goes out before Inez signs.",
      talk: [
        { line: "Claude drafts our Friday bulletin in two editions, one for vendors and one for staff. Lately vendors have turned up at the wrong time, and two walked into Dock B. Marta spent a morning on the phone.", reply: "What do I do about it?" },
        { line: "First you sort today’s strips by hand: each is one line Claude found or drafted, like “Market opens 8:30.” You decide where it goes. Then you write the request Claude works from, so it sorts them itself. My tray is for what only I can settle.", reply: "How will I know it worked?" },
        { line: "Vendors at the gate on time, staff at the dock, and nothing out that I haven’t signed. Marta and I will have opinions: check them against the papers under More details.", reply: "Start composing" },
      ],
      steps: [
        "Read what the person says about the strip in front of you.",
        "Check the strip and its facts; open More details for the signed sheet and the other papers.",
        "Answer the question under the strip; the room shows where each answer acts.",
        "Read what happened, then press Next strip.",
      ],
    },
    setup: {
      name: "The request card",
      goal: "Write the request card Claude composes from on its own, then compose a normal Friday on it until every strip lands where it belongs.",
      talk: [
        { line: "On Holiday Monday I won’t be at the bench. Claude composes on its own from a request card, and the outbox sends Sunday at 6 p.m. In Claude itself, rules you give every week live in a Project’s instructions.", reply: "What goes on the card?" },
        { line: "Six parts: what the vendor edition carries, what staff get, where the times come from, what happens to unsigned forms, the steps Claude takes through the tray, and where the drafts go. One line each.", reply: "Show me the card" },
      ],
      steps: [
        "Each page is one part of the request: read what went wrong last time, then pick a line.",
        "Press “Compose a normal Friday” and watch Claude place the strips from your card.",
        "If a strip goes the wrong way, the line under it names the part of the card that sent it.",
        "Change that part and compose again.",
      ],
    },
    bigDay: {
      name: "Holiday Monday",
      goal: "Compose Holiday Monday from your request card, send it Sunday at 6 p.m., and meet every goal listed under “To hold Holiday Monday”.",
      talk: [
        { line: "Holiday Monday is my worst phone day. There’s a new signed sheet, new forms, and the dock opens at 7:15. Claude composes all twenty-three strips from your card, and the outbox sends Sunday at 6 p.m.", reply: "What counts as a good Monday?" },
        { line: "Every vendor at the right gate at the right time, nothing sent unsigned, and Inez’s tray time inside its 24 minutes. We’ll run the old request on the same Monday so you can compare.", reply: "Show me the day" },
      ],
      steps: [
        "Check your card and the goals.",
        "Guess how much of Inez’s 24 minutes your card will use; the guess starts the day.",
        "Watch the strips land, then see where people arrived on Monday morning.",
        "If a goal is missed, change the part of the card named under it and run the day again.",
      ],
    },
  },
};
