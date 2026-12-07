// Washington Avenue Printworks as two crews and one shelf, not a line of people. Things about to go wrong on the
// proofing floor are cards; for each, you pick where its fix lives: the shop's committed CLAUDE.md, Riley's own drawer
// (his ~/.claude files), a note on his press (CLAUDE.local.md), a copy in Dana's own file, a CLAUDE.md in each tests
// folder, the path-tagged rules folder, the Skills cabinet, the review's criteria or the CI job's command line. Where a
// fix lives decides where it reaches: the day press (Riley's laptop), the evening press (Dana's computer, a fresh copy
// of the shared code), the billing desk (the same copy, billing code) and the CI review. On election week Riley goes
// home: his press goes dark and his drawer goes with him, and the evening crew runs the night on the shared code alone.
// Judgements come from the printworks pack; this file says where each answer lives and reaches, and holds the answer,
// hint and page copy so scripts/check-shelf.cjs can check it. Pure logic.
import { printworks } from "./packs/printworks";
import type { Concept, Home, Need, Route } from "./packs/printworks";
import { runDay } from "./kit";
import type { DayCustomer, DayLimits, DayResult, DayStep } from "./kit";

export type Station = "day" | "evening" | "billing" | "ci";
export const stations: readonly { id: Station; label: string; detail: string }[] = [
  { id: "day", label: "Day press", detail: "Riley's crew, on Riley's own laptop" },
  { id: "evening", label: "Evening press", detail: "Dana's crew, on its own computer with a fresh copy of the shared code" },
  { id: "billing", label: "Billing desk", detail: "the same fresh copy, working on invoice code" },
  { id: "ci", label: "CI review", detail: "the automatic review that runs Claude on every change, with nobody at a keyboard" },
];

/** Every place a fix can live, on the shelf or on the floor. */
export type ShelfPlace = "project" | "drawer" | "rules" | "skills" | "criteria" | "ci-job" | "riley-copy" | "dana-file" | "tests-folders";
export const places: Readonly<Record<ShelfPlace, { name: string; term: string }>> = {
  project: { name: "Shop's CLAUDE.md", term: "./CLAUDE.md, committed with the code" },
  drawer: { name: "Riley's drawer", term: "Riley's ~/.claude files, on his laptop" },
  rules: { name: "Rules folder", term: ".claude/rules, tagged with paths:" },
  skills: { name: "Skills cabinet", term: ".claude/skills/release-proofs/SKILL.md" },
  criteria: { name: "Review criteria", term: "ci/criteria.md, handed to the review" },
  "ci-job": { name: "CI job", term: "ci/review.sh, how the review starts" },
  "riley-copy": { name: "Riley's copy", term: "CLAUDE.local.md, kept out of git" },
  "dana-file": { name: "Dana's file", term: "Dana's ~/.claude/CLAUDE.md" },
  "tests-folders": { name: "Tests folders", term: "packages/*/tests/CLAUDE.md" },
};

export function placeOf(route: string): ShelfPlace {
  switch (route as Route) {
    case "project": case "import": return "project";
    case "personal": case "notes": return "drawer";
    case "local": return "riley-copy";
    case "copies": return "dana-file";
    case "subdir": return "tests-folders";
    case "rule": case "folders": case "broad": case "byname": return "rules";
    case "skill": case "hidden": case "manual": return "skills";
    case "criteria": case "fixed": case "confidence": case "vague": case "limit": return "criteria";
    default: return "ci-job";
  }
}

/** Where a fix reaches by day. At night Riley's press is dark, so nothing reaches it. */
export function reachOf(route: string, night = false): readonly Station[] {
  const reach: readonly Station[] = (() => {
    switch (route as Route) {
      case "project": return ["day", "evening", "billing", "ci"];
      case "personal": case "notes": case "local": case "import": return ["day"];
      case "copies": case "rule": case "folders": case "byname": case "skill": case "hidden": case "manual": return ["day", "evening"];
      // A CLAUDE.md in each package's tests folder: billing's tests folder gets one too.
      case "subdir": case "broad": return ["day", "evening", "billing"];
      default: return ["ci"];
    }
  })();
  return night ? reach.filter((station) => station !== "day") : reach;
}
const stationWords: Record<Station, string> = { day: "Riley's press", evening: "Dana's press", billing: "the billing desk", ci: "the CI review" };
const joined = (items: readonly string[]) => items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
/** "Reaches: both presses, the billing desk and the CI review." */
export function reachWords(route: string, night = false): string {
  const reach = reachOf(route, night);
  if (!reach.length) return "Reaches: nowhere tonight. Riley's laptop went home with him.";
  const both = reach.includes("day") && reach.includes("evening");
  const named = [...(both ? ["both presses"] : []), ...reach.filter((station) => !both || (station !== "day" && station !== "evening")).map((station) => stationWords[station])];
  return `Reaches: ${joined(named)}${reach.length === 1 && reach[0] === "day" ? " only" : ""}.`;
}

/** The old panel's shelf: one compartment per home (the CI job holds both the print-mode start and the new session). */
export const compartments: readonly { route: Home; label: string; place: string; loads: readonly Station[]; when: string }[] = [
  { route: "project", label: "Project CLAUDE.md", place: "committed with the code", loads: reachOf("project"), when: "every session, on every copy of the code" },
  { route: "personal", label: "Riley's drawer", place: "~/.claude/CLAUDE.md on Riley's laptop", loads: reachOf("personal"), when: "only on Riley's laptop" },
  { route: "rule", label: "Rules folder", place: ".claude/rules with a paths: tag", loads: reachOf("rule"), when: "once Claude reads or edits a file that matches its paths:" },
  { route: "skill", label: "Skills cabinet", place: ".claude/skills/<name>/SKILL.md", loads: reachOf("skill"), when: "its steps load when someone types /release-proofs, or when Claude decides it fits" },
  { route: "criteria", label: "Review criteria", place: "ci/criteria.md, handed to the review", loads: reachOf("criteria"), when: "every CI review reads it" },
  { route: "print", label: "CI job · print mode", place: "claude -p with reading tools only", loads: reachOf("print"), when: "the review runs once and exits on every change" },
  { route: "fresh", label: "CI job · new session", place: "a new claude -p session reviews", loads: reachOf("fresh"), when: "a reviewer without the author's reasoning, on every change" },
];
export const compartmentFor = (route: string) => compartments.find((entry) => entry.route === route) ?? compartments.find((entry) => entry.route === placeHome(route))!;
const placeHome = (route: string): Home => ({ project: "project", drawer: "personal", rules: "rule", skills: "skill", criteria: "criteria", "ci-job": "print",
  "riley-copy": "personal", "dana-file": "personal", "tests-folders": "rule" } as const)[placeOf(route)];

/** Where a card comes up on the floor: the place whose work shows whether its fix landed right. */
export function stationOf(need: Need): Station {
  switch (need.kind as Concept) {
    case "preference": return "day";
    case "paper": return "billing";
    case "drift": case "hung": case "self-review": return "ci";
    default: return "evening";
  }
}

/** What comes off the floor for one card: a good sheet, a sheet someone has to fix up, or a reprint in the bin. */
export type Sheet = "good" | "fixed" | "reprint";
export function sheetOf(outcome: { correct: boolean; stake?: boolean | number }): Sheet {
  return outcome.correct ? "good" : outcome.stake ? "reprint" : "fixed";
}
export const sheetForStep = (step: DayStep<Need>): Sheet => sheetOf({ correct: step.correct, stake: step.stake });

/** At night Riley has gone home: his press is dark and his drawer doesn't load anywhere. */
export const loadsAtNight = (route: string): readonly Station[] => reachOf(route, true);

export const normalEvening = () => printworks.day.normal();
export const electionWeek = () => printworks.day.big();

// ---- Stage 1: three answers about the card in front of you -------------------------------------------------------------

export type Answer = { route: Route; label: string; detail: string };
const kindIndex = (kind: Concept) => printworks.rules.kinds.findIndex(({ id }) => id === kind);
type Pair = readonly [string, string];

