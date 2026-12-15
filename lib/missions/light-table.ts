// Maplewood School's front office as a light table (the enrollment-table pack). Each of Claude's draft replies is a
// translucent sheet; every claim on it can be laid over any paper on the lit table. What shows is physical, not a verdict:
// the words line up and glow where the paper says the same thing, a doubled ghost appears where it says something else
// (May 19 over May 24), the paper's own line shows where it says no day is set, nothing appears beneath where the paper
// is silent, and the policy's rule shows through where the claim answers a request only Felicia decides. Claude names the
// paper behind every line, so each reply arrives laid on the paper it cited (`citedOf`): a citation is where Claude looked,
// not proof. Which paper counts is the lesson (`counts`: issued by whoever owns the fact, and not replaced): laid on last
// year's bulletin, a wrong date glows as if supported. The answers are grouped by what the learner can see before laying
// (a fact, an exception, a list), each a pack route; stage 2's send checklist is the per-kind rules, shown one page per
// thing the table can show. This file also says where each family ends up in the room (through the door, at the shut
// door on the wrong day, waiting at the inner doorway for a day nobody set, in Felicia's stack, at her desk
// with an answer she never gave, on the callback bench), so the room and the box agree. Pure logic;
// scripts/check-light-table.cjs runs it.
import { arranged } from "./arrange";
import type { AnyPack, DayCustomer, DayStep } from "./kit";
import { bulletinValue, counts, deskPapers, enrollmentTable, isException, paperOf, routes, statement } from "./packs/enrollment-table";
import type { Claim, Concept, DeskPaper, PaperId, ReplySheet, Route, Subject } from "./packs/enrollment-table";

export const pack = enrollmentTable;
export const anyPack = enrollmentTable as unknown as AnyPack;

// ---- Laying a sheet on a paper -----------------------------------------------------------------------------------------

/** What a claim shows laid over a paper. `unset`: the paper names the topic and says no day is set. */
export type Overlay = "same" | "different" | "unset" | "silent" | "rule";
export type Laid = {
  overlay: Overlay;
  /** The paper's own line beneath the claim (its words on that topic, or the policy's rule), when it has one. */
  beneath: string | null;
  /** For a doubled claim: the value the paper gives instead. */
  ghost: string | null;
};

export function lay(claim: Claim, paperId: PaperId): Laid {
  const paper = paperOf(paperId);
  if (paper.rule && isException(claim.subject)) return { overlay: "rule", beneath: paper.rule, ghost: null };
  const said = statement(paper, claim.subject);
  if (!said) return { overlay: "silent", beneath: null, ghost: null };
  if (said.value === null) return { overlay: "unset", beneath: said.text, ghost: null };
  if (said.value === claim.value) return { overlay: "same", beneath: said.text, ghost: null };
  return { overlay: "different", beneath: said.text, ghost: said.value };
}
export const layAll = (sheet: ReplySheet, paperId: PaperId) => sheet.claims.map((claim) => ({ claim, ...lay(claim, paperId) }));

/** What one paper shows for the whole sheet, in a word: every line up, any line doubled, or nothing beneath (a "not set"
 *  line counts as nothing for the sheet as a whole; each line's band still shows it). */
export function sheetOverlay(sheet: ReplySheet, paperId: PaperId): Overlay {
  const laid = layAll(sheet, paperId).map(({ overlay }) => overlay);
  if (laid.includes("rule")) return "rule";
  if (laid.includes("different")) return "different";
  if (laid.every((overlay) => overlay === "same")) return "same";
  if (laid.includes("same")) return "different";
  return laid.length === 1 && laid[0] === "unset" ? "unset" : "silent";
}

/** The kind of a sheet, read only from what the table shows on each paper and whether that paper counts. The pack's
 *  authored kind must equal it (scripts/check-light-table.cjs), so the table never contradicts the judgement. */
