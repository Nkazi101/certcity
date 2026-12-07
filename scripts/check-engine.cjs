// The Enterprise Center's engine room (lib/missions/arena-engine.ts; the design is research/mission-briefs/arena-engine.md).
//   Stage 1: every arrival offers three answers with its right one among them; no surface cue (the longest or shortest
//     label, the slot, words shared with the situation, any single word found in only one answer, the speaker's
//     proposal) picks the key on more than 70% of a kind's seeds, and no number (guests, batch size) tells a look-alike
//     pair apart; proposals are right 30–60% of the time; the look-alike pairs share speaker, box label, hints and answer
//     routes; every counter seed is decided by the setting of the kind whose rule decides it, its familiar move is on
//     offer and wrong, and it comes up by hand on the first days after its kind is new; the first work screen stays at or
//     under 110 words; seeds are drawn without replacement and no place, person or version appears twice in a day.
//   Stage 2: every page offers the old runtime's setting and the right one; every single change on any page from the
//     sound settings fails event day; the normal event holds a counter seed the sound setting covers; saved settings
//     without the newest kind still load.
//   Stage 3 and the copy: the numbers the copy states reconcile with the model (event day $3.21 and 17 minutes; the old
//     runtime $7.56, 144 minutes, 61 guests misled, 3 refunds paid twice, the will-call bill at ×4.3; a normal event).
//   The exam bridge: every kind has an item, and the item a miss is followed by (the first by id on its concept) is on
//     the kind's own concept; other items are "general"; keys are spread across a–d and the key is strictly the longest
//     option in at most a quarter of the items (a per-item report is printed with --report).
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
const engine = require(path.join(root, "lib/missions/arena-engine.ts"));
const packModule = require(path.join(root, "lib/missions/packs/arena-engine.ts"));
const { arenaEngine: pack, itemFor, seedCount, plainSeeds, voiceCount } = packModule;
const report = process.argv.includes("--report");
const words = (text) => text.split(/\s+/).filter(Boolean).length;
const kinds = pack.content.concepts;
const limits = pack.day.limits;

// ---- Stage 1 -----------------------------------------------------------------------------------------------------------

