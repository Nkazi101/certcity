// Juniper Kitchen's invoice check as an adding machine and a ledger (the supplier-ledger pack). The importer, and the
// learner in its place, sees only Claude's reading of each emailed scan: how the reply ended, the lines and total in its
// JSON, and the tape the adding machine prints when the lines are rung. Each reading falls under one row of the posting
// card (observeKind, which never reads the paper copy filed in the back), and each row offers three answers about that
// reading (answersFor). Stage 2 is the posting card itself: the form Claude fills in, how the check adds, and the route
// for each row; playCard runs a day on it. The room reads what happened from `tillScene`: the tape's length, the ledger's
// lines (black, red, amber), the spike, the tray back to Claude, the printer, the phone lamp, the paper copy once Arturo
// pulls it, suppliers at the back door and how far the drawer is off.
// Pure logic, no React or three.js; scripts/check-till.cjs runs it.
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayLimits, DayResult, DayStep } from "./kit";
import { add, applyForm, classify, consequence, correctRoute, kindOf, money, observeKind, routes, sumOf, supplierLedger } from "./packs/supplier-ledger";
import type { Adds, Concept, Form, Kind, Line, Reading, Route } from "./packs/supplier-ledger";

const pack = supplierLedger as unknown as AnyPack;

// ---- By hand: ringing up a reading -----------------------------------------------------------------------------------

/** The keys the adding machine offers for a reading: one per complete line of Claude's JSON. */
export const ringKeys = (item: Reading) => item.read.map(([label, cents], index) => ({ index, label, cents }));
/** What the tape prints after these lines were rung. */
export const tapeOf = (lines: readonly Line[]) => add(lines);
/** The tape as an adding machine prints it: "42.00", "−6.00". */
export const tapeFigure = (cents: number) => `${cents < 0 ? "−" : ""}${(Math.abs(cents) / 100).toFixed(2)}`;
/** Total is pressed once every complete line has been rung. */
export const canTotal = (item: Reading, rung: ReadonlySet<number>) => item.read.every((_, index) => rung.has(index));

/** What the importer sees in a reading (the row of the card it falls under). */
export const observe = (item: Reading, adds: Adds = "every"): Kind => observeKind(item, adds);

/** Every choice, for the older panel (`?work=panel`), which still offers all six on every reading. */
export const actionsFor = (_item: Reading): readonly Route[] => routes.map(({ id }) => id);
export const actionLabel = (route: Route) => routes.find(({ id }) => id === route)!;

/** The question above the choices, naming the invoice in hand. */
export const promptFor = (item: Reading) => `Should Claude's reading of invoice ${item.invoice.id} go in the ledger?`;

// ---- Stage 1: three answers about the reading in front of you --------------------------------------------------------

/** The places in the room an answer acts at (lib/scene/till-room.ts tillPoint pins them). */
export type AnswerPlace = "ledger" | "spike" | "tray" | "printer" | "phone";
export const placeNames: Record<AnswerPlace, string> = {
  ledger: "Lina's ledger", spike: "Held for Arturo", tray: "Back to Claude", printer: "A fresh request", phone: "Suppliers' phone",
};
export type Answer = { route: Route; label: string; detail: string; place: AnswerPlace };

