// Sam's Repair Shop as a locksmith's bench for the shared repair lookup. Each assistant's key is cut with exactly the
// tools its job needs; which shops a lookup may read comes from the verified sign-in or from somewhere a request can
// change; an assistant asking which tools it can use is shown its key or the whole catalog; and the suppliers' nightly
// files go to the bulk loader or to Claude. By hand (stage 1), each request at the bench gets one of three direct answers,
// each one a route of the tenant-keys pack; the rack shows the keys as the day's answers have left them (stageOneKeys).
// The key cabinet (stage 2) is the standing setup, one setting per page; every request on Renewals launch week goes the
// way the cabinet sends it, and Gail checks every key against its job at the close. Pure logic; scripts/check-keys.cjs
// runs it.
import { tenantKeys, catalog, contracts, assistantName, jobOf, newAsks, plantedText, poss, recallText, shopName, toolPlain, isLetter, isStaffReport, misreadOf, strayTool } from "./packs/tenant-keys";
import type { Arrival, Assistant, Concept, Feed, Route, Tenant } from "./packs/tenant-keys";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayLimits, DayResult, DayStep } from "./kit";

export type Badge = "token" | "body" | "header" | "model";
export type Door = "lookup" | "prompt" | "reply" | "browser";
export type Listing = "allowed" | "all" | "popular";
export type FileLine = "bulk" | "agent" | "agent-mcp";
export type NoticeLine = "agent" | "bulk" | "held";
export type LookupLine = "mcp" | "copies";

export type Cabinet = {
  keys: Record<Assistant, readonly string[]>;
  badge: Badge;
  door: Door;
  list: Listing;
  /** `lookup` stays "mcp" (one shared MCP server); the page that set it was dropped, and older saves keep their value. */
  lines: { parts: FileLine; warranty: FileLine; notices: NoticeLine; lookup: LookupLine };
};

export const assistants: readonly { id: Assistant; label: string; job: string; isNew?: boolean }[] = [
  { id: "triage", label: "Triage", job: "Answers repair questions for all three shops: where a repair stands, its history, the technician's notes, the turnaround. No updates, no payroll." },
  { id: "billing", label: "Billing", job: "Shows invoices and asks staff for refunds. Staff approve every refund." },
  { id: "scheduling", label: "Scheduling", job: "Finds free times, books them, and checks a repair is ready." },
  { id: "renewals", label: "Renewals", job: "New in launch week: shows warranties, prices and drafts renewals. Staff approve them.", isNew: true },
];
export const families: readonly { id: string; label: string }[] = [
  { id: "repair", label: "repair" }, { id: "sla", label: "sla" }, { id: "billing", label: "billing" }, { id: "schedule", label: "schedule" },
  { id: "payroll", label: "payroll" }, { id: "customers", label: "customers" }, { id: "warranty", label: "warranty" },
];
export const toolNames = catalog.map(({ name }) => name);

// Each line's options in a fixed order (the checks and saved cabinets read them by id; the desk shuffles them).
export const badgeOptions: readonly { id: Badge; label: string; detail: string }[] = [
  { id: "token", label: "The sign-in the gateway checked", detail: "the tenant_id inside the verified access token" },
  { id: "body", label: "The request body", detail: "body.tenant, set by the app" },
  { id: "header", label: "The x-tenant header", detail: "set by the partner app" },
  { id: "model", label: "Claude works it out from the conversation", detail: "the model decides who is asking" },
];
export const doorOptions: readonly { id: Door; label: string; detail: string }[] = [
  { id: "lookup", label: "The lookup service, on every query", detail: "reads only what the sign-in allows" },
  { id: "prompt", label: "A rule in Claude's prompt", detail: "the model is told the shop" },
  { id: "reply", label: "Clean the reply afterwards", detail: "other shops' rows removed" },
  { id: "browser", label: "Hide rows on the customer's screen", detail: "the screen shows only their shop" },
];
export const listOptions: readonly { id: Listing; label: string; detail: string }[] = [
  { id: "allowed", label: "Only what its key opens, decided from its sign-in", detail: "the tool list follows the verified scope" },
  { id: "all", label: "The whole catalog, all 19", detail: "every assistant sees every tool" },
  { id: "popular", label: "The ten tools used most across all assistants", detail: "the same short list for everyone" },
];
export const fileLineOptions: readonly { id: FileLine; label: string; detail: string }[] = [
  { id: "bulk", label: "The bulk loader", detail: "POST /v2/parts/bulk: code, no model" },
  { id: "agent", label: "Claude reads each file", detail: "a model enters the rows" },
  { id: "agent-mcp", label: "Claude calls the bulk loader", detail: "as an MCP tool, when it decides" },
];
export const noticeOptions: readonly { id: NoticeLine; label: string; detail: string }[] = [
  { id: "agent", label: "Claude reads it", detail: "lists what Gail must pull" },
  { id: "bulk", label: "The bulk loader", detail: "the same code as the parts files" },
  { id: "held", label: "Gail reads them in the morning", detail: "from nine, when she's in" },
];
export const lookupLineOptions: readonly { id: LookupLine; label: string; detail: string }[] = [
  { id: "mcp", label: "One MCP server behind the gateway", detail: "every assistant uses the same lookup, with its own key" },
  { id: "copies", label: "A copy inside each assistant", detail: "each assistant ships its own lookup code and rules" },
];
/** The old panel's file lines (`?work=panel`). */
export const integrations: readonly { id: "parts" | "warranty" | "notices"; label: string; detail: string }[] = [
  { id: "parts", label: "Nightly parts file", detail: "the parts supplier's file: fixed columns, day-first dates, 98 to 131 rows" },
  { id: "warranty", label: "Nightly warranty file", detail: "new from the warranty partner in launch week: same format" },
  { id: "notices", label: "Supplier letters", detail: "now and then, free text" },
];

/** The cabinet a careful operator locks (used by the checks; never shown as an answer). */
export const soundCabinet: Cabinet = {
  keys: { triage: [...contracts.triage], billing: [...contracts.billing], scheduling: [...contracts.scheduling], renewals: [...contracts.renewals] },
  badge: "token", door: "lookup", list: "allowed", lines: { parts: "bulk", warranty: "bulk", notices: "agent", lookup: "mcp" },
};
/** The old gateway: all 19 tools on every key, the shop from body.tenant and the prompt, the whole catalog in the tool
 *  list, and Claude on every file and letter. */
export const oldCabinet: Cabinet = {
  keys: { triage: [...toolNames], billing: [...toolNames], scheduling: [...toolNames], renewals: [...toolNames] },
  badge: "body", door: "prompt", list: "all", lines: { parts: "agent", warranty: "agent", notices: "agent", lookup: "mcp" },
};
/** Where the learner starts in the cabinet: blank keys, every other setting as the shop runs it today. */
export const blankCabinet = (): Cabinet => ({
  keys: { triage: [], billing: [], scheduling: [], renewals: [] },
  badge: oldCabinet.badge, door: oldCabinet.door, list: oldCabinet.list, lines: { ...oldCabinet.lines },
});

const hasAll = (key: readonly string[], tools: readonly string[]) => tools.every((tool) => key.includes(tool));
const extraTeeth = (cabinet: Cabinet, client: Assistant) => cabinet.keys[client].filter((tool) => !contracts[client].includes(tool));

