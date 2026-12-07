// Juniper Kitchen's pass and its shared card (components/recipe-desk.tsx; the pack is lib/missions/packs/billing-audit.ts;
// the brief is research/mission-briefs/billing-audit.md). Every clerk's new chat writes the weekly billing summary from one
// shared card, the Project instructions every new chat in the Project starts from. By hand (stage 1) things reach the
// pass one at a time and each has one question with three answers: whether an order goes in the books as it is, what made
// an order come out wrong, where an instruction lives, or how a batch is read.
// Stage 2 writes Version 4, one setting per page: four lines on the card (the refund rule, posting, format, the row with no
// type) and two settings off it (which model the clerks pick in each chat's model menu, and how a fix reaches the card,
// Arturo's sign-off). Every item of a normal week and of month-end goes the way the card's settings send it. The sound
// card holds month-end; every single wrong option fails it (scripts/check-recipe.cjs).
// Pure logic; no React, no three.js.
import { arranged } from "./arrange";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";
import { batchOff, batchRows, billingAudit, clears, consequence, correctRoute, dayNames, dollars, exportLine, highCents, lowCents, money, pct, plateFor, shows, slipTrial } from "./packs/billing-audit";
import type { Concept, Plate, Route } from "./packs/billing-audit";

// ---- Version 4: the card's lines and the two settings off it ---------------------------------------------------------

export type LineId = "refund" | "posting" | "format" | "unreadable" | "routes" | "fixes";
/** Where a setting lives in the room: a line of the card, the model menu placard at the jar, Arturo's sign-off clipboard. */
export type RecipePlace = "refund" | "posting" | "format" | "unreadable" | "card" | "menu" | "signoff" | "tray" | "jar" | "plate";
export type LineOption = { id: string; label: string; detail: string; text: string };
export type CardLine = {
  id: LineId;
  /** The setting's name, as the board, the pages and the issues say it. */
  label: string;
  /** Printed on the shared card (four lines); the model menu and the sign-off are settings off the card. */
  onCard: boolean;
  place: RecipePlace;
  options: readonly LineOption[];
};

const line = (id: LineId, label: string, onCard: boolean, place: RecipePlace, options: readonly LineOption[]): CardLine => ({ id, label, onCard, place, options });
export const cardLines: readonly CardLine[] = [
  line("refund", "Refund rule", true, "refund", [
    { id: "negative", label: "A negative amount", detail: "A refund shows a minus sign.", text: "A row is a refund when its amount is negative." },
    { id: "type-r", label: "Type R", detail: "R is a refund; S is a sale.", text: "A row is a refund when its type is R; S is a sale." },
    { id: "order-27", label: "Order 27", detail: "Treat order 27 as a refund.", text: "Order 27 is a refund." },
    { id: "context", label: "Claude decides", detail: "Claude works it out from context.", text: "Work out from context whether a row is a refund." },
  ]),
  line("posting", "Posting rule", true, "posting", [
    { id: "as-shown", label: "As the export shows", detail: "Each row adds the amount on it.", text: "Post each row with the amount the export shows." },
    { id: "minus", label: "Take it off the week", detail: "A refund subtracts its amount.", text: "Subtract each refund's amount from the week's total." },
    { id: "as-sale", label: "Like a sale", detail: "Same amount, posted as a sale.", text: "Post each refund as a sale of the same amount." },
  ]),
  line("format", "Format", true, "format", [
    { id: "clerk", label: "Each clerk's own", detail: "Typed in at the start of each shift.", text: "Not on the card: each clerk types a format each shift." },
    { id: "bea", label: "Bea's notes", detail: "Whole dollars, grouped by day, refunds in with sales.", text: "Whole dollars. Group by day. Refunds in with that day's sales." },
    { id: "reviewed", label: "Arturo's reviewed set", detail: "To the cent, order number first, refunds apart.", text: "To the cent. Order number first. Refunds in their own section." },
  ]),
  line("unreadable", "Row with no type", true, "unreadable", [
    { id: "guess", label: "Post its likeliest type", detail: "Most rows are sales anyway.", text: "If a row's type is blank, post it as its likeliest type." },
    { id: "infer", label: "Work it out", detail: "From the amount and the day.", text: "If a row's type is blank, work it out from the amount and the day." },
    { id: "review", label: "List it for Arturo", detail: "Left out of the total until checked.", text: "If a row's type is blank, list it for Arturo; leave it out of the total." },
  ]),
  line("routes", "Model menu", false, "menu", [
    { id: "high", label: "Most capable, always", detail: "Every batch, routine and slips alike.", text: "Routine: most capable · Slips: most capable" },
    { id: "bar", label: "Cheapest that clears 98%", detail: "Checked on each kind's own trial.", text: "Routine: smaller · Slips: most capable" },
    { id: "low", label: "Smaller, always", detail: "Every batch, to keep the bill down.", text: "Routine: smaller · Slips: smaller" },
  ]),
  line("fixes", "Arturo's sign-off", false, "signoff", [
    { id: "chat", label: "In the clerk's chat", detail: "Typed in by whoever found it, then and there.", text: "Fixes: typed in by whoever finds them" },
    { id: "settings", label: "In each clerk's Settings", detail: "Their own instructions, in every chat they start.", text: "Fixes: in each clerk's own Settings" },
    { id: "everything", label: "Every fix and ask on the card", detail: "Arturo adds whatever anyone asks for, for good.", text: "Every fix and every ask goes on the card" },
    { id: "shared", label: "Shared fixes on the card", detail: "Arturo signs them off; other asks go where they're needed.", text: "Arturo · Can edit|Bea, Theo · Can view" },
  ]),
];

