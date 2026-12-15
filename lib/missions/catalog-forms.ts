// Central Library's catalog research and connector lab: the logic behind the desk (components/forms-desk.tsx) and the
// room (lib/scene/forms-room.ts). Judgements come from the catalog-forms pack; research/mission-briefs/catalog-forms.md is
// the design. Pure logic; scripts/check-forms.cjs runs it.
//   By hand: one person says what is about to happen, the box holds the evidence (a helper's last word and its calls, when
//     something is needed and what differs between uses, what a librarian typed, what Reese is adding to the review), and
//     one question per look has three direct answers from that look's routes, worded two ways and in an order of their own
//     per seed. The right one is the longest on about a third of the seeds, the shortest on about a third.
//   The spec: nine settings, one per page, opening on last quarter's: what a helper hands over, what its status can say,
//     how the catalog server lists the policy, the search and the letters, the search's form, and the review Skill's
//     description, body and who may start it. A day plays on it; each wrong piece names the setting that caused it.
import { catalogForms, isCatalog, isReport, isReview, pagesOf, people, decidingKind, packetBudget, papersFor, pitchOf, pitchWho, tokenText } from "./packs/catalog-forms";
import type { Concept, Desk, FormItem, Route, Twist } from "./packs/catalog-forms";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep, Outcome } from "./kit";

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// ---- By hand: the question, the evidence and the answers --------------------------------------------------------------

export type Look = "found" | "report" | "catalog" | "procedure" | "update" | "rule";
/** Which box and question an item gets: kinds that look alike share one. */
export function lookOf(item: FormItem): Look {
  if (item.kind === "finding" || item.kind === "uncited") return "found";
  if (isReport(item)) return "report";
  if (isCatalog(item)) return "catalog";
  return item.kind === "update" ? "update" : item.kind === "standing" ? "rule" : "procedure";
}

export const speakerOf = (item: FormItem) => isCatalog(item) ? people.ben : people.reese;
export const sayOf = (item: FormItem) => item.line;

export function questionOf(item: FormItem): string {
  switch (lookOf(item)) {
    case "found": return `What should ${item.worker} hand the editor?`;
    case "report": return `What should the report say about the ${item.collection}?`;
    case "catalog": return `How should the catalog server offer ${item.subject}?`;
    case "procedure": return item.twist === "weeding" ? "How should the weeding steps reach the desk's Claude?" : "How should the review reach this desk's Claude?";
    case "update": return "Where should collection-review keep this line from now on?";
    case "rule": return "Where should collection-review keep this?";
  }
}

export type Evidence = { kind: string; headline: string; raw?: boolean; lines: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[] };
const down503 = "503 means the archive was down for a while; it says nothing about what the collection holds.";

export function evidenceOf(item: FormItem): Evidence {
  const papers = papersFor(item).map(({ title, text }) => ({ title, text }));
  const tokens = item.logTokens ?? 0;
  const log = `Its log: ${tokenText(tokens)} tokens (about ${pagesOf(tokens)} pages).`;
  switch (lookOf(item)) {
    case "found": {
      const more = [item.accession ? `Record number (accession): ${item.accession}.` : "", `Finished ${item.finished}.`, log, item.calls?.includes("503") ? down503 : ""].filter(Boolean).join(" ");
      return { kind: `${item.worker}'s last word`, headline: `“Found it: ${item.claim}.”`,
        lines: [["Where it's written", item.source ?? "no record named"], ["Its searches", item.calls ?? ""]], papers: [{ title: `About ${item.worker}`, text: more }, ...papers] };
    }
    case "report": {
      const extra = item.calls?.includes("503") ? ` ${down503}` : item.twist === "partial" ? " A timed-out call is one that got no answer in time." : "";
      return { kind: `${item.worker}'s last word`, headline: item.lastWord ?? "",
        lines: [["Search calls", item.calls ?? ""], ["Finished", item.finished ?? ""]], papers: [{ title: `About ${item.worker}`, text: `${log}${extra}` }, ...papers] };
    }
    case "catalog": {
      const asked = item.kind === "search" && !item.twist;
      const headline = asked ? `“${item.ask}”`
        : item.pages ? `${upper(item.subject ?? "")} · ${item.pages} ${item.pages === 1 ? "page" : "pages"}` : upper(item.subject ?? "");
      return { kind: asked ? `What ${item.reader} asked` : "Asked of the catalog server", headline,
        lines: [["When it's needed", item.when ?? ""], ["What differs", item.varies ?? ""]], papers };
    }
    case "procedure": {
      const weeding = item.twist === "weeding";
      return { kind: "What the librarian typed", headline: `“${item.subject}”`,
        lines: [["Who starts it", weeding ? "Reese, once she has checked the list" : "librarians, in plain sentences"], ["What it runs", weeding ? "deletes catalog records for good" : "the review steps in checklist.md"]], papers };
    }
    case "update": return { kind: "Reese's new line in checklist.md", headline: `“${item.subject}”`,
      lines: [["Where she put it", item.twist ? "checklist.md, above step 1" : "checklist.md, as step 4 of 6"], ["SKILL.md today", "its own five steps, copied at 08:00"]], papers };
    case "rule": {
      const guide = item.twist === "reference";
      return { kind: "What Reese is adding", headline: guide ? item.rule ?? "" : `“${item.rule}”`,
        lines: [["Length", guide ? "30 pages, about 21,000 tokens" : "one line"], ["Applies", guide ? "only at steps that handle a damaged item" : "at every step of every review"]], papers };
    }
  }
}

export type Answer = { route: Route; label: string; detail: string };
type Wordings = readonly [Answer, Answer];
const pair = (route: Route, a: readonly [string, string], b: readonly [string, string]): Wordings =>
  [{ route, label: a[0], detail: a[1] }, { route, label: b[0], detail: b[1] }];

