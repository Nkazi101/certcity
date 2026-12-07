// Juniper Kitchen's pass and shared card (lib/missions/recipe-card.ts, lib/missions/packs/billing-audit.ts,
// components/recipe-desk.tsx):
//   stage 1: on every item (every kind and variant, on day 1 and on a later day) the right answer is offered with two
//     others, every offered answer has its own consequence (judged right only when it is), a miss note built from the
//     item and the answer, and a cost line that explains every readout it moves; the right label is never strictly the
//     longest; the right answer moves between the three places; no hint shares four words in a row with the right
//     answer; every kind has at least three voices; in every answer group every offered answer is right on some item,
//     and a group's answers all have a place in the room or none do; every kind has a counter-variant (an item of
//     another kind that looks like it);
//   surface cues: no simple rule finds the right answer on more than 70% of a kind's items, of the items that look like a
//     kind, or of an answer group's items. Rules on the answers: longest or shortest label, most or fewest words shared
//     with the speaker or the evidence, the slot, the answer with a room place. Rules on the item, each a lookup from one
//     surface feature to its most common right answer: who speaks, the box's kind label, the speaker's first word,
//     whether the speaker's line says "test", "slip" or "model", and whether the speaker's line names an answer;
//   the explainer of each kind never names themselves; a day's draw repeats no order, instruction or batch (a refund
//     and its own test run share one order), and a test run is its own item, counted under the kind it decides;
//   stage 2: Version 3 is an option on every page, the sound card gets a normal week right, holds month-end, and every
//     single wrong option on any page fails month-end; older saves still open;
//   the numbers reconcile (month-end's count, rows posted wrong, the week off the ledger, the bill, the cost lines);
//   no learner-facing string says "plate", "cook", "route", "supplier" or "case".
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
const card = require(path.join(root, "lib/missions/recipe-card.ts"));
const { billingAudit: pack, plateFor, variantCount } = require(path.join(root, "lib/missions/packs/billing-audit.ts"));

