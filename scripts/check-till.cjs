// Juniper Kitchen's adding machine and ledger (lib/missions/till.ts, the supplier-ledger pack). Checks that the importer's
// view is all the answer key needs (observeKind never reads the paper copy), that every reading offers three answers with
// the right one among them and never the longest, that the cut-off replies follow from the token limit, that the sound
// posting card holds month-end while the old importer and every single change to the card fail, that blame names the
// changed part of the card, and that the exam items are in exam shape. Run: node scripts/check-till.cjs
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
const till = require(path.join(root, "lib/missions/till.ts"));
const engine = require(path.join(root, "lib/shifts/engine.ts"));
const packFile = path.join(root, "lib/missions/packs/supplier-ledger.ts");
const ledger = require(packFile);
const { supplierLedger: pack, readingFor, add, LIMIT, jsonOf, fullJson } = ledger;
const routeIds = new Set(pack.routes.map(({ id }) => id));
const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;

// The importer's view never reads the paper: observeKind's source names neither invoice.lines nor invoice.printed.
const source = fs.readFileSync(packFile, "utf8");
const observeSource = source.slice(source.indexOf("export function observeKind"), source.indexOf("export const kindOf"));
assert.ok(observeSource.length > 50 && !/invoice/.test(observeSource), "observeKind reads only what the importer sees");

// Every reading by hand, its follow-ups included.
const items = [];
const walk = (item) => {
  items.push(item);
  const next = pack.consequence(item, pack.correctRoute(item)).follow;
  if (next) walk(next);
};
for (const concept of pack.content.concepts) for (let pick = 0; pick < 14; pick += 1) walk(readingFor(concept, pick));
for (let number = 1; number <= 8; number += 1) for (const seed of [number, 500 + number]) {
  const plan = engine.planShift(pack.content, engine.emptyShiftState(), number, seed);
  const ids = plan.tickets.map(({ items: [item] }) => item.invoice.id);
  assert.equal(new Set(ids).size, ids.length, `day ${number}: no invoice twice in one day`);
  plan.tickets.forEach(({ items: [item], line }) => { assert.ok(line && !/[a-z_]+_[a-z]+/.test(line), "Arturo speaks human"); walk(item); });
}
const big = till.monthEnd();
for (const { item } of [...big, ...till.normalDay()]) walk(item);

const longest = (labels) => Math.max(...labels.map((label) => label.length));
for (const item of items) {
  const answers = till.answersFor(item);
  assert.equal(answers.length, 3, `${item.invoice.id}: three answers`);
  assert.ok(answers.every(({ route }) => routeIds.has(route)), "answers are pack routes");
  const right = answers.find(({ route }) => route === pack.correctRoute(item));
  assert.ok(right, `${item.invoice.id} (${item.concept}): the right answer is on offer`);
  const others = answers.filter((answer) => answer !== right);
  assert.ok(right.label.length <= longest(others.map(({ label }) => label)), `${item.invoice.id}: the right answer is never strictly the longest (${right.label})`);
  assert.ok(words(right.label) <= Math.max(...others.map(({ label }) => words(label))), `${item.invoice.id}: the right answer is never strictly the longest in words`);
  // A follow-up after a send-back: the same figures for a supplier's error, the fixed reading for Claude's slip.
  if (item.retried) {
    if (item.concept === "over" || item.concept === "under") assert.equal(till.observe(item), "stillOff");
    else assert.equal(till.observe(item), "matches", `${item.invoice.id}: a misread comes back fixed`);
  }
  if (item.concept === "misread") assert.equal(item.invoice.printed, add(item.invoice.lines), `${item.invoice.id}: a misread paper adds up on its own`);
  // The cut-off replies: the cut follows from the limit; the complete lines are fewer than the order has.
  if (item.stop === "max_tokens") {
    assert.ok(item.read.length < item.invoice.lines.length && item.read.length > 0, `${item.invoice.id}: the cut falls inside the order`);
    assert.ok(fullJson(item.invoice).length > LIMIT * 4.0, `${item.invoice.id}: a ten-line reading needs more than ${LIMIT} tokens at any ratio up to 4.0`);
    assert.ok(jsonOf(item).endsWith(item.cut), `${item.invoice.id}: the cut is the end of what came through`);
  } else if (item.read.length <= 3) {
    assert.ok(jsonOf(item).length < LIMIT * 3.0, `${item.invoice.id}: a short reading fits ${LIMIT} tokens at any ratio down to 3.0`);
  }
  assert.ok(till.canTotal(item, new Set(item.read.map((_, index) => index))) && (item.read.length === 0 || !till.canTotal(item, new Set())));
}
// Groups A and B offer the same three answers, so only the learner's comparison tells them apart.
const labelsOf = (item) => till.answersFor(item).map(({ label }) => label).sort().join("|");
assert.equal(labelsOf(readingFor("agree", 0)), labelsOf(readingFor("over", 0)));
assert.equal(labelsOf(readingFor("agree", 0)), labelsOf(readingFor("misread", 0)));
const kinds = new Set(items.map((item) => till.observe(item)));
assert.deepEqual([...kinds].sort(), pack.rules.kinds.map(({ id }) => id).sort(), "every row of the card is met by hand");

