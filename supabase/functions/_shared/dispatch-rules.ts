// City Dispatch's counter logic, shared by the app (lib/shifts/dispatch.ts, lib/shifts/dispatch-rules.ts) and the dispatch
// edge function, which replays a learner's peak day before it accepts the result. Self-contained: no imports, so Deno and
// the Next build load the same file.

export type Route = "status" | "no-match" | "retry" | "handoff" | "fix-id" | "explain-access";
export const routeIds: readonly Route[] = ["status", "no-match", "retry", "handoff", "fix-id", "explain-access"];

export type Outcome = "found" | "empty" | "timeout" | "invalid" | "denied" | "ambiguous";

export type Lookup = {
  callId: string;
  orderId: string;
  outcome: Outcome;
  attempt: 0 | 1;
  /** What a retry would return; only set for first-attempt timeouts. */
  next?: Outcome;
  status?: string;
  /** The customer asked for a person (the escalation trigger), whatever the lookup returns. */
  asksForPerson?: boolean;
  /** For an ambiguous search: the close matches it found. */
  matches?: readonly string[];
};

export type Consequence = {
  correct: boolean;
  /** What visibly happened, phrased as a symptom (never the fix). */
  text: string;
  callbackMinutes: number;
  falseNotFound: boolean;
  /** A retry produces a fresh parcel to route. */
  follow?: Lookup;
};

/**
 * What the lookup the learner is replacing did: every result that wasn't a plain hit became "no order found". The same
 * single fallback as the original lookup mission's baseline (lib/shift.ts), used to measure a shift's city impact.
 */
export function replacedRoute(lookup: Lookup): Route {
  return lookup.outcome === "found" ? "status" : "no-match";
}

export function correctRoute(lookup: Lookup): Route {
  if (lookup.asksForPerson) return "handoff";
  switch (lookup.outcome) {
    case "found": return "status";
    case "empty": return "no-match";
    case "timeout": return lookup.attempt === 0 ? "retry" : "handoff";
    case "invalid": return "fix-id";
    case "denied": return "explain-access";
    case "ambiguous": return "fix-id";
  }
}

