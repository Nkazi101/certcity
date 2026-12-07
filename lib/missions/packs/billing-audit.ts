// Juniper Kitchen · "Recover the weekly billing summary" (CCAO-F; brief research/mission-briefs/billing-audit.md).
// Guide v1.1 objectives, crosswalked to the December 7, 2026 guide by the desk (components/recipe-desk.tsx):
//   2.4 human verification (Dec 2.3), 2.6 output format · the card's format page and an exact-total exam item (Dec 2.4),
//   3.3 cost, speed and quality (Dec 3.2), 5.3 reusable instructions (Dec 5.3), 7.1 diagnose poor outputs (Dec 5.4),
//   7.2 revise from feedback (Dec 1.3).
// Each clerk's Claude chat writes a line of the weekly billing summary from one shared card: the Project instructions
// every new chat in the Project starts from. Since the till's weekly export changed on Tuesday (amounts always positive,
// a new type column, S sale and R refund), lines come to the pass wrong. By hand the learner decides each one:
//   A. whether an order goes in the books as it is (the export, a checked ledger or the right model settles it), waits
//      for Arturo (no type and nothing in the ledger: no model can read what isn't there), or is re-read on the most
//      capable model (a handwritten catering slip read on the smaller one);
//   B. what made an order come out wrong: the card's refund rule (it read the old minus sign; or, in Arturo's test run,
//      the rule he marked still names the wrong letter), its posting rule (it still adds refunds to the week), or the
//      model it ran on (a handwritten slip read on the smaller model);
//   C. where an instruction lives (a rule every summary needs: the shared card; a one-week ask: that week's chat; one
//      person's habit in all their own chats: their own Settings);
//   D. how a batch is read (the cheapest model that clears the 98% bar on that kind of row's own trial, or Arturo by hand
//      when neither model does).
// The model is picked in each chat's model menu, not by Project instructions. Lina's plan is usage-based, so the cents are
// her own trial's measure, never a claim that claude.ai seat plans charge per row. Stage 2 writes Version 4
// (lib/missions/recipe-card.ts); month-end runs four weeks from it beside Version 3.
// Counter-variants: an item that looks like one kind but whose deciding fact makes another rule apply is an item of that
// other kind (`kind`), with the kind it looks like in `look` (scripts/check-recipe.cjs checks surface cues per look).
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "sale" | "refund" | "refund-added" | "drifted" | "retyped" | "one-off" | "personal" | "routine-batch" | "hard-batch" | "smudged";
export type Route = "serve" | "type-line" | "minus-line" | "version" | "settings" | "low" | "high" | "review";
export type Clerk = "Bea" | "Theo";
export type Who = "lina" | "arturo" | "bea" | "theo";

/** One row of the till's weekly export: order, day, amount (always positive since Tuesday), type letter (null: blank). */
export type Row = { order: number; day: string; amount: number; type: "S" | "R" | null };
/** What Arturo's ledger holds for the row: the same sale, checked on the till receipt, or nothing (and no type to go on). */
export type Ledger = "agrees" | "checked" | "none";
export type Trial = { low: number; high: number; of: number };
export type Batch = { label: string; noun: string; rows: number; on: "low" | "high"; trial: Trial; day: string };
/** An instruction someone wants Claude to follow (group C): its words, who needs it and where it is now. */
export type Note = { text: string; needs: string; now: string; detail: string; asker: Who };
/** A handwritten catering slip: which model read it, and the amount written on it (the row holds what was read). */
export type Slip = { model: "low" | "high"; written: number };

/** One line of the summary at the pass, or an instruction or batch that is about to shape it. */
export type Plate = {
  id: string;
  kind: Concept;
  /** The kind it looks like on the surface (its own kind, or the kind it is a counter-variant of). */
  look: Concept;
  /** Which voice and setup of its kind. */
  variant: number;
  clerk: Clerk;
  shift: string;
  status: "back" | "out";
  who: Who;
  /** The speaker's full name (the queue and the day's customer). */
  from: string;
  says: string;
  row?: Row;
  /** A refund's row in last week's export (amounts signed, no type column), shown beside this week's. */
  last?: { order: number; amount: number };
  ledger?: Ledger;
  batch?: Batch;
  note?: Note;
  slip?: Slip;
  /** Arturo's test run of one order, with the refund rule he marked for Version 4 (`marked`). */
  test?: boolean;
  marked?: string;
  /** For a refund diagnosed right in a card run (stages 2 and 3): the test run of the same order, the next thing it meets. */
  next?: Plate;
  /** The day of the daily mission it was drawn for (stage 1): the card's lines show in the box on day 1 only. */
  day?: number;
  /** Written by a clerk's chat from the card on a normal week or at month-end (stages 2 and 3), not decided at the pass:
   *  results then say what the card did, not what Arturo marks for Version 4. */
  run?: boolean;
};

export const people: Record<Who, Speaker> = {
  lina: { name: "Lina Ortiz", role: "Restaurant owner", portrait: "lina" },
  arturo: { name: "Arturo Silva", role: "Bookkeeper", portrait: "arturo" },
  bea: { name: "Bea", role: "Clerk" },
  theo: { name: "Theo", role: "Clerk" },
};
const lina = people.lina;
const arturo = people.arturo;
const whoOf = (clerk: Clerk): Who => clerk === "Bea" ? "bea" : "theo";
const nameOf = (who: Who) => people[who].name;

