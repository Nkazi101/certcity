// Jefferson Market Hall's merchant's scales (lib/missions/market-scales.ts, research/mission-briefs/market-scales.md):
//   stage 1: every item has three answers, exactly one right, each with its own result; no surface cue (longest or shortest
//            label, words shared with the speaker or the box, position, or doing what the speaker proposes) finds the right
//            answer on more than 70% of a kind's items; for each model route exactly one model meets every limit, for each
//            CI variant exactly one answer stops the faulty build and all pass build 52, for each test-file item exactly one
//            candidate drops the faulty build below 100%;
//   the bill: March on the sound card holds under $180 with at least $10 of headroom, build 53 bills over $500, the brief's
//            figures reconcile, and every single change to the sound card fails March;
//   card days deal only what the card decides (vendor review, the build-53 CI item, the tool-heavy audit);
//   the replaced system is build 53's card; exam items are long enough, balanced and spread.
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
const scales = require(path.join(root, "lib/missions/market-scales.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const packFile = require(path.join(root, "lib/missions/packs/market-scales.ts"));
const { marketScales: pack, weightFor, weigh, soundRequest, lanes, breaks, ciPasses, fieldOrder, scoreTray, trayFor, buildOfFile } = packFile;

const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;
const dollars = (cents) => Math.round(cents / 100);

// ---- Prices the brief quotes -------------------------------------------------------------------------------------------
assert.equal(weigh(soundRequest).price.toFixed(4), "0.0036", "a cached review costs what build 52's did");
assert.equal(weigh(packFile.build53Request).price.toFixed(4), "0.0149", "build 53's review costs $0.0149");
assert.equal(weigh(soundRequest).p95.toFixed(2), "1.42", "Sonnet's warm-path p95 is 1.42 s");

// ---- Stage 1 -----------------------------------------------------------------------------------------------------------
// Sixty picks per kind: every voice cycle (6, 5, 4 and 3 long) comes round evenly.
const picks = 60;
const stop = new Set("a an the in to of it its it's and or for on with is are be at by that this his her my our i i'd i'll i'm from as so not no each any all".split(" "));
const cueTokens = (text) => text.toLowerCase().replace(/[“”‘’"'`(),.:;?!/*~@$<>=+·≥≤→-]/g, " ").split(/\s+/).filter((word) => word && !stop.has(word));
const overlap = (a, b) => { const seen = new Set(cueTokens(b)); return cueTokens(a).filter((word) => seen.has(word)).length; };
const best = (values) => { const top = Math.max(...values); return values.flatMap((value, index) => value === top ? [index] : []); };
const evidenceText = (item) => { const box = scales.evidenceOf(item); return [box.kind, box.headline, ...box.lines.flat()].join(" "); };
const cueRules = {
  "longest label": (card) => best(card.answers.map(({ label }) => label.length)),
  "shortest label": (card) => best(card.answers.map(({ label }) => -label.length)),
  "longest label and detail": (card) => best(card.answers.map(({ label, detail }) => label.length + detail.length)),
  "most words shared with the speaker": (card) => best(card.answers.map((a) => overlap(`${a.label} ${a.detail}`, card.line))),
  "fewest words shared with the speaker": (card) => best(card.answers.map((a) => -overlap(`${a.label} ${a.detail}`, card.line))),
  "most words shared with the box": (card) => best(card.answers.map((a) => overlap(`${a.label} ${a.detail}`, card.evidence))),
  "fewest words shared with the box": (card) => best(card.answers.map((a) => -overlap(`${a.label} ${a.detail}`, card.evidence))),
  "the proposal is offered": (card) => card.answers.flatMap(({ route }, index) => route === card.proposal ? [index] : []),
  "never the proposal": (card) => card.proposal ? card.answers.flatMap(({ route }, index) => route === card.proposal ? [] : [index]) : [0, 1, 2],
  "first answer": () => [0], "middle answer": () => [1], "last answer": () => [2],
};
// Learned cues: a feature the learner can see before reading anything properly (who speaks, a word in their line, a box
// field, a word in an answer) mapped to the answer it most often goes with in the group. The guesser is allowed to have
// learned that mapping from every item, so it is an upper bound on what pattern-matching earns.
const routeIndex = (card, route) => card.answers.findIndex((answer) => answer.route === route);
function learned(set, features) {
  // features(card) → list of [feature, chosen answer index list given a learned route]
  let top = { score: 0, feature: "" };
  const all = new Set(set.flatMap((card) => features(card)));
  for (const feature of all) {
    const having = set.filter((card) => features(card).includes(feature));
    if (having.length < 2) continue;
    const counts = new Map();
    // The guesser picks an answer it can see: its label (a place for parts, a model, a file, a field), not the route.
    for (const card of having) counts.set(card.seen, (counts.get(card.seen) ?? 0) + 1);
    const majority = [...counts.entries()].sort((x, y) => y[1] - x[1])[0][0];
    const score = set.reduce((sum, card) => sum + (features(card).includes(feature) ? (card.seen === majority ? 1 : 0) : 1 / 3), 0) / set.length;
    if (score > top.score) top = { score, feature };
  }
  return top;
}
const contentWords = (text) => [...new Set(cueTokens(text).filter((word) => word.length >= 4 && !/^\d/.test(word)))];
const learnedRules = {
  "who speaks": (card) => [card.from],
  "a word in the speaker's line": (card) => contentWords(card.line),
  "a box field": (card) => card.fields,
  "a box field's value": (card) => card.fieldValues,
};
// A word that marks the key among the answers: "the answer whose label has this word".
function answerWord(set) {
  let top = { score: 0, feature: "" };
  const words = new Set(set.flatMap((card) => card.answers.flatMap(({ label, detail }) => contentWords(`${label} ${detail}`))));
  for (const word of words) {
    const score = set.reduce((sum, card) => {
      const chosen = card.answers.flatMap(({ label, detail }, index) => contentWords(`${label} ${detail}`).includes(word) ? [index] : []);
      return sum + (chosen.length ? chosen.includes(card.slot) ? 1 / chosen.length : 0 : 1 / 3);
    }, 0) / set.length;
    if (score > top.score) top = { score, feature: word };
  }
  return top;
}
// The critique's composite rules over every request part: size, then "Changes", then "Already on the pan".
const numberIn = (text) => Number((text.match(/[\d,]+/) ?? ["0"])[0].replace(/,/g, ""));
const partRules = {
  "big or summary-sized → shelf, else Changes never → sack, else pan": (card) => {
    const [[, size], [field, value]] = card.box.lines;
    const n = numberIn(size);
    if (n >= 5000 || n === 250) return [routeIndex(card, "shelf")];
    return field === "Changes" && /never/.test(value) ? [routeIndex(card, "sack")] : [routeIndex(card, "pan")];
  },
  "Changes never → sack, varies → pan, already on the pan → shelf": (card) => {
    const [, [field, value]] = card.box.lines;
    if (field === "Changes") return /never/.test(value) ? [routeIndex(card, "sack")] : [routeIndex(card, "pan")];
    if (field === "Already on the pan") return [routeIndex(card, "shelf")];
    return [routeIndex(card, "pan")];
  },
};

const byKind = new Map();
const push = (map, key, card) => { if (!map.has(key)) map.set(key, []); map.get(key).push(card); };
const allParts = [];
const boxWords = [];
let items = 0;
for (const kind of pack.content.concepts) {
  const slots = new Set();
  for (let pick = 0; pick < picks; pick += 1) {
    const item = weightFor(kind, pick);
    items += 1;
    const right = pack.correctRoute(item);
    const answers = scales.answersFor(item);
    assert.equal(answers.length, 3, `${kind} v${pick}: three answers`);
    assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${kind} v${pick}: three different answers`);
    assert.equal(answers.filter(({ route }) => route === right).length, 1, `${kind} v${pick}: the right answer is offered once`);
    const texts = new Set();
    for (const answer of answers) {
      assert.ok(answer.label && answer.detail, `${kind} v${pick}: every answer has a label and a detail`);
      const outcome = pack.consequence(item, answer.route);
      assert.equal(outcome.correct, answer.route === right, `${kind} v${pick} → ${answer.route}: judged ${answer.route === right ? "right" : "wrong"}`);
      assert.ok(outcome.text.length < 220, `${kind} v${pick} → ${answer.route}: result under 220 characters (${outcome.text.length}): ${outcome.text}`);
      assert.ok(!/\bcases?\b/i.test(outcome.text), `${kind} → ${answer.route}: says "case"`);
      texts.add(outcome.text);
      if (answer.route !== right) {
        const note = scales.missOf(item, answer.route);
        assert.ok(note, `${kind} v${pick} → ${answer.route}: a miss note`);
        // Notes are spoken by the item's own speaker: never about themselves in the third person.
        const speaker = item.from === "inez" ? /\bInez\b/ : /\bCal\b/;
        assert.ok(!speaker.test(note), `${kind} v${pick}: the miss note names its own speaker: ${note}`);
      }
    }
    const rule = scales.ruleOf(item.kind, item);
    assert.ok(rule, `${kind}: a rule after a right move`);
    assert.ok(!(item.from === "inez" ? /\bInez\b/ : /\bCal\b/).test(rule), `${kind} v${pick}: the rule names its own speaker`);
    assert.equal(texts.size, 3, `${kind} v${pick}: each answer has its own result`);
    assert.equal(scales.hintsOf(item).length, 2, `${kind}: two hints`);
    for (const hint of scales.hintsOf(item)) {
      const key = answers.find(({ route }) => route === right);
      assert.ok(!hint.toLowerCase().includes(key.label.toLowerCase()), `${kind}: a hint names the right answer`);
    }
    // The box shows facts, never the faulty build's rule.
    const box = scales.evidenceOf(item);
    assert.ok(box.lines.length <= 2, `${kind} v${pick}: at most two facts in the box`);
    assert.ok(!/Its mistake|files every blank|any waiver on file counts/.test(evidenceText(item)), `${kind} v${pick}: the box states the faulty build's rule`);
    const slot = answers.findIndex(({ route }) => route === right);
    slots.add(slot);
    const card = { answers, slot, right, seen: answers[slot].label, line: item.line, from: item.from, box, evidence: evidenceText(item), proposal: scales.proposalOf(item),
      fields: box.lines.map(([field]) => field), fieldValues: box.lines.map(([field, value]) => `${field}: ${value.replace(/\b(V-\d+|W-\d+|\d[\d,]*)\b/g, "#")}`) };
    push(byKind, kind, card);
    if (item.part) allParts.push(card);
    if (pick < 6) boxWords.push([kind, pick, words(evidenceText(item))]);
    for (const papers of box.papers) assert.ok(!/\bcases?\b/i.test(papers.text), `${kind}: a paper says "case"`);
  }
  assert.ok(slots.size >= 2, `${kind}: the right answer sits in at least two places`);
}
// Proposals: right on 30 to 60% of those made overall; every kind proposes at least one right and one wrong move. Every
// kind has a counter-variant (an item where the familiar fix is wrong) and at least three voices.
{
  let made = 0, right = 0;
  const perKind = [];
  for (const kind of pack.content.concepts) {
    let kindMade = 0, kindRight = 0, counters = 0;
    const voices = new Set();
    const speakers = new Set();
    for (let pick = 0; pick < picks; pick += 1) {
      const item = weightFor(kind, pick);
      if (packFile.isCounter(item)) counters += 1;
      voices.add(item.line.replace(/\b(V-\d+|W-\d+|[Bb]uild \d+|\d[\d,]*)\b/g, "#"));
      speakers.add(item.from);
      const proposal = scales.proposalOf(item);
      if (!proposal) continue;
      kindMade += 1;
      if (proposal === pack.correctRoute(item)) kindRight += 1;
    }
    made += kindMade; right += kindRight;
    assert.ok(kindRight >= 1 && kindMade - kindRight >= 1, `${kind}: proposals ${kindRight} right of ${kindMade}`);
    assert.ok(counters >= 1, `${kind}: no counter-variant`);
    assert.ok(voices.size >= 3, `${kind}: only ${voices.size} voices`);
    assert.equal(speakers.size, 2, `${kind}: one speaker only`);
    perKind.push(`${kind} ${kindRight}/${kindMade}`);
  }
  assert.ok(right / made >= .3 && right / made <= .6, `proposals right on ${right} of ${made}`);
  console.log(`Proposals · ${made} items propose a move, ${right} of them the right one (${perKind.join(", ")}).`);
}
let worst = { score: 0 };
const note = (score, group, rule) => { assert.ok(score <= .7, `${group}: "${rule}" finds the right answer on ${Math.round(100 * score)}% of items`); if (score > worst.score) worst = { score, group, rule }; };
for (const [group, set] of byKind) {
  for (const [rule, pickOf] of Object.entries(cueRules)) {
    note(set.reduce((sum, card) => { const chosen = pickOf(card); return sum + (chosen.includes(card.slot) ? 1 / chosen.length : 0); }, 0) / set.length, group, rule);
  }
  for (const [rule, features] of Object.entries(learnedRules)) { const top = learned(set, features); note(top.score, group, `${rule} (${top.feature})`); }
  const word = answerWord(set);
  note(word.score, group, `the answer with “${word.feature}”`);
}
for (const [rule, pickOf] of Object.entries(partRules)) note(allParts.reduce((sum, card) => sum + (pickOf(card).includes(card.slot) ? 1 : 0), 0) / allParts.length, "request parts", rule);
for (const [rule, features] of Object.entries(learnedRules)) { const top = learned(allParts, features); note(top.score, "request parts", `${rule} (${top.feature})`); }
for (const [kind, , count] of boxWords) assert.ok(count <= 40, `${kind}: the box is over 40 words (${count})`);

// Each model route: exactly one model inside every limit, and it is the key.
for (const [at, lane] of lanes.entries()) {
  const inside = Object.keys(lane.runs).filter((id) => { const broke = breaks(lane, id); return !broke.accuracy && !broke.price && !broke.p95; });
  assert.deepEqual(inside, [lane.order.fits], `${lane.name}: exactly one model meets every limit, and it's the key`);
  const ruled = Object.keys(lane.runs).filter((id) => id !== lane.order.fits);
  for (const id of ruled) assert.ok(Object.values(breaks(lane, id)).some(Boolean), `${lane.name}: ${id} breaks a limit`);
  void at;
}
// Each CI variant: all three answers pass build 52; exactly one stops the faulty build, and it's the key.
for (const build of ["build 53", "build 57"]) {
  const order = fieldOrder[build];
  for (const answer of ["fits", "close", "broad"]) assert.ok(ciPasses(order[answer], "build 52"), `${build}: ${order[answer]} passes build 52`);
  const stopping = ["fits", "close", "broad"].filter((answer) => !ciPasses(order[answer], build));
  assert.deepEqual(stopping, ["fits"], `${build}: exactly one answer stops it`);
  assert.ok(ciPasses("latency", build) && ciPasses("bill", build), `${build}: CI as shipped and the bill check both pass it`);
}
// Each test-file item: exactly one candidate drops the faulty build below 100%.
// Counters included: build 43's expired waivers and the trays that already hold a wrongly stamped file.
for (const kind of ["signed", "draft"]) for (let pick = 0; pick < picks; pick += 1) {
  const item = weightFor(kind, pick);
  const build = buildOfFile(item);
  const scoreOf = (route) => scoreTray(trayFor(item, route), packFile.buildsFor(item)).scores.find(({ name }) => name === build).score;
  assert.equal(scoreOf("shelf"), 1, `${kind} v${pick}: the starting tray passes ${build}`);
  const catching = ["fits", "close", "broad"].filter((route) => scoreOf(route) < 1);
  assert.deepEqual(catching, ["fits"], `${kind} v${pick}: exactly one candidate catches ${build}`);
}

// ---- Card days deal only what the card decides -------------------------------------------------------------------------
const normal = scales.normalMorning();
const march = scales.marchVolume();
for (const { item } of [...normal, ...march]) {
  if (item.kind === "fit") assert.equal(item.lane, 0, "card days deal only vendor review's model");
  if (item.kind === "cache-field") assert.equal(item.build, "build 53", "card days deal only the build-53 CI item");
  if (item.kind === "lifecycle") assert.equal(item.run, 0, "card days deal only the tool-heavy audit");
  assert.ok(item.card, "card-day items are marked");
}
assert.equal(march.length, 30, "March has thirty lines");
assert.equal(normal.length, 12, "the normal morning has twelve lines");

// ---- The card: sound holds, build 53 fails, every single change fails ----------------------------------------------------
const limits = pack.day.limits;
const sound = scales.soundRecipe;
assert.ok(scales.recipeComplete(sound), "the sound card is complete");
for (const { item } of [...normal, ...march]) assert.equal(scales.routeFromRecipe(item, sound), pack.correctRoute(item), `the sound card sends ${item.name} right`);
const held = scales.playRecipe(sound, march, limits, "big");
assert.ok(held.passed, `the sound card holds March: ${held.goals.filter((goal) => !goal.passed).map(({ label }) => label).join("; ")}`);
assert.ok(held.spendCents <= limits.spendCents - 1000, `the sound card keeps $10 of headroom (${dollars(held.spendCents)})`);
const morning = scales.playRecipe(sound, normal);
assert.equal(morning.correct, morning.served, "the sound card gets the normal morning right");
// The bills in the brief (section 8), to the dollar.
const bill = (change) => dollars(scales.recipeBill({ ...sound, ...change }, "big"));
const expected = [[{}, 165], [scales.build53Recipe, 629], [{ model: "claude-opus-5-5" }, 331], [{ model: "claude-haiku-5-5" }, 9], [{ sack: "automatic" }, 676],
  [{ sack: "context-inside" }, 676], [{ pan: "transcript" }, 678], [{ pan: "summary" }, 161], [{ pan: "folder" }, 948]];
for (const [change, dollarsExpected] of expected) assert.ok(Math.abs(bill(change) - dollarsExpected) <= 1, `${JSON.stringify(change)} bills $${bill(change)}, the brief says $${dollarsExpected}`);
assert.equal((scales.recipeBill(sound, "normal") / 100).toFixed(2), "5.51", "the sound normal morning bills $5.51");
assert.equal((scales.recipeBill(scales.build53Recipe, "normal") / 100).toFixed(2), "20.97", "build 53's normal morning bills $20.97");
const old = scales.playRecipe(scales.build53Recipe, march, limits, "big");
assert.ok(!old.passed && old.spendCents > 50000, `build 53 fails March and bills over $500 ($${dollars(old.spendCents)})`);
// The replaced system the kit uses is build 53's card.
for (const { item } of [...normal, ...march]) assert.equal(pack.replacedRoute(item), scales.routeFromRecipe(item, scales.build53Recipe), `build 53's card and the replaced system agree on ${item.name}`);
let changes = 0;
for (const slot of scales.slots) for (const option of slot.options) {
  if (option.id === sound[slot.id]) continue;
  changes += 1;
  const day = scales.playRecipe({ ...sound, [slot.id]: option.id }, march, limits, "big");
  assert.ok(!day.passed, `${slot.id} → ${option.id} still holds March`);
  const wrong = day.steps.filter(({ correct }) => !correct);
  assert.ok(wrong.length > 0, `${slot.id} → ${option.id} fails March on a line, not only the bill`);
  for (const step of wrong) assert.equal(scales.settingAtFault(step, { ...sound, [slot.id]: option.id }).setting, slot.id, `${slot.id} → ${option.id}: the blame names the line that changed`);
}
// A saved card from before the conversion still reads: its unchanged lines keep their picks.
const oldCard = scales.parseRecipe(JSON.stringify({ model: "claude-sonnet-5-5", sack: "no-breakpoint", pan: "records", tray: "blanks", gauge: "output" }));
assert.deepEqual(oldCard, { sack: null, pan: "records", model: "claude-sonnet-5-5", tray: null, gauge: null, long: null }, "an old card keeps its valid lines");
// The guesses before March: the bill is the closest limit on the sound card, and the three shares differ.
const shares = { spend: held.spendCents / limits.spendCents, p95: weigh(soundRequest).p95 / 2, staff: held.staffMinutes / limits.staffMinutes };
assert.ok(shares.spend > shares.staff && shares.staff > shares.p95, `the sound card comes closest to the bill (${JSON.stringify(shares)})`);

// ---- Exam items -------------------------------------------------------------------------------------------------------
const questions = pack.content.proofQuestions;
const keyCounts = { a: 0, b: 0, c: 0, d: 0, e: 0 };
let keyTotal = 0;
for (const question of questions) {
  assert.ok(words(question.prompt) >= 55, `${question.id}: stem under 55 words (${words(question.prompt)})`);
  assert.ok(!/\b(Inez|Cal|Jefferson|scales?|sack)\b/.test(question.prompt + question.options.map(([, text]) => text).join(" ")), `${question.id}: names the mission`);
  const keys = Array.isArray(question.correct) ? question.correct : [question.correct];
  for (const key of keys) { keyCounts[key] += 1; keyTotal += 1; }
  const lengths = question.options.map(([, text]) => text.length);
  assert.ok(Math.max(...lengths) / Math.min(...lengths) <= 1.5, `${question.id}: option lengths uneven`);
  const keyLongest = Math.max(...question.options.filter(([key]) => keys.includes(key)).map(([, text]) => text.length));
  const otherLongest = Math.max(...question.options.filter(([key]) => !keys.includes(key)).map(([, text]) => text.length));
  assert.ok(keyLongest <= otherLongest, `${question.id}: the key is strictly the longest option`);
}
for (const [key, count] of Object.entries(keyCounts)) assert.ok(count / keyTotal <= .35, `key ${key} is right on ${count} of ${keyTotal}`);
// New domains: no exam item reuses the mission's numbers or its own nouns, so recall of the mission can't stand in for
// the rule. Every concept has a question; each day-1 concept has two, so day 1's three questions stay on day 1's work.
const missionNumbers = /(4,70[04]|3,800|5,600|\bW-\d|\bV-\d|\b[Bb]uild \d\d|\b600\b|160,000|0\.0036|0\.0149|\$5\.51|\$180\b|\b[Ff]ile 1\d\b)/;
const missionWords = /\b(vendors?|waivers?|rubric|rulebook|transcripts?|folders?|permits?|stamp(ed|s)?|unsigned|market|disposition|clerk|tray|scales?|sack|pan|shelf)\b/i;
for (const question of questions) {
  const text = `${question.prompt} ${question.options.map(([, option, why]) => `${option} ${why}`).join(" ")} ${question.explanation}`;
  assert.ok(!missionNumbers.test(text), `${question.id}: reuses a mission number (${text.match(missionNumbers)?.[0]})`);
  assert.ok(!missionWords.test(text), `${question.id}: reuses a mission noun (${text.match(missionWords)?.[0]})`);
  assert.ok(!/\bcases?\b/i.test(text), `${question.id}: says "case"`);
}
const perConcept = new Map(pack.content.concepts.map((concept) => [concept, 0]));
for (const question of questions) perConcept.set(question.concept, (perConcept.get(question.concept) ?? 0) + 1);
for (const [concept, count] of perConcept) assert.ok(count >= (pack.content.unlockOrder[0].includes(concept) ? 2 : 1), `${concept}: ${count} exam questions`);

// ---- The brief's numbers reconcile ---------------------------------------------------------------------------------------
// Cal's minutes: two for each model, test-file, CI or audit line on the day (routeMinutes), nothing for the request parts.
const fitsLines = march.filter(({ item }) => pack.correctRoute(item) === "fits").length;
assert.equal(held.staffMinutes, 2 * fitsLines, `Cal's March minutes are two per model, test-file, CI or audit line (${held.staffMinutes} vs ${fitsLines} lines)`);
assert.ok(held.staffMinutes <= limits.staffMinutes, "the sound card keeps Cal inside his minutes");
// Card days name the files the card's lines are about: file 15 (signed waiver) and file 19 (unsigned draft).
for (const { item } of [...normal, ...march]) {
  if (item.kind !== "signed" && item.kind !== "draft") continue;
  const text = pack.consequence(item, "fits").text;
  assert.match(text, item.kind === "signed" ? /\b15\b/ : /\b19\b/, `card-day ${item.kind} result names its file: ${text}`);
}

console.log(`Scales · ${items} items by hand, three answers each, every one judged with its own result · strongest surface cue ${Math.round(100 * worst.score)}% (${worst.rule}, ${worst.group}) · March on the sound card $${(held.spendCents / 100).toFixed(2)} of $${limits.spendCents / 100}, ${held.staffMinutes}/${limits.staffMinutes} min; build 53 $${(old.spendCents / 100).toFixed(2)} · ${changes} single changes to the card all fail March, each blamed on its own line · ${questions.length} exam items.`);
console.log(`Box words (kind, pick, words): ${boxWords.map(([kind, pick, count]) => `${kind}#${pick} ${count}`).join(", ")}`);