// Each detail gives the move's cost as its reason: free, 3 of Arturo's minutes, or 2¢ of Claude (the briefing's trade).
const firstTime: readonly Answer[] = [
  { route: "post", label: "Yes, into the ledger unchanged", detail: "Free: it passed the form check, so it goes straight in.", place: "ledger" },
  { route: "flag", label: "No, hold it so Arturo can check it by hand", detail: "3 of Arturo's minutes: he pulls the paper copy.", place: "spike" },
  { route: "retry", label: "No, send it back with the check's result", detail: "2¢: Claude rereads the scan, told what the tape found.", place: "tray" },
];
const answerSets: Record<Kind, readonly Answer[]> = {
  // Matches and mismatches share one set, so only the learner's own comparison of the two numbers tells them apart.
  matches: firstTime,
  mismatch: firstTime,
  stillOff: [
    { route: "flag", label: "No, hold it for Arturo with both totals", detail: "Theirs stays as printed; he takes it up with them.", place: "spike" },
    { route: "retry", label: "No, send it back again, more firmly", detail: "Tell Claude the total must match its lines.", place: "tray" },
    { route: "overwrite", label: "Yes, but with the tape's sum as the total", detail: "The figure the adding machine printed.", place: "ledger" },
  ],
  blank: [
    { route: "call", label: "No, hold it and phone the supplier", detail: "Arturo asks them what they printed.", place: "phone" },
    { route: "overwrite", label: "Yes, with the tape's sum as the total", detail: "The lines read fine, so use them.", place: "ledger" },
    // The mismatch move, tempting here: a send-back worked before.
    { route: "retry", label: "No, send it back once with the check's result", detail: "2¢: Claude rereads the scan, told the total is empty.", place: "tray" },
  ],
  // Every answer names max_tokens, so the choice is knowing what the stop means, not spotting the word.
  cutoff: [
    { route: "rerequest", label: "No, ask again with a higher token limit", detail: "The same request, max_tokens 1024 instead of 120.", place: "printer" },
    { route: "retry", label: "No, send it back with the JSON parse error", detail: "At max_tokens 120 again; Claude sees the error.", place: "tray" },
    { route: "post", label: "Yes, post the lines that came through", detail: "The lines before the max_tokens cut; Arturo adds the rest.", place: "ledger" },
  ],
};
/** The three answers for a reading, from what the importer can see. The right one is always among them. */
export const answersFor = (item: Reading): readonly Answer[] => answerSets[kindOf(item)];

// ---- Stage 2: the posting card ---------------------------------------------------------------------------------------

/** The card the importer follows: the form, how the check adds, and a route for each row (blank "" until chosen). */
export type Card = {
  form: Form | ""; adds: Adds | "";
  ended: Route | ""; blank: Route | ""; matches: Route | ""; mismatch: Route | ""; stillOff: Route | "";
};
export type FullCard = { [K in keyof Card]: Exclude<Card[K], ""> };
export type Setting = keyof Card;
/** The pages, in the order a reading goes through the importer. */
export const settingOrder: readonly Setting[] = ["form", "ended", "blank", "adds", "matches", "mismatch", "stillOff"];
/** The card row each route setting fills (the pack's kinds). */
export const rowOf = { ended: "cutoff", blank: "blank", matches: "matches", mismatch: "mismatch", stillOff: "stillOff" } as const satisfies Partial<Record<Setting, Kind>>;
type RouteSetting = keyof typeof rowOf;

/** What each page offers, in plain words first (the real term follows on the page). */
export const settingOptions: { [S in Setting]: readonly { id: Exclude<Card[S], "">; label: string; detail: string; code?: string }[] } = {
  form: [
    { id: "required", label: "A number, always", detail: "Every total must be a whole number of cents.", code: `"total_cents": { "type": "integer" }` },
    { id: "nullable", label: "A number, or empty with the reason", detail: "The total may be empty, marked printed or unreadable.",
      code: `"total_cents": { "type": ["integer", "null"] }, "total_status": { "enum": ["printed", "unreadable"] }` },
    { id: "none", label: "No total at all", detail: "The ledger takes the sum of Claude's lines.", code: `{ "lines": [ … ] }  (no total_cents)` },
  ],
  ended: [
    { id: "post", label: "Post the lines that came through", detail: "The complete lines go in; the rest is added by hand." },
    { id: "rerequest", label: "Ask again with a higher token limit", detail: "max_tokens 1024 instead of 120." },
    { id: "retry", label: "Send it back with the parse error", detail: "Claude sees its broken JSON, so it can fix it." },
  ],
  blank: [
    { id: "post", label: "Post it as it is", detail: "It goes in with no total." },
    { id: "call", label: "Hold it and phone the supplier", detail: "They read out what they printed." },
    { id: "overwrite", label: "Use the tape's sum as the total", detail: "The lines read fine." },
  ],
  adds: [
    { id: "every", label: "Every line as printed, to the cent", detail: "Credits as minus, one-cent lines included." },
    { id: "charges", label: "Charges only", detail: "Skip credits and anything under $1." },
    { id: "within", label: "Close enough", detail: "A match if within $5.00 either way." },
  ],
  matches: [
    { id: "post", label: "Post it as Claude read it", detail: "The check passed, so it goes straight in." },
    { id: "flag", label: "Hold it for Arturo first", detail: "He pulls the paper for every one." },
    { id: "retry", label: "Send it back to double-check", detail: "Claude reads it again." },
  ],
  mismatch: [
    { id: "post", label: "Post it as Claude read it", detail: "It passed the form check." },
    { id: "retry", label: "Send it back with the check's result", detail: "2¢, and Claude is told what the tape found." },
    { id: "flag", label: "Hold it for Arturo with both totals", detail: "3 of his minutes per invoice." },
    { id: "overwrite", label: "Use the tape's sum as the total", detail: "The figure the adding machine printed." },
  ],
  stillOff: [
    { id: "post", label: "Post it as Claude read it", detail: "It came back the same twice." },
    { id: "flag", label: "Hold it for Arturo with both totals", detail: "Theirs stays as printed." },
    { id: "retry", label: "Send it back again", detail: "Up to three more times." },
    { id: "overwrite", label: "Use the tape's sum as the total", detail: "The figure the adding machine printed." },
  ],
};