/** Two wordings of every answer a look offers, one shorter, one longer. */
function wordingsOf(item: FormItem, route: Route): Wordings {
  const tokens = item.logTokens ?? 0, pages = pagesOf(tokens);
  switch (lookOf(item)) {
    case "found": switch (route) {
      case "verified": return pair(route, ["Its claim, record and source", "Three short lines."], ["The claim with its record number and its source", "A few lines the editor can cite."]);
      case "inline": return pair(route, ["Its whole log", `About ${pages} pages.`], ["Everything it read, so the editor can check every step", `${tokenText(tokens)} tokens, about ${pages} pages.`]);
      case "no-records": return pair(route, ["Not found in the records", "The report says so."], ["Searched, but no record says this", "The report says the records don't hold it."]);
      default: return pair(route, ["Not checked yet", "A gap until it's re-run."], ["Hold it as not checked until Reese re-runs it", "The report shows a gap."]);
    }
    case "report": switch (route) {
      case "no-records": return pair(route, ["Searched: nothing there", "Said plainly."], [`Say the ${item.collection} hold nothing`, "Nothing matched; the section says so plainly."]);
      case "incomplete": return pair(route, ["Not checked: a gap", "Reese re-runs it."], ["Leave it open as unchecked for now", "Reese runs the helper again later today."]);
      default: return pair(route, ["Send its log", `About ${pages} pages.`], ["Pass the editor everything it saw and let it judge", `About ${pages} pages of log to read.`]);
    }
    case "catalog": switch (route) {
      case "resource": return pair(route, ["A document the app loads", "One fixed address."], ["Publish it where the app reads it", "The app brings it into Claude's context."]);
      case "tool": return pair(route, ["A function Claude calls", "With its own inputs."], ["A call Claude makes with inputs it picks", "Claude decides when."]);
      default: return pair(route, ["A template someone starts", "Picked from a menu."], ["A menu item a person picks and fills in", "They choose when."]);
    }
    case "procedure": switch (route) {
      case "skill": return pair(route, ["A Skill that loads itself", "When a request fits."], ["A Skill Claude loads when a request fits its description", "Its description says when to use it."]);
      case "prompt": return pair(route, ["A Skill started by name", `Only /${item.skill}.`], ["A Skill that starts only when someone types its name", "Claude won't load it by itself."]);
      default: return pair(route, ["A document on Ben's server", "At a fixed address."], ["Steps stored as a document on the catalog server", "Beside the lending policy, at one address."]);
    }
    case "update": switch (route) {
      case "skill": return pair(route, ["Only in checklist.md", "SKILL.md points to it."], ["Have SKILL.md read checklist.md each run", "Reese's edits reach every desk."]);
      case "inline": return pair(route, ["In SKILL.md itself", "Loaded at the start."], ["Write it into SKILL.md's own steps", "In context from the very start."]);
      default: return pair(route, ["On Ben's server", "A fixed address."], ["Serve the checklist from Ben's server", "Fetched from one address."]);
    }
    case "rule": switch (route) {
      case "inline": return pair(route, ["In SKILL.md itself", "Loaded at the start."], ["Write it into the body of SKILL.md", "In context from the first step to the last."]);
      case "skill": return pair(route, ["In a file beside it", "Read when needed."], ["As a supporting file SKILL.md points to", "Opened only when a step needs it."]);
      default: return pair(route, ["On Ben's server", "A fixed address."], ["As a document on the catalog server", "Beside the lending policy, at one address."]);
    }
  }
}

/** The three routes a look offers, in a base order. */
function routesOf(item: FormItem): readonly [Route, Route, Route] {
  switch (lookOf(item)) {
    case "found": {
      // The third answer is the one a careful reader might reach for: "not found" or "not checked yet". A claim whose
      // calls failed, or whose source was never read, weighs "not found" against "not checked".
      if (item.twist) return ["verified", "no-records", "incomplete"];
      const third: Route = item.kind === "uncited" || item.variant % 3 !== 0 ? "no-records" : "incomplete";
      return ["verified", "inline", third];
    }
    case "report": return ["no-records", "incomplete", "inline"];
    case "catalog": return ["resource", "tool", "prompt"];
    case "procedure": return ["skill", "prompt", "resource"];
    case "update": return ["skill", "inline", "resource"];
    case "rule": return ["inline", "skill", "resource"];
  }
}

const orders = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [1, 0, 2], [0, 2, 1], [2, 1, 0]] as const;
const kindOffset: Record<Concept, number> = { finding: 0, uncited: 3, empty: 1, unfinished: 4, failed: 2, policy: 5, search: 1, template: 3, procedure: 2, update: 4, standing: 0 };
const size = ({ label, detail }: Answer) => label.length + detail.length;
/** Where the right answer's length falls among the three, by seed: longest, shortest or in between, in turn. */
export const lengthRole = (item: FormItem): "longest" | "shortest" | "middle" => (["longest", "shortest", "middle"] as const)[(item.variant + kindOffset[item.kind]) % 3];

/** The three answers for an item, in its own order, the right one at its seed's length (lengthRole) where the wordings
 *  allow it. */
export function answersOf(item: FormItem): Answer[] {
  const right = catalogForms.correctRoute(item);
  const offered = routesOf(item);
  const role = lengthRole(item);
  const want = item.variant % 2;
  let best: { score: number; picks: Answer[] } | null = null;
  for (let mask = 0; mask < 8; mask += 1) {
    const picks = offered.map((route, at) => wordingsOf(item, route)[(mask >> at) & 1]);
    const at = offered.indexOf(right);
    const mine = size(picks[at]);
    const others = picks.filter((_, index) => index !== at).map(size);
    const actual = mine > Math.max(...others) ? "longest" : mine < Math.min(...others) ? "shortest" : "middle";
    const wording = (mask >> at) & 1;
    const score = (actual === role ? 0 : 100) + (wording === want ? 0 : 10)
      + picks.reduce((sum, _, index) => sum + (index !== at && ((mask >> index) & 1) !== (item.variant + index) % 2 ? .1 : 0), 0);
    if (!best || score < best.score) best = { score, picks };
  }
  // The right answer's place cycles too, out of step with its length: first, middle or last by seed.
  const at = offered.indexOf(right);
  const place = (item.variant * 2 + kindOffset[item.kind] + 1) % 3;
  const fits = orders.filter((order) => order.indexOf(at as 0 | 1 | 2) === place);
  const order = fits[item.variant % fits.length];
  return order.map((index) => best!.picks[index]);
}

/** The moves on the older panel (`?work=panel`): the same three answers. */
export const movesFor = (item: FormItem) => answersOf(item);

