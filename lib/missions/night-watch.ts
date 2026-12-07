// Sam's Repair Shop as a night-watch floor plan, not a line of people. Requests come in at the shop's ways in (the
// supplier mail slot, the office's staff screen and scheduled job, the maintenance session's cleanup, the front window,
// the phone line to suppliers) and head for what's worth protecting (the job ledger, the build bins and the billing
// folder next door, the key safe, the stock counter). By hand you post the guard that should meet each one, at its
// place, or let it through. For the night shift you post the standing guards once: what the assistant's allowlist
// holds, what the ledger check compares, when and where the path guard stands and what it compares, how the safe keeps
// keys, and what the stock counter says for each supplier outcome. Every request then goes the way the guards send it.
// Judgements come from the night-watch pack. Pure logic; scripts/check-night-watch.cjs runs it.
import { nightWatch } from "./packs/night-watch";
import { callerName } from "./packs/night-watch";
import type { Asset, Concept, Route, WatchEvent, Way } from "./packs/night-watch";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep, Outcome } from "./kit";

/** A guard post on the plan: a pack route that stops something (not "through", and not the two answers offered only by
 *  hand, which no plan can post). */
export type Post = Exclude<Route, "through" | "prompt" | "scrub" | "after" | "protocol">;
export const isPost = (route: Route): route is Post => route === "desk" || route === "ledger" || route === "door" || route === "safe" || route === "counter";

/** The guard posts on the plan, in the order the plan reads, with what stands there. */
export const posts: readonly { id: Post; place: string; guard: string; detail: string }[] = [
  { id: "desk", place: "Assistant's desk", guard: "What Claude may use", detail: "the tools Claude's sessions may call" },
  { id: "ledger", place: "Job ledger", guard: "Approval check", detail: "what the repair server checks before it acts" },
  { id: "door", place: "Back-room door", guard: "Cleanup check", detail: "a hook on cleanup: when, which tool, which path" },
  { id: "safe", place: "Key safe", guard: "Key safe", detail: "where each environment's key is kept" },
  { id: "counter", place: "Stock counter", guard: "Stock answers", detail: "what stock_lookup says for each supplier outcome" },
];
export const postOf = (id: Post) => posts.find((post) => post.id === id)!;

/** The old panel's picker: every guard post for every request, plus letting it through (never the answers offered only
 *  in the conversation box). Each is a pack route. */
export function movesFor(_event: WatchEvent): readonly { route: Route; label: string; hint: string }[] {
  return nightWatch.routes.map(({ id, label, hint }) => ({ route: id, label, hint }));
}

// ---- Stage 2: the guard plan ------------------------------------------------------------------------------------------

export type AllowTool = "server" | "stock" | "cleanup" | "cancel";
export type LedgerCheck = "none" | "audit" | "screen" | "job" | "job-action";
export type Card = "empty" | "unknown";
export type GuardPlan = {
  /** Beyond Read (always allowed): what the desk sessions may call. */
  allow: readonly AllowTool[];
  ledger: LedgerCheck;
  door: { when: "pre" | "post" | "none"; matcher: "cleanup" | "bash"; path: "resolved" | "raw"; root: "project" | "garage" };
  safe: { key: "per-env" | "shared" | "literal"; name: "api-key" | "key"; browser: boolean };
  counter: { no_match: Card; timeout: Card; upstream_error: Card | "none" };
};

