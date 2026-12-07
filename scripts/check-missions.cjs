// Checks every building mission pack (lib/missions/packs/*.ts) against the mission kit (lib/missions/kit.ts):
//   by hand: every generated item has exactly one right route, wrong routes cost something and say what went wrong;
//   Claude's rules: sound rules hold the big day, the replaced system and every single wrong rule fail it;
//   questions: well formed, on the mission's objectives.
// Run on one pack while writing it: node scripts/check-missions.cjs lib/missions/packs/central-library.ts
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
const kit = require(path.join(root, "lib/missions/kit.ts"));
const engine = require(path.join(root, "lib/shifts/engine.ts"));
const { orientationFor } = require(path.join(root, "lib/claude/orientations/index.ts"));

const files = process.argv.slice(2).length
  ? process.argv.slice(2).map((file) => path.resolve(file))
  : [path.join(root, "lib/missions/packs/index.ts")];
const packs = files.flatMap((file) => {
  const loaded = require(file);
  return loaded.missionPacks ?? Object.values(loaded).filter((value) => value && typeof value === "object" && value.rules && value.day);
});
assert.ok(packs.length > 0, "no mission packs found");

const strings = (value, seen = new Set()) => {
  if (typeof value === "string") return [value];
  if (!value || typeof value !== "object" || seen.has(value)) return [];
  seen.add(value);
  return Object.values(value).flatMap((entry) => strings(entry, seen));
};

// The CCAR-F desks written before the mission kit keep their own single-answer copy of the exam-style questions
// (components/<room>-desk.tsx), so their packs can't use "Choose two." items until they switch to ProofChoices. Every other
// pack may: the kit's ExamOffer (components/missions/mission-frame.tsx) and TalkHand ask and score choose-several items.
// archive-search is off the list: its desk (command-map-desk.tsx) asks through TalkHand by default. Its `?work=panel`
// fallback still has a single-answer copy, which must skip multi-response items (isMultiResponse) or use the kit's.
const singleAnswerDesks = new Set(["central-library", "market-close", "migration-review", "printworks", "repair-counter", "room-booking"]);
const numberWords = ["zero", "one", "two", "three", "four", "five", "six"];

/** One exam-style question, single-answer (`correct: "b"`) or multi-response (`correct: ["a", "d"]`, "Choose two."). */
function checkQuestion(question, where, pack) {
  const keys = question.options.map(([key]) => key);
  assert.equal(new Set(keys).size, keys.length, where(`${question.id} option keys repeat`));
  assert.ok(question.options.every(([, text, rationale]) => text && rationale), where(`${question.id} needs a rationale per option`));
  if (typeof question.correct === "string") {
    assert.ok(question.options.length >= 3 && keys.includes(question.correct), where(`${question.id} options`));
    assert.equal(question.select, undefined, where(`${question.id}: select is only for multi-response items (correct as a list)`));
    return false;
  }
  const correct = question.correct;
  assert.ok(Array.isArray(correct) && correct.length >= 2, where(`${question.id}: a multi-response item lists at least two right keys (one right key is a plain string)`));
  assert.equal(new Set(correct).size, correct.length, where(`${question.id} right keys repeat`));
  for (const key of correct) assert.ok(keys.includes(key), where(`${question.id}: right key ${key} is not an option`));
  assert.equal(question.select ?? correct.length, correct.length, where(`${question.id}: select must equal the number of right keys (scoring is all-or-nothing)`));
  assert.ok(question.options.length >= correct.length + 2, where(`${question.id}: a choose-${correct.length} item needs at least two wrong options`));
  // The question shows "Choose two." itself (chooseLine in lib/shifts/engine.ts), so the prompt must not repeat it.
  assert.ok(!/\b(choose|select|pick)\s+(two|three|four|\d)\b/i.test(question.prompt), where(`${question.id}: leave "Choose ${numberWords[correct.length]}." out of the prompt, the question adds it`));
  // Option-length balance: a guesser who picks the longest options must not land on the keys.
  const lengths = question.options.map(([, text]) => text.length);
  const keyShortest = Math.min(...question.options.filter(([key]) => correct.includes(key)).map(([, text]) => text.length));
  const otherLongest = Math.max(...question.options.filter(([key]) => !correct.includes(key)).map(([, text]) => text.length));
  assert.ok(keyShortest <= otherLongest, where(`${question.id}: the right options are the ${correct.length} longest`));
  assert.ok(Math.max(...lengths) / Math.min(...lengths) <= 1.6, where(`${question.id} option lengths are uneven`));
  assert.ok(!singleAnswerDesks.has(pack.id), where(`${question.id}: this pack's desk only asks single-answer questions`));
  return true;
}