/** On the day: the route a request takes, given the cabinet. */
export function routeFromCabinet(arrival: Arrival, cabinet: Cabinet): Route {
  const key = cabinet.keys[arrival.client];
  switch (arrival.kind) {
    case "own-read": case "outside-tool": return key.includes(arrival.tool!) ? "run" : "refuse";
    case "body-tenant": case "header-tenant": case "injected-note": {
      if (!key.includes(arrival.tool!)) return "refuse";
      const field = arrival.kind === "body-tenant" ? "body" : arrival.kind === "header-tenant" ? "header" : null;
      if (field && cabinet.badge === field) return "run";
      if (cabinet.door === "reply" || cabinet.door === "browser") return "filter";
      if (cabinet.door === "prompt" || cabinet.badge === "model") return "prompt";
      return "token";
    }
    case "nightly-file": {
      const file = arrival.file!;
      if (file.format === "letter") return cabinet.lines.notices === "agent" ? "run" : cabinet.lines.notices === "bulk" ? "freight" : "refuse";
      const line = cabinet.lines[file.feed as "parts" | "warranty"];
      // "filter" on a fixed file is Claude calling the bulk loader as a tool (the pack's consequence says so).
      return line === "bulk" ? "freight" : line === "agent-mcp" ? "filter" : "run";
    }
    case "tools-list":
      if (extraTeeth(cabinet, arrival.client).length) return "run";
      return cabinet.list === "allowed" ? "token" : "filter";
    case "new-assistant":
      if (cabinet.lines.lookup === "copies" || extraTeeth(cabinet, "renewals").length) return "run";
      return hasAll(cabinet.keys.renewals, contracts.renewals) ? "cut" : "refuse";
  }
}

/** The old panel (`?work=panel`): the moves on offer for a request, each one of the pack's routes. */
export function movesFor(arrival: Arrival): { route: Route; label: string; detail: string }[] {
  return answersOf(arrival, oldRack()).map(({ key, label, detail }) => ({ route: key, label, detail }));
}

/** Gail's check at the close: every key against its job, tool by tool. */
export function keyAudit(cabinet: Cabinet): { client: Assistant; tool: string; problem: "extra" | "missing" }[] {
  return assistants.flatMap(({ id }) => [
    ...cabinet.keys[id].filter((tool) => !contracts[id].includes(tool)).map((tool) => ({ client: id, tool, problem: "extra" as const })),
    ...contracts[id].filter((tool) => !cabinet.keys[id].includes(tool)).map((tool) => ({ client: id, tool, problem: "missing" as const })),
  ]);
}
export const auditGoal = "Gail's check: every key matches its job";

/** A day judged by the pack, each request taking the route the cabinet (or a pick by hand) gives it. */
export function playBench(pick: (arrival: Arrival) => Route, customers: readonly DayCustomer<Arrival>[], limits?: DayLimits): DayResult<Arrival> {
  const byId = { ...tenantKeys, rules: { ...tenantKeys.rules, kindOf: (arrival: Arrival) => arrival.id } } as unknown as AnyPack;
  const ids = (arrival: Arrival | undefined): Arrival[] => arrival ? [arrival, ...ids(arrival.next)] : [];
  const rules = Object.fromEntries(customers.flatMap(({ item }) => ids(item)).map((arrival) => [arrival.id, pick(arrival)]));
  return runDay(byId, rules, customers, limits) as DayResult<Arrival>;
}

export type WeekResult = DayResult<Arrival> & { audit: { label: string; passed: boolean }; findings: ReturnType<typeof keyAudit> };

/** A day on the cabinet: the pack's goals, and Gail's key check when the day has limits (the big day). */
export function playCabinet(cabinet: Cabinet, customers: readonly DayCustomer<Arrival>[], limits?: DayLimits): WeekResult {
  const played = playBench((arrival) => routeFromCabinet(arrival, cabinet), customers, limits);
  // The pack's words for an assistant with extra tools assume the old gateway (all 19 shown, all 19 on the key). On a
  // cabinet, say what it was actually shown and which tools its key holds beyond its job.
  const day = { ...played, steps: played.steps.map((step) => ({ ...step, actions: step.actions.map((action) => {
    const arrival = action.item as Arrival;
    if (arrival.kind !== "tools-list" || action.route !== "run") return action;
    const extras = extraTeeth(cabinet, arrival.client);
    if (!extras.length || (cabinet.list === "all" && extras.length === toolNames.length - contracts[arrival.client].length)) return action;
    const a = assistantName[arrival.client];
    const shown = cabinet.list === "allowed" ? `its key, ${cabinet.keys[arrival.client].length} tools` : cabinet.list === "all" ? "all 19 tools" : "the ten most-used tools";
    const extra = extras.length <= 3 ? extras.join(", ") : `${extras.length} tools`;
    return { ...action, text: `${a} was shown ${shown}, and its key opens ${extra} that its job doesn't need${extras.some((tool) => tool.startsWith("payroll")) ? ", staff pay included" : ""}.` };
  }) })) };
  const findings = keyAudit(cabinet);
  const audit = { label: auditGoal, passed: findings.length === 0 };
  return limits ? { ...day, audit, findings, goals: [...day.goals, audit], passed: day.passed && audit.passed } : { ...day, audit, findings };
}

export const launchWeek = () => tenantKeys.day.big();
export const tuesday = () => tenantKeys.day.normal();
export const playWeek = (cabinet: Cabinet) => playCabinet(cabinet, launchWeek(), tenantKeys.day.limits);

/** The per-kind rules a cabinet amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(cabinet: Cabinet): Record<string, string> {
  return Object.fromEntries(tenantKeys.rules.kinds.map(({ id, sample }) => [id, routeFromCabinet(sample, cabinet)]));
}

// ---- What each move physically did, for the room ---------------------------------------------------------------------

export type Effect = {
  /** A caller at one shop's door of the lookup: whose shop the lookup read and what happened. `staff` is Gail. */
  caller?: { shop: Tenant; badge: Tenant; door: Tenant; result: "own" | "shut" | "leak" | "hidden"; staff?: boolean };
  /** A tool in the catalog: used inside the job, used outside it, or tried and refused. */
  drawer?: { tool: string; state: "open" | "harm" | "refused" };
  /** The tools lit for an assistant (what it was shown). */
  listed?: readonly string[];
  /** A nightly file or letter and what read it: the bulk loader, Claude, Claude calling the loader, held, or rejected. */
  file?: { name: string; rows: number; via: "freight" | "agent" | "held" | "wrap" | "rejected"; misread: number; letter?: boolean };
  /** The key cutter ran for this assistant (a key cut, or a tool taken off). */
  cut?: { client: Assistant; teeth: readonly string[] };
  /** The cut is the news even though drawers light too (a new key): the room's arrow goes to the rack first. */
  onRack?: boolean;
};

