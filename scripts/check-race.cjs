// Ballpark Village's review table (lib/missions/plaza-race.ts; research/mission-briefs/plaza-race.md).
// By hand: every plan offers three answers, each a different pack route, the plan itself (`ship`) always one of them and
// the right one exactly once; the right answer is never strictly the longest, and over a kind's seeds neither the plan nor
// the right answer sits in one place; the evidence holds at most two facts; the first work screen stays near 110 words;
// nobody speaks of themselves by name. A day never spoils itself: no early and final readout of one race on a day, and the
// earlier kind of a pair comes first. The scorecard: seven policies, each right option in a different place, every page
// deciding its kinds; the sound policies amount to the pack's sound rules and hold the game-weekend month; yes to every
// plan fails it (and the guess's bands hold its count); every single change to the sound policies fails the month; saved
// policies read back, and a card saved on the older nine-row form that no policies give opens blank. The instruments
// agree with the pack (the early lead reverses on the big screen, the grading model decides unchecked, the crate stays
// dark and the stopwatch over 2 s when saying yes to everything; the opposite on the sound scorecard).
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
const race = require(path.join(root, "lib/missions/plaza-race.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const engine = require(path.join(root, "lib/shifts/engine.ts"));
const { plazaRace: pack, readingFor, raceWinner, seedCount, monthPlan, noise, raceDecision, settled } = require(path.join(root, "lib/missions/packs/plaza-race.ts"));

const routeIds = pack.routes.map(({ id }) => id);
const kinds = pack.content.concepts;
const words = (text) => String(text).split(/\s+/).filter(Boolean).length;
const offered = race.callGroups.flatMap(({ routes }) => routes);
assert.deepEqual([...offered].sort(), [...routeIds].sort(), "the older panel offers every pack route, each once");
assert.deepEqual([...race.scorecardKinds].sort(), pack.rules.kinds.map(({ id }) => id).sort(), "the older scorecard has a line for every kind");

// ---- By hand -----------------------------------------------------------------------------------------------------------
const seeds = kinds.flatMap((kind) => Array.from({ length: seedCount(kind) }, (_, pick) => readingFor(kind, pick)));
const big = race.gameMonth();
const normal = race.normalWeek();
let longestLater = 0, longestFresh = 0;
const places = {};
for (const reading of [...seeds, ...big.map(({ item }) => item), ...normal.map(({ item }) => item)]) {
  const answers = race.answersOf(reading);
  const right = pack.correctRoute(reading);
  assert.equal(answers.length, 3, `${reading.id}: three answers`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${reading.id}: each answer a different route`);
  assert.ok(answers.every(({ route }) => routeIds.includes(route)), `${reading.id}: answers are pack routes`);
  assert.ok(answers.some(({ route }) => route === "ship"), `${reading.id}: the plan itself is on offer`);
  assert.equal(answers.filter(({ route }) => route === right).length, 1, `${reading.id}: the right answer once`);
  const lengths = answers.map(({ label }) => words(label));
  const rightLength = lengths[answers.findIndex(({ route }) => route === right)];
  assert.ok(lengths.filter((length) => length >= rightLength).length > 1, `${reading.id}: the right answer is strictly the longest`);
  const evidence = race.evidenceOf(reading);
  assert.ok(evidence.facts.length <= 2, `${reading.id}: at most two facts`);
  assert.ok(race.hints[reading.kind].length === 2, `${reading.id}: two hints`);
  longestLater = Math.max(longestLater, race.screenWords(reading, false));
  longestFresh = Math.max(longestFresh, race.screenWords(reading, true));
  // Nobody speaks of themselves by name: the bringer's line, and the explainer's note and rule.
  const bringer = race.speakerOf(reading).name.split(" ")[0];
  assert.ok(!race.sayOf(reading).includes(bringer) && !race.sayOf(reading, false).includes(bringer), `${reading.id}: ${bringer} names themselves`);
  const explainer = pack.people.why(reading.kind).name.split(" ")[0];
  for (const route of routeIds) if (route !== right) assert.ok(!race.missOf(reading, route).includes(explainer), `${reading.id} → ${route}: ${explainer} names themselves in the note`);
  assert.ok(!race.ruleOf(reading).includes(explainer), `${reading.id}: ${explainer} names themselves in the rule`);
  if (seeds.includes(reading)) {
    const at = places[reading.kind] ??= { ship: new Set(), right: new Set() };
    at.ship.add(answers.findIndex(({ route }) => route === "ship"));
    at.right.add(answers.findIndex(({ route }) => route === right));
  }
  assert.ok(race.instrumentOf(reading), `${reading.id}: lands on an instrument`);
  for (const route of routeIds) {
    const outcome = pack.consequence(reading, route);
    const after = race.afterCall(race.startingInstruments(), reading, route, outcome.correct, !!outcome.stake);
    assert.equal(after.bad, outcome.stake ? 1 : 0, `${reading.id} → ${route}: the screen counts worse changes shipped`);
  }
  if (reading.race) {
    const series = race.raceSeries(reading.race);
    assert.equal(series.a.length, 7);
    assert.equal(reading.race.a, "v3", `${reading.id}: v3 is the live version in every race`);
    assert.deepEqual([series.a[6], series.b[6]], [...reading.race.line], `${reading.id}: the lines end at the planned size`);
    if (reading.race.days < 7) assert.deepEqual([series.a[reading.race.days - 1], series.b[reading.race.days - 1]], [...reading.race.now], `${reading.id}: the readout day is what the box says`);
    assert.ok(series.b[1] > series.a[1], `${reading.id}: the new version leads early`);
    // A week that ended short of its planned size settles where the race was run out (`after`).
    const run = race.raceSeries(reading.race, settled(reading.race));
    if (!raceWinner(reading.race).newer) assert.ok(run.b[6] < run.a[6], `${reading.id}: the lead reverses over the weekend`);
  }
}
for (const kind of kinds) {
  assert.ok(places[kind].ship.size >= 2, `${kind}: the plan sits in one place on every seed`);
  assert.ok(places[kind].right.size >= 2, `${kind}: the right answer sits in one place on every seed`);
}
assert.ok(longestLater <= 112, `a later day's first work screen runs to ${longestLater} words (target 110)`);
assert.deepEqual([noise(1700), noise(2500), noise(6000)], [3.7, 3.0, 1.9], "the noise band is computed, not typed");
const finals = seeds.filter(({ kind }) => kind === "final").map(({ race: r }) => raceDecision(r));
assert.deepEqual(finals.map(({ keeps }) => keeps), ["v3", "v3", "v8"], "the A/B plan's 2-point rule keeps v3 against v4 and v6 and ships v8");
for (const kind of kinds) assert.equal(race.speakerOf(readingFor(kind, 0)).name, ["early", "final", "latency"].includes(kind) ? "Jordan Ellis" : "Ana Torres", `${kind}: brought by the right person`);

// A day never spoils itself.
let days = 0;
for (let number = 1; number <= 5; number += 1) for (let seed = 1; seed <= 50; seed += 1) {
  const plan = engine.planShift(pack.content, engine.emptyShiftState(), number, seed * 31 + number);
  const items = plan.tickets.map(({ items: [item] }) => item);
  const earlyRaces = new Set(items.filter(({ kind }) => kind === "early").map(({ race: r }) => `${r.a}/${r.b}`));
  for (const item of items.filter(({ kind }) => kind === "final")) assert.ok(!earlyRaces.has(`${item.race.a}/${item.race.b}`), `day ${number}, seed ${seed}: the finished race is also shown early`);
  for (const [before, after] of [["early", "final"], ["judge", "judge-ready"], ["suite", "suite-ready"]]) {
    const lastBefore = items.map(({ kind }) => kind).lastIndexOf(before);
    const firstAfter = items.map(({ kind }) => kind).indexOf(after);
    if (lastBefore >= 0 && firstAfter >= 0) assert.ok(lastBefore < firstAfter, `day ${number}, seed ${seed}: ${after} before ${before}`);
  }
  assert.equal(new Set(items.map(({ id }) => id)).size, items.length, `day ${number}, seed ${seed}: a plan twice`);
  days += 1;
}
const day1 = engine.planShift(pack.content, engine.emptyShiftState(), 1, 1).tickets.map(({ concept }) => concept);
assert.ok(day1.includes("final"), "day one holds a plan where going ahead is right");

// ---- The scorecard -----------------------------------------------------------------------------------------------------
assert.equal(race.settingPages.length, 7, "seven policies");
assert.deepEqual([...new Set(race.settingPages.flatMap(({ kinds: page }) => page))].sort(), [...kinds].sort(), "every kind is decided by one policy");
const rightAt = race.settingPages.map((page) => page.options.findIndex(({ id }) => id === race.soundSettings[page.id]));
assert.deepEqual(rightAt, [0, 2, 1, 2, 0, 1, 2], "the right option sits at a, c, b, c, a, b, c");
for (const page of race.settingPages) {
  const details = page.options.map(({ detail }) => words(detail)).filter(Boolean);
  if (details.length) assert.ok(Math.min(...details) >= 4 && Math.max(...details) <= 8, `${page.id}: details run 5 to 8 words`);
  for (const option of page.options) for (const kind of page.kinds) assert.ok(routeIds.includes(option.routes[kind]), `${page.id} · ${option.id}: no route for ${kind}`);
}
const sound = race.settingsToScorecard(race.soundSettings);
assert.deepEqual(race.scorecardRules(sound), kit.soundRules(pack), "the sound policies are the pack's sound rules");
assert.deepEqual(race.scorecardRules(race.settingsToScorecard(race.oldSettings)), kit.replacedRules(pack), "yes to every plan is the replaced rules");
assert.deepEqual(race.settingsOf(sound), race.soundSettings, "the sound policies read back");
assert.equal(race.settingsOf({ ...sound, judge: "wait" }), null, "a nine-row card no policies give opens blank");
const guideTime = { ...race.soundSettings, order: "guide-time" };
assert.deepEqual(race.readSettings(JSON.stringify(guideTime), race.settingsToScorecard(guideTime)), guideTime, "saved policies read back as written");
assert.deepEqual(race.readSettings(JSON.stringify(race.soundSettings), race.settingsToScorecard(guideTime)), race.settingsOf(race.settingsToScorecard(guideTime)), "policies that disagree with the saved rules give way to them");
assert.equal(race.readSettings(null, race.emptyScorecard()), null, "nothing saved, nothing configured");
const beforeReady = race.scorecardRules(sound); delete beforeReady["suite-ready"];
assert.deepEqual(race.readSettings(JSON.stringify(race.soundSettings), race.rulesScorecard(beforeReady)), race.soundSettings, "a scorecard saved before the rebuilt-test plans existed stays finished");

const week = race.playScorecard(sound, normal);
assert.equal(week.correct, week.served, "the sound policies get a normal week right");
const held = race.playScorecard(sound, big, pack.day.limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
const heldView = race.instrumentsAfter(held.steps);
assert.equal(heldView.bad, 0);
assert.deepEqual(heldView.layout.blocks, ["guide", "breakpoint", "timestamp", "question"], "the guide sits before the reuse mark");
assert.ok(heldView.layout.reuse > .9 && heldView.watch.streaming && heldView.watch.seconds <= 2 && heldView.layout.live === 0 && heldView.layout.batched > 0);
assert.equal(heldView.table.status, "gating", "the checked grading model decides by the end of the month");

const old = race.playScorecard(race.oldScorecard, big, pack.day.limits);
assert.ok(!old.passed && old.stake > 0, "yes to every plan fails the month");
assert.equal(old.stake, 14, "yes to every plan lets 14 worse changes through (brief §6)");
assert.ok(old.spendCents > held.spendCents, "yes to every plan costs more");
assert.equal(race.bandOf(old.stake).id, "10-14", "the guess's right band holds the measured count");
const oldView = race.instrumentsAfter(old.steps);
assert.ok(oldView.layout.reuse < .1 && !oldView.watch.streaming && oldView.watch.seconds > 2 && oldView.layout.live > 0, "yes to every plan leaves the crate dark and the stopwatch over 2 s");
const reversals = old.steps.filter((step) => step.customer.item.kind === "early").map((step) => race.afterCall(race.startingInstruments(), step.customer.item, "ship", false, step.stake > 0).board.stamp);
assert.ok(reversals.includes("reversed"), "shipping early shows a lead reversing on the big screen");

// Every single change to the sound policies fails the month, and every option says what it did.
let changes = 0;
const named = [];
for (const page of race.settingPages) for (const option of page.options) {
  const settings = { ...race.soundSettings, [page.id]: option.id };
  for (const kind of page.kinds) {
    const reading = readingFor(kind, 0);
    assert.ok(race.planLine(reading, settings, option.routes[kind]).length > 0, `${page.id} · ${option.id}: no line for ${kind}`);
  }
  if (option.id === race.soundSettings[page.id]) continue;
  changes += 1;
  const day = race.playScorecard(race.settingsToScorecard(settings), big, pack.day.limits);
  assert.ok(!day.passed, `${page.id} → ${option.id} still holds the month`);
  if ((page.id === "race" && option.id === "retest") || (page.id === "kiosk" && option.id === "cached")) named.push(`${page.name} “${option.label}” fails (${day.served - day.correct} wrong)`);
}
// The older nine-row form: every single per-kind change fails too.
let rowChanges = 0;
for (const kind of race.scorecardKinds) for (const route of routeIds) {
  if (route === race.soundScorecard[kind]) continue;
  rowChanges += 1;
  assert.ok(!race.playScorecard({ ...race.soundScorecard, [kind]: route }, big, pack.day.limits).passed, `${kind} → ${route} still holds the month`);
}

// The month runs forward.
const order = (when) => when.startsWith("Game") ? 50 + ["Sat", "Sun"].indexOf(when.split(" ")[1]) : Number(when.match(/Week (\d)/)[1]) * 10 + race.weekdays.indexOf(when.split("· ")[1]);
monthPlan.reduce((before, [, , when]) => { assert.ok(order(when) >= before, `the month runs backwards at ${when}`); return order(when); }, 0);
assert.ok(monthPlan.some(([kind, pick]) => kind === "judge" && readingFor(kind, pick).swapped), "the month meets the grading model moved to a newer model");
for (const raceKey of ["v3/v4", "v3/v6", "v3/v8"]) {
  const at = (kind) => monthPlan.findIndex(([entry, pick]) => entry === kind && `${readingFor(entry, pick).race.a}/${readingFor(entry, pick).race.b}` === raceKey);
  assert.ok(at("early") < at("final"), `${raceKey}: the finish comes before the early readout`);
}

console.log(`Review table · 3 answers per plan, the plan itself always one, the right one never strictly longest and never in one place · first work screen at most ${longestLater} words (${longestFresh} on day one) · ${days} planned days never spoil themselves · seven policies hold the month (${held.staffMinutes}/${pack.day.limits.staffMinutes} min, ${held.spendCents}/${pack.day.limits.spendCents}¢, 0 worse changes) · yes to every plan: ${old.stake} worse changes, ${old.correct}/${old.served} right, ${old.staffMinutes} min, ${old.spendCents}¢ · all ${changes} single policy changes and ${rowChanges} older-row changes fail; ${named.join("; ")}.`);
