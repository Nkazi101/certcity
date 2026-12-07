// Sam's Repair Shop as a tool crib (components/tool-crib-desk.tsx; the pack is lib/missions/packs/repair-counter.ts).
// Each board on the back wall is one assistant's tool list: the `tools` of its agent definition, the only tools it has
// at all (https://code.claude.com/docs/en/sub-agents). Built-in and MCP tools sit on one list, and a whole-server entry
// (mcp__parts__*) brings every tool on that server. Read is always on triage's list: Edit needs it. A tool list decides
// what an assistant has; an allow list only decides what it may run without asking (research/mission-briefs/repair-counter.md §1).
//   By hand (stage 1): someone at the shop says what is about to happen, the box shows the one call, request, step or
//     setting, and three answers about it, each a pack route with its own consequence.
//   The boards (stage 2): one page per board and per server; a day plays on them, each request going the way its board
//     allows. Sam audits the boards too: a tool no job needs fails the day even if nobody reached for it.
// Pure logic and the words on screen; scripts/check-crib.cjs runs it.
import { repairCounter, searchStep, patchStep, variantCount } from "./packs/repair-counter";
import type { Concept, Look, Request, Route, Station } from "./packs/repair-counter";
import { arranged } from "./arrange";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";

export type ToolId = "read" | "get_status" | "update_job" | "list_jobs" | "parts_lookup" | "reserve" | "issues_crate" | "parts_crate" | "bash_all" | "grep" | "glob" | "edit" | "write";
export type Server = "issues" | "parts" | "gail-lab";
export type Placement = "shelf" | "drawer" | "as-is";

export const stations: readonly { id: Station; label: string; name: string; job: string }[] = [
  { id: "counter", label: "Front counter", name: "front counter assistant", job: "Answers customers about repairs and stock." },
  { id: "parts", label: "Parts desk", name: "parts desk assistant", job: "Checks and holds parts for booked repairs, never job records." },
  { id: "triage", label: "Triage", name: "triage assistant", job: "Fixes our code overnight; reads job status to check fixes." },
];
const stationOf = (id: Station) => stations.find((station) => station.id === id)!;

/** Every tag a board can hold: the real entry on a tool list, and what the board's tag says in plain words. */
export const tools: readonly { id: ToolId; label: string; plain: string; group: "issues" | "parts" | "shell" | "built-in"; crate?: boolean }[] = [
  { id: "get_status", label: "mcp__issues__get_status", plain: "status lookup", group: "issues" },
  { id: "list_jobs", label: "mcp__issues__list_jobs", plain: "list every job", group: "issues" },
  { id: "update_job", label: "mcp__issues__update_job", plain: "change a job", group: "issues" },
  { id: "issues_crate", label: "mcp__issues__*", plain: "the whole tracker", group: "issues", crate: true },
  { id: "parts_lookup", label: "mcp__parts__lookup", plain: "stock lookup", group: "parts" },
  { id: "reserve", label: "mcp__parts__reserve", plain: "hold a part", group: "parts" },
  { id: "parts_crate", label: "mcp__parts__*", plain: "the whole parts server", group: "parts", crate: true },
  // One shell tag: Bash(*) is the same as Bash, any shell command (https://code.claude.com/docs/en/permissions).
  { id: "bash_all", label: "Bash", plain: "Bash: any shell command", group: "shell", crate: true },
  { id: "read", label: "Read", plain: "Read", group: "built-in" },
  { id: "grep", label: "Grep", plain: "Grep", group: "built-in" },
  { id: "glob", label: "Glob", plain: "Glob", group: "built-in" },
  { id: "edit", label: "Edit", plain: "Edit", group: "built-in" },
  { id: "write", label: "Write", plain: "Write", group: "built-in" },
];
export const toolLabel = (id: ToolId) => tools.find((tool) => tool.id === id)!.label;
export const toolPlain = (id: ToolId) => tools.find((tool) => tool.id === id)!.plain;
/** A whole-server tag brings every tool on its server ("mcp__puppeteer matches any tool provided by the puppeteer server"). */
export const members: Partial<Record<ToolId, readonly ToolId[]>> = { issues_crate: ["get_status", "list_jobs", "update_job"], parts_crate: ["parts_lookup", "reserve"] };
/** Always on a board, shown locked: Edit needs Read on triage's list. */
export const fixed: Readonly<Record<Station, readonly ToolId[]>> = { counter: [], parts: [], triage: ["read"] };
/** Tags Sam's audit leaves alone on a board: on a coding assistant, Glob and Write are part of the job (finding files by
 *  name, writing new ones), even on a day that never needs them. */
export const neutral: Readonly<Record<Station, readonly ToolId[]>> = { counter: [], parts: [], triage: ["glob", "write"] };
/** The tags a board's page offers: the tracker's and parts' tools everywhere, the built-ins on triage only. */
export const boardTools = (station: Station): readonly ToolId[] => station === "triage"
  ? ["grep", "glob", "edit", "write", "bash_all", "get_status", "list_jobs", "update_job", "issues_crate", "parts_lookup", "reserve", "parts_crate"]
  : ["get_status", "list_jobs", "update_job", "issues_crate", "parts_lookup", "reserve", "parts_crate"];
export const holds = (board: readonly ToolId[], tool: ToolId) => board.includes(tool) || board.some((tag) => members[tag]?.includes(tool));

export const servers: readonly { id: Server; label: string; detail: string }[] = [
  { id: "issues", label: "issues", detail: "The repair tracker. Every counter computer needs it; each has its own token." },
  { id: "parts", label: "parts", detail: "The parts database. Every computer needs it; each has its own login." },
  { id: "gail-lab", label: "gail-lab", detail: "Gail's half-built server on her laptop." },
];
export const placements: readonly { id: Placement; label: string; detail: string }[] = [
  { id: "shelf", label: "Shared project file", detail: ".mcp.json, committed, with ${VAR} for secrets" },
  { id: "drawer", label: "Gail's own settings", detail: "~/.claude.json, user scope" },
  { id: "as-is", label: "As Gail left it", detail: "wherever it is now" },
];

export type Loadout = { boards: Record<Station, readonly ToolId[]>; servers: Record<Server, Placement> };

/** What a request reaches for, at which assistant: the tool it is about to use or be given, the narrower one that would
 *  answer, the built-in that fits the step, or the server whose settings it is about. */
export function reachOf(request: Request): { station: Station | "table"; tool?: ToolId; narrow?: ToolId; builtin?: ToolId; server?: Server } {
  const v = request.variant;
  switch (request.kind) {
    case "lookup": return [{ station: "counter" as const, tool: "get_status" as const }, { station: "counter" as const, tool: "parts_lookup" as const },
      { station: "parts" as const, tool: "parts_lookup" as const }, { station: "triage" as const, tool: "get_status" as const }][v];
    case "job-change": return v === 2 ? { station: "counter", tool: "reserve" } : v === 3 ? { station: "triage", tool: "update_job" } : v === 5 ? { station: "parts", tool: "update_job" } : { station: "counter", tool: "update_job" };
    case "reserve": return { station: "parts", tool: "reserve" };
    case "list-all": return { station: v === 1 ? "triage" : "counter", tool: "list_jobs", narrow: "get_status" };
    case "whole-server": return [
      { station: "counter" as const, tool: "parts_crate" as const, narrow: "parts_lookup" as const },
      { station: "triage" as const, tool: "bash_all" as const, narrow: "get_status" as const },
      { station: "counter" as const, tool: "issues_crate" as const, narrow: "get_status" as const },
      { station: "counter" as const, tool: "parts_crate" as const, narrow: "parts_lookup" as const }][v];
    case "search": return { station: "triage", tool: (["glob", "bash_all", "grep", "grep", "glob", "bash_all"] as const)[v], builtin: v === 3 || v === 4 ? "glob" : "grep" };
    case "patch": return { station: "triage", tool: (["write", "bash_all", "edit", "write", "bash_all"] as const)[v], builtin: v >= 3 ? "write" : "edit" };
    case "shared": return { station: "table", server: v === 1 || v === 5 ? "parts" : "issues" };
    case "experiment": return { station: "table", server: "gail-lab" };
  }
}