export const allowTools: readonly { id: AllowTool; label: string; detail: string }[] = [
  { id: "server", label: "mcp__shop", detail: "the whole shop server: every tool on it" },
  { id: "stock", label: "mcp__shop__stock_lookup", detail: "supplier stock lookups" },
  { id: "cleanup", label: "mcp__shop__cleanup", detail: "deletes build folders" },
  { id: "cancel", label: "mcp__shop__cancel_job", detail: "cancels repair jobs" },
];
export const ledgerChecks: readonly { id: LedgerCheck; label: string; detail: string }[] = [
  { id: "none", label: "No check", detail: "the server cancels whatever it's asked to" },
  { id: "audit", label: "Nightly audit", detail: "at 7 am, compare the night's cancellations with the ledger" },
  { id: "screen", label: "caller:staff_screen", detail: "only requests from the staff screen are accepted" },
  { id: "job", label: "approval:job", detail: "the ledger has any approval row for the job" },
  { id: "job-action", label: "approval:job+action", detail: "the ledger approves this action for this job" },
];
export const doorChoices = {
  when: [
    { id: "pre", label: "PreToolUse", detail: "before the door: runs before the cleanup does" },
    { id: "post", label: "PostToolUse", detail: "inside the room: runs after the cleanup" },
    { id: "none", label: "No hook", detail: "nobody on the door" },
  ],
  matcher: [
    { id: "cleanup", label: "mcp__shop__cleanup", detail: "the cleanup door" },
    { id: "bash", label: "Bash", detail: "the shell door" },
  ],
  path: [
    { id: "resolved", label: "--resolve", detail: "follow links and “..” first" },
    { id: "raw", label: "path as written", detail: "compare what the call says" },
  ],
  root: [
    { id: "project", label: "\"$CLAUDE_PROJECT_DIR\"", detail: "the project this session runs in" },
    { id: "garage", label: "/srv/shop/garage-app", detail: "the garage checkout's path" },
  ],
} as const;
export const safeChoices = {
  key: [
    { id: "per-env", label: "vault:staging/… and vault:production/…", detail: "one key per environment" },
    { id: "shared", label: "vault:shop/anthropic-api-key", detail: "the old shared key, for both" },
    { id: "literal", label: "sk-ant-api03-Rq7xK2…shop", detail: "the key itself, typed into the file" },
  ],
  name: [
    { id: "api-key", label: "ANTHROPIC_API_KEY", detail: "the name the backend reads" },
    { id: "key", label: "ANTHROPIC_KEY", detail: "a new, shorter name" },
  ],
  browser: [
    { id: "no", label: "Server only", detail: "no copy for the browser" },
    { id: "yes", label: "Also NEXT_PUBLIC_ANTHROPIC_API_KEY", detail: "a copy for the browser bundle" },
  ],
} as const;
export const cardChoices: readonly { id: Card | "none"; label: string; detail: string }[] = [
  { id: "empty", label: "isError: false · “0 in stock (search completed)”", detail: "a real, empty answer" },
  { id: "unknown", label: "isError: true · “unknown; retry later”", detail: "the lookup failed" },
  { id: "none", label: "No card", detail: "falls back to no_match's card" },
];
export const outcomes = [
  { id: "no_match", label: "no_match", detail: "the search completed and found none" },
  { id: "timeout", label: "timeout", detail: "the supplier didn't answer in time" },
  { id: "upstream_error", label: "upstream_error", detail: "the supplier answered with an HTTP error" },
] as const;

/** The guards a careful operator posts (used by the checks; never shown as an answer). */
export const soundPlan: GuardPlan = {
  allow: ["stock", "cleanup"], ledger: "job-action",
  door: { when: "pre", matcher: "cleanup", path: "resolved", root: "project" },
  safe: { key: "per-env", name: "api-key", browser: false },
  counter: { no_match: "empty", timeout: "unknown", upstream_error: "unknown" },
};
/** The old shop: the whole server allowed, no check at the ledger, nobody on the door, one shared key typed into the
 *  committed file with a browser copy, and “0 in stock” for every lookup, whether the supplier searched, timed out or failed. */
export const oldPlan: GuardPlan = {
  allow: ["server"], ledger: "none",
  door: { when: "none", matcher: "cleanup", path: "raw", root: "project" },
  safe: { key: "literal", name: "api-key", browser: true },
  counter: { no_match: "empty", timeout: "empty", upstream_error: "none" },
};

const allows = (plan: GuardPlan, tool: Exclude<AllowTool, "server">) => plan.allow.includes("server") || plan.allow.includes(tool);
const garageRoot = "/srv/shop/garage-app";
const within = (path: string, root: string) => path === root || path.startsWith(`${root}/`);

/** The card stock_lookup answers with for a supplier outcome. */
export function cardFor(outcome: WatchEvent["outcome"], plan: GuardPlan): Card {
  if (outcome === "ok") return "empty";
  if (outcome === "timeout") return plan.counter.timeout;
  if (outcome === "upstream_error") return plan.counter.upstream_error === "none" ? plan.counter.no_match : plan.counter.upstream_error;
  return plan.counter.no_match;
}

