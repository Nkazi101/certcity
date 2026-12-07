// City Dispatch stages two and three (lib/shifts/dispatch-rules.ts): the rules Claude follows at the counter, the normal
// day that shows them, and the peak day that judges them. Checks that only sound rules hold the peak day, that every
// single wrong rule fails at least one goal, the save round trip and merge, and the city impact source.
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
const r = (file) => require(path.join(root, file));
const rules = r("lib/shifts/dispatch-rules.ts");
const dispatch = r("lib/shifts/dispatch.ts");
const storage = r("lib/shifts/dispatch-rules-storage.ts");
const { cityImpact } = r("lib/city-impact.ts");
const { isProgressKey } = r("lib/progress-storage.ts");
const { mergeProgressValues } = r("lib/progress-merge.ts");

const { ruleKinds, soundRules, replacedRules, runDay, normalDay, peakDay, peakLimits, ruleKind, rulesComplete } = rules;
const sound = soundRules();
const routeIds = dispatch.routes.map(({ id }) => id);

// The peak day holds every kind of result the rules cover, and a customer with two orders.
const peak = peakDay();
assert.equal(peak.length, 30);
const kinds = new Set(peak.filter(({ lookups }) => lookups.length === 1).map(({ lookups }) => ruleKind(lookups[0])));
for (const { id } of ruleKinds.filter(({ id }) => id !== "timeout-retried")) assert.ok(kinds.has(id), `the peak day includes ${id}`);
assert.ok(peak.some(({ lookups }) => lookups.length > 1), "the peak day includes a customer with two orders");
assert.ok(peak.some(({ lookups }) => lookups[0].outcome === "timeout" && lookups[0].next === "timeout" && !lookups[0].asksForPerson), "some retries time out too");
assert.equal(new Set(peak.flatMap(({ lookups }) => lookups.map(({ callId }) => callId))).size, peak.reduce((sum, { lookups }) => sum + lookups.length, 0), "call ids are unique");

// Sound rules hold the day inside both limits; the replaced lookup doesn't.
const held = runDay(sound, peakDay(), peakLimits);
assert.ok(held.passed, "sound rules hold the peak day");
assert.equal(held.correct, held.served);
assert.ok(held.staffMinutes <= peakLimits.staffMinutes && held.spendCents <= peakLimits.spendCents);
assert.equal(held.falseNotFound + held.unhonored + held.exposed, 0);
const old = runDay(replacedRules(), peakDay(), peakLimits);
assert.ok(!old.passed && old.falseNotFound > 0 && old.unhonored > 0, "the old lookup fails the peak day the way the city saw it fail");

// Every single wrong rule fails at least one goal, so the peak day can't be held by luck.
let wrongRules = 0;
for (const { id } of ruleKinds) for (const route of routeIds.filter((route) => route !== sound[id])) {
  wrongRules += 1;
  const day = runDay({ ...sound, [id]: route }, peakDay(), peakLimits);
  assert.ok(!day.passed, `${id} → ${route} should not hold the peak day`);
  assert.ok(day.goals.filter(({ passed }) => !passed).length >= 1);
}
assert.ok(!runDay({ ...sound, pairing: "by-arrival" }, peakDay(), peakLimits).passed, "pairing by arrival fails the day");
// The limits each catch a kind of mistake on their own: over-escalating costs staff time, over-retrying costs spend.
const overEscalate = runDay({ ...sound, empty: "handoff" }, peakDay(), peakLimits);
assert.ok(!overEscalate.goals.find(({ label }) => label.startsWith("Staff follow-up")).passed, "handing off finished searches runs over the staff limit");
const overRetry = runDay({ ...sound, "timeout-retried": "retry" }, peakDay(), peakLimits);
assert.ok(overRetry.spendCents > held.spendCents, "a third attempt sends another lookup");

// Each step's outcome is the counter's own consequence for that result and route.
for (const step of held.steps.filter(({ customer }) => customer.lookups.length === 1)) {
  for (const action of step.actions) assert.deepEqual(
    { correct: action.correct, text: action.text },
    (({ correct, text }) => ({ correct, text }))(dispatch.consequence(action.lookup, action.route)));
}
// A retry that clears shows as served; a retry that fails again is handed off with both attempts.
assert.ok(held.steps.some(({ actions, scene }) => actions.length === 2 && actions[1].route === "status" && scene === "served"));
assert.ok(held.steps.some(({ actions, scene }) => actions.length === 2 && actions[1].route === "handoff" && scene === "handed-off"));

