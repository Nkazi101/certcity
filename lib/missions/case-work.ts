// Persist the learner's edits, never a verdict or a copy of a source document.
// The same case is regenerated from the day seed before grading a resumed shift.
import { deskPapers, matchingPaper, isException, statement, type ReplySheet } from "./packs/enrollment-table";
import type { Notice } from "./packs/notice-pilot";
import type { Plate } from "./packs/billing-audit";
import type { Turn } from "./packs/central-library";
import type { FormItem } from "./packs/catalog-forms";
import type { EngineItem } from "./packs/arena-engine";
import type { IncidentItem } from "./packs/theatre-seats";
import type { Matter } from "./packs/permit-hearing";
import { evidenceOf, sectionOfKind } from "./permit-hearing";

export type Edits = { marked: number; included: number[]; links: Record<string, readonly string[]>; signature?: string };
export const blankEdits: Edits = { marked: -1, included: [], links: {} };
export type Task = {
  title: string;
  options: string[];
  expected: number[];
  mode: "mark" | "packet" | "threads" | "signature" | "sources";
  reason: string;
  links?: Record<string, string[]>;
  records?: string[];
  transcript?: number;
};

function mark(title: string, options: string[], answer: number, reason: string): Task {
  return { mode: "mark", title, options, expected: [answer], reason };
}

function notice(n: Notice) {
  const field = n.twist === "noted-wrong" ? "visit" : n.twist === "sound" || n.twist && ["handed-in","guardian","same-day","asks-day","noted-day"].includes(n.twist)
    ? "clean" : n.twist ?? n.kind;
  const parts = n.draft.split(/(?<=[.!?])\s+|\s+(?=by (?:May|late|the end|Saturday))/);
  const missing = parts.push("No confirmed value on file") - 1;
  const matches = parts.push("All fields match") - 1;
  let at = 0;
  let reason = "The record supports this draft.";
  switch (field) {
    case "clean": at = matches; break;
    case "dropped-doc":
      at = parts.findIndex(s => /bring/i.test(s));
      reason = n.handedIn ? `Already received ${n.handedIn}. Request the other document.` : "Ask for both proof of address and the student record."; break;
    case "wrong-parent": reason = `The signer is ${n.from}. Address the greeting to them.`; break;
    case "visit": at = parts.findIndex(s => /visit/i.test(s)); reason = n.note ?? "Use the date in the family’s note."; break;
    case "rounded-date": case "wrong-deadline": at = parts.findIndex(s => /May|deadline/i.test(s) && !/visit/i.test(s)); reason = "The signed deadline is May 24."; break;
    case "exception": reason = "The office can verify receipt. Only Felicia can grant the exception."; break;
    case "blank-date": case "unset-reopening": case "summer": case "not-logged": case "unmeasured":
      at = missing; reason = "The record leaves that value open. Keep it unconfirmed."; break;
    default: reason = "Use the measured result on the pilot sheet.";
  }
  // An email or a board claim is checked as a whole, including qualifications.
  if (n.type !== "reply") return mark("Mark wording to check", [n.draft, ...parts.slice(-2)], at === matches ? 2 : at === missing ? 1 : 0, reason);
  return mark("Mark wording to check", parts, Math.max(at, 0), reason);
}

function editor(f: FormItem): Task | undefined {
  if (!f.worker) return;
  const options: string[] = [], expected: number[] = [];
  const add = (label: string, value: string | undefined, include: boolean) => {
    if (!value) return;
    if (include) expected.push(options.length);
    options.push(label + " · " + value);
  };
  const cited = f.kind === "finding" && !f.twist;
  add("Claim", f.claim, cited);
  add("Record", f.accession, cited);
  add("Source", f.source, cited);
  add("Coverage", [f.collection, f.calls, f.finished].filter(Boolean).join(" · "), true);
  const transcript = options.length;
  add("Full conversation", f.logTokens ? f.logTokens + " tokens" : "All messages", false);
  return { mode: "packet", transcript, title: "Build the editor’s copy", options, expected,
    reason: cited ? "Attach the claim, record ID, primary source and search coverage together." : "Send the search coverage. Keep unsupported claims and raw logs out of the report." };
}

function hearing(m: Matter) {
  const { headline, lines } = evidenceOf(m);
  const section = sectionOfKind(m.kind);
  const options = [headline, ...lines.map(([k,v]) => k + " · " + v)];
  const target = {
    "missing-attachment": 0, "ready-to-issue": 1, research: 0, unpublished: 2, cost: 0, surface: 1,
    "slice-holds": 0, "slice-drops": 0, sponsor: 1, promise: 1,
  }[m.kind];
  const prompt = {
    "missing-attachment": "Recorded delay", "ready-to-issue": m.form === "booking" ? "Reversibility" : "Signing authority",
    research: "Search patterns", unpublished: "Disclosure rule", cost: "Retry rate", surface: "Hosting constraint",
    "slice-holds": "Disputed results", "slice-drops": "Disputed results", sponsor: m.form === "record" ? "Replay sample" : "Measured delay",
    promise: m.form === "fresh" ? "Snapshot time" : m.form === "keep" ? "Measured duration" : "Signing capacity",
  }[m.kind];
  return mark(`ADR-014 · ${section.heading} · Attach evidence for ${prompt.toLowerCase()}`, options, target, "Use " + options[target]);
}

