"use client";

import { createContext, useContext, type ReactNode } from "react";
import { fingerprint, readDraft } from "../../lib/activity-drafts";
import { blankEdits, readyFor, taskFor, validEdits } from "../../lib/missions/case-work";
import type { Turn } from "../../lib/missions/packs/central-library";
import { deskPapers, type ReplySheet } from "../../lib/missions/packs/enrollment-table";
import type { Edits } from "../../lib/missions/case-work";
import { localDate } from "../../lib/shifts/engine";
import { useActivityDraft } from "../use-activity-draft";

export function useCaseWork(id: string, item: unknown, last: boolean, ticket: string | undefined, step: number, seed?: number) {
  const task = taskFor(id, item, last);
  const identity = fingerprint([localDate(),ticket,step,seed,task?.title,task?.options,task?.records]);
  const [edits, save] = useActivityDraft<Edits>("notes-" + id, blankEdits,
    e => !!task && validEdits(task, e), identity, false, () => {
      // These two earlier drafts used stable record IDs. The old scratch
      // controls used different options, so their indices cannot be graded.
      if (task?.mode === "threads") {
        const t = item as Turn;
        const links = readDraft<Edits["links"]>("threads-" + id, v => !!v,
          fingerprint([localDate(),t.claims ?? [],t.sources ?? []]));
        if (links) return { ...blankEdits, links };
      }
      if (task?.mode === "sources") {
        const sheet = item as ReplySheet;
        const prior = readDraft<{key:string; papers:string[]}>("papers-" + id,
          v => v.key === sheet.id + "·" + sheet.family && Array.isArray(v.papers));
        if (prior) return { ...blankEdits, included: prior.papers.map(key => deskPapers.findIndex(p => p.id === key)) };
      }
    });
  return { id, identity, item, task, edits, save };
}

export const CaseContext = createContext<(ReturnType<typeof useCaseWork> & { preview?: (key: string) => ReactNode }) | null>(null);
export const useCaseControls = () => useContext(CaseContext);

export function WorkRequirement({ route }: {route: string}) {
  const work = useCaseControls();
  if (!work?.task || readyFor(work.task, work.edits, route)) return null;
  if (work.task.mode === "signature") return <button type="button" className="button button-text" data-sign
    onClick={() => work.save({ ...work.edits, signature: route })}>Request Inez’s sign-off on both drafts</button>;
  return <button type="button" className="button button-text" data-required onClick={() => {
    if (work.task?.mode === "sources") {
      const picker = document.querySelector<HTMLButtonElement>("[data-source-picker]");
      if (picker?.getAttribute("aria-expanded") === "false") picker.click();
      picker?.focus();
      return;
    }
    const target = document.querySelector<HTMLElement>("[data-case-task]");
    if (!target) return;
    if (target instanceof HTMLDetailsElement) target.open = true;
    target.querySelector("button")?.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
  }}>{work.task.title} ↑</button>;
}

export function CaseControls({ inline = false }: { inline?: boolean } = {}) {
  const work = useCaseControls();
  if (!work?.task) return null;
  const { edits, task, save } = work;
  if (task.mode === "threads" || task.mode === "signature" || task.mode === "sources") return null;
  if (inline !== ["permit-hearing","notice-pilot"].includes(work.id)) return null;
  const packet = task.mode === "packet";
  const includes = (i:number) => packet ? edits.included.includes(i) : edits.marked === i;
  const chosen = task.options.filter((_,i) => includes(i));
  const choose = (i:number) => save(packet ? { ...edits, included: includes(i) ? edits.included.filter(x => x !== i) : [...edits.included, i] }
    : { ...edits, marked: includes(i) ? -1 : i });
  if (inline) return <fieldset data-case-task={task.mode} className="case-evidence">
    <legend>{task.title}</legend>
    {task.options.map((label,i) => <button key={i} data-mark={i} type="button" aria-pressed={includes(i)}
      onClick={() => choose(i)}>{label}</button>)}
  </fieldset>;
  return <details className="work-aid" data-case-task={task.mode}>
    <summary>{task.title} · {chosen.length ? packet ? chosen.length + " attached" : chosen[0] : "Required"}</summary>
    {work.id === "billing-audit" && <small>S means sale · R means refund · blank means unspecified.</small>}
    {work.id === "theatre-seats" && <details><summary>Request the trace</summary><p>Before 4 s · Now 11 s. Neither log includes timings for individual steps.</p></details>}
    <div className="field-options">{task.options.map((label, i) =>
      <button key={i} type="button" data-mark={i} aria-pressed={includes(i)} onClick={() => choose(i)}>
        {packet && (includes(i) ? "Remove · " : "Attach · ")}{label}
      </button>)}</div>
    {packet && <div aria-live="polite"><b>Editor’s copy</b>{chosen.length ? chosen.map(line => <p key={line}>{line}</p>) : <p>No evidence attached</p>}</div>}
    <small>Your evidence and decision count together.</small>
  </details>;
}

export function workMarks(work: ReturnType<typeof useCaseWork>): number[] {
  const { edits, task } = work;
  if (!task) return [];
  if (task.mode === "threads") return Object.values(edits.links).flatMap(ids => ids.map(id => 1 + task.records!.indexOf(id)));
  if (task.mode === "packet" || task.mode === "sources") return edits.included;
  if (task.mode === "signature") return edits.signature ? [0,1] : [];
  return edits.marked < 0 ? [] : [edits.marked];
}