export type Card = Record<LineId, string>;
export const lineFor = (id: LineId) => cardLines.find((entry) => entry.id === id)!;
export const optionOf = (id: LineId, option: string | undefined) => lineFor(id).options.find((entry) => entry.id === option);
export const optionText = (id: LineId, option: string) => optionOf(id, option)?.text ?? "";
export const pageIds: readonly LineId[] = cardLines.map(({ id }) => id);

/** Version 3, the card the kitchen runs now (and the old way at month-end). */
export const version3: Card = { refund: "negative", posting: "as-shown", format: "clerk", unreadable: "guess", routes: "high", fixes: "chat" };
/** The card a careful bookkeeper writes (used by the checks; never shown as an answer). */
export const soundCard: Card = { refund: "type-r", posting: "minus", format: "reviewed", unreadable: "review", routes: "bar", fixes: "shared" };

/** Where an item goes when a card runs it: the move its setting amounts to. */
export function routeFromCard(plate: Plate, card: Card): Route {
  switch (plate.kind) {
    // A blank row that Arturo already checked is still a blank row: a card that lists blanks for him lists it too.
    case "sale": return plate.row?.type === null && !plate.slip && card.unreadable === "review" ? "review" : "serve";
    case "refund": return card.refund === "type-r" || (card.refund === "order-27" && plate.row?.order === 27) ? "type-line" : "serve";
    case "refund-added": return card.posting === "minus" ? "minus-line" : "serve";
    // A card that carries Bea's notes is a card line, but the wrong one (the pack's default drifted text).
    case "drifted": return card.format === "reviewed" ? "version" : card.format === "bea" ? "type-line" : "serve";
    case "retyped": return card.fixes === "shared" || card.fixes === "everything" ? "version" : card.fixes === "settings" ? "settings" : "serve";
    case "one-off": return card.fixes === "everything" ? "version" : card.fixes === "settings" ? "settings" : "serve";
    // Under the sign-off, a clerk's own habit goes in their own Settings; on a card that takes everything, onto the card.
    case "personal": return card.fixes === "shared" || card.fixes === "settings" ? "settings" : card.fixes === "everything" ? "version" : "serve";
    case "routine-batch": case "hard-batch":
      if (!plate.batch) return card.routes === "low" ? "serve" : "high";
      return card.routes === "high" ? "high" : card.routes === "low" ? "low" : clears(plate.batch) ? "low" : "high";
    case "smudged":
      if (plate.batch) return card.routes === "bar" ? "review" : card.routes === "low" ? "low" : "high";
      return card.unreadable === "review" ? "review" : "serve";
  }
}

/** The setting each kind traces to: where its right answer lives, and the one to blame when it goes wrong. */
export const lineOfKind: Record<Concept, LineId> = {
  sale: "refund", refund: "refund", "refund-added": "posting", drifted: "format", retyped: "fixes", "one-off": "fixes", personal: "fixes",
  "routine-batch": "routes", "hard-batch": "routes", smudged: "unreadable",
};

/** A day judged by the pack, each item (and a refund's test run after it) going the way the card sends it. */
export function playCard(card: Card, customers: readonly DayCustomer<Plate>[], limits?: { staffMinutes: number; spendCents: number }): DayResult<Plate> {
  const byId = { ...billingAudit, rules: { ...billingAudit.rules, kindOf: (plate: Plate) => plate.id } } as unknown as AnyPack;
  const rules: Record<string, string> = {};
  for (const { item } of customers) for (let plate: Plate | undefined = item; plate; plate = plate.next) rules[plate.id] = routeFromCard(plate, card);
  return runDay(byId, rules, customers, limits) as DayResult<Plate>;
}

