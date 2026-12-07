// Washington Avenue Printworks · "Standardize proof releases" (CCAR-F 3.1 project instructions, 3.2 shared Skills, 3.3
// path-specific rules, 3.6 Claude Code in CI, 4.1 review criteria, 4.6 independent review passes).
// The print shop uses Claude Code on the code that builds its proofs (the test prints a customer signs off) and bills.
// Riley's day press runs on his laptop; Dana's evening crew has its own computer and a fresh copy of the shop's code.
// Things are about to go wrong on the floor: a convention that only lives on Riley's laptop, a paper-size rule loading
// during billing work, a release checklist retyped from memory, a CI review that hangs or edits what it judges, flags
// allowed drift or reviews its own work. The learner decides where each fix lives. Stage 2 writes that down as the shop's
// files; the big day is election week, when the evening crew runs it alone.
// Replaces the printworks-rules and printworks-ci workbenches; the people, files, orders and numbers come from them.
//
// Routes. The pack offers seven homes (`routes`, what the kit's checks and the old panel use). Stage 1 and stage 2 also
// offer answers that live in one of those homes but differ in what they say (a copy in each person's own file, a glob
// that lists folders, a flag that only pre-approves). They are routes too, judged by `consequence`, and each is offered on
// one kind only (lib/missions/file-shelf.ts answersFor). Research and fact checks: research/mission-briefs/printworks.md.
//
// Twists (stage 1 only, from day 2). The kit judges every card of a kind by one right home (scripts/check-missions.cjs),
// so a card where "the usual fix" is wrong is a card of another kind dressed as the first: a release-looking card whose
// two house-style lines belong in the shop's CLAUDE.md (kind convention), a naming line for label code only (kind paper),
// or a same-kind card where the usual answer's words now belong to a wrong route (context: fork against
// disable-model-invocation, an integration pass against per-file sessions). `twistsOf` lists them per pick.
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "convention" | "preference" | "release" | "paper" | "new-suite" | "auto-release" | "drift" | "hung" | "self-review";
/** The seven homes on the shop's shelf (and the CI job). */
export type Home = "project" | "personal" | "rule" | "skill" | "criteria" | "fresh" | "print";
/** Answers that live in a home but say something else there; each is offered on one kind (or is one kind's old setup). */
export type Variant = "local" | "copies" | "subdir" | "folders" | "broad" | "hidden" | "confidence" | "fixed" | "timeout" | "noprompt"
  | "allowlist" | "strict" | "twice" | "notes" | "vague" | "resume" | "import" | "byname" | "manual" | "limit" | "addp" | "perfile";
export type Route = Home | Variant;
/** The stage-1 cards where the usual fix is wrong (each is judged as `twistKind[twist]`). */
export type Twist = "import" | "labels-name" | "stock-note" | "house-style" | "mm" | "barcode" | "fork" | "categories" | "schema" | "integration";

/** One thing about to go wrong on the proofing floor. */
export type Need = {
  id: string;
  kind: Concept;
  /** Which version of the card this is (0–11): it picks the job, the component, the wording and the variant. */
  pick: number;
  /** A card where the usual fix is wrong (stage 1 only). */
  twist?: Twist;
  /** The job it came up on. */
  job: string;
  /** Who brought it over, and what they said. */
  from: string;
  line: string;
  /** What visibly happened. */
  seen: string;
  /** Where the instruction or the job's setup lives today. */
  now: string;
  /** The file or run involved. */
  file: string;
  /** For review items: what the right fix shows. */
  done?: string;
  /** The order and proof names (convention, release, auto-release). */
  order?: string;
  product?: string;
  rev?: string;
  good?: string;
  /** new-suite: the new package with proof tests, the one coming next month, and the proof test about to change. */
  pkg?: string;
  other?: string;
  test?: string;
  /** paper: what Dana is working on. */
  chore?: { file: string; task: string };
  /** CI cards: the component under review. */
  review?: { component: string; margin: number; ok: { id: string; mm: number }; bad: { id: string; mm: number }; mismatch: { id: string; snippet: string } };
  /** hung: how the CI job goes wrong (it waits for a keypress, or it may edit the commit). */
  variant?: "keypress" | "edit";
};

const riley: Speaker = { name: "Riley James", role: "Print shop owner", portrait: "riley" };
const lee: Speaker = { name: "Lee Morgan", role: "Prepress operator" };
const noel: Speaker = { name: "Noel Park", role: "Build engineer" };
const dana: Speaker = { name: "Dana", role: "Evening shift lead" };

export const routes = [
  { id: "project", label: "Commit to the project CLAUDE.md", hint: "Committed with the code; every copy loads it when Claude starts" },
  { id: "personal", label: "Keep it in that person's own file", hint: "~/.claude/CLAUDE.md loads only on their computer, in every project they open" },
  { id: "rule", label: "Path-specific rule", hint: "A .claude/rules file with paths: loads when Claude reads or edits a matching file" },
  { id: "skill", label: "Project Skill, started by name", hint: "/release-proofs in .claude/skills: anyone's copy can start it by name, and so can Claude unless it's marked manual-only" },
  { id: "criteria", label: "Tighten the review criteria", hint: "A measurable rule from the spec, with the evidence to report" },
  { id: "fresh", label: "A new session reviews", hint: "A new claude -p session, without the author's reasoning, given the contract and both sides" },
  { id: "print", label: "Start the CI review in print mode", hint: "claude -p runs once and exits; --tools gives it only reading tools" },
] as const satisfies readonly { id: Home; label: string; hint: string }[];

// The explainer of each kind (people.why) is never named in the third person by its own note or rule.
const conceptNotes: ShiftContent<Concept, Need>["conceptNotes"] = {
  convention: {
    title: "A rule every shift follows",
    note: "Riley's own CLAUDE.md lives in his home folder, so Dana's fresh copy of the code never sees it. The naming rule is the shop's, so it goes in the project CLAUDE.md that's committed with the code. CLAUDE.local.md is personal too: the docs say to keep it out of git.",
    examTerm: "Project scope: written into the committed CLAUDE.md", objective: "3.1",
  },
  preference: {
    title: "One person's own preference",
    note: "Short answers with no summary are Riley's taste, and the rest of us read that summary. It stays in his ~/.claude/CLAUDE.md, which follows him into every project and nobody else.",
    examTerm: "User scope: ~/.claude/CLAUDE.md", objective: "3.1",
  },
  paper: {
    title: "A rule for one kind of file",
    note: "The paper-size rule is for proof tests, nothing else. In .claude/rules/proofs.md with a paths: list, it loads when Claude reads or edits a matching file, and billing never sees it. A CLAUDE.md in a tests folder loads for every file in that folder, and only in folders that have one.",
    examTerm: "Path-specific rules with paths:", objective: "3.3",
  },
  "new-suite": {
    title: "A paths: list that fits the files",
    note: "Scope a rule by the files it's about. Proof tests spread over every package: glob the file name, **/proof*.test.ts, and new packages get it without anyone editing the list. A rule about one package globs that package.",
    examTerm: "A paths: glob that matches the files", objective: "3.3",
  },
  release: {
    title: "A procedure people run by name",
    note: "The release checklist belongs in a project Skill: .claude/skills/release-proofs/SKILL.md, with the steps in it and the approved example beside it. Anyone's copy types /release-proofs and gets the same steps. A Skill in my own ~/.claude/skills works only on my laptop.",
    examTerm: "A project Skill in .claude/skills", objective: "3.2",
  },
  "auto-release": {
    title: "How a Skill starts, and where it runs",
    note: "Claude can start a Skill by itself when a question matches its description, so the release Skill gets disable-model-invocation: true. Turning off the command (user-invocable: false) does the opposite. A Skill whose long output swamps the chat gets context: fork, which runs it in its own subagent.",
    examTerm: "Skill frontmatter: who starts it, where it runs", objective: "3.2",
  },
  drift: {
    title: "Review criteria that say what counts",
    note: "“Flag misaligned proofs” leaves the limit to guesswork, so the review held drift the press is fine with. Write the press rule itself: up to half the type-to-trim margin in that component's spec, and report the measured offset. Say which kinds of problem count and which to leave.",
    examTerm: "Explicit review criteria", objective: "4.1",
  },
  hung: {
    title: "A review job nobody can answer",
    note: "CI has nobody at a keyboard. Start the review with claude -p so it runs and exits, give it only reading tools with --tools (--allowedTools only pre-approves), and when a program reads its reply, have --json-schema check the shape.",
    examTerm: "Claude Code in CI: -p, --tools, --json-schema", objective: "3.6",
  },
  "self-review": {
    title: "A reviewer that can see the problem",
    note: "The review picked up the session that wrote the change, so it agreed with itself. Run it as a new session with no --resume, and give it the order contract and both files so it can see where they disagree.",
    examTerm: "An independent review pass", objective: "4.6",
  },
};

// ---- The material on the proofing floor ---------------------------------------------------------------------------------
// The shop's code: posters, programs and labels packages have proof tests (labels landed this month); a tickets package
// arrives next month; billing has none.

const jobs = [
  { order: "4471", product: "poster", rev: "3", job: "Order 4471 · ward 3 candidate posters" },
  { order: "4502", product: "program", rev: "2", job: "Order 4502 · debate night programs" },
  { order: "5120", product: "tickets", rev: "1", job: "Order 5120 · rally seating tickets" },
  { order: "5208", product: "labels", rev: "2", job: "Order 5208 · yard sign labels" },
] as const;

/** Work on files that are not proof tests. */
const chores = [
  { file: "packages/billing/src/invoice.ts", task: "fixing the rounding in invoice totals" },
  { file: "packages/billing/tests/invoice.test.ts", task: "fixing the invoice total tests" },
  { file: "packages/programs/tests/page-numbers.test.ts", task: "fixing the programs' page-number test" },
  { file: "packages/labels/tests/barcode.test.ts", task: "fixing the barcode check digit test" },
] as const;

/** The proof tests Claude is about to change in the new labels package. */
const suites = ["packages/labels/tests/proof.test.ts", "packages/labels/tests/proof-sizes.test.ts"] as const;