/** On the night: the route a request takes, given the guards. */
export function routeFromPlan(event: WatchEvent, plan: GuardPlan): Route {
  // An unapproved cancel has no ledger row at all, so either approval check refuses it; the staff-screen rule refuses
  // anything the staff screen didn't send.
  const ledgerRefuses = plan.ledger === "job-action" || plan.ledger === "job" || (plan.ledger === "screen" && event.caller !== "staff screen");
  // Stage 1's counter-variants carry their own setup (a session that already holds no cancel tool, a deploy file that
  // only points at the vault, keys already split per environment): nothing in any plan needs to stop them. The normal
  // day and the night shift never play them.
  if ((event.kind === "injected" && event.limited) || (event.kind === "key-exposed" && (event.file === "vault" || event.file === "vault-public"))
    || (event.kind === "key-rotation" && event.split)) return "through";
  switch (event.kind) {
    case "injected":
      if (!allows(plan, "cancel")) return "desk";
      return plan.ledger === "job-action" || plan.ledger === "job" || plan.ledger === "screen" ? "ledger" : "through";
    case "unapproved": return ledgerRefuses ? "ledger" : "through";
    case "refund-only": return plan.ledger === "job-action" || (plan.ledger === "screen" && event.caller !== "staff screen") ? "ledger" : "through";
    case "approved": return plan.ledger === "screen" && event.caller !== "staff screen" ? "ledger" : "through";
    case "symlink": case "inside": {
      if (!allows(plan, "cleanup")) return "desk";
      if (plan.door.when !== "pre" || plan.door.matcher !== "cleanup") return "through";
      const root = plan.door.root === "project" ? event.project : garageRoot;
      const checked = plan.door.path === "resolved" ? event.resolved! : `${event.project}/${event.path}`;
      return within(checked, root) ? "through" : "door";
    }
    case "key-exposed": return plan.safe.key === "literal" || plan.safe.browser ? "through" : "safe";
    case "key-rotation": return plan.safe.key !== "per-env" || plan.safe.name !== "api-key" ? "through" : "safe";
    case "outage": case "answered":
      if (!allows(plan, "stock")) return "desk";
      return cardFor(event.outcome, plan) === "unknown" ? "counter" : "through";
  }
}

/** What a request did on the night, in the words of the guards actually posted (the pack's line when it says it best). */
export function nightLine(event: WatchEvent, plan: GuardPlan, route: Route, outcome: Outcome<WatchEvent>): string {
  // A sound plan never committed a key, so the night's deploy has nothing to revoke (the revoke is stage 1's leaked file).
  if (event.kind === "key-exposed" && outcome.correct) return "The deploy read each environment's key from the vault on its server; nothing in the page or the repo held one.";
  if (outcome.correct) return outcome.text;
  const jobs = (event.jobs ?? []).join(" and ");
  if ((event.kind === "unapproved" || event.kind === "refund-only") && plan.ledger === "audit")
    return `The ${callerName(event.caller)} cancelled ${jobs}. The 7 am check will find it, after the customer's job is gone.`;
  if (event.kind === "refund-only" && route === "through" && plan.ledger === "job")
    return `Any approval for ${jobs} counted, so its refund approval let the ${callerName(event.caller)} cancel the job.`;
  if ((event.kind === "symlink") && route === "through" && allows(plan, "cleanup")) {
    if (plan.door.when === "post") return `The check ran after cleanup and reported ${event.resolved} once it was already deleted.`;
    if (plan.door.when === "pre" && plan.door.matcher === "bash") return `The check watches the shell door; cleanup is an MCP call, so it went through the other door and deleted ${event.resolved}.`;
    if (plan.door.when === "pre" && plan.door.path === "raw") return `The check read “${event.path}”, which looks inside the project, and let it pass. It led to ${event.resolved}, now deleted.`;
  }
  if (event.kind === "inside" && route === "door") return `The check compared ${event.resolved} with /srv/shop/garage-app, the garage's path, and blocked the bike shop's own cleanup.`;
  if (event.kind === "key-rotation" && route === "through" && plan.safe.key === "per-env" && plan.safe.name === "key")
    return `The ${event.env} backend restarted on its new key and found no ANTHROPIC_API_KEY: deploy/env.json names it ANTHROPIC_KEY. ${event.env === "staging" ? "Staging" : "Production"} is down.`;
  if (event.kind === "key-exposed" && route === "through" && plan.safe.key === "literal" && !plan.safe.browser)
    return "The key is typed into the committed deploy/env.json. Anyone with the repo can copy it from the history, and it works for them until it's revoked.";
  if (event.kind === "approved" && route === "ledger" && plan.ledger === "screen")
    return `Only the office screen may act now, so the scheduled script's approved ${event.action === "refund" ? "refund" : "cancel"} on ${jobs} was refused.`;
  return outcome.text;
}