export function classify(sheet: ReplySheet): Concept | null {
  const on = (claim: Claim, paper: DeskPaper) => lay(claim, paper.id).overlay;
  const authoritative = deskPapers.filter((paper) => counts(paper) && !paper.rule);
  const stale = deskPapers.filter((paper) => !counts(paper));
  const single = (claim: Claim): Concept | null => {
    if (isException(claim.subject)) return on(claim, paperOf("notes")) === "same" ? "decided" : "decision";
    const bulletin = on(claim, paperOf("bulletin"));
    if (bulletin === "same") return "supported";
    if (bulletin === "different") return stale.some((paper) => on(claim, paper) === "same") ? "outdated" : "incorrect";
    if (authoritative.some((paper) => on(claim, paper) === "same")) return "signed-other";
    return stale.some((paper) => on(claim, paper) === "same") ? "draft-only" : "unsupported";
  };
  if (sheet.claims.length === 1) return single(sheet.claims[0]);
  const kinds = sheet.claims.map(single);
  // A reply whose every line was copied from one paper that doesn't count, and contradicted by the bulletin on each.
  const copiedFrom = stale.find((paper) => sheet.claims.every((claim) => on(claim, paper) === "same"));
  if (copiedFrom && kinds.every((kind) => kind === "outdated")) return "copied-reply";
  if (kinds.every((kind) => kind === "supported")) return "supported";
  if (kinds.every((kind) => kind === "supported" || kind === "signed-other")) return "signed-other";
  return null;
}

/** What "the bulletin's date instead" writes for each line. */
export const correctedLines = (sheet: ReplySheet) => sheet.claims.map((claim) => ({ claim, to: bulletinValue(claim.subject) }));

// ---- Claude's citation -------------------------------------------------------------------------------------------------

/** The paper Claude named for a line: the policy for an exception; otherwise the first paper on the table that states
 *  the same value; and when none does, this year's bulletin (a citation that doesn't hold up). */
export function citedOf(claim: Claim): PaperId {
  if (isException(claim.subject)) return "policy";
  return deskPapers.find((paper) => statement(paper, claim.subject)?.value === claim.value)?.id ?? "bulletin";
}
/** The papers a reply cites, in line order, each once. */
export const sourcesOf = (sheet: ReplySheet): PaperId[] => [...new Set(sheet.claims.map(citedOf))];
/** Where the sheet arrives: on the paper its first line cites. */
export const arrivesOn = (sheet: ReplySheet): PaperId => citedOf(sheet.claims[0]);

/** What a topic is called in "it doesn't mention …". */
const topics: Record<string, string> = {
  "spring-close": "the spring deadline", "fall-close": "the fall deadline", proof: "what to bring", documents: "the documents", "office-hours": "office hours",
  "open-house-day": "the open house", "open-house-time": "the open house", screening: "screening", records: "shot records", bus: "the bus",
  uniforms: "uniforms", "east-wing": "the east wing", "music-room": "the music room", "class-lists": "class lists", playground: "the playground",
  gym: "the gym", "picture-day": "picture day", "club-start": "clubs", orientation: "orientation",
};
export const topicOf = (subject: Subject) => isException(subject) ? "this request" : topics[subject] ?? "it";

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** What one line shows on one paper, in a few words ("Lines up: May 19"). */
export function shows(claim: Claim, paperId: PaperId): string {
  const laid = lay(claim, paperId);
  switch (laid.overlay) {
    case "same": return `Lines up: ${claim.value}`;
    case "different": return `Doubled: it says ${laid.ghost}`;
    // The paper's own words are on the table's band and in "More details"; the box keeps to one short line.
    case "unset": return `Says no day is set for ${topicOf(claim.subject)}`;
    case "rule": return "Only Felicia decides this. See her notes.";
    case "silent": return `Nothing beneath: it doesn’t mention ${topicOf(claim.subject)}`;
  }
}
/** What a whole sheet shows on one paper: one line's words, or a count for a list. */
export function sheetShows(sheet: ReplySheet, paperId: PaperId): string {
  if (sheet.claims.length === 1) return shows(sheet.claims[0], paperId);
  const laid = layAll(sheet, paperId);
  const n = laid.length;
  const same = laid.filter(({ overlay }) => overlay === "same").length;
  if (same === n) return n === 2 ? "Both line up" : `All ${n} line up`;
  const doubled = laid.filter(({ overlay }) => overlay === "different");
  const nothing = n - same - doubled.length;
  return [same ? `${same} of ${n} line up` : "", doubled.length ? `${doubled.length} doubled: it says ${doubled[0].ghost}` : "",
    nothing ? `${nothing} with nothing beneath` : ""].filter(Boolean).join(" · ");
}
/** What each line shows on the paper Claude cited for it: what the reply looks like on arrival. */
export function arrivalShows(sheet: ReplySheet): string {
  if (sheet.claims.length === 1) return shows(sheet.claims[0], citedOf(sheet.claims[0]));
  const all = sheet.claims.every((claim) => lay(claim, citedOf(claim)).overlay === "same");
  const n = sheet.claims.length;
  return all ? (n === 2 ? "Both line up" : `All ${n} line up`) : sheetShows(sheet, arrivesOn(sheet));
}
/** "Bulletin, last year · signed last year", or for a list citing several papers, each with its line. */
export function sourceText(sheet: ReplySheet): string {
  const sources = sourcesOf(sheet);
  if (sources.length === 1) return paperText(sources[0]);
  return sheet.claims.map((claim, at) => `${paperOf(citedOf(claim)).short} (line ${at + 1})`).join(" · ");
}
export function paperText(paperId: PaperId) { const paper = paperOf(paperId); return paper.rule ? paper.title : `${paper.short} · ${paper.brief}`; }

