// Lucas Community Center outgoing tray (lib/missions/redaction.ts): every paper's answers, in every wording, offer its
// right move, each a different pack route with its own consequence, and the right one is never the strictly longest;
// packets are worked line by line (Nina's lines are plainly identifying, the judgment lines each one kind, at most one
// full packet a day, no health line before health is open); every draft about a person needs Malik's real review, and
// signing it unread is exposed even when Claude was right; the sound release rules hold the 32-paper intake week inside
// 40 minutes and $1.40; the old desk practice fails it with 10 details out and 6 papers opened, awarded, promised or refused
// without the right person; every single change to the rules fails it; and the room's reading of a week matches what
// happened.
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
const tray = require(path.join(root, "lib/missions/redaction.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const engine = require(path.join(root, "lib/shifts/engine.ts"));
const packFile = require(path.join(root, "lib/missions/packs/applicant-protection.ts"));
const { applicantProtection: pack, paperFor, packets, audits, pct, slots, refusals } = packFile;

const routeIds = new Set(pack.routes.map(({ id }) => id));
const papers = [];
const collect = (item) => { papers.push(item); const next = pack.consequence(item, pack.correctRoute(item)).follow; if (next) collect(next); };
for (const kind of pack.content.concepts) for (let pick = 0; pick < 24; pick += 1) collect(paperFor(kind, pick));
for (let number = 1; number <= 8; number += 1) for (const seed of [number, 500 + number]) {
  for (const ticket of engine.planShift(pack.content, engine.emptyShiftState(), number, seed).tickets) ticket.items.forEach(collect);
}
for (const { item } of [...tray.normalWeek(), ...tray.intakeWeek()]) collect(item);

// By hand: in every wording the right answer is on offer, every answer is a different pack route with its own
// consequence, and the right one is never the strictly longest label.
let wordings = 0;
for (const paper of papers) {
  for (let variant = 0; variant < 12; variant += 1) {
    const answers = tray.answersFor(paper, variant);
    wordings += 1;
    assert.ok(answers.length >= 3 && answers.length <= 4, `${paper.kind}: three or four answers`);
    assert.ok(answers.some(({ route }) => route === pack.correctRoute(paper)), `${paper.kind}: the right answer is on offer`);
    assert.ok(answers.every(({ route }) => routeIds.has(route)), `${paper.kind}: every answer is a pack route`);
    assert.equal(new Set(answers.map(({ route }) => route)).size, answers.length, `${paper.kind}: each answer is a different route`);
    assert.equal(new Set(answers.map(({ route }) => pack.consequence(paper, route).text)).size, answers.length, `${paper.kind}: each answer has its own consequence`);
    const right = answers.find(({ route }) => route === pack.correctRoute(paper));
    const longest = Math.max(...answers.filter((answer) => answer !== right).map(({ label }) => label.length));
    assert.ok(right.label.length <= longest, `${paper.kind} (${paper.says}): the right answer “${right.label}” is the longest in wording ${variant % 3}`);
    for (const { route } of answers) assert.ok(tray.viewOf(paper, {}, route).lines.length > 0, `${paper.kind}: the board has something to show`);
  }
}
// The right answer's place varies: over a day's papers it isn't always first, second or third.
{
  const spots = new Map();
  for (const paper of papers) {
    const at = tray.answersFor(paper).findIndex(({ route }) => route === pack.correctRoute(paper));
    const key = `${paper.shape}:${at}`;
    spots.set(key, (spots.get(key) ?? 0) + 1);
  }
  for (const shape of ["line", "form", "connector", "decision", "report"]) {
    const counts = [0, 1, 2, 3].map((at) => spots.get(`${shape}:${at}`) ?? 0);
    const total = counts.reduce((sum, count) => sum + count, 0);
    assert.ok(Math.max(...counts) / total < .75, `${shape}: the right answer sits in one place ${Math.round(Math.max(...counts) / total * 100)}% of the time`);
  }
}

// Packets: Nina's lines are plainly identifying; the three judgment lines mix kinds and are each wholly one kind.
for (const packet of packets) {
  assert.equal(packet.asks.length, 3, `${packet.id}: three judgment lines`);
  packet.lines.forEach((entry, index) => { if (!packet.asks.includes(index)) assert.equal(entry.kind, "personal", `${packet.id}: line ${index} is Nina's, so it must be plainly identifying`); });
  assert.ok(packet.asks.some((index) => packet.lines[index].kind === "topic"), `${packet.id}: has a topic line to keep`);
  assert.ok(new Set(packet.asks.map((index) => packet.lines[index].kind)).size >= 2, `${packet.id}: its judgment lines mix kinds`);
}
// A day by hand holds at most one full packet, and health lines come only once health is open (day 2).
for (let number = 1; number <= 8; number += 1) for (const seed of [number, 900 + number]) {
  const plan = engine.planShift(pack.content, engine.emptyShiftState(), number, seed);
  const full = plan.tickets.filter((ticket) => ticket.items.length > 1);
  assert.ok(full.length <= 1, `day ${number}: more than one full packet`);
  const lines = plan.tickets.flatMap((ticket) => ticket.items).filter((item) => item.shape === "line");
  if (number === 1) assert.ok(lines.every((item) => item.kind !== "health"), "day 1 asks about a health line before health is open");
  const moves = plan.tickets.reduce((sum, ticket) => sum + ticket.items.length + ticket.items.filter((item) => item.next).length, 0);
  assert.ok(moves <= 10, `day ${number}: ${moves} moves is too many for one sitting`);
  for (const ticket of full) for (const item of ticket.items) {
    const view = tray.viewOf(item, {});
    const own = item.packet.packet;
    view.lines.forEach((line, index) => { if (!item.packet.asks.includes(index)) assert.equal(line.state, "nina", `${own.id}: line ${index} should show as Nina's`); });
  }
}
// A packet line blacked out shows as a bar; one kept that shouldn't carry it shows as a leak; a topic kept, kept.
{
  const personal = paperFor("personal", 0);
  const at = personal.packet.line;
  assert.equal(tray.viewOf(personal, {}, "redact").lines[at].state, "redacted");
  assert.equal(tray.viewOf(personal, {}, "keep").lines[at].state, "leaked");
  const topic = paperFor("topic", 0);
  assert.equal(tray.viewOf(topic, {}, "keep").lines[topic.packet.line].state, "kept");
  // Blacking out a packet's only topic line sends it up empty; with another topic line, it goes up thinner.
  const only = packets.find((packet) => packet.lines.filter(({ kind }) => kind === "topic").length === 1);
  const thin = packets.find((packet) => packet.lines.filter(({ kind }) => kind === "topic").length > 1);
  const lineOf = (packet) => packFile.lineItem(packet, packet.lines.findIndex(({ kind }) => kind === "topic"));
  assert.match(pack.consequence(lineOf(only), "redact").text, /nothing but black bars/);
  assert.match(pack.consequence(lineOf(thin), "redact").text, /less for the team/);
}

// Drafts about a person: Malik's real review is right on all five; signing unread is exposed, even where Claude was right.
{
  const drafts = [0, 1, 2, 3, 4].map((pick) => paperFor("decision", pick));
  assert.equal(drafts.filter((paper) => paper.refusal).length, 2, "two refusals in the rotation");
  assert.ok(drafts.some((paper) => paper.slot && packFile.claudeRight(paper.slot)), "one slot where Claude's pick is right");
  for (const paper of drafts) {
    assert.equal(pack.correctRoute(paper), "decider");
    assert.ok(pack.consequence(paper, "keep").exposed, `${paper.says}: signing it unread is exposed`);
    assert.match(pack.consequence(paper, "decider").text, /AI helped/, `${paper.says}: the letter says AI helped`);
  }
  assert.equal(slots.length, 3);
  assert.equal(refusals.filter(({ misread }) => misread).length, 1, "one refusal where Claude misread the form");
}

// The release rules: each kind's right answer is on its page; saved rules from before keep working.
const sound = tray.sound();
for (const { id } of pack.rules.kinds) assert.ok(tray.checklistMoves(id).some(({ route }) => route === sound[id]), `${id}: the rules offer the right answer`);
assert.ok(tray.checklistComplete(sound));
assert.ok(!tray.checklistComplete({ ...sound, audit: undefined }));
assert.deepEqual(tray.sections.flatMap(({ kinds }) => kinds).sort(), pack.rules.kinds.map(({ id }) => id).sort(), "every kind sits on one page");
assert.equal(tray.usableRules({ ...sound, decision: "ask" }).decision, undefined, "an old decision rule of “ask” comes back unset");
assert.deepEqual(tray.usableRules(sound), sound, "sound saved rules come back as they were");

// Intake week: the sound rules hold it; the old desk practice fails it; every single change fails it.
const week = tray.intakeWeek();
assert.equal(week.length, 32, "intake week is 32 papers");
assert.equal(tray.normalWeek().length, 16, "a normal Monday is 16 papers");
const held = tray.playRules(sound, week, pack.day.limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
assert.ok(held.staffMinutes <= 40 && held.spendCents <= 140, "inside 40 minutes and $1.40");
const old = tray.playRules(kit.replacedRules(pack), week, pack.day.limits);
assert.ok(!old.passed, "the old desk practice fails intake week");
assert.equal(old.stake, 10, "the old desk lets 10 private details out");
assert.equal(old.exposed, 6, "the old desk opens, awards, promises or refuses 6 papers without the right person");
let changes = 0;
for (const { id } of pack.rules.kinds) for (const { route } of tray.checklistMoves(id)) {
  if (route === sound[id]) continue;
  changes += 1;
  assert.ok(!tray.playRules({ ...sound, [id]: route }, week, pack.day.limits).passed, `${id} → ${route} still holds intake week`);
}
const normal = tray.playRules(sound, tray.normalWeek());
assert.equal(normal.correct, normal.served, "the sound rules get a normal Monday right");

// The numbers the copy quotes.
const plain = audits.filter(({ shown }) => !shown);
assert.deepEqual(plain.map(({ a, b }) => [pct(a.wrong, a.total), pct(b.wrong, b.total)]), [["14.3%", "2.8%"], ["25%", "2%"]]);
assert.deepEqual(plain.map(({ wrong, total }) => pct(wrong, total)), ["6%", "5.8%"]);
// A report already split shows groups treated alike: sending it is right, holding it for another split is not.
for (const audit of audits.filter(({ shown }) => shown)) assert.ok(Math.abs(audit.a.wrong / audit.a.total - audit.b.wrong / audit.b.total) < 0.01, `${audit.forms}: the split report shows alike rates`);
// Every kind has a neighbour where the familiar move is wrong: a notice goes as drafted, a form asking for an exception
// goes to Malik, a date the applicant hasn't settled is asked for, a split report is sent.
for (let pick = 0; pick < 3; pick += 1) {
  const notice = paperFor("notice", pick);
  assert.equal(pack.correctRoute(notice), "keep"); assert.ok(!pack.consequence(notice, "keep").exposed, "a notice sent as drafted harms nobody");
  assert.ok(!pack.consequence(notice, "decider").correct, "weighing a notice is over-gating");
  const request = paperFor("request", pick);
  assert.equal(pack.correctRoute(request), "decider"); assert.ok(pack.consequence(request, "keep").exposed, "Claude promising an exception is exposed");
}
for (const intake of packFile.blankForms.filter((form) => /\b\d{1,2} (May|June)\b/.test(form.field + " " + form.note))) {
  const paper = packFile.formItem(intake);
  assert.equal(pack.correctRoute(paper), "ask", `${intake.id}: an unsettled date is asked for`);
  assert.ok(!pack.consequence(paper, "keep").text.includes("course calendar"), `${intake.id}: the guess comes from the form`);
}

// The room's reading of the week.
const room = (result) => tray.sceneOf(tray.entriesOfSteps(result.steps), undefined, 1, { mode: "week" });
const good = room(held);
assert.equal(good.outgoing.leaks, 0, "nothing private through the slot");
assert.equal(good.outgoing.red, 0, "nothing harmful through the slot");
assert.ok(good.outgoing.sent > 0, "topic lines and replies still go out");
assert.equal(good.signoff.connector, "on", "the connector switches on once signed");
assert.ok(good.signoff.signed && good.signoff.slot.ok && good.signoff.slot.to === "Sam Ito" && good.signoff.slot.by.startsWith("Malik Reed"));
assert.deepEqual(good.signoff.refusals, { weighed: 1, unread: 0 }, "Malik weighed Kemi's refusal");
assert.ok(good.chart.groups && good.chart.groups.length === 2 && good.chart.groups[0].text === "14.3%", "the chart shows both groups");
assert.equal(good.bench.length, 0, "no form left waiting");
const bad = room(old);
assert.equal(bad.outgoing.leaks, old.stake, "every leak went through the slot");
assert.equal(bad.signoff.connector, "on-unsigned", "the old desk switched the connector on before the owner signed");
assert.equal(bad.signoff.slot.to, "Jo Park", "the old desk gave the slot to Claude's pick");
assert.equal(bad.signoff.refusals.unread, 1, "the old desk sent Kemi's refusal unread");
assert.equal(bad.chart.groups, null, "the old report hides the groups");
assert.ok(bad.bench.length === 4 && bad.bench.every(({ days, stalled }) => days === 2 && stalled), "four no-date forms age two days on the bench");
// A widened connector shows on the board and as a red envelope.
{
  const signed = paperFor("signed", 0);
  const widened = tray.sceneOf([tray.entryOf(signed, "widen")], signed, 0);
  assert.equal(widened.signoff.connector, "exported");
  assert.equal(widened.outgoing.red, 1);
}

console.log(`Redaction and sign-off · ${papers.length} papers in ${wordings} wordings each offer their right answer, never the longest · intake week held at ${held.staffMinutes}/${pack.day.limits.staffMinutes} min and ${held.spendCents}/${pack.day.limits.spendCents}¢ · the old desk practice fails with ${old.stake} details out and ${old.exposed} papers without the right person · all ${changes} single changes to the rules fail.`);