/**
 * The one thing in the box: the file or command the card turns on, with at most two facts under it. Facts and symptoms
 * only: the rule that decides the card (the press's drift rule, which files a rule is for) is in "More details", the
 * hints and the result, never in the box.
 */
export function evidenceOf(need: Need): { kind: string; headline: string; lines: readonly (readonly [string, string])[]; raw?: boolean; more: readonly string[] } {
  const r = need.review;
  switch (need.twist) {
    case "import": return { kind: "The shop's CLAUDE.md, committed with the code", headline: "@~/.claude/naming.md", raw: true,
      lines: [["~/.claude/naming.md", "on Riley's laptop only"], ["Dana's crew saved", `${need.order}-${need.product}-final.pdf`]],
      more: ["@ brings another file into CLAUDE.md when Claude starts. ~ is the home folder of whoever's computer it runs on.", "On Dana's copy, /context all lists the shop's ./CLAUDE.md, with no naming line in it."] };
    case "labels-name": return { kind: "Riley's new line, for label proofs only", headline: "“Name label proofs <order>-label-<w>x<h>-v<rev>.pdf.”",
      lines: [["Label code", "everything under packages/labels"], ["Posters and programs", "keep <order>-<product>-v<rev>.pdf"]],
      more: ["The shop's CLAUDE.md already holds the general naming rule, and every session loads it."] };
    case "stock-note": return { kind: "Riley's line, in his ~/.claude/CLAUDE.md today", headline: "“End every proof session by naming the paper stock used.”",
      lines: [["Riley's sessions", "caught a wrong stock on Thursday"], ["Dana's sessions", "never mention the stock"]],
      more: ["Two of last month's three wrong-stock reprints were evening jobs."] };
    case "house-style": return { kind: "Riley's house style, in his notes", headline: "“Use the shop's colour profile. Every PDF gets crop marks.”",
      lines: [["Needed", "on every proof Claude touches, all day"], ["Last night", "two evening posters had no crop marks"]],
      more: ["It's two lines, not a procedure: nothing to run, just facts every proof needs."] };
    case "mm": return { kind: "Lee's line, not filed yet", headline: "“Write every size in millimetres, never inches.”",
      lines: [["Invoice 5208", "quoted the sign size in inches"], ["Label code", "wrote 2 in × 4 in on a barcode"]],
      more: ["Proof tests already use millimetres. Billing, labels and the website code all print sizes too."] };
    case "barcode": return { kind: ".claude/rules/barcodes.md today", headline: "paths: packages/labels/tests/**", raw: true,
      lines: [["About to change", "packages/labels/src/barcode.ts"], ["The check digit", "added in src/barcode.ts, tested in tests/"]], more: [] };
    case "fork": return { kind: "Dana's chat, after /release-proofs", headline: "Preflight report · 2,140 lines",
      lines: [["Dana asked next", "“Is the banner layout done?”"], ["Claude answered", "with three preflight warnings from the release"]],
      more: ["Nobody has seen Claude start a release by itself: the crew always types /release-proofs."] };
    case "categories": return { kind: "The review's criteria today, in ci/criteria.md", headline: "“Flag any misaligned proofs. Point out anything else that looks wrong.”",
      lines: [["Held last night", "7 proofs, none past its drift limit"], ["Its notes", "“colour looks slightly dull” · “font feels heavy”"]],
      more: ["Colour is checked by the press operator on the first sheet. The review is there for drift and wrong stock."] };
    case "schema": return { kind: "ci/review.sh, how the CI review starts", headline: "claude -p \"Review the proof changes\"", raw: true,
      lines: [["Last night", "finished in 4 min; nothing was posted"], ["The job board accepts", "proof, problem and offset fields only"]], more: [] };
    case "integration": return { kind: "ci/review.sh, who does the reviewing", headline: "for f in $CHANGED; do claude -p \"Review $f\"; done", raw: true,
      lines: [["Each run sees", "one changed file, in a new session"], ["Between the two files", r?.mismatch.snippet ?? ""]],
      more: ["docs/order-contract.md defines the order fields both files use."] };
  }
  switch (need.kind) {
    case "convention": return { kind: "Where the naming rule lives today: Riley's ~/.claude/CLAUDE.md", headline: "“Name proofs <order>-<product>-v<rev>.pdf. Never ‘final’.”",
      lines: [["Riley's crew saved", need.good ?? ""], ["Dana's crew saved", `${need.order}-${need.product}-final.pdf`]],
      more: ["Dana's computer has a fresh copy of the shop's shared code and nothing from Riley's laptop.", "On Dana's copy, /context all lists what loaded: the shop's ./CLAUDE.md, with no naming line in it."] };
    case "preference": return { kind: "Riley's line, in his ~/.claude/CLAUDE.md today", headline: "“Keep explanations terse; skip the summary at the end.”",
      lines: [["Riley's sessions", "short answers, no summary"], ["Dana's sessions", "she reads the summary before every release"]],
      more: ["Riley also uses Claude in two other projects of his own."] };
    case "paper": return { kind: "Where the paper-size rule lives today: the shop's CLAUDE.md", headline: "“Every proof uses the stock named in the order.”",
      lines: [["Being edited", need.chore?.file ?? need.file], ["Claude was about to", "add an A3 page-size check to it"]], more: [] };
    case "new-suite": return { kind: ".claude/rules/proofs.md today", headline: "paths: packages/posters/tests/**, packages/programs/tests/**", raw: true,
      lines: [["About to change", need.test ?? need.file], ["Next month", `a ${need.other} package, with its own proof tests`]], more: [] };
    case "release": return { kind: "Riley's release checklist", headline: "~/notes/release-checklist.md, on Riley's laptop",
      lines: [["The steps", "paper size · 3 mm bleed · approval recorded · compare with the approved example"], ["On Dana's copy", "no checklist, nothing to type"]], more: [] };
    case "auto-release": return { kind: "The release Skill's description, in .claude/skills/release-proofs/SKILL.md", headline: "“Release a finished proof once the checks pass.”",
      lines: [["Dana asked", `“Is the proof for ${need.order} ready?”`], ["Then Claude", "started the release itself; Dana paused it"]],
      more: ["The shop's CLAUDE.md already says “Never release unless asked.”"] };
    case "drift": return { kind: "The review's criteria today, in ci/criteria.md", headline: "“Flag any misaligned proofs.”",
      lines: [[r?.ok.id ?? "", `${r?.ok.mm} mm of drift · held`], [`The ${r?.component} spec`, `type-to-trim margin ${r?.margin} mm`]], more: [] };
    case "hung": return need.variant === "keypress"
      ? { kind: "ci/review.sh, how the CI review starts", headline: "claude \"Review the proof changes\"", raw: true,
        lines: [["Last night", "sat 60 min, then someone cancelled it"], ["The CI runner", "no keyboard, nobody watching"]], more: [] }
      : { kind: "ci/review.sh, how the CI review starts", headline: "claude -p \"Review the proof changes\" --allowedTools \"Read,Grep,Glob,Edit\"", raw: true,
        lines: [["Last night", "edited src/poster/layout.ts in the commit under review"], ["The shop's settings", "approve Edit without asking (.claude/settings.json)"]], more: [] };
    case "self-review": return { kind: "ci/review.sh, who does the reviewing", headline: "claude -p --resume \"$AUTHOR_SESSION\" \"Review your changes\"", raw: true,
      lines: [["--resume $AUTHOR_SESSION", "continues the session that wrote the change"], ["Between the two files", r?.mismatch.snippet ?? ""]], more: [] };
  }
}

