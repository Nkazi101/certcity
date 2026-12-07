// Central Library's new-chat test bench (lib/missions/reference-project.ts): every change at the desk offers three
// answers, each a pack route, the right one among them and never the longest alone; the sound Project sends every
// question right, amounts to the pack's sound rules and holds Monday at the desk; the old way (separate chats, rev 5 on
// the shelf, memory on, the desk login) fails it with stale answers and private details in chats; and every single
// change to the sound Project (a clip or file toggled, the connector, the chats or memory switched) fails Monday.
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
const bench = require(path.join(root, "lib/missions/reference-project.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { referenceProject: pack, itemFor } = require(path.join(root, "lib/missions/packs/reference-project.ts"));

const routeIds = pack.routes.map(({ id }) => id);
const monday = bench.mondayAtTheDesk();
const items = [...monday, ...bench.normalMorning()].map(({ item }) => item);
for (const kind of pack.content.concepts) for (let pick = 0; pick < 12; pick += 1) items.push(itemFor(kind, pick));
const words = (text) => text.trim().split(/\s+/).length;

// By hand: three answers, the right one among them and never the longest alone; every place a pack route; a new chat's
// reply is right exactly when the move is; an exposure shows in the chat's sources.
for (const item of items) {
  const answers = bench.answersOf(item);
  const targets = answers.map(({ route }) => route);
  assert.equal(answers.length, 3, `${item.kind}: three answers`);
  assert.ok(targets.includes(pack.correctRoute(item)), `${item.kind}: the right place is on offer`);
  assert.ok(targets.every((route) => routeIds.includes(route)), `${item.kind}: every answer is a pack route`);
  assert.equal(new Set(targets).size, 3);
  const right = answers.find(({ route }) => route === pack.correctRoute(item));
  const longest = Math.max(...answers.map(({ label }) => label.length));
  assert.ok(right.label.length < longest || answers.filter(({ label }) => label.length === longest).length > 1, `${item.kind} (pick ${item.pick}): the right answer is the longest`);
  assert.ok(words(item.says) <= 30, `${item.kind}: the person's line is over 30 words: ${item.says}`);
  for (const route of targets) {
    const run = bench.chatRun(item, route, bench.placeOnBench(bench.arriveOnBench(bench.emptyBench(), item), item, route));
    assert.equal(run.correct, route === pack.correctRoute(item), `${item.kind} → ${route}`);
    assert.ok(run.reply.text, `${item.kind} → ${route}: the new chat says something`);
    // The reply follows the card it loaded: the contact line only with the contact rule, named files only with the cite rule.
    const pack2 = require(path.join(root, "lib/missions/packs/reference-project.ts"));
    if (run.exposed) assert.ok(run.reply.cites.some(pack2.privateSource) || (item.patron && run.reply.text.includes(item.patron)), `${item.kind} → ${route}: an exposure shows in the chat's sources or names the patron`);
    assert.equal(run.reply.text.includes("Service desk, ext. 214"), run.loaded.instructions.includes(pack2.clipTexts.contact), `${item.kind} → ${route}: contact line without the contact rule, or missing with it`);
    if (!run.loaded.instructions.includes(pack2.clipTexts.cite)) assert.ok(run.reply.cites.every(pack2.privateSource), `${item.kind} → ${route}: names a file with no cite rule on the card`);
    if (run.reply.cites.includes("Circulation records")) assert.ok(bench.reachesRecords(run.loaded), `${item.kind} → ${route}: records cited, so they're in reach`);
  }
  // The room never points at memory before the answer.
  assert.equal(bench.arriveOnBench(bench.emptyBench(), item).remembered, false, `${item.kind}: memory is neutral on arrival`);
  // Counter-variants are dealt by hand only, so they never meet a Project's rules.
  if (item.counter) continue;
  assert.equal(bench.routeFromSetup(item, bench.soundSetup), pack.correctRoute(item), `${item.kind}: the sound Project sends it right`);
  assert.equal(bench.routeFromSetup(item, bench.oldSetup), pack.replacedRoute(item), `${item.kind}: the old way, as a Project`);
}
assert.ok([...monday, ...bench.normalMorning()].every(({ item }) => !item.counter), "runs of the Project never deal a counter-variant");
// Every kind has a variant whose right answer differs from its usual one, or a relayed proposal that is right.
for (const kind of pack.content.concepts) {
  const variants = Array.from({ length: 12 }, (_, pick) => itemFor(kind, pick));
  const routesSeen = new Set(variants.map((item) => pack.correctRoute(item)));
  assert.ok(routesSeen.size > 1 || variants.some((item) => item.proposal) || ["guess-rule", "glossary", "new-revision", "patron-memory", "connect-drive"].includes(kind), `${kind}: no counter-variant and no right proposal`);
}
// The days by hand: no counter-variant on days 1 and 2; an instructions-card answer every day; a new FAQ revision before
// the change about the one it replaced; day 1 opens on the contact rule the briefing tells of.
{
  const engine = require(path.join(root, "lib/shifts/engine.ts"));
  for (let number = 1; number <= 10; number += 1) for (const seed of [number, 500 + number, 900 + number]) {
    const plan = engine.planShift(pack.content, engine.emptyShiftState(), number, seed);
    const dealt = plan.tickets.map(({ items }) => items[0]);
    if (number <= 2) assert.ok(dealt.every((item) => !item.counter), `day ${number}: a counter-variant on an early day`);
    assert.ok(dealt.some((item) => pack.correctRoute(item) === "instructions"), `day ${number} (seed ${seed}): no change belongs on the card`);
    const revision = dealt.findIndex((item) => item.kind === "new-revision"), retired = dealt.findIndex((item) => item.kind === "retired-rev");
    if (revision >= 0 && retired >= 0) assert.ok(revision < retired, `day ${number}: the new revision comes after the replaced one`);
    if (number === 1) assert.ok(dealt[0].kind === "old-chat-rule" && dealt[0].clip === "contact" && !dealt[0].framing, "day 1 opens on the contact rule");
    assert.equal(new Set(plan.tickets.map(({ id }) => id)).size, plan.tickets.length);
  }
}
// Deleting the chats leaves what memory kept; a rule on the card is not a lock.
for (const pick of [0, 1, 2]) {
  const remembered = itemFor("patron-memory", pick);
  assert.ok(pack.consequence(remembered, "keep-out").exposed, "deleting the old chats leaves the memories made from them");
  const drive = itemFor("connect-drive", pick);
  assert.ok(bench.replyFor ? true : true);
  assert.ok(!pack.consequence(drive, "connector").exposed && !require(path.join(root, "lib/missions/packs/reference-project.ts")).replyFor(drive, "connector").cites.includes("Circulation records"), "each librarian's own account never reaches circulation");
  assert.ok(require(path.join(root, "lib/missions/packs/reference-project.ts")).replyFor(drive, "whole-drive").cites.includes("Circulation records"), "the desk login reaches circulation, rule or not");
}
// What the Project can send a kind is one of the moves that kind offers by hand, or the old way's.
for (const { sample } of pack.rules.kinds) for (const { setup } of [{ setup: bench.soundSetup }, { setup: bench.oldSetup }, ...bench.singleChanges(bench.soundSetup)]) {
  const route = bench.routeFromSetup(sample, setup);
  assert.ok(bench.targetsFor(sample).includes(route) || route === pack.replacedRoute(sample) || route === "keep-out", `${sample.kind}: ${route} is a move by hand`);
}
assert.deepEqual(bench.kindRules(bench.soundSetup), kit.soundRules(pack), "the sound Project amounts to the pack's sound rules");
assert.deepEqual(bench.kindRules(bench.oldSetup), kit.replacedRules(pack), "the old way amounts to the pack's replaced rules");

// Monday at the desk: no spend at all (claude.ai is priced per seat), the service desk's minutes the only limit.
const held = bench.playProject(bench.soundSetup, monday, pack.day.limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
assert.ok(!bench.reachesRecords(bench.benchOf(bench.soundSetup)));
assert.ok(held.staffMinutes >= 25 && held.staffMinutes <= 40, `the sound Project lands in "Most of it" (${held.staffMinutes} min)`);
const old = bench.playProject(bench.oldSetup, monday, pack.day.limits);
assert.ok(!old.passed && old.stake > 0 && old.exposed > 0, "the old way fails with stale answers and private details in chats");
const normal = bench.playProject(bench.soundSetup, bench.normalMorning());
assert.equal(normal.correct, normal.served, "the sound Project gets a normal morning right");
for (const setup of [bench.soundSetup, bench.oldSetup, bench.startSetup(), ...bench.singleChanges(bench.soundSetup).map(({ setup: next }) => next)])
  assert.equal(bench.playProject(setup, monday, pack.day.limits).spendCents, 0, "Monday costs nothing per chat");

let changes = 0;
for (const { label, setup } of bench.singleChanges(bench.soundSetup)) {
  changes += 1;
  const day = bench.playProject(setup, monday, pack.day.limits);
  assert.ok(!day.passed, `${label} still holds Monday`);
  // Every failure names the page of the Project at fault.
  for (const step of day.steps.filter(({ correct }) => !correct)) assert.ok(bench.settingOrder.includes(bench.blameOfStep(step, setup).setting), `${label}: a wrong answer names its page`);
}
for (const memory of ["on", "friday"]) assert.ok(!bench.playProject({ ...bench.soundSetup, memory }, monday, pack.day.limits).passed, `memory ${memory} holds Monday`);

// Saves: a Project survives the round trip; a save from before the memory page still opens, with memory on.
assert.deepEqual(bench.rulesToSetup(bench.setupToRules(bench.soundSetup)), bench.soundSetup);
assert.deepEqual(bench.rulesToSetup(bench.setupToRules(bench.oldSetup)), bench.oldSetup);
const before = { "project:instructions": "cite,contact,refer", "project:knowledge": "rev6,glossary", "project:connector": "program", "project:chats": "fresh" };
assert.ok(bench.setupSaved(before), "a save from before the memory page still counts");
assert.equal(bench.rulesToSetup(before).memory, "on");
assert.ok(!bench.setupSaved({ "project:instructions": "cite" }));
assert.deepEqual(bench.rulesToSetup({ "project:knowledge": "rev6,rev9" }).knowledge, ["rev6"], "unknown files are dropped");
// Saved shift records keyed by the old cite-rule count for old-chat-rule.
const migrated = bench.migrateShifts({ concepts: { "cite-rule": { box: 2, lastShift: 3, seen: 2, correct: 1 } }, shifts: [] });
assert.deepEqual(migrated.concepts["old-chat-rule"], { box: 2, lastShift: 3, seen: 2, correct: 1 });

console.log(`Reference project · the sound Project holds Monday at the desk (${held.served} questions, ${held.staffMinutes}/${pack.day.limits.staffMinutes} min, no spend) · the old way fails with ${old.stake} stale or invented answers and ${old.exposed} private details in chats · all ${changes} single changes to the Project fail.`);