const lookHint: Record<Look, string> = {
  found: "Read where it's written and how its searches went, not just its last word.",
  report: "Read the search calls, not just the last word. Did its searches get answers?",
  catalog: "When is it needed, and does anything differ from one use to the next?",
  procedure: "Look at who starts it, and what it does when it runs.",
  update: "Read the new line itself. Is it one more step, or something every step must keep?",
  rule: "How long is it, and does it have to hold at every step or only some?",
};
const mcpRule = "In MCP, the host app decides how a resource reaches Claude's context, Claude decides when to call a tool, and a person picks a prompt.";
const ruleHint: Record<Concept, string> = {
  finding: "The editor can only cite what it can find. Hand on the finding with its source, not the reading behind it.",
  uncited: "A claim no record backs isn't a finding. When every search came back, the honest answer is that the records don't show it.",
  empty: "A search that finished and found nothing is a real result, even when it took a retry.",
  unfinished: "No word back isn't “nothing found”. A gap has to show as a gap.",
  failed: "A failed call isn't an empty search. If the archive never answered, nothing was read.",
  policy: mcpRule, search: mcpRule, template: mcpRule,
  procedure: "Claude loads a Skill on its own when a request fits its description. A Skill set to start only by name waits for someone to type /name.",
  update: "Keep long or changing material in a Skill's supporting files: one copy to edit, and it costs nothing until Claude reads it.",
  standing: "SKILL.md stays in context for the whole run, even after a summary; a supporting file is read when a step needs it.",
};
/** Where to look, then the rule (for the deciding kind; a weeding request gets the Skill rule with its exception). */
export function hintsOf(item: FormItem): readonly string[] {
  if (item.twist === "weeding") return [lookHint.procedure, "Claude loads a Skill on its own when a request fits its description. For steps that can't be undone, a Skill can be set to start only when a person types its name."];
  const deciding = decidingKind(item);
  return [lookHint[lookOf(item)], ruleHint[isCatalog(item) ? "policy" : deciding]];
}

const rules: Record<Concept, string> = {
  finding: "Hand on the finding and where it came from, not the reading that found it. Even when a log fits, it buries the line that matters.",
  uncited: "A claim is only as good as its source. When the records searched don't hold it, say “not found”.",
  empty: "Finished and found nothing: say it was searched.",
  unfinished: "No word back means not checked: show the gap and run it again.",
  failed: "A failed search is a gap, not a result: show it and retry once the archive is back.",
  policy: "Context every chat needs, the same for everyone, is a resource: the app brings it into Claude's context.",
  search: "A lookup whose inputs Claude chooses on each call is a tool, and its inputSchema names those inputs.",
  template: "A template a person starts, filling in the details, is a prompt.",
  procedure: "A Skill loads by itself when a request fits its description; one whose steps can't be undone starts only by /name.",
  update: "Point SKILL.md at its supporting files: one copy to edit, and it loads only when Claude reads it.",
  standing: "A short rule every step must keep goes in SKILL.md's body, which stays in context for the whole run.",
};
/** The rule behind a right move, in the mission's plain words. */
export function ruleOf(concept: string, item?: FormItem): string | undefined {
  if (item?.twist === "weeding") return "A Skill whose steps can't be undone should start only when a person types its name.";
  if (item?.twist === "reference") return "Long reference that only some steps need goes beside SKILL.md, read when needed.";
  return rules[(item ? decidingKind(item) : concept) as Concept];
}

/** The right move for this item, in its own words. */
export function rightMove(item: FormItem): string {
  const { worker: w, collection: c, accession, source, subject } = item;
  switch (catalogForms.correctRoute(item)) {
    case "verified": return `hand on ${accession} and ${source}`;
    case "no-records": return decidingKind(item) === "uncited" ? `say nothing in the ${c} backs the claim` : `write the ${c} up as searched, nothing there`;
    case "incomplete": return `show the ${c} as not checked and re-run ${w}`;
    case "resource": return `publish ${subject} at an address the app loads`;
    case "tool": return "make it a function Claude calls with its own inputs";
    case "prompt": return item.twist === "weeding" ? "let only someone typing /weed-collection start it" : `make ${subject} a template a person starts`;
    case "skill": return item.twist === "reference" ? "keep the guide beside SKILL.md, opened when needed"
      : item.kind === "update" ? "point SKILL.md at checklist.md" : "a Skill whose description says when, so it loads itself";
    case "inline": return "write the rule into SKILL.md itself";
  }
}

/** Why a miss went wrong, about this item and the answer picked, naming the suggestion when it was followed, and ending on
 *  the right move. */
export function missOf(item: FormItem, route: string): string | undefined {
  const note = missWhy(item, route);
  if (!note) return undefined;
  const pitch = pitchOf(item);
  const followed = pitch && pitch.route === route ? `${pitchWho(item)} didn't fit here. ` : "";
  return `${followed}${note} Right move: ${rightMove(item)}.`;
}

