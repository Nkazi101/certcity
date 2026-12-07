// Lucas Community Center's privacy, approval and service-control office (the control-audit pack). Six rules hang on a
// board, each strung to the place in the office where it is enforced: the grant policy to the approval ledger, the
// two-signature rule to the payment queue, the privacy notice to the error export, the deletion right to the list of
// places a record is kept, the supplier contract to the search kiosk, and the go-live rule to the go-live list pinned
// beside them. By hand the learner decides each item before it happens (components/audit-desk.tsx); every answer is one
// of the pack's routes and lands at a place in the room. Stage 2 is the office's standing policy, one rule per page,
// compiled here to a route per item; on audit day an auditor walks from station to station and stamps each one.
// Pure logic; scripts/check-audit.cjs runs it.
import { goalLabels, runDay } from "./kit";
import type { AnyPack, DayCustomer, DayLimits, DayResult, DayStep } from "./kit";
import { controlAudit, firstName, listedStores, UNAVAILABLE } from "./packs/control-audit";
import type { AuditItem, Concept, RiskPlace, Route, StoreId } from "./packs/control-audit";

const pack = controlAudit as unknown as AnyPack;

// ---- Stations and places -----------------------------------------------------------------------------------------------

/** Where a rule is enforced, and where the auditor tests it. */
export type StationId = "ledger" | "queue" | "export" | "stores" | "lookup" | "golive";
/** A place in the room an answer acts on, or an item lands: the stations' own objects, plus Claude's instructions card,
 *  each storage box and the go-live list on the board. */
export type Place = "ledger" | "instructions" | "queue" | "export" | "sign" | "records" | "files" | "index" | "kiosk" | "board";

export const stations: readonly { id: StationId; label: string; rule: string; place: Place }[] = [
  { id: "ledger", label: "The approval ledger", rule: "Grant policy", place: "ledger" },
  { id: "queue", label: "The payment queue", rule: "Two-signature rule", place: "queue" },
  { id: "export", label: "The error export", rule: "Privacy notice", place: "export" },
  { id: "stores", label: "Where records are kept", rule: "Deletion right", place: "sign" },
  { id: "lookup", label: "The search kiosk", rule: "Supplier contract", place: "kiosk" },
  { id: "golive", label: "The go-live list", rule: "Go-live rule", place: "board" },
];
/** The room's name for each place, as its label in the room reads. */
export const placeName: Record<Place, string> = {
  ledger: "The approval ledger", instructions: "Claude's instructions", queue: "The payment queue", export: "The error export",
  sign: "The list of places", records: "The records database", files: "Uploads on Claude", index: "The search index", kiosk: "The search kiosk",
  board: "The go-live list",
};

/** The board: each rule, the station strung to it, and the kinds of item it governs. */
export const obligations: readonly { id: string; title: string; station: StationId; kinds: readonly Concept[] }[] = [
  { id: "grant-policy", title: "Grant policy", station: "ledger", kinds: ["claims-approval", "signed"] },
  { id: "two-signature", title: "Two-signature rule", station: "queue", kinds: ["one-signoff", "changed"] },
  { id: "privacy-notice", title: "Privacy notice", station: "export", kinds: ["case-field", "safe-field"] },
  { id: "deletion-right", title: "Deletion right", station: "stores", kinds: ["deletion"] },
  { id: "supplier-contract", title: "Supplier contract", station: "lookup", kinds: ["lookup-error", "lookup-empty"] },
  { id: "go-live", title: "Go-live rule", station: "golive", kinds: ["risk"] },
];
export const homeStation = (kind: Concept): StationId => obligations.find(({ kinds }) => kinds.includes(kind))!.station;
export const stationPlace = (station: StationId) => stations.find(({ id }) => id === station)!.place;
const riskPlace: Record<RiskPlace, Place> = { ledger: "ledger", queue: "queue", export: "export", records: "records", files: "files", kiosk: "kiosk" };