export function taskFor(desk: string, item: unknown, last: boolean): Task | undefined {
  if (!item) return;
  switch (desk) {
    case "enrollment-table": {
      const sheet = item as ReplySheet;
      const sources = sheet.claims.map(claim => {
        if (isException(claim.subject)) return sheet.kind === "decided" ? "notes" : "policy";
        if (statement(deskPapers.find(p => p.id === "bulletin")!,claim.subject)?.value === claim.value) return "bulletin";
        return matchingPaper(claim,true)?.id ?? "bulletin";
      });
      const expected = deskPapers.flatMap((p,i) => sources.includes(p.id) ? [i] : []);
      return { mode: "sources", title: "Check a source", options: deskPapers.map(p => p.short), expected,
        reason: "Check " + expected.map(i => deskPapers[i].title).join(" and ") + " before routing this reply." };
    }
    case "notice-pilot": return notice(item as Notice);
    case "permit-hearing": return hearing(item as Matter);
    case "catalog-forms": return editor(item as FormItem);
    case "billing-audit": {
      const p = item as Plate;
      const indices: Partial<Record<Plate["kind"], number>> = { sale: 2, refund: 0, "refund-added": 1, smudged: 3 };
      const index = indices[p.kind];
      if (index === undefined || !p.row) return;
      return mark("Mark the first mismatch", ["Type mapping", "Amount sign", "Both agree", "Type unreadable"], index,
        ["R means refund. Check the type before the sign.", "A refund reduces the total.", "S means sale and the amount agrees.", "The missing type needs a check."][index]);
    }
    case "theatre-seats": {
      const incident = item as IncidentItem;
      if (incident.variant !== "spans") return;
      return mark("Locate the extra 7 seconds", ["Model request", "Seat lookup", "Step unknown"], 2,
        "Only totals were recorded. A trace is needed to identify a slow step.");
    }
    case "arena-engine": {
      const { traces } = item as EngineItem;
      if (!traces || traces.length < 2) return;
      const rows = traces.map(t => t.split("→").map(s => s.trim()));
      const steps = Array.from({length: Math.max(...rows.map(r => r.length))}, (_,i) => rows.map(row => row[i] ?? "Finished"));
      const first = steps.findIndex(step => new Set(step).size > 1);
      return mark("Mark the first difference", [...steps.map((step,i) => (i+1) + " · " + step.join(" / ")), "Same throughout"],
        first < 0 ? steps.length : first, first < 0 ? "Every pickup follows the same sequence." : "The paths first split at step " + (first+1) + ".");
    }
    case "central-library": {
      const t = item as Turn;
      if (t.stop !== "end_turn" || !t.claims?.length) return;
      const records = t.sources ?? [];
      const links = Object.fromEntries(t.claims.map(f => {
        const relevant = records.filter(r => r.period === f.period && r.measures === f.measures);
        return [f.id, relevant.length ? relevant.map(r => r.id) : ["none"]];
      }));
      return { mode: "threads", title: "Link each fact to its records", options: [], expected: [], links, records: records.map(r => r.id),
        reason: "Link every record for the same measure and period, including disagreements. Mark missing sources explicitly." };
    }
    case "market-bulletin": if (last) return { mode: "signature", title: "Send the issue to Inez", options: [], expected: [], reason: "Inez reviews the two drafts together." };
  }
}

const same = <T,>(a: readonly T[], b: readonly T[]) => a.length === b.length && b.every(i => a.includes(i));
export function validEdits(t: Task, e: Edits) {
  return !!e && Number.isInteger(e.marked) && e.marked >= -1 && e.marked < t.options.length &&
    Array.isArray(e.included) && e.included.every(i => Number.isInteger(i) && i >= 0 && i < t.options.length) &&
    new Set(e.included).size === e.included.length && !!e.links && typeof e.links === "object" &&
    Object.entries(e.links).every(([id, refs]) => Object.hasOwn(t.links ?? {}, id) && Array.isArray(refs) &&
      new Set(refs).size === refs.length && refs.every(r => r === "none" ? refs.length === 1 : t.records?.includes(r))) &&
    (e.signature === undefined || typeof e.signature === "string");
}

export function readyFor(t: Task | undefined, e: Edits, route: string) {
  if (!t) return true;
  if (!validEdits(t,e)) return false;
  switch (t.mode) {
    case "threads": return Object.keys(t.links!).every(id => e.links[id]?.length);
    case "signature": return !!route && e.signature === route;
    case "sources": case "packet": return e.included.length > 0;
    case "mark": return e.marked >= 0;
  }
}

export function assess(t: Task, e: Edits, route: string) {
  if (!readyFor(t,e,route)) throw Error("Incomplete case work");
  let correct = true, receipt = "";
  switch (t.mode) {
    case "threads":
      correct = Object.entries(t.links!).every(([id, required]) => same(e.links[id],required));
      receipt = Object.values(e.links).map(refs => refs[0] === "none" ? "No matching record" : refs.join(", ")).join(" · ");
      break;
    case "sources":
      correct = t.expected.every(i => e.included.includes(i));
      receipt = "Checked · " + e.included.map(i => t.options[i]).join(", "); break;
    case "packet":
      correct = same(e.included,t.expected);
      receipt = "Editor’s copy · " + e.included.map(i => t.options[i].split(" · ")[0]).join(", "); break;
    case "signature": receipt = "Both drafts sent to Inez for sign-off."; break;
    case "mark":
      correct = t.expected.includes(e.marked);
      receipt = (t.title.startsWith("ADR") ? t.title.split(" · ").slice(0,2).join(" · ") : "Marked") + " · " + t.options[e.marked];
  }
  return { correct, receipt, reason: t.reason };
}

// A correct route still needs supporting work. Keep the route's actual
// elapsed time, physical consequences and follow-up on either verdict.
export function scoreWork<I>(action: import("./kit").Outcome<I>, work?: ReturnType<typeof assess>) {
  if (!work) return action;
  return { ...action, correct: action.correct && work.correct,
    text: work.correct ? action.text + " " + work.receipt
      : work.receipt + ". " + work.reason + (action.correct ? " The route was right. The evidence needs correction." : " " + action.text) };
}
