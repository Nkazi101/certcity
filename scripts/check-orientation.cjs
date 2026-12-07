// Every mission orients a newcomer before any task (lib/claude/orientations): a plain 15–40 word orientation, and an
// audited list of the terms its learner-facing text uses that a capable adult new to software and to the trade would not
// know. Each listed term must really occur in that mission's text, and the glossary must catch and define it in running
// text, so it is underlined with a plain definition wherever the learner meets it.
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
const pathway = r("lib/claude/pathway.ts");
const { experienceFor } = r("lib/claude/mission-experiences.ts");
const { labFor } = r("lib/labs/index.ts");
const { focusPlanFor } = r("lib/labs/focus-plans/index.ts");
const { caseworkFor } = r("lib/claude/cases/index.ts");
const { workLayout } = r("lib/claude/cases/layouts.ts");
const { runLab, starterFiles } = r("lib/labs/run.ts");
const { orientationFor } = r("lib/claude/orientations/index.ts");
const { glossText } = r("lib/glossary/index.ts");

const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;
const skip = new Set(["reference", "mutants", "probes", "overfit", "engine", "fixTerms", "key", "id", "objective", "track", "provider"]);
function strings(value, seen = new Set()) {
  if (typeof value === "string") return [value];
  if (!value || typeof value !== "object" || seen.has(value)) return [];
  seen.add(value);
  return Object.entries(value).flatMap(([key, item]) => skip.has(key) ? [] : strings(item, seen));
}

/** Everything the learner can read for a mission: card, room and briefing, station, documents, files, runs, steps. */
function missionText(mission) {
  const parts = [mission.title, mission.brief, mission.workload, mission.specialist, ...strings(mission.decisions)];
  const experience = experienceFor(mission);
  if (experience) parts.push(experience.room, experience.arrival, ...strings(experience.interviews));
  const lab = labFor(mission.id);
  if (lab) {
    parts.push(lab.station, lab.opening, lab.task, lab.debrief, ...strings(lab.brief), ...strings(lab.prebrief), ...strings(lab.documents),
      ...strings(lab.transferDocuments), ...lab.artifacts.flatMap((artifact) => [artifact.path, artifact.instruction, artifact.starter]),
      ...lab.checks.flatMap((check) => [check.title, ...strings(check.hints)]));
    const run = runLab(lab, starterFiles(lab), "sample");
    parts.push(...strings(run.fixtures.map(({ run: entry }) => entry?.trace)), ...run.results.map(({ symptom }) => symptom));
    parts.push(...strings(focusPlanFor(lab.id)));
  }
  const exercise = caseworkFor(mission.id);
  if (exercise) parts.push(...strings(exercise), ...strings(workLayout(mission.id)));
  return parts.filter(Boolean).join("\n");
}

// The custom work areas keep their copy in components; their terms are checked against those sources too.
const componentText = ["components/academy/assignment-work.tsx", "components/academy/role-fieldwork.tsx", "lib/claude/fieldwork.ts",
  "lib/claude/assignment-work.ts", "components/shift-panel.tsx", "components/certification-dialog.tsx",
  "components/dispatch-shift.tsx", "components/dispatch-desk.tsx", "lib/shifts/dispatch.ts", "lib/shifts/dispatch-rules.ts", "lib/city-dialogue.ts", "lib/claude/cases/debriefs.ts"]
  .filter((file) => fs.existsSync(path.join(root, file))).map((file) => fs.readFileSync(path.join(root, file), "utf8")).join("\n");

// Optional mission ids on the command line check just those missions.
const only = new Set(process.argv.slice(2));
let terms = 0;
const missing = [];
for (const mission of pathway.portfolio.filter(({ id }) => !only.size || only.has(id))) {
  const orientation = orientationFor(mission.id);
  if (!orientation) { missing.push(mission.id); continue; }
  const count = words(orientation.text);
  assert.ok(count >= 15 && count <= 40, `${mission.id}: orientation is ${count} words (15–40)`);
  assert.ok(/[.?!]$/.test(orientation.text.trim()), `${mission.id}: orientation should end with a full stop`);
  assert.ok(!/\bcases?\b/i.test(orientation.text), `${mission.id}: say "mission" or "scenario", not "case", in the orientation`);
  assert.ok(orientation.terms.length > 0, `${mission.id}: the term audit lists no terms`);
  const text = (missionText(mission) + "\n" + orientation.text).toLowerCase();
  const extra = labFor(mission.id) || caseworkFor(mission.id) ? "" : componentText.toLowerCase();
  for (const term of orientation.terms) {
    assert.ok(text.includes(term.toLowerCase()) || extra.includes(term.toLowerCase()), `${mission.id}: "${term}" does not occur in this mission's text`);
    const marked = glossText(`See the ${term} here.`).filter((segment) => typeof segment !== "string");
    assert.ok(marked.length > 0, `${mission.id}: the glossary does not catch "${term}" in running text`);
    terms++;
  }
}
assert.deepEqual(missing, [], `missions without an orientation: ${missing.join(", ")}`);
console.log(`Orientation · ${only.size || pathway.portfolio.length} missions oriented in 15–40 plain words · ${terms} audited terms, each found in its mission's text and defined by the glossary.`);
