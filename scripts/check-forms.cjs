// Central Library's drafting table (lib/missions/catalog-forms.ts; the pack is lib/missions/packs/catalog-forms.ts).
// By hand: every seed offers three answers, each a different pack route with the right one once, worded two ways across
// seeds and moving between places; the first work screen stays near 110 words; no simple cue over what is on screen
// (longest, shortest, a position, shared words, the headline's first word, an evidence line's first word, a suggestion in
// someone's line) picks right on more than 70% of seeds, overall or within any kind or look; suggestions are right on
// 30-60% of the seeds that carry one; no three-word phrase of the screen repeats the right answer, and a right suggestion
// shares at most one word stem with it; numbers agree everywhere they're said, each miss's "Cleanup" included. Every kind
// has a seed whose facts change its usual answer, served by hand only, and only once the deciding kind has been met. The spec: the sound spec amounts to the pack's sound
// rules and holds the three-desk day; last quarter's fails it; every single change fails it, and each wrong piece names
// the setting that caused it with that setting's own result text; saves round-trip, and older saves still open the day.
// The exam items: keys spread, the key strictly longest on at most a quarter, every kind asked about.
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
const forms = require(path.join(root, "lib/missions/catalog-forms.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { catalogForms: pack, seedFor, seedCount, plainCount, isCounter, pitchOf, pagesOf, decidingKind, lessonKind } = require(path.join(root, "lib/missions/packs/catalog-forms.ts"));
const engine = require(path.join(root, "lib/shifts/engine.ts"));
const routeIds = new Set(pack.routes.map(({ id }) => id));
const kinds = pack.content.concepts;
const words = (text) => String(text ?? "").split(/\s+/).filter(Boolean).length;
const size = ({ label, detail }) => label.length + detail.length;
const placeNames = { resource: "Glass case", tool: "Service window", prompt: "Template rack" };

const day = forms.threeDesks();
const morning = forms.normalMorning();
const seeds = kinds.flatMap((kind) => Array.from({ length: seedCount(kind) }, (_, index) => seedFor(kind, index)));
const played = [...day, ...morning].map(({ item }) => item);

// ---- By hand ---------------------------------------------------------------------------------------------------------
let longest = 0;
const samples = {};
for (const item of [...seeds, ...played]) {
  const at = `${item.kind}#${item.variant}${item.twist ? ` (${item.twist})` : ""}`;
  const answers = forms.answersOf(item);
  const right = pack.correctRoute(item);
  assert.equal(answers.length, 3, `${at}: three answers`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${at}: each answer a different route`);
  assert.ok(answers.every(({ route }) => routeIds.has(route)), `${at}: answers are pack routes`);
  assert.equal(answers.filter(({ route }) => route === right).length, 1, `${at}: the right answer is on offer once`);
  const evidence = forms.evidenceOf(item);
  assert.ok(evidence.lines.length <= 2, `${at}: at most two facts`);
  const catalog = item.kind === "policy" || item.kind === "search" || item.kind === "template";
  const count = words(forms.sayOf(item)) + words(evidence.kind) + words(evidence.headline) + evidence.lines.reduce((sum, [field, value]) => sum + words(field) + words(value), 0)
    + words(forms.questionOf(item)) + answers.reduce((sum, { label, detail, route }) => sum + words(label) + words(detail) + (catalog ? words(placeNames[route]) : 0), 0)
    + (item.kind === "policy" && !item.twist ? 3 : 0);
  longest = Math.max(longest, count);
  assert.ok(count <= 110, `${at}: ${count} words on the first work screen`);
  if (!samples[item.kind] && !item.twist) samples[item.kind] = { count, box: words(evidence.kind) + words(evidence.headline) + evidence.lines.reduce((sum, [f, v]) => sum + words(f) + words(v), 0) };
  assert.equal(forms.hintsOf(item).length, 2, `${at}: two hints`);
  assert.ok(forms.ruleOf(item.kind, item) && forms.clueOf[item.kind] && forms.practise[item.kind], `${at}: a rule, a clue and a practise line`);
  for (const { route } of answers) {
    const outcome = pack.consequence(item, route);
    assert.equal(outcome.correct, route === right, `${at} → ${route}: right exactly when it's the right route`);
    if (route !== right) assert.ok(forms.missOf(item, route), `${at} → ${route}: a miss note about this item`);
    assert.ok(outcome.text.length < 220, `${at} → ${route}: result text too long`);
    const screen = outcome.correct ? words(outcome.text) + words(forms.ruleOf(item.kind, item)) : words(outcome.text) + words(forms.missOf(item, route) ?? "");
    assert.ok(screen <= 80, `${at} → ${route}: the result screen is ${screen} words`);
    if (!outcome.correct) {
      assert.ok(outcome.text.endsWith(`Cleanup: ${outcome.minutes} min.`), `${at} → ${route}: the result doesn't state its cleanup (${outcome.minutes} min)`);
      assert.ok(/Right move: .+\.$/.test(forms.missOf(item, route)), `${at} → ${route}: the miss note doesn't end on the right move`);
      if (pitchOf(item) && pitchOf(item).route === route) assert.ok(/didn't fit here/.test(forms.missOf(item, route)), `${at} → ${route}: the followed suggestion isn't named`);
    }
  }
  // No third-person self-reference: Reese doesn't name herself, Ben doesn't name himself.
  const speaker = forms.speakerOf(item).name.split(" ")[0];
  assert.ok(!new RegExp(`\\b${speaker}\\b`).test(forms.sayOf(item)), `${at}: ${speaker} names herself or himself`);
}

// The word-match check: no three-word phrase of the screen (the line, the headline, the facts) repeats the right answer.
const tokens = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
const grams = (text) => { const list = tokens(text); return new Set(list.slice(2).map((_, at) => list.slice(at, at + 3).join(" "))); };
for (const item of seeds) {
  const evidence = forms.evidenceOf(item);
  // Names (the collection, the helper, the district, the title, the skill) are allowed on both.
  const names = [item.collection, item.worker, item.district, item.title, item.skill, item.reader].filter(Boolean);
  const unnamed = (text) => names.reduce((out, name) => out.split(name).join(" · "), String(text));
  const screen = grams(unnamed([forms.sayOf(item), evidence.headline, ...evidence.lines.flat()].join(" . ")));
  const answer = forms.answersOf(item).find(({ route }) => route === pack.correctRoute(item));
  const shared = [...grams(unnamed(`${answer.label} . ${answer.detail}`))].filter((gram) => screen.has(gram) && !/checklist md|collection review/.test(gram));
  assert.deepEqual(shared, [], `${item.kind}#${item.variant}: the screen repeats the right answer (${shared.join("; ")})`);
}

// Per kind: two wordings of the right answer, and it moves between places.
for (const kind of kinds) {
  const mine = seeds.filter((item) => item.kind === kind);
  const right = mine.map((item) => forms.answersOf(item).find(({ route }) => route === pack.correctRoute(item)));
  assert.ok(new Set(right.map(({ label }) => label)).size >= 2, `${kind}: the right answer is worded one way only`);
  const places = mine.map((item) => forms.answersOf(item).findIndex(({ route }) => route === pack.correctRoute(item)));
  assert.ok(new Set(places).size >= 2, `${kind}: the right answer never moves`);
}
// Per kind and per look: no length or position cue picks right on more than 70% (groups of three or more).
const cueOf = {
  longest: (answers) => answers.reduce((best, answer, at) => size(answer) > size(answers[best]) ? at : best, 0),
  shortest: (answers) => answers.reduce((best, answer, at) => size(answer) < size(answers[best]) ? at : best, 0),
  "not-longest-or-shortest": (answers) => [0, 1, 2].find((at) => at !== cueOf.longest(answers) && at !== cueOf.shortest(answers)) ?? 0,
  first: () => 0, middle: () => 1, last: () => 2,
};
const groups = [...kinds.map((kind) => [`kind ${kind}`, seeds.filter((item) => item.kind === kind)]),
  ...["found", "report", "catalog", "procedure", "update", "rule"].map((look) => [`look ${look}`, seeds.filter((item) => forms.lookOf(item) === look)])];
let worstGroup = 0;
for (const [name, list] of groups) {
  if (list.length < 3) continue;
  for (const [cue, guess] of Object.entries(cueOf)) {
    const right = list.filter((item) => { const answers = forms.answersOf(item); return answers[guess(answers)].route === pack.correctRoute(item); }).length;
    worstGroup = Math.max(worstGroup, right / list.length);
    assert.ok(right / list.length <= .7, `${name}: "${cue}" picks right on ${right} of ${list.length}`);
  }
}
// The right answer is the longest on about a third of all seeds, never on most.
const longestShare = seeds.filter((item) => { const answers = forms.answersOf(item); return answers[cueOf.longest(answers)].route === pack.correctRoute(item); }).length / seeds.length;
assert.ok(longestShare >= .2 && longestShare <= .45, `the right answer is the longest on ${Math.round(longestShare * 100)}% of seeds`);
// An evidence line's first word (or first two), learned per look: no field predicts the route above 70% on the catalog.
for (const look of ["catalog"]) {
  const list = seeds.filter((item) => forms.lookOf(item) === look);
  for (const [field, read] of [["line 1", (e) => e.lines[0][1]], ["line 2", (e) => e.lines[1][1]]]) for (const width of [1, 2]) {
    const byKey = new Map();
    for (const item of list) {
      const key = tokens(read(forms.evidenceOf(item))).slice(0, width).join(" ");
      byKey.set(key, [...(byKey.get(key) ?? []), pack.correctRoute(item)]);
    }
    const hit = [...byKey.values()].filter((routes) => routes.length >= 2).reduce((sum, routes) => sum + Math.max(...[...new Set(routes)].map((r) => routes.filter((x) => x === r).length)), 0);
    const seen = [...byKey.values()].filter((routes) => routes.length >= 2).reduce((sum, routes) => sum + routes.length, 0);
    assert.ok(!seen || hit / seen <= .7, `${look}: ${field}'s first ${width} word(s) pick right on ${hit} of ${seen}`);
  }
  for (const item of list) for (const [field] of forms.evidenceOf(item).lines) assert.ok(!/who uses/i.test(field), `${look}: an evidence line names who uses it`);
}
// A right suggestion gives a reason, not the answer's words: at most one shared word stem.
const stems = (text) => new Set(String(text).toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter((word) => word.length >= 4 && !stop4.has(word)).map((word) => word.slice(0, 5)));
const stop4 = new Set("that this with from what when they them their have will into only each just said back next were been your about".split(" "));
for (const item of seeds) {
  const pitch = pitchOf(item);
  if (!pitch || pitch.route !== pack.correctRoute(item)) continue;
  const answer = forms.answersOf(item).find(({ route }) => route === pitch.route);
  const names = [item.collection, item.worker, item.district, item.title, item.skill, item.reader, item.subject].filter(Boolean);
  const said = names.reduce((out, name) => out.split(name).join(" "), forms.sayOf(item));
  const shared = [...stems(`${answer.label} ${answer.detail}`)].filter((stem) => stems(said).has(stem));
  assert.ok(shared.length <= 1, `${item.kind}#${item.variant}: the right suggestion repeats the answer (${shared.join(", ")})`);
}

// Seeds whose facts change the usual answer: by hand only, decided by another kind's rule, the usual answer on offer.
const countered = new Set();
for (const item of seeds.filter((seed) => seed.twist)) {
  assert.ok(isCounter(item), `${item.kind}#${item.variant}: a twist that doesn't change the answer`);
  assert.ok(item.variant >= plainCount(item.kind), `${item.kind}#${item.variant}: twisted seeds come after the plain ones`);
  assert.notEqual(decidingKind(item), item.kind);
  const usual = pack.correctRoute(seedFor(item.kind, 0));
  assert.ok(forms.answersOf(item).some(({ route }) => route === usual), `${item.kind}#${item.variant}: the usual answer is on offer, and wrong`);
  countered.add(item.kind);
}
const uncountered = kinds.filter((kind) => !countered.has(kind));
assert.deepEqual(uncountered, [], `kinds with no seed that changes the answer: ${uncountered.join(", ")}`);
for (const item of played) assert.ok(!item.twist, `${item.id}: played days use plain seeds only`);
// A twist is served only once the kind it is taught under was met on an earlier day.
for (let number = 1; number <= 8; number += 1) for (const seed of [number, 100 + number, 200 + number]) {
  const plan = engine.planShift(pack.content, engine.emptyShiftState(), number, seed);
  const before = new Set(pack.content.unlockOrder.slice(0, number - 1).flat());
  for (const ticket of plan.tickets) for (const item of ticket.items) if (item.twist) assert.ok(before.has(lessonKind(item)), `day ${number}: ${item.twist} served before ${lessonKind(item)} was met`);
}

// Surface cues over every by-hand seed.
const cues = {
  longest: (answers) => answers.reduce((best, answer, at) => size(answer) > size(answers[best]) ? at : best, 0),
  shortest: (answers) => answers.reduce((best, answer, at) => size(answer) < size(answers[best]) ? at : best, 0),
  compound: (answers) => answers.reduce((best, answer, at) => (answer.label.match(/,|;| and | plus | then /g) ?? []).length > (answers[best].label.match(/,|;| and | plus | then /g) ?? []).length ? at : best, 0),
  first: () => 0, middle: () => 1, last: () => 2,
};
const scores = {};
for (const [name, guess] of Object.entries(cues)) {
  const right = seeds.filter((item) => { const answers = forms.answersOf(item); return answers[guess(answers)].route === pack.correctRoute(item); }).length;
  scores[name] = right / seeds.length;
  assert.ok(scores[name] <= .7, `surface cue "${name}" picks right on ${right} of ${seeds.length}`);
}
const stop = new Set("about after again their there these those which while would could should every other being where what with from into this that have will your them they then than only each just".split(" "));
const content = (text) => new Set(String(text).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((word) => word.length >= 5 && !stop.has(word)));
const overlapRight = seeds.filter((item) => {
  const evidence = forms.evidenceOf(item);
  const screen = content([forms.sayOf(item), forms.questionOf(item), evidence.headline, ...evidence.lines.flat()].join(" "));
  const answers = forms.answersOf(item);
  const counts = answers.map(({ label, detail }) => [...content(`${label} ${detail}`)].filter((word) => screen.has(word)).length);
  const top = Math.max(...counts);
  const at = answers.findIndex(({ route }) => route === pack.correctRoute(item));
  return top > 0 && counts[at] === top && counts.filter((score) => score === top).length === 1;
}).length;
scores.overlap = overlapRight / seeds.length;
assert.ok(scores.overlap <= .5, `the right answer alone shares the most words with the screen on ${overlapRight} of ${seeds.length}`);
// The headline's first word, learned: within each first word met on three or more seeds, always pick the route most often right.
const byWord = new Map();
for (const item of seeds) {
  const word = tokens(forms.evidenceOf(item).headline)[0];
  byWord.set(word, [...(byWord.get(word) ?? []), pack.correctRoute(item)]);
}
let headlineRight = 0, headlineSeen = 0;
for (const [, list] of byWord) {
  if (list.length < 3) continue;
  const counts = list.reduce((map, route) => map.set(route, (map.get(route) ?? 0) + 1), new Map());
  headlineRight += Math.max(...counts.values());
  headlineSeen += list.length;
}
scores.headline = headlineRight / headlineSeen;
assert.ok(scores.headline <= .7, `the headline's first word picks right on ${headlineRight} of ${headlineSeen}`);
// A proposal in someone's line, followed blindly: right on 30-60% overall and for each voice.
const pitched = seeds.filter((item) => pitchOf(item));
const followed = pitched.filter((item) => pitchOf(item).route === pack.correctRoute(item)).length;
scores.proposal = followed / pitched.length;
assert.ok(scores.proposal >= .3 && scores.proposal <= .6, `following the proposal is right on ${followed} of ${pitched.length}`);
for (const by of ["self", "other", "team"]) {
  const made = pitched.filter((item) => pitchOf(item).by === by);
  const right = made.filter((item) => pitchOf(item).route === pack.correctRoute(item)).length;
  assert.ok(made.length >= 4 && right / made.length >= .25 && right / made.length <= .7, `${by} proposals right on ${right} of ${made.length}`);
  for (const item of made) assert.ok(forms.answersOf(item).some(({ route }) => route === pitchOf(item).route), `${item.kind}#${item.variant}: the proposal isn't on offer`);
}
scores.kind = seeds.filter((item) => pack.correctRoute(item) === pack.correctRoute(seedFor(item.kind, 0))).length / seeds.length;

// Numbers agree: pages are tokens / 700 wherever a log is sized, and the day's counts match what Reese says about it.
for (const item of seeds.filter((seed) => seed.logTokens)) {
  const pages = pagesOf(item.logTokens);
  const text = forms.answersOf(item).find(({ route }) => route === "text");
  if (text) assert.ok(text.detail.includes(`${pages} pages`), `${item.kind}#${item.variant}: the log answer says ${text.detail}, not ${pages} pages`);
  assert.ok(forms.evidenceOf(item).papers[0].text.includes(`about ${pages} pages`), `${item.kind}#${item.variant}: More details sizes the log differently`);
}
const bigItems = day.map(({ item }) => item);
const helpers = bigItems.filter((item) => item.worker).length;
const districts = new Set(bigItems.filter((item) => item.district).map(({ district }) => district)).size;
const letters = bigItems.filter((item) => item.kind === "template").length;
const reviewCount = bigItems.filter((item) => item.kind === "procedure" || item.kind === "update" || item.kind === "standing").length;
const later = bigItems.filter((item) => item.kind === "update").length;
const numberWord = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];
for (const text of [pack.day.brief, pack.guide.bigDay.talk[0].line]) {
  assert.ok(text.includes(`${numberWord[helpers]} helpers`) && text.includes(`${numberWord[districts]} districts`) && text.includes(`${numberWord[letters]} letters`) && text.includes(`${numberWord[reviewCount]} reviews`),
    `the day is said to have other numbers than ${helpers} helpers, ${districts} districts, ${letters} letters, ${reviewCount} reviews: ${text}`);
}
assert.equal(later, 3, "three reviews after the checklist change");
assert.ok(pack.guide.bigDay.talk[1].line.includes(`${pack.day.limits.staffMinutes} minutes`) && pack.guide.bigDay.talk[1].line.includes(`$${(pack.day.limits.spendCents / 100).toFixed(2)}`), "the limits Reese names");
assert.ok(pack.copy.first.includes("twenty pages") && pagesOf(14200) === 20, "“twenty pages” is REG-9's 14,200 tokens");

// ---- The spec --------------------------------------------------------------------------------------------------------
for (const item of [...seeds, ...played]) {
  assert.equal(forms.routeFromSpec(item, forms.soundSpec), pack.correctRoute(item), `${item.kind}#${item.variant}: the sound spec decides it right`);
  assert.equal(forms.routeFromSpec(item, forms.oldSpec), pack.replacedRoute(item), `${item.kind}#${item.variant}: last quarter's setup decides it as the pack's replaced route`);
}
assert.deepEqual(forms.kindRules(forms.soundSpec), kit.soundRules(pack), "the sound spec amounts to the pack's sound rules");
assert.deepEqual(forms.kindRules(forms.oldSpec), kit.replacedRules(pack), "the old spec amounts to the pack's replaced rules");

const limits = pack.day.limits;
const held = forms.playSpec(forms.soundSpec)(day, limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
const heldScene = forms.formsScene(forms.shapedOfSteps(held.steps), forms.soundSpec);
assert.ok(heldScene.tokens <= heldScene.budget && heldScene.draft.every(({ state }) => state !== "wrong"));
const old = forms.playSpec(forms.oldSpec)(day, limits);
assert.ok(!old.passed && old.stake > 0, "last quarter's setup fails");
const oldScene = forms.formsScene(forms.shapedOfSteps(old.steps), forms.oldSpec);
assert.ok(oldScene.tokens > oldScene.budget, "last quarter's logs overflow the packet");
const normal = forms.playSpec(forms.soundSpec)(morning);
assert.equal(normal.correct, normal.served, "the sound spec gets the normal morning right");
const oldMorning = forms.playSpec(forms.oldSpec)(morning);
const eastside = { ...forms.soundSpec, district: "eastside" };
assert.equal(forms.playSpec(eastside)(morning).correct, morning.length, "the Eastside-only form passes the normal morning");
const eastDay = forms.playSpec(eastside)(day, limits);
assert.ok(!eastDay.passed && eastDay.served - eastDay.correct >= 4, "and fails the three desks");

// Every single change to the sound spec fails the three-desk day, and each wrong piece names that setting, with its text.
let changes = 0;
for (const { id, options } of forms.specParts) for (const { id: option } of options) {
  if (option === forms.soundSpec[id]) continue;
  changes += 1;
  const spec = { ...forms.soundSpec, [id]: option };
  const result = forms.playSpec(spec)(day, limits);
  assert.ok(!result.passed, `${id} → ${option} still holds the three-desk day`);
  for (const step of result.steps.filter(({ correct }) => !correct)) {
    const item = step.actions[0].item;
    const cause = forms.specCause(item, spec);
    assert.ok(cause, `${id} → ${option}: ${item.kind} went wrong with no cause`);
    assert.equal(cause.setting, forms.pageOfPart(id), `${id} → ${option}: ${item.kind} blames ${cause.setting}`);
    assert.equal(step.actions[0].text, cause.text ?? pack.consequence(item, step.actions[0].route).text, `${id} → ${option}: ${item.kind}'s result text`);
    if (id === "invocation") assert.ok(!/copied/.test(step.actions[0].text), "a manual-only Skill isn't blamed on copied steps");
    if (id === "description") assert.ok(!/types \//.test(step.actions[0].text), "a vague description isn't blamed on the slash command");
  }
}
assert.equal(changes, forms.specParts.reduce((sum, { options }) => sum + options.length - 1, 0));
// Pages: one setting each (the form two), opening on last quarter's, the right option not always first, short enough.
const firstRight = [];
for (const page of forms.specPages) {
  const options = page.parts.flatMap((part) => forms.partOptions[part]);
  const count = words(page.line) + words(page.question) + options.reduce((sum, { label, detail }) => sum + words(label) + words(detail), 0);
  assert.ok(count <= (page.parts.length > 1 ? 120 : 110), `${page.id}: ${count} words on the page`);
  for (const part of page.parts) firstRight.push(forms.partOptions[part][0].id === forms.soundSpec[part]);
}
assert.ok(firstRight.filter(Boolean).length <= 2, "the right option leads most pages");
// A procedure or update left to staff, or kept in SKILL.md, doesn't light the template rack.
const review = seedFor("procedure", 0);
assert.ok(!forms.formsScene([{ item: review, route: "prompt", correct: false }]).windows.prompt.lit, "a manual-only Skill lit the template rack");
assert.ok(forms.formsScene([{ item: seedFor("template", 0), route: "prompt", correct: true }]).windows.prompt.lit, "a letter as a template lights the rack");

// Saves: a spec survives the round trip; unknown options and retired parts are dropped or mapped; an older spec still opens.
assert.deepEqual(forms.rulesToSpec(forms.specToRules(forms.soundSpec)), forms.soundSpec);
assert.ok(forms.specSaved(forms.specToRules(forms.oldSpec)));
assert.ok(!forms.specSaved({ "spec:packet": "cited" }));
assert.equal(forms.rulesToSpec({ "spec:packet": "telegram" }).packet, undefined, "unknown options are dropped");
const earlier = { "spec:packet": "answer", "spec:coverage": "none", "spec:policy": "resource", "spec:search": "tool", "spec:toolName": "search_holdings", "spec:schemaType": "object",
  "spec:fields": "district-query", "spec:district": "any", "spec:description": "when", "spec:body": "pointer", "spec:invocation": "model" };
const migrated = forms.rulesToSpec(earlier);
assert.ok(forms.specComplete(migrated) && migrated.packet === "summary" && migrated.coverage === "boolean" && migrated.notice === forms.oldSpec.notice && !("toolName" in migrated),
  "a spec saved before this version opens with retired options mapped and staff letters on last quarter's line");

// ---- The exam items --------------------------------------------------------------------------------------------------
const questions = pack.content.proofQuestions;
const strictlyLongest = questions.filter(({ options, correct }) => {
  const keys = [].concat(correct);
  const keyLength = Math.min(...options.filter(([key]) => keys.includes(key)).map(([, text]) => text.length));
  return options.every(([key, text]) => keys.includes(key) || text.length < keyLength);
}).length;
assert.ok(strictlyLongest / questions.length <= .25, `the key is strictly longest on ${strictlyLongest} of ${questions.length}`);
const keyCount = { a: 0, b: 0, c: 0, d: 0, e: 0 };
for (const { correct } of questions) for (const key of [].concat(correct)) keyCount[key] += 1;
assert.ok(["a", "b", "c", "d"].every((key) => keyCount[key] >= 2), `keys spread ${JSON.stringify(keyCount)}`);
const multi = questions.filter(({ correct }) => Array.isArray(correct)).length;
assert.ok(multi >= 1 && multi <= 2, "one or two choose-two items");
for (const kind of kinds) assert.ok(questions.some(({ concept }) => concept === kind), `no exam item on ${kind}`);
// Exam items transfer: no stem uses the mission's own names, collections, districts or numbers.
const missionWords = new Set();
for (const item of seeds) for (const value of [item.worker, item.collection, item.district, item.title, item.accession, item.skill, item.reader]) if (value) missionWords.add(value);
for (const word of ["library", "librarian", "catalog", "Reese", "Ben", "collection-review", "checklist.md", "accession", "Eastside", "Northgate", "Rivermouth", "Old Town", "14,200", "6,100", "8,000", "503 and"]) missionWords.add(word);
// Whole words only ("Ben" is not in "benefits").
const usesWord = (prompt, word) => new RegExp(`(^|[^a-z0-9])${word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`).test(prompt.toLowerCase());
const borrowed = questions.filter(({ prompt }) => [...missionWords].some((word) => usesWord(prompt, word)));
assert.ok(borrowed.length <= 1, `exam stems that reuse the mission's names or numbers: ${borrowed.map(({ id, prompt }) => `${id} (${[...missionWords].filter((word) => usesWord(prompt, word)).join(", ")})`).join("; ")}`);
// The key isn't the option that alone shares the most content words with the stem on more than ~40% of items.
const stemOverlap = questions.filter(({ prompt, options, correct }) => {
  const stem = content(prompt);
  const counts = options.map(([, text]) => [...content(text)].filter((word) => stem.has(word)).length);
  const top = Math.max(...counts);
  const keys = [].concat(correct);
  const leaders = options.filter((_, at) => counts[at] === top).map(([key]) => key);
  return top > 0 && leaders.length <= keys.length && leaders.every((key) => keys.includes(key));
}).length;
assert.ok(stemOverlap / questions.length <= .4, `the key alone shares the most words with the stem on ${stemOverlap} of ${questions.length}`);
assert.equal(pack.content.proofPerDay, 3);

console.log(`Per kind and look: the worst length or position cue picks right on ${Math.round(worstGroup * 100)}% · right answer longest on ${Math.round(longestShare * 100)}% · exam stem-overlap cue ${stemOverlap}/${questions.length}`);
console.log(`Surface cues (share right, all ${seeds.length} seeds): ${Object.entries(scores).map(([name, share]) => `${name} ${Math.round(share * 100)}%`).join(", ")}`);
console.log(`First work screen at most ${longest} words; samples ${Object.entries(samples).map(([kind, { count, box }]) => `${kind} ${count} (box ${box})`).join(", ")}`);
console.log(`Drafting table · the sound spec holds the three desks (${held.served} pieces, ${held.staffMinutes}/${limits.staffMinutes} min, ${held.spendCents}/${limits.spendCents}¢, ${heldScene.tokens}/${heldScene.budget} packet tokens) · last quarter's setup: normal morning ${oldMorning.correct}/${oldMorning.served}; three desks ${old.served - old.correct} of ${old.served} wrong, ${old.stake} lost or unchecked, ${old.staffMinutes} min, ${old.spendCents}¢, ${oldScene.tokens.toLocaleString("en-US")}-token packet · Eastside-only form: morning ${morning.length}/${morning.length}, three desks ${eastDay.served - eastDay.correct} wrong · all ${changes} single changes fail · exam: ${questions.length} items, keys ${JSON.stringify(keyCount)}, key strictly longest on ${strictlyLongest}.`);
