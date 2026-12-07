// Jefferson Market Hall's two editions (lib/missions/bulletin-request.ts; brief research/mission-briefs/market-bulletin.md).
// Stage 1: every place on the composing bench is a pack route; each strip's family offers three answers with the right
// one among them, the right label is never strictly the longest, the right answer moves through all three places, no hint
// shares four words in a row with it, every wrong answer has a miss note built from the strip, the person at the bench
// speaks in at least three voices per kind and proposes the right move 30 to 60% of the time, nobody names themselves,
// and no surface rule (longest or shortest label, words shared with the speaker or the evidence, a fixed place, following
// the person's proposal) finds the right answer on more than 70% of a kind's strips. Stage 2: the sound request card
// sends every strip its right way and a normal Friday clean; every wrong option has a blame line; one-pass is announced
// only when the card says to summarize every form. Stage 3: the sound card holds Holiday Monday; the old request fails it
// (vendors at Dock B, at last season's times, editions out unsigned); every single change to the sound card fails it; times
// typed into the card pass a normal Friday and fail the holiday. The exam items: keys spread, the key strictly longest on at
// most a quarter, every kind has one.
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

const root = process.env.BULLETIN_ROOT ?? path.join(__dirname, "..");
const bench = require(path.join(root, "lib/missions/bulletin-request.ts"));
const { marketBulletin: pack, stripFor, friday, holiday } = require(path.join(root, "lib/missions/packs/market-bulletin.ts"));

const words = (text) => text.split(/\s+/).filter(Boolean).length;
const tokens = (text) => text.toLowerCase().replace(/[^a-z0-9:.-]+/g, " ").split(/\s+/).filter(Boolean);
const sharesRun = (left, right, size = 4) => {
  const a = tokens(left), b = tokens(right).join(" ");
  for (let at = 0; at + size <= a.length; at += 1) if (` ${b} `.includes(` ${a.slice(at, at + size).join(" ")} `)) return a.slice(at, at + size).join(" ");
  return null;
};

const routeIds = pack.routes.map(({ id }) => id);
assert.deepEqual(bench.places.map(({ route }) => route).sort(), [...routeIds].sort(), "every bench place is a pack route, and every route is a place");

