// The Old Courthouse's permit hearing (lib/missions/permit-hearing.ts, the pack lib/missions/packs/permit-hearing.ts).
// By hand: every variant offers three direct answers (four on a week's results), each a different pack route with the
// right one exactly once, worded more than one way and never in a fixed place; the right answer is never strictly the
// longest or shortest label; the first work screen stays under 110 words; two hints, a rule and a miss note per answer.
// Every kind has a counter-variant: an answer that is right on its usual form is offered and wrong. Surface cues (the
// longest or shortest label, word overlap with the screen, a fixed place, the speaker's proposal) pick the right answer
// on at most 70% of a kind's variants, and a proposal is right on 30-60% of a kind's variants that carry one.
// The brief: the sound brief amounts to the sound rules and holds the normal hearing and the council session (30 of
// 30, inside both limits, the budget closest); the sponsor's draft amounts to the replaced rules and gets none of the
// thirty; every single change to the sound brief fails the normal hearing; a brief saved before the new lines (and with
// the retired `pause`) still opens. The council session's numbers reconcile with the copy that names them.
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
const desk = require(path.join(root, "lib/missions/permit-hearing.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { permitHearing: pack, matterFor, disputedWeeks, disputedBar, overallRight, routeACost, prices } = require(path.join(root, "lib/missions/packs/permit-hearing.ts"));

const words = (text) => String(text ?? "").split(/\s+/).filter(Boolean).length;
const kinds = pack.content.concepts;
const routeIds = pack.routes.map(({ id }) => id);
const report = [];

// ---- By hand --------------------------------------------------------------------------------------------------------
const variants = kinds.flatMap((kind) => Array.from({ length: 12 }, (_, pick) => matterFor(kind, pick)));
const topRow = 8; // the stage row and the item counter
let most = 0;
for (const matter of variants) {
  const answers = desk.answersOf(matter);
  const label = `${matter.kind}/${matter.form}#${matter.pick}`;
  const right = pack.correctRoute(matter);
  assert.equal(answers.length, matter.kind.startsWith("slice") ? 4 : 3, `${label}: answer count`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, answers.length, `${label}: each answer a different route`);
  assert.ok(answers.every(({ route }) => routeIds.includes(route)), `${label}: answers are pack routes`);
  assert.equal(answers.filter(({ route }) => route === right).length, 1, `${label}: the right answer once`);
  const lengths = answers.map((answer) => words(answer.label));
  const key = answers.findIndex(({ route }) => route === right);
  const strictly = (pick) => lengths.filter((value) => value === pick).length === 1;
  assert.ok(!(lengths[key] === Math.max(...lengths) && strictly(Math.max(...lengths))), `${label}: the right answer is strictly the longest`);
  assert.ok(!(lengths[key] === Math.min(...lengths) && strictly(Math.min(...lengths))), `${label}: the right answer is strictly the shortest`);
  for (const { route } of answers) {
    const outcome = pack.consequence(matter, route);
    assert.equal(outcome.correct, route === right, `${label} → ${route}`);
    assert.ok(outcome.text.length < 220, `${label} → ${route}: result too long`);
    if (!outcome.correct) assert.ok(desk.missOf(matter, route), `${label} → ${route}: a miss note about this item`);
  }
  assert.equal(desk.hintsOf(matter).length, 2, `${label}: two hints`);
  assert.ok(desk.ruleOf(matter.kind, matter), `${label}: a rule`);
  // A kind's first item on the day it's new may show the agreed rule's action too: count that longer box.
  const box = desk.evidenceOf({ ...matter, fresh: true });
  assert.ok(box.lines.length <= 2 && box.headline && box.lines.every(([, value]) => value), `${label}: one big thing and at most two facts`);
  const count = topRow + words(matter.witness) + words(matter.role) + words(matter.says) + words(box.kind) + words(box.headline)
    + box.lines.reduce((sum, [field, value]) => sum + words(field) + words(value), 0) + 2 + words(desk.questionOf(matter))
    + answers.reduce((sum, answer) => sum + words(answer.label), 0) + 1;
  most = Math.max(most, count);
  assert.ok(count <= 110, `${label}: ${count} words on the first work screen`);
  // Characters speak as themselves: no speaker says their own name.
  assert.ok(!matter.says.includes(matter.witness.split(" ")[0]), `${label}: ${matter.witness} names themselves`);
}
report.push(`first work screen: at most ${most} words`);

// Per kind: the right answer is worded more than one way (or the form changes it), moves between places, and some
// variant offers the kind's usual right answer as a miss (the counter-variant).
for (const kind of kinds) {
  const seeds = variants.filter((matter) => matter.kind === kind);
  const rightLabels = seeds.map((matter) => desk.answersOf(matter).find(({ route }) => route === pack.correctRoute(matter)).label.replace(/P-\d+|Ana|Tom|Priya/g, ""));
  // The weeks share one answer set on purpose (the words mustn't tell a good week from a bad one).
  assert.ok(new Set(rightLabels).size >= 2 || kind.startsWith("slice"), `${kind}: the right answer is worded more than one way`);
  const places = seeds.map((matter) => desk.answersOf(matter).findIndex(({ route }) => route === pack.correctRoute(matter)));
  assert.ok(new Set(places).size >= 2, `${kind}: the right answer moves between places`);
  const usual = desk.answersOf(pack.rules.kinds.find(({ id }) => id === kind).sample).find(({ route }) => route === pack.correctRoute(pack.rules.kinds.find(({ id }) => id === kind).sample)).key;
  const counter = kind === "slice-holds" || kind === "slice-drops"
    // The pair is its own counter: "keep going" is right on a good week and wrong on a bad one.
    ? true
    : seeds.some((matter) => desk.answersOf(matter).some((answer) => answer.key === usual && answer.route !== pack.correctRoute(matter)));
  assert.ok(counter, `${kind}: a variant where the usual answer ("${usual}") is wrong`);
  // At least three voices.
  assert.ok(new Set(seeds.map(({ witness }) => witness.split(" ")[0])).size >= 3 || kind.startsWith("slice"), `${kind}: three voices`);
}
assert.ok(new Set(variants.filter(({ kind }) => kind.startsWith("slice")).map(({ role }) => role.split(",")[0])).size >= 3, "the weeks have three voices");

// Surface cues, per kind.
const stop = new Set("about after again agent their there these those which while would could should every other being where what with from into this that have will your them they then than only each just pilot".split(" "));
const content = (text) => new Set(String(text).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((word) => word.length >= 4 && !stop.has(word)));
const cues = {
  longest: (answers) => answers.reduce((best, answer, at) => words(answer.label) > words(answers[best].label) ? at : best, 0),
  shortest: (answers) => answers.reduce((best, answer, at) => words(answer.label) < words(answers[best].label) ? at : best, 0),
  first: () => 0, second: () => 1, third: () => 2,
  overlap: (answers, matter) => {
    const box = desk.evidenceOf(matter);
    const screen = content([matter.says, box.headline, ...box.lines.flat(), desk.questionOf(matter)].join(" "));
    const scores = answers.map(({ label }) => [...content(label)].filter((word) => screen.has(word)).length);
    // A guess only when one answer alone shares the most words with the screen (scripts/check-console.cjs does the same).
    const top = Math.max(...scores);
    return top > 0 && scores.filter((score) => score === top).length === 1 ? scores.indexOf(top) : -1;
  },
  proposal: (answers, matter) => Math.max(0, answers.findIndex(({ key }) => key === matter.proposes)),
};
const cueTable = [];
const cueMisses = [];
for (const kind of kinds) {
  const seeds = variants.filter((matter) => matter.kind === kind);
  const row = { kind };
  for (const [name, guess] of Object.entries(cues)) {
    const right = seeds.filter((matter) => { const answers = desk.answersOf(matter); return answers[guess(answers, matter)]?.route === pack.correctRoute(matter); }).length;
    row[name] = Math.round(100 * right / seeds.length);
    if (right / seeds.length > .7) cueMisses.push(`${kind}: surface cue "${name}" picks the right answer on ${right} of ${seeds.length}`);
  }
  const pitched = seeds.filter((matter) => matter.proposes);
  const followed = pitched.filter((matter) => desk.answersOf(matter).find(({ key }) => key === matter.proposes)?.route === pack.correctRoute(matter)).length;
  assert.ok(pitched.every((matter) => desk.answersOf(matter).some(({ key }) => key === matter.proposes)), `${kind}: every proposal is on offer`);
  row.proposalsRight = `${followed}/${pitched.length}`;
  if (followed / pitched.length < .3 || followed / pitched.length > .6) cueMisses.push(`${kind}: proposals right on ${followed} of ${pitched.length}`);
  cueTable.push(row);
}

// Word cues: a label that alone carries (or alone lacks) a word must not pick the right answer on more than 70% of a
// kind's variants (the research answers once gave themselves away by avoiding "agent").
const tokens = ["claude", "agent", "only", "fixed", "route a", "route b", "signs", "released", "workflow", "read-only", "hosted", "bedrock", "staff"];
for (const kind of kinds) {
  const seeds = variants.filter((matter) => matter.kind === kind);
  for (const token of tokens) {
    for (const mode of ["has", "lacks"]) {
      let right = 0;
      for (const matter of seeds) {
        const answers = desk.answersOf(matter);
        const marked = answers.filter(({ label }) => label.toLowerCase().includes(token) === (mode === "has"));
        if (marked.length === 1 && marked[0].route === pack.correctRoute(matter)) right += 1;
      }
      if (right / seeds.length > .7) cueMisses.push(`${kind}: the one label that ${mode} "${token}" is right on ${right} of ${seeds.length}`);
    }
  }
}
// Proposals by speaker: no recurring voice is a reliable guide (30-60% right for anyone with six proposals or more).
const voices = new Map();
for (const matter of variants.filter(({ proposes }) => proposes)) {
  const voice = /reviewer/i.test(matter.role) ? "a reviewer" : /^Office manager/.test(matter.role) ? "an office manager" : matter.witness;
  const right = desk.answersOf(matter).find(({ key }) => key === matter.proposes)?.route === pack.correctRoute(matter);
  const tally = voices.get(voice) ?? [0, 0];
  voices.set(voice, [tally[0] + (right ? 1 : 0), tally[1] + 1]);
}
const voiceRows = [...voices].map(([voice, [right, all]]) => `${voice} ${right}/${all}`);
for (const [voice, [right, all]] of voices) if (all >= 6 && (right / all < .3 || right / all > .6)) cueMisses.push(`${voice}'s proposals are right on ${right} of ${all}`);
report.push(`proposals right by speaker: ${voiceRows.join(" · ")}`);
// One figure per week: by hand and on the sponsor's box, week 1 is always the agreed figure, and week 2 too.
for (const matter of variants) {
  if (matter.accuracy !== undefined) assert.equal(matter.accuracy, disputedWeeks[matter.week - 1], `${matter.kind}#${matter.pick}: week ${matter.week} at ${matter.accuracy}%`);
  if (matter.kind === "sponsor" && matter.form === "question") assert.ok(desk.evidenceOf(matter).lines.some(([, value]) => value.includes(`${disputedWeeks[0]}% in week 1`)), "the sponsor's box quotes week 1's figure");
}
for (let day = 1; day <= 8; day += 1) {
  const picks = pack.content.concepts.map((concept) => ({ concept, returning: false }));
  const items = pack.content.tickets(picks, day, Math.random).flatMap(({ items: list }) => list);
  const weekOne = new Set(items.filter(({ week, accuracy }) => week === 1 && accuracy !== undefined).map(({ accuracy }) => accuracy));
  assert.ok(weekOne.size <= 1, `day ${day}: two figures for week 1`);
  // The agreed rule's action shows only on the day a week's results are new (day 3), on that kind's first item.
  const freshSlices = items.filter(({ kind, fresh }) => kind.startsWith("slice") && fresh).length;
  assert.equal(freshSlices, day === 3 ? 2 : 0, `day ${day}: ${freshSlices} weekly items show the rule's action`);
}
// The rule said with no item (the recap and the skill cards) holds for every form: the research rule names both patterns.
assert.ok(/fixed workflow/.test(desk.ruleOf("research")) && /agent/.test(desk.ruleOf("research")), "the research rule without an item covers both forms");
// Every miss names the answer that stands.
for (const matter of variants) for (const { route } of desk.answersOf(matter)) {
  if (route === pack.correctRoute(matter)) continue;
  assert.ok(desk.missOf(matter, route).includes(desk.answerOf(matter, pack.correctRoute(matter)).label), `${matter.kind}#${matter.pick} → ${route}: the miss names the right answer`);
}

if (cueMisses.length) {
  for (const row of cueTable) console.log(`    ${row.kind.padEnd(19)} longest ${row.longest} · shortest ${row.shortest} · places ${row.first}/${row.second}/${row.third} · overlap ${row.overlap} · proposal ${row.proposal} · proposals right ${row.proposalsRight}`);
  console.log(cueMisses.join("\n"));
}

// ---- The brief ------------------------------------------------------------------------------------------------------
const sound = desk.soundBrief;
const sponsor = desk.sponsorBrief;
assert.ok(desk.briefComplete(sound) && desk.briefComplete(sponsor) && !desk.briefComplete(desk.emptyBrief()));
assert.deepEqual(desk.kindRules(sound), kit.soundRules(pack), "the sound brief amounts to the sound rules");
assert.deepEqual(desk.kindRules(sponsor), kit.replacedRules(pack), "the sponsor's draft amounts to the replaced rules");
for (const section of desk.sections) {
  assert.ok(desk.optionOf(section, sound[section.id]) && desk.optionOf(section, sponsor[section.id]), `${section.id}: sound and sponsor options exist`);
  assert.notEqual(sound[section.id], sponsor[section.id], `${section.id}: the sponsor's line needs changing`);
  assert.equal(new Set(section.options.map(({ id }) => id)).size, section.options.length, `${section.id}: option ids repeat`);
}
assert.deepEqual([...new Set(desk.sections.flatMap(({ kinds: governed }) => governed))].sort(), [...kinds].sort(), "every kind has a line of the brief");

const normal = desk.normalHearing();
assert.equal(normal.length, kinds.length, "a normal hearing asks one question of each kind");
const heard = desk.playBrief(sound, normal);
assert.equal(heard.correct, heard.served, "the sound brief stands on a normal hearing");
let singles = 0;
for (const section of desk.sections) for (const option of section.options) {
  if (option.id === sound[section.id]) continue;
  singles += 1;
  const day = desk.playBrief({ ...sound, [section.id]: option.id }, normal);
  assert.ok(day.correct < day.served, `${section.id} → ${option.id} still stands on a normal hearing`);
  const blamed = day.steps.filter(({ correct }) => !correct).map((step) => desk.blame(step).setting);
  assert.ok(blamed.every((id) => id === section.id), `${section.id} → ${option.id}: the issues name the line that was changed`);
}
report.push(`${singles} single changes to the sound brief, each fails the normal hearing`);

// The council session: thirty questions, in week order, with the agreed weeks' figures.
const session = desk.councilSession();
assert.equal(session.length, 30, "thirty questions");
assert.ok(session.every(({ item }, at) => at === 0 || item.week >= session[at - 1].item.week), "the weeks run in order");
assert.deepEqual(session.filter(({ item }) => item.accuracy !== undefined).map(({ item }) => item.accuracy), [...disputedWeeks], "the weeks' disputed figures");
assert.ok(session.every(({ item }) => ["complete", "unusual", "tray", "note", "b", "custody", "question", "holds", "drops", "capacity", "fresh"].includes(item.form)),
  "the session asks about the pilot as written (no by-hand counter-variants)");
const limits = pack.day.limits;
const held = desk.playBrief(sound, session, limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
assert.equal(held.correct, 30);
const old = desk.playBrief(sponsor, session, limits);
assert.equal(old.correct, 0, "the sponsor's draft gets none of the thirty");
const tally = desk.oldTally(old.steps);
// Numbers that reconcile: the money and minutes are the pack's, item by item.
const staffItems = held.steps.filter(({ actions }) => actions[0].route === "staff").length;
const measuredItems = held.steps.filter(({ actions }) => actions[0].route === "measured").length;
assert.equal(held.staffMinutes, staffItems * pack.day.routeMinutes.staff, "staff minutes are the reviewers' prepared files");
assert.equal(held.spendCents, 30 * pack.day.personCents + staffItems * pack.day.routeCents.staff + measuredItems * pack.day.routeCents.measured, "spend reconciles");
assert.ok(held.spendCents / limits.spendCents > held.staffMinutes / limits.staffMinutes, "the budget is the limit the sound brief comes closest to");
assert.equal(routeACost(.5), 2.5); assert.equal(routeACost(.2), 1.6); assert.ok(routeACost(.5) > prices.b && routeACost(.2) < prices.b, "route A loses at half retried and wins at one in five");
assert.ok(disputedWeeks[0] >= disputedBar && disputedWeeks[1] < disputedBar && disputedWeeks[2] < disputedBar && overallRight > disputedBar);
// The room: under the sound brief the pilot offices turn amber from week 2; under the sponsor's, all six carry the failing group.
assert.deepEqual(desk.officesFor("stop-rule", [93]), ["live", "live", "dark", "dark", "dark", "dark"]);
assert.deepEqual(desk.officesFor("stop-rule", [93, 84]), ["stopped", "stopped", "dark", "dark", "dark", "dark"]);
assert.ok(desk.officesFor("all-now", [93, 84, 83]).every((state) => state === "failing"));
assert.ok(desk.votesOf(held.steps).every((vote) => vote === "for") && desk.votesOf(old.steps).every((vote) => vote === "against"), "the bench votes six to none, each way");
report.push(`council session: sound ${held.correct}/30, ${held.staffMinutes}/${limits.staffMinutes} min, ${held.spendCents}/${limits.spendCents}¢; sponsor ${old.correct}/30, ${tally.unsigned} unsigned permits, ${tally.notes} notes and ${tally.records} records out, ${old.staffMinutes} min`);

// Saves: a brief survives the round trip; unknown ids drop; one saved before the new lines opens with them blank.
assert.deepEqual(desk.rawToBrief(desk.briefToRaw(sound)), sound);
const legacy = desk.rawToBrief(JSON.stringify({ decision: "precheck", authority: "pause", research: "bounded", disclosure: "published", cost: "250", rollout: "stop-rule", alternatives: "numbers", nope: "x" }));
assert.equal(legacy.authority, null, "the retired `pause` opens blank");
assert.equal(legacy.surface, null); assert.equal(legacy.promise, null);
assert.equal(legacy.decision, "precheck");
assert.equal(desk.rawToBrief("not json"), null);
assert.equal(desk.rawToBrief(null), null);

// ---- The exam bridge ------------------------------------------------------------------------------------------------
const proof = pack.content.proofQuestions;
assert.ok(kinds.every((kind) => proof.some(({ concept }) => concept === kind)), "every kind's concept has a question");
const keys = proof.flatMap(({ correct }) => typeof correct === "string" ? [correct] : correct);
for (const letter of ["a", "b", "c", "d"]) assert.ok(keys.filter((key) => key === letter).length >= 2, `key ${letter} is used`);
let longestKeys = 0;
for (const item of proof) {
  const stem = words(item.prompt);
  assert.ok(stem >= 66 && stem <= 82, `${item.id}: stem ${stem} words`);
  for (const [, text, why] of item.options) {
    assert.ok(words(text) >= 17 && words(text) <= 22, `${item.id}: option of ${words(text)} words`);
    assert.ok(why, `${item.id}: every option has a rationale`);
  }
  if (typeof item.correct === "string") {
    const lengths = item.options.map(([, text]) => text.length);
    const at = item.options.findIndex(([key]) => key === item.correct);
    if (lengths[at] === Math.max(...lengths) && lengths.filter((value) => value === lengths[at]).length === 1) longestKeys += 1;
  }
  // New scenarios: no question is set in the mission's own permit office.
  assert.ok(!/\bP-\d{3}\b|Mae|Darius|Ruth|Soulard|hold tray/.test(item.prompt), `${item.id}: uses the mission's own scenario`);
}
assert.ok(proof.filter(({ correct }) => typeof correct !== "string").length >= 1 && proof.filter(({ correct }) => typeof correct !== "string").length <= 2, "one or two choose-two items");
assert.ok(longestKeys / proof.length <= .25, `the key is strictly the longest option on ${longestKeys} of ${proof.length}`);
report.push(`exam bridge: ${proof.length} questions, keys ${["a", "b", "c", "d"].map((letter) => `${letter} ${keys.filter((key) => key === letter).length}`).join(" · ")}, key longest on ${longestKeys}`);

console.log(`Permit hearing: ${variants.length} variants by hand.`);
for (const line of report) console.log(`  ${line}`);
console.log("  surface cues (% right per kind):");
for (const row of cueTable) console.log(`    ${row.kind.padEnd(19)} longest ${row.longest} · shortest ${row.shortest} · places ${row.first}/${row.second}/${row.third} · overlap ${row.overlap} · proposal ${row.proposal} · proposals right ${row.proposalsRight}`);
assert.deepEqual(cueMisses, [], "surface cues");
console.log("Permit hearing checks passed.");