/** The per-kind rules a card amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(card: Card): Record<string, string> {
  return Object.fromEntries(billingAudit.rules.kinds.map(({ id, sample }) => [id, routeFromCard(sample, card)]));
}

// Saved as `line:<id>` keys. A value that is no longer an option (an older save's `type-s`, `high` for the blank row,
// `note` for fixes) falls back to Version 3 for that setting.
export const cardToRules = (card: Card): Record<string, string> => Object.fromEntries(cardLines.map(({ id }) => [`line:${id}`, card[id]]));
export function rulesToCard(rules: Record<string, string | undefined> | null | undefined): Card {
  const card = { ...version3 };
  for (const { id, options } of cardLines) {
    const stored = rules?.[`line:${id}`];
    if (stored && options.some((option) => option.id === stored)) card[id] = stored;
  }
  return card;
}
export const cardSaved = (rules: Record<string, string | undefined> | null | undefined) => !!rules && cardLines.every(({ id }) => typeof rules[`line:${id}`] === "string");
export function readCard(raw: string | null): Card | null {
  if (!raw) return null;
  try {
    const rules = JSON.parse(raw) as Record<string, string>;
    return cardSaved(rules) ? rulesToCard(rules) : null;
  } catch {
    return null;
  }
}
/** Settings changed from Version 3. */
export const changedLines = (card: Card) => cardLines.filter(({ id }) => card[id] !== version3[id]).map(({ id }) => id);

/** What a setting sent wrong, in the learner's words (the issue under a run). */
export function blameOf(step: DayStep<Plate>, card: Card): { setting: LineId; because: string } {
  const wrong = step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!;
  const plate = wrong.item as Plate;
  const setting = lineOfKind[plate.kind];
  const value = card[setting];
  const because: Record<LineId, () => string> = {
    refund: () => value === "context" ? "The refund rule left it to Claude, and some refunds came out as sales."
      : value === "order-27" ? "The refund rule only knows order 27; every other refund posts as a sale."
      : "The refund rule still looks for a minus sign, so refunds post as sales.",
    posting: () => "The posting rule still adds refunds to the week.",
    format: () => value === "bea" ? "The format line carries one clerk's notes, not the format Arturo can match." : "The format line leaves the clerks to their own formats.",
    unreadable: () => value === "infer" ? "The card told Claude to work out a blank type, so it posted on a guess." : "A row with no type posted on a guess.",
    routes: () => value === "low" ? "The clerks picked the smaller model for catering slips, which misses the bar on them."
      : "The clerks picked the most capable model for routine rows, so the bill ran over.",
    fixes: () => plate.kind === "personal"
      ? value === "everything" ? "A clerk's own habit went on the card, into every clerk's chats." : "A clerk's own habit stays typed into each chat, and gets forgotten."
      : plate.kind === "one-off"
      ? value === "settings" ? "A one-week ask went into a clerk's Settings and stayed in every summary after." : "A one-week ask went on the card and stayed in every summary after."
      : value === "settings" ? "Fixes live in each clerk's own Settings, so a new clerk starts without them and the card keeps the old rule."
      : "Fixes stay in one clerk's chat, so the next new chat starts without them.",
  };
  return { setting, because: because[setting]() };
}

// ---- What a move did to the books and the bill -------------------------------------------------------------------------

/** A slip read on the smaller model and posted at the pass (the amount read, not the amount written). */
const misreadSlip = (plate: Plate) => plate.kind === "hard-batch" && !!plate.slip && plate.look === "sale";

/** Dollars between the summary's week and Arturo's ledger after one move. */
export function weekOff(plate: Plate, route: string): number {
  const outcome = consequence(plate, route as Route);
  if (!outcome.stake) return 0;
  if (plate.batch) return batchOff;
  const amount = plate.row?.amount ?? 0;
  if (misreadSlip(plate)) return Math.round(Math.abs(plate.slip!.written - amount) * 100) / 100;
  // A guess on a blank row: the whole amount is unchecked. A sale taken off, or a refund added: twice the amount.
  return plate.kind === "smudged" ? amount : 2 * amount;
}
/** What a move by hand put on Lina's bill: a batch on its model, or one more row re-run on the most capable model. */
export function billOf(plate: Plate, route: string): number {
  if (plate.batch) return route === "low" ? batchRows * lowCents : route === "high" ? batchRows * highCents : 0;
  return route === "high" ? highCents : 0;
}
/** Cents as the bill prints them: "6.5¢", "44¢", "$2.60". */
export const billText = (cents: number) => cents >= 100 ? `$${(cents / 100).toFixed(2)}` : `${Math.round(cents * 10) / 10}¢`;

const joined = (parts: readonly string[]) => parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
/** What a miss cost, in the units the day's readouts count (Arturo's minutes, dollars off his ledger, the bill), so a
 *  readout never changes without a line saying why. */