export const cardComplete = (card: Card): card is FullCard =>
  settingOrder.every((setting) => (settingOptions[setting] as readonly { id: string }[]).some(({ id }) => id === card[setting]));
/** The card a careful bookkeeper writes (used by the checks; never shown as an answer). */
export const soundCard = (): FullCard => ({ form: "nullable", adds: "every", ended: "rerequest", blank: "call", matches: "post", mismatch: "retry", stillOff: "flag" });
/** The old importer as a card: a number always, no check at all (so "adds" opens blank), and every row posts. */
export const oldCard = (): Card => ({ form: "required", adds: "", ended: "post", blank: "post", matches: "post", mismatch: "post", stillOff: "post" });
/** The old importer, runnable: with no check, every reading posts whatever the adding would have found. */
export const oldRunnable = (): FullCard => ({ ...oldCard(), adds: "every" } as FullCard);
/**
 * The card stage 2 opens on: the old importer's, except the rows the learner already got right by hand, which open on
 * what they chose there (it can only be the right route). `rightBy` says which kinds of reading were handled right.
 */
export function startCard(rightBy: { matches?: boolean; blank?: boolean; cutoff?: boolean }): Card {
  const card = oldCard();
  return { ...card, ...(rightBy.matches && { matches: "post" }), ...(rightBy.blank && { blank: "call" }), ...(rightBy.cutoff && { ended: "rerequest" }) };
}
/** Which rows a learner's day by hand already settled (from the shift record's concepts). */
export function rightByHand(concepts: Readonly<Record<string, { correct: number } | undefined>>) {
  const right = (concept: Concept) => (concepts[concept]?.correct ?? 0) > 0;
  return { matches: right("agree") || right("adjust"), blank: right("smudged"), cutoff: right("cutoff") };
}
/** The per-kind rules a card amounts to (what the kit stores as the mission's rules). */
export const kindRules = (card: FullCard): Record<Kind, Route> =>
  Object.fromEntries((Object.keys(rowOf) as RouteSetting[]).map((setting) => [rowOf[setting], card[setting]])) as Record<Kind, Route>;
/** A card from per-kind rules saved by the older panel (the form and the adding default to the sound ones). */
export function cardFromRules(rules: Partial<Record<Kind, Route>>): Card {
  return { form: "nullable", adds: "every", ended: rules.cutoff ?? "", blank: rules.blank ?? "", matches: rules.matches ?? "", mismatch: rules.mismatch ?? "", stillOff: rules.stillOff ?? "" };
}
/** A saved card, or null when it isn't one (an older save, or nothing yet). */
export function readCard(raw: string | null): FullCard | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Card;
    return value && typeof value === "object" && cardComplete(value) ? value : null;
  } catch {
    return null;
  }
}

/** A day of readings on a card: each reading is written to the card's form, falls under a row by how the card adds, and
 *  goes that row's way. The pack judges every move (a reading is right or wrong whatever the card says). */
export function playCard(card: FullCard, customers: readonly DayCustomer<Reading>[], limits?: DayLimits): DayResult<Reading> {
  const onCard: AnyPack = { ...pack, rules: { ...pack.rules, kindOf: (item: Reading) => observeKind(item, card.adds) } };
  const formed = customers.map((customer) => ({ ...customer, item: applyForm(customer.item, card.form) }));
  return runDay(onCard, kindRules(card), formed, limits) as DayResult<Reading>;
}
export const normalDay = () => supplierLedger.day.normal();
export const monthEnd = () => supplierLedger.day.big();