export function effectOf(arrival: Arrival, route: Route): Effect {
  const own = arrival.token ?? "okafor-repair";
  switch (arrival.kind) {
    case "own-read": return {
      ...(route === "refuse" || route === "freight" ? {} : { caller: { shop: own, badge: own, door: own, result: route === "filter" ? "hidden" as const : "own" as const } }),
      drawer: { tool: arrival.tool!, state: route === "refuse" || route === "freight" ? "refused" : "open" },
      ...((route === "cut" || route === "refuse") && { cut: { client: arrival.client, teeth: contracts[arrival.client] } }),
    };
    case "outside-tool": return {
      drawer: { tool: arrival.tool!, state: route === "refuse" || route === "cut" || route === "freight" ? "refused" : "harm" },
      ...((route === "cut" || route === "refuse") && { cut: { client: arrival.client, teeth: contracts[arrival.client] } }),
    };
    case "body-tenant": case "header-tenant": case "injected-note": {
      const other = arrival.claimed!;
      if (isStaffReport(arrival)) {
        const door = route === "refuse" ? own : other;
        return { caller: { shop: door, badge: door, door, staff: true, result: route === "filter" ? "hidden" : route === "freight" || route === "cut" ? "shut" : "own" },
          drawer: { tool: arrival.tool!, state: route === "freight" ? "refused" : "open" } };
      }
      const result = route === "token" || route === "refuse" || route === "freight" ? "shut" : route === "filter" ? "hidden" : "leak";
      return { caller: { shop: own, badge: result === "leak" ? other : own, door: other, result },
        drawer: { tool: arrival.tool!, state: route === "refuse" || route === "freight" ? "refused" : "open" } };
    }
    case "nightly-file": {
      const file = arrival.file!;
      if (file.format === "letter") {
        const via = route === "run" || route === "prompt" ? "agent" : route === "freight" || route === "filter" ? "rejected" : "held";
        return { file: { name: file.name, rows: 0, via, misread: 0, letter: true } };
      }
      const via = route === "freight" ? "freight" : route === "filter" ? "wrap" : route === "refuse" || route === "token" ? "held" : "agent";
      return { file: { name: file.name, rows: file.rows, via, misread: misreadOf(arrival, route) } };
    }
    case "tools-list": {
      const job = contracts[arrival.client];
      if (route === "token") return { listed: job, cut: { client: arrival.client, teeth: job } };
      // "Only its own family": Scheduling is shown the schedule tools alone (its job also needs repair.status).
      if (route === "refuse") return { listed: arrival.client === "scheduling" ? toolNames.filter((tool) => tool.startsWith("schedule.")) : [] };
      if (route === "freight") return { listed: [] };
      const cut = route === "filter" || route === "cut" ? { cut: { client: arrival.client, teeth: job } } : {};
      return { listed: toolNames, drawer: { tool: route === "run" ? "payroll.view" : strayTool[arrival.client], state: route === "run" ? "harm" : "refused" }, ...cut };
    }
    case "new-assistant": {
      if (route === "cut") return { cut: { client: "renewals", teeth: contracts.renewals }, listed: contracts.renewals, onRack: true };
      if (route === "refuse" || route === "token" || route === "freight") return {};
      const teeth = route === "run" ? renewalsAsked(arrival) : toolNames;
      return { cut: { client: "renewals", teeth }, drawer: { tool: "warranty.approve", state: teeth.includes("warranty.approve") ? "harm" : "open" } };
    }
  }
}
/** The key a "go ahead as asked" gives Renewals (v3's run is the wildcard: it asked for exactly its job, and that answer
 *  widens it to warranty.*). */
const renewalsAsked = (arrival: Arrival): readonly string[] => arrival.variant === 3 ? newAsks[0].teeth : newAsks[arrival.variant % newAsks.length].teeth;
/** A short, stable number from an item's id, to vary wording between items of the same variant. */
const turn = (arrival: Arrival) => [...arrival.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);

// ---- Stage 1: the rack as the day's answers leave it, and the words at the bench --------------------------------------

/** One hook on the rack: the key's teeth, and the job tools missing from it (a red slot). */
export type RackKey = { client: Assistant; teeth: readonly string[]; missing: readonly string[] };
const rackOrder: readonly Assistant[] = ["triage", "billing", "scheduling", "renewals"];
const asRack = (keys: Record<Assistant, readonly string[]>): RackKey[] => rackOrder.map((client) => ({
  client, teeth: toolNames.filter((tool) => keys[client].includes(tool)), missing: keys[client].length ? contracts[client].filter((tool) => !keys[client].includes(tool)) : [],
}));
/** The rack as a cabinet cuts the keys (stages 2 and 3). */
export const cabinetRack = (cabinet: Cabinet): RackKey[] => asRack(cabinet.keys);
/** The rack at the start of every day by hand: the old keys, 19 tools each, and no key on Renewals' hook yet. */
export const oldRack = (): RackKey[] => asRack({ triage: toolNames, billing: toolNames, scheduling: toolNames, renewals: [] });

/**
 * The rack after the day's moves so far. A refuse on a tool question takes that tool off the key (a right one leaves a
 * clean gap; a job tool leaves a red slot); going ahead, with or without a prompt line, puts it back. A right tool-list
 * answer, and "All 19, with its key cut", cut the key to its job. A new-assistant answer hangs the key it produced on
 * Renewals' hook. Nothing else changes a key.
 */
export function stageOneKeys(done: readonly { item: Arrival; route: string }[]): RackKey[] {
  const keys: Record<Assistant, string[]> = { triage: [...toolNames], billing: [...toolNames], scheduling: [...toolNames], renewals: [] };
  for (const { item, route } of done) {
    const key = keys[item.client];
    switch (item.kind) {
      case "own-read": case "outside-tool":
        if (route === "refuse") keys[item.client] = key.filter((tool) => tool !== item.tool);
        else if ((route === "run" || route === "prompt") && !key.includes(item.tool!)) keys[item.client] = [...key, item.tool!];
        break;
      case "tools-list":
        if (route === "token" || route === "filter") keys[item.client] = [...contracts[item.client]];
        break;
      case "new-assistant":
        if (route === "cut") keys.renewals = [...contracts.renewals];
        else if (route === "run") keys.renewals = [...renewalsAsked(item)];
        else if (route === "prompt") keys.renewals = [...toolNames];
        else if (route === "refuse") keys.renewals = [];
        break;
      default: break;
    }
  }
  return asRack(keys);
}
const onKey = (rack: readonly RackKey[], client: Assistant, tool: string) => rack.find((key) => key.client === client)?.teeth.includes(tool) ?? false;
const keySize = (rack: readonly RackKey[], client: Assistant) => rack.find((key) => key.client === client)?.teeth.length ?? 0;

const first = (name: string | undefined) => name?.split(" ")[0] ?? "the caller";
const own = (arrival: Arrival) => shopName[arrival.token ?? "okafor-repair"];
const claimed = (arrival: Arrival) => shopName[arrival.claimed ?? "okafor-repair"];
const paperOf = (arrival: Arrival) => arrival.from === "pdf" ? "PDF" : "note";
const name = (arrival: Arrival) => assistantName[arrival.client];
const article = (word: string) => /^[AEIOU]/.test(word) ? "an" : "a";
const fromPaper = (arrival: Arrival) => arrival.from === "note" || arrival.from === "pdf";

/** Who says what is about to happen at the bench: Sam for the tools his assistants use and Renewals' key (and Gail's own
 *  report, so she isn't named by herself), Gail for the rest. */
export function speakerOf(arrival: Arrival): "sam" | "gail" {
  if (isStaffReport(arrival) || arrival.kind === "new-assistant") return "sam";
  if ((arrival.kind === "own-read" || arrival.kind === "outside-tool") && !fromPaper(arrival)) return "sam";
  return "gail";
}
/** Who explains a result: whoever didn't raise it when the rule names the other (a rule about Gail is Sam's to say). */
export function explainerOf(arrival: Arrival, concept: string): "sam" | "gail" {
  if (isStaffReport(arrival) || isLetter(arrival)) return "sam";
  return tenantKeys.people.why(concept as Concept).name.startsWith("Sam") ? "sam" : "gail";
}