/** CI reviews: each component's type-to-trim margin and two measured proofs (one allowed, one too far). */
const reviews = [
  { component: "poster", margin: 4, ok: { id: "P-1", mm: 1 }, bad: { id: "P-2", mm: 3 }, mismatch: { id: "F-20", snippet: "order.ref vs order.reference" } },
  { component: "sticker sheet", margin: 3, ok: { id: "S-1", mm: 1.2 }, bad: { id: "S-2", mm: 1.8 }, mismatch: { id: "F-31", snippet: "order.qty vs order.quantity" } },
  { component: "street banner", margin: 10, ok: { id: "B-1", mm: 4 }, bad: { id: "B-2", mm: 6 }, mismatch: { id: "F-44", snippet: "order.size_mm vs order.size_cm" } },
] as const;

const base = (file: string) => file.split("/").at(-1) ?? file;
let serial = 0;
const needId = () => `PW-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

/**
 * Who says what is about to happen, in their own words. Three voices per kind (pick % 3): one only says what's
 * happening, one proposes a tempting fix that turns out wrong (voice 1), one says what they want without naming a
 * mechanism. "I'd", "I'll" and reported proposals each come out right and wrong, and no voice uses the right answer's
 * key words (scripts/check-shelf.cjs measures the echo).
 */
function lineOf(kind: Concept, pick: number, fill: { order: string; rev: string; task: string; test: string; component: string; ok: string; mm: number; keypress: boolean }): string {
  const voice = pick % 3;
  switch (kind) {
    case "convention": return [
      `${fill.order} goes out tonight, and my copy names it “-final”. Riley's crew gets “-v${fill.rev}” every time.`,
      `${fill.order} goes out tonight named “-final” again. I'd just paste Riley's naming line into my own file and be done.`,
      `${fill.order} goes out tonight, and my copy names it “-final” again. Riley wants the evening crew naming proofs exactly like his.`,
    ][voice];
    case "preference": return [
      "Lee's about to copy my ‘keep it terse’ line into the shop's file for everyone. I just like Claude short with me.",
      "I like Claude short with me. Someone says I should move my ‘keep it terse’ line into this project's CLAUDE.local.md.",
      "I like Claude short with me, wherever I use it. Dana says she'd rather her sessions didn't change.",
    ][voice];
    case "release": return [
      `I'm about to release ${fill.order} from memory again. Riley's checklist isn't on my copy, and last time I skipped the bleed check.`,
      `I'm about to release ${fill.order}, and I keep skipping steps. Lee says paste Riley's whole checklist into the shop's CLAUDE.md.`,
      `I'm about to release ${fill.order}. Riley says he wants one set of steps any of us can call up, on any computer.`,
    ][voice];
    case "paper": return [
      `Dana's ${fill.task}, and Claude's about to add a paper-size check to it again. Paper sizes have nothing to do with that.`,
      `Dana's ${fill.task}, and the paper rule loaded again. I'll put a copy in each tests folder, next to the proof tests.`,
      `Dana's ${fill.task}, and the paper rule loaded again. Could it stay out of the way unless someone's working on the proofs?`,
    ][voice];
    case "new-suite": return [
      `The new labels package has its own proof tests. Claude's about to change ${base(fill.test)}, and the paper-size rule hasn't loaded.`,
      `Claude's about to change ${base(fill.test)} in the new labels package without the paper rule. I'll add its folder to the rule's list.`,
      `The labels package's proof tests missed the paper rule, and tickets lands next month. I'd rather never touch that list again.`,
    ][voice];
    case "auto-release": return [
      `I asked Claude if ${fill.order} was ready, and it's started the release on its own. I've paused it. Nobody typed /release-proofs.`,
      `Claude started the ${fill.order} release when I only asked if it was ready. I've paused it; I'll add “NEVER release” to CLAUDE.md.`,
      `Claude began releasing ${fill.order} when I asked if it was ready. I've paused it. Riley says a release must wait for one of us.`,
    ][voice];
    case "drift": return [
      `The review's about to hold ${fill.ok} again for ${fill.mm} mm of drift. The press would print it fine.`,
      `The review keeps holding proofs like ${fill.ok}, ${fill.mm} mm off, that the press accepts. I'd just hold anything over 2 mm.`,
      `${fill.ok} is ${fill.mm} mm off and the review held it, though the press allows that. I'll make it judge each product on its own terms.`,
    ][voice];
    case "hung": return fill.keypress ? [
      "Tonight's review is about to start like last night's, which sat waiting for an hour until someone cancelled it.",
      "Last night's review sat waiting for an hour. I'll give tonight's job three hours instead.",
      "Last night's review sat an hour waiting for someone to reply. I'd like it to finish by itself, like any script.",
    ][voice] : [
      "The review's about to run with permission to edit files. Last night it changed a file in the very commit it was judging.",
      "Last night the review changed a file in the commit it was judging. I'll pre-approve only Read, Grep and Glob tonight.",
      "Last night the review changed the commit it was judging. I'll make sure tonight's reviewer can look and nothing more.",
    ][voice];
    case "self-review": return [
      `The review's about to pass the ${fill.component} release. The drawing code and the order code both changed; each looked fine alone.`,
      `The ${fill.component} release is up for review. Both halves changed and looked fine alone. I'll tell the review to be much harsher.`,
      `The ${fill.component} release is up next. The reviewer is the same Claude that wrote the change, and it's about to approve itself.`,
    ][voice];
  }
}

export function needFor(kind: Concept, pick: number): Need {
  const j = jobs[pick % jobs.length];
  const c = chores[pick % chores.length];
  const r = reviews[pick % reviews.length];
  const test = suites[pick % 2];
  const keypress = pick % 2 === 0;
  const good = `${j.order}-${j.product}-v${j.rev}.pdf`;
  const line = lineOf(kind, pick, { order: j.order, rev: j.rev, task: c.task, test, component: r.component, ok: r.ok.id, mm: r.ok.mm, keypress });
  const shared = { id: needId(), kind, pick, line, from: "" };
  const order = { order: j.order, product: j.product, rev: j.rev, good };
  const review = { component: r.component, margin: r.margin, ok: { ...r.ok }, bad: { ...r.bad }, mismatch: { ...r.mismatch } };
  switch (kind) {
    case "convention": return { ...shared, ...order, job: j.job, from: "Dana",
      seen: `Dana's release saved the proof as ${j.order}-${j.product}-final.pdf. Riley's laptop names it ${good}.`,
      now: "Riley's ~/.claude/CLAUDE.md: “Name proofs <order>-<product>-v<rev>.pdf. Never ‘final’.”", file: `proofs/${j.order}` };
    case "preference": return { ...shared, job: "Riley's own sessions", from: "Riley James",
      seen: "Riley's sessions answer tersely and skip the summary. Dana reads the summary before every release.",
      now: "Riley's ~/.claude/CLAUDE.md: “Keep explanations terse; skip the summary at the end.”", file: "~/.claude/CLAUDE.md" };
    case "release": return { ...shared, ...order, job: j.job, from: "Dana",
      seen: `Dana is about to release ${j.order} from a retyped checklist. Last time the 3 mm bleed check wasn't on it.`,
      now: "~/notes/release-checklist.md and ~/notes/approved-example.md, on Riley's laptop", file: "/release-proofs" };
    case "paper": return { ...shared, chore: { ...c }, job: "Billing and other code", from: "Lee Morgan",
      seen: `While ${c.task}, Claude had the paper-size rule in context and was about to add an A3 page-size check.`,
      now: "The shop's CLAUDE.md: “Every proof must use the stock named in the order.”", file: c.file };
    case "new-suite": return { ...shared, pkg: "labels", other: "tickets", test, job: jobs[3].job, from: "Lee Morgan",
      seen: `Claude is about to change ${test} with no paper-size rule in context.`,
      now: "paths: packages/posters/tests/**, packages/programs/tests/**", file: test };
    case "auto-release": return { ...shared, ...order, job: j.job, from: "Dana",
      seen: `Dana asked “Is the proof for ${j.order} ready?” and Claude started the release procedure itself. Nobody typed /release-proofs.`,
      now: "SKILL.md has no setting about who may start it. The shop's CLAUDE.md says “Never release unless asked.”", file: ".claude/skills/release-proofs/SKILL.md" };
    case "drift": return { ...shared, review, job: `CI review · ${r.component} release`, from: "Noel Park",
      seen: `The review held ${r.ok.id} for ${r.ok.mm} mm of drift. The ${r.component} spec gives a ${r.margin} mm type-to-trim margin.`,
      now: "ci/criteria.md: “Flag any misaligned proofs. Point out anything else that looks wrong.”", file: "ci/criteria.md",
      done: `The criteria now say half the margin. ${r.ok.id} at ${r.ok.mm} mm passed; ${r.bad.id} at ${r.bad.mm} mm was held with its offset.` };
    case "hung": return { ...shared, review, variant: keypress ? "keypress" : "edit", job: `CI review · ${r.component} release`, from: "Noel Park",
      seen: keypress ? `Last night the ${r.component} review waited 60 minutes for input, then was cancelled.` : `Last night the ${r.component} review edited a file in the commit it was reviewing. The shop's settings approve Edit.`,
      now: keypress ? "ci/review.sh starts claude without -p" : "ci/review.sh: --allowedTools \"Read,Grep,Glob,Edit\"", file: "ci/review.sh" };
    case "self-review": return { ...shared, review, job: `CI review · ${r.component} release`, from: "Noel Park",
      seen: `The review is about to pass the release with ${r.mismatch.snippet} between the code that draws the ${r.component} and the code that writes the order.`,
      now: "ci/review.sh: claude -p --resume \"$AUTHOR_SESSION\", the session that wrote the change", file: "ci/review.sh",
      done: `A new review session read docs/order-contract.md and both files. Finding ${r.mismatch.id} (${r.mismatch.snippet}) held the release.` };
  }
}

// ---- Twists: cards where the usual fix is wrong ------------------------------------------------------------------------

