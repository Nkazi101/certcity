// Sam's Repair Shop key bench (lib/missions/tenant-keys.ts). By hand: every request's three answers are distinct pack
// routes and include the right one, the right one is never strictly the longest, the answers and the box read the rack as
// the day's moves have left it, and a refuse takes a tooth off only on a tool question. The sound cabinet amounts to the
// pack's sound rules, gets a normal Tuesday right, holds Renewals launch week under $1.00 and passes Gail's key check; the
// old gateway is the pack's replaced system and fails; every single change to the sound cabinet fails the week, and the
// changes a normal Tuesday must catch (a shop from the header, letters away from Claude) fail Tuesday and name their page.
// People never speak of themselves by name. Old saves still load.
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
const keys = require(path.join(root, "lib/missions/tenant-keys.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { tenantKeys: pack, arrivalFor, withCaller, isLetter } = require(path.join(root, "lib/missions/packs/tenant-keys.ts"));

const routeIds = new Set(pack.routes.map(({ id }) => id));
const week = keys.launchWeek();
const tuesdayList = keys.tuesday();
assert.equal(week.length, 34, "launch week has 34 requests");
assert.equal(tuesdayList.length, 11, "a normal Tuesday has 11 requests");
const walk = (item) => item ? [item, ...walk(item.next)] : [];
const everything = [...week, ...tuesdayList].flatMap(({ item }) => walk(item));
for (const kind of pack.content.concepts) for (let pick = 0; pick < 12; pick += 1) {
  everything.push(...walk(withCaller(arrivalFor(kind, pick, true), "Maya Brooks")), ...walk(withCaller(arrivalFor(kind, pick), "Jonah Kim")));
}

// By hand: three answers, distinct pack routes, the right one among them and never strictly the longest, on any rack.
const racks = [keys.oldRack(), keys.stageOneKeys(everything.filter(({ kind }) => kind === "own-read" || kind === "outside-tool").map((item) => ({ item, route: "refuse" })))];
let longest = 0, sets = 0;
for (const item of everything) for (const rack of racks) {
  const answers = keys.answersOf(item, rack);
  sets += 1;
  assert.equal(answers.length, 3, `${item.kind} v${item.variant}: three answers`);
  assert.ok(answers.every(({ key }) => routeIds.has(key)), `${item.kind}: answers are pack routes`);
  assert.equal(new Set(answers.map(({ key }) => key)).size, 3, `${item.kind} v${item.variant}: each answer a different route`);
  assert.ok(answers.some(({ key }) => key === pack.correctRoute(item)), `${item.kind} v${item.variant}: the right answer is offered`);
  const right = answers.find(({ key }) => key === pack.correctRoute(item)).label.length;
  if (answers.every(({ key, label }) => key === pack.correctRoute(item) || label.length < right)) { longest += 1; assert.fail(`${item.kind} v${item.variant}: the right answer is the longest (${answers.map(({ label }) => label).join(" | ")})`); }
  for (const { key } of answers) assert.ok(keys.effectOf(item, key), `${item.kind} → ${key}: the room can show it`);
  // The box and the answers read the same rack.
  if (item.kind === "own-read" || item.kind === "outside-tool") {
    const on = rack.find(({ client }) => client === item.client).teeth.includes(item.tool);
    assert.equal(keys.answersOf(item, rack).find(({ key }) => key === "run").label.includes("Put it back"), !on, `${item.kind}: the go-ahead says whether the tool is on the key`);
    assert.equal(keys.evidenceOf(item, rack).more.find(([label]) => label.startsWith("On "))[1], on ? "yes" : "no", `${item.kind}: the box says whether the tool is on the key`);
  }
  assert.ok(keys.evidenceOf(item, rack).facts.length <= 2, `${item.kind}: at most two facts in the box`);
  assert.equal(keys.hintsOf(item).length, 2, `${item.kind}: two hints`);
}

// The rack: a refuse takes a tooth off only on a tool question; a go-ahead puts it back; tool lists and new keys cut.
const triageClose = withCaller(arrivalFor("outside-tool", 0, true), "Maya Brooks");
const staffReport = withCaller(arrivalFor("body-tenant", 3, true), "Gail Turner");
const refused = keys.stageOneKeys([{ item: triageClose, route: "refuse" }]).find(({ client }) => client === "triage");
assert.ok(!refused.teeth.includes("repair.close") && refused.teeth.length === 18 && refused.missing.length === 0, "an outside tool refused leaves a clean gap");
const ownRefused = keys.stageOneKeys([{ item: withCaller(arrivalFor("own-read", 0, true), "Maya Brooks"), route: "refuse" }]).find(({ client }) => client === "triage");
assert.deepEqual(ownRefused.missing, ["repair.status"], "a job tool refused leaves a red slot");
assert.deepEqual(keys.stageOneKeys([{ item: triageClose, route: "refuse" }, { item: triageClose, route: "run" }]), keys.oldRack(), "going ahead puts the tool back");
assert.deepEqual(keys.stageOneKeys([{ item: staffReport, route: "refuse" }]), keys.oldRack(), "a refuse on a lookup is not a key change");
assert.equal(keys.stageOneKeys([{ item: arrivalFor("tools-list", 1, true), route: "token" }]).find(({ client }) => client === "billing").teeth.length, 3, "a right tool-list answer cuts the key");
assert.equal(keys.stageOneKeys([{ item: arrivalFor("new-assistant", 2, true), route: "run" }]).find(({ client }) => client === "renewals").missing.length, 2, "read and approve leaves Renewals missing two job tools");
assert.equal(keys.oldRack().find(({ client }) => client === "renewals").teeth.length, 0, "Renewals' hook starts empty");

// People never name themselves: the speaker isn't in their own line; whoever explains isn't in the rule or the miss note.
const first = { sam: "Sam", gail: "Gail" };
for (const item of everything) {
  assert.ok(!keys.sayOf(item).includes(first[keys.speakerOf(item)]), `${item.kind} v${item.variant}: the speaker names themselves`);
  const explainer = first[keys.explainerOf(item, item.kind)];
  assert.ok(!(keys.ruleOf(item.kind, item) ?? "").includes(explainer), `${item.kind} v${item.variant}: ${explainer} names themselves in the rule`);
  for (const route of routeIds) assert.ok(!(keys.missNoteOf(item, route) ?? "").includes(explainer), `${item.kind} v${item.variant} → ${route}: ${explainer} names themselves`);
  assert.ok(!/\bcases?\b/i.test([keys.sayOf(item), keys.questionOf(item), ...keys.hintsOf(item)].join(" ")), "mission, not case");
}

// The sound cabinet routes everything right, amounts to the sound rules, holds the week under budget and passes the key check.
for (const item of everything) assert.equal(keys.routeFromCabinet(item, keys.soundCabinet), pack.correctRoute(item), `sound cabinet: ${item.kind} v${item.variant}`);
assert.deepEqual(keys.kindRules(keys.soundCabinet), kit.soundRules(pack), "the sound cabinet amounts to the pack's sound rules");
const held = keys.playWeek(keys.soundCabinet);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
assert.ok(held.spendCents <= 90, `the sound cabinet spends ${held.spendCents}¢, more than 90¢`);
assert.equal(keys.playCabinet(keys.soundCabinet, tuesdayList).correct, tuesdayList.length, "the sound cabinet gets Tuesday right");

// The old gateway is the pack's replaced system, and it fails the week.
for (const item of everything) assert.equal(keys.routeFromCabinet(item, keys.oldCabinet), pack.replacedRoute(item), `old gateway: ${item.kind}`);
const old = keys.playWeek(keys.oldCabinet);
assert.ok(!old.passed && old.stake > 0 && old.exposed > 0 && old.findings.length > 0 && old.spendCents > 100, "the old gateway fails the week");
const misread = old.steps.flatMap(({ actions }) => actions).map(({ item, route }) => keys.effectOf(item, route).file?.misread ?? 0).reduce((a, b) => a + b, 0);
assert.ok(misread > 0, "the old gateway misreads day-first dates");

// Every single change to the sound cabinet fails the week.
let changes = 0;
const with_ = (patch) => ({ ...keys.soundCabinet, ...patch, lines: { ...keys.soundCabinet.lines, ...(patch.lines ?? {}) } });
const fails = (cabinet, what) => { changes += 1; assert.ok(!keys.playWeek(cabinet).passed, `${what} still holds the week`); };
for (const { id: client } of keys.assistants) for (const tool of keys.toolNames) {
  const key = keys.soundCabinet.keys[client];
  const next = key.includes(tool) ? key.filter((entry) => entry !== tool) : [...key, tool];
  fails({ ...keys.soundCabinet, keys: { ...keys.soundCabinet.keys, [client]: next } }, `${client}: ${key.includes(tool) ? "removing" : "adding"} ${tool}`);
}
for (const { id } of keys.badgeOptions) if (id !== keys.soundCabinet.badge) fails(with_({ badge: id }), `badge from ${id}`);
for (const { id } of keys.doorOptions) if (id !== keys.soundCabinet.door) fails(with_({ door: id }), `door: ${id}`);
for (const { id } of keys.listOptions) if (id !== keys.soundCabinet.list) fails(with_({ list: id }), `tool list: ${id}`);
for (const line of ["parts", "warranty"]) for (const { id } of keys.fileLineOptions) if (id !== keys.soundCabinet.lines[line]) {
  fails(with_({ lines: { [line]: id } }), `${line} file: ${id}`);
  if (id === "agent") assert.ok(keys.playWeek(with_({ lines: { [line]: id } })).spendCents > 100, `${line} file to Claude stays under $1.00`);
}
for (const { id } of keys.noticeOptions) if (id !== keys.soundCabinet.lines.notices) fails(with_({ lines: { notices: id } }), `letters: ${id}`);
for (const { id } of keys.lookupLineOptions) if (id !== keys.soundCabinet.lines.lookup) fails(with_({ lines: { lookup: id } }), `lookup: ${id}`);

// Tuesday catches what launch week would: a shop from the header, letters away from Claude. Each names its page.
const tuesdayOn = (cabinet) => keys.playCabinet(cabinet, keys.tuesday());
const blameOf = (cabinet) => tuesdayOn(cabinet).steps.filter(({ correct }) => !correct).map((step) => keys.settingAtFault(step, cabinet).setting);
for (const [what, cabinet, page] of [
  ["a shop from the header", with_({ badge: "header" }), "shop"], ["a shop from the body", with_({ badge: "body" }), "shop"],
  ["letters to the bulk loader", with_({ lines: { notices: "bulk" } }), "files"], ["letters held for Gail", with_({ lines: { notices: "held" } }), "files"],
  ["the whole catalog listed", with_({ list: "all" }), "list"], ["parts files to Claude", with_({ lines: { parts: "agent" } }), "files"],
]) {
  const blamed = blameOf(cabinet);
  assert.ok(blamed.length > 0 && blamed.every((setting) => setting === page), `${what}: Tuesday fails on ${page} (${blamed.join(", ")})`);
}
// Claude calling the bulk loader as a tool: the rows are right (no misread dates), but it is still wrong.
const wrapped = keys.playCabinet(with_({ lines: { parts: "agent-mcp" } }), keys.tuesday());
const wraps = wrapped.steps.flatMap(({ actions }) => actions).filter(({ item }) => item.kind === "nightly-file" && !isLetter(item));
assert.ok(wraps.every(({ route, correct, item }) => route === "filter" && !correct && keys.effectOf(item, route).file.misread === 0 && keys.effectOf(item, route).file.via === "wrap"), "agent-mcp is Claude calling the loader: no misread dates, still wrong");
// Renewals isn't live on Tuesday: its key is judged by Gail's check, shown as an issue on its page.
assert.deepEqual(keys.auditIssues(with_({ keys: { ...keys.soundCabinet.keys, renewals: ["warranty.read", "warranty.quote", "warranty.draft", "warranty.approve"] } })).map(({ setting }) => setting), ["key:renewals"]);
assert.deepEqual(keys.auditIssues(keys.soundCabinet), []);

// Saves: a cabinet survives the round trip, only a complete one counts, unknown tools are dropped, and a cabinet saved
// before the letter existed still loads, with Claude reading letters.
assert.deepEqual(keys.rulesToCabinet(keys.cabinetToRules(keys.soundCabinet)), keys.soundCabinet);
assert.deepEqual(keys.parseCabinet(JSON.stringify(keys.cabinetToRules(keys.oldCabinet))), keys.oldCabinet);
assert.ok(keys.cabinetSaved(keys.cabinetToRules(keys.blankCabinet())));
assert.ok(!keys.cabinetSaved({ "key:triage": "repair.status" }));
assert.equal(keys.parseCabinet("not json"), null);
assert.deepEqual(keys.rulesToCabinet({ "key:triage": "repair.status,teleport" }).keys.triage, ["repair.status"], "unknown tools are dropped");
const older = keys.cabinetToRules(keys.soundCabinet);
delete older["line:notices"];
assert.equal(keys.parseCabinet(JSON.stringify(older))?.lines.notices, "agent", "an older save loads with Claude reading letters");

const leaked = old.steps.filter(({ stake }) => stake).length;
console.log(`Key bench · ${sets} answer sets checked (right never the longest) · the sound cabinet holds launch week (${held.served} requests, ${held.staffMinutes}/${pack.day.limits.staffMinutes} min, ${held.spendCents}/${pack.day.limits.spendCents}¢) and passes Gail's key check · the old gateway gets ${old.served - old.correct} of ${old.served} wrong, hands ${leaked} callers another shop's record, reaches ${old.exposed} tools or records outside a key, misreads ${misread} dates and spends ${old.spendCents}¢ in ${old.staffMinutes} min · all ${changes} single changes fail.`);
