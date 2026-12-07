// Maplewood School's notice station (lib/missions/scoreboard.ts, research/mission-briefs/notice-pilot.md §8):
//   stage 1: every draft gets three answers, each a different pack route and the right one among them, never the longest;
//     in every answer group the right answer changes from draft to draft, and every kind with twists has more than one
//     right answer (so the kind, and its exam skill, never give the answer away); clean drafts come as forms, emails and
//     board lines, none before its group unlocks; twists come only on kinds met before, and "not measured yet" twists
//     only from day four; the trial's results never say the prompt changed;
//   stage 2: every page's "today" is the first reply prompt's line; one option per page makes every draft it governs
//     right; the sound version two passes the rerun; every single change from it fails the rerun and the pilot week;
//   stage 3: the first reply prompt fails the minutes goal and the board goal; nobody is misinformed while Elena checks.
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
const board = require(path.join(root, "lib/missions/scoreboard.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const engine = require(path.join(root, "lib/shifts/engine.ts"));
const { noticePilot: pack, noticeFor, cleanNotice, groupOf, twistedNotice, twistsOf } = require(path.join(root, "lib/missions/packs/notice-pilot.ts"));
const routeIds = pack.routes.map(({ id }) => id);
const size = ({ label, detail }) => label.length + detail.length;
const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;

// Every draft the mission can show: by hand across days and seeds, the normal day, the week, the rerun, and each kind.
const notices = [];
for (let number = 1; number <= 6; number += 1) for (const seed of [number, 1000 + number, 77 * number]) {
  const plan = engine.planShift(pack.content, engine.emptyShiftState(), number, seed);
  for (const ticket of plan.tickets) {
    const item = ticket.items[0];
    // 7. Clean look-alikes arrive only once their group is open: board lines from day 2, deadline emails from day 3, the
    //    east wing and on-time applications from day 4; at most one clean board line, and two board lines in all.
    if (item.kind === "clean") {
      if (number < 2) assert.equal(item.variant, 0, `day ${number}: only clean forms on day one`);
      if (number < 3) assert.ok([0, 2].includes(item.variant), `day ${number}: no clean email before day three`);
      if (number < 4) assert.ok(item.variant <= 2, `day ${number}: no east-wing or on-time look-alike before day four`);
    }
    // Twists come only on a kind met on an earlier day (never on one introduced today), and the "not measured yet" ones
    // (summer dates, an unlogged application, an unmeasured board line) only from day four.
    if (item.twist) {
      const introduced = new Set(pack.content.unlockOrder[number - 1] ?? []);
      assert.ok(!introduced.has(item.kind), `day ${number}: a twist on ${item.kind}, introduced today`);
      if (number < 4) assert.ok(!["summer", "not-logged", "unmeasured"].includes(item.twist), `day ${number}: ${item.twist} before day four`);
    }
    notices.push(item);
  }
  const lines = plan.tickets.filter(({ items: [item] }) => item.type === "claim");
  assert.ok(lines.filter(({ items: [item] }) => item.kind === "clean").length <= 1, `day ${number}: at most one clean board line`);
  assert.ok(lines.length <= 2, `day ${number}: at most two board lines`);
}
const week = board.pilotWeek();
notices.push(...week.map(({ item }) => item), ...board.normalPilotDay().map(({ item }) => item), ...board.rerun().map(({ item }) => item));
for (const kind of pack.content.concepts) for (let pick = 0; pick < 12; pick += 1) notices.push(noticeFor(kind, pick));
for (let variant = 0; variant <= 4; variant += 1) for (let pick = 0; pick < 12; pick += 1) notices.push(cleanNotice(variant, pick));
for (const [kind, twists] of Object.entries(twistsOf)) for (const twist of twists) for (let pick = 0; pick < 8; pick += 1) notices.push(twistedNotice(kind, twist, pick));
// A kind with twists has more than one right answer, so neither the kind nor its exam skill gives the answer away.
for (const kind of Object.keys(twistsOf)) {
  const routes = new Set(notices.filter((notice) => notice.kind === kind).map((notice) => pack.correctRoute(notice)));
  assert.ok(routes.size >= 2, `${kind}: the right answer is always ${[...routes][0]}`);
}
assert.deepEqual(new Set(notices.filter(({ kind }) => kind === "clean").map(groupOf)), new Set(["form", "deadline", "eastwing", "late", "board"]),
  "clean drafts come as forms, emails of every group and board lines");

// 1–2. Three answers, three different pack routes, the right one among them and never strictly the longest.
const rightRoutes = new Map();
for (const notice of notices) {
  const answers = board.answersFor(notice);
  const right = pack.correctRoute(notice);
  assert.equal(answers.length, 3, `${notice.id}: three answers`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${notice.id}: each answer a different route`);
  assert.ok(answers.every(({ route }) => routeIds.includes(route)), `${notice.id}: every answer is a pack route`);
  const mine = answers.find(({ route }) => route === right);
  assert.ok(mine, `${notice.id} (${notice.kind}): the right answer is on offer`);
  assert.ok(answers.some((answer) => answer !== mine && size(answer) >= size(mine)), `${notice.id} (${notice.kind}): the right answer is the longest`);
  assert.equal(board.hintsFor(notice).length, 2, `${notice.id}: two hints`);
  assert.ok(board.missNoteFor(notice, answers.find((answer) => answer !== mine).route), `${notice.id}: a miss note`);
  const group = groupOf(notice);
  rightRoutes.set(group, new Set([...(rightRoutes.get(group) ?? []), right]));
  if (notice.kind === "blank-date" && !notice.twist) assert.ok(notice.booked && notice.draft.includes(notice.booked) && notice.visit === null, `${notice.id}: a blank form's draft books a day nobody chose`);
  // The box under ~110 words: the speaker's line, the box, the question and the answers.
  const box = board.boxOf(notice);
  const count = words(board.speakerLine(notice)) + words(box.kind) + words(box.headline) + box.lines.reduce((sum, [a, b]) => sum + words(a) + words(b), 0)
    + 2 + words(board.questionFor(notice)) + answers.reduce((sum, { label, detail }) => sum + words(label) + words(detail), 0);
  assert.ok(count <= 110, `${notice.id} (${notice.kind}): ${count} words on the work screen`);
}
// 3. In every group the right answer changes from draft to draft.
for (const [group, routes] of rightRoutes) assert.ok(routes.size >= 2, `${group}: the right answer is always ${[...routes][0]}`);

// 8. The trial never claims the prompt changed, and nothing says nobody checks.
for (const notice of notices) for (const route of routeIds) {
  const { text } = pack.consequence(notice, route);
  assert.ok(!/\bnow (lists|says|gives)\b/.test(text), `${notice.kind} → ${route}: the prompt doesn't change in the trial: ${text}`);
}
const learnerText = JSON.stringify([pack.copy, pack.guide, pack.day.brief, pack.day.held, pack.day.missed, pack.content.conceptNotes, board.pages]);
assert.ok(!/nobody checks/i.test(learnerText), "no copy says nobody checks a reply");

// The measurements: 14 → 11 a reply is 3 minutes, not the 7 drafting alone shows; the weekend columns are empty.
assert.equal(board.perReply.before - board.perReply.after, 3);
assert.equal(board.draftingOnlySaving, 7);
assert.equal(board.surveyByDay.reduce((sum, count) => sum + count, 0), 30);
assert.deepEqual(board.surveyByDay.slice(5), [0, 0]);

// 4. Each page: "today" is one of its options (the first reply prompt's line), and exactly one option gets every draft
//    it governs right; the right option doesn't sit in the same place on every page.
const governed = (page) => notices.filter((notice) => board.pageOfNotice(notice) === page.id);
const soundAt = new Set(board.pages.map((page) => page.options.findIndex(({ id }) => id === board.soundPrompt[page.id])));
assert.ok(soundAt.size >= 2 && !soundAt.has(-1), "the sound line sits in the same place on every page");
for (const page of board.pages) {
  assert.ok(page.options.some(({ id }) => id === board.versionOne[page.id]), `${page.id}: today is one of its options`);
  assert.notEqual(board.versionOne[page.id], board.soundPrompt[page.id], `${page.id}: the first reply prompt already has the sound line`);
  assert.ok(governed(page).length > 0, `${page.id}: governs some drafts`);
  const good = page.options.filter(({ id }) => governed(page).every((notice) => board.draftOutcome(notice, id).correct));
  assert.deepEqual(good.map(({ id }) => id), [board.soundPrompt[page.id]], `${page.id}: exactly one sound line`);
  assert.equal(page.hints.length, 2, `${page.id}: two hints`);
  for (const sample of page.samples) assert.ok(page.kinds.includes(sample.kind), `${page.id}: its samples are its own kinds`);
  // The right option is never strictly the longest on its page.
  const sizes = page.options.map(({ label, detail }) => label.length + detail.length);
  const own = sizes[page.options.findIndex(({ id }) => id === board.soundPrompt[page.id])];
  assert.ok(sizes.some((value, at) => page.options[at].id !== board.soundPrompt[page.id] && value >= own), `${page.id}: the sound line is the longest option`);
}
// Every draft on a run is either right or costs Elena minutes; nobody is misinformed while she checks.
for (const notice of notices) for (const page of board.pages) for (const { id } of page.options) {
  const outcome = board.draftOutcome(notice, id);
  assert.ok(outcome.correct ? outcome.minutes === 0 : outcome.minutes > 0, `${notice.kind} on ${id}: costs what it should`);
  assert.ok(!outcome.stake, `${notice.kind} on ${id}: nobody is misinformed while Elena checks`);
  assert.ok(outcome.text.length < 220, `${notice.kind} on ${id}: text too long`);
}

// The rerun passes on the sound version two; every single change from it fails the rerun and the pilot week.
const limits = pack.day.limits;
const rerun = board.rerun();
const sound = board.playPrompt(board.soundPrompt, rerun);
assert.equal(sound.correct, sound.served, "the sound version two passes the rerun");
const held = board.playPrompt(board.soundPrompt, week, limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
let changes = 0;
for (const page of board.pages) for (const { id } of page.options) {
  if (id === board.soundPrompt[page.id]) continue;
  changes += 1;
  const prompt = { ...board.soundPrompt, [page.id]: id };
  const day = board.playPrompt(prompt, rerun);
  assert.ok(day.correct < day.served, `${page.id} → ${id} still passes the rerun`);
  assert.ok(!board.playPrompt(prompt, week, limits).passed, `${page.id} → ${id} still holds the week`);
  // Each failure names this page.
  for (const step of day.steps.filter(({ correct }) => !correct)) assert.equal(board.pageAtFault(step, prompt).setting, page.id);
}

// 6. The first reply prompt on the same week fails the minutes goal and the board goal; no family is misinformed either way.
const old = board.playPrompt(board.versionOne, week, limits);
const goal = (result, label) => result.goals.find((entry) => entry.label.startsWith(label)).passed;
assert.ok(!goal(old, "Staff follow-up") && !goal(old, "No line on the board"), "the first reply prompt fails the minutes and the board goals");
assert.equal(old.stake, 0, "Elena checks every draft, so nobody is misinformed");
const oldBoard = board.boardOfDrafts(old.steps);
assert.ok(oldBoard.sentBack > 0 && oldBoard.lines.every(({ state }) => state === "inflated"), "the first prompt's week: drafts sent back, red lines");
const honest = board.boardOfDrafts(held.steps);
assert.ok(honest.lines.length === 3 && honest.lines.every(({ state }) => state === "supported") && honest.sentBack === 0, "version two's week: three measured lines, nothing sent back");

// Stage-1 tallies by hand: the right route on every draft of the week makes an honest board.
const byHand = board.boardOf(week.map(({ item }) => board.tally(item, pack.correctRoute(item))));
assert.equal(byHand.misinformed, 0);
assert.ok(byHand.lines.every(({ state }) => state === "supported") && byHand.headline.state === "supported");
assert.ok(byHand.sentBack > 0 && byHand.felicia > 0, "corrections and Felicia's requests reach their trays");

// The saved rules a prompt amounts to are complete pack rules.
assert.ok(kit.rulesComplete(pack, board.kindRulesOf(board.soundPrompt)));
assert.ok(kit.rulesComplete(pack, board.kindRulesOf(board.versionOne)));
assert.deepEqual(board.parsePrompt(JSON.stringify(board.soundPrompt)), board.soundPrompt);
assert.ok(board.promptComplete(board.parsePrompt(JSON.stringify(board.soundPrompt))));
// Old saves: a protocol without the rounded deadline takes the wrong-deadline rule.
assert.equal(board.withRenamedKinds({ "wrong-deadline": "restore" })["rounded-date"], "restore");

// The room's scene carries the board as drawn.
const scene = board.sceneOf(honest, "PILOT WEEK", null, "board");
assert.equal(scene.before - scene.after, 3);
assert.deepEqual([scene.split.before[0] + scene.split.before[1], scene.split.after[0] + scene.split.after[1]], [14, 11]);
assert.ok(scene.returned.length <= 8);

console.log(`Notice station · ${notices.length} drafts each get three answers with the right one never the longest · right answers vary in all ${rightRoutes.size} groups · version two holds the week (${held.staffMinutes}/${limits.staffMinutes} min) · the first reply prompt corrects ${oldBoard.sentBack} drafts by hand (${old.staffMinutes} min) and posts ${oldBoard.lines.length} red lines · all ${changes} single changes fail the rerun and the week.`);