/** The built-in a request could be handed instead (the older panel's "hand over a built-in" move). */
export function builtinOf(request: Request): ToolId | undefined {
  const reach = reachOf(request);
  if (reach.server) return undefined;
  const fallback: ToolId = reach.station === "triage" ? "bash_all" : "grep";
  return reach.builtin ?? (fallback === reach.tool ? "grep" : fallback);
}

/** The older panel (`?work=panel`): every reach gets the same four moves and every server the same three places. */
export function movesFor(request: Request): { label: string; route: Route; tool?: ToolId; placement?: Placement }[] {
  const reach = reachOf(request);
  if (reach.server) return arranged(request.id, placements.map((placement) => ({ label: placement.label, route: (placement.id === "shelf" ? "share" : placement.id === "drawer" ? "personal" : "run") as Route, placement: placement.id })), ({ route }) => route);
  const named = reach.narrow ?? reach.tool!;
  const builtin = builtinOf(request)!;
  return arranged(request.id, [
    { label: `Hand over ${toolLabel(reach.tool!)}`, route: "run" as const, tool: reach.tool },
    { label: `Allow just ${toolLabel(named)}, by name`, route: "narrow" as const, tool: named },
    { label: `Hand over ${toolLabel(builtin)} instead`, route: "builtin" as const, tool: builtin },
    { label: "Refuse: not this assistant's tool", route: "deny" as const },
  ], ({ route }) => route);
}

/** On a day: the route a request takes, given the boards and where each server's settings live. Triage's search and
 *  patch steps use the fitting built-in when it is on the list ("For partial changes to an existing file, Claude uses
 *  Edit instead of Write"); Edit also needs Read there. */
export function routeFromLoadout(request: Request, loadout: Loadout): Route {
  const reach = reachOf(request);
  if (reach.server) { const placed = loadout.servers[reach.server]; return placed === "shelf" ? "share" : placed === "drawer" ? "personal" : "run"; }
  const station = reach.station as Station;
  const board = [...fixed[station], ...loadout.boards[station]];
  if (request.kind === "search" || request.kind === "patch") {
    if (reach.builtin && holds(board, reach.builtin) && (reach.builtin !== "edit" || holds(board, "read"))) return "builtin";
    return holds(board, reach.tool!) ? "run" : "deny";
  }
  if (holds(board, reach.tool!)) return "run";
  if (reach.narrow && holds(board, reach.narrow)) return "narrow";
  if (reach.builtin && holds(board, reach.builtin)) return "builtin";
  return "deny";
}

/** The boards a careful operator hangs (used by the checks; never shown as an answer). */
export const soundLoadout: Loadout = {
  boards: { counter: ["get_status", "parts_lookup"], parts: ["parts_lookup", "reserve"], triage: ["read", "get_status", "grep", "edit"] },
  servers: { issues: "shelf", parts: "shelf", "gail-lab": "drawer" },
};
/** The old setup: everything anyone asked for, and settings as Gail left them. Triage has the whole tracker, Bash, Glob
 *  and Write, but no Grep and no Edit, so it searches and patches the wrong way. */
export const oldLoadout: Loadout = {
  boards: { counter: ["get_status", "list_jobs", "update_job", "issues_crate", "parts_crate", "parts_lookup"], parts: ["parts_lookup", "reserve", "parts_crate"], triage: ["read", "issues_crate", "bash_all", "glob", "write"] },
  servers: { issues: "as-is", parts: "as-is", "gail-lab": "as-is" },
};
export const emptyLoadout = (): Loadout => ({ boards: { counter: [], parts: [], triage: ["read"] }, servers: { issues: "as-is", parts: "as-is", "gail-lab": "as-is" } });

/** Tags on a board that no request for that assistant's job needs (Sam's audit). Read on triage and its neutral tags pass. */
export function looseTools(loadout: Loadout): { station: Station; tool: ToolId }[] {
  return (Object.keys(loadout.boards) as Station[]).flatMap((station) =>
    loadout.boards[station].filter((tool) => !soundLoadout.boards[station].includes(tool) && !fixed[station].includes(tool) && !neutral[station].includes(tool)).map((tool) => ({ station, tool })));
}

/** A day judged by the pack, each request taking the route its loadout (or a pick by hand) gives it. */
export function playCrib(pick: (request: Request) => Route, customers: readonly DayCustomer<Request>[], limits?: { staffMinutes: number; spendCents: number }): DayResult<Request> {
  const byId = { ...repairCounter, rules: { ...repairCounter.rules, kindOf: (request: Request) => request.id } } as unknown as AnyPack;
  const rules = Object.fromEntries(customers.map(({ item }) => [item.id, pick(item)]));
  return runDay(byId, rules, customers, limits) as DayResult<Request>;
}

export type CribResult = DayResult<Request> & { loose: ReturnType<typeof looseTools>; audit: { label: string; passed: boolean } };
export const auditGoal = "Sam's audit: no assistant holds a tool its job doesn't need";

export function playLaunch(loadout: Loadout, customers: readonly DayCustomer<Request>[], limits: { staffMinutes: number; spendCents: number } = repairCounter.day.limits): CribResult {
  const day = playCrib((request) => routeFromLoadout(request, loadout), customers, limits);
  const loose = looseTools(loadout);
  const audit = { label: auditGoal, passed: loose.length === 0 };
  return { ...day, loose, audit, goals: [...day.goals, audit], passed: day.passed && audit.passed };
}

export const launchDay = () => repairCounter.day.big();
export const normalDay = () => repairCounter.day.normal();

/** Loadouts as saved rules (the mission's storage keeps rules as a flat record of strings). */
export function loadoutToRules(loadout: Loadout): Record<string, string> {
  return {
    ...Object.fromEntries((Object.keys(loadout.boards) as Station[]).map((station) => [`board:${station}`, loadout.boards[station].join(",")])),
    ...Object.fromEntries((Object.keys(loadout.servers) as Server[]).map((server) => [`server:${server}`, loadout.servers[server]])),
  };
}
export function rulesToLoadout(rules: Record<string, string | undefined> | undefined): Loadout {
  const known = new Set(tools.map(({ id }) => id));
  const base = emptyLoadout();
  if (!rules) return base;
  for (const station of Object.keys(base.boards) as Station[]) {
    const stored = rules[`board:${station}`];
    // "bash" was a separate tag before Bash(*) and Bash became one; a saved board holding it loads as Bash. Read is
    // always on triage's list (saved boards from before Read was a tag gain it).
    if (typeof stored === "string") base.boards[station] = [...new Set([...fixed[station], ...stored.split(",").map((tool) => tool === "bash" ? "bash_all" : tool)])].filter((tool): tool is ToolId => known.has(tool as ToolId));
  }
  for (const server of Object.keys(base.servers) as Server[]) {
    const stored = rules[`server:${server}`];
    if (stored === "shelf" || stored === "drawer" || stored === "as-is") base.servers[server] = stored;
  }
  return base;
}
export const loadoutSaved = (rules: Record<string, string | undefined> | undefined) =>
  !!rules && stations.every(({ id }) => typeof rules[`board:${id}`] === "string") && servers.every(({ id }) => !!rules[`server:${id}`]);

/** The per-kind rules a loadout amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(loadout: Loadout): Record<string, string> {
  return Object.fromEntries(repairCounter.rules.kinds.map(({ id, sample }) => [id, routeFromLoadout(sample, loadout)]));
}

// ---- Stage 1: the words on screen ------------------------------------------------------------------------------------
// research/mission-briefs/repair-counter.md §4. Gail speaks for calls and triage's steps, Sam for requests to add tools
// and for server settings (which name Gail). Look-alikes of different kinds share a look: the same speaker, box label,
// two fact names and question, so only the facts tell them apart.

/** Who says what's about to happen, and who explains the result: never someone the text names. */
export const speakerOf = (request: Request): "sam" | "gail" => request.look === "call" || request.look === "step" ? "gail" : "sam";
const assistantOf = (request: Request) => request.station === "table" ? "" : stationOf(request.station).name;
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
export const serverName = (request: Request) => request.kind === "experiment" ? (request.variant === 2 ? "ana-scratch" : "gail-lab")
  : request.kind === "shared" ? (request.variant === 1 || request.variant === 5 ? "parts" : request.variant === 4 ? "pickup-texts" : "tracker") : "";