export function costOf(plate: Plate, route: string): string | undefined {
  const outcome = consequence(plate, route as Route);
  if (outcome.correct) return undefined;
  const parts: string[] = [];
  if (outcome.minutes && !/minute/.test(outcome.text)) parts.push(`${outcome.minutes} minutes of Arturo's time`);
  const off = weekOff(plate, route);
  if (off) {
    const amount = money(plate.row?.amount ?? 0);
    const why = plate.batch ? "two rows posted wrong"
      : plate.kind === "smudged" ? `$${amount} posted on a guess`
      : misreadSlip(plate) ? `$${amount} posted where the slip says $${money(Math.abs(plate.slip!.written))}`
      : plate.kind === "sale" ? `−$${amount} posted where his ledger has +$${amount}`
      : `+$${amount} posted where his ledger has −$${amount}`;
    parts.push(`the books ${dollars(off)} off Arturo's ledger (${why})`);
  }
  const bill = billOf(plate, route);
  if (bill && !plate.batch) parts.push(`${billText(bill)} on the bill for the re-run`);
  return parts.length ? `Cost: ${joined(parts)}.` : undefined;
}

/** One item at the pass once a run step is done with it (rims on the steel). */
export type PassState = "right" | "back" | "review";
export function passState(step: DayStep<Plate>): PassState {
  const wrong = step.actions.find(({ correct }) => !correct);
  return wrong ? "back" : step.actions.at(-1)!.route === "review" ? "review" : "right";
}
export const stepOff = (step: DayStep<Plate>) => step.actions.reduce((sum, action) => sum + weekOff(action.item as Plate, action.route), 0);

export const normalWeek = () => billingAudit.day.normal();
export const monthEnd = () => billingAudit.day.big();

// ---- Stage 1: one question per item, three answers -----------------------------------------------------------------------

export type Group = "post" | "line" | "where" | "model";
/** The question an item asks, from its shape: a batch, an instruction, something that came out wrong, an order about to
 *  post. (Counter-variants sit in the group they look like, so the answer set never names their kind.) */
export const groupOf = (plate: Plate): Group =>
  plate.batch ? "model" : plate.note ? "where" : plate.kind === "refund" || plate.kind === "refund-added" || plate.look === "refund" ? "line" : "post";

const orderOf = (plate: Plate) => plate.row ? `order ${plate.row.order}` : "this";
export function questionOf(plate: Plate): string {
  switch (groupOf(plate)) {
    case "post": return `Should ${orderOf(plate)} go in the books as it is?`;
    case "line": return `What made ${orderOf(plate)} come out wrong?`;
    case "where": return "Where should this instruction live?";
    case "model": return `How should these ${batchRows} rows be read?`;
  }
}

export type Answer = { route: Route; label: string; detail: string; place?: { at: RecipePlace; name: string; side: "up" | "down"; lift: number } };
const tray = { at: "tray", name: "Arturo's tray", side: "up", lift: 34 } as const;
const menu = { at: "menu", name: "Model menu", side: "down", lift: 48 } as const;

/** The three answers for an item, right first (the desk shows them in `arrangedAnswers` order). Each group offers the same
 *  three every time, every one of them right on some item; details rotate with the variant, so no wording follows the
 *  right answer around. A group's answers all have a place in the room, or none do. */
export function answersOf(plate: Plate): readonly Answer[] {
  const v = plate.variant;
  const pickOf = <T,>(list: readonly T[]) => list[v % list.length];
  const all: Record<Group, () => Answer[]> = {
    post: () => [
      { route: "serve", label: "Yes, post it as it is", detail: pickOf([`${plate.clerk}'s chat already wrote it.`, "Nothing more to do with it.", "It goes in with the rest."]),
        place: { at: "plate", name: "Into the books", side: "up", lift: 30 } },
      { route: "review", label: "No. Hold it for Arturo first", detail: pickOf(["He looks at the original, then posts it.", "He checks the receipt or slip first.", "He checks it before it goes in."]), place: tray },
      { route: "high", label: "No. Re-run on the most capable", detail: pickOf(["Picked in the model menu, 6.5¢.", "One more pass, on the stronger model.", "The bigger model takes a second look."]), place: menu },
    ],
    line: () => [
      { route: "type-line", label: "The card's refund rule", detail: pickOf(["It decides what counts as money back.", "The card's first line.", "It sorts the rows by type."]),
        place: { at: "refund", name: "Refund rule", side: "up", lift: 40 } },
      { route: "minus-line", label: "The card's posting rule", detail: pickOf(["It decides which way money goes.", "The card's second line.", "It sets how each row moves the total."]),
        place: { at: "posting", name: "Posting rule", side: "down", lift: 34 } },
      { route: "high", label: "The chat's model", detail: pickOf(["Picked in the chat's model menu.", "Another model reads it differently.", "Re-run it on the most capable one."]), place: menu },
    ],
    where: () => [
      { route: "version", label: "On the shared card", detail: pickOf(["Marked for Version 4, after Arturo's review.", "Loaded by every new chat in Arturo's Project.", "Arturo signs off each change to it."]) },
      { route: "settings", label: "In their own Settings", detail: pickOf(["One person's instructions, in all their chats.", "Set once, by whoever sets it.", "It follows that person around."]) },
      { route: "serve", label: "Just in today's chat", detail: pickOf(["Typed in by whoever wants it.", "Asked for once, then gone.", "Said once, in that chat."]) },
    ],
    model: () => [
      { route: "low", label: "The smaller, faster model", detail: `${lowCents}¢ a row, ${billText(batchRows * lowCents)} in all.` },
      { route: "high", label: "The most capable model", detail: `${highCents}¢ a row, ${billText(batchRows * highCents)} in all.` },
      { route: "review", label: "Neither: Arturo reads them", detail: "By hand, about 20 minutes of his evening." },
    ],
  };
  const answers = all[groupOf(plate)]();
  const right = correctRoute(plate);
  return [...answers.filter(({ route }) => route === right), ...answers.filter(({ route }) => route !== right)];
}
const seedOf = (plate: Plate) => `${plate.kind}:${plate.variant}:${plate.clerk}:${plate.shift}:${plate.who}:${plate.row?.order ?? plate.batch?.day ?? plate.note?.text ?? ""}`;
export const arrangedAnswers = (plate: Plate) => arranged(seedOf(plate), answersOf(plate), ({ route }) => route);

