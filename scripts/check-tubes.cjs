// Old Courthouse pneumatic tubes (lib/missions/permit-tubes.ts): by hand, every moment offers its right move and every
// move is a pack route; a rack filled by tag (or in landing order) amounts to the route it stands for, and the rack the old
// counter leaves (landing order) is always crossed somewhere; the standing procedure amounts to the pack's per-kind rules on
// every item; the sound procedure holds permit day; the old counter (landing order, failures sent plain, acknowledgment on
// the first result, last open conversation, Claude picking every lookup) fails it; every single change to the sound
// procedure fails permit day; and the blame for each single change names the setting that was changed.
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
const tubes = require(path.join(root, "lib/missions/permit-tubes.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { permitIntake: pack, momentFor, judgeRack, consequence } = require(path.join(root, "lib/missions/packs/permit-intake.ts"));

const words = require(path.join(root, "lib/missions/permit-words.ts"));
const routeIds = new Set(pack.routes.map(({ id }) => id));
const day = tubes.permitDay();
const chain = (item) => { const items = []; for (let at = item; at; at = at.next) items.push(at); return items; };
const moments = [...day, ...tubes.normalMorning()].flatMap(({ item }) => chain(item));
for (const kind of pack.content.concepts) for (let pick = 0; pick < 12; pick += 1) moments.push(...chain(momentFor(kind, pick)));
// Stage 1's sets that happen to land in asking order: the old counter's rack is already right, so a reflexive swap crosses it.
for (const kind of ["timeout", "split"]) for (let pick = 0; pick < 12; pick += 1) moments.push(momentFor(kind, pick, undefined, true));

let racks = 0;
for (const moment of moments) {
  const right = pack.correctRoute(moment);
  // By hand: the right move is on offer, each move is a different pack route.
  const moves = tubes.movesFor(moment);
  assert.ok(moves.includes(right), `${moment.kind}: the right move is on offer`);
  assert.ok(moves.length >= 2 && moves.every((route) => routeIds.has(route)), `${moment.kind}: moves are pack routes`);
  assert.equal(new Set(moves).size, moves.length);
  // The rack: each send move is a rack the learner can fill, and it reads back as that route.
  if (tubes.isCapsules(moment)) for (const route of moves) {
    if (moment.inOrder && route === "arrival") continue;
    racks += 1;
    assert.equal(tubes.routeFromAssembly(moment, tubes.assemblyFor(moment, route)), route, `${moment.kind} ${moment.file}: a ${route} rack reads as ${route}`);
  }
  // Landing order is never the asking order, so going by order always crosses a slot: the old counter's rack is a trap.
  if (tubes.isCapsules(moment) && !moment.out.length && moment.inOrder) {
    assert.ok(!tubes.crossedRack(moment, tubes.assemblyFor(moment, "arrival").slots), `${moment.file}: an in-order set's rack starts right`);
  } else if (tubes.isCapsules(moment) && !moment.out.length) {
    assert.ok(moment.calls.some(({ id }, index) => moment.back[index].id !== id), `${moment.file}: landing order crosses`);
    const fresh = tubes.assemblyFor(moment, "arrival");
    assert.ok(tubes.crossedRack(moment, fresh.slots), `${moment.file}: the old counter's rack is crossed`);
    assert.equal(tubes.routeFromAssembly(moment, { ...fresh, flagged: moment.back.filter(({ status }) => status === "empty").map(({ id }) => id) }), "arrival", `${moment.file}: a fresh rack sent with the right red tab still reads as arrival`);
  }
  // A held set whose last capsule lands with an answer has no follow-up; one that lands empty comes back as a timeout.
  if (moment.kind === "early") assert.equal([moment.lands, moment.next, moment.slow].filter(Boolean).length, 1, `${moment.file}: an early moment lands, follows up, or waits on a slow office`);
  if (moment.steps) assert.ok(tubes.shotFor(moment, right, 1).steps, `${moment.file}: the right shot shows who ran the lookups`);
  // The procedure: sound gives the right route, the old counter gives the replaced one, on every item of every kind.
  assert.equal(tubes.routeFromPlan(moment, tubes.soundPlan), right, `${moment.kind} ${moment.file}: the sound procedure`);
  assert.equal(tubes.routeFromPlan(moment, tubes.oldPlan), pack.replacedRoute(moment), `${moment.kind} ${moment.file}: the old counter`);
  // Layout A's answers (lib/missions/permit-words.ts): each a pack route, exactly one right, the right one never the longest;
  // a rack fixed by tag gives each answer its own route, and the old counter's rack (landing order) is wrong whatever is
  // picked, except a held set whose last capsule comes back empty (its rack is checked when that capsule lands).
  const answers = words.answersOf(moment);
  assert.ok(answers.length >= 2 && answers.every(({ route }) => routeIds.has(route)), `${moment.kind}: answers are pack routes`);
  const byTag = Object.fromEntries(moment.calls.map(({ id }) => [id, moment.back.some((capsule) => capsule.id === id) ? id : null]));
  const routed = answers.map((answer) => tubes.isCapsules(moment) ? words.routeOfRack(moment, byTag, answer).route : answer.route);
  assert.equal(routed.filter((route) => route === right).length, 1, `${moment.kind} ${moment.file}: exactly one answer is right`);
  const rightLabel = answers[routed.indexOf(right)].label.length;
  assert.ok(answers.some(({ label }, index) => routed[index] !== right && label.length >= rightLabel), `${moment.kind} ${moment.file}: the right answer is the longest`);
  if (tubes.isCapsules(moment)) {
    const fresh = words.startRack(moment);
    for (const answer of answers) {
      const route = words.routeOfRack(moment, fresh, answer).route;
      if (moment.kind === "early" && !moment.lands && !moment.slow && answer.route === "hold") assert.equal(route, "hold");
      else if (moment.inOrder) assert.equal(route, answer.route, `${moment.file}: an in-order rack sends as answered`);
      else assert.notEqual(route, right, `${moment.kind} ${moment.file}: the old counter's rack passes with “${answer.label}”`);
    }
    assert.ok(words.missNoteOf(moment, "arrival", answers[0].key, fresh), `${moment.file}: a crossed rack has a note`);
  }
  for (const [index, answer] of answers.entries()) if (routed[index] !== right) assert.ok(words.missNoteOf(moment, routed[index], answer.key), `${moment.kind}: “${answer.label}” has a note`);
  assert.ok(words.sayOf(moment) && words.questionOf(moment) && words.hintsOf(moment).length === 2 && words.ruleOf(moment.kind, moment) && words.clueOf(moment.kind));
  // The room's shot for the right move shows every slot paired to its own call.
  const shot = tubes.shotFor(moment, right, 1);
  for (const [index, slot] of shot.slots.entries()) if (slot) assert.equal(slot.call, index, `${moment.file}: right shot pairs slot ${index}`);
}

// A rack the learner fixed only in part is judged as sent: the crossed-rack line names a slot still crossed in that rack
// (eligibility first), never the old counter's crossing.
let partial = 0;
for (const moment of moments) {
  if (!tubes.isCapsules(moment) || moment.out.length) continue;
  const fresh = words.startRack(moment);
  const calls = moment.calls.map(({ id }) => id);
  for (let a = 0; a < calls.length; a += 1) for (let b = a + 1; b < calls.length; b += 1) {
    const rack = { ...fresh, [calls[a]]: fresh[calls[b]], [calls[b]]: fresh[calls[a]] };
    if (!tubes.crossedRack(moment, rack)) continue;
    const crossed = moment.calls.flatMap((call) => rack[call.id] && rack[call.id] !== call.id
      ? [{ as: call.office, got: moment.back.find(({ id }) => id === rack[call.id]).office }] : []);
    const { got, as } = crossed.find(({ as: slot }) => slot === "eligibility") ?? crossed[0];
    const text = judgeRack(moment.id, rack, () => consequence(moment, "arrival").text);
    assert.ok(text.includes(`The ${got} capsule sat in the ${as} slot`), `${moment.file}: a partly fixed rack's line names its own crossing (${text})`);
    partial += 1;
  }
}
assert.ok(partial > 0);
// The day's recap keys each kind's clue by its text, so no two kinds share one.
const clues = pack.content.concepts.map((kind) => words.clueOf(kind));
assert.equal(new Set(clues).size, clues.length, "every kind has its own clue");

assert.deepEqual(tubes.kindRules(tubes.soundPlan), kit.soundRules(pack), "the sound procedure amounts to the pack's sound rules");
assert.deepEqual(tubes.kindRules(tubes.oldPlan), kit.replacedRules(pack), "the old counter amounts to the replaced rules");

const held = tubes.playPlan(tubes.soundPlan, day, pack.day.limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
const old = tubes.playPlan(tubes.oldPlan, day, pack.day.limits);
assert.ok(!old.passed && old.stake > 0 && old.exposed > 0, "the old counter fails with wrong replies and another resident's details");
const normal = tubes.playPlan(tubes.soundPlan, tubes.normalMorning());
assert.equal(normal.correct, normal.served, "the sound procedure gets a normal morning right");

// Every single change to the sound procedure fails permit day, and amounts to rules consistent on every item.
let changes = 0;
for (const { id, options } of tubes.settings) for (const { id: option } of options) {
  if (option === tubes.soundPlan[id]) continue;
  changes += 1;
  const plan = { ...tubes.soundPlan, [id]: option };
  const rules = tubes.kindRules(plan);
  for (const moment of moments) assert.equal(tubes.routeFromPlan(moment, plan), rules[moment.kind], `${id} → ${option}: ${moment.kind} ${moment.file} follows its kind's rule`);
  const run = tubes.playPlan(plan, day, pack.day.limits);
  assert.ok(!run.passed, `${id} → ${option} still holds permit day`);
  // Stage 2 names the setting that was changed for every application it sent wrong on a normal morning.
  const morning = tubes.playPlan(plan, tubes.normalMorning());
  const wrongSteps = morning.steps.filter(({ correct }) => !correct);
  assert.ok(wrongSteps.length > 0, `${id} → ${option}: the normal morning catches it`);
  for (const step of wrongSteps) assert.equal(tubes.settingAtFault(step, plan).setting, id, `${id} → ${option}: blame on ${step.customer.item.file}`);
  for (const step of run.steps) assert.ok(tubes.runWords(step, plan).length > 0);
}

// The room on the day: the old counter leaks acknowledgments into the outbox; the sound procedure only posts them.
const leaked = tubes.outboxOf(tubes.movesOfSteps(tubes.playPlan({ ...tubes.soundPlan, gate: "first" }, day).steps)).leaked;
assert.ok(leaked > 0, "acknowledging on the first result leaks into the outbox");
assert.equal(tubes.outboxOf(tubes.movesOfSteps(held.steps)).leaked, 0);
assert.ok(held.steps.every((step, index) => tubes.shotForStep(step, index).id === index));

// Saves: a plan survives the round trip; unknown options are dropped.
assert.deepEqual(tubes.rawToPlan(tubes.planToRaw(tubes.soundPlan)), tubes.soundPlan);
assert.ok(!tubes.planComplete(tubes.rawToPlan(JSON.stringify({ join: "tag", errors: "sometimes" }))));
assert.ok(tubes.planComplete(tubes.soundPlan) && !tubes.planComplete(tubes.emptyPlan()));
// A plan saved before the lookups page loads with every other page set and that one blank.
const older = tubes.rawToPlan(JSON.stringify({ join: "tag", errors: "failed", timing: "all", gate: "both", resume: "log" }));
assert.ok(older && older.resume === "log" && older.steps === null && !tubes.planComplete(older));

console.log(`Pneumatic tubes · ${moments.length} moments pair, gate and file as the pack judges (${racks} racks read back) · the sound procedure holds permit day at ${held.staffMinutes}/${pack.day.limits.staffMinutes} min and ${held.spendCents}/${pack.day.limits.spendCents}¢ · the old counter fails with ${old.stake} wrong replies and ${old.exposed} borrowed files · all ${changes} single changes to the procedure fail.`);

// Each day's tickets carry their own applications: one file never shows two sets of facts on a day (the canonical P-42,
// whose split and refused letter are one story, aside). Day one opens on Malik's single empty capsule.
const engine = require(path.join(root, "lib/shifts/engine.ts"));
let days = 0, inOrder = 0;
for (let number = 1; number <= 8; number += 1) for (let seed = 1; seed <= 250; seed += 1) {
  const plan = engine.planShift(pack.content, engine.emptyShiftState(), number, seed);
  const files = plan.tickets.map(({ items }) => items[0].file).filter((file) => file !== "P-42");
  assert.equal(new Set(files).size, files.length, `day ${number} (seed ${seed}) repeats a file: ${files.join(", ")}`);
  if (number === 1) assert.equal(plan.tickets[0].items[0].kind, "timeout", "day one opens on a single empty capsule");
  inOrder += plan.tickets.filter(({ items }) => items[0].inOrder).length;
  days += 1;
}
assert.ok(inOrder > 0, "some sets land in asking order");
console.log(`Days · ${days} planned days, no file twice on a day · ${inOrder} sets landed in asking order.`);
