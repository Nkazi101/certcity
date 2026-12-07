// The Lucas Branch Library command map (lib/missions/command-map.ts): the council request's 24 slices are exactly the 24
// cells of its map (six wards, two collections, two halves); sound standing orders leave every cell verified, searched
// empty or honestly marked as a gap; the old coordinator stamps wards "no records" that nobody searched; the map agrees
// with the archive-search pack's judgement of the same day.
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
const map = require(path.join(root, "lib/missions/command-map.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { archiveSearch: pack } = require(path.join(root, "lib/missions/packs/archive-search.ts"));

const sound = kit.soundRules(pack);
const council = map.council();
assert.equal(council.length, 24);
const play = map.playOrders(sound, council, map.councilSpacing);
assert.equal(play.maps.length, 1, "the council is one map");
const [{ request, periods }] = play.maps;
assert.deepEqual([...periods], ["1904–1908", "1909–1912"], "split into two halves");
const all = map.cellsOfMap(periods).map(({ ward, collection, period }) => map.cellKey(request, ward, collection, period));
assert.equal(all.length, 24);
const firstCells = council.map(({ item }) => map.cellsOf(item));
assert.ok(firstCells.every((cells) => cells.length === 1), "each council slice is one cell");
assert.deepEqual(new Set(firstCells.flat()), new Set(all), "the 24 slices cover the 24 cells");

// Sound orders: every cell ends verified, searched empty or an honest gap; nothing hidden, nothing read out of scope.
const end = map.mapAt(play, 999);
assert.equal(end.size, 24);
for (const key of all) assert.ok(["verified", "none", "gap"].includes(end.get(key).state), `${key} ends ${end.get(key).state}`);
assert.ok([...end.values()].some(({ state }) => state === "gap"), "the map server outage leaves honest gaps");
assert.ok(play.beats.every(({ correct }) => correct));
const held = kit.runDay(pack, sound, council, pack.day.limits);
assert.ok(held.passed);

// The old coordinator stamps unsearched wards "no records" and lets a worker into the other collection.
const old = map.mapAt(map.playOrders(kit.replacedRules(pack), council, map.councilSpacing), 999);
assert.ok([...old.values()].some(({ state }) => state === "hidden"), "old way: wards reported empty that nobody searched");
assert.ok([...old.values()].some(({ state }) => state === "exposed"), "old way: a worker read the other collection");

// The map and the pack agree: a beat is wrong exactly when the pack's day says that slice went wrong.
for (const [kind, right] of Object.entries(sound)) for (const { id } of pack.routes) {
  if (id === right) continue;
  const rules = { ...sound, [kind]: id };
  const day = kit.runDay(pack, rules, council, pack.day.limits);
  const beats = map.playOrders(rules, council, map.councilSpacing).beats;
  assert.equal(beats.filter(({ correct }) => !correct).length, day.steps.filter(({ correct }) => !correct).length, `${kind} → ${id}: map and pack disagree`);
  const cells = map.mapAt({ beats, maps: [] }, 999);
  assert.equal([...cells.values()].some(({ state }) => state === "hidden"), day.stake > 0, `${kind} → ${id}: hidden cells match the pack's stake`);
}

// Results come back later than they go out; the outage comes before the last timeouts.
assert.ok(play.beats.some((beat, index) => play.beats.findIndex(({ slice }) => slice.id === beat.slice.id) !== index || beat.at > council.indexOf(beat.customer) * map.councilSpacing));
assert.ok(council.findIndex(({ item }) => item.kind === "exhausted") * map.councilSpacing > map.crashHour);

// The five standing orders: the sound ones give the sound rules for all ten kinds, the old coordinator's give the old
// rules' day, every other option sends something wrong on a normal day, and a save from before the orders reads back.
const fromSound = map.settingsToRules(map.soundSettings);
assert.deepEqual(fromSound, sound, "sound orders give the sound rules");
assert.ok(kit.rulesComplete(pack, fromSound));
const fromOld = map.settingsToRules(map.oldSettings);
assert.deepEqual(kit.runDay(pack, fromOld, council, pack.day.limits), kit.runDay(pack, kit.replacedRules(pack), council, pack.day.limits), "the old orders run the old coordinator's day");
assert.deepEqual(new Set(map.settingPages.flatMap(({ kinds }) => kinds)), new Set(pack.rules.kinds.map(({ id }) => id)), "every kind has exactly one order");
assert.equal(map.settingPages.flatMap(({ kinds }) => kinds).length, pack.rules.kinds.length);
let optionsFail = 0;
for (const page of map.settingPages) {
  const words = (text) => text.split(/\s+/).length;
  const right = page.options.find(({ id }) => id === page.sound);
  assert.ok(right && !right.because, `${page.id}: the sound option needs no blame`);
  assert.ok(page.options.some(({ id }) => id === page.old), `${page.id}: the old option is on the page`);
  assert.ok(page.options.some(({ id }) => id !== page.sound && words(id === page.sound ? "" : page.options.find((o) => o.id === id).label) >= words(right.label)), `${page.id}: the sound option is the longest`);
  for (const option of page.options) {
    if (option.id === page.sound) continue;
    assert.ok(option.because, `${page.id}/${option.id}: a wrong option names why`);
    const rules = map.settingsToRules({ ...map.soundSettings, [page.id]: option.id });
    const day = kit.runDay(pack, rules, map.normalDay());
    assert.ok(day.correct < day.served, `${page.id}/${option.id} still gets a normal day right`);
    optionsFail += 1;
  }
}
const eightKinds = Object.fromEntries(Object.entries(sound).filter(([kind]) => !["sound-note", "own-tool"].includes(kind)));
assert.deepEqual(map.rulesToSettings(eightKinds), map.soundSettings, "a save from before the orders reads back as the sound orders");
assert.deepEqual(map.rulesToSettings(sound), map.soundSettings);

// Stage 1: every look-alike group's answers give each of its kinds exactly one right answer, and every answer is right for some kind.
const { groupOf } = require(path.join(root, "lib/missions/packs/archive-search.ts"));
const samples = [];
for (let pick = 0; pick < 6; pick += 1) for (const { id } of pack.rules.kinds) {
  const walk = (slice) => { samples.push(slice); const next = pack.consequence(slice, pack.correctRoute(slice)).follow; if (next) walk(next); };
  walk(pack.content.tickets([{ concept: id, returning: false }], 1, () => pick / 6)[0].items[0]);
}
for (const [group, answers] of Object.entries(map.groupAnswers)) {
  const inGroup = samples.filter((slice) => groupOf(slice) === group);
  assert.ok(inGroup.length > 0, `${group}: no items`);
  for (const slice of inGroup) assert.equal(answers.filter(({ route }) => route === pack.correctRoute(slice)).length, 1, `${group}/${slice.kind}: exactly one right answer`);
  assert.equal(new Set(answers.map(({ route }) => route)).size, answers.length, `${group}: answers repeat a route`);
  // In the report and stack groups every answer is right for some kind; the note and tool groups each keep one tempting
  // answer that is right for neither of their kinds.
  const idle = answers.filter(({ route }) => !inGroup.some((slice) => pack.correctRoute(slice) === route)).length;
  assert.equal(idle, ["report", "stack"].includes(group) ? 0 : 1, `${group}: ${idle} answers are right for no kind`);
}

// Stage 1's day: no two things dealt on one day touch the same square, so a ward the map already shows searched never
// comes back as "nobody was sent" (seeded days at every size the pack deals).
let clashes = 0, daysDealt = 0;
const squares = (slice) => { const keys = []; for (let at = slice; at; at = at.next) for (const ward of [...at.wards, ...at.gap]) keys.push(`${at.request}|${ward}|${at.collection}`); return keys; };
for (let seed = 1; seed <= 200; seed += 1) {
  let state = seed;
  const random = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
  // Six different kinds (a day deals each kind it has unlocked once before repeating any).
  const kinds = [...pack.content.concepts].map((concept) => ({ concept, order: random() })).sort((left, right) => left.order - right.order).map(({ concept }) => concept);
  const picks = kinds.slice(0, 6).map((concept, index) => ({ concept, returning: index > 2 }));
  const used = new Set();
  for (const ticket of pack.content.tickets(picks, 2, random)) for (const key of new Set(squares(ticket.items[0]))) { if (used.has(key)) clashes += 1; used.add(key); }
  daysDealt += 1;
}
assert.equal(clashes, 0, `${clashes} squares dealt twice in ${daysDealt} days`);
// Stage 2's normal day: one request, no square touched twice, so the map at the end of a run shows what each order left
// (a square written up "no records" stays stamped instead of a later search painting over it).
const normalSquares = map.normalDay().flatMap(({ item }) => [...new Set(squares(item))]);
assert.equal(new Set(map.normalDay().map(({ item }) => item.request)).size, 1, "the normal day is one request");
assert.equal(new Set(normalSquares).size, normalSquares.length, "the normal day touches a square twice");
const oldNormal = map.mapAt(map.playOrders(Object.fromEntries(pack.rules.kinds.map(({ id }) => [id, pack.replacedRoute(pack.rules.kinds.find((kind) => kind.id === id).sample)])), map.normalDay(), map.normalSpacing), 999);
const oldDay = kit.runDay(pack, Object.fromEntries(pack.rules.kinds.map(({ id }) => [id, pack.replacedRoute(pack.rules.kinds.find((kind) => kind.id === id).sample)])), map.normalDay());
assert.ok([...oldNormal.values()].filter(({ state }) => state === "hidden").length >= oldDay.stake, "the normal day's map shows every square written up unsearched");
// A report written up as it stands, with wards missing: only the missing wards are stamped "no records".
const short = pack.content.tickets([{ concept: "exhausted", returning: false }], 1, () => 0)[0].items[0];
const stamped = map.cellsAfter(short, "merge");
assert.deepEqual(stamped.filter(({ state }) => state === "hidden").length, short.gap.length, "only the unsearched wards are stamped");
assert.deepEqual(stamped.filter(({ state }) => state === "verified").length, short.wards.length, "the cited wards stay cited");

// The note after a miss is about the item in front of you: it never names a ward or a tool that item doesn't have, and the
// pack's general concept notes name no ward at all.
const { missNoteOf } = require(path.join(root, "lib/missions/packs/archive-search.ts"));
const wardNames = ["North", "Mill", "Harbor", "Chapel", "Quarry", "South"];
const toolNames = ["map-scan viewer", "deed-index search", "private-rolls search", "property register search", "historic maps search"];
const everyItem = [...samples, ...map.council().map(({ item }) => item), ...map.normalDay().map(({ item }) => item)];
let notesChecked = 0;
for (const slice of everyItem) {
  const note = missNoteOf(slice);
  const mine = new Set([...slice.wards, ...slice.gap]);
  for (const ward of wardNames) assert.ok(mine.has(ward) || !new RegExp(`\\b${ward}\\b`).test(note), `${slice.kind} ${[...mine]}: the miss note names ${ward}`);
  for (const tool of toolNames) assert.ok(tool === (slice.tool ?? "").toLowerCase() || !note.toLowerCase().includes(tool), `${slice.kind}: the miss note names the ${tool}`);
  notesChecked += 1;
}
for (const [kind, { note }] of Object.entries(pack.content.conceptNotes)) for (const ward of wardNames)
  assert.ok(!new RegExp(`\\b${ward}\\b`).test(note), `concept note ${kind} names ${ward}`);

console.log(`Command map · the council's 24 slices fill its 24 cells · sound orders leave ${[...end.values()].filter(({ state }) => state === "gap").length} honest gaps and nothing hidden · the old coordinator hides ${[...old.values()].filter(({ state }) => state === "hidden").length} wards · map and pack agree on every wrong order · five orders give the sound rules, and ${optionsFail} wrong options each send a normal day wrong · every stage-1 group has one right answer per kind · ${clashes} squares dealt twice in ${daysDealt} random days · ${notesChecked} miss notes name only their own wards and tools.`);
