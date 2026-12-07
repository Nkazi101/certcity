// Stifel Theatre incident room (lib/missions/theatre-seats.ts): every item offers three answers about itself, each a
// pack route with its own consequence, the right one among them but never strictly the longest (in words or in characters),
// no two starting with the same word, and the right one in different places on different items; each kind's right answer
// worded more than one way, and the right one sometimes the proposal on the table (so neither a label nor "strike the
// proposal" decides an item); close-out variants asking different questions; the first work screen stays under 110 words; the
// runbook's pages offer each kind's answers with the old setup marked; the sound runbook holds opening night and the old
// setup fails it; every single wrong line fails opening night; the numbers agree with each other (the alarm pages at
// 19:49, v8 is back by 19:52, about 190 wrong seats against the old night's 790, v4 failing at about a third, v3 at 0.4%,
// venue and language flat); and the house the room draws agrees with the table.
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
const seats = require(path.join(root, "lib/missions/theatre-seats.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const engine = require(path.join(root, "lib/shifts/engine.ts"));
const { theatreSeats: pack, itemFor, poolSize } = require(path.join(root, "lib/missions/packs/theatre-seats.ts"));

const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;
const routeIds = pack.routes.map(({ id }) => id);
const big = seats.openingNight();
const normal = seats.normalShow();
const limits = pack.day.limits;

// ---- By hand: three answers about the item -----------------------------------------------------------------------------
const items = [];
for (const kind of pack.content.concepts) for (let pick = 0; pick < poolSize(kind); pick += 1) items.push(itemFor(kind, pick));
for (let number = 1; number <= 8; number += 1) for (const seed of [number, 500 + number]) {
  for (const ticket of engine.planShift(pack.content, engine.emptyShiftState(), number, seed).tickets) items.push(...ticket.items);
}
items.push(...big.map(({ item }) => item), ...normal.map(({ item }) => item));
const rightAt = new Set();
for (const item of items) {
  const answers = seats.answersOf(item);
  const where = `${item.id} (${item.kind}/${item.variant})`;
  assert.equal(answers.length, 3, `${where}: three answers`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${where}: each answer a different route`);
  assert.ok(answers.every(({ route }) => routeIds.includes(route)), `${where}: every answer is a pack route`);
  const right = pack.correctRoute(item);
  const at = answers.findIndex(({ route }) => route === right);
  assert.ok(at >= 0, `${where}: the right answer is on offer`);
  rightAt.add(at);
  const length = ({ label, detail }) => words(label) + words(detail);
  assert.ok(answers.some((entry, index) => index !== at && length(entry) >= length(answers[at])), `${where}: the right answer is strictly the longest`);
  const chars = ({ label, detail }) => label.length + detail.length;
  assert.ok(answers.some((entry, index) => index !== at && chars(entry) >= chars(answers[at])), `${where}: the right answer is strictly the longest in characters (${answers.map(chars).join(", ")})`);
  const firsts = answers.map(({ label }) => label.split(/\s+/)[0].replace(/\W/g, "").toLowerCase());
  assert.equal(new Set(firsts).size, 3, `${where}: two answers start with the same word (${firsts.join(", ")})`);
  for (const { route } of answers) {
    const outcome = pack.consequence(item, route);
    assert.ok(outcome.text && !/doesn't answer this item/.test(outcome.text), `${where} → ${route}: an answer on offer has its own consequence`);
  }
  assert.ok(seats.questionOf(item).endsWith("?"), `${where}: a question`);
  assert.equal(seats.hintsOf(item).length, 2, `${where}: two hints`);
  assert.ok(seats.ruleOf(item.kind, item), `${where}: a rule after a right answer`);
  const evidence = seats.evidenceOf(item);
  assert.ok(evidence.lines.length <= 2, `${where}: at most two facts under the evidence`);
}
assert.ok(rightAt.size === 3, "the right answer sits in every position across items");
for (const kind of pack.content.concepts) {
  const pool = Array.from({ length: poolSize(kind) }, (_, pick) => itemFor(kind, pick));
  const keys = new Set(pool.map((item) => seats.answersOf(item).find(({ route }) => route === pack.correctRoute(item)).label));
  assert.ok(keys.size >= 2, `${kind}: the right answer is worded the same on every item`);
}
// The proposal on the table: the speaker's "I'm about to …" is the right move on at least one item of most kinds.
const proposalRight = ["IR-108", "IR-109", "IR-116", "IR-153", "IR-145", "IR-168"];
for (const id of proposalRight) assert.ok(items.some((item) => item.id === id), `${id}: a proposal-right item is in the pools`);
assert.ok(items.some((item) => item.kind === "trace" && /harness is the origin/.test(pack.consequence(item, "replay").text)), "a trace item whose replay names another layer (the harness)");
const closeouts = Array.from({ length: poolSize("closeout") }, (_, pick) => itemFor("closeout", pick));
assert.equal(new Set(closeouts.map((item) => seats.questionOf(item))).size, closeouts.length, "each close-out variant asks its own question");
assert.equal(new Set(closeouts.map((item) => seats.evidenceOf(item).headline)).size, closeouts.length, "each close-out variant shows its own evidence");

/** The first work screen: the person (name, role, line), the evidence (kind, headline, facts), the question, the three
 *  answers and the hint button. */
function screenWords(item) {
  const who = (item.from === "taylor" ? pack.people.brief : pack.people.setup);
  const evidence = seats.evidenceOf(item);
  // The person's line can grow with the night so far (a trace after v8 is back says so first): count the longer one.
  const said = Math.max(words(seats.sayOf(item)), words(seats.sayOf(item, { ...seats.emptyView(), rollback: 0 })));
  return words(who.name) + words(who.role) + said + words(evidence.kind) + words(evidence.headline)
    + evidence.lines.reduce((sum, [field, value]) => sum + words(field) + words(value), 0) + words(seats.questionOf(item))
    + seats.answersOf(item).reduce((sum, { label, detail }) => sum + words(label) + words(detail), 0) + 2 + 2;
}
const counted = [...new Map(items.map((item) => [item.id.replace(/^(IR-\d+)-\d+$/, "$1"), item])).values()].filter((item) => !item.id.startsWith("ON-"));
for (const item of counted) assert.ok(screenWords(item) <= 110, `${item.id}: the first work screen is ${screenWords(item)} words (≤ 110)`);
const sample = ["IR-101", "IR-152", "IR-155"].map((id) => `${id} ${screenWords(counted.find((item) => item.id === id))}`);

// ---- The runbook -----------------------------------------------------------------------------------------------------
const sound = seats.soundRunbook();
const old = seats.oldRunbook();
assert.deepEqual(sound, kit.soundRules(pack));
for (const page of seats.runbookPages) {
  assert.equal(page.options.length, 3, `${page.kind}: three options`);
  assert.ok(page.options.some(({ route }) => route === sound[page.kind]), `${page.kind}: the right line is on its page`);
  assert.ok(page.options.some(({ route }) => route === old[page.kind]), `${page.kind}: the old setup is on its page`);
  assert.deepEqual(page.options.map(({ route }) => route).sort(), seats.answersOf(itemFor(page.kind, 0)).map(({ route }) => route).sort(), `${page.kind}: the page offers the kind's answers`);
  for (const { route } of page.options) if (route !== sound[page.kind]) assert.ok(seats.blameOf(page.kind, route), `${page.kind} → ${route}: a reason the line sent it wrong`);
}
assert.deepEqual(seats.runbookPages.map(({ kind }) => kind), pack.rules.kinds.map(({ id }) => id), "one page per kind, in the pack's order");
assert.ok(seats.runbookComplete(sound) && !seats.runbookComplete({ ...sound, mitigate: undefined }));
assert.deepEqual(seats.parseRunbook(JSON.parse(JSON.stringify(sound))), sound);
const before = { telemetry: "spans", privacy: "scrub", alert: "sli", cohort: "slice", trace: "replay", fix: "replay", closeout: "gate" };
const migrated = seats.parseRunbook(before);
assert.ok(!("fix" in migrated) && !migrated.mitigate, "an old saved runbook drops the retired kind and lacks the new page");
assert.equal(seats.filledRunbook(migrated).mitigate, "quick", "the missing page is filled from the old setup");
assert.equal(seats.filledRunbook(migrated).alert, "sli", "the saved lines stay");
assert.deepEqual(seats.parseRunbook({ alert: "teleport", trace: "replay", telemetry: "sli" }), { trace: "replay" }, "unknown or off-page lines are dropped");
const firstRight = seats.runbookPages.filter((page) => page.options[0].route === sound[page.kind]).length;
assert.ok(firstRight <= 3, `the runbook's right line comes first on ${firstRight} of 7 pages`);

const show = seats.playRunbook(sound, normal);
assert.equal(show.correct, show.served, "the sound runbook gets a normal show right");
const held = seats.playRunbook(sound, big, limits);
assert.ok(held.passed, `the sound runbook holds opening night (${held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; ")})`);
const oldNight = seats.playRunbook(old, big, limits);
assert.ok(!oldNight.passed && oldNight.stake > 0 && oldNight.exposed > 0, "the old setup fails opening night with wrong seats and card numbers");
let changes = 0;
for (const page of seats.runbookPages) for (const { route } of page.options) {
  if (route === sound[page.kind]) continue;
  changes += 1;
  assert.ok(!seats.playRunbook({ ...sound, [page.kind]: route }, big, limits).passed, `${page.kind} → ${route} still holds opening night`);
}

// ---- The numbers and the room --------------------------------------------------------------------------------------------
const soundView = seats.boardOf(seats.decidedOf(held.steps));
assert.equal(soundView.paged, 49, "the seat alarm pages at 19:49");
assert.equal(soundView.rollback, 52, "v8 is back at 19:52");
assert.equal(soundView.exposed, 0);
assert.deepEqual(soundView.slice, { by: "tool", value: "v4" });
assert.equal(soundView.v10, "held");
assert.ok(soundView.located, "the replay locates the fault");
const soundReport = seats.nightReport(soundView);
assert.equal(soundReport.replay, "Prompt v9 misreads v4's answer");
assert.equal(soundReport.wrong, "about 190");
const oldView = seats.boardOf(seats.decidedOf(oldNight.steps));
assert.equal(oldView.litFrom, seats.complaintAt, "the old setup stays dark until the 21:40 complaint");
assert.equal(oldView.rollback, seats.oldRollbackAt, "the old setup is back on v8 at 22:05");
assert.equal(seats.nightReport(oldView).paged, "Dark until the 21:40 complaint");
assert.equal(seats.nightReport(oldView).wrong, "about 790");
assert.ok(oldView.exposed > 0 && oldView.v10 === "shipped", "the old setup sends card numbers out and ships v10");
const oldBefore = seats.boardOf(seats.decidedOf(oldNight.steps.slice(0, 6)));
assert.ok(!seats.houseLooks(oldBefore).includes("x") && !seats.houseLooks(oldBefore).includes("o"), "the house is dark under the old setup before the complaint");
const soundMid = seats.boardOf(seats.decidedOf(held.steps.slice(0, 7)));
assert.ok(seats.houseLooks(soundMid).includes("x"), "under the page, the house reddens");
assert.ok(seats.houseLooks(oldView).includes("x"), "a month later v10's wrong seats show again under the old setup");
// The cohort evidence on opening night reads from the board's own window.
const cohortItem = big.find(({ item }) => item.kind === "cohort").item;
const cohortBefore = seats.boardOf(seats.decidedOf(held.steps.slice(0, held.steps.findIndex(({ customer }) => customer.item === cohortItem))));
assert.match(seats.evidenceOf(cohortItem, cohortBefore).headline, /^190 of 9,000 conversations got a wrong seat \(2\.1%\)$/);
assert.equal(seats.evidenceOf(cohortItem, cohortBefore).kind, "19:10 to the 19:52 rollback");
// A mitigate item after a complaint and no page says so.
const complaintBoard = seats.boardOf([{ item: itemFor("alert", 0), route: "quick", correct: false }]);
assert.match(seats.sayOf(itemFor("mitigate", 0), complaintBoard), /^A guest just complained/);

const table = seats.cohortsFor(185);
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
for (const cohort of table) {
  assert.ok(Math.abs(sum(cohort.rows, "conversations") - 40_000) <= 2, `${cohort.by}: 40,000 conversations`);
  assert.ok(Math.abs(sum(cohort.rows, "failed") - 800) <= 12, `${cohort.by}: about 800 failed (${sum(cohort.rows, "failed")})`);
}
const tool = seats.cohortOf("tool", table).rows;
const v4rate = tool[1].failed / tool[1].conversations;
assert.ok(v4rate > .3 && v4rate < .36, `v4 fails at about a third (${v4rate})`);
assert.equal(seats.rate(tool[0].failed, tool[0].conversations), "0.4%");
assert.equal(seats.standsOut("tool", table).value, "v4", "comparing by tool version finds v4");
assert.equal(seats.standsOut("venue", table), null, "comparing venues shows nothing");
assert.equal(seats.standsOut("language", table), null, "comparing languages shows nothing");
const v4 = seats.house.filter(({ tool: version }) => version === "v4");
assert.ok(Math.abs(v4.length / seats.house.length - tool[1].conversations / 40_000) < .01, "the house's v4 share is within a point of the table's");
assert.ok(Math.abs(v4.filter(({ v4fail }) => v4fail).length / v4.length - 1 / 3) < .05, "about a third of the house's v4 seats fail");
assert.ok(seats.house.filter(({ rank, v4fail, baseFail }) => rank < 20 && (v4fail || baseFail)).length === 0, "20 random traces hold no failure");
const early = seats.house.filter(({ v4fail, minute }) => v4fail && minute < 52).length;
assert.ok(early >= 1 && early <= 3, `about 2 red v4 seats before a 19:52 rollback (${early})`);
assert.ok(seats.house.filter(({ minute }) => minute < 10).length === 24, "24 seats before 19:10");

console.log(`Incident room · ${items.length} items, three answers each, the right one in ${rightAt.size} positions and never strictly the longest · first work screen ${sample.join(", ")} words · the sound runbook holds opening night (${held.staffMinutes}/${limits.staffMinutes} min, ${held.spendCents}/${limits.spendCents}¢, paged at 19:49, v8 back at 19:52, ${soundReport.wrong} wrong seats) · the old setup fails (${oldNight.stake} wrong-seat items, ${oldNight.exposed} leaks, dark until 21:40, ${seats.nightReport(oldView).wrong} wrong seats, v10 shipped) · all ${changes} single wrong lines fail · v4 ${Math.round(v4rate * 100)}% vs v3 0.4%, venue and language flat.`);
