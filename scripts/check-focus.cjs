// Focused benches (lib/labs/focus.ts): every lab plan must walk honestly from the deployed starter to a full pass.
// Each step opens on a failure of its own checks, that failure points inside the part the learner can edit, fixing that
// part (with the reference's value) leaves every earlier step holding, and the end state passes the sample and every
// transfer scenario. Reading before the first edit and the size of what the learner edits stay small.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

require.extensions[".ts"] = (module, file) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  module._compile(outputText, file);
};

const { labMissions } = require("../lib/labs/index.ts");
const { focusPlanFor } = require("../lib/labs/focus-plans/index.ts");
const { runLab, starterFiles, transferVariants } = require("../lib/labs/run.ts");
const focus = require("../lib/labs/focus.ts");
const { orientationFor } = require("../lib/claude/orientations/index.ts");

// Everything on a step's first screen: orientation, step title and problem, the one evidence event, open facts, instruction.
const MAX_WORDS = 180;
const MAX_PROBLEM = 25;
const MAX_LINES = 40;
const only = process.argv[2];
const rows = [];

const overlap = (left, right) => left.artifact === right.artifact
  && (left.pointer === undefined || right.pointer === undefined || left.pointer === right.pointer
    || left.pointer.startsWith(right.pointer + "/") || right.pointer.startsWith(left.pointer + "/"));
function sharesPlace(plan, index) {
  return plan.steps.slice(0, index).some((earlier) => earlier.slices.some((slice) => plan.steps[index].slices.some((own) => overlap(slice, own))));
}

/** On the deployed starter, every step has a failing check of its own, and each failure points inside its slices or context. */
function starterOpens(lab, plan) {
  const run = runLab(lab, starterFiles(lab), "sample");
  assert.ok(!run.parseError, `${lab.id}: the starter does not parse`);
  for (const [index, step] of plan.steps.entries()) {
    const ids = new Set(focus.stepChecks(lab, step).map(({ id }) => id));
    const failing = run.results.filter(({ check, passed }) => ids.has(check) && !passed);
    assert.ok(failing.length, `${lab.id} step ${index + 1} (${step.objective}): no check of this step fails on the starter`);
    for (const result of failing) {
      if (result.source) assert.ok(focus.inSlices(result.source, [...step.slices, ...(step.context ?? [])]),
        `${lab.id} step ${index + 1} check ${result.check} points at ${result.source.artifact}${result.source.pointer ?? ""} on the starter, outside the step's slices`);
    }
  }
}

function walk(lab, plan, files, set, variant, reference, label, seen = new Map()) {
  for (const [index, step] of plan.steps.entries()) {
    const run = runLab(lab, files, set, variant);
    if (!seen.has(index) && focus.currentStep(lab, plan, run) === index) seen.set(index, focus.stepEvidence(run.fixtures[0]?.run?.trace ?? [], step, run.results, focus.stepChecks(lab, step).map(({ id }) => id)));
    assert.ok(!run.parseError, `${label}: files do not parse before step ${index + 1}: ${run.parseError?.error}`);
    const current = focus.currentStep(lab, plan, run);
    // On a new scenario the learner's work may already hold. On the sample, a step that shares a file with an earlier one
    // can be fixed by copying that whole file, so it is checked against the untouched starter instead (see starterOpens).
    if (current > index && (set === "transfer" || sharesPlace(plan, index))) continue;
    assert.equal(current, index, `${label}: step ${index + 1} (${step.objective}) should be the first failing step, got ${current + 1}`);
    for (const slice of step.slices) {
      assert.notEqual(focus.sliceText(files, slice), null, `${label}: step ${index + 1} slice ${slice.artifact}${slice.pointer ?? ""} missing from the files`);
      assert.notEqual(focus.sliceText(reference, slice), null, `${label}: step ${index + 1} slice ${slice.artifact}${slice.pointer ?? ""} missing from the reference`);
    }
    const ids = new Set(focus.stepChecks(lab, step).map(({ id }) => id));
    for (const result of run.results.filter(({ check, passed }) => ids.has(check) && !passed)) {
      if (result.source) assert.ok(focus.inSlices(result.source, [...step.slices, ...(step.context ?? [])]),
        `${label}: step ${index + 1} check ${result.check} points at ${result.source.artifact}${result.source.pointer ?? ""}, outside the step's slices`);
    }
    files = step.slices.reduce((next, slice) => focus.copySlice(next, reference, slice), files);
    const after = runLab(lab, files, set, variant);
    for (const earlier of plan.steps.slice(0, index + 1)) {
      assert.ok(focus.stepPassed(lab, earlier, after), `${label}: after fixing step ${index + 1}, step ${plan.steps.indexOf(earlier) + 1} (${earlier.objective}) fails: ${after.results.filter(({ passed }) => !passed).map(({ check, symptom }) => `${check}: ${symptom}`).join(" | ")}`);
    }
  }
  const end = runLab(lab, files, set, variant);
  assert.ok(end.passed, `${label}: every step fixed but the run still fails: ${end.results.filter(({ passed }) => !passed).map(({ check }) => check).join(", ")}`);
  return files;
}

