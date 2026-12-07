// Lucas Community Center's booking floor (lib/missions/booking-pipeline.ts, the pack lib/missions/packs/room-booking.ts).
// Stage 1: every offered answer is a pack route with its own consequence and a miss note built from the booking; the
//   right label is never strictly the longest; the right answer moves through the three places; no surface rule (longest
//   or shortest label, most or fewest words shared with the speaker or the evidence, a fixed place, taking the person's
//   plan) finds the right answer on more than 70% of any kind's bookings; a person's announced plan is right 30–60% of
//   the time; whoever explains a kind never names themselves; the box stays under ~110 words.
// Stages 2–3: each station's catch is a pack route; the sound build sends every kind right and holds graduation Saturday;
//   the old desk (nothing fitted: a person-request reaches Sara with the chat, a waiver is booked free) is the pack's
//   replaced route and fails; every single change to the sound build fails graduation Saturday; the numbers the desk
//   shows add up; saved builds (from before the stations moved) still read.
// The exam questions: keys spread over a–d, the key strictly longest on at most a quarter.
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
const pipe = require(path.join(root, "lib/missions/booking-pipeline.ts"));
const pack_ = require(path.join(root, "lib/missions/packs/room-booking.ts"));
const { roomBooking: pack, bookingFor, forResident, facesOf } = pack_;

const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;
const residents = ["Ana Ortega", "Marcus Hill", "Joan Lindqvist", "Kofi Asante", "Rosa Diaz", "Theo Brandt", "Mina Shah", "Felix Grant", "Hana Ito", "Peter Novak", "Grace Obi", "Owen Pryce"];