// ---- Stage 1, over every strip --------------------------------------------------------------------------------------
const stop = new Set("a an the in to of it its it's and or for on with is are be at by that this his her my our i i'd i'll i'm from as so not no each any all".split(" "));
const cueTokens = (text) => text.toLowerCase().replace(/[“”‘’"'`(),.:;?!/*~@$<>=-]/g, " ").split(/\s+/).filter((word) => word && !stop.has(word));
const overlap = (a, b) => { const seen = new Set(cueTokens(b)); return cueTokens(a).filter((word) => seen.has(word)).length; };
const best = (values) => { const top = Math.max(...values); return values.flatMap((value, index) => value === top ? [index] : []); };
const evidenceText = (strip) => { const e = bench.evidenceOf(strip); return [e.kind, e.headline, ...e.lines.flat()].join(" "); };
const cueRules = {
  "longest label": (card) => best(card.answers.map(({ label }) => words(label))),
  "shortest label": (card) => best(card.answers.map(({ label }) => -words(label))),
  "most words shared with the speaker": (card) => best(card.answers.map((a) => overlap(`${a.label} ${a.detail}`, card.line))),
  "fewest words shared with the speaker": (card) => best(card.answers.map((a) => -overlap(`${a.label} ${a.detail}`, card.line))),
  "most words shared with the evidence": (card) => best(card.answers.map((a) => overlap(`${a.label} ${a.detail}`, card.evidence))),
  "fewest words shared with the evidence": (card) => best(card.answers.map((a) => -overlap(`${a.label} ${a.detail}`, card.evidence))),
  "the first place": () => [0], "the middle place": () => [1], "the last place": () => [2],
  "the person's proposal": (card) => card.proposal === null ? [0, 1, 2] : [card.answers.findIndex(({ route }) => route === card.proposal)],
};
const groups = new Map();
const facts = new Map();
const slotsHeld = [0, 0, 0];
let strips = 0;
const screenWords = [];
for (const kind of pack.content.concepts) {
  const kindSlots = new Set(), voices = new Set();
  let proposed = 0, proposedRight = 0;
  for (const day of [friday, holiday]) for (let pick = 0; pick < 24; pick += 1) {
    const strip = stripFor(kind, pick, day);
    const name = `${kind} (${day.day}, ${pick})`;
    // Whoever speaks at the bench explains the result (TalkHand's why), so it's their name that must never appear.
    const explainer = bench.explainerOf(strip);
    strips += 1;
    const right = pack.correctRoute(strip);
    assert.ok(bench.places.some(({ route }) => route === right), `${name}: the right place is on the bench`);
    assert.equal(bench.routeOnCard(strip, bench.soundCard), right, `${name}: the sound card sends it right`);
    assert.equal(bench.routeOnCard(strip, bench.oldCard), pack.replacedRoute(strip), `${name}: the old card is the replaced system`);

    const answers = bench.answersFor(strip);
    assert.equal(answers.length, 3, `${name}: three answers`);
    assert.equal(answers[0].route, right, `${name}: the right answer is among them`);
    assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${name}: three different answers`);
    assert.equal(new Set(answers.map(({ label }) => label)).size, 3, `${name}: three different labels`);
    for (const answer of answers) {
      assert.ok(answer.label && answer.detail, `${name}: every answer has a label and a detail`);
      const outcome = pack.consequence(strip, answer.route);
      assert.equal(outcome.correct, answer.route === right, `${name} → ${answer.route}: judged ${answer.route === right ? "right" : "wrong"}`);
      assert.ok(outcome.text.length <= 220, `${name} → ${answer.route}: the outcome runs under 220 characters`);
      if (answer.route !== right) {
        const note = bench.missNoteOf(strip, answer.route);
        assert.ok(note && /Cost: \d+ minutes of /.test(note), `${name} → ${answer.route}: a miss note with its cost`);
        assert.ok(note.includes(`Cost: ${outcome.minutes} minutes`), `${name} → ${answer.route}: the miss note's cost is the outcome's minutes`);
        assert.ok(!new RegExp(`\\b${explainer}\\b`).test(note), `${name} → ${answer.route}: ${explainer} never names themselves`);
      }
    }
    const longest = Math.max(...answers.slice(1).map(({ label }) => words(label)));
    assert.ok(words(answers[0].label) <= longest, `${name}: the right label is strictly the longest (${answers[0].label})`);
    for (const hint of bench.hintsOf(strip)) for (const text of [answers[0].label, answers[0].detail]) {
      const shared = sharesRun(hint, text);
      assert.ok(!shared, `${name}: a hint shares "${shared}" with the right answer`);
    }
    const evidence = bench.evidenceOf(strip);
    assert.ok(evidence.lines.length <= 2, `${name}: at most two facts in the box`);
    const { who, line } = bench.speakerOf(strip);
    assert.ok(!new RegExp(`\\b${who}\\b`).test(line), `${name}: ${who} never names themselves`);
    voices.add(line);
    const proposal = bench.proposalOf(strip);
    if (proposal !== null) {
      assert.ok(answers.some(({ route }) => route === proposal), `${name}: the proposal is one of the answers`);
      proposed += 1;
      if (proposal === right) proposedRight += 1;
    }
    const arranged = bench.arrangedAnswers(strip);
    const slot = arranged.findIndex(({ route }) => route === right);
    slotsHeld[slot] += 1;
    kindSlots.add(slot);
    const card = { answers: arranged, slot, line, evidence: evidenceText(strip), proposal };
    for (const group of [kind, `family ${bench.familyOf(strip)}`]) { if (!groups.has(group)) groups.set(group, []); groups.get(group).push(card); }
    // The person's word on their own proposal: every move after a proposal gets one, in their voice.
    for (const answer of answers) {
      const stand = bench.standOf(strip, answer.route);
      assert.equal(!!stand, proposal !== null, `${name} → ${answer.route}: the proposal is answered after the move`);
      const said = answer.route === right ? bench.rightNoteOf(strip) : bench.missNoteOf(strip, answer.route);
      assert.ok(said.startsWith(stand), `${name} → ${answer.route}: the result opens with the person's word on their proposal`);
    }
    // Facts on the face of the box, for the content-level lookups below.
    const family = bench.familyOf(strip);
    if (!facts.has(family)) facts.set(family, []);
    facts.get(family).push({ right, lines: evidence.lines, kind, counter: pack.counterVariant ? pack.counterVariant(strip) : false });
    if (pick < 3 && day === friday) screenWords.push({ name, count: words(line) + words(evidence.kind) + words(evidence.headline ?? "") + evidence.lines.reduce((sum, [a, b]) => sum + words(a) + words(b), 0)
      + words(bench.questionOf(strip)) + answers.reduce((sum, { label, detail }) => sum + words(label) + words(detail), 0) });
  }
  assert.ok(kindSlots.size === 3, `${kind}: the right answer sits in all three places`);
  for (const text of [bench.rules[kind]]) assert.ok(!/\b(Inez|Marta)\b/.test(text), `${kind}: nobody names themselves in the rule`);
  assert.ok(voices.size >= 3, `${kind}: at least three voices at the bench (${voices.size})`);
  const share = proposedRight / proposed;
  assert.ok(proposed > 0 && share >= .3 && share <= .6, `${kind}: proposals are right ${Math.round(100 * share)}% of the time`);

}
for (const count of slotsHeld) assert.ok(count <= strips / 2, `no place holds the right answer on more than half the strips (${slotsHeld})`);
let worst = { score: 0 };
for (const [group, set] of groups) for (const [rule, pickOf] of Object.entries(cueRules)) {
  const score = set.reduce((sum, card) => { const chosen = pickOf(card); return sum + (chosen.includes(card.slot) ? 1 / chosen.length : 0); }, 0) / set.length;
  assert.ok(score <= .7, `${group}: "${rule}" finds the right answer on ${Math.round(100 * score)}% of strips`);
  if (score > worst.score) worst = { score, group, rule };
}
// ---- Stage 1, content: no dead answers, and no single fact on the face of the box decides a family ----------------
// A learner who reads one labelled fact (or skips the answer that is never right) must not be able to place a family's
// strips: every answer a family offers is right on at least a tenth of its strips, and in the time, form and reader
// families no one fact line, read as a lookup table (value → the answer most often right with it), places more than 80%.
let lookupWorst = { score: 0 };
for (const [family, set] of facts) {
  const offered = { time: ["both", "inez", "cut"], form: ["both", "inez", "cut"], reader: ["vendor", "staff", "both"], fix: ["request", "inez", "redo"] }[family];
  for (const route of offered) {
    const share = set.filter(({ right }) => right === route).length / set.length;
    assert.ok(share >= .1, `family ${family}: “${route}” is right on ${Math.round(100 * share)}% of its strips (a dead answer)`);
  }
  // The fix family's facts are the diagnosis itself (what Claude was asked, what it drafted from, when): each kind there
  // is its own situation, so only its dead answers are checked.
  // But the Timing row alone must not say "Inez fixes it": a draft missing the cutoff can show it too (signed days before).
  if (family === "fix") {
    const timed = new Set(set.filter(({ lines }) => lines.some(([label]) => label === "Timing")).map(({ right }) => right));
    assert.ok(timed.size > 1, `family fix: a Timing row always means “${[...timed][0]}”`);
    continue;
  }
  const labels = new Set(set.flatMap(({ lines }) => lines.map(([label]) => label)));
  for (const label of labels) {
    const table = new Map();
    for (const { right, lines } of set) {
      const value = lines.find(([name]) => name === label)?.[1].replace(/\b(V-\d+|\d+:\d+)\b/g, "#") ?? "(none)";
      const row = table.get(value) ?? new Map();
      row.set(right, (row.get(right) ?? 0) + 1);
      table.set(value, row);
    }
    const placed = [...table.values()].reduce((sum, row) => sum + Math.max(...row.values()), 0) / set.length;
    assert.ok(placed <= .8, `family ${family}: the fact “${label}” alone places ${Math.round(100 * placed)}% of its strips`);
    if (placed > lookupWorst.score) lookupWorst = { score: placed, family, label };
  }
}
// The request's last line, as the strip shows it, is the old request's last line, word for word.
const ending = bench.evidenceOf(stripFor("no-destination", 0)).headline.replace(/[“”]/g, "");
assert.ok(pack.content && require(path.join(root, "lib/missions/packs/market-bulletin.ts")).oldRequest.endsWith(ending), `the request's last line (${ending}) is the old request's`);

const tallest = screenWords.reduce((top, entry) => entry.count > top.count ? entry : top);
assert.ok(tallest.count <= 104, `${tallest.name}: the work screen's speaker, box, question and answers run to ${tallest.count} words`);

// ---- Stage 2: the request card ----------------------------------------------------------------------------------------
for (const slot of bench.slots) for (const option of slot.options) {
  if (option.id === bench.soundCard[slot.id]) continue;
  assert.ok(bench.blame[slot.id][option.id], `${slot.id} → ${option.id}: a blame line in the card's words`);
}
for (const unsigned of bench.slotFor("unsigned").options) for (const steps of bench.slotFor("steps").options) {
  const card = { ...bench.soundCard, unsigned: unsigned.id, steps: steps.id };
  const route = bench.routeOnCard(stripFor("one-pass", 0), card);
  if (route === "both") assert.equal(unsigned.id, "announce", `one-pass is announced only when the card summarizes every form (${unsigned.id}, ${steps.id})`);
}
const normal = bench.playCard(bench.soundCard, bench.normalFriday());
assert.equal(normal.correct, normal.served, "the sound card gets a normal Friday right");

// ---- Stage 3: Holiday Monday ------------------------------------------------------------------------------------------
const big = bench.holidayMonday();
const limits = pack.day.limits;
const sound = bench.playCard(bench.soundCard, big, limits);
assert.ok(sound.passed, `the sound card holds Holiday Monday (${sound.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; ")})`);
assert.ok(sound.staffMinutes >= 18 && sound.staffMinutes <= 24, `the sound card lands in the guess's middle band (${sound.staffMinutes} min)`);
const soundArrivals = bench.arrivalsOf(sound.steps, bench.soundCard);
assert.ok(soundArrivals.onTime > 0 && !soundArrivals.early && !soundArrivals.late && !soundArrivals.dock && soundArrivals.crew && !soundArrivals.unsigned, "on the sound card every vendor is at the gate on time and staff are at the dock");

const old = bench.playCard(bench.oldCard, big, limits);
assert.ok(!old.passed && old.stake > 0, "the old request fails Holiday Monday");
const oldArrivals = bench.arrivalsOf(old.steps, bench.oldCard);
assert.ok(oldArrivals.dock > 0 && oldArrivals.late > 0 && oldArrivals.unsigned, "the old request sends vendors to Dock B and at last season's times, and the editions out unsigned");

let changes = 0;
for (const slot of bench.slots) for (const option of slot.options) {
  if (option.id === bench.soundCard[slot.id]) continue;
  changes += 1;
  const card = { ...bench.soundCard, [slot.id]: option.id };
  const result = bench.playCard(card, big, limits);
  assert.ok(!result.passed, `${slot.id} → ${option.id} fails Holiday Monday`);
  for (const step of result.steps.filter(({ correct }) => !correct)) {
    assert.equal(bench.slotOf(step.actions[0].item, card), slot.id, `${slot.id} → ${option.id}: a wrong strip points to the line that sent it`);
  }
}
const typed = { ...bench.soundCard, source: "typed" };
assert.equal(bench.playCard(typed, bench.normalFriday()).correct, normal.served, "times typed into the card pass a normal Friday");
const typedDay = bench.playCard(typed, big, limits);
assert.ok(!typedDay.passed && bench.arrivalsOf(typedDay.steps, typed).early > 0, "and send vendors early to a shut gate on Holiday Monday");

assert.deepEqual(bench.parseCard(JSON.parse(JSON.stringify(bench.soundCard))), bench.soundCard);
assert.equal(bench.parseCard({ ...bench.soundCard, steps: "nonsense" }), null);
const rules = bench.kindRules(bench.soundCard);
for (const { id, sample } of pack.rules.kinds) assert.equal(rules[id], pack.correctRoute(sample), `kind rules: ${id}`);
const editions = bench.editionsOf(bench.placedOf(sound.steps));
assert.ok(editions.vendor.length && editions.staff.length && editions.tray > 0 && editions.vendor.every(({ mark }) => !mark));
assert.ok(bench.editionsOf(bench.placedOf(old.steps)).vendor.some(({ mark }) => mark === "dock"), "the old request posts the dock in the vendor edition");

// ---- The exam items -------------------------------------------------------------------------------------------------
const items = pack.content.proofQuestions;
const keys = {};
let strictlyLongest = 0, chooseTwo = 0;
for (const item of items) {
  const right = Array.isArray(item.correct) ? item.correct : [item.correct];
  if (right.length > 1) chooseTwo += 1;
  for (const key of right) keys[key] = (keys[key] ?? 0) + 1;
  const length = (key) => words(item.options.find(([id]) => id === key)[1]);
  const others = item.options.filter(([id]) => !right.includes(id)).map(([id]) => length(id));
  if (right.some((key) => length(key) > Math.max(...others))) strictlyLongest += 1;
  assert.ok(pack.objectives.includes(item.objective), `${item.id}: its objective is the pack's`);
}
for (const kind of pack.content.concepts) assert.ok(items.some(({ concept }) => concept === kind), `${kind}: at least one exam item`);
// Echo: the key must not be the option that shares the most content words with the stem on more than a quarter of items.
let echoed = 0;
for (const item of items) {
  const right = Array.isArray(item.correct) ? item.correct : [item.correct];
  const shared = item.options.map(([id, text]) => [id, overlap(text, item.prompt)]);
  const top = Math.max(...shared.filter(([id]) => !right.includes(id)).map(([, count]) => count));
  if (shared.some(([id, count]) => right.includes(id) && count > top)) echoed += 1;
}
assert.ok(echoed <= items.length / 4, `the key shares the most words with the stem on ${echoed} of ${items.length} items`);
assert.ok(strictlyLongest <= items.length / 4, `the key is strictly the longest option on ${strictlyLongest} of ${items.length} items`);
assert.ok(chooseTwo >= 1 && chooseTwo <= 2, `one or two choose-two items (${chooseTwo})`);
assert.ok(Object.keys(keys).length >= 4 && Math.max(...Object.values(keys)) <= Math.ceil(items.length / 3), `keys spread across letters (${JSON.stringify(keys)})`);

console.log(`Two editions · ${bench.places.length} bench places, each a pack route · ${strips} strips: no surface rule above ${Math.round(100 * worst.score)}% (${worst.group}, ${worst.rule}), no one fact above ${Math.round(100 * lookupWorst.score)}% (${lookupWorst.family}, ${lookupWorst.label}), right answer by place ${slotsHeld.join("/")}, work screens ${screenWords.map(({ count }) => count).join(", ")} words · the sound card holds Holiday Monday (${sound.staffMinutes}/${limits.staffMinutes} min) · the old request fails (${oldArrivals.dock} at Dock B, ${oldArrivals.late + oldArrivals.early} at the wrong time, sent unsigned, ${old.staffMinutes} min) · all ${changes} single changes to the card fail · typed times pass Friday and fail the holiday · ${items.length} exam items, keys ${JSON.stringify(keys)}, key strictly longest on ${strictlyLongest}, key the top stem echo on ${echoed}.`);