const modelName = (model: "low" | "high") => model === "low" ? "the smaller, faster model" : "the most capable model";
const trialLine = `smaller ${slipTrial.low} / ${slipTrial.of} · most capable ${slipTrial.high} / ${slipTrial.of}`;

/** The box: one large thing (the headline), two facts, and what else there is under "More details" (the pack's papers
 *  carry the rest: the changelog, the card's lines, the test, the trial). The kind label is the same for every item of a
 *  group, so it never names the diagnosis. */
export type Evidence = { kind: string; headline: string; facts: readonly (readonly [string, string])[]; more: readonly string[] };
export function evidenceOf(plate: Plate): Evidence {
  const entry = plate.row;
  const written = `Written in ${plate.clerk}'s new chat, ${plate.shift}.`;
  const amount = entry ? money(entry.amount) : "";
  const slip = plate.slip;
  switch (groupOf(plate)) {
    case "post": {
      if (slip) return { kind: `Order ${entry!.order}`, headline: `Slip · #${entry!.order} · ${entry!.day} · read as ${amount}`,
        facts: [["Headed for the books as", `Sale · ${amount} · read by ${modelName(slip.model)}`], ["Lina's slip trial", trialLine]], more: [written] };
      const ledger = plate.ledger === "agrees" ? `#${entry!.order} · sale · ${amount}` : plate.ledger === "checked" ? `#${entry!.order} · receipt checked · sale · ${amount}` : `Nothing for #${entry!.order} yet`;
      return { kind: `Order ${entry!.order}`, headline: exportLine(entry!), facts: [["Headed for the books as", shows(plate)], ["Ledger", ledger]], more: [written] };
    }
    case "line": {
      const posting = ["Posting rule", "Each row adds the amount the export shows."] as const;
      const ledger = ["Arturo's ledger", `#${entry!.order} · refund · −${amount}`] as const;
      if (plate.test) return { kind: `Order ${entry!.order}`, headline: `Test run · #${entry!.order} · ${plate.marked?.includes("REF") ? "Sale" : "Refund"} · +${amount} · type R · ledger −${amount}`,
        facts: [["Refund rule (marked for V4)", plate.marked ?? ""], posting], more: [written] };
      if (slip) return { kind: `Order ${entry!.order}`, headline: `Slip · #${entry!.order} · handwritten ${slip.model === "low" ? `−${amount}` : `R ${amount}`} → posted Sale · ${amount}`,
        facts: [["Written in", `${plate.clerk}'s chat · ${modelName(slip.model)}`], ledger], more: [written] };
      const last = plate.last ? `Last week #${plate.last.order} −${money(plate.last.amount)}  ·  ` : "";
      // The card's lines show in the box on the first day; after it they live under "More details" (the hint says so).
      const first = (plate.day ?? 1) < 2;
      return { kind: `Order ${entry!.order}`, headline: `${last}This week #${entry!.order} ${amount} · type R`,
        facts: first ? [["Refund rule", "A row is a refund when its amount is negative."], posting] : [["Written in", `${plate.clerk}'s chat · the most capable model`], ledger],
        more: [written] };
    }
    case "where": {
      const note = plate.note!;
      return { kind: "An instruction", headline: `“${note.text}”`, facts: [["Who needs it", note.needs], ["Where it is now", note.now]], more: [] };
    }
    case "model": {
      const batch = plate.batch!;
      // What's in the batch is a fact beside the trial, so the trial decides, not the noun.
      return { kind: `A batch · ${batch.rows} rows`, headline: `Smaller, faster model ${batch.trial.low} / ${batch.trial.of} · Most capable ${batch.trial.high} / ${batch.trial.of}`,
        facts: [["In it", batch.label], ["Cost a row (Lina's trial)", `${lowCents}¢ · ${highCents}¢`], ["The bar", "98% right or better"]],
        more: [] };
    }
  }
}