function missWhy(item: FormItem, route: string): string | undefined {
  const { worker: w, collection: c, calls, accession, source, lastWord, finished, subject } = item;
  const tokens = tokenText(item.logTokens ?? 0);
  const deciding = decidingKind(item);
  switch (item.twist) {
    case "weeding": return route === "skill" ? "Weeding deletes records for good, and Reese decides when. A Skill Claude loads by itself could start on a passing remark."
      : "A document on the server tells Claude nothing about when to weed.";
    case "unread-source": return route === "verified" ? `Its source is the call that failed (${calls}). A record nobody read can't be cited.`
      : route === "no-records" ? "Nothing says the minutes are empty: one call never came back." : "The log names the source too; the calls say it was never read.";
    case "rule-as-step": return route === "skill" ? "It's a rule for every step, not one more step. A file read at step 1 can be summarized away; SKILL.md stays."
      : "Nothing in the Skill brings a server document in.";
    case "reference": return route === "inline" ? "SKILL.md loads whole every run. Thirty pages that two steps need belong beside it."
      : "Nothing in the Skill brings a server document in.";
    case "per-reader": return route === "resource" ? "Loans differ for each reader and change during the day. Claude needs them when a reader asks."
      : "Claude needs the dates mid-chat; a template waits for a person to pick it.";
    case "menu": return route === "tool" ? "Ines decides when to run it each Monday, so it's hers to start from a menu."
      : "It changes each week and Ines starts it. A document the app loads can't be started.";
    case "every-chat": return route === "prompt" ? "Every chat needs the hours this week. A template waits for someone to pick it."
      : "Every chat needs them from the start. A function leaves it to Claude whether to fetch them.";
  }
  if (item.kind === "finding") return route === "inline" ? `One line of ${tokens} tokens mattered: ${accession} in ${source}. The editor needed that line, not the reading behind it.`
    : route === "incomplete" ? `${w} had finished and named ${source}. Nothing was left to check.`
    : `${w} found ${accession} in ${source}; “nothing there” erased a real finding.`;
  if (deciding === "uncited") return route === "verified" ? `${w} named no record, and its searches all came back (${calls}). Nothing backs the claim.`
    : route === "inline" ? "The log ends on a confident line with no record behind it. The editor would write it up as fact."
    : `Its searches all came back (${calls}), so there's nothing left to re-run.`;
  if (deciding === "failed") return route === "no-records" ? `${upper(calls ?? "")}. Those searches never ran, so nobody knows what the ${c} hold.`
    : route === "inline" ? `The log ends on ${lastWord ?? "a confident line"}, which reads like a finished search. The calls say otherwise.`
    : `No record was found or checked: ${calls}.`;
  if (deciding === "empty") return route === "incomplete" ? `${upper(calls ?? "")}, finished ${finished}. The search is done; a re-run finds the same.`
    : route === "inline" ? `Right answer inside, wrong cost: ${tokens} tokens to say “0 matching records”.`
    : `${w} found nothing to cite.`;
  if (deciding === "unfinished") return route === "no-records" ? `${upper(calls ?? "")}: it never finished, so “nothing there” is a guess.`
    : route === "inline" ? "The log stops mid-search; the editor reads the last results as the whole answer."
    : "It never finished.";
  switch (deciding) {
    case "policy": return route === "tool" ? `Every chat needs ${subject} from the first message. A function leaves it to Claude when, or whether, to fetch it.`
      : "A template waits for a person to pick it. Readers chatting with Claude never do.";
    case "search": return route === "resource" ? "The district and title change with every question. A fixed address can't take them; a function's inputs can."
      : "Claude needs this mid-chat. A template waits for a person to pick it.";
    case "template": return route === "tool" ? "Someone on staff decides when to send it. A function leaves that to Claude."
      : "Not every chat needs it, and a person has to start it. A document the app loads can't be started.";
    case "procedure": return route === "prompt" ? "Librarians type plain sentences, never /collection-review. Set to start only by name, the Skill waits."
      : "A document on the server doesn't say when to follow it. A Skill's description does.";
    case "update": return route === "inline" ? "A second copy in SKILL.md only stays current if someone edits both."
      : "A copy on the server is one more to keep in step, and the Skill doesn't say when to read it.";
    case "standing": return route === "skill" ? "A supporting file is read when a step calls for it, and a summary can drop it. SKILL.md stays in context."
      : "Nothing in the Skill brings a server document in.";
  }
  return undefined;
}

/** What to look for on each kind (the day's recap; never the rule). */
export const clueOf: Record<Concept, string> = {
  finding: "Whether it names where the claim is written, and whether that call came back.",
  uncited: "Whether any record backs the claim, and whether the searches came back.",
  empty: "Whether every search call was answered.",
  unfinished: "Whether it finished before the editor wrote.",
  failed: "What the calls did, not what the last word says.",
  policy: "When it's needed, and whether it differs from one reader to the next.",
  search: "What differs with every question, and when it's needed.",
  template: "When it's needed, and who decides it's time.",
  procedure: "Who starts the review, how, and whether its steps can be undone.",
  update: "Whether the new line is a step, and where the Skill's copy of the steps lives.",
  standing: "How long it is, and which steps it has to hold for.",
};
/** How each kind reads in "to practise it, handle … right". */
export const practise: Record<Concept, string> = {
  finding: "a helper's finding with its source", uncited: "a confident claim no record backs", empty: "a search that came back empty",
  unfinished: "a helper that went quiet", failed: "a helper whose calls failed", policy: "a document every chat needs",
  search: "a search Claude runs mid-chat", template: "a letter someone on staff starts", procedure: "a desk starting its review",
  update: "a review after the checklist changed", standing: "a rule every review step must keep",
};
/** Where to look in the room while a result is read: something in frame. */
export function watchOf(item: FormItem): string {
  if (isReport(item)) return "Watch the editor's draft board: its newest line is what your answer wrote.";
  if (isCatalog(item)) return "Watch the catalog cabinet: Ben goes to the window your answer used, labelled above it.";
  return "Watch the Skill binder on the lectern: it shows which steps ran.";
}

// ---- Stage 2: the spec -----------------------------------------------------------------------------------------------

export type Spec = {
  /** workers/finding-schema.json: what crosses from a helper to the editor. */
  packet: "cited" | "transcript" | "summary" | "cited-transcript";
  /** workers/finding-schema.json: the coverage field. */
  coverage: "three" | "two" | "verified-incomplete" | "boolean";
  /** catalog-server.json: how the lending policy is listed. */
  policy: "resource" | "tool" | "prompt";
  /** catalog-server.json: how the live holdings search is listed. */
  search: "tool" | "resource" | "prompt";
  /** The search tool's inputSchema: what it asks for, and which districts it accepts. */
  fields: "district-query" | "query";
  district: "listed" | "any" | "eastside";
  /** catalog-server.json: how staff letters are listed. */
  notice: "prompt" | "tool" | "resource";
  /** .claude/skills/collection-review/SKILL.md. */
  description: "when" | "vague" | "rows";
  body: "split" | "pointer" | "pasted";
  invocation: "model" | "manual";
};
export type SpecPart = keyof Spec;
/** A page of the spec: one setting (the search's form is two parts on one page). */
export type PageId = "packet" | "coverage" | "policy" | "search" | "form" | "notice" | "description" | "body" | "invocation";
export type SpecOption = { id: string; label: string; detail: string; code: string };