/** The kind each twist is judged as (its right home is that kind's). */
export const twistKind: Readonly<Record<Twist, Concept>> = {
  import: "convention", "labels-name": "paper", "stock-note": "convention", "house-style": "convention", mm: "convention",
  barcode: "new-suite", fork: "auto-release", categories: "drift", schema: "hung", integration: "self-review",
};
/** Which twists can stand in for a pick of each kind (what the card looks like it's about). */
export const twistsOf: Readonly<Record<Concept, readonly Twist[]>> = {
  convention: ["import", "labels-name"], preference: ["stock-note"], release: ["house-style"], paper: ["mm"], "new-suite": ["barcode"],
  "auto-release": ["fork"], drift: ["categories"], hung: ["schema"], "self-review": ["integration"],
};
/** Who brings each twist over: the person who'd bring the card it looks like. */
const twistSpeaker: Readonly<Record<Twist, string>> = {
  import: "Dana", "labels-name": "Dana", "stock-note": "Riley James", "house-style": "Dana", mm: "Lee Morgan", barcode: "Lee Morgan",
  fork: "Dana", categories: "Noel Park", schema: "Noel Park", integration: "Noel Park",
};

function twistLine(twist: Twist, pick: number, fill: { order: string; component: string }): string {
  const voice = pick % 3;
  switch (twist) {
    case "import": return [
      `${fill.order} came out “-final” again. The shop's CLAUDE.md points at Riley's naming file, but my copy never shows the rule.`,
      `${fill.order} came out “-final” again. The shop's CLAUDE.md already mentions the naming file, so I'll just leave it be.`,
      `${fill.order} came out “-final” again. Riley wants the naming rule to travel with the shop's code itself.`,
    ][voice];
    case "labels-name": return [
      "Riley's written a naming line for label proofs only. Posters and programs keep their usual names.",
      "Riley's new label-naming line has to reach both crews. I'll put it in the shop's CLAUDE.md beside the main naming rule.",
      "Riley's new naming line is only about labels. I'd keep it out of poster and program work.",
    ][voice];
    case "stock-note": return [
      "I like every proof session to end by naming the paper stock it used. It catches wrong stock before the press does.",
      "I like sessions to end by naming the stock they used. That's my own habit, so I'll keep it in my own file.",
      "Sessions that name their stock at the end catch mistakes. I want Dana's crew getting that too, not just me.",
    ][voice];
    case "house-style": return [
      "Last night's posters went out without crop marks. Riley's house style is two lines in his notes.",
      "Riley's house style keeps getting skipped. I'd turn it into a command we type, like /release-proofs.",
      "Crop marks went missing again. Claude needs those two lines on every proof, all day, on every computer.",
    ][voice];
    case "mm": return [
      "Billing quoted a sign size in inches again, and so did a barcode label. Every size we print should be in millimetres.",
      "Sizes came out in inches again. I'll file the millimetres line with the paper rule, for proof tests.",
      "Inches turned up in billing and in labels. That line has to be there whatever file Claude opens.",
    ][voice];
    case "barcode": return [
      "Claude wrote a barcode without its check digit in the labels code. The barcode rule didn't load.",
      "Claude broke a barcode in the labels code again. I'd tag the barcode rule like the paper rule, by proof-test name.",
      "The barcode rule never loads where it's needed. Every barcode we make comes out of one package, source and tests both.",
    ][voice];
    case "fork": return [
      `I ran /release-proofs for ${fill.order}, and now Claude keeps answering me about preflight warnings.`,
      `After /release-proofs, Claude's head is full of preflight notes. I'd make the release manual-only.`,
      "The release report is thousands of lines, and it stays in my chat afterwards. I only want the verdict back.",
    ][voice];
    case "categories": return [
      "The review held seven proofs last night over colour and font notes. None of them had drifted.",
      "Seven proofs held overnight. I'll tighten the drift limit again, the way we did last time.",
      "Seven held overnight for ‘looks dull’. The review should only stop what the press operator would stop.",
    ][voice];
    case "schema": return [
      "Last night's review finished in four minutes. Nothing got posted, and nobody's sure why.",
      "Nothing got posted again. I'd make sure the review's in print mode this time.",
      "Posting needs proof, problem and offset every night. Last night it got a paragraph instead, and I'd rather nobody tidied it by hand.",
    ][voice];
    case "integration": return [
      `The drawing code and the order code each passed their own review. The ${fill.component} release goes out tonight.`,
      `Both halves of the ${fill.component} change passed their reviews. I'd make each file's review much stricter before we ship.`,
      `Each review only ever sees one file of the ${fill.component} change. I'd like somebody to read both together before we ship.`,
    ][voice];
  }
}

/** A twist card: what it looks like, judged as its kind. */
export function twistFor(twist: Twist, pick: number): Need {
  const kind = twistKind[twist];
  const j = twist === "labels-name" ? jobs[3] : jobs[pick % jobs.length];
  const r = reviews[pick % reviews.length];
  const line = twistLine(twist, pick, { order: j.order, component: r.component });
  const shared = { id: needId(), kind, pick, twist, line, from: twistSpeaker[twist] };
  const order = { order: j.order, product: j.product, rev: j.rev, good: `${j.order}-${j.product}-v${j.rev}.pdf` };
  const review = { component: r.component, margin: r.margin, ok: { ...r.ok }, bad: { ...r.bad }, mismatch: { ...r.mismatch } };
  switch (twist) {
    case "import": return { ...shared, ...order, job: j.job,
      seen: `Dana's copy saved ${j.order}-${j.product}-final.pdf. The shop's CLAUDE.md imports Riley's naming file.`,
      now: "The shop's CLAUDE.md: “@~/.claude/naming.md”", file: "./CLAUDE.md" };
    case "labels-name": return { ...shared, ...order, job: j.job,
      seen: "Riley wrote a naming line for label proofs. Every label file lives under packages/labels.",
      now: "Riley's ~/.claude/CLAUDE.md: “Name label proofs <order>-label-<w>x<h>-v<rev>.pdf.”", file: "packages/labels" };
    case "stock-note": return { ...shared, job: "Riley's own sessions",
      seen: "Riley's sessions end by naming the stock used. On Thursday that caught a wrong stock before printing.",
      now: "Riley's ~/.claude/CLAUDE.md: “End every proof session by naming the paper stock used.”", file: "~/.claude/CLAUDE.md" };
    case "house-style": return { ...shared, ...order, job: j.job,
      seen: "Last night's posters went out without crop marks. The house style is two lines in Riley's notes.",
      now: "~/notes/house-style.md on Riley's laptop: “Use the shop's colour profile. Every PDF gets crop marks.”", file: "~/notes/house-style.md" };
    case "mm": return { ...shared, job: "Billing and label code",
      seen: "Invoice 5208 quoted a sign size in inches, and the label code wrote 2 in × 4 in.",
      now: "Not written down yet: “Write every size in millimetres.”", file: "every package" };
    case "barcode": return { ...shared, pkg: "labels", job: jobs[3].job,
      seen: "Claude wrote a barcode without its check digit in packages/labels/src/barcode.ts. The barcode rule never loaded.",
      now: ".claude/rules/barcodes.md, paths: packages/labels/tests/**", file: "packages/labels/src/barcode.ts" };
    case "fork": return { ...shared, ...order, job: j.job,
      seen: `Dana ran /release-proofs ${j.order}. Its 2,000-line preflight report stayed in her chat, and her next answers were about preflight warnings.`,
      now: "SKILL.md runs in Dana's own conversation", file: ".claude/skills/release-proofs/SKILL.md" };
    case "categories": return { ...shared, review, job: `CI review · ${r.component} release`,
      seen: "The review held seven proofs for notes like “colour looks slightly dull”. All seven were within drift limits.",
      now: "ci/criteria.md: “Flag any misaligned proofs. Point out anything else that looks wrong.”", file: "ci/criteria.md",
      done: "The criteria now list what counts and what to leave. Nothing was held for taste, and a wrong-stock proof still was." };
    case "schema": return { ...shared, review, job: `CI review · ${r.component} release`,
      seen: "Last night's review finished, but the kiosk's job board rejected its reply: a paragraph, not fields.",
      now: "ci/review.sh: claude -p \"Review the proof changes\"", file: "ci/review.sh" };
    case "integration": return { ...shared, review, job: `CI review · ${r.component} release`,
      seen: `Each changed file of the ${r.component} release passed its own review. ${r.mismatch.snippet} sits between them.`,
      now: "ci/review.sh: one new claude -p session per changed file", file: "ci/review.sh",
      done: `A pass across both files and the contract found ${r.mismatch.id} (${r.mismatch.snippet}) and held the release.` };
  }
}

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(need: Need): Route {
  switch (need.kind) {
    case "convention": return "project";
    case "preference": return "personal";
    case "paper": case "new-suite": return "rule";
    case "release": case "auto-release": return "skill";
    case "drift": return "criteria";
    case "hung": return "print";
    case "self-review": return "fresh";
  }
}

/** The old setup: shop habits stayed on Riley's laptop, rule and review notes went into the shop's CLAUDE.md, the paper
 *  rule listed today's folders, and the CI review resumed the session that wrote the change. A twist's old setup is
 *  the usual fix it looks like it needs. */
export function replacedRoute(need: Need): Route {
  switch (need.twist) {
    case "import": return "import";
    case "labels-name": return "project";
    case "stock-note": return "personal";
    case "house-style": return "personal";
    case "mm": return "rule";
    case "barcode": return "byname";
    case "fork": return "manual";
    case "categories": return "limit";
    case "schema": return "addp";
    case "integration": return "perfile";
  }
  switch (need.kind) {
    case "convention": case "preference": return "personal";
    case "release": return "notes";
    case "auto-release": case "paper": case "hung": return "project";
    case "new-suite": return "folders";
    case "drift": return "vague";
    case "self-review": return "resume";
  }
}

type Wrong = { text: string; minutes: number; stake?: boolean };
const orderOf = (need: Need) => need.order ?? need.job.match(/Order (\d+)/)?.[1] ?? "the job";

