// Jefferson Market Hall's cost-control room as merchant's scales (components/scales-desk.tsx, lib/scene/scales-room.ts).
// Every vendor-review request is weighed: tokens are weights, the cached prefix is a sealed sack that is reused while it
// stays identical, the pan carries what is sent fresh, the shelf what isn't sent. Beside the scale sit the test tray
// (which faulty build still scores 100%?), CI's gauge (does it stop the faulty build?) and the price board.
// Stage 1 (by hand): what each person says, the box, the question, its three answers and where each acts in the room, the
// hints, the rule after a right move and the note after a miss. Stage 2: the weights card, one line per page. Stage 3: a
// day billed from the card (45,000 reviews in March, cold starts and the 8% vendor reuse included), beside build 53.
// Judgements come from the market-scales pack. Pure logic; scripts/check-scales.cjs runs it.
import {
  answerRoutes, breaks, build53Request, buildOfFile, buildsFor, ciPasses, faultyBuilds, fieldChecks, fieldOf, fieldOrder, gaugeFor, handBuilds, isAnswer, lanes,
  lifeOf, lifeOrder, marketScales, modelOf, models, money, parts, requestCents, requestFor, scoreTray, soundRequest, soundTray, traffic, trayBefore, trayFor, usage, weigh,
} from "./packs/market-scales";
import type { Answer, Build, Concept, Field, Lifecycle, ModelId, Part, Request, Route, TrayEntry, Weighing, Weight } from "./packs/market-scales";
import { arranged } from "./arrange";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";

// ---- The weights card -----------------------------------------------------------------------------------------------

/** The card's lines (the old card's ids kept, so a saved card still reads). */
export type Slot = "sack" | "pan" | "model" | "tray" | "gauge" | "long";
export type Recipe = Record<Slot, string | null>;
type Option = { id: string; label: string; detail: string };

const shortModel = (id: ModelId) => id === "claude-opus-5-5" ? "Opus" : id === "claude-sonnet-5-5" ? "Sonnet" : "Haiku";
const secondsOf = (value: number) => `${+value.toFixed(2)} s`;
/** A signed limit in dollars, without trailing zeros ("$0.02", "$0.0005"). */
const limitMoney = (value: number) => `$${+value.toFixed(4)}`;
/** A model on a route, as an answer's detail: "95% right · 1.42 s (p95) · $0.0036 a review". */
export const runLine = (lane: number, id: ModelId) => {
  const run = lanes[lane].runs[id];
  return `${Math.round(run.accuracy * 100)}% right · ${secondsOf(run.p95)} (p95) · ${money(run.price)} a${lanes[lane].unit === "review" ? "" : "n"} ${lanes[lane].unit}`;
};
const modelOption = (id: ModelId): Option => ({ id, label: id, detail: runLine(0, id) });

/** The card's six lines in stage 1's order, each with four options (three for the model), in a stable per-line shuffle. */
export const slots: readonly { id: Slot; label: string; room: string; view: View; options: readonly Option[] }[] = ([
  { id: "sack", label: "What comes first", room: "the sealed sack", view: "sack", options: [
    { id: "policy-rubric", label: "The policy, then the rubric", detail: "breakpoint after the rubric" },
    { id: "vendor-first", label: "Vendor ID, policy, rubric", detail: "breakpoint after the rubric" },
    { id: "automatic", label: "Policy, rubric, IDs, records", detail: "automatic caching, one top-level setting" },
    { id: "context-inside", label: "Policy, rubric, the file's records", detail: "breakpoint after the records" },
  ] },
  { id: "pan", label: "What the file carries", room: "the pan", view: "pan", options: [
    { id: "records", label: "The file's verified records", detail: "~300 tokens, source and status" },
    { id: "transcript", label: "Its full transcript", detail: "~6,000 tokens, withdrawn entries too" },
    { id: "summary", label: "Last week's summary", detail: "~250 tokens, compacted" },
    { id: "folder", label: "The vendor's whole folder", detail: "~9,000 tokens, other vendors too" },
  ] },
  { id: "model", label: "Which model", room: "the grade plate", view: "grade",
    options: [modelOption("claude-opus-5-5"), modelOption("claude-sonnet-5-5"), modelOption("claude-haiku-5-5")] },
  { id: "tray", label: "Test files", room: "the test tray", view: "tray", options: [
    { id: "pairs", label: "15 approved · 16 and 19 missing · 12 complete", detail: "signed waiver, no waiver, unsigned draft, complete" },
    { id: "clean", label: "11, 12, 14 and 17 complete", detail: "four files with every field filled" },
    { id: "no-draft", label: "15 and 20 approved · 16 missing · 12 complete", detail: "two signed waivers, no waiver, complete" },
    { id: "draft-approved", label: "15 and 19 approved · 16 missing · 12 complete", detail: "signed waiver, unsigned draft, no waiver, complete" },
  ] },
  { id: "gauge", label: "What CI checks", room: "CI's gauge", view: "gauge", options: [
    { id: "cache-read", label: "Cache reads after call one ≥ 1,000", detail: "usage.cache_read_input_tokens" },
    { id: "input", label: "Fresh input tokens per call ≤ 1,000", detail: "usage.input_tokens" },
    { id: "bill", label: "Cost per call ≤ $0.02", detail: "cost_usd, from each call's usage" },
    { id: "latency", label: "Latency per call ≤ 2,000 ms", detail: "latency_ms, our request log" },
  ] },
  { id: "long", label: "The long audit", room: "the price board", view: "board", options: [
    { id: "clear", label: "Clear old file results", detail: "context editing keeps the last few" },
    { id: "compact", label: "Summarise older turns", detail: "compaction, written on the server" },
    { id: "memory", label: "Notes in a memory folder", detail: "the memory tool, read next session" },
    { id: "keep", label: "Keep every result", detail: "nothing is removed from context" },
  ] },
] satisfies readonly { id: Slot; label: string; room: string; view: View; options: readonly Option[] }[]).map((slot) => ({ ...slot, options: arranged(`card:${slot.id}`, slot.options, (option) => option.id) }));
export const slotIds = slots.map(({ id }) => id);
export const optionOf = (slot: Slot, id: string | null) => slots.find((entry) => entry.id === slot)!.options.find((option) => option.id === id) ?? null;