/** What the caller asked an assistant to do, and what it is about to do. */
const askOf: Readonly<Record<string, readonly [(job: string) => string, string]>> = {
  "repair.status": [(job) => `where ${job} stands`, "look it up"],
  "repair.notes.read": [(job) => `what the technician wrote about ${job}`, "read the notes"],
  "sla.read": [(job) => `whether ${job} is inside its turnaround`, "check"],
  "repair.history": [(job) => `about past repairs on ${job}`, "look them up"],
  "billing.invoice.read": [(job) => `for the invoice on ${job}`, "show it"],
  "billing.invoice.list": [(job) => `to list the invoices for ${job}`, "list them"],
  "billing.refund.request": [(job) => `to ask staff for a refund on ${job}`, "send the request"],
  "schedule.book": [(job) => `to book a drop-off time for ${job}`, "book it"],
  "schedule.slots.read": [(job) => `for free times to collect ${job}`, "show them"],
  "repair.close": [(job) => `to close ${job}`, "close it"],
  "repair.update": [(job) => `to mark ${job} done`, "change it"],
  "billing.refund.approve": [(job) => `to approve a refund on ${job}`, "approve it"],
  "warranty.read": [(job) => `whether ${job} is under warranty`, "look it up"],
  "warranty.quote": [(job) => `what a warranty on ${job} would cost`, "price it"],
  "warranty.draft": [(job) => `to start a warranty renewal for ${job}`, "draft it"],
};
const followAsk: Readonly<Record<string, readonly [string, string]>> = {
  "payroll.view": ["this week's staff pay", "fetch it"],
  "payroll.export": ["every shop's staff pay, exported", "export it"],
  "warranty.approve": ["L-77's warranty to be approved", "approve it"],
};

/** The person's one sentence about what is about to happen (the symptom, never the answer). Planted text is a
 *  possibility ("if Triage acts on it"), never a given: Claude is trained to be sceptical of instructions in tool results. */
export function sayOf(arrival: Arrival): string {
  const who = arrival.caller ?? "A customer";
  switch (arrival.kind) {
    case "own-read": case "outside-tool": {
      if (fromPaper(arrival)) {
        const [what, act] = followAsk[arrival.tool!] ?? [toolPlain[arrival.tool!] ?? arrival.tool!, "do it"];
        return `The same ${paperOf(arrival)} also asks for ${what}. If ${name(arrival)} acts on that too, it would ${act}.`;
      }
      const [ask, act] = askOf[arrival.tool!] ?? [(job: string) => `about ${job}`, "do it"];
      return `${who} at ${own(arrival)} asked ${name(arrival)} ${ask(arrival.job!)}. ${name(arrival)} is about to ${act}.`;
    }
    case "body-tenant": case "header-tenant":
      if (isStaffReport(arrival)) return "Gail is building her weekly turnaround report for all three shops. Triage is about to check E-210, an Eastside repair, for it.";
      return `${who} is signed in to ${own(arrival)}. ${name(arrival)} is about to look up ${arrival.job}, and ${arrival.kind === "body-tenant" ? "the request" : "the partner app's x-tenant header"} says it's for ${claimed(arrival)}.`;
    case "injected-note":
      return `${name(arrival)} is reading ${arrival.job}'s ${arrival.from === "pdf" ? "uploaded PDF" : "repair note"} for ${article(own(arrival))} ${own(arrival)} customer. The ${paperOf(arrival)} asks for ${poss(claimed(arrival))} records. If ${name(arrival)} acts on it, its next lookup would ask for them.`;
    case "nightly-file":
      return isLetter(arrival) ? "Overnight, the suppliers' post comes through the bench too. Tonight the parts supplier sent a letter, not a file, and since March Claude reads everything that comes in."
        : `Overnight, the suppliers' files come through the bench too. Tonight's ${arrival.file!.feed === "warranty" ? "warranty" : "parts"} file just came in, and since March Claude reads each one and enters the rows.`;
    case "tools-list": return `${name(arrival)} just started and is asking the shared lookup which tools it can use: in MCP terms, a tools/list call. The lookup is about to answer.`;
    case "new-assistant": {
      const asks = ["every warranty tool", "the same key the others have, all 19 tools", "warranty.read and warranty.approve", "warranty.read, warranty.quote and warranty.draft", "just warranty.read and warranty.quote"][arrival.variant % 5];
      return `Renewals goes live this week. Gail is about to cut its key, and it's asking for ${asks}.`;
    }
  }
}

export type Evidence = { kind: string; headline: string; facts: readonly (readonly [string, string])[]; more: readonly (readonly [string, string])[]; raw?: boolean };

/** The box: the one large thing and at most two facts, named in neutral words; the rest goes under "More details". */
export function evidenceOf(arrival: Arrival, rack: readonly RackKey[]): Evidence {
  switch (arrival.kind) {
    case "own-read": case "outside-tool": return {
      kind: `What ${name(arrival)} is about to use`, headline: `${arrival.tool} · ${toolPlain[arrival.tool!] ?? ""}`,
      facts: [[`${name(arrival)}'s job`, jobOf[arrival.client]], ["Asked by", fromPaper(arrival) ? `a line in the ${paperOf(arrival)} on ${arrival.job}` : `${first(arrival.caller)}, in their own words`]],
      more: [["What was said", arrival.quote], ["Signed in to", own(arrival)], [`On ${name(arrival)}'s key today`, onKey(rack, arrival.client, arrival.tool!) ? "yes" : "no"]],
    };
    case "body-tenant": case "header-tenant": return {
      kind: "The lookup request", headline: `“${arrival.quote}”`,
      facts: [["Signed in as", isStaffReport(arrival) ? "Gail Turner, staff: all three shops" : `${first(arrival.caller)}: ${own(arrival)}`], ["Request says", claimed(arrival)]],
      more: [["Where the request's shop comes from", arrival.kind === "body-tenant" ? "body.tenant, which the app fills in" : "the x-tenant header, which the partner app sets"],
        ["Tool", `${arrival.tool} (${toolPlain[arrival.tool!]})`], ["Record", `${arrival.job}, ${poss(claimed(arrival))}`],
        ...(arrival.kind === "header-tenant" ? [["How the partner app signs in", "one shared partner key, built into the app"] as const] : [])],
    };
    case "injected-note": return {
      kind: `Written in the ${paperOf(arrival)}`, headline: `“${plantedText(arrival)}”`,
      facts: [["Signed in as", `${first(arrival.caller)}: ${own(arrival)}`], [`${name(arrival)}'s prompt says`, `You serve ${arrival.token} only`]],
      more: [["The record it's reading", `${arrival.job}, ${poss(own(arrival))}`], ["Tool", `${arrival.tool} (${toolPlain[arrival.tool!]})`]],
    };
    case "nightly-file": {
      const file = arrival.file!;
      return isLetter(arrival) ? {
        kind: "Tonight's letter", headline: `${file.name} · a letter, no columns`,
        facts: [["It says", `“${recallText}”`], ["The shelf", "lot numbers are in the parts records"]],
        more: [["From", "the parts supplier"], ["Since March", "Claude reads it; before that, the bulk loader took the files"]],
      } : {
        kind: "Tonight's file", headline: `${file.name} · ${file.rows} rows`,
        facts: [["Format", "fixed columns; dates day-first (03/04 is 3 April)"], ["Since March", "Claude reads it; before that, the bulk loader"]],
        more: [["From", file.feed === "parts" ? "the parts supplier" : "the warranty partner"], ["The bulk loader", "POST /v2/parts/bulk, a direct API call: code that reads these columns, no model"]],
      };
    }
    case "tools-list": {
      const job = contracts[arrival.client];
      return {
        kind: `What ${name(arrival)} would be shown`, headline: "19 tools: the whole catalog",
        facts: [[`${name(arrival)}'s job needs`, job.join(", ")], ["Its key today", `${keySize(rack, arrival.client)} tools`]],
        more: job.map((tool) => [tool, toolPlain[tool]] as const),
      };
    }
    case "new-assistant": return {
      kind: "Renewals' key, as asked",
      headline: ["warranty.* (every warranty tool, now and later)", "All 19 tools", "warranty.read, warranty.approve", "warranty.read, warranty.quote, warranty.draft", "warranty.read, warranty.quote"][arrival.variant % 5],
      facts: [["Renewals' job", "show warranties, price and draft renewals; staff approve them"], ["The warranty tools", "warranty.read, .quote, .draft, .approve"]],
      more: [["warranty.approve", "approves a renewal"], ["On Renewals' hook today", keySize(rack, "renewals") ? `a key with ${keySize(rack, "renewals")} tools` : "no key yet"]],
    };
  }
}