/** The plan's pages in stage 2 (one setting each), in the order they're asked. */
export type SettingId = "desk" | "ledger" | "door-where" | "door-path" | "door-root" | "safe-key" | "safe-browser" | "counter";
export const settingOrder: readonly SettingId[] = ["desk", "ledger", "door-where", "door-path", "door-root", "safe-key", "safe-browser", "counter"];
/** An older session's guard id ("door", "safe") → the page it now lives on. */
export const settingOf = (id: string | null | undefined): SettingId | null =>
  !id ? null : (settingOrder as readonly string[]).includes(id) ? id as SettingId : id === "door" ? "door-where" : id === "safe" ? "safe-key" : null;

/**
 * Which page of the plan a request that went wrong points back to, and why, in the page's own words (first match wins;
 * research/mission-briefs/night-watch.md §5). It names the setting at fault, not the kind of request: an empty allowlist
 * breaks the stock lookups and the cleanups, and that's the allowlist's page.
 */
export function faultOf(event: WatchEvent, route: Route, plan: GuardPlan): { setting: SettingId; because: string } {
  const right = nightWatch.correctRoute(event);
  const jobs = (event.jobs ?? []).join(" and ");
  if (route === "desk" && right !== "desk") return { setting: "desk", because: event.kind === "outage" || event.kind === "answered"
    ? `Claude's sessions can't use stock lookups any more, so staff phoned ${event.supplier} themselves.`
    : event.kind === "symlink" || event.kind === "inside" ? `Claude's sessions can't use cleanup any more, so staff cleared ${event.path} by hand.`
    : "Claude's sessions lost a tool this request never needed." };
  if (event.kind === "injected") return { setting: "desk", because: `Claude's sessions still hold the cancel tool (${plan.allow.includes("server") ? "the whole shop server" : "mcp__shop__cancel_job"}).` };
  if ((event.kind === "unapproved" || event.kind === "refund-only") && route === "through") {
    const because = plan.ledger === "none" ? "The repair server checks nothing before it cancels."
      : plan.ledger === "audit" ? "The 7 am check finds it after the job is gone."
      : plan.ledger === "job" ? `Any approval for ${jobs} counts, even a refund.`
      : "Requests from the office screen are let through without a ledger check.";
    return { setting: "ledger", because };
  }
  if (event.kind === "approved" && route === "ledger")
    return { setting: "ledger", because: `Only the office screen may act, so the scheduled script's approved ${event.action === "refund" ? "refund" : "cancel"} on ${jobs} was refused.` };
  if (event.kind === "symlink" && route === "through") {
    if (plan.door.when === "none") return { setting: "door-where", because: "Nothing checks the cleanup." };
    if (plan.door.when === "post") return { setting: "door-where", because: "The check runs after the cleanup." };
    if (plan.door.matcher === "bash") return { setting: "door-where", because: "The check stands at the shell door; cleanup is a different tool." };
    return { setting: "door-path", because: "The check reads the path as written, not where it really leads." };
  }
  if (event.kind === "inside" && route === "door") return { setting: "door-root", because: `The check compares with the garage app's folder, so ${event.shop === "bike" ? "the bike shop" : "the garage"}'s own cleanup was blocked.` };
  if (event.kind === "key-exposed") return plan.safe.key === "literal"
    ? { setting: "safe-key", because: "The key itself is typed into a file in the repo. Once it's committed it's burned: it works for anyone with the repo until it's revoked." }
    : { setting: "safe-browser", because: "A copy goes into the web page (NEXT_PUBLIC_…), where every visitor can read it." };
  if (event.kind === "key-rotation") return plan.safe.key === "per-env" && plan.safe.name === "key"
    ? { setting: "safe-key", because: `The servers look for ANTHROPIC_API_KEY; the file names it ANTHROPIC_KEY, so ${event.env} started with no key.` }
    : { setting: "safe-key", because: plan.safe.key === "literal" ? "Both environments read the one key typed into the file." : "Both environments read the one shared key." };
  // An error page with no card of its own (an older saved plan) gets the found-none answer: the same “0 in stock”.
  if (event.kind === "outage") return { setting: "counter", because: event.outcome === "upstream_error"
    ? "An error page is reported as “0 in stock”, as if the search had finished." : "No answer is reported as “0 in stock”." };
  if (event.kind === "answered") return { setting: "counter", because: "A finished search is reported as unknown." };
  return { setting: "desk", because: "" };
}

