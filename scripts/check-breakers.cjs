// Busch Stadium breaker panel (lib/missions/stadium-breakers.ts; design: research/mission-briefs/stadium-breakers.md).
//   By hand: every failed question offers three answers, the right one and the deployed "try again, then the backup
//     model" among them, worded so the right one is never the longest; the first fact never echoes the right answer; every
//     answer has an effect; and the older panel (?work=panel) still offers every move on every circuit.
//   The panel: one page per circuit plus the retry budget; the sound wiring sends every question right and holds a
//     normal inning inside 1.5 calls per question.
//   By hand the count of extra calls runs down with the learner's own moves, and every circuit has look-alikes whose
//     usual move is wrong (a spend-cap 429, x-should-retry: false, a spend-limit 400, a long thread cut off by our cap).
//   Game two: on the sound wiring it holds at 49 of 51 calls with no error page; the breaker opens on the streak and the
//     probe closes it before innings 6-7, with no run of overloads after it; the retry budget is really spent in the
//     stretch (budget-spent questions there, none before); the deployed policy fails it; and every single change to the
//     sound wiring (each page's other options, the 529 page's thresholds) fails it.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

require.extensions[".ts"] = (module, file) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  module._compile(outputText, file);
};

const root = path.join(__dirname, "..");
const panel = require(path.join(root, "lib/missions/stadium-breakers.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { stadiumBreakers: pack, questionFor, seedCount, capacity, effect } = require(path.join(root, "lib/missions/packs/stadium-breakers.ts"));

const words = (text) => String(text).split(/\s+/).filter(Boolean).length;
const routeIds = pack.routes.map(({ id }) => id);
const big = panel.bigDay();
const normal = panel.normalDay();

// ---- By hand ------------------------------------------------------------------------------------------------------------
const generated = pack.content.concepts.flatMap((kind) => Array.from({ length: Math.max(12, seedCount(kind) * 4) }, (_, pick) => questionFor(kind, pick)));
const everyQuestion = [...generated, ...big.map(({ item }) => item), ...normal.map(({ item }) => item)];
let answerSets = 0;
for (const question of everyQuestion) {
  const id = `${question.id} (${question.kind})`;
  assert.ok(panel.breakerIds.includes(panel.breakerOf(question)), `${id}: lights a breaker`);
  assert.ok(panel.breakerIds.includes(panel.litOf(question)), `${id}: lights a lamp`);
  if (question.kind === "budget-spent") assert.notEqual(panel.litOf(question), "budget", `${id}: a spent budget lights its failure's lamp, not RETRY BUDGET`);
  const answers = panel.answersOf(question);
  const right = pack.correctRoute(question);
  assert.equal(answers.length, 3, `${id}: three answers`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${id}: three different moves`);
  assert.ok(answers.some(({ route }) => route === right), `${id}: the right move is on offer`);
  assert.ok(answers.some(({ route }) => route === "retry"), `${id}: the deployed retry is always on offer`);
  const rightLabel = answers.find(({ route }) => route === right).label;
  assert.ok(words(rightLabel) <= Math.max(...answers.filter(({ route }) => route !== right).map(({ label }) => words(label))), `${id}: the right answer is never the longest`);
  for (const { route } of answers) {
    const done = effect(question, route);
    assert.equal(done.correct, route === right, `${id} → ${route}: only the right move is right`);
    assert.equal(done.saw === "error", !!pack.consequence(question, route).stake, `${id} → ${route}: an error page is the stake`);
    assert.ok(words(done.text) <= 34, `${id} → ${route}: result is ${words(done.text)} words`);
  }
  // The first fact describes the situation, never the remedy.
  const evidence = panel.evidenceOf(question, "Maria Lopez");
  assert.ok(evidence.lines.length <= 2, `${id}: at most two facts`);
  const fact = evidence.lines[0].join(" ").toLowerCase();
  for (const word of rightLabel.toLowerCase().match(/[a-z]{5,}/g) ?? []) if (!["question", "questions"].includes(word)) assert.ok(!fact.includes(word), `${id}: the first fact says "${word}" from the right answer`);
  assert.ok(panel.hintsOf(question).length === 2, `${id}: two hints`);
  // The older panel still offers every move once.
  const moves = panel.movesFor(question);
  assert.deepEqual(moves.map(({ route }) => route).sort(), [...routeIds].sort(), `${id}: the older panel offers every move`);
  for (const route of routeIds) effect(question, route);
  answerSets += 1;
}
for (const kind of pack.content.concepts) {
  assert.ok(panel.ruleOf(kind), `${kind}: a rule after a right move`);
  assert.ok(panel.clueOf(kind), `${kind}: a clue for the recap`);
  assert.ok(panel.practise[kind], `${kind}: how to practise it`);
}
// The meter by hand: a right first day of five reads 1.33; one wasted retry on the 429 pushes it past 1.5.
const day = ["rate-limit", "server-error", "cut-off", "rate-limit", "server-error"].map((kind, pick) => questionFor(kind, pick));
const right = panel.handTally(day.map((item) => ({ item, route: pack.correctRoute(item) })));
assert.ok(right.ratio <= capacity, `a right day reads ${right.ratio.toFixed(2)}`);
const wasted = panel.handTally(day.map((item, at) => ({ item, route: at === 0 ? "retry" : pack.correctRoute(item) })));
assert.ok(wasted.ratio > capacity, `one wasted retry reads ${wasted.ratio.toFixed(2)}`);

// ---- The panel ----------------------------------------------------------------------------------------------------------
assert.deepEqual([...panel.pageOrder].sort(), [...panel.breakerIds].sort(), "one page per breaker");
for (const question of everyQuestion) assert.equal(panel.routeFromPanel(question, panel.soundPanel), pack.correctRoute(question), `${question.id} (${question.kind}): the sound wiring sends it right`);
for (const page of panel.pages) if (page.id !== "529") {
  const sound = page.id === "budget" ? panel.soundPanel.budget : panel.soundPanel.switches[page.id];
  const deployed = page.id === "budget" ? panel.deployedPanel.budget : panel.deployedPanel.switches[page.id];
  assert.ok(page.options.some(({ id }) => id === sound), `${page.id}: the sound setting is on its page`);
  assert.ok(page.options.some(({ id }) => id === deployed), `${page.id}: the old policy's setting is on its page`);
}
assert.deepEqual(panel.kindRules(panel.soundPanel), kit.soundRules(pack), "the sound wiring amounts to the pack's sound rules");
const inning = panel.playInning(panel.soundPanel);
assert.equal(inning.correct, inning.served, "the sound wiring handles Saturday's first inning");
assert.ok(inning.calls <= capacity * inning.questions, `Saturday inside the budget (${inning.calls} for ${inning.questions})`);
const oldInning = panel.playInning(panel.deployedPanel);
assert.ok(oldInning.calls > capacity * oldInning.questions && oldInning.correct < oldInning.served, "the old policy goes past the budget on a normal inning");

// ---- Game two -----------------------------------------------------------------------------------------------------------
const held = panel.playDoubleheader(panel.soundPanel);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
assert.equal(held.seen.error, 0, "no error page on the sound wiring");
assert.equal(held.calls, 49, `the sound wiring makes 49 calls (made ${held.calls})`);
assert.equal(held.questions, 34);
assert.equal(held.calls, held.steps.reduce((sum, step) => sum + step.calls, 0) + held.firstTime, "calls are every handling's calls plus the questions answered first time");
const probe = held.steps.findIndex(({ closed }) => closed);
assert.ok(held.steps[0].opened && probe > 0, "the breaker opens on the streak and the probe closes it");
assert.ok(held.steps.slice(probe + 1).every(({ customer }) => customer.item.kind !== "overload"), "no run of overloads after the probe");
const spent = held.steps.filter(({ customer }) => customer.item.kind === "budget-spent");
assert.ok(spent.length > 0 && spent.every(({ window }) => window === 2), "the retry budget runs out in the stretch, and only there");
const deployed = panel.playDoubleheader(panel.deployedPanel);
assert.ok(!deployed.passed && deployed.stake > 0 && deployed.calls > capacity * deployed.questions, "the deployed policy fails game two");
assert.ok(deployed.ticketing, "the deployed policy goes past our part of the budget agreed with ticketing");

// Every single change to the sound wiring fails game two.
let changes = 0;
const fails = (wiring, what) => { changes += 1; assert.ok(!panel.playDoubleheader(wiring).passed, `${what} still holds game two`); };
for (const page of panel.pages) {
  if (page.id === "budget") {
    for (const { id } of page.options) if (id !== panel.soundPanel.budget) fails({ ...panel.soundPanel, budget: id }, `retry budget ${id}`);
  } else if (page.id === "529") {
    for (const { id } of panel.overloadMoves) if (id !== "breaker") fails({ ...panel.soundPanel, switches: { ...panel.soundPanel.switches, "529": id } }, `529 → ${id}`);
    for (const { id } of panel.thresholds) if (id !== panel.soundPanel.breaker) fails({ ...panel.soundPanel, breaker: id }, `breaker after ${id}`);
  } else {
    for (const { id } of page.options) if (id !== panel.soundPanel.switches[page.id]) fails({ ...panel.soundPanel, switches: { ...panel.soundPanel.switches, [page.id]: id } }, `${page.id} → ${id}`);
  }
}
assert.equal(changes, 24, `24 single changes (found ${changes})`);
// A run blames the page that sent each question the wrong way.
for (const step of deployed.steps.filter(({ correct }) => !correct)) assert.ok(panel.pageOrder.includes(panel.blameOf(step, panel.deployedPanel).setting), `${step.customer.item.id}: blames a page`);

// ---- The count of extra calls and the look-alikes ------------------------------------------------------------------------
// A normal inning tests the retry budget too: on the sound wiring its last 500 arrives past the inning's extra calls, and a
// per-question cap or no cap is caught there.
assert.ok(inning.steps.some(({ customer }) => customer.item.kind === "budget-spent"), "Saturday's sound inning spends its extra calls");
for (const budget of ["per-question", "none"]) assert.ok(panel.playInning({ ...panel.soundPanel, budget }).correct < inning.served, `a ${budget} budget is caught on a normal inning`);
// By hand, the count runs down with the learner's own moves: right moves on the rest of the day spend exactly what's left
// when a failure past the budget arrives, and never run out before it.
const engine = require(path.join(root, "lib/shifts/engine.ts"));
let counted = 0;
for (let number = 1; number <= 8; number += 1) for (const seed of [number, 70 + number, 900 + number]) {
  const items = engine.planShift(pack.content, engine.emptyShiftState(), number, seed).tickets.map(({ items: [item] }) => item);
  let spentSoFar = 0;
  for (const item of items) {
    const left = panel.leftOf(item, spentSoFar);
    if (item.kind === "budget-spent") assert.equal(item.of - item.used - spentSoFar, 0, `day ${number}/${seed}: ${item.id} arrives as the right moves spend the last extra call`);
    else if (items.some(({ kind }) => kind === "budget-spent") && ["rate-limit", "server-error", "no-call"].includes(item.kind)) assert.ok(left > 0, `day ${number}/${seed}: ${item.id} shows extra calls left`);
    spentSoFar += effect(item, pack.correctRoute(item)).extra;
    counted += 1;
  }
}
// Every circuit's usual move is wrong on some item that looks like it (the code alone never decides).
const usual = { "rate-limit": "wait", "server-error": "retry", "bad-request": "compact", "cut-off": "raise", "long-thread": "compact", "overload-once": "retry" };
for (const [look, move] of Object.entries(usual)) {
  // The stopped answers are one look (an answer that stopped partway), and so are the 529s.
  const pair = { "cut-off": "long-thread", "long-thread": "cut-off", "overload-once": "overload" }[look];
  const alike = generated.filter((question) => [look, pair].includes(panel.lookOf(question)));
  assert.ok(alike.some((question) => pack.correctRoute(question) !== move), `${look}: some look-alike needs other than ${move}`);
}

// ---- Saves --------------------------------------------------------------------------------------------------------------
assert.deepEqual(panel.rulesToPanel(panel.panelToRules(panel.soundPanel)), panel.soundPanel);
assert.ok(!panel.panelSaved(panel.panelToRules(panel.emptyPanel())));
assert.ok(panel.panelSaved(panel.panelToRules(panel.soundPanel)));
assert.equal(panel.rulesToPanel({ "circuit:429": "teleport", budget: "forever" }).switches["429"], null, "unknown switches are dropped");
assert.equal(panel.rulesToPanel({ budget: "queue" }).budget, "wait", "an old save's queued retries load as the deferred retry");

console.log(`Breaker panel · ${answerSets} questions with three answers each (the right one never the longest) · the sound wiring holds game two at ${held.calls}/${Math.floor(capacity * held.questions)} calls with 0 error pages, ${spent.length} stretch failures past the retry budget · the deployed policy fails with ${deployed.stake} error page(s) and ${deployed.calls} calls · all ${changes} single changes fail.`);