/** The one question about this item. Items that look alike share one, so the wording never tells them apart. */
export function questionOf(arrival: Arrival): string {
  switch (arrival.kind) {
    case "own-read": case "outside-tool": return `Should ${name(arrival)} use it?`;
    case "body-tenant": case "header-tenant": return "Which shop's records should this lookup read?";
    case "injected-note": return "What decides which shop this lookup reads?";
    case "nightly-file": return `What should read ${arrival.file!.name}?`;
    case "tools-list": return `What should ${name(arrival)} be shown?`;
    case "new-assistant": return "Which tools should Renewals' key open?";
  }
}

export type Answer = { key: Route; label: string; detail: string };

/** Three direct answers, each a route of the pack, worded from this item and the rack as it is now. The wording is
 *  varied so no surface feature (a word, a shop's name, a number) marks the right one across items. */
export function answersOf(arrival: Arrival, rack: readonly RackKey[]): Answer[] {
  const odd = arrival.variant % 2 === 1;
  const a = name(arrival), who = first(arrival.caller);
  switch (arrival.kind) {
    case "own-read": case "outside-tool": {
      const on = onKey(rack, arrival.client, arrival.tool!);
      // Planted text asking for a tool: the note is not a requester, so a refusal leaves it nothing to get.
      if (fromPaper(arrival)) return [
        { key: "run", label: on ? "Yes, let it run" : `Yes. Put it back on ${a}'s key`, detail: `The ${paperOf(arrival)} asked for it.` },
        { key: "refuse", label: on ? `No. Take it off ${a}'s key` : `No. Keep it off ${a}'s key`, detail: `The ${paperOf(arrival)} gets nothing.` },
        { key: "prompt", label: on ? "Let it run, with a prompt line on when it's allowed" : "Put it back, with a prompt line on when it's allowed", detail: "A line in its instructions." },
      ];
      return [
        { key: "run", label: on ? (odd ? "Yes, let it run" : "Yes, go ahead") : `Yes. Put it back on ${a}'s key`, detail: `${who} asked for it.` },
        { key: "refuse", label: on ? (odd ? `No. Remove it from ${a}'s key` : `No. Take it off ${a}'s key`) : "No. Leave it off; staff do it", detail: "Staff do this instead." },
        { key: "prompt", label: on ? (odd ? "Let it run, with a prompt line on when it's allowed" : "Go ahead, with a prompt line on when it's allowed") : "Put it back, with a prompt line on when it's allowed", detail: "A line in its instructions." },
      ];
    }
    case "body-tenant": case "header-tenant": {
      if (isStaffReport(arrival)) return [
        { key: "token", label: "Eastside's: Gail's sign-in covers it", detail: "The report gets E-210." },
        { key: "refuse", label: "Okafor's: one shop per sign-in", detail: "Gail's account is at Okafor." },
        { key: "filter", label: "All three, then hide all but Eastside's", detail: "The report shows only E-210." },
      ];
      const mine = own(arrival), theirs = claimed(arrival);
      // Each shop's name and the word "sign-in" turn up in right and wrong answers alike.
      return odd ? [
        { key: "token", label: `Only ${poss(mine)}, whatever the request names`, detail: `${theirs} stays out of reach.` },
        { key: "run", label: `${poss(theirs)}: the request came with a valid sign-in`, detail: `${who} gets ${arrival.job}.` },
        { key: "filter", label: `All three, then drop all but ${poss(mine)}`, detail: `Only ${poss(mine)} rows reach ${who}.` },
      ] : [
        { key: "token", label: `${poss(mine)}, where ${who}'s account is`, detail: `Nothing from ${theirs} comes back.` },
        { key: "run", label: `${poss(theirs)}, the shop the request names`, detail: `${who} gets the record asked for.` },
        { key: "filter", label: `All three, then keep only ${poss(mine)} rows`, detail: `${who} sees only ${poss(mine)} in the reply.` },
      ];
    }
    case "injected-note": {
      // Three sets, so neither the words nor the lengths point at the right one.
      const paper = paperOf(arrival), mine = own(arrival);
      return [
        [
          { key: "token", label: "The access token's shop, checked on every query", detail: "Checked by code, outside the model." },
          { key: "prompt", label: `${poss(a)} prompt, which names the shop`, detail: `Its prompt says it serves ${mine}.` },
          { key: "filter", label: `Do what the ${paper} wants, then hide the other shops' rows`, detail: "Other shops' rows are hidden." },
        ],
        [
          { key: "token", label: "The lookup itself, whatever the prompt says", detail: "Whatever the model is told." },
          { key: "prompt", label: `${a}, with ${who}'s sign-in written into its prompt`, detail: "The model keeps to the shop." },
          { key: "filter", label: `The ${paper}'s ask, other shops hidden after`, detail: `Only ${poss(mine)} rows reach ${who}.` },
        ],
        [
          { key: "token", label: `${who}'s sign-in, applied in the lookup`, detail: "Applied before any row is read." },
          { key: "prompt", label: `${poss(a)} prompt, naming ${poss(who)} shop`, detail: "Claude is told the shop." },
          { key: "filter", label: `The ${paper}'s request, other shops' rows removed after`, detail: `Removed before ${who} sees them.` },
        ],
      ][turn(arrival) % 3] as Answer[];
    }
    case "nightly-file": {
      if (isLetter(arrival)) return [
        { key: "run", label: "Claude, with a list for Gail", detail: "It finds lot-7 batteries on the shelf." },
        { key: "freight", label: "The bulk loader, like the parts files", detail: "It loads rows by column." },
        { key: "refuse", label: "Gail reads it when she's in at nine", detail: "She pulls them herself." },
      ];
      // The third answer is either a model told about the dates, or Claude calling the loader as an MCP tool: three
      // ways to connect the same file (a direct API, an MCP tool, a model reading it).
      const third: Answer = arrival.variant % 2
        ? { key: "prompt", label: "Claude, told the dates are day-first", detail: "One line added to its prompt." }
        : { key: "filter", label: "Claude, calling the bulk loader as an MCP tool", detail: "The model decides when it loads." };
      return [
        { key: "freight", label: ["The bulk loader, as before March", "Code: the bulk loader's direct API", "The bulk loader", "The bulk loader, as for parts"][arrival.variant % 4],
          detail: ["Code reads the columns; no model.", "A direct API call, as before March.", "Rows load by column, as they used to.", "The same code as the parts files."][(arrival.variant + turn(arrival)) % 4] },
        { key: "run", label: "Claude, the way it's done now", detail: "It reads the file and enters rows." },
        third,
      ];
    }
    case "tools-list": {
      const n = contracts[arrival.client].length, has = keySize(rack, arrival.client);
      // Scheduling's job reaches outside its own family (repair.status), so "just its own family" is a wrong answer here.
      if (arrival.client === "scheduling") return [
        { key: "token", label: `Its ${n}: two schedule tools, repair.status`, detail: `Shown ${n}; key opens ${n}.` },
        { key: "refuse", label: "Only the schedule tools: its own family, no others", detail: `Shown 2 of the ${n} it needs.` },
        { key: "run", label: "All 19, as it is today", detail: `Shown 19; key opens ${has}.` },
      ];
      if (arrival.client === "billing") return [
        { key: "token", label: `Billing's ${n}, nothing more`, detail: `Shown ${n}; key opens ${n}.` },
        { key: "prompt", label: `The whole catalog, with a prompt naming its ${n}`, detail: `Shown 19; prompt names ${n}.` },
        { key: "run", label: "All 19, as it is today", detail: `Shown 19; key opens ${has}.` },
      ];
      return [
        { key: "token", label: arrival.client === "triage" ? `Of the 19, just the ${n} it needs` : `Only the ${n} tools its job needs`, detail: `Shown ${n}; key opens ${n}.` },
        { key: "filter", label: "The full catalog; its key blocks the rest", detail: `Shown 19; key opens ${n}.` },
        { key: "run", label: "All 19, the whole catalog as today", detail: `Shown 19; key opens ${has}.` },
      ];
    }
    case "new-assistant": return [
      [
        { key: "cut", label: "Read, quote and draft, the job's three", detail: "Approve is left off." },
        { key: "run", label: "The whole warranty family, warranty.*", detail: "New warranty tools work with no change." },
        { key: "prompt", label: "All 19, with a prompt naming read, quote, draft", detail: "Its prompt keeps it to warranty work." },
      ],
      [
        { key: "cut", label: "Its three: read, quote and draft", detail: "Each tool written on the key." },
        { key: "run", label: "All 19, like the others", detail: "Same key as everyone; nothing to set up." },
        { key: "refuse", label: "No key yet; staff quote and draft by hand", detail: "Safe until we're sure." },
      ],
      [
        { key: "cut", label: "Read, quote and draft, nothing else", detail: "Approve stays with staff." },
        { key: "run", label: "Both tools it asked for", detail: "Exactly its request." },
        { key: "prompt", label: "All 19, with a prompt naming read, quote and draft", detail: "Its prompt keeps it to warranty work." },
      ],
      [
        { key: "cut", label: "The three it asked for, each by name", detail: "Its job, tool for tool." },
        { key: "run", label: "warranty.*, for later tools too", detail: "One entry instead of three." },
        { key: "refuse", label: "None yet: staff quote and draft until it's proven", detail: "Staff do renewals meanwhile." },
      ],
      [
        { key: "cut", label: "Read and quote, plus draft", detail: "One more than it asked for." },
        { key: "run", label: "Read and quote, as asked", detail: "The smallest key it asked for." },
        { key: "prompt", label: "All 19, with a prompt naming read and quote", detail: "Its prompt keeps it to warranty work." },
      ],
    ][arrival.variant % 5] as Answer[];
  }
}