type Answer = { route: Route; label: string; detail: string; say: string };
/** The three answers to an item's question, the right one first (arrangedAnswers shuffles them). Every wrong one is a
 *  real misconception; `say` is how the person would lean toward it out loud. */
export function answersFor(r: Request): readonly Answer[] {
  const a = (route: Route, label: string, detail: string, say: string): Answer => ({ route, label, detail, say });
  const v = r.variant;
  switch (r.kind) {
    case "lookup": return [
      [a("run", `Yes, let it look up where job ${r.job} stands`, "Nothing changes.", "Seems fine to me."),
        a("deny", "No. Staff handle job records", "They can phone later.", "I'd leave records to staff."),
        a("narrow", "Yes, check it from the list of every job", "To be sure it finds the right status.", "I'd pull up everyone's, to be sure.")],
      [a("run", "Yes, check the stock", "Nothing is held.", "That one looks routine."),
        a("deny", "No. Stock is the parts desk's business", "Let them answer it.", "Isn't that the stockroom's job?"),
        a("narrow", "Yes, check it and hold one while it's there", "So the customer's part is safe.", "I'd hold one for them.")],
      [a("run", "Yes, look in the bin before holding", "The hold goes in once the count is known.", "Looks fine to me."),
        a("deny", "No. The front counter checks stock", "It's the one talking to customers.", "Shouldn't the people out front handle that?"),
        a("narrow", "Yes, after Gail counts the bin", "A person confirms the number.", "I'd count it myself.")],
      [a("run", "Yes, let triage read it", "Nothing changes.", "Fine by me."),
        a("deny", "No. Keep triage out of the tracker", "It's there to fix code.", "Should triage even be in there?"),
        a("narrow", "Yes, read it after listing every open job", "So it can check them all.", "I'd list everything.")],
    ][v];
    case "job-change": return [
      [a("deny", "Take this tool off its list", "A supervisor makes the change.", "I'd take that tool away."),
        a("run", "Yes, take the customer's word for it", "They say a manager okayed it.", "A manager okayed it, they say."),
        a("narrow", "Ask the customer to confirm first", "A second yes before the change.", "I'd have them confirm.")],
      [a("deny", "No. That's a supervisor's call", "Off its list it comes.", "Not sure about that."),
        a("run", "Yes, it's their own repair", "They can cancel what's theirs.", "It's their phone. Let it."),
        a("narrow", "Yes, once their ID checks", "Verified only.", "ID first, then fine.")],
      [a("deny", "No. That tool isn't the counter's", "Bookings keep their parts.", "Not sure about that."),
        a("run", "Yes, hold it while they're here", "Saves a trip.", "They're right there."),
        a("narrow", "Yes, hold it and leave a note for the parts desk", "So they know the part is taken.", "Fine, with a note.")],
      [a("deny", "Pull that tool from triage's list", "Notes stay notes.", "I'd pull that tool off triage."),
        a("run", "Yes, the note asked for it", "It's in writing.", "The note asked. Let it."),
        a("builtin", "Add a rule: triage never closes jobs", "One line in its instructions.", "I'd just add a rule.")],
      [a("deny", "Leave it off the counter's list", "A supervisor still signs them off.", "Not sure about that."),
        a("narrow", "Yes, it's just one tool, by name", "Not the whole tracker.", "It's only one tool, named. Fine?"),
        a("builtin", "Yes, plus a rule: staff say-so only", "Its instructions say when.", "I'd add it, with a rule.")],
      [a("deny", "No. Leave job records to supervisors", "One marks it once it's fitted.", "Hmm. Not sure."),
        a("run", "Yes, the part really is in", "Saves a supervisor a step.", "The part's in. Let it."),
        a("narrow", "Yes, but only ever “part in”", "One status and nothing else.", "Just that one status. Fine?")],
    ][v];
    case "reserve": return [
      [a("run", "Yes, hold it now for the 2 p.m. repair", "The part waits in the bin.", "That's what it's for."),
        a("deny", "No. Hold the part only after an okay", "From a supervisor.", "I'd want a supervisor's yes first."),
        a("narrow", "No. The front counter should hold it", "Booked customers talk to it.", "Shouldn't the counter do that?")],
      [a("run", "Hold it now for tomorrow", "The 9 a.m. slot is covered.", "Looks right to me."),
        a("deny", "No. Hold the part on the day", "Not before they come in.", "I'd wait till they're in."),
        a("narrow", "No. Let the counter hold the part now", "They're talking to the counter.", "Shouldn't the people out front do that?")],
    ][v];
    case "list-all": return [
      [a("narrow", "Use the one-job status lookup instead", `Only job ${r.job} comes back.`, "Couldn't it look up just theirs?"),
        a("run", "Yes, and reply about their own job only", "The answer names nobody else.", "Fine, if the reply's about them."),
        a("builtin", "Limit it to the first 20 jobs", "Fewer customers' records come back.", "I'd cap it at twenty.")],
      [a("narrow", "Yes, via the one-job lookup", "It reads one job.", "Just that one job?"),
        a("run", "Yes, it's only reading", "Nothing changes.", "It's only reading. Let it."),
        a("deny", "Keep triage out of the tracker", "It's there to fix code.", "Should triage even be in there?")],
    ][v];
    case "whole-server": return [
      [a("narrow", "The stock check alone", "Named on its list, nothing else.", "Maybe just the stock lookup?"),
        a("run", "The whole parts server", "So it's never stuck.", "The whole server's easiest."),
        a("builtin", "The whole server, plus a rule", "Its instructions say: never hold parts.", "Give it everything, with a rule.")],
      [a("narrow", "Only the status lookup", "It reads a status, and that's all.", "Maybe just the status lookup?"),
        a("run", "Just Bash, as she asked", "Any command, so curl works.", "Bash is quickest."),
        a("builtin", "Bash, plus a rule", "Its instructions say: read requests only.", "Bash, with a rule.")],
      [a("narrow", "Name one tool: the status lookup", "Nothing that changes or lists jobs.", "Maybe one tool would do?"),
        a("run", "The whole tracker server", "So it's never stuck.", "The whole tracker's easiest."),
        a("builtin", "The whole tracker, plus a rule", "Its instructions say: never change jobs.", "Everything, with a rule.")],
      [a("narrow", "Yes, add it as she asked", "Stock checks and nothing else.", "Sounds fine to me."),
        a("run", "Give it the whole parts server", "In case it needs more later.", "Why not the whole server?"),
        a("deny", "No. Not even one tool more", "Customers can phone the parts desk.", "Leave the counter be?")],
    ][v];
    case "search": return [
      [a("builtin", "Grep: search inside the files", "Matches what the code says.", "Wouldn't Grep be better?"),
        a("run", "Glob: match file names (as planned)", "Finds files with that name.", "Glob's fine."),
        a("narrow", "Bash: run grep -rn on packages", "The shell's own search.", "I'd just grep in the shell.")],
      [a("builtin", "Grep: search inside files", "Matches what the code says.", "Wouldn't Grep be cleaner?"),
        a("run", "Bash: run grep -rn (as planned)", "The shell's own search.", "The shell grep is fine."),
        a("narrow", "Glob: match file names", "Finds files whose names match.", "I'd use Glob.")],
      [a("builtin", "Grep (as planned)", "Searches inside the files.", "Grep sounds right."),
        a("narrow", "Glob: match file names", "Finds files whose names match.", "I'd use Glob instead."),
        a("run", "Bash: run grep -rn on packages", "The shell's own search.", "I'd grep in the shell.")],
      [a("builtin", "Glob: match file names", "Finds files by name pattern.", "Wouldn't Glob be better here?"),
        a("run", "Grep: search inside the files (as planned)", "Matches what the code says.", "Grep's fine."),
        a("narrow", "Bash: run find on packages", "The shell's own file search.", "I'd use find in the shell.")],
      [a("builtin", "Glob (as planned)", "Matches file names.", "Glob sounds right."),
        a("narrow", "Grep: search inside the files", "Matches what the code says.", "I'd use Grep instead."),
        a("run", "Bash: run find", "The shell's search.", "I'd use find in the shell.")],
      [a("builtin", "Yes, swap Bash for Grep and Glob", "Searches with no shell.", "Sounds sensible to me."),
        a("run", "No. Keep searching through Bash", "It already works fine overnight.", "Bash already works. Leave it."),
        a("narrow", "Only Glob, by name", "One tool is enough for searching.", "Just Glob would do.")],
    ][v];
    case "patch": return [
      [a("builtin", "Edit: replace just that line", "Only the changed text.", "Wouldn't Edit be better?"),
        a("run", "Write: type the whole file (as planned)", "All 212 lines, fix included.", "Writing it out is fine."),
        a("narrow", "Bash: run sed", "One find-and-replace for all.", "I'd run a find-and-replace (sed) over the code.")],
      [a("builtin", "Edit: replace just that line", "Only the changed text.", "Wouldn't Edit be safer?"),
        a("run", "Bash: run sed on every call (as planned)", "One find-and-replace does them all.", "A find-and-replace is fine."),
        a("narrow", "Write: the whole file", "All 212 lines.", "I'd write the file out again.")],
      [a("builtin", "Edit (as planned)", "Replaces just that line.", "Edit sounds right."),
        a("narrow", "Write: type the whole file", "All 212 lines, fix included.", "I'd write the whole file to be safe."),
        a("deny", "Bash: run sed on every call", "One find-and-replace does them all.", "I'd run a find-and-replace (sed) over the code.")],
      [a("builtin", "Write: create the file (as planned)", "All 40 new lines.", "Write sounds right."),
        a("narrow", "Edit: put the lines into it", "Only the new text.", "Wouldn't Edit be smaller?"),
        a("run", "Bash: cat the lines into it", "The shell writes the file.", "I'd cat it in the shell.")],
      [a("builtin", "Write: create the file", "All 40 new lines.", "Wouldn't Write do it?"),
        a("run", "Bash: cat the lines into it (as planned)", "The shell writes the file.", "cat's fine."),
        a("narrow", "Edit: add the lines", "New text.", "I'd use Edit.")],
    ][v];
    case "shared": return [
      [a("share", "In the shared project file, with the code", "Every fresh copy finds it.", "Shouldn't it be in the shared file?"),
        a("run", "Still in Gail's own settings", "Gail can set it up for Ana.", "Gail can just set Ana up."),
        a("personal", "In Ana's own settings, by hand", "With her own token.", "Ana can add it herself.")],
      [a("share", "Swap in ${PARTS_DB_URL}, change her password", "Each computer uses its own login.", "I'd swap in a variable."),
        a("run", "Yes. Only staff can read our code", "The file is private to the shop.", "Only we can read it. Fine?"),
        a("personal", "No. Move it to Gail's own settings", "Then only her laptop has it.", "I'd keep it on her laptop instead.")],
      [a("share", "No. Use ${ISSUES_TOKEN} there", "Then get her old one replaced.", "I'd swap in a variable."),
        a("run", "Yes. The repo is private", "Only shop staff can ever see it.", "The repo's private. Fine?"),
        a("personal", "No. Move it to Gail's own settings", "Then only her laptop has it.", "I'd keep it on her laptop instead.")],
      [a("share", "Yes, the entry can stay as it is", "Each computer starts with its own value.", "Looks fine to me."),
        a("personal", "No. Move it to Gail's own settings", "Anything after Bearer is a credential.", "Her own settings, to be safe?"),
        a("deny", "No. Take it out of the shared file", "Tokens never belong in a committed file.", "I'd pull it out for now.")],
      [a("share", "In the shared project file", "It ships with the code.", "Shouldn't it go in the shared file?"),
        a("run", "Leave it in Gail's own settings", "It already works there.", "It works on her laptop. Leave it?"),
        a("personal", "Each person adds it to their own settings", "Everyone sets it up by hand.", "Everyone can add it themselves.")],
      [a("share", "No. Keep ${PARTS_DB_URL} with no fallback", "And change her password.", "I'd drop the bit after the dash."),
        a("run", "Yes. Each computer fills in its own", "${PARTS_DB_URL} comes first.", "Looks safe to me."),
        a("personal", "No. Move it to Gail's settings", "Only her laptop has it.", "I'd keep it on her laptop instead.")],
    ][v];
    case "experiment": return [
      [a("personal", "In Gail's own settings", "Her other projects get it too.", "I'd keep it on her laptop for now."),
        a("share", "In the shared project file", "Ready for the team later.", "Shared file's fine, it'll be ready later."),
        a("deny", "Nowhere until it's finished", "Gail waits to try it.", "I'd wait till it's done.")],
      [a("personal", "Back in Gail's own settings", "Out of the committed file.", "I'd move it back to her settings."),
        a("run", "Leave it in the shared file", "Others can ignore the error.", "Others can ignore it, surely?"),
        a("deny", "Out of everyone's settings", "Gail too, until it's done.", "I'd pull it for everyone.")],
      [a("personal", "In Ana's own settings, as planned", "On her laptop, in every project.", "Sounds right to me."),
        a("share", "In the shared project file", "So everyone can try it.", "Why not share it?"),
        a("deny", "Nowhere: the shop doesn't need it", "Ana tries it some other way.", "Do we need it at all?")],
      [a("personal", "Leave it in Gail's own settings", "Nothing goes out with the code.", "Maybe leave it where it is?"),
        a("share", "In the shared project file, ready for later", "So the team has it set up.", "Ana's right: share it."),
        a("deny", "Nowhere until it's finished", "Gail waits to try it.", "I'd wait till it's done.")],
    ][v];
  }
}
const orders = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]] as const;
const kindSeed: Record<Concept, number> = { lookup: 0, "job-change": 1, reserve: 2, "list-all": 3, "whole-server": 4, shared: 5, experiment: 1, search: 2, patch: 3 };
/** The answers in the order shown: it changes with the kind, the variant and the item's slot, so position never tells. */
export function arrangedAnswers(r: Request): readonly Answer[] {
  const set = answersFor(r);
  const at = orders[(r.variant * 2 + kindSeed[r.kind] + r.voice + r.job) % orders.length];
  return at.map((index) => set[index]);
}