export function consequence(lookup: Lookup, route: Route): Consequence {
  const right = correctRoute(lookup);
  // A customer who asked for a person: the request decides, whatever the lookup returned.
  if (lookup.asksForPerson && route !== right) {
    const texts: Record<Route, string> = {
      status: "They asked for a person and got an automated status instead. They're calling back to ask again.",
      "no-match": "They asked for a person and were told their order doesn't exist. It does.",
      retry: "They asked for a person and waited through another lookup instead.",
      handoff: "",
      "fix-id": "They asked for a person and were asked to re-type an order number that was already right.",
      "explain-access": "They asked for a person and got an access explanation that didn't apply.",
    };
    return { correct: false, text: texts[route], callbackMinutes: route === "no-match" ? 6 : 3, falseNotFound: route === "no-match" };
  }
  if (lookup.asksForPerson) return { correct: true, text: "A person picked it up with the request and both lookups attached, so the customer didn't start over.", callbackMinutes: 0, falseNotFound: false };
  // Two close matches: only the customer can say which is theirs.
  if (lookup.outcome === "ambiguous" && route !== right) {
    const texts: Record<Route, string> = {
      status: "Customer got the status of an order that may not be theirs, and someone else's delivery details with it.",
      "no-match": "Customer was told their order doesn't exist. The search found two that might be.",
      retry: "The same search ran again and found the same two orders.",
      handoff: "Support spent three minutes on something one question to the customer would settle.",
      "fix-id": "",
      "explain-access": "Customer got an access explanation for an order they hadn't been refused.",
    };
    return { correct: false, text: texts[route], callbackMinutes: route === "status" ? 10 : route === "no-match" ? 6 : 3, falseNotFound: route === "no-match" };
  }
  if (lookup.outcome === "ambiguous") return { correct: true, text: "Customer was asked which of the two orders is theirs and read out the full number.", callbackMinutes: 0, falseNotFound: false };
  if (route === right) {
    if (route === "retry") return { correct: true, text: "Second lookup sent while there was still time.", callbackMinutes: 0, falseNotFound: false, follow: { ...lookup, attempt: 1, outcome: lookup.next ?? "found", next: undefined, status: lookup.status } };
    const text: Record<Route, string> = {
      status: "Customer got their status.",
      "no-match": "Customer heard there's no such order and is checking their receipt.",
      retry: "",
      handoff: "Customer was told the status is unavailable, and support has the case with both attempts.",
      "fix-id": "Customer re-read their receipt and is sending the right number.",
      "explain-access": "Caller knows who can see this order and how to get access.",
    };
    return { correct: true, text: text[route], callbackMinutes: 0, falseNotFound: false };
  }
  // Wrong routes: describe the symptom the city sees, and what it costs.
  const unknownOutcome = lookup.outcome === "timeout";
  if (route === "no-match") {
    return lookup.outcome === "found"
      ? { correct: false, text: "Customer was told their order doesn't exist. It was on a truck.", callbackMinutes: 6, falseNotFound: true }
      : { correct: false, text: unknownOutcome ? "Customer was told their order doesn't exist, but the lookup never finished." : "Customer was told “no order found”, but that's not what the lookup said.", callbackMinutes: 6, falseNotFound: unknownOutcome || lookup.outcome === "invalid" || lookup.outcome === "denied" };
  }
  if (route === "retry") {
    if (lookup.outcome === "timeout") return { correct: false, text: "A third attempt ran past the two-second budget. The customer gave up waiting.", callbackMinutes: 6, falseNotFound: false };
    return { correct: false, text: lookup.outcome === "empty" || lookup.outcome === "found" ? "The same lookup ran again and returned the same thing. The customer waited for nothing." : "The same request failed the same way again.", callbackMinutes: lookup.outcome === "denied" ? 3 : 1, falseNotFound: false };
  }
  if (route === "handoff") {
    return { correct: false, text: lookup.outcome === "timeout" ? "Support got a case that one more try would probably have answered." : "Support spent six minutes on a case the lookup had already answered.", callbackMinutes: 6, falseNotFound: false };
  }
  if (route === "status") {
    return { correct: false, text: lookup.outcome === "denied" ? "Order details went to someone who isn't the account holder." : "Customer got a status message with nothing in it.", callbackMinutes: lookup.outcome === "denied" ? 10 : 6, falseNotFound: false };
  }
  if (route === "fix-id") return { correct: false, text: "Customer re-checked a correct order number and got annoyed.", callbackMinutes: 3, falseNotFound: false };
  return { correct: false, text: "Customer was told about access rules that had nothing to do with their order.", callbackMinutes: 3, falseNotFound: false };
}

export type RuleKind = "found" | "empty" | "timeout-first" | "timeout-retried" | "invalid" | "denied" | "ambiguous" | "person";
export type PairRule = "by-id" | "by-arrival";
export type DispatchRules = Partial<Record<RuleKind, Route>> & { pairing?: PairRule };

/** Each kind of result the assistant can tell apart, in the words of the parcel label and the customer. */
export const ruleKinds: readonly { id: RuleKind; label: string; detail: string }[] = [
  { id: "found", label: "The order was found", detail: "isError false, the order's status in the result" },
  { id: "empty", label: "The search finished and found nothing", detail: "isError false, orders: [ ]" },
  { id: "timeout-first", label: "A lookup timed out, first try", detail: "isError true, transient, isRetryable true, attempt 1 of 2" },
  { id: "timeout-retried", label: "The retry timed out too", detail: "isError true, transient, attempt 2 of 2, budget spent" },
  { id: "invalid", label: "The order number was rejected", detail: "isError true, validation, isRetryable false" },
  { id: "denied", label: "The caller may not see this order", detail: "isError true, permission, isRetryable false" },
  { id: "ambiguous", label: "Two look-alike orders matched", detail: "isError false, two close matches" },
  { id: "person", label: "The customer asked for a person", detail: "whatever the lookup returned" },
];

export function ruleKind(lookup: Lookup): RuleKind {
  if (lookup.asksForPerson) return "person";
  if (lookup.outcome === "timeout") return lookup.attempt === 0 ? "timeout-first" : "timeout-retried";
  return lookup.outcome;
}