// ---- Stage 1 ----
const stop = new Set("a an the in to of it its it's and or for on with is are be at by that this his her my our i i'd i'll i'm from as so not no each any all".split(" "));
const cueTokens = (text) => text.toLowerCase().replace(/[“”‘’"'`(),.:;?!/*~@$<>={}·–-]/g, " ").split(/\s+/).filter((word) => word.length > 1 && !stop.has(word));
const overlap = (a, b) => { const seen = new Set(cueTokens(b)); return cueTokens(a).filter((word) => seen.has(word)).length; };
const best = (values) => { const top = Math.max(...values); return values.flatMap((value, index) => value === top ? [index] : []); };
const evidenceText = (booking) => { const e = pipe.evidenceOf(booking); return [e.kind, e.headline, ...e.facts.flat()].join(" "); };
const cueRules = {
  "longest label": (card) => best(card.answers.map(({ label }) => words(label))),
  "shortest label": (card) => best(card.answers.map(({ label }) => -words(label))),
  "most words shared with the speaker": (card) => best(card.answers.map((a) => overlap(`${a.label} ${a.detail}`, card.line))),
  "fewest words shared with the speaker": (card) => best(card.answers.map((a) => -overlap(`${a.label} ${a.detail}`, card.line))),
  "most words shared with the evidence": (card) => best(card.answers.map((a) => overlap(`${a.label} ${a.detail}`, card.evidence))),
  "fewest words shared with the evidence": (card) => best(card.answers.map((a) => -overlap(`${a.label} ${a.detail}`, card.evidence))),
  "the first place": () => [0], "the middle place": () => [1], "the last place": () => [2],
  "the person's plan": (card) => card.proposal ? [card.answers.findIndex(({ route }) => route === card.proposal)] : [0, 1, 2],
};
const groups = new Map();
const proposals = new Map();
const slots = [0, 0, 0];
const boxWords = [];
let cards = 0;
for (const kind of pack.content.concepts) for (const face of new Set(facesOf[kind])) for (let pick = 0; pick < 12; pick += 1) for (const resident of residents.slice(0, 4)) {
  const booking = forResident(bookingFor(kind, pick, { face }), residents[(residents.indexOf(resident) + pick) % residents.length]);
  const name = `${kind}/${face} #${pick}`;
  cards += 1;
  assert.equal(booking.kind, kind);
  const right = pack.correctRoute(booking);
  const answers = pipe.answersFor(booking);
  assert.equal(answers.length, 3, `${name}: three answers`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${name}: three different answers`);
  assert.ok(answers.some(({ route }) => route === right), `${name}: the right answer (${right}) is offered`);
  for (const answer of answers) {
    assert.ok(pack.routes.some(({ id }) => id === answer.route), `${name}: ${answer.route} is a pack route`);
    const outcome = pack.consequence(booking, answer.route);
    assert.ok(outcome && outcome.text, `${name} → ${answer.route}: a consequence`);
    assert.equal(outcome.correct, answer.route === right, `${name} → ${answer.route}: judged ${answer.route === right ? "right" : "wrong"}`);
    assert.ok(outcome.text.length < 220, `${name} → ${answer.route}: the consequence fits (${outcome.text.length})`);
    if (answer.route !== right) {
      assert.ok(outcome.minutes > 0, `${name} → ${answer.route}: a wrong answer costs something`);
      assert.ok(pipe.missNoteOf(booking, answer.route), `${name} → ${answer.route}: a miss note built from this booking`);
    }
    assert.ok(pipe.watchOf(booking, answer.route), `${name} → ${answer.route}: a watch line`);
  }
  const rightLabel = answers.find(({ route }) => route === right).label;
  assert.ok(words(rightLabel) <= Math.max(...answers.filter(({ route }) => route !== right).map(({ label }) => words(label))), `${name}: the right label is the longest (${rightLabel})`);
  const arranged = pipe.arrangedAnswers(booking);
  const slot = arranged.findIndex(({ route }) => route === right);
  slots[slot] += 1;
  const proposal = pipe.proposalOf(booking);
  if (proposal) {
    assert.ok(answers.some(({ route }) => route === proposal), `${name}: the person proposes an offered answer`);
    const tally = proposals.get(kind) ?? { right: 0, all: 0 };
    tally.all += 1; tally.right += Number(proposal === right);
    proposals.set(kind, tally);
  }
  const line = pipe.sayOf(booking);
  assert.ok(line.split(/(?<=[.?!])\s+(?=[A-Z])/).length === 1, `${name}: the person says one sentence ("${line}")`);
  const card = { answers: arranged, slot, line, evidence: evidenceText(booking), proposal };
  for (const group of [kind, `looks like ${pipe.groupOf(booking)}`]) { if (!groups.has(group)) groups.set(group, []); groups.get(group).push(card); }
  const hints = pipe.hintsOf(booking);
  assert.equal(hints.length, 2, `${name}: two hints`);
  const e = pipe.evidenceOf(booking);
  assert.ok(e.facts.length <= 2, `${name}: at most two facts`);
  // What's on screen before the pick on a day the kind is introduced: the line, the evidence, the facts, the question
  // and the answers with their details.
  const shown = [line, e.kind, e.headline, ...e.facts.flat(), "More details", pipe.questionOf(booking), ...arranged.flatMap(({ label, detail }) => [label, detail])].join(" ");
  boxWords.push({ name, count: words(shown) });
  // Evidence states facts: it never names the problem.
  for (const text of [e.kind, ...e.facts.map(([label]) => label)]) assert.ok(!/(missing|expired|wrong|clash|double|unclear|ambiguous|problem|invalid)/i.test(text), `${name}: the evidence names the problem ("${text}")`);
  // Whoever explains it never names themselves.
  const who = pipe.speakerOf(booking).name.split(" ")[0];
  const told = [pipe.ruleOf(kind, booking), ...answers.map(({ route }) => pipe.missNoteOf(booking, route) ?? ""), line];
  for (const text of told) assert.ok(!new RegExp(`\\b${who}\\b`).test(text), `${name}: ${who} explains it and is named in "${text.slice(0, 70)}"`);
}
for (const [kind, { right, all }] of proposals) assert.ok(all >= 6 && right / all >= .3 && right / all <= .6, `${kind}: the person's plan is right on ${right} of ${all}`);
for (const count of slots) assert.ok(count <= cards / 2, `no place holds the right answer on more than half the bookings (${slots})`);
let worst = { score: 0 };
const cued = [];
for (const [group, set] of groups) for (const [rule, pickOf] of Object.entries(cueRules)) {
  const score = set.reduce((sum, card) => { const chosen = pickOf(card); return sum + (chosen.includes(card.slot) ? 1 / chosen.length : 0); }, 0) / set.length;
  if (score > .7) cued.push(`${group}: "${rule}" finds the right answer on ${Math.round(100 * score)}% of bookings`);
  if (score > worst.score) worst = { score, group, rule };
}
assert.deepEqual(cued, [], "no surface rule finds the right answer");
const longestBox = boxWords.reduce((top, entry) => entry.count > top.count ? entry : top);
const over = boxWords.filter(({ count }) => count > 110);
assert.deepEqual(over.slice(0, 5), [], "the box stays under 110 words");
// A fact that doesn't decide the booking never predicts its answer by its shape (its first words, numbers masked):
// on a resident's message, what they want and what was tried; on the lookup's reply, its field names.
{
  const shapeOf = (text) => text.toLowerCase().replace(/\d+/g, "#").split(/\s+/).slice(0, 3).join(" ");
  const fields = new Map();
  const replyKeys = new Set();
  for (const kind of pack.content.concepts) for (const face of new Set(facesOf[kind])) for (let pick = 0; pick < 12; pick += 1) {
    const booking = bookingFor(kind, pick, { face });
    const group = pipe.groupOf(booking);
    const e = pipe.evidenceOf(booking);
    if (group === "times") replyKeys.add(e.headline.replace(/:\s*("[^"]*"|\d+)/g, ": _"));
    if (group !== "person") continue;
    for (const [label, value] of e.facts) {
      const key = `${group} · ${label}`;
      if (!fields.has(key)) fields.set(key, []);
      fields.get(key).push({ shape: shapeOf(value), route: pack.correctRoute(booking) });
    }
  }
  assert.equal(replyKeys.size, 1, `every lookup reply uses the same field names (${[...replyKeys].join(" | ")})`);
  for (const [key, cards] of fields) {
    const byShape = new Map();
    for (const { shape, route } of cards) { const tally = byShape.get(shape) ?? {}; tally[route] = (tally[route] ?? 0) + 1; byShape.set(shape, tally); }
    const hits = [...byShape.values()].reduce((sum, tally) => sum + Math.max(...Object.values(tally)), 0);
    assert.ok(byShape.size === 1 || hits / cards.length <= .7, `${key}: its shape alone picks the answer on ${Math.round(100 * hits / cards.length)}% of messages`);
  }
}
// Every answer to the lookup's times is right on some booking (passing them on included).
{
  const rights = new Set();
  for (const kind of pack.content.concepts) for (const face of new Set(facesOf[kind])) {
    const booking = bookingFor(kind, 0, { face });
    if (pipe.groupOf(booking) === "times") rights.add(pack.correctRoute(booking));
  }
  assert.deepEqual([...rights].sort(), ["ask", "book", "fix"], "each answer to the lookup's times is right somewhere");
}
// What comes back after a right move is decided again: not every follow-up runs.
{
  const after = {};
  for (const kind of pack.content.concepts) for (const face of new Set(facesOf[kind])) for (let pick = 0; pick < 12; pick += 1)
    for (let next = bookingFor(kind, pick, { face }).next; next; next = next.next) after[pack.correctRoute(next)] = (after[pack.correctRoute(next)] ?? 0) + 1;
  const total = Object.values(after).reduce((sum, count) => sum + count, 0);
  assert.ok(Object.keys(after).length >= 3 && (after.book ?? 0) / total <= .7, `follow-ups: ${JSON.stringify(after)}`);
}
// Three voices for every group of looks.
for (const kind of pack.content.concepts) {
  const voices = new Set();
  for (let pick = 0; pick < 12; pick += 1) for (const resident of residents) voices.add(pipe.voiceOf(forResident(bookingFor(kind, pick), resident)));
  assert.equal(voices.size, 3, `${kind}: three voices`);
}
// Every kind's rule and clue.
for (const kind of pack.content.concepts) { assert.ok(pipe.ruleOf(kind)); assert.ok(pipe.clues[kind]); assert.ok(pipe.practise[kind]); }

// ---- Stages 2 and 3 ----
for (const { catches } of pipe.stations) assert.ok(pack.routes.some(({ id }) => id === catches));
for (const kind of pack.content.concepts) for (let pick = 0; pick < 12; pick += 1) {
  const booking = bookingFor(kind, pick);
  const right = pack.correctRoute(booking);
  assert.equal(pipe.routeFromBuild(booking, pipe.soundBuild), right, `${kind}: the sound build sends it right`);
  assert.equal(pipe.routeFromBuild(booking, pipe.oldBuild), pack.replacedRoute(booking), `${kind}: the old desk is the pack's replaced route`);
}
assert.equal(pipe.routeFromBuild(bookingFor("asks-person", 0), pipe.oldBuild), "log", "the old desk hands a person-request over with the chat");
assert.equal(pipe.routeFromBuild(bookingFor("fee-waiver", 0), pipe.oldBuild), "book", "the old desk books a waiver free");
assert.equal(pipe.routeFromBuild(bookingFor("fee-waiver", 0), pipe.soundBuild), "split", "the sound build books a waiver and passes Sara only the waiver");
assert.deepEqual(pipe.pages.map(({ id }) => id), pipe.stationIds, "one page per station, in the floor's order");
for (const page of pipe.pages) {
  assert.ok(pipe.pieces[page.id].some(({ id }) => id === "none"), `${page.id}: "Nothing here" is a choice`);
  for (const kind of page.kinds) assert.ok(pack.content.concepts.includes(kind));
}

const normal = pipe.normalSaturday();
assert.equal(normal.length, 9, "a normal Saturday has nine bookings, one of each kind");
assert.equal(new Set(normal.map(({ item }) => item.kind)).size, 9);
const normalSound = pipe.playPipeline(pipe.soundBuild, normal);
assert.equal(normalSound.correct, normalSound.served, "the sound build gets a normal Saturday right");
const normalOld = pipe.playPipeline(pipe.oldBuild, normal);
assert.ok(normalOld.correct < normalOld.served, "the old desk gets a normal Saturday wrong");

const day = pipe.graduationSaturday();
const limits = pack.day.limits;
const sound = pipe.playPipeline(pipe.soundBuild, day, limits);
assert.ok(sound.passed, "the sound build holds graduation Saturday");
const old = pipe.playPipeline(pipe.oldBuild, day, limits);
assert.ok(!old.passed && old.stake > 0, "the old desk fails");
const replaced = require(path.join(root, "lib/missions/kit.ts"));
const byKind = replaced.runDay(pack, replaced.replacedRules(pack), pipe.graduationSaturday(), limits);
assert.deepEqual([old.correct, old.stake, old.staffMinutes, old.spendCents], [byKind.correct, byKind.stake, byKind.staffMinutes, byKind.spendCents], "the old build and the pack's replaced rules play the same day");
const oldEntries = old.steps.map((step) => pipe.calendarEntry(step));
const oldDoubles = oldEntries.filter(({ state }) => state === "double");
assert.ok(oldDoubles.length > 0 && oldDoubles.every(({ door }) => door === "Hall"), "the old desk puts two parties at the Hall door");
assert.equal(oldEntries.filter(({ state }) => ["double", "no-papers", "no-keys"].includes(state)).length, old.stake, "the doors show every booking in trouble, and only those");
assert.ok(sound.steps.map((step) => pipe.calendarEntry(step)).every(({ state }) => !["double", "no-papers", "no-keys", "off"].includes(state)));
// The numbers the desk shows add up: per step and in total.
for (const result of [sound, old]) {
  assert.equal(result.steps.reduce((sum, step) => sum + step.staffMinutes, 0), result.staffMinutes);
  assert.equal(result.steps.reduce((sum, step) => sum + step.spendCents, 0), result.spendCents);
  assert.equal(result.steps.reduce((sum, step) => sum + step.stake, 0), result.stake);
  assert.equal(result.steps.filter(({ correct }) => correct).length, result.correct);
  assert.equal(result.served, day.length);
}

// One calendar: on a normal Saturday, graduation Saturday and every stage-1 day, no two requests hold (or say is free) the
// same room at overlapping hours, except the one meant to clash with a booking already made.
for (const [name, customers] of [["normal Saturday", normal], ["graduation Saturday", day]]) {
  const taken = [];
  for (const { item } of customers) {
    if (item.kind !== "double") assert.ok(!pack_.clashesWith(item, taken), `${name}: ${item.resident}'s ${item.room} on ${item.day} at ${item.slot[0]} contradicts another request`);
    taken.push(...pack_.claimsOf(item));
  }
}
{
  const engine = require(path.join(root, "lib/shifts/engine.ts"));
  let state = { shifts: [], concepts: {} };
  for (let number = 1; number <= 5; number += 1) {
    const plan = engine.planShift(pack.content, state, number, number * 7);
    const taken = [];
    for (const ticket of plan.tickets) {
      const item = ticket.items[0];
      assert.ok(!pack_.clashesWith(item, taken), `day ${number}: ${item.resident}'s ${item.room} on ${item.day} at ${item.slot[0]} contradicts another booking`);
      taken.push(...pack_.claimsOf(item));
    }
  }
}
// Stage 2: the sound piece sits in no one place on more than two of the five pages; "Nothing here" is always last.
{
  const at = [0, 0, 0, 0];
  for (const { id } of pipe.pages) {
    const options = pipe.pageOptions(id);
    assert.equal(options.at(-1).id, "none", `${id}: "Nothing here" comes last`);
    at[options.findIndex((piece) => piece.id === pipe.soundBuild[id])] += 1;
  }
  assert.ok(Math.max(...at) <= 2, `the sound piece's place on the pages: ${at}`);
}

let changes = 0;
for (const { label, build } of pipe.singleChanges(pipe.soundBuild)) {
  changes += 1;
  const result = pipe.playPipeline(build, day, limits);
  assert.ok(!result.passed, `${label} fails graduation Saturday`);
  for (const step of result.steps) if (!step.correct) assert.ok(pipe.blameOf(step, build).because, `${label}: a wrong booking names its station and why`);
}
for (const step of old.steps) if (!step.correct) assert.ok(pipe.blameOf(step, pipe.oldBuild).because);

const saved = pipe.rulesToBuild(pipe.buildToRules(pipe.soundBuild));
assert.deepEqual(saved, pipe.soundBuild);
// A build saved before the stations moved (and before "Nothing here" was a piece) still reads.
const older = { "station:papers": "gate-live", "station:calendar": "pre-hook", "station:times": "post-hook", "station:unclear": "ask", "station:exceptions": "handoff" };
assert.deepEqual(pipe.rulesToBuild(older), pipe.soundBuild);
assert.ok(pipe.buildSaved(pipe.buildToRules(pipe.emptyBuild())));
for (const step of sound.steps) {
  const route = pipe.pathForStep(step, pipe.soundBuild);
  assert.equal(route[0], "request");
  for (let at = 1; at < route.length; at += 1) assert.notEqual(route[at], route[at - 1], "the token never stands still on its path");
}
const insurance = bookingFor("no-insurance", 0);
assert.ok(/insurance/.test(insurance.record), "a hall's record has an insurance line");

// ---- The exam questions ----
const questions = pack.content.proofQuestions;
const keys = new Set(questions.map(({ correct }) => correct));
assert.equal(keys.size, 4, "the keys use all four letters");
const longestKeys = questions.filter(({ options, correct }) => {
  const length = (key) => options.find(([id]) => id === key)[1].length;
  return options.every(([id]) => id === correct || length(correct) > length(id));
});
assert.ok(longestKeys.length <= Math.floor(questions.length / 4), `the key is strictly the longest option on ${longestKeys.length} of ${questions.length}: ${longestKeys.map(({ id }) => id).join(", ")}`);
for (const kind of ["ready", "no-insurance", "asks-person"]) assert.ok(questions.some(({ concept }) => concept === kind), `${kind}: an exam question`);

const samples = [bookingFor("no-insurance", 1), bookingFor("epoch-date", 1), bookingFor("asks-person", 2)].map((booking) => {
  const e = pipe.evidenceOf(booking);
  const shown = [pipe.sayOf(booking), e.kind, e.headline, ...e.facts.flat(), "More details", pipe.questionOf(booking), ...pipe.arrangedAnswers(booking).flatMap(({ label, detail }) => [label, detail])].join(" ");
  return `${booking.kind} ${words(shown)}`;
});
console.log(`Booking pipeline · ${cards} stage-1 bookings: every answer a route with a consequence and a miss note, right answer spread ${slots.join("/")}, worst surface rule ${Math.round(100 * worst.score)}% (${worst.group}: ${worst.rule}), longest box ${longestBox.count} words (${samples.join(", ")}) · the sound build holds graduation Saturday · the old desk fails with ${old.stake} bookings in trouble (${oldDoubles.length} double at the Hall) · all ${changes} single changes fail · ${questions.length} exam questions, ${longestKeys.length} with the longest key.`);