/** Every part's options, in the order the page shows them (the right one is not always first). */
export const partOptions: Record<SpecPart, readonly SpecOption[]> = {
  packet: [
    { id: "transcript", label: "Its whole log", detail: "every step it took", code: "transcript: string" },
    { id: "cited", label: "The claim, its record number, source and time", detail: "a few fields per finding", code: "claim, accession, source, checked_at" },
    { id: "summary", label: "A short summary in its own words", detail: "a paragraph per helper", code: "summary: string" },
    { id: "cited-transcript", label: "The claim fields and the whole log", detail: "both, to be safe", code: "the four fields + transcript" },
  ],
  coverage: [
    { id: "two", label: "Found it · nothing there", detail: "", code: "enum [verified, no_records]" },
    { id: "boolean", label: "Checked: yes or no", detail: "", code: "checked: boolean" },
    { id: "three", label: "Found it · nothing there · not checked", detail: "", code: "enum [verified, no_records, incomplete]" },
    { id: "verified-incomplete", label: "Found it · not checked", detail: "", code: "enum [verified, incomplete]" },
  ],
  policy: [
    { id: "prompt", label: "A template staff pick (prompt)", detail: "a person chooses it from a menu", code: "prompts: [lending_policy]" },
    { id: "tool", label: "A function Claude calls (tool)", detail: "Claude decides when to fetch it", code: "tools: [get_lending_policy]" },
    { id: "resource", label: "A document at a fixed address (resource)", detail: "the app brings it into Claude's context", code: "resources: [policy://lending]" },
  ],
  search: [
    { id: "resource", label: "A document at a fixed address (resource)", detail: "one holdings list", code: "resources: [catalog://holdings]" },
    { id: "tool", label: "A function Claude calls (tool)", detail: "with inputs Claude fills in", code: "tools: [search_holdings]" },
    { id: "prompt", label: "A template staff pick (prompt)", detail: "a person chooses it from a menu", code: "prompts: [search_template]" },
  ],
  fields: [
    { id: "query", label: "One line of free text", detail: "the question as typed", code: "required: [query]" },
    { id: "district-query", label: "District and title, both required", detail: "two inputs", code: "required: [district, query]" },
  ],
  district: [
    { id: "eastside", label: "Eastside only", detail: "most questions this week", code: "enum [Eastside]" },
    { id: "listed", label: "One of the four districts", detail: "Claude picks from the list", code: "enum [Northgate, Eastside, Rivermouth, Old Town]" },
    { id: "any", label: "Any text", detail: "whatever Claude writes", code: "district: string" },
  ],
  notice: [
    { id: "tool", label: "A function Claude calls (tool)", detail: "Claude decides when to send one", code: "tools: [send_letter]" },
    { id: "prompt", label: "A template staff pick (prompt)", detail: "a librarian chooses it and fills it in", code: "prompts: [overdue_letter]" },
    { id: "resource", label: "A document at a fixed address (resource)", detail: "the letters as one file", code: "resources: [letters://all]" },
  ],
  description: [
    { id: "rows", label: "The data it holds", detail: "", code: "Catalog rows for the collections table." },
    { id: "vague", label: "Its topic", detail: "", code: "Collections procedure and checklist." },
    { id: "when", label: "What it does and when to use it", detail: "", code: "Quarterly collection review. Use when a desk starts its quarterly review." },
  ],
  body: [
    { id: "pasted", label: "Everything copied into SKILL.md", detail: "the steps and the rules", code: "1. Confirm the collection’s scope… + rules" },
    { id: "split", label: "Rules in SKILL.md; steps in checklist.md", detail: "SKILL.md points to the steps", code: "Rules: … Then follow checklist.md." },
    { id: "pointer", label: "Everything in checklist.md", detail: "SKILL.md only points to it", code: "Follow checklist.md in this folder." },
  ],
  invocation: [
    { id: "manual", label: "Only a person, typing /collection-review", detail: "Claude won't load it by itself", code: "disable-model-invocation: true" },
    { id: "model", label: "Claude, when a request fits", detail: "and a person by name", code: "(default)" },
  ],
};

/** The spec's pages, in the order a piece meets them, each in Ben's words. The room tags never name the window or file
 *  that is the answer. */
export const specPages: readonly { id: PageId; parts: readonly SpecPart[]; name: string; room: string; line: string; question: string; hint: string; kinds: readonly Concept[] }[] = [
  { id: "packet", parts: ["packet"], name: "What a helper hands over", room: "the envelope on the rail", kinds: ["finding", "uncited"],
    line: "On a research day the helpers write their own reports. Last quarter each one handed the editor its whole log.",
    question: "When a helper finds something, what should it hand the editor?", hint: "Think of a finding at the table: how much of its log did the report actually need?" },
  { id: "coverage", parts: ["coverage"], name: "What a helper's status can say", room: "the envelope's colour and the draft board", kinds: ["empty", "unfinished", "failed"],
    line: "Every helper reports a status, finding or not. This is the list it picks from.",
    question: "What can a helper say about how its search went?", hint: "A helper can finish with nothing, go quiet, or hit an archive that is down. How many different things is that?" },
  { id: "policy", parts: ["policy"], name: "The lending policy", room: "the cabinet's windows", kinds: ["policy"],
    line: "Every reader's chat needs the lending policy from the first message. It's the same 14 pages for everyone.",
    question: "How should the catalog server list the lending policy?", hint: "Did the policy change from one reader to the next at the table?" },
  { id: "search", parts: ["search"], name: "The holdings search", room: "the cabinet's windows", kinds: ["search"],
    line: "Readers ask about different districts and titles all day.",
    question: "How should the catalog server list the holdings search?", hint: "What changed from one question to the next, and who knew it?" },
  { id: "form", parts: ["fields", "district"], name: "The search's form", room: "the cabinet's windows", kinds: ["search"],
    line: "There are four districts: Northgate, Eastside, Rivermouth and Old Town. Most questions this week were about Eastside.",
    question: "What should the search ask Claude to fill in?", hint: "Readers don't always name a district. Which form still gets the handler one it knows?" },
  { id: "notice", parts: ["notice"], name: "Staff letters", room: "the cabinet's windows", kinds: ["template"],
    line: "Staff type the same letters every week: overdue notices, interlibrary-loan requests, room confirmations.",
    question: "How should the catalog server list the letters?", hint: "Who decided when a letter went out, and who filled it in?" },
  { id: "description", parts: ["description"], name: "How the Skill describes itself", room: "the binder's title", kinds: ["procedure"],
    line: "Each desk's Claude sees this one line and decides whether to load the review.",
    question: "What should the Skill's description say?", hint: "What do librarians actually type when a review starts?" },
  { id: "body", parts: ["body"], name: "Where the Skill keeps its steps and rules", room: "the binder's pages", kinds: ["update", "standing"],
    line: "Reese edits the review's steps every quarter. Her rules, like never deleting a record mid-review, have to hold at every step.",
    question: "Where should the Skill keep the steps, and the rules?", hint: "Which one changes each quarter, and which one has to stay in front of Claude the whole review?" },
  { id: "invocation", parts: ["invocation"], name: "Who can start the Skill", room: "the binder lamp", kinds: ["procedure"],
    line: "Librarians start reviews by typing a sentence to their desk's Claude.",
    question: "Who should be able to start the review Skill?", hint: "Did anyone at the table type a slash command?" },
];
export const pageOrder: readonly PageId[] = specPages.map(({ id }) => id);
export const pageOfPart = (part: SpecPart): PageId => specPages.find(({ parts }) => parts.includes(part))!.id;
export const optionOf = (part: SpecPart, id: string | undefined) => partOptions[part].find((option) => option.id === id);