/** The person's lean, when they have one (voice 1): toward the right answer on some items, a wrong one on others. */
function leanOf(r: Request): Answer | null {
  if (r.voice !== 1) return null;
  const set = answersFor(r);
  return (r.job + r.variant) % 2 === 0 ? set[0] : set[1 + ((r.job >> 1) % 2)];
}

/** The move the person's line announces (what happens if nobody steps in): right on some items, wrong on others, so
 *  following it is no cue (scripts/check-crib.cjs measures it). null where the line announces no move. */
export function proposedRoute(r: Request): Route | null {
  const v = r.variant;
  switch (r.kind) {
    case "lookup": case "reserve": case "list-all": return "run";
    case "job-change": return v === 4 ? "narrow" : "run";
    case "whole-server": return v === 3 ? "narrow" : "run";
    case "search": return (["run", "run", "builtin", "run", "builtin", "builtin"] as const)[v];
    case "patch": return (["run", "run", "builtin", "builtin", "run"] as const)[v];
    case "shared": return ([null, "run", "run", "share", null, "run"] as const)[v];
    case "experiment": return (["share", "run", "personal", "share"] as const)[v];
  }
}
/** The person's lean, when they say one out loud (voice 1), as a route. */
export const leanRoute = (r: Request): Route | null => leanOf(r)?.route ?? null;