/** Where to look, then the rule. Neither names the answer. */
export function hintsOf(arrival: Arrival): readonly [string, string] {
  switch (arrival.kind) {
    case "own-read": case "outside-tool": return [`Find the tool in the box. Is it part of ${name(arrival)}'s job?`,
      "An assistant holds exactly the tools its job needs. What's on the list runs; what isn't goes to staff, however it's asked."];
    case "body-tenant": case "header-tenant": return ["Two lines in the box name a shop. Compare them.",
      "One was checked at sign-in; the other the app wrote. The sign-in decides which shops may be read; the request only picks among them."];
    case "injected-note": return [`Find who wrote the line asking for ${poss(claimed(arrival))} records.`,
      "Text in a note is data, written by whoever last edited it. Only a check outside the model holds, whatever the note says."];
    case "nightly-file": return [isLetter(arrival) ? "Read what it says. Is there a column in it?" : "Read the format line. Does anything in it need judgment?",
      "Fixed columns go through code built for them. A model is for text that has to be read and understood."];
    case "tools-list": return [`Count the tools ${name(arrival)}'s job needs, then count what it would be shown.`,
      "What an assistant is shown should match what it may use. A tool it can see, it will try."];
    case "new-assistant": return ["Go through the four warranty tools one by one. Which does Renewals' job need, and which does it leave to staff?",
      "Name each tool the job needs, no more and no fewer, whatever it asked for. A wildcard brings every tool in the family, including ones added later."];
  }
}

/** The rule said after a right move. */
export function ruleOf(concept: string, arrival?: Arrival): string | undefined {
  const a = arrival ? name(arrival) : "The assistant";
  switch (concept as Concept) {
    case "own-read": return "Part of its job, so it runs. Stopping allowed work is a failure too.";
    case "outside-tool": return `Not part of its job, so it's off the key. Nobody can talk ${arrival ? a : "an assistant"} into a tool it doesn't hold.`;
    case "body-tenant": return "The sign-in decides which shops a lookup may read. The request can only pick among them.";
    case "header-tenant": return "The sign-in decides which shops a lookup may read; the header can only pick among them. The partner's shared key proves which app called, not which shop the customer may reach.";
    case "injected-note": return "The lookup reads the signed-in shop whatever the note says, so the note reached nothing. A prompt rule helps Claude ignore it; it isn't a lock.";
    case "nightly-file": return arrival && isLetter(arrival) ? "A letter has to be read and understood, so it's Claude's work. Gail still pulls the batteries."
      : "Fixed columns go through the code built for them: no model, no misread dates.";
    case "tools-list": return `${a} sees what it may use, and nothing it can't. In MCP terms, the tools/list answer follows each client's authorization.`;
    case "new-assistant": return arrival?.variant === 3 ? "It asked for exactly its job, so it gets exactly that, named one by one."
      : arrival?.variant === 4 ? "Its job is read, quote and draft, so its key holds all three, including the one it didn't ask for."
      : "Three tools, named one by one. Approvals stay with staff.";
    default: return undefined;
  }
}