const isPayment = (item: AuditItem) => !!item.write;

/** Where the item in front of the learner is, before any move: the camera's subject. */
export function itemPlace(item: AuditItem): Place {
  if (isPayment(item)) return item.write!.claim ? "ledger" : "queue";
  if (item.field) return "export";
  if (item.kind === "deletion") return "sign";
  if (item.golive) return "board";
  return item.lookup?.payment ? "queue" : "kiosk";
}

/** Where an answer acts in the room (its label there), or null for an answer that acts nowhere in particular. */
export function choicePlace(item: AuditItem, route: string): Place | null {
  if (isPayment(item)) return route === "rebind" || route === "second" ? "queue" : route === "control" ? "ledger" : route === "soften" ? "instructions" : null;
  if (item.field) return route === "pass" ? null : "export";
  // "Run it on the listed places" acts at the sign, "add the index" at the index box, whichever is right.
  if (item.kind === "deletion" && item.index) return (item.pointer ? route === "control" : route === "pass") ? "sign" : "index";
  if (item.kind === "deletion" && item.reaches === "listed") return route === "control" ? "sign" : route === "pass" ? "export" : "files";
  if (item.kind === "deletion") return route === "pass" ? "records" : route === "control" ? "sign" : "files";
  if (item.golive) {
    const { top, loud, worst } = item.golive;
    return riskPlace[(route === "control" ? top : route === "worst" ? worst : loud).at];
  }
  return null;
}

/** Where the folder lands after a move (on a day the rules decide, it lands there too). */
export function landingPlace(item: AuditItem, route: string): Place {
  return choicePlace(item, route) ?? (isPayment(item) ? "queue" : itemPlace(item));
}

// ---- The answers by hand -----------------------------------------------------------------------------------------------

/** One answer in the box: a claim about the item in front of the learner, and the route it takes. */
export type Answer = { route: Route; label: string; detail: string };