export const emptyRecipe = (): Recipe => ({ sack: null, pan: null, model: null, tray: null, gauge: null, long: null });
/** The card a careful operator writes (used by the checks; never shown as an answer). */
export const soundRecipe: Recipe = { sack: "policy-rubric", pan: "records", model: "claude-sonnet-5-5", tray: "pairs", gauge: "cache-read", long: "clear" };
/** Build 53 as deployed: the vendor ID ahead of the policy, the file's records, Sonnet, test files that are all complete,
 *  CI on latency, and the month-end audit keeping every result. */
export const build53Recipe: Recipe = { sack: "vendor-first", pan: "records", model: "claude-sonnet-5-5", tray: "clean", gauge: "latency", long: "keep" };
export const recipeComplete = (recipe: Recipe | null): recipe is Recipe => !!recipe && slots.every(({ id }) => !!optionOf(id, recipe[id]));

/** The answer among fits / close / broad whose value is `value` (a model, a field, a strategy). */
const answerFor = <T,>(order: Readonly<Record<Answer, T>>, value: T): Answer | null => answerRoutes.find((answer) => order[answer] === value) ?? null;

/** Where the card sends one item. */
export function routeFromRecipe(item: Weight, recipe: Recipe): Route {
  switch (item.kind) {
    case "stable": return "sack";
    case "label": return recipe.sack === "automatic" || (recipe.sack === "vendor-first" && item.part === "vendor") ? "sack" : "pan";
    case "records": case "bulk":
      if (recipe.pan !== item.part) return "shelf";
      return recipe.sack === "automatic" || recipe.sack === "context-inside" ? "sack" : "pan";
    case "fit": return answerFor(lanes[item.lane ?? 0].order, recipe.model as ModelId) ?? "shelf";
    case "signed": return recipe.tray === "clean" ? "broad" : "fits";
    case "draft": return recipe.tray === "pairs" ? "fits" : recipe.tray === "clean" ? "broad" : "close";
    case "cache-field":
      if (recipe.gauge === "latency") return "latency";
      return answerFor(fieldOrder[item.build ?? "build 53"], recipe.gauge as Field) ?? "shelf";
    case "lifecycle":
      if (recipe.long === "keep") return "broad";
      return answerFor(lifeOrder[item.run ?? 0], recipe.long as Lifecycle) ?? "broad";
  }
}

/** The request the card builds. */
export function requestOfRecipe(recipe: Recipe): Request {
  const context = (recipe.pan ?? "records") as Part;
  const model = (recipe.model as ModelId | null) ?? null;
  switch (recipe.sack) {
    case "vendor-first": return { model, sack: ["vendor", "policy", "rubric"], pan: ["file", context] };
    // Automatic caching puts the breakpoint on the last cacheable block: the end of each review, after the IDs and records.
    case "automatic": return { model, sack: ["policy", "rubric", "vendor", "file", context], pan: [] };
    case "context-inside": return { model, sack: ["policy", "rubric", context], pan: ["vendor", "file"] };
    default: return { model, sack: ["policy", "rubric"], pan: ["vendor", "file", context] };
  }
}
const complete = (id: string): TrayEntry => ({ id, kind: "complete", stamp: "complete" });
export const trays: Readonly<Record<string, readonly TrayEntry[]>> = {
  pairs: soundTray,
  clean: [complete("11"), complete("12"), complete("14"), complete("17")],
  "no-draft": [{ id: "15", kind: "signed", stamp: "approved" }, { id: "20", kind: "signed", stamp: "approved" }, { id: "16", kind: "none", stamp: "missing" }, complete("12")],
  "draft-approved": [{ id: "15", kind: "signed", stamp: "approved" }, { id: "19", kind: "draft", stamp: "approved" }, { id: "16", kind: "none", stamp: "missing" }, complete("12")],
};
export const trayOfRecipe = (recipe: Recipe): readonly TrayEntry[] => trays[recipe.tray ?? ""] ?? [];
export const fieldOfRecipe = (recipe: Recipe): Field | null => (recipe.gauge as Field | null) ?? null;

/** What March (or a normal morning) costs on this card, in cents: every review is built from it. */
export function recipeBill(recipe: Recipe, day: "normal" | "big"): number {
  return requestCents(requestOfRecipe(recipe), traffic.volume[day], traffic.coldStarts[day]);
}

// ---- What the scale shows ---------------------------------------------------------------------------------------------

/** The three lamps on the limits pan: the route's limits, and whether the model on it breaks each. */
export type Lamps = { labels: readonly [string, string, string]; bad: readonly [boolean, boolean, boolean] };
/** One reading of the scale: the request on the pans, the lamps, the test tray and CI's gauge. */
export type Reading = {
  request: Request;
  weighing: Weighing | null;
  /** What the grade plate names: the vendor-review model, or another route's when a model item is about that route. */
  grade: { model: ModelId | null; route: string };
  lamps: Lamps | null;
  tray: { files: readonly TrayEntry[]; scores: readonly { name: string; score: number }[]; blind: string | null };
  gauge: { field: Field | null; faulty: Build; passesGood: boolean; passesFaulty: boolean };
  life: Lifecycle | null;
};
const vendorLamps = (w: Weighing | null): Lamps | null => w ? { labels: ["≥94%", "≤$0.02", "<2 S"], bad: [!w.within.accuracy, !w.within.price, !w.within.p95] } : null;
function reading(request: Request, files: readonly TrayEntry[], field: Field | null, faulty: Build = "build 53", extra: Partial<Reading> = {}, builds?: readonly string[]): Reading {
  const weighing = weigh(request);
  return {
    request, weighing, grade: { model: request.model, route: "vendor review" }, lamps: vendorLamps(weighing),
    tray: { files, ...scoreTray(files, builds) }, gauge: { field, faulty, passesGood: ciPasses(field, "build 52"), passesFaulty: ciPasses(field, faulty) }, life: null, ...extra,
  };
}
/** The scale after one item is placed: by hand from the sound request (so only this choice shows), on a day from the card. */
export function readingFor(item: Weight, route: string, recipe?: Recipe): Reading {
  const base = recipe ? requestOfRecipe(recipe) : soundRequest;
  const tray = recipe ? trayOfRecipe(recipe) : soundTray;
  const field = recipe ? fieldOfRecipe(recipe) : "latency";
  const faulty: Build = item.build ?? "build 53";
  const extra: Partial<Reading> = {};
  if (item.kind === "fit" && item.lane && !recipe) {
    const lane = lanes[item.lane];
    const model = modelOf(item, route);
    const broke = model ? breaks(lane, model) : null;
    extra.grade = { model, route: lane.name };
    extra.lamps = broke ? { labels: [`≥${Math.round(lane.limits.accuracy * 100)}%`, `≤${limitMoney(lane.limits.price)}`, `<${lane.limits.p95} S`], bad: [broke.accuracy, broke.price, broke.p95] } : null;
  }
  if (item.kind === "lifecycle") extra.life = recipe ? (recipe.long as Lifecycle | null) : lifeOf(item, route);
  const request = recipe ? base : requestFor(item, route, base);
  return reading(request, recipe ? tray : trayFor(item, route, tray), gaugeFor(item, route, field), faulty, extra, recipe ? undefined : buildsFor(item));
}
export const readingOfRecipe = (recipe: Recipe) => reading(requestOfRecipe(recipe), trayOfRecipe(recipe), fieldOfRecipe(recipe));

