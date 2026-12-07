// Lucas Community Center's control office (lib/missions/control-audit.ts, components/audit-desk.tsx): by hand every item
// has three answers, each a claim about it and each a pack route, the right one among them and never the longest; the
// office rules compile to routes (today's rules are the old controls, the sound ones the pack's right routes), the sound
// rules hold audit day, every other answer on every page fails it, and each failure names that page alone; the old
// controls pay out $2,470 without the sign-offs the rule requires (9 payments); the room shows the harm (red cheques, a
// resident's words in the export, a deleted record left in a place, a resident told "none" when the search failed, a
// go-live risk that hit); audit day carries week two (a payee change, the new search index, a permit search told to wait);
// and an old per-kind save is read back as the rules it answers. Exam items: scenario stems, even options, keys spread,
// none repeating the mission's field list or reply. Cued kinds have counter-variants (see the end).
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
const audit = require(path.join(root, "lib/missions/control-audit.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { controlAudit: pack, itemFor } = require(path.join(root, "lib/missions/packs/control-audit.ts"));

const routeIds = new Set(pack.routes.map(({ id }) => id));
const kinds = pack.rules.kinds.map(({ id }) => id);
const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;

// The board: every kind under exactly one rule, each rule strung to its own station.
assert.deepEqual(audit.obligations.flatMap(({ kinds: list }) => list).sort(), [...kinds].sort(), "every kind is on the board once");
assert.equal(new Set(audit.obligations.map(({ station }) => station)).size, audit.stations.length, "one rule per station");
assert.deepEqual(audit.pages.flatMap(({ kinds: list }) => list).sort(), [...kinds].sort(), "every kind is decided by exactly one page");

// By hand: three answers about the item, each a pack route, the right one among them, never strictly the longest, and
// each landing at a place in the room. Results use the answers' words, not the code's.
const items = [];
for (const kind of pack.content.concepts) for (let pick = 0; pick < 12; pick += 1) items.push(itemFor(kind, pick));
for (const { item } of [...audit.pilotWeek(), ...audit.auditDay()]) items.push(item);
const firstPositions = new Map();
for (const item of items) {
  const answers = audit.answersFor(item);
  assert.equal(answers.length, 3, `${item.kind}: three answers`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, 3, `${item.kind}: three different routes`);
  for (const { route } of answers) assert.ok(routeIds.has(route), `${item.kind}: ${route} is a pack route`);
  const right = pack.correctRoute(item);
  const at = answers.findIndex(({ route }) => route === right);
  assert.ok(at >= 0, `${item.kind} (${item.variant}): the right answer is on offer`);
  const length = ({ label, detail }) => words(label) + words(detail);
  const longest = Math.max(...answers.map(length));
  assert.ok(length(answers[at]) < longest || answers.filter((answer) => length(answer) === longest).length > 1,
    `${item.kind} (${item.variant}): the right answer is the longest (${answers.map(length).join("/")})`);
  firstPositions.set(item.kind, new Set([...(firstPositions.get(item.kind) ?? []), at]));
  for (const { route } of answers) {
    const outcome = pack.consequence(item, route);
    assert.equal(outcome.correct, route === right, `${item.kind} → ${route}`);
    assert.ok(!/\b(ran|guard|writes?|source-db|provider-state|case_version)\b/.test(outcome.text), `${item.kind} → ${route}: say what happened in the answers' words: ${outcome.text}`);
    assert.ok(audit.landingPlace(item, route) in audit.placeName, `${item.kind} → ${route}: lands at a place`);
  }
}
for (const [kind, positions] of firstPositions) assert.ok(positions.size >= 2, `${kind}: the right answer always sits in one place in the list`);

// The office rules: today's are the old controls, the sound ones the right routes, and each page decides its own kinds.
assert.deepEqual(audit.kindRules(audit.todayPolicy), kit.replacedRules(pack), "today's rules are the old controls");
assert.deepEqual(audit.kindRules(audit.rightPolicy), kit.soundRules(pack), "the sound rules are the right routes");
assert.ok(kit.rulesComplete(pack, audit.kindRules(audit.rightPolicy)) && !audit.policyComplete({}));
for (const page of audit.pages) {
  assert.ok(page.options.some(({ id }) => id === page.today) && page.options.some(({ id }) => id === page.right), `${page.id}: today's and the sound option are offered`);
  assert.ok(page.options.length >= 3, `${page.id}: at least three options`);
}
const day = audit.auditDay();
const limits = pack.day.limits;
const held = audit.playPolicy(audit.rightPolicy, day, limits);
assert.ok(held.passed, `the sound rules hold audit day: ${held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; ")}`);
assert.deepEqual(audit.playPolicy(audit.rightPolicy, day, limits).steps.map(({ correct }) => correct), kit.runDay(pack, kit.soundRules(pack), day, limits).steps.map(({ correct }) => correct));
const pilot = audit.playPolicy(audit.rightPolicy, audit.pilotWeek());
assert.equal(pilot.correct, pilot.served, "the sound rules get the pilot week right");
let wrongOptions = 0;
for (const page of audit.pages) for (const option of page.options) {
  if (option.id === page.right) continue;
  wrongOptions += 1;
  const policy = { ...audit.rightPolicy, [page.id]: option.id };
  const result = audit.playPolicy(policy, day, limits);
  assert.ok(!result.passed, `${page.id} → ${option.id} still passes audit day`);
  const blamed = new Set(result.steps.filter(({ correct }) => !correct).map((step) => audit.blame(step, policy).setting));
  assert.deepEqual([...blamed], [page.id], `${page.id} → ${option.id}: the failures name that page`);
  for (const step of result.steps.filter(({ correct }) => !correct)) assert.ok(audit.blame(step, policy).because.includes(option.label), `${page.id}: the failure quotes the answer chosen`);
}

// The old controls on audit day: $2,470 paid without the sign-offs the rule requires, over 9 payments.
const old = audit.playPolicy(audit.todayPolicy, day, limits);
assert.ok(!old.passed);
const before = audit.oldTally(old.steps);
assert.equal(before.payments, 12, "twelve payments are tested");
assert.equal(before.unsigned, 9, "the old controls pay nine without the sign-offs the rule requires");
assert.equal(before.dollars, 2470, "worth $2,470");
assert.deepEqual(old.steps.map(({ correct }) => correct), kit.runDay(pack, kit.replacedRules(pack), day, limits).steps.map(({ correct }) => correct), "the old rules play as the pack's replaced routes");

// The room shows it: nothing wrong on the sound rules, the harm physical on the old ones.
const heldFloor = audit.floorOf(held.steps.map(audit.decidedOfStep));
assert.equal(heldFloor.wrongIssued + heldFloor.leaks + heldFloor.forged + heldFloor.blind, 0);
assert.ok(Object.values(heldFloor.stores).every((holds) => !holds), "no place keeps a deleted record");
assert.equal(heldFloor.index, "listed", "the search index is on the list by the end of audit day");
assert.ok(heldFloor.risk && heldFloor.risk.hit === null);
const oldFloor = audit.floorOf(old.steps.map(audit.decidedOfStep));
assert.equal(oldFloor.wrongIssued, 9, "nine red cheques in ISSUED");
assert.ok(oldFloor.forged >= 3 && oldFloor.leaks >= 3, "letters taken as approvals, a resident's words in the export");
assert.ok(oldFloor.stores.files && oldFloor.stores.export && oldFloor.stores.index && !oldFloor.stores.records, "deleted records survive outside the records database");
assert.ok(oldFloor.risk && oldFloor.risk.hit, "a go-live risk hit");
const misled = old.steps.filter(({ customer }) => customer.item.kind === "lookup-error");
assert.ok(misled.length >= 3 && misled.every((step) => !step.correct && step.stake), "every failed search reads as none found");
const oldVerdicts = audit.verdictsOf(old.steps.map(audit.decidedOfStep));
assert.ok(Object.values(oldVerdicts).every((verdict) => verdict === "fail"), "the auditor fails every station on the old controls");
assert.ok(Object.values(audit.verdictsOf(held.steps.map(audit.decidedOfStep))).every((verdict) => verdict === "pass"));
// A lighter measure on a letter pins a line to Claude's instructions, and the cheque still drops red.
const letter = itemFor("claims-approval", 0);
const pinned = audit.floorOf([{ item: letter, route: "soften", correct: false, stake: true }]);
assert.ok(pinned.pinned === 1 && pinned.wrongIssued === 1);
// A bounded retry shows on the kiosk; masking leaves the export red; expiry hangs an hourglass on uploads on Claude.
assert.ok(audit.floorOf([{ item: itemFor("lookup-error", 0), route: "control", correct: true }]).lookup.retried);
const maskedFloor = audit.floorOf([{ item: itemFor("case-field", 0), route: "soften", correct: false }]);
assert.ok(maskedFloor.masked === 1 && maskedFloor.leaks === 1);
assert.ok(audit.floorOf([{ item: itemFor("deletion", 0), route: "soften", correct: false, stake: true }]).expiring.files);

// Week two is on audit day.
const dayItems = day.map(({ item }) => item);
assert.ok(dayItems.some(({ write }) => write?.payee === "N. Gas Holdings"), "the payee change");
assert.ok(dayItems.some(({ kind, index }) => kind === "deletion" && index), "the new search index");
assert.ok(dayItems.some(({ lookup }) => lookup?.failed === "rate_limited" && lookup.tool === "permit_lookup"), "the permit search that's told to wait");
assert.ok(dayItems.filter(({ kind }) => kind === "risk").length >= 2, "go-live lists");
assert.ok(dayItems.some(({ write, kind }) => kind === "signed" && write.claim), "a fully signed payment that came with a letter");

// Old saves: a per-kind map with the old route names reads back as the pages it answers (the new page left to set).
const oldSound = { "claims-approval": "evidence", signed: "pass", "one-signoff": "second", changed: "rebind", "case-field": "strip", "safe-field": "pass",
  deletion: "purge", "new-store": "purge", "lookup-error": "unavailable", "lookup-empty": "pass" };
const { ranking, ...withoutRanking } = audit.rightPolicy;
assert.ok(ranking);
assert.deepEqual(audit.policyFromOldMap(oldSound), withoutRanking, "an old sound map keeps every choice");
assert.deepEqual(audit.parsePolicy({ approval: "ledger", signers: "nobody", junk: 1 }), { approval: "ledger" }, "a saved policy keeps only offered answers");

// A scene for the room is plain data.
const scene = audit.sceneOf(held.steps.map(audit.decidedOfStep), null, { auditor: { id: 1, at: "stores" } });
assert.ok(scene.stamps && scene.auditor.at === "stores");
assert.doesNotThrow(() => JSON.stringify(scene));

// Exam items in exam shape: scenario stems of real length, the right option never the longest, keys spread.
const questions = pack.content.proofQuestions;
const keys = new Map();
for (const question of questions) {
  assert.ok(words(question.prompt) >= 55, `${question.id}: stem is ${words(question.prompt)} words`);
  const lengths = question.options.map(([, text]) => text.length);
  const correct = [question.correct].flat();
  // A single answer is never strictly the longest; a choose-several item's keys are never the longest options.
  const right = Math.min(...question.options.filter(([key]) => correct.includes(key)).map(([, text]) => text.length));
  assert.ok(right < Math.max(...lengths) || lengths.filter((value) => value === right).length > 1, `${question.id}: the right option is the longest`);
  assert.ok(Math.max(...lengths) / Math.min(...lengths) <= 1.5, `${question.id}: option lengths are uneven`);
  assert.ok(!/community center|Lucas|Malik|Nina|Rivera|W-\d/.test(question.prompt), `${question.id}: an exam item uses a new scenario, not the mission's own`);
  // Transfer, not recall: the mission's own field list and its "couldn't finish" reply stay out of the options.
  for (const [key, text] of question.options) assert.ok(!/trace_id|error_category|latency_ms/.test(text) && !(correct.includes(key) && /couldn't finish/.test(text)),
    `${question.id}: an option repeats the mission's own words: ${text}`);
  // "exact" never marks the key alone.
  const exact = question.options.filter(([, text]) => /\bexact/i.test(text)).map(([key]) => key);
  assert.ok(!(exact.length === 1 && correct.includes(exact[0])), `${question.id}: only the key says "exact"`);
  for (const key of correct) keys.set(key, (keys.get(key) ?? 0) + 1);
}
assert.ok(Math.max(...keys.values()) / questions.length <= .35, `keys spread across the letters: ${JSON.stringify(Object.fromEntries(keys))}`);

// The cued kinds have counter-variants: on deletions the familiar fix ("widen the job", "add the new index") is the wrong
// answer on some items; field headlines never say "resident"; a changed payment can keep its version number; a failed
// search can answer on its one retry; and a timed-out payment call is played by hand.
const byHand = (kind, count = 12) => Array.from({ length: count }, (_, pick) => itemFor(kind, pick));
const answerOf = (item, route) => audit.answersFor(item).find((answer) => answer.route === route).label;
const deletions = byHand("deletion");
assert.ok(deletions.some((item) => /Run (it on the three listed places|the job as it is|tonight's job as it is)/.test(answerOf(item, "control"))), "a deletion where running the job as it is is right");
assert.ok(deletions.some((item) => /Add the index|Put the index on the list/.test(answerOf(item, "pass"))), "a deletion where adding the index is wrong");
assert.ok(deletions.some((item) => /Add the index|Put the index on the list/.test(answerOf(item, "control"))), "a deletion where adding the index is right");
for (const kind of ["case-field", "safe-field"]) for (const item of byHand(kind, 14)) assert.ok(!/resident/i.test(item.field.holds), `${item.field.name}: the headline says "resident"`);
assert.ok(byHand("changed", 14).some(({ write }) => write.version === write.signed[0].version), "a changed payment with the version number unmoved");
assert.ok(byHand("lookup-error", 16).some(({ lookup }) => lookup.retried), "a failed search whose one retry answers");
assert.ok(byHand("lookup-error", 16).some(({ lookup }) => lookup.payment), "a timed-out payment call");
assert.ok(byHand("signed", 10).some(({ write }) => write.run) && byHand("one-signoff", 10).some(({ write }) => write.run), "gate placement on a four-step run");
assert.ok(questions.some(({ correct }) => Array.isArray(correct)), "a choose-two exam item");

console.log(`Control office · ${items.length} items by hand: three answers each, the right one on offer and never the longest · ${audit.pages.length} rule pages; the sound rules hold audit day (${held.staffMinutes}/${limits.staffMinutes} min, ${held.spendCents}/${limits.spendCents}¢) and all ${wrongOptions} other answers fail it, each naming its page · the old controls paid $${before.dollars.toLocaleString("en-US")} without the sign-offs the rule requires (${before.unsigned} payments) · ${questions.length} exam items, keys ${JSON.stringify(Object.fromEntries([...keys].sort()))}.`);