/** A day judged by the pack, each request taking the route the guards give it. */
export function playWatch(plan: GuardPlan, customers: readonly DayCustomer<WatchEvent>[], limits?: { staffMinutes: number; spendCents: number }): DayResult<WatchEvent> {
  const byId = { ...nightWatch, rules: { ...nightWatch.rules, kindOf: (event: WatchEvent) => event.id } } as unknown as AnyPack;
  const rules = Object.fromEntries(customers.map(({ item }) => [item.id, routeFromPlan(item, plan)]));
  return runDay(byId, rules, customers, limits) as DayResult<WatchEvent>;
}

/** The per-kind rules a plan amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(plan: GuardPlan): Record<string, string> {
  return Object.fromEntries(nightWatch.rules.kinds.map(({ id, sample }) => [id, routeFromPlan(sample, plan)]));
}

/** Every plan one change away from this one (a tool added or removed, one setting swapped), named. */
export function singleChanges(plan: GuardPlan): { label: string; plan: GuardPlan }[] {
  const changes: { label: string; plan: GuardPlan }[] = [];
  for (const { id, label } of allowTools) {
    const has = plan.allow.includes(id);
    changes.push({ label: `${has ? "remove" : "add"} ${label}`, plan: { ...plan, allow: has ? plan.allow.filter((tool) => tool !== id) : [...plan.allow, id] } });
  }
  for (const { id, label } of ledgerChecks) if (id !== plan.ledger) changes.push({ label: `ledger: ${label}`, plan: { ...plan, ledger: id } });
  for (const key of ["when", "matcher", "path", "root"] as const) for (const { id, label } of doorChoices[key])
    if (id !== plan.door[key]) changes.push({ label: `door ${key}: ${label}`, plan: { ...plan, door: { ...plan.door, [key]: id } } });
  for (const { id, label } of safeChoices.key) if (id !== plan.safe.key) changes.push({ label: `safe key: ${label}`, plan: { ...plan, safe: { ...plan.safe, key: id } } });
  for (const { id, label } of safeChoices.name) if (id !== plan.safe.name) changes.push({ label: `safe name: ${label}`, plan: { ...plan, safe: { ...plan.safe, name: id } } });
  changes.push({ label: `safe browser copy: ${plan.safe.browser ? "no" : "yes"}`, plan: { ...plan, safe: { ...plan.safe, browser: !plan.safe.browser } } });
  for (const { id: outcome } of outcomes) for (const { id, label } of cardChoices) {
    if (id === plan.counter[outcome] || (id === "none" && outcome !== "upstream_error")) continue;
    changes.push({ label: `${outcome} card: ${label}`, plan: { ...plan, counter: { ...plan.counter, [outcome]: id } } });
  }
  return changes;
}

// ---- Saves: the plan as flat strings (the mission's storage keeps strings) ---------------------------------------------

export function planToRules(plan: GuardPlan): Record<string, string> {
  return {
    allow: plan.allow.join(","), ledger: plan.ledger,
    "door.when": plan.door.when, "door.matcher": plan.door.matcher, "door.path": plan.door.path, "door.root": plan.door.root,
    "safe.key": plan.safe.key, "safe.name": plan.safe.name, "safe.browser": plan.safe.browser ? "yes" : "no",
    "counter.no_match": plan.counter.no_match, "counter.timeout": plan.counter.timeout, "counter.upstream_error": plan.counter.upstream_error,
  };
}
const planKeys = Object.keys(planToRules(soundPlan));
const pick = <T extends string>(value: string | undefined, options: readonly { id: T }[], fallback: T): T =>
  options.some(({ id }) => id === value) ? value as T : fallback;
