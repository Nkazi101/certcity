"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { replays } from "../../lib/missions/case-replays";
import { probes, receipts } from "../../lib/missions/field-notes";
import { readShiftState } from "../../lib/shifts/storage";
import { completedShifts } from "../../lib/shifts/engine";
import { useDeskId } from "../use-activity-draft";
import { CaseControls } from "./case-controls";
import type { WorkModel } from "./work-layouts";

export function CaseReplay({ assignment }: { assignment?: string }) {
  const desk = useDeskId();
  const replay = replays[assignment ?? desk ?? ""];
  const [branch, choose] = useState<number>();
  const [step, advance] = useState(1);
  if (!replay) return null;
  const [title, setup, ...paths] = replay;
  const path = branch === undefined ? null : paths[branch];
  return <details className="work-aid" data-replay>
    <summary>What changes? · {title}</summary>
    <small>Practice example · explore the outcomes without changing your work.</small>
    <p>{setup}</p>
    <Pick options={paths.map(([name]) => name)} value={branch} pick={i => { choose(i); advance(1); }} />
    <div aria-live="polite">
      {path && <ol>{path.slice(1, step + 1).map((text,i) => <li key={i}>{text}</li>)}</ol>}
    </div>
    {path && step < path.length - 1 && <button type="button" onClick={() => advance(step + 1)}>Follow the result →</button>}
  </details>;
}

export function Transfer({ assignment }: { assignment?: string }) {
  const desk = useDeskId();
  const probe = probes[assignment ?? desk ?? ""];
  const [mark, choose] = useState<number>();
  const [submitted, confirm] = useState(false);
  if (!probe) return null;
  const [question, a, b, correct, reason] = probe;
  return <details className="work-aid" data-transfer>
    <summary>Try a new case · independent practice</summary>
    <p>{question}</p>
    {!submitted ? <>
      <Pick options={[a, b]} pick={choose} value={mark} />
      {mark !== undefined && <button type="button" onClick={() => confirm(true)}>Check my reasoning</button>}
    </> : <p role="status"><b>{mark === correct ? "Right. " : "Check the evidence. "}</b>{reason}</p>}
    <small>Unscored · your saved result stays the same.</small>
  </details>;
}

export function PriorCase({ kinds }: { kinds?: readonly string[] }) {
  const id = useDeskId();
  if (!id) return null;
  const list = receipts(id);
  const match = list.find(r => kinds?.includes(r.concept));
  const recent = match ?? list[0];
  return recent ? <details className="work-aid">
    <summary>{match ? "A case for this rule" : "From your last shift"} · {recent.caseName}</summary>
    <p>You chose <b>{recent.choice}</b></p><p>{recent.outcome}</p>
  </details> : null;
}

export function SchoolHistory({ counter = false }: { counter?: boolean }) {
  const other = counter ? "enrollment-table" : "front-office";
  const total = completedShifts(readShiftState(other)).length;
  return <small className="related-shift">Related practice · <a href={"?shift=" + other}>{counter ? "Enrollment light table" : "School counter"}</a> · {total} completed separately</small>;
}

function Pick({ options, pick, value }: { options: string[]; pick: (n: number) => void; value?: number }) {
  return <div className="field-options">{options.map((label, i) =>
    <button key={i} type="button" aria-pressed={value === undefined ? undefined : i === value} onClick={() => pick(i)}>{label}</button>)}</div>;
}
function Rows({ rows }: { rows: readonly (readonly [string, ReactNode])[] }) {
  return <dl className="compare-grid">{rows.map(([label, value], i) =>
    <div key={i}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}
function Aid({ name, children }: { name: string; children: ReactNode }) {
  return <details className="work-aid"><summary>{name}</summary>{children}</details>;
}

export function DispatchExample() {
  return <Aid name="Compare two example lookups">
    <Rows rows={[["Order P-9", "Search finished · 0 records · no match in this search"], ["Order P-8", "Connection lost · count unknown · lookup still needed"]]} />
  </Aid>;
}

export function FieldWork({ model }: { model: WorkModel }) {
  const id = useDeskId();
  const { headline, lines, kind, papers } = model.item;
  if (id === "eval-glassware") {
    const pilot = receipts("support-pilot")[0];
    return pilot ? <small>Your pilot · {pilot.choice} · {pilot.outcome}</small> : null;
  }
  if (id === "plaza-race" && /A\/B|release test/i.test(kind))
    return <Aid name="Check confidence in this comparison"><Rows rows={[["Result", headline], ...lines, ...papers.map(p => [p.title,p.text] as const)]} /></Aid>;
  return <CaseControls />;
}
