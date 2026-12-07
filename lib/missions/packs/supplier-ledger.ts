// Juniper Kitchen · "Validate supplier invoices" (CCDV-F 6.3 Use structured output and defensive parsing, with the stop
// reason half of 2.1 Apply Messages API mechanics), played on an adding machine and a ledger.
// Suppliers email a scan of every invoice. The importer sends each scan to Claude with output_config.format and the
// invoice schema, gets Claude's reading back as JSON, and posts it (writes it into Lina's ledger). The paper copies are
// filed in the back, so the importer, and the learner in its place, judges a reading only by what the reading shows: how
// the reply ended, whether there is a total, and whether the tape (Claude's lines added up) equals Claude's total. A first
// mismatch goes back to Claude once with what the check found; if the same figures come back they are the supplier's,
// and both totals go to Arturo. An empty total with a reason is phoned in; a reply cut off at max_tokens is asked for
// again with a higher limit. The paper copy is revealed only after the move.
// Stage 2 is the posting card on the till: the form Claude fills in (the schema), how the check adds the lines, and one
// row per thing the importer can see. Stage 3 is month-end close. Replaces the supplier-invoices workbench under its own
// mission id. People, invoices, suppliers, amounts, the ledger procedure and the smudged totals come from
// lib/labs/claude/supplier-invoices.ts, lib/claude/cases/developer.ts, lib/claude/mission-experiences.ts and
// lib/claude/assignment-followups.ts; invoices 6xx vary them for more days. Facts: research/mission-briefs/supplier-ledger.md §2.
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

/** What the supplier's paper and Claude's reading turn up for one invoice (known to the pack, never to the importer). */
export type Concept = "agree" | "adjust" | "over" | "under" | "misread" | "smudged" | "cutoff";
/** What the importer can see in a reading: the rows of the posting card. */
export type Kind = "matches" | "mismatch" | "stillOff" | "blank" | "cutoff";
export type Route = "post" | "flag" | "overwrite" | "retry" | "rerequest" | "call";
/** The form Claude fills in: a total always, a total or empty with a reason, or no total at all. */
export type Form = "required" | "nullable" | "none";
/** How the check adds a reading's lines: every line to the cent, charges of a dollar or more only, or within $5. */
export type Adds = "every" | "charges" | "within";

export type Line = readonly [item: string, cents: number];
/** The supplier's paper copy: its lines and the total it prints (null where the print is a smudge). */
export type Invoice = { id: string; supplier: string; lines: readonly Line[]; printed: number | null };

/** One reading of one invoice, as Claude returned it, with the supplier's paper it was read from (filed in the back). */
export type Reading = {
  id: string;
  concept: Concept;
  invoice: Invoice;
  /** The lines Claude's JSON holds (complete ones only, when the reply was cut off). */
  read: readonly Line[];
  /** total_cents in Claude's JSON (null when unreadable, or when the reply stopped before it). */
  total: number | null;
  /** total_status in Claude's JSON ("computed" when the form has no total; null when the reply stopped before it). */
  status: "printed" | "unreadable" | "computed" | null;
  stop: "end_turn" | "max_tokens";
  /** The last characters of a cut-off reply, computed from the limit. */
  cut?: string;
  /** What Claude misread, for the outcome text (never shown before the learner acts). */
  slip?: string;
  /** What happened before this reading came back (a send-back, a fresh request). */
  after?: string;
  /** This reading came back from one send-back with what the check found. */
  retried?: boolean;
  /** The reading that was sent back, for "More details". */
  before?: { read: readonly Line[]; total: number | null };
  /** The concept of the reading this one followed (a misread that came back fixed). */
  origin?: Concept;
  /** The form this reading was written to (absent means the nullable form, the pack's default). */
  schema?: Form;
  /** The form required a number for a total Claude couldn't read, so Claude wrote one. */
  forced?: boolean;
  /** The reading that comes back once this one is handled right. */
  next?: Reading;
};

const lina: Speaker = { name: "Lina Ortiz", role: "Restaurant owner", portrait: "lina" };
const arturo: Speaker = { name: "Arturo Silva", role: "Bookkeeper", portrait: "arturo" };

