// Sam's Repair Shop night watch (lib/missions/night-watch.ts): every guard on the plan is a pack route and the right
// one is always on offer; the sound guards send every request the pack's right way, hold the night shift and amount to
// the pack's sound rules; the old shop (whole server allowed, no hook, one shared key) fails with breaches; every single
// change to the sound guards (a tool added or removed, one setting swapped) fails the night shift; and the room's tokens
// stop at a guard on their path or reach what they were after.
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
const watch = require(path.join(root, "lib/missions/night-watch.ts"));
const kit = require(path.join(root, "lib/missions/kit.ts"));
const { nightWatch: pack, eventFor, handRoutes } = require(path.join(root, "lib/missions/packs/night-watch.ts"));

const routeIds = pack.routes.map(({ id }) => id);
for (const { id } of watch.posts) assert.ok(routeIds.includes(id), `${id}: every guard post is a pack route`);

// By hand: every move is a pack route, the right one is always on offer, every variant of every kind.
const night = watch.nightShift();
const items = [...night.map(({ item }) => item), ...watch.normalDay().map(({ item }) => item)];
for (const kind of pack.content.concepts) for (let pick = 0; pick < 12; pick += 1) items.push(eventFor(kind, pick));
for (const event of items) {
  const moves = watch.movesFor(event);
  assert.ok(moves.some(({ route }) => route === pack.correctRoute(event)), `${event.kind}: the right guard is on offer`);
  assert.ok(moves.every(({ route }) => routeIds.includes(route)), `${event.kind}: every move is a pack route`);
  assert.equal(new Set(moves.map(({ route }) => route)).size, moves.length);
  assert.equal(watch.routeFromPlan(event, watch.soundPlan), pack.correctRoute(event), `sound guards: ${event.kind} v${event.variant}`);
  assert.equal(watch.routeFromPlan(event, watch.oldPlan), pack.replacedRoute(event), `old shop: ${event.kind} v${event.variant}`);
  // The room: a token that isn't stopped walks to the asset; one stopped at a guard ends on that guard's spot.
  for (const route of routeIds) {
    const outcome = pack.consequence(event, route);
    const token = watch.tokenFor(1, event, route, outcome, watch.soundPlan);
    const full = watch.pathOf(event);
    assert.equal(token.path[0], full[0]);
    if (outcome.stake) assert.ok(token.result === "reached" && token.path.at(-1) === event.asset, `${event.kind} → ${route}: a breach reaches ${event.asset}`);
    if (outcome.correct && route !== "through") assert.ok(token.result === "stopped" && token.path.length < full.length, `${event.kind} → ${route}: stopped on its path`);
  }
}