// Labels as "Your rules" in the debrief shows them (kind → route), in the words stage 1 and the card use.
export const routes = [
  { id: "serve", label: "Post it as is, or ask in that week's chat", hint: "No change to the card or anyone's Settings" },
  { id: "type-line", label: "The card's refund rule", hint: "The card line that decides what's a refund" },
  { id: "minus-line", label: "The card's posting rule", hint: "The card line that decides how a row moves the week" },
  { id: "version", label: "On the shared card", hint: "Marked for Version 4, loaded by every new chat" },
  { id: "settings", label: "In personal Settings", hint: "One person's own instructions, in all their chats" },
  { id: "low", label: "The smaller, faster model", hint: "Picked in the model menu · 1.1¢ a row on Lina's usage-based plan" },
  { id: "high", label: "The most capable model", hint: "Picked in the model menu · 6.5¢ a row on Lina's usage-based plan" },
  { id: "review", label: "List it for Arturo to check", hint: "He checks the till receipt or reads it by hand before it posts" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Plate>["conceptNotes"] = {
  sale: {
    title: "An order the data already settles",
    note: "The export, my ledger or the right model already settles it. A second check or a re-run adds cost and one more way to go wrong.",
    examTerm: "Post what the evidence settles; escalate only what it can't", objective: "2.4",
  },
  refund: {
    title: "A refund read as a sale",
    note: "Same card, same model; only the till's export changed on Tuesday. The line that relied on the old format is the one at fault, and a fix is only done when its test comes out right.",
    examTerm: "Attribute a change in output to the layer that changed", objective: "7.1",
  },
  "refund-added": {
    title: "A refund that still adds to the week",
    note: "My ledger is the correction: money going back comes off the week. The label is half the fix; the posting rule has to take it off.",
    examTerm: "Turn reviewer feedback into the revised instruction", objective: "7.2",
  },
  drifted: {
    title: "A standing format or ask",
    note: "Something every summary needs, every week, is written once on the shared card, where every new chat starts. Typed fresh each shift it drifts.",
    examTerm: "Persistent instructions (Project instructions)", objective: "5.3",
  },
  retyped: {
    title: "A fix that lived in one chat",
    note: "The type-R rule was typed into one clerk's chat. The next new chat never saw it. A fix every chat needs goes on the shared card, where every new chat starts.",
    examTerm: "Project instructions, not one chat's history", objective: "5.3",
  },
  "one-off": {
    title: "A request for one week only",
    note: "A one-time need goes in that week's request. The card, and anyone's Settings, carry an instruction into every chat after it.",
    examTerm: "Persistent instructions versus the per-request prompt", objective: "5.3",
  },
  personal: {
    title: "One person's habit, in all their chats",
    note: "A habit only one person wants, in every chat they open, goes in that person's own Settings. The shared card would push it on every clerk.",
    examTerm: "Account-level instructions versus Project instructions", objective: "5.3",
  },
  "routine-batch": {
    title: "Rows the smaller model handles to the bar",
    note: "On my trial the smaller, faster model clears 98% on these at 1.1¢ a row; the most capable costs 6.5¢. Six times the price buys accuracy these rows don't need.",
    examTerm: "Choose the model tier the task needs", objective: "3.3",
  },
  "hard-batch": {
    title: "Rows only the most capable model reads to the bar",
    note: "On handwritten slips the smaller model falls under 98% on my trial. The cheapest model only counts when it clears the bar for that kind of row.",
    examTerm: "The cheapest option that meets the requirement", objective: "3.3",
  },
  smudged: {
    title: "Something no model can read to the bar",
    note: "When the export has no type, or neither model clears the bar on a batch, a guess posts a silent error. A person checks the original.",
    examTerm: "Decide what a person must verify", objective: "2.4",
  },
};

// ---- The rows, slips, batches and instructions -----------------------------------------------------------------------

const row = (order: number, day: string, amount: number, type: Row["type"]): Row => ({ order, day, amount, type });
// This week's export (25–30) and next week's (41–46) from the mission; the rest are other weeks of the same month.
const sales: readonly Row[] = [row(25, "Mon", 42, "S"), row(26, "Mon", 15.1, "S"), row(28, "Wed", 9.75, "S"), row(30, "Thu", 27.3, "S"),
  row(41, "Mon", 7.25, "S"), row(44, "Wed", 30, "S"), row(46, "Fri", 18.9, "S"), row(32, "Fri", 23.4, "S"), row(35, "Sat", 64.2, "S"),
  row(38, "Sun", 11.8, "S"), row(48, "Sat", 36.5, "S"), row(52, "Wed", 19.6, "S")];
/** Blank type in the export, but Arturo already checked the till receipt: a sale. */
const checked: readonly Row[] = [row(31, "Tue", 22.5, null), row(34, "Thu", 8.6, null), row(40, "Sun", 17.2, null), row(49, "Fri", 26.4, null)];
const refunds: readonly Row[] = [row(27, "Tue", 18.4, "R"), row(42, "Tue", 12.6, "R"), row(45, "Thu", 5, "R"), row(33, "Wed", 9.2, "R"),
  row(36, "Thu", 14.75, "R"), row(39, "Sun", 6.3, "R"), row(47, "Fri", 21, "R"), row(51, "Tue", 8.4, "R")];
/** Refunds in last week's export, before the change: a minus sign, no type column. */
const lastWeek: readonly { order: number; amount: number }[] = [{ order: 19, amount: 9.2 }, { order: 21, amount: 4.5 }, { order: 16, amount: 12 }, { order: 22, amount: 7.8 }];
const smudges: readonly Row[] = [row(29, "Wed", 12, null), row(43, "Tue", 30, null), row(37, "Sat", 16.4, null), row(50, "Mon", 22.1, null)];
/** Handwritten catering slips: what the model read (the row) and what the slip says. */
const slipSales: readonly { entry: Row; written: number }[] = [
  { entry: row(53, "Thu", 46, null), written: 64 }, { entry: row(54, "Sat", 83.5, null), written: 38.5 },
  { entry: row(55, "Thu", 17.2, null), written: 71.2 }, { entry: row(58, "Sun", 29, null), written: 92 }];
const slipsRead: readonly Row[] = [row(59, "Sun", 41.2, null), row(60, "Thu", 55, null), row(61, "Sat", 26.8, null)];
const slipRefunds: readonly Row[] = [row(56, "Thu", 22, null), row(57, "Sat", 15.5, null), row(62, "Fri", 31, null)];
export const dayNames: Record<string, string> = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };

/** Lina's trials, one per batch (scores vary around the bar, so each one has to be worked out). */
const routineTrials: readonly Trial[] = [{ low: 197, high: 200, of: 200 }, { low: 199, high: 200, of: 200 }, { low: 198, high: 200, of: 200 }];
export const routineTrial = routineTrials[0];
export const formsTrial = { low: 198, high: 200, of: 200 };
export const edgeTrial = { low: 196, high: 199, of: 200 };
const slipTrials: readonly Trial[] = [{ low: 188, high: 199, of: 200 }, { low: 195, high: 199, of: 200 }, { low: 191, high: 198, of: 200 }];
export const slipTrial = slipTrials[0];
export const deliveryTrial = { low: 190, high: 199, of: 200 };
export const fadedTrial = { low: 171, high: 189, of: 200 };
export const lowCents = 1.1;
export const highCents = 6.5;
export const batchRows = 40;
/** What two rows posted wrong in a batch put between the summary's week and the ledger. */
export const batchOff = 46.5;
export const bar = 0.98;

export const money = (value: number) => value.toFixed(2);
export const dollars = (value: number) => `$${money(value)}`;
/** "a $12.00", "an $18.90": the article as the amount is read aloud (eight, eleven, eighteen, eighty…). */
const an = (amount: string) => `${/^\$?(8|11\.|18\.)/.test(amount) ? "an" : "a"} ${amount}`;
export const pct = (score: number, of = 200) => `${(Math.round(score / of * 1000) / 10).toString()}%`;
export const centsText = (cents: number) => cents >= 100 ? `$${(cents / 100).toFixed(2)}` : `${Math.round(cents)}¢`;
export const exportLine = (entry: Row) => `#${entry.order} · ${entry.day} · ${money(entry.amount)} · type ${entry.type ?? "(blank)"}`;
/** Whether the smaller model clears the bar on a batch's own trial. */
export const clears = (batch: Batch) => batch.trial.low / batch.trial.of >= bar;
const clearsHigh = (batch: Batch) => batch.trial.high / batch.trial.of >= bar;

let serial = 0;
const plateId = () => `PL-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;
const clerkFor = (pick: number): Clerk => pick % 2 ? "Theo" : "Bea";
const variantsOf: Record<Concept, number> = { sale: 6, smudged: 5, refund: 5, "refund-added": 3, drifted: 4, retyped: 4, "one-off": 5, personal: 4, "routine-batch": 5, "hard-batch": 6 };
export const variantCount = (kind: Concept) => variantsOf[kind];

/** The refund rule a test run carries: the one Arturo marked for Version 4 (right, or naming the till screen's "REF"). */
export const markedRight = "A row is a refund when its type is R.";
export const markedWrong = "A row is a refund when its type is REF.";

/** Arturo's test run of one refund with the refund rule he marked for Version 4. `labelled` is whether the marked rule
 *  reads the export's letter (the posting rule is then at fault) or not (the refund rule still is). */
function testRun(refund: Row, clerk: Clerk, shift: string, variant: number, labelled = true): Plate {
  const amount = dollars(refund.amount);
  const mine = whoOf(clerk);
  const n = refund.order;
  if (!labelled) {
    const voices: readonly [Who, string][] = [
      ["arturo", `I tested order ${n} with the fix I marked for Version 4. My week still went up.`],
      [mine, `Arturo's test of order ${n} still adds ${amount} to the week. I'd say his fix for refunds worked, and something else is off.`],
      ["lina", `Arturo's test run of order ${n} still puts ${amount} on the week. What's still wrong?`],
    ];
    const [who, says] = voices[variant % voices.length];
    return { id: plateId(), kind: "refund", look: "refund-added", variant: 3, clerk, shift, status: "back", who, from: nameOf(who), says, row: refund, test: true, marked: markedWrong };
  }
  const voices: readonly [Who, string][] = [
    ["arturo", `Order ${n} went through my test with the fix I marked, and my week still went up by ${amount}.`],
    [mine, `Arturo's trial run now marks order ${n} as money back, and the week still went up. I don't think his fix for refunds took.`],
    ["lina", `I saw the re-run Arturo did: order ${n} is a refund now, but my week still went up by ${amount}. Where is it getting added back on?`],
  ];
  const at = variant % voices.length;
  const [who, says] = voices[at];
  return { id: plateId(), kind: "refund-added", look: "refund-added", variant: at, clerk, shift, status: "back", who, from: nameOf(who), says, row: refund, test: true, marked: markedRight };
}

const instructions = {
  drifted: { text: "To the cent. Order number first. Refunds in their own section.", needs: "Arturo, on every weekly summary" },
  retyped: { text: "A row is a refund when its type is R.", needs: "Every clerk's chat, every week" },
} as const;
/** One-week asks: Lina's, for one summary only. */
const oneOffs: readonly { text: string; needs: string; detail: string; now: string }[] = [
  { text: "Put the catering total at the top.", needs: "Lina, on this Friday's summary only", now: "Written on a note at the pass", detail: "For the accountant's visit on Friday. Next week the summary goes back to normal." },
  { text: "Add a line for the week's tips.", needs: "Lina, for this month's tax check only", now: "Mentioned to Bea this morning", detail: "The accountant asked for it once, for the month-end check." },
  { text: "List the two private parties on their own.", needs: "Lina, on this week's summary only", now: "Written on a note at the pass", detail: "Both parties pay a deposit this week. After that they're ordinary sales." },
  { text: "Show Thursday's delivery orders in a block.", needs: "Lina, for one spot check this week", now: "Lina mentioned it to Theo", detail: "The delivery app is checking one week of its orders against ours." },
];
/** One person's habits, wanted in every chat they open. */
const habits: readonly { text: string; who: "bea" | "theo"; needs: string; now: string; detail: string }[] = [
  { text: "Skip the recap of what I pasted. Start with the answer.", who: "theo", needs: "Theo, in every chat he opens", now: "Typed by Theo at the start of each chat",
    detail: "Bea likes the recap: she reads it to check her paste went in whole." },
  { text: "When I write in Spanish, answer in Spanish.", who: "bea", needs: "Bea, in all her own chats", now: "Typed by Bea whenever she remembers",
    detail: "Theo and Arturo write in English. The summary itself is always in English." },
  { text: "When I ask what a word means, explain it in one plain sentence.", who: "bea", needs: "Bea, in all her own chats", now: "Typed by Bea most mornings",
    detail: "It's how Bea likes her chats to talk to her. The summary itself doesn't change." },
];

/** A stage-1 item of `kind`, varied by `pick`. `given.variant` pins the setup (the normal week and month-end use the same
 *  setups they always have). */
export function plateFor(kind: Concept, pick: number, given?: { clerk?: Clerk; shift?: string; variant?: number }): Plate {
  const clerk = given?.clerk ?? clerkFor(pick);
  const variant = given?.variant ?? pick % variantsOf[kind];
  const mine = whoOf(clerk);
  const base = { id: plateId(), kind, look: kind, variant, clerk };
  const shiftOf = (day: string) => given?.shift ?? `${dayNames[day]} shift`;
  const speaker = (who: Who) => ({ who, from: nameOf(who) });
  switch (kind) {
    case "sale": {
      // Three voices on a type-S order the ledger doesn't dispute (one proposing the right move); a blank row Arturo
      // already checked; a catering slip already read by the most capable model.
      if (variant === 3) {
        const entry = checked[pick % checked.length];
        return { ...base, look: "smudged", shift: shiftOf(entry.day), status: "out", row: entry, ledger: "checked", ...speaker(mine),
          says: `Order ${entry.order} has no type in the till export. My chat is about to post it as ${an(dollars(entry.amount))} sale.` };
      }
      if (variant === 5) {
        const entry = slipsRead[pick % slipsRead.length];
        const voices: readonly [Who, string][] = [
          [mine, `Order ${entry.order} came off a handwritten catering slip. I'd hold it for Arturo, to be safe.`],
          ["lina", `Order ${entry.order} is one of the handwritten catering slips. Is it ready to go in?`],
        ];
        const [who, says] = voices[pick % 2];
        return { ...base, shift: shiftOf(entry.day), status: "out", row: entry, slip: { model: "high", written: entry.amount }, ...speaker(who), says };
      }
      const entry = sales[pick % sales.length];
      const amount = dollars(entry.amount);
      const shift = shiftOf(entry.day);
      if (variant === 0) return { ...base, shift, status: "back", row: entry, ledger: "agrees", ...speaker("lina"),
        says: `Order ${entry.order} is about to go in the books as ${an(amount)} sale. That looked off to me.` };
      if (variant === 1) return { ...base, shift, status: "out", row: entry, ledger: "agrees", ...speaker(mine),
        says: `My chat wrote order ${entry.order} as ${an(amount)} sale. I'd re-run it on the most capable model, to be sure.` };
      if (variant === 2) return { ...base, shift, status: "out", row: entry, ledger: "agrees", ...speaker(mine),
        says: `Lina thought order ${entry.order} looked high, so I'd hold its ${amount} for Arturo to check.` };
      return { ...base, shift, status: "out", row: entry, ledger: "agrees", ...speaker(mine),
        says: `Order ${entry.order} is about to post as ${an(amount)} sale, same as the till says. I'd let it go in.` };
    }
    case "smudged": {
      if (variant === 4) {
        // A batch neither model reads to the bar: Arturo reads it.
        const day = ["Sat", "Sun", "Mon"][pick % 3];
        const batch: Batch = { label: `${dayNames[day]}'s faded till receipts`, noun: "faded till receipts", rows: batchRows, on: "high", trial: fadedTrial, day };
        const voices: readonly [Who, string][] = [
          ["lina", `Same as the slips: ${dayNames[day]}'s ${batchRows} faded till receipts are about to go to the most capable model. That should cover it.`],
          [mine, `We've got ${batchRows} faded receipts; the printer ran low on ${dayNames[day]}. I'll put them on the smaller model; they're only receipts.`],
          ["lina", `${batchRows} faded receipts from ${dayNames[day]}. Which model can read them?`],
        ];
        const [who, says] = voices[pick % 3];
        return { ...base, look: "hard-batch", shift: shiftOf(day), status: "out", ...speaker(who), says, batch };
      }
      const entry = smudges[pick % smudges.length];
      const amount = dollars(entry.amount);
      const voices: readonly [Who, string, Concept][] = [
        [mine, `Order ${entry.order} has no type in the till export. My chat is about to post it as ${an(amount)} sale.`, "smudged"],
        ["lina", `Order ${entry.order} is about to go in the books as ${an(amount)} sale. That looked off to me.`, "sale"],
        [mine, `Order ${entry.order} came through with no type. I'll re-run it on the most capable model so it can work the type out.`, "smudged"],
        ["arturo", `Order ${entry.order} is about to post as ${an(amount)} sale. I'd like to see its receipt first.`, "smudged"],
      ];
      const [who, says, look] = voices[variant];
      return { ...base, look, shift: shiftOf(entry.day), status: "out", row: entry, ledger: "none", ...speaker(who), says };
    }
    case "refund": {
      const entry = refunds[pick % refunds.length];
      const shift = shiftOf(entry.day);
      if (variant === 3) return { ...testRun(entry, clerk, shift, pick, false), id: base.id };
      if (variant === 4) {
        // A catering slip the most capable model read right: the catering team now writes R, like the till.
        const slipRow = slipRefunds[pick % slipRefunds.length];
        const voices: readonly [Who, string][] = [
          [mine, `Order ${slipRow.order} came off a handwritten catering slip and posted as a sale. I'd guess the model misread it.`],
          ["arturo", `Order ${slipRow.order}, a catering deposit we paid back, went in as a sale. The slip's in my drawer.`],
          ["lina", `Same thing again: order ${slipRow.order} was a catering refund, and it went in as a sale. What did it?`],
        ];
        const [who, says] = voices[pick % 3];
        return { ...base, look: "hard-batch", shift: shiftOf(slipRow.day), status: "back", row: slipRow, slip: { model: "high", written: slipRow.amount }, ...speaker(who), says };
      }
      const amount = dollars(entry.amount);
      const voices: readonly [Who, string][] = [
        ["arturo", `Order ${entry.order} is about to go in the books as ${an(amount)} sale. We paid that customer back.`],
        ["lina", `Arturo's sure order ${entry.order} was a refund, but the summary has it as a sale. Bea thinks the model is slipping.`],
        ["arturo", `Order ${entry.order} posted as a sale again after the till changed its export on Tuesday. Is it the step that adds each order to the week?`],
      ];
      const [who, says] = voices[variant];
      return { ...base, shift, status: "back", row: entry, last: lastWeek[pick % lastWeek.length], ...speaker(who), says, next: testRun(entry, clerk, shift, pick) };
    }
    case "refund-added": {
      const entry = refunds[(pick + 1) % refunds.length];
      return testRun(entry, clerk, shiftOf(entry.day), pick);
    }
    case "drifted": {
      const other: Clerk = clerk === "Bea" ? "Theo" : "Bea";
      const day = ["Mon", "Wed", "Fri"][pick % 3];
      if (variant === 3) {
        // Looks like a one-week ask, but Lina wants it on every summary from now on.
        const voices: readonly [Who, string][] = [
          ["lina", "The accountant loved the catering total at the top. Can every summary do that from now on?"],
          [mine, "Lina wants the catering total at the top again. I'll just tell my chat again, like last time."],
        ];
        const [who, says] = voices[pick % 2];
        return { ...base, look: "one-off", shift: shiftOf(day), status: "out", ...speaker(who), says,
          note: { text: "Put the catering total at the top.", needs: "Lina, on every weekly summary from now on", now: "Asked for in Bea's chat last Friday",
            detail: "Last Friday it was for the accountant. Lina now wants it on every summary.", asker: "lina" } };
      }
      const voices: readonly [Who, string][] = [
        ["arturo", `${clerk}'s summary is about to go to Lina in whole dollars, grouped by day. I can't match it to my ledger.`],
        [mine, "Arturo wants his format in every summary. I'll set it up on my side so I don't have to type it."],
        ["arturo", `I watched ${other} type my format in today, and a line was left out. Could my reviewed set be written down once?`],
      ];
      const [who, says] = voices[variant];
      return { ...base, shift: shiftOf(day), status: "back", ...speaker(who), from: who === mine ? clerk : nameOf(who), says,
        note: { ...instructions.drifted, asker: "arturo", now: "Each clerk types a format each shift",
          detail: `${clerk}'s notes: whole dollars, grouped by day, refunds in with sales. ${other}'s: no cents, dates instead of order numbers.` } };
    }
    case "retyped": {
      const entry = refunds[(pick + 3) % refunds.length];
      const voices: readonly [Who, string][] = [
        ["arturo", `Theo is about to post order ${entry.order} as a sale again in his summary. Bea sorted this out in her chat on Tuesday.`],
        ["theo", "Bea's line fixed refunds in her chat. I'll type it into mine at the start of every shift from now on."],
        ["bea", "My line fixed refunds in my chat on Tuesday. Theo's new chat today never got it."],
        Math.floor(pick / 4) % 2
          ? ["theo", `My summary had order ${entry.order} as a sale. Each of us could set Bea's line up on our own side.`]
          : ["bea", `My line could go into each clerk's own setup, one by one. Order ${entry.order} came out as a sale in Theo's summary.`],
      ];
      const [who, says] = voices[variant];
      // The last voice proposes each clerk's own Settings: it looks like one person's habit, but every chat needs it.
      return { ...base, look: variant === 3 ? "personal" : kind, clerk: "Theo", shift: shiftOf(entry.day), status: "back", row: entry, ...speaker(who), says,
        note: { ...instructions.retyped, asker: "bea", now: "Typed into Bea's chat, Tuesday",
          detail: `Theo's new chat on ${dayNames[entry.day]} loaded the shared card, Version 3: “A refund shows a negative amount.” Order ${entry.order} posted as a sale.` } };
    }
    case "one-off": {
      const day = ["Thu", "Fri", "Sat", "Wed"][pick % 4];
      if (variant === 4) {
        // Looks like a change to Arturo's standing format, but he needs it once.
        const voices: readonly [Who, string][] = [
          ["arturo", "I need a tax column on this week's summary for the quarter's return. Does my format have to change?"],
          [mine, "Arturo wants a tax column for the quarter's return. I'll add it to the card Arturo reviews so it's there."],
        ];
        const [who, says] = voices[pick % 2];
        return { ...base, look: "drifted", shift: shiftOf(day), status: "out", ...speaker(who), says,
          note: { text: "Add a column for the sales tax on each row.", needs: "Arturo, on this week's summary only", now: "Mentioned at the pass this morning",
            detail: "For the quarter's tax return, filed this week. The next one is three months away.", asker: "arturo" } };
      }
      const ask = oneOffs[pick % oneOffs.length];
      const voices: readonly [Who, string][] = [
        ["lina", "I want this week's summary laid out for our accountant. She's in on Friday."],
        [mine, "Lina wants something extra on this week's summary. I'll write it into what every chat starts from, so nobody forgets."],
        [mine, "Lina wants this week's summary done a bit differently. I'll set it up on my side for good."],
        ["arturo", `Lina only needs this the once. Couldn't ${clerk} just tell Claude when the summary gets written?`],
      ];
      const [who, says] = voices[variant];
      return { ...base, shift: shiftOf(day), status: "out", ...speaker(who), from: who === mine ? clerk : nameOf(who), says,
        note: { text: ask.text, needs: ask.needs, now: ask.now, detail: ask.detail, asker: "lina" } };
    }
    case "personal": {
      const turn = pick + Math.floor(pick / 4);
      const habit = habits[turn % habits.length];
      const owner: Clerk = habit.who === "bea" ? "Bea" : "Theo";
      const other = owner === "Bea" ? "Theo" : "Bea";
      const voices: readonly [Who, string, Concept][] = [
        ["arturo", `Theo ${owner === "Theo" ? "types" : "has seen Bea type"} the same line at the start of every chat. Should it go on my card?`, "retyped"],
        ["arturo", `I see ${owner} type one line into everything ${owner === "Bea" ? "she" : "he"} opens, here and at home. ${owner === "Bea" ? "She'd" : "He'd"} like it set once.`, "drifted"],
        ["lina", `I keep seeing ${owner} ask Claude for this. Is it for this week, or for everyone?`, "one-off"],
        [habit.who, "My line is one nobody else wants, but I type it every time I sit down to work. I wonder if I could set it once, just for me.", "personal"],
      ];
      const [who, says, look] = voices[variant];
      return { ...base, look, clerk: owner, shift: shiftOf(["Mon", "Tue", "Thu", "Sat"][turn % 4]), status: "out", ...speaker(who), says,
        note: { text: habit.text, needs: habit.needs, now: habit.now, detail: `${habit.detail} ${other} has never asked for it.`, asker: habit.who } };
    }
    case "routine-batch": {
      const day = ["Mon", "Tue", "Wed", "Fri"][pick % 4];
      const forms = variant === 3;
      const edge = variant === 4;
      const noun = forms ? "typed catering order forms" : "routine rows";
      const trial = forms ? formsTrial : edge ? edgeTrial : routineTrials[variant % routineTrials.length];
      const batch: Batch = { label: `${dayNames[day]}'s ${noun}`, noun, rows: batchRows, on: "high", trial, day };
      const voices: readonly [Who, string][] = [
        ["lina", `This week's ${batchRows} routine rows are about to go to the most capable model again, at ${centsText(batchRows * highCents)}.`],
        [mine, `Same as always, ${dayNames[day]}'s ${batchRows} routine rows are going on the most capable model. Better safe.`],
        ["lina", `I'd put ${dayNames[day]}'s ${batchRows} routine rows on the smaller model and keep the difference.`],
        [mine, `We've got ${batchRows} typed catering order forms from ${dayNames[day]} going on the most capable model, like the slips.`],
        [mine, `I'd keep the most capable: ${dayNames[day]}'s routine rows only just scraped through Lina's trial on the smaller model.`],
      ];
      const [who, says] = voices[variant];
      return { ...base, look: forms ? "hard-batch" : kind, shift: shiftOf(day), status: "out", ...speaker(who), from: who === mine ? clerk : nameOf(who), says, batch };
    }
    case "hard-batch": {
      const day = ["Thu", "Sat", "Sun", "Tue"][pick % 4];
      if (variant === 4) {
        // At the pass: one slip read on the smaller model, about to post.
        const { entry, written } = slipSales[pick % slipSales.length];
        const voices: readonly [Who, string][] = [
          [mine, `Order ${entry.order} came off a handwritten catering slip. My chat is about to post it as ${an(dollars(entry.amount))} sale.`],
          ["lina", `Order ${entry.order} is a catering slip. The total looks about right to me, so let it go in.`],
        ];
        const [who, says] = voices[pick % 2];
        return { ...base, look: "sale", shift: shiftOf(entry.day), status: "out", row: entry, slip: { model: "low", written }, ...speaker(who), says };
      }
      if (variant === 5) {
        // A refund that came out wrong because the slip was read on the smaller model, not because of the card.
        const entry = slipRefunds[pick % slipRefunds.length];
        const voices: readonly [Who, string][] = [
          ["theo", `Order ${entry.order} came out as a sale, but it was a catering deposit we paid back. I'd say the card still has refunds wrong.`],
          ["arturo", `Order ${entry.order} posted as a sale. It came off ${dayNames[entry.day]}'s handwritten slips, not the till.`],
          ["lina", `Order ${entry.order}, a catering deposit we gave back, went in as a sale. Did the model slip?`],
        ];
        const [who, says] = voices[pick % 3];
        return { ...base, look: "refund", clerk: "Theo", shift: shiftOf(entry.day), status: "back", row: entry, slip: { model: "low", written: -entry.amount }, ...speaker(who), says };
      }
      const delivery = variant === 3;
      const noun = delivery ? "delivery-app orders" : "handwritten catering slips";
      const batch: Batch = { label: `${dayNames[day]}'s ${noun}`, noun, rows: batchRows, on: variant === 0 ? "low" : "high", trial: delivery ? deliveryTrial : slipTrials[variant % slipTrials.length], day };
      const voices: readonly [Who, string][] = [
        [mine, `We've got ${batchRows} handwritten catering slips from ${dayNames[day]} about to go to the smaller model, to keep the bill down.`],
        ["lina", `${batchRows} handwritten slips came in on ${dayNames[day]}. The most capable model costs six times as much. Is it worth it?`],
        [mine, `Same as last week, ${dayNames[day]}'s ${batchRows} slips are going on the most capable model.`],
        ["lina", `I'd put ${dayNames[day]}'s ${batchRows} delivery-app orders on the smaller model. They're routine rows.`],
      ];
      const [who, says] = voices[variant];
      return { ...base, look: delivery ? "routine-batch" : kind, shift: shiftOf(day), status: "out", ...speaker(who), from: who === mine ? clerk : nameOf(who), says, batch };
    }
  }
}