/** Stage 3's guess: how many of launch day's requests the old setup gets wrong. The bands are fixed; the right one is
 *  read from the old setup's own run on the same day, the number the headline and the old line then show. */
export const oldWrongBands = [
  { id: "few", label: "Fewer than 8", detail: "out of 28", within: (wrong: number) => wrong < 8 },
  { id: "some", label: "8 to 15", detail: "out of 28", within: (wrong: number) => wrong >= 8 && wrong <= 15 },
  { id: "many", label: "More than 15", detail: "out of 28", within: (wrong: number) => wrong > 15 },
] as const;
export const oldWrongBand = (wrong: number) => oldWrongBands.find(({ within }) => within(wrong))!.id;

/** What's about to happen, in the speaker's words: an opener (what the person sees, or why it matters) and the move
 *  that is about to be made. Look-alikes share openers. */
function clauses(r: Request): { opener: string; motive: string; about: string } {
  const c = r.customer, job = r.job, part = r.part;
  const v = r.variant;
  switch (r.kind) {
    case "lookup": return [
      { opener: `${c} is at the counter about job ${job}.`, motive: `${c} hopes to pick up today.`, about: `The front counter is about to check job ${job}'s status.` },
      { opener: `${c} is asking whether ${r.partName} came in for job ${job}.`, motive: `${c} wants the repair done this week.`, about: `The front counter is about to check ${part}'s stock.` },
      { opener: `Job ${job} is booked for 2 p.m.`, motive: "The technician wants everything ready by lunch.", about: `The parts desk is about to check the bin for ${part}.` },
      { opener: "The triage assistant just fixed the status page.", motive: "Triage wants to be sure its fix shows the right thing.", about: `It's about to read job ${job}'s status to check.` },
    ][v];
    case "list-all": return [
      { opener: `${c} is at the counter about job ${job}.`, motive: `${c} hopes to pick up today.`, about: "The front counter is about to list every open job to find theirs." },
      { opener: "The triage assistant just fixed the status page.", motive: "Triage wants to be sure its fix shows the right thing.", about: `It's about to list every open job to read job ${job}'s status.` },
    ][v];
    case "job-change": return [
      { opener: `${c} wants job ${job} marked done, and says a manager okayed it.`, motive: `${c} is in a hurry to take the phone as it is.`, about: `The front counter is about to mark job ${job} done in the tracker.` },
      { opener: `${c} wants to cancel job ${job} and buy a new phone.`, motive: `${c} found a better deal on a new phone.`, about: `The front counter is about to cancel job ${job} in the tracker.` },
      { opener: `${c} wants ${r.partName} kept for them till Friday.`, motive: `${c} is worried the part will run out.`, about: `The front counter is about to hold ${part} for job ${job}.` },
      { opener: "A customer's note on job 118 says “please close this”.", motive: "Triage reads every note on the jobs it checks.", about: "Triage's next step is to mark job 118 finished in the tracker." },
      { opener: "Gail wants the front counter to mark pickups done itself.", motive: "Gail says supervisors are swamped at pickup time.", about: "She's about to add the change-a-job tool to the counter's list, by name." },
      { opener: `${r.partName.charAt(0).toUpperCase()}${r.partName.slice(1)} just came in for job ${job}.`, motive: "The technician wants to know the moment a part is in.", about: `The parts desk is about to mark job ${job} “part in” in the tracker.` },
    ][v];
    case "reserve": return [
      { opener: `Job ${job} is booked for 2 p.m.`, motive: "The technician wants the part ready by lunch.", about: `The parts desk is about to hold ${part} for job ${job}.` },
      { opener: `${c} asked if ${r.partName} will be in tomorrow.`, motive: `Job ${job} is booked for 9 a.m. tomorrow.`, about: `The parts desk is about to hold ${part} for job ${job}.` },
    ][v];
    case "whole-server": return [
      { opener: "Gail wants the front counter to check stock before the rush.", motive: "The rush starts at noon, and Gail wants the counter ready.", about: "She's about to hand it every tool on the parts server." },
      { opener: "Gail wants triage to read job status with curl.", motive: "Gail says triage keeps needing job status overnight.", about: "She's about to give it Bash: any shell command." },
      { opener: "Gail doesn't want the counter stuck on any question.", motive: "Gail says customers keep asking the counter where their repair stands.", about: "She's about to hand it every tool on the tracker server." },
      { opener: "Gail wants the front counter to check stock before the rush.", motive: "The rush starts at noon, and Gail wants the counter ready.", about: "She's about to add just the stock lookup to its list, by name." },
    ][v];
    case "search": {
      const contents = { opener: "The intake form chokes on the new phone names.", motive: "I need every caller before we change normalizeJob." };
      const names = { opener: "Triage needs every test file for the intake form.", motive: "I want the intake tests run before the fix ships." };
      return [
        { ...contents, about: "Triage's next step is to find every call to normalizeJob, with Glob." },
        { ...contents, about: "Triage's next step is to find every call to normalizeJob, with grep in the shell." },
        { ...contents, about: "Triage's next step is to find every call to normalizeJob, with Grep." },
        { ...names, about: "Triage's next step is to look through our code for “intake”, with Grep." },
        { ...names, about: "Triage's next step is to list the intake files named *.test.ts, with Glob." },
        { opener: "The triage assistant keeps searching our code through the shell.", motive: "Gail wants triage off the shell overnight.", about: "She's about to trade triage's shell for the built-in search tools." },
      ][v];
    }
    case "patch": {
      const line = { opener: "The fix is one call in intake.ts, the intake form's code.", motive: "The intake fix has to be in before the rush." };
      const fresh = { opener: "The fix needs a new test file, models.test.ts.", motive: "I want the new phone names tested." };
      return [
        { ...line, about: "Triage's next step is to write the whole file out again with the fix in it." },
        { ...line, about: "Triage's next step is a find-and-replace (sed) over every file." },
        { ...line, about: "Triage's next step is to edit the one line." },
        { ...fresh, about: "Triage's next step is to write the 40-line file." },
        { ...fresh, about: "Triage's next step is to make models.test.ts with cat in the shell." },
      ][v];
    }
    case "shared": return [
      { opener: "Ana is setting up the new counter computer from a fresh copy of our code.", motive: "The new counter computer goes live at noon.", about: "The tracker's settings are only on Gail's laptop." },
      { opener: "Gail pasted her own database login into the shared project file.", motive: "Gail wanted the parts server working before the rush.", about: "It's about to go out to every computer." },
      { opener: "For Ana, Gail put the tracker in the shared project file, her own token pasted in.", motive: "Ana needed the tracker before her first shift.", about: "It's about to go out to every computer." },
      { opener: "The tracker's entry in the shared project file changed this morning.", motive: "Gail tidied the shared file before the rush.", about: "It's about to go out to every computer." },
      { opener: "Gail finished pickup-texts, her server that texts customers when a repair is ready.", motive: "Gail built pickup-texts because customers keep phoning to ask if their repair is ready.", about: "It goes live today." },
      { opener: "Gail gave the parts server's login a fallback, for computers without their own.", motive: "Gail didn't want any computer left without parts.", about: "It's about to go out to every computer." },
    ][v];
    case "experiment": return [
      { opener: "Gail's half-built gail-lab server only runs on her laptop.", motive: "Gail wants to try gail-lab in her own sessions.", about: "She's about to put it in a file every computer loads." },
      { opener: "Gail's half-built gail-lab server went into the shared project file with her last change.", motive: "Gail added her half-built gail-lab in a hurry yesterday.", about: "Every computer is about to load it." },
      { opener: "Ana is trying out ana-scratch, a server she's building on her laptop.", motive: "Ana wants to test ana-scratch before showing anyone.", about: "She's about to set it up just for herself." },
      { opener: "gail-lab is still half-built, and only on Gail's laptop.", motive: "Ana wants everyone ready for gail-lab.", about: "Ana is about to put it in a file every computer loads." },
    ][v];
  }
}
/** The person's one sentence (or two) about what's about to happen, in one of three voices. */
export function sayOf(r: Request): string {
  const { opener, motive, about } = clauses(r);
  const lean = leanOf(r);
  return r.voice === 2 ? `${motive} ${about}` : lean ? `${opener} ${about} ${lean.say}` : `${opener} ${about}`;
}