/** What a stage-2 page shows for a kind the day by hand hasn't: the situation, never a setting's words. */
export function sampleBoxOf(kind: Concept): { kind: string; headline: string; lines: readonly (readonly [string, string])[] } {
  if (kind === "drifted") return { kind: "Two summaries, one week", headline: "Bea: whole dollars, grouped by day  ·  Theo: dates, no cents",
    lines: [["Arturo", "I can't match either one to my ledger."]] };
  if (kind === "retyped") return { kind: "Theo's new chat", headline: "Order 42 posted as a sale on Wednesday", lines: [["Bea's fix", "Typed into her own chat on Tuesday"]] };
  const sample = billingAudit.rules.kinds.find(({ id }) => id === kind)!.sample;
  const evidence = evidenceOf(sample);
  if (kind === "refund") return { kind: evidence.kind, headline: evidence.headline, lines: [["The till's export", "Since Tuesday, a refund shows a positive amount"]] };
  return { kind: evidence.kind, headline: evidence.headline, lines: kind === "refund-added" ? evidence.facts.slice(1, 2) : evidence.facts.slice(0, 1) };
}

/** Where to look, then the rule. Never the answer. */
export function hintsOf(plate: Plate): readonly string[] {
  const slipHint = "Read which model read the slip, then Lina's slip trial. Does that model clear the bar on slips?";
  switch (plate.kind) {
    case "sale": return plate.ledger === "checked"
      ? ["The type is blank, so read the ledger line. Has someone already checked this order's receipt?",
        "When the evidence already settles a row, a second check or a re-run only adds cost and a new way to go wrong."]
      : plate.slip ? [slipHint, "When the model that clears the bar already read it, a second check or a re-run only adds cost."]
      : ["Read the type on the export row, then the ledger. Does anything disagree?",
        "When nothing disagrees with the row, a second check or a re-run only adds cost and a new way to go wrong."];
    case "smudged": return plate.batch
      ? ["Turn both trial scores into percentages. Does either one clear the bar?", "When no model clears the bar, a person reads the originals."]
      : ["Read the type on the export row. Is there anything there to read?", "When the data isn't there, every model is guessing. Someone has to check the original."];
    case "refund":
      if (plate.test) return ["Read the test's label, then the letter the marked rule looks for. Does the export use that letter?",
        "A fix isn't finished until its test comes out right. Check the marked line against the export."];
      if (plate.slip) return ["Which model wrote it, and what does the slip have where a minus sign would be?",
        "If the model read the slip right, look for the line that relies on what the slip no longer shows."];
      return (plate.day ?? 1) < 2
        ? ["Put last week's refund beside this one. What changed, and which line of the card depends on it?",
          "The card and the model didn't change on Tuesday; the export did. Look for the line that relies on what changed."]
        : ["Open More details for the card's lines. Put last week's refund beside this one: what changed, and which line relies on it?",
          "The card and the model didn't change on Tuesday; the export did. Look for the line that relies on what changed."];
    case "refund-added": return ["The label is right now. Which line decides whether money goes up or down?",
      "The ledger is the correction: money going back comes off. Which line would have to say that?"];
    case "drifted": return plate.variant === 3
      ? ["Read who needs it, and for how long.", "Whatever every summary needs, every week, is written once where every chat starts."]
      : ["Read where the format lives now. What will the next clerk's chat start with tomorrow?",
        "Rules typed by hand each shift drift between people and lose lines. A standing rule is written once, where every chat starts."];
    case "retyped": return ["Read where the fix lives now. Was it in the new chat that went wrong?",
      "A new chat starts from what the Project shares, not from someone else's chat or Settings."];
    case "one-off": return ["Read who needs it, and for how long.",
      "Whatever goes on the card, or in Settings, turns up in every summary after this one."];
    case "personal": return ["Read who needs it, and in which chats.",
      "The shared card reaches every clerk's chats in the Project. A person's own Settings reach only that person, everywhere."];
    case "routine-batch": return ["Turn each model's score into a percentage and hold it against the bar.",
      "Pay for the accuracy the bar asks for, and no more."];
    case "hard-batch":
      if (plate.slip && plate.look === "refund") return ["Which model wrote it, and does the slip have a minus sign? Open More details for Lina's slip trial.",
        "When the card's lines would read the original right, look at what read it."];
      if (plate.slip) return [slipHint, "A model that clears the bar on typed rows can miss it on handwriting. Read slips on the one that clears it."];
      return ["Work out the smaller model's score on these rows as a percentage. Does it clear the bar?",
        "A model that clears the bar on easy rows can miss it on hard ones. Check each kind of row."];
  }
}

