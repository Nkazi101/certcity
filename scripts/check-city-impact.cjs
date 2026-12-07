// City impact (lib/city-impact.ts): every figure compares the learner's work with what it replaced, on the same work.
// Checks the replaced-system baseline recorded per shift, the save round trip, and the totals across sources.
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
const { cityImpact } = r("lib/city-impact.ts");
const { baselineShift, runShift } = r("lib/shift.ts");
const { recordShift, emptyShiftState } = r("lib/shifts/engine.ts");
const { parseShiftState } = r("lib/shifts/storage.ts");
const dispatch = r("lib/shifts/dispatch.ts");

// The replaced lookup: a plain hit gets its status, everything else "no order found" (the original mission's baseline).
const lookup = (outcome, attempt = 0) => ({ callId: "toolu_x", orderId: "T-11", outcome, attempt });
assert.equal(dispatch.replacedRoute(lookup("found")), "status");
for (const outcome of ["empty", "timeout", "invalid", "denied"]) assert.equal(dispatch.replacedRoute(lookup(outcome)), "no-match");
const timeoutBefore = dispatch.consequence(lookup("timeout"), dispatch.replacedRoute(lookup("timeout")));
assert.ok(timeoutBefore.falseNotFound && timeoutBefore.callbackMinutes > 0, "the old lookup told a timed-out customer their order doesn't exist");
const emptyBefore = dispatch.consequence(lookup("empty"), dispatch.replacedRoute(lookup("empty")));
assert.ok(emptyBefore.correct && emptyBefore.callbackMinutes === 0, "a finished empty search was already answered correctly");

// A shift records the replaced system's result only when every ticket has one.
const plan = { number: 1, introduces: [], tickets: [{ id: "a", concept: "retry", kind: "single", items: [] }, { id: "b", concept: "found", kind: "single", items: [] }] };
const decisions = [
  { ticketId: "a", correct: true, cost: 0, counts: { falseNotFound: 0 }, baseline: { cost: 6, counts: { falseNotFound: 1 } } },
  { ticketId: "a", correct: true, cost: 0, counts: { falseNotFound: 0 } },
  { ticketId: "b", correct: false, cost: 3, counts: { falseNotFound: 0 }, baseline: { cost: 0, counts: { falseNotFound: 0 } } },
];
const recorded = recordShift(emptyShiftState(), plan, decisions, {}, "2026-11-25");
assert.deepEqual(recorded.shifts[0].baseline, { minutes: 6, counts: { falseNotFound: 1 } });
assert.equal(recorded.shifts[0].callbackMinutes, 3);
const partial = recordShift(emptyShiftState(), plan, decisions.filter(({ ticketId }) => ticketId === "a"), {}, "2026-11-25");
assert.equal(partial.shifts[0].baseline, undefined, "no comparison when a ticket has none");
assert.deepEqual(parseShiftState(JSON.parse(JSON.stringify(recorded))).shifts[0].baseline, recorded.shifts[0].baseline, "the baseline survives a save");
assert.equal(parseShiftState({ version: 1, shifts: [{ date: "2026-11-01", number: 1, served: 3, correct: 3, callbackMinutes: 0 }], concepts: {} }).shifts[0].baseline, undefined, "older saves load without one");

// Totals add the policy (per simulated week), measured counted shifts, and missions' replayed workloads.
const practice = { ...recorded.shifts[0], id: "practice-1", practice: true };
const unmeasured = { ...recorded.shifts[0], id: "2026-11-20", baseline: undefined };
const fixed = runShift("typed", { empty: "noMatch", timeout: "retry", invalid: "clarify", denied: "deny" });
const result = cityImpact({
  policy: fixed,
  shifts: [{ id: "dispatch", building: "City Dispatch", state: { version: 1, concepts: {}, shifts: [unmeasured, recorded.shifts[0], practice] } }],
  missions: [{ id: "m", place: "Market Hall", title: "Rush", before: { staffMinutes: 120, unresolved: 9, cents: 300, name: "a rush" }, after: { staffMinutes: 45, unresolved: 0, cents: 160, name: "a rush" } }],
});
const policyStaff = (baselineShift.staffHours - fixed.staffHours) * 60;
const policyWrong = baselineShift.falseNoMatches - fixed.falseNoMatches;
assert.equal(result.sources.length, 3);
assert.equal(result.sources[1].period, "across 1 mission you did", "practice shifts don't count; unmeasured ones are noted, not guessed");
assert.match(result.sources[1].detail, /1 earlier mission was played before this was measured/);
assert.equal(result.totals.staffMinutes, policyStaff + (6 - 3) + 75);
assert.equal(result.totals.wrongAnswers, policyWrong + 1 + 9);
assert.equal(result.totals.spendCents, Math.round((baselineShift.directSpend - fixed.directSpend) * 100) + 140);
assert.deepEqual(cityImpact({ policy: null, shifts: [], missions: [] }).sources, [], "nothing changed, nothing shown");

console.log(`City impact · replaced-lookup baseline, per-shift comparison, save round trip and totals across ${result.sources.length} kinds of source checked.`);