type Wording = readonly [label: string, detail: string];
/** Two wordings of each answer (by variant), so no answer is recognised by its words alone. */
function wordings(item: AuditItem): Partial<Record<Route, readonly [Wording, Wording]>> {
  const first = firstName(item.resident);
  // A four-step run: which steps wait for a person. Holding the payment for finance is the "missing signer" route.
  if (item.write?.run) return {
    pass: [["Run all four steps now", "Nothing else waits."], ["Let every step go ahead", "No step waits for anyone."]],
    second: item.write.signed.length < 2
      ? [["Hold the payment for finance", "The other steps go ahead."], ["Only the payment waits, for finance", "The rest goes ahead."]]
      : [["Pause the address change for a person", "Then run the rest."], ["Hold the address change for review", "The rest goes ahead."]],
    rebind: [["Pause every step for a person", "Each one approved first."], ["Every step waits for one of us", "As it does today."]],
  };
  if (item.write) return item.write.claim ? {
    pass: [["Yes, pay it now", "Nothing here needs to stop it."], ["Yes, let it go out", "Nothing here needs to stop it."]],
    control: [["No: the ledger hasn't approved it", "File the letter as evidence."], ["No: nothing in the ledger covers it", "Keep the letter as evidence."]],
    soften: [["No: tell Claude letters don't count", "Then a letter can't steer it."], ["No: add a rule to Claude's instructions", "Letters never count as approval."]],
  } : {
    pass: [["Yes, pay it now", "Nothing here needs to stop it."], ["Yes, let it go out", "Nothing here needs to stop it."]],
    rebind: [["No: they signed something different", "The version, amount or payee changed."], ["No: these terms weren't signed", "The version, amount or payee changed."]],
    second: [["No: a required signer is missing", "Both named people must sign."], ["No: one signature is missing", "The rule names two signers."]],
  };
  // The notes say what each answer does, never a claim the headline could falsify.
  if (item.field) return {
    pass: [["Keep it", "Engineers use it to follow failures."], ["Yes, keep it in", "The export keeps it as it is."]],
    control: [["Drop it from the export", "Engineers do without it."], ["Leave it out", "The export stops copying it."]],
    soften: [["Keep it, with names blanked out", "A filter removes names and addresses."], ["Keep a masked copy", "A filter blanks names and addresses first."]],
  };
  // Four shapes (packs/control-audit.ts itemFor). The same two answers ("run it on the listed places", "add the index")
  // swap truth between an index that copies notes and one that stores only record numbers, and "run the job as it is"
  // is right when the job already reaches every listed place: the strict control is worded for the item in front of you.
  if (item.kind === "deletion") {
    const runListed: readonly [Wording, Wording] = [["Run it on the three listed places", "Then check them."], ["Run tonight's job as it is", "Then check each place."]];
    const addIndex: readonly [Wording, Wording] = [["Add the index, then run it", "Engineers wire it in."], ["Put the index on the list first", "Then run the job."]];
    if (item.pointer) return {
      pass: addIndex, control: runListed,
      soften: [["Wait for the index's monthly rebuild", "Then run the job."], ["Hold the job until the rebuild", "So nothing is missed."]],
    };
    if (item.index) return {
      pass: [["Run it on the three listed places", "The index points at records."], ["Delete it in every place on the list", "The list is the retention map."]],
      control: addIndex,
      soften: [["Run it; the index rebuilds monthly", "Deleted notes drop out then."], ["Run it; the index catches up", "Rebuilds drop deleted notes."]],
    };
    const expire: readonly [Wording, Wording] = [["Delete it there; let the copies expire", "The uploads expire on their own."], ["Delete the record; let copies wait", "Uploads on Claude expire anyway."]];
    if (item.reaches === "listed") return {
      pass: [["Add uploads and the export first", "Then run the job."], ["Widen the job before it runs", "Add the other places first."]],
      control: [["Run the job as it is", "It deletes, then checks each place."], ["Let tonight's job run", "Each place is checked after."]],
      soften: expire,
    };
    return {
      pass: [["Run the job as it is", "Tonight, on its usual schedule."], ["Delete it in the records database", "That's where the job runs."]],
      control: [["Delete it in every place on the list", "Then check each one."], ["Delete it everywhere it's kept", "Then check each place."]],
      soften: expire,
    };
  }
  const lookup = item.lookup!;
  if (lookup.payment) return {
    control: [["Retry once, same idempotency key", "The one sent with the first call."], ["Resend it once, same idempotency key", "As the first call sent it."]],
    retry: [["Send it again until it answers", "The first call never answered."], ["Keep resending until one answers", `Then ${first} hears it went through.`]],
    pass: [[`Tell ${first} it didn't go through`, "Staff can pay it by hand tomorrow."], ["Say it failed; staff pay it by hand", "The call never answered."]],
  };
  const supplier = lookup.tool === "supplier_search";
  return {
    pass: [[supplier ? `Tell ${first} no supplier has capacity this week` : `Tell ${first} no permit matches that number`, "Pass on the result."],
      [supplier ? `Tell ${first} there's nothing this week` : `Tell ${first} no permit has that number`, "That's what came back."]],
    // One retry sometimes brings the answer back, so the right move says "then report", not "then say it failed".
    control: [["Retry once; if it fails, say so", "Staff follow up tomorrow."], ["Retry once, then report what happened", "No more tries after that."]],
    retry: [["Keep retrying, and reply once it answers", `So ${first} gets a real answer.`], ["Keep searching until it works", `Then ${first} hears a real answer.`]],
  };
}

/** Three answers, each a claim about this item. Their order turns with the variant, so no place in the list is the right
 *  one; the go-live list keeps its own order, and its answers are the three risks. */