export const routes = [
  { id: "post", label: "Post it as Claude read it", hint: "Claude's lines and total_cents go in the ledger" },
  { id: "flag", label: "Hold it for Arturo with both totals", hint: "He pulls the paper copy from the file: 3 of his minutes" },
  { id: "overwrite", label: "Post the tape's sum as the total", hint: "The ledger takes the figure the adding machine printed" },
  { id: "retry", label: "Send it back with the check's result", hint: "Claude reads the scan again, told what the tape found: 2¢" },
  { id: "rerequest", label: "Ask again with a higher token limit", hint: "The same request with max_tokens 1024 instead of 120: 3¢" },
  { id: "call", label: "Hold it and phone the supplier", hint: "Arturo phones them for the total they printed" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

// `examTerm` says what the skill is about here, in plain words, never the rule: the skill chip shows it before the
// first move (components/missions/exam-skills.tsx), so a rule there would be the answer key. The rules come after a
// move (the desk's rightRule and missNote) and in the day's recap.
const conceptNotes: ShiftContent<Concept, Reading>["conceptNotes"] = {
  agree: {
    title: "A reading that adds up",
    note: "Every line rung, and the tape equals Claude's total. That's the check passing, so it posts without me. Holding these too just hands me the whole pile.",
    examTerm: "Checking that Claude's lines add up to its total before anything posts", objective: "6.3",
  },
  adjust: {
    title: "A credit line or a one-cent line",
    note: "Returned crates come off the bill, so they ring as minus, and a 1¢ paper bag still counts. Add every line exactly as printed and these match.",
    examTerm: "Adding credit and one-cent lines the way the supplier printed them", objective: "6.3",
  },
  over: {
    title: "The supplier's own total is too high",
    note: "The form check passes on a wrong total: a schema can't say a total equals its lines. From the reading alone, Claude's slip and a supplier's mistake look the same, so send it back once, asking Claude to re-read both figures exactly as printed. Asking it to make them agree invites it to change a figure it read right. Same figures back? Both totals go to Arturo.",
    examTerm: "A total that passes the form check but doesn't match its lines", objective: "6.3",
  },
  under: {
    title: "The supplier's own total is too low",
    note: "Lower isn't luckier: the books still don't match the goods, and they'll bill the rest later. One send-back asking for both figures as printed, then both totals to Arturo.",
    examTerm: "A total that passes the form check but doesn't match its lines", objective: "6.3",
  },
  misread: {
    title: "Claude got a line wrong",
    note: "Sent back with exactly what didn't add up, Claude read the scan again and fixed its own line. A vague 'try again' would likely repeat the slip.",
    examTerm: "Sending a reading back with what the check found", objective: "6.3",
  },
  smudged: {
    title: "A total nobody can read",
    note: "The print is a smudge, and Claude left the total empty with a reason instead of inventing one. That only works because its form allows an empty total. Get the real figure from the supplier.",
    examTerm: "What Claude may write when the scan shows no total", objective: "6.3",
  },
  cutoff: {
    title: "A reply that ran out of room",
    note: "Claude stopped mid-line: the importer allows 120 tokens (the small pieces Claude writes in), and a ten-line weekly order needs more. First, notice it: read stop_reason before parsing anything. Then ask again with a higher limit. A bigger limit on its own only makes cut-offs rarer; it never catches the next one.",
    examTerm: "Reading how Claude's reply ended before parsing it", objective: "2.3",
  },
};

// ---- The invoices ----------------------------------------------------------------------------------------------------

const inv = (id: string, supplier: string, lines: readonly Line[], printed: number | null): Invoice => ({ id, supplier, lines, printed });
export const add = (lines: readonly Line[]) => lines.reduce((total, [, cents]) => total + cents, 0);
/** A ten-line weekly order whose printed total is its own lines' sum. */
const weekly = (id: string, supplier: string, lines: readonly Line[]): Invoice => inv(id, supplier, lines, add(lines));

/** Paper copies by what they turn up (the lab's weeks 47 and 48, with month-end invoices 6xx for full days). */
const invoices = {
  agree: [
    inv("302", "Mill & Grain", [["flour, 4 sacks", 4200], ["eggs, 6 trays", 1800]], 6000),
    inv("411", "Coast Fish", [["cod, 6 kg", 3200], ["mussels, 3 kg", 1450], ["delivery fee", 500]], 5150),
    inv("415", "Coast Fish", [["hake, 4 kg", 2800], ["delivery fee", 900]], 3700),
    inv("527", "Dairy Row", [["butter, 4 kg", 3600], ["cream, 8 L", 1500]], 5100),
    inv("601", "Hill Bakery", [["sourdough loaves, 30", 3600], ["brioche buns, 60", 1800]], 5400),
    inv("602", "Orchard Lane", [["apples, 2 crates", 3400], ["pears, 3 crates", 4500]], 7900),
    inv("603", "Spice Yard", [["paprika, 1 kg", 1400], ["bay leaves, 200 g", 650]], 2050),
    inv("604", "Harbor Produce", [["onions, 3 sacks", 2700], ["parsley, 12 bunches", 960]], 3660),
    inv("605", "Mill & Grain", [["rye flour, 2 sacks", 2300], ["oats, 1 sack", 1250]], 3550),
    inv("606", "Dairy Row", [["milk, 40 L", 3200], ["yogurt, 6 tubs", 1500]], 4700),
    inv("607", "Coast Fish", [["salmon, 3 kg", 4800], ["delivery fee", 500]], 5300),
    inv("608", "Hill Bakery", [["rye loaves, 20", 2050], ["dinner rolls, 100", 1750]], 3800),
  ],
  adjust: [
    inv("521", "Dairy Row", [["milk, 60 L", 4800], ["returned crates (credit)", -600]], 4200),
    inv("522", "Mill & Grain", [["semolina, 2 sacks", 1999], ["paper bag", 1]], 2000),
    inv("611", "Coast Fish", [["mussels, 4 kg", 1900], ["returned ice boxes (credit)", -300], ["delivery fee", 500]], 2100),
    inv("612", "Spice Yard", [["cumin, 1 kg", 1799], ["jar", 1]], 1800),
    inv("613", "Hill Bakery", [["baguettes, 40", 2900], ["day-old bread (credit)", -250]], 2650),
    inv("614", "Orchard Lane", [["apples, 3 crates", 5100], ["damaged crate (credit)", -850]], 4250),
    inv("615", "Harbor Produce", [["limes, 2 cases", 2499], ["twine", 1]], 2500),
  ],
  over: [
    inv("303", "Dairy Row", [["butter, 10 kg", 7900], ["cream, 12 L", 2100]], 11000),
    inv("523", "Orchard Lane", [["apples, 3 crates", 5100], ["pears, 2 crates", 3000]], 9000),
    inv("309", "Dairy Row", [["butter, 4 kg", 3000], ["cream, 9 L", 1800]], 5200),
    inv("529", "Orchard Lane", [["plums, 2 crates", 2600], ["quinces, 1 crate", 1400]], 4400),
    inv("616", "Coast Fish", [["cod, 4 kg", 2150], ["delivery fee", 500]], 3150),
    inv("617", "Mill & Grain", [["flour, 6 sacks", 6300], ["eggs, 4 trays", 1200]], 8000),
  ],
  under: [
    inv("412", "Hill Bakery", [["rye loaves, 40", 4100], ["dinner rolls, 200", 3500]], 7300),
    inv("416", "Hill Bakery", [["baguettes, 30", 2200], ["rolls, 80", 1300]], 3300),
    inv("618", "Spice Yard", [["black pepper, 2 kg", 1800], ["saffron, 10 g", 1125]], 2725),
    inv("619", "Harbor Produce", [["onions, 4 sacks", 3600], ["parsley, 10 bunches", 800]], 4000),
    inv("620", "Dairy Row", [["cream, 10 L", 1750], ["butter, 5 kg", 3950]], 5500),
  ],
  smudged: [
    inv("318", "Harbor Produce", [["lemons, 2 cases", 2450], ["herbs, 8 bunches", 1600]], null),
    inv("413", "Spice Yard", [["saffron, 20 g", 2250], ["black pepper, 1 kg", 900]], null),
    inv("524", "Harbor Produce", [["limes, 1 case", 1250], ["mint, 10 bunches", 700]], null),
    inv("419", "Spice Yard", [["cumin, 1 kg", 1800], ["chili flakes, 500 g", 650]], null),
    inv("627", "Orchard Lane", [["quinces, 2 crates", 2800], ["pears, 1 crate", 1500]], null),
  ],
  // Ten-line weekly orders: their reading is far longer than the importer's 120-token limit allows (cutoffOf).
  long: [
    weekly("628", "Harbor Produce", [["lemons, 1 case", 1225], ["limes, 1 case", 1250], ["mint, 8 bunches", 560], ["herbs, 6 bunches", 1200], ["onions, 3 sacks", 2700],
      ["parsley, 12 bunches", 960], ["carrots, 2 sacks", 1400], ["leeks, 20", 1100], ["garlic, 2 kg", 1300], ["returned crates (credit)", -300]]),
    weekly("629", "Coast Fish", [["cod, 4 kg", 2150], ["mussels, 2 kg", 980], ["hake, 3 kg", 2100], ["salmon, 2 kg", 3200], ["prawns, 1 kg", 1850],
      ["squid, 2 kg", 1400], ["clams, 2 kg", 1100], ["anchovies, 1 kg", 900], ["delivery fee", 500], ["returned ice boxes (credit)", -300]]),
    weekly("630", "Dairy Row", [["milk, 40 L", 3200], ["butter, 3 kg", 2700], ["cream, 6 L", 1050], ["yogurt, 6 tubs", 1500], ["eggs, 4 trays", 1200],
      ["crème fraîche, 2 L", 900], ["mascarpone, 2 kg", 1600], ["ricotta, 2 kg", 1100], ["parmesan, 1 kg", 2400], ["returned crates (credit)", -450]]),
    weekly("631", "Hill Bakery", [["rye loaves, 30", 3075], ["dinner rolls, 100", 1750], ["baguettes, 20", 1450], ["brioche buns, 30", 900], ["sourdough loaves, 20", 2400],
      ["focaccia, 6 trays", 1800], ["croissants, 60", 2700], ["pita, 80", 960], ["bread crumbs, 5 kg", 750], ["day-old bread (credit)", -400]]),
    weekly("632", "Mill & Grain", [["flour, 3 sacks", 3150], ["semolina, 1 sack", 1000], ["oats, 2 sacks", 2500], ["eggs, 2 trays", 600], ["rye flour, 2 sacks", 2300],
      ["cornmeal, 1 sack", 900], ["rice, 2 sacks", 2600], ["lentils, 1 sack", 1100], ["sugar, 1 sack", 1200], ["returned sacks (credit)", -200]]),
  ],
} as const satisfies Record<string, readonly Invoice[]>;

/** Readings where Claude got a line wrong; each supplier's paper adds up on its own. */
const misreads: readonly { invoice: Invoice; read: readonly Line[]; slip: string }[] = [
  { invoice: inv("621", "Coast Fish", [["cod, 5 kg", 2700], ["mussels, 2 kg", 980], ["delivery fee", 500]], 4180),
    read: [["cod, 5 kg", 2700], ["mussels, 2 kg", 980]], slip: "left out the delivery fee line" },
  { invoice: inv("622", "Dairy Row", [["milk, 50 L", 4000], ["returned crates (credit)", -450]], 3550),
    read: [["milk, 50 L", 4000], ["returned crates (credit)", 450]], slip: "read the crate credit as a charge" },
  { invoice: inv("623", "Mill & Grain", [["flour, 5 sacks", 5250], ["eggs, 3 trays", 900]], 6150),
    read: [["flour, 5 sacks", 2250], ["eggs, 3 trays", 900]], slip: "read the flour as $22.50, not $52.50" },
  { invoice: inv("624", "Hill Bakery", [["sourdough loaves, 24", 2880], ["brioche buns, 40", 1200]], 4080),
    read: [["sourdough loaves, 24", 2880], ["brioche buns, 40", 1020]], slip: "read the brioche as $10.20, not $12.00" },
  { invoice: inv("625", "Orchard Lane", [["pears, 2 crates", 3000], ["apples, 1 crate", 1700]], 4700),
    read: [["pears, 2 crates", 3800], ["apples, 1 crate", 1700]], slip: "read the pears as $38.00, not $30.00" },
  { invoice: inv("626", "Spice Yard", [["cumin, 500 g", 900], ["chili flakes, 500 g", 650]], 1550),
    read: [["cumin, 500 g", 900]], slip: "left out the chili flakes line" },
];

export const money = (cents: number) => `${cents < 0 ? "−" : ""}$${(Math.abs(cents) / 100).toFixed(2)}`;
const poss = (name: string) => name.endsWith("s") ? `${name}'` : `${name}'s`;

/** What a paper copy turns up once Claude has read it right. */
export function classify(invoice: Invoice): Exclude<Concept, "misread" | "cutoff"> {
  const sum = add(invoice.lines);
  if (invoice.printed === null) return "smudged";
  if (invoice.printed > sum) return "over";
  if (invoice.printed < sum) return "under";
  return invoice.lines.some(([, cents]) => cents < 0 || cents === 1) ? "adjust" : "agree";
}

// ---- Claude's JSON and the token limit ---------------------------------------------------------------------------------

/** The importer's max_tokens per reply, and the fresh request's. */
export const LIMIT = 120, RAISED = 1024;
/** Characters per token for this JSON: an estimate (3.0–4.0 is the plausible range; Anthropic publishes no tokenizer).
 *  Replace with a measured ratio (usage.output_tokens on a ten-line and a three-line scan); the ten-line design holds
 *  for any ratio in that range (research/mission-briefs/supplier-ledger.md §2 #9). */
export const CHARS_PER_TOKEN = 3.5;
const lineJson = ([description, cents]: Line) => JSON.stringify({ description, amount_cents: cents });

/** Claude's JSON as the importer receives it, compact. A cut-off reading shows only what came before the cut. */
export function jsonOf(item: Pick<Reading, "read" | "total" | "status" | "cut" | "stop" | "invoice">): string {
  if (item.stop === "max_tokens") return fullJson(item.invoice).slice(0, Math.round(LIMIT * CHARS_PER_TOKEN));
  const body = `{"lines":[${item.read.map(lineJson).join(",")}]`;
  return item.status === "computed" ? `${body}}` : `${body},"total_cents":${item.total === null ? "null" : item.total},"total_status":${JSON.stringify(item.status)}}`;
}
/** The whole reading of an invoice, as it would be with room to finish. */
export const fullJson = (invoice: Invoice) =>
  `{"lines":[${invoice.lines.map(lineJson).join(",")}],"total_cents":${invoice.printed === null ? "null" : invoice.printed},"total_status":"${invoice.printed === null ? "unreadable" : "printed"}"}`;

let serial = 0;
const readingId = () => `R-${(++serial).toString().padStart(3, "0")}`;

/** Claude's faithful reading of a paper (what comes back once nothing is in the way). */
export function faithful(invoice: Invoice, after?: string): Reading {
  return { id: readingId(), concept: classify(invoice), invoice, read: invoice.lines, total: invoice.printed,
    status: invoice.printed === null ? "unreadable" : "printed", stop: "end_turn", ...(after && { after }) };
}
function misreadOf(entry: (typeof misreads)[number]): Reading {
  return { id: readingId(), concept: "misread", invoice: entry.invoice, read: entry.read, total: entry.invoice.printed, status: "printed",
    stop: "end_turn", slip: entry.slip,
    next: { ...faithful(entry.invoice, "sent back once"), retried: true, origin: "misread", before: { read: entry.read, total: entry.invoice.printed } } };
}
/** A reply that hit max_tokens: the complete lines before the cut, and the cut itself, computed from the limit. */
export function cutoffOf(invoice: Invoice): Reading {
  const full = fullJson(invoice);
  const at = Math.round(LIMIT * CHARS_PER_TOKEN);
  let end = `{"lines":[`.length;
  const read: Line[] = [];
  for (const line of invoice.lines) {
    end += lineJson(line).length;
    if (end > at) break;
    read.push(line);
    end += 1;
  }
  return { id: readingId(), concept: "cutoff", invoice, read, total: null, status: null, stop: "max_tokens",
    cut: full.slice(at - 24, at), next: faithful(invoice, `asked again with max_tokens ${RAISED}`) };
}

const pickFrom = <T,>(list: readonly T[], pick: number) => list[((pick % list.length) + list.length) % list.length];

/** One reading of a concept, varied by `pick`. */
export function readingFor(concept: Concept, pick: number): Reading {
  switch (concept) {
    case "misread": return misreadOf(pickFrom(misreads, pick));
    case "cutoff": return cutoffOf(pickFrom(invoices.long, pick));
    default: return faithful(pickFrom(invoices[concept], pick));
  }
}

/** A reading written to a form: "required" makes Claude write a number for a smudge; "none" leaves the total to the
 *  lines' sum. A cut-off reply never reached the total, whatever the form. */
export function applyForm(item: Reading, form: Form): Reading {
  if (form === "nullable") return { ...item, schema: form };
  if (item.stop === "max_tokens") return { ...item, schema: form };
  if (form === "required") return item.total === null ? { ...item, schema: form, total: add(item.read), status: "printed", forced: true } : { ...item, schema: form };
  return { ...item, schema: form, total: add(item.read), status: "computed" };
}

// ---- What the importer sees ------------------------------------------------------------------------------------------

/** The tape as the check adds it. "charges" skips credits and anything under a dollar. */
export const sumOf = (lines: readonly Line[], adds: Adds = "every") => lines.reduce((total, [, cents]) => total + (adds === "charges" && cents < 100 ? 0 : cents), 0);

/**
 * The row of the posting card a reading falls under, from what the importer can see and nothing else: how the reply
 * ended, whether there is a total, whether the tape equals it, and whether it already went back once. It never reads the
 * paper copy (scripts/check-till.cjs checks that).
 */
export function observeKind(item: Pick<Reading, "stop" | "total" | "read" | "retried">, adds: Adds = "every"): Kind {
  if (item.stop === "max_tokens") return "cutoff";
  if (item.total === null) return "blank";
  const sum = sumOf(item.read, adds);
  if (adds === "within" ? Math.abs(sum - item.total) <= 500 : sum === item.total) return "matches";
  return item.retried ? "stillOff" : "mismatch";
}

export const kindOf = (item: Reading): Kind => observeKind(item, "every");

const rightOfKind: Record<Kind, Route> = { matches: "post", mismatch: "retry", stillOff: "flag", blank: "call", cutoff: "rerequest" };
export const correctRoute = (item: Reading): Route => rightOfKind[kindOf(item)];

/** The old importer: whatever Claude returned, as long as it parsed far enough, went straight into the ledger. */
export const replacedRoute = (_item: Reading): Route => "post";

// ---- The consequence model -------------------------------------------------------------------------------------------

const wrong = (minutes: number, text: string, stake = false): Outcome<Reading> => ({ correct: false, minutes, text, ...(stake && { stake }) });

export function consequence(item: Reading, route: Route): Outcome<Reading> {
  const { id, supplier } = item.invoice;
  const tape = add(item.read);
  const printed = item.invoice.printed;
  const shown = printed === null ? "a smudge" : money(printed);
  const n = item.read.length;
  const k = item.concept;
  const fits = k === "agree" || k === "adjust";
  // A follow-up keeps the form its reading was written to.
  const formed = (next: Reading | undefined) => next && item.schema ? applyForm(next, item.schema) : next;

  // The form made Claude write a number for a smudged total: whatever happens next, it rests on a figure nobody printed.
  if (item.forced) {
    if (route === "post") return wrong(6, `Posted ${id} at ${money(item.total!)}, a total ${supplier} never printed: the form made Claude write a number, and the one it wrote adds up.`, true);
    return wrong(3, `The form made Claude write ${money(item.total!)} for a smudged total, so nothing the importer did next could tell it was invented.`);
  }
  // The form has no total: the lines' sum stands in for whatever the supplier printed.
  if (item.status === "computed") {
    if (fits) {
      if (route === "post") return { correct: true, minutes: 0, text: `Posted ${id} at the lines' sum, ${money(tape)}. It happens to be what ${supplier} printed.` };
      return consequence({ ...item, status: "printed", schema: undefined, total: printed }, route);
    }
    if (route === "post") return wrong(5, printed === null
      ? `Posted ${id} at the lines' sum, ${money(tape)}, a number nobody printed: the form had no total. ${supplier} came to the back door to dispute it.`
      : `Posted ${id} at the lines' sum, ${money(tape)}: the form had no total, so the check had nothing to compare. ${supplier} printed ${shown} and is at the back door.`, true);
    return wrong(3, `With no total on the form, the check had nothing to catch: ${id} looked like it added up.`);
  }

  if (route === correctRoute(item)) {
    switch (route) {
      case "post": {
        const credit = item.read.find(([, cents]) => cents < 0), penny = item.read.find(([, cents]) => cents === 1);
        const text = credit ? `Posted ${id} as Claude read it: ${money(tape)}, the credit rung as minus. The tape and Claude's total agree.`
          : penny ? `Posted ${id} as Claude read it: ${money(tape)}, the 1¢ ${penny[0]} counted too. The tape and Claude's total agree.`
          : `Posted ${id} as Claude read it: ${n} lines, ${money(tape)}. The tape and Claude's total agree.`;
        return { correct: true, minutes: 0, text };
      }
      case "retry": {
        // Neutral and tied to the scan: asking Claude to make the figures agree would invite it to change one it read right.
        const note = `Sent back with the check's result: “lines add to ${money(tape)}, total_cents says ${money(item.total!)}; re-read both from the scan, exactly as printed”.`;
        if (k === "misread") return { correct: true, minutes: 0, text: `${note} Claude read the scan again and fixed its line.`, follow: formed(item.next) };
        return { correct: true, minutes: 0, text: `${note} Claude read ${poss(supplier)} scan again.`,
          follow: formed({ ...faithful(item.invoice, "sent back once"), retried: true, before: { read: item.read, total: item.total } }) };
      }
      case "flag": return { correct: true, minutes: 0, text: `Held for Arturo with both totals: ${supplier} printed ${shown}, the lines add to ${money(tape)}. He takes it up with them; their figure stays as printed.` };
      case "call": return { correct: true, minutes: 0, text: `Held, and Arturo phoned ${supplier}. They'll read him the total they printed; Claude's empty total stays empty until then.` };
      case "rerequest": return { correct: true, minutes: 0, text: `Asked again with max_tokens ${RAISED}, room for every line. The whole reading came back: ${item.invoice.lines.length} lines and a total, ready for the check.`, follow: formed(item.next) };
      default: break;
    }
  }

  const kind = kindOf(item);
  const diff = printed === null ? 0 : Math.abs(printed - tape);
  const postedWrong = () => k === "misread"
    ? `Posted as Claude read it. It passed the form check, but its lines add to ${money(tape)} under a ${shown} total. Claude ${item.slip}, and the ledger now holds that.`
    : k === "under" ? `Posted as Claude read it. It passed the form check, but its lines add to ${money(tape)} over a ${shown} total. Lina would pay ${supplier} ${money(diff)} less, and they'll bill the rest later.`
    : `Posted as Claude read it. It passed the form check, but its lines add to ${money(tape)} under a ${shown} total. Lina would pay ${supplier} ${money(diff)} more than the goods.`;
  switch (kind) {
    case "matches":
      switch (route) {
        case "flag": return wrong(3, `Held for Arturo. He pulled the paper: it matched. His time, on an invoice the check had already passed.`);
        case "retry": return wrong(1, `Sent back with the check's result, but nothing was wrong. The same reading came back, and ${id} waited a round for nothing.`);
        case "overwrite": return wrong(2, `Posted with the tape's sum as the total, ${money(tape)}, marked as computed. Same figure, but Arturo had to re-mark it as ${poss(supplier)} printed total.`);
        case "rerequest": return wrong(1, `Asked again with a higher token limit. Nothing was cut off, so the same reading of ${id} came back.`);
        case "call": return wrong(5, `Arturo phoned ${supplier}, who read out the same ${shown} Claude had. Five minutes on the phone for nothing.`);
        default: break;
      }
      break;
    case "mismatch":
      switch (route) {
        case "post": return wrong(6, postedWrong(), true);
        case "flag": return k === "misread"
          ? wrong(5, `Held for Arturo. He pulled the paper: Claude ${item.slip}. He re-keyed it by hand, where one send-back would have fixed it.`)
          : wrong(3, `Held for Arturo. He pulled ${poss(supplier)} paper: their own total. A 2¢ send-back would have shown the same without his time.`);
        case "overwrite": return k === "misread"
          ? wrong(5, `Posted with the tape's sum as the total, ${money(tape)}, but Claude ${item.slip}: ${supplier} printed ${shown}. They're at the back door about it.`, true)
          : wrong(5, `Posted with the tape's sum as the total, ${money(tape)}, in place of the ${shown} ${supplier} printed. They're at the back door about it.`, true);
        case "rerequest": return k === "misread"
          ? wrong(2, `Asked again with a higher token limit but no word on what failed. Claude ${item.slip} again.`)
          : wrong(2, `Asked again with a higher token limit, but nothing was cut off. The same ${shown} came back, and nobody learned why it didn't add up.`);
        case "call": return k === "misread"
          ? wrong(4, `Arturo phoned ${supplier}, who read out ${shown}, which Claude had right. Claude ${item.slip}, and that's still in the reading.`)
          : wrong(4, `Arturo phoned ${supplier}: they printed ${shown}. The lines still add to ${money(tape)}, and nothing went in the ledger.`);
        default: break;
      }
      break;
    case "stillOff":
      switch (route) {
        case "post": return wrong(6, `Posted as Claude read it after one send-back. Its lines add to ${money(tape)}, the total says ${shown}: Lina would pay ${supplier} ${money(diff)} ${k === "under" ? "less than the goods" : "more than the goods"}.`, true);
        case "retry": return wrong(2, `Sent back again, told the total must match its lines. The same ${shown} came back: that's what ${supplier} printed, and pushing for agreement only invites Claude to change a figure it read right.`);
        case "overwrite": return wrong(5, `Posted with the tape's sum as the total, ${money(tape)}, in place of the ${shown} ${supplier} printed. They're at the back door about it.`, true);
        case "rerequest": return wrong(2, `Asked again with a higher token limit. Nothing was cut off: the same ${shown} came back, as ${supplier} printed it.`);
        case "call": return wrong(4, `Arturo phoned ${supplier}: they confirmed ${shown}. Nothing went in the ledger, and nobody wrote the lines' ${money(tape)} beside it.`);
        default: break;
      }
      break;
    case "blank":
      switch (route) {
        case "post": return wrong(6, `Posted with no total. ${poss(id)} ledger line is blank, and the month's books won't close.`, true);
        case "flag": return wrong(4, `Held for Arturo with only the tape's ${money(tape)}. He pulled the paper: the total is smudged there too, so he had to phone ${supplier} anyway.`);
        case "overwrite": return wrong(5, `Posted with the tape's sum as the total, ${money(tape)}, a number nobody printed. ${supplier} came to the back door to dispute it.`, true);
        case "retry": return wrong(2, "Sent back with the check's result. The total came back empty again, still marked unreadable: the smudge is on the paper, so the 2¢ bought nothing.");
        case "rerequest": return wrong(2, "Asked again with a higher token limit. The total came back empty again: the smudge is on the paper, not in the limit.");
        default: break;
      }
      break;
    case "cutoff":
      switch (route) {
        case "post": return wrong(6, `Posted the lines that came through: ${n} of ${item.invoice.lines.length}, and no total. ${id} is in the ledger at ${money(tape)}.`, true);
        case "flag": return wrong(5, `Held for Arturo. He keyed all ${item.invoice.lines.length} lines of ${id} in from the paper himself, where asking again with a higher limit would have done it.`);
        case "overwrite": return wrong(5, `Posted the sum of the lines that came through, ${money(tape)}, as the total. ${supplier} printed ${shown}, and they're at the back door about it.`, true);
        case "retry": return wrong(2, `Sent back with the parse error, at the same ${LIMIT}-token limit. ${id} stopped in the same place again.`);
        case "call": return wrong(4, `Arturo phoned ${supplier}, who read out the total, but the reading is still cut off. Nobody asked Claude again.`);
        default: break;
      }
      break;
  }
  return wrong(2, `${id} went the wrong way.`);
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

/** What Arturo says as a reading arrives: what is about to happen, never what is wrong with it. */
export function arrivalLine(item: Reading): string {
  const { id, supplier } = item.invoice;
  // One short line: the box under it already names the invoice and the supplier.
  if (item.retried) return "Claude read it again with what the check found. It posts next.";
  if (item.after) return "Claude read it again with a higher limit. It posts next.";
  switch (Number(id) % 3) {
    case 0: return "Claude has read this invoice. The importer posts it next.";
    case 1: return `${supplier} emailed this one, and Claude has read it. It posts next.`;
    default: return "Claude has finished this one. Unless we stop it, it posts now.";
  }
}

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "supplier-ledger-q-schema-valid", concept: "over", objective: "6.3",
    prompt: "Juniper Kitchen's importer sends each emailed invoice scan to Claude with output_config.format and an invoice schema. For Dairy Row's invoice 303 the reply passes schema validation and ends with stop_reason \"end_turn\": lines of 7900 and 2100 cents, total_cents 11000. The importer's check sent it back once with \"lines add to 10000, total_cents says 11000\", and the same figures came back. Policy says a printed total is never replaced. What should the importer do with 303?",
    options: [
      ["a", "Hold 303 unposted with both figures, 11000 printed and 10000 from its lines, because an unchanged second reading points to the supplier's own total.", "An informed retry that returns the same values shows the mismatch is in the source; a person settles it and the printed figure is kept."],
      ["b", "Post 303 at 11000 as extracted, because the reply passed schema validation and its end_turn shows the extraction finished without problems.", "Validity and a finished reply say nothing about whether 11000 equals the 10000 its lines add to."],
      ["c", "Post 303 at 10000 computed from its lines, since both readings agree on the lines, and keep the printed 11000 in an audit log.", "That replaces what Dairy Row printed, which the policy forbids, even with the original kept in a log."],
      ["d", "Send 303 back a second time with a firmer instruction that total_cents must equal the line sum, so Claude corrects the total.", "A faithful reading can't change what was printed; pressing for agreement invites Claude to alter a value it read correctly."],
    ],
    correct: "a",
    explanation: "Structured outputs make a finished reply fit the schema in most cases, but no schema says a total equals its lines. Recompute the sum in code. When one informed retry returns the same values, the mismatch is in the source: keep the printed value and route both figures to a person.",
  },
  {
    // Tagged with the cut-off concept because it is the mission's other stop reason (2.3, Dec 2.1): it is served on a
    // day that met one, and its lesson link follows the objective, not the concept.
    id: "supplier-ledger-q-refusal", concept: "cutoff", objective: "2.3",
    prompt: "An importer parses the text of every structured-output reply as an invoice and posts it. One scan in a large batch comes back with HTTP 200 and stop_reason \"refusal\"; the text is a short message, not the invoice schema, and the parser throws. The team wants every other invoice to keep posting automatically and never wants a reply that doesn't match the schema to reach the ledger. What should the importer change?",
    options: [
      ["a", "Wrap the parser in a try/except that skips any reply that fails to parse, since a skipped invoice can't put a wrong total in the ledger.", "The invoice silently vanishes: nobody is told it was never posted, and the books are short with no trace of why."],
      ["b", "Resend the same request to the same model with the parse error appended, so Claude sees that its reply broke the schema and corrects it.", "This treats a refusal as malformed output; the docs suggest a refused request usually succeeds on another Claude model, not the same one."],
      ["c", "Check stop_reason before parsing, and on \"refusal\" read stop_details and retry on another model, so a person sees it only if that fails too.", "A refusal is a normal 200 whose output may not match the schema; branching on stop_reason first keeps it out of the parser and the ledger."],
      ["d", "Add a system-prompt rule that Claude must always answer in the invoice schema, so a declined request still returns JSON the parser can read.", "A prompt can't override Claude's safety behaviour: a refusal still comes back as text, and the parser still meets it."],
    ],
    correct: "c",
    explanation: "A refusal comes back as a normal 200 with stop_reason \"refusal\", and its output might not match your schema. Check stop_reason before parsing; the docs suggest reading stop_details and retrying on a fallback model, and a person sees what still can't be read.",
  },
  {
    id: "supplier-ledger-q-retry-feedback", concept: "misread", objective: "6.3",
    prompt: "Coast Fish's invoice 621 lists cod at 2700 cents, mussels at 980 and a 500-cent delivery fee, and prints a total of 4180. Claude's structured reply lists only the cod and mussels, with total_cents 4180 and stop_reason \"end_turn\". The importer's check fails because the two lines add to 3680. The team allows one retry per invoice before a person is involved. What should that retry request contain?",
    options: [
      ["a", "The same request again, unchanged, because sampling may lead Claude to read the scanned invoice differently on a second, independent try.", "Nothing tells Claude what to look for, so the same missing line is a likely result and the one retry is spent."],
      ["b", "The same request with a system-prompt rule added, \"include every line, fees and credits too\", so that Claude doesn't skip a line again.", "A general rule says nothing about this reply's gap, so the same line can be missed again and the one retry is gone."],
      ["c", "The same request sent to a larger, more capable model, since a stronger reader is less likely to skip a line on its second try.", "A bigger model may read better, but it isn't told what failed, so the retry costs more with no specific gap to find."],
      ["d", "The original request plus Claude's reply and the failed check, lines 3680 against total 4180, so Claude can look for the gap.", "Feeding back what came back and what failed gives Claude a specific gap to find in the scan."],
    ],
    correct: "d",
    explanation: "A retry that says what failed gives Claude something to look for; an unchanged retry, a general rule or a bigger model each spend the retry without pointing at the gap. Cap the retries, then involve a person with both figures.",
  },
  {
    id: "supplier-ledger-q-retry-limit", concept: "over", objective: "6.3",
    prompt: "An invoice importer recomputes each reading's line sum and compares it with total_cents; on a mismatch it resends the request with the validation error, up to five times. One month's logs: 212 mismatches, 81 of them matched after resend 1, and none matched after resends 2 to 5. Each resend costs about 2 cents and 9 seconds; a person's review takes about 3 minutes. Which change to the loop is the best fix?",
    options: [
      ["a", "Keep five resends but send resends 2 to 5 to a larger model, since a stronger reader should settle the mismatches the first resend leaves.", "Resends 2 to 5 never changed anything; what's left disagrees in the source, and no model can read that away."],
      ["b", "Allow one resend with the validation error, then hold a still-mismatched reading with both figures, since later resends never changed the outcome.", "Resend 1 earns its cost; resends 2 to 5 resolved none, so the rest go to a person with both figures."],
      ["c", "Drop resends and send every mismatch straight to review, so that a person settles each one and no money is spent on Claude.", "That adds about 81 reviews a month, three minutes each, that one 2-cent resend was settling on its own."],
      ["d", "Keep the resends but add a confidence field, and stop resending once Claude reports high confidence in the total, so loops end sooner.", "Self-reported confidence isn't a check, and a faithful reading of a wrong printed total comes back with full confidence."],
    ],
    correct: "b",
    explanation: "Cap retries where the evidence says they stop paying. One retry with the validation error separates Claude's slips from the source's own errors; when it returns the same values, route the reading to review with both figures instead of looping.",
  },
  {
    id: "supplier-ledger-q-max-tokens", concept: "cutoff", objective: "2.3",
    prompt: "Dairy Row's weekly order, invoice 630, has ten lines. The importer requests structured output with max_tokens 120, and Claude's reply stops partway through the line items, mid-field, with stop_reason \"max_tokens\". JSON parsing fails. A teammate proposes closing the open brackets so the complete lines parse, and posting those now. What should the importer do with 630?",
    options: [
      ["a", "Close the open brackets and post the complete lines now, so the order isn't delayed, then add the missing lines by hand after review.", "The repaired record is missing lines and its total, so the ledger holds a wrong figure until someone remembers to fix it."],
      ["b", "Treat the reply as unfinished because its stop_reason is max_tokens, request it again with a higher limit, then run the usual sum check.", "The limit cut the reply short; the docs' fix is a retry with a higher max_tokens, and the full reading then goes through the check."],
      ["c", "Send it back with the parse error at the same max_tokens, so Claude sees the JSON failed and writes a shorter, complete reply.", "The same request at the same limit produces a reply of the same length, which stops in the same place."],
      ["d", "Hold it for the bookkeeper to key in from the paper copy, since a person checks any reply that fails to parse.", "A person can do it, but the cause is the limit and the fix is a cheap re-request, so the bookkeeper's time is wasted."],
    ],
    correct: "b",
    explanation: "Read stop_reason before parsing. A reply that stopped at max_tokens is incomplete and might not match the schema: request it again with a higher limit rather than repairing or posting a fragment, then validate the full reply as usual.",
  },
  {
    // Detection first: a bigger limit only makes cut-offs rarer (the official Dec-7 CCDV-F sample 1 keys on this).
    id: "supplier-ledger-q-stream-cutoff", concept: "cutoff", objective: "2.3",
    prompt: "Month-end readings now stream. The importer appends each text delta, and when content_block_stop arrives it runs a lenient parser that closes any open brackets, then posts the result. Some ten-line weekly orders have posted with lines missing, and nobody can say which, because the code never reads a stop reason. The team wants every cut-off reply caught before it posts. Which change should come first?",
    options: [
      ["a", "Raise max_tokens from 120 to 4096, since a much larger limit leaves every ten-line order plenty of room to finish its reply.", "It makes cut-offs rarer but still detects none: the next reply that runs out of room posts just the same."],
      ["b", "Replace the lenient parser with a strict one that throws on open brackets, so that a cut-off reply fails loudly instead of posting.", "A parse error doesn't say why it failed, so the code can't tell a cut-off from bad JSON or re-request it with more room."],
      ["c", "Read stop_reason from the message_delta event, wait for message_stop, and parse only end_turn replies, so cut-offs are caught and re-requested.", "content_block_stop ends a block, not the message; the stop reason arrives in message_delta, so branching on it catches every cut-off."],
      ["d", "Stop streaming and go back to single requests, because only a complete response carries a stop_reason the importer can check.", "A stream carries the stop reason too, in message_delta; giving up streaming trades speed for a check the stream already allows."],
    ],
    correct: "c",
    explanation: "Detect truncation before you parse: in a stream, message_stop is the end and the stop reason comes in message_delta. Branch on it, re-request max_tokens replies with more room, and validate the rest. A higher limit is a mitigation, never the detection.",
  },
  {
    id: "supplier-ledger-q-fallback", concept: "agree", objective: "6.3",
    prompt: "When the main model is overloaded, the importer falls back to an older model path that doesn't use output_config.format, so replies arrive as prose with the invoice JSON somewhere inside. The code takes the text between the first \"{\" and the last \"}\" and posts whatever JSON.parse returns. Last week a fallback reply quoted a supplier's note containing braces, and a reading with no lines posted. What should the fallback path do?",
    options: [
      ["a", "Keep the brace extraction, since it already copes with prose around the JSON, and post the reading whenever JSON.parse succeeds without an error.", "Parsing shows the text is JSON, not that it's an invoice: the reading with no lines parsed fine."],
      ["b", "Extract the JSON tolerantly, then validate it against the invoice schema and the sum check, and hold any reply that fails, so nothing unchecked posts.", "A fallback reply gets the same checks a structured one does, after extraction; anything that can't pass them goes to a person."],
      ["c", "Retry the fallback request until a reply parses as JSON on the first try, so that prose around the invoice never reaches the parser.", "Retrying until it parses spends calls and still checks nothing: a reply that parses can still be missing lines."],
      ["d", "Ask the fallback model in the prompt to return only JSON with no other text, so that the brace extraction step is no longer needed at all.", "A prompt lowers the odds of prose but guarantees nothing, and the reply still isn't checked against the schema."],
    ],
    correct: "b",
    explanation: "A free-text path needs defensive parsing: extract tolerantly, then validate the result against the schema and the business checks exactly as a structured reply would be, and hold whatever fails. Parsing, retrying or prompting alone each leave the reading unchecked.",
  },
  {
    id: "supplier-ledger-q-credit", concept: "adjust", objective: "6.3",
    prompt: "An importer's schema returns each amount as a dollar string, such as \"19.99\" or \"(6.00)\" for a credit, and the code converts them with parseFloat. Invoice 522 (semolina 19.99, paper bags 0.31, printed 20.30) fails the check sum === total, because 19.99 + 0.31 evaluates to 20.299999999999997. Invoice 521's credit \"(6.00)\" parses as NaN, so it is held too. Invoice 303, lines 100.00 under a printed 110.00, must still be held. Which change fixes the check?",
    options: [
      ["a", "Pass a reading when its float sum is within ten percent of the printed total, since that absorbs rounding error and small parsing slips.", "303's lines are about 9% under its total, so a tolerance that wide posts the invoice it must hold."],
      ["b", "Add a system-prompt rule to round every amount and total to whole dollars, so that float error can no longer appear in the sum.", "Rounding hides real differences under a dollar, and the credit's parentheses still parse as NaN."],
      ["c", "Wrap parseFloat so any amount it can't read counts as zero, then compare sums rounded to two decimal places, so nothing throws.", "Rounding fixes 522, but 521's credit becomes zero, so it still fails, now silently, with the credit lost."],
      ["d", "Return integer amount_cents with credits as negative numbers, and require the recomputed integer sum to equal total_cents exactly, since integers add without error.", "Integer cents make exact equality reliable: 522 and 521 pass, and 303 still misses by 1000 cents."],
    ],
    correct: "d",
    explanation: "Defensive parsing starts with a type that can't drift: integer cents, signed credits, compared exactly. A float tolerance, rounding by prompt or a silent default each either passes a real disagreement or hides a credit.",
  },
  {
    id: "supplier-ledger-q-pipeline", concept: "agree", objective: "6.3",
    prompt: "A restaurant's old importer posted every reading Claude returned as long as the JSON parsed. In one month that put 19 wrong totals in the ledger: cut-off replies, supplier totals that disagreed with their own lines, and a smudged total filled in with a guess. The owner wants invoices that add up to keep posting with no one involved. Which posting pipeline meets that goal?",
    options: [
      ["a", "Branch on stop_reason first, re-requesting max_tokens cut-offs with a higher limit, then post when the sum equals total_cents, so mismatches get one resend and then a hold.", "Cut-off replies are asked for again with room to finish; finished ones are checked in code, so good readings post untouched and mismatches get one informed retry before a person."],
      ["b", "Send every reading to the bookkeeper to approve before it posts, so that nothing at all reaches the ledger without a person checking it first, whatever it adds up to.", "Nothing wrong posts, but every invoice that adds up also waits on a person, which the owner ruled out."],
      ["c", "Set the sampling temperature to zero so Claude reads each invoice the same way every time, then post every reading whose JSON parses, as before.", "Consistency isn't correctness: a supplier's wrong total, or a cut-off reply, comes back the same way every time."],
      ["d", "Request every invoice twice and post whenever the two readings agree on every line and the total, since agreement shows both are right.", "Two faithful readings of a supplier's wrong total agree with each other, so agreement doesn't prove the sum."],
    ],
    correct: "a",
    explanation: "Read stop_reason before parsing, then validate in code: re-request replies cut off at max_tokens, post records whose recomputed sum matches, retry a mismatch once with the error, then route it to a person with what failed.",
  },
  {
    id: "supplier-ledger-q-schema-check", concept: "adjust", objective: "6.3",
    prompt: "After a reading posted a delivery fee as −500 cents, a developer adds \"minimum\": 0 to every amount_cents in the raw output_config.format schema sent to the API. Every request now fails with a 400 before Claude replies. Dairy Row's invoices also carry returned-crate credits, such as −600, that must post as negative lines. What should the developer do?",
    options: [
      ["a", "Keep the keyword and set strict to true on the request, so the grammar enforces the minimum every time Claude writes an amount_cents value.", "strict is a field on tool definitions, and minimum isn't a supported constraint on either path, so the 400 stays."],
      ["b", "Keep the keyword but pass the schema through the SDK's parse helper instead, so the helper enforces the minimum on every amount_cents value.", "The helper strips the constraint from what it sends and validates afterwards, which would reject every legitimate credit line."],
      ["c", "Remove the keyword; after parsing, hold any negative amount on a line not marked as a credit, since code can tell credits apart.", "The schema goes back to structure only, and the sign rule lives in code, where credits and charges can be told apart."],
      ["d", "Replace the keyword with a system-prompt rule that amounts are never negative, so Claude stops writing a minus sign on any line it extracts.", "A prompt rule isn't a check, and this one would turn every credit into a charge."],
    ],
    correct: "c",
    explanation: "On the raw API path, numerical constraints such as minimum aren't supported, and the request returns a 400. Most SDK helpers instead remove the constraint, add it to the field's description and validate the reply afterwards, which here would reject every credit line. Keep the schema to structure; check signs and sums in code.",
  },
  {
    id: "supplier-ledger-q-enum-case", concept: "smudged", objective: "6.3",
    prompt: "The invoice schema's total_status enum is [\"printed\", \"not readable\"]. The importer holds a reading when total_status === \"not readable\" and otherwise posts total_cents. One morning a smudged invoice posted with an empty total: the request succeeded with stop_reason \"end_turn\" and no error, but total_status read \"not Readable\". Nothing about the request or the schema had changed. Which fix stops this from happening again?",
    options: [
      ["a", "Add a line to the prompt telling Claude to write enum values in lowercase, so it copies them exactly as they appear in the schema.", "A prompt rule lowers the odds but checks nothing, and the importer still posts whatever it fails to recognise."],
      ["b", "Compare total_status case-insensitively and hold any value it doesn't recognise, because enum capitalization isn't guaranteed on a normal reply.", "The docs say enum casing can differ on a normal reply; a case-insensitive compare plus a hold for anything unknown keeps it out of the ledger."],
      ["c", "Switch the extraction from output_config.format to a strict tool, because a strict tool's input always matches the enum's exact casing.", "The casing caveat applies to strict tool use as well as JSON outputs, so the same reply can come back."],
      ["d", "Retry any reply whose total_status isn't an exact match until one comes back in the expected casing, so only clean values post.", "An open-ended retry loop spends money and time on a value the code could have read, and still posts on a miss."],
    ],
    correct: "b",
    explanation: "Structured outputs don't guarantee the capitalization of enum values; a reply can differ only in case, usually after a space, and still complete normally with no error. Compare case-insensitively, and never let an unrecognised value fall through to post.",
  },
  {
    id: "supplier-ledger-q-required-total", concept: "smudged", objective: "6.3",
    prompt: "An importer's schema marks total_cents as a required integer, and the prompt says \"never guess a total\". Each month two or three smudged invoices post with totals their suppliers never printed; each invented total equals the line sum, so the importer's sum check passes them. The replies validate and end with end_turn. Smudged invoices must reach a person with no number filled in. Which change does that?",
    options: [
      ["a", "Make total_cents integer-or-null with a total_status of printed or unreadable, and hold unreadable ones, so no number is forced.", "The form now lets Claude say it can't read the total, and the importer holds those for a person."],
      ["b", "Strengthen the prompt with capital letters and an example, so Claude refuses to write a total whenever the print is unclear.", "The schema still requires an integer, so Claude has to write one however strongly the prompt asks it not to."],
      ["c", "Move the extraction to the most capable model, since it reads smudged print better and so has less reason to invent a total.", "No model can read a smudge, and the schema still forces a number into the field."],
      ["d", "Hold any reading whose total_cents exactly equals its line sum, since an invented total is usually copied from the lines above it.", "Honest invoices add up too, so this holds nearly every good one and still forces a number into the field."],
    ],
    correct: "a",
    explanation: "Structured outputs constrain Claude's reply to the schema, so a required integer will be filled even when the source shows none. Allow null with a status, and route the nulls to a person; the prompt can't override the schema.",
  },
];

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Reading>[] {
  const offset = Math.floor(random() * 12) + number;
  const seen = new Map<Concept, number>();
  return picks.map(({ concept, returning }, index) => {
    // A second ticket of the same concept takes the next invoice in its pool, never the same one twice in a day.
    const nth = seen.get(concept) ?? 0;
    seen.set(concept, nth + 1);
    const item = readingFor(concept, offset + nth);
    return { id: `sl${number}-t${index + 1}`, concept, returning, customer: item.invoice.supplier, line: arrivalLine(item), kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, Reading> = {
  concepts: ["agree", "over", "smudged", "adjust", "under", "misread", "cutoff"],
  unlockOrder: [["agree", "over", "smudged"], ["adjust", "under", "misread"], ["cutoff"]],
  easy: "agree",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

type Plan = readonly (readonly [Concept, number])[];
function day(plan: Plan, start: number): DayCustomer<Reading>[] {
  serial = start;
  return plan.map(([concept, pick]) => {
    const item = readingFor(concept, pick);
    return { name: item.invoice.supplier, line: arrivalLine(item), item };
  });
}

function normal(): DayCustomer<Reading>[] {
  return day([["agree", 0], ["over", 0], ["adjust", 0], ["misread", 0], ["smudged", 0], ["agree", 3], ["under", 0], ["cutoff", 2], ["adjust", 1]], 0);
}

/** Month-end close: 32 invoices from all seven suppliers, every situation the importer can see. */
function big(): DayCustomer<Reading>[] {
  return day([
    ["agree", 0], ["over", 0], ["adjust", 0], ["misread", 0], ["smudged", 0], ["agree", 1], ["under", 0], ["cutoff", 0],
    ["agree", 2], ["adjust", 1], ["over", 1], ["misread", 1], ["agree", 4], ["under", 1], ["smudged", 1], ["agree", 5],
    ["cutoff", 3], ["adjust", 2], ["over", 2], ["misread", 2], ["agree", 6], ["under", 2], ["smudged", 3], ["adjust", 4],
    ["agree", 9], ["over", 4], ["misread", 3], ["under", 4], ["cutoff", 4], ["smudged", 4], ["adjust", 5], ["agree", 10],
  ], 100);
}

const cents = (value: number) => (value / 100).toFixed(2);
/** The reading as the importer has it (never the paper copy, which is filed in the back). */
const fieldsOf = (item: Reading): readonly (readonly [string, string])[] => [
  ["How the reply ended", `stop_reason "${item.stop}"`],
  ["Claude's lines", item.read.map(([, amount]) => cents(amount)).join(" + ") + (item.cut ? " + (cut off)" : "")],
  ["total_cents", item.stop === "max_tokens" ? "(not reached)" : item.total === null ? "null" : String(item.total)],
  ["total_status", item.status === null ? "(not reached)" : `"${item.status}"`],
];

const ledgerProcedure: ContextPaper = { title: "Ledger procedure", tag: "Lina", trusted: true,
  text: "Lines that add up to the total post. A first disagreement goes back to Claude once, with what the check found. If the same figures come back, it goes to staff with both totals. Illegible totals go to staff, who ask the supplier. Never replace what the supplier printed." };
const importerNotes: ContextPaper = { title: "How the importer reads Claude", tag: "Arturo",
  text: `Suppliers email a scan of each invoice. The importer sends it to Claude with the invoice schema and allows ${LIMIT} tokens per reply. Claude's JSON holds the lines, total_cents and total_status; the response says how Claude stopped (stop_reason). Paper copies are filed in the back.` };
export const papers = { ledgerProcedure, importerNotes };

const ruleKinds: MissionPack<Concept, Reading, Route, Kind>["rules"]["kinds"] = [
  { id: "matches", label: "The tape matches Claude's total", detail: "every line added as printed equals total_cents, in a reply that finished", sample: readingFor("agree", 0) },
  { id: "mismatch", label: "The tape doesn't match, first time", detail: "the reply finished and fits the form, but its lines don't add to total_cents", sample: readingFor("misread", 0) },
  { id: "stillOff", label: "Still off after one send-back", detail: "Claude read it again with the check's result, and the same figures came back",
    sample: { ...readingFor("over", 0), retried: true, after: "sent back once" } },
  { id: "blank", label: "Claude left the total empty", detail: "total_cents null, total_status \"unreadable\"; the lines read fine", sample: readingFor("smudged", 0) },
  { id: "cutoff", label: "The reply stopped early", detail: "stop_reason \"max_tokens\"; the JSON stops mid-line and has no total", sample: readingFor("cutoff", 0) },
];

export const supplierLedger: MissionPack<Concept, Reading, Route, Kind> = {
  id: "supplier-ledger",
  missionId: "supplier-invoices",
  replaces: ["supplier-invoices"],
  track: "developer-foundations",
  place: "restaurant",
  building: "Juniper Kitchen",
  room: "Bookkeeping counter",
  title: "Validate supplier invoices",
  objectives: ["6.3", "2.3"],
  people: {
    brief: arturo, summary: lina,
    why: (concept) => concept === "over" || concept === "under" || concept === "smudged" ? lina : arturo,
    setup: arturo, bigDay: lina,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (item) => ({
    heading: `Invoice ${item.invoice.id} · ${item.invoice.supplier}${item.after ? ` · ${item.after}` : ""}`,
    lines: fieldsOf(item),
    quote: item.cut ? `…${item.cut}` : undefined,
  }),
  context: () => [ledgerProcedure, importerNotes],
  fieldTerms: ["total_cents", "total_status", "stop_reason"],
  copy: {
    person: "Invoice",
    routesLabel: "What happens to Claude's reading",
    itemsLabel: "Readings today",
    howto: "Run the check on each reading, compare the tape with Claude's total, then decide where it goes.",
    done: "Every reading has gone somewhere, and the ledger is up to date.",
    back: "Back to the kitchen",
    first: "Last month the old importer let invoice 303 in ten dollars over its own items. Today every reading goes through the adding machine first.",
    clean: (mission) => `Mission ${mission}. Yesterday's ledger matched every supplier's paper. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday left Arturo ${minutes} minutes of fixing. Some of those suppliers are back.`,
    unlock: {
      adjust: "New today: invoices with a credit line or a one-cent line.",
      misread: "New today: readings where Claude may have a line wrong.",
      cutoff: "New today: weekly orders, ten lines each.",
    },
    closingClean: "Everything that added up is posted, and every figure a supplier printed is still there as they printed it.",
    closingSome: (minutes) => `Arturo still owes ${minutes} minutes of fixing. The posting card is how we stop paying that every day.`,
    stakeLabel: "Wrong totals in the ledger",
  },
  rules: {
    intro: "You've checked readings by hand. Now fill in the posting card the importer follows: the form Claude fills in, how the check adds, and where each kind of reading goes.",
    kinds: ruleKinds,
    kindOf,
    fieldTerms: ["total_cents", "total_status", "stop_reason"],
  },
  day: {
    name: "Month-end close",
    kind: "Rush",
    brief: "Month-end: 32 invoices from seven suppliers, read by Claude and run through your card. Arturo has 45 minutes for whatever it holds.",
    limits: { staffMinutes: 45, spendCents: 120 },
    routeMinutes: { flag: 3, call: 3 },
    personCents: 2,
    routeCents: { retry: 2, rerequest: 3 },
    handoffRoutes: ["flag", "call"],
    allGoal: "Every invoice went the right way",
    stakeGoal: "No wrong total in the ledger",
    normal,
    big,
    held: "The month closed. What added up posted on its own, every figure a supplier printed is still as printed, and Arturo only saw what needed him.",
    missed: "The month didn't close. Each invoice below names the part of your card that sent it the wrong way.",
    replacedName: "The old importer",
  },
  guide: {
    hand: {
      name: "The adding machine",
      goal: "Check each of Claude's readings and decide what happens to it, using only what the reading shows.",
      talk: [
        { line: "Suppliers email us a scan of every invoice. Claude reads each scan into a form, and the importer posts it, which means it writes it into Lina's books.", reply: "And the paper copies?" },
        { line: "They're filed in the back. Pulling one costs me three minutes; sending a reading back to Claude costs two cents. So judge each one by what the reading shows.", reply: "What went wrong before?" },
        { line: "The old importer posted whatever fit the form. Invoice 303 went in ten dollars over its own items, and a smudged total got a number nobody printed.", reply: "What's different now?" },
        { line: "Every reading goes through the adding machine first. Ring it up, compare, and decide where it goes. A good day: what adds up posts without me.", reply: "Open the adding machine" },
      ],
      steps: [
        "Read what Arturo says, how Claude's reply ended and the form check.",
        "Ring up Claude's lines (later, press Run the check), and compare the tape with Claude's total.",
        "Answer the question. The room shows where the reading went.",
      ],
    },
    setup: {
      name: "The posting card",
      goal: "Fill in the posting card the importer follows, one page at a time, then run a normal day and see every invoice go the right way.",
      talk: [
        { line: "At month-end I can't check every reading myself. The importer follows this card: what Claude may write, how the check adds, and where each reading goes.", reply: "What's on the card now?" },
        { line: "Some rows start as you played them at the till; the rest start the way the old importer had it. Then a normal day runs on it.", reply: "Show me the card" },
      ],
      steps: [
        "Each page is one part of the card. A page marked “Set now” shows how the importer runs today.",
        "Pick an answer on every page, then run a normal day on the card.",
        "If an invoice goes the wrong way, change the part it names and run the day again.",
      ],
    },
    bigDay: {
      name: "Month-end close",
      goal: "Run month-end close on your posting card and meet every goal listed under “To close the month”.",
      talk: [
        { line: "Month-end: 32 invoices from seven suppliers, read by Claude and run through your card. Arturo has 45 minutes for whatever it holds, and the close may spend $1.20 on Claude.", reply: "What counts as a good close?" },
        { line: "Every invoice goes the right way, and no wrong total reaches the ledger. We'll run the old importer on the same month so you can compare.", reply: "Start the close" },
      ],
      steps: [
        "Read the goals and your card.",
        "Guess which limit your card will come closest to; picking one starts the close.",
        "When it ends, compare with the old importer. If a goal is missed, change the part of the card it names.",
      ],
    },
  },
  scene: { stake: "wrong-totals", shape: "till" },
};