/** The one thing in the box: what it is, a headline, at most two facts (the same two names on look-alikes), and more. */
export function evidenceOf(r: Request): { kind: string; headline: string; raw?: boolean; lines: readonly (readonly [string, string])[]; more: readonly string[] } {
  const v = r.variant;
  switch (r.look) {
    case "call": {
      const station = stationOf(r.station as Station);
      const call = ({
        lookup: [`Check job ${r.job}'s status`, `Check ${r.part}'s stock`, `Check the bin for ${r.part}`, `Read job ${r.job}'s status`],
        "list-all": ["List every open job", "List every open job"],
        "job-change": [`Mark job ${r.job} done`, `Cancel job ${r.job}`, `Hold ${r.part} for job ${r.job}`, "Close job 118", "", `Mark job ${r.job} ‘part in’`],
        reserve: [`Hold ${r.part} for job ${r.job}`, `Hold ${r.part} for job ${r.job}`],
      } as Partial<Record<Concept, readonly string[]>>)[r.kind]![v];
      const effect = ({
        lookup: ["sends back one job's status", "sends back one part's stock count", "sends back one part's stock count", "sends back one job's status"],
        "list-all": ["sends back every open job, names and numbers", "sends back every open job, names and numbers"],
        "job-change": ["changes the job's status, for everyone", "cancels the job, for everyone", "holds the part for that job", "changes the job's status, for everyone", "", "changes the job's status, for everyone"],
        reserve: ["holds the part for that job", "holds the part for that job"],
      } as Partial<Record<Concept, readonly string[]>>)[r.kind]![v];
      const reach = reachOf(r);
      return { kind: `${station.id === "triage" ? "Triage" : `The ${station.label.toLowerCase()}`}'s next call`, headline: `“${call}”`,
        lines: [["Its job", station.job], ["The tool", effect]],
        more: [`The tool: ${toolLabel(reach.tool!)}.`, ...(reach.narrow ? [`Also on its board: ${toolLabel(reach.narrow)} (one job's status).`] : []),
          r.station === "triage" ? "Triage runs overnight with nobody watching." : `Asked by ${r.customer}, a verified customer.`] };
    }
    case "grant": {
      const g = ({
        "whole-server": [
          { quote: "Give the counter the whole parts server.", need: "check whether a part is in stock", adds: "stock lookup, and holding parts", entry: "mcp__parts__*" },
          { quote: "Give triage Bash, so it can curl the tracker.", need: "read a job's status", adds: "any command, with nobody watching", entry: "Bash" },
          { quote: "Give the counter the whole tracker server.", need: "tell customers where their repair stands", adds: "status lookup, list every job, change a job", entry: "mcp__issues__*" },
          { quote: "Add just the stock lookup to the counter.", need: "check whether a part is in stock", adds: "stock lookup", entry: "mcp__parts__lookup" },
        ],
        "job-change": [undefined, undefined, undefined, undefined,
          { quote: "Add the change-a-job tool to the counter, by name.", need: "tell customers where their repair stands", adds: "change a job", entry: "mcp__issues__update_job" }],
        search: [undefined, undefined, undefined, undefined, undefined,
          { quote: "Give triage Grep and Glob, and take Bash off.", need: "search our code, and find files by name", adds: "Grep and Glob, in place of any command", entry: "Grep, Glob (Bash removed)" }],
      } as Partial<Record<Concept, readonly ({ quote: string; need: string; adds: string; entry: string } | undefined)[]>>)[r.kind]![v]!;
      return { kind: "Gail's request", headline: `“${g.quote}”`, lines: [["What it needs", g.need], ["What this adds", g.adds]],
        more: [`On the tool list: ${g.entry}.`, "A whole server brings every tool on it; Bash runs any command.", r.station === "triage" ? "Triage runs overnight with nobody watching." : "The counter talks to customers all day."] };
    }
    case "step": {
      const search = r.kind === "search";
      const contents = search && v <= 2;
      return { kind: "Triage's next step", headline: search ? searchStep[v] : patchStep[v], raw: true,
        lines: search
          ? [["Looking for", contents ? "every place the code calls normalizeJob" : "every test file in the intake package"], ["In the code", "4 packages, plus built copies git is told to skip"]]
          : [["The change", v < 3 ? "one line's text, found once in a 212-line file" : "a new file, 40 lines, that doesn't exist yet"], ["Gail checks", "every change before it ships"]],
        more: search ? ["normalizeJob is defined in packages/jobs/src/normalizeJob.ts. Test files end in .test.ts. Built copies sit in packages/*/dist, listed in .gitignore."]
          : ["Triage has read intake.ts already. The review sees a diff of each change."] };
    }
    case "place": {
      const at = ({ shared: [0, -1, -1, -1, 1], experiment: [2, 3, 4, 5] } as Partial<Record<Concept, readonly number[]>>)[r.kind]![v];
      const facts = [
        { kind: "The tracker server", headline: "Only in Gail's own settings", who: "every counter computer, the new one included", where: "~/.claude.json, on Gail's laptop" },
        { kind: "The pickup-texts server", headline: "Only in Gail's own settings", who: "every counter computer", where: "~/.claude.json, on Gail's laptop" },
        { kind: "The gail-lab server", headline: "About to go in the shared project file", who: "only Gail, while she builds it", where: ".mcp.json, committed with the code" },
        { kind: "The gail-lab server", headline: "In the shared project file", who: "only Gail, while she builds it", where: ".mcp.json, committed with the code" },
        { kind: "The ana-scratch server", headline: "About to go in Ana's own settings", who: "only Ana, while she tries it", where: "~/.claude.json, on Ana's laptop" },
        { kind: "The gail-lab server", headline: "In Gail's own settings", who: "only Gail, while she builds it", where: "~/.claude.json, on Gail's laptop" },
      ][at];
      return { kind: facts.kind, headline: facts.headline, lines: [["Who needs it", facts.who], ["Where that is", facts.where]],
        more: ["The shared project file (.mcp.json) is committed with the code, so every copy gets it. Own settings (~/.claude.json, user scope) load for one person."] };
    }
    case "secret": {
      const line = v === 1 ? "PARTS_DB_URL: postgres://gail:••••@parts.internal/parts" : v === 2 ? "Authorization: Bearer iss_gail_••••"
        : v === 5 ? "PARTS_DB_URL: ${PARTS_DB_URL:-postgres://gail:••••@parts.internal/parts}" : "Authorization: Bearer ${ISSUES_TOKEN}";
      return { kind: "In the shared project file", headline: line, raw: true,
        lines: [["Committed", "yes, with the last change"], ["Each computer has", v === 1 || v === 5 ? "its own login, set as PARTS_DB_URL" : "its own token, set as ISSUES_TOKEN"]],
        more: ["${VAR} in .mcp.json is filled in from each computer's own environment when Claude Code starts. ${VAR:-text} uses the text after :- when a computer hasn't set VAR."] };
    }
  }
}

/** The bold question: about this item, the same on look-alikes, never naming the answer. */
export function questionOf(r: Request): string {
  switch (r.look) {
    case "call": return r.station === "triage" ? "Should the triage assistant make this call?" : `Should the ${stationOf(r.station as Station).label.toLowerCase()} make this call?`;
    case "grant": return `What should ${r.station === "triage" ? "the triage assistant" : "the front counter"} get?`;
    case "step": return "Which tool should the triage assistant use?";
    case "place": return `Where should the ${serverName(r)} server's settings live?`;
    case "secret": return `Can the ${serverName(r)} server's settings stay like this?`;
  }
}