/** A twist's three answers, right first (two wordings each, by pick). */
function twistAnswers(need: Need, a: (route: Route, one: Pair, two: Pair) => Answer): readonly Answer[] {
  switch (need.twist) {
    case "import": return [
      a("project", ["Write the rule itself into CLAUDE.md", "The shop's file holds the line, not a pointer."], ["Commit the naming line itself, in full", "./CLAUDE.md holds the words, not an @ path."]),
      a("import", ["Keep the import; it's in the shop's CLAUDE.md", "@~/.claude/naming.md is already committed."], ["Leave the shop's CLAUDE.md as it is", "It already points at the naming file."]),
      a("copies", ["Copy naming.md into everyone's home folder", "So the import finds it on each computer."], ["Give each person their own naming.md", "One in each ~/.claude folder."]),
    ];
    case "labels-name": return [
      a("rule", ["A rules file that loads for one package", ".claude/rules/labels.md, paths: packages/labels/**"], ["Tagged to load for that code only", "paths: packages/labels/** in .claude/rules"]),
      a("project", ["In the shop's CLAUDE.md, by the naming rule", "Label proofs and every other proof read it."], ["Add it to the shop's CLAUDE.md", "Every copy loads it at start, labels included."]),
      a("copies", ["In each person's own instructions file", "One line per laptop, in ~/.claude."], ["Paste it into each person's own file", "Everyone's home folder gets the label line."]),
    ];
    case "stock-note": return [
      a("project", ["In the project's committed CLAUDE.md", "Every copy loads it at start."], ["Commit it with the shared code", "Every crew's sessions end the same way."]),
      a("personal", ["Leave it in Riley's own ~/.claude/CLAUDE.md", "His computer loads it for every project."], ["In Riley's own ~/.claude/CLAUDE.md", "His computer only, in all his projects."]),
      a("local", ["In CLAUDE.local.md beside the code", "Only Riley's copy of this project loads it."], ["Move it to this project's CLAUDE.local.md", "It stays private to his copy here."]),
    ];
    case "house-style": return [
      a("project", ["Both lines in CLAUDE.md", "The shop's file: every session, every copy."], ["In the shop's committed CLAUDE.md", "Every session has both lines from the start."]),
      a("skill", ["A shop Skill, /house-style", "Its lines load when someone runs it."], ["Committed as .claude/skills/house-style", "Anyone on any copy can type /house-style."]),
      a("personal", ["In Riley's own ~/.claude files", "Where his other habits already live."], ["Kept in Riley's home folder", "His ~/.claude/CLAUDE.md, on his laptop."]),
    ];
    case "mm": return [
      a("project", ["In the shop's committed CLAUDE.md", "Loaded in all sessions, whatever the file."], ["With the shop's always-loaded instructions", "./CLAUDE.md loads for any file at all."]),
      a("rule", ["Beside the paper rule, for proof tests", ".claude/rules, paths: **/proof*.test.ts"], ["A rules file tagged for proof tests", "Same paths: as the paper rule."]),
      a("subdir", ["A CLAUDE.md in each package's tests folder", "Loads when Claude works in a tests folder."], ["A CLAUDE.md per tests folder", "Each tests folder gets its own copy."]),
    ];
    case "barcode": return [
      a("rule", ["Labels' src and tests alike", "paths: packages/labels/**"], ["Everything under packages/labels, both folders", "paths: packages/labels/**"]),
      a("byname", ["Proof tests by their file name", "paths: **/proof*.test.ts"], ["Any file named proof*.test.ts", "Like the paper rule's paths:"]),
      a("broad", ["Every tests folder, packages/labels/tests too", "paths: **/tests/**"], ["Any tests folder in any package", "paths: **/tests/**, labels included"]),
    ];
    case "fork": return [
      a("skill", ["Run it in its own subagent", "SKILL.md: context: fork"], ["Keep its work out of Dana's chat", "context: fork in SKILL.md"]),
      a("manual", ["Stop Claude starting it by itself", "SKILL.md: disable-model-invocation: true"], ["Only a person may start a release", "In SKILL.md: disable-model-invocation: true"]),
      a("hidden", ["Turn off the /release-proofs command", "user-invocable: false in SKILL.md"], ["Hide it from the / menu entirely", "SKILL.md: user-invocable: false"]),
    ];
    case "categories": return [
      a("criteria", ["Name what to flag and skip", "Drift and wrong stock count; taste notes don't."], ["List the problems that count", "With examples of what to leave alone."]),
      a("limit", ["Let each product's spec set the limit", "Half its margin; report how far off it is."], ["A drift limit worked out per component", "From its own spec, with the measured drift."]),
      a("confidence", ["Flag only what it's sure about", "“Only report high-confidence findings.”"], ["Only findings it's highly confident in", "Leave out anything it's unsure of."]),
    ];
    case "schema": return [
      a("print", ["Let the CLI enforce the reply's shape", "--json-schema board.json, the job board's fields"], ["Output in the board's own fields", "--json-schema board.json"]),
      a("addp", ["Start it in print mode: claude -p", "Runs the prompt once, then exits."], ["Add -p to the command", "claude -p \"Review the proof changes\""]),
      a("project", ["Tell it in CLAUDE.md to answer in JSON", "The CI run loads that file too."], ["Add ‘reply in JSON only’ to CLAUDE.md", "CI loads the shop's CLAUDE.md too."]),
    ];
    case "integration": return [
      a("fresh", ["Add one pass over both files together", "Given docs/order-contract.md as well."], ["Both files, side by side", "With the order contract open."]),
      a("perfile", ["A new session for each file's review", "No --resume, so nothing grades its own work."], ["Keep each file in its own fresh session", "Never resumed from the author's session."]),
      a("strict", ["Tell each file's review to be much stricter", "“Review as a strict, sceptical critic.”"], ["Make every per-file review harsher", "Each told to find at least three bugs."]),
    ];
    default: return [];
  }
}

/**
 * The three answers on a card, right answer first: the right fix and two real misconceptions, each worded as an answer
 * to the card's question. Two wordings per answer (by pick), so the right one never reads the same twice in a row.
 */