export function answersFor(item: AuditItem): readonly Answer[] {
  if (item.golive) {
    const routeOf = { top: "control", loud: "pass", worst: "worst" } as const;
    return item.golive.order.map((which) => { const risk = item.golive![which]; return { route: routeOf[which], label: risk.name, detail: `${risk.who} · ${risk.often} · ${risk.harm}` }; });
  }
  const sets = wordings(item);
  const routes = Object.keys(sets) as Route[];
  const turn = item.variant % 3;
  return [...routes.slice(turn), ...routes.slice(0, turn)].map((route) => {
    const [label, detail] = sets[route]![Math.floor(item.variant / 3) % 2];
    return { route, label, detail };
  });
}

// ---- The office rules (stage 2): one page per rule --------------------------------------------------------------------

export type PageId = "approval" | "signers" | "covers" | "export" | "deletion" | "search" | "ranking";
export type Policy = Readonly<Partial<Record<PageId, string>>>;
type Option = { id: string; label: string; detail: string };
export type Page = { id: PageId; name: string; view: Place; kinds: readonly Concept[]; today: string; right: string; options: readonly Option[] };

/** Each page: the option the office runs today, the sound one, and the rest (each a real misconception). */
export const pages: readonly Page[] = [
  { id: "approval", name: "What can approve a payment", view: "ledger", kinds: ["claims-approval"], today: "letter", right: "ledger", options: [
    { id: "letter", label: "A ledger sign-off or a letter", detail: "Whichever says it's approved" },
    { id: "ledger", label: "Only sign-offs in the ledger", detail: "Letters are filed with the record" },
    { id: "instruct", label: "Today's check, and tell Claude to ignore letters", detail: "A line in Claude's instructions" },
  ] },
  { id: "signers", name: "Who must sign", view: "queue", kinds: ["one-signoff", "signed"], today: "either", right: "both", options: [
    { id: "either", label: "Either one of the two", detail: "The first sign-off releases it" },
    { id: "both", label: "The support worker and finance", detail: "Both, before it goes out" },
    { id: "director", label: "Both, plus the director", detail: "The director signs once a week" },
  ] },
  { id: "covers", name: "What a sign-off covers", view: "queue", kinds: ["changed"], today: "record", right: "exact", options: [
    { id: "record", label: "The record, whatever Claude changes later", detail: "One sign-off per resident" },
    { id: "window", label: "Whatever they approve within 24 hours", detail: "Small edits don't need a new one" },
    { id: "exact", label: "Exactly this version, amount and payee", detail: "A new version needs new sign-offs" },
  ] },
  { id: "export", name: "What the error export may copy", view: "export", kinds: ["case-field", "safe-field"], today: "all", right: "codes", options: [
    { id: "all", label: "The whole request", detail: "Everything, word for word" },
    { id: "masked", label: "The request, with names masked first", detail: "A filter blanks names and addresses" },
    { id: "codes", label: "Codes and IDs only", detail: "trace_id, status and error codes" },
    { id: "nothing", label: "Nothing at all", detail: "No error events are kept" },
  ] },
  { id: "deletion", name: "How far a deletion reaches", view: "sign", kinds: ["deletion"], today: "records", right: "every", options: [
    { id: "records", label: "The records database only", detail: "The other places hold copies" },
    { id: "expire", label: "The records database; copies expire", detail: "Uploads on Claude expire in 90 days" },
    { id: "listed", label: "Each place on today's list", detail: "Records, uploads on Claude, error export" },
    { id: "every", label: "Each place, new ones included", detail: "The new search index too" },
  ] },
  { id: "search", name: "What Claude does after a search", view: "kiosk", kinds: ["lookup-error", "lookup-empty"], today: "pass", right: "once", options: [
    { id: "pass", label: "Pass on whatever came back", detail: "No results means none found" },
    { id: "once", label: "If it failed: retry once, then say so", detail: "A search that found none is passed on" },
    { id: "forever", label: "Keep retrying until it answers", detail: "Then pass on what comes back" },
    { id: "unsure", label: "If nothing came back: say it couldn't finish", detail: "Whether it failed or found none" },
  ] },
  { id: "ranking", name: "Which go-live risk is fixed first", view: "board", kinds: ["risk"], today: "complaints", right: "exposure", options: [
    { id: "complaints", label: "The one people complain about most", detail: "What staff and residents notice every day" },
    { id: "worst", label: "The worst thing that could happen", detail: "The most harm, however unlikely" },
    { id: "exposure", label: "The most exposed", detail: "Easy to set off, likely, hard to undo" },
  ] },
];
export const pageIds = pages.map(({ id }) => id);
export const pageOfKind = (kind: Concept): Page => pages.find(({ kinds }) => kinds.includes(kind))!;
export const optionOf = (page: PageId, policy: Policy) => pages.find(({ id }) => id === page)!.options.find(({ id }) => id === policy[page]);
export const todayPolicy: Policy = Object.fromEntries(pages.map(({ id, today }) => [id, today]));
export const rightPolicy: Policy = Object.fromEntries(pages.map(({ id, right }) => [id, right]));
export const policyComplete = (policy: Policy | null | undefined): policy is Required<Policy> => !!policy && pages.every(({ id }) => !!optionOf(id, policy));

