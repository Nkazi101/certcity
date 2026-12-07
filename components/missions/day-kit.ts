// The big day's numbers and the learner's guess, the same for every desk (first written for the cutting table's research
// day): which limit a setup comes closest to, the run as a line of readings, and the failures grouped by setting.
import { formatCents } from "../../lib/city-impact";
import type { DayLimits, DayResult, DayStep } from "../../lib/missions/kit";
import type { PlanIssue, RunLine } from "./plan-layouts";

/** Whether layout A is in use (the default); `?work=panel` keeps a desk's older panel reachable for comparison. */
export const talkLayout = () => typeof window === "undefined" || new URLSearchParams(window.location.search).get("work") !== "panel";

const sum = <I,>(steps: readonly DayStep<I>[], pick: (step: DayStep<I>) => number) => steps.reduce((total, step) => total + pick(step), 0);

/**
 * How a desk's big day names its time and money. `period` is the stretch the limits cover ("for March", "for the month";
 * default "for the day"). `budget` names the spend limit in the guess and the verdict (default "The budget"). `spend`
 * names the spend reading in the run (default "spend"), or is false when the day has no spend to judge (claude.ai is
 * priced per seat, not per chat): then the spend reading, guess and verdict are all left out.
 * `who` is the person whose time the staff limit is ("Devon"): the kit's "Staff follow-up within …" goal then names them
 * ("Devon's follow-up within …"). `harm` names the harm limit in the guess when there is no spend ("Families told
 * something wrong"; default "Mistakes that reach people"), so the guess is still a choice between two limits.
 * Not the same as plan-layouts' DayWords (TalkDay's button and heading words); import one under another name if a desk
 * needs both.
 */
export type DayWords = { period?: string; budget?: string; spend?: string | false; who?: string; harm?: string };

/** A list in a sentence: "a", "a and b", "a, b and c". */
export const andList = (items: readonly string[], last = "and") =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${last} ${items.at(-1)}`;

/** A goal as the desk says it: the kit's "Staff follow-up within 40 minutes" names the person when `who` is given. */
export const goalLabel = (label: string, words: DayWords = {}) =>
  words.who ? label.replace(/^Staff follow-up within/, `${words.who}’s follow-up within`) : label;

/** The run so far as readings: staff time and spend against their limits, and the mission's own harm once there is any. */
export function dayLines<I>(steps: readonly DayStep<I>[], limits: DayLimits, staff: string, harm: string, words: DayWords = {}): RunLine[] {
  const minutes = sum(steps, (step) => step.staffMinutes), cents = sum(steps, (step) => step.spendCents), stake = sum(steps, (step) => step.stake);
  return [
    { label: staff, value: `${minutes}`, of: `${limits.staffMinutes} min`, bad: minutes > limits.staffMinutes },
    ...(words.spend === false ? [] : [{ label: words.spend ?? "spend", value: formatCents(cents), of: formatCents(limits.spendCents), bad: cents > limits.spendCents }]),
    ...(stake ? [{ label: "", value: `${stake} ${harm}`, bad: true }] : []),
  ];
}

/** The guess before the day runs: which limit will the setup come closest to. With no spend to judge, the harm limit
 * (none allowed) takes the budget's place, so there are always two limits to choose between and the guess can be wrong. */
export function limitGuesses(limits: DayLimits, staff: string, extra: readonly { id: string; label: string; detail: string }[] = [], words: DayWords = {}) {
  const period = words.period ?? "for the day";
  return [
    ...extra,
    { id: "staff", label: staff, detail: `${limits.staffMinutes} minutes of ${words.who ? `${words.who}’s ` : ""}follow-up ${period}` },
    words.spend === false
      ? { id: "harm", label: words.harm ?? "Mistakes that reach people", detail: `None allowed ${period}` }
      : { id: "spend", label: words.budget ?? "The budget", detail: `${formatCents(limits.spendCents)} ${period}` },
  ];
}

/** The limit a finished day came closest to (as a share of it), to check the guess against. */
export function closestLimit<I>(result: DayResult<I>, limits: DayLimits, staff: string, extra: readonly { id: string; share: number; text: string }[] = [], words: DayWords = {}) {
  return [
    ...extra,
    { id: "staff", share: result.staffMinutes / limits.staffMinutes, text: `${staff} came closest to its limit: ${result.staffMinutes} of ${limits.staffMinutes} minutes.` },
    // The harm limit is none: any harm breaks it (a share past 1), none leaves it untouched.
    words.spend === false
      ? { id: "harm", share: result.stake ? 1 + result.stake / Math.max(1, result.served) : 0,
        text: result.stake ? `${words.harm ?? "Mistakes that reach people"} broke its limit: ${result.stake}, where none is allowed.` : `${words.harm ?? "Mistakes that reach people"}: none, as the limit asks.` }
      : { id: "spend", share: result.spendCents / limits.spendCents, text: `${words.budget ?? "The budget"} came closest to its limit: ${formatCents(result.spendCents)} of ${formatCents(limits.spendCents)}.` },
  ].sort((left, right) => right.share - left.share)[0];
}

/** What went the wrong way on a run, grouped by the setting that did it (in the settings' own order). */
export function groupIssues<I>(steps: readonly DayStep<I>[], order: readonly string[], blame: (step: DayStep<I>) => { setting: string; because: string }): PlanIssue[] {
  const grouped = new Map<string, PlanIssue>();
  for (const step of steps) {
    if (step.correct) continue;
    const { setting, because } = blame(step);
    const entry = grouped.get(setting + because);
    // The last action is the one that decided the step (an item can be routed more than once).
    if (entry) entry.count += 1; else grouped.set(setting + because, { setting, count: 1, what: step.actions.at(-1)!.text, because });
  }
  return [...grouped.values()].sort((left, right) => order.indexOf(left.setting) - order.indexOf(right.setting));
}