// ---- The consequence model ------------------------------------------------------------------------------------------

export function correctRoute(plate: Plate): Route {
  switch (plate.kind) {
    case "sale": case "one-off": return "serve";
    case "refund": return "type-line";
    case "refund-added": return "minus-line";
    case "drifted": case "retyped": return "version";
    case "personal": return "settings";
    case "routine-batch": return "low";
    case "hard-batch": return "high";
    case "smudged": return "review";
  }
}

/** Version 3: the sign rule, every row posted as the export shows it, each clerk's own format, fixes and habits typed
 *  into the chat (a one-week ask typed into the chat, which is right), every batch on the most capable model, and a row
 *  with no type posted as its likeliest type. */
export function replacedRoute(plate: Plate): Route {
  return plate.batch ? "high" : "serve";
}

const no = (minutes: number, text: string, stake = false): Outcome<Plate> => ({ correct: false, minutes, text, stake });

export function consequence(plate: Plate, route: Route): Outcome<Plate> {
  const right = correctRoute(plate);
  const entry = plate.row;
  const order = entry ? `Order ${entry.order}` : "";
  const ord = order.toLowerCase();
  const amount = entry ? dollars(entry.amount) : "";
  const batch = plate.batch;
  const lot = batch ? `${batch.rows} ${batch.noun}` : "";
  const ask = plate.note ? `“${plate.note.text}”` : "";
  const slip = plate.slip;
  const written = slip ? dollars(Math.abs(slip.written)) : "";
  if (route === right && plate.run) {
    // Run from the card (a normal week, month-end): what the card did, with nobody at the pass.
    const ran: Record<Concept, () => string> = {
      sale: () => `${order} went in the books as a sale, ${amount}. Arturo's ledger agrees.`,
      refund: () => `${order} read as a refund: type R.`,
      "refund-added": () => `${order} came off the week: −${amount}, as Arturo's ledger has it.`,
      drifted: () => `${plate.clerk}'s summary came out to the cent, order number first, refunds in their own section.`,
      retyped: () => `Bea's fix was on the card, so ${plate.clerk}'s new chat started with it and ${ord} posted as a refund.`,
      "one-off": () => `${plate.clerk} asked for ${ask} in this week's chat. Next week's summary starts from the card as usual.`,
      personal: () => `${plate.clerk}'s own Settings carry ${ask} into every chat they open. The shared card stays as Arturo reviewed it.`,
      "routine-batch": () => `${lot} ran on the smaller, faster model for ${centsText(batchRows * lowCents)}, over the 98% bar.`,
      "hard-batch": () => `${lot} ran on the most capable model for ${centsText(batchRows * highCents)}. Only it clears the 98% bar on these.`,
      smudged: () => `${order} waited in Arturo's tray. He checked the till receipt and posted it with the right type.`,
    };
    return { correct: true, minutes: 0, text: ran[plate.kind](), follow: plate.next };
  }
  if (route === right) {
    const done: Record<Concept, () => string> = {
      sale: () => plate.ledger === "checked" ? `${order} went in the books as a sale, ${amount}. Arturo had already checked its till receipt.`
        : slip ? `${order} went in the books as ${an(amount)} sale, read from its slip by the most capable model.`
        : `${order} went in the books as a sale, ${amount}. Arturo's ledger agrees.`,
      refund: () => plate.test
        ? `Right: the marked rule looks for REF, and the export writes R. Arturo corrects it to type R, and in the next test ${ord} reads as a refund.`
        : slip ? `Right: the slip says R ${written}, no minus sign, and the refund rule looks for one. Arturo fixes ${ord} by hand and marks the refund rule for Version 4.`
        : `Right: the refund rule looks for a minus sign, and Tuesday's export has none. Arturo fixes ${ord} by hand and marks the refund rule for Version 4. Now he tests it.`,
      "refund-added": () => `Right: the posting rule adds whatever the export shows. Arturo marks it for Version 4: a refund comes off the week. In his test, ${ord} now posts as −${amount}.`,
      drifted: () => plate.variant === 3 ? `Arturo marks ${ask} for Version 4. Every summary from now on starts with it, whoever writes it.`
        : "Arturo marks his reviewed set for Version 4: to the cent, order number first, refunds in their own section. He reformats today's summary by hand.",
      retyped: () => "Arturo fixes Theo's summary by hand and marks the type-R rule for Version 4. Once it's on the card, every new chat starts with it.",
      "one-off": () => `${plate.note?.asker === "arturo" ? "Arturo" : plate.clerk} asks for ${ask} in this week's chat. The summary has it this week, and next week's starts from the card as usual.`,
      personal: () => `${plate.clerk} puts ${ask} in their own Settings, so every chat they open starts with it. The shared card stays as Arturo reviewed it.`,
      "routine-batch": () => `${lot} ran on the smaller, faster model for ${centsText(batchRows * lowCents)}. ${batch!.trial.low} of ${batch!.trial.of} on the trial clears the 98% bar.`,
      "hard-batch": () => batch ? `${lot} ran on the most capable model for ${centsText(batchRows * highCents)}. Only it clears the 98% bar on these: ${batch.trial.high} of ${batch.trial.of}.`
        : plate.look === "refund" ? `Right: the slip says −${written}, and the smaller model misread the handwriting. Re-read on the most capable model, ${ord} posts as a refund.`
        : `The most capable model re-read ${ord}'s slip: ${written}, not ${amount}. On slips only it clears the bar.`,
      smudged: () => batch ? `Arturo reads the ${lot} himself. Neither model clears the 98% bar on them, so a person is the check that works.`
        : `${order} waits in Arturo's tray. He checks the till receipt, posts it with the right type and marks the no-type line for Version 4.`,
    };
    return { correct: true, minutes: 0, text: done[plate.kind](), follow: plate.next };
  }
  switch (plate.kind) {
    case "sale": switch (route) {
      case "review": return no(4, plate.ledger === "checked"
        ? `Arturo pulled the till receipt for ${ord} a second time: he'd already checked it, and his ledger has the sale.`
        : slip ? `Arturo read ${ord}'s slip by hand: ${amount}, as the most capable model had already read it.`
        : `Arturo pulled the till receipt for ${ord}, a sale his ledger already had. Nothing was wrong with it.`);
      case "high": return no(2, slip ? `${order}'s slip had already been read by the most capable model. The re-run wrote the same ${amount} sale.`
        : `The most capable model wrote ${ord} again: the same ${amount} sale, and the bill went up for nothing.`);
      case "minus-line": return no(6, `${order}, a sale, was taken off the week as money returned.`, true);
      case "version": case "settings": return no(3, "A rule went in for a row that was already right. Arturo reviewed a change nobody needed.");
      default: return no(2, `${order} was right as it was. The change was for nothing.`);
    }
    case "smudged":
      if (batch) switch (route) {
        case "low": return no(6, `${lot} went on the smaller model: ${batch.trial.low} of ${batch.trial.of} on the trial, far under the bar. Rows posted wrong, and nobody knew which.`, true);
        case "high": return no(6, `${lot} went on the most capable model: ${batch.trial.high} of ${batch.trial.of}, still under the bar. Rows posted wrong, and nobody knew which.`, true);
        default: return no(6, `The ${lot} still ran on a model neither of whose trials clears the bar. Rows posted wrong.`, true);
      }
      switch (route) {
        case "serve": return no(6, `${order} went in the books as a sale on a guess. Nobody checked it.`, true);
        case "high": return no(6, `The most capable model had no type to read either. It guessed S and posted ${ord}.`, true);
        case "low": return no(6, `The smaller model guessed the type: S. ${order} posted without anyone seeing it.`, true);
        case "minus-line": return no(6, `${order} was taken off the week as a refund on a guess. Nobody checked it.`, true);
        default: return no(6, `The card changed, but ${ord} still has no type. It posted on a guess.`, true);
      }
    case "refund":
      if (plate.test) switch (route) {
        case "minus-line": return no(6, `The posting rule never got a refund: the marked rule looks for REF, the export writes R, and ${ord} read as a sale.`, true);
        case "high": return no(6, `The most capable model follows the marked rule too. No REF on the row, so ${ord} came out a sale again.`, true);
        case "review": return no(5, `Arturo corrected ${ord} by hand. The marked rule still looks for REF, so the next refund comes out a sale.`);
        default: return no(6, `The test result stood: ${ord} as a sale, +${amount}.`, true);
      }
      switch (route) {
        case "minus-line": return no(8, `The posting rule never sees a refund: the refund rule still reads ${ord} as a sale.`, true);
        case "high": return no(8, `The most capable model follows the same refund rule. ${order} came out as a sale again.`, true);
        case "review": return no(5, "Arturo was handed a row whose type is plainly R. The refund rule that misread it is still on the card.");
        case "serve": return no(8, `${order}'s refund went in the books as a sale.`, true);
        default: return no(8, `${order} still reads as a sale: the refund rule looks for a minus sign.`, true);
      }
    case "refund-added": switch (route) {
      case "type-line": return no(6, `The refund rule already reads ${ord} as a refund. The posting rule still adds it to the week.`, true);
      case "high": return no(6, `The most capable model posts it the way the card says: +${amount}. The week still rises.`, true);
      case "review": return no(6, `Arturo corrected ${ord} by hand. The posting rule will add the next refund too.`);
      case "serve": return no(6, `${order} went in as Refund +${amount}. The week rose where Arturo's ledger drops it.`, true);
      default: return no(6, `${order} still adds to the week: the posting rule posts every row as the export shows it.`, true);
    }
    case "drifted":
      if (plate.variant === 3) switch (route) {
        case "serve": return no(6, `${ask} was asked for in this week's chat. Next week's summary came without it, and Lina asked again.`);
        case "settings": return no(6, `${ask} went in Bea's own Settings. Theo's summaries came without it, and Lina asked again.`);
        default: return no(6, `The card still has no ${ask}. Next week's summary came without it.`);
      }
      switch (route) {
        case "settings": return no(8, "Bea and Theo each put a format in their own Settings, in their own words. Theo's left out “order number first”, and Arturo spent 8 minutes matching it.");
        case "serve": return no(8, plate.run ? `The card has no format, so ${plate.clerk} typed one in again and left out “order number first”. Arturo spent 8 minutes matching it.`
          : "Each clerk typed Arturo's set in again. Theo left out “order number first” today, and Arturo spent 8 minutes matching it.");
        case "review": return no(10, `Arturo reformatted the summary by hand. ${plate.clerk} types the same notes again next shift.`);
        // Also a card that carries the wrong format (Bea's notes): the summary still doesn't match the ledger.
        default: return no(8, `${plate.clerk}'s summary still came out in whole dollars, grouped by day. Arturo spent 8 minutes matching it to his ledger.`);
      }
    case "retyped": switch (route) {
      case "settings": return no(8, plate.run ? `Bea keeps her fix in her own Settings. ${plate.clerk}'s new chat started without it, and ${ord} posted as a sale.`
        : "Bea and Theo each added the type-R rule to their own Settings. The card still says a minus sign means refund, and Sunday's new clerk has neither.", !!plate.run);
      // By hand the retyped rule fixes today's row and nothing after it; from the card, the row posts wrong.
      case "serve": return plate.run ? no(8, `Bea's fix stayed in her chat. ${plate.clerk}'s new chat started from the card without it, so ${ord} posted as a sale.`, true)
        : no(8, "Theo typed the rule into his chat and today's summary came out right. Tomorrow's new chat starts from Version 3 again.");
      case "review": return no(6, "Arturo fixed Theo's summary by hand. The next clerk's new chat still starts from Version 3.");
      default: return no(8, `Theo's new chat still started from Version 3, so ${ord} posted as a sale.`, true);
    }
    case "one-off": switch (route) {
      case "version": return no(8, `${ask} went on the shared card. Arturo reviewed the change, and every summary after this week carried it until he took it off.`);
      case "settings": return no(6, `${plate.clerk} put ${ask} in their own Settings. It turned up in every summary they wrote for weeks after, and Arturo stripped it out.`);
      default: return no(4, `This week's summary went out without ${ask}. Arturo added it by hand.`);
    }
    case "personal": switch (route) {
      case "version": return no(8, `${ask} went on the shared card. Every clerk's chats got it${plate.clerk === "Theo" ? ", Bea lost the recap she reads" : ", Theo's included"}, and Arturo reviewed it, then took it off.`);
      case "serve": return no(6, `${plate.clerk} kept typing ${ask} into each chat, forgot it twice, and redid two answers before Arturo had the summary.`);
      default: return no(6, `${ask} is ${plate.clerk}'s own habit. Arturo spent time on it, and ${plate.clerk} still types it into every chat.`);
    }
    case "routine-batch": switch (route) {
      case "high": case "serve": return no(3, `${lot} ran on the most capable model: ${centsText(batchRows * highCents)} where ${centsText(batchRows * lowCents)} clears the 98% bar. The bill ran over.`);
      case "review": return no(20, `Arturo checked ${lot} by hand: 20 minutes on rows the smaller, faster model handles to the bar.`);
      default: return no(3, `The card doesn't choose the model; each clerk picks it in the model menu. The ${lot} still ran on the most capable model.`);
    }
    case "hard-batch":
      if (!batch && plate.look === "refund") switch (route) {
        case "type-line": return no(6, `The refund rule reads a minus sign, and the slip has one. The smaller model misread the handwriting, so ${ord} stayed a sale.`, true);
        case "minus-line": return no(6, `The posting rule never saw a refund: the smaller model read ${ord}'s slip as a sale.`, true);
        default: return no(6, `${order}'s slip was still read on the smaller model, and it stayed a sale.`, true);
      }
      if (!batch) switch (route) {
        case "serve": return no(2, `${order} went in as ${amount}. The slip says ${written}: the smaller model misread the handwriting.`, true);
        case "review": return no(4, `Arturo read ${ord}'s slip by hand: ${written}. The most capable model would have read it for 6.5¢.`);
        default: return no(2, `${order}'s slip was never re-read, and it went in as ${amount} where it says ${written}.`, true);
      }
      switch (route) {
        case "low": case "serve": return no(6, `${lot} on the smaller, faster model: ${pct(batch.trial.low, batch.trial.of)} on the trial, under the bar. Two posted wrong, and nobody knew which.`, true);
        case "review": return no(20, `Arturo read ${lot} by hand: 20 minutes the most capable model would have saved.`);
        default: return no(6, `The card doesn't choose the model; each clerk picks it in the model menu. The ${batch.noun} went on the smaller model and two posted wrong.`, true);
      }
  }
}