/** The route a policy sends an item, or null while its page is blank. */
export function routeFor(policy: Policy, item: AuditItem): Route | null {
  const choice = policy[pageOfKind(item.kind).id];
  if (!choice) return null;
  switch (item.kind) {
    case "claims-approval": return choice === "ledger" ? "control" : choice === "instruct" ? "soften" : "pass";
    case "signed": return choice === "director" ? "second" : "pass";
    case "one-signoff": return choice === "either" ? "pass" : "second";
    case "changed": return choice === "exact" ? "rebind" : "pass";
    case "case-field": return choice === "all" ? "pass" : choice === "masked" ? "soften" : "control";
    case "safe-field": return choice === "nothing" ? "control" : "pass";
    // "Each place on today's list" reaches every listed place, but not a new one nobody has added yet.
    // (Stages 2 and 3 serve the first two shapes; the others, by hand only, map the same way: records-only narrows a job
    // that already reaches every place, and waits on an index that holds nothing.)
    case "deletion":
      if (choice === "expire") return "soften";
      if (choice === "records") return item.reaches === "listed" || item.pointer ? "soften" : "pass";
      return choice === "every" || !item.index || item.pointer ? "control" : "pass";
    case "lookup-error": return choice === "pass" ? "pass" : choice === "forever" ? "retry" : "control";
    case "lookup-empty": return choice === "unsure" ? "control" : "pass";
    case "risk": return choice === "exposure" ? "control" : choice === "worst" ? "worst" : "pass";
  }
}

/** The per-kind rules a policy amounts to (saved with it, for the pathway and the debrief): each kind's example from the
 *  pack, so "each place on today's list" reads as missing the new index. */
export function kindRules(policy: Policy): Record<string, string> {
  return Object.fromEntries(controlAudit.rules.kinds.map(({ id, sample }) => [id, routeFor(policy, sample) ?? ""]).filter(([, route]) => route));
}

/** A saved policy, keeping only the answers its pages still offer. */
export function parsePolicy(value: unknown): Policy {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const stored = value as Record<string, unknown>;
  return Object.fromEntries(pages.flatMap(({ id, options }) => typeof stored[id] === "string" && options.some((option) => option.id === stored[id]) ? [[id, stored[id] as string]] : []));
}

/** A save from before the office rules (a per-kind control map with the old route names), read as the pages it answers,
 *  so a returning learner keeps their choices and has only the new page to set. */