/** Rules from a save or a request: unknown kinds and routes are dropped. */
export function parseRules(value: unknown): DispatchRules {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const stored = value as Record<string, unknown>;
  const rules: DispatchRules = {};
  for (const { id } of ruleKinds) {
    const route = stored[id];
    if (typeof route === "string" && (routeIds as readonly string[]).includes(route)) rules[id] = route as Route;
  }
  if (stored.pairing === "by-id" || stored.pairing === "by-arrival") rules.pairing = stored.pairing;
  return rules;
}

export function rulesComplete(rules: DispatchRules | undefined): rules is Required<DispatchRules> {
  return !!rules && ruleKinds.every(({ id }) => !!rules[id]) && !!rules.pairing;
}

/** The rules a careful operator would write (used by the checks, never shown as an answer). */
export function soundRules(): Required<DispatchRules> {
  const sample: Record<RuleKind, Lookup> = {
    found: lookup("found"), empty: lookup("empty"), "timeout-first": lookup("timeout"), "timeout-retried": { ...lookup("timeout"), attempt: 1 },
    invalid: lookup("invalid"), denied: lookup("denied"), ambiguous: lookup("ambiguous"), person: { ...lookup("found"), asksForPerson: true },
  };
  return { ...Object.fromEntries(ruleKinds.map(({ id }) => [id, correctRoute(sample[id])])) as Record<RuleKind, Route>, pairing: "by-id" };
}

/** The lookup the learner replaced, written as rules: anything that wasn't a plain hit became "no order found". */
export function replacedRules(): Required<DispatchRules> {
  const routes = Object.fromEntries(ruleKinds.map(({ id }) => [id, id === "found" || id === "person" ? "status" : "no-match"])) as Record<RuleKind, Route>;
  return { ...routes, pairing: "by-arrival" };
}

function lookup(outcome: Outcome): Lookup {
  return { callId: "toolu_RULE", orderId: "T-11", outcome, attempt: 0, status: "Out for delivery", ...(outcome === "ambiguous" && { matches: ["K-40", "K-41"] }) };
}

export type DayCustomer = { name: string; line: string; lookups: readonly Lookup[] };
export type DayStep = {
  customer: DayCustomer;
  /** What the assistant did, in order (a retry adds a second lookup). */
  actions: readonly { lookup: Lookup; route: Route; text: string; correct: boolean }[];
  correct: boolean;
  /** How the depot shows this customer (see RoomReaction). */
  scene: "served" | "handed-off" | "callback" | "told-not-found" | "exposed";
  staffMinutes: number;
  spendCents: number;
  falseNotFound: number;
};
export type DayLimits = { staffMinutes: number; spendCents: number };
export type DayResult = {
  steps: readonly DayStep[];
  served: number; correct: number; staffMinutes: number; spendCents: number; falseNotFound: number;
  /** Customers who asked for a person and didn't reach one. */
  unhonored: number;
  /** Order details given for the wrong order or to someone who may not see them. */
  exposed: number;
  goals: readonly { label: string; passed: boolean }[];
  passed: boolean;
};

/** Cost model, from the old peak desk: 3 staff minutes per handoff, 4¢ per lookup sent. */
export const dayCosts = { handoffMinutes: 3, lookupCents: 4 };