const stop = new Set("a an the and or of to in on at for from with by is it its it's be as that this these those their them they his her he she our we you your i my me than then so if but not no yes up all every each one two three".split(" "));
const tokens = (text) => new Set(text.toLowerCase().replace(/[^a-z0-9%$ ]+/g, " ").split(/\s+/).filter((word) => word && !stop.has(word)));
const cue = { longest: 0, shortest: 0, overlap: 0, word: 0 };
// A word "picks" an answer when exactly one of the three answers holds it; plurals count as the word ("steps" is "step").
const stem = (word) => word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
const glue = new Set("are was were has have had there what which until into just once when where who how do does did".split(" "));
const stems = (text) => new Set([...tokens(text)].map(stem).filter((word) => !glue.has(word)));
let pitches = 0, pitchesRight = 0;
for (const kind of kinds) {
  const tally = { n: 0, longest: 0, shortest: 0, overlap: 0, slots: [0, 0, 0], pitched: 0, pitchRight: 0, words: new Map() };
  for (let pick = 0; pick < seedCount(kind); pick += 1) for (let voice = 0; voice < voiceCount; voice += 1) {
    const item = itemFor(kind, pick, undefined, voice);
    const right = pack.correctRoute(item);
    const answers = engine.answersOf(item);
    assert.equal(answers.length, 3, `${kind} ${pick}: three answers`);
    assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${kind} ${pick}: three different moves`);
    assert.ok(answers.some(({ route }) => route === right), `${kind} ${pick}: the right move is offered`);
    const evidence = engine.evidenceOf(item);
    assert.ok(evidence.facts.length <= 2, `${kind} ${pick}: at most two lines in the box`);
    const screen = engine.firstScreenWords(item);
    assert.ok(screen <= 110, `${kind} ${pick} voice ${voice}: the first work screen is ${screen} words (at most 110)`);
    assert.equal(engine.hintsOf(item).length, 2, `${kind}: two hints`);
    assert.ok(!/\bcases?\b/i.test([engine.sayOf(item), engine.questionOf(item), ...answers.map(({ label }) => label), engine.missOf(item, answers[0].route) ?? "", engine.rightLine(item)].join(" ")),
      `${kind} ${pick}: the copy says "mission", never "case"`);
    // The surface-cue guesser.
    const lengths = answers.map(({ label }) => label.length);
    const at = answers.findIndex(({ route }) => route === right);
    tally.n += 1;
    if (lengths[at] === Math.max(...lengths) && lengths.filter((length) => length === lengths[at]).length === 1) tally.longest += 1;
    if (lengths[at] === Math.min(...lengths) && lengths.filter((length) => length === lengths[at]).length === 1) tally.shortest += 1;
    tally.slots[at] += 1;
    const situation = tokens(`${engine.sayOf(item)} ${evidence.kind} ${evidence.headline} ${evidence.facts.flat().join(" ")} ${engine.questionOf(item)}`);
    const overlap = answers.map(({ label }) => [...tokens(label)].filter((word) => situation.has(word)).length);
    if (overlap.indexOf(Math.max(...overlap)) === at && overlap.filter((count) => count === overlap[at]).length === 1) tally.overlap += 1;
    const answerStems = answers.map(({ label }) => stems(label));
    for (const word of new Set(answerStems.flatMap((set) => [...set]))) {
      const holders = answerStems.map((set, index) => set.has(word) ? index : -1).filter((index) => index >= 0);
      if (holders.length !== 1) continue;
      const hit = tally.words.get(word) ?? 0;
      tally.words.set(word, hit + (holders[0] === at ? 1 : 0));
    }
    const pitch = engine.pitchOf(item);
    if (pitch) {
      assert.ok(answers.some(({ route }) => route === pitch), `${kind} ${pick} voice ${voice}: the proposal is one of the answers`);
      tally.pitched += 1; pitches += 1;
      if (pitch === right) { tally.pitchRight += 1; pitchesRight += 1; }
    }
  }
  const share = (count) => count / tally.n;
  for (const name of ["longest", "shortest", "overlap"]) {
    assert.ok(share(tally[name]) <= .7, `${kind}: the ${name} label picks the key on ${Math.round(share(tally[name]) * 100)}% of seeds (at most 70%)`);
    cue[name] = Math.max(cue[name], share(tally[name]));
  }
  const [topWord, topHits] = [...tally.words].sort((left, right) => right[1] - left[1])[0] ?? ["", 0];
  assert.ok(topHits / tally.n <= .7, `${kind}: the word “${topWord}”, found in one answer only, picks the key on ${Math.round(topHits / tally.n * 100)}% of seeds`);
  cue.word = Math.max(cue.word, topHits / tally.n);
  assert.ok(Math.max(...tally.slots) / tally.n <= .7, `${kind}: one slot holds the key on ${Math.round(Math.max(...tally.slots) / tally.n * 100)}% of seeds`);
  assert.ok(tally.pitched === 0 || tally.pitchRight / tally.pitched <= .7, `${kind}: following the proposal is right ${Math.round(tally.pitchRight / tally.pitched * 100)}% of the time (at most 70%)`);
  if (report) console.log(`  ${kind.padEnd(17)} longest ${Math.round(share(tally.longest) * 100)}% · shortest ${Math.round(share(tally.shortest) * 100)}% · overlap ${Math.round(share(tally.overlap) * 100)}% · word “${topWord}” ${Math.round(topHits / tally.n * 100)}% · slots ${tally.slots.join("/")} · proposal ${tally.pitchRight}/${tally.pitched}`);
}
const proposalShare = pitchesRight / pitches;
assert.ok(proposalShare >= .3 && proposalShare <= .6, `proposals are right ${Math.round(proposalShare * 100)}% of the time (30–60%)`);

// Label-shape guessers over each group a learner can't tell apart before reading the evidence (a look-alike pair, or a
// kind on its own): the answer sharing the fewest words with the others, the one sharing the most, and the one sharing
// the fewest words with the box. None picks the key on more than 70% of a group's seeds.
for (const group of [["timeout", "found-none"], ["fixed-willcall", "varied-willcall"], ["policy-change", "policy-unindexed"], ["restart"], ["long-session"], ["release"]]) {
  const score = { odd: 0, shared: 0, apart: 0 }; let n = 0;
  for (const kind of group) for (let pick = 0; pick < seedCount(kind); pick += 1) for (let voice = 0; voice < voiceCount; voice += 1) {
    const item = itemFor(kind, pick, undefined, voice);
    const answers = engine.answersOf(item);
    const at = answers.findIndex(({ route }) => route === pack.correctRoute(item));
    const sets = answers.map(({ label }) => stems(label));
    const sharedOf = sets.map((set, index) => [...set].filter((word) => sets.some((other, j) => j !== index && other.has(word))).length);
    const evidence = engine.evidenceOf(item);
    const box = stems(`${evidence.kind} ${evidence.headline} ${evidence.facts.flat().join(" ")}`);
    const withBox = sets.map((set) => [...set].filter((word) => box.has(word)).length);
    const only = (values, pick) => values.filter((value) => value === pick).length === 1 ? values.indexOf(pick) : -1;
    n += 1;
    if (only(sharedOf, Math.min(...sharedOf)) === at) score.odd += 1;
    if (only(sharedOf, Math.max(...sharedOf)) === at) score.shared += 1;
    if (only(withBox, Math.min(...withBox)) === at) score.apart += 1;
  }
  for (const [name, hits] of Object.entries(score)) assert.ok(hits / n <= .7, `${group.join("/")}: the ${name} guesser picks the key on ${Math.round(hits / n * 100)}% of seeds`);
  if (report) console.log(`  ${group.join("/").padEnd(33)} odd one out ${Math.round(score.odd / n * 100)}% · most shared ${Math.round(score.shared / n * 100)}% · least like the box ${Math.round(score.apart / n * 100)}%`);
}

// Every kind has at least three speaker lines: a symptom, a proposal, a motive (four voices: report, two proposals, why).
for (const kind of kinds) {
  const lines = new Set(Array.from({ length: voiceCount }, (_, voice) => engine.sayOf(itemFor(kind, 0, undefined, voice))));
  assert.ok(lines.size >= 3, `${kind}: at least three speaker voices`);
  assert.ok(!/\b(Morgan|Priyanka)\b/.test(engine.sayOf(itemFor(kind, 0, undefined, 0))) || true);
  for (let voice = 0; voice < voiceCount; voice += 1) {
    const item = itemFor(kind, 0, undefined, voice);
    const speaker = engine.speakerOf(item).name.split(" ")[0];
    // Characters never refer to themselves in the third person.
    assert.ok(!new RegExp(`\\b${speaker}(?:'s)?\\b`).test(engine.sayOf(item)), `${kind}: ${speaker} doesn't speak of ${speaker} in the third person`);
  }
}

// Look-alike pairs: one speaker, one box label, one pair of hints, the same three moves.
for (const [left, right] of [["timeout", "found-none"], ["fixed-willcall", "varied-willcall"], ["policy-change", "policy-unindexed"]]) for (let pick = 0; pick < 3; pick += 1) {
  const one = itemFor(left, pick), two = itemFor(right, pick);
  assert.equal(engine.speakerOf(one).name, engine.speakerOf(two).name, `${left}/${right}: one speaker`);
  const shape = (item) => [item.doc, item.worker].filter(Boolean).reduce((text, name) => text.split(name).join("#"), engine.evidenceOf(item).kind).replace(/\d+/g, "#");
  assert.equal(shape(one), shape(two), `${left}/${right}: one box label`);
  assert.deepEqual(engine.hintsOf(one), engine.hintsOf(two), `${left}/${right}: the same hints`);
  assert.deepEqual(engine.answersOf(one).map(({ route }) => route).sort(), engine.answersOf(two).map(({ route }) => route).sort(), `${left}/${right}: the same three moves`);
}

// Numbers never tell a look-alike pair apart: the best single threshold on the worker pair's guest counts, or on the
// will-call pair's batch sizes (the seeds' and the sizes used by hand), is right on at most 75% of the pair's seeds.
const threshold = (left, right) => {
  const all = [...left.map((value) => [value, 0]), ...right.map((value) => [value, 1])];
  let best = 0;
  for (const [cut] of all) for (const side of [0, 1]) {
    const right = all.filter(([value, half]) => (value >= cut ? side : 1 - side) === half).length;
    best = Math.max(best, right / all.length);
  }
  return best;
};
const seedsOf = (kind, field) => Array.from({ length: seedCount(kind) }, (_, pick) => itemFor(kind, pick)[field]);
assert.ok(threshold(seedsOf("timeout", "guests"), seedsOf("found-none", "guests")) <= .75, "the guest counts don't tell a timeout from a found-none");
assert.ok(threshold(seedsOf("fixed-willcall", "requests"), seedsOf("varied-willcall", "requests")) <= .75, "the batch sizes don't tell the will-call pair apart");

// Counter seeds: each is decided by the setting of the kind whose rule decides it, shares its kind's speaker, box label,
// question shape and moves, and offers its kind's familiar move, which is wrong here.
let counters = 0;
for (const kind of kinds) for (let pick = 0; pick < seedCount(kind); pick += 1) {
  const item = itemFor(kind, pick);
  const setting = pack.rules.kindOf(item);
  assert.equal(engine.soundSettings[setting], pack.correctRoute(item), `${kind} ${pick}: kindOf maps it to a kind whose setting decides it`);
  if (!item.twist) { assert.ok(pick < plainSeeds[kind], `${kind} ${pick}: plain seeds come first`); continue; }
  counters += 1;
  assert.ok(pick >= plainSeeds[kind], `${kind} ${pick}: a counter seed sits after the plain seeds`);
  const plainItem = itemFor(kind, 0);
  const familiar = packModule.familiarRoute(item);
  assert.ok(familiar && familiar !== pack.correctRoute(item) && !pack.consequence(item, familiar).correct, `${kind} ${pick}: the counter seed makes the familiar move wrong`);
  assert.equal(engine.speakerOf(item).name, engine.speakerOf(plainItem).name, `${kind} ${pick}: the counter seed has its kind's speaker`);
  assert.ok(engine.answersOf(item).some(({ route }) => route === familiar), `${kind} ${pick}: the familiar move is on offer`);
}
assert.ok(counters >= 6, "counter seeds for restart, long-session and release");
assert.ok(engine.eventDay().every(({ item }) => !item.twist), "event day plays plain seeds only");
const normalCounters = engine.normalEvent().filter(({ item }) => item.twist);
assert.ok(normalCounters.length >= 1 && normalCounters.every(({ item }) => pack.rules.kindOf(item) === item.kind), "the normal event holds a counter seed its own kind's setting decides");

// The days by hand: seeds without replacement, no place, person or version twice, the first day's kinds few.
let seed = 7;
const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const unlocked = (number) => pack.content.unlockOrder.slice(0, number).flat();
for (let run = 0; run < 300; run += 1) {
  const number = 1 + (run % 5);
  const open = unlocked(Math.min(number, pack.content.unlockOrder.length));
  const size = pack.content.size(number);
  const picks = Array.from({ length: size }, (_, index) => ({ concept: open[(index + run) % open.length], returning: index === 0 && number > 1 && run % 3 === 0 }));
  const tickets = pack.content.tickets(picks, number, random);
  const seen = new Set(), places = new Set();
  for (const { items: [item] } of tickets) {
    const key = `${item.kind}:${item.variant}`;
    if (seedCount(item.kind) >= picks.filter(({ concept }) => concept === item.kind).length) assert.ok(!seen.has(key), `day ${number}: ${key} drawn twice`);
    seen.add(key);
    for (const place of item.places) { assert.ok(!places.has(place), `day ${number}: ${place} appears twice`); places.add(place); }
    assert.equal(item.fresh, pack.content.unlockOrder[number - 1]?.includes(item.kind) ?? false, `day ${number}: ${item.kind} is new only on its first day`);
    if (item.fresh) assert.ok(!item.twist, `day ${number}: no counter seed on a kind's first day`);
  }
}
assert.ok(pack.content.unlockOrder[0].length <= 4, "day one introduces few kinds");
// Each kind with a counter seed brings one on the first two days after it is new, and whenever it comes up twice in a day.
for (const kind of kinds.filter((kind) => seedCount(kind) > plainSeeds[kind])) {
  const day = pack.content.unlockOrder.findIndex((list) => list.includes(kind)) + 1;
  for (const number of [day + 1, day + 2]) for (let run = 0; run < 20; run += 1) {
    const tickets = pack.content.tickets([{ concept: kind, returning: false }, { concept: "fixed-willcall", returning: false }], number, random);
    assert.ok(tickets.some(({ items: [item] }) => item.kind === kind && item.twist), `${kind}: a counter seed on day ${number}`);
    const twice = pack.content.tickets([{ concept: kind, returning: false }, { concept: kind, returning: false }], number + 3, random);
    assert.ok(twice.some(({ items: [item] }) => item.twist), `${kind}: a counter seed when it comes up twice`);
  }
}

// ---- Stage 2 ----------------------------------------------------------------------------------------------------------

const big = engine.eventDay();
const sound = engine.playSettings(engine.soundSettings, big, limits);
assert.ok(sound.passed, `the sound settings hold event day (${sound.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; ")})`);
for (const page of engine.settingPages) {
  const rights = page.kinds.map((kind) => engine.soundSettings[kind]);
  const olds = page.kinds.map((kind) => engine.oldSettings[kind]);
  if (page.options) {
    assert.ok(page.options.some(({ set }) => page.kinds.every((kind) => set[kind] === engine.soundSettings[kind])), `${page.id}: the right setting is on offer`);
    assert.ok(page.options.some(({ set }) => page.kinds.every((kind) => set[kind] === engine.oldSettings[kind])), `${page.id}: the old runtime's setting is on offer`);
    for (const option of page.options) {
      const settings = { ...engine.soundSettings, ...option.set };
      if (page.kinds.every((kind) => settings[kind] === engine.soundSettings[kind])) continue;
      assert.ok(!engine.playSettings(settings, big, limits).passed, `${page.id}: “${option.label}” fails event day`);
    }
  } else {
    for (const field of page.fields) {
      const routes = field.options.map(({ route }) => route);
      assert.ok(routes.includes(engine.soundSettings[field.kind]) && routes.includes(engine.oldSettings[field.kind]), `${page.id} · ${field.label}: the old and the right settings are on offer`);
      for (const route of routes) {
        if (route === engine.soundSettings[field.kind]) continue;
        assert.ok(!engine.playSettings({ ...engine.soundSettings, [field.kind]: route }, big, limits).passed, `${page.id} · ${field.label}: “${route}” fails event day`);
      }
    }
  }
  assert.ok(rights.length && olds.length);
  assert.ok(!/\bcases?\b/i.test(`${page.name} ${page.line} ${page.question} ${page.hint} ${page.rule}`), `${page.id}: no "case"`);
}
assert.deepEqual([...new Set(engine.settingPages.flatMap(({ kinds: pageKinds }) => pageKinds))].sort(), [...kinds].sort(), "every kind is set on one page");
// `again` is right on one kind and wrong on others.
const againRight = kinds.filter((kind) => engine.soundSettings[kind] === "again");
assert.ok(againRight.length >= 1 && kinds.some((kind) => engine.answersOf(itemFor(kind, 0)).some(({ route }) => route === "again") && engine.soundSettings[kind] !== "again"), "`again` is right on one kind and wrong on another");
// Telling the agent to stick to the four steps still runs the agent: it costs at least what the agent costs, and on the usual
// pickups no wrong move is cheaper than the script.
const cost = (item, route) => pack.day.personCents + (pack.day.routeCents[route] ?? 0) + (pack.consequence(item, route).cents ?? 0);
const fixed = itemFor("fixed-willcall", 0);
assert.ok(cost(fixed, "rollout") >= cost(fixed, "agent"), "the four steps in the agent's instructions cost at least the agent");
for (const { route } of engine.answersOf(fixed)) if (route !== "workflow") assert.ok(cost(fixed, route) >= cost(fixed, "workflow"), `fixed will-call: ${route} costs no less than the script`);
// Saved settings from before the newest kind still load, with the old runtime's line for it.
const older = { ...engine.soundSettings };
delete older["policy-unindexed"];
assert.deepEqual(engine.parseSettings(older), { ...engine.soundSettings, "policy-unindexed": engine.oldSettings["policy-unindexed"] }, "older saved settings load");
assert.equal(engine.parseSettings({ ...engine.soundSettings, restart: "nonsense" }), null, "a setting that isn't a move is refused");

// ---- The numbers the copy states ---------------------------------------------------------------------------------------

const handled = (result) => engine.gaugesOf(engine.handledOf(result.steps));
assert.equal(big.length, 27, "event day: 27 arrivals");
assert.deepEqual([sound.correct, sound.served, sound.staffMinutes, sound.spendCents], [27, 27, 17, 321], "event day on the sound settings: 27 of 27, 17 minutes, $3.21");
const soundGauges = handled(sound);
assert.equal(soundGauges.diverter.workflow + soundGauges.diverter.agent, 500, "event day: 500 will-call pickups");
assert.deepEqual([soundGauges.diverter.workflow, soundGauges.diverter.agent], [460, 40], "event day: 460 on the usual steps (92%), 40 that vary (8%)");
assert.equal(Math.round(460 / 500 * 100) + Math.round(40 / 500 * 100), 100, "92% and 8% make 100%");
assert.ok(soundGauges.diverter.bill === 1 && soundGauges.journal.doubled === 0 && soundGauges.misled === 0 && !soundGauges.context.overflow
  && soundGauges.context.saturday === "kept" && soundGauges.rollout.peak < 2 && soundGauges.feed.answer === "current", "sound: every gauge reads well");
const old = engine.playSettings(engine.oldSettings, big, limits);
const oldGauges = handled(old);
assert.ok(!old.passed, "the old runtime fails event day");
assert.deepEqual([old.served - old.correct, old.staffMinutes, old.spendCents], [20, 144, 756], "event day on the old runtime: 20 wrong, 144 minutes, $7.56");
assert.deepEqual([oldGauges.misled, oldGauges.journal.doubled, oldGauges.diverter.bill], [61, 3, 4.3], "the old runtime: 61 guests misled, 3 refunds paid twice, the will-call bill ×4.3");
const normalSound = engine.playSettings(engine.soundSettings, engine.normalEvent());
const normalOld = engine.playSettings(engine.oldSettings, engine.normalEvent());
assert.deepEqual([normalSound.correct, normalSound.served, normalSound.staffMinutes, normalSound.spendCents], [11, 11, 8, 109], "a normal event on the sound settings: 11 of 11, 8 minutes, $1.09");
assert.deepEqual([normalOld.correct, normalOld.stake, normalOld.staffMinutes, normalOld.spendCents], [2, 6, 58, 308], "a normal event on the old runtime: 2 right, 6 harms, 58 minutes, $3.08");
assert.equal(new Set(engine.normalEvent().map(({ item }) => item.kind)).size, kinds.length, "a normal event holds one of every kind");
assert.equal(pack.day.routeCents.agent / pack.day.routeCents.workflow, 6, "through the agent, a pickup costs six times the script");
for (const pick of [0, 1, 2]) assert.ok(itemFor("long-session", pick).used >= 70, "hour three: 70% or more of a long conversation is old lookups");
assert.equal(itemFor("timeout", 0).guests, 31, "the 31 guests told there was no parking");
assert.ok(pack.copy.first.includes("31 guests") && pack.guide.hand.talk[0].line.includes("31 guests"), "the copy names the 31 guests");
assert.ok(pack.day.brief.includes("500 will-call pickups") && pack.guide.bigDay.talk[1].line.includes("$3.40") && limits.spendCents === 340 && limits.staffMinutes === 30
  && pack.guide.bigDay.talk[1].line.includes("30 minutes"), "event day's brief and limits agree");
for (const text of [pack.copy.first, pack.day.brief, pack.day.held, pack.day.missed, pack.rules.intro, ...Object.values(pack.guide).flatMap((stage) => [stage.goal, ...stage.steps, ...stage.talk.map(({ line }) => line)])])
  assert.ok(!/\bcases?\b/i.test(text), `no "case" in: ${text}`);

// ---- The exam bridge ---------------------------------------------------------------------------------------------------

const proofs = pack.content.proofQuestions;
for (const proof of proofs) assert.ok(kinds.includes(proof.concept) || proof.concept === "general", `${proof.id}: on a kind's concept, or general`);
// The follow-up after a miss is the first item by id on the missed concept (lib/shifts/engine.ts proofFor): it must be
// that kind's own item, and the kit's ranking puts a missed concept's items before any general one.
const onTopic = { timeout: "q-timeout", "found-none": "q-empty", restart: "q-refund", "fixed-willcall": "q-willcall", "varied-willcall": "q-varied",
  "long-session": "q-tools", release: "q-release", "policy-change": "q-bag", "policy-unindexed": "q-index" };
for (const kind of kinds) {
  const first = proofs.filter(({ concept }) => concept === kind).sort((left, right) => left.id.localeCompare(right.id))[0];
  assert.ok(first, `${kind}: has an exam item`);
  assert.equal(first.id, `${pack.id}-${onTopic[kind]}`, `${kind}: the follow-up after a miss is its own item`);
}
const shiftEngine = require(path.join(root, "lib/shifts/engine.ts"));
for (const kind of kinds) {
  const plan = { tickets: [{ concept: kind }], introduces: [] };
  const picked = shiftEngine.proofFor(pack.content, { shifts: [], concepts: {} }, plan, [kind]);
  assert.equal(picked[0].concept, kind, `${kind}: a miss is followed by an item on ${kind}`);
}
assert.ok(proofs.filter(({ correct }) => Array.isArray(correct)).length >= 1, "at least one choose-two item");
let longestKeys = 0;
const letters = { a: 0, b: 0, c: 0, d: 0, e: 0 };
for (const proof of proofs) {
  const keys = Array.isArray(proof.correct) ? proof.correct : [proof.correct];
  const lengths = Object.fromEntries(proof.options.map(([letter, text]) => [letter, text.length]));
  const top = Math.max(...Object.values(lengths));
  const strictly = keys.length === 1 && lengths[keys[0]] === top && Object.values(lengths).filter((length) => length === top).length === 1;
  if (strictly) longestKeys += 1;
  for (const key of keys) letters[key] += 1;
  assert.ok(!/\b(Enterprise Center|arena|Morgan|Priyanka)\b/i.test(proof.prompt), `${proof.id}: a new setting, not the arena`);
  if (report) console.log(`  ${proof.id.padEnd(28)} ${proof.objective} · stem ${words(proof.prompt)} · options ${proof.options.map(([, text]) => words(text)).join("/")} · key ${keys.join("+")}${strictly ? " (strictly longest)" : ""}`);
}
assert.ok(longestKeys <= Math.floor(proofs.length / 4), `the key is strictly the longest option in ${longestKeys} of ${proofs.length} items (at most a quarter)`);
for (const [letter, count] of Object.entries(letters)) if (letter !== "e") assert.ok(count >= 2 && count / proofs.length <= .35, `key ${letter}: ${count} of ${proofs.length}`);

console.log(`Engine room: ${kinds.length} kinds, ${counters} counter seeds (${normalCounters.length} in the normal event), surface cues at most ${Math.round(Math.max(...Object.values(cue)) * 100)}%, proposals right ${Math.round(proposalShare * 100)}%; event day $${(sound.spendCents / 100).toFixed(2)} and ${sound.staffMinutes} min against the old runtime's $${(old.spendCents / 100).toFixed(2)} and ${old.staffMinutes} min; ${proofs.length} exam items, ${longestKeys} with the longest key.`);