/** The part of the card that sent a reading the wrong way: the form, how the check adds, or the row it fell under. */
export function blameOf(step: DayStep<Reading>, card: FullCard): Setting {
  const item = step.actions.at(-1)!.item as Reading;
  if (item.forced || item.status === "computed") return "form";
  const seen = observeKind(item, card.adds);
  if (seen !== observeKind(item, "every")) return "adds";
  return seen === "cutoff" ? "ended" : seen;
}

// ---- A day as the till sees it ---------------------------------------------------------------------------------------

/** One thing the till did with one reading, in order. */
export type TillEvent = { step: number; supplier: string; item: Reading; route: Route; correct: boolean; text: string; minutes: number; cents: number; stake: boolean };

export function eventsOf(steps: readonly DayStep<Reading>[]): TillEvent[] {
  return steps.flatMap((step, index) => step.actions.map((action, at): TillEvent => {
    const item = action.item as Reading;
    const route = action.route as Route;
    const outcome = consequence(item, route);
    return {
      step: index, supplier: step.customer.name, item, route, correct: action.correct, text: action.text,
      minutes: outcome.minutes + (supplierLedger.day.routeMinutes[route] ?? 0),
      cents: (supplierLedger.day.routeCents[route] ?? 0) + (at === 0 ? supplierLedger.day.personCents : 0),
      stake: !!outcome.stake,
    };
  }));
}

// ---- What the room shows ---------------------------------------------------------------------------------------------

export type LedgerMark = "posted" | "wrong" | "flagged";
export type Handled = { item: Reading; route: Route; correct: boolean };

/** The bookkeeping counter in 3D (lib/scene/till-room.ts reads it from RoomReaction.till). */
export type TillScene = {
  /** Lines rung on the adding machine today: the tape spools out longer with each one (and Arturo types). */
  tape: number;
  /** The last figure the tape printed, shown on the machine's tape head. */
  lastTape: string | null;
  /** The invoice on the counter right now. */
  inHand: string | null;
  /** Readings still waiting at the printer. */
  waiting: number;
  /** The ledger's latest lines: black posted, red wrong, amber both totals held. */
  ledger: readonly { label: string; amount: string; mark: LedgerMark }[];
  /** Invoices held on the spike (for Arturo, or waiting on a supplier's call). */
  spike: number;
  /** Readings in the tray going back to Claude (sent back with the check's result). */
  backToClaude: number;
  /** Fresh requests the printer has printed (asked again with a higher limit). */
  printed: number;
  /** The latest call to a supplier: the wall phone's lamp lights when its id changes. */
  call: { id: number; supplier: string } | null;
  /** Suppliers at the back door disputing a total the ledger replaced or invented. */
  disputes: readonly string[];
  /** How far the ledger is off the suppliers' papers, in cents: the till display, and the drawer at close. */
  offCents: number;
  /** The day is over: the drawer opens and is counted. */
  closed: boolean;
  /** The latest move (`at` counts moves, so the same route twice still reads as a new one): the room acts it out. */
  latest: { route: Route; at: number } | null;
  /** The paper copy Arturo pulled from the file, laid on the counter while the result is read. */
  paper: { title: string; lines: string; printed: string } | null;
  /** The posting card on its easel by the till (stage 2), with the open row lit. */
  card: { rows: readonly string[]; open: number } | null;
  /** By hand: the camera follows each move to where it lands (a played day moves too fast to follow). */
  followMoves: boolean;
};

/** What one handled reading leaves in the ledger, on the spike, in the tray and at the back door. */
export function effectOf({ item, route, correct }: Handled) {
  const kind = kindOf(item);
  const tape = tapeOf(item.read);
  const printed = item.invoice.printed;
  const label = `${item.invoice.id} ${item.invoice.supplier}`;
  const stake = !!consequence(item, route).stake;
  const effect = { line: null as null | { label: string; amount: string; mark: LedgerMark }, off: 0, spike: 0, back: 0, printed: 0, call: false, dispute: false };
  switch (route) {
    case "post":
      if (kind === "cutoff") { effect.line = { label, amount: `${money(tape)} (part)`, mark: "wrong" }; effect.off = Math.abs((printed ?? tape) - tape); }
      else if (item.total === null) effect.line = { label, amount: "— no total", mark: "wrong" };
      else {
        effect.line = { label, amount: money(item.total), mark: correct ? "posted" : "wrong" };
        if (!correct) effect.off = Math.abs((printed ?? item.total) - item.total);
        // A total nobody printed (forced or computed) brings its supplier to the back door.
        if (!correct && (item.forced || item.status === "computed")) effect.dispute = stake && item.status === "computed";
      }
      break;
    case "overwrite": {
      const same = kind === "matches" && (item.concept === "agree" || item.concept === "adjust");
      effect.line = { label, amount: money(tape), mark: same ? "posted" : "wrong" };
      if (!same) { effect.dispute = true; if (printed !== null) effect.off = Math.abs(printed - tape); }
      break;
    }
    case "flag":
      effect.line = { label, amount: `${printed === null ? "▒▒.▒▒" : money(printed)} | ${money(tape)}`, mark: "flagged" };
      effect.spike = 1;
      break;
    case "call": effect.spike = 1; effect.call = true; break;
    case "retry": effect.back = 1; break;
    case "rerequest": effect.printed = 1; break;
  }
  return effect;
}

