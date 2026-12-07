// The support pilot's service envelope (lib/missions/service-envelope.ts): by hand every ask offers all five routes, each
// worded for the ask, the right one among them; the right option isn't the longest everywhere; the agreement's clauses
// govern every kind exactly once; the sound agreement amounts to the pack's sound rules and holds the pilot month;
// upstairs' draft plan is the replaced system and fails it with disputes closed undecided; every single change to the
// sound agreement fails the month. In the room the sound agreement pins A, flows the forty disputes to DeShawn's team,
// seats owners at the review table and fires the rollback in week 4; the draft pins B, opens the dispute lane and leaves
// customers waiting.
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
const envelope = require(path.join(root, "lib/missions/service-envelope.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { serviceEnvelope: pack, askFor, versions } = require(path.join(root, "lib/missions/packs/service-envelope.ts"));
const routeIds = pack.routes.map(({ id }) => id);

// By hand: every version of every ask offers all five routes, each once, with a label and a detail; the right one is there.
let longestRight = 0, asks = 0;
for (const kind of pack.content.concepts) for (let variant = 0; variant < versions[kind].length; variant += 1) {
  const ask = askFor(kind, variant);
  const offered = envelope.optionsFor(ask);
  asks += 1;
  assert.deepEqual(offered.map(({ route }) => route).sort(), [...routeIds].sort(), `${kind}/${variant}: every route on offer, once`);
  for (const option of offered) assert.ok(option.label && option.detail && option.mark, `${kind}/${variant}/${option.route}: label, detail, mark`);
  const right = offered.find(({ route }) => route === pack.correctRoute(ask));
  assert.ok(right, `${kind}/${variant}: the right option is on offer`);
  if (offered.every((option) => option === right || option.label.length < right.label.length)) longestRight += 1;
  // What the chart draws for one choice is a fact about the choice, never a verdict: no option is marked right or wrong.
  for (const option of offered) assert.ok(!("correct" in option.mark) && !("right" in option.mark), `${kind}/${variant}: marks carry no verdict`);
}
assert.ok(longestRight <= asks / 2, `the right option is the longest on ${longestRight} of ${asks} asks`);

// The agreement: one clause per kind, its sample the pack's sample, the sound and draft agreements the pack's rules.
const kinds = pack.rules.kinds.map(({ id }) => id);
assert.deepEqual(envelope.clauses.map(({ kind }) => kind).sort(), [...kinds].sort(), "each kind has exactly one clause");
for (const clause of envelope.clauses) {
  assert.ok(clause.heading && clause.question, `${clause.kind}: heading and question`);
  for (const route of routeIds) assert.ok(!new RegExp(`\\b${route}\\b`, "i").test(clause.heading), `${clause.kind}: the heading doesn't name a route`);
}
assert.deepEqual(envelope.soundAgreement, kit.soundRules(pack), "the sound agreement amounts to the pack's sound rules");
assert.deepEqual(envelope.draftPlan, kit.replacedRules(pack), "upstairs' draft plan is the replaced system");
assert.ok(!envelope.agreementComplete(envelope.emptyAgreement()) && envelope.agreementComplete(envelope.soundAgreement));

// The pilot month.
const month = envelope.pilotMonth();
const limits = pack.day.limits;
const sound = envelope.playAgreement(envelope.soundAgreement, month, limits);
assert.ok(sound.passed, sound.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
const week = envelope.normalWeek();
assert.equal(envelope.playAgreement(envelope.soundAgreement, week).correct, week.length, "the sound agreement handles a normal week");
const old = envelope.playAgreement(envelope.draftPlan, month, limits);
assert.ok(!old.passed && old.stake > 0, "the draft plan fails the month and closes disputes with no decision");
let changes = 0;
for (const { kind } of envelope.clauses) for (const route of routeIds) {
  if (route === envelope.soundAgreement[kind]) continue;
  changes += 1;
  assert.ok(!envelope.playAgreement({ ...envelope.soundAgreement, [kind]: route }, month, limits).passed, `${kind} → ${route} still holds the month`);
}
assert.equal(month.length, new Set(month.map(({ item }) => item.id)).size, "every moment of the month is its own");
assert.deepEqual([...new Set(month.map(({ item }) => item.week))], [1, 2, 3, 4], "the month runs four weeks in order");

// The room on the month, week by week.
const at = (agreement, steps) => envelope.agreementScene(agreement, steps, true);
const soundEnd = at(envelope.soundAgreement, sound.steps);
const pinnedA = soundEnd.markers.find(({ pinned }) => pinned);
assert.equal(pinnedA.id, "A", "the sound agreement pins A");
assert.deepEqual(pinnedA.at, [2.1, 1.95], "A drifts to 2.1 s and 1.95¢ with review in week 4");
assert.ok(pinnedA.breach && soundEnd.rolledBack && soundEnd.lamp, "week 4 breaches the box and the rollback fires");
const soundWeek1 = at(envelope.soundAgreement, sound.steps.filter((step) => step.customer.item.week === 1));
assert.ok(!soundWeek1.markers.some(({ breach }) => breach) && !soundWeek1.lamp, "week 1 sits inside the box with the lamp dark");
const soundWeek2 = at(envelope.soundAgreement, sound.steps.filter((step) => step.customer.item.week <= 2));
assert.ok(soundWeek2.lamp, "the first bad closure lights the stop lamp in week 2");
assert.deepEqual(soundEnd.disputes, { pile: 0, decided: 40, closed: 1 }, "the forty disputes reach DeShawn's team; the one that slipped stopped promotion");
assert.equal(soundEnd.waiting, 0);
assert.ok(soundEnd.owned && soundEnd.lane === "held", "the lane holds disputes and someone works the desk");
assert.deepEqual([...new Set(soundEnd.loops.map(({ to }) => to))].sort(), ["deshawn", "desk", "priya"], "loops run to DeShawn, Priya and the dispute desk");
assert.ok(soundEnd.edges.some(({ axis, dashed }) => axis === "p95" && !dashed) && soundEnd.edges.some(({ axis, dashed }) => axis === "cost" && !dashed), "both edges of the box are agreed");
const oldEnd = at(envelope.draftPlan, old.steps);
const pinnedB = oldEnd.markers.find(({ pinned }) => pinned);
assert.equal(pinnedB.id, "B", "the draft pins B");
assert.ok(!pinnedB.breach, "with no box agreed, nothing shows B outside it");
assert.equal(oldEnd.lane, "open");
assert.ok(oldEnd.disputes.closed >= 40 && oldEnd.waiting > 0 && !oldEnd.owned, "the draft closes the disputes undecided and leaves customers waiting");

// Drafting never grades: no breach, no counts, no lamp before anything runs.
for (const agreement of [envelope.soundAgreement, envelope.draftPlan]) {
  const draft = envelope.agreementScene(agreement, null, false);
  assert.ok(!draft.markers.some(({ breach }) => breach) && !draft.lamp && draft.waiting === 0 && draft.disputes.closed === 0, "a draft shows no verdict");
}
// By hand: the chart shows what a choice is the moment it's made, and nothing before.
const ask = askFor("base-pick", 0);
const before = envelope.handScene([], ask);
assert.ok(before.markers.every(({ pinned }) => !pinned) && !before.edges.length && !before.lamp, "nothing drawn before the choice");
const after = envelope.handScene([{ ask, route: "pushback", correct: true, stake: false }], ask);
assert.ok(after.markers.find(({ id }) => id === "A").pinned && after.markers.every(({ at, base }) => at[0] > base[0]), "pushback pins A and shifts the markers by review");

// Saves: an agreement survives the round trip, and unknown kinds and routes are dropped.
assert.deepEqual(envelope.parseAgreement(JSON.parse(JSON.stringify(envelope.soundAgreement))), envelope.soundAgreement);
assert.deepEqual(envelope.parseAgreement({ "base-pick": "teleport", nonsense: "loop" }), {});

console.log(`Envelope · ${asks} asks offer all ${routeIds.length} routes (the right one longest on ${longestRight}) · the sound agreement holds the pilot month (${sound.staffMinutes}/${limits.staffMinutes} min, ${sound.spendCents}/${limits.spendCents}¢), pins A and rolls back in week 4 · upstairs' draft fails with ${old.stake} undecided closures and ${oldEnd.waiting} customers waiting · all ${changes} single changes fail.`);
