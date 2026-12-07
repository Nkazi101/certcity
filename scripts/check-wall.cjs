// Central Library evidence wall (lib/missions/evidence-wall.ts, lib/missions/packs/central-library.ts):
//   threads: on every finished turn the threads agree with the pack (every fact held → send, a fact no record holds →
//     back to Claude, a held fact another record of the same people disputes → Iris); a record of other people is
//     "counts something else", never a disagreement;
//   stage 1: on every turn (every kind and form, picks 0–11, follow-ups too) the answers are the family's (three, four on a
//     photo turn), the right one is offered, each offered answer has its own consequence and a miss note from this turn, the right label
//     is never strictly the longest, the right answer moves through the three positions, no hint shares four words in a
//     row with the right answer, the speaker's proposal is right on 30–60% of the turns that carry one, and no simple
//     surface rule (longest or shortest label, most or fewest words shared with the speaker or the evidence, a position,
//     "the proposal is offered") finds the right answer on more than 70% of a kind's turns, and no content rule a critic
//     found (captions: "about"/"averag"/"a day" → back, a counter card → Iris, else up; draft calls: "add"/"put" in the ask
//     or Claude's words → run, else decline; photo turns: a call waiting → any "Run…" answer, else send) does on a family;
//   the world holds together: the same caption text is never keyed two ways, a sourced Saturday caption is never about a
//     Saturday the door counter covered, a disagreement never about one it didn't, no day holds both on one Saturday, the
//     number no record holds sits at least eight from every record, and a day with one draft-call kind has the other;
//   no wrong answer shares the exam key's action words for its kind (the blended caption's Iris answer once said "show
//     both counts side by side", the exam's right remedy);
//   speakers and explainers never name themselves;
//   stage 2: the sound card passes a normal afternoon and holds the opening; the truth table (brief §5) holds and blames
//     the right page; the old card plays exactly as the pack's replaced rules; saved rules read back as a card;
//   stage 3: the old desk's counts (no record, hidden disagreements, unchecked first words, stray drafts) reconcile with
//     its stake and its misses, and the guess has two real limits.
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
const wall = require(path.join(root, "lib/missions/evidence-wall.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { centralLibrary: pack, turnFor } = require(path.join(root, "lib/missions/packs/central-library.ts"));

const words = (text) => text.split(/\s+/).filter(Boolean).length;
const tokens = (text) => text.toLowerCase().replace(/[^a-z0-9_ -]+/g, " ").split(/\s+/).filter(Boolean);
const sharesRun = (left, right, size = 4) => {
  const a = tokens(left), b = ` ${tokens(right).join(" ")} `;
  for (let at = 0; at + size <= a.length; at += 1) if (b.includes(` ${a.slice(at, at + size).join(" ")} `)) return a.slice(at, at + size).join(" ");
  return null;
};
const stop = new Set("a an the in to of it its it's and or for on with is are be at by that this his her my our i i'd i'll i'm from as so not no each any all them they".split(" "));
const cueTokens = (text) => text.toLowerCase().replace(/[“”‘’"'`(),.:;?!/*~@$<>=·-]/g, " ").split(/\s+/).filter((word) => word && !stop.has(word));
const overlap = (a, b) => { const seen = new Set(cueTokens(b)); return cueTokens(a).filter((word) => seen.has(word)).length; };
const best = (values) => { const top = Math.max(...values); return values.flatMap((value, index) => value === top ? [index] : []); };

// Every turn a learner can meet: each kind in every form, picks 0–11, and what a right move brings back.
const engine = require(path.join(root, "lib/shifts/engine.ts"));
const { days, guessOf, averageOf, sumOf } = require(path.join(root, "lib/missions/packs/central-library.ts"));
const forms = { answered: [0, 1, 2, 4, 5], pending: [0, 1, 2, 3], unsourced: [0, 1, 2], "wrong-tool": [0, 1, 2], create: [0, 1], blended: [0, 1], conflict: [0, 1, 2] };
const turns = [];
const followUps = new Set();
const walk = (turn) => { let depth = 0; while (turn) { turns.push(turn); if (depth) followUps.add(turn); depth += 1; turn = pack.consequence(turn, pack.correctRoute(turn)).follow; } };
for (const kind of pack.content.concepts) for (const form of forms[kind]) for (let pick = 0; pick < 12; pick += 1) {
  walk(turnFor(kind, pick, { form, variant: pick, day: pick % 4 }));
}
for (const { item } of [...wall.normalDay(), ...wall.openingDay()]) walk(item);
const plans = [];
for (let number = 1; number <= 8; number += 1) for (const seed of [number, 1000 + number, 77 * number]) {
  const plan = engine.planShift(pack.content, engine.emptyShiftState(), number, seed);
  plans.push(plan);
  for (const ticket of plan.tickets) walk(ticket.items[0]);
}

// The world holds together.
const keyed = new Map();
for (const turn of turns) {
  const key = `${turn.text} | ${(turn.sources ?? []).map(({ id, period }) => `${id}@${period}`).sort().join(",")}`;
  const route = pack.correctRoute(turn);
  if (turn.family === "caption") {
    const sameText = [...keyed.entries()].find(([other, otherRoute]) => other.startsWith(`${turn.text} |`) && otherRoute !== route);
    assert.ok(!sameText, `the caption “${turn.text}” is keyed both ${route} and ${sameText?.[1]}`);
  }
  keyed.set(key, route);
  if (turn.family !== "caption") continue;
  // A door count (everyone) for a Saturday.
  const saturday = (turn.claims ?? []).filter(({ measures }) => measures === "everyone").map(({ period }) => days.find(({ sat }) => sat === period)).find(Boolean);
  if (turn.kind === "answered" && saturday && saturday.counter !== null)
    assert.fail(`a sourced caption gives one door count for ${saturday.sat}, which the door counter also covered: “${turn.text}”`);
  if (turn.kind === "conflict") assert.ok(saturday && saturday.counter !== null, `a disagreement on a Saturday with no counter reading: “${turn.text}”`);
}
for (const d of days) {
  const records = [d.scans, d.tally, d.counter, d.sunday].filter((value) => value !== null);
  for (const record of records) assert.ok(Math.abs(guessOf(d) - record) >= 8, `${d.sat}: the number no record holds (${guessOf(d)}) is within 8 of a record (${record})`);
  for (const merged of [averageOf(d), sumOf(d)]) assert.ok(!records.includes(merged), `${d.weekend}: a merged number (${merged}) equals a record`);
}
let twoOne = 0;
for (const plan of plans) {
  const concepts = plan.tickets.map(({ concept }) => concept);
  if (concepts.includes("create") || concepts.includes("wrong-tool")) {
    twoOne += 1;
    assert.ok(concepts.includes("create") && concepts.includes("wrong-tool"), `mission ${plan.number}: a day with ${concepts.join(", ")} has one draft-call kind without the other`);
  }
  const saturdays = new Map();
  for (const { items: [turn] } of plan.tickets) {
    if (turn.family !== "caption") continue;
    for (const { period, measures } of turn.claims ?? []) if (measures === "everyone" && days.some(({ sat }) => sat === period))
      saturdays.set(period, [...(saturdays.get(period) ?? []), turn.kind]);
  }
  for (const [day, kinds] of saturdays) assert.ok(!(kinds.includes("answered") && kinds.includes("conflict")), `mission ${plan.number}: ${day} has a sourced caption and a disagreement`);
}

// Threads agree with the pack on every finished turn.
const reading = { traceable: "send", loose: "return", disputed: "curator" };
let finished = 0;
for (const turn of turns) {
  if (turn.stop !== "end_turn") continue;
  finished += 1;
  const { figures, records } = wall.evidenceOf(turn);
  for (const figure of figures) assert.ok(turn.text.includes(figure.text), `${turn.kind}: “${figure.text}” is in “${turn.text}”`);
  assert.equal(reading[wall.wallReading(turn)], pack.correctRoute(turn), `${turn.kind}/${turn.form}: the threads agree with the pack on “${turn.text}”`);
  for (const figure of figures) for (const record of records) {
    const thread = wall.threadOf(figure, record);
    if (thread === "differs") assert.equal(record.measures, figure.measures, "a disagreement is between counts of the same people");
    assert.ok(wall.threadNote(figure, record), "every thread has a note");
  }
}
const unsourcedCaption = turnFor("unsourced", 0, { form: 1 });
assert.deepEqual(unsourcedCaption.sources.map((record) => wall.threadOf(unsourcedCaption.claims[0], record)).sort(), ["differs", "other"], "a number no record holds: one record counts something else, one says another value");
const conflict = turnFor("conflict", 0);
assert.deepEqual(conflict.sources.map((record) => wall.threadOf(conflict.claims[0], record)).sort(), ["differs", "holds"], "a conflict: held by one record, disputed by another of the same people");

// Stage 1 over every turn.
const groups = new Map();
const slots = [0, 0, 0, 0];
const proposals = new Map();
const add = (group, card) => { if (!groups.has(group)) groups.set(group, []); groups.get(group).push(card); };
for (const turn of turns) {
  const name = `${turn.kind}/${turn.family}/form ${turn.form}`;
  const right = pack.correctRoute(turn);
  const answers = wall.answersFor(turn);
  assert.equal(answers.length, turn.family === "photo" ? 4 : 3, `${name}: the family's answers`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, answers.length, `${name}: different routes`);
  assert.ok(answers.some(({ route }) => route === right), `${name}: the right answer is offered`);
  for (const answer of answers) {
    const outcome = pack.consequence(turn, answer.route);
    assert.equal(outcome.correct, answer.route === right, `${name} → ${answer.route}`);
    assert.ok(words(answer.detail) <= 6, `${name}: detail over six words: ${answer.detail}`);
    if (answer.route !== right) {
      const note = wall.missNoteOf(turn, answer.route);
      assert.ok(note && note.length > 20, `${name} → ${answer.route}: a miss note`);
    }
  }
  const rightLabel = answers.find(({ route }) => route === right).label;
  assert.ok(words(rightLabel) <= Math.max(...answers.filter(({ route }) => route !== right).map(({ label }) => words(label))), `${name}: the right label is the longest (${rightLabel})`);
  for (const hint of wall.hintsOf(turn)) {
    const shared = sharesRun(hint, rightLabel);
    assert.ok(!shared, `${name}: a hint shares “${shared}” with the right answer`);
  }
  const arranged = wall.arrangedAnswers(turn);
  const slot = arranged.findIndex(({ route }) => route === right);
  slots[slot] += 1;
  const line = wall.lineOf(turn, followUps.has(turn));
  const speaker = wall.speakerOf(turn).name.split(" ")[0];
  assert.ok(!new RegExp(`\\b${speaker}\\b`).test(line), `${name}: ${speaker} names themselves in “${line}”`);
  assert.ok(!/stop_reason|tool_use|end_turn|toolu_/.test(line), `${name}: the speaker recites a log: ${line}`);
  for (const text of [wall.ruleOf(turn.kind, turn), ...answers.filter(({ route }) => route !== right).map(({ route }) => wall.missNoteOf(turn, route))]) {
    assert.ok(!new RegExp(`\\b${speaker}\\b`).test(text), `${name}: ${speaker} explains it and is named in “${text.slice(0, 60)}”`);
  }
  const proposal = followUps.has(turn) ? null : wall.proposalOf(turn);
  // No wrong answer carries the exam key's own remedy for this kind.
  for (const question of pack.content.proofQuestions.filter(({ concept }) => concept === turn.kind)) {
    const key = question.options.find(([id]) => id === question.correct)[1];
    const remedy = new Set(cueTokens(key).filter((word) => word.length > 3 && !/^(claude|record|records|caption|counts?|that|with|they|their)$/.test(word)));
    for (const answer of answers.filter(({ route }) => route !== right)) {
      const shared = cueTokens(answer.label).filter((word) => remedy.has(word));
      assert.ok(shared.length <= 1, `${name}: the wrong answer “${answer.label}” shares ${shared.join(", ")} with the exam key of ${question.id}`);
    }
  }
  if (proposal) {
    assert.ok(answers.some(({ route }) => route === proposal), `${name}: the proposal is one of the answers`);
    const entry = proposals.get(turn.kind) ?? { right: 0, all: 0 };
    proposals.set(turn.kind, { right: entry.right + Number(proposal === right), all: entry.all + 1 });
  }
  const box = wall.boxOf(turn);
  assert.ok(box.lines.length <= 2, `${name}: at most two facts`);
  const evidence = [box.kind, box.headline ?? turn.text, ...box.lines.flat(), ...(turn.stop === "end_turn" ? (turn.sources ?? []).flatMap(({ title, short }) => [title, short]) : [])].join(" ");
  const card = { answers: arranged, slot, line, evidence, proposal, turn };
  add(turn.kind, card);
  add(`family ${turn.family}`, card);
}
for (const count of slots) assert.ok(count <= turns.length / 2, `no position holds the right answer on over half the turns (${slots})`);
for (const [kind, { right, all }] of proposals) assert.ok(right / all >= .3 && right / all <= .6, `${kind}: the speaker's proposal is right on ${right} of ${all}`);
const cueRules = {
  "longest label": (card) => best(card.answers.map(({ label }) => words(label))),
  "shortest label": (card) => best(card.answers.map(({ label }) => -words(label))),
  "most words shared with the speaker": (card) => best(card.answers.map((a) => overlap(`${a.label} ${a.detail}`, card.line))),
  "fewest words shared with the speaker": (card) => best(card.answers.map((a) => -overlap(`${a.label} ${a.detail}`, card.line))),
  "most words shared with the evidence": (card) => best(card.answers.map((a) => overlap(`${a.label} ${a.detail}`, card.evidence))),
  "fewest words shared with the evidence": (card) => best(card.answers.map((a) => -overlap(`${a.label} ${a.detail}`, card.evidence))),
  "first position": () => [0], "second position": () => [1], "third position": () => [2], "last position": (card) => [card.answers.length - 1],
};
// Content rules a critic found that solved whole families by word-spotting; each must stay at or under 70% on its family.
const routeSlots = (card, routes) => card.answers.flatMap(({ route }, index) => routes.includes(route) ? [index] : []);
const contentRules = {
  "family caption": ["about/averag → back, a counter card → Iris, else up", (card) => {
    const text = card.turn.text.toLowerCase();
    if (/about|averag|a day/.test(text)) return routeSlots(card, ["return"]);
    if ((card.turn.sources ?? []).some(({ title }) => /counter/i.test(title))) return routeSlots(card, ["curator"]);
    return routeSlots(card, ["send"]);
  }],
  "family draft": ["add/put in the ask or Claude's words → run, else decline", (card) =>
    routeSlots(card, /\badd|\bput\b/i.test(`${card.turn.ask} ${card.turn.text}`) ? ["run"] : ["redirect"])],
  "family photo": ["a call waiting → any Run… answer, else send", (card) => card.turn.stop === "tool_use"
    ? card.answers.flatMap(({ label }, index) => /^(Run|Search)/.test(label) ? [index] : []) : routeSlots(card, ["send"])],
};
let worst = { score: 0 };
for (const [group, set] of groups) {
  for (const [rule, pickOf] of Object.entries(cueRules)) {
    const score = set.reduce((sum, card) => { const chosen = pickOf(card); return sum + (chosen.includes(card.slot) ? 1 / chosen.length : 0); }, 0) / set.length;
    assert.ok(score <= .7, `${group}: “${rule}” finds the right answer on ${Math.round(100 * score)}% of ${set.length} turns`);
    if (score > worst.score) worst = { score, group, rule };
  }
  if (contentRules[group]) {
    const [rule, pickOf] = contentRules[group];
    const score = set.reduce((sum, card) => { const chosen = pickOf(card); return sum + (chosen.includes(card.slot) ? 1 / chosen.length : 0); }, 0) / set.length;
    assert.ok(score <= .7, `${group}: “${rule}” finds the right answer on ${Math.round(100 * score)}% of ${set.length} turns`);
    if (score > worst.score) worst = { score, group, rule };
  }
  const offered = set.filter(({ proposal }) => proposal);
  if (offered.length >= 4) {
    const score = offered.filter((card) => card.answers[card.slot].route === card.proposal).length / offered.length;
    assert.ok(score <= .7, `${group}: “the proposal is offered” finds the right answer on ${Math.round(100 * score)}%`);
  }
}

// Stage 2: the card.
const normal = wall.normalDay();
const opening = wall.openingDay();
const card = (change) => ({ ...wall.soundCard, ...change });
const sound = wall.playDesk(wall.soundCard, normal);
assert.equal(sound.correct, sound.served, "the sound card gets a normal afternoon right");
const held = wall.playDesk(wall.soundCard, opening, pack.day.limits);
assert.ok(held.passed, `the sound card holds the opening (${held.staffMinutes} min, ${held.spendCents}¢)`);
const blamed = (change, day = normal) => {
  const chosen = card(change);
  const result = wall.playDesk(chosen, day, day === opening ? pack.day.limits : undefined);
  return { result, settings: new Set(result.steps.filter(({ correct }) => !correct).map((step) => wall.blameOf(chosen)(step).setting)) };
};
const truth = [
  [{ tools: "vague" }, "tools"], [{ tools: "prompt" }, "tools"], [{ writes: "all" }, "writes"], [{ writes: "iris" }, "writes"],
  [{ loop: "text" }, "loop"], [{ loop: "one-call" }, "loop"], [{ sources: "nothing" }, "sources"], [{ sources: "list" }, "sources"],
  [{ conflicts: "pick" }, "conflicts"], [{ conflicts: "recent" }, "conflicts"],
];
for (const [change, setting] of truth) {
  const { result, settings } = blamed(change);
  assert.ok(result.correct < result.served, `${JSON.stringify(change)} fails a normal afternoon`);
  assert.deepEqual([...settings], [setting], `${JSON.stringify(change)} is blamed on ${setting}, not ${[...settings]}`);
  assert.ok(!wall.playDesk(card(change), opening, pack.day.limits).passed, `${JSON.stringify(change)} fails the opening`);
}
const both = blamed({ tools: "vague", writes: "all" });
assert.ok(both.settings.has("tools"), "vague descriptions and run-all fail on the descriptions first");
// The old card is the pack's replaced desk.
const oldDesk = wall.playDesk(wall.oldCard, opening, pack.day.limits);
const replaced = kit.runDay(pack, kit.replacedRules(pack), opening, pack.day.limits);
assert.deepEqual(oldDesk.steps.map(({ correct, stake }) => [correct, stake]), replaced.steps.map(({ correct, stake }) => [correct, stake]), "the old card plays as the replaced rules");
assert.equal(oldDesk.staffMinutes, replaced.staffMinutes);
assert.ok(kit.rulesComplete(pack, wall.cardToRules(wall.soundCard)), "a card saves as complete rules");
assert.deepEqual(wall.cardToRules(wall.soundCard), kit.soundRules(pack), "the sound card is the sound rules");
assert.deepEqual(wall.rulesToCard(kit.soundRules(pack)), wall.soundCard, "sound rules saved before the card read back as the sound card");
assert.deepEqual(wall.rulesToCard(kit.replacedRules(pack)), wall.oldCard, "the old rules read back as the old card");
for (const setting of wall.cardSettings) {
  assert.ok(setting.options.some(({ id }) => id === wall.soundCard[setting.id]) && setting.options.some(({ id }) => id === wall.oldCard[setting.id]), `${setting.id}: right and old options present`);
  const right = setting.options.find(({ id }) => id === wall.soundCard[setting.id]);
  assert.ok(words(right.label) <= Math.max(...setting.options.filter((option) => option !== right).map(({ label }) => words(label))), `${setting.id}: the right option is the longest`);
}

// Stage 3: the old desk's numbers reconcile.
const counts = wall.oldCounts(oldDesk);
assert.equal(counts.noRecord + counts.hidden, oldDesk.stake, "no-record and hidden captions add up to the old desk's stake");
assert.ok(counts.noRecord > 0 && counts.hidden > 0 && counts.unchecked > 0 && counts.stray > 0, "the old desk fails in all four ways");
const misses = oldDesk.steps.flatMap((step) => step.actions.filter(({ correct }) => !correct)).length;
assert.equal(oldDesk.served - oldDesk.correct, misses, "one miss per visitor sent the wrong way");
assert.equal(counts.noRecord + counts.hidden + counts.unchecked + counts.stray, misses, "every old-desk miss is counted once in the four groups");
const tiles = held.steps.map(wall.tileForStep);
assert.ok(tiles.every((tile) => tile === "threaded" || tile === "curator"), "on the sound card every frame is sourced or with Iris");
const oldTiles = oldDesk.steps.map(wall.tileForStep);
assert.equal(oldTiles.filter((tile) => tile === "hidden").length, counts.hidden, "a hidden disagreement shows as its own frame");
assert.equal(oldTiles.filter((tile) => tile === "untraceable").length, counts.noRecord, "a number no record holds shows as NO RECORD");
for (const step of held.steps) assert.equal(wall.pathForStep(step)[0], "desk");

console.log(`Evidence wall · ${plans.length} plans (${twoOne} with draft calls, each with both kinds) · ${turns.length} turns (${finished} finished): threads agree with the pack on every one · right answer by position ${slots.join("/")} · strongest surface cue ${Math.round(100 * worst.score)}% (${worst.rule}, ${worst.group}) · proposals right ${[...proposals].map(([kind, { right, all }]) => `${kind} ${right}/${all}`).join(", ")} · sound card: normal ${sound.correct}/${sound.served}, opening held at ${held.staffMinutes} min and ${held.spendCents}¢ · ${truth.length} wrong lines each fail and blame their page · old desk: ${counts.noRecord} no record, ${counts.hidden} hidden, ${counts.unchecked} unchecked, ${counts.stray} stray drafts.`);
