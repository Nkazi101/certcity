// Focused benches: a lab played one exam objective at a time, over the lab's real files.
// The learner sees the run already failing, only the checks of the current step, the facts that step needs, and only the
// part of a file that step is about (a JSON pointer slice, or the whole file when it is short). Their edits are spliced
// back into the real files, so drafts, the saved outcome, the transfer scenario and city credit are the full lab's.
// Plans live in lib/labs/focus-plans; scripts/check-focus.cjs proves each plan walks from the starter to a pass.
import { compactJson } from "./format";
import { parseJson } from "./engines/parse";
import { lineOf, parseLocatedJson } from "./engines/located-json";
import type { AnyLabMission, Check, CheckResult, LabDocument, LabFiles, LabRun, TraceEvent, TraceSource } from "./types";

/** Where a step is edited: a whole file, or one JSON value inside it (RFC 6901 pointer, e.g. "/messages/2"). */
export type FocusSlice = { artifact: string; pointer?: string };

export type FocusStep = {
  objective: string;
  /** The step's goal in a few words, e.g. "Send the lookup's result back". */
  title: string;
  /** What to edit. Every check of this step that fails at the step's start points inside these (or inside context). */
  slices: readonly FocusSlice[];
  /** Read-only parts a failure may point at, such as the assistant turn a 400 names while the fix goes in the next message. */
  context?: readonly FocusSlice[];
  /** Indices into the lab's documents, shown open. On a new scenario each maps to the document with the same id, else the
   *  same position; documents only the new scenario has are shown too. */
  facts: readonly number[];
  /** Longer documents the step may need, one tap away (collapsed); not counted as reading before the first edit. */
  more?: readonly number[];
  /** One line under the editor: what this part of the file is. Never the answer. */
  instruction: string;
  /** What goes wrong for the people involved, in plain words (at most 25), shown first. Never the answer. */
  problem: string;
  /** A phrase from the run event to show as this step's evidence, when the automatic pick (see stepEvidence) is not the one. */
  evidence?: string;
  /** Checks graded in this step. Defaults to every check of the objective. */
  checks?: readonly string[];
};

export type FocusPlan = {
  /** One step per exam objective. The mission's orientation (lib/claude/orientations) heads every step. */
  steps: readonly FocusStep[];
};

// --- JSON pointers ------------------------------------------------------------------------------------------------------
const segments = (pointer: string) => pointer === "" ? [] : pointer.slice(1).split("/").map((part) => part.replace(/~1/g, "/").replace(/~0/g, "~"));

export function valueAt(value: unknown, pointer: string): { found: boolean; value?: unknown } {
  let current = value;
  for (const key of segments(pointer)) {
    if (current === null || typeof current !== "object" || !Object.hasOwn(current as object, key)) return { found: false };
    current = (current as Record<string, unknown>)[key];
  }
  return { found: true, value: current };
}