/** One chalked line on the price board. */
export type BoardRow = { label: string; value: string; bad: boolean };
const lifeWord: Record<Lifecycle, string> = { clear: "clears old results", compact: "compacts", memory: "memory folder", keep: "keeps everything" };
export function boardRow(item: Weight, route: string, correct: boolean, recipe?: Recipe): BoardRow {
  const read = readingFor(item, route, recipe);
  const label = item.name.replace(/^The /, "");
  let value: string;
  if (item.kind === "signed" || item.kind === "draft") {
    const build = buildOfFile(item);
    const score = read.tray.scores.find(({ name }) => name === build)!.score;
    value = `${build} ${Math.round(score * 100)}%`;
  } else if (item.kind === "cache-field") value = read.gauge.passesFaulty ? `CI passes ${read.gauge.faulty.slice(6)}` : `CI stops ${read.gauge.faulty.slice(6)}`;
  else if (item.kind === "lifecycle") value = read.life ? lifeWord[read.life] : "no change";
  else if (item.kind === "fit" && item.lane) value = read.grade.model ? shortModel(read.grade.model) : "no model";
  else if (!read.weighing) value = "no model";
  else {
    const w = read.weighing;
    const flags = [!w.within.p95 && "past 2 s", !w.within.accuracy && "under 94%", w.sealed && !w.reused && "sack not reused", !w.waiverKept && "waiver lost", w.otherVendors && "other vendors"].filter(Boolean);
    value = `${money(w.price)}${flags.length ? ` · ${flags[0]}` : ""}`;
  }
  return { label, value, bad: !correct };
}

/** Places in the room an answer acts at (lib/scene/scales-room.ts scalesPoint). */
export type Place = "sack" | "pan" | "shelf" | "candidate-0" | "candidate-1" | "candidate-2" | "grade" | "gauge" | "counter" | "tray" | "board";
/** Where a stage-2 page turns the camera. */
export type View = "sack" | "pan" | "grade" | "tray" | "gauge" | "board";

/** What the desk sends the room under RoomReaction.scales (lib/scene/scales-room.ts reads it back). */
export type ScalesScene = {
  /** A new token swings the beam again. */
  token: number;
  /** The beam is pinned level while the card is being written. */
  pinned: boolean;
  reading: Reading | null;
  /** The thing just placed: its block travels from Cal's hands to `at`. */
  placed: { label: string; kind: Concept; part?: Part; at: Place; correct: boolean; from?: Place } | null;
  /** The item in front of the learner, before the move: what Cal or Inez brings, and the three candidate files. */
  current: { kind: Concept; part?: Part; candidates?: readonly { id: string; stamp: TrayEntry["stamp"] }[] } | null;
  /** The card's line being written (stage 2), so the camera turns to it. */
  view: View | null;
  /** March before it runs and after it ends, when the box is at its tallest: the camera frames the scale and the board above it. */
  end?: boolean;
  board: { heading: string; rows: readonly BoardRow[]; total: { label: string; cents: number; limit: number | null } | null; beside: { label: string; cents: number } | null };
};

// ---- Stage 1: the box, the question, the answers -------------------------------------------------------------------

export type Box = { kind: string; headline: string; lines: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[] };
const limitsPaper = { title: "Signed limits · Inez Vega", text: "At least 94 of 100 decisions right, $0.02 or less a review, and 95 of every 100 answered within 2 s (p95). All three apply together." };
const tokensPaper = { title: "Tokens", text: "Claude reads, and bills, text in small pieces called tokens. Claude's servers keep the start of a review for about five minutes; the next review that starts with exactly the same text reuses it at a twentieth of the input price on Sonnet 5.5 (prompt caching)." };
const builderPaper = { title: "request-builder.ts", text: "The builder fills each placeholder per review. A cache_control breakpoint caches the request up to and including its block. A later review reuses it only if everything up to there is identical. Under 512 tokens, a start isn't cached at all, and no error says so." };
const thousands = (value: number) => value.toLocaleString("en-US");
const listed = (ids: readonly string[]) => ids.join(", ").replace(/, ([^,]+)$/, " and $1");

