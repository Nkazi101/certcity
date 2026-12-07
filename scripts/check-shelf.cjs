// Washington Avenue Printworks file shelf (lib/missions/file-shelf.ts, lib/missions/packs/printworks.ts):
//   places: every answer lives somewhere, and the reach claims the room shows hold (a broad glob and a tests-folder
//     CLAUDE.md both light billing, whose tests folder they also reach; CLAUDE.local.md reaches only Riley's press and is dark at night, a copy in each
//     person's file reaches both presses but not CI);
//   stage 1: on every card (every kind and every twist, picks 0–11) the right answer is offered, every offered answer has its own
//     consequence and miss note, the right label is never strictly the longest, the right answer moves through the
//     three places (no slot over half the cards, every kind in at least two), no hint shares four words in a row with
//     the right answer, "put it in CLAUDE.md" is right on at least three kinds of card and wrong on others, and no simple
//     surface rule (longest or shortest label, most words shared with the speaker or the evidence, fewest shared) finds
//     the right answer on more than 70% of a kind's cards (85% for a single twist);
//   stage 2: every page option has its own consequence on every variant, the old setup is an option or a "today" note,
//     and the saved homes never make a wrong answer look right;
//   explainers never name themselves; filed right, no card is reprinted; election week holds on the sound files while
//     the old setup fills the reprint bin.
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
const shelf = require(path.join(root, "lib/missions/file-shelf.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { printworks: pack, needFor, twistFor, twistKind, twistsOf, hasOwnConsequence } = require(path.join(root, "lib/missions/packs/printworks.ts"));

const words = (text) => text.split(/\s+/).filter(Boolean).length;
const tokens = (text) => text.toLowerCase().replace(/[^a-z0-9*/.~ -]+/g, " ").split(/\s+/).filter(Boolean);
const sharesRun = (left, right, size = 4) => {
  const a = tokens(left), b = tokens(right).join(" ");
  for (let at = 0; at + size <= a.length; at += 1) if (` ${b} `.includes(` ${a.slice(at, at + size).join(" ")} `)) return a.slice(at, at + size).join(" ");
  return null;
};

// Places and reach.
const placeNames = Object.keys(shelf.places);
for (const { id } of pack.routes) assert.ok(placeNames.includes(shelf.placeOf(id)), `${id} has a place`);
assert.ok(shelf.reachOf("broad").includes("billing"), "a broad glob lights billing");
assert.ok(shelf.reachOf("subdir").includes("billing"), "a tests-folder CLAUDE.md also loads in billing's tests folder");
assert.ok(!shelf.reachOf("subdir").includes("ci"), "a tests-folder CLAUDE.md never reaches the CI review");
assert.deepEqual(shelf.reachOf("local"), ["day"], "CLAUDE.local.md reaches only Riley's press");
assert.deepEqual(shelf.reachOf("local", true), [], "CLAUDE.local.md is dark at night");
assert.deepEqual([...shelf.reachOf("copies")], ["day", "evening"], "a copy in each person's file reaches both presses, not CI");
assert.deepEqual(shelf.reachOf("personal", true), [], "at night Riley's drawer reaches nothing");
assert.deepEqual([...shelf.reachOf("project")], ["day", "evening", "billing", "ci"], "the shop's CLAUDE.md reaches everywhere");

// Stage 1, over every card: each kind's own cards, then each twist (a card that looks like one kind and is judged as another).
const stop = new Set("a an the in to of it its it's and or for on with is are be at by that this his her my our i i'd i'll i'm from as so not no each any all".split(" "));
const cueTokens = (text) => text.toLowerCase().replace(/[“”‘’"'`(),.:;?!/*~@$<>=-]/g, " ").split(/\s+/).filter((word) => word && !stop.has(word));
const overlap = (a, b) => { const seen = new Set(cueTokens(b)); return cueTokens(a).filter((word) => seen.has(word)).length; };
const best = (values) => { const top = Math.max(...values); const at = values.flatMap((value, index) => value === top ? [index] : []); return at; };
const evidenceText = (need) => { const e = shelf.evidenceOf(need); return [e.kind, e.headline, ...e.lines.flat()].join(" "); };
const cueRules = {
  "longest label": (card) => best(card.answers.map(({ label }) => words(label))),
  "shortest label": (card) => best(card.answers.map(({ label }) => -words(label))),
  "most words shared with the speaker": (card) => best(card.answers.map((a) => overlap(`${a.label} ${a.detail}`, card.line))),
  "fewest words shared with the speaker": (card) => best(card.answers.map((a) => -overlap(`${a.label} ${a.detail}`, card.line))),
  "most words shared with the evidence": (card) => best(card.answers.map((a) => overlap(`${a.label} ${a.detail}`, card.evidence))),
  "fewest words shared with the evidence": (card) => best(card.answers.map((a) => -overlap(`${a.label} ${a.detail}`, card.evidence))),
};
const cueGroups = new Map();
const slots = [0, 0, 0];
const projectOffered = new Set();
const projectRight = new Set();
let cards = 0;
const looksLike = (twist) => Object.entries(twistsOf).find(([, list]) => list.includes(twist))[0];
const decks = [
  ...pack.content.concepts.map((kind) => ({ id: kind, look: kind, make: (pick) => needFor(kind, pick) })),
  ...Object.keys(twistKind).map((twist) => ({ id: `twist ${twist}`, look: looksLike(twist), make: (pick) => twistFor(twist, pick) })),
];
for (const deck of decks) {
  const kindSlots = new Set();
  for (let pick = 0; pick < 12; pick += 1) {
    const need = deck.make(pick);
    const kind = need.kind;
    const name = deck.id;
    cards += 1;
    const right = pack.correctRoute(need);
    const answers = shelf.answersFor(need);
    assert.equal(answers.length, 3, `${name}: three answers`);
    assert.equal(answers[0].route, right, `${name}: the right answer comes first before rotation`);
    assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${name}: three different answers`);
    for (const answer of answers) {
      assert.ok(answer.label && answer.detail, `${name}: every answer has a label and a detail`);
      assert.ok(placeNames.includes(shelf.placeOf(answer.route)), `${name} → ${answer.route}: every answer has a place`);
      assert.ok(hasOwnConsequence(need, answer.route), `${name} v${pick} → ${answer.route}: an offered answer has its own consequence`);
      const outcome = pack.consequence(need, answer.route);
      assert.equal(outcome.correct, answer.route === right, `${name} → ${answer.route}: judged ${answer.route === right ? "right" : "wrong"}`);
      if (answer.route !== right) assert.ok(shelf.missNoteOf(need, answer.route), `${name} → ${answer.route}: a miss note built from this card`);
      if (answer.route === "project") projectOffered.add(name);
    }
    if (right === "project") projectRight.add(name);
    const longest = Math.max(...answers.slice(1).map(({ label }) => words(label)));
    assert.ok(words(answers[0].label) <= longest, `${name} v${pick}: the right label is the longest (${answers[0].label})`);
    const arranged = shelf.arrangedAnswers(need);
    const slot = arranged.findIndex(({ route }) => route === right);
    slots[slot] += 1;
    kindSlots.add(slot);
    for (const hint of shelf.hintsOf(need)) for (const text of [answers[0].label, answers[0].detail]) {
      const shared = sharesRun(hint, text);
      assert.ok(!shared, `${name}: a hint shares "${shared}" with the right answer`);
    }
    assert.equal(shelf.sheetOf(pack.consequence(need, right)), "good", `${name}: filing it right never makes a reprint`);
    if (["drift", "hung", "self-review"].includes(kind)) for (const answer of [null, ...answers.map(({ route }) => route)]) assert.ok(shelf.kioskOf(need, answer), `${name}: the kiosk shows the job`);
    const card = { answers: arranged, slot, line: need.line, evidence: evidenceText(need) };
    for (const group of [deck.id, `looks like ${deck.look}`]) { if (!cueGroups.has(group)) cueGroups.set(group, []); cueGroups.get(group).push(card); }
  }
  assert.ok(kindSlots.size >= 2, `${deck.id}: the right answer sits in at least two places`);
}
for (const count of slots) assert.ok(count <= cards / 2, `no place holds the right answer on more than half the cards (${slots})`);
assert.ok(projectRight.size >= 3 && projectOffered.size > projectRight.size, `"the shop's CLAUDE.md" is right on ${projectRight.size} kinds of card and offered on ${projectOffered.size}`);
let worstCue = { score: 0 };
for (const [group, set] of cueGroups) for (const [rule, pickOf] of Object.entries(cueRules)) {
  const score = set.reduce((sum, card) => { const chosen = pickOf(card); return sum + (chosen.includes(card.slot) ? 1 / chosen.length : 0); }, 0) / set.length;
  const limit = group.startsWith("twist ") ? 0.85 : 0.7;
  assert.ok(score <= limit, `${group}: "${rule}" finds the right answer on ${Math.round(100 * score)}% of cards`);
  if (score > worstCue.score) worstCue = { score, group, rule };
}

// The explainer of each kind never names themselves.
for (const kind of pack.content.concepts) {
  const first = pack.people.why(kind).name.split(" ")[0];
  const texts = [pack.content.conceptNotes[kind].note, shelf.ruleOf(kind, needFor(kind, 0)), shelf.ruleOf(kind, needFor(kind, 1)),
    ...[0, 1, 2, 3].flatMap((pick) => shelf.answersFor(needFor(kind, pick)).map(({ route }) => shelf.missNoteOf(needFor(kind, pick), route) ?? ""))];
  for (const text of texts) assert.ok(!new RegExp(`\\b${first}\\b`).test(text), `${kind}: ${first} explains it and is named in "${text.slice(0, 60)}"`);
}
for (const twist of Object.keys(twistKind)) {
  const kind = twistKind[twist];
  const first = pack.people.why(kind).name.split(" ")[0];
  const texts = [0, 1].flatMap((pick) => { const need = twistFor(twist, pick); return [shelf.ruleOf(kind, need), ...shelf.answersFor(need).map(({ route }) => shelf.missNoteOf(need, route) ?? "")]; });
  for (const text of texts) assert.ok(!new RegExp(`\\b${first}\\b`).test(text), `twist ${twist}: ${first} explains it and is named in "${text.slice(0, 60)}"`);
}

// Stage 2: the pages.
const sound = shelf.soundAnswers;
for (const page of shelf.pages) for (const row of page.rows) {
  const sample = pack.rules.kinds.find(({ id }) => id === row.kind).sample;
  const old = pack.replacedRoute(sample);
  assert.ok(row.options.some(({ route }) => route === sound[row.kind]), `${row.kind}: the right answer is on its page`);
  assert.ok(row.today ? row.options.some(({ route }) => route === row.today) && row.today === old : !!row.todayNote, `${row.kind}: the old setup is an option or a today note`);
  if (row.today) assert.ok(!row.todayNote);
  for (const pick of [0, 1, 2, 3]) for (const { route } of row.options) {
    const need = needFor(row.kind, pick);
    assert.ok(hasOwnConsequence(need, route), `${row.kind} v${pick} → ${route}: a page option has its own consequence`);
    const homes = shelf.homeRules({ ...sound, [row.kind]: route });
    assert.ok(pack.routes.some(({ id }) => id === homes[row.kind]), `${row.kind}: saved as one of the seven homes`);
    assert.equal(homes[row.kind] === sound[row.kind], route === sound[row.kind], `${row.kind} → ${route}: the saved homes don't make it look ${route === sound[row.kind] ? "wrong" : "right"}`);
  }
  assert.ok(hasOwnConsequence(needFor(row.kind, 0), old), `${row.kind}: the old setup has its own consequence`);
}
assert.ok(kit.rulesComplete(pack, shelf.homeRules(shelf.oldAnswers)), "the old setup saves as complete homes");

// The day and election week.
const normal = shelf.playShelf(sound, shelf.normalEvening());
assert.equal(normal.correct, normal.served, "the sound files get a normal evening right");
const held = shelf.playShelf(sound, shelf.electionWeek(), pack.day.limits);
assert.ok(held.passed, "the sound files hold election week");
assert.ok(held.steps.every((step) => shelf.sheetForStep(step) === "good"));
const old = shelf.playShelf(shelf.oldAnswers, shelf.electionWeek(), pack.day.limits);
const reprints = old.steps.filter((step) => shelf.sheetForStep(step) === "reprint").length;
assert.ok(!old.passed && reprints > 0, "the old setup fills the reprint bin");
const byGroup = shelf.reprintsByGroup(old);
assert.equal(byGroup.reduce((sum, { count }) => sum + count, 0), old.stake, "the guess counts every reprint once");

console.log(`File shelf · ${cards} cards, three answers each, every offered answer with its own consequence and miss note · right answer by place ${slots.join("/")} · "the shop's CLAUDE.md" right on ${projectRight.size} decks, offered on ${projectOffered.size} · strongest surface cue ${Math.round(100 * worstCue.score)}% (${worstCue.rule}, ${worstCue.group}) · ${shelf.pages.length} pages, saved homes never sounder than the answers · election week holds on the sound files (${held.staffMinutes} min, ${held.spendCents}¢); the old setup reprints ${reprints} of ${old.served} jobs (most from ${byGroup[0].id}).`);