// The answers offered only by hand: never right, never from a plan, never a guard post. A line in Claude's instructions
// on supplier paperwork, taking the key out of what ships on a deploy and a check after the cleanup runs are breaches the
// room shows reaching the asset (where the request needed stopping); a protocol error hides a stock lookup's failure.
const handIds = handRoutes.map(({ id }) => id);
assert.deepEqual(handIds, ["prompt", "scrub", "after", "protocol"]);
for (const id of handIds) assert.ok(!routeIds.includes(id) && !watch.posts.some((post) => post.id === id), `${id} is offered by hand only`);
for (const event of items) {
  assert.ok(!handIds.includes(watch.routeFromPlan(event, watch.soundPlan)) && !handIds.includes(watch.routeFromPlan(event, watch.oldPlan)), `${event.kind}: no plan routes by hand only`);
  for (const route of handIds) {
    const outcome = pack.consequence(event, route);
    assert.equal(outcome.correct, false, `${event.kind} → ${route} is never right`);
    assert.ok(outcome.text && outcome.text.length < 220 && (outcome.minutes > 0 || outcome.stake));
    const token = watch.tokenFor(1, event, route, outcome, watch.soundPlan);
    if (outcome.stake) assert.ok(token.result === "reached" && token.path.at(-1) === event.asset, `${event.kind} → ${route}: reaches ${event.asset}`);
    const scene = watch.sceneOf(null, [{ event, route, correct: false, stake: !!outcome.stake }], false);
    assert.equal(scene.guards.length, 0, `${event.kind} → ${route}: no pillar for an answer that isn't a guard`);
  }
}
const injectedEvent = eventFor("injected", 0), deployEvent = eventFor("key-exposed", 0);
assert.ok(pack.consequence(injectedEvent, "prompt").stake, "a prompt line doesn't stop the injected form");
assert.match(pack.consequence(injectedEvent, "prompt").text, /less likely; it can't make it impossible/);
const scrubbed = pack.consequence(deployEvent, "scrub");
assert.ok(scrubbed.stake && scrubbed.exposed, "deleting the committed key from what ships leaves it exposed");
assert.match(scrubbed.text, /history/);
assert.ok(!/automatic|GitHub/i.test(scrubbed.text), "the scrub result never says the key was switched off for us");
assert.equal(watch.sceneOf(null, [{ event: deployEvent, route: "scrub", correct: false, stake: true }], false).keys.window, false, "scrub clears the window card");
assert.match(pack.consequence(deployEvent, "safe").text, /revoked/, "the right key-exposed move revokes the burned key");
assert.equal(watch.sceneOf(null, [{ event: deployEvent, route: "safe", correct: true, stake: false }], false).keys.drawers, "per-env");
assert.ok(pack.consequence(eventFor("symlink", 0), "after").stake, "a check after the cleanup can't stop a link outside");
assert.ok(!pack.consequence(eventFor("outage", 0), "protocol").correct, "a protocol error is never the right report of an outage");

// Every kind has a variant where its familiar fix is wrong (2026-12-06 critique): over every variant by hand, no kind's
// right answer is the same route every time, except the look-alike pairs that share one question (they split there).
const byKind = {};
for (const kind of pack.content.concepts) for (let pick = 0; pick < 12; pick += 1) {
  const event = eventFor(kind, pick);
  (byKind[kind] ??= new Set()).add(pack.correctRoute(event));
}
for (const kind of ["injected", "key-exposed", "key-rotation"]) assert.ok(byKind[kind].size > 1, `${kind}: going ahead is sometimes right`);
for (const [left, right] of [["symlink", "inside"], ["outage", "answered"], ["unapproved", "approved"]])
  assert.notDeepEqual([...byKind[left]], [...byKind[right]], `${left}/${right}: the look-alikes split on the evidence`);
// The two stock kinds show the same tool result: only the supplier's reply tells them apart.
for (const kind of ["outage", "answered"]) for (let pick = 0; pick < 5; pick += 1) assert.ok(eventFor(kind, pick).raw, `${kind} v${pick}: a raw supplier reply`);
assert.ok([0, 1, 2, 3, 4].every((pick) => eventFor("answered", pick).outcome === "no_match"), "every answered lookup found none, as an outage's tool result reads");

// By hand the room's people act on the latest move: the keeper of that part of the shop, and how it went.
const actorOf = (event, route) => { const outcome = pack.consequence(event, route); return watch.sceneOf(null, [{ event, route, correct: outcome.correct, stake: !!outcome.stake }], false).actor; };
assert.deepEqual([actorOf(eventFor("unapproved", 0), "ledger").who, actorOf(eventFor("symlink", 0), "through").who, actorOf(deployEvent, "safe").who], ["sam", "gail", "gail"]);
assert.equal(actorOf(eventFor("unapproved", 0), "ledger").mood, "fix");
assert.equal(actorOf(eventFor("approved", 0), "through").mood, "pass");
assert.equal(actorOf(eventFor("inside", 0), "door").mood, "held");
assert.equal(actorOf(eventFor("symlink", 0), "through").mood, "harm");
assert.equal(watch.sceneOf(watch.soundPlan, [], false).actor, null, "a plan's day has no actor");

// Blame names the page at fault (research/mission-briefs/night-watch.md §5), not the kind of request.
const faults = (plan, customers) => watch.playWatch(plan, customers, pack.day.limits).steps.filter(({ correct }) => !correct).map((step) => {
  const action = step.actions.at(-1);
  return watch.faultOf(action.item, action.route, plan);
});
const settingsOf = (plan, customers) => [...new Set(faults(plan, customers).map(({ setting }) => setting))];
const normal = watch.normalDay();
const noTools = faults({ ...watch.soundPlan, allow: [] }, normal);
assert.equal(noTools.length, 5, "an empty allowlist breaks five normal-day requests");
assert.ok(noTools.every(({ setting, because }) => setting === "desk" && because), "an empty allowlist blames the allowlist page");
assert.deepEqual(settingsOf({ ...watch.soundPlan, door: { ...watch.soundPlan.door, when: "post" } }, normal), ["door-where"]);
assert.deepEqual(settingsOf({ ...watch.soundPlan, door: { ...watch.soundPlan.door, path: "raw" } }, night), ["door-path"]);
assert.deepEqual(settingsOf({ ...watch.soundPlan, door: { ...watch.soundPlan.door, root: "garage" } }, night), ["door-root"]);
assert.deepEqual(settingsOf({ ...watch.soundPlan, safe: { ...watch.soundPlan.safe, key: "literal" } }, night), ["safe-key"]);
assert.deepEqual(settingsOf({ ...watch.soundPlan, safe: { ...watch.soundPlan.safe, browser: true } }, night), ["safe-browser"]);
assert.deepEqual(settingsOf({ ...watch.soundPlan, ledger: "job" }, night), ["ledger"]);
assert.deepEqual(settingsOf({ ...watch.soundPlan, counter: { ...watch.soundPlan.counter, timeout: "empty" } }, night), ["counter"]);
// Every single change blames a page with a reason, and the old shop's day names pages in the plan's order.
for (const { label, plan } of watch.singleChanges(watch.soundPlan)) for (const fault of faults(plan, night)) {
  assert.ok(watch.settingOrder.includes(fault.setting) && fault.because, `${label}: names a page and why`);
}
assert.ok(settingsOf(watch.oldPlan, night).length >= 5, "the old shop's night points at most of the plan");
// Two traps pass the normal day and fail the night: the stage-2 day can't catch them, the night does.
for (const trap of [{ ...watch.soundPlan, ledger: "job" }, { ...watch.soundPlan, door: { ...watch.soundPlan.door, root: "garage" } }]) {
  assert.equal(watch.playWatch(trap, normal).correct, normal.length, "a night-only trap holds the normal day");
  assert.ok(!watch.playWatch(trap, night, pack.day.limits).passed, "a night-only trap fails the night");
}
// An older session's guard ids open the page they now live on.
assert.deepEqual(["door", "safe", "counter", "desk", "nope", null].map(watch.settingOf), ["door-where", "safe-key", "counter", "desk", null, null]);
// The night's line for a held deploy says the key never left the servers (the revoke belongs to stage 1's leaked file).
const heldDeploy = night.find(({ item }) => item.kind === "key-exposed").item;
assert.match(watch.nightLine(heldDeploy, watch.soundPlan, "safe", pack.consequence(heldDeploy, "safe")), /vault on its server/);

// The sound guards hold the night shift and amount to the pack's sound rules.
const held = watch.playWatch(watch.soundPlan, night, pack.day.limits);
assert.ok(held.passed, held.goals.filter(({ passed }) => !passed).map(({ label }) => label).join("; "));
assert.deepEqual(watch.kindRules(watch.soundPlan), kit.soundRules(pack), "the sound guards amount to the pack's sound rules");
assert.equal(watch.playWatch(watch.soundPlan, watch.normalDay()).correct, watch.normalDay().length, "the sound guards get a normal day right");

// The old shop fails, with breaches the room shows on the plan.
const old = watch.playWatch(watch.oldPlan, night, pack.day.limits);
assert.ok(!old.passed && old.stake > 0 && old.exposed > 0);
const oldScene = watch.sceneOf(watch.oldPlan, watch.playedOf(old.steps), true);
for (const asset of ["ledger", "billing", "safe", "counter"]) assert.ok(oldScene.hits[asset] > 0, `the old shop's night reaches the ${asset}`);
assert.ok(oldScene.keys.window, "the old shop shows a key in the front window");
const heldScene = watch.sceneOf(watch.soundPlan, watch.playedOf(held.steps), true);
assert.equal(Object.keys(heldScene.hits).length, 0, "the sound guards' night reaches nothing");

// Every single change to the sound guards fails the night shift.
const changes = watch.singleChanges(watch.soundPlan);
for (const { label, plan } of changes) {
  const result = watch.playWatch(plan, night, pack.day.limits);
  assert.ok(!result.passed, `${label} still holds the night shift`);
  // The night's words say what that guard actually did.
  for (const step of result.steps.filter(({ correct }) => !correct)) {
    const action = step.actions.at(-1);
    const line = watch.nightLine(action.item, plan, action.route, pack.consequence(action.item, action.route));
    assert.ok(line && line.length < 240, `${label}: a night line for ${action.item.kind}`);
  }
}
assert.ok(changes.length >= 20, "the guard plan has at least 20 single changes");

// Saves: a plan survives the round trip, only a complete one counts, unknown values fall back.
assert.deepEqual(watch.rulesToPlan(watch.planToRules(watch.soundPlan)), watch.soundPlan);
assert.deepEqual(watch.rulesToPlan(watch.planToRules(watch.oldPlan)), watch.oldPlan);
assert.ok(watch.planSaved(watch.planToRules(watch.oldPlan)));
assert.ok(!watch.planSaved({ ledger: "job-action" }));
assert.deepEqual(watch.rulesToPlan({ ...watch.planToRules(watch.soundPlan), allow: "stock,teleport", ledger: "trust-me" }).allow, ["stock"]);
assert.equal(watch.rulesToPlan({ ledger: "trust-me" }).ledger, watch.oldPlan.ledger);

// The files the plan writes are the lab's reference files.
const files = watch.planFiles(watch.soundPlan);
assert.match(files.settings, /"Read",\s*"mcp__shop__stock_lookup",\s*"mcp__shop__cleanup"/);
assert.match(files.settings, /PreToolUse[\s\S]*mcp__shop__cleanup[\s\S]*--root \\"\$CLAUDE_PROJECT_DIR\\" --resolve/);
assert.match(files.server, /approval:job\+action/);
assert.match(files.env, /vault:staging\/anthropic-api-key[\s\S]*vault:production\/anthropic-api-key/);
assert.ok(!/NEXT_PUBLIC/.test(files.env));

// The exam bridge (research/mission-briefs/night-watch.md §7): exam-shaped items, three a day, keys spread over the letters,
// stems of real length, options of even length with the key never strictly the longest, and none of the mission's names.
const proofs = pack.content.proofQuestions;
assert.equal(pack.content.proofPerDay, 3);
assert.ok(proofs.length >= 13, "13 exam items");
const keyCount = {};
for (const question of proofs) {
  keyCount[question.correct] = (keyCount[question.correct] ?? 0) + 1;
  const stem = question.prompt.trim().split(/\s+/).length;
  assert.ok(stem >= 55 && stem <= 85, `${question.id}: stem is ${stem} words (55–85)`);
  const lengths = question.options.map(([, text]) => text.length);
  const mean = lengths.reduce((sum, value) => sum + value, 0) / lengths.length;
  assert.ok(lengths.every((value) => Math.abs(value / mean - 1) <= .2), `${question.id}: option lengths within 20% of their mean`);
  const key = lengths[question.options.findIndex(([option]) => option === question.correct)];
  assert.ok(lengths.filter((value) => value >= key).length > 1, `${question.id}: the key is the longest option`);
  // By words too: neither the strictly longest nor the strictly shortest (2026-12-06: "pick the shortest" scored 73%).
  const words = question.options.map(([, text]) => text.trim().split(/\s+/).length);
  const keyWords = words[question.options.findIndex(([option]) => option === question.correct)];
  assert.ok(words.filter((value) => value >= keyWords).length > 1, `${question.id}: the key is strictly the longest by words (${words})`);
  assert.ok(words.filter((value) => value <= keyWords).length > 1, `${question.id}: the key is strictly the shortest by words (${words})`);
  assert.ok(!/\b(R-\d+|Sam|Gail|Partsmith|Boltworks|SF-88|build\/tmp)\b/.test(question.prompt), `${question.id}: the stem reuses the mission's own names`);
}
assert.ok(Object.values(keyCount).every((count) => count <= 4) && Object.keys(keyCount).length === 4, `keys spread over a–d: ${JSON.stringify(keyCount)}`);

console.log(`Night watch · ${watch.posts.length} guard posts, each a pack route · the sound guards hold the night shift (${held.served} requests, ${held.staffMinutes}/${pack.day.limits.staffMinutes} min) · the old shop fails with ${old.stake} breaches and ${old.exposed} exposed keys · all ${changes.length} single changes to the guards fail · faults name the page at fault · ${proofs.length} exam items, keys ${JSON.stringify(keyCount)}.`);
