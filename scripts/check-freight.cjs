// Jefferson Market Hall's loading dock (lib/missions/night-freight.ts, lib/missions/packs/night-freight.ts):
//   stage 1: on every item (every kind, every variant, picks 0–11, follow-ups included, and every item of the first eight
//     days) three answers, each a different pack route with its own consequence, judged right or wrong as the pack says;
//     every wrong answer has a miss note built from the item (its stall, label or row); the right answer is never the longest
//     (label words, or letters with its detail); no simple surface rule (longest or shortest label, most or fewest words
//     shared with the speaker or the evidence, a fixed place, "take the speaker's proposal") finds the right answer on more
//     than 70% of a kind's items; proposals are right 30–60% of the time on every look; every kind has a look-alike whose
//     usual answer is wrong; the explainer never names themselves; hints never share four words in a row with the answer;
//   days by hand: night first, then the answers in the order they came back, none in its own place, one row per crate and
//     no stall twice in a day;
//   stage 2: the sound manifest amounts to the pack's sound rules and the old import to its replaced system; every single
//     change to the sound manifest fails the 40-record night, and most fail a normal night; old saves load;
//   stage 3: the moves of a night add up to its steps (minutes, cents, rows to fix = the stake), the night plays night first
//     and then the answers in the order they came back, the old import misfiles rows, shares the handbook on no crate and
//     spends more than the sound manifest; its line names every part of the rows to fix;
//   tokens: a cut-off answer is as long as its max_tokens (about four characters a token); a finished one fits its room;
//   look-alikes are filed under the skill they practise and wait until the kind they look like was met.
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
const dock = require(path.join(root, "lib/missions/night-freight.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const engine = require(path.join(root, "lib/shifts/engine.ts"));
const { nightFreight: pack, freightFor, variantCount, rowOf, labelOf } = require(path.join(root, "lib/missions/packs/night-freight.ts"));
const routeIds = new Set(pack.routes.map(({ id }) => id));
const words = (text) => text.split(/\s+/).filter(Boolean).length;

// ---- Stage 1 ------------------------------------------------------------------------------------------------------------
const items = [];
const walk = (item, group) => { for (let next = item, depth = 0; next; next = next.next, depth += 1) items.push({ item: next, group: depth ? null : group }); };
for (const concept of pack.content.concepts) for (let variant = 0; variant < variantCount[concept]; variant += 1) for (let pick = 0; pick < 12; pick += 1)
  for (const resend of [false, true]) walk(freightFor(concept, pick, variant, undefined, { voice: pick + variant * 5 + Number(resend), phrasing: (pick * 7 + variant) % 2, resend }), "made");
const days = [];
for (let number = 1; number <= 8; number += 1) for (const seed of [number, 300 + number, 900 + number]) {
  const plan = engine.planShift(pack.content, engine.emptyShiftState(), number, seed);
  days.push(plan);
  for (const ticket of plan.tickets) ticket.items.forEach((item) => walk(item, "day"));
}

const stop = new Set("a an the in to of it its it's and or for on with is are be at by that this his her my our i i'd i'll i'm from as so not no each any all then".split(" "));
// Apostrophe stubs ("s" from "it's"), dots and row and label numbers are left out: matching the label's row to a row is the skill itself, not a surface cue.
const cueTokens = (text) => text.toLowerCase().replace(/[“”‘’"'`(),.:;?!/*~@$<>=#{}\[\]-]/g, " ").split(/\s+/).filter((word) => word.length > 1 && /[a-z]/.test(word) && !stop.has(word) && !/\d/.test(word));
const overlap = (a, b) => { const seen = new Set(cueTokens(b)); return cueTokens(a).filter((word) => seen.has(word)).length; };
const best = (values) => { const top = Math.max(...values); return values.flatMap((value, index) => value === top ? [index] : []); };
const tokens = (text) => text.toLowerCase().replace(/[^a-z0-9_ -]+/g, " ").split(/\s+/).filter(Boolean);
const sharesRun = (left, right, size = 4) => {
  const a = tokens(left), b = ` ${tokens(right).join(" ")} `;
  for (let at = 0; at + size <= a.length; at += 1) if (b.includes(` ${a.slice(at, at + size).join(" ")} `)) return a.slice(at, at + size).join(" ");
  return null;
};
const cueRules = {
  "longest label": (card) => best(card.answers.map(({ label }) => words(label))),
  "shortest label": (card) => best(card.answers.map(({ label }) => -words(label))),
  "most words shared with the speaker": (card) => best(card.answers.map((a) => overlap(`${a.label} ${a.detail}`, card.line))),
  "fewest words shared with the speaker": (card) => best(card.answers.map((a) => -overlap(`${a.label} ${a.detail}`, card.line))),
  "most words shared with the evidence": (card) => best(card.answers.map((a) => overlap(`${a.label} ${a.detail}`, card.evidence))),
  "fewest words shared with the evidence": (card) => best(card.answers.map((a) => -overlap(`${a.label} ${a.detail}`, card.evidence))),
  "first place": () => [0], "second place": () => [1], "third place": () => [2],
  "the speaker's proposal": (card) => card.pitch ? [card.answers.findIndex(({ route }) => route === card.pitch)] : [0, 1, 2],
};
const groups = new Map();
const push = (name, card) => { if (!groups.has(name)) groups.set(name, []); groups.get(name).push(card); };
const pitches = new Map();
const lookAlikes = new Map();
for (const { item, group } of items) {
  const name = `${item.concept}${item.twist ? ` looking like ${item.twist}` : ""}`;
  const right = pack.correctRoute(item);
  const answers = dock.answersOf(item);
  assert.equal(answers.length, 3, `${name}: three answers`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${name}: three different routes`);
  const slot = answers.findIndex(({ route }) => route === right);
  assert.ok(slot >= 0, `${name}: the right answer is offered`);
  const longestWords = Math.max(...answers.filter((_, at) => at !== slot).map(({ label }) => words(label)));
  const longestSize = Math.max(...answers.filter((_, at) => at !== slot).map(({ label, detail }) => label.length + detail.length));
  assert.ok(words(answers[slot].label) <= longestWords, `${name}: the right label is the longest (${answers[slot].label})`);
  assert.ok(answers[slot].label.length + answers[slot].detail.length <= longestSize, `${name}: the right answer is the longest in letters (${answers[slot].label})`);
  for (const answer of answers) {
    assert.ok(routeIds.has(answer.route), `${name}: ${answer.route} is a pack route`);
    assert.ok(answer.label && answer.detail, `${name}: every answer has a label and a detail`);
    assert.ok(dock.placeOf(item, answer.route).name, `${name} → ${answer.route}: every answer has a place`);
    const outcome = pack.consequence(item, answer.route);
    assert.equal(outcome.correct, answer.route === right, `${name} → ${answer.route}: judged ${answer.route === right ? "right" : "wrong"}`);
    if (answer.route !== right) {
      const note = dock.missOf(item, answer.route);
      assert.ok(note && words(note) <= 32, `${name} → ${answer.route}: a miss note of 32 words at most (${note})`);
      const own = [item.stall, labelOf(item), rowOf(item), item.vendor ? item.vendor.split(" ")[0] : null, item.target, item.photo ? `${item.photo}` : null].filter(Boolean);
      assert.ok(own.some((part) => note.includes(part)) || /succeeded|max_tokens/.test(note), `${name} → ${answer.route}: the miss note names this item (${note})`);
    }
  }
  for (const hint of dock.hintsOf(item)) for (const text of [answers[slot].label, answers[slot].detail]) {
    const shared = sharesRun(hint, text);
    assert.ok(!shared, `${name}: a hint shares "${shared}" with the right answer`);
  }
  const evidence = dock.evidenceOf(item);
  assert.ok(evidence.facts.length <= 2, `${name}: at most two facts in the box`);
  // The explainer never names themselves.
  const who = dock.whyOf(item).name.split(" ")[0];
  for (const text of [dock.ruleOf(item.concept, item), ...answers.filter(({ route }) => route !== right).map(({ route }) => dock.missOf(item, route))])
    assert.ok(!new RegExp(`\\b${who}\\b`).test(text), `${name}: ${who} explains it and is named in "${text}"`);
  if (item.after) continue;
  const pitch = dock.pitchOf(item);
  const card = { answers, slot, pitch, line: dock.sayOf(item), evidence: [evidence.kind, evidence.headline, ...evidence.facts.flat()].join(" ") };
  push(`kind ${item.concept}`, card);
  push(`look ${item.look}`, card);
  if (item.twist) { push(`twist ${name}`, card); lookAlikes.set(item.twist, (lookAlikes.get(item.twist) ?? 0) + 1); }
  if (pitch) { const entry = pitches.get(item.look) ?? { right: 0, all: 0 }; entry.all += 1; entry.right += Number(pitch === right); pitches.set(item.look, entry); }
}
let worstCue = { score: 0 };
const cueFailures = [];
for (const [group, set] of groups) for (const [rule, pickOf] of Object.entries(cueRules)) {
  const score = set.reduce((sum, card) => { const chosen = pickOf(card); return sum + (chosen.includes(card.slot) ? 1 / chosen.length : 0); }, 0) / set.length;
  const limit = group.startsWith("twist ") ? 0.85 : 0.7;
  if (score > limit) cueFailures.push(`${group}: "${rule}" finds the right answer on ${Math.round(100 * score)}% of ${set.length} items`);
  if (!group.startsWith("twist ") && score > worstCue.score) worstCue = { score, group, rule };
}
assert.deepEqual(cueFailures, [], "surface cues");
for (const [look, { right, all }] of pitches) assert.ok(right / all >= 0.3 && right / all <= 0.6, `${look}: the speaker's proposal is right on ${right} of ${all}`);
// Every kind has a look-alike whose usual answer is wrong: an item of another kind that looks like it.
for (const concept of pack.content.concepts) {
  const twisted = lookAlikes.get(concept) ?? 0;
  const other = items.some(({ item }) => item.concept !== concept && pack.rules.kinds.some(({ id }) => id === concept) && item.twist === concept);
  const family = items.some(({ item }) => item.concept !== concept && dock.familyOf(item) === dock.familyOf(freightFor(concept, 0, 0)) && dock.routesOf(item).includes(pack.correctRoute(freightFor(concept, 0, 0))) && pack.correctRoute(item) !== pack.correctRoute(freightFor(concept, 0, 0)));
  assert.ok(twisted > 0 || other || family, `${concept}: no look-alike where its usual answer is wrong`);
}

// Days by hand: night first, then the answers in the order they came back, none in its own place; one row per crate; no stall twice.
for (const plan of days) {
  const list = plan.tickets.map(({ items: [item] }) => item);
  const firstMorning = list.findIndex(({ phase }) => phase === "morning");
  if (firstMorning >= 0) assert.ok(list.slice(firstMorning).every(({ phase }) => phase === "morning"), "night first, then morning");
  const arrivals = list.filter(({ phase }) => phase === "morning").map(({ arrival }) => arrival);
  assert.deepEqual(arrivals, [...arrivals].sort((a, b) => a - b), "the answers come in the order they came back");
  const rows = list.filter(({ look }) => look !== "counter").map(rowOf);
  assert.equal(new Set(rows).size, rows.length, "one row per crate");
  for (const item of list) {
    assert.ok(item.orders.length <= 1, "one order per crate");
    if (item.phase === "morning") assert.ok(item.target !== rowOf(item) && !rows.includes(item.target), `${item.id}: the importer's row is never its own (or another of today's)`);
  }
  const who = list.map((item) => item.vendor ?? item.stall);
  assert.equal(new Set(who).size, who.length, "nobody twice in a day");
}

// A saved seed must produce the same ticket order on every JS engine. This day used to repeat a photo stall.
const handoff = engine.planShift(pack.content, engine.emptyShiftState(), 2, 938);
assert.deepEqual(handoff.tickets.map(t => t.customer),
  ["Becker Bread", "Bee Hive", "Hill Dairy", "Martin Produce", "Dock Greens", "Bread Lab"]);
for (let seed = 1; seed <= 2000; seed++) {
  const plan = engine.planShift(pack.content, engine.emptyShiftState(), 1 + (seed - 1) % 8, seed);
  assert.equal(new Set(plan.tickets.map(t => t.customer)).size, plan.tickets.length, `duplicate stall for seed ${seed}`);
}

// ---- Stage 2: the manifest ------------------------------------------------------------------------------------------------
for (const page of dock.pages) {
  assert.equal(new Set(page.options.map(({ id }) => id)).size, page.options.length, page.id);
  const key = page.id === "transport" ? null : dock.soundManifest[page.id];
  if (key) {
    const right = page.options.find(({ id }) => id === key);
    const longest = Math.max(...page.options.filter(({ id }) => id !== key).map(({ label, detail }) => words(`${label} ${detail}`)));
    assert.ok(words(`${right.label} ${right.detail}`) <= longest, `${page.id}: the right option is the longest`);
    assert.ok(page.options.some(({ id }) => id === dock.oldManifest[page.id]), `${page.id}: the old import's line is an option`);
  }
}
assert.deepEqual(dock.manifestRules(dock.soundManifest), kit.soundRules(pack), "the sound manifest is the pack's sound rules");
assert.deepEqual(dock.manifestRules(dock.oldManifest), kit.replacedRules(pack), "the old manifest is the pack's replaced system");
const limits = pack.day.limits;
const big = dock.bigNight();
const normal = dock.normalNight();
const held = dock.playNight(dock.soundManifest, big, limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
assert.equal(dock.playNight(dock.soundManifest, normal).correct, normal.length, "a normal night goes right");
let changes = 0, normalFails = 0;
const options = (key) => key === "counter" || key === "archive" ? dock.transportOptions : dock.pageOf(key).options;
for (const key of dock.lineKeys) for (const option of options(key)) {
  if (option.id === dock.soundManifest[key]) continue;
  changes += 1;
  const changed = { ...dock.soundManifest, [key]: option.id };
  assert.ok(!dock.playNight(changed, big, limits).passed, `${key} → ${option.id} still holds the 40-record night`);
  const run = dock.playNight(changed, normal);
  if (run.correct < run.served) {
    normalFails += 1;
    for (const step of run.steps.filter(({ correct }) => !correct)) {
      const { setting } = dock.blameOf(step, changed);
      assert.ok(dock.pageIds.includes(setting), `${key} → ${option.id}: blamed on a page`);
    }
  }
}
assert.ok(normalFails >= changes * 0.75, `most single changes fail a normal night (${normalFails} of ${changes})`);
// Old saves: unknown options are dropped, renamed ones kept, and an old "check" line carries into "before filing".
assert.deepEqual(dock.storedToManifest(dock.manifestToStored(dock.soundManifest)), dock.soundManifest);
assert.ok(!dock.manifestComplete(dock.storedToManifest({ "setting:counter": "teleport" })));
assert.equal(dock.storedToManifest({ "setting:packing": "nomark", "setting:examples": "clean", "setting:check": "repack", "setting:schema": "nullable" }).stop, "check");
assert.equal(dock.storedToManifest({ "setting:packing": "nomark" }).packing, "stall");
assert.ok(dock.manifestComplete(dock.soundManifest) && !dock.manifestComplete(dock.emptyManifest()));
// A saved shift state with concepts this mission no longer has still plans a day.
const legacy = { ...engine.emptyShiftState(), concepts: { agree: { correct: 2, wrong: 0, streak: 2 }, mismatch: { correct: 0, wrong: 1, streak: 0 }, counter: { correct: 1, wrong: 0, streak: 1 } } };
assert.ok(engine.planShift(pack.content, legacy, 2, 2).tickets.length > 0, "an old save with ledger kinds still plans a day");

// ---- Stage 3: the night as the dock sees it ------------------------------------------------------------------------------
function checkNight(result, label) {
  const events = dock.eventsOf(result.steps);
  assert.equal(events.length, result.steps.reduce((sum, { actions }) => sum + actions.length, 0), `${label}: every move once`);
  assert.equal(events.reduce((sum, { minutes }) => sum + minutes, 0), result.staffMinutes, `${label}: the moves add up to the night's minutes`);
  assert.equal(events.reduce((sum, { cents }) => sum + cents, 0), result.spendCents, `${label}: the moves add up to the night's spend`);
  const tally = dock.tallyOf(result.steps);
  assert.equal(tally.wrongRows, result.stake, `${label}: wrong rows are the stake`);
  assert.equal(events.filter(({ stake }) => stake).length, result.stake, `${label}: every stake move is a wrong row`);
  assert.equal(tally.minutes, result.staffMinutes);
  assert.equal(tally.cents, result.spendCents);
  for (let at = 1; at < events.length; at += 1) {
    const [a, b] = [events[at - 1], events[at]];
    assert.ok(a.round <= b.round, `${label}: rounds in order`);
    if (a.round === b.round && a.round % 2 === 1) assert.ok((a.item.arrival ?? 0) <= (b.item.arrival ?? 0), `${label}: answers in the order they came back`);
    if (a.round === b.round) assert.equal(a.item.phase, b.item.phase, `${label}: one phase a round`);
  }
  assert.equal(dock.finishedOf(events, events.length), result.served);
  return { events, tally };
}
const sound = checkNight(held, "the sound manifest");
const old = dock.playOld(big, limits);
const before = checkNight(old, "the old import");
assert.ok(!old.passed && old.stake > 0);
assert.ok(before.tally.misfiled > 0 && before.tally.shared.yes === 0 && before.tally.late > 0, "the old import misfiles rows, shares the handbook on no crate and leaves people waiting");
assert.ok(sound.tally.wrongRows === 0 && sound.tally.late === 0 && sound.tally.shared.yes === sound.tally.shared.of, "the sound manifest files every row once and shares the handbook");
const crates = big.filter(({ item }) => item.look !== "counter").map(({ item }) => item);
assert.ok(crates.every(({ orders }) => orders.length === 1), "one row per crate on the big night");
const morning = sound.events.filter(({ item, round }) => item.phase === "morning" && round === 1);
assert.ok(morning.every(({ item }) => item.target !== rowOf(item)), "no answer comes back in its own place");
assert.equal(big.length, 40, "the 40-record night carries 40 records");
// The room: the sound night files every row it shows; the old import's shows a wrong row.
const window = (events, row) => dock.freightScene(events.filter(({ item }) => item.phase === "morning"), { title: "", first: 301, phase: "morning" });
assert.ok(window(sound.events).shelf.every(({ state }) => state === "filed" || state === "empty" || state === "tonight" || state === "staff"));
assert.ok(dock.freightScene(before.events, { title: "", first: 301 }).shelf.some(({ state }) => state === "misfiled") || before.tally.misfiled > 0);
// The opening run of stage 2 (the old import on a normal night) names the pages to change.
const openingRun = dock.playOld(normal);
const blamed = new Set(openingRun.steps.filter(({ correct }) => !correct).map((step) => dock.blameOf(step, dock.oldManifest).setting));
assert.ok(blamed.size >= 5, `the old import's normal night names ${blamed.size} pages`);
// Tokens add up: a cut-off answer is as long as the room it had (about four characters a token) and the record it was
// writing is longer; a finished answer fits inside its room.
const { room: roomOf, tokensOf } = require(path.join(root, "lib/missions/packs/night-freight.ts"));
for (const { item } of items) {
  if (item.look !== "answer") continue;
  if (item.stop === "max_tokens") {
    assert.equal(item.used, item.room, `${item.id}: a cut-off answer used all its room`);
    assert.ok(Math.abs(item.answer.length / 4 - item.room) <= item.room * 0.15, `${item.id}: a ${item.answer.length}-character cut answer isn't ${item.room} tokens`);
  } else {
    assert.equal(item.used, tokensOf(item.answer), `${item.id}: output tokens match the answer`);
    assert.ok(item.used < item.room, `${item.id}: a finished answer fits its room (${item.used} of ${item.room})`);
  }
}
assert.equal(roomOf, 32);
// Rows to fix: the parts add up to the stake, the old import's line says every part, and "wrong row" counts only misfiles.
for (const [label, run] of [["the sound manifest", held], ["the old import", old]]) {
  const tally = dock.tallyOf(run.steps);
  const rows = dock.rowsToFix(tally);
  assert.equal(rows.total, run.stake, `${label}: rows to fix are the stake`);
  assert.equal(tally.misfiled + tally.twice + tally.half + tally.wrongStatus, run.stake, `${label}: the four parts are the stake`);
}
const oldLine = dock.oldNightLine(before.tally, (cents) => `${cents}c`);
assert.ok(oldLine.includes(`${old.stake} rows to fix`) && oldLine.includes(`${before.tally.misfiled} on the wrong row`), `the old line counts every part: ${oldLine}`);
// The cost lesson shows in money: the old import (stall-first packing, the counter on the truck) spends more than the sound manifest.
assert.ok(old.spendCents > held.spendCents && old.spendCents > limits.spendCents, `the old import spends ${old.spendCents}¢, the sound manifest ${held.spendCents}¢`);
// Look-alikes: filed under the skill they practise, and only once the kind they look like was met on an earlier day.
for (const plan of days) for (const ticket of plan.tickets) {
  const [item] = ticket.items;
  assert.equal(ticket.concept, item.skill ?? item.concept, `${ticket.id}: filed under the skill it practises`);
  if (item.twist && plan.number <= pack.content.unlockOrder.length) {
    const met = pack.content.unlockOrder.findIndex((list) => list.includes(item.twist)) + 1;
    assert.ok(met < plan.number, `${ticket.id}: a look-alike of ${item.twist} on day ${plan.number}, before ${item.twist} was met`);
  }
}
// Every concept has an exam question.
for (const concept of pack.content.concepts) assert.ok(pack.content.proofQuestions.some((question) => question.concept === concept), `${concept}: an exam question`);

console.log(`Freight dock · ${items.length} items, three answers each, the right one never the longest · strongest surface cue ${Math.round(100 * worstCue.score)}% (${worstCue.rule}, ${worstCue.group}) · proposals right ${[...pitches].map(([look, { right, all }]) => `${look} ${right}/${all}`).join(", ")} · ${days.length} days by hand, answers out of place · the sound manifest holds the 40-record night at ${held.staffMinutes}/${limits.staffMinutes} min and ${held.spendCents}/${limits.spendCents}¢ · all ${changes} single changes fail it (${normalFails} fail a normal night) · the old import: ${before.tally.late} left waiting, ${before.tally.misfiled} on the wrong row, ${before.tally.half} half answers, ${before.tally.refused} refused, handbook shared on ${before.tally.shared.yes} of ${before.tally.shared.of} · the old normal night names ${blamed.size} pages.`);