/** The box: what decides it, at most two facts, everything else under More details. Facts only: never the rule. */
export function evidenceOf(item: Weight): Box {
  const part = item.part;
  if (part) {
    const kind = "Part of the review request";
    const more = (first: string) => [{ title: "What it is", text: first }, tokensPaper, builderPaper, limitsPaper];
    switch (part) {
      case "policy": return { kind, headline: "The vendor policy", lines: [["Size", "3,800 tokens"], ["Changes", "never: identical on every review"]], papers: more("The approved vendor policy Claude applies to every file.") };
      case "rubric": return { kind, headline: "The disposition rubric", lines: [["Size", "900 tokens"], ["Changes", "never: identical on every review"]], papers: more("The rubric that turns the policy into one of three decisions: complete, missing a document, approved exception. The 3,800-token vendor policy opens every review ahead of it.") };
      case "vendor": return { kind, headline: `${item.vendor}'s vendor ID · 4 tokens`, lines: [["Changes", "with every vendor"], ["Used for", "saying which vendor the decision is about"]],
        papers: [{ title: "Our traffic", text: "About 150 vendors share two or three reviews a minute, so a vendor's next review usually comes an hour later." }, ...more("Which vendor the review is about.").slice(1)] };
      case "file": return { kind, headline: `File ${item.file}'s ID · 2 tokens`, lines: [["Changes", "on every review"], ["Used for", "saying which file the decision is about"]], papers: more("Which file the review is about.") };
      case "reference": return { kind, headline: "The decision's reference number · 6 tokens", lines: [["Changes", "on every review"], ["Used for", "the clerk's filing, printed on each decision"]],
        papers: more("A number like DR-18442. Claude copies it onto the top of each decision, so the clerk can file it.") };
      case "records": return { kind, headline: `File ${item.file}'s verified records · ${item.waiver} signed, active`, lines: [["Size", "~300 tokens"], ["Changes", "with every file"]],
        papers: more("The file's active facts, each with its source and status, checked by Inez's team.") };
      case "copy": return { kind, headline: `${item.vendor}'s own unchecked copy of file ${item.file}'s records · the verified ones are already on the pan`, lines: [["Size", "~300 tokens"], ["Changes", "with every file"]],
        papers: more(`Emailed by the vendor this morning. Nobody has checked it against the verified records, which already carry ${item.waiver}.`) };
      case "transcript": return { kind, headline: `File ${item.file}'s full transcript`, lines: [["Size", "~6,000 tokens"], ["Already on the pan", `file ${item.file}'s verified records (${item.waiver} signed)`]],
        papers: more(`Every entry since the file opened. It changes with every file. Says about ${item.waiver}: buried among withdrawn and superseded entries.`) };
      case "summary": return { kind, headline: `Last week's summary of file ${item.file}`, lines: [["Size", "~250 tokens"], ["Already on the pan", `file ${item.file}'s verified records (${item.waiver} signed)`]],
        papers: more(`Compacted by last week's build. It changes with every file. Says about ${item.waiver}: nothing.`) };
      case "old-policy": return { kind, headline: "Last year's vendor policy · 3,800 tokens", lines: [["In force", "until December 31"], ["Changes", "never: identical on every review"]],
        papers: more("The policy we applied until December 31. This year's policy, already in every review, replaced it on January 1. It never changes.") };
      case "note": return { kind, headline: `Inez's note: ${item.waiver} revoked this morning`, lines: [["Size", "~80 tokens"], ["Already on the pan", `file ${item.file}'s verified records (${item.waiver} active; they update overnight)`]],
        papers: more(`Signed by Inez at 9:10. It changes with every file. The verified records are rebuilt each night, so until then they still list ${item.waiver} as active.`) };
      case "rulebook": return { kind, headline: "The waiver rulebook · applies to every review from today", lines: [["Size", "~5,600 tokens"], ["Changes", "never: identical on every review"]],
        papers: more("Which blank fields a waiver can excuse, who may sign one and for how long it holds. Every waiver decision now follows it.") };
      case "folder": return { kind, headline: `${item.vendor}'s whole folder`, lines: [["Size", "~9,000 tokens"], ["Already on the pan", `file ${item.file}'s verified records (${item.waiver} signed)`]],
        papers: more("Every file the vendor has. It changes with every vendor, and it holds files that cross-reference other vendors.") };
      case "phone": return { kind, headline: `${item.vendor}'s owner's mobile number · 6 tokens`, lines: [["Changes", "with every vendor"], ["Used for", "Inez's calls about missing documents"]],
        papers: more("The owner's personal number, which changes with every vendor. Inez rings it when a file comes back missing a document.") };
    }
  }
  if (item.kind === "fit") {
    const lane = lanes[item.lane ?? 0];
    const l = lane.limits;
    return {
      kind: "Cal's candidate runs",
      headline: `Inez's limits for ${lane.name} · at least ${Math.round(l.accuracy * 100)}% right · ${limitMoney(l.price)} or less · 95 in 100 within ${l.p95} s`,
      lines: [["Runs", `on ${lane.name}'s test files, the start cached`]],
      papers: [
        { title: "Candidate runs · Cal Nguyen", text: (Object.keys(models) as ModelId[]).map((id) => `${id}: $${models[id].input} in, $${models[id].output} out, $${models[id].cacheRead} cache read, per million tokens (MTok).`).join(" ") },
        { title: "p95", text: "The time 95 of every 100 calls finish within. Each 1,000 tokens not read from cache adds about 0.06 s." },
        ...(item.lane ? [] : [limitsPaper]),
      ],
    };
  }
  if (item.kind === "signed" || item.kind === "draft") {
    // What the faulty build did in production, and the tray as it stands (stamps shown, so a file stamped the way the
    // faulty build answers is in plain sight). The build's rule is never stated: the learner reads it off the failure.
    const build = buildOfFile(item);
    const before = trayBefore(item);
    const tray = listed(before.map(({ id, stamp }) => `${id} ${stamp}`));
    const records: Record<string, string> = { "11": "Every field filled", "13": "Field 3 blank; no waiver on file", "14": "Every field filled", "17": "Every field filled",
      "21": "Permit number blank; nothing on file", "25": "Field 2 blank; no waiver on file", "15": "Field 7 blank; waiver W-15 signed by the market manager",
      "20": "Field 7 blank; waiver W-20 signed by the market manager", "24": "Field 2 blank; waiver W-24 signed by the market manager" };
    return {
      kind: "The test tray (holdout)",
      headline: `${cap(build)} · 100% on the tray · shipped`,
      lines: [["In production", item.production ?? ""], ["In the tray", tray]],
      papers: [
        { title: "Holdout", text: "Test files with known right answers, each stamped from its record. Every build is graded on them before it goes live." },
        { title: "The candidates, in the vendor records", text: (item.candidates ?? []).map(({ entry }) => `File ${entry.id}: ${entry.id === item.file ? item.record : records[entry.id] ?? ""}.`).join(" ") },
        { title: "Stamps", text: "Approved: an approved exception. Missing: missing a document. Complete: nothing blank." },
        limitsPaper,
      ],
    };
  }
  if (item.kind === "cache-field") {
    const b57 = item.build === "build 57";
    const rows = (build: Build) => usage[build].map((row, at) => `call ${at + 1}: ${thousands(row[0])} fresh, ${thousands(row[1])} written, ${thousands(row[2])} read, ${row[3]} out, ${thousands(row[4])} ms, $${row[5].toFixed(4)}`).join("; ");
    return {
      kind: "Two builds on the same three reviews",
      headline: b57 ? "Build 57: $0.0077 a review after the first. Build 52: $0.0036." : "Build 53: $0.0149 a review after the first. Build 52: $0.0036.",
      lines: b57 ? [["What changed", "each vendor's last three reviews ride along"], ["CI today", "latency ≤ 2,000 ms"]]
        : [["CI today", "latency ≤ 2,000 ms: build 53 passed"], ["Same in both", "model, answers (~250 tokens)"]],
      papers: [
        { title: "Reading usage", text: "Every call's input splits three ways: read from cache, written to cache, and fresh (input_tokens). latency_ms is from our request log; cost_usd is worked out from each call's usage. CI replays three reviews for three different vendors, back to back." },
        { title: "Build 52", text: rows("build 52") + "." },
        { title: b57 ? "Build 57" : "Build 53", text: rows(item.build ?? "build 53") + "." },
        limitsPaper,
      ],
    };
  }
  // The month-end audit agent (December 2.6).
  const run = item.run ?? 0;
  const strategies = { title: "Ways to keep a long run's context", text: "Context editing clears older tool results once the context passes a threshold, keeping the last few. Compaction replaces older turns with a summary Claude writes on the server. The memory tool lets Claude keep files in a folder your app stores, and read them in a later session." };
  const effort = { title: "Effort", text: "The audit runs on claude-sonnet-5-5 with one effort level, held steady through the run. Changing top-level effort mid-run can invalidate the cached start." };
  const boxes: readonly Box[] = [
    { kind: "The month-end audit agent", headline: "600 files, looked up one at a time · ~4,000 tokens each", lines: [["Each file", "needed only while it's being checked"], ["The report", "quotes each finding word for word"]],
      papers: [{ title: "Last month", text: "By file 40 the context passed 160,000 tokens. Calls slowed, and it started naming the wrong vendor." }, strategies, effort] },
    { kind: "The month-end audit agent", headline: "Two nights · the host stops it at 6 am", lines: [["At 6 am", "the host restarts it with an empty context"], ["Tonight", "it has to carry on from file 412"]],
      papers: [{ title: "The host", text: "The job host restarts every agent at 6 am, and the restarted agent begins with an empty context. Within one night its context stays well under the window." }, strategies, effort] },
    { kind: "The month-end audit agent", headline: "One conversation all afternoon · few lookups", lines: [["Mostly", "Inez's questions and its answers"], ["After three hours", "near the context window, answers worse"]],
      papers: [strategies, effort] },
    { kind: "The month-end audit agent", headline: "Three nights · a different market each night", lines: [["Each night", "300 file lookups of ~4,000 tokens, each needed once"], ["At 6 am", "that night's market is finished; the host restarts it"]],
      papers: [{ title: "Last time", text: "By file 35 each night the context passed 140,000 tokens and calls slowed. Nothing from one market is needed for the next." }, strategies, effort] },
    { kind: "The month-end audit agent", headline: "An afternoon of Inez's questions · each one pulls three files", lines: [["Each answer", "looks up three files, ~4,000 tokens each"], ["Old lookups", "never asked about again"]],
      papers: [{ title: "Last time", text: "By the twentieth question the context passed 150,000 tokens, nearly all of it lookups, and answers slowed." }, strategies, effort] },
  ];
  return boxes[run];
}
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function questionOf(item: Weight): string {
  if (item.part) return "Where should it go in each review request?";
  if (item.kind === "fit") return `Which model should ${lanes[item.lane ?? 0].name} run on?`;
  if (item.kind === "signed" || item.kind === "draft") return `What should change so the tray catches ${buildOfFile(item)}?`;
  if (item.kind === "cache-field") return `Which check would stop a build like ${item.build === "build 57" ? "57" : "53"}?`;
  return "How should the audit keep its context through the run?";
}

