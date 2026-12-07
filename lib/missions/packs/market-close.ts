// Jefferson Market Hall · "Close the market's books" (CCAR-F 4.2 decision boundaries with examples, 4.3 enforce a schema,
// 4.4 validate and repair extraction, 4.5 schedule batch processing, 5.1 preserve critical facts, 5.5 calibrate human review).
// At closing, vendors hand in their day's slips (typed or handwritten) and Claude reads each into a record for their books;
// some vendors wait at the counter for a confirmation, and season summaries are wanted Monday (now and then one is needed
// tonight). The learner runs the closing desk: for each record or job, they decide what happens (post it, put it in the
// batch, send it back to Claude with the check's message, have Paul check it, copy the day from the order's docket, or
// show Claude new examples). Stage 2 is the closing plan (lib/missions/market-lanes.ts); the big day is Saturday close.
// Brief: research/mission-briefs/market-close.md. Replaces the market-close, market-rush and kitchen-extract workbenches.
//
// Every kind has look-alikes whose right move differs (brief §12): a re-read that comes back fixed, the same, or wrong
// again; typed and boxed-handwriting totals whose sure-scores held up beside freehand ones that didn't; a stain that misses
// the numbers; a delivery day that already came from its docket; a refund that says "refund" outright.
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "typed" | "summary" | "mismatch" | "disputed" | "handwritten" | "stained" | "date" | "credit";
/** The kinds Claude's rules tell apart. A summary needed tonight runs another way from one wanted Monday; a record whose
 *  total and lines disagree is one kind the first time (the check can't tell a misread from a slip that's wrong), and
 *  "disputed" once one re-read hasn't fixed it. */
export type Kind = Concept | "tonight";
export type Route = "post" | "batch" | "repair" | "review" | "docket" | "example";

/** One vendor's work at the closing desk: Claude's record of their slip, or a job queued for them. */
export type Slip = {
  id: string;
  kind: Concept;
  vendor: string;
  stall: string;
  /** Typed; freehand handwriting; handwriting one digit to a printed box ("boxed"); or a job with no slip. */
  form: "typed" | "handwritten" | "boxed" | "job";
  /** The vendor is standing at the counter for a confirmation. */
  waiting: boolean;
  /** Which variant this is (the pick it was made from), for wording and order that vary within a kind. */
  pick: number;
  /** Claude's line amounts and total, in cents. */
  lines?: readonly number[];
  total?: number;
  /** The total printed on the paper, in cents (undefined when nobody can read it). */
  printed?: number;
  /** The paper's own lines, when Claude misread one of them (Claude's `lines` then hold the misread). */
  paper?: readonly number[];
  /** Claude's own sure-score on the total, as a percentage (shown for handwritten and some typed slips). */
  confidence?: number;
  /** For a freehand total Claude misread: the real total and what went wrong (none when Claude read it right). */
  misread?: { truth: number; note: string };
  /** For a stained slip: the real total under the stain, how Claude's guess went wrong, and its guess on a re-read. */
  stain?: { truth: number; guess: string; again: number };
  /** A coffee ring on the slip's corner that misses every number. */
  corner?: boolean;
  /** For refunds: who is paid back, what the vendor wrote on the slip, and whether it says "refund" outright. */
  credit?: { to: string; note: string; explicit?: boolean };
  /** For delivery days: the order and its docket, and where the record's day came from. */
  order?: { id: string; docket: string; day: string; vendor: string; stall: string };
  carried?: string;
  delivery?: { day: string; source: string };
  /** For summaries: the batch request's custom_id, and when the committee wants it. */
  customId?: string;
  due?: "monday" | "tonight";
  /** For a record that came back after a re-read. */
  after?: string;
  /** Back after a re-read with a new total that still doesn't match: Claude misread the slip twice. */
  twice?: boolean;
  /** What comes back once this item is re-read. */
  next?: Slip;
};

const inez: Speaker = { name: "Inez Vega", role: "Market manager" };
const paul: Speaker = { name: "Paul Kim", role: "Vendor coordinator" };