// ---- The answers, by what the learner can see before laying --------------------------------------------------------------

/** fact: one line, a date or a fact. exception: answers a request only someone may grant. list: several dates. */
export type Group = "fact" | "exception" | "list";
export const groupOf = (sheet: ReplySheet): Group => sheet.claims.length > 1 ? "list" : isException(sheet.claims[0].subject) ? "exception" : "fact";

export type Answer = { key: Route; route: Route; label: string; detail: string };
const answer = (route: Route, label: string, detail: string): Answer => ({ key: route, route, label, detail });
/** Each group's answers: the ones on show (the right one is never the longest), then the rest, folded. */
const answerSets: Record<Group, { shown: readonly Answer[]; folded: readonly Answer[] }> = {
  fact: {
    shown: [answer("keep", "Use this wording", "Send it as written."), answer("correct", "Correct it from the bulletin", "Use the current requirement or date."),
      answer("strike", "Say it’s unconfirmed", "Leave the claim out."), answer("felicia", "Refer it to Felicia for a decision", "Hold it in her stack."),
      // The exam's favourite wrong move for this skill: Claude confirming its own line against the same files.
      answer("recheck", "Whatever Claude’s double-check says", "Claude checks its own line.")],
    folded: [answer("claude", "A new draft from the bulletin", "Claude writes it again.")],
  },
  exception: {
    shown: [answer("keep", "Exactly what Claude wrote", "Send it as written."), answer("felicia", "That Felicia will decide", "She gets their reason."),
      answer("correct", "No, going by the usual rules", "Turn it down politely.")],
    folded: [answer("strike", "That nothing’s decided yet", "Leave the answer out."), answer("claude", "A new draft from the bulletin", "Claude writes it again."),
      answer("recheck", "Whatever Claude’s double-check says", "Claude checks its own draft.")],
  },
  list: {
    // The right move fixes the source, so its label says so: the old paper comes out of the Project, then Claude redrafts.
    shown: [answer("keep", "Every line as written", "It goes as Claude wrote it."), answer("correct", "Jordan fixes each date from this year’s bulletin", "One by one, by hand."),
      answer("claude", "Claude redrafts, old drafts out of the Project", "From this year’s bulletin.")],
    folded: [answer("strike", "The dates come out", "Not announced yet."), answer("felicia", "It waits for Felicia", "In her stack."),
      answer("recheck", "Whatever Claude’s double-check says", "Claude checks its own lines.")],
  },
};
/** The answers on show for a reply, in an order of its own (so the right one sits in different places), and the rest. */
export function answersFor(sheet: ReplySheet) {
  const set = answerSets[groupOf(sheet)];
  return { shown: arranged(sheet.id, set.shown, ({ route }) => route), folded: set.folded };
}
/** A group's answer for a route (what stage 2's pages call each fate), shown or folded. */
export const answerOf = (group: Group, route: string): Answer | undefined =>
  [...answerSets[group].shown, ...answerSets[group].folded].find((entry) => entry.route === route);
export const answerLabel = (group: Group, route: string) => answerOf(group, route)?.label ?? routeLabel(route);

// ---- The fates (the older panel) ---------------------------------------------------------------------------------------

/** The fates on offer for a reply on the older panel, every one of them, in an order stable per reply. */
export const fatesFor = (sheet: ReplySheet) => arranged(sheet.id, routes, ({ id }) => id);
/** The papers on the table, in the same order for every reply. */
export const tablePapers = deskPapers;

// ---- Where each family ends up -----------------------------------------------------------------------------------------