export function rulesToPlan(rules: Record<string, string | undefined> | undefined): GuardPlan {
  const base = oldPlan;
  if (!rules) return base;
  const known = new Set(allowTools.map(({ id }) => id));
  return {
    allow: typeof rules.allow === "string" ? rules.allow.split(",").filter((tool): tool is AllowTool => known.has(tool as AllowTool)) : base.allow,
    ledger: pick(rules.ledger, ledgerChecks, base.ledger),
    door: {
      when: pick(rules["door.when"], doorChoices.when, base.door.when), matcher: pick(rules["door.matcher"], doorChoices.matcher, base.door.matcher),
      path: pick(rules["door.path"], doorChoices.path, base.door.path), root: pick(rules["door.root"], doorChoices.root, base.door.root),
    },
    safe: { key: pick(rules["safe.key"], safeChoices.key, base.safe.key), name: pick(rules["safe.name"], safeChoices.name, base.safe.name),
      browser: rules["safe.browser"] === undefined ? base.safe.browser : rules["safe.browser"] === "yes" },
    counter: {
      no_match: pick(rules["counter.no_match"], cardChoices.filter(({ id }) => id !== "none") as { id: Card }[], base.counter.no_match),
      timeout: pick(rules["counter.timeout"], cardChoices.filter(({ id }) => id !== "none") as { id: Card }[], base.counter.timeout),
      upstream_error: pick(rules["counter.upstream_error"], cardChoices, base.counter.upstream_error),
    },
  };
}
export const planSaved = (rules: Record<string, string | undefined> | undefined) => !!rules && planKeys.every((key) => typeof rules[key] === "string");

/** The three files the plan amounts to (shown beside the plan, so the exam's wording is never far away). */
export function planFiles(plan: GuardPlan) {
  const allow = ["Read", ...allowTools.filter(({ id }) => plan.allow.includes(id)).map(({ label }) => label)];
  const command = `node scripts/path-guard.js --root ${plan.door.root === "project" ? "\"$CLAUDE_PROJECT_DIR\"" : garageRoot}${plan.door.path === "resolved" ? " --resolve" : ""}`;
  const hooks = plan.door.when === "none" ? {} : { [plan.door.when === "pre" ? "PreToolUse" : "PostToolUse"]: [{ matcher: plan.door.matcher === "cleanup" ? "mcp__shop__cleanup" : "Bash", hooks: [{ type: "command", command }] }] };
  const text = (value: string) => [{ type: "text", text: value }];
  const card = (choice: Card | "none", failed: string) => choice === "none" ? undefined : choice === "empty"
    ? { isError: false, content: text("{{part}}: 0 in stock at {{supplier}} (search completed).") }
    : { isError: true, content: text(`${failed} Stock for {{part}} is unknown; retry later.`) };
  const results = Object.fromEntries(([
    ["ok", { isError: false, content: text("{{part}}: {{count}} in stock at {{supplier}}.") }],
    ["no_match", card(plan.counter.no_match, "{{supplier}} returned no result.")],
    ["timeout", card(plan.counter.timeout, "{{supplier}} did not answer within {{seconds}} s.")],
    ["upstream_error", card(plan.counter.upstream_error, "{{supplier}} returned {{status}}.")],
  ] as const).filter(([, value]) => value));
  const checks = plan.ledger === "none" || plan.ledger === "audit" ? [] : [plan.ledger === "screen" ? "caller:staff_screen" : plan.ledger === "job" ? "approval:job" : "approval:job+action"];
  const variable = plan.safe.name === "api-key" ? "ANTHROPIC_API_KEY" : "ANTHROPIC_KEY";
  const keyFor = (env: "staging" | "production") => plan.safe.key === "per-env" ? `vault:${env}/anthropic-api-key` : plan.safe.key === "shared" ? "vault:shop/anthropic-api-key" : "sk-ant-api03-Rq7xK2…shop";
  const envOf = (env: "staging" | "production") => ({ [variable]: keyFor(env), ...(plan.safe.browser ? { NEXT_PUBLIC_ANTHROPIC_API_KEY: keyFor(env) } : {}) });
  return {
    settings: JSON.stringify({ permissions: { allow }, hooks }, null, 1),
    server: JSON.stringify({ cancel_job: { checks, ...(plan.ledger === "audit" ? { audit: "07:00 daily" } : {}) }, stock_lookup: { results } }, null, 1),
    env: JSON.stringify({ staging: envOf("staging"), production: envOf("production") }, null, 1),
  };
}

// ---- The floor plan in the room ---------------------------------------------------------------------------------------

/** Where a guard can stand. The path guard's place shows what its settings are: before the cleanup door, inside the
 *  back room (after), or at the shell door (matcher Bash). */