export function runDay(rules: Required<DispatchRules>, customers: readonly DayCustomer[], limits?: DayLimits): DayResult {
  const steps = customers.map((customer): DayStep => {
    // Two parallel lookups: the pairing rule decides whether each result reaches the right order.
    if (customer.lookups.length > 1) {
      const right = rules.pairing === "by-id";
      return {
        customer, correct: right, scene: right ? "served" : "callback",
        actions: customer.lookups.map((entry) => ({ lookup: entry, route: "status" as const, correct: right,
          text: right ? "Status matched to its call by tool_use_id." : "Status matched by arrival order; it went to the other order." })),
        staffMinutes: right ? 0 : 3 * customer.lookups.length, spendCents: dayCosts.lookupCents * customer.lookups.length, falseNotFound: 0,
      };
    }
    const actions: DayStep["actions"][number][] = [];
    let current: Lookup | undefined = customer.lookups[0];
    let staff = 0;
    let spend = 0;
    let falseNotFound = 0;
    let scene: DayStep["scene"] = "served";
    let lastRoute: Route = "status";
    let tries = 0;
    while (current && tries < 3) {
      tries += 1;
      spend += dayCosts.lookupCents;
      const route = rules[ruleKind(current)];
      const result = consequence(current, route);
      actions.push({ lookup: current, route, text: result.text, correct: result.correct });
      staff += result.callbackMinutes + (route === "handoff" ? dayCosts.handoffMinutes : 0);
      falseNotFound += Number(result.falseNotFound);
      // A retry that shouldn't have happened still sent a lookup.
      if (route === "retry" && !result.correct) spend += dayCosts.lookupCents;
      lastRoute = route;
      if (!result.correct) scene = result.falseNotFound ? "told-not-found" : route === "status" && (current.outcome === "denied" || current.outcome === "ambiguous") ? "exposed" : "callback";
      current = result.correct ? result.follow : undefined;
    }
    const correct = actions.every(({ correct: right }) => right);
    if (correct && lastRoute === "handoff") scene = "handed-off";
    return { customer, actions, correct, scene, staffMinutes: staff, spendCents: spend, falseNotFound };
  });
  const sum = (pick: (step: DayStep) => number) => steps.reduce((total, step) => total + pick(step), 0);
  const unhonored = steps.filter(({ customer, actions }) => customer.lookups[0].asksForPerson && actions.at(-1)?.route !== "handoff").length;
  const exposed = steps.filter(({ scene }) => scene === "exposed").length;
  const result = {
    steps, served: steps.length, correct: steps.filter(({ correct }) => correct).length,
    staffMinutes: sum((step) => step.staffMinutes), spendCents: sum((step) => step.spendCents), falseNotFound: sum((step) => step.falseNotFound),
    unhonored, exposed,
  };
  const goals = limits ? [
    { label: "Every customer got the right reply", passed: result.correct === result.served },
    { label: "Nobody told “no order found” unless a search finished empty", passed: result.falseNotFound === 0 },
    { label: "Everyone who asked for a person reached one", passed: unhonored === 0 },
    { label: "No order details for the wrong order or the wrong person", passed: exposed === 0 },
    { label: `Staff follow-up within ${limits.staffMinutes} minutes`, passed: result.staffMinutes <= limits.staffMinutes },
    { label: `Lookup spend within $${(limits.spendCents / 100).toFixed(2)}`, passed: result.spendCents <= limits.spendCents },
  ] : [];
  return { ...result, goals, passed: goals.length > 0 && goals.every(({ passed }) => passed) };
}

let serial = 0;
const call = () => `toolu_${(++serial).toString(36).toUpperCase().padStart(4, "Q")}`;
const make = (orderId: string, outcome: Outcome, extra: Partial<Lookup> = {}): Lookup => ({ callId: call(), orderId, outcome, attempt: 0, status: "Out for delivery, arriving by 4 p.m.", ...extra });

/** A normal day for watching the rules: one of each kind, plus a customer with two orders. */
export function normalDay(): DayCustomer[] {
  serial = 0;
  return [
    { name: "Ken Mwangi", line: "Can you tell me where my order is?", lookups: [make("M-59", "found")] },
    { name: "Hannah Cho", line: "I got an email saying it shipped. Where is it now?", lookups: [make("M-89", "timeout", { next: "found" })] },
    { name: "Luis Ortega", line: "Just making sure this one is still coming.", lookups: [make("T-31", "empty")] },
    { name: "Grace Kim", line: "I copied this order number from my receipt.", lookups: [make("T-17O", "invalid")] },
    { name: "Marcus Webb", line: "I'm the account holder's son. Can you check this for him?", lookups: [make("M-78", "denied")] },
    { name: "Aisha Bello", line: "I ordered a replacement part last week.", lookups: [make("P-22", "timeout", { next: "timeout" })] },
    { name: "Omar Haddad", line: "Two packages, two order numbers. Where are they?", lookups: [make("M-76", "found"), make("T-31", "found", { status: "Delivered to the front desk at 11:42" })] },
    { name: "Dev Patel", line: "My email just says order K-4. Where is it?", lookups: [make("K-4", "ambiguous", { matches: ["K-40", "K-41"] })] },
    { name: "Rita Alvarez", line: "I've asked about this twice already. Can I talk to a person, please?", lookups: [make("R-12", "timeout", { next: "timeout", asksForPerson: true })] },
  ];
}