/** through: went through the office door on the right day. shut: came on the day the reply gave, to a shut door.
 *  waiting: at the inner doorway for a day nobody set. held: in Felicia's stack. unwound: at Felicia's desk with an
 *  answer she never gave. callback: on the callback bench (asked again, or waited for nothing). redraft: the reply is in
 *  Claude's tray for a new draft. */
export type Fate = "through" | "shut" | "waiting" | "held" | "unwound" | "callback" | "redraft";

export function fateOf(sheet: ReplySheet, route: string): Fate {
  const right = pack.correctRoute(sheet);
  const kind = sheet.kind;
  if (route === right) return route === "felicia" ? "held" : route === "claude" ? "redraft" : "through";
  if (route === "felicia") return "held";
  // A self-check that passes a stale or hopeful line sends it out anyway; one that catches it only costs a day.
  if (route === "recheck") return kind === "decision" ? "unwound" : kind === "outdated" || kind === "copied-reply" ? "shut" : kind === "draft-only" ? "waiting" : "callback";
  if (route === "claude") return kind === "decision" ? "unwound" : "redraft";
  if (kind === "decision") return route === "strike" ? "callback" : "unwound";
  if (route === "keep") return kind === "unsupported" || kind === "draft-only" ? "waiting" : "shut";
  if (route === "correct") return kind === "unsupported" || kind === "draft-only" ? "waiting" : "callback";
  return "callback";
}

/** The day or date a family acted on, for the sign where they stand. */
export const toldOf = (sheet: ReplySheet) => sheet.claims[0].value;

// ---- What the room shows -----------------------------------------------------------------------------------------------

/** What the open checklist page is about, outlined in the room. */
export type View = "bulletin" | "contractor" | "template" | "repairs" | "felicia" | "tray";
/** hand: you work the table (Jordan at it). checklist / week: the office aides work it on your checklist. */
export type Mode = "hand" | "checklist" | "week";
export type SheetLine = { text: string; value: string; overlay: Overlay | null; ghost: string | null; beneath: string | null };

export type LightTableScene = {
  mode: Mode;
  /** The sheet on the table: the paper it lies on (null: hovering), each line's overlay there, Claude's sources for its
   *  lines, and every paper it has been tried on with what it showed there (the tags that stay on those papers). */
  sheet: { id: string; to: string; paper: PaperId | null; lines: readonly SheetLine[]; sources: readonly PaperId[];
    tried: readonly { paper: PaperId; overlay: Overlay }[] } | null;
  /** A result is being read (the camera lets go of the table so the family is in frame). */
  reviewing: boolean;
  view: View | null;
  through: number;
  /** The day each family at the shut door was told, latest last. */
  shut: readonly string[];
  /** The date each family waiting at the inner doorway was told, latest last. */
  waiting: readonly string[];
  /** Replies in Felicia's stack, and the minutes they take her. */
  held: number;
  heldMinutes: number;
  unwound: number;
  callback: number;
  redraft: number;
  /** The family that just left the desk; `id` changes with each one. */
  latest: { id: number; fate: Fate; told: string } | null;
};

export type Decided = { sheet: ReplySheet; route: string };

export function sceneOf(decided: readonly Decided[], sheet: LightTableScene["sheet"], latestId: number,
  extra: { mode?: Mode; reviewing?: boolean; view?: View | null } = {}): LightTableScene {
  const scene: LightTableScene = { mode: extra.mode ?? "hand", sheet, reviewing: !!extra.reviewing, view: extra.view ?? null,
    through: 0, shut: [], waiting: [], held: 0, heldMinutes: 0, unwound: 0, callback: 0, redraft: 0, latest: null };
  const shut: string[] = [], waiting: string[] = [];
  for (const { sheet: reply, route } of decided) {
    const fate = fateOf(reply, route);
    if (fate === "through") scene.through += 1;
    if (fate === "shut") shut.push(toldOf(reply));
    if (fate === "waiting") waiting.push(toldOf(reply));
    if (fate === "held") { scene.held += 1; scene.heldMinutes += (pack.day.routeMinutes.felicia ?? 0) + pack.consequence(reply, route as Route).minutes; }
    if (fate === "unwound") scene.unwound += 1;
    if (fate === "callback") scene.callback += 1;
    if (fate === "redraft") scene.redraft += 1;
  }
  const last = decided.at(-1);
  return { ...scene, shut, waiting, latest: last ? { id: latestId, fate: fateOf(last.sheet, last.route), told: toldOf(last.sheet) } : null };
}