export const routes = [
  { id: "post", label: "Post it now", hint: "The record goes on the vendor's books now, live, and anyone waiting gets a confirmation" },
  { id: "batch", label: "Put it in the batch", hint: "Half the price; most batches finish within an hour, but one can take up to 24 hours" },
  { id: "repair", label: "Back to Claude with the check's message", hint: "Claude re-reads the slip with the record and the check's message naming both figures" },
  { id: "review", label: "Paul checks it", hint: "Paul checks it against the slip, or asks the vendor, before anything posts (4 minutes)" },
  { id: "docket", label: "Copy the day from the order's docket", hint: "A file lookup by order number; the day goes into the order record Claude reads" },
  { id: "example", label: "Show Claude new examples", hint: "Refunds worded different ways, each with its minus total, added to the examples Claude reads every slip with" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Slip>["conceptNotes"] = {
  typed: {
    title: "A slip that checks out",
    note: "The record has the right shape and all three numbers agree, so it posts while the vendor waits. The shape check alone never proves the numbers.",
    examTerm: "Schema-valid output plus a line-sum check before posting", objective: "4.4",
  },
  summary: {
    title: "A job and its deadline",
    note: "A batch costs half, and most finish within an hour, but one can take up to 24 hours. Wanted Monday: batch it. Needed in 3 hours: run it live.",
    examTerm: "the Message Batches API for latency-tolerant work · custom_id", objective: "4.5",
  },
  mismatch: {
    title: "A record whose numbers disagree",
    note: "The check only sees Claude's numbers, so it can't tell a misread from a slip that's wrong. One re-read with its message comes first; then look at what comes back.",
    examTerm: "Retry with validation feedback", objective: "4.4",
  },
  disputed: {
    title: "A re-read that didn't fix it",
    note: "If the same numbers come back, the paper itself disagrees; if a new wrong total comes back, Claude can't read it. Either way another re-read won't help, so I need it at my table.",
    examTerm: "Bounded retry; send source conflicts to review", objective: "4.4",
  },
  handwritten: {
    title: "A confident freehand total",
    note: "We checked Claude's scores against last month's slips. Typed and boxed totals held up. For freehand ones, 95% sure meant right 80 times in 100. Every freehand total comes to my table.",
    examTerm: "Calibrated human review by segment", objective: "5.5",
  },
  stained: {
    title: "A total nobody can read",
    note: "Claude's record has to have a number in the total, so with the total under a stain it guessed. A record that may say 'can't read it' (null) would have sent it straight to me.",
    examTerm: "Required vs nullable fields; missing data stays explicit", objective: "4.3",
  },
  date: {
    title: "A day that came from a summary",
    note: "Inez's order chat was compacted at 5, and the summary mixed up three Ortega orders. A delivery day comes from that order's docket, kept in the order's own record.",
    examTerm: "Critical facts kept by record ID with their source", objective: "5.1",
  },
  credit: {
    title: "A refund written like a charge",
    note: "Vendors write refunds a dozen ways and rarely say 'refund'. The instruction didn't help, and Claude's examples are all charges. Show it refunds worded different ways, each with its minus total.",
    examTerm: "Examples that show the decision boundary", objective: "4.2",
  },
};

// ---- The material at the desk ----------------------------------------------------------------------------------------

const vendors = [
  { name: "Lia Martin", stall: "Martin Produce" }, { name: "Dev Rao", stall: "Rao Spice Co." },
  { name: "Hana Mori", stall: "Mori Mushrooms" }, { name: "Grace Adeyemi", stall: "Adeyemi Honey" },
  { name: "Tom Becker", stall: "Becker Bread" }, { name: "Maya Holm", stall: "North Field Eggs" },
  { name: "Sam Fairley", stall: "Fairley Apples" }, { name: "Nora Quinn", stall: "Quinn Cut Flowers" },
  { name: "Kwame Boateng", stall: "Boateng Peppers" }, { name: "Bea Nowak", stall: "Nowak Pierogi" },
  { name: "Frank Doyle", stall: "Doyle Smokehouse" }, { name: "Ivy Chen", stall: "Chen Greens" },
  { name: "Javier Soto", stall: "Soto Tamales" }, { name: "Mina Desai", stall: "Desai Dairy" },
  { name: "Owen Lloyd", stall: "Lloyd Cider" }, { name: "Ada Wu", stall: "Wu Dumplings" },
  { name: "Theo Krause", stall: "Krause Sausage" }, { name: "Zoe Hart", stall: "Hart Jams" },
  { name: "Ravi Iyer", stall: "Iyer Chutneys" }, { name: "Leo Marsh", stall: "Marsh Lane Lamb" },
  { name: "Nell Brady", stall: "Brady Potatoes" }, { name: "Abe Lund", stall: "Lund Smoked Fish" },
  { name: "Carmen Vidal", stall: "Vidal Berries" }, { name: "Piotr Zielinski", stall: "Zielinski Pickles" },
  { name: "Ruth Abbott", stall: "Abbott Herbs" }, { name: "Marcus Webb", stall: "Webb Coffee" },
  { name: "June Park", stall: "Park Kimchi" }, { name: "Samir Haddad", stall: "Haddad Olives" },
  { name: "Elsa Berg", stall: "Berg Cheese" }, { name: "Omar Nasser", stall: "Nasser Falafel" },
] as const;
type Vendor = { name: string; stall: string };

/** Three Ortega orders with dockets on file; the compacted chat summary gave each record the wrong day. */
const orders = [
  { id: "P-04", docket: "D04", day: "Tuesday", carried: "Thursday", vendor: "Rosa Ortega", stall: "Ortega Flowers" },
  { id: "P-09", docket: "D09", day: "Thursday", carried: "Tuesday", vendor: "Luis Ortega", stall: "Ortega Farm Stand" },
  { id: "P-12", docket: "D12", day: "Friday", carried: "Tuesday", vendor: "Elena Ortega", stall: "Ortega Bakery" },
] as const;

const typedLines = [[1250, 3400, 875], [2200, 1650], [900, 900, 1450, 600], [3075, 1200], [480, 2350, 1120], [5600, 980]] as const;
/** Clear typed slips whose record fails the sum check. `total`: Claude misread the total (the re-read fixes it). `line`:
 *  Claude misread a line (`read`), the total is right (the re-read fixes the line). `twice`: the re-read brings a new
 *  total that is still wrong. */
const mismatches = [
  { paper: [2400, 1820, 2200], read: [2400, 1820, 2200], total: 4620, how: "total" },
  { paper: [1500, 2875], read: [1500, 2375], total: 4375, how: "line" },
  { paper: [990, 4200, 660], read: [990, 4200, 660], total: 5085, again: 5580, how: "twice" },
  { paper: [3150, 1275], read: [3150, 1275], total: 4245, how: "total" },
] as const;
/** Typed slips whose printed total differs from their own lines (Claude read both faithfully). */
const disputes = [
  { lines: [4000, 3500, 2500], printed: 11000 }, { lines: [1800, 2600], printed: 4800 }, { lines: [3200, 1100, 900], printed: 5800 },
  { lines: [2250, 1475], printed: 3925 }, { lines: [600, 1350, 2100], printed: 4350 },
] as const;
/** Freehand totals Claude says it's sure of: some misread (what Paul or the vendor found), one right. */
const handwriting = [
  { lines: [2900, 3550], confidence: 96, misread: { truth: 5950, note: "the first line was $24.00, not $29.00 (a 4 read as a 9), so the total was $59.50" } },
  { lines: [1700, 1100, 650], confidence: 97, misread: { truth: 4050, note: "the second line was $17.00, not $11.00 (a 7 read as a 1), so the total was $40.50" } },
  { lines: [800, 1900], confidence: 95 },
] as const;
/** Slips the coffee urn tipped over: the one line and the total are under the stain, so Claude's figure is a guess. */
const stains = [
  { lines: [3800], truth: 5800, guess: "a 5 under the stain was read as a 3", again: 8800 },
  { lines: [2150], truth: 2750, guess: "a 7 under the stain was read as a 1", again: 2950 },
] as const;
/** Refunds to Juniper Kitchen, on the same form as a charge: only the vendor's own words say which way the money goes. */
const credits = [
  { amount: 1800, note: "Short crate of chard. Take it off their bill." },
  { amount: 2450, note: "Two boxes of bruised peaches, credit back." },
  { amount: 960, note: "REFUND: tray of eggs never came." },
] as const;

const add = (lines: readonly number[]) => lines.reduce((total, line) => total + line, 0);
/** A stall's name as an owner: "Wu Dumplings' summary", "Becker Bread's books". */
export const owns = (name: string) => name.endsWith("s") ? `${name}'` : `${name}'s`;
export const money = (cents: number) => `${cents < 0 ? "−" : ""}$${(Math.abs(cents) / 100).toFixed(2)}`;
const first = (name: string) => name.split(" ")[0];
const slug = (stall: string) => stall.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");

let serial = 0;
const slipId = () => `S-${(++serial).toString().padStart(3, "0")}`;

/** A typed record that checks out. */
function typedRecord(who: Vendor, lines: readonly number[], pick: number, extra: Partial<Slip> = {}): Slip {
  const total = add(lines);
  return { id: slipId(), kind: "typed", vendor: who.name, stall: who.stall, form: "typed", waiting: pick % 3 !== 2, pick, lines, total, printed: total, ...extra };
}

/** One slip of a concept. Whether the vendor is still at the counter varies within every kind, so "gone home" never says
 *  "Paul"; and every concept has a look-alike that posts (it is a "typed" record with the same box and answers). */
export function slipFor(kind: Concept, pick: number, who: Vendor = vendors[pick % vendors.length], due?: "monday" | "tonight"): Slip {
  const waiting = pick % 3 !== 2;
  switch (kind) {
    case "typed": {
      const lines = typedLines[pick % typedLines.length];
      // Now and then Claude's sure-score is on a typed total too: typed scores held up, so it posts.
      return typedRecord(who, lines, pick, pick % 4 === 3 ? { confidence: 96 + pick % 3 } : {});
    }
    case "summary": return { id: slipId(), kind, vendor: who.name, stall: who.stall, form: "job", waiting: false, pick,
      customId: `summary-${slug(who.stall)}`, due: due ?? (pick % 2 === 1 ? "tonight" : "monday") };
    case "mismatch": {
      const m = mismatches[pick % mismatches.length];
      const printed = add(m.paper);
      const slip: Slip = { id: slipId(), kind, vendor: who.name, stall: who.stall, form: "typed", waiting, pick, lines: m.read, total: m.total, printed,
        ...(m.how === "line" && { paper: m.paper }) };
      const next: Slip = "again" in m
        ? { ...slip, id: slipId(), kind: "disputed", total: m.again, after: "the re-read", twice: true }
        : typedRecord(who, m.paper, pick, { waiting, after: "the re-read" });
      return { ...slip, next };
    }
    case "disputed": {
      const d = disputes[pick % disputes.length];
      const slip: Slip = { id: slipId(), kind, vendor: who.name, stall: who.stall, form: "typed", waiting, pick, lines: d.lines, total: d.printed, printed: d.printed };
      // A re-read brings the same two numbers back: the same slip, after one re-read.
      return { ...slip, next: { ...slip, id: slipId(), after: "the re-read" } };
    }
    case "handwritten": {
      // One in four is handwriting in the form's printed boxes: that segment's scores held up, so it posts.
      if (pick % 4 === 3) return typedRecord(who, typedLines[(pick + 1) % typedLines.length], pick, { form: "boxed", confidence: 98, waiting: pick % 3 === 0 });
      const h = handwriting[pick % 4];
      return { id: slipId(), kind, vendor: who.name, stall: who.stall, form: "handwritten", waiting: pick % 3 === 0, pick, lines: h.lines, total: add(h.lines),
        confidence: h.confidence, ...("misread" in h && { misread: h.misread }) };
    }
    case "stained": {
      // One in three has the ring on a corner, clear of every number: it checks out like any typed slip.
      if (pick % 3 === 2) return typedRecord(who, typedLines[(pick + 3) % typedLines.length], pick, { corner: true, waiting: true });
      const s = stains[pick % stains.length];
      return { id: slipId(), kind, vendor: who.name, stall: who.stall, form: "typed", waiting: pick % 3 === 0, pick, lines: s.lines, total: add(s.lines),
        stain: { truth: s.truth, guess: s.guess, again: s.again } };
    }
    case "date": {
      const o = orders[pick % orders.length];
      const owner = { name: o.vendor, stall: o.stall };
      const lines = typedLines[(pick + 2) % typedLines.length];
      // One in three was booked by docket before the chat was compacted: the record already has the docket's day.
      if (pick % 3 === 2) return typedRecord(owner, lines, pick, { waiting: true, order: o, delivery: { day: o.day, source: `docket ${o.docket}` } });
      return { ...typedRecord(owner, lines, pick, { waiting: true }), kind, order: o, carried: o.carried, delivery: { day: o.carried, source: "chat summary" },
        next: typedRecord(owner, lines, pick, { waiting: true, order: o, delivery: { day: o.day, source: `docket ${o.docket}` }, after: `docket ${o.docket}` }) };
    }
    case "credit": {
      const c = credits[pick % credits.length];
      // A slip that says "REFUND" outright: Claude reads it right with the examples it has, so it posts.
      if (pick % 3 === 2) return typedRecord(who, [-c.amount], pick, { waiting, credit: { to: "Juniper Kitchen", note: c.note, explicit: true }, printed: -c.amount });
      const credit = { to: "Juniper Kitchen", note: c.note };
      return { id: slipId(), kind, vendor: who.name, stall: who.stall, form: "typed", waiting, pick, lines: [c.amount], total: c.amount, printed: c.amount, credit,
        next: typedRecord(who, [-c.amount], pick, { waiting, credit, printed: c.amount, after: "the new examples" }) };
    }
  }
}

// ---- The consequence model -------------------------------------------------------------------------------------------

/** The kind Claude's rules see. A summary needed tonight is its own kind; a slip that disagrees with itself looks, the
 *  first time, like any record whose numbers disagree (the check sees only Claude's numbers); a re-read that didn't fix
 *  it is "disputed", whichever way it failed. */
export function kindOf(slip: Slip): Kind {
  if (slip.kind === "summary") return slip.due === "tonight" ? "tonight" : "summary";
  if (slip.kind === "disputed") return slip.after ? "disputed" : "mismatch";
  return slip.kind;
}

const rightRoute: Record<Kind, Route> = {
  typed: "post", summary: "batch", tonight: "post", mismatch: "repair", disputed: "review", handwritten: "review", stained: "review", date: "docket", credit: "example",
};
export const correctRoute = (slip: Slip): Route => rightRoute[kindOf(slip)];

/** The old closing desk: every slip posted live once it passed the shape check, and every summary went in the batch. */
export function replacedRoute(slip: Slip): Route {
  return slip.kind === "summary" ? "batch" : "post";
}

/** Which kind of slip a sure-score was checked against, and how often it held up last month at 95%+. */
export const segmentOf = (slip: Slip) => slip.form === "boxed" ? { name: "boxed", right: 98 } : slip.form === "handwritten" ? { name: "freehand", right: 80 } : { name: "typed", right: 99 };

export function consequence(slip: Slip, route: Route): Outcome<Slip> {
  const kind = kindOf(slip);
  const right = correctRoute(slip);
  const name = first(slip.vendor);
  const total = money(slip.total ?? 0);
  const sum = money(add(slip.lines ?? []));
  const printed = money(slip.printed ?? 0);
  const at = slip.waiting ? ` while ${name} waited` : "";
  const books = `${owns(slip.stall)} books`;
  if (route === right) {
    if (route === "post") {
      const text = kind === "tonight" ? `${owns(slip.stall)} summary was ready in seconds and went to the committee for the 9 p.m. draw.`
        : slip.credit?.explicit ? `Claude read the slip's “REFUND” as ${total}, and it posted: Juniper Kitchen is paid back.`
        : slip.credit ? `${owns(slip.stall)} record shows ${total}: a refund to Juniper Kitchen, after ${slip.after ?? "the new examples"}.`
        : slip.order ? `${name}'s delivery is confirmed for ${slip.order.day}, the day on docket ${slip.order.docket}.`
        : slip.after ? `${name}'s record is on the books: ${total}, after ${slip.after}.`
        : slip.waiting ? `${name} got a confirmation at the counter in seconds. ${total} is on ${books}.`
        : `${total} is on ${books} tonight.`;
      return { correct: true, text, minutes: 0 };
    }
    const done: Record<Exclude<Route, "post">, () => string> = {
      batch: () => `In tonight's batch as ${slip.customId}. It's usually back within the hour, at most 24, and lands on ${owns(slip.stall)} file by that label.`,
      repair: () => {
        const next = slip.next;
        if (next?.twice) return `Claude re-read it with the check's message and came back with a new total, ${money(next.total ?? 0)}. The lines still add to ${sum}.`;
        if (next?.kind === "disputed") return `Claude re-read it with the check's message. The same two numbers came back: ${total} printed over lines that add to ${sum}.`;
        if (slip.paper) return `Claude re-read it with the check's message. It had misread a line, and now the lines add to ${printed}, the printed total.`;
        return `Claude re-read it with the check's message. The total now matches the lines: ${money(add(slip.paper ?? slip.lines ?? []))}.`;
      },
      review: () => slip.twice ? `Paul read the paper himself: the lines and the printed total both say ${printed}. It posted after his check.`
        : slip.kind === "disputed" ? `Paul has the slip with both figures, ${total} and ${sum}. He'll ${slip.waiting ? `ask ${name}` : `phone ${name} in the morning`} before anything posts.`
        : slip.stain ? `Paul ${slip.waiting ? `asked ${name} at the counter` : `phoned ${name}`}: the total under the stain was ${money(slip.stain.truth)}, not ${total}.`
        : slip.misread ? `Paul checked it against the slip: ${slip.misread.note}. He fixed it before it posted.`
        : `Paul checked it against the slip: Claude had it right. Freehand totals still all come to his table.`,
      docket: () => `Docket ${slip.order?.docket}'s day, ${slip.order?.day}, went into order ${slip.order?.id}'s record, which Claude reads with every request. ${name}'s delivery is confirmed.`,
      example: () => `Inez pinned three refunds, each worded differently with its minus total, to Claude's examples. It re-read this one as ${money(-(slip.total ?? 0))}, and it posted.`,
    };
    return { correct: true, text: done[route](), minutes: 0, follow: route === "repair" ? slip.next : undefined };
  }
  // Wrong routes: the symptom the closing desk sees.
  if (slip.kind === "summary") {
    const tonight = slip.due === "tonight";
    if (route === "post") return { correct: false, minutes: 1, text: `${name}'s summary ran live at full price, 4¢ instead of 2¢. It wasn't wanted until Monday.` };
    if (route === "batch") return { correct: false, minutes: 4, text: `This batch took longer than most and came back at 11:40 p.m. The committee drew the stalls at 9 without ${owns(slip.stall)} summary.` };
    const missed = tonight ? "It missed the 9 p.m. draw." : "It missed tonight's batch.";
    if (route === "repair") return { correct: false, minutes: 2, text: `There was nothing to correct, so the summary sat at the desk. ${missed}` };
    if (route === "review") return { correct: false, minutes: 4, text: `Paul was handed a season summary nobody needed checked. ${missed}` };
    if (route === "docket") return { correct: false, minutes: 2, text: `There's no docket behind a season summary. ${missed}` };
    return { correct: false, minutes: 3, text: `Inez pinned an example for a summary that had nothing wrong with it. ${missed}` };
  }
  if (kind === "typed") {
    // A record that was right as it stood: every other move costs time.
    const sure = slip.confidence !== undefined;
    if (route === "batch") return { correct: false, minutes: slip.waiting ? 4 : 2, text: slip.waiting
      ? `${name} left without a confirmation. The batch posted the record after they'd gone home.`
      : `A record that was ready waited in the batch, and ${books} stayed open overnight.` };
    if (route === "repair") return { correct: false, minutes: 2, text: slip.order ? `The day came from docket ${slip.order.docket}, not the chat. Rechecking the chat had nothing to add${at}.`
      : slip.credit ? `Claude re-read it and got the same ${total} refund. It was already right${at}.`
      : slip.after ? `The re-read had already fixed it. The same record came back${at}.`
      : `The check had nothing to flag. The same record came back${at}.` };
    if (route === "review") return { correct: false, minutes: 2, text: slip.order ? `Paul checked a day that already came from docket ${slip.order.docket}${at}.`
      : slip.credit ? `Paul checked a refund Claude had already read right${at}.`
      : sure ? `Paul checked a ${segmentOf(slip).name} total that was right${at}. Those scores held up last month.`
      : `Paul spent four minutes on a slip that was right${at}.` };
    if (route === "docket") return { correct: false, minutes: 2, text: slip.order ? `The day already came from docket ${slip.order.docket}. Pulling it again changed nothing${at}.`
      : `There was no delivery day in question. The record came back the same${at}.` };
    return { correct: false, minutes: 2, text: slip.credit ? `The slip says “REFUND” outright, and Claude already read it right. The new example changed nothing${at}.`
      : `Inez pinned an example for a slip Claude already reads right${at}.` };
  }
  const offBy = slip.paper ? `a line Claude misread: the lines add to ${sum}, the slip's to ${printed}` : "";
  if (route === "post") {
    if (kind === "date") return { correct: false, minutes: 8,
      text: `${owns(slip.stall)} record says ${slip.carried}. Docket ${slip.order?.docket} says ${slip.order?.day}; the delivery is booked for the wrong day.` };
    if (kind === "handwritten") return slip.misread
      ? { correct: false, minutes: 6, stake: true, text: `${total} posted unchecked; Claude said it was ${slip.confidence}% sure. On Monday ${name} called: ${slip.misread.note}.` }
      : { correct: false, minutes: 2, text: `${total} posted unchecked. It happened to be right, but 1 in 5 freehand totals at that score weren't, so Paul spent Monday checking it.` };
    if (kind === "stained") return { correct: false, minutes: 6, stake: true, text: `${total} posted. On Monday ${name} called: ${slip.stain?.guess}.` };
    if (kind === "credit") return { correct: false, minutes: 6, stake: true,
      text: `${owns(slip.stall)} record shows a ${total} charge to Juniper Kitchen. The slip said: “${slip.credit?.note}”` };
    if (slip.kind === "disputed" && !slip.twice) return { correct: false, minutes: 6, stake: true,
      text: `${total} posted. The slip's own lines come to ${sum}, and nobody asked ${name} which was meant.` };
    if (slip.paper) return { correct: false, minutes: 6, stake: true, text: `${total} went on ${books} with ${offBy}.` };
    return { correct: false, minutes: 6, stake: true, text: `${total} went on ${books}. The slip says ${printed}.` };
  }
  if (route === "batch") {
    if (kind === "date") return { correct: false, minutes: 6, text: `The record posted from the batch with the summary's ${slip.carried}. ${name}'s delivery is booked for the wrong day.` };
    if (kind === "handwritten" && !slip.misread) return { correct: false, minutes: 3, text: `${slip.waiting ? `${name} left without a confirmation, and the` : "The"} batch posted ${total} hours later, unchecked.` };
    const posted = kind === "credit" ? `a ${total} charge` : total;
    return { correct: false, minutes: 4, stake: true, text: `${slip.waiting ? `${name} left without a confirmation, and the` : "The"} batch posted ${posted} hours later, unchecked.` };
  }
  if (route === "repair") {
    if (kind === "disputed") return { correct: false, minutes: 2, text: slip.twice
      ? `Claude read it a third time and got another total. Two reads that still don't add up mean a person should read the paper${at}.`
      : `Claude re-read it again: the same two numbers. ${slip.waiting ? `${name} is still waiting.` : "Nothing changed."}` };
    if (kind === "handwritten") return { correct: false, minutes: 3, text: `Claude's lines add up, so the check had nothing to say. It came back as ${total} again.` };
    if (kind === "stained") return { correct: false, minutes: 3,
      text: `Claude looked again. The stain hasn't moved, and the total still had to be a number, so it guessed ${money(slip.stain?.again ?? 0)} this time.` };
    if (kind === "date") return { correct: false, minutes: 3, text: `Claude looked back through the chat. Since 5 p.m. its early turns are a summary, so it found ${slip.carried} again.` };
    return { correct: false, minutes: 3, text: `The check had nothing to flag: the lines and total agree at ${total}. Claude read it as a charge again.` };
  }
  if (route === "review") {
    if (kind === "mismatch") return { correct: false, minutes: 4,
      text: `Paul spent four minutes on it. One re-read with the check's message comes first: it settles a misread without him, and he gets it if it doesn't.` };
    if (kind === "date") return { correct: false, minutes: 4, text: `Paul walked to the cabinet for docket ${slip.order?.docket} while ${name} waited, and the record Claude reads still has the summary's day.` };
    return { correct: false, minutes: 4, text: "Paul fixed this one by hand in 4 minutes. Claude's examples haven't changed, so the next refund will post as a charge too." };
  }
  if (route === "docket") {
    if (kind === "handwritten") return { correct: false, minutes: 2, text: "There was no delivery day in question. The freehand total still hasn't been checked." };
    return { correct: false, minutes: 2, text: "A docket was pulled and nothing changed. The total is still the problem." };
  }
  // example
  if (kind === "disputed") return { correct: false, minutes: 3, text: slip.twice ? "A new example went in. Claude still can't read this slip's total." : `A new example went in. It can't say which of the slip's two figures ${name} meant.` };
  if (kind === "handwritten") return { correct: false, minutes: 3, text: "A new example went in. The ink reads the same, and the total still hasn't been checked." };
  if (kind === "stained") return { correct: false, minutes: 3, text: "A new example went in. The stain is still over the total." };
  if (kind === "date") return { correct: false, minutes: 3, text: "A new example went in. The day on the record still came from the summary." };
  return { correct: false, minutes: 3, text: "A new example went in. This record's total still doesn't match its lines." };
}

// ---- Exam-style questions after a day (new scenarios: the skill transfers, the market's names and numbers don't) -------

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "market-close-q-credit-example", concept: "credit", objective: "4.2",
    prompt: "A property manager's pipeline uses Claude to extract contractor invoices into a ledger, then checks that the line items add up to the total. Credit memos arrive on the same form as invoices, worded as “deduct unused tiles from our next bill” or “adjustment for the late start”, never as “credit”. Last month 5 of 60 credit memos were recorded as charges. An instruction added two weeks ago, “Credits are negative”, has not stopped it. What change most directly fixes this?",
    options: [
      ["a", "Rewrite the instruction in capital letters and place a second copy at the very end, so the model can't miss it.", "The instruction has already failed; louder wording doesn't show the model what these memos look like."],
      ["b", "Add a few credit memos worded in different ways to the prompt's examples, each with its negative total, beside an invoice.", "Diverse examples of the hard case, each with the expected output, mark where an invoice ends and a credit begins."],
      ["c", "Retry every record from a contractor who has issued a credit before, up to three times, until a negative total comes back.", "The lines and total agree, so a retry with the same prompt has nothing new to correct."],
      ["d", "Send every record from contractors who have issued credits to a person, who checks each sign by hand before it posts.", "It routes by contractor rather than by kind of document, and fixes errors one at a time instead of at the source."],
    ],
    correct: "b",
    explanation: "When an instruction alone gives inconsistent results at a boundary, show the boundary: examples of the hard case, worded the ways it really appears, each with the expected output, beside the common case. Anthropic's prompting guidance asks for examples that are relevant, diverse and cover edge cases.",
  },
  {
    id: "market-close-q-blank-unreadable", concept: "stained", objective: "4.3",
    prompt: "A clinic's intake extractor returns null for the member ID on form 118, where a coffee ring covers the number, and also on form 131, where the patient left the field blank. Front-desk staff phone patients about blank fields but ask for a rescan of unreadable ones, and today they can't tell the two apart. Clearly printed IDs already extract correctly. What change most directly lets staff route each form the right way?",
    options: [
      ["a", "Add a line to the prompt asking Claude to mention, in a note beside the record, any smudge or stain it notices on the form.", "A free-text note beside a null isn't something the front desk's routing can read reliably."],
      ["b", "Send every form whose member ID comes back with low confidence to a person, who decides what the front desk should do next.", "It adds review work without recording which kind of missing value each form has."],
      ["c", "Retry every form that returns a null member ID, up to twice, so that a clearer reading of the number has a chance to come back.", "A blank field stays blank and a covered one stays covered; a retry can't recover what isn't on the page."],
      ["d", "Add a status field to the schema with the values present, blank and unreadable, plus one example form for each missing kind.", "An explicit status keeps each kind of missing value apart, and the contrasting examples show Claude where the line falls."],
    ],
    correct: "d",
    explanation: "Keep missing data explicit in the schema: a nullable field says a value is missing, and a status field (an enum) says which kind of missing it is. Contrasting examples teach the boundary. Structured outputs don't guarantee the capitalization of enum values, so compare them case-insensitively.",
  },
  {
    id: "market-close-q-schema-shape", concept: "typed", objective: "4.3",
    prompt: "A travel agency extracts expense receipts with Claude. Of 600 records last month, 9 failed to load because the amount came back as text such as “€84,50” or “USD 12.00” instead of a number. The accounting import needs the amount as integer cents, or null when a receipt's amount can't be read. Today the system prompt asks for JSON and the app parses the reply. What is the most reliable fix at the extraction step?",
    options: [
      ["a", "Add a line to the system prompt telling Claude to always write amounts as plain numbers with no currency symbols.", "It improves the odds but guarantees nothing; some amounts will still arrive as text."],
      ["b", "Parse each reply with regular expressions that strip currency symbols and codes, turning the text into structured fields.", "Every new format needs a new pattern, and the misses still reach the import."],
      ["c", "Use structured outputs with a schema that makes the amount a nullable integer, so every reply arrives in that shape.", "Constrained decoding enforces the shape instead of asking for it, and null keeps an unreadable amount explicit."],
      ["d", "Reject any record Claude reports as less than 90% confident, and extract those receipts a second time before importing.", "The failure is about shape, not confidence; confident records arrived as text too."],
    ],
    correct: "c",
    explanation: "Enforce the output's shape with structured outputs (JSON outputs or strict tool use). A nullable integer, written as a type array, keeps 'can't read it' explicit instead of forcing a guess. The guarantee covers completed responses: a refusal or a `max_tokens` cut-off can still break it, and it says nothing about whether a value is right.",
  },
  {
    id: "market-close-q-schema-not-truth", concept: "typed", objective: "4.3",
    prompt: "A freight broker moved its bill-of-lading extraction to strict tool use, and malformed records stopped entirely. On Thursday one bill passed validation: every required field was present and the total was an integer, 42,500 cents. Its four line items add up to 39,500 cents. The record was paid as extracted, and the overpayment surfaced only at the month-end audit. What does this show about the design?",
    options: [
      ["a", "The schema promises the bill's shape, not its truth; the total still has to be added up against its lines in code.", "The schema and the line-sum check catch different failures, so both are needed."],
      ["b", "The schema is too loose; marking more of its fields as required would have stopped this record before it was paid.", "More required fields constrain shape, not whether the numbers agree."],
      ["c", "The schema needs a rule requiring the total to equal the sum of the line items, so that strict tool use can enforce it.", "JSON Schema can't relate one field to the sum of others, and structured outputs don't support numeric constraints; that check belongs in code."],
      ["d", "The extraction should also report a confidence score, because a confident record is almost always a correct one.", "An uncalibrated score can be high on a wrong total."],
    ],
    correct: "a",
    explanation: "Schemas remove malformed output. A well-formed record can still be wrong, so business checks such as the line sum run in your own code before anything is paid.",
  },
  {
    id: "market-close-q-repair-loop", concept: "mismatch", objective: "4.4",
    prompt: "A pharmacy extracts supplier purchase orders from clear PDFs. Order 7741 lists three lines of $120.00, $96.40 and $96.00 and prints a total of $312.40. Claude's record has the same three lines but a total of $321.40, so the line-sum validator rejects it. The pharmacist who reviews flagged orders has two slots left today, and the order must go out this afternoon. What should the pipeline do with this record?",
    options: [
      ["a", "Retry the same request unchanged, since a second extraction of a clear document usually comes out differently anyway.", "Without the error, nothing tells the retry what to correct."],
      ["b", "Send the PDF back with Claude's wrong output and the error naming both figures, then run the line-sum check again.", "A specific error on a clear source is exactly what a retry with validation feedback fixes."],
      ["c", "Set the total to null so nothing wrong is paid, and ask the supplier to send the same order again tomorrow.", "It throws away a total the document prints clearly."],
      ["d", "Send it to the pharmacist's queue with both figures, because any record that fails a check should go to a person first.", "Over-gating spends a scarce review slot on something a targeted retry settles."],
    ],
    correct: "b",
    explanation: "Retry with validation feedback works when the source is clear and the error is in the extraction. Send the source, the failed output and the specific error, then validate again.",
  },
  {
    id: "market-close-q-source-conflict", concept: "disputed", objective: "4.4",
    prompt: "A school office extracts field-trip payment forms. One form lists payments of $25.00, $30.00 and $15.00 and, underneath, a handwritten total of $80.00. Claude's record matches the form exactly, and the line-sum validator flags the $10.00 difference. One retry with the form, the failed record and the validator's message returned the identical record. The parent who filled it in has already left. What should happen to this record next?",
    options: [
      ["a", "Retry again with both the form and a firmer instruction to check that the total agrees with the lines before saving.", "The extraction is faithful, so forcing agreement makes a figure up."],
      ["b", "Save the line sum of $70.00, because individual payment lines are more often right than a total written underneath.", "A silent pick between two figures nobody has confirmed."],
      ["c", "Save the written $80.00, because the total is the figure the parent chose to write as the amount actually paid.", "Also a silent pick; the parent may have meant either figure."],
      ["d", "Hold it back with both figures marked as a conflict, so someone can check with the parent which one is right.", "The conflict is in the source, so a person who can ask decides."],
    ],
    correct: "d",
    explanation: "Bound the repair loop. When the source contradicts itself, a retry returns the same thing: flag the conflict and route both figures to review.",
  },
  {
    id: "market-close-q-split-queues", concept: "summary", objective: "4.5",
    prompt: "On a Friday afternoon a ticketing company has 20 customers waiting in live chat for refund confirmations, and 40 monthly account digests that managers read at a Monday 9 a.m. meeting. A live request costs about 3 cents and the same request through the Message Batches API about 1.5 cents. The afternoon's budget is $1.40. How should the work be sent?",
    options: [
      ["a", "Batch all 60 requests to save money, and poll the batch every minute so the chat confirmations can go out early.", "Batches have no latency guarantee: most finish within an hour, but results can take up to 24 hours."],
      ["b", "Send all 60 as live requests, so every customer and every digest gets the same fast and predictable service.", "$1.80 is over budget, paying double for work nobody is waiting on."],
      ["c", "Send the 20 confirmations live and the 40 digests as one batch: about $1.20, and well before Monday's meeting.", "People waiting get live answers, and work whose deadline is more than 24 hours away gets the half-price batch."],
      ["d", "Run the digests live now while chat is quiet, then batch the refund confirmations once the waiting queue clears.", "The people waiting get the slow lane."],
    ],
    correct: "c",
    explanation: "Schedule by who is waiting and by the deadline: synchronous requests for live customers, the Message Batches API for independent work whose deadline leaves room for the 24-hour window.",
  },
  {
    id: "market-close-q-custom-id", concept: "summary", objective: "4.5",
    prompt: "A university's batch of 1,200 course-feedback summaries has ended. The results file lists them in a different order from the requests: 1,193 succeeded, 5 errored with an internal server error and 2 expired. Each request was sent with a custom_id naming its course, such as feedback-chem-101. The department needs every summary by next Wednesday. What should the team do with the results?",
    options: [
      ["a", "Join each result to its course by custom_id, keep the 1,193 successes, and resubmit only the 7 that did not succeed.", "The ID joins results whatever the order; errored and expired requests aren't billed and can be resubmitted alone."],
      ["b", "Rerun the whole batch so that all 1,200 results arrive together and line up with the order the requests were sent in.", "It repeats 1,193 finished summaries, and batch results never promise an order."],
      ["c", "Join each result to a course by its position in the file, since the batch held exactly the same 1,200 requests.", "Results can come back in any order, so summaries land on the wrong courses."],
      ["d", "Stop batching this job and run only live requests for all 1,200 summaries, so any failure shows up right away.", "Full price for work with days of slack."],
    ],
    correct: "a",
    explanation: "Join batch results by custom_id, never by position. Resubmit only what didn't succeed: server errors and expired requests can go again as they are, but an invalid request has to be fixed first or it fails again.",
  },
  {
    id: "market-close-q-tool-loop", concept: "summary", objective: "4.5",
    prompt: "A logistics team wants to move its 500 nightly route reconciliations to the Message Batches API. Each one currently runs as an agent loop: Claude calls the company's own get_shipment tool two or three times, the application runs each lookup and returns a tool_result, and Claude then writes the reconciliation. The results are read the next afternoon. What is the main problem with batching them as they are?",
    options: [
      ["a", "Batch requests can't include tool definitions, so get_shipment would have to be removed from every request first.", "Batches support tool use, server tools included; what one entry can't do is hand a client tool call to your code and resume."],
      ["b", "Each batched request is one call, so the app can't answer lookups mid-request; include the shipment data up front.", "Each batch entry returns one message, so a client tool call can't be run and answered inside it."],
      ["c", "Batch results come back in any order, so each route's shipment lookups would get mixed up with another route's.", "Order is handled by custom_id and has nothing to do with tool calls."],
      ["d", "A batch is limited to 100 requests, so the 500 reconciliations would have to be split across five separate batches.", "The limit is 100,000 requests or 256 MB."],
    ],
    correct: "b",
    explanation: "Batch work should be single-shot. If Claude needs data from your own tools, fetch it first and put it in the request, or keep the loop on the synchronous API. Running each round of the loop as a new batch would work, but every round can take up to 24 hours.",
  },
  {
    id: "market-close-q-compaction", concept: "date", objective: "5.1",
    prompt: "An airline's support assistant handles each customer's claim in one long conversation, which is compacted when it grows long. Early in one claim, the customer and the assistant agreed on refund RF-88 of $1,240.00 for two cancelled flights, plus voucher V-12 worth $150.00. After compaction, the summary said “a refund of about $1,200 was agreed.” The assistant then issued $1,200.00 and no voucher. What design change prevents this?",
    options: [
      ["a", "Write a custom summarization prompt telling Claude to keep every amount and code it sees whenever the conversation is compacted.", "A real feature that helps, but the summary is still the only copy of a critical fact."],
      ["b", "Move the assistant to a model with a larger context window, so that the conversation never needs compacting at all.", "A longer window alone can't guarantee recall, and quality degrades as a conversation grows."],
      ["c", "Keep each agreed refund and voucher as a structured record with its ID and amount, loaded into every request.", "The facts survive compaction because they never lived only in the conversation."],
      ["d", "After each compaction, copy the amounts in the summary into structured notes on the customer's profile for good.", "It makes the summary's rounding permanent; the summary was the source of the error."],
    ],
    correct: "c",
    explanation: "Critical facts belong in structured state keyed by record ID, with their source, loaded into each request. A summary is not a source.",
  },
  {
    id: "market-close-q-review-segment", concept: "handwritten", objective: "5.5",
    prompt: "An insurer's extraction pipeline records a confidence score that Claude reports for each claim amount. Checked against 3,000 labelled claims, amounts from typed forms scored 95% or higher were right 99% of the time, but amounts from faxed forms scored 95% or higher were right only 82% of the time. Tonight 60 claims came in, 9 of them faxed, and one adjuster has 12 review slots. How should the slots be used?",
    options: [
      ["a", "Review all 9 faxed claims, then use the other 3 slots on a random sample of typed claims that passed.", "The uncalibrated segment is covered in full, and the random sample keeps checking that the typed scores still hold."],
      ["b", "Review the 12 claims with the lowest reported confidence across all 60, whatever kind of form each came from.", "The score holds for typed forms but not faxed ones, whose errors arrive at 95%+ and pass this queue."],
      ["c", "Raise the auto-approve threshold to 98% for every kind of form, and review whatever falls below it, up to 12.", "One threshold across segments ignores that the faxed scores were never calibrated."],
      ["d", "Review 12 claims chosen at random from all 60, so that every claim has the same chance of being checked.", "A uniform sample under-covers the segment where the errors are."],
    ],
    correct: "a",
    explanation: "A confidence score is usable only after it's checked against labelled results, segment by segment. Where it holds (typed), a threshold plus a random audit works; where it doesn't (faxed), review the whole segment.",
  },
  {
    id: "market-close-q-batch-window", concept: "summary", objective: "4.5",
    prompt: "Customers can request an account statement at any hour, and a bank promises each statement within 36 hours of the request. A developer wants to send them through the Message Batches API at half the price, collecting requests as they arrive and submitting them together. Most batches finish within an hour, but one can take up to 24 hours, and requests still unprocessed then expire. How often must the job submit a batch?",
    options: [
      ["a", "Once a night at midnight, since most batches finish within an hour and few customers check overnight anyway.", "A request just after midnight waits 24 hours for the next run, plus up to 24 hours of processing."],
      ["b", "Once a day is enough, because a batch that runs past 24 hours is retried automatically until it finishes.", "Requests still unprocessed at 24 hours expire; nothing retries them for you."],
      ["c", "Never: send every statement as a live request, so the 36-hour promise doesn't depend on a batch at all.", "It keeps the promise but pays double for work with 36 hours of slack."],
      ["d", "At least every 12 hours, so the wait before submitting plus 24 hours of processing stays inside 36.", "The worst case is the longest wait before submission plus the full 24-hour window."],
    ],
    correct: "d",
    explanation: "Plan with the worst case, not the typical one: the longest wait before submission plus the 24-hour processing window must fit inside the deadline.",
  },
];