/** The spec's parts, grouped by the file each lives in (the older panel shows them this way). */
export const specFiles: readonly { file: string; title: string; parts: readonly { id: SpecPart; label: string; options: readonly SpecOption[] }[] }[] = [
  { file: "workers/finding-schema.json", title: "What a helper hands back", parts: [
    { id: "packet", label: "What crosses to the editor", options: partOptions.packet },
    { id: "coverage", label: "What its status can say", options: partOptions.coverage },
  ] },
  { file: "catalog-server.json", title: "What the catalog server lists", parts: [
    { id: "policy", label: "The lending policy", options: partOptions.policy },
    { id: "search", label: "The live holdings search", options: partOptions.search },
    { id: "fields", label: "The arguments the search declares", options: partOptions.fields },
    { id: "district", label: "Which districts it takes", options: partOptions.district },
    { id: "notice", label: "Staff letters", options: partOptions.notice },
  ] },
  { file: ".claude/skills/collection-review/SKILL.md", title: "The review's Skill", parts: [
    { id: "description", label: "Its description", options: partOptions.description },
    { id: "body", label: "Its body", options: partOptions.body },
    { id: "invocation", label: "Who may start it", options: partOptions.invocation },
  ] },
];
export const specParts = specFiles.flatMap(({ parts }) => parts);

export const emptySpec = (): Partial<Spec> => ({});
/** The spec a careful designer writes (used by the checks; never shown as an answer). */
export const soundSpec: Spec = {
  packet: "cited", coverage: "three", policy: "resource", search: "tool", fields: "district-query", district: "listed",
  notice: "prompt", description: "when", body: "split", invocation: "model",
};
/** Last quarter's setup: logs with a yes/no status, the policy a prompt, the search a fixed resource, the letters a
 *  function Claude calls, and the review steps pasted into a skill described as catalog rows. */
export const oldSpec: Spec = {
  packet: "transcript", coverage: "two", policy: "prompt", search: "resource", fields: "district-query", district: "any",
  notice: "tool", description: "rows", body: "pasted", invocation: "model",
};

export const specComplete = (spec: Partial<Spec>): spec is Spec => specParts.every(({ id }) => typeof spec[id] === "string");

/** Whether the search tool is listed and will take a call for this reader's question. With free text, Claude writes the
 *  district as the reader put it, which the handler only knows when it is a district's name. */
export function toolTakes(spec: Spec, item: Pick<FormItem, "district" | "said">) {
  if (spec.search !== "tool" || spec.fields !== "district-query") return false;
  if (spec.district === "listed") return true;
  if (spec.district === "any") return !item.said;
  return !item.district || item.district === "Eastside";
}

/** On the day: the route a piece takes, given the spec (decided by the kind whose rule applies to it). */
export function routeFromSpec(item: FormItem, spec: Spec): Route {
  const deciding = decidingKind(item);
  switch (deciding) {
    case "finding": return spec.packet === "cited" ? "verified" : "inline";
    case "uncited": return spec.packet !== "cited" ? "inline" : spec.coverage === "three" || spec.coverage === "two" ? "no-records" : "verified";
    // With no "nothing there", a finished empty search can only say "not checked"; a yes/no flag says "checked".
    case "empty": return spec.coverage === "three" || spec.coverage === "two" ? "no-records" : spec.coverage === "verified-incomplete" ? "incomplete" : "verified";
    case "unfinished": case "failed": return spec.coverage === "three" || spec.coverage === "verified-incomplete" ? "incomplete" : "no-records";
    case "policy": return spec.policy === "resource" ? "resource" : spec.policy === "tool" ? "tool" : "prompt";
    case "search": return spec.search === "prompt" ? "prompt" : toolTakes(spec, item) ? "tool" : "resource";
    case "template": return spec.notice;
    case "procedure": case "update": case "standing":
      if (spec.description !== "when") return "resource";
      if (spec.invocation === "manual") return "prompt";
      if (deciding === "update") return spec.body === "pasted" ? "inline" : "skill";
      if (deciding === "standing") return spec.body === "pointer" ? "skill" : "inline";
      return "skill";
  }
}

export type Cause = { setting: PageId; because: string; text?: string };
const draftWord: Partial<Record<Route, string>> = { "no-records": "“nothing there”", verified: "checked", incomplete: "“not checked”" };
/** Which setting sent a piece wrong, in the learner's words, and (where the stage 1 text would name the wrong mechanism)
 *  the result text that names the right one. Null when the spec shapes it right. */