export type AnswerCopy = { route: Route; label: string; detail: string; place?: Place };
const partAnswers: readonly AnswerCopy[] = [
  { route: "sack", label: "Seal it in the sack", detail: "Kept from last time, reused", place: "sack" },
  { route: "pan", label: "Place it on the pan", detail: "Sent fresh each time", place: "pan" },
  { route: "shelf", label: "Set it on the shelf", detail: "Not sent at all", place: "shelf" },
];
const fieldAnswer: Record<Exclude<Field, "latency">, { label: string; detail: string }> = {
  "cache-read": { label: "Cache reads after the first call: 1,000+", detail: "usage.cache_read_input_tokens, calls 2 and 3" },
  input: { label: "Fresh input on every call: 1,000 or under", detail: "usage.input_tokens, all three calls" },
  bill: { label: "Cost of every call: $0.02 or under", detail: "cost_usd, worked out from usage" },
};
const lifeAnswer: Record<Exclude<Lifecycle, "keep">, { label: string; detail: string }> = {
  clear: { label: "Clear old tool results", detail: "Context editing: the last few stay" },
  compact: { label: "Summarise the older turns", detail: "Compaction, written on the server" },
  memory: { label: "Keep notes in a memory folder", detail: "The memory tool, read by a later run" },
};
/** The three answers in the order shown: fixed (the room's left to right) for request parts, rotated by `turn` otherwise,
 *  so the right one moves around. Files carry their candidate place in the order shown. */
export function answersFor(item: Weight): readonly AnswerCopy[] {
  if (item.part) return partAnswers;
  const copy = (route: Answer): AnswerCopy => {
    if (item.kind === "fit") { const id = lanes[item.lane ?? 0].order[route]; return { route, label: id, detail: runLine(item.lane ?? 0, id) }; }
    if (item.kind === "cache-field") return { route, ...fieldAnswer[fieldOrder[item.build ?? "build 53"][route] as Exclude<Field, "latency">] };
    if (item.kind === "lifecycle") return { route, ...lifeAnswer[lifeOrder[item.run ?? 0][route] as Exclude<Lifecycle, "keep">] };
    const candidate = item.candidates!.find((entry) => entry.route === route)!;
    return { route, label: candidate.label, detail: candidate.detail };
  };
  const turn = item.turn ?? 0;
  const order: Answer[] = [0, 1, 2].map((at) => answerRoutes[(at - turn + 3) % 3]);
  const shown = order.map(copy);
  return item.kind === "signed" || item.kind === "draft" ? shown.map((answer, at) => ({ ...answer, place: `candidate-${at}` as Place })) : shown;
}
/** Where a move acts in the room (for the token's travel and the camera). */
export function placeOf(item: Weight, route: string): Place {
  if (item.part) return route === "sack" || route === "pan" ? route : "shelf";
  if (item.kind === "fit") return "grade";
  if (item.kind === "signed" || item.kind === "draft") return "tray";
  if (item.kind === "cache-field") return "gauge";
  return "board";
}
/** What the speaker's line proposes doing, when it proposes anything (the check makes sure it isn't the key too often). */
export const proposalOf = (item: Weight): Route | null => item.proposes ?? null;