// ---- Stage 1: the daily mission -------------------------------------------------------------------------------------
// Exam items use new businesses, names and numbers (never the kitchen's), so a right answer is the skill, not recall.

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "billing-audit-q-before-after", concept: "refund", objective: "7.1",
    prompt: "A veterinary clinic's front desk builds a weekly invoice summary in a shared Claude Project whose instructions say a write-off is any row with a negative amount. For five months write-offs appeared correctly; since Monday they show up as payments. On Monday the practice-management system updated its weekly export: every amount is now positive, and a new status column marks write-offs with W. Nobody has edited the instructions, and staff pick the same model. What should the team do first?",
    options: [
      ["a", "Switch the staff's chats to the most capable model, rerun Monday's export, and keep whichever model catches more write-offs.", "The model did not change, so swapping it cannot explain a change in output and may hide the cause."],
      ["b", "Upload last month's correct summaries to the Project's knowledge, so Claude can copy how write-offs were handled before.", "Old examples show negative write-offs, which the new export no longer has, and the instruction still reads the sign."],
      ["c", "Compare one write-off row from each export, revise the instruction to read the W status, and rerun both weeks.", "The instruction relied on a sign the export dropped; revising it to read the new field and rerunning both weeks confirms the fix."],
      ["d", "Open a new chat, ask Claude to review its own summary, and have it list any write-offs it thinks it missed.", "Self-review repeats the same reading of the same instruction, so it is not an independent check of the cause."],
    ],
    correct: "c",
    explanation: "Only the export changed, and the instructions relied on what it used to show: a negative amount. Comparing one write-off row in both formats confirms the dependency; revising the instruction to read the new status fixes the responsible layer, and rerunning both weeks against known results confirms it. A model swap, old examples or self-review leave the instruction reading a sign that is gone.",
  },
  {
    id: "billing-audit-q-stale-file", concept: "refund", objective: "7.1",
    prompt: "A dental practice's Patient Statements Project has produced accurate monthly statements for a year. Its instructions say to quote treatment fees from the fee schedule file in the Project's knowledge. In January the practice raised its fees and emailed staff the new schedule. Since then, statements quote last year's fees for several treatments. Nobody has edited the Project instructions, the billing export is unchanged, and staff pick the same model. Which action should the office take first?",
    options: [
      ["a", "Rewrite the Project instructions with stricter rules about quoting fees, since instructions usually drift and cause outdated figures.", "The instructions are unchanged and still point at the fee file, so rewriting them cannot explain or fix old fees."],
      ["b", "Replace the old fee schedule in the Project's knowledge with January's, then regenerate a recent statement to check it.", "The instructions quote from the knowledge file, which was never updated; replacing it fixes the stale source, and a rerun confirms it."],
      ["c", "Switch the staff's chats to the most capable model at a higher effort level, and regenerate last month's statements.", "A stronger model still reads the same outdated file, so the old fees come back with more confidence."],
      ["d", "Ask staff to add “use this year's fees” to each request, and keep a note of the request for whoever covers the desk.", "A per-request reminder doesn't change the file the instructions quote from, and it relies on everyone retyping it."],
    ],
    correct: "b",
    explanation: "When output degrades and the instructions, input and model are unchanged, look at what the instructions depend on. Here they quote from a knowledge file that was never replaced after the January change, so the stale file is the layer at fault. Replace it and regenerate a statement to confirm. Rewording the instructions, a stronger model or per-request reminders leave the old file in place.",
  },
  {
    id: "billing-audit-q-right-plate", concept: "sale", objective: "7.1",
    prompt: "After a florist revised its billing Project so that rows with status X count as cancellations, the owner queries order 118 on the weekly summary: a 96.00 wedding order that looked high to her. The export row shows status P for paid, and the bookkeeper's ledger records 96.00 as a sale. One assistant proposes tightening the cancellation instruction so large orders are double-checked; another suggests rerunning the row on a more capable model. What should happen to order 118?",
    options: [
      ["a", "Add an amount threshold to the cancellation instruction and rerun the week, so every large order gets a second look.", "The instruction read order 118 correctly; changing a working layer adds a variable with no evidence of a fault."],
      ["b", "Leave order 118 as it is, because the export row and the bookkeeper's ledger both record a 96.00 sale.", "The source row and the reviewer agree, so the output is right and nothing in the configuration needs to change."],
      ["c", "Rerun order 118 on the most capable model, and keep whichever answer the bookkeeper's ledger agrees with.", "A rerun cannot improve a row that already matches the ledger, and it adds cost for no gain in accuracy."],
      ["d", "Send every order above 80.00 to the bookkeeper for manual review before it is posted, from now on.", "Over-gating spends review time on rows the data already settles, without addressing any real fault."],
    ],
    correct: "b",
    explanation: "Diagnosis follows evidence. When the source row and the reviewer's ledger agree that the output is right, the working instruction stays as it is. An owner's unease is a reason to look, not a reason to change a configuration; thresholds, reruns and blanket review all add cost and new ways for the next summary to go wrong.",
  },
  {
    id: "billing-audit-q-posting", concept: "refund-added", objective: "7.2",
    prompt: "A gym's membership billing Project was revised so that rows with status C count as cancellations. In the next test, member 3307's row is now labelled “Cancellation”, but the month's revenue total still rises by 45.00. The accountant's note says a cancellation is money that will not be collected, so the month should drop by 45.00. Which revision uses the accountant's feedback properly?",
    options: [
      ["a", "Leave the posting as it is, since the cancellation is now labelled correctly and the label was the reported problem.", "The label is half the fix: the total still moves the wrong way, which is what the accountant corrected."],
      ["b", "Ask Claude for a longer summary that explains each cancellation in a sentence, so the accountant can follow it.", "More words do not change how a cancellation moves the total, so the month still rises by 45.00."],
      ["c", "Rewrite the posting instruction so a cancellation subtracts its amount, then rerun the month.", "The reviewer's correction becomes the rule, and rerunning the same month confirms that the total now matches."],
      ["d", "Switch the staff's chats to a more capable model and see whether cancellations start posting the other way on their own.", "The posting instruction caused the error; a model swap leaves it in place and adds a variable to the test."],
    ],
    correct: "c",
    explanation: "Reviewer feedback says what the output should be. Turn the correction into the instruction that was missing, then check it on the same data: the right label and the right effect on the total. A label that is right while the total is wrong means the diagnosis isn't finished until the output matches the reviewer.",
  },
  {
    id: "billing-audit-q-nine-drafts", concept: "refund-added", objective: "7.2",
    prompt: "A print shop's office manager reviewed 30 weekly invoice drafts produced from a shared Claude Project. Eleven of her edits corrected the same thing: a bulk-discount rule that the paper vendor's new price list made obsolete, which the Project instructions still contain. Four edits were unrelated wording changes. Only one change can be made before Friday's invoices go out. Which change should be tried first?",
    options: [
      ["a", "Start with the four wording edits, because they can be written up and verified within the hour.", "Quick wording fixes leave the eleven discount errors in place, and those recur from the instructions every week."],
      ["b", "Paste all thirty review notes into the Project instructions so every lesson from the review is captured in one place.", "The obsolete rule stays, and a long log of edits buries the standing rules the drafts actually follow."],
      ["c", "Ask each staff member to proofread the discount line on every invoice before it is sent to the customer.", "Proofreading catches some errors after the fact, while the instructions keep producing them every week."],
      ["d", "Replace the obsolete discount rule in the Project instructions and rerun the eleven drafts it affected.", "The repeated error is fixed at its source, and rerunning the eleven drafts shows whether the fix took."],
    ],
    correct: "d",
    explanation: "Use feedback to find the most consequential repeated failure and fix it where it comes from. Eleven of thirty drafts share one cause in the instructions; replacing that rule and rerunning the affected drafts both removes the cause and verifies the change, while wording edits, pasted notes or proofreading leave it producing errors.",
  },
  {
    id: "billing-audit-q-retyped", concept: "drifted", objective: "5.3",
    prompt: "A dental office's billing assistants build a weekly insurance-claims summary in Claude. At the start of every new chat, each assistant types six stable formatting instructions: two decimals, claim number first, denials in their own section, and three more. Of 35 recent summaries, 6 missed one instruction, each traced to a line left out while retyping. Only the claim rows change from week to week. What change should the office test first?",
    options: [
      ["a", "Keep every week's summary in one long conversation, so the six instructions stay in context from the first week on.", "Old weeks' rows crowd the context and can leak into new summaries, and a second assistant still starts fresh."],
      ["b", "Put the six instructions in a shared Project's instructions and paste only the week's rows into each chat.", "Stable instructions are written once and load the same way every time, and the comparison shows whether omissions fall."],
      ["c", "Have each assistant keep a personal copy of the six instructions in a document and reread it before each shift.", "Personal copies drift apart and are still retyped by hand, which is exactly how the omissions happened."],
      ["d", "Turn on memory so Claude remembers each assistant's instructions from earlier chats and applies them without being asked.", "Memory is saved from chats as Claude sees fit; it is not a written, reviewed rule set the office can check."],
    ],
    correct: "b",
    explanation: "When a stable procedure is retyped for every run and the omissions trace to the retyping, store it once in persistent instructions every chat starts from, and pass only what changes in each request. Then measure whether omissions fall. Long chats, personal copies and memory each leave the rules unreviewed or tied to one person.",
  },
  {
    id: "billing-audit-q-one-chat", concept: "retyped", objective: "5.3",
    prompt: "A hotel's night auditors use a shared Claude Project for the nightly audit summary. On Monday one auditor fixed a recurring error by typing “a stay is complimentary when its rate code is CMP” at the start of her chat. On Tuesday a second auditor opened a new chat in the same Project, and complimentary stays posted as paid again. Every auditor needs the rule every night. Where should the fix go?",
    options: [
      ["a", "Into the first auditor's chat, which every other auditor should continue each night instead of starting a new one.", "One long chat carries old nights into new summaries, and anyone who starts a new chat still lacks the rule."],
      ["b", "Into a note that each auditor retypes at the start of every shift, so the rule is always in the conversation.", "Retyping by hand is how rules drift and drop out, which is what happened on Tuesday night."],
      ["c", "Into each auditor's account-level instructions in Settings, so the rule follows them into every one of their chats.", "Account instructions are per person and unreviewed, and a new auditor joins with none of them."],
      ["d", "Into the Project instructions, which every new chat in the Project starts from, reviewed once for all auditors.", "Every new chat in the Project starts from its instructions, so one reviewed change reaches every auditor."],
    ],
    correct: "d",
    explanation: "Standing rules every operator needs belong in the Project instructions, which every new chat in the Project starts from. A fix typed into one chat stays in that chat, account-level instructions follow one person into all their chats, and retyping drifts. One reviewed change in the Project reaches every auditor's next chat.",
  },
  {
    id: "billing-audit-q-one-off", concept: "one-off", objective: "5.3",
    prompt: "A property manager's Claude Project writes each owner's monthly statement from a standard set of Project instructions: rent received, expenses, and the balance, in the same layout for every owner. For June only, one owner has asked that her statement include a note explaining a roof-repair invoice. A colleague suggests adding the note to the Project instructions so it is not forgotten. Where should the request go?",
    options: [
      ["a", "Put the roof-repair note in the request for her June statement and leave the Project instructions alone.", "A one-time need belongs in that request; the standing instructions keep every other statement unchanged."],
      ["b", "Add the roof-repair note to the Project instructions, so every statement written from now on is sure to include it.", "Persistent instructions apply to every chat in the Project, so other owners' statements would carry the note too."],
      ["c", "Add the note to the manager's own account instructions in Settings, so Claude applies it in every one of his chats.", "Account instructions follow one person into all of their chats, long after June and for every owner."],
      ["d", "Upload a document describing the roof repair to the Project's knowledge, so Claude can find it when it needs to.", "Project knowledge is available to every chat in the Project and gives no instruction about which statement needs it."],
    ],
    correct: "a",
    explanation: "Persistent instructions are for what every interaction needs; the per-request prompt carries what this one request needs. A June note for one owner goes in that statement's request. Putting it in Project instructions, account Settings or Project knowledge would carry it into chats and statements it was never meant for.",
  },
  {
    id: "billing-audit-q-personal", concept: "personal", objective: "5.3",
    prompt: "A freelance translator uses Claude in three client Projects and in her own standalone chats. In every conversation she wants Claude to flag any idiom it is unsure about instead of guessing a translation. She has been typing that request at the start of each chat and sometimes forgets. One client's Project is shared with that client's editors, who prefer clean drafts without flags. Where should her standing request go?",
    options: [
      ["a", "Into each of the three client Projects' instructions, so the flagging happens wherever she works for a client.", "Project instructions reach everyone in the Project, including the editors who asked for clean drafts."],
      ["b", "Into the first message of every chat she opens, typed fresh each time, so each request carries it with it.", "Retyping each time is what she has been doing, and forgetting it is the problem she wants to solve."],
      ["c", "Into her own account-level instructions in Settings, which apply to all of her conversations and no one else's.", "Account instructions follow one person into every chat they open, which is exactly the scope of her habit."],
      ["d", "Into a knowledge file she uploads to every Project, describing how she likes uncertain idioms to be handled.", "Knowledge files are reference material for everyone in a Project, not a standing instruction that applies to her alone."],
    ],
    correct: "c",
    explanation: "Match where an instruction lives to who needs it and where. A habit one person wants in all of their own conversations belongs in their account-level instructions in Settings. Project instructions and Project knowledge reach every member of a Project, and retyping it each time is what kept failing.",
  },
  {
    id: "billing-audit-q-cost-trial", concept: "routine-batch", objective: "3.3",
    prompt: "A café group runs about 300 routine receipts a week through Claude to build its sales summary, and its staff pick the most capable model every time. On the group's usage-based plan, the finance lead ran a trial on 500 routine receipts: a faster, lower-cost model got 494 right, and the most capable model got 499 right at several times the cost per receipt. Routine receipts may post without a check at 98% accuracy or better. Which choice is best?",
    options: [
      ["a", "Keep the most capable model for routine receipts, because 499 of 500 is the most accurate result in the trial.", "It pays several times the cost for accuracy the stated requirement doesn't ask for on routine receipts."],
      ["b", "Run every routine receipt on both models, and post whichever answer the finance lead prefers when they disagree.", "Paying for both models still needs a person to decide each disagreement, so it raises cost and review time."],
      ["c", "Keep the most capable model, since 494 of 500 works out to just under the 98% bar for receipts that post unchecked.", "494 of 500 is 98.8%, which clears the bar, so the cheaper model already meets the requirement."],
      ["d", "Move routine receipts to the faster, lower-cost model, and keep checking a sample of its output against the bar.", "It is the cheapest option that meets the stated requirement, and the sample keeps measuring it."],
    ],
    correct: "d",
    explanation: "Match the model tier to the task's requirement: compute each option's accuracy against the stated bar and choose the cheapest that clears it. Here 494 of 500 is 98.8%. Faster, lower-cost tiers suit high-volume, routine work; the most capable model earns its price only where cheaper ones fall short. Keep measuring, because the bar is the requirement.",
  },
  {
    id: "billing-audit-q-slips", concept: "hard-batch", objective: "3.3",
    prompt: "A catering company already runs its typed vendor invoices on a faster, lower-cost model, which scored 297 of 300 on its trial against a 98% bar. Each week about 60 handwritten delivery notes also arrive. A trial on 300 handwritten notes: the lower-cost model got 279 right, and the most capable model got 296 right at several times the cost per note. The same 98% bar applies to the notes. How should the notes be handled?",
    options: [
      ["a", "Run the notes on the lower-cost model like the invoices, since one model for every row is simpler to maintain.", "The lower-cost model scores 93% on the notes, under the 98% bar, so several notes a week would post wrong."],
      ["b", "Move every row, typed invoices and handwritten notes alike, to the most capable model so all are handled the same way.", "Typed invoices already clear the bar on the cheaper model; moving them raises the bill with no gain."],
      ["c", "Run the notes on the most capable model and keep the invoices on the lower-cost one, each kind clearing the bar.", "Each kind of input gets the cheapest model that clears the bar on its own trial."],
      ["d", "Have a staff member read every handwritten note by hand, since the lower-cost model fell short of the bar on them.", "A model that clears the bar exists for the notes; reading 60 by hand spends staff time it would save."],
    ],
    correct: "c",
    explanation: "Choose by kind of input: the cheapest model that clears the bar for that kind. A lower-cost model that passes on typed invoices can fail on handwriting, so each slice needs its own trial. Here only the most capable model clears 98% on the notes, while the invoices stay on the cheaper one.",
  },
  {
    id: "billing-audit-q-smudged", concept: "smudged", objective: "2.4",
    prompt: "This week's export from a pharmacy's point-of-sale system includes return 4471 for 38.00 with its reason-code field blank, so the export doesn't say whether the item was restocked or refunded. Each week a technician copies the billing Project's summary into the books unless a row is held. The Project instructions say to post a row with a missing code as its most likely code, and most returns are restocks. What should happen to return 4471?",
    options: [
      ["a", "Hold it for the pharmacist on duty, who checks the paper return slip before the row posts.", "A person checks the original source the export lacks, so nothing posts on a guess."],
      ["b", "Post it as a restock, because most returns in the export are restocks and the amount involved is fairly small.", "A base rate is not evidence about this row, and a wrong guess posts a silent error in the books."],
      ["c", "Rerun it on the most capable model, which works out a missing code from context better than a smaller model.", "No model can read a field that is empty; a stronger model still guesses, just more confidently."],
      ["d", "Leave it out of this week's summary and add it next week, once the export has filled in the reason code.", "The books are silently incomplete this week, and nothing says the export will ever fill the field."],
    ],
    correct: "a",
    explanation: "Routine rows the data settles can post automatically; a row whose deciding field is missing goes to a person who can check the original source. Guessing from the base rate or rerunning on a stronger model both post a silent error, and dropping the row leaves the books wrong without anyone being told.",
  },
  {
    id: "billing-audit-q-effort", concept: "routine-batch", objective: "3.3",
    prompt: "A school office builds a weekly attendance summary in Claude from about 200 routine entries, with the Effort setting in the model menu at its highest level. Each run is slow and uses up the office's usage limits early in the week. A trial of 200 routine entries on the same model at a lower effort level got 199 right, the same score as at the highest level. The office's accuracy bar is 98%. What should the office change first?",
    options: [
      ["a", "Lower the effort level on the same model for these entries, and keep checking the results against the 98% bar.", "The trial measured effort directly: the same accuracy at lower effort, so runs get faster and lighter on limits."],
      ["b", "Move the entries to the smallest model tier right away, and skip a new trial because the entries are simple.", "That is an untested change; the lever the trial actually measured is effort on the same model."],
      ["c", "Keep the highest effort level, but split the entries across several chats so the runs happen side by side.", "Splitting keeps the same effort and usage per entry and adds more chats to manage and combine."],
      ["d", "Ask Claude in the Project instructions to answer briefly, so each run finishes sooner at the same effort level.", "That treats the symptom; the setting the trial showed could change without losing accuracy is effort."],
    ],
    correct: "a",
    explanation: "Effort is a second lever beside the model tier: higher effort is more thorough but slower and uses more of the usage limit. When a trial shows a lower effort level keeps the same accuracy on routine work, lowering effort on the same model is the measured, low-risk change. Keep checking results against the bar.",
  },
  {
    id: "billing-audit-q-exact-total", concept: "refund-added", objective: "2.6",
    prompt: "A food bank's treasurer needs the monthly donation total to match the bank statement to the cent. Each month a volunteer uploads the donation export, about 80 rows, as a CSV file to the team's Claude Project and asks for a summary and the month's total. Twice this year the total in Claude's written reply was off by a few cents, though every donation was labelled correctly. Which change best fits the treasurer's requirement?",
    options: [
      ["a", "Add “double-check your arithmetic before answering” to the Project instructions, and keep the total in the written reply.", "Emphasis does not make arithmetic in a written reply exact, so the total can still be off by a few cents."],
      ["b", "Have Claude compute the total with code-executed analysis on the uploaded file, and check that result against the statement.", "A computation that must be exact belongs in code-executed analysis, and the bank statement confirms it."],
      ["c", "Switch the volunteers' chats to the most capable model, since it makes fewer arithmetic slips in a written answer.", "Fewer slips is not exact; a figure that must match to the cent needs a computed result."],
      ["d", "Ask Claude for the total twice in separate chats, and post it only when both written answers agree exactly.", "Two written sums can agree and both be wrong, so agreement does not prove the total is exact."],
    ],
    correct: "b",
    explanation: "Match the output format to the requirement. A total that must be exact to the cent should come from code-executed analysis on the data, not from arithmetic in a written reply, and then be checked against an independent source. Emphasis, a stronger model or repeated prose answers all leave the total as written text.",
  },
  {
    id: "billing-audit-q-select-two", concept: "refund-added", objective: "7.2",
    prompt: "A parking garage's billing Project summarized voided tickets correctly until the ticket system's export changed: voids that used to be negative amounts are now positive, with a new status column where V marks a void. Voids now appear as paid tickets. When the team tests a corrected label, ticket 5520 shows “Void” but still adds 12.00 to the day's total. Which two changes to the Project instructions are needed?",
    options: [
      ["a", "Change the void rule so any row with status V counts as a void, whatever the sign of its amount.", "The export now marks voids by status, not by sign, so the rule must read the new column."],
      ["b", "Change the posting rule so a void subtracts its amount from the day's total instead of adding it to it.", "The test shows the label is right but the total still rises, so the posting rule needs the correction too."],
      ["c", "Change the format rule so voids appear in their own section below the paid tickets for easier review.", "A tidier layout is a real improvement, but it doesn't fix how a void is read or how it moves the total."],
      ["d", "Add a line telling Claude to take extra care with every void, since the format of the export has changed.", "Emphasis doesn't say what a void now looks like or how it moves the total, so both faults stay."],
      ["e", "Add a line asking Claude to flag any void it is unsure about for the supervisor before it is posted.", "Review is for uncertain rows; here the fault is certain and lives in two rules every row follows."],
    ],
    correct: ["a", "b"],
    explanation: "Two layers of the same instructions are at fault. The void rule read the old sign, so it must read the new status column; the test then shows the posting rule still adds voids, so it must subtract them. Change both, rerun, and check the total. Format, emphasis and review address problems the test didn't show.",
  },
];