// ---- What each vendor said (under "More details"): the same few lines across the slips that look alike ---------------

const atCounter = ["Can you confirm my total before I pack up?", "Typed it up this afternoon. Can I get my confirmation?", "Should be a quick one. I'm parked outside."];
const goneHome = ["Left my slip in the tray. Post it when you can.", "Had to run. The slip's in the tray.", "Typed it before I left. Should be simple."];
export function lineFor(slip: Slip): string {
  const pick = slip.pick;
  if (slip.kind === "summary") return slip.due === "tonight" ? "The committee needs my summary at nine for the stall draw. Can it be ready?" : "No rush on my season summary. Monday's fine.";
  if (slip.order) return "Just confirm my delivery day for next week.";
  if (slip.credit) return slip.waiting ? "Juniper Kitchen was short this week. I wrote it on the slip." : "Juniper Kitchen was short this week. It's on the slip in the tray.";
  if (slip.form === "handwritten" || slip.form === "boxed") return slip.waiting ? "Printer's out of ink, so I wrote it by hand. Can I get my confirmation?" : "Printer's out of ink, so I wrote it by hand. I'll go, just post it.";
  if (slip.stain || slip.corner) return slip.waiting ? "Sorry about the coffee. Can you still read it?" : "Someone knocked the urn over my slip. Sorry, I had to run.";
  return (slip.waiting ? atCounter : goneHome)[pick % 3];
}

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Slip>[] {
  const base = Math.floor(random() * vendors.length);
  const amounts = Math.floor(random() * 12);
  // The first day has both deadlines: one summary wanted Monday and one needed tonight, in either order, so the batch's
  // 24-hour window is felt against a real deadline before the plan asks about it.
  const tonightFirst = random() < .5;
  const day: readonly { concept: Concept; returning: boolean }[] = number === 1
    ? [{ concept: "typed", returning: false }, { concept: "summary", returning: false }, { concept: "mismatch", returning: false },
      { concept: random() < .5 ? "typed" : "mismatch", returning: false }, { concept: "summary", returning: false }]
    : picks;
  let summaries = 0;
  return day.map(({ concept, returning }, index) => {
    const due = number === 1 && concept === "summary" ? (summaries++ === 0) === tonightFirst ? "tonight" : "monday" : undefined;
    const slip = slipFor(concept, amounts + index, vendors[(base + index) % vendors.length], due);
    return { id: `mc${number}-t${index + 1}`, concept, returning, customer: slip.vendor, line: lineFor(slip), kind: "single" as const, items: [slip] };
  });
}