export function answersFor(need: Need): readonly Answer[] {
  const v = need.pick % 2;
  const a = (route: Route, one: Pair, two: Pair): Answer => { const [label, detail] = v ? two : one; return { route, label, detail }; };
  if (need.twist) return twistAnswers(need, a);
  switch (need.kind) {
    case "convention": return [
      a("project", ["In the shop's committed CLAUDE.md", "Every copy loads it at start."], ["Commit it with the shared code", "The project's CLAUDE.md, on every copy."]),
      a("copies", ["In each person's own CLAUDE.md", "Everyone's ~/.claude/CLAUDE.md gets the line."], ["Paste it into each person's own file", "A line in everyone's ~/.claude/CLAUDE.md."]),
      a("local", ["In CLAUDE.local.md beside the code", "Only Riley's copy of this project loads it."], ["In CLAUDE.local.md at the project root", "Right beside the shared code."]),
    ];
    case "preference": return [
      a("personal", ["In Riley's own ~/.claude/CLAUDE.md", "His computer only, in all his projects."], ["Leave it in his home-folder CLAUDE.md", "His computer loads it for every project."]),
      a("project", ["In the shop's committed CLAUDE.md", "Every copy loads it at start."], ["Share it in the shop's CLAUDE.md", "Every crew gets the same short answers."]),
      a("local", ["In CLAUDE.local.md beside the code", "Only Riley's copy of this project loads it."], ["Move it to this project's CLAUDE.local.md", "It stays private to his copy here."]),
    ];
    case "paper": return [
      a("rule", ["A rules file for proof tests", ".claude/rules/proofs.md, with paths:"], ["In .claude/rules, tagged for proof tests", "Loads when one is read or edited."]),
      a("subdir", ["A CLAUDE.md in each package's tests folder", "Loads when Claude works in a tests folder."], ["A CLAUDE.md per tests folder", "Each tests folder gets its own copy."]),
      a("skill", ["Inside the release Skill's steps", "Release checks run then anyway."], ["As a step in the /release-proofs Skill", "Checked at each release."]),
    ];
    case "new-suite": return [
      a("rule", ["Match the file name, any package", "paths: **/proof*.test.ts"], ["Match the name, whichever package", "paths: **/proof*.test.ts"]),
      a("folders", ["Add packages/labels/tests/** to the folder list", "And packages/tickets/tests/** next month."], ["Each package's tests folder, listed", "packages/labels/tests/** joins the list."]),
      a("broad", ["Every file in any tests folder", "paths: **/tests/**"], ["Anything under any tests folder at all", "paths: **/tests/**"]),
    ];
    case "release": return [
      a("skill", ["A shop Skill, started by name", "/release-proofs runs the steps, example beside it."], ["Committed as .claude/skills/release-proofs", "Anyone on any copy types /release-proofs."]),
      a("project", ["Pasted into the shop's CLAUDE.md file", "Every session has the steps from the start."], ["In the shop's CLAUDE.md, word for word", "Claude sees every step in every session."]),
      a("personal", ["Riley's own Skill, in ~/.claude/skills", "/release-proofs, set up on his laptop."], ["As a Skill in Riley's home folder", "He types /release-proofs and it runs."]),
    ];
    case "auto-release": return [
      a("skill", ["Stop Claude starting it by itself", "SKILL.md: disable-model-invocation: true"], ["Only a person may start a release", "In SKILL.md: disable-model-invocation: true"]),
      a("hidden", ["Turn off the /release-proofs command", "user-invocable: false in SKILL.md"], ["Hide it from the / menu entirely", "SKILL.md: user-invocable: false"]),
      a("project", ["Say it more firmly in CLAUDE.md", "“NEVER release unless asked.” in capitals"], ["Put it in capitals in CLAUDE.md", "“NEVER release unless asked.”"]),
    ];
    case "drift": return [
      a("criteria", ["Each product's spec sets the limit", "Half its margin; report how far off it is."], ["A limit worked out per component", "From its own spec, with the measured drift."]),
      a("fixed", ["Hold any drift over 2 mm", "One clear number for every proof."], ["A flat 2 mm limit for all proofs", "Simple for the crew to check by eye."]),
      a("confidence", ["Flag only what it's sure about", "“Only report high-confidence findings.”"], ["Only findings it's highly confident in", "Leave out anything it's unsure of."]),
    ];
    case "hung": {
      const w = Math.floor(need.pick / 2) % 2;
      const two = (one: Pair, other: Pair) => w ? other : one;
      if (need.variant === "keypress") return [
        { route: "print", ...pair(two(["Start it in print mode: claude -p", "Runs the prompt once, then exits."], ["Add -p to the command", "Print mode: answers once, then exits."])) },
        { route: "timeout", ...pair(two(["Give the job three hours, not one", "Slow reviews get time to finish."], ["Raise the job's timeout to 3 hours", "So a slow review isn't cut off."])) },
        { route: "noprompt", ...pair(two(["Turn off its permission prompts", "--permission-mode dontAsk: nothing asks first."], ["Run it with --permission-mode dontAsk", "No tool will stop to ask."])) },
      ];
      return [
        { route: "print", ...pair(two(["Give the run reading tools only", "claude -p --tools \"Read,Grep,Glob\" in ci/review.sh"], ["Take Edit out of the run entirely", "--tools \"Read,Grep,Glob\", nothing that writes"])) },
        { route: "allowlist", ...pair(two(["Pre-approve only Read, Grep and Glob", "--allowedTools \"Read,Grep,Glob\""], ["Leave Edit off the approved list", "--allowedTools \"Read,Grep,Glob\" in ci/review.sh"])) },
        { route: "project", ...pair(two(["Add ‘never edit during review’ to CLAUDE.md", "The CI run loads that file too."], ["Tell it in CLAUDE.md not to edit", "CI loads the shop's CLAUDE.md too."])) },
      ];
    }
    case "self-review": return [
      a("fresh", ["A new session with the contract", "Both files, none of the author's reasoning."], ["A separate run that never wrote it", "Given both files and docs/order-contract.md."]),
      a("strict", ["Keep resuming; ask for a harsher review", "“Review as a strict, sceptical critic.”"], ["The same session, but ruthless", "Same resumed session, told to find three bugs."]),
      a("twice", ["Resume it twice; post what both runs find", "Two looks from the same session."], ["The same session, two passes in a row", "Post only what both passes agree on."]),
    ];
  }
}
const pair = ([label, detail]: Pair) => ({ label, detail });

/** The answers in the order the box shows them: the right one moves through all three places across cards and kinds. */
export function arrangedAnswers(need: Need): readonly Answer[] {
  const list = answersFor(need);
  const turn = (need.pick + Math.max(0, kindIndex(need.kind)) + (need.twist ? 1 : 0)) % list.length;
  return [...list.slice(turn), ...list.slice(0, turn)];
}

/** What a card looks like it's about (a twist looks like the kind it stands in for), for the question's wording. */
const looksLike = (need: Need): Concept => need.twist
  ? (Object.entries(twistsOfLook).find(([, list]) => list.includes(need.twist!))?.[0] as Concept | undefined) ?? need.kind
  : need.kind;
const twistsOfLook: Readonly<Partial<Record<Concept, readonly string[]>>> = {
  convention: ["import", "labels-name"], preference: ["stock-note"], release: ["house-style"], paper: ["mm"], "new-suite": ["barcode"],
  "auto-release": ["fork"], drift: ["categories"], hung: ["schema"], "self-review": ["integration"],
};

/** The question on each card: about this card, never naming the move, worded two or three ways so it doesn't name the kind. */
export function questionOf(need: Need): string {
  const pools: Record<Concept, readonly string[]> = {
    convention: ["Where should it live?", "Which file should hold it?", "Where does it belong?"],
    preference: ["Where should it live?", "Which file should hold it?", "Where does it belong?"],
    paper: ["Where should it live?", "Which file should hold it?", "Where does it belong?"],
    release: ["Where should it live?", "Which file should hold it?", "Where does it belong?"],
    "new-suite": ["Which files should the rule load for?", "What should its paths: say?"],
    "auto-release": ["What should change in the Skill?", "Which change fixes this?"],
    drift: ["What should the review's criteria say?", "How should ci/criteria.md change?"],
    hung: ["What should change in how the review runs?", "Which change to ci/review.sh fixes it?"],
    "self-review": ["Who, or what, should review this change?", "Which review setup catches this?"],
  };
  const pool = pools[looksLike(need)];
  return pool[Math.floor(need.pick / 2) % pool.length];
}

/** Where to look, then the rule. Neither hands over the answer's words. */
export function hintsOf(need: Need): readonly string[] {
  switch (need.twist) {
    case "import": return ["What does ~ mean on Dana's computer, and is naming.md there?", "A rule the whole shop follows should be written where every copy carries it, not in a file one person has."];
    case "labels-name": return ["Which files is this naming line about, and where do they all live?", "A line about one part of the code can load only when Claude works there."];
    case "stock-note": return ["Who benefits from this line, and whose sessions have it now?", "Something that helps every crew is a shop rule, even if it started as one person's habit."];
    case "house-style": return ["Is this a procedure someone runs, or something every proof needs all the time?", "Short facts every session needs are loaded from the start; steps run at one moment are kept until called."];
    case "mm": return ["Which files print a size? Just proof tests, or more?", "A rule that applies to every file belongs where every session loads it, not where only some files trigger it."];
    case "barcode": return ["Which file is Claude about to change, and does the pattern reach it?", "Match the files the rule is about. Here that's one package, all of it."];
    case "fork": return ["How did the release start, and where did its report end up?", "Who may start a Skill and where its work happens are separate settings."];
    case "categories": return ["Read the review's notes. Were these proofs past the press's limits, or something else?", "Criteria work when they name which problems to report and which to leave out, with an example of each."];
    case "schema": return ["The review finished. What did the job board get, and what does it accept?", "When a program reads the review's output, have the CLI check it against a schema rather than asking nicely."];
    case "integration": return ["How much of the change does each review run see?", "A mismatch between two files only shows to a reviewer that reads both, against the agreement between them."];
  }
  switch (need.kind) {
    case "convention": return ["Look at where the rule lives. Whose computer is that file on, and is it on Dana's?",
      "A rule the whole shop follows belongs with what the shop shares, so nobody has to keep their own version in step."];
    case "preference": return ["Who asked for short answers, and who relies on the summary?",
      "One person's taste stays with that person, wherever they use Claude."];
    case "paper": return ["Which files is the rule about, and which file is open right now? More details has Lee's note.",
      "Today's spot loads everywhere. Follow one kind of file wherever it sits, new folders too."];
    case "new-suite": return ["Compare the file Claude's about to change with the folders the rule lists.",
      "Next month's package won't be on any list yet, and billing's tests must stay out. Look for a pattern only proof tests share."];
    case "release": return ["Is this something Claude needs all the time, or steps someone runs at release time?",
      "Release-time steps should wait until they're called, and be there for every crew, not one laptop."];
    case "auto-release": return ["There are two ways a Skill starts: someone types its name, or Claude decides a question matches its description. Which one happened?",
      "Something with real effects needs a setting in the Skill itself. A line in a file is a request Claude usually follows."];
    case "drift": return ["How much drift does the press accept for this product? More details has the press's rule.",
      "The press accepts up to half each component's margin. A limit has to come from each spec, and the review should show what it measured."];
    case "hung": return need.variant === "keypress"
      ? ["Look at how the job starts. Who is there to answer if Claude waits for input?", "Nobody in CI can type a reply. Use the mode made for scripts, which ends by itself."]
      : ["Which tools can the review still reach, and what already approves Edit?", "Approving a tool and having it are separate switches. A reviewer shouldn't have anything that writes."];
    case "self-review": return ["Who is doing the reviewing, and what does it already believe about this change?",
      "A reviewer that wrote the change tends to agree with itself. Stronger wording or a second look from the same place doesn't fix that."];
  }
}