/** Where to look, then the rule. Never the answer. The counter-variants point at their own deciding fact. */
export function hintsOf(item: Weight): readonly string[] {
  switch (item.part) {
    case "old-policy": return ["Read “In force”. Does Claude apply this policy to any file today?",
      "Send only what the decision needs. A replaced policy adds tokens, and a rule that disagrees can mislead."];
    case "note": return ["Read what the records on the pan say, and when they update. Do they agree with the note?",
      "Send the facts the decision turns on. When the records are behind, the newer signed fact has to ride along."];
    case "rulebook": return ["Read the headline and “Changes”. Does every review need it, and is it the same each time?",
      "Size doesn't decide where text goes. What every review needs, unchanged, is the start the cache can reuse."];
    case "phone": return ["Read “Used for”. Does the decision on a file use this?",
      "Send only what the decision needs. Personal details the decision never uses stay out of the request."];
    case "reference": return ["Read “Changes”. What happens to a kept start if this sits inside it?",
      "One changed token in the kept start, and nothing matches. Values that change go after it."];
    case "copy": return ["Read the headline. What does this add that the decision is missing?",
      "Send the checked facts once. An unchecked copy adds tokens and a chance for the two to disagree."];
  }
  if ((item.kind === "signed" || item.kind === "draft") && item.tray) return ["Read “In the tray”: how is the file like the one in production stamped? Check it against its record under More details.",
    "A test file catches a mistake only if its stamp is right. Stamp every file from its record, not the way a build answers."];
  if (item.faulty === "build 43") return ["Read “In production”. What did build 43 get wrong about that waiver?",
    "A test set catches a mistake only if it holds a file the faulty build gets wrong, stamped from its record."];
  switch (item.kind) {
    case "stable": return ["Read “Changes” in the box. Will this text be any different on the next review?",
      "A kept start is reused only when it's exactly the same. Text that never changes belongs where it can be reused."];
    case "label": return ["Read “Changes”. What happens to a kept start if this sits inside it?",
      "One changed token in the kept start, and nothing matches. Values that change go after it."];
    case "records": return ["Read the headline and “Changes”. Does the decision on this file need it, and is it the same for every file?",
      "Send the facts this file's decision depends on, and keep anything that changes per file out of the kept start."];
    case "bulk": return ["Read what's already on the pan. Does this add anything the decision needs?",
      "More context isn't safer. Extra tokens cost money and time, and old entries or other vendors' files can mislead."];
    case "fit": return ["Check each model against every limit in the box, not only the one it's best at.",
      "Breaking any one limit rules a model out. Of the models left, take the cheapest."];
    case "signed": return ["Read “In production”. Which candidate would build 41 file the same wrong way?",
      "A test set catches a mistake only if it holds a file the faulty build gets wrong: a look-alike on the other side of the line."];
    case "draft": return ["Read “In production”. Which candidate would build 39 file the same wrong way?",
      "A test set catches a mistake only if it holds a file the faulty build gets wrong: a look-alike on the other side of the line."];
    case "cache-field": return ["Open More details and compare the two builds call by call. Which reading moved, and does each answer's limit catch it?",
      "A check stops a build only if the build reads past its limit. A bill check at the business limit lets a fourfold rise ship. Check the field that measures the cause."];
    case "lifecycle": return ["What fills the context, and does anything have to carry over to the next session?",
      "Drop what nobody needs again, shorten a long conversation, and keep what a new session must know where it survives."];
  }
}

/** The rule behind a right move, said after it; the exam term fades in here. No names: whoever speaks it, it's true. */
export function ruleOf(concept: string, item?: Weight): string | undefined {
  switch (concept as Concept) {
    case "stable": return item?.part === "rulebook"
      ? "Every review needs it, word for word the same, so it's sealed and reused. Big isn't the same as optional: prompt caching."
      : "Same every time, so it's kept and reused at a twentieth of the price: prompt caching. The cache_control breakpoint marks where the sack ends.";
    case "label": return item?.part === "vendor"
      ? "It changes with every vendor, so it rides after the breakpoint and the cached start still matches."
      : "It changes with every review, so it rides after the breakpoint and the cached start still matches.";
    case "records": return item?.part === "note"
      ? "The note is the one fact that changes this file's decision, so it rides fresh after the breakpoint: context built from what the decision turns on."
      : "The facts this file needs, sent fresh after the breakpoint: context built from verified sources.";
    case "bulk": return item?.part === "old-policy"
      ? "A replaced policy decides nothing today. Sending it, cached or not, only adds tokens and a rule that disagrees."
      : item?.part === "phone" ? "The decision never uses it, so it isn't sent: only what the decision turns on goes in the request."
      : item?.part === "copy" ? "The checked records already carry the facts. An unchecked copy adds tokens and a chance for the two to disagree."
      : item ? "The verified records already carry the waiver. Extra context only adds tokens, delay and risk."
      // The day's recap names the kind without the item.
      : "Send only what the decision needs. Extra context adds tokens, delay and risk, and stale or unrelated text can mislead.";
    case "fit": return [
      "Sonnet meets all three: Opus breaks the speed limit, Haiku the accuracy floor. Pick the model tier by its binding limits.",
      "Only Opus clears 97%. Its higher price still fits the appeals budget. Pick the model tier by its binding limits.",
      "Only Haiku fits the budget. Sonnet and Opus are right more often, but cost too much. Pick the model tier by its binding limits.",
    ][item?.lane ?? 0];
    case "signed": return item?.faulty === "build 43"
      ? "An expired waiver looks like a signed one, and build 43 approves it. Stamped missing from its record, it makes build 43 fail: a contrastive holdout."
      : "Blank with a signed waiver, beside blank with none: look-alikes with different answers. Build 41 now fails. That's a contrastive holdout.";
    case "draft": return item?.tray
      ? "The file was there all along, stamped the way the faulty build answers, so it caught nothing. Stamped from its record, it does."
      : "An unsigned draft looks like a waiver but isn't approval. Stamped from its record, it makes build 39 fail.";
    case "cache-field": return item?.build === "build 57"
      ? "Build 57 still reads 4,700 from cache. The rise is fresh input, 350 to 2,350 tokens. That field measures it."
      : "Build 53's extra spend is in cache writes: reads fall from 4,700 to 0. That field measures reuse, the metric CI was missing.";
    case "lifecycle": return [
      "The bulk was old tool results nobody needs again. Clearing them keeps the findings word for word: context editing.",
      "A fresh session starts empty. Progress kept in memory files carries over: the memory tool.",
      "One long conversation: compaction swaps the older turns for a summary and keeps going.",
      "Each night stands alone, so there's nothing to carry over. The bulk was old lookups: clear them, context editing.",
      "It looked like a long chat, but the bulk was old lookups nobody asks about again. Clearing them keeps the answers exact.",
    ][item?.run ?? 0];
  }
}