/** The rule behind a right move, said after it. */
export function ruleOf(kind: Concept, plate?: Plate): string {
  switch (kind) {
    case "sale": return plate?.ledger === "checked" ? "The type is blank, but the receipt was already checked and the ledger has the sale. Evidence settles it; nothing more to do."
      : plate?.slip ? "The slip was read by the model that clears the bar on slips, so it posts. On the exam: post what the evidence settles."
      : "The row says S and nothing disagrees, so it posts as it is. An uneasy feeling isn't evidence. On the exam: post what the data settles.";
    case "smudged": {
      const trial = plate?.batch?.trial;
      return trial ? `Neither model clears 98% on these (${pct(trial.high, trial.of)} at best), so a person reads them. On the exam: when no option meets the bar, a human checks.`
        : "The export has no type for it, and no model can read what isn't there. A person checks the original. On the exam: decide what must go to a human.";
    }
    case "refund": return plate?.test ? "A fix is finished only when its test comes out right. The marked rule named REF; the export writes R."
      : plate?.slip ? "The slip carries R, not a minus sign, so the line that relies on the sign is at fault. On the exam: find what the output relies on."
      : "Only the export changed, so the line that read the old format is the one at fault. On the exam: find the layer that changed.";
    case "refund-added": return "Test one change, then check the result against the ledger. The reviewer's correction becomes the next rule.";
    case "drifted": return plate?.variant === 3 ? "An ask every summary needs from now on is a standing rule: the shared card. In Claude: the Project instructions."
      : "A standing format goes on the shared card once. In Claude: the Project instructions, used in every chat in the Project.";
    case "retyped": return "A fix in one chat, or one person's Settings, stays with that person. The Project instructions are what every new chat in the Project starts from.";
    case "one-off": return "A one-time need goes in that week's request. Persistent instructions carry it into every chat after.";
    case "personal": return "One person's habit for all their own chats goes in their own Settings: in Claude, those instructions apply to all of that person's conversations. The card is for what every chat in the Project needs.";
    case "routine-batch": {
      const trial = plate?.batch?.trial ?? { low: 197, high: 200, of: 200 };
      return `${trial.low} of ${trial.of} is ${pct(trial.low, trial.of)}, at or over the bar, so the smaller model does these at a sixth of the cost. On the exam: faster, lower-cost tiers such as Haiku suit high-volume work like classification and extraction.`;
    }
    case "hard-batch": {
      if (plate?.slip && plate.look === "refund") return "The card's lines read a minus sign, and the slip has one; the smaller model misread the handwriting. On the exam: the model is a layer that can change output too.";
      if (plate?.slip) return `On my trial the smaller model reads slips at ${pct(slipTrial.low, slipTrial.of)}, under the bar, so slips are read on the most capable model.`;
      const trial = plate?.batch?.trial ?? { low: 188, high: 199, of: 200 };
      return `On these only the most capable model clears the bar (${pct(trial.high, trial.of)} against ${pct(trial.low, trial.of)}), so here it earns its price.`;
    }
  }
}

/** Why a miss went wrong, about this item and the answer picked, said by whoever explains this kind (never naming
 *  themselves): Arturo for the books and the card, Lina for the bill and one-week asks. */
