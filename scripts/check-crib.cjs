// Sam's Repair Shop tool crib (lib/missions/tool-crib.ts; design research/mission-briefs/repair-counter.md). Each board is
// one assistant's tool list. By hand: every request offers three answers, each a different pack route with the right one
// once, worded more than one way per kind and never in one place; the first work screen stays near 100 words; no simple
// rule over what is on screen (longest answer, position, the announced plan, the speaker's lean, word overlap, the
// answer's first word within a look) picks the right answer on more than about 70% of requests; every kind has a
// look-alike whose usual answer is wrong. The boards: a whole-server tag brings every tool on its server; Read is fixed on
// triage; Glob and Write are neutral there; the stage-1-only answers can't come out of any board; the sound boards hold
// launch day and pass Sam's audit; the old setup fails; every single change to the sound boards (a tool added or taken
// off, a server moved) fails launch day or the audit, except adding a neutral tool. The numbers the desk shows (the live
// bar, the headline, the old line, the guess) all come from the same run. The exam bridge's forced-tool item names a
// model and setting where forcing is supported.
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
const crib = require(path.join(root, "lib/missions/tool-crib.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const P = require(path.join(root, "lib/missions/packs/repair-counter.ts"));
const pack = P.repairCounter;
const routeIds = pack.routes.map(({ id }) => id);
const words = (text) => String(text ?? "").split(/\s+/).filter(Boolean).length;

// ---- By hand ----------------------------------------------------------------------------------------------------------
// Every variant of every kind, in three slots (three voices, three jobs, so the answers' order varies too).
const items = pack.content.concepts.flatMap((kind) => Array.from({ length: P.variantCount[kind] }, (_, variant) => [0, 1, 2].map((slot) => P.requestFor(kind, variant, slot))).flat());
const unique = items.filter(({ voice }) => voice === 0);
let longest = 0;
for (const r of items) {
  const where = `${r.kind} v${r.variant} (voice ${r.voice})`;
  const set = crib.answersFor(r);
  const shown = crib.arrangedAnswers(r);
  assert.equal(set.length, 3, `${where}: three answers`);
  assert.equal(new Set(set.map(({ route }) => route)).size, 3, `${where}: each answer a different route`);
  assert.ok(set.every(({ route }) => routeIds.includes(route)), `${where}: answers are pack routes`);
  assert.equal(set[0].route, pack.correctRoute(r), `${where}: the right answer is on offer`);
  assert.deepEqual([...shown].sort((a, b) => a.route.localeCompare(b.route)), [...set].sort((a, b) => a.route.localeCompare(b.route)), `${where}: shown in some order`);
  for (const { route } of set) {
    const outcome = pack.consequence(r, route);
    assert.ok(outcome.text && outcome.text.length > 10, `${where} → ${route}: a consequence of its own`);
    if (route !== pack.correctRoute(r)) {
      assert.ok(!outcome.correct && outcome.minutes > 0, `${where} → ${route}: a miss costs minutes`);
      assert.ok(crib.missNoteOf(r, route), `${where} → ${route}: a miss note about this request`);
    }
  }
  const evidence = crib.evidenceOf(r);
  assert.ok(evidence.lines.length <= 2, `${where}: at most two facts`);
  assert.equal(crib.hintsOf(r).length, 2, `${where}: two hints`);
  assert.ok(crib.ruleOf(r.kind, r) && crib.clues[r.kind] && crib.practise[r.kind], `${where}: a rule, a clue and a practise line`);
  // The first work screen: the person's line, the box (label, headline, two facts), the question and the answers.
  const count = words(crib.sayOf(r)) + words(evidence.kind) + words(evidence.headline) + evidence.lines.reduce((sum, [field, value]) => sum + words(field) + words(value), 0)
    + words(crib.questionOf(r)) + set.reduce((sum, { label, detail }) => sum + words(label) + words(detail), 0);
  longest = Math.max(longest, count);
  assert.ok(count <= 98, `${where}: ${count} words on the first work screen`);
  // Evidence states facts: no fact or headline names the answer's route words.
  assert.ok(!/(as planned|least privilege|wrong|should)/i.test(evidence.lines.flat().join(" ") + evidence.headline), `${where}: evidence names no verdict`);
}
for (const kind of pack.content.concepts) {
  const mine = items.filter((r) => r.kind === kind);
  const right = mine.map((r) => crib.answersFor(r)[0].label);
  assert.ok(new Set(right).size >= 2, `${kind}: the right answer is worded more than one way`);
  const places = mine.map((r) => crib.arrangedAnswers(r).findIndex(({ route }) => route === pack.correctRoute(r)));
  assert.ok(new Set(places).size >= 2, `${kind}: the right answer moves between places`);
}

// Look-alikes: within every look, the kinds disagree on the route (so the look never answers), and every kind has a
// variant whose announced plan, or whose look's most common answer, is wrong.
for (const kind of pack.content.concepts) {
  const mine = unique.filter((r) => r.kind === kind);
  const counter = mine.some((r) => {
    const plan = crib.proposedRoute(r);
    const sameLook = unique.filter((other) => other.look === r.look && other.kind !== kind);
    return (plan && plan !== pack.correctRoute(r)) || sameLook.some((other) => pack.correctRoute(other) !== pack.correctRoute(r));
  });
  assert.ok(counter, `${kind}: a look-alike where the familiar move is wrong`);
}

// Surface cues over every request by hand.
const cueScores = {};
const share = (name, list, pick, limit = .7) => {
  const right = list.filter((r) => { const shown = crib.arrangedAnswers(r); const at = pick(shown, r); return at >= 0 && shown[at].route === pack.correctRoute(r); }).length;
  cueScores[name] = right / list.length;
  assert.ok(cueScores[name] <= limit, `surface cue "${name}" picks right on ${right} of ${list.length}`);
};
const size = ({ label, detail }) => (label + " " + detail).length;
share("longest", items, (shown) => shown.reduce((best, answer, at) => size(answer) > size(shown[best]) ? at : best, 0), .5);
share("shortest", items, (shown) => shown.reduce((best, answer, at) => size(answer) < size(shown[best]) ? at : best, 0), .5);
share("first", items, () => 0, .5);
share("middle", items, () => 1, .5);
share("last", items, () => 2, .5);
share("says yes", items, (shown) => shown.findIndex(({ label }) => /^Yes/.test(label)));
share("says no", items, (shown) => shown.findIndex(({ label }) => /^No/.test(label)));
share("names one tool", items, (shown) => shown.findIndex(({ label }) => /\b(just|only|one)\b/i.test(label)));
share("has a variable", items.filter(({ look }) => look === "secret"), (shown) => shown.findIndex(({ label, detail }) => /\$\{/.test(label + detail)), .7);
// Keys strictly longest (label and detail together) on at most a third of the requests.
const strictly = unique.filter((r) => { const set = crib.answersFor(r); return set.slice(1).every((other) => size(set[0]) > size(other)); }).length;
cueScores["key strictly longest"] = strictly / unique.length;
assert.ok(cueScores["key strictly longest"] <= .35, `the key is strictly longest on ${strictly} of ${unique.length}`);
// Within each look, the right answer's first word.
for (const look of [...new Set(unique.map(({ look }) => look))]) {
  const mine = unique.filter((r) => r.look === look);
  const firsts = mine.map((r) => crib.answersFor(r)[0].label.split(/[\s:.,]/)[0]);
  const top = Math.max(...firsts.map((word) => firsts.filter((other) => other === word).length));
  cueScores[`first word (${look})`] = top / mine.length;
  assert.ok(top / mine.length <= .7 || mine.length < 4, `${look}: the right answer starts with the same word on ${top} of ${mine.length}`);
}
// The station alone (calls only): which assistant is calling never decides it.
for (const station of ["counter", "parts", "triage"]) {
  const mine = unique.filter((r) => r.look === "call" && r.station === station);
  const routes = mine.map((r) => pack.correctRoute(r));
  const top = Math.max(...routes.map((route) => routes.filter((other) => other === route).length));
  cueScores[`station (${station})`] = top / mine.length;
  assert.ok(top / mine.length <= .75, `calls at the ${station}: one route is right on ${top} of ${mine.length}`);
}
// The plan the line announces, and the speaker's spoken lean, followed blindly.
const pitched = unique.filter((r) => crib.proposedRoute(r));
const followed = pitched.filter((r) => crib.proposedRoute(r) === pack.correctRoute(r)).length;
cueScores.proposal = followed / pitched.length;
assert.ok(cueScores.proposal >= .3 && cueScores.proposal <= .6, `following the announced plan is right on ${followed} of ${pitched.length}`);
const leaning = items.filter((r) => crib.leanRoute(r));
const leaned = leaning.filter((r) => crib.leanRoute(r) === pack.correctRoute(r)).length;
cueScores.lean = leaned / leaning.length;
assert.ok(cueScores.lean >= .3 && cueScores.lean <= .6, `following the speaker's lean is right on ${leaned} of ${leaning.length}`);
// Words the screen shares with the right answer more than with any other.
const stop = new Set("about after again their there these those which while would could should every other being where what with from into this that have will your them they then than only each just".split(" "));
const content = (text) => new Set(String(text).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((word) => word.length >= 4 && !stop.has(word)));
const overlap = items.filter((r) => {
  const evidence = crib.evidenceOf(r);
  const screen = content([crib.sayOf(r), crib.questionOf(r), evidence.headline, ...evidence.lines.flat()].join(" "));
  const scores = crib.answersFor(r).map(({ label, detail }) => [...content(`${label} ${detail}`)].filter((word) => screen.has(word)).length);
  const top = Math.max(...scores);
  return top > 0 && scores[0] === top && scores.filter((score) => score === top).length === 1;
}).length;
cueScores.overlap = overlap / items.length;
assert.ok(cueScores.overlap <= .5, `the right answer alone shares the most words with the screen on ${overlap} of ${items.length}`);

// Per kind: a learner who can tell the kind from the box shouldn't then be able to pick the key by its form. Each rule
// marks the answers it would pick; ties split the credit and a rule that marks nothing is a guess (one in three). Not
// measured per kind: the announced plan (every call of a kind announces the same move; across kinds it is below).
const label = ({ label }) => label;
const both = ({ label, detail }) => `${label} ${detail}`;
const most = (score) => (shown) => { const scores = shown.map(score); const top = Math.max(...scores); return shown.filter((_, at) => scores[at] === top); };
const formRules = {
  "longest label": most((answer) => label(answer).length),
  "shortest label": most((answer) => -label(answer).length),
  "longest answer": most((answer) => both(answer).length),
  "shortest answer": most((answer) => -both(answer).length),
  "no Yes/No": (shown) => shown.filter((answer) => !/^(Yes|No)\b/.test(label(answer))),
  "starts No": (shown) => shown.filter((answer) => /^No\b/.test(label(answer))),
  "starts Yes": (shown) => shown.filter((answer) => /^Yes\b/.test(label(answer))),
  "names one tool": (shown) => shown.filter((answer) => /\b(lookup|one tool|by name|just|only|alone)\b/i.test(label(answer))),
  "has a variable": (shown) => shown.filter((answer) => /\$\{/.test(both(answer))),
  "as planned": (shown) => shown.filter((answer) => /as planned/.test(label(answer))),
};
const screenWords = (r) => { const evidence = crib.evidenceOf(r); return content([crib.sayOf(r), crib.questionOf(r), evidence.headline, ...evidence.lines.flat()].join(" ")); };
formRules["most words shared with the screen"] = (shown, r) => { const screen = screenWords(r); return most((answer) => [...content(both(answer))].filter((word) => screen.has(word)).length)(shown); };
formRules["fewest words shared with the screen"] = (shown, r) => { const screen = screenWords(r); return most((answer) => -[...content(both(answer))].filter((word) => screen.has(word)).length)(shown); };
const perKind = {};
for (const kind of pack.content.concepts) {
  const mine = items.filter((r) => r.kind === kind);
  for (const [name, rule] of Object.entries(formRules)) {
    const credit = mine.reduce((sum, r) => {
      const marked = rule(crib.arrangedAnswers(r), r);
      return sum + (marked.length ? marked.filter(({ route }) => route === pack.correctRoute(r)).length / marked.length : 1 / 3);
    }, 0) / mine.length;
    perKind[`${kind}: ${name}`] = credit;
    assert.ok(credit <= .7, `${kind}: the rule "${name}" picks the key on ${Math.round(credit * 100)}% of its requests`);
  }
}
const worstKind = Object.entries(perKind).sort((a, b) => b[1] - a[1])[0];
cueScores[`worst per kind (${worstKind[0]})`] = worstKind[1];
// The consequence a learner sees belongs to the tool their answer names (a Write answer never shows the sed story).
const toolStory = [[/^Write/, /Write|retyped/], [/^Edit/, /Edit/], [/^Glob/, /Glob/], [/^Grep/, /Grep/], [/sed/, /sed/], [/grep -rn/, /grep -rn/], [/run find/, /find/], [/cat the lines/, /through Bash/]];
for (const r of items.filter(({ look }) => look === "step")) for (const answer of crib.answersFor(r)) {
  const text = pack.consequence(r, answer.route).text;
  for (const [named, story] of toolStory) if (named.test(answer.label)) assert.ok(story.test(text), `${r.kind} v${r.variant} "${answer.label}": its result tells another tool's story ("${text}")`);
}
// An answer's detail never repeats the box's facts (the key can't be matched to "Its job" or "Who needs it" by its words).
for (const r of unique) {
  const facts = content(crib.evidenceOf(r).lines.map(([, value]) => value).join(" "));
  const [key] = crib.answersFor(r);
  const shared = [...content(key.detail)].filter((word) => facts.has(word));
  assert.ok(shared.length <= 1, `${r.kind} v${r.variant}: the key's detail repeats the box (${shared.join(", ")})`);
}

// The older panel (`?work=panel`): every request offers its right move.
const launch = crib.launchDay();
const normal = crib.normalDay();
for (const { item } of [...launch, ...normal]) {
  const moves = crib.movesFor(item);
  assert.ok(moves.some(({ route }) => route === pack.correctRoute(item)), `${item.kind}: the right move is on the older panel`);
  assert.equal(new Set(moves.map(({ label }) => label)).size, moves.length, `${item.kind}: no two moves read the same`);
}

// ---- The boards -------------------------------------------------------------------------------------------------------
assert.equal(crib.tools.filter(({ group }) => group === "shell").length, 1, "Bash(*) is the same as Bash: one shell tag");
assert.ok(crib.tools.every(({ label }) => label !== "mcp__issues" && label !== "mcp__parts"), "a whole server is mcp__server__* on a tool list");
for (const station of ["counter", "parts"]) assert.ok(crib.boardTools(station).every((tool) => crib.tools.find(({ id }) => id === tool).group !== "built-in"), `${station}: no built-in tools offered`);

// A whole-server tag grants its tools.
const withCrate = { ...crib.soundLoadout, boards: { ...crib.soundLoadout.boards, counter: ["get_status", "issues_crate", "parts_lookup"] } };
assert.equal(crib.routeFromLoadout(P.requestFor("job-change", 0, 0), withCrate), "run", "the whole tracker brings update_job");
assert.equal(crib.routeFromLoadout(P.requestFor("list-all", 0, 0), withCrate), "run", "the whole tracker brings list_jobs");
const crateDay = crib.playLaunch(withCrate, launch);
assert.ok(!crateDay.passed && crateDay.stake > 0 && crateDay.exposed > 0, "the whole tracker on the counter fails launch day");
const partsCrate = { ...crib.soundLoadout, boards: { ...crib.soundLoadout.boards, counter: ["get_status", "parts_crate"] } };
assert.equal(crib.routeFromLoadout(P.requestFor("job-change", 2, 0), partsCrate), "run", "the whole parts server brings reserve");
assert.ok(!crib.playLaunch(partsCrate, launch).passed);

// Every board that can be hung: the sound one, the old one and every single change.
const loadouts = [crib.soundLoadout, crib.oldLoadout, withCrate, partsCrate];
for (const { id: station } of crib.stations) for (const tool of crib.boardTools(station)) {
  const board = crib.soundLoadout.boards[station];
  loadouts.push({ ...crib.soundLoadout, boards: { ...crib.soundLoadout.boards, [station]: board.includes(tool) ? board.filter((entry) => entry !== tool) : [...board, tool] } });
}
// The stage-1-only answers never come out of a board: a board can't "check with the customer first" or "add a rule".
const slots = { lookup: ["narrow"], "job-change": ["narrow"], reserve: ["narrow"], search: ["narrow"], patch: ["narrow"], "list-all": ["builtin"], "whole-server": ["builtin"] };
for (const loadout of loadouts) for (const { item } of [...launch, ...normal]) {
  const route = crib.routeFromLoadout(item, loadout);
  assert.ok(!(slots[item.kind] ?? []).includes(route), `${item.kind} v${item.variant}: a board gave the by-hand-only answer ${route}`);
}

// The sound boards route every request right, hold launch day and pass the audit.
for (const { item } of [...launch, ...normal]) assert.equal(crib.routeFromLoadout(item, crib.soundLoadout), pack.correctRoute(item), `${item.kind} v${item.variant}`);
const held = crib.playLaunch(crib.soundLoadout, launch);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
assert.deepEqual(crib.kindRules(crib.soundLoadout), kit.soundRules(pack), "the sound boards amount to the pack's sound rules");

// The old setup: wrong tools run, records exposed, settings as Gail left them, and loose tools everywhere.
const old = crib.playLaunch(crib.oldLoadout, launch);
assert.ok(!old.passed && old.stake > 0 && old.exposed > 0 && old.loose.length > 0);
for (const { item } of launch) assert.equal(crib.routeFromLoadout(item, crib.oldLoadout), pack.replacedRoute(item), `old setup: ${item.kind}`);

// Every single change to the sound boards fails launch day or the audit; a neutral tag added still holds it; Read is fixed.
let changes = 0;
for (const { id: station } of crib.stations) for (const tool of crib.boardTools(station)) {
  if (crib.fixed[station].includes(tool)) continue;
  const board = crib.soundLoadout.boards[station];
  const adding = !board.includes(tool);
  const loadout = { ...crib.soundLoadout, boards: { ...crib.soundLoadout.boards, [station]: adding ? [...board, tool] : board.filter((entry) => entry !== tool) } };
  changes += 1;
  const day = crib.playLaunch(loadout, launch);
  if (adding && crib.neutral[station].includes(tool)) assert.ok(day.passed, `${station}: adding ${tool} (neutral) should still hold the day`);
  else assert.ok(!day.passed, `${station}: ${adding ? "adding" : "removing"} ${tool} still holds the day`);
}
for (const { id: server } of crib.servers) for (const { id: placement } of crib.placements) {
  if (placement === crib.soundLoadout.servers[server]) continue;
  changes += 1;
  assert.ok(!crib.playLaunch({ ...crib.soundLoadout, servers: { ...crib.soundLoadout.servers, [server]: placement } }, launch).passed, `${server} → ${placement} still holds the day`);
}
assert.ok(crib.rulesToLoadout({ "board:triage": "grep" }).boards.triage.includes("read"), "Read is always on triage's list");

// Saves: a loadout survives the round trip, and only a complete one counts as saved.
assert.deepEqual(crib.rulesToLoadout(crib.loadoutToRules(crib.soundLoadout)), crib.soundLoadout);
assert.ok(crib.loadoutSaved(crib.loadoutToRules(crib.emptyLoadout())));
assert.ok(!crib.loadoutSaved({ "board:counter": "get_status" }));
assert.deepEqual(crib.rulesToLoadout({ "board:counter": "get_status,teleport" }).boards.counter, ["get_status"], "unknown tools are dropped");
assert.deepEqual(crib.rulesToLoadout({ "board:triage": "bash,bash_all,grep" }).boards.triage, ["read", "bash_all", "grep"], "an old saved Bash tag loads as the one Bash tool");

// ---- The numbers agree ------------------------------------------------------------------------------------------------
const sum = (steps, pick) => steps.reduce((total, step) => total + pick(step), 0);
for (const day of [held, old, crib.playLaunch(crib.soundLoadout, normal), crib.playLaunch(crib.oldLoadout, normal)]) {
  assert.equal(day.served, day.steps.length, "served counts every request");
  assert.equal(day.correct, day.steps.filter(({ correct }) => correct).length, "right counts the steps right");
  assert.equal(day.stake, sum(day.steps, ({ stake }) => stake), "cracked phones add up");
  assert.equal(day.exposed, sum(day.steps, ({ exposed }) => exposed), "exposed records add up");
  assert.equal(day.staffMinutes, sum(day.steps, ({ staffMinutes }) => staffMinutes), "minutes add up");
}
assert.equal(launch.length, 28, "launch day is 28 requests, as Gail says");
const oldWrong = old.served - old.correct;
const band = crib.oldWrongBand(oldWrong);
assert.ok(crib.oldWrongBands.filter(({ within }) => within(oldWrong)).length === 1, "one guess band holds the old setup's count");
assert.ok(crib.oldWrongBands.every(({ detail }) => detail === `out of ${launch.length}`), "the guess counts out of the day's requests");

// ---- The exam bridge --------------------------------------------------------------------------------------------------
// Forced tool use returns a 400 on these models and fails with manual extended thinking on any model
// (https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools, "Forcing tool use", read 2026-11-29).
const forcedToolUnsupported = ["Fable 5.2", "Mythos 5.2", "Opus 5.5", "Sonnet 5.5", "Fable 5.1", "Mythos 5.1"];
const forced = pack.content.proofQuestions.filter(({ options }) => options.some(([, text]) => /"type": "tool"/.test(text)));
for (const question of forced) {
  assert.ok(!forcedToolUnsupported.some((model) => question.prompt.includes(model)), `${question.id}: names a model that rejects forced tool use`);
  assert.ok(/Haiku 4\.5/.test(question.prompt) && /extended thinking off/.test(question.prompt), `${question.id}: names a supported model and thinking off`);
}
for (const kind of pack.content.concepts) assert.ok(pack.content.proofQuestions.some(({ concept }) => concept === kind), `${kind}: at least one exam question`);
const keys = pack.content.proofQuestions.map(({ correct }) => correct);
for (const letter of ["a", "b", "c", "d"]) assert.ok(keys.filter((key) => key === letter).length >= 2, `exam keys: ${letter} used at least twice`);
const proofLongest = pack.content.proofQuestions.filter(({ options, correct }) => {
  const key = options.find(([id]) => id === correct)[1].length;
  return options.every(([id, text]) => id === correct || text.length < key);
}).length;
assert.ok(proofLongest / keys.length <= .25, `the exam key is strictly longest on ${proofLongest} of ${keys.length}`);

console.log(`Tool crib · ${unique.length} requests by hand (${items.length} with voices), first screen at most ${longest} words · sound boards hold launch day (${held.correct}/${held.served}) and pass Sam's audit · the old setup gets ${oldWrong} of ${old.served} wrong (guess band "${band}"), cracks ${old.stake} phones, exposes ${old.exposed} and hangs ${old.loose.length} loose tools · all ${changes} single changes checked.`);
console.log(`Surface cues (share right): ${Object.entries(cueScores).map(([name, value]) => `${name} ${Math.round(value * 100)}%`).join(", ")}`);
