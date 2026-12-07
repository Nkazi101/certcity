// Olive Street Central Library's scissors and catalog (lib/missions/archive-index.ts): every move on the table is a pack
// route and the right one is always on offer (the world layout offers every move; the talk layout asks three per kind,
// exactly one right, in an order that varies); research day's one hard question is at most 5% of its queries, and a p95
// over its twenty searches leaves room for it; a whole-archive prompt fails; the sound index plan sends every thing right and holds research day under
// the 160 ms p95 line; the old search (dense only, whole pages, no rerank, retired revisions in, total time only) fails
// it, with Q-381 handed out for Q-318 and R1 answering "Reserve a seat"; and every single change to the sound plan fails
// research day.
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
const cat = require(path.join(root, "lib/missions/archive-index.ts"));
const { archiveIndex: pack, pieceFor, timing } = require(path.join(root, "lib/missions/packs/archive-index.ts"));
const routeIds = new Set(pack.routes.map(({ id }) => id));

// By hand: every move is a pack route and every move is offered on every thing, in an order that varies from thing to
// thing, with exactly one move right and a line for what each of the others did.
assert.equal(new Set(cat.handActions.map(({ id }) => id)).size, cat.handActions.length, "move ids repeat");
for (const { route } of cat.handActions) assert.ok(routeIds.has(route), `${route} is a pack route`);
let pieces = 0;
const firstMoves = new Set();
const rightAt = new Set();
const answerRight = new Set();
// How often each answer is right when it's on offer among the slips' answers: none may give itself away by being there.
const offeredAnswers = new Map();
for (const kind of pack.content.concepts) for (let pick = 0; pick < 12; pick += 1) {
  const piece = pieceFor(kind, pick);
  const right = pack.correctRoute(piece);
  const moves = cat.actionsFor(piece);
  // "Both, merged" is offered only where it can't be right under another name (mixed slips, flagged questions).
  assert.deepEqual(moves.map(({ id }) => id).sort(), cat.handActions.filter((action) => cat.offered(piece, action)).map(({ id }) => id).sort(), `${kind}: every move is on offer`);
  for (const { route } of moves) assert.ok(routeIds.has(route), `${kind}: ${route} is a pack route`);
  assert.equal(moves.filter(({ route }) => route === right).length, 1, `${kind}: exactly one move is right`);
  firstMoves.add(moves[0].id);
  rightAt.add(moves.findIndex(({ route }) => route === right));
  for (const move of moves) {
    const text = cat.moveText(piece, move) ?? pack.consequence(piece, move.route).text;
    assert.ok(text && !/undefined/.test(text), `${kind} → ${move.id}: a line for what happened`);
  }
  const papers = pack.context({ items: [piece] }).map(({ title }) => title);
  if (["exact-id", "plain", "flagged", "latency"].includes(kind)) assert.ok(papers.includes("Stage times"), `${kind}: the stage times are on the table`);
  // The talk layout's three answers: distinct, each a pack route, exactly one right, with a line for each.
  const answers = cat.answersOf(piece);
  assert.equal(answers.length, 3, `${kind}: three answers`);
  assert.equal(new Set(answers.map(({ id }) => id)).size, 3, `${kind}: the answers repeat`);
  assert.equal(answers.filter(({ route }) => route === right).length, 1, `${kind}: exactly one answer is right`);
  for (const answer of answers) {
    assert.ok(routeIds.has(answer.route), `${kind} → ${answer.id}: a pack route`);
    const text = cat.moveText(piece, answer) ?? pack.consequence(piece, answer.route).text;
    assert.ok(text && !/undefined/.test(text), `${kind} → ${answer.id}: a line for what happened`);
    const fate = cat.fateOf(piece, answer.route, { action: answer.id });
    assert.equal(fate === "right" || fate === "binned", answer.route === right, `${kind} → ${answer.id}: the room shows ${fate}`);
  }
  answerRight.add(`${kind}:${answers.findIndex(({ route }) => route === right)}`);
  for (const answer of answers) {
    const entry = offeredAnswers.get(answer.id) ?? { offered: 0, right: 0 };
    offeredAnswers.set(answer.id, { offered: entry.offered + 1, right: entry.right + Number(answer.route === right) });
  }
  // Table-only variants (a manual with no headers, a reading already traced) have no plan setting; played days never
  // use them. A revision still in force somewhere is a rules kind of its own, which the plan handles.
  if (!piece.counter) assert.equal(cat.routeFromPlan(piece, cat.soundPlan), right, `${kind}: the sound plan sends it right`);
  if (kind === "manual") {
    const { sections, pages } = piece.manual;
    assert.ok(sections.length >= 2, `${piece.manual.name}: at least two procedures, so cutting at each one differs from keeping it whole`);
    assert.ok(pages >= sections.length * .5 && pages <= sections.length * 3, `${piece.manual.name}: ${pages} pages fit ${sections.length} procedures of half a page to three pages`);
  }
  for (const { route, id } of moves) {
    const fate = cat.fateOf(piece, route, { action: id });
    assert.equal(fate === "right" || fate === "binned", route === right, `${kind} → ${id}: the room shows ${fate}`);
  }
  pieces += 1;
}
assert.ok(firstMoves.size >= 4 && rightAt.size >= 4, "the move order varies from thing to thing");
for (const id of ["lexical", "semantic", "hybrid", "rerank"]) {
  const { offered, right } = offeredAnswers.get(id);
  assert.ok(right / offered <= .7, `"${id}" is right ${right} of the ${offered} times a slip offers it`);
}
// A flagged question that offers "Both, merged" shows it wrong (merging keeps the close call); a mixed slip needs it.
const flaggedMerge = Array.from({ length: 12 }, (_, pick) => pieceFor("flagged", pick)).filter((piece) => cat.answersOf(piece).some(({ id }) => id === "hybrid"));
assert.ok(flaggedMerge.length > 0 && flaggedMerge.every((piece) => !pack.consequence(piece, "hybrid").correct), "on a flagged question, merging is offered often and is wrong");
// Every kind with a usual move has a variant where that move is wrong and another offered answer is right.
// (A flagged question can't have one: the mission validator holds every rules kind to one right route.)
const usual = { manual: "section", notice: "retire", latency: "linked", "wrong-result": "stage-import" };
for (const [kind, id] of Object.entries(usual)) {
  const turned = Array.from({ length: 24 }, (_, pick) => pieceFor(kind, pick)).filter((piece) => {
    const answers = cat.answersOf(piece);
    const move = answers.find((answer) => answer.id === id);
    return move && move.route !== pack.correctRoute(piece) && answers.some((answer) => answer.route === pack.correctRoute(piece));
  });
  assert.ok(turned.length > 0, `${kind}: some variant makes "${id}" wrong`);
}
assert.ok(Array.from({ length: 12 }, (_, pick) => pieceFor("mixed", pick)).every((piece) => pack.consequence(piece, "hybrid").correct && !pack.consequence(piece, "lexical").correct && !pack.consequence(piece, "semantic").correct), "a mixed slip needs both searches, merged");
for (const kind of pack.content.concepts) assert.ok([0, 1, 2].filter((at) => answerRight.has(`${kind}:${at}`)).length >= 2, `${kind}: the right answer moves around`);