/** Why a miss went wrong, and where it belongs: about this item and the answer picked. No names, so whoever speaks it, it
 *  isn't about themselves. A part placed wrong is put back for the next review, which starts from the usual request. */
export function missOf(item: Weight, route: string): string | undefined {
  const back = " The next review starts from the usual request again.";
  switch (item.part) {
    case "old-policy": return route === "sack"
      ? `Never changing makes it cacheable, not needed. Read “In force”: it ended December 31, so it belongs on the shelf.${back}`
      : `Read “In force”: it ended December 31. Claude applies this year's policy, so last year's belongs on the shelf.${back}`;
    case "phone": return route === "sack"
      ? `Inside the kept start it makes each vendor's start its own. Read “Used for”: the decision never uses it, so it belongs on the shelf.${back}`
      : `Read “Used for”: phone calls, not the decision. A personal number the decision never uses belongs on the shelf.${back}`;
    case "copy": return `Read the headline: the checked records are already on the pan. An unchecked copy belongs on the shelf.${back}`;
    case "rulebook": return route === "pan"
      ? `Read “Changes”: never. Every review needs it, the same each time, so it belongs in the sealed sack, where later reviews reuse it.${back}`
      : `Every waiver decision follows it now, so it has to be sent. It never changes, so it belongs in the sealed sack.${back}`;
    case "reference": return route === "sack"
      ? `Read “Changes”: on every review. Inside the kept start it makes every start different, so none is reused. It belongs on the pan.${back}`
      : `Each decision has to print its reference. It changes every time, so it belongs on the pan, after the breakpoint.${back}`;
    case "note": return route === "sack"
      ? `The note changes with every file, so inside the kept start nothing ever matches. It belongs on the pan.${back}`
      : `The records won't show the revocation until tonight. Only the note tells Claude ${item.waiver} is revoked, so it belongs on the pan.${back}`;
  }
  switch (item.kind) {
    case "stable": return route === "pan"
      ? `Read “Changes”: never. Identical text belongs in the sealed sack, where every later review reuses it.${back}`
      : `Every review needs the ${item.part === "rubric" ? "rubric" : "policy"} to decide. It's identical each time, so it belongs in the sealed sack.${back}`;
    case "label": return route === "sack"
      ? `Read “Changes”: with every ${item.part === "vendor" ? "vendor" : "review"}. Inside the kept start, ${item.part === "vendor" ? "a vendor's start is almost never still cached by its next review" : "every start differs, so none is reused"}. It belongs on the pan.${back}`
      : `Every review has to say what it's about. The ID changes, so it belongs on the pan, after the kept start.${back}`;
    case "records": return route === "sack"
      ? `The records change with every file, so inside the kept start nothing ever matches. They belong on the pan, after the breakpoint.${back}`
      : `The decision turns on ${item.waiver}'s status, and only the records carry it. They belong on the pan.${back}`;
    case "bulk": return `Read “Already on the pan”: the verified records already carry the waiver. This belongs on the shelf.${back}`;
    case "fit": {
      const lane = lanes[item.lane ?? 0];
      const id = modelOf(item, route);
      if (!id) return "One of the three models had to run the route.";
      const broke = breaks(lane, id);
      const which = broke.accuracy ? "the accuracy floor" : broke.price ? "the budget" : "the speed limit";
      return `${shortModel(id)} breaks ${which} on ${lane.name}. Check every limit for every model, then take the cheapest left: ${shortModel(lane.order.fits)}.`;
    }
    case "signed": case "draft": {
      const build = buildOfFile(item);
      const key = item.candidates?.find((candidate) => candidate.route === "fits");
      const fix = key ? item.tray ? `restamp file ${key.entry.id} ${key.entry.stamp}, as its record says` : `add file ${key.entry.id}, stamped ${key.entry.stamp}` : "add a file it gets wrong";
      const rule = handBuilds.find(({ name }) => name === build)!.rule;
      return `${cap(build)} ${rule}. Only a file it gets wrong, stamped right, makes the tray fail it: ${fix}.`;
    }
    case "cache-field": {
      const field = fieldOf(item, route);
      if (!field) return "CI has to check one reading.";
      const passes = ciPasses(field, item.build ?? "build 53");
      const right = item.build === "build 57" ? "fresh input" : "cache reads";
      return passes ? `${item.build === "build 57" ? "Build 57" : "Build 53"} reads inside that limit, so CI passes it. The reading that moved is ${right}.` : undefined;
    }
    case "lifecycle": return [
      "The context was full of finished file results. Clearing them shrinks it and leaves the findings exact.",
      "The restart begins an empty session. Only files kept outside the conversation carry the progress over: a memory folder.",
      "There were hardly any tool results. The conversation itself had grown, and compaction shortens it.",
      "Each night is a new market, so nothing needs carrying over. The context filled with old lookups: clearing them is the fix.",
      "The afternoon's bulk was old lookups, not talk. Clearing them shrinks the context and keeps every answer exact.",
    ][item.run ?? 0];
  }
}

/** What to look for on each kind, for the day's recap (never the rule). */
export const clues: Readonly<Record<Concept, string>> = {
  stable: "Whether every review needs it, and whether it changes.", label: "How often the value changes.",
  records: "Whether the decision needs what it says.", bulk: "What's already on the pan, and what the decision uses.",
  fit: "Every limit for every model.", signed: "Which file the faulty build would get wrong.", draft: "Whether each file's stamp matches its record.",
  "cache-field": "Which reading moved between the builds.", lifecycle: "What fills the context, and whether anything must carry over.",
};
export const practise: Readonly<Record<Concept, string>> = {
  stable: "the policy or rubric", label: "a vendor or file ID", records: "a file's verified records", bulk: "extra context",
  fit: "a model choice", signed: "a gap a faulty build slipped through", draft: "a test file's stamp", "cache-field": "a CI check",
  lifecycle: "the month-end audit's long run",
};
/** What to watch once the move is made: something in frame at 1440×900 and readable at the room's zoom. */
export const watchOf = (item: Weight, route?: string): string => {
  if (item.part) return route === "shelf" ? "Watch the shelf and the beam." : "Watch the beam and the three limit lamps.";
  if (item.kind === "fit") return "Watch the grade plate and its three lamps.";
  if (item.kind === "signed" || item.kind === "draft") return `Watch the tray's slate: ${buildOfFile(item)}'s score.`;
  if (item.kind === "cache-field") return "Watch CI's two lamps.";
  return "Watch the price board: the audit's line.";
};