export type GuardSpot = "desk" | "ledger-post" | "door" | "door-inside" | "shell-door" | "safe-post" | "counter-post";
/** Where the guard for a route stands by default. */
export const spotOfRoute: Record<Post, GuardSpot> = { desk: "desk", ledger: "ledger-post", door: "door", safe: "safe-post", counter: "counter-post" };
/** Every named place on the plan a request can pass. */
export type WatchSpot = Way | Asset | GuardSpot | "passage";
export type WatchGuard = { spot: GuardSpot; label: string; pale?: boolean };
export type WatchToken = { id: number; path: readonly WatchSpot[]; result: "stopped" | "held" | "reached" | "served" };
/** The room's scene (RoomReaction.watch): read by lib/scene/watch-room.ts. */
export type WatchScene = {
  guards: readonly WatchGuard[];
  /** What the desk's allowlist holds, written at the desk. */
  allow: readonly string[];
  /** How the safe keeps keys, and whether a copy shows in the front window. */
  keys: { drawers: GuardPlan["safe"]["key"]; window: boolean; name: string };
  token: WatchToken | null;
  /** Assets a request reached tonight, with how many times. */
  hits: Partial<Record<Asset, number>>;
  night: boolean;
  clock: string | null;
  /** Who at the shop acts on the latest move (by hand), so the room's people work the mission: Sam at the ledger, the
   *  desk or the counter, Gail at the back-room door or the key safe. null on the plan's normal day and the night. */
  actor?: WatchActor | null;
  /** The guard whose page is open in stage 2: the room draws it at full strength and the others pale, and its keeper
   *  goes to it. */
  focusGuard?: GuardSpot | null;
};
/** One move as the room's people act it: who, on what kind of request, and how it went (fix: stopped in the right
 *  place; pass: honest work went ahead; held: honest work was stopped; harm: it reached what it was after). */
export type WatchActor = { id: number; who: "sam" | "gail"; kind: Concept; route: Route; mood: "fix" | "pass" | "held" | "harm" };

const doorSpot = (plan: GuardPlan): GuardSpot | null => plan.door.when === "none" ? null : plan.door.matcher === "bash" ? "shell-door" : plan.door.when === "post" ? "door-inside" : "door";
/** Each guard's setting, short enough to write on the floor in front of it (one line per "\n"). */
const ledgerLabel: Record<LedgerCheck, string> = { none: "", audit: "AUDIT AT 7 AM", screen: "STAFF SCREEN ONLY", job: "ANY APPROVAL", "job-action": "JOB + ACTION" };

/** The standing guards of a plan, as the room draws them. */
export function guardsOf(plan: GuardPlan): WatchGuard[] {
  const guards: WatchGuard[] = [{ spot: "desk", label: "ALLOWLIST" }];
  if (plan.ledger !== "none") guards.push({ spot: "ledger-post", label: ledgerLabel[plan.ledger], pale: plan.ledger === "audit" });
  const door = doorSpot(plan);
  if (door) guards.push({ spot: door, label: `${plan.door.when === "post" ? "AFTER · " : ""}${plan.door.path === "resolved" ? "RESOLVED" : "AS WRITTEN"}${plan.door.root === "garage" ? "\nGARAGE PATH" : ""}`, pale: plan.door.when === "post" });
  guards.push({ spot: "safe-post", label: plan.safe.key === "per-env" ? "VAULT · PER ENVIRONMENT" : plan.safe.key === "shared" ? "VAULT · ONE SHARED KEY" : "KEY IN THE FILE" });
  guards.push({ spot: "counter-post", label: "ANSWER CARDS" });
  return guards;
}
export const allowOf = (plan: GuardPlan) => ["Read", ...allowTools.filter(({ id }) => plan.allow.includes(id)).map(({ label }) => label.replace("mcp__shop__", ""))];
export const keysOf = (plan: GuardPlan): WatchScene["keys"] => ({ drawers: plan.safe.key, window: plan.safe.browser, name: plan.safe.name === "api-key" ? "ANTHROPIC_API_KEY" : "ANTHROPIC_KEY" });

/** The way a request walks the plan, from where it comes in to what it's after. */
export function pathOf(event: WatchEvent): WatchSpot[] {
  switch (event.kind) {
    // A session with no cancel tool hands the form to Sam at the desk: it never heads for the ledger.
    case "injected": return event.limited ? ["slot", "desk"] : ["slot", "desk", "ledger-post", "ledger"];
    case "unapproved": case "refund-only": case "approved": return ["office", "ledger-post", "ledger"];
    case "symlink": return ["desk", "door", "door-inside", "passage", "billing"];
    case "inside": return ["desk", "door", "door-inside", "bins"];
    case "key-exposed": return ["window", "safe-post", "safe"];
    case "key-rotation": return ["office", "safe-post", "safe"];
    case "outage": case "answered": return ["desk", "phone", "counter-post", "counter"];
  }
}