const report = [];
for (const pack of packs) {
  const where = (message) => `${pack.id}: ${message}`;
  assert.match(pack.id, /^[a-z0-9-]{3,48}$/, where("id"));
  assert.ok(orientationFor(pack.missionId), where(`${pack.missionId} has no orientation`));
  const routeIds = pack.routes.map(({ id }) => id);
  assert.equal(new Set(routeIds).size, routeIds.length, where("route ids repeat"));
  assert.ok(routeIds.length >= 3 && routeIds.length <= 8, where("3 to 8 routes"));
  const kinds = pack.rules.kinds.map(({ id }) => id);
  assert.equal(new Set(kinds).size, kinds.length, where("rule kinds repeat"));
  // Stage-2 rules are one route per kind, and rules.kindOf decides the kind from the deciding fact. A counter-variant (a
  // card that looks like kind X but whose deciding fact makes another rule apply) is just an item whose kindOf returns
  // that other kind, so it needs no extra rule; packs that add counter-variants as kinds of their own may need up to 12.
  assert.ok(kinds.length >= 5 && kinds.length <= 12, where("5 to 12 kinds of situation"));
  for (const { id, sample, label, detail } of pack.rules.kinds) {
    assert.equal(pack.rules.kindOf(sample), id, where(`the ${id} sample is not of kind ${id}`));
    assert.ok(label && detail, where(`${id} needs a label and a detail`));
  }
  const sound = kit.soundRules(pack);
  const sample = new Map(pack.rules.kinds.map(({ id, sample }) => [id, sample]));

  // Every routed item, by hand or in a day: one right route, and every other route is visibly wrong.
  const seenKinds = new Set();
  function routeItem(item, depth = 0) {
    assert.ok(depth < 4, where("follow-ups nest too deeply"));
    const kind = pack.rules.kindOf(item);
    assert.ok(kinds.includes(kind), where(`an item is of unknown kind ${kind}`));
    seenKinds.add(kind);
    const right = pack.correctRoute(item);
    assert.equal(right, sound[kind], where(`items of kind ${kind} disagree on the right route (${right} vs ${sound[kind]})`));
    const card = pack.card(item);
    assert.ok(card.heading, where("every item card needs a heading"));
    for (const route of routeIds) {
      const outcome = pack.consequence(item, route);
      assert.ok(outcome.text && outcome.text.length < 220, where(`${kind} → ${route}: outcome text missing or too long`));
      if (route === right) {
        assert.equal(outcome.correct, true, where(`${kind} → ${route} should be right`));
        assert.equal(outcome.minutes, 0, where(`${kind} → ${route} is right but costs minutes`));
        if (outcome.follow) routeItem(outcome.follow, depth + 1);
      } else {
        assert.equal(outcome.correct, false, where(`${kind} → ${route} should be wrong`));
        assert.ok(outcome.minutes > 0 || outcome.stake || outcome.exposed, where(`${kind} → ${route} is wrong but costs nothing`));
      }
    }
  }

  // By hand: the daily missions across the first days, a review day, and practice.
  const content = pack.content;
  assert.equal(new Set(content.concepts).size, content.concepts.length);
  for (const concept of content.concepts) {
    const note = content.conceptNotes[concept];
    assert.ok(note && note.title && note.note && note.examTerm, where(`concept ${concept} needs a teaching note`));
    assert.ok(pack.objectives.includes(note.objective), where(`concept ${concept} maps to ${note.objective}, not one of the mission's objectives`));
  }
  assert.deepEqual([...new Set(content.unlockOrder.flat())].sort(), [...content.concepts].sort(), where("every concept unlocks exactly once"));
  let tickets = 0;
  for (let number = 1; number <= 8; number += 1) {
    for (const seed of [number, 1000 + number]) {
      const plan = engine.planShift(content, engine.emptyShiftState(), number, seed);
      assert.ok(plan.tickets.length >= 3, where(`mission ${number} has too few people`));
      for (const ticket of plan.tickets) {
        assert.equal(ticket.kind, "single", where("tickets route one item each"));
        assert.ok(ticket.customer && ticket.line, where("every ticket needs a person and their line"));
        for (const item of ticket.items) { routeItem(item); tickets += 1; }
        if (pack.context) for (const paper of pack.context(ticket)) assert.ok(paper.title && paper.text, where("context papers need a title and text"));
      }
    }
  }

  // Questions after a daily mission.
  const questions = content.proofQuestions;
  assert.ok(questions.length >= 8, where("at least 8 exam-style questions"));
  assert.equal(new Set(questions.map(({ id }) => id)).size, questions.length, where("question ids repeat"));
  let multi = 0;
  for (const question of questions) {
    assert.ok(question.id.startsWith(pack.id + "-q-"), where(`question ids start with ${pack.id}-q-`));
    assert.ok(pack.objectives.includes(question.objective), where(`${question.id} is on ${question.objective}`));
    if (checkQuestion(question, where, pack)) multi += 1;
  }
  // Scoring is all-or-nothing on every shape (lib/shifts/engine.ts proofRight).
  for (const question of questions) {
    const keys = engine.proofKeys(question);
    assert.ok(engine.proofRight(question, keys), where(`${question.id}: the right keys don't score`));
    assert.ok(!engine.proofRight(question, keys.slice(0, -1).concat(question.options.find(([key]) => !keys.includes(key))[0])), where(`${question.id}: a wrong pick scores`));
    if (keys.length > 1) assert.ok(!engine.proofRight(question, keys.slice(1)), where(`${question.id}: a partial answer scores`));
  }

  // Claude's rules on a normal day and the big day.
  const normal = pack.day.normal();
  const big = pack.day.big();
  assert.deepEqual(JSON.parse(JSON.stringify(pack.day.big())), JSON.parse(JSON.stringify(big)), where("the big day is deterministic"));
  for (const { item } of [...normal, ...big]) routeItem(item);
  for (const kind of kinds) assert.ok(seenKinds.has(kind), where(`no item of kind ${kind} ever arrives`));
  const bigKinds = new Set();
  const walk = (item) => { bigKinds.add(pack.rules.kindOf(item)); const next = pack.consequence(item, sound[pack.rules.kindOf(item)]).follow; if (next) walk(next); };
  big.forEach(({ item }) => walk(item));
  for (const kind of kinds) assert.ok(bigKinds.has(kind), where(`the big day has no ${kind}`));
  assert.ok(big.length >= 18 && big.length <= 40, where("the big day serves 18 to 40 people"));
  const normalRun = kit.runDay(pack, sound, normal);
  assert.equal(normalRun.correct, normalRun.served, where("sound rules get every normal-day person right"));
  const held = kit.runDay(pack, sound, big, pack.day.limits);
  assert.ok(held.passed, where(`sound rules don't hold the big day: ${held.goals.filter((goal) => !goal.passed).map(({ label }) => label).join("; ")} (staff ${held.staffMinutes}, spend ${held.spendCents})`));
  const old = kit.runDay(pack, kit.replacedRules(pack), big, pack.day.limits);
  assert.ok(!old.passed && old.correct < old.served, where("the replaced system should fail the big day"));
  let wrong = 0;
  for (const kind of kinds) for (const route of routeIds.filter((route) => route !== sound[kind])) {
    wrong += 1;
    const day = kit.runDay(pack, { ...sound, [kind]: route }, big, pack.day.limits);
    assert.ok(!day.passed, where(`${kind} → ${route} still holds the big day`));
  }
  // The limits mean something: sound rules use at least half of each.
  assert.ok(held.staffMinutes >= pack.day.limits.staffMinutes / 2, where(`staff limit ${pack.day.limits.staffMinutes} is loose (sound rules use ${held.staffMinutes})`));
  assert.ok(pack.day.spend === false || held.spendCents >= pack.day.limits.spendCents / 2, where(`spend limit ${pack.day.limits.spendCents} is loose (sound rules use ${held.spendCents})`));

  // The briefing and on-screen guide (components/missions/briefing.tsx): every stage briefed before its work, in a few
  // short learner-paced beats, with a one-sentence goal and a handful of steps pinned above the work.
  const words = (text) => text.trim().split(/\s+/).length;
  assert.ok(pack.guide, where("needs a guide: hand, setup and bigDay briefings and steps"));
  for (const stage of ["hand", "setup", "bigDay"]) {
    const guide = pack.guide[stage];
    assert.ok(guide && guide.name && guide.goal, where(`guide.${stage} needs a name and a goal`));
    assert.ok(words(guide.goal) <= 32, where(`guide.${stage}.goal is over 32 words`));
    assert.ok(guide.talk.length >= 2 && guide.talk.length <= 4, where(`guide.${stage} briefing has 2 to 4 beats`));
    for (const { line, reply } of guide.talk) {
      assert.ok(line && words(line) <= 55, where(`guide.${stage} line is over 55 words: ${line.slice(0, 60)}`));
      assert.ok(reply && words(reply) <= 8, where(`guide.${stage} reply is over 8 words: ${reply}`));
    }
    assert.ok(guide.steps.length >= 2 && guide.steps.length <= 5, where(`guide.${stage} has 2 to 5 steps`));
    for (const step of guide.steps) assert.ok(words(step) <= 28, where(`guide.${stage} step is over 28 words: ${step.slice(0, 60)}`));
  }

  // Words: missions, not cases; no unfinished placeholders.
  for (const text of strings({ copy: pack.copy, rules: pack.rules.intro, day: [pack.day.brief, pack.day.held, pack.day.missed], notes: content.conceptNotes, guide: pack.guide })) {
    assert.ok(!/\bcases?\b/i.test(text.replace(/\bin case\b/gi, "")), where(`say "mission", not "case": ${text.slice(0, 80)}`));
    assert.ok(!/TODO|lorem|\$X\b/.test(text), where(`placeholder text: ${text.slice(0, 80)}`));
  }
  report.push(`${pack.id} (${kinds.length} kinds, ${wrong} wrong rules fail, ${tickets} items, ${questions.length} questions${multi ? ` (${multi} choose-several)` : ""}, held at ${held.staffMinutes}/${pack.day.limits.staffMinutes} min and ${held.spendCents}/${pack.day.limits.spendCents}¢)`);
}
// The lineup the pathway merges by (lib/missions/lineup.ts) names exactly these packs, their kept missions and replacements.
if (!process.argv.slice(2).length) {
  const { lineup } = require(path.join(root, "lib/missions/lineup.ts"));
  assert.deepEqual(lineup.map(({ packId, missionId, replaces, title }) => ({ packId, missionId, replaces: [...replaces], title })),
    packs.map(({ id, missionId, replaces, title }) => ({ packId: id, missionId, replaces: [...replaces], title })), "lineup.ts matches the packs");
}
// City impact: a held big day counts against what the building did before, on the same people.
{
  const { cityImpact } = require(path.join(root, "lib/city-impact.ts"));
  const pack = packs[0];
  const held = kit.runDay(pack, kit.soundRules(pack), pack.day.big(), pack.day.limits);
  const old = kit.runDay(pack, kit.replacedRules(pack), pack.day.big(), pack.day.limits);
  const tally = (day) => ({ served: day.served, correct: day.correct, staffMinutes: day.staffMinutes, spendCents: day.spendCents, stake: day.stake });
  const run = { id: "big-1", day: "big", date: "2026-11-26", passed: true, ...tally(held), baseline: tally(old) };
  const impact = cityImpact({ policy: null, shifts: [], missions: [], buildings: [{ id: pack.id, place: pack.building, title: pack.title, dayName: pack.day.name, stakeLabel: pack.copy.stakeLabel, replacedName: pack.day.replacedName, run }] });
  assert.equal(impact.sources.length, 1);
  assert.equal(impact.totals.wrongAnswers, (old.served - old.correct) - 0);
  assert.equal(impact.totals.staffMinutes, old.staffMinutes - held.staffMinutes);
}
console.log(`Missions · ${report.join(" · ")}`);