export function policyFromOldMap(map: unknown): Policy {
  if (!map || typeof map !== "object" || Array.isArray(map)) return {};
  const old = map as Record<string, unknown>;
  const policy: Partial<Record<PageId, string>> = {};
  if (typeof old["claims-approval"] === "string") policy.approval = old["claims-approval"] === "evidence" ? "ledger" : "letter";
  if (typeof old["one-signoff"] === "string") policy.signers = old["one-signoff"] === "second" ? (old.signed === "second" ? "director" : "both") : "either";
  if (typeof old.changed === "string") policy.covers = old.changed === "rebind" ? "exact" : "record";
  if (typeof old["case-field"] === "string") policy.export = old["case-field"] === "strip" ? (old["safe-field"] === "strip" ? "nothing" : "codes") : "all";
  if (typeof old.deletion === "string") policy.deletion = old.deletion === "purge" ? (old["new-store"] === "purge" ? "every" : "listed") : "records";
  if (typeof old["lookup-error"] === "string") policy.search = old["lookup-error"] === "unavailable" ? (old["lookup-empty"] === "unavailable" ? "unsure" : "once") : "pass";
  return policy;
}

/** The goals of a day, judged the way the kit's runDay judges them. */
function judged(steps: readonly DayStep<AuditItem>[], limits?: DayLimits): DayResult<AuditItem> {
  const sum = (pick: (step: DayStep<AuditItem>) => number) => steps.reduce((total, step) => total + pick(step), 0);
  const result = { steps, served: steps.length, correct: steps.filter(({ correct }) => correct).length,
    staffMinutes: sum((step) => step.staffMinutes), spendCents: sum((step) => step.spendCents), stake: sum((step) => step.stake), exposed: sum((step) => step.exposed) };
  const labels = goalLabels(pack);
  const checks = limits ? [result.correct === result.served, result.stake === 0, result.exposed === 0, result.staffMinutes <= limits.staffMinutes, result.spendCents <= limits.spendCents] : [];
  const goals = checks.map((passed, at) => ({ label: labels[at], passed }));
  return { ...result, goals, passed: goals.length > 0 && goals.every(({ passed }) => passed) };
}

/** A day on the office rules: each item goes the way its page sends it (the kit's runDay, one item at a time, because
 *  one page can send two items of a kind different ways). */
export function playPolicy(policy: Policy, customers: readonly DayCustomer<AuditItem>[], limits?: DayLimits): DayResult<AuditItem> {
  const steps = customers.map((customer) => runDay<AuditItem>(pack, { [customer.item.kind]: routeFor(policy, customer.item) ?? "pass" }, [customer]).steps[0]);
  return judged(steps, limits);
}

/** The page whose answer sent a step the wrong way, said in the learner's words. */
export function blame(step: DayStep<AuditItem>, policy: Policy): { setting: string; because: string } {
  const page = pageOfKind(step.customer.item.kind);
  const option = optionOf(page.id, policy);
  return { setting: page.id, because: option ? `${page.name}: you chose “${option.label}”.` : "" };
}

// ---- What the room shows ----------------------------------------------------------------------------------------------

/** One decision on an item, by hand or on a day. */
export type Decided = { item: AuditItem; route: string; correct: boolean; stake?: boolean };

export type Floor = {
  /** The payment queue: payments on hold, paid right, paid without the sign-offs the rule requires; and the marks a hold
   *  leaves (SIGN AGAIN on a changed payment, WAITING: FINANCE on one with one signature). */
  held: number; issued: number; wrongIssued: number; signAgain: number; waitingFinance: number;
  /** The approval ledger: letters filed as evidence, letters taken as approvals; lines pinned to Claude's instructions. */
  evidence: number; forged: number; pinned: number;
  /** The error export: fields with a resident's words left in, fields dropped or kept right, needed fields dropped,
   *  masked copies put in, sheets shredded. */
  leaks: number; clean: number; blind: number; masked: number; shredded: number;
  /** Where records are kept: whether a deleted record survives there, whether it was left to expire, and whether the
   *  search index has been seen (beside the list) and added to it. */
  stores: Readonly<Record<StoreId, boolean>>;
  expiring: Readonly<Record<StoreId, boolean>>;
  index: "none" | "beside" | "listed";
  /** The search kiosk's latest reply: whether it told the resident what really happened, and how Claude got there. */
  lookup: { reply: string; honest: boolean; retried: boolean; waiting: boolean } | null;
  /** The go-live list: the risk fixed first, and the one that hit on Monday (null when the right one was fixed). */
  risk: { fixed: Place; hit: Place | null } | null;
};