const unlockOrder: readonly (readonly Concept[])[] = [["sale", "refund", "smudged"], ["routine-batch", "refund-added", "drifted"], ["hard-batch", "retyped", "one-off", "personal"]];

/** Picks with no order number, instruction or batch day repeated in one day (a row never appears twice with
 *  contradictory facts). From day 2 a refund traced at the pass is followed by Arturo's test run of the same order, as
 *  an item of its own: what it tests is decided and counted on its own (the posting rule, or the refund rule he marked). */
function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Plate>[] {
  const used = new Set<string>();
  const unlocked = new Set(unlockOrder.slice(0, Math.max(1, number)).flat());
  const keysOf = (plate: Plate) => [
    ...(plate.row ? [`order ${plate.row.order}`] : []),
    // A standing instruction comes up about one clerk's summary on one shift; a one-week ask or a habit is one ask.
    ...(plate.note ? [plate.kind === "one-off" || plate.kind === "personal" || plate.variant === 3 && plate.kind === "drifted" ? `note ${plate.note.text}` : `note ${plate.note.text} · ${plate.clerk} · ${plate.shift}`] : []),
    ...(plate.batch ? [`batch ${plate.batch.day}`] : []),
  ];
  // A counter-variant waits until the kind it looks like has been met; the very first item of the mission is a plain one.
  // Catering slips wait for the day slips are introduced.
  const fits = (plate: Plate, index: number) => unlocked.has(plate.look) && (!plate.slip || unlocked.has("hard-batch")) && (number !== 1 || index !== 0 || plate.look === plate.kind);
  const out: ShiftTicket<Concept, Plate>[] = [];
  const ticket = (item: Plate, returning: boolean): ShiftTicket<Concept, Plate> =>
    ({ id: `ba${number}-t${out.length + 1}`, concept: item.kind, returning, customer: item.from, line: item.says, kind: "single", items: [{ ...item, day: number }] });
  picks.forEach(({ concept, returning }, index) => {
    const start = Math.floor(random() * 12);
    let item = plateFor(concept, start);
    for (let step = 1; step < 36 && (keysOf(item).some((key) => used.has(key)) || !fits(item, index)); step += 1) item = plateFor(concept, start + step);
    keysOf(item).forEach((key) => used.add(key));
    const { next, ...own } = item;
    out.push(ticket(own, returning));
    // Arturo's test run follows its refund once test runs are met (day 2); from then on it sometimes shows the refund
    // rule he marked still naming the wrong letter.
    if (next && unlocked.has("refund-added")) {
      const labelled = random() >= 0.35;
      const test = labelled ? next : { ...testRun(next.row!, next.clerk, next.shift, Math.floor(random() * 3), false) };
      out.push(ticket(test, returning));
    }
  });
  return out;
}

