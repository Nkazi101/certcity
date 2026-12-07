// Washington Avenue Printworks ticker (lib/missions/proof-ticker.ts; design: research/mission-briefs/proof-stream.md).
// By hand: every slip, every seed and every later piece of a cut event offers three answers, each a different pack route,
// the right one exactly once, worded two ways and never in one place on every seed; every wrong answer has a miss note
// built from the slip; the first work screen stays near 110 words. Surface cues fail: no simple rule over what is on the
// screen (the speaker's voice, whose proof it is, the answer's length or place, words shared with the screen, the
// proposal in someone's line) picks the right answer on more than 70% of a family's slips, and a proposal is right on
// 30-60% of the slips that carry one. Every kind has a look-alike in its family whose right answer differs.
// The decoder: each page offers the old console's choice and the right one (not always on top); the sound decoder sends
// every slip on a run right, amounts to the pack's sound rules and holds proof night; the old console is the pack's
// replaced system and fails it; every single change to the sound decoder fails it. The numbers agree: the day's harms as
// TalkHand counts them equal the record's, and the room's board and screens agree with the run.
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
const ticker = require(path.join(root, "lib/missions/proof-ticker.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const engine = require(path.join(root, "lib/shifts/engine.ts"));
const { proofStream: pack, slipFor, seedCount, seedParts, dealtByHand } = require(path.join(root, "lib/missions/packs/proof-stream.ts"));

const routeIds = new Set(pack.routes.map(({ id }) => id));
const words = (text) => String(text).split(/\s+/).filter(Boolean).length;
const chainOf = (item) => { const all = []; for (let slip = item; slip; slip = slip.next) all.push(slip); return all; };
/** A slip as the day by hand deals it (a file edit asks about today's setup, and a "No" is followed by "why not?"). */
const byHand = (kind, pick) => dealtByHand(slipFor(kind, pick));

// ---- By hand ----------------------------------------------------------------------------------------------------------
const firsts = pack.content.concepts.flatMap((kind) => Array.from({ length: seedCount(kind) }, (_, pick) => byHand(kind, pick)));
const all = firsts.flatMap(chainOf);
let longest = 0;
for (const slip of all) {
  const right = pack.correctRoute(slip);
  const answers = ticker.answersOf(slip);
  assert.equal(answers.length, 3, `${slip.kind}: three answers`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${slip.kind}: each answer a different route`);
  assert.ok(answers.every(({ route }) => routeIds.has(route)), `${slip.kind}: answers are pack routes`);
  assert.equal(answers.filter(({ route }) => route === right).length, 1, `${slip.kind} seed ${slip.seed}: the right answer is on offer once`);
  assert.ok(ticker.movesFor(slip).some(({ route }) => route === right), `${slip.kind}: the old panel offers the right move`);
  for (const { route } of answers) if (route !== right) {
    const note = ticker.missOf(slip, route);
    assert.ok(note && note.length < 240, `${slip.kind} → ${route}: a miss note`);
    assert.ok(!/\bNoel\b/.test(note) || ticker.whyOf(slip).name !== "Noel Park", `${slip.kind} → ${route}: Noel never speaks of himself by name: ${note}`);
    assert.ok(!/\bRiley\b/.test(note) || ticker.whyOf(slip).name !== "Riley James", `${slip.kind} → ${route}: Riley never speaks of herself by name: ${note}`);
  }
  assert.equal(ticker.hintsOf(slip).length, 2, `${slip.kind}: two hints`);
  assert.ok(ticker.ruleOf(slip), `${slip.kind}: a rule after a right move`);
  for (const line of [ticker.sayOf(slip), ticker.ruleOf(slip)]) {
    if (ticker.speakerOf(slip).name === "Noel Park") assert.ok(!/\bNoel\b/.test(line), `Noel speaks of himself by name: ${line}`);
    if (ticker.speakerOf(slip).name === "Riley James") assert.ok(!/\bRiley\b/.test(line), `Riley speaks of herself by name: ${line}`);
  }
  // The first work screen: the person, the box (label, headline, at most two facts), the question and the answers.
  const evidence = ticker.evidenceOf(slip, true);
  assert.ok(evidence.facts.length <= 2 && ticker.evidenceOf(slip, false).facts.length <= 2, `${slip.kind}: at most two facts`);
  const count = words(ticker.sayOf(slip)) + words(evidence.kind) + words(evidence.headline.replace(/⏎/g, " ")) + evidence.facts.reduce((sum, [field, value]) => sum + words(field) + words(value), 0)
    + words(ticker.questionOf(slip)) + answers.reduce((sum, { label, detail }) => sum + words(label) + words(detail), 0);
  longest = Math.max(longest, count);
  assert.ok(count <= 105, `${slip.kind} seed ${slip.seed}: ${count} words on the first work screen`);
  assert.ok(ticker.watchOf(slip, right), `${slip.kind}: a watch line`);
}

// Per kind: the right answer worded two ways, in more than one place.
for (const kind of pack.content.concepts) {
  const seeds = all.filter((slip) => slip.kind === kind && !slip.from);
  const right = seeds.map((slip) => ticker.answersOf(slip).find(({ route }) => route === pack.correctRoute(slip)));
  assert.ok(new Set(right.map(({ label }) => label)).size >= 2, `${kind}: the right answer is worded more than one way`);
  const places = seeds.map((slip) => ticker.answersOf(slip).findIndex(({ route }) => route === pack.correctRoute(slip)));
  assert.ok(new Set(places).size >= 2, `${kind}: the right answer moves between places`);
}

// Every kind has a look-alike in its family whose right answer differs (the familiar fix is wrong there).
for (const kind of pack.content.concepts) {
  const mine = all.filter((slip) => slip.kind === kind && !slip.from);
  const family = ticker.familyOf(mine[0]);
  const usual = pack.correctRoute(mine[0]);
  const twins = all.filter((slip) => ticker.familyOf(slip) === family && pack.correctRoute(slip) !== usual);
  assert.ok(twins.length > 0, `${kind}: a look-alike in the ${family} family whose right answer isn't ${usual}`);
}
// The proof tests by hand: the answer turns on whose session it is, not the path alone.
const proofTests = firsts.filter((slip) => slip.kind === "proof-test");
assert.ok(proofTests.some((slip) => pack.correctRoute(slip) === "rule") && proofTests.some((slip) => pack.correctRoute(slip) === "block"), "proof tests by hand: yes on Noel's laptop, no elsewhere");
for (const slip of proofTests) assert.equal(pack.rules.kindOf(slip), pack.correctRoute(slip) === "block" ? "billing" : "proof-test", "a proof test the rule won't reach is decided like billing");
// Every "No" by hand is followed by "why not?", and the two reasons are told apart: the owner on a proof test elsewhere,
// the paths on billing (always on Noel's own laptop, where the owner reason is wrong).
const nos = firsts.filter((slip) => slip.lane === "file" && pack.correctRoute(slip) === "block");
assert.ok(nos.length && nos.every((slip) => slip.next && slip.next.why), "every No is followed by why not");
const whys = nos.map((slip) => slip.next);
assert.ok(whys.some((slip) => slip.kind === "billing" && pack.correctRoute(slip) === "block") && whys.some((slip) => slip.kind === "proof-test" && pack.correctRoute(slip) === "rule"), "both reasons are asked");
for (const slip of whys) assert.equal(pack.rules.kindOf(slip), slip.kind, "a why is decided by its own kind");
assert.ok(firsts.filter((slip) => slip.kind === "billing").every((slip) => slip.who === "Noel Park"), "billing is on Noel's laptop, so the owner reason is wrong there");
// The signal family has the look-alikes the exam tests: a stop sequence that is finished, a stream that closes with no error.
assert.ok(firsts.some((slip) => slip.kind === "stop" && slip.tape.includes("stop_sequence\":\"") && pack.correctRoute(slip) === "final"), "a stop-sequence ending is filed");
assert.ok(firsts.some((slip) => slip.kind === "overloaded" && !slip.tape.includes("error") && pack.correctRoute(slip) === "provisional"), "a closed stream with no error is drafted");
// A ping's distractor is passing it on raw; a key request is turned away even for a signed-in customer.
assert.ok(firsts.filter((slip) => slip.kind === "ping").every((slip) => ticker.answersOf(slip).some(({ route }) => route === "forward")), "a ping offers passing it on");
assert.ok(firsts.some((slip) => slip.key && slip.session && pack.correctRoute(slip) === "block"), "a signed-in page asking for the key is refused");
// Every result line states the cost in minutes when it costs any, so the day's total adds up.
for (const slip of all) for (const { route } of ticker.answersOf(slip)) {
  const outcome = pack.consequence(slip, route);
  if (outcome.minutes) assert.ok(outcome.text.includes(`Follow-up: ${outcome.minutes} minute`), `${slip.kind} → ${route}: the result names its cost`);
}

// ---- Surface cues ---------------------------------------------------------------------------------------------------
const families = ["text", "signal", "browser", "file"];
const cueScores = {};
const stop = new Set("about after again their there these those which while would could should every other being where what with from into this that have will your them they then than only each just slice proof".split(" "));
const content = (text) => new Set(String(text).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((word) => word.length >= 4 && !stop.has(word)));
/** How often the best "if this feature, then that answer" table is right, over a group. */
function bestTable(group, feature) {
  const table = new Map();
  for (const slip of group) {
    const key = feature(slip);
    const counts = table.get(key) ?? new Map();
    const right = pack.correctRoute(slip);
    counts.set(right, (counts.get(right) ?? 0) + 1);
    table.set(key, counts);
  }
  return [...table.values()].reduce((sum, counts) => sum + Math.max(...counts.values()), 0) / group.length;
}
const at = (pickIndex) => (slip) => ticker.answersOf(slip)[pickIndex(ticker.answersOf(slip))].route === pack.correctRoute(slip);
const share = (group, test) => group.filter(test).length / group.length;
for (const family of families) {
  const group = all.filter((slip) => ticker.familyOf(slip) === family);
  const scores = {
    longest: share(group, at((answers) => answers.reduce((best, answer, index) => (answer.label + answer.detail).length > (answers[best].label + answers[best].detail).length ? index : best, 0))),
    shortest: share(group, at((answers) => answers.reduce((best, answer, index) => (answer.label + answer.detail).length < (answers[best].label + answers[best].detail).length ? index : best, 0))),
    first: share(group, at(() => 0)), middle: share(group, at(() => 1)), last: share(group, at(() => 2)),
    // The answer sharing the most words with what's on screen (the line, the facts, the question).
    overlap: share(group, (slip) => {
      const screen = content([ticker.sayOf(slip), ticker.questionOf(slip), ...ticker.evidenceOf(slip).facts.flat()].join(" "));
      const scores = ticker.answersOf(slip).map(({ label, detail }) => [...content(`${label} ${detail}`)].filter((word) => screen.has(word)).length);
      const top = Math.max(...scores);
      const index = ticker.answersOf(slip).findIndex(({ route }) => route === pack.correctRoute(slip));
      return top > 0 && scores[index] === top && scores.filter((score) => score === top).length === 1;
    }),
    // Tables over things on screen that don't decide the answer.
    voice: bestTable(group, (slip) => slip.from ? "piece" : seedParts(slip.kind, slip.seed).voice),
    whose: bestTable(group, (slip) => slip.who),
    job: bestTable(group, (slip) => slip.job),
    papers: bestTable(group, (slip) => ticker.evidenceOf(slip).papers.length),
    speaker: bestTable(group, (slip) => ticker.sayOf(slip).split(" ").slice(0, 3).join(" ")),
    // Text: how long the slice is, and how many event: lines it has (the end of the slice decides, not its size). Other
    // families are told apart by the event's name, which is the rule, so their sizes are not cues.
    ...(family === "text" ? { size: bestTable(group, (slip) => Math.min(4, Math.floor(slip.tape.length / 40))),
      events: bestTable(group, (slip) => (slip.tape.match(/event: /g) ?? []).length) } : {}),
  };
  for (const [name, value] of Object.entries(scores)) {
    cueScores[`${family}.${name}`] = value;
    assert.ok(value <= .7, `${family}: surface cue "${name}" picks the right answer on ${Math.round(value * 100)}% of ${group.length} slips`);
  }
}
// Later pieces of a cut event: "it's the end now" must not be a safe bet.
const pieces = all.filter((slip) => slip.from);
cueScores["pieces.print"] = share(pieces, (slip) => pack.correctRoute(slip) === "print");
assert.ok(cueScores["pieces.print"] <= .7, `later pieces: "show it" is right on ${Math.round(cueScores["pieces.print"] * 100)}%`);
// The proposal in someone's line, followed blindly: right on 30-60% of the slips that carry one, in every family.
for (const family of families) {
  const pitched = firsts.filter((slip) => ticker.familyOf(slip) === family && ticker.pitchOf(slip));
  const followed = pitched.filter((slip) => ticker.pitchOf(slip) === pack.correctRoute(slip)).length;
  cueScores[`${family}.proposal`] = followed / pitched.length;
  assert.ok(pitched.length >= 4 && followed / pitched.length >= .3 && followed / pitched.length <= .6, `${family}: the proposal is right on ${followed} of ${pitched.length}`);
  assert.ok(pitched.every((slip) => ticker.answersOf(slip).some(({ route }) => route === ticker.pitchOf(slip))), `${family}: every proposal is one of the answers`);
}

// ---- The exam questions: no shortcut by length or by being the only option that names the mechanism ----------------
{
  const single = pack.content.proofQuestions.filter(({ select }) => !select);
  const jargon = /message_stop|message_delta|text_delta|content_block|\.claude|paths|buffer|server|backend|stop_reason/g;
  let longest = 0, named = 0;
  for (const { options, correct } of single) {
    const lengths = options.map(([, text]) => text.length);
    if (options[lengths.indexOf(Math.max(...lengths))][0] === correct) longest += 1;
    const counts = options.map(([, text]) => (text.match(jargon) ?? []).length);
    const top = Math.max(...counts);
    if (counts.filter((count) => count === top).length === 1 && options[counts.indexOf(top)][0] === correct) named += 1;
  }
  cueScores["exam.longest-chars"] = longest / single.length;
  cueScores["exam.only-mechanism"] = named / single.length;
  assert.ok(longest / single.length <= .35, `exam: the key is the longest option on ${longest} of ${single.length}`);
  assert.ok(named / single.length <= .35, `exam: the key alone names the mechanism on ${named} of ${single.length}`);
}

// ---- A day by hand: the numbers agree ---------------------------------------------------------------------------------
for (let number = 1; number <= 6; number += 1) {
  const plan = engine.planShift(pack.content, engine.emptyShiftState(), number, 40 + number);
  const jobs = plan.tickets.map(({ items }) => items[0]).filter((slip) => slip.lane === "tape").map((slip) => slip.who);
  assert.equal(new Set(jobs).size, jobs.length, `day ${number}: each slice is from a different customer's proof`);
  const paths = plan.tickets.map(({ items }) => items[0].path).filter(Boolean);
  assert.equal(new Set(paths).size, paths.length, `day ${number}: each file once`);
  for (const { items } of plan.tickets) if (items[0].lane === "file") assert.ok(items[0].today, "files by hand ask about today's setup");
  // Wrong on every first piece: the harms TalkHand shows equal what the record counts.
  const moves = plan.tickets.map(({ items }) => { const slip = items[0]; return { slip, route: ticker.answersOf(slip).find(({ route }) => route !== pack.correctRoute(slip)).route }; });
  const harms = ticker.harmsOf(moves);
  const counted = moves.reduce((sum, { slip, route }) => { const outcome = pack.consequence(slip, route); return { stake: sum.stake + Number(!!outcome.stake), exposed: sum.exposed + Number(!!outcome.exposed) }; }, { stake: 0, exposed: 0 });
  assert.deepEqual(harms, counted, `day ${number}: the harms agree with the record`);
}
// Day 1 is the tape alone.
const day1 = engine.planShift(pack.content, engine.emptyShiftState(), 1, 7);
assert.ok(day1.tickets.every(({ items }) => items[0].lane === "tape"), "day 1 is the tape alone");

// ---- The decoder ------------------------------------------------------------------------------------------------------
const night = ticker.proofNight();
const normal = ticker.normalRun();
const runs = [...night, ...normal].flatMap(({ item }) => chainOf(item));
for (const slip of runs) {
  assert.ok(!slip.today, "runs ask what happens, not about today's setup");
  assert.equal(ticker.routeFromDecoder(slip, ticker.soundDecoder), pack.correctRoute(slip), `${slip.kind}: the sound decoder sends it right`);
  assert.equal(ticker.routeFromDecoder(slip, ticker.oldDecoder), pack.replacedRoute(slip), `${slip.kind}: the old console is the pack's replaced system`);
}
assert.deepEqual(ticker.kindRules(ticker.soundDecoder), kit.soundRules(pack), "the sound decoder amounts to the pack's sound rules");
assert.deepEqual(ticker.kindRules(ticker.oldDecoder), kit.replacedRules(pack), "the old console amounts to the pack's replaced rules");
const pageSlots = [];
for (const setting of ticker.settings) {
  const ids = setting.options.map(({ id }) => id);
  assert.ok(ids.includes(ticker.oldDecoder[setting.id]) && ids.includes(ticker.soundDecoder[setting.id]), `${setting.id}: the old and the right option are on the page`);
  pageSlots.push(ids.indexOf(ticker.soundDecoder[setting.id]));
  for (const option of setting.options) if (option.id !== ticker.soundDecoder[setting.id]) assert.ok(option.fails, `${setting.id} → ${option.id}: says what it does wrong`);
  const pageWords = words(setting.line) + words(setting.question) + setting.options.reduce((sum, { label, detail }) => sum + words(label) + words(detail), 0) + words(setting.hint);
  assert.ok(pageWords <= 120 && words(setting.line) <= 30, `${setting.id}: ${pageWords} words on the page`);
}
assert.ok(pageSlots.filter((slot) => slot === 0).length <= 2 && new Set(pageSlots).size >= 3, `the right option sits at ${pageSlots.join(",")}`);
for (const concept of pack.content.concepts) assert.ok(ticker.settingFor(concept), `${concept}: a setting decides it`);

const limits = pack.day.limits;
const normalDay = ticker.playDecoder(ticker.soundDecoder, normal);
assert.equal(normalDay.correct, normalDay.served, "the normal run goes right");
assert.equal(normal.length, 15, "a normal run is fifteen slips");
const held = ticker.playDecoder(ticker.soundDecoder, night, limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
const old = ticker.playDecoder(ticker.oldDecoder, night, limits);
assert.ok(!old.passed && old.stake > 0 && old.exposed > 0, "the old console fails proof night");
const oldNormal = ticker.playDecoder(ticker.oldDecoder, normal);
assert.ok(oldNormal.correct < oldNormal.served, "the old console fails a normal run");
let changes = 0;
for (const { id, options } of ticker.settings) for (const { id: option } of options) {
  if (option === ticker.soundDecoder[id]) continue;
  changes += 1;
  const result = ticker.playDecoder({ ...ticker.soundDecoder, [id]: option }, night, limits);
  assert.ok(!result.passed, `${id} → ${option} still holds proof night`);
  // Every failure on the normal run names the setting that was changed.
  const run = ticker.playDecoder({ ...ticker.soundDecoder, [id]: option }, normal);
  for (const step of run.steps.filter(({ correct }) => !correct)) assert.equal(ticker.blameOf(step, { ...ticker.soundDecoder, [id]: option }).setting, id, `${id} → ${option}: blamed on ${id}`);
}

// ---- The room ---------------------------------------------------------------------------------------------------------
const soundRoom = ticker.tickerScene(ticker.handledOf(held.steps));
const oldRoom = ticker.tickerScene(ticker.handledOf(old.steps));
assert.equal(soundRoom.gate, "ok");
assert.ok(soundRoom.screens.every(({ state }) => state !== "leak") && soundRoom.rules.every(({ state }) => state !== "leaked" && state !== "missing"));
assert.equal(oldRoom.gate, "leak", "the old console lights the gate red");
assert.equal(oldRoom.screens[2].state, "leak", "a screen that shouldn't get the proof gets it");
assert.ok(ticker.handledOf(old.steps).some(({ slip, route }) => slip.lane === "file" && route === "block" && slip.kind === "proof-test"), "the old console leaves a proof test without its rule");
assert.equal(ticker.tickerScene([]).preview.status, "idle");
// By hand: the board shows the truth, whatever was answered; the bar and the gate follow the move.
const ada = { ...slipFor("proof-test", 0, { variant: 1, who: "Ada Lin" }), today: true };
assert.equal(ticker.tickerScene([{ slip: ada, route: "rule", correct: false }]).rules[1].state, "missing", "Ada's rule is missing whatever was answered");
assert.ok(ticker.tickerScene([{ slip: ada, route: "block", correct: true }]).rules[1].stopped, "Noel stops Ada's edit");
const thinking = slipFor("block-stop", 1, { variant: 0, job: 1 });
assert.equal(ticker.tickerScene([{ slip: thinking, route: "final", correct: false }]).preview.status, "filed-blank");
assert.equal(ticker.tickerScene([{ slip: thinking, route: "block", correct: true }]).preview.note, "CLAUDE'S THINKING DONE");
const cut = slipFor("cut-short", 2, { variant: 0, job: 2 });
assert.equal(ticker.tickerScene([{ slip: cut, route: "provisional", correct: true }]).preview.status, "draft-cut");
const signedIn = slipFor("signed-in", 0);
assert.equal(ticker.tickerScene([{ slip: signedIn, route: "cover", correct: false }]).gate, "page");
const wrongProof = slipFor("visitor", 0, { variant: 1, job: 1, session: 0 });
assert.equal(ticker.tickerScene([{ slip: wrongProof, route: "forward", correct: false }]).screens[2].leak, "HANA · GOT MARCUS'S PROOF");
// The camera follows the slip at the desk, then the move while its result is read.
assert.equal(ticker.tickerScene([], { current: signedIn }).focus, "screens");
assert.equal(ticker.tickerScene([{ slip: thinking, route: "block", correct: true }], { reviewing: true }).focus, "preview");
const split = slipFor("split-mid", 0, { variant: 0 });
assert.equal(ticker.tickerScene([{ slip: split, route: "hold", correct: true }], { reviewing: true }).focus, "tray");
assert.equal(ticker.tickerScene([{ slip: split, route: "hold", correct: true }, { slip: split.next, route: "print", correct: true }]).buffer, 0, "the tray empties when the event is whole");

// ---- Saves ------------------------------------------------------------------------------------------------------------
assert.deepEqual(ticker.rulesToDecoder(ticker.decoderToRules(ticker.soundDecoder)), ticker.soundDecoder);
assert.ok(!ticker.decoderSaved({ "decoder:framing": "frames" }));
assert.ok(!ticker.decoderSaved(ticker.decoderToRules({ ...ticker.soundDecoder, bridge: "teleport" })), "unknown options are dropped");
const retired = ticker.rulesToDecoder({ ...ticker.decoderToRules(ticker.soundDecoder), "decoder:ending": "review" });
assert.ok(retired.ending === undefined && retired.framing === "frames", "a saved decoder with the retired review ending re-asks that page only");

console.log(`Surface cues (share right): ${Object.entries(cueScores).map(([name, value]) => `${name} ${Math.round(value * 100)}%`).join(", ")}`);
console.log(`Ticker · ${all.length} slips by hand (three answers each, right once, two wordings, moving) · first screen at most ${longest} words · the sound decoder holds proof night (${held.served} slips, ${held.staffMinutes}/${limits.staffMinutes} min, ${held.spendCents}/${limits.spendCents}¢) · the old console fails with ${old.stake} garbled or misfiled and ${old.exposed} leaks (${old.served - old.correct} slips wrong, ${old.staffMinutes} min) · all ${changes} single changes fail.`);