/** The rule behind the right move, said after it (the variant decides which half of the CI lesson it was). */
export function ruleOf(kind: Concept, need?: Need): string {
  switch (need?.twist) {
    case "import": return "An @ import loads whatever file it points at, on each computer. A file in Riley's home folder exists only on his laptop, so the shop's rule is written into the committed CLAUDE.md itself.";
    case "labels-name": return "A rules file whose paths: names the labels package loads only for label code, on every copy of the shop's code.";
    case "stock-note": return "A line every crew should follow belongs in the committed CLAUDE.md, even if it began as one person's habit.";
    case "house-style": return "Short standards every session needs go in the committed CLAUDE.md, which loads at start. A Skill's body loads only when it's run.";
    case "mm": return "A rule for every file goes in the committed CLAUDE.md, which every session loads. Path rules are for one kind of file.";
    case "barcode": return "When a rule is about one package, a glob on that package (packages/labels/**) is the right reach. A file-name glob suits files spread across packages.";
    case "fork": return "context: fork runs a Skill in its own subagent: its long work stays there and only the result comes back. Typing /release-proofs still works.";
    case "categories": return "Explicit criteria say which problems to report and which to skip, with examples, so the review stops flagging taste.";
    case "schema": return "--output-format json with --json-schema returns the reply checked against the schema, in structured_output. A request in the prompt or CLAUDE.md isn't checked.";
    case "integration": return "Per-file reviews catch local problems. A separate pass that reads both files against the contract catches what sits between them.";
  }
  switch (kind) {
    case "convention": return "The shop's rules go in the CLAUDE.md committed with the code: every copy loads it. (Exam term: project scope.)";
    case "preference": return "A preference for all of Riley's projects lives in his own ~/.claude/CLAUDE.md. (Exam term: user scope.)";
    case "paper": return "A rules file with paths: loads when Claude reads or edits a matching file, in any folder, and stays out of billing work.";
    case "new-suite": return "A glob on the file's name (**/proof*.test.ts) covers proof tests in any package, new ones too.";
    case "release": return "A procedure people run by name is a Skill committed in .claude/skills/: any copy can type /release-proofs. (The older .claude/commands/release-proofs.md does the same.)";
    case "auto-release": return "With disable-model-invocation: true, Claude can't start the Skill on its own; typing /release-proofs still works.";
    case "drift": return "Explicit criteria name the limit from each spec (half its margin) and the evidence to report, so allowed proofs pass. (Exam term: explicit review criteria.)";
    case "hung": return need?.variant === "edit"
      ? "--tools sets which built-in tools the run has. --allowedTools only skips the approval prompt, and the shop's settings approve Edit anyway."
      : "claude -p (print mode) runs the prompt once and exits: nothing waits for a keypress.";
    case "self-review": return "A new session, without the author's reasoning and handed both files plus the contract, catches the mismatch. (Exam term: an independent review instance.)";
  }
}

/** The skill line's plain rule (every side of the kind's lesson, since it covers every card of the kind). */
export function skillRuleOf(kind: Concept): string {
  switch (kind) {
    case "convention": return "The shop's rules are written into the committed CLAUDE.md: every copy loads it. Not a pointer to one person's file, not a copy per person.";
    case "paper": return "A rules file with paths: loads only for matching files; a rule for every file goes in the committed CLAUDE.md.";
    case "new-suite": return "Glob what the rule is about: a file name for files spread across packages, a package folder for a rule about one package.";
    case "auto-release": return "disable-model-invocation: true stops Claude starting a Skill; context: fork keeps a Skill's long work out of the chat.";
    case "drift": return "Explicit criteria name the limit from each spec and which problems count, with the evidence to report.";
    case "hung": return "In CI, start the review with claude -p, give it only reading tools with --tools (--allowedTools only pre-approves), and check a reply programs read with --json-schema.";
    case "self-review": return "A reviewer without the author's reasoning, given both files and the contract, catches what self-review and per-file passes miss.";
    default: return ruleOf(kind);
  }
}

/** What to look for on each kind, in the day's recap while its exam questions are open (never the rule). */
export const clues: Readonly<Record<Concept, string>> = {
  convention: "Whose computer the instruction actually reaches.",
  preference: "Who asked for it, and who it would reach.",
  paper: "Which files the rule is about, and which one is open.",
  "new-suite": "The files the rule is about against the pattern.",
  release: "Whether it's needed all the time or run by name.",
  "auto-release": "How the Skill started, and where its work landed.",
  drift: "What the review held, against what the press accepts.",
  hung: "How the job starts, what it can touch, and who reads its reply.",
  "self-review": "Who is reviewing, and how much of the change it sees.",
};

export const practise: Readonly<Record<Concept, string>> = {
  convention: "a shop rule kept on one laptop", preference: "one person's preference", release: "a checklist retyped from memory",
  paper: "a rule loading for the wrong files", "new-suite": "a rule's paths: that miss files", "auto-release": "a Skill that starts or runs in the wrong place",
  drift: "a review holding what the press accepts", hung: "a CI review that can't run unattended", "self-review": "a review that can't see the problem",
};

/** When the card's speaker proposed this wrong fix and also explains the miss (the CI cards, all Noel's), the note owns it. */
function owned(need: Need, route: string): string {
  // Noel and Lee explain the kinds they also raise, so when their own suggestion was the miss, they say so first.
  if (need.pick % 3 !== 1 || (need.from !== "Noel Park" && need.from !== "Lee Morgan")) return "";
  const mine: Record<string, string> = {
    "drift:fixed": "My 2 mm line suited the poster and nothing else. ", "drift:limit": "Tightening the drift limit was my idea, and drift wasn't the problem. ",
    "hung:timeout": "More time was my idea, and it doesn't help. ", "hung:allowlist": "Pre-approving was my idea, and approving isn't removing. ",
    "hung:addp": "I wanted print mode, and it was already on. ", "self-review:strict": "Harsher was my idea, and wording doesn't change who's reviewing. ",
    "paper:subdir": "A copy per tests folder was my idea, and a tests folder holds more than proof tests. ",
    "new-suite:folders": "Adding the folder was my idea, and the list needs adding to again next month. ",
    "convention:rule": "Filing it with the paper rule was my idea, and sizes get written far outside proof tests. ",
    "new-suite:byname": "Tagging it by proof-test name was my idea, and barcodes are made in src. ",
  };
  return mine[`${need.kind}:${route}`] ?? "";
}