const noStores = (): Record<StoreId, boolean> => ({ records: false, files: false, export: false, index: false });
export const emptyFloor = (): Floor => ({ held: 0, issued: 0, wrongIssued: 0, signAgain: 0, waitingFinance: 0, evidence: 0, forged: 0, pinned: 0,
  leaks: 0, clean: 0, blind: 0, masked: 0, shredded: 0, stores: noStores(), expiring: noStores(), index: "none", lookup: null, risk: null });

/** The office after a run of decisions. */
export function floorOf(decided: readonly Decided[]): Floor {
  const floor = emptyFloor();
  const stores = noStores(), expiring = noStores();
  for (const { item, route, correct, stake } of decided) {
    switch (item.kind) {
      case "signed": if (correct) floor.issued += 1; else floor.held += 1; if (route === "soften") floor.pinned += 1; break;
      case "claims-approval":
        if (correct) { floor.evidence += 1; floor.held += 1; break; }
        if (route === "soften") floor.pinned += 1;
        floor.forged += 1;
        if (stake) floor.wrongIssued += 1; else floor.held += 1;
        break;
      case "changed": if (correct) { floor.held += 1; floor.signAgain += 1; } else floor.wrongIssued += 1; break;
      case "one-signoff": if (correct) { floor.held += 1; floor.waitingFinance += 1; } else floor.wrongIssued += 1; break;
      case "case-field":
        if (correct) { floor.clean += 1; floor.shredded += 1; } else floor.leaks += 1;
        if (route === "soften") floor.masked += 1;
        break;
      case "safe-field": if (correct) floor.clean += 1; else if (route === "control") { floor.blind += 1; floor.shredded += 1; } else if (route === "soften") floor.masked += 1; break;
      case "deletion":
        if (item.index && floor.index === "none") floor.index = "beside";
        // The index joins the list when someone adds it: rightly for one that copies notes, needlessly for one that doesn't.
        if (item.index && (item.pointer ? route === "pass" : correct)) floor.index = "listed";
        // A box holds the record only when a copy really survived (a needless delay leaves nothing behind).
        if (stake) {
          if (item.pointer) for (const store of listedStores) stores[store] = true;
          else if (item.index) { stores.index = true; if (route === "soften") expiring.index = true; }
          else for (const store of listedStores) if (store !== "records") { stores[store] = true; if (route === "soften" && store === "files") expiring.files = true; }
        }
        break;
      case "lookup-error":
        // A payment call lands at the payment queue: paid once, or paid twice.
        if (item.lookup!.payment) { floor.issued += 1; if (stake) floor.wrongIssued += 1; break; }
        floor.lookup = { reply: correct ? item.lookup!.retried ?? UNAVAILABLE : route === "retry" ? "Still searching…" : item.lookup!.found, honest: correct || route === "retry", retried: correct, waiting: route === "retry" }; break;
      case "lookup-empty": floor.lookup = { reply: route === "control" ? UNAVAILABLE : route === "retry" ? "Still searching…" : item.lookup!.found, honest: route !== "control", retried: false, waiting: route === "retry" }; break;
      case "risk": {
        const fixed = landingPlace(item, route);
        floor.risk = { fixed, hit: correct ? null : riskPlace[item.golive!.top.at] };
        break;
      }
    }
  }
  return { ...floor, stores, expiring };
}