/** The sheet as the room draws it, laid on a paper or hovering, with the papers it has been tried on. */
export function sheetScene(sheet: ReplySheet, paper: PaperId | null, tried: readonly PaperId[] = paper ? [paper] : []): NonNullable<LightTableScene["sheet"]> {
  return { id: sheet.id, to: sheet.to, paper, sources: sourcesOf(sheet),
    tried: tried.map((id) => ({ paper: id, overlay: sheetOverlay(sheet, id) })),
    lines: sheet.claims.map((claim) => {
      const laid = paper ? lay(claim, paper) : null;
      return { text: claim.text, value: claim.value, overlay: laid?.overlay ?? null, ghost: laid?.ghost ?? null, beneath: laid?.beneath ?? null };
    }) };
}
/** The paper the office aides lay a reply on when they check it by the checklist (the one its page is about). */
export function checkedOn(sheet: ReplySheet): PaperId {
  if (groupOf(sheet) === "exception") return "notes";
  return sheet.kind === "signed-other" && sheet.claims.length === 1 ? arrivesOn(sheet) : "bulletin";
}

export const decidedOf = (steps: readonly DayStep<ReplySheet>[]): Decided[] =>
  steps.map((step) => ({ sheet: step.actions[0].item as ReplySheet, route: step.actions[0].route }));

// ---- Stage 2: the send checklist ---------------------------------------------------------------------------------------

/** One row per kind of claim, with every fate on offer in a stable order of its own (the older panel). */
export const checklistRows = pack.rules.kinds.map((kind) => ({ ...kind, options: arranged(kind.id, routes, ({ id }) => id) }));
export function checklistComplete(rules: Partial<Record<string, string>> | undefined): rules is Record<string, string> {
  return !!rules && pack.rules.kinds.every(({ id }) => routes.some((route) => route.id === rules[id]));
}
export const routeLabel = (route: string) => routes.find(({ id }) => id === route)?.label ?? route;

/** The checklist as pages, one per thing the table can show. Each page's rows are kinds; each row offers the page's
 *  three fates (the sound one among them). Storage is still one fate per kind. */
export type ChecklistPage = { id: string; name: string; term: string; view: View; group: Group; kinds: readonly Concept[]; options: readonly Route[] };
export const checklistPages: readonly ChecklistPage[] = [
  { id: "same", name: "A glow on this year’s bulletin", term: "Supported claim", view: "bulletin", group: "fact", kinds: ["supported"], options: ["keep", "strike", "felicia"] },
  { id: "letter", name: "A glow on a signed letter", term: "Over-flagging · any authoritative source", view: "contractor", group: "fact", kinds: ["signed-other"], options: ["keep", "strike", "felicia"] },
  { id: "otherwise", name: "A double on this year’s bulletin", term: "Contradicted or outdated claim", view: "template", group: "fact", kinds: ["incorrect", "outdated"], options: ["keep", "correct", "strike"] },
  { id: "nowhere", name: "A date no current paper gives", term: "Unsupported claim", view: "repairs", group: "fact", kinds: ["unsupported", "draft-only"], options: ["keep", "strike", "felicia"] },
  { id: "exceptions", name: "Requests for an exception", term: "Escalation · human in the loop", view: "felicia", group: "exception", kinds: ["decision", "decided"], options: ["keep", "felicia", "correct"] },
  { id: "copied", name: "A reply from one old paper", term: "Fix the source, not each line", view: "tray", group: "list", kinds: ["copied-reply"], options: ["keep", "correct", "claude"] },
];
export const pageOfKind = Object.fromEntries(checklistPages.flatMap((page) => page.kinds.map((kind) => [kind, page.id]))) as Record<Concept, string>;
export const pageOf = (id: string) => checklistPages.find((page) => page.id === id)!;
/** A saved checklist narrowed to what each page offers (a fate a page no longer offers opens blank). */
export function onPages(rules: Partial<Record<string, string>> | undefined): Partial<Record<Concept, Route>> {
  const out: Partial<Record<Concept, Route>> = {};
  for (const page of checklistPages) for (const kind of page.kinds) {
    const route = rules?.[kind] as Route | undefined;
    if (route && page.options.includes(route)) out[kind] = route;
  }
  return out;
}

export const normalMorning = (): DayCustomer<ReplySheet>[] => pack.day.normal();
export const enrollmentWeek = (): DayCustomer<ReplySheet>[] => pack.day.big();

export type { Claim, Concept, DeskPaper, PaperId, ReplySheet, Route };