// The settings: each option is distinct, the sound and old plans are complete, and a saved plan reads back.
for (const { id, options } of cat.settings) {
  assert.equal(new Set(options.map((option) => option.id)).size, options.length, `${id} options repeat`);
  assert.ok(options.some((option) => option.id === cat.soundPlan[id]) && options.some((option) => option.id === cat.oldPlan[id]));
}
assert.deepEqual(cat.parsePlan(JSON.parse(JSON.stringify(cat.soundPlan))), cat.soundPlan);
// A plan saved before the Approach page (no `approach`) still reads, as an index.
const { approach, ...older } = cat.soundPlan;
assert.deepEqual(cat.parsePlan(older), cat.soundPlan, "a plan saved without an approach reads as an index");
assert.equal(cat.parsePlan({ ...cat.soundPlan, match: "bm25" }), null);
for (const [kind, route] of Object.entries(cat.kindRules(cat.soundPlan))) assert.equal(route, pack.correctRoute(pack.rules.kinds.find(({ id }) => id === kind).sample));

// Research day.
const day = cat.researchDay();
const limits = pack.day.limits;
const p95 = (plan, result) => cat.p95Of(result.steps.map((step) => cat.queryWatch(step.actions[0].item, step.actions[0].route, plan)));
const queries = day.filter(({ item }) => ["exact-id", "plain", "mixed", "flagged"].includes(item.kind));
assert.ok(queries.some(({ item }) => item.kind === "mixed"), "research day has slips with a code and a question together");
const hard = queries.filter(({ item }) => item.kind === "flagged");
assert.ok(queries.length >= 20 && hard.length >= 1 && hard.length / queries.length <= .05, `hard questions are rare: ${hard.length} of ${queries.length}`);
const sound = cat.playPlan(cat.soundPlan, day, limits);
assert.ok(sound.passed, `the sound plan holds research day: ${sound.goals.filter((goal) => !goal.passed).map(({ label }) => label).join("; ")}`);
const soundP95 = p95(cat.soundPlan, sound);
assert.ok(soundP95 <= timing.limit, `sound p95 ${soundP95} ms is under the line`);
const hardTimes = sound.steps.filter((step) => step.actions[0].item.kind === "flagged").map((step) => cat.totalOf(cat.queryWatch(step.actions[0].item, step.actions[0].route, cat.soundPlan)));
assert.ok(hardTimes.every((ms) => ms > timing.limit), "the hard question takes longer than the line, and the p95 still holds");
assert.equal(cat.slowRoutine(sound.steps.map((step) => cat.queryWatch(step.actions[0].item, step.actions[0].route, cat.soundPlan))), 0, "no routine search is over the line");
const prompt = cat.playPlan({ ...cat.soundPlan, approach: "prompt" }, day, limits);
assert.ok(!prompt.passed && prompt.correct === 0, "the whole archive in one prompt fails research day");
assert.ok(cat.playPlan(cat.soundPlan, cat.normalMorning()).steps.every(({ correct }) => correct), "the sound plan gets a normal morning right");