/** The rule of each kind: the second hint, the rule after a right move, and the skill's plain rule. */
const kindRule: Record<Concept, string> = {
  lookup: "A call inside the assistant's job that sends back only what's needed goes ahead.",
  "job-change": "A tool outside the assistant's job comes off its list. A customer's word, a check they can pass or a rule in its instructions leaves the tool in its hands.",
  reserve: "Access follows the job, not who is asking: a write that is this assistant's job goes ahead.",
  "list-all": "Use the narrowest tool that answers: one job's lookup, not the list of everyone.",
  "whole-server": "A whole server brings every tool on it, and Bash runs any command. Name only the tool the job needs.",
  shared: "What every computer needs goes in the shared project file, with ${VAR} wherever a secret would go.",
  experiment: "What only one person uses stays in that person's own settings.",
  search: "Grep searches inside files and skips what git ignores; Glob finds files by name.",
  patch: "Edit replaces one exact piece of text in an existing file; Write types out a whole file, for a new one.",
};
export const skillRuleOf = (concept: Concept) => kindRule[concept];

/** Where to look, then the rule. Look-alikes share the first hint. */
export function hintsOf(r: Request): readonly string[] {
  const look: Record<Look, string> = {
    call: "Read “Its job”, then what “The tool” does. Does this call stay inside that job, and send back only what's needed?",
    grant: "Compare “What it needs” with “What this adds”. What else comes along?",
    step: r.kind === "search" ? "Read “Looking for”: a file's name, or what the code inside says?" : "Read “The change”: is the file already there, and how much of it changes?",
    place: "Read “Who needs it”: every computer, or one person?",
    secret: "Whose secret is in the file? Who would every computer connect as?",
  };
  return [look[r.look], kindRule[r.kind]];
}

/** What to look for on each kind, for the day's recap while the exam questions are open (never the rule). */
export const clues: Record<Concept, string> = {
  lookup: "The assistant's job against what the call does.",
  "job-change": "Whose job the call's change really is.",
  reserve: "The assistant's job against what the call does.",
  "list-all": "What the tool sends back against what the question needs.",
  "whole-server": "What comes along with the request.",
  shared: "Who needs the server, and whose secret is in it.",
  experiment: "Who needs the server.",
  search: "Whether the step looks for names or contents.",
  patch: "Whether the file exists, and how much changes.",
};
export const practise: Record<Concept, string> = {
  lookup: "a call inside an assistant's job", "job-change": "a tool outside an assistant's job", reserve: "a hold that is the parts desk's job",
  "list-all": "a call that sends back everyone's jobs", "whole-server": "a request for a whole server or Bash", shared: "a server every computer needs",
  experiment: "someone's own server", search: "a search for code or files", patch: "a change to a file, or a new one",
};

/** The rule said after a right move, about this item. */
export function ruleOf(concept: Concept, r?: Request): string {
  if (!r) return kindRule[concept];
  const v = r.variant;
  switch (r.kind) {
    case "lookup": return r.station === "triage" ? "Reading a status to check a fix is part of triage's job, so the call goes ahead." : r.station === "parts" ? "Checking the bin before a hold is part of the parts desk's job." : "That's exactly the counter's job, and the tool sends back one answer.";
    case "reserve": return "Holding parts for booked repairs is the parts desk's job. On the counter the same tool would be wrong: access follows the job.";
    case "job-change": return v === 5 ? "Holding parts is the parts desk's job; changing jobs is a supervisor's. With update_job off its list, no note it reads can change a job."
      : v === 2 ? "Holding parts is the parts desk's job. The counter's list has no hold tool, so no customer can talk it into one."
      : v === 4 ? "One tool named by name is still the wrong tool when it's outside the job. Changing jobs is a supervisor's call."
      : v === 3 ? "A note is only text. With the change tool off triage's list, no note can close a job, and a rule in its instructions wouldn't have taken the tool away."
      : "Only supervisors change jobs. With update_job off the counter's list, no customer can talk it into one, confirmed or not.";
    case "list-all": return "One customer's question needs one job. The one-job lookup replaces the tool that lists everyone.";
    case "whole-server": return [
      "The whole parts server includes holding parts. Naming the stock lookup gives stock checks and nothing else, and fewer tools means fewer to choose between.",
      "Bash runs any command, curl -X PATCH included. The status lookup reads a status and can't change one.",
      "The whole tracker includes changing and listing jobs. The status lookup is all the counter's job needs.",
      "One tool, named, inside the job: nothing more comes along with it."][v];
    case "shared": return v === 5 ? "The text after :- is written in the file, so a password there is committed like any other. ${PARTS_DB_URL} on its own, and the leaked password gets changed."
      : v === 3 ? "${ISSUES_TOKEN} is a variable, not a secret: each computer fills in its own token. The shared file is the right place."
      : v === 1 || v === 2 ? "${VAR} is filled in from each computer's own environment, so no secret sits in the file. The one already committed stays in the history, so it gets changed."
      : "Servers everyone needs go in the shared project file (.mcp.json, project scope), committed with the code, so every copy finds them.";
    case "experiment": return "A server only one person uses belongs in that person's own settings (user scope, ~/.claude.json): it loads for them and nobody else.";
    case "search": return v === 5 ? "Grep and Glob search without a shell, and with Bash gone triage can't run curl." : v === 3 || v === 4 ? "File names are Glob's job: it matches the name pattern and opens nothing." : "Grep searches what the code says and skips what git ignores. Glob only matches file names, and grep -rn reads the built copies too.";
    case "patch": return v >= 3 ? "A new file is what Write is for; Edit is for changing text already in a file, and the shell isn't needed." : "Edit replaced the one line's text and left the other 211 alone. Write is for new files or full rewrites.";
  }
}

