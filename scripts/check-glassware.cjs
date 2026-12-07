// The office's evaluation bench (lib/missions/eval-glassware.ts). By hand: every item's three answers are pack routes and
// include its right one, which is never strictly the longest (label + detail words), and no test item, offer or model
// item is dated ("Friday", "tomorrow", "Monday"). The sound protocol sends every kind its right route and holds canary
// week; last month's gate (the old protocol) fails it and matches what the pack says the replaced system did; every
// single change to the sound protocol (an option swapped for another, or left empty) fails canary week; readings follow
// the chosen model; the bench folds the way the room shows it; and only a random 5% canary brings enough appeals to read.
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

const root = process.env.GLASSWARE_ROOT || path.join(__dirname, "..");
const bench = require(path.join(root, "lib/missions/eval-glassware.ts"));
const { evalGlassware: pack, itemFor, soundKinds, inBars } = require(path.join(root, "lib/missions/packs/eval-glassware.ts"));
const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;
const routeIds = pack.routes.map(({ id }) => id);

// By hand: three answers per item, each a pack route, the right one among them and never strictly the longest.
let items = 0;
for (const kind of pack.content.concepts) for (const sound of [false, true]) {
  if (sound && !soundKinds.includes(kind)) continue;
  for (let pick = 0; pick < 12; pick += 1) {
    const item = itemFor(kind, pick, sound ? { sound: true } : undefined);
    items += 1;
    const answers = bench.answersFor(item);
    const right = pack.correctRoute(item);
    assert.equal(answers.length, 3, `${kind} (${pick}${sound ? ", sound" : ""}): three answers`);
    assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${kind} (${pick}): each answer is its own route`);
    for (const { route } of answers) assert.ok(routeIds.includes(route), `${kind}: ${route} is a pack route`);
    const mine = answers.find(({ route }) => route === right);
    assert.ok(mine, `${kind} (${pick}${sound ? ", sound" : ""}): the right answer (${right}) is offered`);
    const length = ({ label, detail }) => words(label) + words(detail);
    assert.ok(answers.some((answer) => answer !== mine && length(answer) >= length(mine)), `${kind} (${pick}${sound ? ", sound" : ""}): the right answer is the longest`);
    assert.ok(bench.questionFor(item) && bench.hintsFor(item).length === 2, `${kind}: a question and two hints`);
    assert.ok(item.facts.length <= 2, `${kind}: at most two facts under the evidence`);
    if (!["within-bars", "appeals-drop", "closure", "dispute"].includes(kind)) {
      const text = [item.says, item.heading, item.headline, ...item.facts.flat(), ...item.lines.flat()].join(" ");
      assert.ok(!/\b(Friday|tomorrow|Monday)\b/i.test(text), `${kind} (${pick}): no dated item (“${text.match(/\b(Friday|tomorrow|Monday)\b/i)?.[0]}”)`);
    }
    if (kind === "over-limit") assert.equal(right, item.candidate === "A" ? "carry" : "stop", "model A carries; B and C stay off");
    if (sound) assert.equal(right, "carry", `${kind}: an already-sound item goes through`);
    assert.equal(bench.routeFromProtocol(item, bench.soundProtocol), right, `${kind} (${pick}${sound ? ", sound" : ""}): the sound protocol sends it right`);
    if (!sound) assert.equal(bench.routeFromProtocol(item, bench.oldProtocol), pack.replacedRoute(item), `${kind} (${pick}): the old protocol is what the replaced gate did`);
  }
}

for (const id of bench.clauseIds) {
  const clause = bench.clauses[id];
  assert.ok(clause.options.some((option) => option.id === bench.soundProtocol[id]), `${id}: the sound option is offered`);
  assert.ok(clause.options.some((option) => option.id === bench.oldProtocol[id]), `${id}: last month's option is offered`);
  const sound = clause.options.find((option) => option.id === bench.soundProtocol[id]);
  const longest = Math.max(...clause.options.filter((option) => option !== sound).map((option) => words(option.label) + words(option.detail)));
  assert.ok(words(sound.label) + words(sound.detail) <= longest, `${id}: the sound option is the longest on its page`);
}
assert.ok(bench.clauseIds.filter((id) => bench.clauses[id].options[0].id === bench.soundProtocol[id]).length <= 1, "the sound option isn't listed first (the models keep their A, B, C order)");
assert.deepEqual(bench.pages.flatMap(({ clauses }) => clauses).sort(), [...bench.clauseIds].sort(), "every setting sits on one page");

const week = bench.canaryWeek();
assert.ok(week.length >= 18 && week.length <= 40);
assert.ok(pack.day.brief.includes(`${week.length} things`), `the week's brief counts its ${week.length} items`);
assert.deepEqual(new Set(week.map(({ item }) => item.day)), new Set([1, 2, 3, 4]), "canary week covers four days");
const sound = bench.playProtocol(bench.soundProtocol, week, pack.day.limits);
assert.ok(sound.passed, `the sound protocol holds canary week: ${sound.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; ")} (${sound.staffMinutes} min, ${sound.spendCents}¢)`);
const normal = bench.playProtocol(bench.soundProtocol, bench.normalRun());
assert.equal(normal.correct, normal.served, "the sound protocol gets every item of a normal run right");
assert.deepEqual(bench.kindRules(bench.soundProtocol), Object.fromEntries(pack.rules.kinds.map(({ id, sample }) => [id, pack.correctRoute(sample)])), "the sound protocol amounts to the sound rules");
const old = bench.playProtocol(bench.oldProtocol, week, pack.day.limits);
assert.ok(!old.passed && old.stake > 0 && old.exposed > 0, "last month's gate lets regressions through and closes disputes unreviewed");

// Readings follow the model: on B or C every canary day is over the reply-time bar.
for (const model of ["B", "C"]) {
  const reading = bench.withModel(itemFor("within-bars", 0), model).reading;
  assert.ok(!inBars(reading), `pilot-v2 on ${model} reads over the reply-time bar`);
}
assert.equal(bench.withModel(itemFor("within-bars", 0), "A").reading.p95, 1.8);

let changes = 0;
for (const id of bench.clauseIds) for (const option of [...bench.clauses[id].options.map((entry) => entry.id), null]) {
  if (option === bench.soundProtocol[id]) continue;
  changes += 1;
  const protocol = { ...bench.soundProtocol, [id]: option };
  const result = bench.playProtocol(protocol, week, pack.day.limits);
  assert.ok(!result.passed, `${id} → ${option ?? "nothing"} fails canary week`);
  // The blame lands on the page that holds the changed setting.
  const page = bench.pages.find(({ clauses }) => clauses.includes(id)).id;
  const blamed = new Set(result.steps.filter(({ correct }) => !correct).map((step) => bench.pageAtFault(step, protocol).setting));
  if (blamed.size) assert.ok(blamed.has(page), `${id} → ${option ?? "nothing"}: blamed on ${[...blamed].join(", ")}, not ${page}`);
}
assert.ok(!bench.protocolComplete(bench.emptyProtocol()) && bench.protocolComplete(bench.soundProtocol));
assert.deepEqual(bench.parseProtocol(JSON.parse(JSON.stringify(bench.soundProtocol))), bench.soundProtocol);
assert.deepEqual(bench.parseProtocol({ metrics: "nonsense", canary: "random-5", handoffs: "thumbs" }), { ...bench.emptyProtocol(), canary: "random-5" });

// The bench as the room shows it.
const soundBench = bench.benchOf(bench.entriesOf(sound.steps), bench.baseScene(bench.soundProtocol));
const oldBench = bench.benchOf(bench.entriesOf(old.steps), bench.baseScene(bench.oldProtocol));
assert.ok(["appeals", "new-layout", "small-org", "grounding"].every((slice) => soundBench.tubes[slice].level === 1 && soundBench.tubes[slice].mark === "ok"), "the sound protocol fills every tube");
assert.ok(soundBench.tubes.appeals.found > 0 && soundBench.tubes.appeals.cloudy, "the appeals tube clouds with its failure found");
assert.equal(soundBench.funnel, "random");
assert.equal(soundBench.disputes.closed, 2, "only the two closures on the canary were unreviewed (and each stopped it)");
assert.ok(soundBench.disputes.sent >= 1, "a routine reply went straight out");
assert.ok(soundBench.wires.some(({ from, action }) => from === "appeals" && action === "halt") && soundBench.wires.some(({ from, action }) => from === "closures" && action === "halt"));
assert.ok(oldBench.tubes["small-org"].level === 0 && oldBench.tubes.appeals.level < 1, "last month's gate leaves small organizations empty and appeals thin");
assert.ok(oldBench.funnel === "biased" && oldBench.valve === "open" && oldBench.gauges.join() === "score", "last month's gate: a biased canary still running, one blended dial");
assert.ok(oldBench.disputes.closed > soundBench.disputes.closed, "last month's gate closes disputes unreviewed");
assert.ok(oldBench.candidate.id === "B" && oldBench.candidate.over, "last month's gate runs model B over its limits");
const pending = bench.withPending(soundBench, itemFor("field-slice", 0));
assert.deepEqual(pending.pending, { at: "tubes", slice: "appeals", candidate: undefined }, "the item in front of you marks its tube");
const oldScore = bench.oldDashboard();
assert.ok(oldScore.every(({ score, current }) => score > current), "the blended dial reads better than current every day, appeals drop included");

// The canary feed: only the random 5% split brings enough appeals to read a 3-point fall within days.
for (const option of bench.clauses.canary.options) {
  const arm = bench.canaryArm(option.id);
  assert.equal(arm.reported, option.id === "random-5", `${option.id}: appeals readable ${arm.reported} (${arm.appealsPerDay} a day)`);
}
const fair = bench.canaryArm("random-5");
assert.ok(Math.abs(fair.candidateAppeals - fair.currentAppeals) < .001, "the lottery gives both sides the same appeals share");

console.log(`Lab glassware · ${items} items, three answers each, the right one offered and never the longest · the sound protocol holds canary week (${sound.staffMinutes}/${pack.day.limits.staffMinutes} min, ${sound.spendCents}/${pack.day.limits.spendCents}¢) · last month's gate gets ${old.correct} of ${old.served} right, lets ${old.stake} regressions through and closes ${old.exposed} disputes unreviewed · all ${changes} single changes to the protocol fail.`);