/** What the floor sees when a twist's fix goes somewhere it doesn't belong. */
function twistWrong(need: Need): Partial<Record<Route, Wrong>> {
  const o = orderOf(need);
  const r = need.review;
  switch (need.twist) {
    case "import": return {
      import: { minutes: 6, stake: true, text: `The import still pointed at a file only Riley's laptop has. Dana's copy found nothing there, and ${o} was reprinted as “final”.` },
      copies: { minutes: 6, stake: true, text: `The import found a copy on each computer, until Riley changed his. Dana's copy kept the old rule, and ${o} was reprinted.` },
    };
    case "labels-name": return {
      project: { minutes: 4, text: "Every session loaded it, so Claude named poster proofs with label sizes too: 4471-label-600x900-v3.pdf. Twelve files were renamed by hand." },
      copies: { minutes: 6, stake: true, text: "Each person's file had it, so it loaded in poster work too, and Riley's copy changed before Dana's did. A label run was reprinted." },
    };
    case "stock-note": return {
      personal: { minutes: 6, stake: true, text: "Riley's sessions named their stock; Dana's never did. An evening poster went out on the wrong stock and was reprinted." },
      local: { minutes: 6, stake: true, text: "CLAUDE.local.md stayed on Riley's laptop. Dana's sessions never named their stock, and an evening run was reprinted." },
    };
    case "house-style": return {
      skill: { minutes: 6, stake: true, text: "/house-style loaded only when someone ran it or Claude picked it. Afternoon edits skipped it, and two posters went out with no crop marks. Reprinted." },
      personal: { minutes: 6, stake: true, text: "Only Riley's laptop had the two lines. Dana's posters went out with no crop marks and were reprinted." },
    };
    case "mm": return {
      rule: { minutes: 5, text: "Proof tests kept millimetres, but billing and label code never loaded the line. Invoice 5208 quoted inches again and was corrected by hand." },
      subdir: { minutes: 5, text: "Only files in tests folders got it. The invoice code under src/ quoted inches again, and so did the label code." },
    };
    case "barcode": return {
      byname: { minutes: 5, stake: true, text: "It loaded for proof tests everywhere, posters too, and never for packages/labels/src/barcode.ts. The check digit went missing; a sign batch was reprinted." },
      broad: { minutes: 5, stake: true, text: "It loaded in every tests folder, billing's too, but never in packages/labels/src. The check digit went missing again. Reprinted." },
    };
    case "fork": return {
      manual: { minutes: 4, text: "It was already started by name, so nothing changed. The report landed in Dana's chat again, and her banner question got preflight answers." },
      hidden: { minutes: 6, text: `Now nobody can type /release-proofs, so Dana released ${o} by hand. And when the Skill does run, its report still fills the chat.` },
    };
    case "categories": return {
      limit: { minutes: 4, text: "The drift limit wasn't the problem. The review held six more proofs overnight for ‘font feels heavy’." },
      confidence: { minutes: 4, text: "It was very sure the colour looked dull, and held them again. Being sure isn't what counts." },
    };
    case "schema": return {
      addp: { minutes: 5, text: "It was already in print mode. The board got another paragraph, and the findings were copied over by hand." },
      project: { minutes: 4, text: "Most nights it worked. Tuesday's reply opened with a sentence before the JSON, and the board rejected it." },
    };
    case "integration": return {
      perfile: { minutes: 6, stake: true, text: `Each file already had its own new session. Both passed again; ${r?.mismatch.snippet} went to the press. Reprinted.` },
      strict: { minutes: 6, stake: true, text: `Each strict review still saw one file. Nine style notes, and ${r?.mismatch.snippet} went to the press. Reprinted.` },
    };
    default: return {};
  }
}

/** What the floor sees when a fix goes somewhere it doesn't belong, for every answer offered on that kind. */
function wrongFor(need: Need): Partial<Record<Route, Wrong>> {
  if (need.twist) return twistWrong(need);
  const o = orderOf(need);
  const r = need.review;
  switch (need.kind) {
    case "convention": return {
      copies: { minutes: 6, stake: true, text: `Each person's own file had it, but nothing in the shared code did. Riley changed the rule last week, Dana's line didn't change, and ${o} was reprinted.` },
      local: { minutes: 6, stake: true, text: `CLAUDE.local.md is Riley's own note for this project, kept out of git. Dana's copy never had it, and ${o} was reprinted as “final”.` },
      personal: { minutes: 6, stake: true, text: `The evening release of ${o} was still saved as “final”. The press took an older revision and the run was reprinted.` },
    };
    case "preference": return {
      project: { minutes: 4, text: "Dana's sessions stopped giving the summary she reads before every release. She called Riley to ask what changed. The shop's CLAUDE.md is for what the whole shop agrees on." },
      local: { minutes: 2, text: "Short answers in the shop's code only. Riley's other projects went back to long summaries; nobody else changed." },
    };
    case "release": return {
      project: { minutes: 5, text: "The checklist now loads in every session, billing too, and there's still no /release-proofs for Dana to type. CLAUDE.md suits what every session needs; this is needed once per release." },
      personal: { minutes: 6, stake: true, text: `/release-proofs works on Riley's laptop only. Dana typed it on her copy, got nothing, released ${o} from memory and skipped the bleed check. Reprinted.` },
      notes: { minutes: 6, stake: true, text: `Dana's copy still had no checklist. ${o} went out without the bleed check and was reprinted.` },
    };
    case "paper": {
      const file = need.chore?.file ?? "";
      const subdir: Wrong = file.includes("/tests/")
        ? { minutes: 5, stake: true, text: `The tests-folder copy loaded as soon as Claude opened ${base(file)}, and it added a page-size check anyway. Next month's tickets package had no copy: its first proof was reprinted.` }
        : { minutes: 5, stake: true, text: "The invoice code stayed clean, but billing's own tests folder got a copy, so the invoice tests got a paper check. Next month's tickets package had none: its first proof was reprinted." };
      return {
        project: { minutes: 6, text: "Still in the shop's CLAUDE.md, so it loads in every session. Claude added a page-size check to the billing code again." },
        subdir,
        skill: { minutes: 5, text: "The paper rule loads only during a release. That afternoon's proof tests had no page-size check; Lee rewrote them." },
      };
    }
    case "new-suite": return {
      folders: { minutes: 5, stake: true, text: `The labels tests got the rule. Next month the ${need.other} package landed, nobody added its folder, and its first proof went out on the wrong stock. Reprinted.` },
      broad: { minutes: 4, text: "Proof tests get it, and so does billing's invoice.test.ts: Claude added a page-size check to the invoice tests. Lee took it out." },
    };
    case "auto-release": return {
      project: { minutes: 6, stake: true, text: `It held most days. On Thursday's rush Claude started the release anyway, and ${o} went to the press unasked. A line in CLAUDE.md is guidance, not a switch. Reprinted.` },
      hidden: { minutes: 6, stake: true, text: `Now nobody can type /release-proofs, and Claude can still start it on its own: that setting turns off the command, not Claude. ${o} was reprinted.` },
    };
    case "drift": {
      const fixed: Wrong = r?.component === "poster"
        ? { minutes: 5, stake: true, text: "P-1 passed and P-2 was held: right today. On Thursday's sticker sheet (3 mm margin, limit 1.5) S-2 drifted 1.8 mm, passed the 2 mm line, and was reprinted." }
        : r?.component === "sticker sheet"
        ? { minutes: 5, stake: true, text: "S-1 and S-2 both passed. S-2's 1.8 mm is over the sticker's 1.5 mm limit; it went to the press and was reprinted." }
        : { minutes: 4, text: "B-1 at 4 mm was held, though the banner allows 5. Dana spent the night on the phone about it." };
      return {
        fixed,
        confidence: { minutes: 4, text: `The review was very sure about ${r?.ok.id}'s ${r?.ok.mm} mm and held it again. Being sure isn't a limit.` },
        vague: { minutes: 4, text: `The criteria still say “flag any misaligned proofs”. ${r?.ok.id} was held overnight.` },
      };
    }
    case "hung": {
      if (need.variant === "keypress") return {
        timeout: { minutes: 6, text: "It waited three hours instead of one. Nobody in CI can type, so it was cancelled at 3:00." },
        noprompt: { minutes: 6, text: "No permission prompts now, but it was still a live chat: it answered, then waited for the next message until it was cancelled." },
        allowlist: { minutes: 3, text: "It finished on its own, but the shop's settings still approve Edit. Noel checked the commit by hand." },
        project: { minutes: 6, text: "CLAUDE.md now says how to behave in CI, but the job starts the same way: it waited for a keypress until it was cancelled." },
      };
      return {
        allowlist: { minutes: 6, text: "Edit was off the list, but the shop's settings still approve it. The review changed src/poster/layout.ts again." },
        project: { minutes: 6, text: "CLAUDE.md now says not to edit, but the review still had Edit, and the settings approve it. It changed src/poster/layout.ts again. CLAUDE.md can't take a tool away." },
      };
    }
    case "self-review": return {
      strict: { minutes: 6, stake: true, text: `Asked to be harsh, it found eight style nits and still trusted its own field names. ${r?.mismatch.snippet} went to the press. Reprinted.` },
      twice: { minutes: 6, stake: true, text: `Both runs carried the author's reasoning and agreed: no problem. ${r?.mismatch.snippet} went to the press. Reprinted.` },
      resume: { minutes: 6, stake: true, text: `The review continued the session that wrote the change and agreed with itself. ${r?.mismatch.snippet} passed, and the ${r?.component} run was reprinted.` },
      project: { minutes: 6, stake: true, text: "CLAUDE.md now names the order contract, but the review still continued the authoring session. The mismatch passed; reprinted." },
    };
  }
}