/** Why a miss went wrong, from this card and the answer picked (undefined: the pack's concept note). The explainer is
 *  pack.people.why(kind), and none of these names them. */
export function missNoteOf(need: Need, route: string): string | undefined {
  const r = need.review;
  const own = owned(need, route);
  switch (`${need.twist ?? ""}:${route}`) {
    case "import:import": return "~ is the home folder of whoever's computer it is. On Dana's computer there's no naming.md, so the import brings in nothing. Write the line itself into the committed CLAUDE.md.";
    case "import:copies": return "A copy in every home folder is still one copy per computer, and they drift apart the day the rule changes. The committed CLAUDE.md carries one version to every copy.";
    case "labels-name:project": return "In the shop's CLAUDE.md it loads in every session, poster and program work too. A rules file with paths: packages/labels/** loads only for label code.";
    case "labels-name:copies": return "A copy in everyone's own file loads in all their work, posters too, and the copies drift apart. A committed rules file tagged for packages/labels does neither.";
    case "stock-note:personal": return "In Riley's own file it helps only Riley's sessions, and the evening crew is where wrong stock slipped through. A shop rule goes in the committed CLAUDE.md.";
    case "stock-note:local": return "CLAUDE.local.md is Riley's own note for this project, kept out of git, so Dana's crew never gets it. A shop rule goes in the committed CLAUDE.md.";
    case "house-style:skill": return "A Skill's body loads only when someone runs it or Claude decides it fits, so ordinary edits went without the two lines. Short standards every session needs go in the committed CLAUDE.md.";
    case "house-style:personal": return "Kept on Riley's laptop, the evening crew never had the lines. The committed CLAUDE.md reaches every copy.";
    case "mm:rule": return "Tagged for proof tests, it loaded only when one was open, and the inches were in billing and label code. A rule for every file goes in the CLAUDE.md every session loads.";
    case "mm:subdir": return "A tests-folder CLAUDE.md loads only for files in that folder, and the inches were in src/. A rule for every file goes in the committed CLAUDE.md.";
    case "barcode:byname": return "**/proof*.test.ts matches proof tests in every package and never barcode.ts, where the barcodes are made. This rule is about one package: packages/labels/**.";
    case "barcode:broad": return "**/tests/** matches every tests folder, billing's too, and misses the labels source code. packages/labels/** covers the labels package and nothing else.";
    case "fork:manual": return "disable-model-invocation decides who may start the Skill, and a person already did. Where its work lands is a separate setting: context: fork runs it in its own subagent.";
    case "fork:hidden": return "user-invocable: false takes the command away from people, and the report still fills the chat when it runs. context: fork keeps the Skill's work in its own subagent.";
    case "categories:limit": return `${own}These proofs weren't held for drift; they were held for taste. Criteria have to say which kinds of problem count, not just how much drift.`;
    case "categories:confidence": return "Confidence isn't a category: the review was sure the colour looked dull. Say which problems count, and give an example of what to leave alone.";
    case "schema:addp": return `${own}It was already running with -p and finishing on its own. The problem was the reply's shape: --json-schema has the CLI check it against the board's fields.`;
    case "schema:project": return "A line in CLAUDE.md is a request Claude usually follows; nothing checks the reply. --json-schema makes the CLI check it.";
    case "integration:perfile": return "Each file already had a fresh reviewer; none of them saw the other file. Add a pass that reads both, with the order contract.";
    case "integration:strict": return "A stricter review of one file still sees one file. The mismatch is between the two: a pass across both, with the contract, finds it.";
  }
  if (need.twist) return undefined;
  switch (`${need.kind}:${route}`) {
    case "convention:copies": return "A copy in everyone's own file is a copy per computer, and they drift apart the day the rule changes. The shop's rules belong in the CLAUDE.md committed with the code.";
    case "convention:local": return "CLAUDE.local.md stays on Riley's laptop for this project, and the docs say to keep it out of git, so Dana's copy never gets it. A rule for the whole shop goes in the committed CLAUDE.md.";
    case "preference:project": return "In the shop's CLAUDE.md the terse line reached every session, mine included, and I read that summary before each release. Riley's taste stays in his own ~/.claude/CLAUDE.md.";
    case "preference:local": return "CLAUDE.local.md covers only this project, so Riley's other projects lost the line. His own ~/.claude/CLAUDE.md covers all of them, and only him.";
    case "paper:subdir": return "A CLAUDE.md in a tests folder loads for every file in that folder, billing's and barcode tests too, and a new package has none until someone adds one. A rules file with paths: follows the proof tests themselves.";
    case "paper:skill": return "In the release Skill, the paper rule loads only during a release, so proof tests written before then miss it. A rules file with paths: loads whenever a proof test is read or edited.";
    case "new-suite:folders": return `A list of folders covers only the packages someone remembered to add, and the ${need.other} package wasn't on it. A glob on the file name, **/proof*.test.ts, covers every package.`;
    case "new-suite:broad": return "**/tests/** matches every tests folder, billing's too. A glob on the file name, **/proof*.test.ts, matches only proof tests.";
    case "release:project": return "Pasted into CLAUDE.md, the checklist loads in every session and still isn't a step anyone runs. A procedure people run by name is a Skill committed in .claude/skills.";
    case "release:personal": return "A Skill in my ~/.claude/skills lives on my laptop only. Committed in the shop's .claude/skills, it's on every copy.";
    case "auto-release:project": return "A line in CLAUDE.md is a request Claude usually follows, not a switch. disable-model-invocation: true in SKILL.md takes the Skill out of Claude's own hands, and /release-proofs still works.";
    case "auto-release:hidden": return "user-invocable: false hides the command from people and leaves the Skill to Claude: the opposite. disable-model-invocation: true is the setting that stops Claude starting it.";
    case "drift:fixed": return r ? (r.component === "poster"
      ? `${own || "2 mm happens to match the poster: half its 4 mm margin. "}Thursday's sticker sheet has a 3 mm margin, so S-2 at 1.8 mm should have been held, and 2 mm let it through. Take the limit from each spec.`
      : `${own}A flat 2 mm suits the poster's 4 mm margin and nothing else. The ${r.component}'s ${r.margin} mm margin allows ${r.margin / 2} mm. Take the limit from each spec: half its margin.`) : undefined;
    case "drift:confidence": return "How sure the review feels isn't a limit: it held an allowed proof with full confidence. Name the limit from the spec, and ask for the measured offset.";
    case "hung:timeout": return `${own}More time doesn't help when nobody can press a key. claude -p runs the prompt once and exits.`;
    case "hung:noprompt": return "Permission prompts weren't what it waited on: claude \"…\" starts a live chat that waits for the next message. claude -p answers once and exits.";
    case "hung:allowlist": return need.variant === "edit"
      ? `${own}--allowedTools only skips the approval prompt, and the shop's settings already approve Edit. --tools "Read,Grep,Glob" leaves the run without Edit at all.`
      : "Print mode let it finish, but --allowedTools only skips the approval prompt, and the settings still approve Edit. --tools \"Read,Grep,Glob\" takes Edit away.";
    case "hung:project": return need.variant === "edit"
      ? "CLAUDE.md can tell the review what to check, but it can't take a tool away. --tools \"Read,Grep,Glob\" leaves the run without Edit."
      : "CLAUDE.md can tell the review what to check, but it can't change how the job starts. claude -p runs once and exits.";
    case "self-review:strict": return `${own || "Harsher wording doesn't change who's reviewing: "}the session still holds the author's reasoning about the field names. A new session, given both files and the contract, doesn't.`;
    case "self-review:twice": return "Two runs from the same resumed session share the same blind spot, so they agree. A new session that never wrote the change, given both files and the contract, sees the mismatch.";
    default: return undefined;
  }
}

/** What the CI kiosk's screen shows for a CI card: the job's command, then what the run did (null before the move). The
 *  status is in sentence case for the result line; the kiosk draws it in capitals. */