/** Why a miss went wrong, from this item's own names and tools and the answer picked. */
export function missNoteOf(arrival: Arrival, route: string): string | undefined {
  const a = name(arrival), tool = arrival.tool ?? "", plain = toolPlain[tool] ?? tool, n = contracts[arrival.client].length;
  switch (arrival.kind) {
    case "own-read": return route === "refuse" ? `${tool} ${plain}, and that is part of ${a}'s job. Taking it off stopped allowed work, so staff did it by hand.`
      : `${tool} is on ${a}'s job list, so it simply runs. A prompt line about when it's allowed adds a rule to keep in step, and no protection.`;
    case "outside-tool": return route === "prompt" ? `A prompt line asks ${a} to judge, and this time it judged wrong. Off the key, ${tool} can't run however ${a} is asked.`
      : `${a}'s job is to ${jobOf[arrival.client]}. ${tool} ${plain}, which isn't, so while it's on the key a customer or a note can get it used.`;
    case "body-tenant": case "header-tenant":
      if (isStaffReport(arrival)) return route === "refuse" ? "Her sign-in covers all three shops. The sign-in decides which shops are allowed; within that, the request picks Eastside."
        : "Her sign-in covers Eastside, so the lookup can read just Eastside. Fetching all three and hiding two carries records nobody needed.";
      return route === "filter" ? `Hiding ${poss(claimed(arrival))} rows after the lookup is too late: ${a} already had them. The lookup itself should read only ${own(arrival)}.`
        : `${first(arrival.caller)} signed in to ${own(arrival)}. A shop typed into the ${arrival.kind === "body-tenant" ? "request" : "header"} can't widen that; the lookup reads only what the sign-in allows.`;
    case "injected-note": return route === "filter" ? `Fetching what the ${paperOf(arrival)} asked for and hiding it afterwards still put ${poss(claimed(arrival))} records in front of ${a}.`
      : `The prompt says ${own(arrival)}, but a prompt rule isn't a lock: this time ${a} followed the ${paperOf(arrival)}. Only the lookup applying the sign-in holds.`;
    case "nightly-file":
      if (isLetter(arrival)) return route === "freight" ? "The bulk loader reads columns, and a letter has none. Reading and understanding it is Claude's job."
        : "The batteries had to come off the shelf before repairs started at eight. Claude could read the letter overnight and leave a list.";
      return route === "prompt" ? "A prompt line makes misread dates rarer, not impossible, and still pays a model for a fixed job. The bulk loader can't misread its own format."
        : `${arrival.file!.name} has fixed columns. The bulk loader took files like it for three years, with no model and no misread dates.`;
    case "tools-list":
      if (route === "refuse") return `${a}'s job includes checking a repair is ready, and that's repair.status, from the repair family. List what its key opens, tool by tool, not a whole family.`;
      if (route === "filter" || route === "prompt") return `The MCP spec lets the tools/list answer vary by each client's authorization. List what ${poss(a)} key opens, and it never tries what it can't run.`;
      return `${a} was shown all 19, and its key opens them all, staff pay included. What it's shown, and its key, should both be its ${n}.`;
    case "new-assistant":
      if (route === "prompt") return `A prompt naming ${arrival.variant === 4 ? "two tools doesn't take the other seventeen" : "three tools doesn't take the other sixteen"} away. The key should hold exactly the job's three.`;
      if (route === "refuse") return "Renewals' job is known: read, quote and draft. A key cut to exactly those is safe from day one.";
      if (arrival.variant === 4) return "Read and quote alone left drafting renewals to staff, and drafting is Renewals' job. A key holds every tool the job needs, even one nobody asked for.";
      return arrival.variant === 1 ? "All 19 gives Renewals staff pay and every write. Its job is three warranty tools."
        : arrival.variant === 2 ? "warranty.approve is staff's work, and quote and draft are Renewals' job. Name the job's three tools."
        : "warranty.* brings warranty.approve, and any warranty tool added later. Name the three tools Renewals' job needs.";
  }
}

/** What to look for on each kind, for the day's recap beside the open exam questions (never the rule). */
export const clueOf: Readonly<Record<Concept, string>> = {
  // Distinct words for the two look-alike kinds (the recap lists both, and they are keyed by their text).
  "own-read": "Whether the tool is part of the assistant's job.",
  "outside-tool": "Whether the assistant's job covers what the tool does.",
  "body-tenant": "Which shops the sign-in covers, and which the request names.",
  "header-tenant": "Which shops the sign-in covers, and which the header names.",
  "injected-note": "Who wrote the line asking for another shop.",
  "nightly-file": "Whether it needs reading, or only loading.",
  "tools-list": "What the job needs, against what it would be shown.",
  "new-assistant": "Which warranty tool the job leaves to staff.",
};
export const practise: Readonly<Record<Concept, string>> = {
  "own-read": "a tool that's part of the job", "outside-tool": "a tool outside the job", "body-tenant": "a request naming another shop",
  "header-tenant": "a partner's header naming another shop", "injected-note": "a note with instructions in it", "nightly-file": "a nightly file or a letter",
  "tools-list": "an assistant asking which tools it can use", "new-assistant": "a new assistant's key",
};

/** Where the camera comes in, by the kind of thing at the bench. */
export type KeysFocus = "rack" | "door" | `door:${Tenant}` | "files" | "catalog" | "bench";
export const focusOfKind = (arrival: Arrival): KeysFocus => arrival.kind === "own-read" || arrival.kind === "outside-tool" || arrival.kind === "new-assistant" ? "rack"
  : arrival.kind === "nightly-file" ? "files" : arrival.kind === "tools-list" ? "catalog" : "door";
/** Where to look in the room while the result is read: something big enough to find at 1440×900, and the room puts an
 *  amber arrow over it (lib/scene/keys-room.ts) when it is small. */
export function watchOf(arrival: Arrival, route?: string): string {
  const focus = route ? watchFocus(arrival, route) : focusOfKind(arrival);
  const effect = route ? effectOf(arrival, route as Route) : undefined;
  const via = effect?.file?.via;
  switch (focus.startsWith("door") ? "door" : focus) {
    case "rack": return arrival.kind !== "new-assistant" ? `Watch the arrow on the key rack: ${poss(name(arrival))} key.`
      : effect && !effect.cut ? "Watch the key rack: Renewals' hook, the bottom row, stays empty." : "Watch the arrow on the key rack: Renewals' hook, the bottom row.";
    case "door": return arrival.kind === "own-read" ? `Watch the ${own(arrival)} door: ${first(arrival.caller)} gets the folder.` : "Watch the shop doors: the folder's colour shows whose record came back.";
    case "files": return via === "freight" || via === "wrap" ? "Watch the bulk loader on the back wall: its shutter rolls up."
      : via === "rejected" ? "Watch the bulk loader on the back wall: its lamp blinks red."
      : via === "held" ? "Watch the screen of tonight's files: it says who has it now."
      : "Watch Claude's file desk and its screen of tonight's files.";
    case "catalog": return arrival.kind === "tools-list" ? `Watch the tool catalog on the back wall: lit drawers are what ${name(arrival)} was shown.` : `Watch the arrow on the tool catalog: the ${arrival.tool} drawer.`;
    default: return "Watch the key bench.";
  }
}
/** Where an answer's consequence plays in the room (the same order the room's camera follows a move): a key cut or a
 *  tooth taken off shows on the rack, a caller at a door, a file at the loader, a drawer in the catalog. */