export function setAt(value: unknown, pointer: string, next: unknown): unknown {
  const [head, ...rest] = segments(pointer);
  if (head === undefined) return next;
  const child = rest.length ? "/" + rest.map((part) => part.replace(/~/g, "~0").replace(/\//g, "~1")).join("/") : "";
  if (Array.isArray(value)) {
    const copy = [...value];
    copy[Number(head)] = setAt(copy[Number(head)], child, next);
    return copy;
  }
  const object = value !== null && typeof value === "object" ? value as Record<string, unknown> : {};
  return { ...object, [head]: setAt(object[head], child, next) };
}

const related = (left: string, right: string) => left === right || left === "" || right === "" || left.startsWith(right + "/") || right.startsWith(left + "/");

// --- slices -------------------------------------------------------------------------------------------------------------
function flat(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(flat).join(", ")}]`;
  const entries = Object.entries(value as Record<string, unknown>);
  return entries.length ? `{ ${entries.map(([key, item]) => `${JSON.stringify(key)}: ${flat(item)}`).join(", ")} }` : "{}";
}

/**
 * How a slice reads in the editor: the top two levels open, one field per line, so the parts a step changes are easy to
 * find; anything short or deeper (a tool's input_schema, a message block) stays on one line instead of a dozen.
 */
export function focusJson(value: unknown, depth = 0, indent = ""): string {
  const line = flat(value);
  if (value === null || typeof value !== "object" || line.length <= 64 || (depth >= 2 && line.length <= 160)) return line;
  const inner = indent + "  ";
  if (Array.isArray(value)) return `[\n${value.map((item) => inner + focusJson(item, depth + 1, inner)).join(",\n")}\n${indent}]`;
  return `{\n${Object.entries(value as Record<string, unknown>).map(([key, item]) => `${inner}${JSON.stringify(key)}: ${focusJson(item, depth + 1, inner)}`).join(",\n")}\n${indent}}`;
}

/** The text the learner edits for a slice. Null when the file is not valid JSON or the value is missing. */
export function sliceText(files: LabFiles, slice: FocusSlice): string | null {
  const file = files[slice.artifact] ?? "";
  if (slice.pointer === undefined) return file;
  const parsed = parseJson(file, slice.artifact);
  if (parsed.error !== undefined) return null;
  const found = valueAt(parsed.value, slice.pointer);
  return found.found ? focusJson(found.value) : null;
}

/** Puts an edited slice back into the real file. Returns an error the learner can act on when the slice is not JSON. */
export function splice(files: LabFiles, slice: FocusSlice, text: string, label: string): { files: LabFiles; error?: undefined } | { files?: undefined; error: string } {
  if (slice.pointer === undefined) return { files: { ...files, [slice.artifact]: text } };
  const part = parseJson(text, label);
  if (part.error !== undefined) return { error: part.error };
  const whole = parseJson(files[slice.artifact], slice.artifact);
  if (whole.error !== undefined) return { error: whole.error };
  return { files: { ...files, [slice.artifact]: compactJson(setAt(whole.value, slice.pointer, part.value)) } };
}

/** Copies a slice's value from one file set into another (used to carry work into the transfer and by the checks script). */
export function copySlice(target: LabFiles, source: LabFiles, slice: FocusSlice): LabFiles {
  const text = sliceText(source, slice);
  if (text === null) return target;
  return splice(target, slice, text, slice.artifact).files ?? target;
}

export function sliceLabel(lab: AnyLabMission, slice: FocusSlice) {
  const path = lab.artifacts.find(({ id }) => id === slice.artifact)?.path ?? slice.artifact;
  return slice.pointer ? `${path} · ${slice.pointer.slice(1).replace(/\//g, " › ")}` : path;
}

export function inSlices(source: TraceSource | undefined, slices: readonly FocusSlice[]) {
  if (!source) return false;
  return slices.some((slice) => slice.artifact === source.artifact
    && (slice.pointer === undefined || source.pointer === undefined || related(source.pointer, slice.pointer)));
}

/** Line inside the slice's editor text for a trace source, for "jump to line". */
export function lineInSlice(files: LabFiles, slice: FocusSlice, source: TraceSource): number | undefined {
  if (source.artifact !== slice.artifact) return undefined;
  if (slice.pointer === undefined) return source.line;
  if (source.pointer === undefined || !source.pointer.startsWith(slice.pointer)) return 1;
  const text = sliceText(files, slice);
  const located = text === null ? null : parseLocatedJson(text, slice.artifact).value;
  return lineOf(located, source.pointer.slice(slice.pointer.length)) ?? 1;
}

// --- steps --------------------------------------------------------------------------------------------------------------
export function stepChecks(lab: AnyLabMission, step: FocusStep): readonly Check[] {
  return step.checks ? lab.checks.filter(({ id }) => step.checks!.includes(id)) : lab.checks.filter(({ objective }) => objective === step.objective);
}

/** Holds unless a check of this step failed. Checks that did not apply count as holding. */
export function stepPassed(lab: AnyLabMission, step: FocusStep, run: LabRun) {
  return !run.parseError && stepChecks(lab, step).every(({ id }) => run.checks[id] !== false);
}

/** The first step with a failing check (an earlier step comes back if a later edit broke it). steps.length when all hold. */
export function currentStep(lab: AnyLabMission, plan: FocusPlan, run: LabRun) {
  if (run.parseError) return 0;
  const index = plan.steps.findIndex((step) => !stepPassed(lab, step, run));
  return index < 0 ? plan.steps.length : index;
}

/** A sample document's counterpart in the scenario's documents: the same id, else the same position. */
function counterpart(sample: readonly LabDocument[], documents: readonly LabDocument[], index: number): LabDocument | undefined {
  if (documents === sample) return sample[index];
  return documents.find(({ id }) => id === sample[index]?.id) ?? documents[index];
}

/** What a step shows: its facts (open), its longer documents (collapsed), and anything only this scenario has. */
export function stepFacts(step: FocusStep, sample: readonly LabDocument[], documents: readonly LabDocument[]) {
  const pick = (indices: readonly number[] = []) => indices.flatMap((index) => counterpart(sample, documents, index) ?? []);
  const mapped = new Set(sample.map((_, index) => counterpart(sample, documents, index)));
  return { open: pick(step.facts), more: pick(step.more), added: documents === sample ? [] : documents.filter((entry) => !mapped.has(entry)) };
}

/** The trace a step shows: everything about its slices, plus events that belong to no file (the API, the visitor). */
export function stepTrace(trace: readonly TraceEvent[], step: FocusStep) {
  const places = [...step.slices, ...(step.context ?? [])];
  return trace.filter((event) => !event.source || inSlices(event.source, places));
}

/**
 * The one event a step shows as its evidence: the first failure that points at what the step edits, else the first
 * failure or warning in the step's trace. The full trace stays one tap away.
 */
export function stepEvidence(trace: readonly TraceEvent[], step: FocusStep, results: readonly CheckResult[] = [], checks: readonly string[] = []): TraceEvent | undefined {
  // An authored pick wins: the event whose label (or detail) contains the step's evidence phrase.
  if (step.evidence) {
    const phrase = step.evidence.toLowerCase();
    const picked = trace.find(({ label, detail }) => label.toLowerCase().includes(phrase) || (detail ?? "").toLowerCase().includes(phrase));
    if (picked) return picked;
  }
  const shown = stepTrace(trace, step);
  // Next, the failure at the exact place one of this step's failing checks points to.
  const places = results.filter(({ check, passed }) => !passed && checks.includes(check)).flatMap(({ source }) => source ? [source] : []);
  const same = (left: TraceSource, right: TraceSource) => left.artifact === right.artifact
    && (left.pointer !== undefined && right.pointer !== undefined ? left.pointer === right.pointer : left.line !== undefined && left.line === right.line);
  const atCheck = shown.find(({ tone, source }) => (tone === "bad" || tone === "warn") && source && places.some((place) => same(source, place)));
  return atCheck ?? shown.find(({ tone, source }) => tone === "bad" && inSlices(source, step.slices))
    ?? shown.find(({ tone }) => tone === "bad") ?? shown.find(({ tone }) => tone === "warn");
}

/**
 * Files for the transfer scenario. Revise mode: the new scenario's own context (from its reference) with the learner's
 * edited slices carried over, and any file the lab replaces for the new scenario. Rerun mode: the same files.
 */
export function transferFiles(lab: AnyLabMission, plan: FocusPlan, sample: LabFiles, variant: string): LabFiles {
  if (lab.transferMode !== "revise") return sample;
  let files: LabFiles = { ...lab.reference.transfer[variant] };
  for (const step of plan.steps) for (const slice of step.slices) files = copySlice(files, sample, slice);
  return { ...files, ...(lab.transferStarters?.[variant] ?? {}) };
}

export function wordCount(text: string | undefined) {
  return (text ?? "").trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Words on a step's first screen before the learner edits: the mission's orientation, the step title and problem, the one
 * evidence event, the open facts and the instruction. Collapsed material (more, the full trace, hints) is not counted.
 */
export function stepReading(lab: AnyLabMission, step: FocusStep, orientation: string, evidence?: TraceEvent) {
  return wordCount(orientation) + wordCount(step.title) + wordCount(step.problem) + wordCount(step.instruction)
    + wordCount(evidence?.label) + wordCount(evidence?.detail)
    + step.facts.reduce((total, index) => total + wordCount(lab.documents[index]?.title) + wordCount(lab.documents[index]?.text), 0);
}