export function missNoteOf(plate: Plate, route: Route): string {
  const n = plate.row?.order;
  const trial = plate.batch?.trial;
  switch (plate.kind) {
    case "sale": {
      if (plate.slip) return route === "high" ? `The most capable model already read order ${n}'s slip, and on slips it clears the bar. A re-run writes the same sale and adds to the bill.`
        : `The most capable model already read order ${n}'s slip, and on slips it clears the bar. Checking it again is time spent on something settled.`;
      const settled = plate.ledger === "checked" ? `I'd already checked order ${n}'s receipt, and my ledger has the sale` : `Order ${n} says type S, and my ledger has the same sale`;
      return route === "high" ? `${settled}. A re-run writes the same sale and puts it on the bill.` : `${settled}. Nobody needs to check a row the export and my ledger already settle.`;
    }
    case "smudged":
      if (trial) return `Neither model clears 98% on faded receipts: ${pct(trial.low, trial.of)} and ${pct(trial.high, trial.of)} on the trial. Those I read myself.`;
      return route === "high" ? `Order ${n} has no type to read. A stronger model still guesses, just more confidently. Hold it for me; I'll check the till receipt.`
        : `Order ${n} has no type in the export and nothing in my ledger, so posting it is a guess. Hold it for me; I'll check the till receipt.`;
    case "refund":
      if (plate.test) return `It was the refund rule: the one I marked looks for REF, and the export writes R, so order ${n} still read as a sale.`;
      if (plate.slip) return `It was the refund rule. The most capable model read order ${n}'s slip right: R, no minus sign. The refund rule still looks for the minus.`;
      return route === "minus-line" ? `It was the refund rule. The posting rule never got to order ${n}: it was read as a sale first, because the refund rule still looks for a minus sign.`
        : "It was the refund rule. Same card, same model, and any model follows the card. Only the export changed on Tuesday: no minus sign, a type letter instead.";
    case "refund-added": return route === "type-line" ? `It was the posting rule. The refund rule already worked: the test says Refund. My ledger takes order ${n} off the week; the posting rule still adds it.`
      : "It was the posting rule: it adds whatever the export shows, whichever model runs it. My ledger takes money going back off the week.";
    case "drifted":
      if (plate.variant === 3) return "That's wanted on every summary from now on, so it's a standing rule. It goes on the shared card once, where every chat starts.";
      return route === "settings" ? "Settings are each clerk's own, in their own words, and a new clerk has none. My reviewed set goes on the shared card once, where every chat starts."
        : "Typed in each week, it drifts: someone leaves a line out. My reviewed set goes on the shared card once, where every chat starts.";
    case "retyped": return route === "settings" ? "Settings follow one person. A new clerk has none, and the card still holds the old rule. A fix every chat needs goes on the shared card."
      : "It already lived in one chat, and the next new chat never saw it. A fix every chat needs goes on the shared card.";
    case "one-off": return route === "version" ? "That ask is for one summary. On the card, every summary after it carries it too. It goes in that week's chat."
      : "Settings carry it into every summary that clerk writes, for weeks. A one-week ask goes in that week's chat.";
    case "personal": return route === "version" ? `That's ${plate.clerk}'s own habit. On the card it changes every clerk's chats and needs my review. One person, all their chats: their own Settings.`
      : `Typed into each chat, it gets forgotten. ${plate.clerk} wants it in every chat they open, so it goes in their own Settings, set once.`;
    case "routine-batch": return route === "review" ? `The smaller model got ${trial!.low} of ${trial!.of} on my trial, at or over the 98% bar. Reading ${batchRows} rows by hand spends an evening the model saves.`
      : `${trial!.low} of ${trial!.of} is ${pct(trial!.low, trial!.of)}, at or over our 98% bar. Six times the price buys accuracy these rows don't need.`;
    case "hard-batch":
      if (plate.slip && plate.look === "refund") return `It was the model. The slip has a minus sign, and the refund rule reads that; Theo's chat ran on the smaller model, which scores ${pct(slipTrial.low, slipTrial.of)} on slips in my trial.`;
      if (plate.slip) return route === "review" ? "On slips the most capable model clears our bar for 6.5¢. Reading the slip by hand costs more time than that."
        : `That slip was read on the smaller model, which scores ${pct(slipTrial.low, slipTrial.of)} on slips in my trial, under our bar. It needs the most capable model.`;
      return route === "review" ? `The most capable model got ${trial!.high} of ${trial!.of} on these, over the bar. Reading ${batchRows} by hand costs 20 minutes it would save.`
        : `On these the smaller model got ${trial!.low} of ${trial!.of}, ${pct(trial!.low, trial!.of)}, under our 98% bar. Only the most capable clears it here.`;
  }
}

/** What to look for on each kind, in the day's recap (never the rule, which would answer the exam questions beside it). */
export const clueOf: Record<Concept, string> = {
  sale: "What the export, the ledger or the slip's model already settles.",
  smudged: "Whether anything, or any model, can read it to the bar.",
  refund: "What changed in the till's export on Tuesday, which line relied on it, and whether a fix's test came out right.",
  "refund-added": "Whether the label or the total is still wrong in the test.",
  drifted: "Who needs it, and whether every summary does from now on.",
  retyped: "What a brand-new chat in the Project loads.",
  "one-off": "How long the ask is for.",
  personal: "Who needs it, and in which chats.",
  "routine-batch": "Each model's trial score as a percentage, against the bar.",
  "hard-batch": "Which model read it, and its score on that kind of row.",
};

/** Where an item acts while it is decided, and where a move lands. */
export function placeOfMove(plate: Plate, route: string): RecipePlace {
  if (route === "review") return "tray";
  if (route === "high" || route === "low") return plate.batch ? "jar" : "menu";
  if (route === "type-line") return plate.kind === "drifted" ? "format" : "refund";
  if (route === "minus-line") return "posting";
  if (route === "version") return plate.kind === "drifted" ? "format" : plate.kind === "retyped" ? "signoff" : "card";
  if (route === "settings") return "signoff";
  return groupOf(plate) === "post" ? "plate" : "card";
}
/** The card line a right move by hand marks for Version 4 (the board keeps the mark all day). */
export function markedFor(plate: Plate, route: string): LineId | null {
  if (route !== correctRoute(plate)) return null;
  switch (plate.kind) {
    case "refund": return "refund";
    case "refund-added": return "posting";
    case "drifted": return "format";
    case "retyped": return "fixes";
    case "smudged": return plate.batch ? null : "unreadable";
    default: return null;
  }
}

/** Each kind's sample (stage-2 pages, the pack's kinds), with a stable look. */
export const sampleOf = (kind: Concept, pick = 0) => plateFor(kind, pick);
export const dayName = (short: string) => dayNames[short] ?? short;

export type { Concept, Plate, Route };