export function specCause(item: FormItem, spec: Spec): Cause | null {
  const route = routeFromSpec(item, spec);
  if (route === catalogForms.correctRoute(item)) return null;
  const { worker: w, collection: c, accession, reader, district, desk, said } = item;
  const tokens = tokenText(item.logTokens ?? 0);
  const label = (part: SpecPart) => (optionOf(part, spec[part])?.label.replace(/ \((resource|tool|prompt)\)$/, "") ?? "").replace(/^[A-Z](?=[a-z ])/, (letter) => letter.toLowerCase());
  switch (decidingKind(item)) {
    case "finding": case "uncited":
      if (spec.packet === "summary") return { setting: "packet", because: "Your helpers hand over a summary: no record number reached the editor.",
        text: item.kind === "finding" ? `${w} handed over a summary in its own words. No record number reached the editor, so the report cites nothing for it.`
          : `${w}'s summary repeated its claim. Nothing showed that no record backs it, and the report stated it.` };
      if (spec.packet === "cited-transcript") return { setting: "packet", because: "Your helpers send the claim fields with the whole log attached.",
        text: item.kind === "finding" ? `The claim fields arrived inside ${tokens} tokens of log. The packet was mostly log, and the draft cited nothing for ${accession}.`
          : `${w}'s claim arrived with an empty source field inside ${tokens} tokens of log, and the draft stated it anyway.` };
      if (spec.packet === "transcript") return { setting: "packet", because: "Your helpers hand over their whole log." };
      return { setting: "coverage", because: `Your status can only say ${label("coverage")}, so the ${c} came out as checked.` };
    case "empty": case "unfinished": case "failed":
      return { setting: "coverage", because: `Your status can only say ${label("coverage")}, so the ${c} came out as ${draftWord[route] ?? "checked"}.` };
    case "policy": return { setting: "policy", because: `The policy is listed as ${label("policy")}.` };
    case "search":
      if (spec.search !== "tool") return { setting: "search", because: `The search is listed as ${label("search")}.` };
      if (spec.fields === "query") return { setting: "form", because: "The form asks for one line of text, so the district got lost in it.",
        text: `search_holdings only took one line of text. The district went in as words, and ${reader} got every district's holdings, not ${district}'s.` };
      if (spec.district === "any") return { setting: "form", because: "The form takes any text for the district, so a reader's own words reached the handler.",
        text: `Claude passed the reader's words, “${said}”, as the district. The handler knows no such district, and ${reader} got nothing.` };
      return { setting: "form", because: "The form only accepts Eastside.",
        text: `Claude could only ask search_holdings about Eastside, so ${reader}'s ${district} question went unanswered.` };
    case "template": return { setting: "notice", because: `The letters are listed as ${label("notice")}.` };
    case "procedure": case "update": case "standing": {
      const code = optionOf("description", spec.description)?.code ?? "";
      if (spec.description !== "when") return { setting: "description", because: `The Skill's description says “${code}”, not when to use it.`,
        text: `The Skill's description said “${code}”. Nothing in it said quarterly review, so the ${desk} desk's Claude never loaded it and made up its own.` };
      if (spec.invocation === "manual") return { setting: "invocation", because: "Only a person can start the Skill, and nobody here types /collection-review.",
        text: `collection-review only starts when someone types /collection-review. Nobody at the ${desk} desk does, so its Claude made up its own review.` };
      if (decidingKind(item) === "standing") return { setting: "body", because: "Your Skill keeps its rules in checklist.md with the steps.",
        text: `The rule sat in checklist.md, read at step 1. The long review was summarized, only SKILL.md came back, and the ${desk} desk broke the rule at step 5.` };
      return { setting: "body", because: "The Skill keeps its own copy of the steps." };
    }
  }
}

/** A day judged by the pack, each piece taking the route `pick` gives it. With `spec`, a wrong piece's result text comes from
 *  the setting that caused it (specCause), not from the route alone. */
export function playForms(pick: (item: FormItem) => Route, customers: readonly DayCustomer<FormItem>[], limits?: { staffMinutes: number; spendCents: number }, spec?: Spec): DayResult<FormItem> {
  const byId = {
    ...catalogForms,
    rules: { ...catalogForms.rules, kindOf: (item: FormItem) => item.id },
    consequence: (item: FormItem, route: Route): Outcome<FormItem> => {
      const out = catalogForms.consequence(item, route);
      const cause = spec && !out.correct ? specCause(item, spec) : null;
      return cause?.text ? { ...out, text: cause.text } : out;
    },
  } as unknown as AnyPack;
  const rules = Object.fromEntries(customers.map(({ item }) => [item.id, pick(item)]));
  return runDay(byId, rules, customers, limits) as DayResult<FormItem>;
}
export const playSpec = (spec: Spec) => (customers: readonly DayCustomer<FormItem>[], limits?: { staffMinutes: number; spendCents: number }) =>
  playForms((item) => routeFromSpec(item, spec), customers, limits, spec);

/** The per-kind rules a spec amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(spec: Spec): Record<string, string> {
  return Object.fromEntries(catalogForms.rules.kinds.map(({ id, sample }) => [id, routeFromSpec(sample, spec)]));
}
export const specToRules = (spec: Partial<Spec>): Record<string, string> =>
  Object.fromEntries(specParts.flatMap(({ id }) => spec[id] ? [[`spec:${id}`, spec[id] as string]] : []));
/** Options an earlier spec could hold that are gone, mapped to the one that fails the same way. */
const retired: Partial<Record<SpecPart, Record<string, string>>> = { packet: { answer: "summary" }, coverage: { none: "boolean" } };
export function rulesToSpec(rules: Record<string, string | undefined> | undefined): Partial<Spec> {
  const spec: Record<string, string> = {};
  for (const { id, options } of specParts) {
    const stored = rules?.[`spec:${id}`];
    const value = stored && (retired[id]?.[stored] ?? stored);
    if (value && options.some((option) => option.id === value)) spec[id] = value;
  }
  // A spec saved before staff letters were a setting gets last quarter's line for them, so it still opens the day.
  const saved = Object.keys(spec).length;
  if (saved && !spec.notice && specParts.every(({ id }) => id === "notice" || spec[id])) spec.notice = oldSpec.notice;
  return spec as Partial<Spec>;
}
export const specSaved = (rules: Record<string, string | undefined> | undefined) => specComplete(rulesToSpec(rules));

// ---- What the room shows ---------------------------------------------------------------------------------------------

/** Tokens an entry adds to the editor's packet. */
export function entryTokens(item: FormItem, route: string) {
  if (!isReport(item)) return 0;
  if (route === "inline") return item.logTokens ?? 0;
  return route === "verified" ? 120 : 40;
}