export const content: ShiftContent<Concept, Slip> = {
  concepts: ["typed", "summary", "mismatch", "handwritten", "date", "stained", "credit", "disputed"],
  unlockOrder: [["typed", "summary", "mismatch"], ["handwritten", "date", "stained"], ["credit", "disputed"]],
  easy: "typed",
  size: (number) => number === 1 ? 5 : 6,
  // One refund a day: once Inez pins refund examples, a second refund read as a charge that day would contradict them.
  maxPerShift: { credit: 1 },
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

/** A day's lineup: each kind takes its own amounts in turn; Ortega orders bring their own vendors. "tonight" is a summary
 *  needed at 9 p.m.; every other summary in a lineup is wanted Monday. */
function lineup(plan: readonly Kind[], start: number): DayCustomer<Slip>[] {
  serial = start;
  const turn: Partial<Record<Concept, number>> = {};
  return plan.map((entry, index) => {
    const kind: Concept = entry === "tonight" ? "summary" : entry;
    const pick = turn[kind] ?? 0;
    turn[kind] = pick + 1;
    const slip = slipFor(kind, pick, vendors[index % vendors.length], kind === "summary" ? entry === "tonight" ? "tonight" : "monday" : undefined);
    return { name: slip.vendor, line: lineFor(slip), item: slip };
  });
}

function normal(): DayCustomer<Slip>[] {
  return lineup(["typed", "summary", "mismatch", "handwritten", "date", "typed", "credit", "disputed", "stained", "tonight"], 0);
}

/** Saturday close: thirty slips at once, a line at the counter, every kind of slip. */
function big(): DayCustomer<Slip>[] {
  return lineup(["typed", "summary", "handwritten", "typed", "mismatch", "date", "typed", "summary", "credit", "handwritten",
    "stained", "disputed", "tonight", "typed", "mismatch", "handwritten", "date", "typed", "summary", "credit",
    "stained", "handwritten", "mismatch", "summary", "typed", "disputed", "date", "typed", "summary", "typed"], 100);
}

const fieldsOf = (slip: Slip): readonly (readonly [string, string])[] => {
  if (slip.form === "job") return [["Job", "Season sales summary"], ["custom_id", slip.customId ?? ""],
    ["Wanted by", slip.due === "tonight" ? "Tonight, 9 p.m. (3 hours from now)" : "Monday morning"], ["Vendor", "Gone home"]];
  const lines = slip.lines ?? [];
  return [
    ["Slip", slip.form === "handwritten" ? "Freehand" : slip.form === "boxed" ? "Handwritten in the form's boxes" : slip.stain ? "Typed, under a coffee stain" : "Typed"],
    ["Lines", lines.map(money).join(" + ")],
    ["Total Claude read", money(slip.total ?? 0)],
    ["Claude's lines add to", money(add(lines))],
    ["Printed on the paper", slip.stain ? "Under a coffee stain" : slip.printed === undefined || slip.form === "handwritten" ? "Handwritten" : money(slip.printed)],
    ...(slip.credit ? [["Written on the slip", `“${slip.credit.note}”`] as const] : []),
    ...(slip.confidence ? [["Claude says it's sure", `${slip.confidence}%`] as const] : []),
    ...(slip.delivery ? [["Delivery", `${slip.delivery.day} · from the ${slip.delivery.source}`] as const] : []),
    ...(slip.order ? [["Order", slip.order.id] as const] : []),
    ["Vendor", slip.waiting ? "At the counter" : "Gone home"],
  ];
};

export const dockets: ContextPaper = { title: "Order dockets", tag: "on file", trusted: true,
  text: orders.map((o) => `${o.id} ${o.vendor}: ${o.day}, docket ${o.docket}.`).join(" ") };
export const chatSummary: ContextPaper = { title: "The 5 p.m. chat summary", tag: "after compaction",
  text: "“Ortega orders deliver Tuesday, and one on Thursday.” No order numbers." };
export const serviceClock: ContextPaper = { title: "Service clock", tag: "tonight", trusted: true,
  text: "A vendor at the counter needs a confirmation within seconds. Most season summaries are wanted Monday; now and then one is needed tonight." };
export const examplesPaper: ContextPaper = { title: "Claude's examples", tag: "examples",
  text: "Three sample slips show Claude what to return. All three are ordinary charges. Since Tuesday the instructions also say “Refunds are negative.”" };
export const reviewDesk: ContextPaper = { title: "Review desk", tag: "last month", trusted: true,
  text: "Checked against 2,000 of last month's slips: at 95%+ sure, typed totals were right 99 in 100, boxed handwriting 98, freehand 80." };
export const theCheck: ContextPaper = { title: "The automatic check", tag: "shape check",
  text: "It checks the record's shape, and compares Claude's total with Claude's own lines. It never sees the paper." };

export const marketClose: MissionPack<Concept, Slip, Route, Kind> = {
  id: "market-close",
  missionId: "market-close",
  replaces: ["market-close", "market-rush", "kitchen-extract"],
  track: "architect-foundations",
  place: "market-hall",
  building: "Jefferson Market Hall",
  room: "Vendor intake and closing desk",
  title: "Close the market's books",
  objectives: ["4.2", "4.3", "4.4", "4.5", "5.1", "5.5"],
  people: {
    brief: inez, summary: inez,
    // The "Why" after a move: Paul for what lands on his table or his calls; Inez for the rest.
    why: (concept) => ["disputed", "handwritten", "stained", "date"].includes(concept) ? paul : inez,
    setup: inez, bigDay: paul,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (slip) => ({
    heading: slip.form === "job" ? `Season sales summary · ${slip.stall}` : slip.after ? `${slip.stall} · record after ${slip.after}` : `${slip.stall} · Claude's record`,
    lines: fieldsOf(slip),
    quote: slip.kind === "date" ? `From the 5 p.m. chat summary: “Ortega orders deliver Tuesday, and one on Thursday.”` : undefined,
  }),
  // The desk's standing papers go with every slip, so which papers are out never says what kind of slip it is.
  context: (ticket) => {
    const slip = ticket.items[0];
    const own: ContextPaper[] = [];
    if (slip.form !== "job") own.push({ title: `The slip · ${slip.stall}`, tag: slip.form, trusted: true,
      text: slip.stain ? "One line, stained through. Neither the line nor the total can be read."
        : slip.credit ? `The same form as a charge. Written on it: “${slip.credit.note}” ${money(slip.printed ?? 0)}.`
        : `${slip.form === "handwritten" ? "Freehand" : slip.form === "boxed" ? "Handwritten in the form's boxes" : "Typed and clear"}.${slip.printed !== undefined && slip.form === "typed" ? ` Total printed underneath: ${money(slip.printed)}.` : ""}` });
    if (slip.kind === "date") own.push(chatSummary);
    return [...own, theCheck, serviceClock, reviewDesk, examplesPaper, dockets];
  },
  fieldTerms: ["custom_id"],
  copy: {
    person: "Vendor",
    routesLabel: "What the closing desk does",
    itemsLabel: "Slips at the intake",
    howto: "Read Claude's record against the paper, then decide what happens to it.",
    done: "That's the books closed for tonight. The vendors are back tomorrow.",
    back: "Back to the market hall",
    first: "At closing, every vendor hands in a slip and Claude turns it into a record for their books. Last month wrong totals went on vendors' books and two deliveries went out on the wrong day. You decide what happens to each record.",
    clean: (mission) => `Mission ${mission}. Every total last night matched its slip. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Last night's misses cost Paul ${minutes} extra minutes of calls and checks. Some of those vendors are back.`,
    unlock: {
      handwritten: "New today: a few vendors are out of printer ink, so handwritten slips are coming in.",
      date: "New today: delivery orders. I take them by chat with Claude all evening, and the chat gets compacted at 5.",
      stained: "New today: the coffee urn tipped over at the intake. A few slips came in stained.",
      credit: "New today: some vendors are paying Juniper Kitchen back for short deliveries.",
      disputed: "New today: some vendors had help writing their slips. Check the paper, not just Claude's copy.",
    },
    closingClean: "Every vendor's book matches their slip tonight. That's the desk working.",
    closingSome: (minutes) => `Tonight's misses cost Paul ${minutes} extra minutes of calls and checks. Tomorrow's slips will show whether the habits held.`,
    stakeLabel: "Wrong totals posted",
  },
  rules: {
    intro: "You've handled each slip by hand. For Saturday close Claude runs the desk by itself, so it needs your closing plan. Then watch a normal evening.",
    kinds: [
      { id: "typed", label: "A typed slip that checks out", detail: "all three numbers agree; the vendor may be at the counter", sample: slipFor("typed", 0) },
      { id: "summary", label: "A season summary wanted Monday", detail: "stands alone; nobody is waiting", sample: slipFor("summary", 1, undefined, "monday") },
      { id: "tonight", label: "A season summary needed tonight", detail: "wanted at 9 p.m., 3 hours from now", sample: slipFor("summary", 2, undefined, "tonight") },
      { id: "mismatch", label: "A record whose total and lines disagree", detail: "the sum check flags it the first time", sample: slipFor("mismatch", 0) },
      { id: "disputed", label: "A re-read that didn't fix it", detail: "the numbers still disagree after one re-read", sample: slipFor("disputed", 3).next! },
      { id: "handwritten", label: "A freehand total Claude is sure of", detail: "Claude says it's 95% sure or more", sample: slipFor("handwritten", 4) },
      { id: "stained", label: "A total nobody can read", detail: "the total is under a coffee stain", sample: slipFor("stained", 0) },
      { id: "date", label: "A delivery day from the chat summary", detail: "the order's docket is on file", sample: slipFor("date", 1) },
      { id: "credit", label: "A refund written like a charge", detail: "the slip never says 'refund'", sample: slipFor("credit", 6) },
    ],
    kindOf,
    fieldTerms: ["custom_id"],
  },
  day: {
    name: "Saturday close",
    kind: "Rush",
    brief: "Saturday close: thirty slips at once and a line at the counter. Nobody's at the intake tonight, so Claude works your plan. I have 48 minutes at my table, and tonight's Claude budget is $1.35.",
    limits: { staffMinutes: 48, spendCents: 135 },
    routeMinutes: { review: 4 },
    // Stages 2 and 3 count spend in playLanes (lib/missions/market-lanes.ts): every slip's first read is a live call. These
    // per-route prices are the same live and batch prices, for the per-kind rules the checks and the old panel run.
    personCents: 0,
    routeCents: { post: 4, batch: 2, repair: 4 },
    handoffRoutes: ["review"],
    stakeGoal: "No wrong total posted to a vendor's books",
    normal,
    big,
    held: "Saturday closed with every total matching its slip and every vendor at the counter answered. The plan stays as it is.",
    missed: "We didn't close clean. Each vendor below names the setting that sent them wrong.",
    replacedName: "The old closing desk",
  },
  scene: { stake: "vendor-slips", shape: "lanes" },
  guide: {
    hand: {
      name: "Closing time",
      goal: "Decide what happens to each vendor's slip, keep Paul inside his clock, and close with a ledger where every posted total matches its slip.",
      talk: [
        { line: "At closing every vendor hands in a slip, and Claude reads it into a record for their books. Last month wrong totals posted and Paul spent his evenings on the phone.", reply: "What do I do?" },
        { line: "For each slip, I'll tell you what Claude is about to do. You decide what actually happens. Paul can check slips at his table, but each one takes him four minutes.", reply: "How will I know it went well?" },
        { line: "At close the ledger over the counter has to match every slip, and everyone at the counter gets an answer.", reply: "Start closing" },
      ],
      steps: [
        "Hear what Claude is about to do with the slip.",
        "Check Claude's record against the paper.",
        "Pick what happens. Paul's answers show his minutes.",
        "Watch the ledger over the counter.",
      ],
    },
    setup: {
      name: "The closing plan",
      goal: "Set the closing plan one setting at a time, then run a normal evening on it with every slip handled right and the ledger reconciled.",
      talk: [
        { line: "Saturday, Claude runs the desk by itself. Nobody will be at the intake to decide, so it needs a closing plan: seven settings, from what runs live to which examples Claude reads with.", reply: "So I write down what I did?" },
        { line: "That's it. One setting a page, and each page shows how the old desk had it. Then we run a normal evening and check the ledger.", reply: "Show me the first setting" },
      ],
      steps: [
        "Read why the setting matters, then pick an option.",
        "Stuck? The hint points back to a slip from closing time.",
        "With every page seen, run a normal evening on the plan.",
        "If a slip goes wrong, change the setting it names and run again.",
      ],
    },
    bigDay: {
      name: "Saturday close",
      goal: "Run Saturday close on your closing plan and meet every goal under “To close Saturday”.",
      talk: [
        { line: "Saturday close: thirty slips at once and a line at the counter. Nobody's at the intake tonight, so Claude works your plan.", reply: "How much time do you have?" },
        { line: "I have 48 minutes at my table, four a slip, and tonight's Claude budget is $1.35.", reply: "What counts as a good close?" },
        { line: "No wrong total on any vendor's books, every slip handled right, my table inside its minutes and spend inside the budget. We'll run the old closing desk on the same Saturday so you can compare.", reply: "Open the doors" },
      ],
      steps: [
        "Read the goals and guess which limit your plan will come closest to.",
        "Watch the hall floor: the ledger fills, the line shrinks, Paul works his table.",
        "If a goal is missed, change the setting each vendor names and run Saturday again.",
      ],
    },
  },
};