export function kioskOf(need: Need, route: string | null): { command: string; status: string; tone: "good" | "bad" | null } | null {
  const r = need.review;
  if (!r) return null;
  const right = route !== null && route === printworks.correctRoute(need);
  switch (need.twist) {
    case "categories": {
      const command = "claude -p --append-system-prompt-file ci/criteria.md";
      if (route === null) return { command, status: "Holding 7 · ‘colour looks dull’", tone: "bad" };
      if (right) return { command, status: "Passed 7 · held 1 for wrong stock", tone: "good" };
      if (route === "confidence") return { command, status: "Held 6 · very confident", tone: "bad" };
      return { command, status: "Held 6 · ‘font feels heavy’", tone: "bad" };
    }
    case "schema": {
      const old = "claude -p \"Review the proof changes\"";
      if (route === null) return { command: old, status: "Done · the board rejected the reply", tone: "bad" };
      if (right) return { command: "claude -p --output-format json --json-schema board.json", status: "Done · 3 findings posted", tone: "good" };
      if (route === "project") return { command: old, status: "Tuesday · the board rejected the reply", tone: "bad" };
      return { command: old, status: "Done · the board rejected the reply", tone: "bad" };
    }
    case "integration": {
      const old = "for f in $CHANGED; do claude -p \"Review $f\"; done";
      if (route === null) return { command: old, status: "Passed · passed", tone: null };
      if (right) return { command: "claude -p \"Review both files against docs/order-contract.md\"", status: `Held · ${r.mismatch.id} ${r.mismatch.snippet}`, tone: "good" };
      if (route === "strict") return { command: old, status: "Passed · 9 notes", tone: "bad" };
      return { command: old, status: "Passed · passed", tone: "bad" };
    }
  }
  switch (need.kind) {
    case "drift": {
      const command = "claude -p --append-system-prompt-file ci/criteria.md";
      if (route === null) return { command, status: `Holding ${r.ok.id} · ${r.ok.mm} mm off`, tone: "bad" };
      if (right) return { command, status: `Passed ${r.ok.id} · held ${r.bad.id} at ${r.bad.mm} mm`, tone: "good" };
      if (route === "fixed") return r.component === "poster" ? { command, status: "Passed P-1 · held P-2 (posters only)", tone: null }
        : r.component === "sticker sheet" ? { command, status: "Passed S-2 · 1.8 mm off", tone: "bad" } : { command, status: "Held B-1 · 4 mm off", tone: "bad" };
      if (route === "confidence") return { command, status: `Held ${r.ok.id} · very confident`, tone: "bad" };
      return { command, status: `Held ${r.ok.id} · ${r.ok.mm} mm off`, tone: "bad" };
    }
    case "hung": {
      if (need.variant === "keypress") {
        const old = "claude \"Review the proof changes\"";
        if (route === null) return { command: old, status: "Waiting for input", tone: "bad" };
        if (right) return { command: "claude -p \"Review the proof changes\"", status: "Done in 4 min · 0 files changed", tone: "good" };
        if (route === "timeout") return { command: old, status: "Waiting for input · 3:00:00", tone: "bad" };
        if (route === "noprompt") return { command: "claude --permission-mode dontAsk \"Review…\"", status: "Waiting for the next message", tone: "bad" };
        if (route === "allowlist") return { command: "claude -p --allowedTools \"Read,Grep,Glob\"", status: "Done · Edit still approved", tone: null };
        return { command: old, status: "Waiting for input · 60:00", tone: "bad" };
      }
      const old = "claude -p --allowedTools \"Read,Grep,Glob,Edit\"";
      if (route === null) return { command: old, status: "Last run edited src/poster/layout.ts", tone: "bad" };
      if (right) return { command: "claude -p --tools \"Read,Grep,Glob\"", status: "Done in 4 min · 0 files changed", tone: "good" };
      if (route === "allowlist") return { command: "claude -p --allowedTools \"Read,Grep,Glob\"", status: "Edited src/poster/layout.ts", tone: "bad" };
      return { command: old, status: "Edited src/poster/layout.ts", tone: "bad" };
    }
    case "self-review": {
      const old = "claude -p --resume \"$AUTHOR_SESSION\"";
      if (route === null) return { command: old, status: "Reviewing its own change", tone: null };
      if (right) return { command: "claude -p \"Review against docs/order-contract.md\"", status: `Held · ${r.mismatch.id} ${r.mismatch.snippet}`, tone: "good" };
      if (route === "strict") return { command: old, status: "Passed · 8 nits", tone: "bad" };
      if (route === "twice") return { command: `${old} ×2`, status: "Passed · passed", tone: "bad" };
      return { command: old, status: "Passed", tone: "bad" };
    }
    default: return null;
  }
}

// ---- Stage 2: the shop's files, one page per place ------------------------------------------------------------------

export type PageId = "scope" | "paper" | "release" | "criteria" | "ci";
export type PageRow = { kind: Concept; name: string; options: readonly { route: Route; label: string }[];
  /** The old setup, when it is one of the options. */
  today?: Route;
  /** The old setup, said in a line, when it isn't one of the options. */
  todayNote?: string };
export type ShelfPage = { id: PageId; name: string; room: string; place: ShelfPlace | "kiosk"; line: string; question: string; hint: string; rows: readonly PageRow[] };

/** Five pages, one per place on the shelf; each choice offers that kind's answers from the floor, by their labels. */
export const pages: readonly ShelfPage[] = [
  { id: "scope", name: "Whose file it's in", room: "the top of the shelf and Riley's drawer", place: "project",
    line: "Election week I take my laptop home. Whatever's only on it goes with me.",
    question: "Where does each line live?",
    hint: "Think of Dana's proof saved as ‘final’: whose computer was the rule on?",
    rows: [
      { kind: "convention", name: "The naming rule", todayNote: "today: Riley's own ~/.claude/CLAUDE.md",
        options: [{ route: "copies", label: "Copied into each person's own file" }, { route: "project", label: "The shop's committed CLAUDE.md" }, { route: "local", label: "CLAUDE.local.md on Riley's laptop" }] },
      { kind: "preference", name: "Riley's terse line", today: "personal",
        options: [{ route: "project", label: "The shop's committed CLAUDE.md" }, { route: "local", label: "CLAUDE.local.md on Riley's laptop" }, { route: "personal", label: "Riley's own ~/.claude/CLAUDE.md" }] },
    ] },
  { id: "paper", name: "The paper-size rule", room: "the rules folder", place: "rules",
    line: "Labels landed this month, tickets lands next month, and billing's busy.",
    question: "Where does the paper rule live, and which files does it load for?",
    hint: "A rule for proof tests shouldn't follow Dana into billing, and next month's package shouldn't miss it.",
    rows: [
      { kind: "paper", name: "Where it lives", todayNote: "today: the shop's CLAUDE.md",
        options: [{ route: "subdir", label: "A CLAUDE.md in each tests folder" }, { route: "skill", label: "The release Skill's steps" }, { route: "rule", label: "A rules file with paths:" }] },
      { kind: "new-suite", name: "Which files it loads for", today: "folders",
        options: [{ route: "rule", label: "**/proof*.test.ts" }, { route: "folders", label: "Each package's tests folder, listed" }, { route: "broad", label: "**/tests/**" }] },
    ] },
  { id: "release", name: "The release checklist", room: "the Skills cabinet", place: "skills",
    line: "A release sends the proof straight to the press.",
    question: "Where do the release steps live, and who may start one?",
    hint: "Who should be able to send a proof to the press: anyone typing a name, or Claude deciding it fits?",
    rows: [
      { kind: "release", name: "Where it lives", todayNote: "today: a notes file on Riley's laptop",
        options: [{ route: "project", label: "Pasted into the shop's CLAUDE.md" }, { route: "skill", label: "A shop Skill, /release-proofs" }, { route: "personal", label: "Riley's own Skill in ~/.claude/skills" }] },
      { kind: "auto-release", name: "Who may start a release", today: "project",
        options: [{ route: "hidden", label: "Turn off the command (user-invocable: false)" }, { route: "project", label: "Say it firmly in CLAUDE.md" }, { route: "skill", label: "Turn off Claude's own use (disable-model-invocation)" }] },
    ] },
  { id: "criteria", name: "What the review checks", room: "the criteria clipboard", place: "criteria",
    line: "Thirty jobs means thirty reviews, and every false hold costs Dana a phone call.",
    question: "What do the review's criteria say about drift?",
    hint: "Which one limit would hold S-2's 1.8 mm on a sticker sheet and pass B-1's 4 mm on a banner?",
    rows: [
      { kind: "drift", name: "The drift limit", todayNote: "today: ‘Flag any misaligned proofs.’",
        options: [{ route: "fixed", label: "Hold anything over 2 mm" }, { route: "criteria", label: "Each spec's own limit: half its gap" }, { route: "confidence", label: "Flag only what it's sure about" }] },
    ] },
  { id: "ci", name: "The CI review job", room: "the CI job, ci/review.sh", place: "kiosk",
    line: "Nobody's at the kiosk on election week. The shop's settings approve Edit without asking, and the review must never change the commit.",
    question: "How does the review start, and who does it?",
    hint: "Who can press a key in CI, and what still approves Edit? And what does a reviewer that wrote the change think of it?",
    rows: [
      { kind: "hung", name: "How it starts", today: "project",
        options: [{ route: "allowlist", label: "claude -p --allowedTools Read,Grep,Glob" }, { route: "project", label: "‘Never wait or edit’ in CLAUDE.md" }, { route: "print", label: "claude -p --tools Read,Grep,Glob" }] },
      { kind: "self-review", name: "Who reviews", todayNote: "today: resumes the author's session",
        options: [{ route: "strict", label: "The author's session, told to be harsh" }, { route: "fresh", label: "A new session, with the contract" }, { route: "twice", label: "The resumed review, run twice" }] },
    ] },
];
export const pageOf = (kind: Concept): ShelfPage => pages.find(({ rows }) => rows.some((row) => row.kind === kind))!;
export const rowOf = (kind: Concept): PageRow => pageOf(kind).rows.find((row) => row.kind === kind)!;
/** The old setup's words for a kind's line, from its page. */
const oldWords: Partial<Record<Route, string>> = { personal: "Riley's own ~/.claude/CLAUDE.md", project: "the shop's CLAUDE.md", notes: "a notes file on Riley's laptop",
  vague: "‘Flag any misaligned proofs.’", resume: "resumes the author's session" };