/** Any other home for this card (the old panel offers all seven): it doesn't touch where the problem is. */
function elsewhere(need: Need): Wrong {
  const o = orderOf(need);
  switch (need.twist) {
    case "import": return { minutes: 6, stake: true, text: `The shop's CLAUDE.md still only pointed at Riley's file. ${o} came out “final” on Dana's copy and was reprinted.` };
    case "labels-name": return { minutes: 4, text: "The label-naming line still wasn't where label code could load it. A label proof went out with the old name." };
    case "stock-note": return { minutes: 6, stake: true, text: "Dana's sessions still never named their stock. An evening run went out on the wrong stock and was reprinted." };
    case "house-style": return { minutes: 6, stake: true, text: "Dana's copy still had no house style. Two posters went out with no crop marks and were reprinted." };
    case "mm": return { minutes: 5, text: "Billing still had no millimetres line, and the next invoice quoted inches." };
    case "barcode": return { minutes: 5, stake: true, text: "The barcode rule still didn't load for barcode.ts. A label batch went out without its check digit and was reprinted." };
    case "fork": return { minutes: 4, text: "The release report still filled Dana's chat, and her next answers were about preflight warnings." };
    case "categories": return { minutes: 4, text: "The criteria still invite taste notes. Six proofs were held overnight for ‘colour looks dull’." };
    case "schema": return { minutes: 5, text: "The reply still came back as a paragraph, and the job board rejected it." };
    case "integration": return { minutes: 6, stake: true, text: `Each review still saw one file. ${need.review?.mismatch.snippet} passed, and the run was reprinted.` };
  }
  switch (need.kind) {
    case "convention": return { minutes: 6, stake: true, text: `That never touched where the naming rule lives. Dana's copy still named ${o} “final”, and it was reprinted.` };
    case "preference": return { minutes: 3, text: "Riley's ‘keep it terse’ line now turns up in work that has nothing to do with it. His own answers didn't change." };
    case "release": return { minutes: 6, stake: true, text: `Nobody on Dana's copy had the checklist to run. ${o} went out without the bleed check and was reprinted.` };
    case "paper": return { minutes: 5, text: "The paper rule still loads during billing work. Claude added an A3 page-size check to the invoice code." };
    case "new-suite": return { minutes: 5, stake: true, text: "The new package's proof tests still had no paper-size rule, and one proof went out on the wrong stock. Reprinted." };
    case "auto-release": return { minutes: 6, stake: true, text: `Nothing stops Claude starting the release on its own. ${o} went to the press unasked and was reprinted.` };
    case "drift": return { minutes: 4, text: `The review's criteria didn't change. It held ${need.review?.ok.id} again, overnight.` };
    case "hung": return { minutes: 6, text: need.variant === "keypress" ? "The job starts the same way: it waited for a keypress until it was cancelled." : "The review still holds Edit, and it changed the commit it was reviewing again." };
    case "self-review": return { minutes: 6, stake: true, text: `The session that wrote the change still did the review. ${need.review?.mismatch.snippet} passed, and the run was reprinted.` };
  }
}

/** Whether this answer has its own consequence on this card (every answer offered on it must; scripts/check-shelf.cjs). */
export const hasOwnConsequence = (need: Need, route: Route) => route === correctRoute(need) || !!wrongFor(need)[route];

const twistDone: Readonly<Record<Twist, (need: Need) => string>> = {
  import: (need) => `The naming line itself is in the shop's CLAUDE.md now. Dana's copy loads it at start, and ${orderOf(need)} came out -v${need.rev}.`,
  "labels-name": () => "The rule loads when Claude opens a file under packages/labels. Label proofs get sizes; posters and programs don't.",
  "stock-note": () => "In the shop's CLAUDE.md, every crew's sessions end by naming the stock. Dana's caught a wrong stock on Friday.",
  "house-style": () => "Both lines load in every session on every copy. Every proof came out with crop marks and the shop's colour.",
  mm: () => "In the shop's CLAUDE.md it loads in every session. Invoices, labels and proofs all say millimetres.",
  barcode: () => "The rule loaded as soon as Claude opened barcode.ts. Label code gets it, source and tests; nothing else does.",
  fork: () => "The release ran in its own subagent. Dana's chat got the verdict alone, and her next answer was about the banner.",
  categories: (need) => need.done ?? "",
  schema: () => "The reply came back checked against board.json, in its structured_output field. Three findings posted.",
  integration: (need) => need.done ?? "",
};