/** The paper copy as Arturo lays it on the counter. */
export const paperOf = (item: Reading): TillScene["paper"] =>
  ({ title: `${item.invoice.supplier.toUpperCase()} · PAPER COPY`, lines: `lines ${money(add(item.invoice.lines))}`, printed: item.invoice.printed === null ? "printed ▒▒.▒▒" : `printed ${money(item.invoice.printed)}` });

/** The counter after these readings were handled. `tape` and `lastTape` come from the adding machine by hand, or from the
 *  lines Claude's readings held when a card works the day. */
export function tillScene(handled: readonly Handled[], at: { tape?: number; lastTape?: string | null; inHand?: string | null; waiting?: number; closed?: boolean;
  paper?: TillScene["paper"]; card?: TillScene["card"]; followMoves?: boolean } = {}): TillScene {
  const ledger: TillScene["ledger"][number][] = [];
  const disputes: string[] = [];
  let spike = 0, back = 0, printed = 0, off = 0, call: TillScene["call"] = null;
  handled.forEach((entry, index) => {
    const effect = effectOf(entry);
    if (effect.line) ledger.push(effect.line);
    spike += effect.spike; back += effect.back; printed += effect.printed; off += effect.off;
    if (effect.call) call = { id: index, supplier: entry.item.invoice.supplier };
    if (effect.dispute && !disputes.includes(entry.item.invoice.supplier)) disputes.push(entry.item.invoice.supplier);
  });
  const last = handled.at(-1);
  return {
    tape: at.tape ?? handled.reduce((total, { item }) => total + item.read.length, 0),
    lastTape: at.lastTape !== undefined ? at.lastTape : last ? tapeFigure(tapeOf(last.item.read)) : null,
    inHand: at.inHand ?? null,
    waiting: at.waiting ?? 0,
    ledger: ledger.slice(-10),
    spike, backToClaude: back, printed, call, disputes: disputes.slice(0, 3), offCents: off,
    closed: !!at.closed,
    latest: last ? { route: last.route, at: handled.length } : null,
    paper: at.paper ?? null,
    card: at.card ?? null,
    followMoves: !!at.followMoves,
  };
}

/** Whether a move ends a reading's chain here (so the paper copy can be revealed): anything but a right move that brings
 *  a follow-up. */
export const chainEnds = (item: Reading, route: Route) => !(route === correctRoute(item) && consequence(item, route).follow);

/** A day's totals as the panel counts them, for the meters and the old importer beside the learner's card. */
export function tallyEvents(events: readonly TillEvent[]) {
  const handled = events.map(({ item, route, correct }) => ({ item, route, correct }));
  const effects = handled.map(effectOf);
  const sum = (pick: (event: TillEvent) => number) => events.reduce((total, event) => total + pick(event), 0);
  return {
    invoices: new Set(events.map(({ step }) => step)).size,
    wrongTotals: effects.filter(({ line }) => line?.mark === "wrong").length,
    disputes: effects.filter(({ dispute }) => dispute).length,
    offCents: effects.reduce((total, { off }) => total + off, 0),
    flagged: effects.filter(({ line }) => line?.mark === "flagged").length,
    calls: effects.filter(({ call }) => call).length,
    backToClaude: effects.reduce((total, { back, printed }) => total + back + printed, 0),
    tape: handled.reduce((total, { item }) => total + item.read.length, 0),
    minutes: sum(({ minutes }) => minutes),
    cents: sum(({ cents }) => cents),
  };
}

export { add, classify, sumOf };
export type { Adds, Concept, Form, Kind, Line, Reading, Route };
