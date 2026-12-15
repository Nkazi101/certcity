"use client";

import { useContext, useEffect, useRef, useState } from "react";
import type { SetStateAction } from "react";
import { clearDraft, draftKey, fingerprint, readDraft, saveDraft } from "../lib/activity-drafts";
import { progressScope, subscribeToProgress } from "../lib/progress-storage";
import { BriefingScope } from "./missions/briefing-scope";
import { useAccount } from "./account";

// Only user edits write. Never publish a blank first render over a pending
// download, or put a delayed submit from one account in another's storage.
export function useActivityDraft<T>(activity: string, initial: T | (() => T), valid: (value: T) => boolean, context = "", mirrorLocal = false, legacy?: () => T | undefined) {
  const { ready } = useAccount();
  const scope = progressScope();
  const [base] = useState(initial);
  const load = () => {
    if (!ready) return;
    const current = readDraft<T>(activity, valid, context);
    if (current !== undefined || !legacy) return current;
    const earlier = legacy();
    if (earlier !== undefined && valid(earlier)) return earlier;
  };
  const [value, setValue] = useState(() => load() ?? base);
  const current = useRef(value);
  const read = useRef(load);
  read.current = load;
  const [restored, setRestored] = useState(value !== base);
  const hydrated = useRef(ready ? activity + ":" + scope + ":" + context : null);
  useEffect(() => {
    if (!ready) return;
    function refresh() {
      const next = read.current();
      current.current = next ?? base;
      setValue(current.current);
      setRestored(next !== undefined);
    }
    const identity = activity + ":" + scope + ":" + context;
    if (hydrated.current !== identity) { hydrated.current = identity; refresh(); }
    return subscribeToProgress((key, local) => {
      if ((mirrorLocal || !local) && key === draftKey(activity)) refresh();
    });
  }, [ready, scope, activity, context, base, mirrorLocal]);
  function update(change: SetStateAction<T>) {
    const next = typeof change === "function" ? (change as (prior: T) => T)(current.current) : change;
    current.current = next;
    setValue(next);
    if (ready && progressScope() === scope) saveDraft(activity, next, context);
  }
  function discard() {
    if (ready && progressScope() === scope) clearDraft(activity);
  }
  return [value, update, discard, restored] as const;
}

function compatible(base: unknown, next: unknown): boolean {
  if (base == null) return true;
  if (Array.isArray(base)) return Array.isArray(next);
  if (typeof base !== "object") return typeof base === typeof next;
  return !!next && typeof next === "object" && !Array.isArray(next) &&
    Object.entries(base).every(([k, v]) => v == null || compatible(v, (next as Record<string, unknown>)[k]));
}

export function useSetupDraft<T>(id: string, initial: T | (() => T)) {
  const [base] = useState(initial);
  // Distinct forms can represent the same settings differently.
  const panel = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("work") === "panel";
  return useActivityDraft<T>("setup-" + id, base, item => compatible(base, item), fingerprint([panel, base]));
}

export function useDeskId() { return useContext(BriefingScope)?.packId; }

type Question = { id: string; options: readonly (readonly [string, ...unknown[]])[] };
type Answers = Record<string, string[]>;
export function useAnswerDraft(id: string, questions: readonly Question[]) {
  return useActivityDraft<Answers>(id, {}, answers => !!answers && typeof answers === "object" &&
    Object.entries(answers).every(([key, values]) => {
      const question = questions.find(q => q.id === key);
      return question && Array.isArray(values) && new Set(values).size === values.length &&
        values.every(v => question.options.some(([option]) => option === v));
    }), fingerprint(questions.map(q => [q.id, q.options.map(([option]) => option)])));
}