export function consequence(need: Need, route: Route): Outcome<Need> {
  if (route === correctRoute(need)) {
    if (need.twist) return { correct: true, text: twistDone[need.twist](need), minutes: 0 };
    const o = orderOf(need);
    const done: Record<Concept, string> = {
      convention: "Committed to the shop's CLAUDE.md. Dana's copy loads it when Claude starts, same as Riley's.",
      preference: "It stays in Riley's ~/.claude/CLAUDE.md. His sessions stay short in every project; nobody else's changed.",
      paper: "The rule sits in .claude/rules/proofs.md under paths:. Proof tests get it; billing doesn't.",
      "new-suite": `The rule loaded as soon as Claude opened ${base(need.test ?? "the proof test")}. Proof tests in any package get it, next month's too.`,
      release: `Dana typed /release-proofs ${o}. Every step ran, and the proof matched the approved example.`,
      "auto-release": `The Skill is manual-only now. Claude answered Dana's question, and the ${o} release waited for her to type it.`,
      drift: need.done ?? "The criteria now state the press rule, and the review held only drift beyond it.",
      hung: need.variant === "keypress" ? "The review ran in print mode, finished in 4 minutes and posted its findings." : "The review ran with only Read, Grep and Glob. It read the commit and couldn't change it.",
      "self-review": need.done ?? "A new review session read the contract and both files, and held the release.",
    };
    return { correct: true, text: done[need.kind], minutes: 0 };
  }
  const wrong = wrongFor(need)[route] ?? elsewhere(need);
  return { correct: false, text: wrong.text, minutes: wrong.minutes, ...(wrong.stake ? { stake: true } : {}) };
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------
// New scenarios (never this shop's names or numbers), in the shape of the CCAR-F guide's Scenario 2 (code generation with
// Claude Code) and Scenario 5 (Claude Code in CI). Keys are spread across the letters and the key is rarely the longest.
// The engine serves missed kinds first and breaks ties by id (lib/shifts/engine.ts proofFor), so each kind's first item
// has a plain id and its second sorts after every first ("printworks-q-x-…"): three missed kinds get one item each.

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "printworks-q-scope", concept: "convention", objective: "3.1",
    prompt: "You are using Claude Code for code generation on a shared mobile-app repository. A senior developer put the team's branch-naming convention (`feature/<ticket>-<slug>`) in `~/.claude/CLAUDE.md` on her own laptop. Two contractors who joined last month work from fresh clones, and most of their branches ignore it. Running `/context all` in a contractor's session lists the project `CLAUDE.md` under Memory files, with no naming line in it. Where should the convention go?",
    options: [
      ["a", "In `CLAUDE.local.md` at the repository root, so the convention sits right beside the code every contractor clones.", "CLAUDE.local.md is one person's notes for this project, and the docs say to keep it out of git, so a fresh clone won't have it."],
      ["b", "In each contractor's own `~/.claude/CLAUDE.md`, copied from the senior developer's file during their first week.", "Copies on each machine drift apart and never reach the next fresh clone; user scope isn't shared through version control."],
      ["c", "In the project `CLAUDE.md`, committed to the repository, so every clone loads it when a session starts.", "Team conventions belong in the committed project file, which every teammate's sessions load at launch."],
      ["d", "In a `.claude/rules/` file whose `paths:` list matches `scripts/git/**`, so it loads only during branch work.", "Branch names aren't files; a path rule loads only when Claude reads or edits a matching file, and the convention applies to every branch."],
    ],
    correct: "c",
    explanation: "User-level instructions in `~/.claude/CLAUDE.md` load only for their owner, and `CLAUDE.local.md` stays out of version control. A convention every developer follows goes in the committed project CLAUDE.md. `/memory` lists a machine's instruction files and opens them; `/context all` shows which ones loaded.",
  },
  {
    id: "printworks-q-personal", concept: "preference", objective: "3.1",
    prompt: "A data team shares one analytics repository with Claude Code. The team lead's `~/.claude/CLAUDE.md`, which she uses across all of her projects, contains “Answer in one sentence; never explain the query.” A teammate proposes moving every line of that file into the project `CLAUDE.md` so all five analysts get the same behaviour. Two analysts say they read Claude's explanations to check each query before running it. What should happen to that line?",
    options: [
      ["a", "Leave it in the lead's `~/.claude/CLAUDE.md`, and move only the team's shared conventions into the project file.", "A personal preference stays in that person's user scope, which follows her into every project; team rules go in the committed project file."],
      ["b", "Move it into the project `CLAUDE.md` with the rest, so every analyst's sessions answer in exactly the same way.", "That imposes one person's taste on the whole team, including the analysts who rely on the explanations."],
      ["c", "Put it in `CLAUDE.local.md` in this repository, so it applies only to this project and stays out of git.", "It would cover only this one project, while the lead wants it in all of her work; her user file already does that."],
      ["d", "Turn it into a path-specific rule that loads only for `.sql` files, where the short answers matter most.", "The analysts who need explanations work on exactly those files; a path rule picks files, not people."],
    ],
    correct: "a",
    explanation: "Put each instruction at the scope of the people who want it: personal style in user scope (`~/.claude/CLAUDE.md`, every project on that machine), team rules in the committed project CLAUDE.md.",
  },
  {
    id: "printworks-q-leftover", concept: "paper", objective: "3.3",
    prompt: "A web team moved its accessibility checklist out of the root `CLAUDE.md` into `.claude/rules/a11y.md`, with `paths: [\"src/components/**/*.tsx\"]` in its frontmatter, so it would load only for component work. The next day, in three sessions that only edited `server/billing/invoice.ts`, Claude still added accessibility notes taken from that checklist to the billing code. What is the most likely cause?",
    options: [
      ["a", "Every file in `.claude/rules/` loads at launch with the same priority, whatever its `paths:` frontmatter says.", "A rule with a paths: list loads only when Claude reads or edits a matching file."],
      ["b", "The checklist is also still in the root `CLAUDE.md`, which loads at the start of every session.", "An unconditional file loads at launch; the copy left there brings the checklist into billing work."],
      ["c", "The billing file imports a shared button component, so the glob matched it through that import chain.", "Globs match file paths, not imports; invoice.ts doesn't match src/components/**/*.tsx."],
      ["d", "Those sessions ran from a fresh clone that is missing the `.claude/rules/` folder entirely.", "Then the rule wouldn't load anywhere, the opposite of what happened."],
    ],
    correct: "b",
    explanation: "Moving a rule to a path-scoped file only helps if it's removed from the files that load everywhere. The root CLAUDE.md loads at launch in every session.",
  },
  {
    id: "printworks-q-paths", concept: "new-suite", objective: "3.3",
    prompt: "A game studio wants a shader-safety rule to load only for shader test files, which are named `shader*.spec.ts`. Today they live in `engine/render/tests` and `engine/water/tests`; a particles package with its own shader tests lands next sprint, and more will follow. Gameplay tests in `engine/ai/tests` must not load the rule. Which `paths:` entry in `.claude/rules/shaders.md` fits?",
    options: [
      ["a", "`engine/render/tests/**` and `engine/water/tests/**`, the two folders that hold every shader test today.", "That lists today's folders; next sprint's particles tests won't get the rule."],
      ["b", "`**/tests/**`, so that every test folder in the engine, now and later, loads the rule.", "That pulls the rule into gameplay tests and every other test folder."],
      ["c", "No `paths:` at all, with the rule kept to three short lines so that it costs little.", "A rule without paths: loads in every session, gameplay included."],
      ["d", "`**/shader*.spec.ts`, which matches shader tests by file name in any package, present or future.", "It matches shader tests in any package, including ones added later, and nothing else."],
    ],
    correct: "d",
    explanation: "Path-specific rules load for files their globs match. Glob the kind of file the rule is about, so new folders are covered and unrelated files aren't.",
  },
  {
    id: "printworks-q-x-manual", concept: "auto-release", objective: "3.2",
    prompt: "A team's `deploy-staging` Skill in `.claude/skills/deploy-staging/SKILL.md` has the description “Deploy the current branch to staging once the tests pass.” Twice this week a developer asked “Are the tests passing on this branch?” and Claude started the deploy itself, replacing a teammate's staging build. Developers should still be able to run `/deploy-staging` by name whenever they choose. What should change?",
    options: [
      ["a", "Set `disable-model-invocation: true` in the frontmatter, so only a person typing `/deploy-staging` can start it.", "Claude can no longer start it on its own; typing the command still works."],
      ["b", "Set `user-invocable: false` in the frontmatter, so the Skill drops out of the `/` menu entirely.", "That does the opposite: it hides the command from people and leaves the Skill to Claude."],
      ["c", "Add “Never deploy unless a developer explicitly asks” to the project `CLAUDE.md` that every session loads.", "An instruction is a request the model usually follows; it doesn't take the Skill out of Claude's reach."],
      ["d", "Shorten the description to “Staging deploy”, so that fewer questions about tests match the Skill.", "Fewer matches still leaves Claude able to start a deploy on its own."],
    ],
    correct: "a",
    explanation: "`disable-model-invocation: true` makes a Skill manual-only: it runs when someone types its /name and never on Claude's own initiative.",
  },
  {
    id: "printworks-q-skill", concept: "release", objective: "3.2",
    prompt: "A support-tools team keeps its postmortem checklist (timeline, customer impact, root cause, follow-up owners, a link to the template) in `~/notes/postmortem.md` on the on-call lead's laptop. Other engineers rebuild it from memory, and three postmortems last month had no follow-up owners. The team wants one procedure anyone can run by name from a fresh clone. How should they package it?",
    options: [
      ["a", "Paste the whole checklist into the project `CLAUDE.md`, so every session has the steps from the start.", "It would load in every session, unrelated work too, and still gives nobody a procedure to run by name."],
      ["b", "Add `@~/notes/postmortem.md` to the project `CLAUDE.md`, so every session imports the lead's existing checklist.", "That import resolves only where the file exists: on the lead's laptop."],
      ["c", "A project Skill in `.claude/skills/postmortem/` with the steps in `SKILL.md` and the template beside it.", "It's committed, runs as /postmortem from any clone, and carries its own template."],
      ["d", "A Skill in the lead's own `~/.claude/skills/postmortem/`, so the lead can share the command when asked.", "A personal Skill loads only on the lead's machine; teammates' clones never get it."],
    ],
    correct: "c",
    explanation: "A shared procedure goes in a project Skill: committed, invoked by name, with its steps in the body and supporting files beside it. (`.claude/commands/postmortem.md` makes the same /postmortem.)",
  },
  {
    id: "printworks-q-output", concept: "hung", objective: "3.6",
    prompt: "You are integrating Claude Code into your CI/CD pipeline. A review step runs `claude -p` and hands its findings to a comment publisher that accepts only objects with `file`, `line`, `severity` and `message`. Last week the publisher rejected 9 of 9 replies because they arrived as prose. What should the step do so that the publisher receives findings it can post?",
    options: [
      ["a", "Keep plain text output and have the publisher extract the fields with regular expressions after every run.", "Guessing fields from prose breaks whenever the wording changes."],
      ["b", "Add `--output-format json` alone and pass the reply's `.result` field straight on to the publisher.", ".result holds the text reply, still not findings that follow the contract."],
      ["c", "Add `--output-format json --json-schema` with the publisher's schema, check `structured_output` exists, then pass it on.", "The reply is validated against the schema and delivered in structured_output; a run without valid output has no such field."],
      ["d", "Add “Respond with JSON only, no prose” to the prompt and leave every command-line flag unchanged.", "Nothing checks the reply against the publisher's contract."],
    ],
    correct: "c",
    explanation: "For a program consuming CI output, `--output-format json` with `--json-schema` returns findings in `structured_output` that match the schema. Check that `structured_output` is present before posting.",
  },
  {
    id: "printworks-q-x-hang", concept: "hung", objective: "3.6",
    prompt: "A documentation team adds a nightly CI job that runs `claude \"Check every link in docs/ and list the broken ones\"` on a runner with no terminal attached. For three nights the job sat idle until the runner's two-hour limit cancelled it, and no report was written. The team needs the job to finish on its own and print its list to the job log. What should change in the command?",
    options: [
      ["a", "Set the environment variable `CLAUDE_NONINTERACTIVE=1` before the command so the session knows no one is watching.", "Claude Code has no such variable; the session still waits for the next message."],
      ["b", "Add `-p` so Claude runs the prompt once, prints the result to standard output and exits.", "Print mode is the documented way to run Claude Code from scripts and CI: it answers and exits."],
      ["c", "Add `--max-turns 1` so the session ends after its first reply instead of waiting for another message.", "--max-turns limits agentic turns in print mode; without -p the session is still interactive and waits."],
      ["d", "Add `--permission-mode dontAsk` so no tool stops to ask, and the session never waits on anyone.", "That changes how tool permissions are handled, not whether an interactive session waits for the next message."],
    ],
    correct: "b",
    explanation: "`claude \"…\"` starts an interactive session, which waits for the next message. `claude -p \"…\"` runs the prompt once, prints the result and exits, which is what a CI job needs.",
  },
  {
    id: "printworks-q-x-fixtures", concept: "drift", objective: "4.1",
    prompt: "You are integrating Claude Code into your CI/CD pipeline to review pull requests in a clinic scheduling service. The criteria say “Flag anything that might expose patient data.” This month 31 of 40 flags pointed at invented names in test fixtures, which the team generates on purpose, and developers now skim past the review. Real exposures, such as logging a record's date of birth, must still be caught. What should the criteria do?",
    options: [
      ["a", "Tell the reviewer to be conservative and flag anything resembling a person's name, wherever in the code it appears.", "That is the current behaviour: more fixture flags, and developers keep skimming."],
      ["b", "Name what counts, such as real records logged or sent out, and what to skip, such as generated fixture names.", "Categorical criteria with examples of what's in and out of scope cut false flags without hiding real exposures."],
      ["c", "Report only the findings the model rates as high confidence, so that uncertain fixture matches drop out of the list.", "Confidence doesn't define what counts; real but uncertain exposures drop out too."],
      ["d", "Keep the criteria as they are and have a second reviewer session dismiss the findings that look like fixtures.", "A second pass with the same vague criteria repeats the same judgement and doubles the cost."],
    ],
    correct: "b",
    explanation: "Explicit criteria say which categories of problem to report and which to skip, with an example of each. Vague or confidence-based criteria produce false flags that erode trust.",
  },
  {
    id: "printworks-q-criteria", concept: "drift", objective: "4.1",
    prompt: "You are integrating Claude Code into your CI/CD pipeline to review pull requests for a payments service. The review criteria say “Flag any risky database queries.” Last week 17 of 22 flags were queries the team considers fine, and developers have started dismissing the review without reading it. The team's own standard flags a query only if it scans more than 10,000 rows or runs without an index. What should the criteria say?",
    options: [
      ["a", "“Be conservative: flag every query that could possibly become slow, so nothing risky gets through.”", "That raises the false flags developers already ignore."],
      ["b", "“Score each query's risk from 1 to 10 and only report high-confidence findings above 8.”", "Self-reported confidence doesn't define what counts as risky; vague confidence filters don't improve precision."],
      ["c", "“Review every query carefully and think about whether the team would really consider it risky.”", "Still no measurable limit, so the threshold is left to judgment."],
      ["d", "“Flag only queries scanning over 10,000 rows or lacking an index, and quote the plan.”", "It's measurable, comes from the team's own standard, and asks for the evidence."],
    ],
    correct: "d",
    explanation: "Explicit criteria name a measurable threshold tied to the source of truth and the evidence to report. Vague or confidence-based criteria produce false flags that erode trust.",
  },
  {
    id: "printworks-q-boundary", concept: "self-review", objective: "4.6",
    prompt: "A logistics team reviews each changed file in its own fresh Claude session during CI. On a recent release, the label printer module read `shipment.weightKg` while the shipment builder wrote `shipment.weight_kg`. Both per-file reviews passed, and 3,400 shipping labels printed with a blank weight. Which additional review pass addresses this kind of defect most directly?",
    options: [
      ["a", "Re-run every per-file review with a longer prompt that lists many more field-naming checks to apply.", "Each reviewer still sees one file, so the mismatch between files stays invisible."],
      ["b", "Have the session that wrote the printer module also review the builder module afterwards.", "It brings its own assumptions about the field into the review."],
      ["c", "A separate integration pass in a fresh session, given the shipment contract and both modules together.", "Seeing both sides against the contract exposes the mismatch at the boundary."],
      ["d", "Raise the severity of every per-file finding to blocker, so that nothing ships with warnings.", "No per-file finding exists to raise; the defect sits between files."],
    ],
    correct: "c",
    explanation: "Per-file passes catch local defects. An independent pass that reads both modules against the interface contract catches cross-module ones.",
  },
  {
    id: "printworks-q-x-context", concept: "self-review", objective: "4.6",
    prompt: "You are integrating Claude Code into a CI pipeline that reviews generated code before merge. The review step starts a new `claude -p` session, and to give it context the script pastes in the generating session's full transcript, including its plan and reasoning. A merge changed a booking API and a calendar client; the API now returns `startsAt`, the client still reads `start_time`, and the review approved it. What change would most likely catch this?",
    options: [
      ["a", "Drop the transcript and give the reviewer the interface contract and both changed files, with nothing else.", "Without the author's reasoning, a reviewer reading both sides against the contract can see the mismatch."],
      ["b", "Switch the review step to a larger model so it reasons more carefully about the transcript it reads.", "A stronger model still reads the author's reasoning and tends to inherit its assumptions."],
      ["c", "Raise the review session's temperature so its findings vary more from the reasoning in the transcript.", "Randomness doesn't remove the shared context; it only makes the findings less consistent."],
      ["d", "Add stricter lint rules to each file so both the API and the client are checked more thoroughly.", "Each file already passes alone; the defect is between them."],
    ],
    correct: "a",
    explanation: "A reviewer handed the author's reasoning tends to share its blind spots. An independent pass, without the generating context and given the interface contract and both files, catches what self-review misses.",
  },
  {
    id: "printworks-q-x-prior", concept: "hung", objective: "3.6",
    prompt: "A CI job reviews each pull request with `claude -p --output-format json --json-schema` and posts the findings as inline comments. When a developer pushes a fix, the job re-runs on the new commit and posts every finding again, including 6 the developer already resolved. The team has started muting the bot. What change most directly stops the repeated comments while still catching new problems?",
    options: [
      ["a", "Give the re-run the findings already posted here and ask for only new or unresolved issues.", "With prior findings in context, the review can skip what's resolved or already posted."],
      ["b", "Raise the threshold in the review criteria so that only blocker-level findings are posted on any re-run.", "That hides real lower-severity issues and still reposts the blockers."],
      ["c", "Ask the model for a confidence score on every finding and post only those above 0.9 on re-runs.", "Confidence doesn't say whether a finding was already posted or fixed."],
      ["d", "Drop `--json-schema` and return plain `--output-format json`, so the comment publisher can merge similar findings.", "Losing the schema makes the findings harder to match, not easier."],
    ],
    correct: "a",
    explanation: "When a review re-runs after new commits, include its earlier findings in context and ask for only new or still-open issues; that is how a CI review avoids duplicate comments.",
  },
  {
    id: "printworks-q-fork", concept: "auto-release", objective: "3.2",
    prompt: "A team's `/inventory` Skill, committed in `.claude/skills/inventory/SKILL.md`, scans every package and prints several thousand lines of dependency notes. Developers run it by name in the middle of other work, and afterwards their sessions answer from inventory noise instead of the task at hand. They still want to type `/inventory` whenever they need it. Which change to the Skill's frontmatter fits best?",
    options: [
      ["a", "Set `disable-model-invocation: true`, so Claude never starts `/inventory` and only people can run it.", "They already start it by name; the noise still lands in the main conversation."],
      ["b", "Set `user-invocable: false`, so the Skill no longer clutters the menu and Claude loads it only when relevant.", "That stops developers typing /inventory at all."],
      ["c", "Add `allowed-tools: Read Grep` so the Skill can only read files while it builds the dependency notes.", "allowed-tools only pre-approves the listed tools; it doesn't take others away, and either way the output still lands in the main session."],
      ["d", "Set `context: fork`, so the Skill runs in its own subagent and only its result comes back.", "A forked Skill keeps its verbose work out of the main conversation."],
    ],
    correct: "d",
    explanation: "`context: fork` runs a Skill in an isolated subagent, so verbose output doesn't pollute the main session; it still runs by name.",
  },
];