// The normal day: one of each kind; sound rules get every customer right, and the room sees hand-offs.
const normal = runDay(sound, normalDay());
assert.equal(normal.correct, normal.served);
assert.equal(normal.goals.length, 0, "a normal day isn't judged against limits");
assert.ok(normal.steps.some(({ scene }) => scene === "handed-off"));
const told = runDay({ ...sound, "timeout-first": "no-match" }, normalDay());
assert.ok(told.steps.some(({ scene }) => scene === "told-not-found"), "a false not-found shows as one in the room");
const exposed = runDay({ ...sound, denied: "status" }, normalDay());
assert.ok(exposed.steps.some(({ scene }) => scene === "exposed"), "details given to the wrong person show as exposed");

// Rules count as saved only when every kind and the pairing rule are set.
assert.ok(rulesComplete(sound));
assert.ok(!rulesComplete({ ...sound, pairing: undefined }));
assert.ok(!rulesComplete({ found: "status" }));

// Saves: a shift key that follows the account, unknown routes dropped, attempts merged by id across devices.
assert.ok(isProgressKey(storage.dispatchRulesKey));
const run = (id, passed, date = "2026-11-25") => ({ id, day: "peak", date, passed, served: 30, correct: passed ? 30 : 24, staffMinutes: 27, spendCents: 176, falseNotFound: 0,
  baseline: { served: 30, correct: 7, staffMinutes: 129, spendCents: 128, falseNotFound: 18 } });
const saved = { version: 1, rules: { ...sound, found: "teleport" }, attempts: [run("peak-1", true, "2026-11-24"), run("peak-2", false), { id: 3 }] };
const parsed = storage.parseRulesState(JSON.parse(JSON.stringify(saved)));
assert.equal(parsed.rules.found, undefined, "unknown routes are dropped");
assert.equal(parsed.rules.empty, "no-match");
assert.equal(parsed.attempts.length, 2, "malformed attempts are dropped");
assert.equal(storage.passedPeak(parsed).id, "peak-1", "the latest run that held the day");
assert.equal(storage.passedPeak({ ...parsed, attempts: [run("peak-2", false)] }), null);
assert.equal(storage.parseRulesState({ version: 2 }), null);
const base = JSON.stringify({ version: 1, rules: sound, attempts: [] });
const merged = JSON.parse(mergeProgressValues(storage.dispatchRulesKey, base,
  JSON.stringify({ version: 1, rules: sound, attempts: [run("peak-a", true)] }), JSON.stringify({ version: 1, rules: sound, attempts: [run("normal-b", true)] })));
assert.deepEqual(merged.attempts.map(({ id }) => id).sort(), ["normal-b", "peak-a"], "runs from two devices both survive");

// City impact: the peak day against the old lookup on the same customers.
const impact = cityImpact({ policy: null, shifts: [], missions: [], peak: run("peak-1", true) });
assert.equal(impact.sources.length, 1);
assert.deepEqual(impact.totals, { staffMinutes: 129 - 27, wrongAnswers: 23, spendCents: 128 - 176 });
assert.match(impact.sources[0].period, /30-customer peak day/);

// The scored check and 7-day review (v3) cover what the counter teaches, and the server grades the same items.
const { skillChecks, previousSkillChecks, checkForAttempt } = r("lib/exam-practice.ts");
const migration = fs.readFileSync(path.join(root, "supabase/migrations/20261126090000_dispatch_counter_checks.sql"), "utf8");
const sql = (value) => value.replace(/'/g, "''");
for (const stage of ["first", "followup"]) {
  const check = skillChecks[stage];
  assert.match(check.id, /\.v3$/);
  assert.ok(migration.includes(`'${check.id}'`), `${check.id} is a server form`);
  for (const item of check.questions) {
    assert.ok(migration.includes(sql(JSON.stringify({ id: item.id, prompt: item.prompt, options: item.options }))), `${check.id}.${item.id}: the server prompt matches the app`);
    assert.ok(migration.includes(sql(JSON.stringify({ correct: item.correct, explanation: item.explanation }))), `${check.id}.${item.id}: the server key matches the app`);
    assert.ok(item.correct.every((id) => item.options.some(([option]) => option === id)));
  }
  assert.equal(checkForAttempt(stage, previousSkillChecks[stage].id), previousSkillChecks[stage], "v2 attempts still show their own questions");
  assert.equal(checkForAttempt(stage, check.id), check);
}
const covered = (ids) => new Set([...skillChecks.first.questions, ...skillChecks.followup.questions].map(({ id }) => id).filter((id) => ids.includes(id)));
assert.equal(covered(["pairing"]).size, 1, "1.1: matching parallel results by tool_use_id");
assert.equal(covered(["person", "escalation"]).size, 2, "5.2: a person on request, a question for look-alikes");
assert.ok(/s\.form_id = 'arts-center-equipment\.v3'/.test(migration), "7-day review reminders follow the v3 review");

console.log(`City Dispatch rules · ${wrongRules} single wrong rules all fail the peak day · sound rules hold it at ${held.staffMinutes}/${peakLimits.staffMinutes} staff min and ${held.spendCents}/${peakLimits.spendCents}¢ · saves, merge and impact checked.`);
