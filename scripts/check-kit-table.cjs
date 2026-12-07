// Lucas Branch Library's prep table (lib/missions/kit-table.ts). The places: one per route. The loader, the readers and next
// week's chat read what they're given the way the pack judges it (green only for a JSON list of voted IDs, an unvoted
// program loaded exactly when the pack counts the stake; the trial decides the reader; the Project's chat repeats an
// unvoted idea exactly when the pack counts it). By hand: every piece asks its question's three answers, the right one
// once, never the longest, worded two ways and moving; the first screen stays near 110 words; every kind has a look-alike
// whose usual answer is on offer and wrong; no surface cue (longest, most compound, a fixed place, the words it shares with
// the screen, the proposal in someone's line) picks right too often; miss notes name the piece. The packing list: one page
// per question, every kind on exactly one row; the sound list holds a normal day and the launch, every single change to
// it fails both, last summer's way fails with unvoted programs out and spends less (stage 3's guess has an answer). The
// numbers the copy states agree with the trial and the day's limits. Old saves (`wrong-format`) carry forward.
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
const table = require(path.join(root, "lib/missions/kit-table.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const packFile = require(path.join(root, "lib/missions/packs/activity-kit.ts"));
const { activityKit: pack, pieceFor, approvedIds, variants, groupOf, askOf, trial, papersOf, nameOf, formOf, unvotedIn, programName, cheapestReader, batchRow, trialRowOf } = packFile;
const words = (text) => String(text).split(/\s+/).filter(Boolean).length;
const routeIds = pack.routes.map(({ id }) => id);
const kinds = pack.content.concepts;

// ---- The places and what each one does with what it's given -----------------------------------------------------------
assert.deepEqual(table.places.map(({ route }) => route).sort(), [...routeIds].sort(), "one place per route");
assert.equal(new Set(table.places.map(({ spot }) => spot)).size, table.places.length, "each place has its own spot in the room");
assert.equal(table.loaderVerdict('["P-18","S-26"]').verdict, "accepted");
assert.equal(table.loaderVerdict("P-18, S-26").verdict, "rejected", "plain text is rejected");
assert.equal(table.loaderVerdict('["P-18","R-31"]').verdict, "unvoted", "an unvoted ID loads");
assert.equal(table.loaderVerdict('{"programs":["P-18"]}').verdict, "rejected", "only a list");

const generated = kinds.flatMap((kind) => Array.from({ length: variants[kind] }, (_, pick) => pieceFor(kind, pick, pick % 3)));
// Claude's new drafts, all the way down the chain (a redraft can come back still wrong, with its own redraft).
const chain = (piece) => { const next = pack.consequence(piece, pack.correctRoute(piece)).follow; return next ? [next, ...chain(next)] : []; };
const follows = generated.flatMap(chain);
const played = [...table.normalPrepDay(), ...table.summerLaunch()].map(({ item }) => item);
const everyShown = [...generated, ...follows, ...played];
const sensitive = /medic|allerg|consent|photo|health|diagnos/i;
for (const piece of everyShown) {
  const right = pack.correctRoute(piece);
  const catalog = pack.consequence(piece, "catalog");
  const { verdict } = table.loaderVerdict(piece.body);
  assert.equal(catalog.correct, verdict === "accepted", `${piece.kind}: catalog right exactly when the loader accepts (${piece.body})`);
  assert.equal(!!catalog.stake, verdict === "unvoted", `${piece.kind}: catalog stake exactly when an unvoted program loads`);
  for (const reader of table.readers) {
    const run = table.readerRun(piece, reader);
    const outcome = pack.consequence(piece, reader);
    if (["routine", "written-notes", "conflicts"].includes(piece.kind)) assert.equal(outcome.correct, run.tone === "ok", `${piece.kind} via ${reader}: right exactly when the reader meets the bar fastest`);
    else assert.equal(run.tone, "odd", `${piece.kind}: not a batch`);
  }
  if (["routine", "written-notes", "conflicts"].includes(piece.kind)) assert.ok(!sensitive.test(`${piece.batch} ${piece.sample} ${piece.body}`), `${piece.id}: reader batches are low-stakes paperwork`);
  if (piece.kind === "json-ids") assert.deepEqual(JSON.parse(piece.body).sort(), [...approvedIds].sort(), `${piece.id}: a list scored right holds exactly the approved set`);
  const handoff = pack.consequence(piece, "handoff");
  const chat = table.freshChat([piece]);
  if (piece.kind !== "weekly-prompt") assert.equal(handoff.correct, chat.tone === "ok", `${piece.kind}: next week's chat answers right exactly when the Project holds the right thing`);
  assert.equal(!!handoff.stake, chat.tone === "wrong", `${piece.kind}: next week's chat repeats something unapproved exactly when the pack counts it`);
  const packed = table.packedOf(piece, right);
  assert.equal(table.toneOf(packed), "ok");
  const state = table.tableOf([packed]);
  assert.ok(state.kit.every(({ tone }) => tone === "ok") && state.catalog.every(({ voted }) => voted), `${piece.kind}: packed right, nothing unvoted shows`);
}
assert.deepEqual(kinds.filter((kind) => pack.correctRoute(pieceFor(kind, 0)) === "effort"), ["written-notes"], "more effort is right on written notes only");
const notes = pieceFor("written-notes", 0), conflicts = pieceFor("conflicts", 0), routine = pieceFor("routine", 0);
assert.ok(!table.readerRun(notes, "quick").met && table.readerRun(notes, "effort").met, "plain Quick misses written notes; the dial closes the gap");
assert.ok(!table.readerRun(conflicts, "effort").met && table.readerRun(conflicts, "deep").met, "more effort falls short on records that disagree; Deep meets it");
assert.ok(table.readerRun(routine, "quick").tone === "ok" && table.readerRun(routine, "effort").tone === "slow" && table.readerRun(routine, "deep").tone === "slow", "every reader meets ticked boxes; Quick is fastest");

// ---- Stage 1 by hand --------------------------------------------------------------------------------------------------
let longest = 0;
const counts = [];
for (const piece of everyShown) {
  const answers = table.answersOf(piece);
  const right = pack.correctRoute(piece);
  assert.equal(answers.length, 3, `${piece.id}: three answers`);
  assert.deepEqual(answers.map(({ route }) => route).sort(), [...table.routesOf(askOf(piece))].sort(), `${piece.id}: its question's three answers`);
  assert.equal(answers.filter(({ route }) => route === right).length, 1, `${piece.id}: the right answer is on offer once`);
  const size = ({ label, detail }) => label.length + detail.length;
  const at = answers.find(({ route }) => route === right);
  assert.ok(answers.some((answer) => answer !== at && size(answer) >= size(at)), `${piece.id}: the right answer is never the longest`);
  const evidence = table.evidenceOf(piece);
  assert.ok(evidence.facts.length <= 2, `${piece.id}: at most two facts`);
  const count = words(table.sayOf(piece)) + words(evidence.kind) + words(evidence.headline) + evidence.facts.reduce((sum, [field, value]) => sum + words(field) + words(value), 0)
    + words(table.questionOf(piece)) + answers.reduce((sum, { label, detail, route }) => sum + words(label) + words(detail) + words(table.placeName(route)), 0);
  counts.push(count);
  longest = Math.max(longest, count);
  assert.ok(count <= 110, `${piece.id} (${piece.kind}): ${count} words on the first work screen`);
  assert.equal(table.hintsOf(piece).length, 2, `${piece.id}: two hints`);
  assert.ok(table.rules[piece.kind] && table.clues[piece.kind] && table.practise[piece.kind], `${piece.id}: a rule, a clue and a practise line`);
  // Miss notes name the piece: its program, batch, list, form or own name.
  const names = [nameOf(piece).replace(/^the /, ""), piece.batch, piece.sample, unvotedIn(piece), piece.body, formOf(piece), piece.program && programName(piece.program), piece.title === "Rain plan" && "rain plan"].filter(Boolean).map((name) => name.toLowerCase());
  for (const { route } of answers) if (route !== right) {
    const note = table.missNoteOf(piece, route).toLowerCase();
    assert.ok(names.some((name) => note.includes(name)), `${piece.id} → ${route}: the miss note names the piece (${note})`);
  }
}
for (const kind of kinds) {
  const seeds = generated.filter((piece) => piece.kind === kind);
  const right = seeds.map((piece) => table.answersOf(piece).find(({ route }) => route === pack.correctRoute(piece)));
  assert.ok(new Set(right.map(({ label }) => label)).size >= 2, `${kind}: the right answer is worded more than one way`);
  assert.ok(new Set(seeds.map((piece) => table.answersOf(piece).findIndex(({ route }) => route === pack.correctRoute(piece)))).size >= 2, `${kind}: the right answer moves`);
  // A look-alike: it looks like another kind, and that kind's usual answer is on offer and wrong.
  const counters = seeds.filter(({ looks }) => looks);
  assert.ok(counters.length >= 1, `${kind}: a look-alike`);
  for (const piece of counters) {
    const usual = pack.correctRoute(pieceFor(piece.looks, 0));
    assert.notEqual(usual, pack.correctRoute(piece), `${piece.id}: the look-alike's usual answer is wrong`);
    assert.ok(table.answersOf(piece).some(({ route }) => route === usual), `${piece.id}: the look-alike's usual answer is on offer`);
  }
}
const firstDay = pack.content.tickets(pack.content.unlockOrder[0].map((concept) => ({ concept, returning: false })), 1, () => .5);
assert.ok(firstDay.every(({ items }) => !items[0].looks), "no look-alike on the first day");
const drawn = pack.content.tickets(kinds.flatMap((concept) => [{ concept, returning: false }, { concept, returning: true }]), 2, (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })());
for (const kind of kinds) {
  const picks = drawn.filter(({ concept }) => concept === kind).map(({ items }) => JSON.stringify([items[0].title, items[0].body, items[0].sample, items[0].source, items[0].format]));
  assert.equal(new Set(picks).size, picks.length, `${kind}: a day's pieces are drawn without replacement`);
}
for (let day = 2; day <= 6; day += 1) {
  const seeded = (() => { let s = day * 97; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const titles = pack.content.tickets(kinds.slice(0, 6).map((concept) => ({ concept, returning: false })), day, seeded).map(({ items }) => items[0].title);
  assert.equal(new Set(titles).size, titles.length, `day ${day}: no two pieces share a title (${titles.join(" / ")})`);
}

// Surface cues over every by-hand piece.
const stop = new Set("about after again their there these those which while would could should every other being where what with from into this that have will your them they then than only each just".split(" "));
const content = (text) => new Set(String(text).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((word) => word.length >= 5 && !stop.has(word)));
const cues = {
  longest: (answers) => answers.reduce((best, answer, at) => (answer.label + answer.detail).length > (answers[best].label + answers[best].detail).length ? at : best, 0),
  compound: (answers) => answers.reduce((best, answer, at) => (answer.label.match(/,|;| and | plus | then /g) ?? []).length > (answers[best].label.match(/,|;| and | plus | then /g) ?? []).length ? at : best, 0),
  first: () => 0, middle: () => 1, last: () => 2,
};
const shown = [...generated, ...follows];
const cueScores = {};
for (const [name, guess] of Object.entries(cues)) {
  const right = shown.filter((piece) => { const answers = table.answersOf(piece); return answers[guess(answers)].route === pack.correctRoute(piece); }).length;
  cueScores[name] = right / shown.length;
  assert.ok(cueScores[name] <= .7, `surface cue "${name}" picks right on ${right} of ${shown.length}`);
}
const overlapRight = shown.filter((piece) => {
  const evidence = table.evidenceOf(piece);
  const screen = content([table.sayOf(piece), table.questionOf(piece), ...evidence.facts.flat(), evidence.headline].join(" "));
  const scores = table.answersOf(piece).map(({ label, detail }) => [...content(`${label} ${detail}`)].filter((word) => screen.has(word)).length);
  const top = Math.max(...scores);
  const at = table.answersOf(piece).findIndex(({ route }) => route === pack.correctRoute(piece));
  return top > 0 && scores[at] === top && scores.filter((score) => score === top).length === 1;
}).length;
cueScores.overlap = overlapRight / shown.length;
assert.ok(cueScores.overlap <= .5, `the right answer alone shares the most words with the screen on ${overlapRight} of ${shown.length}`);
const pitched = generated.filter((piece) => piece.proposes && table.answersOf(piece).some(({ route }) => route === piece.proposes));
const followed = pitched.filter((piece) => piece.proposes === pack.correctRoute(piece)).length;
cueScores.proposal = followed / pitched.length;
assert.ok(cueScores.proposal >= .3 && cueScores.proposal <= .6, `following the proposal in the line is right on ${followed} of ${pitched.length}`);
cueScores.kind = generated.filter((piece) => pack.correctRoute(piece) === pack.correctRoute(pieceFor(piece.kind, 0))).length / generated.length;

// ---- Stage 2: the packing list ----------------------------------------------------------------------------------------
const rows = table.settingPages.flatMap(({ rows: pageRows }) => pageRows.map(({ kind }) => kind));
assert.deepEqual([...rows].sort(), [...kinds].sort(), "every kind on exactly one row");
assert.deepEqual(pack.rules.kinds.map(({ id }) => id).sort(), [...kinds].sort(), "the pack's rules cover every kind");
const sound = kit.soundRules(pack), old = kit.replacedRules(pack);
for (const page of table.settingPages) {
  const offered = page.options.map(({ route }) => route);
  assert.deepEqual([...offered].sort(), [...table.routesOf(page.group)].sort(), `${page.group}: the page offers its question's three answers`);
  for (const { kind } of page.rows) {
    assert.equal(groupOf(kind), page.group, `${kind}: on its question's page`);
    assert.ok(offered.includes(sound[kind]), `${kind}: the right answer is on its page`);
    assert.ok(offered.includes(old[kind]), `${kind}: last summer's line is on its page`);
  }
  const pageWords = words(page.line) + words(page.question) + page.rows.reduce((sum, { label }) => sum + words(label) + page.options.reduce((inner, { label: option }) => inner + words(option), 0), 0);
  assert.ok(pageWords <= 120, `${page.group}: ${pageWords} words on the page`);
  assert.ok(words(page.line) <= 20 && words(page.question) <= 8, `${page.group}: line and question short`);
}
for (const kind of kinds) assert.equal(sound[kind], pack.correctRoute(pieceFor(kind, 0)), `${kind}: the sound list's line`);

function play(rules, day) {
  const result = kit.runDay(pack, rules, day === "big" ? table.summerLaunch() : table.normalPrepDay(), day === "big" ? pack.day.limits : undefined);
  const state = table.tableOf(result.steps.flatMap(table.packedOfStep));
  return { result, state, chat: table.freshChat(state.project) };
}
const normalSound = play(sound, "normal"), launchSound = play(sound, "big");
assert.equal(normalSound.result.correct, normalSound.result.served, "the sound list holds a normal prep day");
assert.ok(launchSound.result.passed, "the sound list holds the launch");
assert.deepEqual(launchSound.state.catalog.map(({ id }) => id).sort(), [...approvedIds].sort(), "the catalog loads exactly the voted programs");
assert.equal(launchSound.state.rejected, 0, "the loader never rejects a list");
assert.equal(launchSound.chat.tone, "ok", "next week's chat answers the parent");
for (const kind of kinds) for (const route of table.routesOf(groupOf(kind))) {
  if (route === sound[kind]) continue;
  const changed = { ...sound, [kind]: route };
  assert.notEqual(play(changed, "normal").result.correct, normalSound.result.served, `${kind} → ${route}: a normal day shows the change`);
  assert.ok(!play(changed, "big").result.passed, `${kind} → ${route}: the launch fails on the change`);
  const issues = play(changed, "normal").result.steps.filter(({ correct }) => !correct).map((step) => table.blameOf(step, changed));
  assert.ok(issues.some(({ setting, because }) => setting === groupOf(kind) && because.includes(table.rowOf(kind).label)), `${kind} → ${route}: the run names the row`);
}
const normalOld = play(old, "normal"), launchOld = play(old, "big");
assert.ok(normalOld.result.correct < normalOld.result.served, "last summer's way goes wrong on a normal day");
assert.ok(!launchOld.result.passed && launchOld.result.stake > 0 && launchOld.chat.tone === "wrong", "last summer's way lets unvoted programs out and next week's chat repeats one");
assert.ok(launchOld.state.catalog.some(({ voted }) => !voted), "last summer's way loads an unvoted program");
// Stage 3's guess: which way spends less. Last summer's way does, by enough to notice.
assert.ok(launchSound.result.spendCents - launchOld.result.spendCents >= 10, `last summer's way spends less (${launchOld.result.spendCents}¢ against ${launchSound.result.spendCents}¢)`);
assert.ok(launchSound.result.spendCents <= pack.day.limits.spendCents && launchSound.result.staffMinutes <= pack.day.limits.staffMinutes, "the sound list fits the limits");

// ---- Numbers the copy states agree with the trial and the limits ---------------------------------------------------------
const cents = (value) => `$${(value / 100).toFixed(2)}`;
assert.equal(table.summerLaunch().length, 30, "thirty pieces at the launch");
assert.ok(/thirty/i.test(pack.day.brief) && pack.day.brief.includes(`${pack.day.limits.staffMinutes} minutes`) && pack.day.brief.includes(cents(pack.day.limits.spendCents)), "the launch brief states the day's numbers");
const trialPaper = papersOf(routine).find(({ title }) => title === "Last month's trial").text;
for (const [row, data] of Object.entries(trial)) for (const reader of ["quick", "effort", "deep"]) assert.ok(trialPaper.includes(`${data[reader].right}/${data.per}`), `trial paper: ${row} ${reader}`);
assert.ok(trialPaper.includes(`${trial.routine.quick.seconds} s`) && trialPaper.includes(`${trial.routine.deep.seconds} s`), "trial paper: seconds");
// Batches: the spot check decides the reader (its cheapest reader meeting the minimum is the right route), and every
// reader kind has a batch whose kind of paper usually calls for another reader, so the numbers have to be read.
for (const piece of everyShown.filter(({ check }) => check)) {
  assert.equal(cheapestReader(piece.check), pack.correctRoute(piece), `${piece.id}: the spot check decides the reader`);
  const box = table.evidenceOf(piece);
  const { quick, effort, deep, minimum, per } = piece.check;
  assert.ok(box.facts.some(([, value]) => value.includes(`Quick ${quick}`) && value.includes(`more effort ${effort}`) && value.includes(`Deep ${deep}`)) && box.facts.some(([, value]) => value === `${minimum} of ${per}`), `${piece.id}: the box shows its spot check`);
}
for (const kind of ["routine", "written-notes", "conflicts"]) {
  const seeds = generated.filter((piece) => piece.kind === kind);
  assert.ok(seeds.some((piece) => batchRow(piece) !== trialRowOf(kind)), `${kind}: a batch of another kind of paper whose numbers say ${pack.correctRoute(seeds[0])}`);
  const row = table.rowOf(kind).label;
  const check = (kind === "routine" ? pieceFor(kind, 1) : pieceFor(kind, 0)).check;
  assert.ok(row.includes(`Quick ${check.quick}`) && row.includes(`needed ${check.minimum}`), `${kind}: the packing-list row states last week's spot check`);
}
assert.ok(new Set(generated.filter(({ check }) => check).map(({ check }) => check.minimum)).size >= 2, "batches don't all need the same minimum");
// The kind of paper alone (ticked boxes → Quick, own words → more effort, disagreements → Deep) picks right on at most ~70%.
const batches = generated.filter(({ check }) => check);
const byPaper = { routine: "quick", notes: "effort", conflicts: "deep" };
const paperCue = batches.filter((piece) => byPaper[batchRow(piece)] === pack.correctRoute(piece)).length / batches.length;
assert.ok(paperCue <= .7, `the kind of paper picks the reader on ${Math.round(paperCue * 100)}% of batches`);

// Per question: no single answer, the shortest answer or a fixed position picks right on more than ~70% of the pieces
// asked on it (redrafts included), so a question can't be passed without reading.
const perQuestion = {};
for (const group of ["staff", "catalog", "readers", "handoff"]) {
  const asked = [...generated, ...follows].filter((piece) => askOf(piece) === group);
  const share = (hit) => asked.filter(hit).length / asked.length;
  const scores = {};
  for (const route of table.routesOf(group)) scores[`always ${route}`] = share((piece) => pack.correctRoute(piece) === route);
  const length = ({ label, detail }) => (label + detail).length;
  scores.shortest = share((piece) => { const answers = table.answersOf(piece); const short = answers.reduce((best, answer) => length(answer) < length(best) ? answer : best); return short.route === pack.correctRoute(piece); });
  for (const at of [0, 1, 2]) scores[`position ${at + 1}`] = share((piece) => table.answersOf(piece)[at].route === pack.correctRoute(piece));
  for (const [cue, score] of Object.entries(scores)) assert.ok(score <= .7, `${group}: "${cue}" picks right on ${Math.round(score * 100)}% of ${asked.length}`);
  perQuestion[group] = Math.round(Math.max(...Object.values(scores)) * 100);
  for (const route of table.routesOf(group)) assert.ok(asked.some((piece) => pack.correctRoute(piece) === route), `${group}: ${route} is right on some piece`);
}

// ---- The exam bridge ------------------------------------------------------------------------------------------------------
const proof = pack.content.proofQuestions;
const keys = proof.flatMap(({ correct }) => Array.isArray(correct) ? [] : [correct]);
for (const key of ["a", "b", "c", "d"]) assert.ok(keys.filter((k) => k === key).length >= 2, `answer key ${key} is used`);
for (const kind of kinds) assert.ok(proof.some(({ concept }) => concept === kind), `${kind}: an exam question`);
for (const item of proof) assert.ok(!/Paper Bridges|Shadow Theater|P-18|S-26|Central Library|Maya|Reese/.test(`${item.prompt} ${item.options.map(([, text]) => text).join(" ")}`), `${item.id}: its own setting`);

// The launch's headline counts times, not programs (one program can get out more than once), and the guess has a basis.
const desk = fs.readFileSync(path.join(root, "components/kit-table-desk.tsx"), "utf8");
assert.ok(/let unvoted programs out \{times\(old\.stake\)\}/.test(desk) && !/let \{old\.stake\} unvoted programs out/.test(desk), "the headline counts times an unvoted program got out");
assert.ok(/guessNote: costNote/.test(desk) && /movesOn\(list\)/.test(desk), "the spend guess shows what each move costs and what each list sends where");
assert.ok(launchOld.result.staffMinutes > launchSound.result.staffMinutes, "last summer's way costs more people's time than it saves on Claude");

// ---- Old saves ----------------------------------------------------------------------------------------------------------
const oldNine = { approved: "kit", idea: "ideas", "json-ids": "catalog", "unvoted-ids": "redo", routine: "quick", conflicts: "deep", "dated-note": "handoff", "chat-handoff": "redo" };
const carried = table.migrateRules(oldNine, { ...oldNine, "wrong-format": "redo" });
assert.ok(kit.rulesComplete(pack, carried) && carried["locked-plan"] === "redo" && carried["text-list"] === "redo", "an old list's wrong-format line carries into both halves");
assert.equal(carried["written-notes"], old["written-notes"], "a kind the old list didn't have starts as last summer's");
const carriedKit = table.migrateRules(oldNine, { ...oldNine, "wrong-format": "kit" });
assert.ok(carriedKit["locked-plan"] === "kit" && carriedKit["text-list"] === "catalog", "a wrong-format line that wasn't redo becomes last summer's on both halves");
assert.deepEqual(table.migrateRules({}, null), {}, "no saved list stays empty");
const record = { concepts: { "wrong-format": { seen: 2 } } };
const shifted = table.migrateShifts(record);
assert.ok(shifted.concepts["locked-plan"] && shifted.concepts["text-list"], "an old wrong-format record counts for both halves");

// ---- The room and the city's lines --------------------------------------------------------------------------------------
const roomSource = fs.readFileSync(path.join(root, "lib/scene/kit-room.ts"), "utf8");
for (const spot of new Set(table.places.map(({ spot: at }) => at).concat(["pile", "screen"]))) assert.ok(new RegExp(`\\n  ${spot}: new THREE\\.Vector3`).test(roomSource), `the room places ${spot}`);
for (const look of ["staff", "catalog", "readers", "handoff", "end", "room"]) assert.ok(new RegExp(`\\n  ${look}: new THREE\\.Vector3`).test(roomSource), `the camera has a focus for ${look}`);
assert.ok(/drivesResidents: residents\.length > 0/.test(roomSource) && /focus: \(\)/.test(roomSource) && /get zoom\(\)/.test(roomSource) && /staging: \(\)/.test(roomSource), "the room drives its people and the camera");
const experiences = fs.readFileSync(path.join(root, "lib/claude/mission-experiences.ts"), "utf8");
const entry = experiences.slice(experiences.indexOf('"library-activity-kit"'), experiences.indexOf("\n  },", experiences.indexOf('"library-activity-kit"')));
assert.ok(!/fresh chat that.s never seen|envelope/i.test(entry) && /Project/.test(entry), "the room's interviews match the mission (the summer kit Project, not a fresh-chat envelope)");

const round = (value) => Math.round(value * 100);
console.log(`Kit table · ${table.places.length} places · ${everyShown.length} pieces agree with the pack · first screen ${Math.min(...counts)}–${longest} words`
  + ` · kind of paper → reader ${Math.round(paperCue * 100)}% · per question max cue: ${Object.entries(perQuestion).map(([group, top]) => `${group} ${top}%`).join(", ")}`
  + ` · cues: longest ${round(cueScores.longest)}%, compound ${round(cueScores.compound)}%, first ${round(cueScores.first)}%, middle ${round(cueScores.middle)}%, last ${round(cueScores.last)}%, overlap ${round(cueScores.overlap)}%, proposal ${round(cueScores.proposal)}% (${pitched.length}), kind ${round(cueScores.kind)}%`
  + ` · launch: yours ${launchSound.result.correct}/${launchSound.result.served}, ${launchSound.result.staffMinutes} min, ${cents(launchSound.result.spendCents)}; last summer's ${launchOld.result.correct}/${launchOld.result.served}, ${launchOld.result.staffMinutes} min, ${cents(launchOld.result.spendCents)}, ${launchOld.result.stake} unvoted out, the parent told “${launchOld.chat.answer}”`);