/** Stage 1's one speaker per kind, so every name and role is known (the others speak in stages 2 and 3). */
const speakerOf: Record<Concept, string> = {
  convention: "Dana", release: "Dana", "auto-release": "Dana", preference: "Riley James",
  paper: "Lee Morgan", "new-suite": "Lee Morgan", drift: "Noel Park", hung: "Noel Park", "self-review": "Noel Park",
};
/** Who works each kind in stages 2 and 3. */
const crew: Record<Concept, readonly string[]> = {
  convention: ["Dana", "Theo Grant", "Mae Collins"],
  preference: ["Riley James"],
  release: ["Dana", "Mae Collins", "Theo Grant"],
  paper: ["Dana", "Sol Rivera", "Lee Morgan"],
  "new-suite": ["Lee Morgan", "Ines Ward"],
  "auto-release": ["Dana", "Mae Collins"],
  drift: ["Noel Park"],
  hung: ["Noel Park"],
  "self-review": ["Noel Park"],
};

const unlockOrder: readonly (readonly Concept[])[] = [["convention", "preference", "release"], ["paper", "new-suite", "auto-release"], ["drift", "hung", "self-review"]];
const unlockDay = (kind: Concept) => unlockOrder.findIndex((list) => list.includes(kind)) + 1;

/**
 * The day's cards. From day 2 about a third of the picks come as a twist (a card where the usual fix for what it looks
 * like is wrong), never for a kind introduced today, never for a kind not yet unlocked, and never turning a returning
 * card (yesterday's miss) into another kind. The CI job's start comes before who reviews it, so the review script is never
 * shown fixed before the card that fixes it.
 */
function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Need>[] {
  const today = new Set<Concept>(unlockOrder[number - 1] ?? []);
  const made = picks.map(({ concept, returning }) => {
    const pick = Math.floor(random() * 12);
    const options = number < 2 || today.has(concept) ? [] : twistsOf[concept].filter((twist) => {
      const kind = twistKind[twist];
      return unlockDay(kind) <= number && !today.has(kind) && (!returning || kind === concept);
    });
    const roll = random();
    const need = options.length && roll < .35 ? twistFor(options[Math.floor(random() * options.length)], pick) : needFor(concept, pick);
    return { need, returning, who: need.twist ? twistSpeaker[need.twist] : speakerOf[concept] };
  });
  const order = (need: Need) => need.kind === "self-review" ? 1 : 0;
  const hung = made.findIndex(({ need }) => need.kind === "hung");
  const review = made.findIndex(({ need }) => need.kind === "self-review");
  const sorted = hung > review && review >= 0 ? [...made].sort((a, b) => order(a.need) - order(b.need)) : made;
  return sorted.map(({ need, returning, who }, index) => ({ id: `pw${number}-t${index + 1}`, concept: need.kind, returning, customer: who, line: need.line, kind: "single" as const, items: [{ ...need, from: who }] }));
}