// The posting card: the sound one holds month-end and a normal day; the old importer fails; every single change fails a
// normal day or month-end, and blame names the changed part.
const limits = pack.day.limits;
const sound = till.soundCard();
assert.ok(till.cardComplete(sound) && !till.cardComplete(till.oldCard()), "the old card opens with a blank page");
assert.deepEqual(till.kindRules(sound), Object.fromEntries(pack.rules.kinds.map(({ id, sample }) => [id, pack.correctRoute(sample)])));
const held = till.playCard(sound, big, limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
const normal = till.playCard(sound, till.normalDay());
assert.equal(normal.correct, normal.served, "a normal day goes right");
const old = till.playCard(till.oldRunnable(), big, limits);
assert.ok(!old.passed && old.stake > 0, "the old importer fails month-end");
let changes = 0;
for (const setting of till.settingOrder) for (const { id } of till.settingOptions[setting]) {
  if (id === sound[setting]) continue;
  changes += 1;
  const card = { ...sound, [setting]: id };
  const day = till.playCard(card, till.normalDay());
  const month = till.playCard(card, big, limits);
  assert.ok(day.correct < day.served || !month.passed, `${setting} → ${id} still works`);
  const blamed = new Set([...day.steps, ...month.steps].filter(({ correct }) => !correct).map((step) => till.blameOf(step, card)));
  assert.ok(blamed.has(setting), `${setting} → ${id}: blame names it (got ${[...blamed].join(", ")})`);
}
// Pre-filled pages open on the right route only.
const pre = till.startCard({ matches: true, blank: true, cutoff: true });
assert.ok(pre.matches === "post" && pre.blank === "call" && pre.ended === "rerequest" && pre.adds === "" && pre.mismatch === "post");
assert.deepEqual(till.readCard(JSON.stringify(sound)), sound);
assert.equal(till.readCard(JSON.stringify({ agree: "post" })), null, "an old per-kind save is not a card");

// The day as the till sees it: the events add up to the day's minutes and spend; the spend has headroom.
const events = till.eventsOf(held.steps);
assert.equal(events.reduce((sum, { cents }) => sum + cents, 0), held.spendCents, "the meters add up to the close's spend");
assert.equal(events.reduce((sum, { minutes }) => sum + minutes, 0), held.staffMinutes, "the meters add up to the close's minutes");
assert.ok(held.spendCents <= limits.spendCents * 0.9, `spend keeps headroom (${held.spendCents} of ${limits.spendCents})`);

// What the room shows: the sound close leaves no red line and a drawer that counts; the old importer's doesn't.
const tally = till.tallyEvents(events);
assert.ok(tally.invoices === big.length && tally.wrongTotals === 0 && tally.disputes === 0 && tally.offCents === 0, JSON.stringify(tally));
assert.ok(tally.flagged > 0 && tally.calls > 0 && tally.backToClaude > 0);
const before = till.tallyEvents(till.eventsOf(old.steps));
assert.ok(before.wrongTotals > 0 && before.offCents > 0 && before.flagged === 0 && before.calls === 0, JSON.stringify(before));
const over = readingFor("over", 0);
assert.deepEqual(till.tillScene([{ item: over, route: "overwrite", correct: false }]).disputes, [over.invoice.supplier], "an overwritten total brings its supplier");
const idle = till.tillScene([], { inHand: over.invoice.id, waiting: 4 });
assert.ok(idle.ledger.length === 0 && idle.spike === 0 && idle.offCents === 0 && idle.latest === null && idle.paper === null, "nothing shows before a move");
const moved = till.tillScene([{ item: over, route: "retry", correct: true }, { item: over, route: "retry", correct: true }]);
assert.deepEqual(moved.latest, { route: "retry", at: 2 }, "a repeated route is still a new move");
assert.ok(!till.chainEnds(over, "retry") && till.chainEnds(over, "post"), "the paper is revealed only where the chain ends");

// Exam items in exam shape: scenario stems of real length, a reason on every option, the key never strictly the
// longest, keys spread across letters.
const questions = pack.content.proofQuestions;
const keys = {};
for (const question of questions) {
  assert.ok(words(question.prompt) >= 50 && words(question.prompt) <= 90, `${question.id}: stem is ${words(question.prompt)} words`);
  for (const [, text] of question.options) assert.ok(/\b(because|since|so|so that)\b/.test(text), `${question.id}: every option gives a reason: ${text}`);
  const key = question.options.find(([letter]) => letter === question.correct)[1];
  const rest = question.options.filter(([letter]) => letter !== question.correct).map(([, text]) => words(text));
  assert.ok(words(key) <= Math.max(...rest), `${question.id}: the key is the longest option`);
  keys[question.correct] = (keys[question.correct] ?? 0) + 1;
}
assert.ok(Object.values(keys).every((count) => count <= Math.ceil(questions.length * .35)), `keys spread across letters: ${JSON.stringify(keys)}`);
assert.equal(pack.content.proofPerDay, 3);

const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
console.log(`Adding machine · ${items.length} readings, each with three answers and the right one on offer · the importer's view tells every row · `
  + `sound card closes month-end at ${held.staffMinutes}/${limits.staffMinutes} min and ${held.spendCents}/${limits.spendCents}¢ · the old importer fails (${before.wrongTotals} wrong totals, drawer off ${(before.offCents / 100).toFixed(2)}) · `
  + `all ${changes} single changes fail and are blamed right · ${questions.length} exam items, median stem ${median(questions.map(({ prompt }) => words(prompt)))} words, keys ${JSON.stringify(keys)}.`);