let checked = 0;
for (const lab of Object.values(labMissions)) {
  if (only && lab.id !== only) continue;
  const plan = focusPlanFor(lab.id);
  assert.ok(plan, `${lab.id}: no focus plan`);
  assert.ok(plan.steps.length > 0, `${lab.id}: the focus plan has no steps`);
  const objectives = plan.steps.map(({ objective }) => objective);
  assert.deepEqual([...objectives].sort(), [...lab.objectives].sort(), `${lab.id}: steps must cover each lab objective once`);
  const covered = plan.steps.flatMap((step) => focus.stepChecks(lab, step).map(({ id }) => id));
  assert.equal(new Set(covered).size, covered.length, `${lab.id}: a check belongs to two steps`);
  assert.deepEqual([...covered].sort(), lab.checks.map(({ id }) => id).sort(), `${lab.id}: every check must belong to a step`);
  for (const step of plan.steps) {
    assert.ok(step.title.trim() && step.instruction.trim(), `${lab.id} ${step.objective}: title and instruction are required`);
    assert.ok(step.problem && step.problem.trim(), `${lab.id} ${step.objective}: a plain problem sentence is required`);
    if (step.evidence) assert.ok((runLab(lab, starterFiles(lab), "sample").fixtures[0]?.run?.trace ?? []).some(({ label, detail }) => `${label} ${detail ?? ""}`.toLowerCase().includes(step.evidence.toLowerCase())),
      `${lab.id} ${step.objective}: evidence phrase "${step.evidence}" matches no event of the starter run`);
    assert.ok(focus.wordCount(step.problem) <= MAX_PROBLEM, `${lab.id} ${step.objective}: problem is ${focus.wordCount(step.problem)} words (max ${MAX_PROBLEM})`);
    for (const index of [...step.facts, ...(step.more ?? [])]) assert.ok(lab.documents[index], `${lab.id} ${step.objective}: fact ${index} is not a document`);
    assert.ok(!(step.more ?? []).some((index) => step.facts.includes(index)), `${lab.id} ${step.objective}: a document is both open and in more`);
    // On every new scenario, each fact maps to a document of that scenario by id or position.
    for (const [variant, documents] of Object.entries(lab.transferDocuments ?? {})) {
      const shown = focus.stepFacts(step, lab.documents, documents);
      assert.equal(shown.open.length, step.facts.length, `${lab.id} ${step.objective}: a fact has no counterpart on ${variant}`);
      for (const [position, index] of step.facts.entries()) {
        const sample = lab.documents[index];
        const mapped = shown.open[position];
        assert.ok(mapped.id === sample.id || !documents.some(({ id }) => id === sample.id), `${lab.id} ${step.objective}: fact ${index} maps to the wrong document on ${variant}`);
      }
    }
    for (const slice of step.slices) assert.ok(lab.artifacts.some(({ id }) => id === slice.artifact), `${lab.id} ${step.objective}: no artifact ${slice.artifact}`);
  }

  starterOpens(lab, plan);
  const evidence = new Map();
  const sample = walk(lab, plan, starterFiles(lab), "sample", undefined, lab.reference.sample, `${lab.id} sample`, evidence);
  const starterRun = runLab(lab, starterFiles(lab), "sample");
  const starterTrace = starterRun.fixtures[0]?.run?.trace ?? [];
  const starterEvidence = (step) => focus.stepEvidence(starterTrace, step, starterRun.results, focus.stepChecks(lab, step).map(({ id }) => id));
  const orientation = orientationFor(lab.id);
  assert.ok(orientation, `${lab.id}: no orientation (lib/claude/orientations)`);
  for (const variant of transferVariants(lab)) {
    const start = focus.transferFiles(lab, plan, sample, variant);
    const done = walk(lab, plan, start, "transfer", variant, lab.reference.transfer[variant], `${lab.id} transfer ${variant}`);
    if (lab.transferMode === "rerun") assert.ok(runLab(lab, done, "sample").passed, `${lab.id}: rerun fixes for ${variant} broke the sample`);
  }

  const words = plan.steps.map((step, index) => focus.stepReading(lab, step, orientation.text, evidence.get(index) ?? starterEvidence(step)));
  for (const [index, step] of plan.steps.entries()) assert.ok(evidence.get(index) ?? starterEvidence(step), `${lab.id} step ${index + 1} (${step.objective}): no failing event to show as evidence`);
  const lines = plan.steps.map((step) => step.slices.reduce((total, slice) => total + (focus.sliceText(starterFiles(lab), slice) ?? "").split("\n").length, 0));
  for (const [index, count] of words.entries()) assert.ok(count <= MAX_WORDS, `${lab.id} step ${index + 1}: ${count} words before the first edit (max ${MAX_WORDS})`);
  for (const [index, count] of lines.entries()) assert.ok(count <= MAX_LINES, `${lab.id} step ${index + 1}: ${count} lines to edit (max ${MAX_LINES})`);
  rows.push({ lab: lab.id, steps: plan.steps.length, "max words": Math.max(...words), "max lines": Math.max(...lines) });
  checked++;
}
if (process.env.FOCUS_TABLE) console.table(rows);
console.log(`${checked} focused labs · ${rows.reduce((total, row) => total + row.steps, 0)} steps · max ${Math.max(...rows.map((row) => row["max words"]))} words and ${Math.max(...rows.map((row) => row["max lines"]))} lines before the first edit · every step opens on its own failure and walks to a pass on the sample and every new scenario.`);