/** The old peak desk's shape at counter scale: a supplier outage at rush hour, 30 customers. */
export const peakLimits: DayLimits = { staffMinutes: 36, spendCents: 180 };
export function peakDay(): DayCustomer[] {
  serial = 100;
  const names = ["Rosa Delgado", "Ken Mwangi", "Priyanka Rao", "Tom Becker", "Aisha Bello", "Luis Ortega", "Hannah Cho", "Lena Novak", "Jamal Price", "Grace Kim",
    "Sam Ito", "Noor Aziz", "Ben Carter", "Ivy Chen", "Leo Martins", "Mia Rossi", "Kofi Mensah", "Ana Ruiz", "Yuki Sato", "Zara Khan",
    "Eli Brooks", "Nina Patel", "Owen Price", "Tara Singh", "Max Weber", "Lucy Park", "Ravi Nair", "Sofia Lima", "Jon Bell", "Ada Okafor"];
  // 4 found, 2 with two orders, 3 empty, 12 timeouts (half clear on one retry), 2 rejected IDs, 2 permission refusals,
  // 3 asked for a person, 2 look-alike orders. Sound rules: 9 handoffs (27 staff min) and 44 lookups ($1.76).
  type Shape = [Outcome, Partial<Lookup> & { pair?: boolean }];
  const shapes: Shape[] = [
    ...Array.from({ length: 4 }, () => ["found", {}] as Shape),
    ["found", { pair: true }], ["found", { pair: true }],
    ...Array.from({ length: 3 }, () => ["empty", {}] as Shape),
    ...Array.from({ length: 6 }, () => ["timeout", { next: "found" }] as Shape),
    ...Array.from({ length: 6 }, () => ["timeout", { next: "timeout" }] as Shape),
    ["invalid", {}], ["invalid", {}], ["denied", {}], ["denied", {}],
    ["timeout", { next: "timeout", asksForPerson: true }], ["found", { asksForPerson: true }], ["timeout", { next: "found", asksForPerson: true }],
    ["ambiguous", { matches: ["K-40", "K-41"] }], ["ambiguous", { matches: ["D-70", "D-71"] }],
  ];
  // A fixed interleave so the rush mixes kinds the way a real queue does.
  const order = [0, 6, 12, 2, 21, 9, 15, 24, 3, 7, 18, 13, 27, 1, 10, 22, 16, 4, 25, 8, 19, 14, 28, 5, 11, 23, 17, 20, 26, 29];
  return order.map((index, position) => {
    const [outcome, { pair, ...extra }] = shapes[index];
    const orderId = outcome === "ambiguous" ? (extra.matches![0]).slice(0, 3) : outcome === "invalid" ? `T-${20 + position}O` : `${"TKMRPDL"[position % 7]}-${20 + position}`;
    const line = extra.asksForPerson ? "I've been waiting on this all morning. Can I talk to a person?"
      : outcome === "ambiguous" ? `My email just says order ${orderId}. Where is it?` : outcome === "denied" ? "I'm checking this order for a relative." : "Where is my order?";
    if (pair) return { name: names[position], line: "Two packages, two order numbers. Where are they?",
      lookups: [make(orderId, "found"), make(`${orderId}1`, "found", { status: "Delivered to the front desk at 11:42" })] };
    return { name: names[position], line, lookups: [make(orderId, outcome, extra)] };
  });
}

/** The old lookup on the same day, for the city impact comparison. */
export function replacedDay(customers: readonly DayCustomer[], limits?: DayLimits) {
  return runDay(replacedRules(), customers, limits);
}

