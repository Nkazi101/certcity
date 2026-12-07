// City impact: what the learner's work changed for the people and businesses in the city, in three units that add up
// across buildings: staff time, wrong or missing answers, and spend. Every figure compares the learner's work with what
// was there before on the same work: the replaced lookup policy on a simulated week, the old lookup on the same shift
// customers, a mission's deployed setup on its replayed workload. Nothing is estimated beyond those models.
import { shiftImpact } from "./shift";
import type { ShiftResult } from "./shift";
import type { ShiftState } from "./shifts/engine";
import type { DayRun } from "./shifts/dispatch-rules-storage";
import type { MissionRun } from "./missions/storage";

export type ImpactSource = {
  id: string;
  place: string;
  title: string;
  /** What the figures cover, e.g. "per simulated week of 1,000 requests" or "across 3 shifts you worked". */
  period: string;
  staffMinutes: number;
  wrongAnswers: number;
  spendCents: number;
  /** Plain-language detail shown under the source. */
  detail: string;
};

export type MissionWorkload = { staffMinutes: number; unresolved: number; cents: number; name: string };

export type CityImpactInput = {
  /** The saved City Dispatch lookup policy, replayed on its simulated week. */
  policy: ShiftResult | null;
  /** Daily shifts by building name. Only counted shifts that were measured against the replaced system add up. */
  shifts: readonly { id: string; building: string; state: ShiftState | null }[];
  /** City Dispatch: the latest peak day Claude's counter rules held, with the old lookup on the same customers. */
  peak?: DayRun | null;
  /** Building missions (lib/missions): the latest big day each one's rules held, against what the place did before. */
  buildings?: readonly { id: string; place: string; title: string; dayName: string; stakeLabel: string; replacedName: string; run: MissionRun }[];
  /** Completed missions that model their workload: the deployed setup ("before") and the learner's ("after"). */
  missions: readonly { id: string; place: string; title: string; before: MissionWorkload; after: MissionWorkload }[];
};

const minutes = (value: number) => {
  const rounded = Math.round(value);
  if (Math.abs(rounded) < 60) return `${rounded} min`;
  const hours = Math.round(rounded / 6) / 10;
  return `${hours} h`;
};

export function formatMinutes(value: number) {
  return minutes(value);
}

export function formatCents(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value / 100);
}

export function cityImpact({ policy, shifts, missions, peak, buildings = [] }: CityImpactInput) {
  const sources: ImpactSource[] = [];
  for (const { id, place, title, dayName, stakeLabel, replacedName, run } of buildings) {
    const wrong = (tally: MissionRun["baseline"]) => tally.served - tally.correct;
    sources.push({
      id: `building-${id}`, place, title, period: `on the ${dayName.toLowerCase()}`,
      staffMinutes: run.baseline.staffMinutes - run.staffMinutes, wrongAnswers: wrong(run.baseline) - wrong(run), spendCents: run.baseline.spendCents - run.spendCents,
      detail: `Your rules compared with ${replacedName.toLowerCase()} on the same ${run.served} people: staff follow-up ${run.baseline.staffMinutes} → ${run.staffMinutes} min, wrong replies ${wrong(run.baseline)} → ${wrong(run)}, ${stakeLabel.toLowerCase()} ${run.baseline.stake} → ${run.stake}, spend ${formatCents(run.baseline.spendCents)} → ${formatCents(run.spendCents)}.`,
    });
  }
  if (peak) {
    const wrong = (tally: DayRun["baseline"]) => tally.served - tally.correct;
    sources.push({
      id: "dispatch-peak", place: "City Dispatch", title: "Claude's counter rules", period: `on the ${peak.served}-customer peak day`,
      staffMinutes: peak.baseline.staffMinutes - peak.staffMinutes, wrongAnswers: wrong(peak.baseline) - wrong(peak), spendCents: peak.baseline.spendCents - peak.spendCents,
      detail: `Your rules compared with the old lookup on the same customers: staff follow-up ${peak.baseline.staffMinutes} → ${peak.staffMinutes} min, wrong replies ${wrong(peak.baseline)} → ${wrong(peak)}, told “no order found” ${peak.baseline.falseNotFound} → ${peak.falseNotFound}, lookup spend ${formatCents(peak.baseline.spendCents)} → ${formatCents(peak.spendCents)}.`,
    });
  }
  if (policy) {
    const impact = shiftImpact(policy);
    sources.push({
      id: "dispatch-policy", place: "City Dispatch", title: "Order lookup policy", period: "per simulated week of 1,000 requests",
      staffMinutes: impact.hoursSaved * 60, wrongAnswers: impact.falseRepliesAvoided, spendCents: Math.round(impact.spendSaved * 100),
      detail: "Your saved lookup policy compared with the one that told customers “no match” after every failed lookup.",
    });
  }
  for (const { id, building, state } of shifts) {
    const worked = (state?.shifts ?? []).filter(({ practice }) => !practice);
    const measured = worked.filter(({ baseline }) => baseline);
    if (!measured.length) continue;
    const staff = measured.reduce((sum, record) => sum + record.baseline!.minutes - record.callbackMinutes, 0);
    const wrong = measured.reduce((sum, record) => sum + (record.baseline!.counts.falseNotFound ?? 0) - (record.counts?.falseNotFound ?? 0), 0);
    const earlier = worked.length - measured.length;
    sources.push({
      id: `shift-${id}`, place: building, title: "Daily missions", period: `across ${measured.length} ${measured.length === 1 ? "mission" : "missions"} you did`,
      staffMinutes: staff, wrongAnswers: wrong, spendCents: 0,
      detail: `The customers you served, compared with how the old lookup would have answered the same ones.${earlier ? ` ${earlier} earlier ${earlier === 1 ? "mission was" : "missions were"} played before this was measured.` : ""}`,
    });
  }
  for (const { id, place, title, before, after } of missions) {
    sources.push({
      id: `mission-${id}`, place, title, period: `on ${before.name}`,
      staffMinutes: before.staffMinutes - after.staffMinutes, wrongAnswers: before.unresolved - after.unresolved, spendCents: before.cents - after.cents,
      detail: `Your setup compared with the deployed one on the same replayed work: staff follow-up ${before.staffMinutes} → ${after.staffMinutes} min, unresolved or incorrect ${before.unresolved} → ${after.unresolved}, spend ${formatCents(before.cents)} → ${formatCents(after.cents)}.`,
    });
  }
  const totals = sources.reduce((sum, source) => ({
    staffMinutes: sum.staffMinutes + source.staffMinutes, wrongAnswers: sum.wrongAnswers + source.wrongAnswers, spendCents: sum.spendCents + source.spendCents,
  }), { staffMinutes: 0, wrongAnswers: 0, spendCents: 0 });
  return { sources, totals };
}

export type CityImpactSummary = ReturnType<typeof cityImpact>;
