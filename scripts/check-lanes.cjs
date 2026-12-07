// Jefferson Market Hall lanes (lib/missions/market-lanes.ts) and the closing plan (research/mission-briefs/market-close.md):
//   the lanes: one per route; Paul's slots on Saturday come from his minutes; every wrong total that posts is a ledger line
//   that's off (by a known amount where the slip shows it); handling a slip right never puts it in the ledger as off;
//   by hand: numbers that disagree get one re-read first; what comes back decides (fixed: post; the same, or wrong again:
//   Paul), and every concept has a look-alike whose right move differs;
//   the closing plan: the right plan holds Saturday inside Paul's minutes and the budget (and comes closer to the budget,
//   so the guess can be wrong); the old closing desk gets 15 of 30 right with 11 wrong totals and 2 wrong delivery days;
//   every wrong option on every page fails a step of the normal evening, and the run blames that page; the plan and the
//   pack's per-kind rules agree; a lane painting saved before the plan existed turns into the nearest plan.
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
const lanes = require(path.join(root, "lib/missions/market-lanes.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { marketClose: pack, slipFor } = require(path.join(root, "lib/missions/packs/market-close.ts"));

assert.deepEqual(lanes.lanes.map(({ route }) => route).sort(), pack.routes.map(({ id }) => id).sort(), "one lane per route");
assert.equal(lanes.saturdaySlots, Math.floor(pack.day.limits.staffMinutes / pack.day.routeMinutes.review));
assert.equal(lanes.clockLabel(0), "6:00 p.m.");
assert.equal(lanes.clockLabel(48), "6:48 p.m.");

// ---- The ledger, by hand -------------------------------------------------------------------------------------------------
let slips = 0;
for (const kind of pack.content.concepts) for (let pick = 0; pick < 12; pick += 1) {
  const slip = slipFor(kind, pick);
  slips += 1;
  const right = pack.correctRoute(slip);
  const outcome = pack.consequence(slip, right);
  assert.notEqual(lanes.ledgerRow(slip, { item: slip, route: right, correct: true }, !!outcome.stake).state, "off", `${kind}: handled right, never off`);
  for (const { id } of pack.routes) {
    const result = pack.consequence(slip, id);
    const row = lanes.ledgerRow(slip, { item: slip, route: id, correct: result.correct }, !!result.stake);
    assert.equal(row.state === "off", !!result.stake, `${kind} via ${id}: off exactly when a wrong total posts`);
    if (row.state === "off" && ["mismatch", "credit", "disputed", "stained"].includes(kind)) assert.ok(row.offBy > 0, `${kind}: off by a known amount`);
  }
}
// Numbers that disagree: one re-read with the check's message is the first move on every look-alike (the check can't tell
// a misread from a slip that disagrees with itself); what comes back decides. Fixed: it posts. The same numbers, or a new
// total that still doesn't add up: Paul, and another re-read is wrong.
{
  const disputed = slipFor("disputed", 0);
  assert.equal(pack.correctRoute(disputed), "repair", "a slip that disagrees with itself: one re-read first");
  assert.ok(!pack.consequence(disputed, "review").correct, "straight to Paul before one re-read is a miss");
  const reread = pack.consequence(disputed, "repair");
  assert.ok(reread.correct && reread.minutes === 0 && reread.follow && reread.follow.after === "the re-read", "the first re-read is right and comes back");
  assert.deepEqual([...reread.follow.lines], [...disputed.lines]);
  assert.equal(reread.follow.total, disputed.total);
  const again = pack.consequence(reread.follow, "repair");
  assert.ok(!again.correct && !again.follow, "a second re-read is wrong and ends there");
  assert.ok(pack.consequence(reread.follow, "review").correct, "Paul is right once the re-read came back the same");
  assert.ok(!pack.consequence(reread.follow, "post").correct && pack.consequence(reread.follow, "post").stake, "posting it is a wrong total");
  const kinds = new Map();
  for (let pick = 0; pick < 8; pick += 1) {
    const slip = slipFor("mismatch", pick);
    assert.equal(pack.correctRoute(slip), "repair", "a misread: one re-read first");
    const back = pack.consequence(slip, "repair").follow;
    const route = pack.correctRoute(back);
    kinds.set(route, (kinds.get(route) ?? 0) + 1);
    assert.equal(route, back.twice ? "review" : "post", "a fixed re-read posts; a second misread goes to Paul");
  }
  assert.ok(kinds.get("post") && kinds.get("review"), "some re-reads come back fixed and some don't");
}
// Every concept has a look-alike whose right move is different (the familiar fix is sometimes wrong); typed is the easy
// win, and its look-alikes come from the other concepts.
for (const concept of pack.content.concepts.filter((concept) => concept !== pack.content.easy)) {
  const routes = new Set();
  for (let pick = 0; pick < 12; pick += 1) {
    let slip = slipFor(concept, pick, undefined, concept === "summary" ? (pick % 2 ? "tonight" : "monday") : undefined);
    while (slip) { const route = pack.correctRoute(slip); routes.add(route); slip = pack.consequence(slip, route).follow; }
  }
  assert.ok(routes.size >= 2, `${concept}: every variant has the same right move`);
}
// A summary's deadline decides the request mode: wanted Monday, batch; needed tonight, live.
assert.equal(pack.correctRoute(slipFor("summary", 0, undefined, "monday")), "batch");
assert.equal(pack.correctRoute(slipFor("summary", 0, undefined, "tonight")), "post");

// ---- The closing plan ----------------------------------------------------------------------------------------------------
const right = { mode: "by-deadline", check: "sum", total: "nullable", sums: "once-then-paul", paul: "segment", day: "docket", examples: "refunds" };
const sound = kit.soundRules(pack);
assert.deepEqual(lanes.planToRules(right), sound, "the right plan is the pack's sound rules");
assert.deepEqual(lanes.rulesToPlan(sound), right, "the sound rules read back as the right plan");
assert.ok(lanes.planSaved(right) && lanes.planSaved(lanes.oldPlan) && !lanes.planSaved({ ...right, mode: "overnight" }));
assert.deepEqual(lanes.readPlan(JSON.stringify(right)), right);
assert.equal(lanes.readPlan("{"), null);
// A painting from before the plan (seven kinds, no stained slips or tonight's summary) still opens Saturday.
const painted = { typed: "post", summary: "batch", mismatch: "repair", disputed: "review", handwritten: "review", date: "docket", credit: "example" };
assert.ok(lanes.paintedBefore(painted) && lanes.planSaved(lanes.rulesToPlan(painted)));
assert.ok(!lanes.paintedBefore({ typed: "post" }));
for (const setting of lanes.settingOrder) {
  const page = lanes.planPages[setting];
  assert.ok(page.options.some(({ id }) => id === right[setting]) && page.options.some(({ id }) => id === lanes.oldPlan[setting]), `${setting}: right and old options exist`);
  // The right option is never strictly the longest on its page.
  const words = (text) => text.split(/\s+/).length;
  const mine = words(page.options.find(({ id }) => id === right[setting]).label);
  assert.ok(page.options.some(({ id, label }) => id !== right[setting] && words(label) >= mine), `${setting}: the right option is the longest`);
}

const limits = pack.day.limits;
const play = (plan, day) => lanes.playLanes(plan, day, limits);
const saturday = play(right, lanes.saturdayClose());
assert.equal(saturday.correct, 30, `the right plan gets Saturday right (${saturday.correct})`);
assert.equal(saturday.stake, 0);
assert.equal(saturday.staffMinutes, 44, `Paul ${saturday.staffMinutes} of 48`);
assert.equal(saturday.spendCents, 130, `spend ${saturday.spendCents} of 135`);
assert.ok(saturday.passed, "the right plan holds Saturday");
assert.ok(saturday.spendCents / limits.spendCents > saturday.staffMinutes / limits.staffMinutes, "the budget is the closest limit (the guess can be wrong)");
assert.ok(lanes.reconciles(saturday.steps.map(lanes.ledgerForStep)), "the ledger reconciles");
for (const step of saturday.steps) assert.equal(lanes.pathForStep(step)[0], "intake");
const old = play(lanes.oldPlan, lanes.saturdayClose());
const wrongDays = old.steps.filter(({ customer, correct }) => customer.item.kind === "date" && !correct).length;
assert.equal(old.correct, 15); assert.equal(old.stake, 11); assert.equal(wrongDays, 2); assert.equal(old.staffMinutes, 88); assert.equal(old.spendCents, 108);
assert.ok(!old.passed && !lanes.reconciles(old.steps.map(lanes.ledgerForStep)), "the old desk's ledger doesn't reconcile");
const allLive = play({ ...right, mode: "all-live" }, lanes.saturdayClose());
assert.ok(allLive.spendCents === 140 && allLive.spendCents > limits.spendCents, `all live: ${allLive.spendCents}¢`);
const untilAgree = play({ ...right, sums: "until-agree" }, lanes.saturdayClose());
assert.ok(untilAgree.spendCents === 154 && untilAgree.stake === 3, `until they agree: ${untilAgree.spendCents}¢, ${untilAgree.stake} made up`);
const paulSums = play({ ...right, sums: "paul" }, lanes.saturdayClose());
assert.ok(paulSums.staffMinutes === 72 && paulSums.staffMinutes > limits.staffMinutes, `straight to Paul: ${paulSums.staffMinutes} min`);
const everySlip = play({ ...right, paul: "every" }, lanes.saturdayClose());
assert.ok(everySlip.staffMinutes > limits.staffMinutes && !everySlip.passed, `every slip to Paul: ${everySlip.staffMinutes} min`);

const evening = play(right, lanes.normalEvening());
assert.ok(evening.correct === evening.served && evening.served === 10 && evening.staffMinutes === 16 && evening.spendCents === 46,
  `the right plan's normal evening: ${evening.correct}/${evening.served}, ${evening.staffMinutes} min, ${evening.spendCents}¢`);
let wrongOptions = 0;
for (const setting of lanes.settingOrder) for (const { id } of lanes.planPages[setting].options) {
  if (id === right[setting]) continue;
  wrongOptions += 1;
  const plan = { ...right, [setting]: id };
  const day = play(plan, lanes.normalEvening());
  const failed = day.steps.filter(({ correct }) => !correct);
  assert.ok(failed.length > 0, `${setting} = ${id} passes the normal evening`);
  assert.ok(failed.some((step) => lanes.blameOf(step, plan).setting === setting), `${setting} = ${id}: the run doesn't blame ${setting}`);
  assert.ok(!play(plan, lanes.saturdayClose()).passed, `${setting} = ${id} holds Saturday`);
}

console.log(`Market lanes · ${lanes.lanes.length} lanes, one per route · ${slips} slips: a ledger line is off exactly when a wrong total posts · the closing plan holds Saturday 30/30 at ${saturday.staffMinutes}/48 min and ${saturday.spendCents}/135¢ (budget closest) · the old desk ${old.correct}/30 with ${old.stake} wrong totals, ${wrongDays} wrong days, ${old.staffMinutes} min of calls · ${wrongOptions} wrong options each fail the normal evening and are blamed by name.`);
