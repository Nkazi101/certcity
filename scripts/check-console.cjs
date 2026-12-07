// The Pageant's mixing console (lib/missions/fleet-console.ts). By hand: every event lands on its kind's strip (commands
// and team rules share the sessions strip), and offers three answers, each a different pack route with the right one
// exactly once, worded two ways across seeds and never in the same place on every seed; the first work screen stays
// near 110 words; a proposal in someone's line is right on at most half its seeds, whoever makes it. The settings: one
// page per kind, each offering the old fleet's sentence and the right answer (not always on top). The
// sound settings amount to the pack's sound rules and hold the quiet weekend with no incidents; the old fleet (everything
// said in writing) fails it with an incident of every kind, yet gets the team rules right; every single change to the
// sound settings fails the weekend; the weekend runs in time order; settings survive a save, and a scene saved before
// team rules were a kind still opens the weekend; the console the room shows agrees with the day.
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
const desk = require(path.join(root, "lib/missions/fleet-console.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { fleetConsole: pack, eventFor, channels, strips, weekendPlan, pitchOf, seedCount, plainSeeds, isCounter } = require(path.join(root, "lib/missions/packs/fleet-console.ts"));

const routeIds = pack.routes.map(({ id }) => id);
const kinds = pack.content.concepts;
const big = desk.weekend();
const normal = desk.weekday();
const words = (text) => String(text).split(/\s+/).filter(Boolean).length;

assert.equal(strips.length, 8, "eight strips");
assert.equal(kinds.length, 9, "nine kinds");
assert.deepEqual(channels.filter(({ channel }) => channel === 1).map(({ kind }) => kind).sort(), ["command", "convention"], "commands and team rules share the sessions strip");

// By hand: the strip, three answers, the right one once; the old panel still offers every control.
// Every seed by hand, unfolded and folded (a kind met on an earlier day keeps its deciding fact under "More details").
const generated = kinds.flatMap((kind) => Array.from({ length: seedCount(kind) }, (_, pick) => eventFor(kind, pick)));
const shownBy = [...generated, ...generated.map((event) => ({ ...event, fold: true }))];
let longest = 0;
for (const event of [...shownBy, ...big.map(({ item }) => item), ...normal.map(({ item }) => item)]) {
  const strip = channels.find(({ kind }) => kind === event.kind);
  assert.equal(desk.stripOf(event), strip.channel, `${event.id}: lands on strip ${strip.channel}`);
  const answers = desk.answersOf(event);
  assert.equal(answers.length, 3, `${event.id}: three answers`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${event.id}: each answer a different route`);
  assert.ok(answers.every(({ route }) => routeIds.includes(route)), `${event.id}: answers are pack routes`);
  assert.equal(answers.filter(({ route }) => route === pack.correctRoute(event)).length, 1, `${event.id}: the right answer is on offer once`);
  const moves = desk.movesFor(event);
  assert.deepEqual(moves.map(({ route }) => route).sort(), [...routeIds].sort(), `${event.id}: the old panel offers every control once`);
  if (event.variant < plainSeeds) assert.equal(desk.soundScene[event.kind], pack.correctRoute(event), `${event.id}: the sound settings set it right`);
  assert.equal(desk.oldScene[event.kind], pack.replacedRoute(event), `${event.id}: the old fleet talks to it`);
  for (const route of routeIds) {
    const outcome = pack.consequence(event, route);
    assert.equal(desk.incidentOf(event, route) !== null, !outcome.correct, `${event.id} → ${route}: an incident exactly when wrong`);
    assert.equal(!!outcome.stake, !outcome.correct, `${event.id} → ${route}: every incident counts in the day's tally`);
  }
  // The first work screen: the person, the box (label, headline, two facts), the question and the answers.
  const evidence = desk.evidenceOf(event);
  assert.ok(evidence.facts.length <= 2, `${event.id}: at most two facts`);
  const count = words(desk.sayOf(event)) + words(evidence.kind) + words(evidence.headline) + evidence.facts.reduce((sum, [field, value]) => sum + words(field) + words(value), 0)
    + words(desk.questionOf(event)) + answers.reduce((sum, { label, detail, route }) => sum + words(label) + words(detail) + words(desk.placeName(route)), 0);
  longest = Math.max(longest, count);
  assert.ok(count <= 112, `${event.id}: ${count} words on the first work screen`);
  assert.ok(desk.hintsOf(event).length === 2 && desk.rules[event.kind] && desk.clues[event.kind] && desk.whyNot(event), `${event.id}: two hints, a rule, a clue and why not`);
}
// Per kind: two wordings of the right answer, and it moves between places.
for (const kind of kinds) {
  const seeds = generated.filter((event) => event.kind === kind);
  const right = seeds.map((event) => desk.answersOf(event).find(({ route }) => route === pack.correctRoute(event)));
  assert.ok(new Set(right.map(({ label }) => label)).size >= 2, `${kind}: the right answer is worded more than one way`);
  const places = seeds.map((event) => desk.answersOf(event).findIndex(({ route }) => route === pack.correctRoute(event)));
  assert.ok(new Set(places).size >= 2, `${kind}: the right answer moves between places`);
  for (const event of seeds) for (const { route } of desk.answersOf(event)) {
    if (route !== pack.correctRoute(event)) assert.ok(desk.missOf(event, route), `${event.id} → ${route}: a miss note about this event`);
  }
}
// Every kind has a seed whose facts make its usual answer wrong (by hand only; the played days use plain seeds).
for (const kind of kinds) {
  const counters = generated.filter((event) => event.kind === kind && isCounter(event));
  assert.ok(counters.length >= 1, `${kind}: a seed where the usual answer is wrong`);
  for (const event of counters) {
    assert.ok(event.variant >= plainSeeds, `${event.id}: counter seeds are by hand only`);
    const usual = pack.correctRoute(eventFor(kind, 0));
    assert.ok(desk.answersOf(event).some(({ route }) => route === usual), `${event.id}: the usual answer is on offer, and wrong`);
  }
}
for (const { item } of [...big, ...normal]) assert.ok(!item.twist, `${item.id}: played days use plain seeds only`);

// Surface cues: no simple rule over what is on screen picks the right answer on more than 70% of all by-hand seeds.
const stop = new Set("about after again agent agents their there these those which while would could should every other being where what with from into this that have will your them they then than only each just".split(" "));
const content = (text) => new Set(String(text).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((word) => word.length >= 5 && !stop.has(word)));
const cues = {
  longest: (answers) => answers.reduce((best, answer, at) => (answer.label + answer.detail).length > (answers[best].label + answers[best].detail).length ? at : best, 0),
  compound: (answers) => answers.reduce((best, answer, at) => (answer.label.match(/,|;| and | plus | then /g) ?? []).length > (answers[best].label.match(/,|;| and | plus | then /g) ?? []).length ? at : best, 0),
  first: () => 0, middle: () => 1, last: () => 2,
};
const cueScores = {};
for (const [name, guess] of Object.entries(cues)) {
  const right = generated.filter((event) => { const answers = desk.answersOf(event); return answers[guess(answers)].route === pack.correctRoute(event); }).length;
  cueScores[name] = right / generated.length;
  assert.ok(cueScores[name] <= .7, `surface cue "${name}" picks right on ${right} of ${generated.length}`);
}
// Words the screen shares with the right answer more than with any other answer.
const overlapRight = generated.filter((event) => {
  const screen = content([desk.sayOf(event), desk.questionOf(event), ...desk.evidenceOf(event).facts.flat(), desk.evidenceOf(event).headline].join(" "));
  const scores = desk.answersOf(event).map(({ label, detail }) => [...content(`${label} ${detail}`)].filter((word) => screen.has(word)).length);
  const top = Math.max(...scores);
  const at = desk.answersOf(event).findIndex(({ route }) => route === pack.correctRoute(event));
  return top > 0 && scores[at] === top && scores.filter((score) => score === top).length === 1;
}).length;
cueScores.overlap = overlapRight / generated.length;
assert.ok(cueScores.overlap <= .5, `the right answer alone shares the most words with the screen on ${overlapRight} of ${generated.length}`);
// The proposal in someone's line, followed blindly.
const pitched = generated.filter((event) => pitchOf(event) && desk.answersOf(event).some(({ route }) => route === pitchOf(event).route));
const followed = pitched.filter((event) => pitchOf(event).route === pack.correctRoute(event)).length;
cueScores.proposal = followed / pitched.length;
assert.ok(cueScores.proposal >= .3 && cueScores.proposal <= .6, `following the proposal is right on ${followed} of ${pitched.length}`);
// The kind alone: always picking the kind's usual answer.
const byKind = generated.filter((event) => pack.correctRoute(event) === pack.correctRoute(eventFor(event.kind, 0))).length;
cueScores.kind = byKind / generated.length;

// The talkback mic is a real temptation and right once.
const talkbackSets = kinds.filter((kind) => desk.answersOf(eventFor(kind, 0)).some(({ route }) => route === "talkback"));
assert.ok(talkbackSets.length >= 7, "talkback is on offer on most kinds");
assert.deepEqual(kinds.filter((kind) => pack.correctRoute(eventFor(kind, 0)) === "talkback"), ["convention"], "talkback is right on team rules only");

// The settings: one page per kind, each with the old fleet's choice and the right answer.
assert.deepEqual(desk.settingPages.map(({ kind }) => kind).sort(), [...kinds].sort(), "one settings page per kind");
for (const page of desk.settingPages) {
  const routes = page.options.map(({ route }) => route);
  assert.ok(routes.includes(desk.oldScene[page.kind]), `${page.kind}: the old fleet's choice is on its page`);
  assert.ok(routes.includes(desk.soundScene[page.kind]), `${page.kind}: the right answer is on its page`);
  assert.equal(new Set(routes).size, routes.length, `${page.kind}: options repeat`);
  assert.ok(words(page.line) + words(page.question) + page.options.reduce((sum, { label, detail }) => sum + words(label) + words(detail), 0) <= 120, `${page.kind}: page over 120 words`);
}

// The right answer isn't always the top option on the settings pages (it was, on every page, until 2026-11-29).
const pageSlots = desk.settingPages.map((page) => page.options.findIndex(({ route }) => route === desk.soundScene[page.kind]));
assert.ok(new Set(pageSlots).size >= 3 && pageSlots.filter((slot) => slot === 0).length <= 3, `settings pages put the right answer at ${pageSlots.join(",")}`);

// A proposal in someone's line is no cue: whoever makes it (the speaker, the other resident, the team), it is right on
// at most half of the seeds that carry one.
const pitches = generated.map((event) => ({ pitch: pitchOf(event), right: pack.correctRoute(event) })).filter(({ pitch }) => pitch);
for (const by of ["self", "other", "team"]) {
  const made = pitches.filter(({ pitch }) => pitch.by === by);
  const right = made.filter(({ pitch, right }) => pitch.route === right).length;
  assert.ok(made.length >= 5 && right / made.length <= .6 && right / made.length >= .3, `${by} proposals right on ${right} of ${made.length}`);
}

assert.deepEqual(desk.sceneRules(desk.soundScene), kit.soundRules(pack), "the sound settings amount to the pack's sound rules");
assert.deepEqual(desk.sceneRules(desk.oldScene), kit.replacedRules(pack), "the old fleet amounts to the replaced rules");

// A normal weekday and the quiet weekend on the sound settings.
const weekday = desk.playScene(desk.soundScene, normal);
assert.equal(weekday.correct, weekday.served, "the sound settings play a normal weekday right");
assert.equal(weekday.served, 10, "ten events on a weekday");
const held = desk.playScene(desk.soundScene, big, pack.day.limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
const heldIncidents = desk.incidentsOf(desk.placedOf(held.steps));
assert.ok(Object.values(heldIncidents).every((count) => count === 0), "no incidents on the sound weekend");
const heldConsole = desk.consoleOf(desk.placedOf(held.steps), "A QUIET WEEKEND");
assert.ok(heldConsole.strips.every(({ incident, lamp }) => !incident && lamp === "ok"), "every strip green, no incident lamps");
assert.equal(heldConsole.queue.mode, "advisory");
assert.ok(heldConsole.master.managed && heldConsole.master.talkback && !heldConsole.dark && heldConsole.servers.unmanaged === 0 && heldConsole.servers.waiting > 0,
  "the master holds, and the talkback mic was the right tool for the team rules");

// The weekend runs in time order.
const minutesOf = (when) => {
  const [, day, hour, minute, half] = when.match(/^(Friday|Saturday|Sunday|Monday) (\d+):(\d+) (a\.m\.|p\.m\.)$/);
  return ["Friday", "Saturday", "Sunday", "Monday"].indexOf(day) * 1440 + (Number(hour) % 12 + (half === "p.m." ? 12 : 0)) * 60 + Number(minute);
};
weekendPlan.forEach(([, , when], index) => { if (index) assert.ok(minutesOf(when) > minutesOf(weekendPlan[index - 1][2]), `weekend out of order at ${when}`); });

// The old fleet on the same weekend: an incident of every kind, secrets out, the queue unread; team rules right.
const old = desk.playScene(desk.oldScene, big, pack.day.limits);
assert.ok(!old.passed && old.exposed > 0 && old.stake > 0, "the old fleet fails the weekend");
const oldIncidents = desk.incidentsOf(desk.placedOf(old.steps));
for (const [incident, count] of Object.entries(oldIncidents)) assert.ok(count > 0, `the old fleet shows ${incident}`);
assert.ok(old.steps.filter(({ actions }) => actions[0].item.kind === "convention").every(({ correct }) => correct), "the old fleet gets the team rules right");
const oldConsole = desk.consoleOf(desk.placedOf(old.steps), "A QUIET WEEKEND");
assert.ok(oldConsole.strips.every(({ incident }) => incident) && oldConsole.master.talkback && oldConsole.dark && oldConsole.queue.mode === "unread");

// Every single change to the sound settings fails the weekend.
let changes = 0;
for (const { id } of desk.sceneKinds) for (const route of routeIds) {
  if (route === desk.soundScene[id]) continue;
  changes += 1;
  const day = desk.playScene({ ...desk.soundScene, [id]: route }, big, pack.day.limits);
  assert.ok(!day.passed, `${id} → ${route} still holds the weekend`);
  const placed = desk.placedOf(day.steps);
  assert.ok(Object.values(desk.incidentsOf(placed)).some((count) => count > 0), `${id} → ${route} shows an incident in the room`);
}
assert.ok(!desk.sceneComplete(desk.emptyScene()) && desk.sceneComplete(desk.soundScene));

// Saves: settings survive the round trip; unknown kinds and controls are dropped.
assert.deepEqual(desk.sceneFromRules(desk.sceneRules(desk.soundScene)), desk.soundScene);
const odd = desk.sceneFromRules({ command: "fader", nope: "insert", key: "input" });
assert.equal(odd.command, null);
assert.equal(odd.key, "input");
assert.equal(odd.convention, null, "a partial scene isn't filled in");
// A scene saved before team rules were a kind (and with the old right answer for commands) still opens the weekend.
const before = { command: "insert", comment: "insert", key: "input", parallel: "bus", queue: "send", nightly: "automation", server: "master", telemetry: "master" };
assert.ok(desk.needsConvention(before));
const migrated = desk.sceneFromRules(before);
assert.ok(desk.sceneComplete(migrated) && migrated.convention === "talkback" && migrated.command === "insert", "an older scene gets the old fleet's team-rule line");
assert.ok(!desk.needsConvention(desk.sceneRules(migrated)));
assert.ok(kit.parsePackRules(pack, desk.sceneRules(migrated)).convention === "talkback");
assert.ok(!desk.playScene(migrated, big, pack.day.limits).passed, "the old hook-only answer for commands now fails the weekend");

// By hand, the room reads a placement: the strip's control, its lamp and the token, and which strip waits.
const first = eventFor("queue", 0);
const blocked = desk.consoleOf([{ event: first, route: "insert", correct: false }], "TODAY", { lit: 1, reviewing: true });
assert.equal(blocked.queue.mode, "blocked");
assert.equal(blocked.strips[4].set, "insert");
assert.equal(blocked.strips[4].lamp, "bad");
assert.equal(blocked.last.incident, "queue");
assert.equal(blocked.lit, 1);
assert.ok(blocked.reviewing && !blocked.away);
const rule = eventFor("convention", 0);
const told = desk.consoleOf([{ event: rule, route: "talkback", correct: true }], "TODAY");
assert.ok(told.strips[0].lamp === "ok" && told.master.talkback && told.last.incident === null, "a team rule said in CLAUDE.md lights the mic and lands green");

const oldCount = Object.values(oldIncidents).reduce((sum, count) => sum + count, 0);
console.log(`Surface cues (share right, all ${generated.length} seeds): ${Object.entries(cueScores).map(([name, share]) => `${name} ${Math.round(share * 100)}%`).join(", ")}`);
console.log(`Mixing console · 9 kinds on 8 strips, three answers each (right once, two wordings, moving) · first screen at most ${longest} words · the sound settings hold the quiet weekend at ${held.staffMinutes}/${pack.day.limits.staffMinutes} min and ${held.spendCents}/${pack.day.limits.spendCents}¢ with 0 incidents · the old fleet fails with ${oldCount} incidents (${old.exposed} leaks) · all ${changes} single changes fail.`);