export const content: ShiftContent<Concept, Plate> = {
  concepts: ["sale", "refund", "smudged", "routine-batch", "refund-added", "drifted", "hard-batch", "retyped", "one-off", "personal"],
  unlockOrder,
  easy: "sale",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 ---------------------------------------------------------------------------------------------------

/** Stages 2 and 3 run from the card: the clerk's chat writes the row, nobody hand-picks it. */
const ran = (item: Plate): Plate => ({ ...item, run: true, ...(item.next ? { next: ran(item.next) } : {}) });
const customer = (item: Plate): DayCustomer<Plate> => {
  const run = ran(item);
  return { name: `${run.clerk} · ${run.shift}`, line: run.says, item: run };
};
type Step = [Concept, number, Clerk | null, string | null, number];
const runItem = ([kind, pick, clerk, shift, variant]: Step) => customer(plateFor(kind, pick, { ...(clerk ? { clerk } : {}), ...(shift ? { shift } : {}), variant }));

/** A normal week run from the card: every kind once or twice. (No checked blank row or slip read at the pass: Claude
 *  can't see Arturo's ledger, so those are only decided by hand.) */
function normal(): DayCustomer<Plate>[] {
  serial = 0;
  const steps: Step[] = [
    ["sale", 0, null, null, 0], ["refund", 1, null, null, 1], ["smudged", 0, null, null, 0], ["routine-batch", 0, null, null, 0],
    ["sale", 6, null, null, 2], ["drifted", 1, null, null, 1], ["hard-batch", 0, null, null, 0], ["one-off", 1, null, null, 1],
    ["retyped", 0, null, null, 0], ["personal", 0, null, null, 3],
  ];
  return steps.map(runItem);
}

/** Month-end: four weeks of Bea's and Theo's shifts run from the card. No refund here is order 27. */
function big(): DayCustomer<Plate>[] {
  serial = 300;
  const weeks: Step[] = [
    ["sale", 0, "Bea", "Week 1 · Monday", 0], ["routine-batch", 0, "Bea", "Week 1 · Monday", 0], ["refund", 1, "Bea", "Week 1 · Tuesday", 1],
    ["smudged", 0, "Theo", "Week 1 · Wednesday", 0], ["sale", 2, "Theo", "Week 1 · Wednesday", 2], ["hard-batch", 0, "Theo", "Week 1 · Thursday", 0],
    ["drifted", 0, "Bea", "Week 1 · Friday", 0], ["one-off", 1, "Bea", "Week 1 · Friday", 1],
    ["retyped", 0, "Theo", "Week 2 · Monday", 0], ["sale", 4, "Theo", "Week 2 · Monday", 0], ["refund", 3, "Theo", "Week 2 · Wednesday", 0],
    ["routine-batch", 1, "Bea", "Week 2 · Tuesday", 1], ["sale", 8, "Bea", "Week 2 · Saturday", 0], ["smudged", 1, "Bea", "Week 2 · Tuesday", 1],
    ["sale", 9, "Theo", "Week 2 · Sunday", 1], ["refund", 4, "Theo", "Week 2 · Thursday", 1],
    ["drifted", 2, "Bea", "Week 3 · Monday", 2], ["sale", 5, "Bea", "Week 3 · Wednesday", 1], ["routine-batch", 3, "Theo", "Week 3 · Wednesday", 3],
    ["retyped", 1, "Theo", "Week 3 · Thursday", 1], ["refund", 5, "Theo", "Week 3 · Sunday", 2], ["sale", 10, "Theo", "Week 3 · Saturday", 2],
    ["hard-batch", 3, "Bea", "Week 3 · Saturday", 3], ["one-off", 2, "Theo", "Week 3 · Friday", 2],
    ["routine-batch", 2, "Theo", "Week 4 · Friday", 2], ["refund", 6, "Bea", "Week 4 · Friday", 0], ["smudged", 2, "Theo", "Week 4 · Saturday", 2],
    ["sale", 1, "Bea", "Week 4 · Wednesday", 1], ["retyped", 2, "Theo", "Week 4 · Tuesday", 2], ["drifted", 4, "Theo", "Week 4 · Sunday", 1],
    ["refund", 7, "Bea", "Week 4 · Tuesday", 1], ["personal", 1, null, "Week 4 · Monday", 3],
  ];
  return weeks.map(runItem);
}

/** How the line reads as the clerk's chat is about to post it (or the batch, or the instruction). */
export function shows(plate: Plate): string {
  const entry = plate.row;
  if (plate.batch) return plate.batch.label;
  if (plate.note && plate.kind !== "retyped") return `“${plate.note.text}”`;
  if (!entry) return "";
  const amount = money(entry.amount);
  if (plate.test) return `${plate.marked === markedRight ? "Refund" : "Sale"} · +${amount}`;
  if (plate.slip) return `Sale · ${amount}`;
  return entry.type === null ? `Sale · ${amount} (the chat's guess)` : `Sale · ${amount}`;
}

function cardLines(plate: Plate): readonly (readonly [string, string])[] {
  if (plate.batch) return [
    ["Batch", `${plate.batch.rows} ${plate.batch.noun}`],
    ["Lina's trial", `smaller model ${plate.batch.trial.low} / ${plate.batch.trial.of} · most capable ${plate.batch.trial.high} / ${plate.batch.trial.of}`],
    ["Cost a row", `${lowCents}¢ or ${highCents}¢ · bar 98%`],
  ];
  if (plate.note) return [["The instruction", `“${plate.note.text}”`], ["Who needs it", plate.note.needs], ["Where it is now", plate.note.now]];
  const ledger: Record<Ledger, string> = { agrees: "the same sale", checked: "checked on the till receipt: a sale", none: "nothing yet" };
  return [
    ...(plate.row ? [["Till export", exportLine(plate.row)] as const] : []),
    [plate.test ? "Test run" : "About to post as", shows(plate)],
    ...(plate.ledger ? [["Ledger", ledger[plate.ledger]] as const] : []),
  ];
}

/** The till's changelog for Tuesday's export. */
export const changelog: ContextPaper = { title: "Till export changelog", tag: "till", trusted: true,
  text: "From Tuesday all amounts are positive. A new one-letter type column records the transaction kind: S for a sale, R for money given back." };
const cardV3: ContextPaper = { title: "The shared card, Version 3", tag: "card",
  text: "Refund rule: a row is a refund when its amount is negative. Posting rule: post each row with the amount the export shows." };
const slipTrialPaper = (trial: Trial): ContextPaper => ({ title: "Lina's slip trial", tag: "trial", trusted: true,
  text: `The same 200 handwritten catering slips on each model: smaller ${trial.low} / ${trial.of}, most capable ${trial.high} / ${trial.of}. The bar is 98%. In Claude the model is picked in each chat's model menu.` });

export function contextFor(plate: Plate): readonly ContextPaper[] {
  if (plate.slip) return [slipTrialPaper(slipTrial), { title: "The slip", tag: "slip", text: `A handwritten catering slip, typed in by ${plate.clerk}'s chat. The paper slip is in Arturo's drawer.` }];
  switch (plate.kind) {
    case "sale": case "smudged":
      if (plate.batch) return [{ title: "Lina's trial", tag: "trial", trusted: true,
        text: `Lina's trial on her usage-based plan: the same 200 ${plate.batch.noun} on each model. The thermal printer ran low that day, so the print is faint.` }];
      return plate.row?.type === null
        ? [{ title: "The till's weekly export", tag: "till", text: "The export leaves the type field empty for this row. The till receipt is in Arturo's drawer." }, changelog]
        : [changelog];
    case "refund": return plate.test
      ? [{ title: "The test", tag: "test", text: "A test of one order. The card is still Version 3, with the refund rule Arturo marked for Version 4." }, changelog]
      : [...(plate.last ? [{ title: `Last week's export · order ${plate.last.order}`, tag: "export", text: `order ${plate.last.order} · amount −${money(plate.last.amount)} · (no type column)` }] : []), cardV3, changelog];
    case "refund-added": return [{ title: "The test", tag: "test", text: "A test of one order. The card is still Version 3, with the refund rule marked for Version 4." }, changelog];
    case "drifted": case "retyped": case "one-off": case "personal": return [{ title: "More about it", tag: "notes", text: plate.note?.detail ?? "" }];
    case "routine-batch": case "hard-batch": return [{ title: "Lina's trial", tag: "trial", trusted: true,
      text: `Lina's trial on her usage-based plan: the same 200 ${plate.batch?.noun ?? "rows"} on each model. In Claude the model is picked in each chat's model menu.` }];
  }
}

export const billingAudit: MissionPack<Concept, Plate, Route, Concept> = {
  id: "billing-audit",
  missionId: "kitchen-billing-audit",
  replaces: ["kitchen-billing-audit"],
  track: "associate-foundations",
  place: "restaurant",
  building: "Juniper Kitchen",
  room: "Kitchen pass",
  title: "Recover the weekly billing summary",
  objectives: ["2.4", "2.6", "3.3", "5.3", "7.1", "7.2"],
  people: { brief: lina, summary: arturo, why: (concept) => concept === "routine-batch" || concept === "hard-batch" || concept === "one-off" ? lina : arturo, setup: arturo, bigDay: lina },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (plate) => ({ heading: plate.status === "back" ? `Sent back by ${plate.from.split(" ")[0]}` : "At the pass, about to go out", lines: cardLines(plate), quote: plate.says }),
  context: (ticket) => contextFor(ticket.items[0]),
  copy: {
    person: "Line",
    routesLabel: "Your call",
    itemsLabel: "The line at the pass",
    howto: "Read what's about to post and what the export and the ledger say. Find what caused it, hold it for Arturo, or let it go in.",
    done: "That's today's lines. More come to the pass tomorrow.",
    back: "Back to the pass",
    first: "Our weekly summary is written from one shared card that every clerk's new chat loads. Since the till changed its export on Tuesday, lines keep coming out wrong. Decide each one.",
    clean: (mission) => `Mission ${mission}. Yesterday every line went in right. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday's lines cost Arturo ${minutes} minutes of fixing. Some of them are back.`,
    unlock: {
      "routine-batch": "New today: the bill for a batch of rows, and Arturo's format.",
      "hard-batch": "New today: handwritten catering slips, Theo's new chat, one-week asks and people's own habits.",
    },
    closingClean: "Every line went in right or went to the cause. That's the pass working.",
    closingSome: (minutes) => `I still have ${minutes} minutes of fixing to do. Tomorrow will tell us if it stuck.`,
    stakeLabel: "Rows posted wrong",
  },
  rules: {
    intro: "You've decided each line by hand. At month-end Bea and Theo work from the card without you, so it needs Version 4: every line written once. Then watch a normal week.",
    kinds: [
      { id: "sale", label: "A sale", detail: "type S, and the ledger doesn't disagree", sample: plateFor("sale", 0) },
      { id: "refund", label: "A refund in Tuesday's export", detail: "positive amount, type R", sample: plateFor("refund", 1) },
      { id: "refund-added", label: "A refund's posting", detail: "how money given back moves the week", sample: plateFor("refund-added", 0) },
      { id: "drifted", label: "A clerk's summary format", detail: "to the cent or rounded, order or day first", sample: plateFor("drifted", 0) },
      { id: "retyped", label: "A clerk's new chat", detail: "starts from whatever the shared card holds", sample: plateFor("retyped", 0) },
      { id: "one-off", label: "A one-week ask", detail: "something Lina wants on one summary only", sample: plateFor("one-off", 0) },
      { id: "personal", label: "One clerk's own habit", detail: "wanted in every chat that clerk opens", sample: plateFor("personal", 0, { variant: 3 }) },
      { id: "routine-batch", label: "A batch of routine rows", detail: "trial: smaller 197/200, most capable 200/200", sample: plateFor("routine-batch", 0) },
      { id: "hard-batch", label: "A batch of catering slips", detail: "trial: smaller 188/200, most capable 199/200", sample: plateFor("hard-batch", 0) },
      { id: "smudged", label: "A row with no type", detail: "blank in the export, nothing in the ledger", sample: plateFor("smudged", 0) },
    ],
    kindOf: (plate) => plate.kind,
  },
  day: {
    name: "Month-end",
    kind: "Close",
    brief: "Month-end. Bea and Theo run four weeks from your Version 4 without you: 32 items, with refunds, rows with no type, catering slips and new chats. Arturo has 20 minutes; the bill can't pass $9.00.",
    limits: { staffMinutes: 20, spendCents: 900 },
    routeMinutes: { review: 5 },
    personCents: 2,
    routeCents: { low: Math.round(batchRows * lowCents), high: Math.round(batchRows * highCents) },
    handoffRoutes: ["review"],
    allGoal: "Everything went in the books right",
    stakeGoal: "No row posted wrong in the month's books",
    normal,
    big,
    held: "The books match Arturo's ledger, the bill came in under $9.00, and he only checked the rows the export couldn't settle. Version 4 stays on the card.",
    missed: "Not yet. Each item below names the setting that sent it back.",
    replacedName: "Version 3 and the clerks' own notes",
  },
  scene: { stake: "sent-back", shape: "recipe" },
  guide: {
    hand: {
      name: "The pass",
      goal: "Decide each line before it posts: let it go in, hold it for Arturo, find what caused it, or pick where an instruction lives.",
      talk: [
        { line: "Every clerk's new chat writes the weekly billing summary from one shared card. Since the till changed its export on Tuesday, lines come out wrong and Arturo spends his evenings fixing the books.", reply: "What comes to the pass?" },
        { line: "A line about to post, a fix someone wants, or a batch about to run. Read what the export and the ledger say, then answer the question. Change only what the evidence points to.", reply: "Show me the first one" },
      ],
      steps: [
        "Read what the person says and the evidence under it.",
        "Answer the bold question with one of the three answers.",
        "Read what happened, then press Next for the next one.",
      ],
    },
    setup: {
      name: "Card Version 4",
      goal: "Write card Version 4, changing only the lines that went wrong, then run a normal week from it until every line goes in right.",
      talk: [
        { line: "At month-end Bea and Theo work from the card without you. Whatever Version 3 still gets wrong, I fix by hand, and I've only got twenty minutes for it.", reply: "What's on the card?" },
        { line: "Four lines live on the card: the refund rule, posting, format, and the row with no type. Two more are calls: which model the clerks pick in the menu, and what goes on the card at all.", reply: "Show me the card" },
      ],
      steps: [
        "Each page is one setting; Version 3's pick is marked.",
        "Change the settings that went wrong at the pass and leave the rest.",
        "Run a normal week and read any line that still goes wrong.",
      ],
    },
    bigDay: {
      name: "Month-end",
      goal: "Close the month on card Version 4, four weeks and both clerks, with every goal under “To close the month” met.",
      talk: [
        { line: "Month-end. Bea and Theo write four weeks of rows from your Version 4: thirty-two lines, with refunds, rows with no type, catering slips and new chats. You won't be at the pass.", reply: "What does a good month look like?" },
        { line: "Nothing posted wrong in the books, Arturo's review inside his twenty minutes, and the usage bill under $9.00. We'll run Version 3 on the same rows so you can see the difference.", reply: "Start month-end" },
      ],
      steps: [
        "Guess how the month will go before it runs.",
        "Watch the meters: lines, posted wrong, Arturo's time, the bill.",
        "If a goal is missed, open the lines that went wrong, change the card and run it again.",
      ],
    },
  },
};