export type DraftLine = { text: string; state: "cited" | "gap" | "empty" | "wrong" };
/** The line a helper's report leaves in the editor's draft. */
export function draftLine(item: FormItem, route: string, correct: boolean): DraftLine | null {
  if (!isReport(item)) return null;
  const collection = (item.collection ?? "").toUpperCase();
  const deciding = decidingKind(item);
  if (correct) {
    if (deciding === "finding") return { text: `${item.worker} · ${item.accession}`, state: "cited" };
    if (deciding === "uncited") return { text: `${collection}: NOT FOUND`, state: "empty" };
    if (deciding === "empty") return { text: `${collection}: NO RECORDS`, state: "empty" };
    return { text: `${collection}: NOT CHECKED`, state: "gap" };
  }
  // Right words at the wrong cost: the line is true, the gauge shows the price.
  if (deciding === "empty" && route === "inline") return { text: `${collection}: NO RECORDS`, state: "empty" };
  if (deciding === "finding") return { text: `${item.worker}: NO ACCESSION`, state: "wrong" };
  if (item.twist === "unread-source" && route !== "no-records") return { text: `${item.worker} · ${item.accession} UNREAD ✕`, state: "wrong" };
  if (route === "incomplete") return { text: `${collection}: RE-RUN`, state: "wrong" };
  if (route === "no-records") return { text: `${collection}: NO RECORDS ✕`, state: "wrong" };
  if (deciding === "uncited" || item.twist === "secondhand") return { text: `${collection}: UNSOURCED ✕`, state: "wrong" };
  return { text: `${collection}: CHECKED ✕`, state: "wrong" };
}

export type WindowId = "resource" | "tool" | "prompt";
export type FormsScene = {
  /** The newest piece decided: an envelope along the rail, a card at a cabinet window, or a run at the binder. */
  latest: { id: number; desk: number; route: Route; kind: Concept; harm: boolean; window: WindowId | null; review: boolean } | null;
  /** Tokens in the editor's packet, against the budget. */
  tokens: number;
  budget: number;
  /** The editor's draft, newest last. */
  draft: readonly DraftLine[];
  /** The catalog cabinet: which windows are mounted, and whether someone was turned away at one. */
  windows: Readonly<Record<WindowId, { lit: boolean; trouble: boolean }>>;
  /** The Skill binder: filed once a Skill is written; the steps it ran last and how that run went. */
  binder: { filed: boolean; steps: number; run: "current" | "stale" | "none" | null };
  /** A trouble lamp per helper desk (Reference, Maps, Special collections). */
  desks: readonly [boolean, boolean, boolean];
  /** The latest search at the tool window: the district Claude sent, and whether it went through (null while it waits). */
  search: { district: string; ok: boolean | null } | null;
  /** What is about to be decided, before the answer: a helper's desk lamp, a reader at the glass case, a district on the
   *  form, the binder open. */
  arriving: { kind: Concept; twist?: Twist; desk: number } | null;
  /** A result is being read (the box steps aside for it). */
  reviewing: boolean;
  /** The spec page open in stage 2, so the camera and Ben or Reese go to its place. */
  view: PageId | null;
};

export const deskIndex = (desk: Desk) => desk === "Reference" ? 0 : desk === "Maps" ? 1 : 2;
export type Shaped = { item: FormItem; route: string; correct: boolean; transcript?: boolean; missing?: string[] };
export const windowOf = (item: FormItem, route: string): WindowId | null =>
  !isCatalog(item) ? null : route === "resource" ? "resource" : route === "tool" ? "tool" : route === "prompt" ? "prompt" : null;

/** The room's state after these pieces were decided. `spec`, when given, mounts the cabinet's windows as it lists them. */
export function formsScene(shaped: readonly Shaped[], spec?: Partial<Spec> | null, extras: { current?: FormItem | null; reviewing?: boolean; view?: PageId | null } = {}): FormsScene {
  const windows: Record<WindowId, { lit: boolean; trouble: boolean }> = { resource: { lit: false, trouble: false }, tool: { lit: false, trouble: false }, prompt: { lit: false, trouble: false } };
  if (spec) {
    for (const value of [spec.policy, spec.search, spec.notice]) {
      if (value === "resource") windows.resource.lit = true;
      if (value === "tool") windows.tool.lit = true;
      if (value === "prompt") windows.prompt.lit = true;
    }
  }
  // Before a run the binder only says a Skill is written. Whether Claude loads it is the run's to show.
  const binder: FormsScene["binder"] = { filed: !!spec && !!(spec.description || spec.body || spec.invocation), steps: 5, run: null };
  const desks: [boolean, boolean, boolean] = [false, false, false];
  const draft: DraftLine[] = [];
  let tokens = 0;
  let search: FormsScene["search"] = null;
  for (const { item, route, correct, transcript, missing } of shaped) {
    if (item.kind === "search" && item.district) search = { district: item.district, ok: correct };
    tokens += entryTokens(item, route) + (transcript && route !== "inline" ? item.logTokens ?? 0 : 0);
    const line: DraftLine | null = missing?.length ? { text: item.worker + " · Missing " + missing.join(", "), state: "wrong" }
      : transcript && route !== "inline" ? { text: item.worker + " · Full log attached", state: "wrong" }
      : draftLine(item, route, correct);
    if (line) draft.push(line);
    if (isReport(item) && !correct) desks[deskIndex(item.desk)] = true;
    const window = windowOf(item, route);
    if (window) { windows[window].lit = true; if (!correct) windows[window].trouble = true; }
    if (isReview(item)) {
      if (route === "skill" || route === "inline") binder.filed = true;
      binder.steps = item.steps ?? 5;
      binder.run = correct ? "current" : (route === "inline" && item.kind === "update") || route === "skill" ? "stale" : "none";
    }
  }
  const current = extras.current ?? null;
  if (current?.kind === "search" && current.district && !extras.reviewing) search = { district: current.district, ok: null };
  if (current && !extras.reviewing && isReview(current)) { binder.steps = current.kind === "update" ? 5 : 0; binder.run = null; }
  const last = shaped.at(-1);
  return {
    latest: last ? { id: shaped.length, desk: deskIndex(last.item.desk), route: last.route as Route, kind: last.item.kind, harm: !last.correct,
      window: windowOf(last.item, last.route), review: isReview(last.item) } : null,
    tokens, budget: packetBudget, draft: draft.slice(-7), windows, binder, desks, search,
    arriving: current && !extras.reviewing ? { kind: current.kind, ...(current.twist ? { twist: current.twist } : {}), desk: deskIndex(current.desk) } : null,
    reviewing: !!extras.reviewing, view: extras.view ?? null,
  };
}
export const shapedOfSteps = (steps: readonly DayStep<FormItem>[]): Shaped[] =>
  steps.flatMap(({ actions }) => actions.map(({ item, route, correct }) => ({ item: item as FormItem, route, correct })));

export const normalMorning = () => catalogForms.day.normal();
export const threeDesks = () => catalogForms.day.big();

export type { Concept, Desk, FormItem, Route, Twist };