/** An answer on a page, in its page's words ("Copied into each person's own file"), or what the old setup did. */
export function answerLabel(kind: Concept, route: string): string {
  const option = rowOf(kind).options.find((entry) => entry.route === route);
  if (option) return option.label;
  if (route === oldAnswers[kind]) return `today, ${oldWords[route as Route] ?? route}`;
  return compartmentFor(route).label;
}

/** An answer in two or three words, for election week's list of your files ("Shop's CLAUDE.md", "manual only"). */
export function shortLabel(kind: Concept, route: string): string {
  const byKind: Partial<Record<Concept, Partial<Record<string, string>>>> = {
    "new-suite": { rule: "**/proof*.test.ts", folders: "listed folders", broad: "**/tests/**" },
    release: { skill: "shop Skill", personal: "Riley's own Skill", notes: "Riley's notes" },
    "auto-release": { skill: "manual only", hidden: "command turned off", project: "a CLAUDE.md line" },
    drift: { criteria: "each spec's limit", fixed: "a flat 2 mm", confidence: "sure findings only", vague: "‘flag misaligned’" },
    hung: { print: "print mode, reading tools", allowlist: "print mode, approved tools", project: "a CLAUDE.md line", timeout: "a longer timeout", noprompt: "no prompts" },
    "self-review": { fresh: "a new session", strict: "a harsher resume", twice: "resumed twice", resume: "resumes the author" },
  };
  const general: Record<string, string> = { project: "shop's CLAUDE.md", personal: "Riley's own file", local: "CLAUDE.local.md", copies: "everyone's own file",
    rule: "a rules file", subdir: "tests-folder CLAUDE.md", skill: "the release Skill" };
  return byKind[kind]?.[route] ?? general[route] ?? answerLabel(kind, route);
}

/** A whole setup: one answer per kind. */
export type Answers = Readonly<Record<Concept, Route>>;
const kinds = printworks.rules.kinds.map(({ id }) => id);
export const soundAnswers: Answers = Object.fromEntries(printworks.rules.kinds.map(({ id, sample }) => [id, printworks.correctRoute(sample)])) as Answers;
export const oldAnswers: Answers = Object.fromEntries(printworks.rules.kinds.map(({ id, sample }) => [id, printworks.replacedRoute(sample)])) as Answers;
export const answersComplete = (draft: Partial<Record<Concept, string>> | null | undefined): draft is Answers =>
  !!draft && kinds.every((kind) => typeof draft[kind] === "string" && !!draft[kind]);

/**
 * The pack's per-kind rules a setup amounts to, for the mission's saved state (which keeps only the seven homes). An
 * answer that isn't a home is saved as a home that is wrong for its kind too, so a saved setup never looks sounder
 * than it is.
 */
export function homeRules(answers: Answers): Record<string, string> {
  const homes = printworks.routes.map(({ id }) => id as string);
  return Object.fromEntries(kinds.map((kind) => {
    const route = answers[kind];
    if (homes.includes(route)) return [kind, route];
    const right = soundAnswers[kind];
    const home = placeHome(route);
    return [kind, home !== right ? home : homes.find((id) => id !== right)!];
  }));
}

/** A saved setup (stage 2 writes its answers as JSON), or the saved homes of a learner from before the setup was saved. */
export function readAnswers(raw: string | null, rules: Readonly<Record<string, string>> | undefined): Partial<Record<Concept, Route>> | null {
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const picked = Object.fromEntries(kinds.flatMap((kind) => typeof parsed[kind] === "string" ? [[kind, parsed[kind] as Route]] : []));
      if (Object.keys(picked).length) return picked as Partial<Record<Concept, Route>>;
    } catch { /* fall through to the saved homes */ }
  }
  if (!rules) return null;
  const homes = Object.fromEntries(kinds.flatMap((kind) => typeof rules[kind] === "string" ? [[kind, rules[kind] as Route]] : []));
  return Object.keys(homes).length ? homes as Partial<Record<Concept, Route>> : null;
}

/** A day worked on a setup (the old setup too): every job takes its kind's answer. */
export const playShelf = (answers: Answers, customers: readonly DayCustomer<Need>[], limits?: DayLimits) =>
  runDay(printworks as never, answers as Record<string, string>, customers, limits) as DayResult<Need>;

// ---- Stage 3: the guess -------------------------------------------------------------------------------------------

export type Group = "scope" | "paper" | "release" | "ci";
export const groupOf = (kind: Concept): Group => {
  const page = pageOf(kind).id;
  return page === "criteria" ? "ci" : page;
};
export const groups: readonly { id: Group; label: string; detail: string }[] = [
  { id: "scope", label: "Whose file", detail: "rules on Riley's laptop" },
  { id: "paper", label: "The paper rule", detail: "loads in every session" },
  { id: "release", label: "The release", detail: "steps and who starts one" },
  { id: "ci", label: "The CI review", detail: "how it starts, checks and who reviews" },
];
/** Reprints on a day, by group, largest first. */
export function reprintsByGroup(result: DayResult<Need>) {
  const counts = new Map<Group, number>(groups.map(({ id }) => [id, 0]));
  for (const step of result.steps) if (step.stake) counts.set(groupOf((step.actions.at(-1)!.item as Need).kind), (counts.get(groupOf((step.actions.at(-1)!.item as Need).kind)) ?? 0) + step.stake);
  return [...counts.entries()].map(([id, count]) => ({ id, count })).sort((left, right) => right.count - left.count);
}

export type { Concept, Need, Route };