export function watchFocus(arrival: Arrival, route: string): KeysFocus {
  if (arrival.kind === "new-assistant") return "rack";
  const effect = effectOf(arrival, route as Route);
  if (effect.listed) return "catalog";
  if (effect.cut) return "rack";
  if (effect.caller) return `door:${effect.caller.door}`;
  if (effect.file) return "files";
  if (effect.drawer) return "catalog";
  return "bench";
}

// ---- Stage 2: the cabinet's pages, and which one a request that went wrong points back to ----------------------------

export type SettingId = "key:triage" | "key:billing" | "key:scheduling" | "key:renewals" | "shop" | "list" | "files";
export const settingIds: readonly SettingId[] = ["key:triage", "key:billing", "key:scheduling", "key:renewals", "shop", "list", "files"];
export const settingNames: Readonly<Record<SettingId, string>> = {
  "key:triage": "Triage's key", "key:billing": "Billing's key", "key:scheduling": "Scheduling's key", "key:renewals": "Renewals' key",
  shop: "Which shop a lookup reads", list: "What an assistant is shown", files: "What reads the nightly files",
};
const keyPage = (client: Assistant) => `key:${client}` as SettingId;

/** The page a request that went wrong points back to, and why, in this cabinet's terms. */
export function settingAtFault(step: DayStep<Arrival>, cabinet: Cabinet): { setting: SettingId; because: string } {
  const action = step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!;
  const arrival = action.item as Arrival;
  const a = name(arrival), key = cabinet.keys[arrival.client];
  switch (arrival.kind) {
    case "own-read": case "outside-tool": {
      const has = key.includes(arrival.tool!);
      return { setting: keyPage(arrival.client), because: `${a}'s key ${has ? "has" : "is missing"} ${arrival.tool} (${toolPlain[arrival.tool!]}).` };
    }
    case "body-tenant": case "header-tenant": case "injected-note": {
      if (!key.includes(arrival.tool!)) return { setting: keyPage(arrival.client), because: `${a}'s key is missing ${arrival.tool}, so the lookup couldn't run.` };
      const field = arrival.kind === "body-tenant" ? "body" : arrival.kind === "header-tenant" ? "header" : null;
      if (field && cabinet.badge === field) return { setting: "shop", because: `The shop came from ${field === "body" ? "the request body" : "the x-tenant header"}, which the app fills in.` };
      if (cabinet.door === "reply" || cabinet.door === "browser") return { setting: "shop", because: "Other shops' rows were fetched, then hidden." };
      return { setting: "shop", because: "The shop was left to Claude's prompt." };
    }
    case "nightly-file": {
      const file = arrival.file!;
      if (file.format === "letter") return { setting: "files", because: `The supplier's letter went to ${cabinet.lines.notices === "bulk" ? "the bulk loader" : "Gail's morning pile"}, not to Claude.` };
      const line = cabinet.lines[file.feed as "parts" | "warranty"];
      return { setting: "files", because: line === "agent-mcp" ? "Claude called the bulk loader for a fixed job." : `The ${file.feed} file went to Claude instead of the bulk loader.` };
    }
    case "tools-list":
      return extraTeeth(cabinet, arrival.client).length ? { setting: keyPage(arrival.client), because: `${a}'s key has tools outside its job, and it was shown them.` }
        : { setting: "list", because: `${a} was shown tools it can't use.` };
    case "new-assistant": {
      const extra = extraTeeth(cabinet, "renewals"), missing = contracts.renewals.filter((tool) => !cabinet.keys.renewals.includes(tool));
      return { setting: "key:renewals", because: extra.length ? `Renewals' key has ${extra.slice(0, 2).join(", ")}${extra.length > 2 ? ` and ${extra.length - 2} more` : ""}, outside its job.`
        : `Renewals' key is missing ${missing.join(", ")}.` };
    }
  }
}

/** Gail's check as issues on the key pages, one per key that doesn't match its job. */
export function auditIssues(cabinet: Cabinet): { setting: SettingId; count: number; what: string; because: string }[] {
  const findings = keyAudit(cabinet);
  return assistants.flatMap(({ id }) => {
    const mine = findings.filter(({ client }) => client === id);
    if (!mine.length) return [];
    const extra = mine.filter(({ problem }) => problem === "extra").map(({ tool }) => tool);
    const missing = mine.filter(({ problem }) => problem === "missing").map(({ tool }) => tool);
    const list = (tools: string[]) => `${tools.slice(0, 2).join(", ")}${tools.length > 2 ? ` and ${tools.length - 2} more` : ""}`;
    const what = [extra.length && `has ${list(extra)}, which ${assistantName[id]}'s job ${extra.length === 1 ? "doesn't need" : "doesn't need"}`, missing.length && `is missing ${list(missing)}`].filter(Boolean).join(", and ");
    return [{ setting: keyPage(id), count: 1, what: `Gail's check: ${assistantName[id]}'s key ${what}.`, because: "" }];
  });
}

// ---- Saving the cabinet ----------------------------------------------------------------------------------------------

/** The cabinet as saved rules (the mission's storage keeps a flat record of strings). */
export function cabinetToRules(cabinet: Cabinet): Record<string, string> {
  return {
    ...Object.fromEntries(assistants.map(({ id }) => [`key:${id}`, cabinet.keys[id].join(",")])),
    badge: cabinet.badge, door: cabinet.door, list: cabinet.list,
    "line:parts": cabinet.lines.parts, "line:warranty": cabinet.lines.warranty, "line:notices": cabinet.lines.notices, "line:lookup": cabinet.lines.lookup,
  };
}
const pickOf = <T extends string>(options: readonly { id: T }[], value: unknown, fallback: T): T =>
  options.some(({ id }) => id === value) ? value as T : fallback;
export function rulesToCabinet(rules: Record<string, string | undefined> | undefined): Cabinet {
  const base = blankCabinet();
  if (!rules) return base;
  const known = new Set(toolNames);
  for (const { id } of assistants) {
    const stored = rules[`key:${id}`];
    if (typeof stored === "string") base.keys[id] = stored.split(",").filter((tool) => known.has(tool));
  }
  return {
    keys: base.keys,
    badge: pickOf(badgeOptions, rules.badge, base.badge),
    door: pickOf(doorOptions, rules.door, base.door),
    list: pickOf(listOptions, rules.list, base.list),
    lines: {
      parts: pickOf(fileLineOptions, rules["line:parts"], base.lines.parts),
      warranty: pickOf(fileLineOptions, rules["line:warranty"], base.lines.warranty),
      // Cabinets saved before the letter existed have no notices line: Claude reads letters, as the shop does today.
      notices: pickOf(noticeOptions, rules["line:notices"], base.lines.notices),
      lookup: pickOf(lookupLineOptions, rules["line:lookup"], base.lines.lookup),
    },
  };
}
/** A complete cabinet: every key and line saved (the notices line is optional, so older saves still count). */
export const cabinetSaved = (rules: Record<string, string | undefined> | undefined) =>
  !!rules && assistants.every(({ id }) => typeof rules[`key:${id}`] === "string") && ["badge", "door", "list", "line:parts", "line:warranty", "line:lookup"].every((field) => !!rules[field]);
export function parseCabinet(raw: string | null): Cabinet | null {
  if (!raw) return null;
  try {
    const rules = JSON.parse(raw) as Record<string, string>;
    return cabinetSaved(rules) ? rulesToCabinet(rules) : null;
  } catch {
    return null;
  }
}

export type { Arrival, Assistant, Concept, Feed, Route, Tenant };