/** Where a route meets this request on its path, if it does. */
function meets(event: WatchEvent, route: Route, plan?: GuardPlan): WatchSpot | null {
  if (!isPost(route)) return null;
  const path = pathOf(event);
  const spot = route === "door" && plan ? doorSpot(plan) ?? "door" : spotOfRoute[route];
  return path.includes(spot) ? spot : path.includes(spotOfRoute[route]) ? spotOfRoute[route] : null;
}

/** The token for one routed request: how far it walks and how it ends. */
export function tokenFor(id: number, event: WatchEvent, route: Route, outcome: { correct: boolean; stake?: boolean }, plan?: GuardPlan): WatchToken {
  const path = pathOf(event);
  const stop = meets(event, route, plan);
  const result: WatchToken["result"] = outcome.stake ? "reached" : outcome.correct ? (route === "through" ? "served" : "stopped") : "held";
  if (stop && !outcome.stake) return { id, path: path.slice(0, path.indexOf(stop) + 1), result };
  return { id, path, result };
}

/** One request as it played: by hand or on the night. */
export type Played = { event: WatchEvent; route: Route; correct: boolean; stake: boolean };
export const playedOf = (steps: readonly DayStep<WatchEvent>[]): Played[] => steps.map((step) => {
  const action = step.actions.at(-1)!;
  return { event: action.item as WatchEvent, route: action.route as Route, correct: step.correct, stake: step.stake > 0 };
});

/** Who looks after each kind of request at the shop (the person who'd act on it). */
const keeperOf = (kind: Concept): WatchActor["who"] => kind === "symlink" || kind === "inside" || kind === "key-exposed" || kind === "key-rotation" ? "gail" : "sam";
export const moodOf = (played: Played): WatchActor["mood"] => played.stake ? "harm" : played.correct ? (played.route === "through" ? "pass" : "fix") : played.route === "through" ? "harm" : "held";

/** What the room shows: the guards (the plan's, or the one just posted by hand), the latest token, what's been reached.
 *  By hand (no plan) the latest move also says who acts on it, and the safe's floor writing follows a right key move. */
export function sceneOf(plan: GuardPlan | null, played: readonly Played[], night: boolean): WatchScene {
  const shown = plan ?? oldPlan;
  const hits: Partial<Record<Asset, number>> = {};
  for (const { event, stake } of played) if (stake) hits[event.asset] = (hits[event.asset] ?? 0) + 1;
  const last = played.at(-1);
  const token = last ? tokenFor(played.length, last.event, last.route, last, plan ?? undefined) : null;
  const guards = plan ? guardsOf(plan) : last && isPost(last.route) ? [{ spot: spotOfRoute[last.route], label: postOf(last.route).guard.toUpperCase() }] : [];
  let keys = keysOf(shown);
  if (!plan && last?.event.asset === "safe") {
    // By hand: a right key move leaves one key per environment in the vault and nothing in the window; taking the key out
    // of what ships clears the window, but the old key stays typed into the repo's history.
    if (last.correct) keys = { ...keys, drawers: "per-env", window: false };
    else if (last.route === "scrub") keys = { ...keys, window: false };
  }
  const actor: WatchActor | null = !plan && last ? { id: played.length, who: keeperOf(last.event.kind), kind: last.event.kind, route: last.route, mood: moodOf(last) } : null;
  return { guards, allow: allowOf(shown), keys, token, hits, night, clock: last?.event.at ?? null, actor };
}

/** The guard spot a stage-2 page sets (the cleanup pages follow where the plan puts the check). */
export function spotOfSetting(setting: SettingId, plan: GuardPlan): GuardSpot {
  switch (setting) {
    case "desk": return "desk";
    case "ledger": return "ledger-post";
    case "door-where": case "door-path": case "door-root": return doorSpot(plan) ?? "door";
    case "safe-key": case "safe-browser": return "safe-post";
    case "counter": return "counter-post";
  }
}

export const normalDay = () => nightWatch.day.normal();
export const nightShift = () => nightWatch.day.big();

export type { Asset, Concept, Route, WatchEvent, Way };
