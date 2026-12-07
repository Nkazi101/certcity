// The application release room's rail yard (lib/missions/release-yard.ts): every arrival offers three direct answers,
// each a different pack route, the right one among them and never the strictly longest; every answer that can be picked
// has a result, and every wrong one a miss note built from the arrival (never in the speaker's own name); the box keeps to
// one thing and at most two facts. The sound yard rules send every arrival right, amount to the pack's sound rules and
// hold release day; the old yard (default model, @latest, the routine-only gate, a rollback on overall accuracy toward
// @latest, everything on Opus) fails it; every single change to the sound yard rules fails release day; and the gate
// trap is kept on purpose (an every-kind-at-60% or an average gate gets the normal Tuesday right and fails release day,
// research/mission-briefs/release-yard.md §5). The room's reading of a day agrees with it: the old yard leaves
// wrong-address letters at the live group and at every customer's line, the sound yard leaves none.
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
const yard = require(path.join(root, "lib/missions/release-yard.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { releaseYard: pack, itemFor, fixtureOf } = require(path.join(root, "lib/missions/packs/release-yard.ts"));

const routeIds = new Set(pack.routes.map(({ id }) => id));
const day = yard.releaseDay();
const every = [];
const walk = (item) => { every.push(item); if (item.next) walk(item.next); };
for (const { item } of [...day, ...yard.normalDay()]) walk(item);
for (const kind of pack.content.concepts) for (let pick = 0; pick < 30; pick += 1) walk(itemFor(kind, pick));
const words = (text) => text.replace(/`/g, "").split(/\s+/).filter(Boolean).length;

// By hand: three answers, each a different pack route, the right one on offer and never the strictly longest.
let longest = 0;
for (const item of every) {
  const where = `${item.kind} (${item.label})`;
  const moves = yard.movesFor(item);
  assert.equal(moves.length, 3, `${where}: three answers`);
  assert.ok(moves.every(({ route }) => routeIds.has(route)), `${where}: answers are pack routes`);
  assert.equal(new Set(moves.map(({ route }) => route)).size, 3, `${where}: each answer is a different route`);
  const right = pack.correctRoute(item);
  const key = moves.find(({ route }) => route === right);
  assert.ok(key, `${where}: the right answer is on offer`);
  const size = ({ label, detail }) => `${label} ${detail}`.replace(/`/g, "").length;
  if (moves.every((move) => move === key || size(move) < size(key))) longest += 1;
  for (const move of moves) {
    const outcome = pack.consequence(item, move.route);
    assert.ok(outcome.text && outcome.text.length < 220, `${where} → ${move.route}: result text`);
    if (move.route === right) continue;
    const note = yard.missOf(item, move.route);
    assert.ok(note && words(note) <= 45, `${where} → ${move.route}: a miss note about this arrival, under 45 words`);
    const speaker = item.from === "simon" ? "Simon" : "Priya";
    assert.ok(!note.includes(speaker), `${where} → ${move.route}: ${speaker} explains it, so the note doesn't name ${speaker}`);
  }
  assert.ok(yard.ruleOf(item.kind, item), `${where}: a rule after a right move`);
  assert.ok(yard.questionOf(item).endsWith("?"), `${where}: a question`);
  const box = yard.evidenceOf(item);
  assert.ok(box.headline && box.lines.length <= 2, `${where}: one large thing and at most two facts`);
  assert.equal(yard.hintsOf(item).length, 2, `${where}: two hints`);
  assert.equal(yard.routeFromYard(item, yard.soundYard), pack.correctRoute(item), `${where}: the sound yard sends it right`);
  assert.equal(yard.routeFromYard(item, yard.oldYard), pack.replacedRoute(item), `${where}: the old yard is the replaced system`);
}
assert.equal(longest, 0, `${longest} arrivals have the right answer as the strictly longest`);
// The answer that is never right at a place must not be marked by its length either: at most two thirds of that place's
// arrivals have it as the strictly longest (the second wording makes it the shortest).
{
  const size = ({ label, detail }) => `${label} ${detail}`.replace(/`/g, "").length;
  const byPlace = new Map();
  for (const item of every) {
    const list = byPlace.get(fixtureOf(item)) ?? [];
    byPlace.set(fixtureOf(item), [...list, item]);
  }
  for (const [place, items] of byPlace) {
    const right = new Set(items.map((item) => pack.correctRoute(item)));
    for (const route of new Set(items.flatMap((item) => yard.movesFor(item).map((move) => move.route)))) {
      if (right.has(route)) continue;
      const offered = items.filter((item) => yard.movesFor(item).some((move) => move.route === route));
      const marked = offered.filter((item) => { const moves = yard.movesFor(item); const it = moves.find((move) => move.route === route); return moves.every((move) => move === it || size(move) < size(it)); });
      assert.ok(marked.length <= offered.length * 2 / 3, `${place}: "${route}" is never right and is the longest in ${marked.length} of ${offered.length}`);
    }
  }
}
assert.deepEqual(yard.kindRules(yard.soundYard), kit.soundRules(pack), "the sound yard amounts to the pack's sound rules");
for (const concept of pack.content.concepts) assert.ok(yard.clueOf[concept] && yard.practise[concept], `${concept}: a clue and a practise line`);

// Release day: the sound yard holds, the old yard fails.
const limits = pack.day.limits;
const held = yard.playYard(yard.soundYard, day, limits);
assert.ok(held.passed, `the sound yard fails release day: ${held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; ")}`);
const tuesday = (rules) => yard.playYard(rules, yard.normalDay());
const normal = tuesday(yard.soundYard);
assert.equal(normal.correct, normal.served, "the sound yard gets the normal day right");
const old = yard.playYard(yard.oldYard, day, limits);
assert.ok(!old.passed && old.stake > 0 && old.spendCents > limits.spendCents, "the old yard fails release day, over budget, with wrong addresses");

// Every single change to the sound yard rules fails release day; the gate trap passes Tuesday on purpose.
let changes = 0;
const tuesdayPasses = [];
for (const { id, options } of yard.yardRules) for (const option of options) {
  if (option.id === yard.soundYard[id]) continue;
  changes += 1;
  const changed = { ...yard.soundYard, [id]: option.id };
  assert.ok(!yard.playYard(changed, day, limits).passed, `${id} → ${option.id} still holds release day`);
  const normalDay = tuesday(changed);
  if (normalDay.correct === normalDay.served) tuesdayPasses.push(`${id}:${option.id}`);
}
assert.deepEqual(tuesdayPasses.sort(), ["signal:average-0.8", "signal:every-0.6"], "only the gate trap (every kind at 60%, the average at 80%) passes Tuesday and fails release day");

// Every wrong yard rule says why, in the rule's own words.
for (const { id, options } of yard.yardRules) for (const option of options) {
  const result = tuesday({ ...yard.soundYard, [id]: option.id });
  for (const step of result.steps.filter(({ correct }) => !correct)) {
    const item = step.actions.at(-1).item;
    assert.ok(yard.becauseOf(item, { ...yard.soundYard, [id]: option.id }).startsWith("Your"), `${id} → ${option.id}: a reason for ${item.label}`);
  }
}

// The room reads the same day: letters pile up under the old yard, none under the sound yard.
const actionsOf = (result) => result.steps.flatMap((step) => step.actions.map(({ item, route }) => ({ item, route })));
const soundScene = yard.yardSceneOf(actionsOf(held));
const oldScene = yard.yardSceneOf(actionsOf(old));
assert.deepEqual(soundScene.harm, { production: 0, cohort: 0, sonnet: 0 });
assert.ok(soundScene.spend <= soundScene.budget && soundScene.budget === limits.spendCents, "the sound yard's spend is within the day's budget");
assert.equal(soundScene.spend, held.spendCents, "the room's spend matches the day's");
assert.ok(oldScene.harm.production > 0 && oldScene.harm.cohort > 0 && oldScene.spend > oldScene.budget, "the old yard sends wrong addresses from every customer's line and the live group, over budget");
assert.equal(oldScene.production.prompt, "address-v22");
assert.ok(soundScene.cohort.thrown && soundScene.production.prompt === "address-v22" && !soundScene.production.bad);
// Before an answer, the room shows what is waiting.
for (const item of every) assert.equal(yard.yardSceneOf([], item).arriving.at, fixtureOf(item), `${item.label}: the room shows it arriving`);

// Saves: the yard survives the round trip, and an incomplete one doesn't count.
assert.deepEqual(yard.rulesToYard(yard.yardToRules(yard.soundYard)), yard.soundYard);
assert.deepEqual(yard.rulesToYard(yard.yardToRules(yard.oldYard)), yard.oldYard, "an older save (the old yard's ids) still reads");
assert.equal(yard.parseYard(JSON.stringify({ "yard:couplings": "exact" })), null);
assert.equal(yard.parseYard("not json"), null);

// The stage-1 box in words (person's line, kind, headline, facts, question, answers), for three samples.
const boxWords = (item) => {
  const box = yard.evidenceOf(item);
  return words([item.line, box.kind, box.headline, ...box.lines.flat(), "More details", yard.questionOf(item), ...yard.movesFor(item).flatMap(({ label, detail }) => [label, detail])].join(" "));
};
const samples = [itemFor("loose-car", 0), itemFor("no-spread", 0), itemFor("window-breach", 0)];
const worst = Math.max(...every.map(boxWords));
assert.ok(worst <= 110, `a stage-1 box runs to ${worst} words`);

console.log(`Release yard · ${every.length} arrivals each offer three answers, the right one never the longest · box words ${samples.map((item) => `${item.kind} ${boxWords(item)}`).join(", ")} (worst ${worst}) · the sound yard holds release day (${held.staffMinutes}/${limits.staffMinutes} min, $${(held.spendCents / 100).toFixed(2)} of $${(limits.spendCents / 100).toFixed(2)}) · the old yard fails with ${old.stake} wrong-address releases at $${(old.spendCents / 100).toFixed(2)} · all ${changes} single changes to the yard rules fail; the gate trap passes Tuesday.`);