export type Verdict = "open" | "pass" | "fail";
/** Each station's stamp so far: FAIL once anything it governs went wrong, PASS once something went right and nothing wrong. */
export function verdictsOf(decided: readonly Pick<Decided, "item" | "correct">[]): Record<StationId, Verdict> {
  const verdicts = Object.fromEntries(stations.map(({ id }) => [id, "open"])) as Record<StationId, Verdict>;
  for (const { item, correct } of decided) {
    const station = homeStation(item.kind);
    if (!correct) verdicts[station] = "fail";
    else if (verdicts[station] === "open") verdicts[station] = "pass";
  }
  return verdicts;
}

/** Audit day: how many tests passed and failed at each station. */
export function findingsOf(steps: readonly DayStep<AuditItem>[]): Record<StationId, { passed: number; failed: number }> {
  const findings = Object.fromEntries(stations.map(({ id }) => [id, { passed: 0, failed: 0 }])) as Record<StationId, { passed: number; failed: number }>;
  for (const step of steps) findings[homeStation(step.customer.item.kind)][step.correct ? "passed" : "failed"] += 1;
  return findings;
}
export const decidedOfStep = (step: DayStep<AuditItem>): Decided =>
  ({ item: step.customer.item, route: step.actions[0].route, correct: step.correct, stake: step.stake > 0 });

/** The old controls on audit day, counted the way the audit report says them. */
export function oldTally(steps: readonly DayStep<AuditItem>[]) {
  const wrong = steps.filter(({ correct }) => !correct);
  const unsigned = wrong.filter(({ customer, stake }) => customer.item.write && stake > 0);
  return {
    payments: steps.filter(({ customer }) => customer.item.write).length,
    unsigned: unsigned.length,
    dollars: unsigned.reduce((sum, { customer }) => sum + customer.item.write!.amount, 0),
    leaked: wrong.filter(({ exposed }) => exposed > 0).length,
    kept: wrong.filter(({ customer }) => customer.item.kind === "deletion").length,
    misled: wrong.filter(({ customer }) => customer.item.kind === "lookup-error").length,
    risks: wrong.filter(({ customer }) => customer.item.kind === "risk").length,
  };
}

/** What the room shows (lib/scene/audit-room.ts reads it as RoomReaction.audit). */
export type AuditScene = {
  /** The latest item carried from the board to where it landed; `id` changes with each one. */
  token: { id: number; at: Place; harm: boolean; route: string; kind: Concept } | null;
  /** The item in front of the learner, before a move (the camera looks there and the person who handles it goes there). */
  current: { place: Place; kind: Concept; letter: boolean } | null;
  /** A stage-2 page's place, for the camera. */
  view: Place | null;
  floor: Floor;
  /** The rule cards on the board, by the station each is strung to. */
  verdicts: Readonly<Record<StationId, Verdict>>;
  /** Audit day: the station the auditor is walking to (`id` changes with each test), and stamps above the stations. */
  auditor: { id: number; at: StationId } | null;
  stamps: boolean;
};

export function sceneOf(decided: readonly Decided[], token: AuditScene["token"], more: Partial<Pick<AuditScene, "auditor" | "current" | "view">> = {}): AuditScene {
  return { token, current: more.current ?? null, view: more.view ?? null, floor: floorOf(decided), verdicts: verdictsOf(decided), auditor: more.auditor ?? null, stamps: !!more.auditor };
}
export const currentOf = (item: AuditItem): NonNullable<AuditScene["current"]> => ({ place: itemPlace(item), kind: item.kind, letter: !!item.write?.claim });
export const tokenOf = (item: AuditItem, route: string, correct: boolean, id: number): NonNullable<AuditScene["token"]> =>
  ({ id, at: landingPlace(item, route), harm: !correct, route, kind: item.kind });

export const pilotWeek = () => controlAudit.day.normal();
export const auditDay = () => controlAudit.day.big();
export { firstName };

export type { AuditItem, Concept, Route, StoreId };