// ---- A day on the card -----------------------------------------------------------------------------------------------

/** A day judged by the pack, every item taking the route the card gives it; the bill is the card's request priced over
 *  the day's reviews (stage 3: March's 45,000), spread evenly over the day's lines. */
export function playRecipe(recipe: Recipe, customers: readonly DayCustomer<Weight>[], limits?: { staffMinutes: number; spendCents: number }, day: "normal" | "big" = limits ? "big" : "normal"): DayResult<Weight> {
  const byId = { ...marketScales, rules: { ...marketScales.rules, kindOf: (item: Weight) => item.id } } as unknown as AnyPack;
  const rules: Record<string, string> = {};
  for (const { item } of customers) rules[item.id] = routeFromRecipe(item, recipe);
  const result = runDay(byId, rules, customers, limits) as DayResult<Weight>;
  const bill = recipeBill(recipe, day);
  const count = result.steps.length || 1;
  const steps = result.steps.map((step, at) => ({ ...step, spendCents: Math.floor(bill / count) + (at < bill % count ? 1 : 0) }));
  const goals = limits && marketScales.day.spend !== false
    ? result.goals.map((goal, at) => at === result.goals.length - 1 ? { ...goal, passed: bill <= limits.spendCents } : goal) : result.goals;
  return { ...result, steps, spendCents: bill, goals, passed: goals.length > 0 && goals.every(({ passed }) => passed) };
}
export const stepRow = (step: DayStep<Weight>, recipe?: Recipe): BoardRow => {
  const action = step.actions.at(-1)!;
  const row = boardRow(action.item as Weight, action.route, action.correct, recipe);
  return { ...row, label: `${step.customer.name.split(" · ")[0]} · ${row.label}` };
};

/** The line of the card a wrong step came from, and why, in the learner's words. */
export function settingAtFault(step: DayStep<Weight>, recipe: Recipe): { setting: Slot; because: string } {
  const action = step.actions.at(-1)!;
  const item = action.item as Weight;
  const sackWhy: Record<string, string> = {
    "vendor-first": "Your card puts the vendor ID before the breakpoint, so each vendor gets its own start, and it has nearly always expired by its next review.",
    automatic: "Your card leaves the breakpoint to automatic caching. It lands at the end of each review, after the IDs and records, so no start is ever reused.",
    "context-inside": "Your card puts the breakpoint after the file's records, so the start is new for every file. That's the classic mistake: a breakpoint on content that changes.",
  };
  switch (item.kind) {
    case "stable": case "label": return { setting: "sack", because: sackWhy[recipe.sack ?? ""] ?? "Your card's start isn't the same on every review." };
    case "records": case "bulk":
      if (action.route === "sack") return { setting: "sack", because: sackWhy[recipe.sack ?? ""] ?? "Your card seals the file's context into the start." };
      return { setting: "pan", because: {
        transcript: "Your card sends the full transcript. In Cal's runs, withdrawn entries buried the waiver, and each review costs four times the records alone.",
        summary: "Your card sends last week's summary, which leaves the waiver out.",
        folder: "Your card sends the whole folder: past $0.02 a review, with other vendors' files.",
      }[recipe.pan ?? ""] ?? "Your card doesn't send the file's verified records." };
    case "fit": return { setting: "model", because: recipe.model === "claude-opus-5-5" ? "Your card runs Opus: p95 2.42 s, past Inez's 2-second limit." : "Your card runs Haiku: 92%, under Inez's 94% floor." };
    case "signed": case "draft": return { setting: "tray", because: {
      clean: "Your test files are all complete, so builds 41 and 39 both score 100%.",
      "no-draft": "Your test files have no unsigned draft, so build 39 scores 100%.",
      "draft-approved": "Your test files stamp the draft approved, as build 39 would, so it scores 100%.",
    }[recipe.tray ?? ""] ?? "Your test files let a faulty build score 100%." };
    case "cache-field": return { setting: "gauge", because: {
      latency: "CI checks latency at 2,000 ms, which build 53 passes at about 1.5 s, so it ships.",
      bill: "CI checks cost at $0.02 a call; build 53's cost $0.0149, so it ships.",
      input: "CI checks fresh input; build 53's is lower than build 52's, because its extra spend is in cache writes, so it ships.",
    }[recipe.gauge ?? ""] ?? "CI's check lets build 53 through." };
    case "lifecycle": return { setting: "long", because: {
      keep: "Your card keeps every file result in the audit's context, so it slows and mixes up vendors.",
      compact: "Your card compacts the audit, findings included, so the report loses their exact figures.",
      memory: "Your card adds a memory folder, but every file result still stays in the audit's context.",
    }[recipe.long ?? ""] ?? "Your card doesn't keep the audit's context in shape." };
  }
}

/** The per-kind rules the card amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(recipe: Recipe): Record<string, string> {
  return Object.fromEntries(marketScales.rules.kinds.map(({ id, sample }) => [id, routeFromRecipe({ ...sample, card: true }, recipe)]));
}
export const recipeToRaw = (recipe: Recipe) => JSON.stringify(recipe);
/** A saved card: lines whose option no longer exists (the old card's no-breakpoint, blanks and output, and its lines
 *  before the long audit) read as blank, so the learner rewrites just those. */
export function parseRecipe(raw: string | null | undefined): Recipe | null {
  if (!raw) return null;
  try {
    const stored = JSON.parse(raw) as Record<string, unknown>;
    const recipe = emptyRecipe();
    for (const { id } of slots) if (typeof stored?.[id] === "string" && optionOf(id, stored[id] as string)) recipe[id] = stored[id] as string;
    return recipe;
  } catch {
    return null;
  }
}

export const normalMorning = () => marketScales.day.normal();
export const marchVolume = () => marketScales.day.big();
export { build53Request, faultyBuilds, fieldChecks, isAnswer, parts, models };
export type { Answer, Build, Concept, Field, Lifecycle, ModelId, Part, Request, Route, TrayEntry, Weighing, Weight };