const old = cat.playPlan(cat.oldPlan, day, limits);
assert.ok(!old.passed && old.stake > 0, "the old search fails research day");
const oldFates = old.steps.map((step) => cat.fateOf(step.actions[0].item, step.actions[0].route, { plan: cat.oldPlan }));
const twins = old.steps.filter((step, index) => oldFates[index] === "twin" && step.actions[0].item.kind === "exact-id");
assert.ok(twins.some((step) => step.actions[0].item.text === "Q-318" && step.actions[0].item.twin === "Q-381"), "the old search hands out Q-381 for Q-318");
assert.ok(old.steps.some((step, index) => oldFates[index] === "retired" && /Reserve a seat/.test(step.actions[0].item.query ?? "")), "under the old search R1 answers Reserve a seat");

const rerankAll = { ...cat.soundPlan, rerank: "all" };
assert.ok(p95(rerankAll, cat.playPlan(rerankAll, day, limits)) > timing.limit, "reranking every query breaks the 160 ms p95");

let changes = 0;
for (const { id, options } of cat.settings) for (const option of options) {
  if (option.id === cat.soundPlan[id]) continue;
  changes += 1;
  const plan = { ...cat.soundPlan, [id]: option.id };
  const result = cat.playPlan(plan, day, limits);
  assert.ok(!result.passed, `${id} → ${option.id} fails research day`);
  assert.ok(result.steps.some((step) => !step.correct && cat.planNote(step.actions[0].item, plan)), `${id} → ${option.id}: a wrong step says what the plan did`);
}

console.log(`Scissors and catalog · ${pieces} pieces, the right move always on offer · the sound plan holds research day (p95 ${soundP95} ms, ${sound.staffMinutes}/${limits.staffMinutes} min, ${sound.spendCents}/${limits.spendCents}¢) · the old search fails (${old.served - old.correct} wrong, Q-381 for Q-318, R1 for "Reserve a seat") · reranking everything breaks p95 · all ${changes} single changes to the plan fail.`);