const words = (text) => text.split(/\s+/).filter(Boolean).length;
const tokens = (text) => text.toLowerCase().replace(/[^a-z0-9 -]+/g, " ").split(/\s+/).filter(Boolean);
const sharesRun = (left, right, size = 4) => {
  const a = tokens(left), b = ` ${tokens(right).join(" ")} `;
  for (let at = 0; at + size <= a.length; at += 1) if (b.includes(` ${a.slice(at, at + size).join(" ")} `)) return a.slice(at, at + size).join(" ");
  return null;
};
const stop = new Set("a an the in to of it its it's and or for on with is are be at by that this his her my our i i'd i'll i'm from as so not no each any all".split(" "));
const cueTokens = (text) => text.toLowerCase().replace(/[“”‘’"'`(),.:;?!/*~@$<>=·→−-]/g, " ").split(/\s+/).filter((word) => word && !stop.has(word));
const overlap = (a, b) => { const seen = new Set(cueTokens(b)); return cueTokens(a).filter((word) => seen.has(word)).length; };
const best = (values) => { const top = Math.max(...values); return values.flatMap((value, index) => value === top ? [index] : []); };
const answerRules = {
  "longest label": (item) => best(item.answers.map(({ label }) => words(label))),
  "shortest label": (item) => best(item.answers.map(({ label }) => -words(label))),
  "most words shared with the speaker": (item) => best(item.answers.map((a) => overlap(`${a.label} ${a.detail}`, item.line))),
  "fewest words shared with the speaker": (item) => best(item.answers.map((a) => -overlap(`${a.label} ${a.detail}`, item.line))),
  "most words shared with the evidence": (item) => best(item.answers.map((a) => overlap(`${a.label} ${a.detail}`, item.evidence))),
  "fewest words shared with the evidence": (item) => best(item.answers.map((a) => -overlap(`${a.label} ${a.detail}`, item.evidence))),
  "the answer with a room place": (item) => best(item.answers.map((a) => a.place ? 1 : 0)),
  "slot 1": () => [0], "slot 2": () => [1], "slot 3": () => [2],
};
/** Surface features of the item; each is scored as a lookup to its most common right answer. */
const featureRules = {
  "who speaks": (item) => item.who,
  "the box's kind label": (item) => item.boxKind.replace(/\d+/g, "#"),
  "the speaker's first word": (item) => item.line.split(/\s+/)[0].replace(/\d+/g, "#"),
  "the speaker says test": (item) => /\btest/i.test(item.line),
  "the speaker says slip": (item) => /\bslip/i.test(item.line),
  "the speaker says model": (item) => /\bmodel/i.test(item.line),
  "the speaker names an answer": (item) => String(best(item.answers.map((a) => overlap(a.label, item.line))).length === 1 && Math.max(...item.answers.map((a) => overlap(a.label, item.line))) >= 2
    ? item.answers[best(item.answers.map((a) => overlap(a.label, item.line)))[0]].route : "none"),
};
const lookupScore = (set, feature) => {
  const byValue = new Map();
  for (const entry of set) {
    const value = String(feature(entry));
    const counts = byValue.get(value) ?? new Map();
    counts.set(entry.right, (counts.get(entry.right) ?? 0) + 1);
    byValue.set(value, counts);
  }
  let hit = 0;
  for (const counts of byValue.values()) hit += Math.max(...counts.values());
  return { score: hit / set.length, base: Math.max(...[...set.reduce((map, { right }) => map.set(right, (map.get(right) ?? 0) + 1), new Map()).values()]) / set.length };
};

// ---- Stage 1 ------------------------------------------------------------------------------------------------------------
const groups = new Map();
const add = (name, entry) => { if (!groups.has(name)) groups.set(name, []); groups.get(name).push(entry); };
const slots = [0, 0, 0];
let items = 0;
const boxWords = [];
const rightIn = new Map();
const placed = new Map();
const looks = new Map();
for (const kind of pack.content.concepts) {
  const kindSlots = new Set();
  const voices = new Set();
  for (let pick = 0; pick < 30; pick += 1) for (const day of [1, 3]) {
    const plate = { ...plateFor(kind, pick), day };
    const name = `${kind} v${plate.variant} (pick ${pick}, day ${day})`;
    items += 1;
    voices.add(plate.says.replace(/\$?\d+(\.\d+)?/g, "#").replace(/\b(Bea|Theo|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/g, "_"));
    if (plate.look !== kind) looks.set(plate.look, (looks.get(plate.look) ?? 0) + 1);
    const right = pack.correctRoute(plate);
    const answers = card.answersOf(plate);
    const group = card.groupOf(plate);
    assert.equal(answers.length, 3, `${name}: three answers`);
    assert.equal(answers[0].route, right, `${name}: the right answer is offered (first before arranging)`);
    assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${name}: three different answers`);
    const routesOffered = answers.map(({ route }) => route).sort().join(",");
    if (!rightIn.has(group)) rightIn.set(group, { offered: routesOffered, right: new Set() });
    assert.equal(rightIn.get(group).offered, routesOffered, `${name}: the ${group} group always offers the same three answers`);
    rightIn.get(group).right.add(right);
    const places = answers.filter(({ place }) => place).length;
    assert.ok(places === 0 || places === 3, `${name}: some answers have a room place and some don't`);
    placed.set(group, places);
    const texts = new Set();
    for (const answer of answers) {
      assert.ok(answer.label && answer.detail, `${name}: every answer has a label and a detail`);
      const outcome = pack.consequence(plate, answer.route);
      assert.ok(outcome.text && outcome.text.length < 220, `${name} → ${answer.route}: a consequence under 220 characters`);
      assert.equal(outcome.correct, answer.route === right, `${name} → ${answer.route}: judged ${answer.route === right ? "right" : "wrong"}`);
      if (answer.route === right) assert.equal(outcome.minutes, 0, `${name}: the right answer costs no minutes`);
      else {
        assert.ok(outcome.minutes > 0 || outcome.stake, `${name} → ${answer.route}: a wrong answer costs minutes or a row`);
        assert.ok(card.missNoteOf(plate, answer.route), `${name} → ${answer.route}: a miss note`);
        // The cost line explains every readout the miss moves: dollars off the ledger and the re-run's bill.
        const cost = card.costOf(plate, answer.route) ?? "";
        const off = card.weekOff(plate, answer.route);
        if (off) assert.ok(cost.includes(`$${off.toFixed(2)}`), `${name} → ${answer.route}: the cost line doesn't say the $${off.toFixed(2)} off the ledger (${cost})`);
        const bill = card.billOf(plate, answer.route);
        if (bill && !plate.batch) assert.ok(cost.includes(card.billText(bill)), `${name} → ${answer.route}: the cost line doesn't say the re-run's bill`);
        assert.ok(cost || off === 0, `${name} → ${answer.route}: a miss with no cost line`);
      }
      texts.add(outcome.text);
    }
    assert.equal(texts.size, 3, `${name}: each offered answer has its own consequence`);
    const longestOther = Math.max(...answers.slice(1).map(({ label }) => words(label)));
    assert.ok(words(answers[0].label) <= longestOther, `${name}: the right label is the longest (${answers[0].label})`);
    for (const hint of card.hintsOf(plate)) for (const text of [answers[0].label, answers[0].detail]) {
      const shared = sharesRun(hint, text);
      assert.ok(!shared, `${name}: a hint shares "${shared}" with the right answer`);
    }
    const arranged = card.arrangedAnswers(plate);
    const slot = arranged.findIndex(({ route }) => route === right);
    slots[slot] += 1;
    kindSlots.add(slot);
    const evidence = card.evidenceOf(plate);
    const evidenceText = [evidence.kind, evidence.headline, ...evidence.facts.flat()].join(" ");
    const entry = { answers: arranged, slot, right, line: plate.says, who: plate.who, boxKind: evidence.kind, evidence: evidenceText };
    add(`kind ${kind}`, entry);
    add(`looks like ${plate.look}`, entry);
    add(`the ${group} group`, entry);
    if (pick < variantCount(kind)) {
      const question = card.questionOf(plate);
      boxWords.push({ name, words: words(plate.says) + words(evidence.headline) + words(evidence.facts.flat().join(" ")) + words(question)
        + arranged.reduce((sum, { label, detail }) => sum + words(label) + words(detail), 0) });
    }
  }
  assert.ok(kindSlots.size >= 2, `${kind}: the right answer sits in at least two places`);
  assert.ok(voices.size >= 3, `${kind}: at least three voices (${voices.size})`);
}
for (const count of slots) assert.ok(count <= items / 2, `no place holds the right answer on more than half the items (${slots})`);
for (const [group, { offered, right }] of rightIn) for (const route of offered.split(",")) assert.ok(right.has(route), `the ${group} group offers ${route}, which is never right`);
// Every kind has a look-alike of another kind (a counter-variant whose deciding fact makes the familiar fix wrong).
for (const kind of pack.content.concepts) assert.ok(looks.get(kind), `${kind}: no item of another kind looks like it`);
let worst = { score: 0 };
for (const [group, set] of groups) {
  for (const [rule, pickOf] of Object.entries(answerRules)) {
    const score = set.reduce((sum, entry) => { const chosen = pickOf(entry); return sum + (chosen.includes(entry.slot) ? 1 / chosen.length : 0); }, 0) / set.length;
    assert.ok(score <= 0.7, `${group}: "${rule}" finds the right answer on ${Math.round(100 * score)}% of items`);
    if (score > worst.score) worst = { score, group, rule };
  }
  // Lookups from an item feature to its right answer: within a kind the answer never varies, so these are scored on the
  // look and answer groups, where they must not beat the group's base rate by much or reach 70%.
  if (group.startsWith("kind ")) continue;
  for (const [rule, feature] of Object.entries(featureRules)) {
    const { score, base } = lookupScore(set, feature);
    assert.ok(score <= Math.max(0.7, base), `${group}: "${rule}" finds the right answer on ${Math.round(100 * score)}% of items (base rate ${Math.round(100 * base)}%)`);
    if (score > worst.score && score > base) worst = { score, group, rule };
  }
}
const heaviest = boxWords.sort((a, b) => b.words - a.words)[0];
assert.ok(heaviest.words <= 110, `${heaviest.name}: ${heaviest.words} words in the box`);

// The explainer of each kind never names themselves.
for (const kind of pack.content.concepts) {
  const first = pack.people.why(kind).name.split(" ")[0];
  const said = [pack.content.conceptNotes[kind].note, ...Array.from({ length: variantCount(kind) }, (_, pick) => pick).flatMap((pick) => {
    const plate = plateFor(kind, pick);
    return [card.ruleOf(kind, plate), ...card.answersOf(plate).slice(1).map(({ route }) => card.missNoteOf(plate, route))];
  })];
  for (const text of said) assert.ok(!new RegExp(`\\b${first}\\b`).test(text), `${kind}: ${first} explains it and is named in "${text.slice(0, 70)}"`);
}
// The sale kind is review depth (v1.1 2.4), not configuration diagnosis.
assert.equal(pack.content.conceptNotes.sale.objective, "2.4", "sale is tagged 2.4");

// A day's draw: no order, instruction or batch twice (a refund and its own test run share one order); a test run is an
// item of its own, filed under the kind it decides; nothing carries a follow-up.
for (let number = 1; number <= 40; number += 1) {
  let seed = number * 7919;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // The engine only draws concepts the day has unlocked.
  const concepts = pack.content.unlockOrder.slice(0, Math.max(1, Math.min(number, pack.content.unlockOrder.length))).flat();
  const picks = Array.from({ length: pack.content.size(number) }, (_, at) => ({ concept: concepts[Math.floor(random() * concepts.length) % concepts.length], returning: at % 2 === 1 }));
  const drawn = pack.content.tickets(picks, number, random);
  const seen = new Map();
  drawn.forEach((ticket, at) => {
    const [plate] = ticket.items;
    assert.equal(ticket.concept, plate.kind, `day ${number}: ticket ${ticket.id} is filed under ${ticket.concept}, its item is ${plate.kind}`);
    assert.ok(!plate.next, `day ${number}: ${ticket.id} carries a follow-up (the test run must be its own item)`);
    const before = drawn[at - 1]?.items[0];
    const ownTest = plate.test && before && !before.test && before.row?.order === plate.row?.order;
    if (number >= 2 && plate.kind === "refund" && !plate.test && !plate.slip) assert.ok(drawn[at + 1]?.items[0].test && drawn[at + 1].items[0].row.order === plate.row.order, `day ${number}: refund ${plate.row.order} has no test run after it`);
    const keys = [plate.row && !ownTest && `order ${plate.row.order}`, plate.note && (plate.kind === "one-off" || plate.kind === "personal" || plate.kind === "drifted" && plate.variant === 3 ? `note ${plate.note.text}` : `note ${plate.note.text} · ${plate.clerk} · ${plate.shift}`), plate.batch && `batch ${plate.batch.day}`].filter(Boolean);
    for (const key of keys) seen.set(key, (seen.get(key) ?? 0) + 1);
    assert.equal(plate.day, number, `day ${number}: ${ticket.id} doesn't know its day`);
  });
  const repeated = [...seen].filter(([, count]) => count > 1).map(([key]) => key);
  assert.deepEqual(repeated, [], `day ${number}: the draw repeats ${repeated.join(", ")}`);
  if (number < 3) for (const { items: [plate] } of drawn) {
    assert.ok(pack.content.unlockOrder.slice(0, number).flat().includes(plate.look), `day ${number}: a look-alike of ${plate.look} before ${plate.look} is met`);
    assert.ok(!plate.slip, `day ${number}: a catering slip before slips are met`);
  }
}

// ---- Stage 2 and month-end ------------------------------------------------------------------------------------------------
for (const { id, options } of card.cardLines) {
  assert.ok(options.some((option) => option.id === card.version3[id]), `${id}: Version 3 is an option`);
  assert.ok(options.some((option) => option.id === card.soundCard[id]), `${id}: the sound setting is an option`);
  assert.ok(options.length >= 3, `${id}: at least three options`);
}
assert.equal(card.cardLines.filter(({ onCard }) => onCard).length, 4, "four lines on the card");
// A stage-2 example never prints a setting's words (the format example used to print the reviewed set).
for (const kind of pack.content.concepts) {
  const box = card.sampleBoxOf(kind);
  const shown = [box.headline, ...box.lines.flat()].join(" ");
  for (const { options, id } of card.cardLines) for (const option of options) if (option.id === card.soundCard[id])
    assert.ok(!sharesRun(shown, option.text, 5), `${kind}'s example prints the ${id} answer: ${option.text}`);
}
const limits = pack.day.limits;
const normal = card.playCard(card.soundCard, card.normalWeek());
assert.equal(normal.correct, normal.served, "the sound card gets a normal week right");
const sound = card.playCard(card.soundCard, card.monthEnd(), limits);
assert.ok(sound.passed, "the sound card holds month-end");
assert.equal(sound.served, 32, "month-end is 32 items");
assert.ok(sound.staffMinutes * 2 >= limits.staffMinutes && sound.spendCents * 2 >= limits.spendCents, "the sound card uses at least half of each limit");
const old = card.playCard(card.version3, card.monthEnd(), limits);
assert.ok(!old.passed && old.stake > 0, "Version 3 fails month-end with rows posted wrong");
const failing = [];
for (const { id, options } of card.cardLines) for (const option of options) {
  if (option.id === card.soundCard[id]) continue;
  const result = card.playCard({ ...card.soundCard, [id]: option.id }, card.monthEnd(), limits);
  assert.ok(!result.passed, `${id} = ${option.id}: a single wrong setting still holds month-end`);
  const blamed = card.blameOf(result.steps.find(({ correct }) => !correct), { ...card.soundCard, [id]: option.id });
  assert.equal(blamed.setting, id, `${id} = ${option.id}: the run blames ${blamed.setting}`);
  failing.push(`${id}=${option.id}`);
}
// Older saves: retired options fall back to Version 3, and the card still counts as written.
const older = { "line:refund": "type-s", "line:posting": "minus", "line:format": "reviewed", "line:unreadable": "high", "line:routes": "bar", "line:fixes": "note" };
assert.ok(card.cardSaved(older), "an older save still counts as a written card");
const reopened = card.rulesToCard(older);
assert.equal(reopened.refund, "negative"); assert.equal(reopened.unreadable, "guess"); assert.equal(reopened.fixes, "chat"); assert.equal(reopened.posting, "minus");
assert.deepEqual(card.readCard(JSON.stringify(card.cardToRules(card.soundCard))), card.soundCard, "a saved card reads back");

// The numbers reconcile: rows posted wrong, the week off the ledger, the bill; "came back" is the posted-wrong rows plus the rest.
for (const result of [sound, old]) {
  assert.equal(result.steps.reduce((sum, step) => sum + step.stake, 0), result.stake, "stake adds up");
  assert.equal(result.steps.reduce((sum, step) => sum + step.spendCents, 0), result.spendCents, "the bill adds up");
  assert.equal(result.steps.reduce((sum, step) => sum + step.staffMinutes, 0), result.staffMinutes, "minutes add up");
  assert.ok(result.steps.filter(({ correct }) => !correct).length >= result.stake, "rows posted wrong are among the items that came back");
}
assert.equal(sound.steps.reduce((sum, step) => sum + card.stepOff(step), 0), 0, "the sound card leaves the week matching the ledger");
const oldOff = old.steps.reduce((sum, step) => sum + card.stepOff(step), 0);
assert.ok(oldOff > 0, "Version 3 leaves the week off the ledger");

// ---- Learner words -------------------------------------------------------------------------------------------------------
const banned = /\b(plates?|cook\w*|routes?|routing|supplier\w*|cases?)\b/i;
for (const file of ["lib/missions/packs/billing-audit.ts", "lib/missions/recipe-card.ts", "components/recipe-desk.tsx", "lib/scene/recipe-room.ts"]) {
  const source = ts.createSourceFile(file, fs.readFileSync(path.join(root, file), "utf8"), ts.ScriptTarget.ES2022, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found = [];
  const check = (text) => { if (/\s/.test(text.trim()) && banned.test(text)) found.push(text.slice(0, 80)); };
  const visit = (node) => {
    if (ts.isImportDeclaration(node)) return;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) check(node.text);
    else if (ts.isTemplateExpression(node)) { check(node.head.text); node.templateSpans.forEach((span) => check(span.literal.text)); }
    else if (ts.isJsxText(node)) check(node.text);
    ts.forEachChild(node, visit);
  };
  visit(source);
  assert.deepEqual(found, [], `${file}: learner text with kitchen or retired words`);
}

console.log(`Billing audit · ${items} items, three answers each, every offered answer judged with its own consequence, miss note and cost line · right answer by place ${slots.join("/")} · every offered answer right somewhere; room places ${[...placed].map(([group, count]) => `${group} ${count}`).join(", ")} · strongest surface cue ${Math.round(100 * worst.score)}% (${worst.rule}, ${worst.group}) · heaviest box ${heaviest.words} words (${heaviest.name}) · sound card: normal week ${normal.correct}/${normal.served} for ${normal.spendCents}¢, month-end held (${sound.staffMinutes}/${limits.staffMinutes} min, ${sound.spendCents}/${limits.spendCents}¢) · Version 3: ${old.served - old.correct} of ${old.served} came back, ${old.stake} rows posted wrong, $${oldOff.toFixed(2)} off the ledger, ${old.staffMinutes} min, ${old.spendCents}¢ · ${failing.length} single wrong settings each fail month-end.`);