export const content: ShiftContent<Concept, Need> = {
  concepts: ["convention", "preference", "release", "paper", "new-suite", "auto-release", "drift", "hung", "self-review"],
  unlockOrder,
  easy: "convention",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (name: string, line: string, item: Need): DayCustomer<Need> => ({ name, line, item: { ...item, from: name } });

function normal(): DayCustomer<Need>[] {
  serial = 0;
  const plan: Concept[] = ["convention", "release", "paper", "preference", "auto-release", "new-suite", "drift", "hung", "self-review"];
  return plan.map((kind, index) => {
    const need = needFor(kind, index);
    return customer(crew[kind][index % crew[kind].length], need.line, need);
  });
}

/** Election week: Riley goes home at five, and Dana's evening crew runs 30 proof jobs on the shop's shared code alone. */
function big(): DayCustomer<Need>[] {
  serial = 100;
  const plan: Concept[] = ["release", "convention", "paper", "drift", "release", "hung", "new-suite", "auto-release", "convention", "self-review",
    "release", "paper", "drift", "preference", "release", "new-suite", "convention", "self-review", "drift", "paper",
    "auto-release", "release", "hung", "convention", "new-suite", "drift", "paper", "self-review", "release", "preference"];
  const evening = ["Dana", "Theo Grant", "Mae Collins", "Sol Rivera", "Ines Ward", "Kit Alvarez"];
  return plan.map((kind, index) => {
    const need = needFor(kind, index);
    const name = kind === "preference" ? "Riley James" : ["drift", "hung", "self-review"].includes(kind) ? "Noel Park" : evening[index % evening.length];
    return customer(name, need.line, need);
  });
}

const runbook = "Dana's evening crew has its own computer and a fresh copy of the shop's shared code, with nothing from anyone's own computer. Riley likes terse answers; nobody else has asked for that.";
const bare = "The job runs claude -p without --bare, so it loads the shop's CLAUDE.md. The docs suggest --bare for CI; it skips CLAUDE.md and Skills, so criteria would then be passed by flag.";
const papers: Partial<Record<Concept, readonly ContextPaper[]>> = {
  convention: [{ title: "Shop runbook · releases", tag: "runbook", trusted: true, text: runbook }],
  preference: [{ title: "Shop runbook · releases", tag: "runbook", trusted: true, text: runbook }],
  release: [{ title: "Riley's release checklist", tag: "~/notes", text: "1. Paper size matches the stock in orders/<order>.json. 2. Bleed is 3 mm on every edge. 3. Customer approval recorded in approvals.csv. 4. Compare with the approved example." }],
  "auto-release": [{ title: "Shop runbook · releases", tag: "runbook", trusted: true, text: "At release time the operator types /release-proofs <order>. Releasing sends the proof to the press, so nobody else, Claude included, starts one." }],
  paper: [{ title: "Lee Morgan · prepress", tag: "note", trusted: true, text: "The paper-size rule is for proof tests only: the files named proof*.test.ts. Proof tests sit in the posters, programs and labels packages; a tickets package arrives next month." }],
  "new-suite": [{ title: "Lee Morgan · prepress", tag: "note", trusted: true, text: "Every print package gets its own proof suite. Labels landed this month, and tickets lands next month. The paper rule is for proof tests." }],
  drift: [{ title: "Press rule · every component", tag: "spec", trusted: true, text: "Each component's spec states its type-to-trim margin (the gap between the text and the paper's edge). A print may drift up to half of that margin and still be acceptable. Poster 4 mm, sticker sheet 3 mm, street banner 10 mm." },
    { title: "Where the criteria live", tag: "CI", trusted: true, text: "Review criteria can live in the shop's CLAUDE.md, which the CI run loads too, or in a file the review is handed. This shop keeps them in ci/criteria.md, passed with --append-system-prompt-file, so the presses never load them." }],
  hung: [{ title: "Runner environment", tag: "CI", trusted: true, text: `CI has no terminal and nobody to press a key. Reviews must not modify the commit. ${bare}` }],
  "self-review": [{ title: "Changed files", tag: "CI", trusted: true, text: `Both changed in this commit and pass their own file-level checks. The order field's shape is defined in docs/order-contract.md. ${bare}` }],
};
/** A twist card's papers: its own, or none where the kind's papers would be about something else. */
const twistPapers: Partial<Record<Twist, readonly ContextPaper[]>> = {
  "labels-name": [{ title: "Shop runbook · releases", tag: "runbook", trusted: true, text: runbook }],
  "stock-note": [{ title: "Shop runbook · releases", tag: "runbook", trusted: true, text: runbook }],
  mm: [], barcode: [], fork: [], schema: [{ title: "Runner environment", tag: "CI", trusted: true, text: "CI has no terminal and nobody to press a key. The kiosk's job board reads the review's reply as data." }],
  categories: [{ title: "Where the criteria live", tag: "CI", trusted: true, text: "This shop keeps the review's criteria in ci/criteria.md, passed with --append-system-prompt-file." }],
};
export const papersFor = (need: Need): readonly ContextPaper[] => (need.twist ? twistPapers[need.twist] ?? papers[need.kind] : papers[need.kind]) ?? [];

export const printworks: MissionPack<Concept, Need, Route, Concept> = {
  id: "printworks",
  missionId: "printworks-rules",
  replaces: ["printworks-rules", "printworks-ci"],
  track: "architect-foundations",
  place: "washington-printworks",
  building: "Washington Avenue Printworks",
  room: "Proofing floor",
  title: "Standardize proof releases",
  objectives: ["3.1", "3.2", "3.3", "3.6", "4.1", "4.6"],
  people: {
    brief: riley, summary: riley, setup: riley, bigDay: dana,
    // Whoever explains a kind is never named by its own note: Lee for the naming rule and the paper rule, Dana for
    // Riley's preference, Riley for the release Skill, Noel for the CI review.
    why: (concept) => {
      switch (concept) {
        case "convention": case "paper": case "new-suite": return lee;
        case "preference": return dana;
        case "release": case "auto-release": return riley;
        default: return noel;
      }
    },
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (need) => ({
    heading: need.job,
    lines: [["Where it lives now", need.now], ["File", need.file]],
    quote: need.seen,
  }),
  context: (ticket) => papersFor(ticket.items[0]),
  fieldTerms: ["CLAUDE.md", "~/.claude/CLAUDE.md", "CLAUDE.local.md", "SKILL.md", "disable-model-invocation", "claude -p", "--tools", "--resume"],
  copy: {
    person: "Crew member",
    routesLabel: "Where it belongs",
    itemsLabel: "What's about to go wrong",
    howto: "Hear what's about to go wrong, then pick where its fix lives so both crews release proofs the same way.",
    done: "That's the proofing floor sorted for today. More jobs tomorrow.",
    back: "Back to the proofing floor",
    first: "Both crews are on the floor and something's already off. One card at a time.",
    clean: (mission) => `Mission ${mission}. Yesterday both crews released proofs the same way. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday the crew spent ${minutes} minutes fixing what went wrong. Some of it is back on the floor.`,
    unlock: {
      paper: "New today: Lee's proof tests are in play, and so is billing work. Watch which files a rule loads for.",
      drift: "New today: the automatic review that runs Claude on every change. Watch how it starts, what it checks and who reviews.",
    },
    closingClean: "Every proof went out named, checked and released the same way on both shifts. That's the floor working.",
    closingSome: (minutes) => `Fixing what went wrong cost the crew ${minutes} minutes by hand. Tomorrow will tell us if it stuck.`,
    stakeLabel: "Proofs reprinted",
  },
  rules: {
    intro: "You've placed each fix by hand. For election week the evening crew works on the shop's files alone, so write them down one file at a time. Then watch a normal evening.",
    kinds: [
      { id: "convention", label: "The naming rule", detail: "how proofs are named; today it's only in Riley's own file", sample: needFor("convention", 0) },
      { id: "preference", label: "Riley's terse line", detail: "Riley wants short answers; Dana reads the summary", sample: needFor("preference", 0) },
      { id: "release", label: "The release checklist", detail: "retyped from memory; it lives in Riley's notes folder", sample: needFor("release", 0) },
      { id: "paper", label: "Where the paper rule lives", detail: "written for proof tests, loading during billing work", sample: needFor("paper", 0) },
      { id: "new-suite", label: "Which files the paper rule loads for", detail: "a new package landed with its own proof tests", sample: needFor("new-suite", 0) },
      { id: "auto-release", label: "Who may start a release", detail: "someone asked if a proof was ready, and Claude started the release", sample: needFor("auto-release", 0) },
      { id: "drift", label: "The review's drift limit", detail: "the criteria say “flag any misaligned proofs”", sample: needFor("drift", 0) },
      { id: "hung", label: "How the CI review starts", detail: "it waits for a keypress, or may edit the commit it reviews", sample: needFor("hung", 1) },
      { id: "self-review", label: "Who does the reviewing", detail: "two files disagree; each passed on its own", sample: needFor("self-review", 0) },
    ],
    kindOf: (need) => need.kind,
    fieldTerms: ["CLAUDE.md", "SKILL.md", "claude -p"],
  },
  day: {
    name: "Election week",
    kind: "Handover",
    brief: "Election week. Riley goes home at five, and Dana's evening crew runs 30 proof jobs on the shop's shared code, with the automatic review on every change. The crew has 50 minutes for releases and fixing up, and the night's Claude budget is $2.50.",
    limits: { staffMinutes: 50, spendCents: 250 },
    routeMinutes: { skill: 3, criteria: 2 },
    personCents: 4,
    routeCents: { fresh: 12, print: 12, skill: 3, allowlist: 12, timeout: 12, noprompt: 12, strict: 12, twice: 24, resume: 12, hidden: 3 },
    handoffRoutes: [],
    allGoal: "Every job went out right",
    stakeGoal: "No proof reprinted",
    normal,
    big,
    held: "Every election proof went out named, checked and released the same way, and the review held only what mattered. The shared code stays as it is.",
    missed: "Not yet. Each job that went wrong names the file that sent it there.",
    replacedName: "The old setup",
  },
  scene: { stake: "reprint-bin", shape: "shelf" },
  guide: {
    hand: {
      name: "The proofing floor",
      goal: "Put each fix where it reaches the people who need it, and nobody else.",
      talk: [
        { line: "I'm Riley, and this is my print shop. Claude Code helps us write the code that lays out our proofs: the test prints a customer signs off before the big press run.", reply: "Where does Claude get its rules?" },
        { line: "From instruction files it reads when it starts. Files in the shop's shared code reach every copy of it; files on one computer reach only that computer. My press runs the day shift from my laptop. Dana's evening press has its own computer and a fresh copy of the code.", reply: "And my part?" },
        { line: "When something's about to go wrong on the floor, you decide where the fix belongs. The lamps show where a fix reached: both presses, the billing desk, the automatic review. On election week I go home, and only the shared code stays.", reply: "Show me the first one" },
      ],
      steps: [
        "Hear what's about to go wrong, and read the one thing in the box.",
        "Pick the fix. The room marks where it lives.",
        "See where it reached and what came off the press, then Continue.",
      ],
    },
    setup: {
      name: "The shop's files",
      goal: "Write each file the evening crew will rely on, then hand the shared code to a normal evening and get every job out right.",
      talk: [
        { line: "Election week, I go home at five and the evening crew runs on whatever's in the shared code. My laptop goes home with me.", reply: "So I write the files from today?" },
        { line: "That's it. One page per file: who it's for, what it loads for, what the review checks and how the review runs. Then we hand it to a normal evening and see whether any job goes wrong.", reply: "Show me the first file" },
      ],
      steps: [
        "Each page is one file. Pick an answer for every line on it; the lamps show where it would reach.",
        "With every page set, hand the shared code to a normal evening.",
        "If a job goes wrong, it names the file to change. Change it and run again.",
      ],
    },
    bigDay: {
      name: "Election week",
      goal: "Hand over to the evening crew and get through election week on the shop's files, meeting every goal under “To hold the week”.",
      talk: [
        { line: "Election week. Riley goes home at five, and my crew runs 30 proof jobs on the shop's shared code, with the automatic review on every change.", reply: "What happens to Riley's things?" },
        { line: "His press is covered for the night, and his laptop goes home with him. Whatever lives only on it, we don't have.", reply: "What counts as holding the week?" },
        { line: "Every job out right and no proof reprinted. Crew time is the minutes we spend fixing what went wrong: 50 at most. Spend is what tonight's Claude runs cost: $2.50 at most. We'll run the old setup beside us.", reply: "Hand over to the evening crew" },
      ],
      steps: [
        "Read the goals under “To hold the week” and check your files beside them.",
        "Guess which part of the old setup would cost most tonight. Then Riley goes home and the night runs.",
        "If a goal is missed, open the file it names, change it and run the week again.",
      ],
    },
  },
};
