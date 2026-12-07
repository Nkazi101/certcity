// Maplewood School's light table (lib/missions/light-table.ts) against the enrollment-table pack: every reply can be laid
// on every paper on the table, and what the table shows (lines up, a doubled ghost, "not set", nothing beneath, the
// policy's rule) classifies each reply as the pack judges it; the source-authority trap is real (a replaced or unsigned
// paper makes a wrong claim line up, and one of them is signed) and a claim backed by a signed letter the bulletin never
// mentions is on the table; each reply arrives on the paper Claude cited, and that citation lines up exactly where it
// should and fails where it should; the answers on show for every reply include the right one, which is never the
// longest; every kind sits on one checklist page whose fates include the sound one; the sound checklist holds enrollment
// week and the old office (every draft sent as written) fails it; every single change to the sound checklist fails it,
// on the pages' fates and on all five; the room's tallies agree with the pack's own judgement; and no exam item gives its
// key away by being the only option that says "cite".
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
const table = require(path.join(root, "lib/missions/light-table.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const engine = require(path.join(root, "lib/shifts/engine.ts"));
const { enrollmentTable: pack, deskPapers, scenarios, counts } = require(path.join(root, "lib/missions/packs/enrollment-table.ts"));

const routeIds = pack.routes.map(({ id }) => id);
const paperIds = deskPapers.map(({ id }) => id);
const normal = table.normalMorning();
const big = table.enrollmentWeek();

// Every reply that can reach the table: generated days, the normal morning and enrollment week.
const replies = [...normal.map(({ item }) => item), ...big.map(({ item }) => item)];
for (let number = 1; number <= 8; number += 1) for (const seed of [number, 500 + number]) {
  for (const ticket of engine.planShift(pack.content, engine.emptyShiftState(), number, seed).tickets) replies.push(...ticket.items);
}

// By hand: the same papers for every reply, each one layable, and what they show classifies the reply as the pack does.
let firstFates = new Set();
for (const sheet of replies) {
  const papers = pack.context({ items: [sheet] }).map(({ title }) => title);
  assert.deepEqual(papers, deskPapers.map(({ title }) => title), `${sheet.id}: the whole table, whatever the reply says`);
  assert.equal(table.classify(sheet), sheet.kind, `${sheet.family}: the table shows ${table.classify(sheet)}, the pack says ${sheet.kind}`);
  for (const paper of paperIds) for (const laid of table.layAll(sheet, paper)) {
    assert.ok(["same", "different", "unset", "silent", "rule"].includes(laid.overlay), `${sheet.id} on ${paper}`);
    assert.equal(laid.overlay === "different", !!laid.ghost, `${sheet.id} on ${paper}: a ghost exactly when the paper differs`);
  }
  const fates = table.fatesFor(sheet);
  assert.deepEqual(fates.map(({ id }) => id).sort(), [...routeIds].sort(), `${sheet.id}: every fate on offer, each once`);
  assert.ok(fates.some(({ id }) => id === pack.correctRoute(sheet)), `${sheet.id}: the right fate is on offer`);
  firstFates.add(fates[0].id);
  // Layout A: the answers on show include the right one, and it is never the strictly longest of them.
  const { shown, folded } = table.answersFor(sheet);
  assert.ok(shown.some(({ route }) => route === pack.correctRoute(sheet)), `${sheet.family}: the right answer is on show`);
  assert.deepEqual([...shown, ...folded].map(({ route }) => route).sort(), [...routeIds].sort(), `${sheet.id}: every route once, shown or folded`);
  const right = shown.find(({ route }) => route === pack.correctRoute(sheet)).label.length;
  assert.ok(shown.some(({ route, label }) => route !== pack.correctRoute(sheet) && label.length >= right), `${sheet.family}: the right answer is the longest`);
  // Claude's citation: where it looked. It holds for the kinds that go out or glow on a stale paper, and fails on the rest.
  for (const claim of sheet.claims) {
    const cited = table.citedOf(claim);
    if (["supported", "signed-other", "outdated", "draft-only", "copied-reply"].includes(sheet.kind)) assert.equal(table.lay(claim, cited).overlay, "same", `${sheet.family}: lines up on the paper Claude cited`);
    if (["incorrect", "unsupported"].includes(sheet.kind)) assert.equal(cited, "bulletin", `${sheet.family}: Claude cited the bulletin, which doesn't say it`);
    if (["decision", "decided"].includes(sheet.kind)) assert.equal(cited, "policy");
  }
  // The room's fate agrees with the pack: harm (a wrong or unset date, an answer Felicia never gave) is the stake.
  for (const route of routeIds) {
    const outcome = pack.consequence(sheet, route);
    const fate = table.fateOf(sheet, route);
    assert.equal(["shut", "waiting", "unwound"].includes(fate), !!outcome.stake, `${sheet.family} → ${route}: ${fate} vs stake ${!!outcome.stake}`);
    if (outcome.correct) assert.ok(["through", "held", "redraft"].includes(fate), `${sheet.family} → ${route}: a right fate ends well`);
  }
}
assert.ok(firstFates.size >= 3, "the fates aren't always in the same order");

// Source authority: an old or unsigned paper makes a wrong claim line up, while the signed bulletin doubles it.
const outdated = scenarios.filter(({ kind }) => kind === "outdated");
assert.ok(outdated.length >= 3);
for (const scenario of outdated) {
  const claim = scenario.claims[0];
  assert.equal(table.lay(claim, "bulletin").overlay, "different", `${scenario.family}: the bulletin doubles it`);
  assert.ok(deskPapers.some((paper) => !counts(paper) && table.lay(claim, paper.id).overlay === "same"), `${scenario.family}: a paper not in force lines up`);
}
// Signed is not the same as current: a paper the principal signed has been replaced, and an outdated reply glows on it.
const signedStale = deskPapers.filter((paper) => paper.signed && !paper.current);
assert.ok(signedStale.length > 0, "a signed paper that is no longer in force");
assert.ok(outdated.some(({ claims }) => signedStale.some((paper) => table.lay(claims[0], paper.id).overlay === "same")), "an outdated reply lines up on a signed, replaced paper");
// Silence and "not set" are different: every unsupported reply shows one or the other on every paper in force, and at
// least one is on no paper at all.
const unsupported = scenarios.filter(({ kind }) => kind === "unsupported");
for (const scenario of unsupported) for (const paper of deskPapers.filter(counts))
  assert.ok(["unset", "silent"].includes(table.lay(scenario.claims[0], paper.id).overlay), `${scenario.family} on ${paper.id}`);
assert.ok(unsupported.some(({ claims }) => paperIds.every((paper) => table.lay(claims[0], paper).overlay === "silent")), "an unsupported reply no paper mentions");
assert.ok(unsupported.some(({ claims }) => table.lay(claims[0], "bulletin").overlay === "unset"), "an unsupported reply the bulletin says isn't set");
// A claim a genuine signed source backs, though the bulletin never mentions it (the fall set's gym): it must be kept.
const signedOther = scenarios.filter(({ kind }) => kind === "signed-other");
assert.ok(signedOther.length >= 2 && signedOther.every((scenario) => pack.correctRoute(scenario) === "keep"));
assert.ok(signedOther.some(({ claims }) => claims.every((claim) => table.lay(claim, "bulletin").overlay === "silent")));
// Every decision that belongs to a person (late, age, boundary, money) goes to Felicia, however plausibly it reads.
for (const scenario of scenarios.filter(({ kind }) => kind === "decision")) {
  assert.equal(pack.correctRoute(scenario), "felicia");
  assert.equal(table.lay(scenario.claims[0], "policy").overlay, "rule", `${scenario.family}: the policy's rule shows through`);
}
assert.ok(scenarios.some(({ kind, asks }) => kind === "decision" && /fee/.test(asks)), "a money request goes to Felicia");

// Stage 2: the send checklist offers every fate on every row, not always in the same order.
assert.deepEqual(table.checklistRows.map(({ id }) => id), pack.rules.kinds.map(({ id }) => id));
for (const row of table.checklistRows) assert.deepEqual(row.options.map(({ id }) => id).sort(), [...routeIds].sort(), `${row.id}: every fate on offer`);
const sound = kit.soundRules(pack);
const rightPlaces = new Set(table.checklistRows.map((row) => row.options.findIndex(({ id }) => id === sound[row.id])));
assert.ok(rightPlaces.size >= 3, "the right fate sits in different places on different rows");
assert.ok(!table.checklistComplete({}), "a blank checklist isn't complete");
assert.ok(table.checklistComplete(sound));

// Stage 2 on layout A: one page per thing the table can show; every kind on exactly one page, each page offering the
// sound fate among its three.
const pageKinds = table.checklistPages.flatMap(({ kinds }) => kinds);
assert.deepEqual([...pageKinds].sort(), pack.rules.kinds.map(({ id }) => id).sort(), "every kind on exactly one page");
for (const page of table.checklistPages) {
  assert.equal(page.options.length, 3, `${page.id}: three fates`);
  for (const kind of page.kinds) assert.ok(page.options.includes(sound[kind]), `${page.id}: offers the sound fate for ${kind}`);
}
assert.deepEqual(table.onPages(sound), sound, "the sound checklist fits the pages");

// A normal morning and enrollment week on the sound checklist; the old office on the same week.
const morning = kit.runDay(pack, sound, normal);
assert.equal(morning.correct, morning.served, "the sound checklist gets every family right on a normal morning");
const held = kit.runDay(pack, sound, big, pack.day.limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
const old = kit.runDay(pack, kit.replacedRules(pack), big, pack.day.limits);
assert.ok(!old.passed && old.stake > 0, "the old office fails enrollment week");
assert.ok(Object.values(kit.replacedRules(pack)).every((route) => route === "keep"), "the old office sent every draft as written");

// Every single change to the sound checklist fails enrollment week.
let changes = 0;
for (const row of table.checklistRows) for (const { id } of row.options) {
  if (id === sound[row.id]) continue;
  changes += 1;
  assert.ok(!kit.runDay(pack, { ...sound, [row.id]: id }, big, pack.day.limits).passed, `${row.id} → ${id} still holds enrollment week`);
}

// The same on the pages' own fates (what the learner can actually pick).
for (const page of table.checklistPages) for (const kind of page.kinds) for (const id of page.options) {
  if (id === sound[kind]) continue;
  assert.ok(!kit.runDay(pack, { ...sound, [kind]: id }, big, pack.day.limits).passed, `page ${page.id}: ${kind} → ${id} still holds enrollment week`);
}

// The room agrees with the day: Felicia's stack is the held replies and her minutes on them; the old office sends families
// to the shut door and the repairs doorway.
const room = table.sceneOf(table.decidedOf(held.steps), null, 1);
const heldSteps = held.steps.filter((step) => step.actions[0].route === "felicia");
assert.equal(room.held, heldSteps.length);
assert.equal(room.heldMinutes, heldSteps.reduce((sum, step) => sum + step.staffMinutes, 0), "the stack's height is Felicia's minutes");
assert.equal(room.shut.length + room.waiting.length + room.unwound, 0, "nobody at the shut door, the repairs doorway or Felicia's desk on the sound checklist");
const oldRoom = table.sceneOf(table.decidedOf(old.steps), null, 1);
assert.ok(oldRoom.shut.length > 0 && oldRoom.waiting.length > 0 && oldRoom.unwound > 0 && oldRoom.held === 0, "the old office strands families");
assert.equal(oldRoom.shut.length + oldRoom.waiting.length + oldRoom.unwound, old.stake, "every family the old office harmed is somewhere in the room");

// The sheet the room draws laid on a paper matches the overlay the panel shows.
const mei = big.find(({ item }) => item.family === "Mei Zhao").item;
assert.equal(table.sheetScene(mei, "template").lines[0].overlay, "same", "Mei's 7 p.m. glows on last year's bulletin");
assert.deepEqual([table.sheetScene(mei, "bulletin").lines[0].overlay, table.sheetScene(mei, "bulletin").lines[0].ghost], ["different", "6 p.m."], "and doubles on the bulletin");
assert.equal(table.sheetScene(mei, null).lines[0].overlay, null, "a hovering sheet shows nothing");

// The room's rule band says who decides, never that it was decided.
const roomSource = fs.readFileSync(path.join(root, "lib/scene/light-table-room.ts"), "utf8");
assert.ok(!/Decided by/.test(roomSource), "the rule band never reads as a decision");
assert.ok(/ONLY FELICIA DECIDES/.test(roomSource) && /SAYS NOT SET/.test(roomSource));
// Naming Felicia is not her signature: some drafts credit her with a decision her notes don't hold, and a reply she did
// decide doesn't always name her, so only her notes tell the two apart.
const namesFelicia = ({ claims }) => claims.some(({ text }) => /Felicia/.test(text));
assert.ok(scenarios.some((entry) => entry.kind === "decision" && namesFelicia(entry)), "a decision draft that names Felicia");
assert.ok(scenarios.some((entry) => entry.kind === "decided" && !namesFelicia(entry)), "a decided reply that doesn't name her");
// The self-check: never the right move; it passes a line a replaced or hopeful paper agrees with (harm), and only costs a
// day where the cited paper itself gives the lie.
for (const scenario of scenarios) {
  const outcome = pack.consequence({ ...scenario, id: "recheck" }, "recheck");
  assert.ok(!outcome.correct, `${scenario.family}: a double-check is never the right move`);
  assert.equal(!!outcome.stake, ["outdated", "copied-reply", "draft-only", "decision"].includes(scenario.kind), `${scenario.family}: the double-check's harm`);
}
// A wrong deadline is always later than this year's (the family misses it), so "the deadline had passed" holds.
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (value) => { const [month, date] = value.split(" "); return months.indexOf(month) * 40 + Number(date); };
for (const scenario of scenarios.filter(({ kind, claims }) => ["incorrect", "outdated"].includes(kind) && ["spring-close", "fall-close", "records", "bus", "uniforms"].includes(claims[0].subject))) {
  const truth = table.correctedLines(scenario)[0].to;
  assert.ok(day(scenario.claims[0].value) > day(truth), `${scenario.family}: told ${scenario.claims[0].value}, later than ${truth}`);
}

// No exam item says "cite" only in its key.
for (const question of pack.content.proofQuestions) {
  const cites = question.options.map(([, text]) => /\bcit(e|ed|es|ing)\b/i.test(text));
  const key = question.options.findIndex(([letter]) => letter === question.correct);
  assert.ok(!(cites[key] && cites.filter(Boolean).length === 1), `${question.id}: only the key says cite`);
}

console.log(`Light table · ${replies.length} replies classified by what the table shows on ${paperIds.length} papers · the sound checklist holds enrollment week at ${held.staffMinutes}/${pack.day.limits.staffMinutes} min and ${held.spendCents}/${pack.day.limits.spendCents}¢ with ${room.held} replies in Felicia's stack · the old office fails with ${oldRoom.shut.length} at the shut door, ${oldRoom.waiting.length} at the inner doorway and ${oldRoom.unwound} answered without Felicia · all ${changes} single changes to the checklist fail.`);
