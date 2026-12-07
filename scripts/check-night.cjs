// Northline's migration night (lib/missions/night.ts): the timeline agrees with the migration-review pack, sound rules
// finish the cutover before 6 a.m. with every order kept, the way the last shift worked misses the window, delays carry
// forward in a lane, and the 2:04 a.m. recovery leans on the notes written at 1:20. Also: every kind offers three answers
// with exactly one right, the by-hand night folds the same way, and the dependency night pairs the handover with the pickup.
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
const night = require(path.join(root, "lib/missions/night.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const packModule = require(path.join(root, "lib/missions/packs/migration-review.ts"));
const { migrationReview: pack, answerSet, taskFor } = packModule;
const engine = require(path.join(root, "lib/shifts/engine.ts"));

const sound = kit.soundRules(pack);
const words = (text) => text.split(/\s+/).filter(Boolean).length;

// Each kind offers exactly three answers, one of them right.
for (const { id: kind, sample } of pack.rules.kinds) {
  const set = answerSet[kind];
  assert.equal(set.length, 3, `${kind} offers three answers`);
  assert.equal(new Set(set.map(({ route }) => route)).size, 3, `${kind}'s answers are three different routes`);
  assert.equal(set.filter(({ route }) => route === pack.correctRoute(sample)).length, 1, `${kind} has exactly one right answer`);
  assert.ok(set.some(({ route }) => route === pack.replacedRoute(sample)), `${kind} offers last shift's way`);
  for (const { label, detail } of set) {
    assert.ok(words(detail) <= 7, `${kind}: “${detail}” is long for a detail`);
    assert.ok(!/\b(case|caller|commit|worktree|compaction)\b/i.test(label), `${kind}: “${label}” uses a term before it's taught`);
  }
}

// Every variant's own wording keeps the same three routes. Label length is no cue either way: across all variants (and
// their first stages) the key is the strictly longest label about a third of the time, never always or never.
const keyLengths = { longest: 0, shortest: 0, all: 0 };
const counters = new Map();
const variantTasks = [];
for (const { id: kind } of pack.rules.kinds) for (let pick = 0; pick < packModule.variantCount(kind); pick += 1) {
  const task = taskFor(kind, pick);
  variantTasks.push([kind, pick, task]);
  if (task.next) variantTasks.push([`${kind} stage`, pick, task.next]);
}
for (const [kind, pick, task] of variantTasks) {
  const own = packModule.answersOf(task);
  assert.deepEqual(own.map(({ route }) => route), answerSet[task.kind].map(({ route }) => route), `${kind} ${pick}: its answers are its kind's routes`);
  const key = own.find(({ route }) => route === pack.correctRoute(task));
  assert.ok(key, `${kind} ${pick}: the right route is one of the three answers`);
  keyLengths.all += 1;
  if (own.every((entry) => entry === key || entry.label.length < key.label.length)) keyLengths.longest += 1;
  if (own.every((entry) => entry === key || entry.label.length > key.label.length)) keyLengths.shortest += 1;
  // A counter-variant (a different key from its kind's usual one) only comes by hand: it falls under the runbook line
  // whose answer is its key, and never stands in a normal night, the cutover or a runbook page's example.
  if (task.key) {
    assert.notEqual(task.key, pack.correctRoute({ ...task, key: undefined }), `${kind} ${pick}: a counter-variant's key differs from its kind's`);
    assert.equal(sound[pack.rules.kindOf(task)], task.key, `${kind} ${pick}: it falls under a runbook line whose answer is its key`);
    assert.ok(task.rule && task.hints && task.done, `${kind} ${pick}: a counter-variant has its own rule, hints and result`);
    for (const { route } of own) if (route !== task.key) assert.ok(task.why?.[route] && task.misses?.[route], `${kind} ${pick}: its miss on ${route} is its own`);
    counters.set(task.kind, (counters.get(task.kind) ?? 0) + 1);
  }
  for (const { label, detail } of own) {
    assert.ok(words(detail) <= 7, `${kind} ${pick}: “${detail}” is long for a detail`);
    assert.ok(!/\b(case|caller|commit|worktree|compaction)\b/i.test(label), `${kind} ${pick}: “${label}” uses a term before it's taught`);
  }
  assert.ok(task.facts.length <= 2, `${kind} ${pick}: at most two facts under the evidence`);
  assert.ok(words(task.say) <= 16, `${kind} ${pick}: the line is long (${words(task.say)} words)`);
  // The person says who is about to do what (recipe: "the person says what is about to happen").
  assert.ok(/\babout to\b/.test(task.say), `${kind} ${pick}: “${task.say}” doesn't say what Claude is about to do`);
}

assert.ok(keyLengths.longest / keyLengths.all >= .2 && keyLengths.longest / keyLengths.all <= .45,
  `the key is the longest label on ${keyLengths.longest} of ${keyLengths.all} tasks: aim for about a third`);
assert.ok(keyLengths.shortest / keyLengths.all <= .45, `the key is the shortest label on ${keyLengths.shortest} of ${keyLengths.all} tasks`);
// The kinds with their own answer set each have a counter-variant, so the set alone never names the key.
for (const kind of ["too-broad", "alternative", "vague-feedback"]) assert.ok(counters.get(kind), `${kind} has no counter-variant`);
const usedInDays = [...night.normalNight(), ...night.cutover()].flatMap(({ item }) => [item, ...(item.next ? [item.next] : [])]);
assert.ok(usedInDays.every((task) => !task.key), "a counter-variant stands in a normal night or the cutover");
assert.ok(pack.rules.kinds.every(({ sample }) => !sample.key), "a counter-variant is a runbook page's example");

// The pack's "yesterday cost us N minutes" line counts in the wall's minutes (rework is the pack's minutes times this).
assert.equal(night.reworkFactor, 7, "copy.callbacks multiplies the pack's minutes by 7: change both together");
assert.match(pack.copy.callbacks(2, 3), /21 minutes/, "copy.callbacks speaks in the wall's minutes");

const cutover = night.cutover();
assert.equal(night.cutoverSlots.length, cutover.length, "every cutover task has a slot");
assert.deepEqual([...new Set(night.cutoverSlots.map(({ index }) => index))].sort((a, b) => a - b), cutover.map((_, index) => index));
assert.equal(night.normalSlots.length, night.normalNight().length, "every normal-night task has a slot");
const crash = night.cutoverSlots.find(({ crash }) => crash);
assert.equal(night.clock(crash.at), "2:04 a.m.");
assert.equal(cutover[crash.index].item.kind, "dead-session", "the session that dies is the one picked up at 2:04");
assert.equal(cutover[crash.needs].item.kind, "context-full", "the recovery leans on a notes task");
assert.equal(cutover[crash.needs].item.session, cutover[crash.index].item.session, "the notes are about the session that dies");
assert.ok(night.cutoverSlots.find(({ index }) => index === crash.needs).at < crash.at, "the notes come before the crash");

// Sound rules: every task right, every order kept, finished before 6 a.m. inside both limits; it agrees with the pack.
const held = night.playRunbook(sound, cutover, night.cutoverSlots);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
assert.ok(held.finish <= night.nightLength && held.finish >= night.nightLength - 120, `sound rules finish at ${night.clock(held.finish)}: close enough to 6 a.m. to matter`);
const packDay = kit.runDay(pack, sound, pack.day.big(), pack.day.limits);
assert.equal(held.reviewMinutes, packDay.staffMinutes, "review time is the pack's staff time");
assert.equal(held.spendCents, packDay.spendCents, "spend is the pack's spend");

// The last shift's way of working misses the window and loses orders.
const old = night.playRunbook(kit.replacedRules(pack), cutover, night.cutoverSlots);
assert.ok(!old.passed && old.finish > night.nightLength && old.ordersLost > 0, `the old way finishes at ${night.clock(old.finish)} with ${old.ordersLost} orders lost`);

// Every single wrong answer a kind offers fails the night.
for (const [kind, right] of Object.entries(sound)) for (const { route } of answerSet[kind]) {
  if (route === right) continue;
  assert.ok(!night.playRunbook({ ...sound, [kind]: route }, cutover, night.cutoverSlots).passed, `${kind} → ${route} still holds the night`);
}

// Delays carry forward in a lane: a slow approach early pushes a later task past its slot.
const pushed = night.playRunbook({ ...sound, "too-broad": "direct" }, cutover, night.cutoverSlots);
assert.ok(pushed.bars.some((bar) => bar.lane === "import" && bar.start > bar.scheduled), "rework in the import lane delays what comes after");

// No notes at 1:20 means the 2:04 recovery re-checks, even though picking it up was right.
const noNotes = night.playRunbook({ ...sound, "context-full": "direct" }, cutover, night.cutoverSlots);
const recovery = noNotes.bars.find((bar) => bar.crash);
assert.ok(recovery.missingNeed && recovery.rework >= 30 && recovery.actions.every(({ correct }) => correct));
assert.ok(!night.playRunbook(sound, cutover, night.cutoverSlots).bars.find((bar) => bar.crash).missingNeed);

// A normal night is just shown, not judged.
const normal = night.playRunbook(sound, night.normalNight(), night.normalSlots, false);
assert.equal(normal.correct, normal.served);
assert.equal(normal.goals.length, 0);

// By hand: the night folds from the moves; a pickup after a wrong handover of the same session re-checks.
const handover = taskFor("context-full", 0), pickup = taskFor("dead-session", 0);
const moves = [
  { item: taskFor("one-liner", 0), route: "direct", correct: true, entry: 0 },
  { item: handover, route: "direct", correct: false, entry: 1 },
  { item: taskFor("sweeping", 0), route: "plan", correct: true, entry: 2 },
  { item: pickup, route: "resume", correct: true, entry: 3 },
];
const folded = night.nightSoFar(moves, null, true);
const picked = folded.result.bars.find(({ index }) => index === 3);
assert.ok(picked.missingNeed && picked.rework === night.recheckMinutes, "the pickup re-checks after a handover with no notes");
assert.equal(folded.now, picked.end, "while a result is read the needle stands at the end of its bar");
const written = night.nightSoFar([moves[0], { ...moves[1], route: "offload", correct: true }, moves[2], moves[3]], null, true);
assert.ok(!written.result.bars.find(({ index }) => index === 3).missingNeed, "with the notes written, the pickup doesn't re-check");
const waiting = night.nightSoFar(moves.slice(0, 2), { item: taskFor("sweeping", 1), entry: 2 }, false);
assert.ok(waiting.due && waiting.now === waiting.due.at && waiting.due.at >= night.handSlot(2).at, "a waiting task starts at its slot or when its lane is free");
// A follow-up not answered yet leaves its bar open instead of failing.
const broad = taskFor("too-broad", 0);
const open = night.nightSoFar([{ item: broad, route: "split", correct: true, entry: 0 }], { item: broad.next, entry: 0 }, true);
assert.ok(open.result.bars[0].open && open.result.bars[0].actions.length === 1);

// The dependency night (night 3) brings the handover second and the pickup of the same session fourth.
let deps = 0;
for (let seed = 1; seed <= 40; seed += 1) {
  const state = { concepts: {}, shifts: [] };
  const plan = engine.planShift(pack.content, state, 3, seed);
  const kinds = plan.tickets.map(({ concept }) => concept);
  if (!kinds.includes("context-full")) continue;
  deps += 1;
  assert.equal(kinds[1], "context-full", `seed ${seed}: the handover comes second`);
  assert.equal(kinds[3], "dead-session", `seed ${seed}: the pickup comes fourth`);
  assert.equal(plan.tickets[1].items[0].session, plan.tickets[3].items[0].session, `seed ${seed}: both are the same session`);
  assert.equal(plan.tickets.length, pack.content.size(3), `seed ${seed}: the night keeps its size`);
  for (const ticket of plan.tickets) assert.ok(!(ticket.items[0].avoid ?? []).includes(ticket.customer), `seed ${seed}: ${ticket.customer} would speak of themselves`);
}
assert.ok(deps > 0, "night 3 brings the handover");

console.log(`Stage 1 · ${variantTasks.length} tasks; the key is the longest label on ${keyLengths.longest}, the shortest on ${keyLengths.shortest}; counter-variants: ${[...counters].map(([kind, count]) => `${kind} ${count}`).join(", ")}.`);
console.log(`Northline night · sound rules finish ${night.clock(held.finish)} with every order kept (review ${held.reviewMinutes}/${pack.day.limits.staffMinutes} min, spend $${(held.spendCents / 100).toFixed(2)}) · the old way finishes ${night.clock(old.finish)} with ${old.ordersLost} of ${night.ordersOnShelf} orders lost (${old.served - old.correct} of ${old.served} wrong) · delays carry forward · the 2:04 recovery needs the 1:20 notes · by hand folds the same way.`);
