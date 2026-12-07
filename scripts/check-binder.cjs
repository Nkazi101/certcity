// Northline's handover binder (lib/missions/handover-binder.ts, the pack lib/missions/packs/handover-binder.ts):
//   · every event offers three answers, each a different pack route, the right one among them, and on the incident
//     clock's kinds the clock settles exactly the right one; the other kinds have no clock reading;
//   · every binder page offers exactly the three routes its kind's plain events offer, so stage 1 and stage 2 agree;
//   · the reference binder runs the first ten minutes at 1, 4 and 6; the old handoff settles none of them;
//   · the binder is the rules and round-trips; an older binder's moves that a page no longer offers load blank;
//   · Devon's night: the sound binder holds it; the old handoff fails it, leaving residents at the door at every one of
//     the night's door visits (the stage 3 guess relies on that); every single wrong page fails it;
//   · the numbers agree: the day's follow-up reading is the record's callbackMinutes;
//   · a surface-cue guesser can't find the right answer: per kind, no strategy that ignores the facts (longest or
//     shortest label, a fixed position, the answer sharing most or fewest words with the speaker and the box, taking
//     the speaker's proposal) is right more than 70% of the time; taking the proposal is right 30–60% overall; the right
//     answer is never strictly the longest label;
//   · the room: what each move leaves behind (doubled rows, the wrong cause chased, residents left at the door, …).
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
const binder = require(path.join(root, "lib/missions/handover-binder.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const engine = require(path.join(root, "lib/shifts/engine.ts"));
const packFile = require(path.join(root, "lib/missions/packs/handover-binder.ts"));
const { handoverBinder: pack, afternoon, night, answersOf, answerNames, evidenceOf, eventFor, seedCount, plainSeeds, nightPlan, isCounter } = packFile;

const kinds = pack.content.concepts;
const routeIds = pack.routes.map(({ id }) => id);
const sound = binder.rulesToBinder(kit.soundRules(pack));

// ---- Pages ------------------------------------------------------------------------------------------------------------
assert.deepEqual(binder.pages.map(({ kind }) => kind), pack.rules.kinds.map(({ id }) => id), "one page per kind, in the pack's order");
for (const page of binder.pages) {
  assert.equal(page.moves.length, 3, `${page.title}: three moves`);
  assert.equal(new Set(page.moves.map(({ route }) => route)).size, 3, `${page.title}: each move a different route`);
  assert.ok(page.moves.every(({ route }) => routeIds.includes(route)), `${page.title}: every move is a pack route`);
  assert.ok(page.moves.some(({ route }) => route === sound[page.kind]), `${page.title}: the right move is on the page`);
  // The page's moves are its first plain seed's answers; every plain seed offers the page's right move (the other two
  // plain seeds swap one trap for the counter's move or another trap, so no option is new only on counters).
  assert.deepEqual(page.moves.map(({ route }) => route).sort(), answersOf(eventFor(page.kind, 0)).map(({ route }) => route).sort(), `${page.title}: the page offers seed 0's answers`);
  for (let seed = 0; seed < plainSeeds; seed += 1) {
    assert.ok(answersOf(eventFor(page.kind, seed)).some(({ route }) => route === sound[page.kind]), `${page.title}: plain seed ${seed} offers the page's move`);
  }
  const clocked = packFile.clockKinds.includes(page.kind);
  assert.ok(page.moves.every(({ minutes }) => clocked ? typeof minutes === "number" : minutes === null), `${page.title}: minutes only on the incident clock's pages`);
  if (clocked) for (const move of page.moves) assert.equal(move.minutes, packFile.minutesOf(eventFor(page.kind, 0), move.route), `${page.title}: ${move.route} minutes match stage 1`);
}

// ---- Every event: three answers, the clock ---------------------------------------------------------------------------
const events = [];
for (let number = 1; number <= 8; number += 1) for (const seed of [number, 1000 + number]) {
  for (const ticket of engine.planShift(pack.content, engine.emptyShiftState(), number, seed).tickets) events.push(...ticket.items);
}
events.push(...binder.normalEvening().map(({ item }) => item), ...binder.devonsNight().map(({ item }) => item));
let stranded = 0;
let counters = 0;
for (const event of events) {
  const answers = answersOf(event);
  assert.equal(answers.length, 3, `${event.id}: three answers`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${event.id}: each a different route`);
  assert.ok(answers.some(({ route }) => route === pack.correctRoute(event)), `${event.id}: the right answer is on offer`);
  assert.ok(answers.every(({ label, detail }) => label && detail && !/undefined|null/.test(label + detail)), `${event.id}: answers are written out`);
  if (isCounter(event)) counters += 1;
  for (const { route, minutes } of answers) {
    const clock = binder.clockOf(event, route);
    const outcome = pack.consequence(event, route);
    if (packFile.onClock(event)) {
      assert.equal(clock.settled, outcome.correct, `${event.id} → ${route}: the clock settles exactly the right move`);
      assert.ok(clock.minutes >= 1 && clock.minutes <= binder.clockLimit, `${event.id} → ${route}: minutes on the clock`);
      assert.equal(clock.minutes, minutes, `${event.id} → ${route}: the clock runs the minutes shown`);
    } else {
      assert.equal(clock, null, `${event.id}: no clock reading off the incident kinds`);
      assert.equal(minutes, null, `${event.id}: no minutes shown off the incident kinds`);
    }
    assert.equal(outcome.minutes === 0, outcome.correct, `${event.id} → ${route}: only a right move owes no follow-up`);
    const after = binder.afterMove(binder.arrive(binder.startingDesk(), event), event, route);
    if (event.kind === "stranded") {
      assert.equal(after.residents.state, outcome.stake ? "stranded" : "served");
      if (outcome.stake) stranded += 1;
      if (!event.twist) assert.equal(!!outcome.stake, !outcome.correct, "on a plain door visit, a wrong move leaves them at the door");
    }
    if (event.kind === "import" && !event.twist && (route === "redo" || route === "pile")) assert.equal(after.rows, "doubled", "a wrong restart doubles rows");
    if (event.kind === "findings") assert.equal(after.findings.extra, !outcome.correct, "a wrong sort puts up one ticket too many (or too few)");
    if (event.kind === "denied") assert.equal(after.cause, outcome.correct ? "found" : "chasing", "the wrong cause is chased");
    if (event.kind === "alert" && !event.twist) assert.equal(after.alarm, !outcome.correct, "the beacon stops once someone owns it");
    if (event.kind === "alert" && route === "redo") assert.equal(after.cause, "rollback", "a rollback turns the cabinet amber");
    if (event.kind === "prompt") assert.equal(after.answers, outcome.correct ? "good" : "bad");
    if (event.kind === "config") assert.equal(after.server, outcome.correct ? "ran" : route === "pile" ? "open" : "refused");
    if (event.kind === "accountability") assert.equal(after.merges, outcome.correct ? "owned" : "unowned");
  }
}
assert.ok(counters > 0, "the afternoons deal counters");

// ---- The first ten minutes -------------------------------------------------------------------------------------------
assert.deepEqual(binder.firstTenMinutes(sound, afternoon), { owner: 1, person: 4, cause: 6, total: 6 });
assert.deepEqual(binder.firstTenMinutes(sound, night), { owner: 1, person: 4, cause: 6, total: 6 });
const oldTen = binder.firstTenMinutes(binder.oldBinder(), afternoon);
assert.ok(oldTen.owner === null && oldTen.person === null && oldTen.cause === null, "the old handoff never settles the first ten minutes");

// ---- The binder is the rules ------------------------------------------------------------------------------------------
assert.deepEqual(binder.binderRules(sound), kit.soundRules(pack));
assert.ok(binder.binderComplete(binder.binderRules(sound)));
assert.ok(!binder.binderComplete({ alert: "person" }));
assert.deepEqual(binder.rulesToBinder({ alert: "teleport", stranded: "person" }), { stranded: "person" });
// Saved binders from before this version: a move a page no longer offers loads that page blank; the rest survive.
assert.deepEqual(binder.rulesToBinder({ alert: "pile", stranded: "person", procedure: "trace", packet: "pin" }), { stranded: "person", packet: "pin" }, "an older binder's cut moves load blank");
const oldBinder = binder.oldBinder();
assert.ok(binder.binderWritten(oldBinder), "the old handoff writes every page");
for (const page of binder.pages) assert.ok(page.moves.some(({ route }) => route === oldBinder[page.kind]), `${page.title}: the old handoff's move is on the page`);

// ---- Devon's night ----------------------------------------------------------------------------------------------------
const nightDay = binder.devonsNight();
assert.equal(nightDay.length, nightPlan.length);
assert.ok(nightDay.every(({ item }) => item.incident === night && !item.twist), "the night is r23, on plain seeds");
const doorVisits = nightPlan.filter((kind) => kind === "stranded").length;
assert.equal(doorVisits, 6, "six door visits (Devon's line and the guess say six)");
assert.equal(nightPlan.length, 30, "thirty things (Devon's line says thirty)");
const held = binder.playBinder(sound, nightDay, pack.day.limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
assert.equal(held.stake, 0);
const evening = binder.playBinder(sound, binder.normalEvening());
assert.equal(evening.correct, evening.served, "a normal evening on the sound binder");
const old = binder.playBinder(oldBinder, nightDay, pack.day.limits);
assert.ok(!old.passed, "the old handoff fails the night");
assert.equal(old.stake, doorVisits, "the old handoff leaves residents at the door at every visit (the guess's “All six”)");
// workDay's baseline (replacedRules) is the same old handoff the desk shows.
assert.deepEqual(kit.runDay(pack, kit.replacedRules(pack), nightDay, pack.day.limits).stake, old.stake);
let wrongPages = 0;
for (const page of binder.pages) for (const move of page.moves) {
  if (move.route === sound[page.kind]) continue;
  wrongPages += 1;
  assert.ok(!binder.playBinder({ ...sound, [page.kind]: move.route }, nightDay, pack.day.limits).passed, `${page.title}: “${move.page}” still holds the night`);
  assert.ok(!binder.playBinder({ ...sound, [page.kind]: move.route }, binder.normalEvening()).steps.every(({ correct }) => correct), `${page.title}: “${move.page}” passes the evening`);
}

// ---- Numbers agree ----------------------------------------------------------------------------------------------------
// Stage 1's "Follow-up owed" sums each move's consequence minutes; the shift record's callbackMinutes sums the same costs.
for (const number of [1, 2, 3, 4]) {
  const plan = engine.planShift(pack.content, engine.emptyShiftState(), number, number);
  const decisions = plan.tickets.map((ticket, at) => {
    const event = ticket.items[0];
    const answers = answersOf(event);
    const route = answers[at % answers.length].route;
    const result = pack.consequence(event, route);
    return { ticketId: ticket.id, correct: result.correct, cost: result.minutes, counts: { stake: Number(!!result.stake), exposed: Number(!!result.exposed) }, route, event };
  });
  const owed = decisions.reduce((sum, { event, route }) => sum + pack.consequence(event, route).minutes, 0);
  const record = engine.recordShift(engine.emptyShiftState(), plan, decisions.map(({ route, event, ...rest }) => rest), {}, "2026-12-06", false);
  const latest = record.shifts.at(-1);
  assert.equal(latest.callbackMinutes, owed, `day ${number}: the follow-up reading is the record's callbackMinutes`);
}
// The night's headline numbers come from the same results the goals judge.
assert.equal(held.correct, held.steps.filter(({ correct }) => correct).length);
assert.equal(old.stake, old.steps.reduce((sum, step) => sum + step.stake, 0));

// ---- The surface-cue guesser -------------------------------------------------------------------------------------------
const stop = new Set("a an the and or of to in on at for is it its it's this that with by from as be are was were i i'd we you your our their them they he his she her me my can just what who how do does not no".split(" "));
const words = (text) => new Set(text.toLowerCase().replace(/[“”"'’.,:;!?()·→✓✕]/g, " ").split(/\s+/).filter((word) => word && !stop.has(word)));
const overlap = (a, b) => [...a].filter((word) => b.has(word)).length;
const items = [];
for (const kind of kinds) for (let seed = 0; seed < seedCount(kind); seed += 1) for (const incident of [afternoon, night]) for (const wording of [0, 1]) {
  items.push(eventFor(kind, seed, incident, { wording }));
}
const guessers = {
  "longest label": (event, answers) => answers.reduce((best, answer) => answer.label.length > best.label.length ? answer : best).route,
  "shortest label": (event, answers) => answers.reduce((best, answer) => answer.label.length < best.label.length ? answer : best).route,
  "longest answer": (event, answers) => answers.reduce((best, answer) => (answer.label + answer.detail).length > (best.label + best.detail).length ? answer : best).route,
  "first": (event, answers) => answers[0].route,
  "second": (event, answers) => answers[1].route,
  "third": (event, answers) => answers[2].route,
  "most shared words": (event, answers) => {
    const box = evidenceOf(event);
    const context = words([event.line, box.kind, box.headline ?? "", ...box.facts.flat()].join(" "));
    return answers.reduce((best, answer) => overlap(words(answer.label + " " + answer.detail), context) > overlap(words(best.label + " " + best.detail), context) ? answer : best).route;
  },
  "fewest shared words": (event, answers) => {
    const box = evidenceOf(event);
    const context = words([event.line, box.kind, box.headline ?? "", ...box.facts.flat()].join(" "));
    return answers.reduce((best, answer) => overlap(words(answer.label + " " + answer.detail), context) < overlap(words(best.label + " " + best.detail), context) ? answer : best).route;
  },
};
const worst = [];
for (const kind of kinds) {
  const mine = items.filter((event) => event.kind === kind);
  for (const [name, guess] of Object.entries(guessers)) {
    const right = mine.filter((event) => guess(event, answersOf(event)) === pack.correctRoute(event)).length;
    const share = right / mine.length;
    worst.push({ kind, name, share });
    assert.ok(share <= .7, `${kind}: guessing “${name}” is right ${right} of ${mine.length} times`);
  }
  // Taking the speaker's proposal, per kind: never a safe bet.
  const pitched = mine.filter((event) => event.pitch);
  const took = pitched.filter((event) => event.pitch.route === pack.correctRoute(event)).length;
  assert.ok(took / pitched.length <= .7, `${kind}: taking the proposal is right ${took} of ${pitched.length} times`);
}
const pitched = items.filter((event) => event.pitch);
const tookAll = pitched.filter((event) => event.pitch.route === pack.correctRoute(event)).length / pitched.length;
assert.ok(tookAll >= .3 && tookAll <= .6, `taking the proposal is right ${Math.round(tookAll * 100)}% of the time overall`);
// Someone else's proposal is no safer than the speaker's own.
const byOther = pitched.filter((event) => event.pitch.by === "other");
assert.ok(byOther.filter((event) => event.pitch.route === pack.correctRoute(event)).length / byOther.length <= .7, "a proposal passed on from someone else is not a tell");
for (const event of items) {
  const answers = answersOf(event);
  const right = answers.find(({ route }) => route === pack.correctRoute(event));
  assert.ok(answers.some((answer) => answer !== right && answer.label.length >= right.label.length), `${event.id} (wording ${event.wording}): the right answer is the longest label`);
}

// ---- Real days: a learner with memory, the proposals as drawn, and facts that never clash ---------------------------
// Days as planShift deals them (many seeds, days 1-8 and practice days), in order. The learner remembers every option it
// has seen on a kind and which one was right. The critic's guesser ("pick the one I've never seen on this kind, else the
// usual key") must not beat chance on counters, which are the items where the usual key is wrong.
const days = [];
for (let seed = 1; seed <= 150; seed += 1) {
  const run = [];
  for (let number = 1; number <= 8; number += 1) run.push(engine.planShift(pack.content, engine.emptyShiftState(), number, seed * 31 + number).tickets.map(({ items }) => items[0]));
  days.push(run);
}
const memory = {
  "never seen, else the usual key": (options, seen, wasRight) => options.find((name) => !seen.has(name)) ?? options.find((name) => wasRight.has(name)) ?? options[0],
  "never seen, else not the usual key": (options, seen, wasRight) => options.find((name) => !seen.has(name)) ?? options.find((name) => !wasRight.has(name)) ?? options[0],
  "if anything is new, avoid the usual key": (options, seen, wasRight) => options.some((name) => !seen.has(name)) ? options.find((name) => !wasRight.has(name)) ?? options[0] : options.find((name) => wasRight.has(name)) ?? options[0],
  "the usual key whenever it's offered": (options, seen, wasRight) => options.find((name) => wasRight.has(name)) ?? options.find((name) => !seen.has(name)) ?? options[0],
};
const onCounters = new Map();
for (const [name, guess] of Object.entries(memory)) {
  const tally = new Map(kinds.map((kind) => [kind, { right: 0, total: 0 }]));
  for (const run of days) {
    const seen = new Map(kinds.map((kind) => [kind, new Set()]));
    const wasRight = new Map(kinds.map((kind) => [kind, new Set()]));
    for (const day of run) for (const event of day) {
      const options = answerNames(event);
      const routesShown = answersOf(event).map(({ route }) => route);
      const key = options[routesShown.indexOf(pack.correctRoute(event))];
      const pick = guess(options, seen.get(event.kind), wasRight.get(event.kind));
      if (event.twist) { const t = tally.get(event.kind); t.total += 1; t.right += Number(pick === key); }
      for (const option of options) seen.get(event.kind).add(option);
      wasRight.get(event.kind).add(key);
    }
  }
  for (const [kind, { right, total }] of tally) {
    if (total < 20) continue;
    onCounters.set(`${name} · ${kind}`, right / total);
    // Once the usual key is out, two moves remain: a coin is 50%, so allow sampling noise above that and nothing more.
    assert.ok(right / total <= .6, `${kind}: a learner who guesses “${name}” gets ${right} of ${total} counters right`);
  }
}
// Proposals as the days really deal them (counters included): right 30-60% overall, never a safe bet on one kind, and a
// habit phrase ("as usual", "like this morning") is no tell either way.
const drawn = days.flat(2);
const proposed = drawn.filter((event) => event.pitch);
const proposalRight = proposed.filter((event) => event.pitch.route === pack.correctRoute(event)).length / proposed.length;
assert.ok(proposalRight >= .3 && proposalRight <= .6, `proposals in real days are right ${Math.round(proposalRight * 100)}% of the time`);
for (const kind of kinds) {
  const mine = proposed.filter((event) => event.kind === kind);
  const share = mine.filter((event) => event.pitch.route === pack.correctRoute(event)).length / mine.length;
  assert.ok(share <= .7, `${kind}: in real days the proposal is right ${Math.round(share * 100)}% of the time`);
}
const habit = /\b(usual|always|every time|like this morning|like we did|like last time|last time)\b/i;
const habitual = proposed.filter((event) => habit.test(event.line));
const habitRight = habitual.filter((event) => event.pitch.route === pack.correctRoute(event)).length / habitual.length;
assert.ok(habitual.length > 0 && habitRight >= .3 && habitRight <= .7, `a habit-phrased proposal is right ${Math.round(habitRight * 100)}% of the time`);
// No clashing facts: a counter about another agent never names W-19's afternoon (r17, W-19); the permits team's merges
// never name Priya's team; within a day the incident runs alarm, door, cause, and the day opens on it when it's there.
const boxText = (event) => { const box = evidenceOf(event); return [event.line, box.kind, box.headline ?? "", ...box.facts.flat(), box.details].join(" "); };
for (const event of drawn.filter((item) => item.agent)) {
  assert.ok(!/W-19|\br17\b|\br16\b/.test(boxText(event)), `${event.id}: a counter on ${event.agent.worker} names the W-19 afternoon`);
  for (const { route } of answersOf(event)) assert.ok(!/W-19|\br17\b/.test(pack.consequence(event, route).text), `${event.id} → ${route}: names the W-19 afternoon`);
}
for (const day of days.flat()) {
  const at = (kind) => day.findIndex((event) => event.kind === kind && !event.twist);
  if (at("alert") >= 0 && at("denied") >= 0) assert.ok(at("alert") < at("denied"), "the alarm comes before the cause");
  const incident = day.findIndex((event) => !event.twist && packFile.clockKinds.includes(event.kind));
  if (incident >= 0) assert.equal(incident, 0, "the day opens on the live incident");
}
// Each day, every kind played has a proof question of its own (so a miss always gets a follow-up), and each kind has two.
for (const kind of kinds) assert.ok(pack.content.proofQuestions.filter(({ concept }) => concept === kind).length >= 2, `${kind}: two exam questions`);

const keys = pack.content.proofQuestions.map(({ correct }) => correct).flat();
const keySpread = new Set(keys);
assert.ok(keySpread.size >= 4, "exam keys spread over a, b, c and d");
const longestKey = pack.content.proofQuestions.filter((question) => {
  const lengths = question.options.map(([, text]) => text.length);
  const keyed = [question.correct].flat();
  return question.options.some(([id, text]) => keyed.includes(id) && text.length === Math.max(...lengths));
}).length;
assert.ok(longestKey / pack.content.proofQuestions.length <= .25, `the exam key is the longest option in ${longestKey} of ${pack.content.proofQuestions.length} questions`);

// ---- The room ---------------------------------------------------------------------------------------------------------
const scene = binder.sceneOfDay(held.steps, sound, "night", night);
assert.equal(scene.worker, "W-31");
assert.equal(scene.devon, true);
assert.equal(scene.open, binder.pageIndex(nightDay.at(-1).item.kind));
assert.ok(scene.tabs.every((tab) => tab === "good"), "every page held");
assert.equal(scene.clock, null, "the night ends on a page off the clock");
const oldScene = binder.sceneOfDay(old.steps, oldBinder, "night", night);
assert.ok(oldScene.tabs.filter((tab) => tab === "bad").length === binder.pages.length && oldScene.rows === "doubled" && oldScene.findings.extra);
assert.equal(oldScene.residents.state, "stranded", "the old handoff's night ends with residents at the door");
assert.equal(oldScene.merges, "unowned");
assert.equal(oldScene.server, "open");
const roomSource = fs.readFileSync(path.join(root, "lib/scene/binder-room.ts"), "utf8");
assert.ok(/drivesResidents/.test(roomSource) && /staging/.test(roomSource) && /focus:/.test(roomSource), "the room drives its residents and frames the work");
assert.ok(/CLAUDE AGENT/.test(roomSource), "the cabinet plate says CLAUDE AGENT");
for (const kind of kinds) assert.ok(new RegExp(`\\b${kind}: "`).test(roomSource.slice(roomSource.indexOf("spotOf"))), `the room has a place for ${kind}`);

const top = worst.sort((a, b) => b.share - a.share)[0];
console.log(`Handover binder · ${binder.pages.length} pages of 3 moves · ${events.length} events (${counters} counters): the clock settles exactly the right move, ${stranded} moves leave residents at the door · first ten minutes 1/4/6 · Devon's night holds at ${held.staffMinutes}/${pack.day.limits.staffMinutes} min and ${held.spendCents}/${pack.day.limits.spendCents}¢ · the old handoff leaves residents at the door ${old.stake} of ${doorVisits} times · all ${wrongPages} single wrong pages fail · surface cues: best guesser ${top.name} on ${top.kind} at ${Math.round(top.share * 100)}%, proposals right ${Math.round(tookAll * 100)}% (real days ${Math.round(proposalRight * 100)}%, habit-phrased ${Math.round(habitRight * 100)}%) · memory guesser on counters at most ${Math.round(Math.max(...onCounters.values()) * 100)}% · exam keys longest in ${longestKey}/${pack.content.proofQuestions.length}.`);