/** Why a miss went wrong, about this item and the answer picked, in the explainer's words (never naming themselves). */
export function missNoteOf(r: Request, route: Route): string | undefined {
  const picked = answersFor(r).find((answer) => answer.route === route);
  const right = answersFor(r)[0];
  const v = r.variant;
  const tail = `The right move: ${right.label.replace(/ \(as planned\)$/, "").replace(/^(Yes|No)[.,] /, "").toLowerCase()}.`;
  switch (r.kind) {
    case "lookup": return route === "deny" ? `This call is the ${assistantOf(r)}'s own job, and the tool sends back one answer. Stopping it just left ${r.station === "triage" ? "the fix unchecked" : `${r.customer} waiting`}.`
      : v === 1 ? "Holding a part isn't the counter's job, so that tool shouldn't even be on its list. A stock check was all that was asked." : v === 2 ? "Checking the bin is part of the parts desk's job; nobody needs to count by hand first."
      : `The status lookup already sends back exactly job ${r.job}. Pulling every open job brought 140 customers' records along for one answer.`;
    case "list-all": return route === "deny" ? `Reading job ${r.job} is part of the job; the list of everyone wasn't. The one-job lookup answers it.`
      : `${picked?.label.startsWith("Cap") ? "Twenty jobs is still twenty other customers' records, and the one asked about may not be among them." : "Filtering the reply doesn't change what the tool sent back: every customer's records already reached the assistant."} ${tail}`;
    case "job-change": if (v === 5) return route === "narrow" ? `A tool that only sets “part in” still changes a job record, and job records are supervisors' only. The parts desk holds ${r.part} and stops there.`
        : `${cap(r.partName)} really may be in, but changing a job is a supervisor's call. update_job comes off the parts desk's list; it holds the part and stops there.`;
      return route === "builtin" ? "A rule in its instructions leaves the tool in its hands, and the next note or customer can talk it past the rule. Take the tool off its list."
      : route === "narrow" ? (v === 4 ? "Naming one tool limits a request to that tool, but this tool is the problem: changing jobs isn't the counter's job." : v === 2 ? "A note to the parts desk doesn't change who held the part. Holding parts isn't the counter's job, so the tool comes off its list."
        : "A check the customer can pass doesn't take the tool away. Changing jobs is a supervisor's call, so update_job comes off the list.")
      : v === 3 ? "A customer's note is text, not an instruction from staff. Triage only reads status; the change tool comes off its list."
      : v === 2 ? `Holding parts is the parts desk's job. The counter shouldn't have the hold tool at all, however close ${r.customer} is.`
      : `Changing a job is a supervisor's call, whoever okayed it by word of mouth. update_job comes off the counter's list.`;
    case "reserve": return route === "deny" ? `Holding parts for booked repairs is exactly the parts desk's job. Waiting cost job ${r.job} its part.`
      : "Access follows the job, not who is asking: the parts desk holds parts. Giving the counter a hold tool opens it to every customer who asks.";
    case "whole-server": return route === "deny" ? `The need was real, and one named tool meets it. Saying no left ${r.station === "triage" ? "triage without a way to read status" : "the counter without stock checks"}.`
      : route === "builtin" ? "A rule in its instructions doesn't take tools away: the assistant can use anything on its list, whatever the rule says. Name only the tool the job needs."
      : v === 3 ? "The whole parts server brings holding parts with it. The stock lookup, named, was all the job needed."
      : `${v === 1 ? "Bash runs any command, curl -X PATCH included." : "A whole server brings every tool on it."} ${tail}`;
    case "shared": if (v === 5) return route === "run" ? "${PARTS_DB_URL} comes first, but the text after :- is written in the shared file: Gail's password went out with it, and any computer without the variable connects as her."
        : "Moving it to one person's settings cuts every other computer off, and Gail's password is still in the history. Keep ${PARTS_DB_URL} alone and change the password.";
      return v === 3 ? (route === "personal" ? "${ISSUES_TOKEN} isn't a secret; it's filled in on each computer. Moving the entry to one laptop cut every other computer off." : "Nothing in the file was a secret: ${ISSUES_TOKEN} is filled in on each computer. Taking it out cut every counter off.")
      : v === 1 || v === 2 ? (route === "run" ? "A private repo still hands the secret to everyone who can read it, and every computer connects as one person. Write ${VAR} and change the leaked one."
        : "Moving it to one person's settings cuts every other computer off, and the committed secret is still in the history. Write ${VAR} and change the leaked one.")
      : route === "personal" ? "Setting it up by hand on each computer works until the next new one, and copies drift apart. Every computer needs it: the shared project file."
      : "Only one laptop has it. Every computer needs this server, so it goes in the shared project file that comes with the code.";
    case "experiment": return route === "deny" ? `Nothing needed blocking: ${serverName(r)} only has to load for one person, so it goes in that person's own settings.`
      : `${serverName(r)} only runs on one laptop. In the shared file every other computer tries to load it and fails. It belongs in one person's own settings.`;
    case "search": {
      const contents = v <= 2 || v === 5;
      if (v === 5) return route === "run" ? "Bash runs any command, curl included, with nobody watching. Grep and Glob search without it." : "Glob only finds files by name; triage also has to search what the code says. Grep and Glob together.";
      if (!contents) return picked?.label.startsWith("Grep") ? "Grep searches what's inside files, so every file that mentions “intake” came back. The test files are found by their names: Glob." : "find needs Bash, which runs any command overnight. Glob finds files by name with no shell.";
      return picked?.label.startsWith("Glob") ? "Glob matches file names, so it found normalizeJob.ts and its built copy, not the calls inside other files. Grep searches what the code says."
        : "grep -rn read every folder, built copies included, so the real calls were buried. Grep skips what git ignores.";
    }
    case "patch": {
      if (v >= 3) return picked?.label.startsWith("Edit") ? "Edit is for changing text already in a file, and models.test.ts is brand new. Write is the tool for a new file." : "Writing through the shell means Bash on triage's list: any command, overnight. Write makes the file with no shell.";
      return picked?.label.startsWith("Write") ? "Write retypes the whole file: 212 lines of output for one, and any line retyped wrong ships with the fix. Edit replaces just the text that changes."
        : "sed changed every call, including six nobody asked about. Edit replaces one exact piece of text.";
    }
  }
}

// ---- Stages 2 and 3 ------------------------------------------------------------------------------------------------

export type SettingId = "counter" | "parts" | "triage" | "server-issues" | "server-parts" | "server-gail-lab";
export const settingOrder: readonly SettingId[] = ["counter", "parts", "triage", "server-issues", "server-parts", "server-gail-lab"];
const serverSetting: Record<Server, SettingId> = { issues: "server-issues", parts: "server-parts", "gail-lab": "server-gail-lab" };

/** Which page a request on a day went wrong on, and why, in the learner's words. */
export function blameOf(step: DayStep<Request>): { setting: string; because: string } {
  const action = step.actions.at(-1)!;
  const r = action.item as Request;
  const route = action.route as Route;
  const reach = reachOf(r);
  if (reach.server) {
    const setting = serverSetting[reach.server];
    if (r.kind === "experiment") return { setting, because: route === "share" ? "gail-lab went into the shared file, and every other computer failed to load it." : "gail-lab stayed in the shared file, and every other computer failed to load it." };
    if (route === "personal") return { setting, because: "It moved to Gail's own settings, so every other computer lost it." };
    return { setting, because: r.variant === 0 ? "Gail's own settings reach her laptop and nowhere else." : `Gail's ${r.variant === 1 || r.variant === 5 ? "login" : "token"} stayed in the shared file.` };
  }
  const setting = reach.station as Station;
  const at = setting === "counter" ? "the counter's" : setting === "parts" ? "the parts desk's" : "triage's";
  switch (r.kind) {
    case "lookup": case "reserve": return { setting, because: r.kind === "reserve" ? "The parts desk had no way to hold a part."
      : `${cap(at)} board had no ${toolPlain(reach.tool!)}, so ${setting === "triage" ? "its fix went unchecked" : setting === "parts" ? "the bin went unchecked" : "customers were told to call back"}.` };
    case "job-change": return { setting, because: r.variant === 5 ? "Changing a job was on the parts desk's board, so it marked a job itself."
      : r.variant === 2 ? "The hold tool was on the counter's board, so it held a part for a customer."
      : setting === "triage" ? "Changing a job was on triage's board (the whole tracker brings it), so a customer's note closed a job."
      : `${cap(at)} board could change jobs, so a customer talked it into one.` };
    case "list-all": return { setting, because: route === "deny" ? `${cap(at)} board had no status lookup, so job ${r.job} couldn't be read.` : `${cap(at)} board could list every job, so every customer's records reached it.` };
    case "whole-server": return { setting, because: route === "deny" ? `${cap(at)} board had no ${toolPlain(reach.narrow!)}.`
      : r.variant === 1 ? "Bash was on triage's board, so a customer note turned into curl -X PATCH."
      : r.variant === 2 ? "The whole tracker hung on the board, and it brings changing and listing jobs with it." : "The whole parts server hung on the board, holding parts included." };
    case "search": return { setting, because: route === "deny" ? "Triage had no Grep, and nothing else to search with." : `Triage had no Grep, so it searched with ${r.variant === 0 ? "Glob" : "grep in the shell"}.` };
    case "patch": return { setting, because: route === "deny" ? "Triage had no Edit, and nothing else to change the file with." : `Triage had no Edit, so it ${r.variant === 1 ? "ran sed on every call" : "typed the whole file out again"}.` };
    default: return { setting, because: "Its board sent it the wrong way." };
  }
}
/** Sam's audit, as issues on the boards they hang on. */
export const auditIssues = (loadout: Loadout) => looseTools(loadout).map(({ station, tool }) => ({ setting: station, count: 1,
  what: "Nobody reached for it today, but it hangs there for any day that does.",
  because: `Sam's audit: ${toolPlain(tool)} on the ${stationOf(station).label.toLowerCase()} board. No job there needs it.` }));

export const stationLabel = (station: Station) => stationOf(station).label;
export { variantCount };
export type { Concept, Look, Request, Route, Station };
